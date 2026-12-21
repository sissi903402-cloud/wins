import pathlib
import re
import unittest


ROOT = pathlib.Path(__file__).resolve().parents[1]


class StoryHookContractTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        def read_or_empty(path):
            return path.read_text(encoding="utf-8") if path.exists() else ""

        cls.skill = read_or_empty(ROOT / "SKILL.md")
        cls.maintenance = read_or_empty(ROOT / "references" / "maintenance.md")
        cls.openai = read_or_empty(ROOT / "agents" / "openai.yaml")

    def test_discovery_targets_real_person_story_hooks(self):
        self.assertRegex(self.skill, r"name:\s*story-hook")
        self.assertRegex(self.skill, r"description:\s*Use when")
        self.assertRegex(self.skill, r"真实人物故事")

    def test_is_independent_and_only_outputs_opening_voiceover_hooks(self):
        self.assertRegex(self.skill, r"独立")
        self.assertRegex(self.skill, r"只(?:负责|输出)[^\n]*开头口播 Hook")
        self.assertRegex(self.skill, r"不(?:负责|输出)[^\n]*第一帧[^\n]*视觉[^\n]*分镜[^\n]*完整正文")
        self.assertRegex(self.skill, r"不依赖[^\n]*故事号爆[^\n]*story-strategy-kb[^\n]*hook-skill")

    def test_feeding_requires_display_then_explicit_persistence_approval(self):
        self.assertRegex(self.maintenance, r"拟入库结构卡")
        self.assertRegex(self.maintenance, r"只在聊天中展示")
        self.assertRegex(self.maintenance, r"不得[^\n]*持久化")
        self.assertRegex(self.maintenance, r"确认入库")
        self.assertRegex(self.maintenance, r"允许本次使用[^\n]*确认入库[^\n]*两个独立")

    def test_no_match_requires_temporary_structure_approval_before_generation(self):
        self.assertRegex(self.skill, r"现有库无合适结构")
        self.assertRegex(self.skill, r"临时[^\n]*结构")
        self.assertRegex(self.skill, r"确认[^\n]*本次使用[^\n]*才能[^\n]*生成")

    def test_generation_contract_exposes_structure_and_fulfillment(self):
        for label in ["Hook 口播文案", "结构 ID", "适配理由", "延迟的信息", "正文兑现要求", "风险提示"]:
            self.assertIn(label, self.skill)
        self.assertRegex(self.skill, r"默认[^\n]*10[^\n]*首选推荐")

    def test_hook_is_a_complete_zero_context_opening_unit(self):
        self.assertRegex(self.skill, r"完整开场单元")
        self.assertRegex(self.skill, r"零背景|没有看过前文|第一次刷到")
        self.assertRegex(self.skill, r"好奇缺口[^\n]*理解缺口")

    def test_opening_shape_is_source_adaptive_instead_of_a_fixed_sentence_or_beat_formula(self):
        self.assertRegex(self.skill, r"不(?:设置|规定|采用)[^\n]*固定句数")
        self.assertRegex(self.skill, r"hookOpeningPlan")
        self.assertRegex(self.skill, r"fixedSentenceFormulaApplied[^\n]*false")
        self.assertRegex(self.skill, r"fixedBeatOrderApplied[^\n]*false")
        self.assertRegex(self.skill, r"一句话[^\n]*多个功能|一个口播单元[^\n]*多个功能")

    def test_language_expression_is_orally_audited_with_real_evidence(self):
        self.assertRegex(self.skill, r"languageExpressionRecord")
        self.assertRegex(self.skill, r"oralUnits")
        self.assertRegex(self.skill, r"逐字重建[^\n]*Hook")
        self.assertRegex(self.skill, r"具体动词")
        self.assertRegex(self.skill, r"一遍[^\n]*听懂")
        self.assertRegex(self.skill, r"同一个讲述者|同一[^\n]*口吻")
        self.assertRegex(self.skill, r"AI[^\n]*(?:整齐|对仗)|对仗[^\n]*AI")

    def test_candidate_language_moves_vary_without_banning_natural_emphasis(self):
        self.assertRegex(self.skill, r"不是禁词|不(?:是|作)为禁词")
        self.assertRegex(self.skill, r"同一[^\n]*(?:套话|强调句|转折)[^\n]*(?:多条|反复)")
        self.assertRegex(self.skill, r"结果[^\n]*动作[^\n]*物件[^\n]*关系|结果[^\n]*物件[^\n]*关系")

    def test_source_comparison_uses_specific_language_dimensions(self):
        for dimension in ["自然口语", "具体动词", "听觉清晰", "情绪力度", "正文口吻"]:
            self.assertIn(dimension, self.skill)

    def test_uses_plain_language_directly_instead_of_jargon_then_translation(self):
        self.assertRegex(self.skill, r"大白话")
        self.assertRegex(self.skill, r"不[^\n]*先[^\n]*术语[^\n]*再[^\n]*(?:解释|翻译)")
        self.assertRegex(self.skill, r"前两句[^\n]*专名")

    def test_each_candidate_carries_a_body_bridge_and_source_level_comparison(self):
        for label in ["Hook 最后一句", "正文下一句", "追踪问题", "兑现位置"]:
            self.assertIn(label, self.skill)
        self.assertRegex(self.skill, r"参考爆款[^\n]*完整开头")
        self.assertRegex(self.skill, r"明显更弱[^\n]*整批重做")

    def test_series_episodes_each_have_an_independent_cold_open(self):
        self.assertRegex(self.skill, r"上篇[^\n]*下篇|上、中、下")
        self.assertRegex(self.skill, r"独立冷启动")
        self.assertRegex(self.skill, r"上集说到")

    def test_closes_cold_open_boundary_ambiguities(self):
        self.assertRegex(self.skill, r"反常[^\n]*(?:事实异常|常识预期|过程转折)")
        self.assertRegex(self.skill, r"正文承接[^\n]*内部")
        self.assertRegex(self.skill, r"默认[^\n]*不[^\n]*展示")
        self.assertRegex(self.skill, r"史料[^\n]*粒度")
        self.assertRegex(self.skill, r"缩小[^\n]*追踪问题|调整[^\n]*追踪问题")

    def test_ui_metadata_uses_story_hook_name_and_explicit_default_prompt(self):
        self.assertRegex(self.openai, r'display_name:\s*"Story Hook"')
        self.assertRegex(self.openai, r'short_description:\s*"[^"\n]{25,64}"')
        self.assertRegex(self.openai, r'default_prompt:\s*"[^"]*\$story-hook[^"]*"')


if __name__ == "__main__":
    unittest.main()
