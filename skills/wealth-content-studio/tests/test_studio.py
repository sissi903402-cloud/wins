import sys, tempfile, unittest, json
from pathlib import Path
from types import SimpleNamespace
sys.path.insert(0,str(Path(__file__).resolve().parents[1]/'scripts'))
from studio import (
    discover, taskpath, STAGES, classify_trigger, create_task,
    list_tasks, latest_task, confirm_topic, reopen_planning, save_artifact_version,
    confirm_hook, reopen_hook_selection, validate_hook_options,
    confirm_source_theme,
    validate_script_brief, validate_quality_scorecard,
    cmd_advance,
)
class StudioTests(unittest.TestCase):
    def _valid_script_brief(self):
        return '''# 成稿创作简报

## 目标受众与具体处境
收入尚可但长期存不下钱的上班族。

## 单一核心观点
高频自动消费会侵占储蓄空间。

## 旧认知与新认知
旧认知：只要没有大额消费就不算乱花。\n新认知：需要审查反复自动发生的小决定。

## 底层逻辑链
小额支出反复发生 → 逐渐变成默认开销 → 可储蓄空间被持续挤压 → 应先识别重复决定。

## 解释取舍
必须解释为什么小决定会累积；不必展开术语来源；研究说明只放证据附录。

## Hook承诺与兑现
承诺解释小决定如何累积，并给出识别方法；在正文前段完成机制揭示。

## 证据与适用边界
心理账户与小额高频支出证据；不把所有储蓄困难归因于小额消费。

## 情绪与认知推进
疑惑 → 识别 → 理解 → 获得判断能力。

## 禁止扩写
不虚构人物、数字或收益结果。

## 段落推进表
| 段落 | 任务 | 新增信息 | 与上段关系 | 证据或生活映射 | Hook兑现 |
| --- | --- | --- | --- | --- | --- |
| 1 | 提出反转 | 小决定更隐蔽 | 开场 | 月底没剩钱 | 建立承诺 |
| 2 | 展示机制 | 自动放行 | 解释原因 | 日常消费 | 开始兑现 |
| 3 | 给出证据 | 心理账户 | 支撑机制 | 知识卡 | 完成核心兑现 |
| 4 | 提供判断 | 识别重复 | 导向行动 | 付款场景 | 闭环 |
'''

    def _valid_quality_report(self):
        return '''# 质量报告

## 硬性门槛
- 选题与 Hook 锁定：PASS
- 事实与出处：PASS
- 原创边界：PASS
- 平台与财富合规：PASS
- 语言与逻辑：PASS

## 成稿评分
- Hook 兑现：8/10 — 前三段解释了小决定的累积机制。
- 核心观点：8/10 — 全文围绕自动消费展开。
- 信息推进：8/10 — 每段增加场景、机制、证据或方法。
- 证据匹配：8/10 — 两项主张分别映射知识卡。
- 生活代入：8/10 — 使用上班族付款场景。
- 逻辑边界：8/10 — 未把全部储蓄问题归为消费问题。
- 口语表达：8/10 — 朗读顺畅且长短句交替。
- 结尾闭环：8/10 — 回答 Hook 并给出判断框架。

总分：64/80
结论：PASS
'''

    def test_skill_frontmatter_has_single_yaml_document(self):
        skill_path=Path(__file__).resolve().parents[1]/'SKILL.md'
        text=skill_path.read_text(encoding='utf-8')
        self.assertFalse(text.startswith('---\n---\n'))
        frontmatter=text.split('---',2)[1]
        self.assertIn('name: wealth-content-studio',frontmatter)
        self.assertIn('description:',frontmatter)

    def test_reference_deconstruction_precedes_research_and_controls_length(self):
        root=Path(__file__).resolve().parents[1]
        skill=(root/'SKILL.md').read_text(encoding='utf-8')
        workflow=(root/'references'/'workflow.md').read_text(encoding='utf-8')
        writing=(root/'references'/'writing-rules.md').read_text(encoding='utf-8')
        self.assertNotIn('默认国内抖音/视频号、90–150 秒',skill)
        self.assertNotIn('默认90–150秒口播',writing)
        self.assertRegex(skill,r'先拆解[^\n]*爆款文案')
        self.assertRegex(workflow,r'原文字数[\s\S]*预计口播时长[\s\S]*段落结构[\s\S]*信息密度[\s\S]*节奏')
        self.assertRegex(writing,r'目标字数[\s\S]*原始爆款[\s\S]*不[^\n]*固定时长')

    def test_script_brief_requires_creation_contract_and_progression_table(self):
        with tempfile.TemporaryDirectory() as tmp:
            path=Path(tmp)/'script-brief.md'
            path.write_text(self._valid_script_brief(),encoding='utf-8')
            result=validate_script_brief(path)
            self.assertGreaterEqual(result['beat_count'],4)
            self.assertIn('底层逻辑链',result['sections'])
            self.assertIn('解释取舍',result['sections'])
            path.write_text('# 成稿创作简报\n\n## 单一核心观点\n只有观点，没有推进表。',encoding='utf-8')
            with self.assertRaisesRegex(ValueError,'缺少'):
                validate_script_brief(path)

    def test_quality_scorecard_enforces_hard_gates_and_score_floor(self):
        with tempfile.TemporaryDirectory() as tmp:
            path=Path(tmp)/'quality-report.md'
            path.write_text(self._valid_quality_report(),encoding='utf-8')
            result=validate_quality_scorecard(path)
            self.assertEqual(result['total'],64)
            self.assertEqual(result['verdict'],'PASS')
            missing_language_gate=self._valid_quality_report().replace('- 语言与逻辑：PASS\n','')
            path.write_text(missing_language_gate,encoding='utf-8')
            with self.assertRaisesRegex(ValueError,'语言与逻辑'):
                validate_quality_scorecard(path)
            failing=self._valid_quality_report().replace('Hook 兑现：8/10','Hook 兑现：6/10').replace('总分：64/80','总分：62/80')
            path.write_text(failing,encoding='utf-8')
            with self.assertRaisesRegex(ValueError,'低于'):
                validate_quality_scorecard(path)

    def test_discovery(self):
        with tempfile.TemporaryDirectory() as tmp:
            p=Path(tmp)/'.agents/skills/book-knowledge';p.mkdir(parents=True)
            (p/'SKILL.md').write_text('---\nname: book-knowledge\ndescription: 电子书知识库\n---\n',encoding='utf-8')
            x=discover(tmp,[])
            self.assertTrue(any('book' in c['candidate_roles'] for c in x['candidates']))
            self.assertFalse(x['candidates'][0]['interface_verified'])
    def test_path_validation(self):
        with self.assertRaises(ValueError):taskpath('/tmp','../bad')
    def test_stages(self):
        self.assertEqual(STAGES[0],'input_received')
        self.assertEqual(
            STAGES[:STAGES.index('retrieved')+1],
            ['input_received','analyzed','theme_planned','theme_approved','retrieved'],
        )
        self.assertLess(STAGES.index('planned'),STAGES.index('approved'))
        self.assertEqual(
            STAGES[STAGES.index('approved'):STAGES.index('drafted')+1],
            ['approved','hook_planned','hook_approved','drafted'],
        )

    def test_source_theme_confirmation_requires_exact_frozen_fields(self):
        with tempfile.TemporaryDirectory() as tmp:
            root=Path(tmp); source=root/'参考.txt'; source.write_text('爆款文案',encoding='utf-8')
            created=create_task(root,[source]); task=created['task_id']; p=Path(created['task_path'])
            state=json.loads((p/'state.json').read_text(encoding='utf-8')); state['stage']='theme_planned'
            p.joinpath('state.json').write_text(json.dumps(state,ensure_ascii=False),encoding='utf-8')
            p.joinpath('source-theme-brief.md').write_text('# 原爆款关键词与主题确认卡',encoding='utf-8')
            with self.assertRaisesRegex(ValueError,'2–4'):
                confirm_source_theme(root,task,'结构性思维',['收入瓶颈'],'能力强的人如何用结构性思维突破收入瓶颈','确认三项')
            with self.assertRaisesRegex(ValueError,'规范核心关键词'):
                confirm_source_theme(root,task,'结构性思维',['收入瓶颈','靠技能换钱'],'能力强的人为什么收入难突破','确认三项')
            result=confirm_source_theme(
                root,task,'结构性思维',['收入瓶颈','靠技能换钱'],
                '能力强却陷入收入瓶颈的人，如何用结构性思维改变靠技能换钱的方式','确认三项',
            )
            self.assertEqual(result['stage'],'theme_approved')
            frozen=json.loads((p/'confirmed-source-theme.json').read_text(encoding='utf-8'))
            self.assertEqual(frozen['canonical_core_keyword'],'结构性思维')
            self.assertEqual(len(frozen['theme_keywords']),2)

    def test_generic_advance_cannot_bypass_source_theme_confirmation(self):
        with tempfile.TemporaryDirectory() as tmp:
            root=Path(tmp); source=root/'参考.txt'; source.write_text('爆款文案',encoding='utf-8')
            created=create_task(root,[source]); task=created['task_id']; p=Path(created['task_path'])
            state=json.loads((p/'state.json').read_text(encoding='utf-8')); state['stage']='theme_planned'
            p.joinpath('state.json').write_text(json.dumps(state,ensure_ascii=False),encoding='utf-8')
            p.joinpath('confirmed-source-theme.json').write_text('{}',encoding='utf-8')
            args=SimpleNamespace(workspace=root,task=task,stage='theme_approved',user_approved=True)
            with self.assertRaisesRegex(ValueError,'confirm-theme'):
                cmd_advance(args)

    def _write_hooks(self, path, count=10):
        path.write_text('\n\n'.join(
            f'## {i}. Hook {i}\n\n类型：反常识\n知识卡 ID：HOOK-{i:04d}\n证据状态：传播假设\n连接理由：理由 {i}\n承接方向：方向 {i}\n风险：低'
            for i in range(1,count+1)
        ),encoding='utf-8')

    def test_hook_options_require_exactly_ten_numbered_nonempty_entries(self):
        with tempfile.TemporaryDirectory() as tmp:
            path=Path(tmp)/'hook-options.md'
            self._write_hooks(path,9)
            with self.assertRaisesRegex(ValueError,'恰好 10'):
                validate_hook_options(path)
            self._write_hooks(path,10)
            self.assertEqual(len(validate_hook_options(path)),10)

    def test_hook_options_accept_one_character_nonempty_hooks(self):
        with tempfile.TemporaryDirectory() as tmp:
            path=Path(tmp)/'hook-options.md'
            path.write_text('\n'.join(f'## {i}. 钩' for i in range(1,11)),encoding='utf-8')
            self.assertEqual(len(validate_hook_options(path)),10)

    def test_generic_advance_cannot_bypass_hook_confirmation(self):
        with tempfile.TemporaryDirectory() as tmp:
            root=Path(tmp); source=root/'参考.txt'; source.write_text('爆款文案',encoding='utf-8')
            created=create_task(root,[source]); task=created['task_id']; p=Path(created['task_path'])
            state=json.loads((p/'state.json').read_text(encoding='utf-8')); state['stage']='hook_planned'
            p.joinpath('state.json').write_text(json.dumps(state,ensure_ascii=False),encoding='utf-8')
            self._write_hooks(p/'hook-options.md')
            p.joinpath('selected-hook.json').write_text(json.dumps({'selected_hook':'2'}),encoding='utf-8')
            args=SimpleNamespace(workspace=root,task=task,stage='hook_approved',user_approved=True)
            with self.assertRaisesRegex(ValueError,'select-hook'):
                cmd_advance(args)

    def test_hook_confirmation_records_selected_hook(self):
        with tempfile.TemporaryDirectory() as tmp:
            root=Path(tmp); source=root/'参考.txt'; source.write_text('爆款文案',encoding='utf-8')
            created=create_task(root,[source]); task=created['task_id']; p=Path(created['task_path'])
            state=json.loads((p/'state.json').read_text(encoding='utf-8')); state['stage']='hook_planned'
            p.joinpath('state.json').write_text(json.dumps(state,ensure_ascii=False),encoding='utf-8')
            self._write_hooks(p/'hook-options.md')
            result=confirm_hook(root,task,'2','选择第2个 Hook')
            self.assertEqual(result['stage'],'hook_approved')
            selected=json.loads((p/'selected-hook.json').read_text(encoding='utf-8'))
            self.assertEqual(selected['selected_hook'],'2')

    def test_ambiguous_hook_confirmation_is_rejected(self):
        with tempfile.TemporaryDirectory() as tmp:
            root=Path(tmp); source=root/'参考.txt'; source.write_text('爆款文案',encoding='utf-8')
            created=create_task(root,[source]); task=created['task_id']; p=Path(created['task_path'])
            state=json.loads((p/'state.json').read_text(encoding='utf-8')); state['stage']='hook_planned'
            p.joinpath('state.json').write_text(json.dumps(state,ensure_ascii=False),encoding='utf-8')
            self._write_hooks(p/'hook-options.md')
            with self.assertRaisesRegex(ValueError,'明确'):
                confirm_hook(root,task,'','就这个')

    def test_reopen_hook_selection_preserves_files_and_records_invalidation(self):
        with tempfile.TemporaryDirectory() as tmp:
            root=Path(tmp); source=root/'参考.txt'; source.write_text('爆款文案',encoding='utf-8')
            created=create_task(root,[source]); task=created['task_id']; p=Path(created['task_path'])
            state=json.loads((p/'state.json').read_text(encoding='utf-8')); state['stage']='delivered'
            p.joinpath('state.json').write_text(json.dumps(state,ensure_ascii=False),encoding='utf-8')
            self._write_hooks(p/'hook-options.md')
            for name in ('selected-hook.json','draft.md','quality-report.md','final-script.md','合规审核报告.txt'):
                p.joinpath(name).write_text('历史版本',encoding='utf-8')
            result=reopen_hook_selection(root,task,'迁移到 Hook 选择')
            self.assertEqual(result['stage'],'hook_planned')
            self.assertTrue((p/'final-script.md').is_file())
            event=json.loads((p/'state.json').read_text(encoding='utf-8'))['history'][-1]
            self.assertEqual(event['event'],'hook_selection_reopened')
            self.assertIn('final-script.md',event['invalidated_artifacts'])
            self.assertIn('script-brief.md',event['invalidated_artifacts'])
            self.assertIn('合规审核报告.txt',event['invalidated_artifacts'])

    def test_trigger_wealth_viral_copy_auto_starts(self):
        result=classify_trigger(
            text='看看这个爆款',
            attachment_names=['参考文案.txt'],
            wealth_context=True,
            content_kind='viral_copy',
        )
        self.assertEqual(result['decision'],'auto_start')

    def test_plain_attachment_does_not_auto_start(self):
        result=classify_trigger(
            text='',
            attachment_names=['会议记录.docx'],
            wealth_context=True,
            content_kind='unknown',
        )
        self.assertEqual(result['decision'],'ask_purpose')

    def test_unrelated_project_ignores_implicit_trigger(self):
        result=classify_trigger(
            text='看看这个',
            attachment_names=['稿件.txt'],
            wealth_context=False,
            content_kind='viral_copy',
        )
        self.assertEqual(result['decision'],'ignore')

    def test_other_project_with_wealth_words_still_does_not_auto_start(self):
        result=classify_trigger(
            text='这篇文章讲赚钱和投资',attachment_names=['参考.txt'],
            wealth_context=False,content_kind='viral_copy',
        )
        self.assertEqual(result['decision'],'ignore')

    def test_general_wealth_question_does_not_start_creation(self):
        result=classify_trigger(text='财富是什么？',wealth_context=True,content_kind='unknown')
        self.assertEqual(result['decision'],'ignore')

    def test_explicit_phrase_with_known_non_copy_asks_purpose(self):
        result=classify_trigger(
            text='分析这篇',attachment_names=['会议纪要.docx'],
            wealth_context=True,content_kind='other',
        )
        self.assertEqual(result['decision'],'ask_purpose')

    def test_explicit_phrase_with_attachment_auto_starts_when_not_disqualified(self):
        result=classify_trigger(
            text='看看这个爆款',attachment_names=['参考.txt'],
            wealth_context=True,content_kind='unknown',
        )
        self.assertEqual(result['decision'],'auto_start')

    def test_multi_input_creates_one_independent_task(self):
        with tempfile.TemporaryDirectory() as tmp:
            root=Path(tmp)
            first=root/'一.txt'; first.write_text('第一篇',encoding='utf-8')
            second=root/'二.md'; second.write_text('第二篇',encoding='utf-8')
            created=create_task(root,[first,second])
            state=json.loads((Path(created['task_path'])/'state.json').read_text(encoding='utf-8'))
            self.assertEqual(state['input_count'],2)
            self.assertEqual(len(state['input_files']),2)
            self.assertIn('第一篇',(Path(created['task_path'])/'input.md').read_text(encoding='utf-8'))
            self.assertIn('第二篇',(Path(created['task_path'])/'input.md').read_text(encoding='utf-8'))
            self.assertEqual(len(list_tasks(root)),1)

    def test_latest_task_supports_continue_last_task(self):
        with tempfile.TemporaryDirectory() as tmp:
            root=Path(tmp)
            first=root/'一.txt'; first.write_text('第一篇',encoding='utf-8')
            second=root/'二.txt'; second.write_text('第二篇',encoding='utf-8')
            create_task(root,[first])
            newest=create_task(root,[second])
            self.assertEqual(latest_task(root)['task_id'],newest['task_id'])

    def test_confirmation_resumes_planned_task(self):
        with tempfile.TemporaryDirectory() as tmp:
            root=Path(tmp); source=root/'参考.txt'; source.write_text('爆款文案',encoding='utf-8')
            created=create_task(root,[source]); task=created['task_id']; p=Path(created['task_path'])
            state=json.loads((p/'state.json').read_text(encoding='utf-8'))
            state['stage']='planned'; p.joinpath('state.json').write_text(json.dumps(state,ensure_ascii=False),encoding='utf-8')
            p.joinpath('topic-options.md').write_text('1. 方向一\n2. 方向二',encoding='utf-8')
            result=confirm_topic(root,task,'2','用第2个方向')
            self.assertEqual(result['stage'],'approved')
            selected=json.loads((p/'selected-topic.json').read_text(encoding='utf-8'))
            self.assertEqual(selected['selected_topic'],'2')
            self.assertEqual(selected['user_confirmation'],'用第2个方向')

    def test_ambiguous_confirmation_is_rejected(self):
        with tempfile.TemporaryDirectory() as tmp:
            root=Path(tmp); source=root/'参考.txt'; source.write_text('爆款文案',encoding='utf-8')
            created=create_task(root,[source]); task=created['task_id']; p=Path(created['task_path'])
            state=json.loads((p/'state.json').read_text(encoding='utf-8'))
            state['stage']='planned'; p.joinpath('state.json').write_text(json.dumps(state,ensure_ascii=False),encoding='utf-8')
            p.joinpath('topic-options.md').write_text('1. 方向一\n2. 方向二',encoding='utf-8')
            with self.assertRaisesRegex(ValueError,'明确'):
                confirm_topic(root,task,'','就这个')

    def test_regeneration_preserves_artifact_versions_and_history(self):
        with tempfile.TemporaryDirectory() as tmp:
            root=Path(tmp); source=root/'参考.txt'; source.write_text('爆款文案',encoding='utf-8')
            created=create_task(root,[source]); task=created['task_id']; p=Path(created['task_path'])
            first=root/'first.md'; first.write_text('第一版',encoding='utf-8')
            second=root/'second.md'; second.write_text('第二版',encoding='utf-8')
            save_artifact_version(root,task,'draft.md',first,'generated')
            saved=save_artifact_version(root,task,'draft.md',second,'regenerated')
            self.assertEqual((p/'draft.md').read_text(encoding='utf-8'),'第二版')
            self.assertEqual((p/'versions'/'draft.v1.md').read_text(encoding='utf-8'),'第一版')
            self.assertEqual((p/'versions'/'draft.v2.md').read_text(encoding='utf-8'),'第二版')
            state=json.loads((p/'state.json').read_text(encoding='utf-8'))
            self.assertEqual(state['history'][-1]['event'],'regenerated')
            self.assertEqual(saved['version'],2)

    def test_change_selected_topic_reopens_planning_without_deleting_history(self):
        with tempfile.TemporaryDirectory() as tmp:
            root=Path(tmp); source=root/'参考.txt'; source.write_text('爆款文案',encoding='utf-8')
            created=create_task(root,[source]); task=created['task_id']; p=Path(created['task_path'])
            state=json.loads((p/'state.json').read_text(encoding='utf-8'))
            state['stage']='approved'; p.joinpath('state.json').write_text(json.dumps(state,ensure_ascii=False),encoding='utf-8')
            p.joinpath('topic-options.md').write_text('1. 方向一\n2. 方向二',encoding='utf-8')
            result=reopen_planning(root,task,'改选题')
            self.assertEqual(result['stage'],'planned')
            state=json.loads((p/'state.json').read_text(encoding='utf-8'))
            self.assertEqual(state['history'][-1]['event'],'planning_reopened')
            self.assertTrue((p/'topic-options.md').is_file())
if __name__=='__main__':unittest.main()
