#!/usr/bin/env python3
"""Portable, confirmation-gated knowledge store. Python 3.9+, standard library."""
import argparse
import copy
from contextlib import contextmanager
from datetime import datetime, timezone
import hashlib
import json
import os
from pathlib import Path
import re
import sys
import tempfile
import unicodedata
import uuid

PLATFORMS=('douyin','wechat_channels')
FIELDS={'title','direction','mechanism','applicability','method','limits','sources','evidence_level','platforms','counterexamples','related_ids'}
LIBRARIES=('爆款选题角度库','爆款开头钩子技巧库','爆款叙事结构库','观众心理机制库','情绪与节奏控制库','爆款语言表达与叙述风格库','爆款案例研究库','系列故事库')
TECHNIQUE_LIBRARIES=frozenset(LIBRARIES[:6])
RECORD_TYPES=('technique','case_study','series')
COLLECTIONS={'technique':'techniques','case_study':'case_studies','series':'series'}
PREFIXES={'technique':'K','case_study':'C','series':'S'}
TECHNIQUE_FIELDS={'title','library','tags','mechanism','applicability','method','limits','sources','evidence_level','platforms','counterexamples','related_ids'}
CASE_FIELDS={'title','library','tags','source_assets','topic_angle','opening_analysis','information_flow','mechanisms','expression_analysis','transferable','noncopyable','factual_risks','performance_snapshots','sources','evidence_level','platforms','limits','counterexamples','related_ids'}
SERIES_FIELDS={'title','library','tags','theme','target_platforms','audience','positioning','selection_rules','tone','structure','status','characters','timeline','fact_boundaries','foreshadowing','callbacks','next_episode_hooks','continuity_constraints','episodes','published_assets','performance_snapshots','linked_technique_ids','linked_case_ids','sources','related_ids'}

def now(): return datetime.now(timezone.utc).isoformat()
def empty_state():
 return dict(schema_version=2,revision=0,libraries=list(LIBRARIES),techniques=[],case_studies=[],series=[],index={name:[] for name in LIBRARIES},proposals={},history=[])
def empty_state_v1(): return dict(schema_version=1,revision=0,entries=[],index={},proposals={},history=[])
def canonical(obj): return json.dumps(obj,ensure_ascii=False,sort_keys=True,separators=(',',':'))
def digest(obj): return hashlib.sha256(canonical(obj).encode('utf-8')).hexdigest()
def text(value): return isinstance(value,str) and bool(value.strip())
def normalized(s): return ''.join(unicodedata.normalize('NFKC',s).casefold().split())
def require(condition,message):
 if not condition: raise ValueError(message)
def index_for(state):
 index={name:[] for name in LIBRARIES}
 for collection in ('techniques','case_studies','series'):
  for record in state[collection]: index[record['library']].append(record['id'])
 return index

def index_for_v1(entries):
 index={}
 for entry in entries: index.setdefault(entry['direction'],[]).append(entry['id'])
 return index

def validate_string_list(value,name,nonempty=False):
 require(isinstance(value,list) and all(text(v) for v in value),name+'必须是字符串列表')
 if nonempty: require(bool(value),name+'不能为空')

def validate_sources(value):
 require(isinstance(value,list) and bool(value),'来源不能为空')
 for source in value:
  require(isinstance(source,dict) and set(source)=={'ref','note'} and text(source['ref']) and text(source['note']),'来源需要ref和note')

def validate_platforms(value):
 require(isinstance(value,dict) and set(value)==set(PLATFORMS),'必须分别记录两个平台')
 for item in value.values():
  require(isinstance(item,dict) and set(item)=={'status','note'} and item['status'] in ('untested','supported','mixed','not_applicable') and text(item['note']),'平台状态或说明无效')

def validate_stored(record,prefix):
 require(isinstance(record['id'],str) and re.fullmatch(prefix+r'\d{6,}',record['id']),'记录ID无效')
 require(type(record['revision']) is int and record['revision']>=1 and text(record['updated_at']),'记录版本无效')

