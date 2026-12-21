import copy
import importlib.util
import json
from pathlib import Path
import tempfile
import unittest
from unittest import mock

spec=importlib.util.spec_from_file_location('kb',Path(__file__).with_name('kb.py'))
kb=importlib.util.module_from_spec(spec)
spec.loader.exec_module(kb)

def entry(title='测试技巧'):
 return dict(title=title,direction='悬念设计',mechanism='信息延迟',applicability=['有事实支撑'],method=['延迟必要信息'],limits=['不能编造'],sources=[dict(ref='样本001',note='单样本观察')],evidence_level='hypothesis',platforms={p:dict(status='untested',note='无数据') for p in ['douyin','wechat_channels']},counterexamples=[],related_ids=[])

def technique(title='测试技巧',library='爆款开头钩子技巧库'):
 return dict(title=title,library=library,tags=['测试'],mechanism='信息延迟',applicability=['有事实支撑'],method=['延迟必要信息'],limits=['不能编造'],sources=[dict(ref='样本001',note='单样本观察')],evidence_level='hypothesis',platforms={p:dict(status='untested',note='无数据') for p in ['douyin','wechat_channels']},counterexamples=[],related_ids=[])

def case_study(title='测试案例'):
 return dict(title=title,library='爆款案例研究库',tags=['测试'],source_assets=[dict(ref='样本.txt',note='用户提供文案',sha256=None,excerpt='必要短摘录',stored_copy_ref=None)],topic_angle='从具体人物切入',opening_analysis='先呈现异常信息',information_flow=['异常','解释'],mechanisms=[dict(name='信息延迟',observation='延后身份',transfer_conditions=['正文能兑现'],evidence_level='hypothesis',linked_technique_ids=[],risks=['不能编造'])],expression_analysis='短句推进',transferable=['信息顺序'],noncopyable=['原文句子'],factual_risks=['人物事实需核查'],performance_snapshots=[],sources=[dict(ref='样本.txt',note='支持机制分析')],evidence_level='hypothesis',platforms={p:dict(status='untested',note='无数据') for p in ['douyin','wechat_channels']},limits=['单样本不证明因果'],counterexamples=[],related_ids=[])

def series(title='测试系列'):
 return dict(title=title,library='系列故事库',tags=['测试'],theme='红色历史人物',target_platforms=['douyin'],audience='历史内容观众',positioning='用具体人物理解历史',selection_rules=['事实可核'],tone='自然克制',structure=['开篇','推进','收束'],status='策划中',characters=[],timeline=[],fact_boundaries=['人物与事件均需独立核查'],foreshadowing=[],callbacks=[],next_episode_hooks=[],continuity_constraints=['称谓统一'],episodes=[dict(episode_id='E001',status='选题',title_direction='人物选择',subject='待选人物',continuity_in='',continuity_out='留下下一问题',sources=[dict(ref='策划001',note='用户确认方向')])],published_assets=[],performance_snapshots=[],linked_technique_ids=[],linked_case_ids=[],sources=[dict(ref='策划001',note='用户确认系列')],related_ids=[])

def legacy_state():
 directions=['开头钩子','叙事结构','细节表达','盘点结构','系列化叙事','讲述视角','内容转化','选材角度','人物结构','情绪收束','整篇结构','人物结构','长视频文案节奏','讲述口吻','记忆点设计']
 entries=[]
 for number,direction in enumerate(directions,1):
  item=entry('旧技巧%02d'%number);item.update(id='K%06d'%number,revision=1,updated_at='2026-10-27T00:00:00+00:00',direction=direction)
  entries.append(item)
 operations=[{'op':'add','entry':entry('旧待确认')}]
 proposals={}
 for number in range(3):
  pid='Plegacy%d'%number
  proposals[pid]=dict(id=pid,status='pending',created_at='2026-10-27T00:00:00+00:00',base_revision=4+number,operations=copy.deepcopy(operations),digest=kb.digest(operations))
 return dict(schema_version=1,revision=25,entries=entries,index=kb.index_for_v1(entries),proposals=proposals,history=[dict(proposal_id='Papproved',digest='abc',revision=2,at='2026-10-27T00:00:00+00:00',confirmation='旧确认',changes=[])])

