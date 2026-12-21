#!/usr/bin/env python3
"""Resumable, evidence-first chapter coordinator backed by a real Codex worker."""
from __future__ import annotations

import argparse
import json
import os
import shutil
import subprocess
import sys
import time
from pathlib import Path


REQUIRED_CARD_FIELDS = {
    "id", "book_id", "chapter_id", "type", "claim", "quote",
    "quote_start", "quote_end", "content_origin", "verification_status",
    "reasoning", "limitations", "audience_problem", "tags", "confidence",
    "evidence_kind",
}
CARD_TYPES = {"claim", "case", "counterintuitive", "method", "problem"}
CONTENT_ORIGINS = {"author_view", "book_reported_fact", "ai_inference"}


class UnrecoverableEnvironmentError(RuntimeError):
    """A global auth, quota, or runtime problem that retries cannot repair."""


def load(path: Path):
    return json.loads(path.read_text(encoding="utf-8"))


def atomic_dump(path: Path, value):
    path.parent.mkdir(parents=True, exist_ok=True)
    temporary = path.with_name(path.name + ".tmp")
    temporary.write_text(json.dumps(value, ensure_ascii=False, indent=2), encoding="utf-8")
    temporary.replace(path)


def now():
    return time.strftime("%Y-%m-%dT%H:%M:%S")


def task_key(task):
    return f'{task["book_id"]}/{task["chapter_id"]}'


def task_paths(workspace: Path, statuses=("pending", "retry")):
    paths = []
    for path in sorted((workspace / "tasks").glob("*/*.json")):
        try:
            if load(path).get("status", "pending") in statuses:
                paths.append(path)
        except (OSError, ValueError, json.JSONDecodeError):
            continue
    return paths


def all_tasks(workspace: Path):
    return [load(path) for path in sorted((workspace / "tasks").glob("*/*.json"))]


def chapter_for(workspace: Path, task):
    chapters = load(workspace / "books" / task["book_id"] / "chapters.json")
    chapter = next((item for item in chapters if item.get("id") == task["chapter_id"]), None)
    if chapter is None:
        raise RuntimeError("chapter missing from parsed book")
    return chapter


def _validate_cards(workspace: Path, task, chapter, cards):
    if not isinstance(cards, list) or not cards:
        raise RuntimeError("worker returned no knowledge cards")
    chapter_text = chapter.get("text", "")
    seen_ids = set()
    verified = []
    for card in cards:
        missing = REQUIRED_CARD_FIELDS - set(card)
        if missing:
            raise RuntimeError("card missing fields: " + ", ".join(sorted(missing)))
        if card["book_id"] != task["book_id"] or card["chapter_id"] != task["chapter_id"]:
            raise RuntimeError("card provenance does not match task")
        if card["type"] not in CARD_TYPES or card["content_origin"] not in CONTENT_ORIGINS:
            raise RuntimeError("card enum value is invalid")
        if not card.get("claim", "").strip() or not card.get("reasoning", "").strip():
            raise RuntimeError("card claim and reasoning must be substantive")
        if not isinstance(card.get("tags"), list) or not card["tags"]:
            raise RuntimeError("card must contain topic tags")
        if card["type"] == "counterintuitive" and not (
            card.get("common_assumption") and card.get("surprising_claim")
        ):
            raise RuntimeError("counterintuitive card needs assumption and counterclaim")
        if card["id"] in seen_ids:
            raise RuntimeError("duplicate card id inside chapter")
        seen_ids.add(card["id"])
        quote = card.get("quote", "")
        start, end = card.get("quote_start"), card.get("quote_end")
        if not isinstance(start, int) or not isinstance(end, int):
            raise RuntimeError("quote offsets must be integers")
        if not quote or len(quote) > 120:
            raise RuntimeError("quote or offsets are invalid")
        original_offsets = None
        if not (0 <= start < end <= len(chapter_text)) or chapter_text[start:end] != quote:
            unique_start = chapter_text.find(quote)
            if unique_start < 0 or chapter_text.find(quote, unique_start + 1) >= 0:
                raise RuntimeError("quote does not exactly match chapter text")
            original_offsets = {"start": start, "end": end}
            start, end = unique_start, unique_start + len(quote)
        checked = dict(card)
        checked["quote_start"], checked["quote_end"] = start, end
        if original_offsets is not None:
            checked["offset_repaired_from"] = original_offsets
        checked["verification_status"] = "source_matched"
        checked["source_locator"] = {"chapter_id": task["chapter_id"], "start": start, "end": end}
        verified.append(checked)

    target = workspace / "candidates" / task["book_id"] / f'{task["chapter_id"]}.json'
    for path in (workspace / "candidates").glob("*/*.json"):
        if path == target:
            continue
        data = load(path)
        existing = data if isinstance(data, list) else [data]
        collision = seen_ids.intersection(str(item.get("id")) for item in existing)
        if collision:
            raise RuntimeError("global card id collision: " + ", ".join(sorted(collision)))
    return verified


