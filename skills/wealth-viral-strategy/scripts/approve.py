import argparse,sys,json
from pathlib import Path
from common import ROOT,load,save,validate,cards,normalize,now
p=argparse.ArgumentParser(description='Run ONLY after explicit user approval');p.add_argument('file');a=p.parse_args();src=Path(a.file).resolve();pending=(ROOT/'workspace/pending').resolve()
if pending not in src.parents:sys.exit('Refusing: candidate must be in workspace/pending')
d=load(src);errors=validate(d)
if errors:sys.exit('Invalid card: '+', '.join(errors))
for path,old in cards():
 if old.get('id')==d['id'] or (old.get('category')==d['category'] and normalize(old.get('title',''))==normalize(d['title'])):sys.exit('Duplicate ID/title; review manually before approval: '+str(path))
d['status']='approved';d['approved_at']=now();dest=ROOT/'knowledge'/d['category']/(d['id']+'.json')
if dest.exists():sys.exit('Refusing overwrite')
save(dest,d)
record={'at':now(),'action':'approve','id':d['id'],'path':str(dest.relative_to(ROOT)),'candidate':str(src.relative_to(ROOT))}
with (ROOT/'history/changelog.jsonl').open('a',encoding='utf-8') as f:f.write(json.dumps(record,ensure_ascii=False)+'\n')
receipt=ROOT/'workspace/approved'/(d['id']+'.json');save(receipt,record)
print('APPROVED',dest)
