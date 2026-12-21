import argparse,sys
from common import load,validate
p=argparse.ArgumentParser();p.add_argument('file');a=p.parse_args()
try:errors=validate(load(a.file))
except Exception as e:print('ERROR:',e);sys.exit(1)
if errors:print('INVALID:', '; '.join(errors));sys.exit(1)
print('VALID')