def validate_technique(record,stored=False):
 require(isinstance(record,dict),'技巧必须是对象')
 allowed=TECHNIQUE_FIELDS|({'id','revision','updated_at'} if stored else set())
 require(set(record)==allowed,'技巧字段缺失或含未知字段: '+str(set(record)^allowed))
 for field in ('title','mechanism'): require(text(record[field]),field+'必须非空')
 require(record['library'] in TECHNIQUE_LIBRARIES,'技巧只能进入前六库')
 for field in ('tags','counterexamples','related_ids'): validate_string_list(record[field],field)
 for field in ('applicability','method','limits'): validate_string_list(record[field],field,True)
 validate_sources(record['sources']);validate_platforms(record['platforms'])
 require(record['evidence_level'] in ('hypothesis','observed','replicated'),'无效证据层级')
 if stored: validate_stored(record,'K')

def validate_performance_snapshot(snapshot,series_mode=False):
 fields={'platform','captured_at','metrics','scope','source_ref','note'}|({'episode_id'} if series_mode else set())
 require(isinstance(snapshot,dict) and set(snapshot)==fields,'表现快照字段无效')
 require(snapshot['platform'] in PLATFORMS and text(snapshot['captured_at']) and isinstance(snapshot['metrics'],dict) and bool(snapshot['metrics']),'表现快照无效')
 require(text(snapshot['scope']) and text(snapshot['source_ref']) and text(snapshot['note']),'表现快照说明无效')
 if series_mode: require(snapshot['episode_id'] is None or text(snapshot['episode_id']),'episode_id无效')

def validate_case_study(record,stored=False):
 require(isinstance(record,dict),'案例必须是对象')
 allowed=CASE_FIELDS|({'id','revision','updated_at'} if stored else set())
 require(set(record)==allowed,'案例字段缺失或含未知字段: '+str(set(record)^allowed))
 require(text(record['title']) and record['library']=='爆款案例研究库','案例名称或所属库无效')
 validate_string_list(record['tags'],'tags')
 require(isinstance(record['source_assets'],list) and bool(record['source_assets']),'案例来源素材不能为空')
 for asset in record['source_assets']:
  require(isinstance(asset,dict) and set(asset)=={'ref','note','sha256','excerpt','stored_copy_ref'} and text(asset['ref']) and text(asset['note']),'案例来源素材字段无效')
  require(asset['sha256'] is None or (isinstance(asset['sha256'],str) and re.fullmatch(r'[0-9a-fA-F]{64}',asset['sha256'])),'sha256无效')
  require(asset['excerpt'] is None or isinstance(asset['excerpt'],str),'excerpt无效')
  require(asset['stored_copy_ref'] is None or text(asset['stored_copy_ref']),'stored_copy_ref无效')
 for field in ('topic_angle','opening_analysis','expression_analysis'): require(text(record[field]),field+'必须非空')
 for field in ('information_flow','transferable','noncopyable','factual_risks','limits','counterexamples','related_ids'): validate_string_list(record[field],field,field in ('information_flow','transferable','noncopyable','limits'))
 require(isinstance(record['mechanisms'],list) and bool(record['mechanisms']),'案例机制不能为空')
 for mechanism in record['mechanisms']:
  require(isinstance(mechanism,dict) and set(mechanism)=={'name','observation','transfer_conditions','evidence_level','linked_technique_ids','risks'},'案例机制字段无效')
  require(text(mechanism['name']) and text(mechanism['observation']),'案例机制说明无效')
  validate_string_list(mechanism['transfer_conditions'],'transfer_conditions',True);validate_string_list(mechanism['linked_technique_ids'],'linked_technique_ids');validate_string_list(mechanism['risks'],'risks')
  require(mechanism['evidence_level'] in ('hypothesis','observed','replicated'),'案例机制证据等级无效')
 require(isinstance(record['performance_snapshots'],list),'performance_snapshots必须是列表')
 for snapshot in record['performance_snapshots']: validate_performance_snapshot(snapshot)
 validate_sources(record['sources']);validate_platforms(record['platforms'])
 require(record['evidence_level'] in ('hypothesis','observed','replicated'),'案例证据等级无效')
 if stored: validate_stored(record,'C')

