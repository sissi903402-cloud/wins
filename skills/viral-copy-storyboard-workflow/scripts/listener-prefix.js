const fs = require('node:fs');
function prefix(text, percent) {
  if (![25,50,75,100].includes(percent)) throw Error('请选择 25、50、75 或 100');
  const chars=Array.from(text.replace(/^\uFEFF/,'').replace(/\r\n/g,'\n'));
  if (!text.trim()) throw Error('缺少正文');
  return chars.slice(0,Math.ceil(chars.length*percent/100)).join('');
}
if(require.main===module) process.stdout.write(prefix(fs.readFileSync(process.argv[2],'utf8'),Number(process.argv[3])));
module.exports=prefix;
