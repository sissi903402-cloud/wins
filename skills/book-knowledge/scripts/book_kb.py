#!/usr/bin/env python3
"""Book Knowledge V1: local import, exact-source validation, SQLite search."""
import argparse, json, sqlite3, re, sys, hashlib, time, shutil
from pathlib import Path

from book_structure import analyze_quality, extract_document, segment_document

def dump(path, obj):
    path.parent.mkdir(parents=True,exist_ok=True)
    path.write_text(json.dumps(obj,ensure_ascii=False,indent=2),encoding='utf-8')
def load(path): return json.loads(path.read_text(encoding='utf-8'))
def normalize(s): return s.replace('\r\n','\n').replace('\r','\n').replace('\x00','')
def extract(path):
    suffix=path.suffix.lower()
    if suffix=='.txt': return normalize(path.read_text(encoding='utf-8-sig'))
    if suffix=='.docx':
        from docx import Document
        return normalize('\n'.join(p.text for p in Document(str(path)).paragraphs))
    if suffix=='.pdf':
        import fitz
        with fitz.open(str(path)) as pdf:
            pages=[p.get_text('text') for p in pdf]
        if sum(len(x.strip()) for x in pages)<max(200, len(pages)*20):
            raise ValueError('PDF has insufficient extractable text; prepare OCR manually before import')
        return normalize('\n\n'.join(f'[PDF PAGE {i+1}]\n{p}' for i,p in enumerate(pages)))
    if suffix=='.epub':
        from ebooklib import epub, ITEM_DOCUMENT
        from bs4 import BeautifulSoup
        book=epub.read_epub(str(path))
        return normalize('\n\n'.join(BeautifulSoup(item.get_content(),'html.parser').get_text('\n',strip=True) for item in book.get_items() if item.get_type()==ITEM_DOCUMENT))
    raise ValueError('Supported formats: .txt .docx .pdf .epub')
def chapters(text):
    lines=text.splitlines(keepends=True); matches=[]; offset=0
    pat=re.compile(r'^\s*(?:第[一二三四五六七八九十百零〇0-9]+[章节篇]|chapter\s+\d+)\b',re.I)
    for line in lines:
        if pat.search(line.strip()) and len(line.strip())<90: matches.append((offset,line.strip()))
        offset+=len(line)
    if not matches or matches[0][0]>0: matches.insert(0,(0,'前言/开篇'))
    matches=sorted(set(matches))
    out=[]
    for i,(start,title) in enumerate(matches):
        end=matches[i+1][0] if i+1<len(matches) else len(text)
        if end>start: out.append({'id':f'CH{i+1:03d}','title':title,'start':start,'end':end,'text':text[start:end]})
    return out

def cmd_import(a,w):
    source=Path(a.file).expanduser().resolve(); dest=w/'books'/a.book_id
    if dest.exists() and not a.replace: raise ValueError('Book already exists; use --replace to reimport (may invalidate cards)')
    text=extract(source)
    if len(text.strip())<200: raise ValueError('Book text too short; check extraction')
    dump(dest/'metadata.json',{'book_id':a.book_id,'title':a.title,'author':a.author,'source_file':str(source),'source_format':source.suffix.lower(),'rights_note':a.rights_note})
    dump(dest/'chapters.json',chapters(text))
    print(json.dumps({'status':'ok','book_id':a.book_id,'chapters':len(chapters(text)),'characters':len(text),'warning':'Chapter boundaries are heuristic; review chapters.json before extracting cards'},ensure_ascii=False))

def cmd_verify(a,w):
    cs=load(w/'books'/a.book_id/'chapters.json'); lookup={c['id']:c for c in cs}
    src=Path(a.candidate); data=load(src); cards=data if isinstance(data,list) else [data]
    results=[]
    for c in cards:
        chapter=lookup.get(c.get('chapter_id')); quote=c.get('quote',''); start=c.get('quote_start'); end=c.get('quote_end')
        valid=(c.get('book_id')==a.book_id and chapter is not None and isinstance(start,int) and isinstance(end,int) and 0<=start<end<=len(chapter['text']) and len(quote)<=120 and chapter['text'][start:end]==quote)
        c['verification_status']='source_matched' if valid else 'needs_review'
        c['source_locator']={'chapter_id':c.get('chapter_id'),'start':start,'end':end}
        results.append({'id':c.get('id'),'status':c['verification_status']})
    target=w/'candidates'/a.book_id/src.name; dump(target,cards)
    print(json.dumps({'status':'ok','saved_to':str(target),'results':results,'note':'source_matched verifies literal quote only, not truth of the claim'},ensure_ascii=False))

