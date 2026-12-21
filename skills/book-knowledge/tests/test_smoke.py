import json, subprocess, sys, tempfile
from pathlib import Path
script=Path(__file__).resolve().parents[1]/'scripts'/'book_kb.py'
with tempfile.TemporaryDirectory() as d:
    root=Path(d); source=root/'test.txt'
    source.write_text('第一章 测试\n'+('财富观念需要结合具体环境。'*30),encoding='utf-8')
    base=[sys.executable,str(script),'--workspace',str(root/'ws')]
    subprocess.run(base+['import','--file',str(source),'--book-id','B1','--title','测试书'],check=True,capture_output=True)
    chapters=json.loads((root/'ws/books/B1/chapters.json').read_text(encoding='utf-8'))
    c=chapters[0]; q='财富观念'; start=c['text'].index(q)
    card={'id':'C1','book_id':'B1','chapter_id':c['id'],'type':'claim','claim':'财富观念','quote':q,'quote_start':start,'quote_end':start+len(q),'verification_status':'pending'}
    f=root/'candidate.json';f.write_text(json.dumps(card,ensure_ascii=False),encoding='utf-8')
    subprocess.run(base+['verify','--book-id','B1','--candidate',str(f)],check=True,capture_output=True)
    subprocess.run(base+['index'],check=True,capture_output=True)
    result=subprocess.run(base+['search','--query','财富'],check=True,capture_output=True,text=True)
    assert json.loads(result.stdout)['count']==1
print('smoke test passed')
