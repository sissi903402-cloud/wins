const fs = require('node:fs');
const path = require('node:path');
const catalog = new Set([...fs.readFileSync(path.join(__dirname,'../references/styles.md'),'utf8').matchAll(/^([AEIJQTM]|0[1-8])｜/gm)].map(m=>m[1]));
function check({stage,items,keyword,original,count}) {
  const expected = {topics:10,covers:10,hooks:10,styles:5,prompts:count};
  const n = expected[stage];
  if (!Number.isInteger(n) || n<5 || (stage==='prompts' && n<10) || !Array.isArray(items) || items.length!==n) throw Error('阶段或数量错误');
  if (items.some(x=>typeof x!=='string'||!x.trim())) throw Error('内容为空');
  if (new Set(items.map(x=>x.replace(/[\s\p{P}]/gu,''))).size!==n) throw Error('重复内容');
  if (stage==='hooks' && items[0]!==original) throw Error('01 必须保留原开场');
  items.forEach((s,i)=>{
    function fail(reason){ throw Error((i+1)+'：'+reason); }
    if (['topics','covers'].includes(stage) && (typeof keyword!=='string'||!keyword.trim()||!s.includes(keyword.trim()))) fail('缺少核心关键词原词');
    if (stage==='styles'&&!catalog.has(s)) fail('未登记的画风');
    if (stage==='prompts'){
      if (!s.includes('3:2 横版')||/同上|如上|参考图|沿用前镜|上一镜|风格0[1-8]/.test(s)) fail('画幅或独立性错误');
      for (const re of [/纸|材质|纹理/,/笔|墨|线条/,/光|影/,/色|青|红|蓝/,/景|构图|视角|俯|仰|透视/,/避免|禁止|不要|无字幕|排除/]) if(!re.test(s))fail('视觉描述缺项 '+re);
    }
  });
  return {stage,count:n,valid:true};
}
module.exports={check,catalog};
if(require.main===module) console.log(JSON.stringify(check(JSON.parse(fs.readFileSync(0,'utf8').replace(/^\uFEFF/,'')))));