class StoreTests(unittest.TestCase):
 def setUp(self):
  self.tmp=tempfile.TemporaryDirectory()
  self.addCleanup(self.tmp.cleanup)
  self.root=Path(self.tmp.name)/'中文 路径'
  (self.root/'knowledge').mkdir(parents=True)
  (self.root/'knowledge/state.json').write_text(json.dumps(kb.empty_state()),encoding='utf-8')
  self.store=kb.Store(self.root)
 def add(self):
  p=self.store.propose({'operations':[{'op':'add','record_type':'technique','record':technique()}]})
  return self.store.approve(p['id'],p['digest'],'用户确认当前提案')
 def test_pending_isolation_and_approval(self):
  p=self.store.propose({'operations':[{'op':'add','record_type':'technique','record':technique()}]})
  self.assertEqual(self.store.read()['techniques'],[])
  self.store.approve(p['id'],p['digest'],'用户明确确认')
  self.assertEqual(self.store.read()['techniques'][0]['id'],'K000001')
  self.assertEqual(self.store.read()['proposals'][p['id']]['status'],'approved')
  self.assertEqual(self.store.read()['techniques'][0]['platforms']['wechat_channels']['status'],'untested')
  self.assertTrue(list((self.root/'knowledge/backups').glob('*.json')))
  with self.assertRaises(ValueError): self.store.approve(p['id'],p['digest'],'重复确认')
 def test_digest_and_confirmation_required(self):
  p=self.store.propose({'operations':[{'op':'add','record_type':'technique','record':technique()}]})
  for digest,conf in [('bad','确认'),(p['digest'],'')]:
   with self.assertRaises(ValueError): self.store.approve(p['id'],digest,conf)
  self.assertEqual(self.store.read()['techniques'],[])
 def test_pending_proposal_can_be_superseded_with_reason(self):
  p=self.store.propose({'operations':[{'op':'add','record_type':'technique','record':technique()}]})
  result=self.store.supersede(p['id'],'按用户要求改为保留完整原始清单')
  self.assertEqual(result['status'],'superseded')
  saved=self.store.read()['proposals'][p['id']]
  self.assertEqual(saved['superseded_reason'],'按用户要求改为保留完整原始清单')
  self.assertEqual(self.store.pending(),[])
  with self.assertRaises(ValueError): self.store.approve(p['id'],p['digest'],'确认旧提案')
 def test_stale_update_is_atomic(self):
  self.add()
  a=technique();a['method']=['新方法']
  op={'op':'update','record_type':'technique','id':'K000001','expected_revision':1,'record':a}
  p=self.store.propose({'operations':[op]})
  q=self.store.propose({'operations':[op]})
  self.store.approve(q['id'],q['digest'],'确认q')
  before=self.store.path.read_bytes()
  with self.assertRaises(ValueError): self.store.approve(p['id'],p['digest'],'确认p')
  self.assertEqual(self.store.path.read_bytes(),before)
  self.assertEqual(self.store.read()['techniques'][0]['revision'],2)
 def test_stale_add_proposal_cannot_rebind_cross_record_ids(self):
  linked_series=series('关联案例的系列');linked_series['linked_case_ids']=['C000001']
  stale=self.store.propose({'operations':[{'op':'add','record_type':'case_study','record':case_study('原提案案例')},{'op':'add','record_type':'series','record':linked_series}]})
  newer=self.store.propose({'operations':[{'op':'add','record_type':'case_study','record':case_study('先批准的案例')}]})
  self.store.approve(newer['id'],newer['digest'],'确认先批准案例')
  before=self.store.path.read_bytes()
  with self.assertRaisesRegex(ValueError,'知识库修订号已改变'):
   self.store.approve(stale['id'],stale['digest'],'确认原提案')
  self.assertEqual(self.store.path.read_bytes(),before)
  self.assertEqual([item['id'] for item in self.store.read()['case_studies']],['C000001'])
 def test_duplicate_and_batch_rollback(self):
  self.add()
  with self.assertRaises(ValueError): self.store.propose({'operations':[{'op':'add','record_type':'technique','record':technique(' 测试技巧 ')}]})
  op={'op':'add','record_type':'technique','record':technique('第二条')}
  p=self.store.propose({'operations':[op]})
  q=self.store.propose({'operations':[op]})
  self.store.approve(q['id'],q['digest'],'确认')
  before=self.store.path.read_bytes()
  with self.assertRaises(ValueError): self.store.approve(p['id'],p['digest'],'确认')
  self.assertEqual(self.store.path.read_bytes(),before)
 def test_lock_and_corruption(self):
  lock=self.root/'knowledge/.write.lock';lock.write_text('test')
  with self.assertRaises(ValueError): self.store.propose({'operations':[{'op':'add','record_type':'technique','record':technique()}]})
  lock.unlink()
  self.store.path.write_text('{invalid',encoding='utf-8')
  with self.assertRaises(ValueError): self.store.read()
  self.assertEqual(self.store.path.read_text(),'{invalid')
 def test_failed_replace_preserves_state_and_unlocks(self):
  before=self.store.path.read_bytes()
  with mock.patch.object(kb.os,'replace',side_effect=OSError('模拟写入故障')):
   with self.assertRaises(OSError): self.store.propose({'operations':[{'op':'add','record_type':'technique','record':technique()}]})
  self.assertEqual(self.store.path.read_bytes(),before)
  self.assertFalse((self.root/'knowledge/.write.lock').exists())
  self.assertEqual(list(self.store.path.parent.glob('.state-*.tmp')),[])
 def test_batch_failure_does_not_partially_apply(self):
  self.add()
  request={'operations':[{'op':'add','record_type':'case_study','record':case_study()},{'op':'update','record_type':'technique','id':'K000001','expected_revision':99,'record':technique()}]}
  before=self.store.path.read_bytes()
  with self.assertRaises(ValueError): self.store.propose(request)
  self.assertEqual(self.store.path.read_bytes(),before)
 def test_source_retention_platforms_and_index(self):
  self.add()
  a=technique();a['sources']=[dict(ref='新来源',note='反馈')]
  with self.assertRaises(ValueError): self.store.propose({'operations':[{'op':'update','record_type':'technique','id':'K000001','expected_revision':1,'record':a}]})
  a=technique();a['platforms'].pop('wechat_channels')
  with self.assertRaises(ValueError): self.store.propose({'operations':[{'op':'add','record_type':'technique','record':a}]})
  a=technique('未知关联');a['related_ids']=['K999999']
  with self.assertRaises(ValueError): self.store.propose({'operations':[{'op':'add','record_type':'technique','record':a}]})
  state=self.store.read();state['index']={}
  self.store.path.write_text(json.dumps(state),encoding='utf-8')
  with self.assertRaises(ValueError): self.store.read()
 def test_mixed_record_types_get_independent_ids(self):
  request={'operations':[{'op':'add','record_type':'technique','record':technique()},{'op':'add','record_type':'case_study','record':case_study()},{'op':'add','record_type':'series','record':series()}]}
  proposal=self.store.propose(request)
  result=self.store.approve(proposal['id'],proposal['digest'],'用户确认三类记录')
  self.assertEqual(result['record_ids'],['K000001','C000001','S000001'])
  state=self.store.read()
  self.assertEqual([len(state[name]) for name in ('techniques','case_studies','series')],[1,1,1])
 def test_update_cannot_delete_case_snapshots_or_series_feedback(self):
  case=case_study();case['counterexamples']=['另一版本未提升留存'];case['performance_snapshots']=[dict(platform='douyin',captured_at='2026-10-30T00:00:00+00:00',metrics={'plays':100},scope='发布后24小时',source_ref='截图001',note='用户提供')]
  ser=series();ser['published_assets']=[dict(episode_id='E001',ref='https://example.com/e1',note='第一集发布链接')];ser['performance_snapshots']=[dict(episode_id='E001',platform='douyin',captured_at='2026-10-30T00:00:00+00:00',metrics={'plays':80},scope='发布后24小时',source_ref='截图002',note='用户提供')]
  proposal=self.store.propose({'operations':[{'op':'add','record_type':'case_study','record':case},{'op':'add','record_type':'series','record':ser}]})
  self.store.approve(proposal['id'],proposal['digest'],'确认初始反馈')
  with self.assertRaises(ValueError):
   self.store.propose({'operations':[{'op':'update','record_type':'case_study','id':'C000001','expected_revision':1,'record':case_study()}]})
  with self.assertRaises(ValueError):
   self.store.propose({'operations':[{'op':'update','record_type':'series','id':'S000001','expected_revision':1,'record':series()}]})