def recover_verified_candidate(workspace: Path, task, chapter):
    path = workspace / "candidates" / task["book_id"] / f'{task["chapter_id"]}.json'
    if not path.exists():
        return None
    try:
        cards = load(path)
        cards = cards if isinstance(cards, list) else [cards]
        if not all(card.get("verification_status") == "source_matched" for card in cards):
            return None
        return _validate_cards(workspace, task, chapter, cards)
    except (OSError, ValueError, RuntimeError, json.JSONDecodeError):
        return None


def commit_success(workspace: Path, task_path: Path, task, chapter, response, attempt):
    cards = _validate_cards(workspace, task, chapter, response.get("cards"))
    candidate = workspace / "candidates" / task["book_id"] / f'{task["chapter_id"]}.json'
    if candidate.exists():
        existing = load(candidate)
        existing_cards = existing if isinstance(existing, list) else [existing]
        if any(item.get("verification_status") == "source_matched" for item in existing_cards):
            raise RuntimeError("refusing to overwrite existing source-matched cards")
    atomic_dump(candidate, cards)
    synthesis = {
        "book_id": task["book_id"], "chapter_id": task["chapter_id"],
        "chapter_synthesis": response.get("chapter_synthesis", {}),
        "warnings": response.get("warnings", []), "saved_at": now(),
    }
    atomic_dump(workspace / "syntheses" / task["book_id"] / f'{task["chapter_id"]}.json', synthesis)
    updated = dict(task)
    updated.update(
        status="complete", card_count=len(cards), attempt_count=attempt,
        completed_at=now(), verification_status="source_matched",
    )
    updated.pop("last_error", None)
    updated.pop("failed_at", None)
    atomic_dump(task_path, updated)
    return len(cards)


def recover_task(workspace: Path, task_path: Path, task, chapter):
    cards = recover_verified_candidate(workspace, task, chapter)
    if not cards:
        return 0
    updated = dict(task)
    updated.update(
        status="complete", card_count=len(cards), completed_at=now(),
        verification_status="source_matched", recovered_existing=True,
    )
    atomic_dump(task_path, updated)
    return len(cards)


def rebuild_index(workspace: Path):
    script = Path(__file__).resolve().with_name("book_kb.py")
    completed = subprocess.run(
        [sys.executable, str(script), "--workspace", str(workspace), "index"],
        capture_output=True, text=True, encoding="utf-8", timeout=300,
    )
    if completed.returncode:
        raise RuntimeError("index rebuild failed: " + completed.stderr.strip())
    return json.loads(completed.stdout)


def _counts(workspace: Path):
    tasks = all_tasks(workspace)
    return {
        "total": len(tasks),
        "complete": sum(item.get("status") == "complete" for item in tasks),
        "pending": sum(item.get("status", "pending") in {"pending", "retry"} for item in tasks),
        "failed": sum(item.get("status") == "failed" for item in tasks),
    }


def write_stage_report(workspace: Path, stage_number, batch_results, new_cards, index_result):
    counts = _counts(workspace)
    report = {
        "stage": stage_number, "generated_at": now(),
        "batch_attempted": len(batch_results),
        "batch_completed": sum(item["status"] == "complete" for item in batch_results),
        "cumulative_completed": counts["complete"], "remaining": counts["pending"],
        "failed_total": counts["failed"], "new_cards": new_cards,
        "source_matched_cards": new_cards,
        "failed_or_review": [item for item in batch_results if item["status"] != "complete"],
        "index": index_result,
    }
    base = workspace / "reports" / "continuous" / f"stage-{stage_number:03d}"
    atomic_dump(base.with_suffix(".json"), report)
    failed = report["failed_or_review"]
    markdown = (
        f"# 连续提取阶段 {stage_number:03d}\n\n"
        f"- 本批完成章节数：{report['batch_completed']}\n"
        f"- 累计完成章节数：{report['cumulative_completed']}\n"
        f"- 剩余章节数：{report['remaining']}\n"
        f"- 新增知识卡片数：{new_cards}\n"
        f"- 原文核查：{new_cards}/{new_cards} 逐字匹配\n"
        f"- 失败和待复核任务：{len(failed)}\n"
        f"- 检索索引：已更新，共 {index_result.get('indexed', 0)} 张卡片\n"
    )
    base.with_suffix(".md").parent.mkdir(parents=True, exist_ok=True)
    base.with_suffix(".md").write_text(markdown, encoding="utf-8")
    return report


