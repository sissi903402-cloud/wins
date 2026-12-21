from pathlib import Path


SKILL_ROOT = Path(__file__).resolve().parents[1]


def parse_frontmatter(path: Path) -> dict[str, str]:
    text = path.read_text(encoding="utf-8")
    assert text.startswith("---\n")
    _, block, _ = text.split("---", 2)
    fields: dict[str, str] = {}
    for line in block.strip().splitlines():
        key, value = line.split(":", 1)
        fields[key.strip()] = value.strip().strip('"')
    return fields


def test_skill_entrypoint_is_discoverable() -> None:
    fields = parse_frontmatter(SKILL_ROOT / "SKILL.md")
    assert fields["name"] == "resume-workflow-orchestrator"
    assert fields["description"].startswith("Use when ")
    assert len(fields["description"]) < 500


def test_schema_reference_is_packaged() -> None:
    assert (SKILL_ROOT / "references" / "schemas.md").is_file()


def test_interview_and_subskill_contracts_are_complete() -> None:
    interview = (SKILL_ROOT / "references" / "interview-truth.md").read_text(encoding="utf-8")
    assert "没有相关经历" in interview and "其他：____" in interview
    assert "立即跳过" in interview and "原始逐轮问答不归档" in interview
    assert all(item in interview for item in ("场景", "行动", "规模", "结果", "数字依据"))

    contracts = (SKILL_ROOT / "references" / "subskill-contracts.md").read_text(encoding="utf-8")
    for name in (
        "job-description-analyzer", "resume-version-manager", "resume-tailor", "resume-bullet-writer",
        "resume-quantifier", "resume-section-builder", "resume-ats-optimizer", "resume-formatter", "documents",
    ):
        section = contracts.split(f"## {name}", 1)[1].split("\n## ", 1)[0]
        assert all(label in section for label in ("Input", "Output", "Forbidden", "Source IDs"))


def test_interview_defaults_to_one_round_batch_per_ability_point() -> None:
    interview = (SKILL_ROOT / "references" / "interview-truth.md").read_text(encoding="utf-8")
    assert "默认批量提问" in interview
    assert "一次列出该能力点剩余的全部必要问题" in interview
    assert "只有答案冲突、关键字段缺失或数字依据不清时才补问" in interview
    assert "每个问题使用编号" in interview


def test_batch_interview_prefills_sources_and_uses_concrete_choices() -> None:
    interview = (SKILL_ROOT / "references" / "interview-truth.md").read_text(encoding="utf-8")
    assert "先用原简历和已确认事实预填" in interview
    assert "不得重复询问已有事实" in interview
    assert "抽象问题必须转换为具体选项" in interview
    assert "解释术语" in interview


def test_batch_packet_keeps_every_fact_field_visible_and_answerable() -> None:
    interview = (SKILL_ROOT / "references" / "interview-truth.md").read_text(encoding="utf-8")
    assert "完整问题包必须覆盖" in interview
    assert "已知字段也要以确认或更正项展示" in interview
    assert "每题同时提供具体选项和可填写的补充栏" in interview
    assert all(field in interview for field in ("背景", "任务", "行动", "规模", "结果", "数字依据"))


def test_visual_word_approval_contract_is_packaged() -> None:
    visual = (SKILL_ROOT / "references" / "visual-delivery.md").read_text(encoding="utf-8")
    assert "TEXT_APPROVED" in visual and "LAYOUT_CHANGE_PENDING" in visual
    assert all(item in visual for item in ("照片", "主色", "色块", "整体气质", "每一页渲染"))
    assert "WORD_VERIFICATION_FAILED" in visual and "VERIFIED" in visual
