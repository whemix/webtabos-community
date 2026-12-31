// End-to-end through Home. Never visit an external site.
const assert=require('node:assert/strict'),pw=require('playwright'),server=require('../scripts/serve');
async function run(engine,url){
 const b=await pw[engine].launch(engine==='chromium'?{executablePath:process.env.CHROMIUM_PATH}:{});
 try{
  const p=await b.newPage({hasTouch:true,viewport:{width:320,height:568}});
  const bad=[],requests=[];
  p.on('pageerror',e=>bad.push(e.message));
  p.on('dialog',d=>d.accept());
  p.setDefaultTimeout(8000);
  await p.route('**/*',r=>{
   const u=r.request().url();
   requests.push(u);
   if(!u.startsWith(url)||/\/(api\/|data\/news)/.test(u)||r.request().method()!=='GET'){
    bad.push(u);return r.abort();
   }
   return r.continue();
  });
  const tap=s=>p.locator(s).first().tap(),open=id=>tap('.tile[href*="/'+id+'/"]');
  const home=async()=>{await tap('header a');await p.waitForSelector('.tile');};
  const world=()=>tap('#groups button:text-is("World")');
  const enter=async()=>{await open('news');await world();};
  const fill=async(label,address)=>{await p.fill('#label',label);await p.fill('#address',address);};
  const example='https://example.org/local';
  await p.goto(url);await tap('#settings');await p.check('#night');await tap('#done');await enter();
  assert.equal(await p.locator('#links a').first().getAttribute('rel'),'noreferrer noopener');
  assert.equal(await p.locator('#links a').count(),2);
  await tap('#edit');
  assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  const initial=requests.length;
  for(const u of ['javascript:alert(1)','data:text/html,bad','http://example.org','//example.org',
    'https://bad@example.org','https://127.0.0.1','https://example.org:8443','https://x.org/?id=1',
    'https://x.org/#bad','https://example.org\\@bad.org','https://x.org/%0a','https://x.org/../a',
    'https://x.org/<img>','https://localhost','https://x.org/ a']){
   await fill('Example',u);await tap('#apply');assert.match(await p.textContent('#notice'),/HTTPS/);
  }
  await fill('<img src=x>',example);await tap('#apply');assert.equal(await p.locator('#links img').count(),0);
  const file=buffer=>p.setInputFiles('#picture',{name:'test.png',mimeType:'image/png',buffer});
  await file(Buffer.from('bad'));await p.waitForFunction(()=>document.querySelector('#notice').textContent.includes('rejected'));
  const png=await p.evaluate(()=>{const c=document.createElement('canvas');c.width=32;c.height=32;return c.toDataURL().split(',')[1];});
  await file(Buffer.from(png,'base64'));await p.waitForSelector('#clearPicture');
  await fill('Local & More',example);await tap('#apply');await p.waitForSelector('#links img');
  assert.equal(requests.length,initial);
  await tap('button[aria-label="Up · Local & More"]');await tap('button[aria-label="Edit · Local & More"]');
  await p.fill('#label','Paired');await tap('#apply');await tap('button[aria-label="Hide · Paired"]');
  await tap('#edit');assert.doesNotMatch(await p.textContent('#links'),/Paired/);
  await p.reload();await world();await tap('#edit');await tap('button[aria-label="Show · Paired"]');
  assert.equal(await p.locator('#links a').nth(1).getAttribute('href'),example);
  await home();await open('weather');await tap('#manage');
  const backup=JSON.parse(await p.inputValue('#backup'));
  assert.equal(backup.version,2);assert.equal(backup.news.world[1].label,'Paired');
  assert(!JSON.stringify(backup).includes('picture'));
  const load=async o=>{await p.fill('#backup',JSON.stringify(o));await tap('#restore');};
  const before=await p.evaluate(()=>JSON.stringify(localStorage));
  for(const obj of [{...backup,version:3},{...backup,extra:1},{...backup,cities:['1','1']},
    {...backup,news:{constructor:[]}},{...backup,news:{world:[{hidden:false,url:example,label:'<svg>'}]}},
    {...backup,news:{world:[{hidden:false,url:'javascript:void(0)',label:'OK'}]}}]){
   await load(obj);assert.match(await p.textContent('#feedback'),/Invalid/);
  }
  assert.equal(await p.evaluate(()=>JSON.stringify(localStorage)),before);
  await load({version:1,cities:['1642911']});await p.waitForFunction(()=>document.querySelector('#order').textContent.includes('Jakarta'));
  await tap('#saveCities');await home();await open('news');
  const search=await p.locator('#links a').first().getAttribute('href');
  assert.match(decodeURIComponent(search),/^https:\/\/lite.duckduckgo.com\/lite\/\?q=Jakarta Indonesia news$/);
  assert.match(await p.textContent('#links'),/National · ANTARA/);
  await home();await open('weather');await tap('#manage');
  for(const [query,match] of [['Cebu','Cebu City'],['Manchester','England'],['Tokyo','Tokyo'],['Manila','Manila']]){
   await p.fill('#lookup',query);await tap('#find');
   await p.locator('#matches button').filter({hasText:match}).first().tap();
  }
  await tap('#saveCities');await home();await open('news');
  const city=name=>tap('#groups button:text-is("'+name+'")');
  const destinations=()=>p.locator('#links a').evaluateAll(nodes=>nodes.map(a=>a.href));
  await city('Manila');const philippine=await destinations();
  assert.equal(philippine.length,2);assert.doesNotMatch(await p.textContent('#links'),/National/);
  await city('Manchester');assert.equal((await destinations())[1],'https://news.sky.com/uk');
  await city('Tokyo');assert.equal((await destinations()).length,1);
  assert.match(decodeURIComponent((await destinations())[0]),/Tokyo Japan news$/);
  await city('Cebu City');const cebu=await destinations();
  assert.deepEqual(cebu.slice(1),philippine);
  assert.match(decodeURIComponent(cebu[0]),/Cebu City Philippines news$/);
  await tap('#edit');await tap('[aria-label="Edit · National · Philstar"]');
  await p.fill('#label','My paper');await tap('#apply');
  await tap('[aria-label="Hide · My paper"]');await tap('[aria-label="Remove · National · GMA"]');
  await tap('#edit');assert.deepEqual(await destinations(),[cebu[0]]);
  await city('Manila');assert.deepEqual(await destinations(),philippine);
  await home();await open('weather');await tap('#manage');
  const edited=JSON.parse(await p.inputValue('#backup'));
  assert.deepEqual(edited.news['1717512'],[{label:'My paper',url:philippine[0],hidden:true}]);
  await tap('#cancelCities');await home();await open('news');await city('Cebu City');
  await tap('#edit');await tap('#reset');await tap('#edit');assert.deepEqual(await destinations(),cebu);
  await home();await open('weather');await tap('#manage');await load(edited);
  await p.locator('#importNote').filter({hasText:'replaces'}).waitFor();
  await tap('#saveCities');await home();await open('news');await city('Cebu City');
  assert.deepEqual(await destinations(),[cebu[0]]);
  await world();await p.waitForSelector('#links img');await tap('#edit');await tap('button[aria-label="Remove · Paired"]');
  await home();await open('weather');await tap('#manage');await load(backup);
  await p.waitForFunction(()=>document.querySelector('#importNote').textContent.includes('replaces'));
  await tap('#saveCities');await home();await enter();assert.match(await p.textContent('#links'),/Paired/);
  await p.context().setOffline(true);await p.waitForFunction(()=>document.querySelector('#network').textContent.includes('Offline'));
  await tap('#links a');await home();await p.context().setOffline(false);
  const key=await p.evaluate(()=>Object.keys(localStorage).find(k=>k.endsWith('.directory')));
  await p.evaluate(k=>localStorage.setItem(k,'{'),key);await enter();
  assert(await p.isDisabled('#edit'));assert.equal(await p.evaluate(k=>localStorage.getItem(k),key),'{');
  await p.addInitScript(()=>Object.defineProperty(window,'localStorage',{get(){throw Error('storage denied');}}));
  await p.reload();await world();assert(await p.isDisabled('#edit'));assert.equal(await p.locator('#links a').count(),2);
  assert.deepEqual(bad,[]);
  console.log('PASS',engine,'News from Home, Settings, links, local picture, no network, v1/v2 restore, invalid data, Jakarta and offline return');
 }finally{await b.close();}
}
server.listen(0,'127.0.0.1',async()=>{
 try{for(const engine of ['chromium','webkit'])await run(engine,'http://127.0.0.1:'+server.address().port+'/');}
 finally{server.close();}
});
