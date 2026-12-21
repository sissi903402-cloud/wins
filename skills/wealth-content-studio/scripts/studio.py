#!/usr/bin/env python3
"""Safe skill discovery and task state CLI. Python 3.9+, standard library only."""
import argparse, json, os, re, sys, uuid
from pathlib import Path
from datetime import datetime, timezone

STAGES=['input_received','analyzed','theme_planned','theme_approved','retrieved','planned','approved','hook_planned','hook_approved','drafted','reviewed','delivered']
ARTIFACTS={'analyzed':['viral-analysis.md'],'theme_planned':['source-theme-brief.md'],
           'theme_approved':['confirmed-source-theme.json'],'retrieved':['book-results.json','viral-results.json'],
           'planned':['topic-options.md'],'approved':['selected-topic.json'],'hook_planned':['hook-options.md'],
           'hook_approved':['selected-hook.json'],'drafted':['script-brief.md','draft.md'],
           'reviewed':['quality-report.md'],'delivered':['final-script.md']}

def now():return datetime.now(timezone.utc).isoformat()
def dump(p,obj):p.parent.mkdir(parents=True,exist_ok=True);p.write_text(json.dumps(obj,ensure_ascii=False,indent=2)+'\n',encoding='utf-8')
def read(p):return json.loads(p.read_text(encoding='utf-8'))

VIRAL_INTENT=('分析这篇','参考这个','看看这个爆款','分析这个爆款','爆款文案','对标文案')

def classify_trigger(text='',attachment_names=None,wealth_context=False,content_kind='unknown'):
    """Return the routing decision; it never performs analysis or writes state."""
    text=(text or '').strip();attachments=list(attachment_names or [])
    explicit_intent=any(term in text for term in VIRAL_INTENT)
    in_scope=bool(wealth_context)
    if not in_scope:
        return {'decision':'ignore','reason':'not_wealth_content_context'}
    if content_kind=='viral_copy' and (attachments or text):
        return {'decision':'auto_start','reason':'wealth_viral_copy'}
    if explicit_intent:
        if content_kind=='other':return {'decision':'ask_purpose','reason':'content_use_unclear'}
        if attachments:return {'decision':'auto_start','reason':'explicit_intent_with_reference'}
        return {'decision':'ask_purpose','reason':'reference_content_missing'}
    if attachments:
        return {'decision':'ask_purpose','reason':'content_use_unclear'}
    return {'decision':'ignore','reason':'no_reference_content'}
def roots(workspace, extras):
    w=Path(workspace).expanduser().resolve();home=Path.home();out=[]
    for base in [w,home]:
        for sub in ['.agents/skills','.codex/skills','.claude/skills','skills']:
            out.append(base/sub)
    if os.environ.get('CODEX_HOME'):out.append(Path(os.environ['CODEX_HOME']).expanduser()/'skills')
    out.extend(Path(x).expanduser() for x in extras)
    return list(dict.fromkeys(str(x.resolve()) for x in out))

def discover(workspace,extras):
    results=[]
    for root in roots(workspace,extras):
        r=Path(root)
        if not r.is_dir():continue
        # Only immediate skill dirs and one level of namespaces; avoid deep scanning of private files.
        dirs=[r]+[p for p in r.iterdir() if p.is_dir() and not p.is_symlink()]
        for d in list(dirs):
            if d==r:continue
            dirs.extend(p for p in d.iterdir() if p.is_dir() and not p.is_symlink())
        for d in dirs:
            f=d/'SKILL.md'
            if not f.is_file() or f.is_symlink():continue
            try:s=f.read_text(encoding='utf-8')[:12000]
            except (OSError,UnicodeError):continue
            m=re.search(r'^name:\s*["\']?([^\n"\']+)',s,re.M)
            name=(m.group(1).strip() if m else d.name)
            desc=re.search(r'^description:\s*(.*)',s,re.M)
            snippet=(desc.group(1) if desc else s[:1000]).lower()
            hay=(name+' '+d.name+' '+snippet).lower()
            book=any(x in hay for x in ['book-knowledge','book knowledge','电子书','书籍知识库','读书知识库'])
            viral=any(x in hay for x in ['viral','爆款','hot-content','爆文'])
            if not book and not viral:continue
            results.append({'name':name,'path':str(d.resolve()),'skill_md':str(f.resolve()),'candidate_roles':([x for x,b in [('book',book),('viral',viral)] if b]),'interface_verified':False,'note':'仅发现候选；须阅读 SKILL.md 并验证检索接口'})
    unique={x['path']:x for x in results}
    return {'scanned_roots':roots(workspace,extras),'candidates':list(unique.values()),'warning':'自动发现不等于成功检索；不自动执行第三方脚本'}

