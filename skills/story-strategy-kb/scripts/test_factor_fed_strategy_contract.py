from pathlib import Path


ROOT = Path(__file__).resolve().parents[1]
skill = (ROOT / "SKILL.md").read_text(encoding="utf-8")
contract = (ROOT / "references" / "output-contract.md").read_text(encoding="utf-8")
local_use = (ROOT / "references" / "local-use.md").read_text(encoding="utf-8")
combined = "\n".join([skill, contract, local_use])

for phrase in [
    "standalone_three",
    "factor_fed_replication",
    "factorAbsorptionRecord",
    "sourceEvidence",
    "normalizedMechanism",
    "factCondition",
    "transferableFunction",
    "forbiddenImitation",
    "downstreamPlacements",
    "fitConclusion",
    "knowledge_guided",
    "direct_factor_translation",
    "absorptionRevision",
]:
    assert phrase in combined, f"factor-fed contract missing: {phrase}"

assert "独立调用" in combined and "恰好3套" in combined
assert "因子供给复刻" in combined and "恰好4套" in combined
assert combined.index("factorAbsorptionRecord") < combined.index("direct_factor_translation")
assert "A／B／C" in combined and "D" in combined
assert "未经用户明确确认" in combined and "不得写入" in combined

print("factor-fed strategy contract: PASS")
