const fs=require('node:fs'), path=require('node:path');
const root=path.resolve(__dirname,'..');
const read=f=>fs.readFileSync(path.join(root,f),'utf8');
const downstream='gushihao-downstream/';
function check(){
 const main=read('SKILL.md'), story=read(downstream+'SKILL.md'), rules=read(downstream+'config/settings.yaml');
 if(!main.includes('LC-2026.12.15-r11')||!main.includes('DOWNSTREAM_HANDOFF')||!main.includes('伪原创（同一人物）')||!story.includes('AUTO_PART2'))throw Error('入口版本不匹配，请检查来财目录');
 if(!/default_aspect_ratio: "9:16"/.test(rules)||!read('config/settings.yaml').includes('visual_style_candidates: 4'))throw Error('画幅或风格配置冲突');
 for(const f of ['SKILL.md','references/listener-review.md','references/story-book.md','references/part1-rewriting.md','references/output-contract.md','references/stage-gated-interaction.md']){
  const t=read(f);
  if(!t.includes('LISTENER_REVIEW')||/用户确认即交接|故事完整落地后再独立介绍/.test(t))throw Error('听众复审缺失或冲突 '+f);
 }
 const flow=read('references/story-continuity.md');
 for(const f of ['SKILL.md','references/part1-rewriting.md','references/story-book.md','references/listener-review.md']){
  if(!read(f).includes('story-continuity.md'))throw Error('叙事连续性入口缺失 '+f);
 }
 for(const section of ['写前','场景','交稿前','连载','荐书'])if(!flow.includes('## '+section))throw Error('叙事连续性规则不全 '+section);
 if(![main,flow,read('references/listener-review.md')].every(s=>s.includes('SCENE_PASS'))||!['动作未完不切走','关键处才放慢','去掉旁白','相邻三句','去排比复读'].every(k=>flow.includes(k)))throw Error('剧情紧凑与沉浸复读规则缺失');
 const focus=read('references/viral-mainline.md');
 for(const f of ['SKILL.md','references/part1-rewriting.md','references/listener-review.md','references/output-contract.md'])if(!read(f).includes('viral-mainline.md'))throw Error('缺少爆款拆解与主线入口 '+f);
 if(!['REFERENCE_REVIEW','MAINLINE_PASS','PREFIX_CHECK'].every(k=>focus.includes(k)&&main.includes(k))||!['25%','50%','75%','100%'].every(k=>focus.includes(k))||!read('scripts/listener-prefix.js').trim())throw Error('主线检查缺失');
 if(!flow.includes('开头互动逐集核对')||!flow.includes('口播轻重有别')||!read('references/listener-review.md').includes('定位开头互动原句'))throw Error('开头互动或口播重音规则缺失');
 if(!['历史故事口播总标准','民间说书人的口吻','普通情节紧凑自然','开头有自然互动'].every(k=>main.includes(k))||!['part1-rewriting','listener-review'].every(f=>read('references/'+f+'.md').includes('#历史故事口播总标准')))throw Error('历史故事口播总标准缺失或未接入');
 const book=read('references/story-book.md');
 if(![main,book,read('references/part1-rewriting.md'),read('references/listener-review.md')].every(t=>t.includes('BOOK_PASS'))||!['换书名测试','六问','不催单','商品入口仅一次'].every(k=>book.includes(k)))throw Error('图书植入与购买欲望检查缺失');
 if(![rules,read('config/settings.yaml')].every(t=>t.includes('shot_density: balanced')&&t.includes('target_chars_per_shot: [45, 65]'))||!story.includes('densityReview')||!read(downstream+'references/part2-shot-splitting.md').includes('默认均衡分镜')||!read(downstream+'scripts/validate-shots.js').includes('densityReview: reviewDensity'))throw Error('均衡分镜配置或复核缺失');
 const styles=[...rules.matchAll(/^\s*- id: "([^"]+)"/gm)].map(x=>x[1]);
 if(styles.length!==4||!styles.includes('limited-color-printmaking-narrative'))throw Error('视觉风格与四选一不符');
 for(const f of [downstream+'references/book-visuals.md','references/story-book.md','references/trilogy-mode.md',downstream+'references/series-covers.md',...['validate-shots','validate-narrative-units','validate-shot-structure','validate-story-visual-quality','validate-part3-prompts','validate-cover-text-options','validate-series-covers','build-part3-output','export-final'].map(x=>downstream+'scripts/'+x+'.js')])if(!read(f).trim())throw Error('缺少 '+f);
 return {version:'LC-2026.12.15-r11',entry:root,shotDensity:'balanced',referenceReview:'REFERENCE_REVIEW',mainline:'MAINLINE_PASS',prefixCheck:'PREFIX_CHECK',storyPass:'SCENE_PASS',bookPass:'BOOK_PASS',afterDraft:"LISTENER_REVIEW",nextAfterConfirmation:'gushihao-downstream/AUTO_PART2',aspectRatio:'9:16',styles};
}
if(require.main===module)console.log(JSON.stringify(check()));
module.exports=check;
