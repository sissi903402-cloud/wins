'use strict';
const {validateCoverTextOptions}=require('./validate-cover-text-options');
function validateSeries(payload){
 const {episodes,subjectLabel,seriesTitle}=payload;
 if(!Array.isArray(episodes)||![2,3].includes(episodes.length))throw Error('需要两篇或三篇');
 const labels=episodes.length===2?['上篇','下篇']:['上篇','中篇','下篇'];
 const norm=x=>typeof x==='string'?x.replace(/[\s，。！？、·：:,.!?【】（）]/gu,''):'';
 if(!norm(subjectLabel)||!norm(seriesTitle)||!seriesTitle.includes(subjectLabel)||/[上中下]篇|[?？!！]/u.test(seriesTitle))throw Error('主标题须含人物或事件，不混入篇次和悬念');
 const suspense=new Set(),images=new Set(),locked=[];
 for(const [i,e] of episodes.entries()){
  if(e.episodeLabel!==labels[i]||e.seriesTitle!==seriesTitle)throw Error('篇次或系列标题不一致');
  if(!norm(e.scene)||images.has(norm(e.scene)))throw Error('画面方案缺失或重复');
  images.add(norm(e.scene));
  validateCoverTextOptions({subjectLabel,options:e.options});
  for(const o of e.options){
   if(o.headline!==seriesTitle+'（'+labels[i]+'）')throw Error('大标题或篇次不一致');
   if(!norm(o.suspense)||suspense.has(norm(o.suspense)))throw Error('小号悬念缺失或重复');
   suspense.add(norm(o.suspense));
  }
  if(Object.hasOwn(payload, "selectedIds")){
   if(!Array.isArray(payload.selectedIds)||payload.selectedIds.length!==episodes.length)throw Error('请逐集锁定');
   const chosen=e.options.find(o=>o.id===payload.selectedIds[i]);
   if(!chosen)throw Error('选项不存在');
   locked.push({seriesTitle,episodeLabel:labels[i],suspense:chosen.suspense,scene:e.scene});
  }
 }
 return {ok:true,labels,locked};
}
if(require.main===module){
 try{console.log(JSON.stringify(validateSeries(JSON.parse(require('node:fs').readFileSync(0,'utf8')))))}
 catch(e){console.error(e.message);process.exitCode=1}
}
module.exports={validateSeries};