def conn(w):
    db=w/'index'/'knowledge.db';db.parent.mkdir(parents=True,exist_ok=True)
    con=sqlite3.connect(str(db));con.row_factory=sqlite3.Row
    con.execute('CREATE TABLE IF NOT EXISTS cards (id TEXT PRIMARY KEY,book_id TEXT,chapter_id TEXT,type TEXT,claim TEXT,quote TEXT,body TEXT,raw_json TEXT)')
    try:
        con.execute('CREATE VIRTUAL TABLE IF NOT EXISTS cards_fts USING fts5(id UNINDEXED, claim, body, tokenize="unicode61")')
    except sqlite3.OperationalError: pass
    return con

def cmd_index(a,w):
    con=conn(w); con.execute('DELETE FROM cards')
    hasfts=bool(con.execute("SELECT 1 FROM sqlite_master WHERE name='cards_fts'").fetchone())
    if hasfts: con.execute('DELETE FROM cards_fts')
    count=0;seen_ids=set()
    for f in (w/'candidates').glob('*/*.json'):
        data=load(f)
        for c in data if isinstance(data,list) else [data]:
            if c.get('verification_status')!='source_matched':continue
            if c.get('id') in seen_ids:raise ValueError('Duplicate global card id: '+str(c.get('id')))
            seen_ids.add(c.get('id'))
            body=' '.join(str(c.get(k,'')) for k in ('reasoning','limitations','audience_problem'))+' '+' '.join(c.get('tags',[]))
            vals=(c['id'],c['book_id'],c['chapter_id'],c['type'],c['claim'],c['quote'],body,json.dumps(c,ensure_ascii=False))
            con.execute('INSERT OR REPLACE INTO cards VALUES (?,?,?,?,?,?,?,?)',vals)
            if hasfts: con.execute('INSERT INTO cards_fts(id,claim,body) VALUES(?,?,?)',(c['id'],c['claim'],body))
            count+=1
    con.commit();con.close();print(json.dumps({'status':'ok','indexed':count}))

def _source_context(w,card):
    bid=card.get('book_id');cid=card.get('chapter_id');meta={};chapter={}
    meta_path=w/'books'/str(bid)/'metadata.json';chapters_path=w/'books'/str(bid)/'chapters.json'
    if meta_path.exists():meta=load(meta_path)
    if chapters_path.exists():chapter=next((c for c in load(chapters_path) if c.get('id')==cid),{})
    return {'book_id':bid,'book_title':meta.get('title'),'chapter_id':cid,'chapter_title':chapter.get('title'),'quote':card.get('quote'),'quote_start':card.get('quote_start'),'quote_end':card.get('quote_end'),'verification_status':card.get('verification_status')}

def _with_source(w,card):
    item=dict(card);item['source']=_source_context(w,card);return item

