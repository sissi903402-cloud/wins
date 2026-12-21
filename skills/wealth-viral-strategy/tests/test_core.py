import unittest,sys,tempfile,json,subprocess
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1];sys.path.insert(0,str(ROOT/'scripts'))
from common import validate,normalize
class TestCore(unittest.TestCase):
 def setUp(self):
  self.card={'id':'TECH-0001','category':'techniques','title':'预期结果反差','mechanism':'把普遍预期与可信的反例并置，引导观众寻找解释。','steps':['找到预期','核实反例'],'applicable_contexts':['财富认知'],'failure_conditions':['反例不真实'],'source_ids':['SRC-test'],'source_domain':'history','target_domains':['wealth'],'evidence_level':'hypothesis','tags':['反差'],'status':'pending'}
 def test_valid(self):self.assertEqual(validate(self.card),[])
 def test_missing(self):
  del self.card['source_ids'];self.assertTrue(validate(self.card))
 def test_invalid_evidence(self):
  self.card['evidence_level']='viral';self.assertTrue(validate(self.card))
 def test_normalize(self):self.assertEqual(normalize('ABC - 123'),normalize('abc123'))
 def test_retrieve_empty_safe(self):
  x=subprocess.run([sys.executable,str(ROOT/'scripts/retrieve.py'),'--query','zzzxxyy_unlikely'],capture_output=True,text=True,check=True)
  self.assertEqual(json.loads(x.stdout),[])
 def test_retrieve_matches_example_topic(self):
  x=subprocess.run([sys.executable,str(ROOT/'scripts/retrieve.py'),'--query','财富认知的 5 个层级，你在第几层？'],capture_output=True,text=True,check=True)
  self.assertIn('TOP-0021',[item['id'] for item in json.loads(x.stdout)])
 def test_retrieve_matches_example_hook(self):
  x=subprocess.run([sys.executable,str(ROOT/'scripts/retrieve.py'),'--query','成年人的崩溃，往往从缺钱开始'],capture_output=True,text=True,check=True)
  self.assertIn('HOOK-0021',[item['id'] for item in json.loads(x.stdout)])
 def test_retrieve_matches_structure_variant(self):
  x=subprocess.run([sys.executable,str(ROOT/'scripts/retrieve.py'),'--query','我有一个习惯'],capture_output=True,text=True,check=True)
  self.assertIn('STRUCT-0023',[item['id'] for item in json.loads(x.stdout)])
 def test_retrieve_matches_psychology_variant(self):
  x=subprocess.run([sys.executable,str(ROOT/'scripts/retrieve.py'),'--query','数字押韵心理'],capture_output=True,text=True,check=True)
  self.assertIn('PSY-0024',[item['id'] for item in json.loads(x.stdout)])
 def test_retrieve_matches_technique_variant(self):
  x=subprocess.run([sys.executable,str(ROOT/'scripts/retrieve.py'),'--query','字幕安全位置'],capture_output=True,text=True,check=True)
  self.assertIn('TECH-0025',[item['id'] for item in json.loads(x.stdout)])
if __name__=='__main__':unittest.main()
