import argparse
import copy
import hashlib
import json
import os
import re
import sys
import tempfile
import uuid
from contextlib import contextmanager
from datetime import datetime, timezone
from pathlib import Path

LIBRARIES = ["爆款案例研究", "可迁移爆款因子", "图书商品转化机制", "平台与数据反馈"]
RECORD_TYPES = ["case_study", "factor", "conversion_mechanism", "performance_feedback"]
COLLECTIONS = {
    "case_study": "case_studies",
    "factor": "factors",
    "conversion_mechanism": "conversion_mechanisms",
    "performance_feedback": "performance_feedback",
}
LIBRARY_FOR = dict(zip(RECORD_TYPES, LIBRARIES))
PREFIXES = {"case_study": "C", "factor": "F", "conversion_mechanism": "T", "performance_feedback": "P"}
PLATFORMS = {"douyin", "wechat_channels", "xiaohongshu", "kuaishou", "cross_platform", "unknown"}
EVIDENCE_LEVELS = {"hypothesis", "observed", "replicated"}
PRICE_PATTERN = re.compile(r"价格|低价|便宜|折扣|优惠|满减|包邮|免邮|到手价|性价比|price|discount|free shipping", re.I)
BASE_FIELDS = {"record_type", "title", "summary", "source_refs", "evidence_level", "platforms", "details", "tags", "related_ids"}


def require(condition, message):
    if not condition:
        raise ValueError(message)


def text(value):
    return isinstance(value, str) and bool(value.strip())


def now():
    return datetime.now(timezone.utc).isoformat()


def canonical(value):
    return json.dumps(value, ensure_ascii=False, sort_keys=True, separators=(",", ":"))


def digest(value):
    return hashlib.sha256(canonical(value).encode("utf-8")).hexdigest()


def contains_price(value):
    if isinstance(value, str):
        return bool(PRICE_PATTERN.search(value))
    if isinstance(value, list):
        return any(contains_price(item) for item in value)
    if isinstance(value, dict):
        return any(contains_price(item) for item in value.values())
    return False


def empty_state():
    state = {
        "schema_version": 1,
        "revision": 0,
        "libraries": list(LIBRARIES),
        "case_studies": [],
        "factors": [],
        "conversion_mechanisms": [],
        "performance_feedback": [],
        "proposals": {},
        "history": [],
        "index": {"records": {}, "titles": {}},
    }
    return state


def index_for(state):
    records = {}
    titles = {}
    for kind in RECORD_TYPES:
        for record in state[COLLECTIONS[kind]]:
            records[record["id"]] = {"record_type": kind, "title": record["title"], "library": LIBRARY_FOR[kind]}
            titles[f"{kind}:{record['title'].strip().casefold()}"] = record["id"]
    return {"records": records, "titles": titles}


def validate_source_refs(value):
    require(isinstance(value, list) and value, "source_refs不能为空")
    for item in value:
        require(isinstance(item, dict) and set(item) == {"ref", "note"} and text(item["ref"]) and text(item["note"]), "source_refs需要ref和note")


def validate_record(record, stored=False):
    require(isinstance(record, dict), "记录必须是对象")
    allowed = BASE_FIELDS | ({"id", "revision", "updated_at"} if stored else set())
    require(set(record) == allowed, f"记录字段无效: {set(record) ^ allowed}")
    require(record["record_type"] in RECORD_TYPES, "record_type无效")
    require(text(record["title"]) and text(record["summary"]), "title和summary不能为空")
    validate_source_refs(record["source_refs"])
    require(record["evidence_level"] in EVIDENCE_LEVELS, "evidence_level无效")
    require(isinstance(record["platforms"], list) and record["platforms"] and set(record["platforms"]) <= PLATFORMS, "platforms无效")
    require(isinstance(record["details"], dict) and record["details"], "details不能为空")
    require(isinstance(record["tags"], list) and all(text(item) for item in record["tags"]), "tags必须是字符串列表")
    require(isinstance(record["related_ids"], list) and all(text(item) for item in record["related_ids"]), "related_ids必须是字符串列表")
    if record["record_type"] == "conversion_mechanism":
        require(not contains_price(record), "图书商品转化机制不得包含价格型理由")
    if stored:
        prefix = PREFIXES[record["record_type"]]
        require(re.fullmatch(prefix + r"\d{6,}", record["id"]) is not None, "记录ID无效")
        require(type(record["revision"]) is int and record["revision"] >= 1 and text(record["updated_at"]), "记录版本无效")


