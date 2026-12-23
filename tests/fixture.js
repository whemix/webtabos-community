const fs = require('node:fs'), path = require('node:path'), {execFileSync} = require('node:child_process');
module.exports = async function fixture(run) {
  const root=process.cwd(), temp=fs.mkdtempSync(path.join(require('node:os').tmpdir(),'webtabos-'));
  try {
    for(const f of ['platform','site','data','apps','templates','scripts','package.json'])
      fs.cpSync(f,path.join(temp,f),{recursive:true});
    process.chdir(temp);
    const scaffold = id=>execFileSync(process.execPath,['scripts/new-app.js',id],{stdio:'pipe'});
    let id='blue-sky';
    for(let i=2;fs.existsSync('apps/'+id);i++) id='blue-sky-'+i;
    await run(scaffold,id);
  } finally { process.chdir(root); fs.rmSync(temp,{recursive:true,force:true}); }
};