class SchemaV2Tests(unittest.TestCase):
 def test_empty_state_has_eight_fixed_libraries(self):
  state=kb.empty_state()
  self.assertEqual(state['schema_version'],2)
  self.assertEqual(list(state['libraries']),['爆款选题角度库','爆款开头钩子技巧库','爆款叙事结构库','观众心理机制库','情绪与节奏控制库','爆款语言表达与叙述风格库','爆款案例研究库','系列故事库'])
  self.assertEqual([state['index'][name] for name in state['libraries']],[[] for _ in range(8)])
 def test_record_types_only_enter_their_own_libraries(self):
  kb.validate_technique(technique())
  kb.validate_case_study(case_study())
  kb.validate_series(series())
  with self.assertRaises(ValueError): kb.validate_technique(technique(library='爆款案例研究库'))
  bad=case_study();bad['library']='爆款叙事结构库'
  with self.assertRaises(ValueError): kb.validate_case_study(bad)
  bad=series();bad['library']='爆款案例研究库'
  with self.assertRaises(ValueError): kb.validate_series(bad)
 def test_invalid_status_and_unknown_fields_are_rejected(self):
  bad=series();bad['status']='准备一下'
  with self.assertRaises(ValueError): kb.validate_series(bad)
  bad=case_study();bad['unexpected']='x'
  with self.assertRaises(ValueError): kb.validate_case_study(bad)
  bad=case_study();bad['evidence_level']='certain'
  with self.assertRaises(ValueError): kb.validate_case_study(bad)
 def test_stored_ids_and_missing_cross_type_links_are_rejected(self):
  state=kb.empty_state()
  item=technique();item.update(id='K000001',revision=1,updated_at='2026-10-30T00:00:00+00:00',related_ids=['C999999'])
  state['techniques']=[item]
  state['index']=kb.index_for(state)
  with self.assertRaises(ValueError): kb.validate_state_v2(state)