def validate_series(record,stored=False):
 require(isinstance(record,dict),'系列必须是对象')
 allowed=SERIES_FIELDS|({'id','revision','updated_at'} if stored else set())
 require(set(record)==allowed,'系列字段缺失或含未知字段: '+str(set(record)^allowed))
 require(text(record['title']) and record['library']=='系列故事库','系列名称或所属库无效')
 for field in ('theme','audience','positioning','tone'): require(text(record[field]),field+'必须非空')
 for field in ('tags','timeline','characters','published_assets','performance_snapshots'): require(isinstance(record[field],list),field+'必须是列表')
 for field in ('target_platforms','selection_rules','structure','fact_boundaries','foreshadowing','callbacks','next_episode_hooks','continuity_constraints','linked_technique_ids','linked_case_ids','related_ids'): validate_string_list(record[field],field,field in ('target_platforms','selection_rules','structure','fact_boundaries'))
 require(set(record['target_platforms'])<=set(PLATFORMS),'目标平台无效')
 require(record['status'] in ('策划中','连载中','已完结','暂停'),'系列状态无效')
 for character in record['characters']:
  require(isinstance(character,dict) and set(character)=={'name','role','note','source_ref'} and all(text(character[k]) for k in character),'人物记录无效')
 require(isinstance(record['episodes'],list) and bool(record['episodes']),'系列分集不能为空')
 episode_ids=set()
 for episode in record['episodes']:
  require(isinstance(episode,dict) and set(episode)=={'episode_id','status','title_direction','subject','continuity_in','continuity_out','sources'},'分集字段无效')
  require(text(episode['episode_id']) and episode['episode_id'] not in episode_ids,'分集ID无效或重复');episode_ids.add(episode['episode_id'])
  require(episode['status'] in ('选题','查证中','文案中','待发布','已发布'),'分集状态无效')
  require(text(episode['title_direction']) and text(episode['subject']) and isinstance(episode['continuity_in'],str) and isinstance(episode['continuity_out'],str),'分集内容无效')
  validate_sources(episode['sources'])
 for snapshot in record['performance_snapshots']:
  validate_performance_snapshot(snapshot,True)
  require(snapshot['episode_id'] is None or snapshot['episode_id'] in episode_ids,'表现快照引用的分集不存在')
 for asset in record['published_assets']:
  require(isinstance(asset,dict) and set(asset)=={'episode_id','ref','note'} and asset['episode_id'] in episode_ids and text(asset['ref']) and text(asset['note']),'已发布资产无效')
 validate_sources(record['sources'])
 if stored: validate_stored(record,'S')

def validate_state_v2(state):
 require(isinstance(state,dict) and set(state)==set(empty_state()),'schema v2状态结构错误')
 require(state['schema_version']==2 and state['libraries']==list(LIBRARIES),'schema v2版本或八库注册表无效')
 require(type(state['revision']) is int and state['revision']>=0,'知识库revision无效')
 require(isinstance(state['proposals'],dict) and isinstance(state['history'],list),'提案或历史结构无效')
 ids=set();seen={kind:set() for kind in RECORD_TYPES}
 for kind,validator in (('technique',validate_technique),('case_study',validate_case_study),('series',validate_series)):
  collection=state[COLLECTIONS[kind]]
  require(isinstance(collection,list),COLLECTIONS[kind]+'必须是列表')
  for record in collection:
   validator(record,True)
   require(record['id'] not in ids and normalized(record['title']) not in seen[kind],'正式记录ID或同类型标题重复')
   ids.add(record['id']);seen[kind].add(normalized(record['title']))
 for collection in ('techniques','case_studies','series'):
  for record in state[collection]: require(set(record['related_ids'])<=ids,'关联记录不存在')
 for case in state['case_studies']:
  for mechanism in case['mechanisms']: require(set(mechanism['linked_technique_ids'])<={r['id'] for r in state['techniques']},'案例关联技巧不存在')
 for series_record in state['series']:
  require(set(series_record['linked_technique_ids'])<={r['id'] for r in state['techniques']},'系列关联技巧不存在')
  require(set(series_record['linked_case_ids'])<={r['id'] for r in state['case_studies']},'系列关联案例不存在')
 require(state['index']==index_for(state),'索引不一致，停止写入')
 for pid,proposal in state['proposals'].items():
  require(isinstance(proposal,dict) and proposal.get('id')==pid and proposal.get('status') in ('pending','approved','superseded'),'提案记录无效')
  require(proposal.get('digest')==digest(proposal.get('operations')),'提案内容与指纹不符')

