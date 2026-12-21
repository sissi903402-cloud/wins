#!/usr/bin/env python3
from __future__ import annotations

import argparse
import json
import re
import sys
import sqlite3
from pathlib import Path


FRONTMATTER = re.compile(r"\A---\s*\n(.*?)\n---\s*\n", re.DOTALL)
FIELD = lambda name: re.compile(rf"^{name}:\s*[\"']?(.+?)[\"']?\s*$", re.MULTILINE)
WINDOWS_PATH = re.compile(r"(?<![A-Za-z])(?:[A-Za-z]:[\\/])")
SECRET_ASSIGNMENT = re.compile(
    r"(?i)(?:(?:api[_-]?key|access[_-]?token|client[_-]?secret|password)\s*[:=]\s*[\"'](?!YOUR_|your_|example|from-)[^\"']{12,}[\"']|(?:sk-[A-Za-z0-9_-]{40,}|ghp_[A-Za-z0-9]{20,}|github_pat_[A-Za-z0-9_]{20,}|AKIA[A-Z0-9]{16}))"
)


def parse_skill(skill_md: Path) -> tuple[str | None, str | None, list[str]]:
    errors: list[str] = []
    text = skill_md.read_text(encoding="utf-8-sig")
    match = FRONTMATTER.search(text)
    if not match:
        return None, None, ["缺少 YAML frontmatter"]
    frontmatter = match.group(1)
    name_match = FIELD("name").search(frontmatter)
    description_match = FIELD("description").search(frontmatter)
    name = name_match.group(1).strip() if name_match else None
    description = description_match.group(1).strip() if description_match else None
    if not name:
        errors.append("缺少 name")
    if not description:
        errors.append("缺少 description")
    return name, description, errors


def main() -> int:
    parser = argparse.ArgumentParser(description="验证 Codex Skills 仓库及其安装副本")
    parser.add_argument("--installed", type=Path, help="可选：用户级 Skill 安装目录")
    args = parser.parse_args()

    repo_root = Path(__file__).resolve().parent.parent
    skills_root = repo_root / "skills"
    dependency_file = repo_root / "manifest" / "dependencies.json"
    failures: list[str] = []
    warnings: list[str] = []
    names: dict[str, Path] = {}

    skill_dirs = sorted(path for path in skills_root.iterdir() if path.is_dir())
    for skill_dir in skill_dirs:
        skill_md = skill_dir / "SKILL.md"
        if not skill_md.is_file():
            failures.append(f"{skill_dir.name}: 缺少 SKILL.md")
            continue
        name, _, errors = parse_skill(skill_md)
        failures.extend(f"{skill_dir.name}: {error}" for error in errors)
        if name:
            if name != skill_dir.name:
                failures.append(f"{skill_dir.name}: frontmatter name 为 {name}")
            if name in names:
                failures.append(f"重复 Skill 名 {name}: {names[name]} 与 {skill_dir}")
            names[name] = skill_dir

        for candidate in skill_dir.rglob("*"):
            if not candidate.is_file() or candidate.suffix.lower() not in {".md", ".yaml", ".yml", ".json", ".py", ".js", ".sh", ".ps1"}:
                continue
            text = candidate.read_text(encoding="utf-8-sig", errors="replace")
            relative = candidate.relative_to(repo_root)
            if SECRET_ASSIGNMENT.search(text):
                failures.append(f"疑似明文密钥: {relative}")
            if candidate.name in {"SKILL.md", "settings.yaml", "settings.yml"} and WINDOWS_PATH.search(text):
                warnings.append(f"仍含 Windows 路径说明或历史引用: {relative}")

    dependencies = json.loads(dependency_file.read_text(encoding="utf-8"))
    db = skills_root / "book-knowledge/workspace/index/knowledge.db"
    with sqlite3.connect(db.as_uri() + "?mode=ro&immutable=1", uri=True) as conn:
        if conn.execute("PRAGMA quick_check").fetchone() != ("ok",):
            failures.append("知识库损坏")
    for config in skills_root.rglob("config/settings.yaml"):
        for rel in re.findall(r'sibling_path_from_skill_root:\s*["\x27]([^"\x27]+)', config.read_text(encoding="utf-8")):
            if not (config.parent.parent / rel / "SKILL.md").is_file():
                failures.append(f"{config}: {rel}")
    for workflow, required in dependencies.items():
        if not isinstance(required, list):
            continue
        if workflow not in names:
            failures.append(f"依赖清单中的工作流不存在: {workflow}")
        for dependency in required:
            if dependency not in names:
                failures.append(f"{workflow}: 缺少依赖 {dependency}")

    if args.installed:
        for name in names:
            installed_skill = args.installed.expanduser() / name / "SKILL.md"
            if not installed_skill.is_file() or installed_skill.read_bytes() != (names[name] / "SKILL.md").read_bytes():
                failures.append(f"安装目录缺少 {name}: {installed_skill}")

    print(f"Skills: {len(names)}")
    print(f"Warnings: {len(warnings)}")
    for warning in warnings:
        print(f"WARN  {warning}")
    print(f"Failures: {len(failures)}")
    for failure in failures:
        print(f"FAIL  {failure}")
    return 1 if failures else 0


if __name__ == "__main__":
    sys.exit(main())

