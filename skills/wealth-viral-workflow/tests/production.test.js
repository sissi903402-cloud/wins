const {test}=require('node:test');
const assert=require('node:assert/strict');
const {check,catalog}=require('../scripts/check-stage');
const mk=()=>Array.from({length:10},(_,i)=>'财富磁场'+i);
for(const stage of ['topics','covers']) test(stage+' 检查原词、数量和重复',()=>{
 const items=mk(), run=()=>check({stage,items,keyword:'财富磁场'});
 assert.ok(run().valid);items[0]='钱磁场';assert.throws(run,/核心关键词/);
 items[0]=items[1];assert.throws(run,/重复/);items.pop();assert.throws(run,/数量/);
});
test('原文开场锁定',()=>{
 const items=mk();const original=items[0];
 assert.ok(check({stage:'hooks',items,original}).valid);
 items.reverse();assert.throws(()=>check({stage:'hooks',items,original}),/原开场/);
});
test('十五种画风仅选五种',()=>{
 assert.equal(catalog.size,15);
 const items=['A','E','01','05','08'];const run=()=>check({stage:'styles',items});
 assert.ok(run().valid);items[0]='C';assert.throws(run,/未登记/);
});
test('禁止跨镜引用或多余提示词',()=>{
 const items=mk().map(s=>s+' 3:2 横版 纸 墨 侧光 红色 近景 无字幕');
 const run=()=>check({stage:'prompts',items,count:10});
 assert.ok(run().valid);items[2]+='同上';assert.throws(run,/独立性/);items.pop();assert.throws(run,/数量/);
});