def taskpath(workspace,task):
    if not re.fullmatch(r'wealth-[a-f0-9]{8}',task):raise ValueError('Invalid task id')
    return Path(workspace).expanduser().resolve()/'workspace'/'tasks'/task

def create_task(workspace,input_paths=None,pasted_text=None):
    sources=[Path(x).expanduser().resolve() for x in (input_paths or [])]
    if not sources and not (pasted_text or '').strip():raise ValueError('At least one input or pasted text is required')
    chunks=[];source_names=[]
    for source in sources:
        if not source.is_file():raise ValueError('Input file not found: '+str(source))
        if source.stat().st_size>2_000_000:raise ValueError('Input file too large (>2MB): '+str(source))
        try:content=source.read_text(encoding='utf-8')
        except UnicodeDecodeError as e:raise ValueError('Input must be UTF-8 text: '+str(source)) from e
        chunks.append('## 来源：'+source.name+'\n\n'+content.strip())
        source_names.append(str(source))
    if (pasted_text or '').strip():
        chunks.append('## 来源：用户粘贴文案\n\n'+pasted_text.strip());source_names.append('pasted_text')
    task='wealth-'+uuid.uuid4().hex[:8];p=taskpath(workspace,task);p.mkdir(parents=True,exist_ok=False)
    (p/'input.md').write_text('\n\n---\n\n'.join(chunks)+'\n',encoding='utf-8')
    stamp=now()
    dump(p/'state.json',{'task_id':task,'stage':'input_received','history':[{'stage':'input_received','at':stamp}],
                         'created_at':stamp,'updated_at':stamp,'input_files':source_names,'input_count':len(source_names)})
    return {'task_id':task,'task_path':str(p)}

def list_tasks(workspace):
    root=Path(workspace).expanduser().resolve()/'workspace'/'tasks';items=[]
    if not root.is_dir():return items
    for d in root.iterdir():
        if not d.is_dir() or not re.fullmatch(r'wealth-[a-f0-9]{8}',d.name):continue
        try:state=read(d/'state.json')
        except (OSError,json.JSONDecodeError,KeyError):continue
        items.append({'task_id':d.name,'stage':state.get('stage'),'updated_at':state.get('updated_at',state.get('created_at','')),'task_path':str(d)})
    return sorted(items,key=lambda x:(x['updated_at'],x['task_id']),reverse=True)

def latest_task(workspace):
    items=list_tasks(workspace)
    if not items:raise ValueError('No wealth-content-studio task found')
    return items[0]

def confirm_topic(workspace,task,selected_topic,user_confirmation):
    p=taskpath(workspace,task);state=read(p/'state.json')
    if state.get('stage')!='planned':raise ValueError('Task must be at planned stage before confirmation')
    if not (p/'topic-options.md').is_file():raise ValueError('Missing topic-options.md')
    if not str(selected_topic or '').strip():raise ValueError('确认语句有歧义，请明确选题编号或方向')
    stamp=now();dump(p/'selected-topic.json',{'selected_topic':str(selected_topic).strip(),
        'user_confirmation':str(user_confirmation).strip(),'confirmed_at':stamp})
    state['stage']='approved';state['updated_at']=stamp;state.setdefault('history',[]).append(
        {'stage':'approved','at':stamp,'event':'topic_confirmed','selected_topic':str(selected_topic).strip()})
    dump(p/'state.json',state)
    return {'task_id':task,'stage':'approved','selected_topic':str(selected_topic).strip()}

