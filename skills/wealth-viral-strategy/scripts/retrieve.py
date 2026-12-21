import argparse,re,json
from common import cards
p=argparse.ArgumentParser();p.add_argument('--query',required=True);p.add_argument('--limit',type=int,default=8);a=p.parse_args()
terms=[t.lower() for t in re.findall(r'[a-zA-Z0-9_]+|[\u4e00-\u9fff]{1,}',a.query)]
results=[]
for path,d in cards():
 hay=' '.join(str(d.get(k,'')) for k in ('title','mechanism','tags','applicable_contexts','target_domains','example_topics','example_hooks','structure_variants','psychology_variants','technique_variants')).lower()
 score=sum((3 if t in str(d.get('title','')).lower() else 1) for t in terms if t in hay)
 # Basic Chinese substring fallback; semantic re-ranking belongs to Agent.
 if score:results.append((score,d))
results.sort(key=lambda x:(-x[0],x[1]['id']))
print(json.dumps([{'score':s,'id':d['id'],'title':d['title'],'category':d['category'],'evidence_level':d['evidence_level'],'mechanism':d['mechanism']} for s,d in results[:max(0,a.limit)]],ensure_ascii=False,indent=2))
