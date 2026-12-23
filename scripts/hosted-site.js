// Local build only. Never inject a script or a site identifier here.
const fs=require('node:fs'),assert=require('node:assert/strict');
const target=process.argv[2];
if(!target)throw Error('Provide a fresh output directory for the project site');
const path=require('node:path');
const beacon='https://static.cloudflareinsights.com/beacon.min.js';
const original=fs.readFileSync('site/_headers','utf8');
const headers=original.replace("script-src 'self';","script-src 'self' "+beacon+" "+beacon+"/;")
 .replace("connect-src 'none';","connect-src 'self';");
assert(headers.includes(beacon+'/;')&&headers.includes("connect-src 'self';"));
fs.mkdirSync(target);
for(const file of ['index.html','guide.html','morning.svg','evening.svg','sun.svg','theme.js','site.css','credits.txt']){
 fs.copyFileSync('site/'+file,path.join(target,file),fs.constants.COPYFILE_EXCL);
}
fs.writeFileSync(path.join(target,'_headers'),headers,{flag:'wx'});
