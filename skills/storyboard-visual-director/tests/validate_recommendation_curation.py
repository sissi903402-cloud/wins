from pathlib import Path

import yaml


ROOT = Path(__file__).resolve().parents[1]
V2 = ROOT / "knowledge" / "visual_style_v2"


def read(path: Path) -> str:
    return path.read_text(encoding="utf-8")


catalog = yaml.safe_load(read(V2 / "catalog.yaml"))
registry = yaml.safe_load(read(V2 / "style_engine" / "recommendation_families.yaml"))
catalog_ids = {item["style_id"] for item in catalog["styles"]}

tiers = {
    "core_base": set(registry["core_base_styles"]),
    "conditional_base": set(registry["conditional_base_variants"]),
    "core_overlay": set(registry["core_overlays"]),
    "conditional_overlay": set(registry["conditional_overlay_variants"]),
}

assert len(tiers["core_base"]) == 31
assert len(tiers["conditional_base"]) == 10
assert len(tiers["core_overlay"]) == 7
assert len(tiers["conditional_overlay"]) == 2

assigned = set()
for ids in tiers.values():
    assert not (assigned & ids), assigned & ids
    assigned |= ids
assert assigned == catalog_ids

must_be_core = {"VS0101", "VS0203", "VS0405", "VS0409", "VS0410", "VS0309"}
assert must_be_core <= tiers["core_base"]

expected_variants = {
    "VS0103": "VS0101",
    "VS0104": "VS0101",
    "VS0106": "VS0102",
    "VS0107": "VS0102",
    "VS0108": "VS0102",
    "VS0201": "VS0203",
    "VS0202": "VS0203",
    "VS0206": "VS0205",
    "VS0408": "VS0407",
    "VS0505": "VS0501",
}
for variant_id, parent_id in expected_variants.items():
    entry = registry["conditional_base_variants"][variant_id]
    assert entry["replaces"] == parent_id
    assert entry["triggers"]

assert registry["conditional_overlay_variants"]["VS0606"]["replaces"] in {"VS0602", "VS0603"}
assert registry["conditional_overlay_variants"]["VS0608"]["replaces"] == "VS0604"

family_by_style = registry["family_by_style"]
assert set(family_by_style) == catalog_ids
assert family_by_style["VS0101"] == family_by_style["VS0103"] == family_by_style["VS0104"]
assert family_by_style["VS0407"] == family_by_style["VS0408"]

decision_engine = read(V2 / "style_engine" / "style_decision_engine.md")
for required in (
    "recommendation_families.yaml",
    "同一风格家族最多进入一个方向",
    "条件变体只有命中其明确触发条件",
    "不得物理删除",
):
    assert required in decision_engine, required

skill = read(ROOT / "SKILL.md")
assert "recommendation_families.yaml" in skill
assert "31个核心基础风格" in read(V2 / "STYLE_INDEX.md")

print("PASS: 31 core bases, 10 conditional base variants, 7 overlays, 2 conditional overlay variants, and family-diverse recommendations")