def cmd_search(a,w):
    con=conn(w);query=a.query.strip();clauses=[];params=[]
    if a.book_id:clauses.append('book_id=?');params.append(a.book_id)
    if a.type:clauses.append('type=?');params.append(a.type)
    rows=con.execute('SELECT raw_json FROM cards'+(' WHERE '+' AND '.join(clauses) if clauses else ''),params).fetchall();con.close()
    chunks=[x for x in re.split(r'[\s，。！？、；：,.!?;:]+',query) if x]
    terms=set(chunks)
    for chunk in chunks:
        for sequence in re.findall(r'[\u4e00-\u9fff]+',chunk):
            for size in (2,3,4):
                terms.update(sequence[i:i+size] for i in range(max(0,len(sequence)-size+1)))
    stop={'什么','哪些','怎么','如何','为什么','普通人','不同','有关','关于','存在'}
    terms={term.lower() for term in terms if len(term)>=2 and term not in stop}
    intent=None
    if any(word in query for word in ('案例','故事','人物','事件')):intent='case'
    elif any(word in query for word in ('反常识','认知冲突')):intent='counterintuitive'
    scored=[]
    for row in rows:
        card=json.loads(row['raw_json'])
        if intent and card.get('type')!=intent:
            continue
        haystack=' '.join([str(card.get('claim','')),str(card.get('reasoning','')),str(card.get('limitations','')),str(card.get('audience_problem','')),' '.join(card.get('tags',[]))]).lower()
        if '真实' in query and card.get('type')=='case' and any(mark in str(card.get('limitations','')) for mark in ('虚构','寓言')):
            continue
        matched=sorted((term for term in terms if term in haystack),key=lambda x:(-len(x),x))
        score=sum(len(term)**2 for term in matched)
        if intent and card.get('type')==intent:score+=25
        if score:scored.append((score,card,matched[:8]))
    scored.sort(key=lambda item:(-item[0],item[1].get('id','')))
    items=[]
    for score,card,matched in scored[:a.limit]:
        item=_with_source(w,card);item['retrieval']={'score':score,'matched_terms':matched,'method':'explainable_substring_rank'};items.append(item)
    print(json.dumps({'status':'ok','items':items,'count':len(items),'warnings':['当前是可解释的关键词/中文片段排序，不是向量语义检索；零结果不代表知识库中绝对不存在']},ensure_ascii=False,indent=2))

def cmd_get(a,w):
    con=conn(w);row=con.execute('SELECT raw_json FROM cards WHERE id=?',(a.card_id,)).fetchone();con.close()
    if not row:raise ValueError('Unknown or unindexed card id')
    item=_with_source(w,json.loads(row['raw_json']))
    print(json.dumps({'status':'ok','item':item},ensure_ascii=False,indent=2))

def _all_indexed_cards(w):
    con=conn(w);rows=con.execute('SELECT raw_json FROM cards').fetchall();con.close()
    return [json.loads(row['raw_json']) for row in rows]

def cmd_related(a,w):
    cards=_all_indexed_cards(w);by_id={c['id']:c for c in cards};anchor=None
    if a.card_id:
        anchor=by_id.get(a.card_id)
        if not anchor:raise ValueError('Unknown or unindexed card id')
    elif a.query:
        terms=[t for t in re.split(r'\s+',a.query.strip()) if t]
        anchor={'id':None,'tags':terms,'claim':a.query}
    else:raise ValueError('Provide --card-id or --query')
    items=[];seen=set()
    for path in sorted((w/'relations').glob('*.json')):
        data=load(path);relations=data if isinstance(data,list) else [data]
        for rel in relations:
            sid=rel.get('source_card_id');tid=rel.get('target_card_id')
            if a.card_id not in {sid,tid}:continue
            other=tid if sid==a.card_id else sid
            if other not in by_id:continue
            items.append({**rel,'direction':'outgoing' if sid==a.card_id else 'incoming','match_kind':'reviewed_relation','card':_with_source(w,by_id[other])});seen.add(other)
    anchor_terms=set(anchor.get('tags',[]))|set(re.findall(r'[\w\u4e00-\u9fff]{2,}',anchor.get('claim','')))
    for card in cards:
        if card.get('id')==anchor.get('id') or card.get('id') in seen:continue
        terms=set(card.get('tags',[]))|set(re.findall(r'[\w\u4e00-\u9fff]{2,}',card.get('claim','')))
        overlap=sorted(anchor_terms&terms)
        if overlap:
            items.append({'source_card_id':anchor.get('id'),'target_card_id':card['id'],'relation':'candidate_related','rationale':'共享标签或关键词：'+'、'.join(overlap[:6]),'confidence':'low','verification_status':'candidate','match_kind':'explainable_overlap','card':_with_source(w,card)})
    items=items[:a.limit]
    print(json.dumps({'status':'ok','anchor':_with_source(w,anchor) if anchor.get('id') else anchor,'items':items,'count':len(items),'warnings':['candidate_related 仅是待人工复核的可解释候选，不等同于已核查跨书关系']},ensure_ascii=False,indent=2))