class MigrationTests(unittest.TestCase):
 def setUp(self):
  self.tmp=tempfile.TemporaryDirectory();self.addCleanup(self.tmp.cleanup)
  self.root=Path(self.tmp.name)/'迁移测试';(self.root/'knowledge').mkdir(parents=True)
  self.state=legacy_state();(self.root/'knowledge/state.json').write_text(json.dumps(self.state,ensure_ascii=False),encoding='utf-8')
  self.store=kb.Store(self.root)
 def test_pure_migration_preserves_records_and_maps_eight_libraries(self):
  migrated=kb.migrate_v1_state(copy.deepcopy(self.state))
  self.assertEqual(migrated['schema_version'],2)
  self.assertEqual(len(migrated['techniques']),15)
  self.assertEqual([len(migrated['index'][name]) for name in kb.LIBRARIES],[2,1,5,3,2,2,0,0])
  expected={'K000008':kb.LIBRARIES[0],'K000015':kb.LIBRARIES[0],'K000001':kb.LIBRARIES[1],'K000002':kb.LIBRARIES[2],'K000005':kb.LIBRARIES[2],'K000009':kb.LIBRARIES[2],'K000011':kb.LIBRARIES[2],'K000012':kb.LIBRARIES[2],'K000004':kb.LIBRARIES[3],'K000006':kb.LIBRARIES[3],'K000007':kb.LIBRARIES[3],'K000010':kb.LIBRARIES[4],'K000013':kb.LIBRARIES[4],'K000003':kb.LIBRARIES[5],'K000014':kb.LIBRARIES[5]}
  self.assertEqual({item['id']:item['library'] for item in migrated['techniques']},expected)
  self.assertEqual([item['id'] for item in migrated['techniques']],['K%06d'%n for n in range(1,16)])
  self.assertIn('系列承接',next(item for item in migrated['techniques'] if item['id']=='K000005')['tags'])
  self.assertTrue(all(proposal['status']=='superseded' for proposal in migrated['proposals'].values()))
  for pid,proposal in self.state['proposals'].items():
   self.assertEqual(migrated['proposals'][pid]['operations'],proposal['operations'])
   self.assertEqual(migrated['proposals'][pid]['digest'],proposal['digest'])
  self.assertEqual(migrated['history'][0],self.state['history'][0])
  self.assertEqual(migrated['history'][-1]['event'],'schema_migration')
 def test_store_migrate_is_backed_up_atomic_and_not_repeatable(self):
  result=self.store.migrate()
  self.assertEqual(result['schema_version'],2)
  self.assertEqual(result['techniques'],15)
  self.assertEqual(result['superseded'],3)
  self.assertTrue(Path(result['backup']).exists())
  with self.assertRaises(ValueError): self.store.migrate()
 def test_migration_failure_preserves_original_bytes(self):
  before=self.store.path.read_bytes()
  with mock.patch.object(kb.os,'replace',side_effect=OSError('模拟迁移替换失败')):
   with self.assertRaises(OSError): self.store.migrate()
  self.assertEqual(self.store.path.read_bytes(),before)
 def test_unknown_legacy_direction_is_rejected(self):
  state=legacy_state();state['entries'][0]['direction']='未知旧分类';state['index']=kb.index_for_v1(state['entries'])
  with self.assertRaises(ValueError): kb.migrate_v1_state(state)

