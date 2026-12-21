import argparse,uuid,json
from pathlib import Path
from common import ROOT,now
p=argparse.ArgumentParser();p.add_argument('--file',required=True);p.add_argument('--kind',required=True,choices=['copy','topic','hook','structure','method','metrics']);p.add_argument('--domain',default='other');p.add_argument('--platform',default='unknown');a=p.parse_args()
src=Path(a.file);content=src.read_text(encoding='utf-8');ident='SRC-'+uuid.uuid4().hex[:12];out=ROOT/'workspace/inbox'/f'{ident}.json';out.write_text(json.dumps({'source_id':ident,'kind':a.kind,'source_domain':a.domain,'platform':a.platform,'original_filename':src.name,'content':content,'created_at':now()},ensure_ascii=False,indent=2)+'\n',encoding='utf-8');print(f'INGESTED {ident} -> {out}; awaiting Agent research, not yet approved')
