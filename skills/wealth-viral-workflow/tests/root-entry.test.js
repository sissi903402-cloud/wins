const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const skill=path.resolve(__dirname,'..');
const read=p=>fs.readFileSync(p,'utf8');
test('project root entry selects the new workflow and its references',()=>{
 const entry=read(path.join(skill,'project/root-entry.md'));
 assert.match(entry,/^---\r?\nname: wealth-viral-workflow/);
 assert.match(entry,/AWAIT_SOURCE/);
 const main=read(path.join(skill,'SKILL.md'));
 for(const m of main.matchAll(/\]\((references\/[^)]+)\)/g))assert.ok(fs.statSync(path.resolve(skill,m[1])).size>0);
 assert.ok(read(path.join(skill,'config/settings.yaml')).includes('composition: C'));
 assert.ok(read(path.join(skill,'references/production.md')).includes('原文开场'));
});
