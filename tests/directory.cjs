// Offline checks for the shared ES5 directory, also exercised by framework.js.
const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
const code=fs.readFileSync('platform/directory.js','utf8')+'\nDirectory;';
let raw=null,quota=false;
const localStorage={getItem(){return raw;},setItem(k,v){if(quota)throw Error('quota');raw=v;}};
const context={localStorage,FramePhotos:{limits:{count:8,encoded:160000}}};
const create=()=>vm.runInNewContext(code,context);
const app=create(),stale=create();
const item={url:'https://example.org/',hidden:false,label:'Paper',picture:''};
const cities=['1701668'],valid=a=>JSON.stringify(a)===JSON.stringify(cities);
const presets=require('../apps/news/presets.json');
assert.equal(Object.keys(presets).length,9);
for(const [label,url] of Object.values(presets).flat()){
 assert(app.valid({...item,label,url}),url);
}
for(const url of ['file:///tmp','https://x.org:443/','https://user:pw@x.org/','https://x.org/%2e',
 'https://x.org/path?source=1','https://example.local/','https://[::1]/','https://x.org/\n','https://xn--x.org/']){
 assert(!app.valid({...item,url}),url);
}
app.write({world:[item]});
const prior=raw;
assert.throws(()=>stale.write({}));
quota=true;assert.throws(()=>app.write({}));quota=false;
assert.throws(()=>app.write({world:Array(65).fill(item)}));
assert.equal(raw,prior);
const backup=app.backup(cities);
assert.equal(backup.includes('picture'),false);
assert.equal(app.parse(backup,valid).news.world[0].picture,'');
assert.equal(app.parse(JSON.stringify({version:1,cities}),valid).news,undefined);
for(const bad of ['{','null',' '.repeat(65537),backup.replace('"world"','"__proto__"'),
 backup.replace('"label"','"picture"'),backup.replace('Paper','<b>Paper</b>'),backup.replace('false','0')]){
 assert.throws(()=>app.parse(bad,valid));
}
assert.equal(raw,prior);
raw='{';const damaged=create();assert(damaged.blocked);assert.throws(()=>damaged.write({}));assert.equal(raw,'{');
console.log('PASS News defaults, strict URLs, stale tabs, quota, backup versions, invalid input and damaged storage');
