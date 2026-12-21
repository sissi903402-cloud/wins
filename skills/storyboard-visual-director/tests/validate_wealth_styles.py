from pathlib import Path

import yaml


ROOT = Path(__file__).resolve().parents[1]
V2 = ROOT / "knowledge" / "visual_style_v2"


def read(path: Path) -> str:
    return path.read_text(encoding="utf-8")


catalog = yaml.safe_load(read(V2 / "catalog.yaml"))
by_name = {item["name"]: item for item in catalog["styles"]}

assert catalog["count"] == 50
assert len(catalog["styles"]) == 50
assert "财富黑板隐喻漫画" in by_name
assert "灰调厚涂经济寓言" in by_name
assert "复古手绘财富寓言漫画" in by_name

blackboard = read(V2 / by_name["财富黑板隐喻漫画"]["path"])
for required in (
    "少量关键口播文字",
    "粗粝手写粉笔",
    "构图完全服从对应分镜",
    "参考样例仅用于识别",
    "不得复刻其构图",
    "不把完整口播写入画面",
):
    assert required in blackboard, required

gray_impasto = read(V2 / by_name["灰调厚涂经济寓言"]["path"])
for required in (
    "灰黑、米白、旧棕",
    "克制金色",
    "人与财富系统之间的关系",
    "不固定人物连续",
    "避免每幅都出现深坑、孤独男人和金币",
):
    assert required in gray_impasto, required

paper_cartoon = read(V2 / by_name["复古手绘财富寓言漫画"]["path"])
for required in (
    "米白旧纸",
    "粗黑手绘轮廓",
    "Q版大眼人物",
    "画面与中文文字在同一次生成中完成",
    "只能从当前镜头对应口播中提炼",
    "必须与画面中的人物动作、物件或事件直接对应",
    "不得复刻参考图构图",
    "不固定文字位置、标签框或版式",
):
    assert required in paper_cartoon, required

skill = read(ROOT / "SKILL.md")
assert "默认禁止可读文字" in skill
assert "所选风格正文明确要求画面文字" in skill
assert "只从对应分镜旁白提炼" in skill

negative_rules = read(V2 / "rules" / "negative_rules.md")
assert "文字型风格例外" in negative_rules
assert "未指定文字内容" in negative_rules

output_template = read(ROOT / "templates" / "output.md")
assert "所选风格正文明确要求画面文字" in output_template
assert "少量关键词或短语" in output_template

settings = yaml.safe_load(read(ROOT / "config" / "settings.yaml"))
knowledge_catalog = yaml.safe_load(read(ROOT / "knowledge" / "catalog.yaml"))
assert settings["style_count"] == 50
assert knowledge_catalog["style_count"] == 50
assert "本包共50条" in read(V2 / "STYLE_INDEX.md")
assert "50种视觉风格" in read(ROOT / "agents" / "openai.yaml")
assert "从50个名字中盲选" in read(V2 / "style_engine" / "style_decision_engine.md")

print("PASS: wealth styles, adaptive composition, narration-grounded text, and 50-style metadata")
