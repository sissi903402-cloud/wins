from pathlib import Path
import json, re, hashlib, datetime
ROOT=Path(__file__).resolve().parents[1]
CATEGORIES=('topics','hooks','structures','psychology','techniques','cases')
REQUIRED=('id','category','title','mechanism','steps','applicable_contexts','failure_conditions','source_ids','source_domain','target_domains','evidence_level','tags','status')
def load(path):return json.loads(Path(path).read_text(encoding='utf-8'))
def save(path,data):
 p=Path(path);p.parent.mkdir(parents=True,exist_ok=True);tmp=p.with_suffix(p.suffix+'.tmp');tmp.write_text(json.dumps(data,ensure_ascii=False,indent=2)+'\n',encoding='utf-8');tmp.replace(p)
def validate(d):
 errors=[f'missing {k}' for k in REQUIRED if k not in d]
 if errors:return errors
 if not isinstance(d['id'],str) or not re.fullmatch(r'[A-Z]+-[0-9]{4,}',d['id']):errors.append('invalid id')
 if d['category'] not in CATEGORIES:errors.append('invalid category')
 if d['status'] not in ('pending','approved'):errors.append('invalid status')
 if d['evidence_level'] not in ('hypothesis','observed','validated'):errors.append('invalid evidence_level')
 for k in ('steps','applicable_contexts','failure_conditions','source_ids','target_domains'):
  if not isinstance(d[k],list) or not d[k] or not all(isinstance(v,str) and v.strip() for v in d[k]):errors.append('invalid '+k)
 if not isinstance(d['tags'],list) or not all(isinstance(v,str) for v in d['tags']):errors.append('invalid tags')
 for k in ('title','mechanism','source_domain'):
  if not isinstance(d[k],str) or not d[k].strip():errors.append('invalid '+k)
 if isinstance(d['mechanism'],str) and len(d['mechanism'])<15:errors.append('mechanism too short')
 return errors
def cards():
 for cat in CATEGORIES:
  for p in sorted((ROOT/'knowledge'/cat).glob('*.json')):
   try:yield p,load(p)
   except (ValueError,OSError):continue
def normalize(s):return ''.join(re.findall(r'\w+',s.lower()))
def now():return datetime.datetime.now(datetime.timezone.utc).isoformat()
