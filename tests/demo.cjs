const assert=require('node:assert/strict'),pw=require('playwright'),server=require('../scripts/serve');
async function run(engine,url){
 const b=await pw[engine].launch(engine==='chromium'&&process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{});
 try{
 const ctx=await b.newContext({hasTouch:true}),p=await ctx.newPage(),errors=[],requests=[];
 p.setDefaultTimeout(9000);
 p.on('pageerror',e=>errors.push(e.message));
 p.on('request',r=>{requests.push(r.url());if(!r.url().startsWith(url)||r.method()!=='GET')errors.push('external or write');});
 p.on('response',r=>{if(r.status()>=400)errors.push(r.status())});
 for(const [width,height] of [[1440,900],[1024,768],[768,1024],[576,800],[575,800],[390,844],[320,568]]){
  await p.setViewportSize({width,height});
  const fit=async name=>{if(await p.evaluate(()=>document.documentElement.scrollWidth>innerWidth))errors.push([width,name]);};
  await p.goto(url);await p.waitForSelector('.tile');await fit('Home');
  assert.equal(await p.locator('.tile').count(),10);
  await p.tap('#settings');await p.setChecked('#night',width>=800);await p.setChecked('#night',width<800);await p.tap('#done');
  await p.reload();await p.waitForSelector('.tile');
  assert.equal(await p.locator('body.night').count(),Number(width<800));
  const links=await p.locator('.tile').evaluateAll(nodes=>nodes.map(n=>n.getAttribute('href')));
  for(const link of links){
   await p.tap('a[href="'+link+'"]');await p.waitForURL(url+link);await p.waitForLoadState('load');await fit(link);
   assert.equal(await p.locator('input[type=file]').count(),link.includes('/news/')?1:0);
   if(link.includes('sample-frame')){await p.tap('#next');await p.tap('#frame');await p.tap('#frame');}
   if(link.includes('local-guide')){
    assert(await p.isVisible('#enable'));const before=requests.length;
    await ctx.setOffline(true);await p.tap('#enable');await fit('guide enabled');await p.tap('[data-topic=photos]');
    await p.waitForFunction(()=>document.getElementById('reply').textContent.includes('no photo picker'));
    await p.tap('#stop');assert(await p.isVisible('#enable'));assert.equal(requests.length,before);
   }
   await p.tap('a[href="../../index.html"]');await p.waitForSelector('.tile');await ctx.setOffline(false);
  }
  assert(await p.evaluate(()=>Object.keys(localStorage).length>0&&Object.keys(localStorage).every(k=>k.startsWith('webtabos.demo.v2.'))));
  console.log(engine,width,errors);
 }
 assert.deepEqual(errors,[]);
 }finally{await b.close();}
}
server.listen(0,'127.0.0.1',async()=>{try{for(const engine of ['chromium','webkit'])await run(engine,'http://127.0.0.1:'+server.address().port+'/');}catch(e){console.error(e);process.exitCode=1;}finally{server.close();}});
