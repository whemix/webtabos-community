const assert=require('node:assert/strict'),pw=require('playwright'),server=require('../scripts/serve');
async function test(engine,url){
 const b=await pw[engine].launch(engine==='chromium'&&process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{});
 try{
  const p=await b.newPage({hasTouch:true});
  p.setDefaultTimeout(8000);
  const focus=async(selector,width='4px')=>assert.deepEqual(await p.locator(selector).evaluate(node=>{
   const css=getComputedStyle(node);
   return [document.activeElement===node,css.outlineStyle,css.outlineWidth];
  }),[true,'solid',width]);
  await p.goto(url);await p.waitForSelector('.tile');
  for(const dark of [false,true]){
   await p.tap('#settings');await focus('#night');
   await p.setChecked('#night',dark);await p.tap('#done');await focus('#settings');
   for(const [width,height] of [[768,1024],[1024,768]]){
    await p.setViewportSize({width,height});
    await p.tap('.tile[href*="sample-frame"]');
    await p.waitForSelector('#next:enabled');
    assert.equal(await p.locator('body.night').count(),Number(dark));
    await p.tap('#next');
    const nativeFocus=await p.evaluate(()=>document.activeElement.id==='next');
    if(nativeFocus)await focus('#next','2px');
    else assert.equal(await p.locator('[data-tapped]').count(),0);
    await p.keyboard.press('Shift');
    if(nativeFocus)await focus('#next');
    await p.tap('#next');await p.focus('#play');await focus('#play');
    await p.keyboard.press('Tab');
    assert.equal(await p.locator('[data-tapped]').count(),0);
    await p.tap('#frame');await p.keyboard.press('Escape');await focus('#frame');
    await p.tap('header a');await p.waitForSelector('.tile');await focus('#settings');
    await p.keyboard.press('Enter');await focus('#night');
    await p.press('#done','Enter');await focus('#settings');
    console.log('PASS',engine,dark?'dark':'light',width,height,nativeFocus?'compact tap':'native no focus','keyboard and programmatic focus');
   }
  }
 }finally{await b.close();}
}
server.listen(0,'127.0.0.1',async()=>{
 try{for(const engine of ['chromium','webkit'])await test(engine,'http://127.0.0.1:'+server.address().port+'/');}
 catch(e){console.error(e);process.exitCode=1;}finally{server.close();}
});
