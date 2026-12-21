import argparse
from common import load,cards,normalize
p=argparse.ArgumentParser();p.add_argument('file');a=p.parse_args();d=load(a.file)
found=[]
for path,old in cards():
 if old.get('id')==d.get('id') or (old.get('category')==d.get('category') and normalize(old.get('title',''))==normalize(d.get('title',''))):found.append(str(path))
print('POSSIBLE DUPLICATES:',*found,sep='\n- ') if found else print('No exact ID/title match; semantic duplication still requires Agent review.')
