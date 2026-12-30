const assert=require('node:assert/strict'),pw=require('playwright'),server=require('../scripts/serve');
async function run(engine,url){
 const b=await pw[engine].launch(engine==='chromium'?{executablePath:process.env.CHROMIUM_PATH}:{});
 try{
 const p=await b.newPage({hasTouch:true,viewport:{width:375,height:812}}),errors=[];
 p.on('pageerror',e=>errors.push(e.message));p.setDefaultTimeout(9000);
 await p.route('**/*',r=>{
  if(r.request().url().startsWith(url)&&r.request().method()==='GET'&&!r.request().url().includes('/api/'))return r.continue();
  errors.push('external, API or write');return r.abort();
 });
 const tap=s=>p.locator(s).first().tap(),tabs=()=>p.textContent('#tabs');
 await p.goto(url);await tap('.tile[href*="weather"]');await p.waitForSelector('#forecastRows');
 assert.equal(await tabs(),'New York CityLondonHong KongJohannesburgSão Paulo');
 assert.match(await p.textContent('#today'),/Fictional/);
 await tap('#manage');await tap('#order button');await p.fill('#lookup','Tokyo');await tap('#find');await tap('#matches button');await tap('#saveCities');
 await p.reload();await p.waitForSelector('#forecastRows');assert.match(await tabs(),/^London.*Tokyo$/);
 await tap('#manage');await p.fill('#backup','{}');await tap('#restore');assert.match(await p.textContent('#feedback'),/Invalid/);await tap('#cancelCities');
 await p.context().setOffline(true);await p.locator('#tabs button').last().tap();assert.match(await p.textContent('#today'),/Tokyo/);
 await tap('header a');await p.waitForSelector('.tile');assert.deepEqual(errors,[]);
 console.log('PASS',engine,'Weather samples, defaults, lazy search, order, persistence, invalid backup, offline and Home');
 }finally{await b.close();}
}
server.listen(0,'127.0.0.1',async()=>{try{for(const e of ['chromium','webkit'])await run(e,'http://127.0.0.1:'+server.address().port+'/');}catch(e){console.error(e);process.exitCode=1;}finally{server.close();}});