def cmd_books(a,w):
    items=[]
    for meta_path in sorted((w/'books').glob('*/metadata.json')):
        meta=load(meta_path);bid=meta.get('book_id',meta_path.parent.name)
        chapters=load(meta_path.parent/'chapters.json') if (meta_path.parent/'chapters.json').exists() else []
        tasks=[load(p) for p in (w/'tasks'/bid).glob('*.json')]
        card_count=0
        for p in (w/'candidates'/bid).glob('*.json'):
            data=load(p);card_count+=len(data) if isinstance(data,list) else 1
        items.append({'book_id':bid,'title':meta.get('title'),'quality_status':meta.get('quality_status'),'source_format':meta.get('source_format'),'chapters_total':len(chapters),'chapters_complete':sum(t.get('status')=='complete' for t in tasks),'chapters_pending':sum(t.get('status','pending') in {'pending','retry'} for t in tasks),'chapters_failed':sum(t.get('status')=='failed' for t in tasks),'cards':card_count})
    print(json.dumps({'status':'ok','books':items,'count':len(items)},ensure_ascii=False,indent=2))

def cmd_status(a,w):
    tasks=[load(p) for p in (w/'tasks').glob('*/*.json')];cards=[]
    for p in (w/'candidates').glob('*/*.json'):
        data=load(p);cards.extend(data if isinstance(data,list) else [data])
    manifest=read_manifest(w)
    book_entries=manifest.get('books',{});tasks_by_book={}
    for task in tasks:tasks_by_book.setdefault(task.get('book_id'),[]).append(task)
    complete_books={bid for bid in book_entries if tasks_by_book.get(bid) and all(t.get('status')=='complete' for t in tasks_by_book[bid])}
    ready_books={bid for bid,entry in book_entries.items() if bid not in complete_books and entry.get('status')!='error'}
    result={'status':'ok','books_total':len(book_entries),'books_ready':len(ready_books),'books_complete':len(complete_books),'chapters_total':len(tasks),'chapters_complete':sum(t.get('status')=='complete' for t in tasks),'chapters_pending':sum(t.get('status','pending') in {'pending','retry'} for t in tasks),'chapters_failed':sum(t.get('status')=='failed' for t in tasks),'cards_total':len(cards),'cards_source_matched':sum(c.get('verification_status')=='source_matched' for c in cards),'cards_needing_review':sum(c.get('verification_status')!='source_matched' for c in cards)}
    print(json.dumps(result,ensure_ascii=False,indent=2))

def cmd_quality(a,w):
    files=list((w/'candidates'/a.book_id).glob('*.json'));cards=[]
    for f in files:
        d=load(f);cards.extend(d if isinstance(d,list) else [d])
    chapter_ids={c['id'] for c in load(w/'books'/a.book_id/'chapters.json')}
    covered={c.get('chapter_id') for c in cards}
    seen=set();duplicates=[]
    for c in cards:
        k=(c.get('chapter_id'),c.get('claim','').strip())
        if k in seen:duplicates.append(c.get('id'))
        seen.add(k)
    print(json.dumps({'status':'ok','cards':len(cards),'source_matched':sum(c.get('verification_status')=='source_matched' for c in cards),'uncovered_chapters':sorted(chapter_ids-covered),'exact_duplicate_claims':duplicates,'warnings':['Manual semantic duplicate review and chapter coverage review still required']},ensure_ascii=False,indent=2))


def digest(path):
    h=hashlib.sha256()
    with path.open('rb') as f:
        for chunk in iter(lambda:f.read(1024*1024),b''):h.update(chunk)
    return h.hexdigest()

def _quality_markdown(report):
    metrics=report['metrics']
    issues='、'.join(metrics['issues']) or '未发现自动规则命中的问题'
    remediation='；'.join(metrics['remediation']) or '可进入小规模深度提取'
    return (
        f"# {report['title']} — 解析质量报告\n\n"
        f"- 状态：`{metrics['quality_status']}`\n"
        f"- 格式：`{report['source_format']}`\n"
        f"- 提取字数：{metrics['extracted_characters']}\n"
        f"- 真实章节：{metrics['real_unit_count']}\n"
        f"- 兜底分块：{metrics['fallback_unit_count']}\n"
        f"- 文本页覆盖率：{metrics['text_page_coverage']:.2%}\n"
        f"- 乱码替换率：{metrics['replacement_ratio']:.4%}\n"
        f"- 重复段落率：{metrics['duplicate_paragraph_ratio']:.2%}\n"
        f"- 章节大小（最小/中位/最大）：{metrics['unit_size']['min']} / {metrics['unit_size']['median']} / {metrics['unit_size']['max']}\n"
        f"- 问题：{issues}\n"
        f"- 建议：{remediation}\n\n"
        f"源文件 SHA256：`{report['source_sha256']}`\n"
    )