def confirm_source_theme(workspace,task,core_keyword,theme_keywords,source_topic,user_confirmation):
    """Freeze the three user-confirmed source-theme fields before retrieval or topic planning."""
    p=taskpath(workspace,task);state=read(p/'state.json')
    if state.get('stage')!='theme_planned':
        raise ValueError('Task must be at theme_planned stage before source-theme confirmation')
    brief=p/'source-theme-brief.md'
    if not brief.is_file() or not brief.read_text(encoding='utf-8').strip():
        raise ValueError('Missing source-theme-brief.md confirmation card')
    core=str(core_keyword or '').strip()
    themes=list(dict.fromkeys(str(item).strip() for item in (theme_keywords or []) if str(item).strip()))
    topic=str(source_topic or '').strip();confirmation=str(user_confirmation or '').strip()
    if not core:raise ValueError('规范核心关键词不能为空')
    if not 2<=len(themes)<=4:raise ValueError('主题关键词必须为 2–4 个非空词组')
    if not topic:raise ValueError('一句话原爆款主题不能为空')
    if core not in topic:raise ValueError('一句话原爆款主题必须原词包含规范核心关键词')
    if not any(theme in topic for theme in themes):
        raise ValueError('一句话原爆款主题必须原词包含至少 1 个主题关键词')
    if not confirmation or confirmation in ('继续','差不多','先出选题','先出选题看看','先生成选题看看'):
        raise ValueError('需要用户明确确认核心关键词、主题关键词和一句话原爆款主题三项')
    stamp=now();frozen={
        'canonical_core_keyword':core,'theme_keywords':themes,
        'confirmed_source_topic':topic,'confirmation_status':'confirmed',
        'user_confirmation':confirmation,'confirmed_at':stamp,
    }
    dump(p/'confirmed-source-theme.json',frozen)
    current=brief.read_text(encoding='utf-8').rstrip()
    block=(
        '\n\n## 已确认原主题冻结字段\n\n```yaml\n'
        f'canonical_core_keyword: {json.dumps(core,ensure_ascii=False)}\n'
        f'theme_keywords: {json.dumps(themes,ensure_ascii=False)}\n'
        f'confirmed_source_topic: {json.dumps(topic,ensure_ascii=False)}\n'
        'confirmation_status: confirmed\n```\n'
    )
    marker='\n\n## 已确认原主题冻结字段\n'
    if marker in current:current=current.split(marker,1)[0]
    brief.write_text(current+block,encoding='utf-8')
    state['stage']='theme_approved';state['updated_at']=stamp;state.setdefault('history',[]).append(
        {'stage':'theme_approved','at':stamp,'event':'source_theme_confirmed',
         'canonical_core_keyword':core,'theme_keywords':themes})
    dump(p/'state.json',state)
    return {'task_id':task,'stage':'theme_approved','canonical_core_keyword':core,
            'theme_keywords':themes,'confirmed_source_topic':topic}

def validate_hook_options(path):
    """Return ten numbered Hook headings or reject the candidate file."""
    p=Path(path)
    if not p.is_file():raise ValueError('Missing hook-options.md')
    text=p.read_text(encoding='utf-8')
    matches=re.findall(r'^##\s+(\d+)\.\s+(\S.*)$',text,re.M)
    numbers=[int(number) for number,_ in matches]
    if len(matches)!=10 or numbers!=list(range(1,11)):
        raise ValueError('hook-options.md 必须包含恰好 10 个按 1–10 编号的非空 Hook')
    return [{'number':int(number),'hook':hook.strip()} for number,hook in matches]

SCRIPT_BRIEF_SECTIONS=(
    '目标受众与具体处境','单一核心观点','旧认知与新认知','底层逻辑链','解释取舍','Hook承诺与兑现',
    '证据与适用边界','情绪与认知推进','禁止扩写','段落推进表',
)

def _markdown_section(text,heading):
    match=re.search(r'^##\s+'+re.escape(heading)+r'\s*$\n([\s\S]*?)(?=^##\s+|\Z)',text,re.M)
    return match.group(1).strip() if match else ''

def validate_script_brief(path):
    """Require a concrete pre-draft contract and at least four distinct content beats."""
    p=Path(path)
    if not p.is_file():raise ValueError('Missing script-brief.md')
    text=p.read_text(encoding='utf-8')
    missing=[heading for heading in SCRIPT_BRIEF_SECTIONS if not _markdown_section(text,heading)]
    if missing:raise ValueError('script-brief.md 缺少必填部分: '+', '.join(missing))
    table=_markdown_section(text,'段落推进表')
    beats=[]
    for line in table.splitlines():
        cells=[cell.strip() for cell in line.strip().strip('|').split('|')]
        if cells and re.fullmatch(r'\d+',cells[0]) and len(cells)>=6 and all(cells[:6]):
            beats.append(cells[:6])
    if len(beats)<4:
        raise ValueError('script-brief.md 段落推进表至少需要 4 个非空推进单元')
    return {'beat_count':len(beats),'sections':list(SCRIPT_BRIEF_SECTIONS)}