def validate_state(state):
    require(isinstance(state, dict) and set(state) == set(empty_state()), "知识库状态结构错误")
    require(state["schema_version"] == 1 and state["libraries"] == LIBRARIES, "知识库版本或四库注册表无效")
    require(type(state["revision"]) is int and state["revision"] >= 0, "知识库revision无效")
    require(isinstance(state["proposals"], dict) and isinstance(state["history"], list), "提案或历史无效")
    all_ids = set()
    for kind in RECORD_TYPES:
        collection = state[COLLECTIONS[kind]]
        require(isinstance(collection, list), f"{COLLECTIONS[kind]}必须是列表")
        titles = set()
        for record in collection:
            validate_record(record, True)
            require(record["record_type"] == kind, "记录类型与集合不一致")
            normalized = record["title"].strip().casefold()
            require(record["id"] not in all_ids and normalized not in titles, "正式记录ID或标题重复")
            all_ids.add(record["id"]); titles.add(normalized)
    for kind in RECORD_TYPES:
        for record in state[COLLECTIONS[kind]]:
            require(set(record["related_ids"]) <= all_ids, "related_ids引用不存在")
    require(state["index"] == index_for(state), "索引不一致")
    for proposal_id, proposal in state["proposals"].items():
        require(isinstance(proposal, dict) and proposal.get("id") == proposal_id, "提案记录无效")
        require(proposal.get("status") in {"pending", "approved", "superseded"}, "提案状态无效")
        require(proposal.get("digest") == digest(proposal.get("operations")), "提案digest不匹配")


