const test = require('node:test');
const assert = require('node:assert/strict');
const check = require('../scripts/check-entry');
const {validateSeries} = require('../gushihao-downstream/scripts/validate-series-covers');
function series(labels=['上篇','下篇']) {
 const seriesTitle='枣宜会战';
 return {subjectLabel:seriesTitle,seriesTitle,selectedIds:labels.map(()=> '01'),
  episodes:labels.map((episodeLabel,n)=>({seriesTitle,episodeLabel,scene:['渡口','村口','山坡'][n],
   options:Array.from({length:10},(_,i)=>({id:String(i+1).padStart(2,'0'),headline:seriesTitle+'（'+episodeLabel+'）',suspense:episodeLabel+'问题'+i}))}))};
}
test('来财确认稿进入内置阶段二',()=>assert.equal(check().nextAfterConfirmation,'gushihao-downstream/AUTO_PART2'));
for(const labels of [['上篇','下篇'],['上篇','中篇','下篇']]){
 test(labels.join('/')+'锁定逐集独立内容',()=>{
  const result=validateSeries(series(labels));
  assert.deepEqual(result.locked.map(e=>e.episodeLabel),labels);
  assert.ok(result.locked.every(e=>e.seriesTitle==='枣宜会战'));
 });
}
for(const [name,mutate] of Object.entries({
 缺篇次:p=>p.episodes[0].options[0].headline=p.seriesTitle,
 错顺序:p=>p.episodes.reverse(),
 不同标题:p=>p.episodes[1].seriesTitle+='后续',
 大字夹杂细节:p=>p.episodes[1].options[0].headline='枣宜会战过河（下篇）',
 漏掉核心主体:p=>p.subjectLabel='其他人物',
 场景雷同:p=>p.episodes[1].scene='渡 口',
 小字雷同:p=>p.episodes[1].options[0].suspense='上篇问题0？',
 缺候选:p=>p.episodes[0].options.pop(),
 未逐集锁定:p=>p.selectedIds.pop(),
 选项无效:p=>p.selectedIds[0]='99',
 空选择:p=>p.selectedIds=null
})) test('拦截'+name,()=>{const p=series();mutate(p);assert.throws(()=>validateSeries(p));});
test('预览无需预选',()=>{const p=series();delete p.selectedIds;assert.deepEqual(validateSeries(p).locked,[])});

const readRule = name => require('node:fs').readFileSync(require('node:path').resolve(__dirname,'..',name+'.md'),'utf8');
const entry=readRule('SKILL');
const story=readRule('references/story-book');
const parts=readRule('references/trilogy-mode');
test('普通伪原创和同一人物不能混用',()=>{
 assert.match(entry,/B 伪原创（故事换人物、换核心事件）/);
 assert.match(entry,/C 伪原创（同一人物）/);
 assert.match(entry,/伪原创2.0”只作为/);
});
test('带书须先识别商品并区分未核实细节',()=>{
 assert.match(entry,/先识别商品再筛选人物/);
 assert.match(story,/未证实细节/);
 assert.match(story,/不借英烈形象/);
});
test('独立开头不会成为原句保留分支',()=>{
 assert.match(entry,/独立发散时只展示新开头/);
 assert.match(story,/默认每集标一条“原结构迁移”/);
 assert.match(story,/听完还想知道什么/);
});
test('全篇情节与逐集互动',()=>{
 assert.match(story,/连续出现两个履历句/);
 assert.match(story,/每集前段默认安排一次自愿互动/);
 assert.match(story,/不捏造人物内心/);
});
test('分集交接和审核独立',()=>{
 assert.match(parts,/两篇只用 upper、lower/);
 assert.match(parts,/每篇单独比较/);
 assert.match(parts,/gushihao-downstream/);
 assert.match(readRule('gushihao-downstream/references/part5-cover-generation'),/series-covers/);
});