QUALITY_HARD_GATES=('选题与 Hook 锁定','事实与出处','原创边界','平台与财富合规','语言与逻辑')
QUALITY_DIMENSIONS=('Hook 兑现','核心观点','信息推进','证据匹配','生活代入','逻辑边界','口语表达','结尾闭环')

def validate_quality_scorecard(path):
    """Accept only a fully evidenced PASS scorecard at or above the quality floor."""
    p=Path(path)
    if not p.is_file():raise ValueError('Missing quality-report.md')
    text=p.read_text(encoding='utf-8')
    for gate in QUALITY_HARD_GATES:
        if not re.search(r'^-\s*'+re.escape(gate)+r'\s*[：:]\s*PASS\s*$',text,re.M|re.I):
            raise ValueError('质量报告硬性门槛未通过或缺失: '+gate)
    scores={}
    for dimension in QUALITY_DIMENSIONS:
        match=re.search(r'^-\s*'+re.escape(dimension)+r'\s*[：:]\s*(\d{1,2})/10\s*[—-]\s*(\S.*)$',text,re.M)
        if not match:raise ValueError('质量报告缺少带证据的评分: '+dimension)
        score=int(match.group(1))
        if score>10:raise ValueError('质量评分不能超过 10: '+dimension)
        scores[dimension]=score
    total=sum(scores.values())
    reported=re.search(r'^总分\s*[：:]\s*(\d{1,2})/80\s*$',text,re.M)
    if not reported or int(reported.group(1))!=total:
        raise ValueError('质量报告总分与 8 维评分不一致')
    verdict=re.search(r'^结论\s*[：:]\s*(PASS|REVISE)\s*$',text,re.M|re.I)
    if not verdict:raise ValueError('质量报告缺少 PASS/REVISE 结论')
    if min(scores.values())<7 or total<64 or verdict.group(1).upper()!='PASS':
        raise ValueError('质量评分低于通过门槛：总分至少 64/80，且任一维度不得低于 7/10')
    return {'scores':scores,'total':total,'verdict':'PASS'}

def confirm_hook(workspace,task,selected_hook,user_confirmation):
    p=taskpath(workspace,task);state=read(p/'state.json')
    if state.get('stage')!='hook_planned':raise ValueError('Task must be at hook_planned stage before Hook confirmation')
    hooks=validate_hook_options(p/'hook-options.md')
    choice=str(selected_hook or '').strip()
    if not choice:raise ValueError('确认语句有歧义，请明确 Hook 编号')
    if not choice.isdigit() or int(choice) not in range(1,11):raise ValueError('请明确选择 1–10 之间的 Hook 编号')
    selected=hooks[int(choice)-1];stamp=now()
    dump(p/'selected-hook.json',{'selected_hook':choice,'hook_text':selected['hook'],
        'user_confirmation':str(user_confirmation).strip(),'confirmed_at':stamp})
    state['stage']='hook_approved';state['updated_at']=stamp;state.setdefault('history',[]).append(
        {'stage':'hook_approved','at':stamp,'event':'hook_confirmed','selected_hook':choice})
    dump(p/'state.json',state)
    return {'task_id':task,'stage':'hook_approved','selected_hook':choice}

def reopen_hook_selection(workspace,task,reason):
    p=taskpath(workspace,task);state=read(p/'state.json');previous=state.get('stage')
    if previous not in ('hook_approved','drafted','reviewed','delivered'):
        raise ValueError('Only a Hook-approved or later task can reopen Hook selection')
    validate_hook_options(p/'hook-options.md')
    invalidated=['selected-hook.json','script-brief.md','draft.md','quality-report.md','final-script.md','合规审核报告.txt',
                 'part2','part3','part4','part5']
    stamp=now();state['stage']='hook_planned';state['updated_at']=stamp;state.setdefault('history',[]).append(
        {'stage':'hook_planned','at':stamp,'event':'hook_selection_reopened','from_stage':previous,
         'reason':str(reason).strip(),'invalidated_artifacts':invalidated})
    dump(p/'state.json',state)
    return {'task_id':task,'stage':'hook_planned','from_stage':previous,'invalidated_artifacts':invalidated}