def validate_entry(e,stored=False):
 require(isinstance(e,dict),'条目必须是对象')
 allowed=FIELDS|({'id','revision','updated_at'} if stored else set())
 require(set(e)==allowed,'条目字段缺失或含未知字段: '+str(set(e)^allowed))
 for f in ('title','direction','mechanism'): require(text(e[f]),f+'必须非空')
 for f in ('applicability','method','limits','counterexamples','related_ids'):
  require(isinstance(e[f],list) and all(text(v) for v in e[f]),f+'必须是字符串列表')
 for f in ('applicability','method','limits'): require(bool(e[f]),f+'不能为空')
 require(e['evidence_level'] in ('hypothesis','observed','replicated'),'无效证据层级')
 require(isinstance(e['sources'],list) and bool(e['sources']),'来源不能为空')
 for s in e['sources']:
  require(isinstance(s,dict) and set(s)=={'ref','note'} and text(s['ref']) and text(s['note']),'来源需要ref和note')
 require(isinstance(e['platforms'],dict) and set(e['platforms'])==set(PLATFORMS),'必须分别记录两个平台')
 for v in e['platforms'].values():
  require(isinstance(v,dict) and set(v)=={'status','note'} and v['status'] in ('untested','supported','mixed','not_applicable') and text(v['note']),'平台状态或说明无效')
 if stored:
  require(isinstance(e['id'],str) and re.fullmatch(r'K\d{6,}',e['id']),'条目ID无效')
  require(type(e['revision']) is int and e['revision']>=1 and text(e['updated_at']),'条目版本无效')

def validate_state_v1(s):
 require(isinstance(s,dict) and set(s)==set(empty_state_v1()),'状态结构错误')
 require(s['schema_version']==1 and type(s['revision']) is int and s['revision']>=0,'知识库版本无效')
 require(isinstance(s['entries'],list) and isinstance(s['proposals'],dict) and isinstance(s['history'],list),'状态数据类型错误')
 ids=set();titles=set()
 for e in s['entries']:
  validate_entry(e,True)
  require(e['id'] not in ids and normalized(e['title']) not in titles,'正式条目ID或标题重复')
  ids.add(e['id']);titles.add(normalized(e['title']))
 for e in s['entries']: require(set(e['related_ids'])<=ids,'关联条目不存在')
 require(s['index']==index_for_v1(s['entries']),'索引不一致，停止写入')
 for pid,p in s['proposals'].items():
  require(isinstance(p,dict) and p.get('id')==pid and p.get('status') in ('pending','approved'),'提案记录无效')
  require(p.get('digest')==digest(p.get('operations')),'提案内容与指纹不符')

def validate_state(s):
 require(isinstance(s,dict),'状态必须是对象')
 if s.get('schema_version')==1: return validate_state_v1(s)
 if s.get('schema_version')==2: return validate_state_v2(s)
 raise ValueError('知识库版本无效')

LEGACY_LIBRARY_MAP={
 '选材角度':'爆款选题角度库','记忆点设计':'爆款选题角度库',
 '开头钩子':'爆款开头钩子技巧库',
 '叙事结构':'爆款叙事结构库','人物结构':'爆款叙事结构库','整篇结构':'爆款叙事结构库','系列化叙事':'爆款叙事结构库',
 '盘点结构':'观众心理机制库','讲述视角':'观众心理机制库','内容转化':'观众心理机制库',
 '情绪收束':'情绪与节奏控制库','长视频文案节奏':'情绪与节奏控制库',
 '细节表达':'爆款语言表达与叙述风格库','讲述口吻':'爆款语言表达与叙述风格库'
}