def quality_repair(a,w):
    inbox=Path(a.inbox).expanduser().resolve();staging=Path(a.staging).expanduser().resolve()
    if not inbox.is_dir():raise ValueError('Inbox directory does not exist')
    reports_dir=w/'reports'/'quality';reports_dir.mkdir(parents=True,exist_ok=True)
    sources=sorted((p for p in (inbox.rglob('*') if a.recursive else inbox.iterdir()) if p.is_file() and p.suffix.lower() in {'.pdf','.epub','.docx','.txt','.mobi'}),key=lambda x:str(x).lower())
    summary=[];expected_tasks=set()
    for source in sources:
        sha=digest(source);bid=safe_id(source.stem,sha)
        document=extract_document(source);units=segment_document(document);metrics=analyze_quality(document,units)
        report={'book_id':bid,'title':source.stem,'source_file':str(source),'source_format':source.suffix.lower(),'source_sha256':sha,'metrics':metrics}
        dump(reports_dir/(bid+'.json'),report)
        (reports_dir/(bid+'.md')).write_text(_quality_markdown(report),encoding='utf-8')
        if metrics['quality_status']=='pass':
            dest=staging/'books'/bid
            dump(dest/'chapters.json',units)
            dump(dest/'metadata.json',{'book_id':bid,'title':source.stem,'source_file':str(source),'sha256':sha,'source_format':source.suffix.lower(),'quality_status':'pass','quality_report':str(reports_dir/(bid+'.json'))})
            for unit in units:
                task=staging/'tasks'/bid/(unit['id']+'.json');expected_tasks.add(task.resolve())
                dump(task,{'book_id':bid,'chapter_id':unit['id'],'status':'pending','card_file':f'candidates/{bid}/{unit["id"]}.json'})
        summary.append({'book_id':bid,'title':source.stem,'source_format':source.suffix.lower(),**metrics,'report':str(reports_dir/(bid+'.md'))})
    for task in staging.glob('tasks/*/*.json'):
        if task.resolve() not in expected_tasks:task.unlink()
    result={'version':'quality-repair-v1.2','book_count':len(summary),'books':summary}
    dump(w/'reports'/'quality-summary.json',result)
    lines=['# 书籍解析质量汇总','',f'共 {len(summary)} 本。','', '| 书名 | 格式 | 状态 | 字数 | 真实章节 | 兜底块 |', '|---|---:|---:|---:|---:|---:|']
    lines += [f"| {item['title']} | {item['source_format']} | {item['quality_status']} | {item['extracted_characters']} | {item['real_unit_count']} | {item['fallback_unit_count']} |" for item in summary]
    (w/'reports'/'quality-summary.md').write_text('\n'.join(lines)+'\n',encoding='utf-8')
    print(json.dumps({'status':'ok','book_count':len(summary),'summary':str(w/'reports'/'quality-summary.json')},ensure_ascii=False,indent=2))

def _chapter_hash(chapter):
    return hashlib.sha256(chapter.get('text','').encode('utf-8')).hexdigest()

def _cards_match_chapter(path,book_id,chapter):
    if not path.exists():return False
    try:
        data=load(path);cards=data if isinstance(data,list) else [data]
    except Exception:
        return False
    if not cards:return False
    text=chapter.get('text','')
    for card in cards:
        start=card.get('quote_start');end=card.get('quote_end');quote=card.get('quote','')
        if (card.get('book_id')!=book_id or card.get('chapter_id')!=chapter.get('id') or
            card.get('verification_status')!='source_matched' or not isinstance(start,int) or
            not isinstance(end,int) or not (0<=start<end<=len(text)) or text[start:end]!=quote):
            return False
    return True