def reopen_planning(workspace,task,reason):
    p=taskpath(workspace,task);state=read(p/'state.json');previous=state.get('stage')
    if previous not in ('approved','hook_planned','hook_approved','drafted','reviewed','delivered'):
        raise ValueError('Only an approved or later task can reopen planning')
    if not (p/'topic-options.md').is_file():raise ValueError('Missing topic-options.md')
    stamp=now();state['stage']='planned';state['updated_at']=stamp;state.setdefault('history',[]).append(
        {'stage':'planned','at':stamp,'event':'planning_reopened','from_stage':previous,'reason':str(reason).strip()})
    dump(p/'state.json',state)
    return {'task_id':task,'stage':'planned','from_stage':previous}

def save_artifact_version(workspace,task,artifact,source,event='updated'):
    allowed={'input.md'}|{name for names in ARTIFACTS.values() for name in names}
    if artifact not in allowed:raise ValueError('Unsupported artifact: '+str(artifact))
    p=taskpath(workspace,task);state=read(p/'state.json');src=Path(source).expanduser().resolve()
    if not src.is_file():raise ValueError('Artifact source not found')
    content=src.read_text(encoding='utf-8');versions=p/'versions';versions.mkdir(exist_ok=True)
    stem=Path(artifact).stem;suffix=Path(artifact).suffix
    used=[]
    for item in versions.glob(stem+'.v*'+suffix):
        m=re.fullmatch(re.escape(stem)+r'\.v(\d+)'+re.escape(suffix),item.name)
        if m:used.append(int(m.group(1)))
    version=max(used,default=0)+1
    (versions/f'{stem}.v{version}{suffix}').write_text(content,encoding='utf-8')
    (p/artifact).write_text(content,encoding='utf-8')
    stamp=now();state['updated_at']=stamp;state.setdefault('history',[]).append(
        {'event':str(event),'artifact':artifact,'version':version,'at':stamp})
    dump(p/'state.json',state)
    return {'task_id':task,'artifact':artifact,'version':version}

def cmd_new(a):
    pasted=sys.stdin.read() if a.stdin else None
    print(json.dumps(create_task(a.workspace,a.input,pasted),ensure_ascii=False))

def cmd_status(a):
    p=taskpath(a.workspace,a.task);state=read(p/'state.json')
    print(json.dumps({'state':state,'files':sorted(x.name for x in p.iterdir() if x.is_file())},ensure_ascii=False,indent=2))

def cmd_advance(a):
    p=taskpath(a.workspace,a.task);state=read(p/'state.json');target=a.stage
    if target not in STAGES:raise ValueError('Unknown stage')
    cur=STAGES.index(state['stage']);nxt=STAGES.index(target)
    if nxt!=cur+1:raise ValueError('Stages must advance one step at a time')
    missing=[f for f in ARTIFACTS.get(target,[]) if not (p/f).is_file() or (p/f).stat().st_size==0]
    if missing:raise ValueError('Missing required artifacts: '+', '.join(missing))
    if target=='hook_planned':validate_hook_options(p/'hook-options.md')
    if target=='drafted':validate_script_brief(p/'script-brief.md')
    if target=='reviewed':validate_quality_scorecard(p/'quality-report.md')
    if target=='hook_approved':raise ValueError('Use select-hook to record explicit Hook confirmation')
    if target=='theme_approved':raise ValueError('Use confirm-theme to record explicit source-theme confirmation')
    if target=='approved':
        if not a.user_approved:raise ValueError('User confirmation required: --user-approved')
        selected=read(p/'selected-topic.json')
        if not selected.get('user_confirmation') or not selected.get('selected_topic'):
            raise ValueError('selected-topic.json needs user_confirmation and selected_topic')
    if target=='retrieved':
        frozen=read(p/'confirmed-source-theme.json')
        if frozen.get('confirmation_status')!='confirmed':
            raise ValueError('Source theme must be explicitly confirmed before retrieval')
        for name in ARTIFACTS[target]:
            result=read(p/name)
            if result.get('status') not in ('ok','partial','unavailable') or not isinstance(result.get('results'),list):
                raise ValueError(name+' invalid: expected status and results list')
            if result.get('status')=='ok' and not result['results']:
                raise ValueError(name+' cannot claim ok with empty results')
    stamp=now();state['stage']=target;state['updated_at']=stamp;state['history'].append({'stage':target,'at':stamp});dump(p/'state.json',state)
    print(json.dumps({'task_id':a.task,'stage':target},ensure_ascii=False))

