const assert=require('node:assert/strict'),pw=require('playwright'),server=require('../scripts/serve');
async function run(engine,url){
  const b=await pw[engine].launch(engine==='chromium'&&process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{});
  try{
    const ctx=await b.newContext({hasTouch:true,timezoneId:'America/New_York',locale:'en-US'});
    const p=await ctx.newPage(),errors=[],requests=[];
    p.setDefaultTimeout(8000);
    p.on('pageerror',e=>errors.push(e.message));
    p.on('request',r=>requests.push(r.url()));
    const wait=async value=>p.waitForFunction(v=>document.getElementById('time').textContent===v,value);
    const tile='.tile[href*="apps/clock/"]';
    const link=p.getByRole('link',{name:/Open Calendar/});
    const home=async()=>{await p.tap('header a');await p.waitForSelector(tile);};
    const key='webtabos.community.v2.clock.v1';
    // December 31 at 23:59 in New York, already January 1 in UTC+8.
    await p.clock.install({time:new Date('2027-01-01T04:59:00Z')});
    await p.goto(url);await p.waitForSelector(tile);await wait('23:59');
    assert(!requests.some(r=>r.includes('/apps/')));
    for(const dark of [false,true]){
      await p.setViewportSize(dark?{width:1024,height:768}:{width:768,height:1024});
      await p.tap('#settings');await p.setChecked('#night',dark);await p.tap('#done');
      assert.equal(await link.getAttribute('href'),await p.getAttribute(tile,'href'));
      assert.equal(await p.locator(tile).count(),1);
      await p.tap(dark?'#time':'#date');await p.waitForSelector('#display-title');
      assert.equal(await p.evaluate(()=>document.body.classList.contains('night')),dark);
      await wait('23:59');
      await p.tap('#format');await wait('11:59 PM');
      await p.reload();await wait('11:59 PM');
      await ctx.setOffline(true);const before=requests.length;
      await home();await wait('11:59 PM');
      await link.press('Enter');await p.waitForSelector('#connection:not(:empty)');
      assert.equal(requests.length,before);
      await ctx.setOffline(false);await p.waitForFunction(()=>navigator.onLine!==false);
      await p.reload();await wait('11:59 PM');
      await link.press('Enter');await p.waitForSelector('#format');
      await p.press('#reset','Enter');await wait('23:59');await home();await wait('23:59');
      await p.tap(tile);await p.waitForSelector('#month');await home();
    }
    const before=requests.length;
    await p.clock.fastForward(75000);await wait('0:00');
    assert.equal(await p.textContent('#date'),'1/1/2027');assert.equal(requests.length,before);
    await link.tap();await wait('00:00');assert.equal(await p.textContent('#month'),'January 2027');
    await p.tap('#format');await wait('12:00 AM');await home();await wait('12:00 AM');
    await p.tap('#settings');
    const box=p.locator('#choices label').filter({hasText:'Calendar'}).locator('input');
    await box.uncheck();await p.tap('#done');
    assert.equal(await link.count(),0);assert.equal(await p.locator(tile).count(),0);
    await wait('12:00 AM');await p.tap('#settings');await box.check();await p.tap('#done');
    await p.evaluate(k=>localStorage.setItem(k,'bad'),key);
    await p.reload();await wait('0:00');await link.tap();await p.waitForSelector('#storage:not(:empty)');
    await p.tap('#format');await wait('12:00 AM');await home();await wait('0:00');
    assert.equal(await p.evaluate(k=>localStorage.getItem(k),key),'bad');
    assert.deepEqual(errors,[]);assert(requests.every(r=>r.startsWith(url)));
    console.log('PASS',engine,b.version(),'clock and date taps, tile, keyboard, both themes, reset, reload, offline, hidden, malformed storage, local year rollover');
  }finally{await b.close();}
}
server.listen(0,'127.0.0.1',async()=>{
  try{for(const engine of ['chromium','webkit'])await run(engine,'http://127.0.0.1:'+server.address().port+'/');}
  catch(e){console.error(e);process.exitCode=1;}finally{server.close();}
});