def migrate_v1_state(state):
 validate_state_v1(state)
 migrated=empty_state();migrated['revision']=state['revision']+1
 for old in state['entries']:
  require(old['direction'] in LEGACY_LIBRARY_MAP,'未知旧分类，停止迁移: '+old['direction'])
  record={key:copy.deepcopy(value) for key,value in old.items() if key!='direction'}
  record['library']=LEGACY_LIBRARY_MAP[old['direction']]
  record['tags']=['系列承接'] if old['id']=='K000005' else []
  migrated['techniques'].append(record)
 migrated['proposals']=copy.deepcopy(state['proposals'])
 migrated_at=now()
 for proposal in migrated['proposals'].values():
  if proposal['status']=='pending': proposal.update(status='superseded',superseded_at=migrated_at,superseded_reason='因schema v2八库迁移失效；如仍需使用，按新结构重新生成提案并确认')
 migrated['history']=copy.deepcopy(state['history'])
 migrated['history'].append(dict(event='schema_migration',from_schema=1,to_schema=2,revision=migrated['revision'],at=migrated_at,formal_records=len(migrated['techniques']),superseded=sum(p['status']=='superseded' for p in migrated['proposals'].values())))
 migrated['index']=index_for(migrated);validate_state_v2(migrated);return migrated