def sync_staged(a,w):
    staging=Path(a.staging).expanduser().resolve()
    if not staging.is_dir():raise ValueError('Staging directory does not exist')
    staged=[]
    for meta_path in sorted(staging.glob('books/*/metadata.json')):
        meta=load(meta_path);bid=meta.get('book_id')
        chapters_path=meta_path.parent/'chapters.json'
        # A task directory is the active-set marker. It prevents stale staging books
        # left by an earlier scan from silently returning to the formal queue.
        if meta.get('quality_status')!='pass' or not bid or not chapters_path.exists() or not (staging/'tasks'/bid).is_dir():continue
        chapters=load(chapters_path)
        staged.append((bid,meta,chapters))
    if not staged:raise ValueError('No quality-pass books with active staged tasks')
    signature_payload=[{'book_id':bid,'source_sha256':meta.get('sha256'),'chapters':[(c['id'],_chapter_hash(c)) for c in chapters]} for bid,meta,chapters in staged]
    signature=hashlib.sha256(json.dumps(signature_payload,ensure_ascii=False,sort_keys=True).encode('utf-8')).hexdigest()
    sync_state_path=w/'state'/'formal-sync.json'
    prior_sync=load(sync_state_path) if sync_state_path.exists() else {}
    archive_created=False;archive_path=None
    if prior_sync.get('signature')!=signature:
        stamp=time.strftime('%Y%m%d-%H%M%S')
        archive_path=w/'archive'/('formal-sync-'+stamp)
        counter=1
        while archive_path.exists():
            archive_path=w/'archive'/(f'formal-sync-{stamp}-{counter}');counter+=1
        archive_path.mkdir(parents=True)
        for name in ('books','tasks'):
            src=w/name
            if src.exists():shutil.copytree(src,archive_path/name)
        manifest=manifest_path(w)
        if manifest.exists():
            (archive_path/'state').mkdir(parents=True,exist_ok=True)
            shutil.copy2(manifest,archive_path/'state'/'manifest.json')
        archive_created=True

    old_tasks={}
    for path in (w/'tasks').glob('*/*.json'):
        try:old_tasks[(path.parent.name,path.stem)]=load(path)
        except Exception:pass
    # Exact, validated workspace-owned targets only. Candidates and source books are untouched.
    for target in (w/'books',w/'tasks'):
        if target.exists():shutil.rmtree(target)
        target.mkdir(parents=True,exist_ok=True)
    manifest={'version':2,'synced_at':time.strftime('%Y-%m-%dT%H:%M:%S'),'sync_signature':signature,'books':{}}
    preserved=0;pending=0
    for bid,meta,chapters in staged:
        formal_chapters=[]
        for chapter in chapters:
            item=dict(chapter);item['chapter_sha256']=_chapter_hash(chapter);formal_chapters.append(item)
        dest=w/'books'/bid
        formal_meta=dict(meta);formal_meta['formal_sync_signature']=signature
        dump(dest/'metadata.json',formal_meta);dump(dest/'chapters.json',formal_chapters)
        complete_count=0
        for chapter in formal_chapters:
            cid=chapter['id'];old=old_tasks.get((bid,cid),{})
            can_preserve=(old.get('status')=='complete' and old.get('chapter_sha256')==chapter['chapter_sha256'] and _cards_match_chapter(w/'candidates'/bid/(cid+'.json'),bid,chapter))
            task={'book_id':bid,'chapter_id':cid,'chapter_sha256':chapter['chapter_sha256'],'status':'complete' if can_preserve else 'pending','card_file':f'candidates/{bid}/{cid}.json'}
            if can_preserve:
                task.update({k:v for k,v in old.items() if k in {'card_count','completed_at'}});preserved+=1;complete_count+=1
            else:pending+=1
            dump(w/'tasks'/bid/(cid+'.json'),task)
        manifest['books'][bid]={'file':meta.get('source_file'),'sha256':meta.get('sha256'),'book_id':bid,'title':meta.get('title'),'status':'complete' if complete_count==len(chapters) else 'ready_for_analysis','quality_status':'pass','chapters':len(chapters),'complete_chapters':complete_count,'pending_chapters':len(chapters)-complete_count,'updated_at':manifest['synced_at']}
    dump(manifest_path(w),manifest)
    dump(sync_state_path,{'signature':signature,'synced_at':manifest['synced_at'],'books':len(staged)})
    result={'status':'ok','books_synced':len(staged),'chapters_total':preserved+pending,'preserved_complete':preserved,'pending':pending,'archive_created':archive_created,'archive':str(archive_path) if archive_path else None,'signature':signature}
    print(json.dumps(result,ensure_ascii=False,indent=2))