def run(workspace: Path, worker, batch_size=20, max_retries=3, max_chapters=None):
    workspace = Path(workspace).resolve()
    started = now()
    completed_this_run = 0
    recovered_this_run = 0
    cards_this_run = 0
    stage_number = len(list((workspace / "reports" / "continuous").glob("stage-*.json"))) + 1
    stop_reason = None
    processed_unique = 0

    while True:
        pending = task_paths(workspace)
        if max_chapters is not None:
            allowance = max_chapters - processed_unique
            if allowance <= 0:
                stop_reason = "max_chapters_reached"
                break
            pending = pending[:allowance]
        batch = pending[:batch_size]
        if not batch:
            break
        results = []
        batch_cards = 0
        global_block = False
        for task_path in batch:
            task = load(task_path)
            chapter = chapter_for(workspace, task)
            recovered = recover_task(workspace, task_path, task, chapter)
            if recovered:
                completed_this_run += 1
                recovered_this_run += 1
                processed_unique += 1
                batch_cards += recovered
                cards_this_run += recovered
                results.append({"task": task_key(task), "status": "complete", "recovered": True, "cards": recovered})
                continue
            first_attempt = int(task.get("attempt_count", 0)) + 1
            success = False
            for attempt in range(first_attempt, max_retries + 1):
                task["attempt_count"] = attempt
                task["status"] = "retry" if attempt > 1 else "pending"
                atomic_dump(task_path, task)
                try:
                    response = worker(task, chapter, attempt)
                    count = commit_success(workspace, task_path, task, chapter, response, attempt)
                    completed_this_run += 1
                    batch_cards += count
                    cards_this_run += count
                    results.append({"task": task_key(task), "status": "complete", "cards": count, "attempts": attempt})
                    success = True
                    break
                except UnrecoverableEnvironmentError as exc:
                    task["status"] = "pending"
                    task["last_error"] = str(exc)
                    atomic_dump(task_path, task)
                    stop_reason = str(exc)
                    global_block = True
                    results.append({"task": task_key(task), "status": "blocked", "error": str(exc)})
                    break
                except Exception as exc:
                    task["last_error"] = str(exc)
                    task["status"] = "failed" if attempt >= max_retries else "retry"
                    if attempt >= max_retries:
                        task["failed_at"] = now()
                    atomic_dump(task_path, task)
            processed_unique += 1
            if not success and not global_block and task.get("status") == "failed":
                results.append({"task": task_key(task), "status": "failed", "error": task.get("last_error")})
            if global_block:
                break
        index_result = rebuild_index(workspace)
        write_stage_report(workspace, stage_number, results, batch_cards, index_result)
        stage_number += 1
        if global_block:
            break

    counts = _counts(workspace)
    result = {
        "status": "complete" if counts["pending"] == 0 and counts["failed"] == 0 else "paused",
        "started_at": started, "finished_at": now(),
        "completed_this_run": completed_this_run,
        "recovered_existing": recovered_this_run,
        "new_cards_this_run": cards_this_run,
        "chapters_complete": counts["complete"], "remaining": counts["pending"],
        "failed_total": counts["failed"], "stop_reason": stop_reason,
    }
    atomic_dump(workspace / "state" / "continuous-run.json", result)
    return result


def _is_global_failure(message):
    lowered = message.lower()
    markers = (
        "rate limit", "usage limit", "quota", "not logged in", "unauthorized",
        "authentication", "credit", "billing", "connection refused",
        "unexpected argument", "unrecognized option", "invalid schema", "invalid_json_schema",
    )
    return any(marker in lowered for marker in markers)


