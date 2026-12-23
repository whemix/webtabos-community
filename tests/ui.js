const assert=require('node:assert/strict'),pw=require('playwright');
const server=require('../scripts/serve'),{build}=require('../scripts/build');
const fixture=require('./fixture');
async function exercise(engine,url,second) {
  const browser=await pw[engine].launch(engine==='chromium'&&process.env.CHROMIUM_PATH?
    {executablePath:process.env.CHROMIUM_PATH}:{});
  try {
    const p=await browser.newPage({hasTouch:true});
    p.setDefaultTimeout(7000);
    const errors=[],requests=[];
    const count=JSON.parse(require('fs').readFileSync('dist/registry.json')).apps.length;
    p.on('pageerror',e=>errors.push(e.message));
    p.on('request',r=>requests.push(r.url()));
    const wait=(selector,part)=>p.waitForFunction(([s,t])=>document.querySelector(s)?.textContent.includes(t),[selector,part]);
    const fits=async()=>assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth &&
      [...document.querySelectorAll('a,button,label')].filter(e=>e.offsetWidth).every(e=>e.offsetWidth>=44&&e.offsetHeight>=44)));
    const res=await p.goto(url);
    assert.equal(res.headers()['cache-control'],'private, no-store');
    await p.waitForSelector('.tile');
    assert.equal(await p.locator('.tile').count(),count);
    assert(!requests.some(r=>r.includes('/apps/')));
    for(const [width,height] of [[768,1024],[1024,768]]){
      await p.setViewportSize({width,height});await fits();
      const link=second?'a[href="apps/'+second+'/index.html"]':'a[href*="pocket-palette"]';
      await p.tap(link);await wait('#swatch','Deep sea');await fits();
      await p.tap('#next');await wait('#swatch','Red clay');
      await p.press('#next','Enter');await wait('#swatch','Shore pine');
      await p.tap('#next');await wait('#swatch','Deep sea');
      await p.tap('#next');await p.tap('#reset');await wait('#swatch','Deep sea');
      await p.tap('a');await p.waitForSelector('.tile');
      await p.press('#settings','Enter');await fits();await p.check('#night');
      await p.locator('#choices input').first().uncheck();await p.tap('#done');
      await p.reload();await p.waitForSelector('#choices input',{state:'attached'});
      assert.equal(await p.getAttribute('body','class'),'night');
      assert.equal(await p.locator('.tile').count(),count-1);
      if(count===1) await wait('#state','All apps hidden');
      await p.tap('#settings');await p.tap('#reset');await p.tap('#done');
      assert.equal(await p.locator('.tile').count(),count);
    }
    if(!second){
      const prefix='**/registry.json';
      for(const [status,body,msg] of [[403,'','Access unavailable'],[503,'','unavailable'],[200,'{','Invalid'],
        [200,'{"version":"old","apps":[]}','Version changed'],[200,'{"version":"2.0.0","apps":[]}','No apps'],
        [200,'{"version":"2.0.0","apps":[{"entry":"../"}]}','Invalid']]){
        await p.route(prefix,r=>r.fulfill({status,body}));await p.reload();await wait('#state',msg);
        assert.equal(await p.locator('.tile').count(),0);await p.unroute(prefix);
      }
      await p.route(prefix,async r=>{await new Promise(resolve=>setTimeout(resolve,5300));await r.abort().catch(()=>{});});
      await p.goto(url,{waitUntil:'domcontentloaded'});await wait('#state','timed out');await p.unroute(prefix);
      await p.route(prefix,r=>r.abort());await p.reload();await wait('#state','unavailable');await p.unroute(prefix);
      await p.tap('#retry');await p.waitForSelector('.tile');
      await p.evaluate(()=>localStorage.setItem('webtabos.community.v2.home.v1','bad'));
      await p.reload();await wait('#notice','Temporary');await p.tap('#settings');await p.check('#night');
      assert.equal(await p.evaluate(()=>localStorage.getItem('webtabos.community.v2.home.v1')),'bad');
      await p.tap('#reset');assert.equal(await p.evaluate(()=>localStorage.getItem('webtabos.community.v2.home.v1')),null);
      await p.evaluate(()=>{Storage.prototype.setItem=()=>{throw Error('quota')};});
      await p.check('#night');await wait('#notice','Temporary');
      assert.equal(await p.getAttribute('body','class'),'night');
    }
    assert.deepEqual(errors,[]);assert(requests.every(r=>r.startsWith(url)));
    console.log('PASS',engine,browser.version(),second?'second app':'baseline + errors','both orientations, navigation, settings');
  }finally{await browser.close();}
}
server.listen(0,'127.0.0.1',async()=>{
  const url='http://127.0.0.1:'+server.address().port+'/';
  try{
    for(const engine of ['chromium','webkit']) await exercise(engine,url,false);
    await fixture(async (scaffold,id)=>{
      scaffold(id);build();
      for(const engine of ['chromium','webkit']) await exercise(engine,url,id);
    });
  }catch(e){console.error(e);process.exitCode=1;}
  finally{server.close();}
});
