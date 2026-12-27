const assert=require('node:assert/strict'),fs=require('node:fs');
const C=require('../dist/content'),{stage,next,generate}=require('../scripts/sample');
const fixture=require('./fixture'),{build}=require('../scripts/build');
const first=C.number('2026-12-22'), raw=generate(first), d=C.parse(raw,first);
assert.equal(C.day(Date.UTC(2026,11,21,15,59,59)),first-1);
assert.equal(C.day(Date.UTC(2026,11,21,16)),first);
assert.equal(next(Date.UTC(2026,11,21,16,4)),Date.UTC(2026,11,21,16,5));
assert.equal(next(Date.UTC(2026,11,21,16,5)),Date.UTC(2026,11,22,16,5));
assert.equal(C.date(C.number('2028-02-29')),'2028-02-29');
assert.equal(C.pick(d,first-1),null);
assert.equal(C.pick(d,first+13).stale,false);
assert.equal(C.pick(d,first+14).local,true);
assert.equal(C.pick(d,first+14).card.date,C.date(first+14));
for(const bad of ['',raw.repeat(5),'{',raw.replace('{','{"schemaVersion":2,'),raw.replace('UTC+8','UTC'),raw.replace('2026-12-22','2026-02-29')])
  assert.throws(()=>C.parse(bad,first));
assert.throws(()=>C.parse(raw,first-1));
for (const edit of [x=>x.url='//bad',x=>x.credit='unknown',x=>x.rights='unlicensed',
  x=>x.cards=[],x=>x.cards[0].date=x.cards[1].date,x=>x.expires=x.issued,
  x=>x.cards[0].prompt='x'.repeat(161),x=>x.cards[0].title='<img>',x=>x.cards[0].title='test.example',
  x=>x.cards[0].prompt='https://bad',x=>x.cards[0].extra='../path',x=>x.cards[0].source='somewhere']){
  const item=JSON.parse(raw);edit(item);assert.throws(()=>C.parse(JSON.stringify(item)+'\n',first));
}
for(const [file,svg] of require('../scripts/scenes')()){
  assert.equal(fs.readFileSync('dist/'+file,'utf8'),svg);
  assert(svg.length<12288);assert.doesNotMatch(svg,/href|metadata|<script|<image|foreignObject|url\(/i);
}
fixture(async()=>{
  build();
  const file='data/sample/daily.json',last=fs.readFileSync('dist/data/daily.json','utf8');
  stage(first*86400000);stage(first*86400000);
  assert.equal(fs.readFileSync('sample-candidate.json','utf8'),raw);
  assert.equal(fs.readFileSync(file,'utf8'),last);
  for(const bad of ['{}','x'.repeat(C.limit+1),generate(C.day(Date.now())+1)]){
    fs.writeFileSync(file,bad);assert.throws(build);
    assert.equal(fs.readFileSync('dist/data/daily.json','utf8'),last);
  }
  fs.unlinkSync(file);fs.symlinkSync('previous.json',file);assert.throws(build,/Unsafe/);
  assert.equal(fs.readFileSync('dist/data/daily.json','utf8'),last);
  console.log('PASS DATA-01/02 strict schema, rollover, expiry, generation and retained build');
});

for(let i=0;i<14;i++)assert.deepEqual(C.pick(d,first+i).card,d.cards[i]);
assert.equal(new Set(Array.from({length:21},(_,i)=>C.pick(d,first+14+i).card.title)).size,21);
for(const day of ['2027-01-05','2027-12-31','2028-01-01','2028-02-28','2028-02-29','2028-03-01']){
 const n=C.number(day),card=C.pick(d,n).card;
 assert.equal(card.date,day);assert.deepEqual(card,JSON.parse(generate(n)).cards[0]);
 assert.notEqual(card.title,C.pick(d,n-1).card.title);
}
