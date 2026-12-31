const fs = require('node:fs');
const {parse} = require('acorn');
const {validate,validId} = require('../platform/schema');
const version = require('../package.json').version;
function read(path) {
  if (!fs.existsSync(path) || !fs.lstatSync(path).isFile()) throw Error('Missing or unsafe file '+path);
  const data = fs.readFileSync(path,'utf8');
  if (!data.trim()) throw Error('Empty '+path);
  if (path.endsWith('.js')) {
    try { parse(data,{ecmaVersion:5}); } catch(e) { throw Error(path+' ES5 '+e.message); }
    if (/\b(fetch|Promise|Map|Set|eval|innerHTML|serviceWorker)\b/.test(data)) throw Error('Unsupported API '+path);
  }
  return data;
}
function collect() {
  const files = new Map(), apps = [], seen = new Set();
  for(const dir of ['platform','apps']) if(!fs.lstatSync(dir).isDirectory()) throw Error('Invalid directory '+dir);
  for(const name of ['index.html','style.css','schema.js','content.js','daily.js','home.js','sun.svg','_headers'])
    files.set(name,read('platform/'+name).replaceAll('@BUILD@',version));
  const folders = fs.readdirSync('apps').sort();
  for (const id of folders) {
    const dir = 'apps/'+id+'/';
    try {
      if(!validId(id) || !fs.lstatSync('apps/'+id).isDirectory()) throw Error('Invalid app directory');
      const m = JSON.parse(read(dir+'manifest.json'));
      validate(m);
      if(seen.has(m.id)) throw Error('Duplicate id '+m.id);
      seen.add(m.id);
      apps.push(m);
    } catch(e) { throw Error(dir+'manifest.json '+e.message); }
  }
  apps.forEach((m,i)=>{
    const dir = 'apps/'+folders[i]+'/';
    if(m.id!==folders[i]) throw Error(dir+'id must match directory');
    read(dir+'spec.md');
    for(const name of ['index.html','style.css','app.js']) files.set(dir+name,read(dir+name));
    if(m.id==='weather'){
      const geo=require('./catalogue.cjs').load();
      for(const [name,body] of geo.files)files.set(name,body);
      files.set(dir+'app.js',files.get(dir+'app.js').replace('"@CITIES@"',()=>JSON.stringify(geo.initial)));
    }
    const html=files.get(dir+'index.html');
    if(m.id==='news'||m.id==='weather'){
      const js=dir+'app.js';
      const key='webtabos.community.v2.cities';
      const shared=read('platform/link-photo.js')+'\n'+read('platform/directory.js').replace('@CITYKEY@',key);
      let code=files.get(js);
      if(m.id==='news'){
        const presets=JSON.parse(read('apps/news/presets.json'));
        const defaults=['5128581','2643743','1819729','993800','3448439'];
        code=code.replace('"@COUNTRIES@"',()=>JSON.stringify(JSON.parse(read('apps/news/countries.json'))))
          .replace('"@PRESETS@"',()=>JSON.stringify(presets))
          .replace('"@DEFAULTS@"',()=>JSON.stringify(defaults))
          .replace('"@CITIES@"',()=>JSON.stringify(require('./catalogue.cjs').load().initial));
      }
      files.set(js,shared+'\n'+code);
    }
    if(!html.includes('href="../../index.html"')) throw Error(dir+'missing Home link');
    if(/\son\w+\s*=|<base\b|javascript:|https?:|\/\//i.test(html)) throw Error(dir+'unexpected HTML reference');
  });
  if (seen.has('daily-card')) {
    const data = require('../platform/content');
    for(const dir of ['data','data/sample']) if(!fs.lstatSync(dir).isDirectory()) throw Error('Unsafe data directory');
    const today=data.day(Date.now());
    function snapshot(name) {
      const path='data/sample/'+name+'.json';
      const stat=fs.lstatSync(path);
      if(!stat.isFile() || stat.size>data.limit) throw Error('Unsafe snapshot '+path);
      const raw=read(path);
      return {raw,data:data.parse(raw,today)};
    }
    const live=snapshot('daily'), backup=snapshot('previous');
    if(backup.data.issued>=live.data.issued) throw Error('Invalid fallback order');
    files.set('data/daily.json',live.raw);
    const entry='apps/daily-card/index.html';
    files.set(entry,files.get(entry).replace('@BACKUP@',()=>encodeURIComponent(backup.raw)));
  }
  if (seen.has('sample-frame')) {
    const frames=[];
    for(const [path,svg] of require('./scenes')()) {
      if(!/^scenes\/(morning|lagoon|evening)\.svg$/.test(path) || Buffer.byteLength(svg)>12288 ||
        !svg.includes('width="960" height="540"') || /<script|<metadata|href|url\(|\son\w+=/i.test(svg)) throw Error('Unsafe scene');
      files.set(path,svg);
      frames.push('<div id="art-'+path.slice(7,-4)+'">'+svg+'</div>');
    }
    if(frames.length!==3 || Buffer.byteLength(frames.join(''))>8192) throw Error('Invalid frame bundle');
    const page='apps/sample-frame/index.html';
    files.set(page,files.get(page).replace('@SCENES@',()=>frames.join('')));
  }
  const registry = JSON.stringify({version,apps});
  if(Buffer.byteLength(registry)>65536) throw Error('Registry exceeds 64 KiB');
  files.set('registry.json',registry);
  // Ship only the launcher shell and validated catalog, never a second app.
  // Defer IDs until Home so app controls keep their own names.
  const shell = files.get('index.html').replace('href="credits.txt"','href="../../credits.txt"').match(/<main>[\s\S]*?<\/main>/)[0]
    .replace(/ id="/g,' data-home-id="')
    .replace(/<img [^>]*>/,'<span class="sun" aria-hidden="true"></span>');
  const home = '<div id="return-home" class="off" hidden data-registry="'+
    encodeURIComponent(registry)+'">'+shell+'</div>'+
    '<script src="../../schema.js"></script><script src="../../home.js"></script>';
  for (const m of apps) {
    const file = 'apps/'+m.id+'/index.html';
    const page = files.get(file);
    if (!page.includes('</body>')) throw Error(file+' missing closing body');
    files.set(file,page.replace('</body>',()=>home+'</body>'));
  }
  if(process.argv[2]==='--demo'){
    for(const [name,body] of files){
      if(name.endsWith('.js'))files.set(name,body.replaceAll('webtabos.community.v2.','webtabos.demo.v2.'));
    }
  }
  files.set('credits.txt',read('site/credits.txt'));
  return files;
}
function fingerprint(dir) {
  const hash = require('node:crypto').createHash('sha256');
  function walk(folder) {
    for(const name of fs.readdirSync(folder).sort()) {
      const path = folder+'/'+name;
      const stat = fs.lstatSync(path);
      hash.update(JSON.stringify([path,stat.isDirectory()]));
      if(stat.isDirectory()) walk(path);
      else if(stat.isFile()) hash.update(fs.readFileSync(path));
      else throw Error('Unexpected build output '+path);
    }
  }
  walk(dir);
  return hash.digest('hex');
}
function build() {
  const files = collect();
  const marker='.webtabos-build';
  if (fs.existsSync(marker) && !fs.lstatSync(marker).isFile()) throw Error('Unsafe marker');
  if(fs.existsSync('dist') && (!fs.lstatSync('dist').isDirectory() ||
      !fs.existsSync(marker) || fs.readFileSync(marker,'utf8')!==fingerprint('dist')))
    throw Error('Move modified or unrecognised dist aside before building');
  const temp = fs.mkdtempSync('.stage-');
  const path = require('node:path');
  for(const [name,data] of files) {
    fs.mkdirSync(path.dirname(temp+'/'+name),{recursive:true});
    fs.writeFileSync(temp+'/'+name,data);
  }
  if(fs.existsSync('dist')) {
    fs.rmSync('dist',{recursive:true});
  }
  fs.renameSync(temp,'dist');
  fs.writeFileSync(marker,fingerprint('dist'));
}
if(require.main===module) process.argv[2]==='--validate'?collect():build();
module.exports={collect,build};
