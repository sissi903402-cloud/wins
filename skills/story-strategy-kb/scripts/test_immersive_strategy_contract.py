from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
skill = (ROOT / "SKILL.md").read_text(encoding="utf-8")
profile = (ROOT / "references" / "account-profile.md").read_text(encoding="utf-8")
contract = (ROOT / "references" / "output-contract.md").read_text(encoding="utf-8")

for phrase in ["动态心理预算", "艺术化心理", "政治态度", "秘密计划", "临终遗言", "不改变事实链", "互动可选"]:
    assert phrase in profile, f"account profile missing: {phrase}"

for phrase in ["source_narrative_fingerprint", "immersive_strategy_constraints", "psychology_budget_basis", "anti_recap_constraints", "storyability_requirements", "standalone_three", "整组三套", "最多3轮", "不得静默改变"]:
    assert phrase in skill, f"skill routing missing: {phrase}"

for phrase in ["strategyId", "strategySignature", "leadPlan", "sceneEntryMechanism", "trackingQuestion", "narrativeEngine", "informationReleasePattern", "developmentMechanismPlan", "changeProgressionRule", "candidateSpecificFactsDeferred", "fixedActionObstacleFormulaApplied", "narrativeDriven", "hookPromisePayoff", "backgroundReleaseRule", "properNounStaging", "psychologyBudgetRule", "antiRecapRule", "endingImage", "storyabilityConditions", "invalidWhen", "compatible"]:
    assert phrase in contract, f"output contract missing: {phrase}"

assert "历史复盘" in contract and "不得作为" in contract
assert "禁止继续输出旧" in contract and "actionNodes" in contract and "obstacleProgression" in contract and "actionDriven" in contract
print("immersive strategy contract: PASS")
