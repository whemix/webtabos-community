const assert=require('node:assert/strict'),pw=require('playwright'),server=require('../scripts/serve');
async function test(engine,url){
 const b=await pw[engine].launch(engine==='chromium'&&process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{});
 try{
  const ctx=await b.newContext({hasTouch:true}),p=await ctx.newPage(),errors=[],network=[];
  p.on('pageerror',e=>errors.push(e.message));
  ctx.on('request',r=>network.push(r.url()));
  p.setDefaultTimeout(9000);
  await p.clock.install({time:new Date('2026-12-22T01:00:00Z')});
  await p.goto(url);await p.waitForSelector('.tile');
  const status=text=>p.waitForFunction(t=>document.querySelector('#reply')?.textContent.includes(t),text);
  const snapshot=()=>p.evaluate(()=>JSON.stringify([localStorage,sessionStorage,document.cookie]));
  const off=async()=>{await status('Off.');assert(!await p.isVisible('#tools'));assert(await p.isDisabled('#topic'));assert.equal(await p.inputValue('#topic'),'');};
  for(const dark of [false,true]){
   await p.tap('#settings');await p.setChecked('#night',dark);await p.tap('#done');
   await p.tap('.tile[href*="local-guide"]');await p.waitForURL('**/apps/local-guide/index.html');await p.waitForLoadState('load');
   await off();await p.tap('#enable');await p.fill('#topic','photos');await p.reload();await off();
   const saved=await snapshot(),start=network.length;
   await p.tap('#enable');await p.tap('[data-topic="calendar"]');await p.tap('#cancel');
   await p.clock.fastForward(4800);await status('Cancelled');assert.equal(network.length,start);
   await ctx.setOffline(true);
   await p.fill('#topic','<img onerror=demo>xxxxxxxx');assert.equal((await p.inputValue('#topic')).length,16);
   await p.tap('#ask');await status('Choose Calendar');assert.equal(await p.inputValue('#topic'),'');
   assert.equal(await p.locator('#reply img').count(),0);
   await p.fill('#topic','__proto__');await p.press('#topic','Enter');await status('Choose Calendar');
   await p.tap('[data-topic="photos"]');await p.clock.fastForward(5000);await status('Timed out');
   await p.fill('#topic','PUZZLES');await p.press('#topic','Enter');await p.clock.fastForward(800);await status('six numbers');
   for(const [width,height] of [[768,1024],[1024,768]]){
    await p.setViewportSize({width,height});
    assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth&&
      Array.from(document.querySelectorAll('button,input,a')).filter(e=>e.offsetWidth).every(e=>e.offsetWidth>=44&&e.offsetHeight>=44)));
    for(const topic of ['photos','calendar']){
     await p.tap('[data-topic="'+topic+'"]');await p.clock.fastForward(800);
     await status(topic==='photos'?'Coastlines':'24 hours');
    }
   }
   assert(await p.isDisabled('#ask'));assert.match(await p.textContent('#remaining'),/Limit/);
   await p.tap('#stop');await off();await p.tap('#enable');await p.tap('[data-topic="photos"]');
   await p.tap('#stop');await p.clock.fastForward(5100);await off();
   await p.tap('#enable');await p.tap('[data-topic="photos"]');await p.tap('header a');await p.waitForSelector('.tile');
   await p.clock.fastForward(5100);assert.equal(await snapshot(),saved);
   assert.equal(network.length,start);assert.deepEqual(errors,[]);
   await ctx.setOffline(false);
   console.log('PASS',engine,dark?'dark':'light','opt-in, reload, 16-char bound, cancel, timeout, retry, quota, reset, both sizes, offline Home, unchanged storage and zero requests');
  }
  await p.addInitScript(()=>{
   for(const k of ['localStorage','sessionStorage','indexedDB']){
    Object.defineProperty(window,k,{get(){throw Error('storage denied');}});
   }
  });
  await p.reload();await p.waitForSelector('.tile');
  await p.tap('.tile[href*="local-guide"]');await p.waitForURL('**/apps/local-guide/index.html');await off();
  await p.tap('#enable');await p.tap('[data-topic="photos"]');await p.clock.fastForward(800);
  await status('Coastlines');await p.tap('#stop');await off();assert.deepEqual(errors,[]);
  console.log('PASS',engine,'guide with browser storage denied');
 }finally{await b.close();}
}
server.listen(0,'127.0.0.1',async()=>{
 try{for(const engine of ['chromium','webkit'])await test(engine,'http://127.0.0.1:'+server.address().port+'/');}
 catch(e){console.error(e);process.exitCode=1;}finally{server.close();}
});
