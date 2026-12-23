// Simulate editorial review and build entirely in a disposable project.
const fs=require('node:fs'),assert=require('node:assert/strict'),fixture=require('./fixture');
const {resume,stage,next,generate}=require('../scripts/sample'),{build}=require('../scripts/build');
const data=require('../platform/content'),read=p=>fs.readFileSync(p,'utf8');
fixture(async()=>{
 const clock=Date.now,live='data/sample/daily.json',backup='data/sample/previous.json',
 out='dist/data/daily.json',candidate='sample-candidate.json';
 const first=data.number(JSON.parse(read(live)).issued);
 let now=first*86400000;
 Date.now=()=>now;
 try{
  build();const old=read(out);
  now=next(now)-1;resume();assert(!fs.existsSync(candidate));
  now++;resume();const one=read(candidate);
  assert.equal(one,generate(first+1));assert.equal(stage(),false);
  for(const conflict of ['{',one.replace(JSON.parse(one).cards[0].title,'Different title')]){
   fs.writeFileSync(candidate,conflict);assert.throws(()=>resume());
   assert.equal(read(candidate),conflict);assert.equal(read(out),old);
  }
  fs.writeFileSync(candidate,one);
  now+=3*86400000;resume();const fresh=read(candidate);
  assert.equal(fresh,generate(first+4));assert.equal(read(out),old);
  assert.throws(()=>stage(now-86400000));assert.equal(read(candidate),fresh);
  for(const bad of ['{',fresh.replace('WebTabOS studio','unknown'),fresh.repeat(10),generate(first+5)]){
   fs.writeFileSync(live,bad);assert.throws(build);assert.equal(read(out),old);
  }
  fs.writeFileSync(backup,old);fs.writeFileSync(live,fresh);build();
  assert.equal(read(out),fresh);assert.equal(read(backup),old);
  const html=read('dist/apps/daily-card/index.html');
  assert(html.includes(encodeURIComponent(old)));
  build();assert.equal(read(out),fresh);
  console.log('PASS daily cutoff, repeat, missed days, restart, clock reversal, invalid snapshots, recovery and embedded fallback');
 }finally{Date.now=clock;}
});