class Store:
 def __init__(self,root):
  self.root=Path(root).resolve();self.path=self.root/'knowledge/state.json'
 def read(self):
  try:
   s=json.loads(self.path.read_text(encoding='utf-8-sig'));validate_state(s);return s
  except (OSError,json.JSONDecodeError,KeyError,TypeError,ValueError) as exc:
   raise ValueError('读取或校验知识库失败，未执行覆盖: '+str(exc)) from exc
 @contextmanager
 def lock(self):
  path=self.path.parent/'.write.lock'
  try: fd=os.open(str(path),os.O_CREAT|os.O_EXCL|os.O_WRONLY,0o600)
  except FileExistsError as exc: raise ValueError('知识库正被写入或存在残留锁，停止操作') from exc
  try:
   os.write(fd,str(os.getpid()).encode('ascii'));os.close(fd);fd=None
   yield
  finally:
   if fd is not None: os.close(fd)
   path.unlink()
 def write(self,s):
  validate_state(s)
  # Backup is durable before replacing the sole authoritative state.
  backup=self.path.parent/'backups';backup.mkdir(exist_ok=True)
  backup_path=backup/(datetime.now(timezone.utc).strftime('%Y%m%dT%H%M%S%f')+'-'+uuid.uuid4().hex[:8]+'.json')
  with backup_path.open('xb') as f:
   f.write(self.path.read_bytes());f.flush();os.fsync(f.fileno())
  fd,tmp=tempfile.mkstemp(prefix='.state-',suffix='.tmp',dir=str(self.path.parent))
  try:
   with os.fdopen(fd,'w',encoding='utf-8',newline='\n') as f:
    json.dump(s,f,ensure_ascii=False,indent=2);f.write('\n');f.flush();os.fsync(f.fileno())
   os.replace(tmp,self.path)
  finally:
   if os.path.exists(tmp): os.unlink(tmp)
  return backup_path
 def migrate(self):
  with self.lock():
   state=self.read();require(state['schema_version']==1,'知识库已经是schema v2，拒绝重复迁移')
   migrated=migrate_v1_state(state);backup=self.write(migrated)
   return dict(schema_version=2,revision=migrated['revision'],techniques=len(migrated['techniques']),case_studies=len(migrated['case_studies']),series=len(migrated['series']),superseded=sum(p['status']=='superseded' for p in migrated['proposals'].values()),backup=str(backup))
 def menu(self,platform=None):
  s=self.read();require(s['schema_version']==2,'请先迁移到schema v2')
  records=s['techniques']+s['case_studies']+s['series'];out=[]
  for library in LIBRARIES:
   selected=[record for record in records if record['library']==library and (not platform or ('platforms' in record and record['platforms'][platform]['status']!='not_applicable') or ('target_platforms' in record and platform in record['target_platforms']))]
   out.append(dict(library=library,records=selected))
  return out
 def search(self,query,record_type=None):
  require(text(query),'检索词不能为空')
  require(record_type is None or record_type in RECORD_TYPES,'无效记录类型')
  state=self.read();require(state['schema_version']==2,'请先迁移到schema v2')
  results=[]
  for kind in RECORD_TYPES:
   if record_type and kind!=record_type: continue
   for record in state[COLLECTIONS[kind]]:
    if normalized(query) in normalized(canonical(record)):
     results.append(dict(record_type=kind,id=record['id'],library=record['library'],title=record['title'],record=record))
  return results
 def show(self,record_id):
  require(text(record_id),'记录ID不能为空')
  kind=next((name for name,prefix in PREFIXES.items() if record_id.startswith(prefix)),None);require(kind is not None,'记录ID前缀无效')
  state=self.read();require(state['schema_version']==2,'请先迁移到schema v2')
  record=next((item for item in state[COLLECTIONS[kind]] if item['id']==record_id),None);require(record is not None,'记录不存在')
  return dict(record_type=kind,record=record)
 def pending(self):
  state=self.read();return [proposal for proposal in state['proposals'].values() if proposal['status']=='pending']
 def check_summary(self):
  state=self.read();require(state['schema_version']==2,'请先迁移到schema v2')
  return dict(ok=True,schema_version=2,revision=state['revision'],techniques=len(state['techniques']),case_studies=len(state['case_studies']),series=len(state['series']),pending=sum(proposal['status']=='pending' for proposal in state['proposals'].values()),superseded=sum(proposal['status']=='superseded' for proposal in state['proposals'].values()))
 def simulate(self,s,operations):
  require(isinstance(operations,list) and bool(operations),'operations必须是非空列表')
  require(s['schema_version']==2,'新提案只支持schema v2')
  candidate=copy.deepcopy(s);changes=[];touched=set()
  next_ids={kind:max([int(record['id'][1:]) for record in candidate[COLLECTIONS[kind]]]+[0])+1 for kind in RECORD_TYPES}
  validators={'technique':validate_technique,'case_study':validate_case_study,'series':validate_series}
  for op in operations:
   require(isinstance(op,dict) and op.get('op') in ('add','update') and op.get('record_type') in RECORD_TYPES,'操作类型无效')
   expected={'op','record_type','record'} if op['op']=='add' else {'op','record_type','record','id','expected_revision'}
   require(set(op)==expected,'操作字段无效')
   kind=op['record_type'];collection=candidate[COLLECTIONS[kind]];validator=validators[kind]
   validator(op['record']);record=copy.deepcopy(op['record'])
   if op['op']=='add':
    record.update(id=PREFIXES[kind]+'%06d'%next_ids[kind],revision=1,updated_at=now());next_ids[kind]+=1
    old=None
   else:
    require(op['id'] not in touched,'同批不能重复更新同一条目')
    require(op['id'].startswith(PREFIXES[kind]),'记录类型与ID不一致')
    old=next((value for value in collection if value['id']==op['id']),None)
    require(old is not None,'更新目标不存在')
    require(type(op['expected_revision']) is int and old['revision']==op['expected_revision'],'目标修订号已改变，重新展示提案')
    require(all(source in record['sources'] for source in old['sources']),'不得删除旧来源')
    if kind=='technique': require(all(item in record['counterexamples'] for item in old['counterexamples']),'不得删除旧反例')
    if kind=='case_study':
     require(all(item in record['source_assets'] for item in old['source_assets']),'不得删除旧案例素材')
     require(all(item in record['performance_snapshots'] for item in old['performance_snapshots']),'不得删除旧表现快照')
     require(all(item in record['counterexamples'] for item in old['counterexamples']),'不得删除旧案例反例')
    if kind=='series':
     require(all(item in record['performance_snapshots'] for item in old['performance_snapshots']),'不得删除旧系列反馈')
     require(all(item in record['published_assets'] for item in old['published_assets']),'不得删除旧发布资产')
    record.update(id=old['id'],revision=old['revision']+1,updated_at=now());collection.remove(old)
   require(all(normalized(value['title'])!=normalized(record['title']) for value in collection),'同类型标题重复，请改为合并修订')
   collection.append(record);touched.add(record['id'])
   changes.append(dict(op=op['op'],record_type=kind,before=copy.deepcopy(old),after=copy.deepcopy(record)))
  candidate['index']=index_for(candidate);validate_state_v2(candidate)
  return candidate,changes
 def propose(self,request):
  require(isinstance(request,dict) and set(request)=={'operations'},'提案需要operations字段')
  with self.lock():
   s=self.read();self.simulate(s,request['operations'])
   pid='P'+uuid.uuid4().hex[:16]
   p=dict(id=pid,status='pending',created_at=now(),base_revision=s['revision'],operations=copy.deepcopy(request['operations']),digest=digest(request['operations']))
   s['proposals'][pid]=p;s['revision']+=1;self.write(s)
   return p
 def approve(self,pid,expected_digest,confirmation):
  require(text(confirmation),'必须记录用户对当前提案的明确确认')
  with self.lock():
   s=self.read();p=s['proposals'].get(pid)
   require(p is not None and p['status']=='pending','提案不存在或已批准')
   require(p['digest']==expected_digest==digest(p['operations']),'批准指纹不匹配')
   require(s['revision']==p['base_revision']+1,'知识库修订号已改变，请基于最新状态重新生成并展示提案')
   candidate,changes=self.simulate(s,p['operations'])
   s=candidate;s['revision']+=1
   s['proposals'][pid].update(status='approved',approved_at=now(),confirmation=confirmation)
   s['history'].append(dict(proposal_id=pid,digest=expected_digest,revision=s['revision'],at=now(),confirmation=confirmation,changes=changes))
   self.write(s)
   return dict(proposal_id=pid,revision=s['revision'],record_ids=[change['after']['id'] for change in changes])
 def supersede(self,pid,reason):
  require(text(reason),'必须记录提案失效原因')
  with self.lock():
   s=self.read();p=s['proposals'].get(pid)
   require(p is not None and p['status']=='pending','提案不存在或不在待确认状态')
   p.update(status='superseded',superseded_at=now(),superseded_reason=reason)
   s['revision']+=1;backup=self.write(s)
   return dict(proposal_id=pid,status='superseded',revision=s['revision'],backup=str(backup))

