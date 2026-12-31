// Two open apps on one device. Only Weather may submit membership.
const assert=require('node:assert/strict'),pw=require('playwright'),server=require('../scripts/serve');
async function run(engine,url){
 const b=await pw[engine].launch(engine==='chromium'?{executablePath:process.env.CHROMIUM_PATH}:{});
 try{
  const c=await b.newContext({hasTouch:true,viewport:{width:768,height:1024}});
  c.setDefaultTimeout(12000);
  const n=await c.newPage(),w=await c.newPage(),errors=[];
  for(const p of [w,n])p.on('pageerror',e=>errors.push(e.message));
  await c.route('**/*',async r=>{
   const q=r.request(),path=q.url().slice(url.length);
   if(!q.url().startsWith(url)){errors.push(path);return r.abort();}
   if(q.method()!=='GET'||path.startsWith('api/')){errors.push(path);return r.abort();}
   return r.continue();
  });
  const open=async(p,id)=>{
   await p.tap('.tile[href*="/'+id+'/"]');
   await p.waitForURL(url+'apps/'+id+'/index.html');
  };
  const groups=async(p,list)=>{
   const expected=list.concat(['World','Business / Markets']);
   await p.waitForFunction(a=>JSON.stringify(Array.from(document.querySelectorAll('#groups button'),x=>x.textContent))===JSON.stringify(a),expected);
  };
  const saved=()=>w.locator('#feedback').filter({hasText:'Cities saved for Weather'}).waitFor();
  const resume=()=>n.evaluate(()=>window.dispatchEvent(new PageTransitionEvent('pageshow',{persisted:true})));
  await n.goto(url);await open(n,'news');
  await n.tap('#edit');await n.fill('#label','Retained');await n.fill('#address','https://example.org/');
  await n.tap('#apply');await n.fill('#label','Draft');
  await w.goto(url);await open(w,'weather');await w.tap('#manage:enabled');
  const original=await w.locator('#tabs button').allTextContents(),remaining=original.slice(1);
  assert.equal(original.length,5);await groups(n,original);
  await w.locator('#order button:text-is("Remove")').first().tap();
  w.once('dialog',d=>d.dismiss());await w.tap('header a');
  await w.tap('#saveCities');
  await saved();await w.tap('header a');await open(w,'news');await groups(w,remaining);
  await w.reload();await groups(w,remaining);
  await n.bringToFront();await resume();await groups(n,remaining);
  assert.equal(await n.inputValue('#label'),'Draft');
  assert.equal(await n.locator('#links a').count(),0);
  await n.fill('#address','https://example.org/draft');await n.tap('#apply');
  await w.tap('header a');await open(w,'weather');await w.tap('#manage:enabled');
  await w.locator('#order button:text-is("Down")').first().tap();await w.tap('#saveCities');await saved();
  await n.tap('#refreshCities');await groups(n,[remaining[1],remaining[0],...remaining.slice(2)]);
  await w.tap('#manage');await w.tap('#defaults');await w.tap('#saveCities');await saved();
  await n.bringToFront();await n.evaluate(()=>document.dispatchEvent(new Event('visibilitychange')));await groups(n,original);
  await n.locator('#groups button').first().tap();assert.match(await n.textContent('#links'),/Retained.*Draft/);
  await w.tap('#manage');await w.fill('#lookup','Jakarta');await w.tap('#find');
  await w.locator('#matches button').first().tap();await w.tap('#saveCities');await saved();
  await n.tap('#refreshCities');await groups(n,original.concat('Jakarta'));
  await c.setOffline(true);await resume();await groups(n,original.concat('Jakarta'));
  await n.locator('#scope').filter({hasText:'Offline'}).waitFor();
  await c.setOffline(false);
  assert.deepEqual(errors,[]);console.log('PASS',engine,'Weather to News, resume, offline, order, reset, add and retained edits');
 }finally{await b.close();}
}
server.listen(0,'127.0.0.1',async()=>{try{for(const e of ['chromium','webkit'])await run(e,'http://127.0.0.1:'+server.address().port+'/');}catch(e){console.error(e);process.exitCode=1;}finally{server.close();}});