class Store:
    def __init__(self, root):
        self.root = Path(root).resolve()
        self.path = self.root / "knowledge" / "state.json"

    def read(self):
        try:
            state = json.loads(self.path.read_text(encoding="utf-8-sig"))
            validate_state(state)
            return state
        except (OSError, json.JSONDecodeError, TypeError, KeyError, ValueError) as exc:
            raise ValueError(f"读取或校验知识库失败，未执行覆盖: {exc}") from exc

    @contextmanager
    def lock(self):
        lock_path = self.path.parent / ".write.lock"
        try:
            fd = os.open(str(lock_path), os.O_CREAT | os.O_EXCL | os.O_WRONLY, 0o600)
        except FileExistsError as exc:
            raise ValueError("知识库正被写入或存在残留锁") from exc
        try:
            os.write(fd, str(os.getpid()).encode("ascii")); os.close(fd); fd = None
            yield
        finally:
            if fd is not None:
                os.close(fd)
            lock_path.unlink(missing_ok=True)

    def write(self, state):
        validate_state(state)
        backup_dir = self.path.parent / "backups"; backup_dir.mkdir(exist_ok=True)
        backup = backup_dir / (datetime.now(timezone.utc).strftime("%Y%m%dT%H%M%S%f") + "-" + uuid.uuid4().hex[:8] + ".json")
        backup.write_bytes(self.path.read_bytes())
        fd, temp_path = tempfile.mkstemp(prefix=".state-", suffix=".tmp", dir=str(self.path.parent))
        try:
            with os.fdopen(fd, "w", encoding="utf-8", newline="\n") as stream:
                json.dump(state, stream, ensure_ascii=False, indent=2); stream.write("\n"); stream.flush(); os.fsync(stream.fileno())
            os.replace(temp_path, self.path)
        finally:
            if os.path.exists(temp_path): os.unlink(temp_path)
        return backup

    def check_summary(self):
        state = self.read()
        return {"ok": True, "schema_version": 1, "revision": state["revision"], **{COLLECTIONS[kind]: len(state[COLLECTIONS[kind]]) for kind in RECORD_TYPES}, "pending": sum(item["status"] == "pending" for item in state["proposals"].values())}

    def menu(self):
        state = self.read()
        return [{"library": LIBRARY_FOR[kind], "records": state[COLLECTIONS[kind]]} for kind in RECORD_TYPES]

    def search(self, query):
        require(text(query), "检索词不能为空")
        needle = query.strip().casefold(); results = []
        state = self.read()
        for kind in RECORD_TYPES:
            for record in state[COLLECTIONS[kind]]:
                if needle in canonical(record).casefold():
                    results.append({"record_type": kind, "id": record["id"], "library": LIBRARY_FOR[kind], "title": record["title"]})
        return results

    def show(self, record_id):
        state = self.read()
        for kind in RECORD_TYPES:
            for record in state[COLLECTIONS[kind]]:
                if record["id"] == record_id: return record
        raise ValueError("记录不存在")

    def pending(self):
        return [item for item in self.read()["proposals"].values() if item["status"] == "pending"]

    def _simulate(self, state, operations):
        require(isinstance(operations, list) and operations, "operations不能为空")
        candidate = copy.deepcopy(state); changes = []
        next_ids = {kind: max([int(record["id"][1:]) for record in candidate[COLLECTIONS[kind]]] + [0]) + 1 for kind in RECORD_TYPES}
        for operation in operations:
            require(isinstance(operation, dict) and operation.get("op") in {"add", "update"}, "操作类型无效")
            kind = operation.get("record_type"); require(kind in RECORD_TYPES, "record_type无效")
            expected = {"op", "record_type", "record"} if operation["op"] == "add" else {"op", "record_type", "record", "id", "expected_revision"}
            require(set(operation) == expected, "操作字段无效")
            record = copy.deepcopy(operation["record"]); validate_record(record)
            require(record["record_type"] == kind, "记录类型与操作不一致")
            collection = candidate[COLLECTIONS[kind]]
            if operation["op"] == "add":
                require(all(item["title"].strip().casefold() != record["title"].strip().casefold() for item in collection), "同类型标题重复")
                record.update(id=f"{PREFIXES[kind]}{next_ids[kind]:06d}", revision=1, updated_at=now()); next_ids[kind] += 1
                before = None; collection.append(record)
            else:
                before = next((item for item in collection if item["id"] == operation["id"]), None)
                require(before is not None, "更新目标不存在")
                require(before["revision"] == operation["expected_revision"], "目标修订号已改变")
                require(all(source in record["source_refs"] for source in before["source_refs"]), "不得删除旧来源")
                require(all(related in record["related_ids"] for related in before["related_ids"]), "不得删除旧关联")
                record.update(id=before["id"], revision=before["revision"] + 1, updated_at=now())
                collection.remove(before); collection.append(record)
            changes.append({"op": operation["op"], "record_type": kind, "before": before, "after": copy.deepcopy(record)})
        candidate["index"] = index_for(candidate); validate_state(candidate)
        return candidate, changes

    def propose(self, request):
        require(isinstance(request, dict) and set(request) == {"operations"}, "提案需要operations字段")
        with self.lock():
            state = self.read(); self._simulate(state, request["operations"])
            proposal_id = "Q" + uuid.uuid4().hex[:16]
            proposal = {"id": proposal_id, "status": "pending", "created_at": now(), "base_revision": state["revision"], "operations": copy.deepcopy(request["operations"]), "digest": digest(request["operations"])}
            state["proposals"][proposal_id] = proposal; state["revision"] += 1; state["index"] = index_for(state); self.write(state)
            return proposal

    def approve(self, proposal_id, expected_digest, confirmation):
        require(text(confirmation), "必须记录用户明确确认")
        with self.lock():
            state = self.read(); proposal = state["proposals"].get(proposal_id)
            require(proposal is not None and proposal["status"] == "pending", "提案不存在或已处理")
            require(proposal["digest"] == expected_digest == digest(proposal["operations"]), "提案digest不匹配")
            require(state["revision"] == proposal["base_revision"] + 1, "知识库修订号已改变，请重新生成提案")
            candidate, changes = self._simulate(state, proposal["operations"])
            candidate["revision"] += 1
            candidate["proposals"][proposal_id].update(status="approved", approved_at=now(), confirmation=confirmation)
            candidate["history"].append({"proposal_id": proposal_id, "digest": expected_digest, "revision": candidate["revision"], "at": now(), "confirmation": confirmation, "changes": changes})
            candidate["index"] = index_for(candidate); self.write(candidate)
            return {"proposal_id": proposal_id, "revision": candidate["revision"], "record_ids": [item["after"]["id"] for item in changes]}

    def supersede(self, proposal_id, reason):
        require(text(reason), "必须记录失效原因")
        with self.lock():
            state = self.read(); proposal = state["proposals"].get(proposal_id)
            require(proposal is not None and proposal["status"] == "pending", "提案不存在或已处理")
            proposal.update(status="superseded", superseded_at=now(), superseded_reason=reason)
            state["revision"] += 1; state["index"] = index_for(state); self.write(state)
            return {"proposal_id": proposal_id, "status": "superseded", "revision": state["revision"]}


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--root", type=Path, default=Path(__file__).resolve().parents[1])
    commands = parser.add_subparsers(dest="command", required=True)
    for name in ["check", "menu", "pending"]: commands.add_parser(name)
    search = commands.add_parser("search"); search.add_argument("query")
    show = commands.add_parser("show"); show.add_argument("id")
    propose = commands.add_parser("propose"); propose.add_argument("--file", type=Path, required=True)
    preview = commands.add_parser("preview"); preview.add_argument("id")
    approve = commands.add_parser("approve"); approve.add_argument("id"); approve.add_argument("--digest", required=True); approve.add_argument("--confirmation", required=True)
    supersede = commands.add_parser("supersede"); supersede.add_argument("id"); supersede.add_argument("--reason", required=True)
    args = parser.parse_args(); store = Store(args.root)
    try:
        if args.command == "check": result = store.check_summary()
        elif args.command == "menu": result = {"revision": store.read()["revision"], "libraries": store.menu()}
        elif args.command == "pending": result = store.pending()
        elif args.command == "search": result = store.search(args.query)
        elif args.command == "show": result = store.show(args.id)
        elif args.command == "propose": result = store.propose(json.loads(args.file.read_text(encoding="utf-8-sig")))
        elif args.command == "preview": result = store.read()["proposals"].get(args.id) or require(False, "提案不存在")
        elif args.command == "approve": result = store.approve(args.id, args.digest, args.confirmation)
        else: result = store.supersede(args.id, args.reason)
        print(json.dumps(result, ensure_ascii=False, indent=2)); return 0
    except (OSError, ValueError, KeyError, TypeError, json.JSONDecodeError) as exc:
        print(json.dumps({"ok": False, "error": str(exc)}, ensure_ascii=False), file=sys.stderr); return 1


if __name__ == "__main__":
    if hasattr(sys.stdout, "reconfigure"): sys.stdout.reconfigure(encoding="utf-8")
    if hasattr(sys.stderr, "reconfigure"): sys.stderr.reconfigure(encoding="utf-8")
    raise SystemExit(main())