def main():
 parser=argparse.ArgumentParser(description=__doc__)
 parser.add_argument('--root',type=Path,default=Path(__file__).resolve().parents[1],help='完整Skill目录；默认由脚本位置解析')
 sub=parser.add_subparsers(dest='cmd',required=True)
 sub.add_parser('check');sub.add_parser('pending');sub.add_parser('migrate')
 menu=sub.add_parser('menu');menu.add_argument('--platform',choices=PLATFORMS)
 search=sub.add_parser('search');search.add_argument('query');search.add_argument('--type',choices=RECORD_TYPES)
 show=sub.add_parser('show');show.add_argument('id')
 prop=sub.add_parser('propose');prop.add_argument('--file',type=Path,required=True)
 prev=sub.add_parser('preview');prev.add_argument('id')
 app=sub.add_parser('approve');app.add_argument('id');app.add_argument('--digest',required=True);app.add_argument('--confirmation',required=True)
 sup=sub.add_parser('supersede');sup.add_argument('id');sup.add_argument('--reason',required=True)
 args=parser.parse_args();store=Store(args.root)
 try:
  if args.cmd=='propose': result=store.propose(json.loads(args.file.read_text(encoding='utf-8-sig')))
  elif args.cmd=='approve': result=store.approve(args.id,args.digest,args.confirmation)
  elif args.cmd=='supersede': result=store.supersede(args.id,args.reason)
  elif args.cmd=='migrate': result=store.migrate()
  else:
   state=store.read()
   if args.cmd=='check': result=store.check_summary() if state['schema_version']==2 else dict(ok=True,schema_version=1,revision=state['revision'],entries=len(state['entries']),pending=sum(p['status']=='pending' for p in state['proposals'].values()))
   elif args.cmd=='menu': result=dict(revision=state['revision'],libraries=store.menu(args.platform))
   elif args.cmd=='pending': result=store.pending()
   elif args.cmd=='search': result=store.search(args.query,args.type)
   elif args.cmd=='show': result=store.show(args.id)
   elif args.cmd=='preview':
    result=state['proposals'].get(args.id);require(result is not None,'提案不存在')
  print(json.dumps(result,ensure_ascii=False,indent=2));return 0
 except (OSError,ValueError,KeyError,TypeError) as exc:
  print(json.dumps(dict(ok=False,error=str(exc)),ensure_ascii=False),file=sys.stderr);return 1

if __name__=='__main__':
 if hasattr(sys.stdout,'reconfigure'): sys.stdout.reconfigure(encoding='utf-8')
 if hasattr(sys.stderr,'reconfigure'): sys.stderr.reconfigure(encoding='utf-8')
 sys.exit(main())
