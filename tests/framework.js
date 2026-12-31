require('./directory.cjs');
const assert=require('node:assert/strict'),fs=require('node:fs');
const {collect,build}=require('../scripts/build');
const fixture=require('./fixture');
const files=collect();
for(const [name,body] of files) {
  assert.equal(fs.readFileSync('dist/'+name,'utf8'),body);
  let scanned=body;
  if(name==='apps/news/app.js'){
    for(const link of require('./news-urls.json')){
      assert(scanned.includes(link),link);
      scanned=scanned.replace(link,'');
    }
  }
  if(name!=='credits.txt')assert.doesNotMatch(scanned,/PRIVATE KEY|https:\/\/|[\w.-]+@[\w.-]+|@BUILD@/);
  if(name.endsWith('.js')) require('acorn').parse(body,{ecmaVersion:5});
}
const bytes=[...files].filter(([k])=>!k.includes('/') && /\.(js|html|css)$/.test(k))
  .reduce((n,[,body])=>n+Buffer.byteLength(body),0);
assert(bytes<150000);
for(const rule of ["default-src 'none'","frame-ancestors 'none'","private, no-store","nosniff","no-referrer","DENY"])
  assert(files.get('_headers').includes(rule));
console.log('PASS emitted ES5, headers, limited pattern scan, shell bytes',bytes);
fixture(async (scaffold,id)=>{
  const snapshot=()=>fs.readdirSync('.',{recursive:true}).filter(f=>fs.statSync(f).isFile()&&!f.startsWith('apps/'+id+'/'))
    .sort().map(f=>[f,fs.readFileSync(f,'utf8')]);
  const before=snapshot();
  assert.throws(()=>scaffold('../unsafe'));
  scaffold(id);
  assert.throws(()=>scaffold(id));
  assert.deepEqual(snapshot(),before);
  const a=collect();
  assert.deepEqual(JSON.parse(a.get('registry.json')).apps.map(m=>m.id),[id,...JSON.parse(files.get('registry.json')).apps.map(m=>m.id)].sort());
  build();build();
  for(const [name,body] of a) assert.equal(fs.readFileSync('dist/'+name,'utf8'),body);
  assert.deepEqual(fs.readdirSync('dist/apps/'+id).sort(),['app.js','index.html','style.css']);
  const dir='apps/'+id+'/', path=dir+'manifest.json', m=JSON.parse(fs.readFileSync(path));
  for(const [delta,error] of [
    [{schemaVersion:2},/schemaVersion/],[{id:'pocket-palette'},/Duplicate/],[{id:'other'},/match/],
    [{id:'../app'},/id/],[{id:'Bad'},/id/],[{entry:'../a'},/entry/],[{entry:'/x'},/entry/],
    [{entry:'https://example.invalid'},/entry/],[{entry:'javascript:void(0)'},/entry/],
    [{unknown:true},/fields/],[{name:undefined},/fields/],[{name:'<i>'},/name/],
    [{icon:'none'},/icon/],[{category:42},/category/],[{requiresNetwork:1},/requiresNetwork/],[{version:'1'},/version/]
  ]){
    fs.writeFileSync(path,JSON.stringify({...m,...delta}));assert.throws(collect,error);
  }
  fs.writeFileSync(path,'{');assert.throws(collect,/manifest.json/);
  fs.writeFileSync(path,JSON.stringify(m));
  fs.writeFileSync(dir+'app.js','const x=()=>1');assert.throws(collect,/ES5/);
  fs.unlinkSync(dir+'app.js');assert.throws(collect,/app.js/);
  fs.symlinkSync('../pocket-palette/app.js',dir+'app.js');assert.throws(collect,/unsafe/);
  fs.rmSync(dir,{recursive:true});
  build();assert(!fs.existsSync('dist/apps/'+id));assert.deepEqual(collect(),files);
  fs.writeFileSync('dist/extra.txt','unrelated');
  assert.throws(build,/modified/);
  assert.equal(fs.readFileSync('dist/extra.txt','utf8'),'unrelated');
  console.log('PASS APP-REG-01/02/03 isolated discovery, rejection cases, deterministic rebuild and removal');
});
