from __future__ import annotations

import re
import sys
import zipfile
import json
from pathlib import Path
from xml.etree import ElementTree as ET


MAIN_NS = "http://schemas.openxmlformats.org/spreadsheetml/2006/main"
REL_NS = "http://schemas.openxmlformats.org/officeDocument/2006/relationships"
PKG_REL_NS = "http://schemas.openxmlformats.org/package/2006/relationships"


def _column_number(reference: str) -> int:
    letters = re.match(r"[A-Z]+", reference).group(0)
    result = 0
    for letter in letters:
        result = result * 26 + ord(letter) - 64
    return result


def inspect_xlsx_headers(path: Path) -> dict[str, list[str]]:
    with zipfile.ZipFile(path) as archive:
        shared: list[str] = []
        if "xl/sharedStrings.xml" in archive.namelist():
            root = ET.fromstring(archive.read("xl/sharedStrings.xml"))
            for item in root.findall(f"{{{MAIN_NS}}}si"):
                shared.append("".join(node.text or "" for node in item.iter(f"{{{MAIN_NS}}}t")))

        workbook = ET.fromstring(archive.read("xl/workbook.xml"))
        rels = ET.fromstring(archive.read("xl/_rels/workbook.xml.rels"))
        targets = {
            rel.attrib["Id"]: rel.attrib["Target"]
            for rel in rels.findall(f"{{{PKG_REL_NS}}}Relationship")
        }
        result: dict[str, list[str]] = {}
        for sheet in workbook.find(f"{{{MAIN_NS}}}sheets"):
            name = sheet.attrib["name"]
            target = targets[sheet.attrib[f"{{{REL_NS}}}id"]].lstrip("/")
            if not target.startswith("xl/"):
                target = f"xl/{target}"
            xml = ET.fromstring(archive.read(target))
            row = xml.find(f".//{{{MAIN_NS}}}sheetData/{{{MAIN_NS}}}row[@r='1']")
            values: dict[int, str] = {}
            if row is not None:
                for cell in row.findall(f"{{{MAIN_NS}}}c"):
                    value = cell.find(f"{{{MAIN_NS}}}v")
                    text = ""
                    if value is not None:
                        text = shared[int(value.text)] if cell.attrib.get("t") == "s" else value.text or ""
                    elif cell.attrib.get("t") == "inlineStr":
                        text = "".join(node.text or "" for node in cell.iter(f"{{{MAIN_NS}}}t"))
                    values[_column_number(cell.attrib["r"])] = text
            result[name] = [values[index] for index in range(1, max(values, default=0) + 1)]
        return result


def validate_install(skill_root: Path) -> list[str]:
    errors: list[str] = []
    required = [
        "SKILL.md",
        "references/schemas.md",
        "references/workflow-states.md",
        "references/jd-classification.md",
        "references/interview-truth.md",
        "references/subskill-contracts.md",
        "references/visual-delivery.md",
        "assets/batch-note.md",
        "assets/jd-analysis.md",
        "assets/target-profile.md",
        "assets/confirmed-materials.md",
        "assets/text-draft.md",
        "assets/visual-checklist.md",
        "assets/JD总表.xlsx",
        "assets/已确认事实.xlsx",
        "scripts/workflow_store.py",
    ]
    for relative in required:
        if not (skill_root / relative).is_file():
            errors.append(f"Missing: {relative}")
    skill_path = skill_root / "SKILL.md"
    if skill_path.is_file():
        text = skill_path.read_text(encoding="utf-8")
        if "name: resume-workflow-orchestrator" not in text.split("---", 2)[1]:
            errors.append("Invalid skill name")
    try:
        jd = inspect_xlsx_headers(skill_root / "assets" / "JD总表.xlsx")
        facts = inspect_xlsx_headers(skill_root / "assets" / "已确认事实.xlsx")
        if "JD索引" not in jd or "是否离群" not in jd["JD索引"]:
            errors.append("Invalid JD workbook schema")
        if not {"已确认事实", "版本使用记录"} <= facts.keys():
            errors.append("Invalid facts workbook schema")
    except (OSError, KeyError, zipfile.BadZipFile, ET.ParseError) as exc:
        errors.append(f"Workbook validation failed: {exc}")
    state_ref = skill_root / "references" / "workflow-states.md"
    if state_ref.is_file():
        sys.path.insert(0, str(skill_root / "scripts"))
        import workflow_store

        documented = state_ref.read_text(encoding="utf-8")
        missing = [state for state in workflow_store.WORKFLOW_STATES if state != "NEW" and f"`{state}`" not in documented]
        if missing:
            errors.append(f"Undocumented states: {', '.join(missing)}")
    return errors


def validate_project(project_root: Path) -> list[str]:
    errors: list[str] = []
    for relative in (
        ".resume-workflow/manifest.json",
        ".resume-workflow/state.json",
        ".resume-workflow/pending-index-updates.json",
        "JD档案/JD总表.xlsx",
        "个人事实库/已确认事实.xlsx",
        "原始简历",
        "文字确认稿",
        "定制简历",
        "归档",
    ):
        if not (project_root / relative).exists():
            errors.append(f"Missing project path: {relative}")
    for name in ("manifest.json", "state.json", "pending-index-updates.json"):
        path = project_root / ".resume-workflow" / name
        if path.is_file():
            try:
                payload = json.loads(path.read_text(encoding="utf-8"))
                if not isinstance(payload, dict):
                    errors.append(f"Invalid JSON object: {name}")
            except (OSError, json.JSONDecodeError) as exc:
                errors.append(f"Unreadable {name}: {exc}")
    state_path = project_root / ".resume-workflow" / "state.json"
    if state_path.is_file():
        try:
            state_name = json.loads(state_path.read_text(encoding="utf-8")).get("state")
            skill_root = Path(__file__).resolve().parents[1]
            sys.path.insert(0, str(skill_root / "scripts"))
            import workflow_store

            if state_name not in workflow_store.WORKFLOW_STATES:
                errors.append(f"Unknown workflow state: {state_name}")
        except (AttributeError, OSError, json.JSONDecodeError):
            pass
    for relative, required_sheet in (("JD档案/JD总表.xlsx", "JD索引"), ("个人事实库/已确认事实.xlsx", "已确认事实")):
        path = project_root / relative
        if path.is_file():
            try:
                if required_sheet not in inspect_xlsx_headers(path):
                    errors.append(f"Invalid workbook schema: {relative}")
            except (OSError, KeyError, zipfile.BadZipFile, ET.ParseError) as exc:
                errors.append(f"Unreadable workbook {relative}: {exc}")
    return errors


def _main() -> int:
    import argparse

    parser = argparse.ArgumentParser(description="Validate resume workflow installation or project")
    parser.add_argument("skill_root", nargs="?", type=Path)
    parser.add_argument("--project", type=Path)
    args = parser.parse_args()
    if args.project:
        errors = validate_project(args.project)
        label = f"VALID PROJECT: {args.project.resolve()}"
    else:
        root = (args.skill_root or Path(__file__).resolve().parents[1]).resolve()
        errors = validate_install(root)
        label = "VALID: resume-workflow-orchestrator"
    if errors:
        for error in errors:
            print(f"ERROR: {error}")
        return 1
    print(label)
    return 0


if __name__ == "__main__":
    raise SystemExit(_main())