def manifest_path(w):return w/'state'/'manifest.json'
def read_manifest(w):
    p=manifest_path(w)
    return load(p) if p.exists() else {'version':1,'books':{}}
def safe_id(stem,sha):
    name=re.sub(r'[^a-zA-Z0-9_-]+','-',stem).strip('-')[:36] or 'book'
    return name+'-'+sha[:10]
def batch(a,w):
    inbox=Path(a.inbox).expanduser().resolve()
    if not inbox.is_dir():raise ValueError('Inbox directory does not exist')
    w.mkdir(parents=True,exist_ok=True)
    state=read_manifest(w); books=state['books']; report=[]
    sources=sorted((p for p in (inbox.rglob('*') if a.recursive else inbox.iterdir()) if p.is_file() and p.suffix.lower() in {'.pdf','.epub','.docx','.txt'}),key=lambda x:str(x).lower())
    for source in sources:
        sha=digest(source); bid=safe_id(source.stem,sha)
        prior=books.get(bid)
        if prior and prior.get('status') in {'ready_for_analysis','complete'} and (w/'books'/bid/'chapters.json').exists():
            report.append({'file':str(source),'book_id':bid,'status':'skipped_unchanged'});continue
        duplicate=next(((existing_bid,entry) for existing_bid,entry in books.items() if entry.get('sha256')==sha and entry.get('status') in {'ready_for_analysis','complete'} and (w/'books'/existing_bid/'chapters.json').exists()),None)
        if duplicate:
            existing_bid,_=duplicate
            report.append({'file':str(source),'book_id':existing_bid,'sha256':sha,'status':'skipped_duplicate'});continue
        entry={'file':str(source),'sha256':sha,'book_id':bid,'status':'processing','updated_at':time.strftime('%Y-%m-%dT%H:%M:%S')}
        books[bid]=entry;dump(manifest_path(w),state)
        try:
            text=extract(source)
            if len(text.strip())<200:raise ValueError('Insufficient extractable text')
            parts=chapters(text)
            dest=w/'books'/bid
            dump(dest/'chapters.json',parts)
            dump(dest/'metadata.json',{'book_id':bid,'title':source.stem,'author':'unknown','source_file':str(source),'sha256':sha,'source_format':source.suffix.lower(),'rights_note':'private research; verify rights before reuse'})
            tasks=w/'tasks'/bid
            for c in parts:
                job=tasks/(c['id']+'.json')
                if not job.exists():dump(job,{'book_id':bid,'chapter_id':c['id'],'status':'pending','card_file':f'candidates/{bid}/{c["id"]}.json'})
            entry.update(status='ready_for_analysis',chapters=len(parts),pending_chapters=sum(load(j).get('status')!='complete' for j in tasks.glob('*.json')))
        except Exception as exc:entry.update(status='error',error=str(exc))
        dump(manifest_path(w),state)
        report.append({'file':str(source),**entry})
    dump(w/'reports'/'last_batch.json',{'count':len(report),'results':report})
    print(json.dumps({'status':'ok','count':len(report),'results':report,'note':'Batch parses books and queues chapters. AI deep extraction requires agent execution; not automatically performed by this CLI.'},ensure_ascii=False,indent=2))

def next_task(a,w):
    for path in sorted((w/'tasks').glob('*/*.json')):
        task=load(path)
        if task.get('status','pending') in {'pending','retry'}:
            chs=load(w/'books'/task['book_id']/'chapters.json')
            ch=next((x for x in chs if x['id']==task['chapter_id']),None)
            if ch is None:continue
            print(json.dumps({'status':'ok','task':task,'chapter':ch,'instruction':'Read full chapter in bounded chunks, create grounded cards, verify, then mark complete. Do not treat a long chapter excerpt as complete coverage.'},ensure_ascii=False,indent=2));return
    print(json.dumps({'status':'ok','task':None,'message':'No pending chapter tasks'},ensure_ascii=False))

