import sys,re,json,difflib
from pathlib import Path as P
def norm(t):return re.sub(r'[^\w]','',t.lower())
def files(p,pat):return [p] if p.is_file() else sorted(p.rglob(pat))
def match(txt,w):
 s='';ids=[]
 for i,row in enumerate(w):
  t=norm(row[2]);s+=t;ids+=[i]*len(t)
 if not txt or not s:return []
 hits=[]
 for m in difflib.SequenceMatcher(None,txt,s,autojunk=False).get_matching_blocks():
  if m.size<min(3,len(txt)):continue
  if hits and m.b-hits[-1][1]<7 and m.a-hits[-1][3]<7:
   hits[-1][1]=m.b+m.size;hits[-1][3]=m.a+m.size;hits[-1][4]+=m.size
  else:hits.append([m.b,m.b+m.size,m.a,m.a+m.size,m.size])
 return [dict(start=w[ids[a]][0],end=w[ids[b-1]][1],score=round(2*n/(len(txt)+b-a),3),said=s[a:b]) for a,b,c,d,n in hits if n>=min(4,len(txt))]
def main(d,v):
 data=[json.loads(p.read_text(encoding='utf8')) for p in files(P(v),'*.words.json')]
 result=[]
 for p in files(P(d),'*.txt'):
  if re.search('发布内容|报告|提示词|对标',p.name):continue
  for sentence in re.split('[。！？；\n]+',p.read_text(encoding='utf-8-sig')):
   if not norm(sentence):continue
   hits=[dict(video=x['source'],**h) for x in data for h in match(norm(sentence),x['words'])]
   hits.sort(key=lambda x:-x['score'])
   result.append(dict(script=str(p.resolve()),sentence=sentence,review=not hits or hits[0]['score']<.68 or (len(hits)>1 and hits[1]['score']>.68),candidates=hits[:6]))
 P('matches.json').write_text(json.dumps(result,ensure_ascii=False,indent=2),encoding='utf8')
 print(len(result),'sentences, review:',sum(x['review'] for x in result))
if __name__=='__main__':main(*sys.argv[1:])
