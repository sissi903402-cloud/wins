import json,subprocess,sys,tempfile,unittest
from pathlib import Path
SCRIPT=Path(__file__).resolve().parents[1]/'scripts'/'book_kb.py'
class BatchTest(unittest.TestCase):
 def test_resume(self):
  with tempfile.TemporaryDirectory() as d:
   w=Path(d)/'w';inbox=w/'inbox';inbox.mkdir(parents=True)
   (inbox/'test.txt').write_text('第一章 开始\n'+'财富是一种选择。'*60+'\n第二章 继续\n'+'收入与储蓄不同。'*60,encoding='utf8')
   def run(*args):
    r=subprocess.run([sys.executable,str(SCRIPT),'--workspace',str(w),*args],capture_output=True,text=True,check=True)
    return json.loads(r.stdout)
   x=run('batch','--inbox',str(inbox));self.assertEqual(x['count'],1)
   self.assertEqual(x['results'][0]['status'],'ready_for_analysis')
   y=run('batch','--inbox',str(inbox));self.assertEqual(y['results'][0]['status'],'skipped_unchanged')
   self.assertGreater(run('progress')['chapters_pending'],0)
   self.assertIsNotNone(run('next-task')['task'])
if __name__=='__main__':unittest.main()
