const fs=require('node:fs'),z=require('node:zlib'),hash=b=>require('node:crypto').createHash('sha256').update(b).digest('hex');
const pin='f83d927aa761d570f911a4b6839425d7ea0bb6614486cc449077a1c3014abd11';
const defaults=['5128581','2643743','993800','1819729','3448439'];
function catalogue(source,parts=256){
 const cities=JSON.parse(z.gunzipSync(source)), files=new Map(), names=[], ids=Array.from({length:parts},()=>({})),initial={};
 for(const [id,aliases,country,region,lat,lon,tz,pop] of cities){
  if(aliases.some(a=>/https?:|duplicate of|[<>@]/i.test(a)))continue;
  const row=[id,aliases[0],country,region,lat,lon,tz];
  if(defaults.includes(id))initial[id]=row;
  ids[+id%parts][id]=row;
  for(const k of new Set(aliases.map(a=>a.toLowerCase().trim())))names.push([k,row,pop]);
 }
 names.sort((a,b)=>a[0]<b[0]?-1:a[0]>b[0]?1:b[2]-a[2]);
 const last=[],digests=[];
 let rows=[],size=2;
 function flush(){
  files.set('geo/s'+last.length+'.json','['+rows.join(',')+']');
  last.push(JSON.parse(rows[rows.length-1])[0]);rows=[];size=2;
 }
 for(const [key,row] of names){
  const s=JSON.stringify([key,row]),n=Buffer.byteLength(s)+1;
  if(size+n>24576)flush();
  rows.push(s);size+=n;
 }
 flush();
 files.set('geo/index.json',JSON.stringify(last));
 ids.forEach((group,i)=>{
  const raw=JSON.stringify(group);
  files.set('geo/i'+i+'.json',raw);digests.push(hash(raw));
 });
 return {files,digests,initial,count:ids.reduce((n,a)=>n+Object.keys(a).length,0)};
}
let cache;
exports.load=function(){
 const b=fs.readFileSync('data/cities.gz');
 if(hash(b)!==pin)throw Error('GeoNames pin');
 if(!cache)cache=catalogue(b);
 return cache;
};
exports.catalogue=catalogue;
