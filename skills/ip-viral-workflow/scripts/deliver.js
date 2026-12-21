const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
function deliver({directory,mode,files,final=false}){
 if(!['reference','video','topic'].includes(mode)||!path.isAbsolute(directory)||!fs.statSync(directory).isDirectory())throw Error('invalid task or directory');
 const root=fs.realpathSync(directory);
 const allowed=['最终口播.txt','平台发布内容.txt'];
 if(mode!=='topic')allowed.push('爆款对照报告.md');
 const keys=Object.keys(files);
 if(!keys.length||final&&keys.length!==allowed.length)throw Error('incomplete');
 const jobs=keys.map(name=>{
  if(!allowed.includes(name)||typeof files[name]!=='string'||!files[name].trim())throw Error('invalid: '+name);
  const dst=path.join(root,name), stat=fs.lstatSync(dst,{throwIfNoEntry:false});
  if(path.dirname(dst)!==root||stat&&(!stat.isFile()||stat.isSymbolicLink()))throw Error('unsafe: '+name);
  return {dst,name,data:Buffer.from(files[name])};
 });
 for(const {dst,name,data} of jobs){
  if(fs.existsSync(dst)){
   const old=fs.readFileSync(dst);
   if(old.equals(data))continue;
   const folder=path.join(root,'历史版本');
   fs.mkdirSync(folder,{recursive:true});
   if(fs.lstatSync(folder).isSymbolicLink()||fs.realpathSync(folder)!==folder)throw Error('unsafe backup');
   const copy=path.join(fs.mkdtempSync(path.join(folder,'ip-')),name);
   fs.writeFileSync(copy,old,{flag:'wx'});
   if(!fs.readFileSync(copy).equals(old))throw Error('backup failed '+name);
  }
  const tmp=path.join(root,'.ip-'+crypto.randomUUID());
  fs.writeFileSync(tmp,data,{flag:'wx'});
  try{if(!fs.readFileSync(tmp).equals(data))throw Error('staging failed '+name);fs.renameSync(tmp,dst);}
  finally{if(fs.existsSync(tmp))fs.unlinkSync(tmp);}
 }
 return jobs.map(({dst,data})=>{
  if(!fs.readFileSync(dst).equals(data))throw Error('verification failed '+dst);
  return dst;
 });
}
module.exports={deliver};
if(require.main===module)console.log(JSON.stringify(deliver(JSON.parse(fs.readFileSync(0,'utf8').replace(/^\uFEFF/,'')))));