class QueryTests(unittest.TestCase):
 def setUp(self):
  self.tmp=tempfile.TemporaryDirectory();self.addCleanup(self.tmp.cleanup)
  self.root=Path(self.tmp.name)/'查询测试';(self.root/'knowledge').mkdir(parents=True)
  (self.root/'knowledge/state.json').write_text(json.dumps(kb.empty_state(),ensure_ascii=False),encoding='utf-8')
  self.store=kb.Store(self.root)
 def seed(self):
  operations=[{'op':'add','record_type':'technique','record':technique('共同关键词技巧')},{'op':'add','record_type':'case_study','record':case_study('共同关键词案例')},{'op':'add','record_type':'series','record':series('共同关键词系列')}]
  proposal=self.store.propose({'operations':operations});self.store.approve(proposal['id'],proposal['digest'],'确认查询样本')
 def test_menu_always_returns_eight_libraries_in_order(self):
  menu=self.store.menu()
  self.assertEqual([item['library'] for item in menu],list(kb.LIBRARIES))
  self.assertEqual([len(item['records']) for item in menu],[0]*8)
 def test_menu_platform_filter_uses_series_target_platforms(self):
  self.seed()
  douyin=self.store.menu('douyin')
  wechat=self.store.menu('wechat_channels')
  self.assertEqual([item['id'] for item in douyin[7]['records']],['S000001'])
  self.assertEqual(wechat[7]['records'],[])
 def test_search_and_show_cover_all_record_types(self):
  self.seed()
  results=self.store.search('共同关键词')
  self.assertEqual([(item['record_type'],item['id']) for item in results],[('technique','K000001'),('case_study','C000001'),('series','S000001')])
  self.assertEqual(self.store.show('K000001')['record_type'],'technique')
  self.assertEqual(self.store.show('C000001')['record']['library'],'爆款案例研究库')
  self.assertEqual(self.store.show('S000001')['record_type'],'series')
  with self.assertRaises(ValueError): self.store.show('C999999')
 def test_pending_and_check_summary_separate_superseded(self):
  state=self.store.read();operations=[{'op':'add','record_type':'technique','record':technique()}]
  state['proposals']={'Ppending':dict(id='Ppending',status='pending',created_at=kb.now(),base_revision=0,operations=operations,digest=kb.digest(operations)),'Pold':dict(id='Pold',status='superseded',created_at=kb.now(),base_revision=0,operations=operations,digest=kb.digest(operations),superseded_at=kb.now(),superseded_reason='旧结构失效')}
  state['revision']=2;self.store.write(state)
  self.assertEqual([proposal['id'] for proposal in self.store.pending()],['Ppending'])
  summary=self.store.check_summary()
  self.assertEqual(summary,dict(ok=True,schema_version=2,revision=2,techniques=0,case_studies=0,series=0,pending=1,superseded=1))

if __name__=='__main__': unittest.main()
