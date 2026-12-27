const assert=require('node:assert/strict'),pw=require('playwright');
const server=require('../scripts/serve'),C=require('../dist/content'),{generate}=require('../scripts/sample');
const raw=require('node:fs').readFileSync('dist/data/daily.json','utf8');
const today=C.number(JSON.parse(raw).issued), start=today*86400000;
async function run(engine,url){
  const b=await pw[engine].launch(engine==='chromium'&&process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{});
  try{
    const context=await b.newContext({hasTouch:true});
    const p=await context.newPage(),errors=[],remote=[];
    p.setDefaultTimeout(8000);
    p.on('pageerror',e=>errors.push(e.message));
    p.on('request',r=>{if(!r.url().startsWith(url))remote.push(r.url());});
    const wait=(s,t)=>p.waitForFunction(([sel,txt])=>document.querySelector(sel)?.textContent.includes(txt),[s,t]);
    const status=t=>wait('#status',t);
    const home=async()=>{await p.tap('header a');await p.waitForSelector('.tile');};
    const open=async id=>{await p.tap('a[href*="'+id+'"]');await p.waitForURL('**/apps/'+id+'/index.html');};
    const fit=async()=>assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth &&
      [...document.querySelectorAll('button,a')].filter(b=>b.offsetWidth).every(b=>b.offsetWidth>=44&&b.offsetHeight>=44)));
    await p.clock.install({time:new Date(start)});
    await p.goto(url);
    for(const [width,height] of [[768,1024],[1024,768]]){
      await p.setViewportSize({width,height});
      await open('daily-card');await status('Today');await fit();
      await p.tap('#more');assert(await p.isVisible('#extra'));
      await context.setOffline(true);await status('Offline');assert(await p.isVisible('#card'));
      await context.setOffline(false);await status('Today');await home();
      await open('sample-frame');await status('First light');await fit();
      const network=[];
      const record=r=>network.push(r.url());
      p.on('request',record);
      await context.setOffline(true);
      const scene=async (caption,alt)=>{
        await wait('#caption',caption);
        const image=p.locator('#mount svg#scene');
        assert.equal(await image.count(),1);
        assert(await image.isVisible());
        assert((await image.getAttribute('aria-label')).includes(alt));
        assert(await image.evaluate(e=>e.getBoundingClientRect().width>300 && e.querySelectorAll('path').length>10));
      };
      await p.tap('#frame');
      await p.clock.fastForward(4200);assert(!await p.isVisible('#controls'));
      for(const [w,h] of [[width,height],[height,width],[600,400],[width,height]]){
        await p.setViewportSize({width:w,height:h});
        assert.deepEqual(await p.locator('#scene').boundingBox(),{x:0,y:0,width:w,height:h});
      }
      await p.tap('#wake');await fit();
      await p.tap('#next');await scene('Quiet water','jade');
      await p.tap('#prev');await scene('First light','rose');
      await p.tap('#prev');await scene('Last crossing','violet');
      await p.tap('#play');await p.clock.fastForward(8100);await scene('First light','rose');
      await p.clock.fastForward(8100);await scene('Quiet water','jade');
      await p.tap('#wake');await p.tap('#play');await status('Paused');
      await p.tap('#frame');assert(await p.isVisible('figcaption'));
      await p.tap('#frame');await p.keyboard.press('Escape');assert(await p.isVisible('figcaption'));
      await p.clock.fastForward(8200);await scene('Quiet water','jade');
      await p.tap('#frame');await home();await p.clock.fastForward(8100);
      assert.deepEqual(network,[]);p.off('request',record);
      await context.setOffline(false);
      console.log('PASS',engine,width,height,'daily reveal, reconnect, slideshow, pause, wrap, single image');
    }
    const data='**/data/daily.json';
    await p.route(data,r=>r.abort());await open('daily-card');await status('Bundled sample');assert(await p.isVisible('#card'));
    await p.unroute(data);
    const retry=async()=>p.tap('#retry-card');
    await retry();await status('Today');
    const saved=await p.textContent('#headline');
    for(const [code,body,type,expected] of [
      [503,'','text/plain','Service unavailable'],[200,'{','application/json','Invalid card'],
      [200,raw,'text/plain','Invalid card'],[200,generate(today+1),'application/json','Invalid card'],
      [200,raw.repeat(5),'application/json','Last good card']
    ]){
      await p.route(data,r=>r.fulfill({status:code,body,contentType:type}));
      await retry();await status(expected);assert.equal(await p.textContent('#headline'),saved);
      await p.unroute(data);
    }
    await p.route(data,async r=>{await new Promise(resolve=>setTimeout(resolve,400));await r.abort().catch(()=>{});});
    await retry();await p.clock.fastForward(5100);await status('Timed out');await p.unroute(data);
    for(const code of [401,403,200]){
      await p.route(data,r=>r.fulfill({status:code,contentType:'text/html',body:'<html>Sign in</html>'.repeat(550)}));
      await retry();await status('Content unavailable');assert(!await p.isVisible('#card'));assert.equal(await p.textContent('#headline'),'');await p.unroute(data);
      await retry();await status('Today');
    }
    await p.clock.fastForward(17*3600000);await wait('#date',C.date(today+1));
    await p.clock.fastForward(15*86400000);await status('Local rotation');await wait('#date',C.date(today+16));
    await home();
    await p.route('**/apps/sample-frame/index.html',async r=>{
      const html=require('fs').readFileSync('dist/apps/sample-frame/index.html','utf8');
      await r.fulfill({contentType:'text/html',body:html.replace('id="art-morning"','id="unprepared"')});
    });
    await p.route('**/scenes/morning.svg',r=>r.abort());await open('sample-frame');await status('unavailable');
    await context.setOffline(true);await p.tap('#next');await status('Quiet water');
    await p.tap('#prev');await status('unavailable');await context.setOffline(false);
    await p.unroute('**/scenes/morning.svg');await p.tap('#again');await status('First light');
    await p.tap('#play');await home();await p.clock.fastForward(9000);
    assert.deepEqual(errors,[]);assert.deepEqual(remote,[]);
    for(const file of ['data/daily.json','scenes/morning.svg','scenes/lagoon.svg','scenes/evening.svg']){
      const res=await context.request.get(url+file);assert.equal(res.status(),200);assert.equal(res.headers()['cache-control'],'private, no-store');
    }
    assert.equal((await context.request.get(url+'data/sample/previous.json')).status(),404);
    console.log('PASS',engine,b.version(),'DATA-03/04 CARD-01 FRAME-01 malformed/large/future/login/timeout, stale rollover, image recovery, exit and local headers');
  }finally{await b.close();}
}
server.listen(0,'127.0.0.1',async()=>{
  try{for(const e of ['chromium','webkit'])await run(e,'http://127.0.0.1:'+server.address().port+'/');}
  catch(e){console.error(e);process.exitCode=1;}finally{server.close();}
});