def main():
    parser=argparse.ArgumentParser();sub=parser.add_subparsers(dest='cmd',required=True)
    d=sub.add_parser('discover');d.add_argument('--workspace',required=True);d.add_argument('--extra-root',action='append',default=[])
    r=sub.add_parser('route');r.add_argument('--text',default='');r.add_argument('--attachment',action='append',default=[]);r.add_argument('--wealth-context',action='store_true');r.add_argument('--content-kind',choices=['viral_copy','unknown','other'],default='unknown')
    n=sub.add_parser('new');n.add_argument('--workspace',required=True);n.add_argument('--input',action='append',default=[]);n.add_argument('--stdin',action='store_true')
    s=sub.add_parser('status');s.add_argument('--workspace',required=True);s.add_argument('--task',required=True)
    l=sub.add_parser('list');l.add_argument('--workspace',required=True)
    q=sub.add_parser('latest');q.add_argument('--workspace',required=True)
    c=sub.add_parser('confirm');c.add_argument('--workspace',required=True);c.add_argument('--task',required=True);c.add_argument('--topic',required=True);c.add_argument('--confirmation',required=True)
    t=sub.add_parser('confirm-theme');t.add_argument('--workspace',required=True);t.add_argument('--task',required=True);t.add_argument('--core-keyword',required=True);t.add_argument('--theme-keyword',action='append',required=True);t.add_argument('--source-topic',required=True);t.add_argument('--confirmation',required=True)
    h=sub.add_parser('select-hook');h.add_argument('--workspace',required=True);h.add_argument('--task',required=True);h.add_argument('--hook',required=True);h.add_argument('--confirmation',required=True)
    k=sub.add_parser('rehook');k.add_argument('--workspace',required=True);k.add_argument('--task',required=True);k.add_argument('--reason',required=True)
    y=sub.add_parser('replan');y.add_argument('--workspace',required=True);y.add_argument('--task',required=True);y.add_argument('--reason',required=True)
    z=sub.add_parser('save');z.add_argument('--workspace',required=True);z.add_argument('--task',required=True);z.add_argument('--artifact',required=True);z.add_argument('--source',required=True);z.add_argument('--event',default='updated')
    v=sub.add_parser('advance');v.add_argument('--workspace',required=True);v.add_argument('--task',required=True);v.add_argument('--stage',required=True,choices=STAGES);v.add_argument('--user-approved',action='store_true')
    a=parser.parse_args()
    try:
        if a.cmd=='discover':print(json.dumps(discover(a.workspace,a.extra_root),ensure_ascii=False,indent=2))
        elif a.cmd=='route':print(json.dumps(classify_trigger(a.text,a.attachment,a.wealth_context,a.content_kind),ensure_ascii=False,indent=2))
        elif a.cmd=='new':cmd_new(a)
        elif a.cmd=='status':cmd_status(a)
        elif a.cmd=='list':print(json.dumps({'tasks':list_tasks(a.workspace)},ensure_ascii=False,indent=2))
        elif a.cmd=='latest':print(json.dumps(latest_task(a.workspace),ensure_ascii=False,indent=2))
        elif a.cmd=='confirm':print(json.dumps(confirm_topic(a.workspace,a.task,a.topic,a.confirmation),ensure_ascii=False,indent=2))
        elif a.cmd=='confirm-theme':print(json.dumps(confirm_source_theme(a.workspace,a.task,a.core_keyword,a.theme_keyword,a.source_topic,a.confirmation),ensure_ascii=False,indent=2))
        elif a.cmd=='select-hook':print(json.dumps(confirm_hook(a.workspace,a.task,a.hook,a.confirmation),ensure_ascii=False,indent=2))
        elif a.cmd=='rehook':print(json.dumps(reopen_hook_selection(a.workspace,a.task,a.reason),ensure_ascii=False,indent=2))
        elif a.cmd=='replan':print(json.dumps(reopen_planning(a.workspace,a.task,a.reason),ensure_ascii=False,indent=2))
        elif a.cmd=='save':print(json.dumps(save_artifact_version(a.workspace,a.task,a.artifact,a.source,a.event),ensure_ascii=False,indent=2))
        else:cmd_advance(a)
    except (OSError,ValueError,KeyError,json.JSONDecodeError) as e:
        print('ERROR: '+str(e),file=sys.stderr);sys.exit(1)
if __name__=='__main__':main()
