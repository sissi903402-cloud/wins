const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs');
const prefix=require('../scripts/listener-prefix'),check=require('../scripts/check-entry');
test('partial views do not expose the ending',()=>{
  for(const p of [25,50,75,100])assert.equal(prefix('甲乙丙丁',p),'甲乙丙丁'.slice(0,p/25));
  assert.equal(prefix('\uFEFF你🙂\r\n我',50),'你🙂');
  assert.throws(()=>prefix(' ',25));assert.throws(()=>prefix('abc',90));
});
test('story workflow includes all three checks',()=>{
 assert.equal(check().mainline,'MAINLINE_PASS');
 for(const key of ['REFERENCE_REVIEW','MAINLINE_PASS','PREFIX_CHECK','50%']){
  const read=fs.readFileSync;
  try{fs.readFileSync=(p,...a)=>String(p).endsWith('viral-mainline.md')?read(p,...a).replaceAll(key,''):read(p,...a);assert.throws(check,/主线检查缺失/)}
  finally{fs.readFileSync=read}
 }
});