def complete_task(a,w):
    path=w/'tasks'/a.book_id/(a.chapter_id+'.json')
    if not path.exists():raise ValueError('Unknown chapter task')
    cards_file=w/'candidates'/a.book_id/(a.chapter_id+'.json')
    if not cards_file.exists():raise ValueError('Missing verified candidate card file')
    data=load(cards_file);cards=data if isinstance(data,list) else [data]
    if not cards:raise ValueError('Empty cards file; use explicit no-findings review instead')
    if any(c.get('verification_status')!='source_matched' or c.get('chapter_id')!=a.chapter_id for c in cards):raise ValueError('Cards must all be source_matched for this chapter')
    task=load(path);task.update(status='complete',card_count=len(cards),completed_at=time.strftime('%Y-%m-%dT%H:%M:%S'));dump(path,task)
    print(json.dumps({'status':'ok','task':task},ensure_ascii=False))

def progress(a,w):
    books=read_manifest(w)['books'];tasks=[load(p) for p in (w/'tasks').glob('*/*.json')]
    print(json.dumps({'status':'ok','books':len(books),'ready_books':sum(v.get('status')=='ready_for_analysis' for v in books.values()),'error_books':[v for v in books.values() if v.get('status')=='error'],'chapters_total':len(tasks),'chapters_complete':sum(t.get('status')=='complete' for t in tasks),'chapters_pending':sum(t.get('status','pending') in {'pending','retry'} for t in tasks),'chapters_failed':sum(t.get('status')=='failed' for t in tasks)},ensure_ascii=False,indent=2))

def continuous(a,w):
    from continuous_runner import RunLock, make_codex_worker, run
    skill_root=Path(__file__).resolve().parents[1]
    worker=make_codex_worker(skill_root,w,model=a.model,timeout=a.timeout)
    with RunLock(w/'state'/'continuous.lock'):
        result=run(w,worker=worker,batch_size=a.batch_size,max_retries=a.max_retries,max_chapters=a.max_chapters)
    print(json.dumps(result,ensure_ascii=False,indent=2))
def main():
    p=argparse.ArgumentParser();p.add_argument('--workspace',default='workspace');sub=p.add_subparsers(dest='command',required=True)
    x=sub.add_parser('import');x.add_argument('--file',required=True);x.add_argument('--book-id',required=True);x.add_argument('--title',required=True);x.add_argument('--author',default='');x.add_argument('--rights-note',default='private reference');x.add_argument('--replace',action='store_true')
    x=sub.add_parser('verify');x.add_argument('--book-id',required=True);x.add_argument('--candidate',required=True)
    sub.add_parser('index')
    x=sub.add_parser('search');x.add_argument('--query',required=True);x.add_argument('--limit',type=int,default=10);x.add_argument('--book-id');x.add_argument('--type')
    x=sub.add_parser('get');x.add_argument('--card-id',required=True)
    x=sub.add_parser('related');x.add_argument('--card-id');x.add_argument('--query');x.add_argument('--limit',type=int,default=10)
    sub.add_parser('books')
    sub.add_parser('status')
    x=sub.add_parser('quality');x.add_argument('--book-id',required=True)
    x=sub.add_parser('batch');x.add_argument('--inbox',required=True);x.add_argument('--recursive',action='store_true')
    x=sub.add_parser('quality-repair');x.add_argument('--inbox',required=True);x.add_argument('--staging',required=True);x.add_argument('--recursive',action='store_true')
    x=sub.add_parser('sync-staged');x.add_argument('--staging',required=True)
    sub.add_parser('next-task')
    x=sub.add_parser('complete-task');x.add_argument('--book-id',required=True);x.add_argument('--chapter-id',required=True)
    sub.add_parser('progress')
    x=sub.add_parser('continuous');x.add_argument('--batch-size',type=int,default=20);x.add_argument('--max-retries',type=int,default=3);x.add_argument('--max-chapters',type=int);x.add_argument('--model');x.add_argument('--timeout',type=int,default=1800)
    a=p.parse_args();w=Path(a.workspace).expanduser().resolve()
    try: {'batch':batch,'quality-repair':quality_repair,'sync-staged':sync_staged,'next-task':next_task,'complete-task':complete_task,'progress':progress,'continuous':continuous}.get(a.command,globals().get('cmd_'+a.command))(a,w)
    except Exception as e:
        print(json.dumps({'status':'error','message':str(e)},ensure_ascii=False),file=sys.stderr);sys.exit(1)
if __name__=='__main__':main()