def make_codex_worker(skill_root: Path, workspace: Path, model=None, timeout=1800):
    executable = shutil.which("codex")
    if not executable:
        raise UnrecoverableEnvironmentError("Codex CLI is not installed or not on PATH")
    schema = skill_root / "schemas" / "extraction-response.schema.json"
    output_dir = workspace / "continuous" / "model-output"
    log_dir = workspace / "continuous" / "logs"

    def worker(task, chapter, attempt):
        output = output_dir / task["book_id"] / f'{task["chapter_id"]}.attempt-{attempt}.json'
        log = log_dir / task["book_id"] / f'{task["chapter_id"]}.attempt-{attempt}.log'
        output.parent.mkdir(parents=True, exist_ok=True)
        log.parent.mkdir(parents=True, exist_ok=True)
        chapter_file = workspace / "books" / task["book_id"] / "chapters.json"
        prompt = f"""调用当前项目的 book-knowledge Skill，仅执行一个只读的章节深度提取任务。

任务：书籍 {task['book_id']}，单元 {task['chapter_id']}，标题《{chapter.get('title', '')}》。
完整章节位于：{chapter_file}
规则位于：{skill_root / 'references' / 'extraction_protocol.md'}
卡片规范位于：{skill_root / 'schemas' / 'card.schema.json'}

必须完整阅读 chapters.json 中 id={task['chapter_id']} 的 text，不得只看开头或摘要。提取核心观点、论证逻辑、真实案例、反常识认知、方法论、现实痛点、适用边界。每张卡只表达一个可复用命题，并使用不超过120字的逐字原文 quote 及相对于该 chapter text 的 quote_start/quote_end。严格区分 author_view、book_reported_fact、ai_inference；AI推论必须明确标记且仍要用原文锚定。无法获得原文支持的内容不要生成。verification_status 固定写 pending，最终核查由本地程序完成。所有 Schema 字段都要提供；不适用的 common_assumption、surprising_claim 可写空字符串。

卡片 ID 必须使用 {task['book_id']}:{task['chapter_id']}:C01 起的全局格式。返回符合指定输出 Schema 的单个 JSON 对象。不要修改任何文件，不要调用 Codex、脚本或其他 Skill，不要生成短视频文案，不要处理其他章节。"""
        command = [
            executable, "--ask-for-approval", "never", "exec", "-",
            "--ephemeral", "--skip-git-repo-check", "--sandbox", "read-only",
            "--output-schema", str(schema), "--output-last-message", str(output),
            "--color", "never", "-C", str(skill_root),
        ]
        if model:
            command.extend(["--model", model])
        completed = subprocess.run(
            command, input=prompt, capture_output=True, text=True,
            encoding="utf-8", errors="replace", timeout=timeout,
        )
        log.write_text(completed.stdout + "\n--- STDERR ---\n" + completed.stderr, encoding="utf-8")
        if completed.returncode or not output.exists():
            message = (completed.stderr or completed.stdout or "Codex worker returned no output").strip()
            if _is_global_failure(message):
                raise UnrecoverableEnvironmentError(message[-1200:])
            raise RuntimeError(message[-1200:])
        try:
            return load(output)
        except (OSError, ValueError, json.JSONDecodeError) as exc:
            raise RuntimeError(f"invalid model JSON: {exc}") from exc

    return worker


class RunLock:
    def __init__(self, path: Path):
        self.path = path
        self.handle = None

    def __enter__(self):
        self.path.parent.mkdir(parents=True, exist_ok=True)
        try:
            self.handle = os.open(str(self.path), os.O_CREAT | os.O_EXCL | os.O_WRONLY)
        except FileExistsError as exc:
            raise RuntimeError(f"another continuous run may be active: {self.path}") from exc
        os.write(self.handle, json.dumps({"pid": os.getpid(), "started_at": now()}).encode("utf-8"))
        return self

    def __exit__(self, exc_type, exc, traceback):
        if self.handle is not None:
            os.close(self.handle)
        self.path.unlink(missing_ok=True)


def cli(argv=None):
    parser = argparse.ArgumentParser()
    parser.add_argument("--workspace", default="workspace")
    parser.add_argument("--batch-size", type=int, default=20)
    parser.add_argument("--max-retries", type=int, default=3)
    parser.add_argument("--max-chapters", type=int)
    parser.add_argument("--model")
    parser.add_argument("--timeout", type=int, default=1800)
    args = parser.parse_args(argv)
    workspace = Path(args.workspace).expanduser().resolve()
    skill_root = Path(__file__).resolve().parents[1]
    worker = make_codex_worker(skill_root, workspace, model=args.model, timeout=args.timeout)
    with RunLock(workspace / "state" / "continuous.lock"):
        result = run(
            workspace, worker=worker, batch_size=args.batch_size,
            max_retries=args.max_retries, max_chapters=args.max_chapters,
        )
    print(json.dumps(result, ensure_ascii=False, indent=2))
    return 0 if result["status"] == "complete" else 2


if __name__ == "__main__":
    raise SystemExit(cli())
