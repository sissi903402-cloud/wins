from common import ROOT,cards,save,now
rows=[{'id':d.get('id'),'category':d.get('category'),'title':d.get('title'),'tags':d.get('tags',[]),'path':str(p.relative_to(ROOT))} for p,d in cards()]
save(ROOT/'index/knowledge-index.json',{'generated_at':now(),'cards':rows});print('INDEXED',len(rows))
