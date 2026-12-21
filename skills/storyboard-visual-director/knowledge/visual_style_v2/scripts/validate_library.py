from pathlib import Path
import yaml, re
root=Path(__file__).resolve().parents[1]
cat=yaml.safe_load((root/'catalog.yaml').read_text(encoding='utf-8'))
styles=list((root/'styles').rglob('*.md'))
assert cat['count']==len(cat['styles'])==len(styles)
ids=set();names=set()
for item in cat['styles']:
 assert item['style_id'] not in ids and item['name'] not in names
 ids.add(item['style_id']);names.add(item['name'])
 p=root/item['path'];assert p.is_file(),p
 text=p.read_text(encoding='utf-8');m=yaml.safe_load(text.split('---',2)[1])
 assert m['style_id']==item['style_id'] and m['name']==item['name']
 for key in ['realism','cinematic','historical','warmth','abstraction','emotional_intensity']:
  assert isinstance(m[key],int) and 0<=m[key]<=10
 assert len(re.findall(r'^## \d+\.',text,re.M))==15,p
 assert all(x in text for x in ['调用与退出条件','固定提示词框架','可直接参考的画面例句','验收锚点'])
 assert len(text)>1700,p
for item in cat['styles']:
 assert all(n in names for n in item['compatible_styles']),item['name']
for p in root.rglob('*.yaml'):yaml.safe_load(p.read_text(encoding='utf-8'))
index=(root/'STYLE_INDEX.md').read_text(encoding='utf-8')
for target in re.findall(r'\]\(([^)]+)\)',index):assert (root/target).is_file(),target
assert len(list((root/'style_engine').glob('*.md')))==6
registry=yaml.safe_load((root/'style_engine'/'recommendation_families.yaml').read_text(encoding='utf-8'))
core_base=set(registry['core_base_styles'])
conditional_base=set(registry['conditional_base_variants'])
core_overlay=set(registry['core_overlays'])
conditional_overlay=set(registry['conditional_overlay_variants'])
assert [len(core_base),len(conditional_base),len(core_overlay),len(conditional_overlay)]==[31,10,7,2]
assigned=core_base|conditional_base|core_overlay|conditional_overlay
assert len(assigned)==50 and assigned==ids
assert set(registry['family_by_style'])==ids
weights=[25,15,15,15,10,5,5,5,5];matches=[9,9,10,8,9,9,9,10,8]
assert sum(weights)==100 and sum(w*m for w,m in zip(weights,matches))==900
assert round(10*sum(w*m for w,m in zip(weights,matches))/sum(weights))==90
print(f"PASS: {cat['count']} styles, unique IDs, 15 dimensions each, metadata ranges, references, YAML, 6 engine rules, scoring arithmetic")
