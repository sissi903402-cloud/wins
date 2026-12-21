const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),os=require('node:os');
const {deliver}=require('../scripts/deliver.js');
for(const mode of ['topic','video','reference'])test(mode+' 保存、回读、备份和失败保护',t=>{
 const directory=fs.mkdtempSync(path.join(os.tmpdir(),'ip-check-'));
 t.after(()=>fs.rmSync(directory,{recursive:true,force:true}));
 const files={'最终口播.txt':'正文','平台发布内容.txt':'发布'};
 if(mode!=='topic')files['爆款对照报告.md']='报告';
 const task={mode,directory,files,final:true};
 assert.throws(()=>deliver({...task,files:{'最终口播.txt':'正文'}}));
 assert.throws(()=>deliver({...task,final:false,files:{'../wrong':'bad'}}));
 if(mode==='topic')assert.throws(()=>deliver({...task,final:false,files:{'爆款对照报告.md':'bad'}}));
 assert.equal(deliver(task).length,mode==='topic'?2:3);
 deliver(task);assert.equal(fs.readdirSync(directory).length,Object.keys(files).length);
 files['最终口播.txt']='新正文';deliver(task);
 const b=path.join(directory,'历史版本');
 assert.equal(fs.readFileSync(path.join(b,fs.readdirSync(b)[0],'最终口播.txt'),'utf8'),'正文');
});
test('仅启用九项，原稿、纯选题、真人互动和复核分流',()=>{
 const read=f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8');
 const rules=read('references/ip-upgrade.md');
 assert.deepEqual([...rules.matchAll(/^## (\d+)/gm)].map(m=>m[1]),['01','02','03','04','05','06','10','11','14']);
 assert.match(read('SKILL.md'),/references\/ip-upgrade.md/);
 assert.doesNotMatch(read('SKILL.md')+read('references/hooks-and-script.md'),/应用后不复查|不触发第二次|直接进入发布包装|2个同结构仿写/);
 assert.match(rules,/纯选题十条全部原创/);assert.match(rules,/六个大标题逐一原词/);
 assert.match(rules,/不叠加/);assert.match(rules,/未收到录音不得声称实听/);
});
