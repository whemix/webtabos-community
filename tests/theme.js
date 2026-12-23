const assert=require('node:assert/strict'),pw=require('playwright');
const {apps}=require('../dist/registry.json'),server=require('../scripts/serve');
function audit(night){
  function luminance(color){
    const c=color.match(/[\d.]+/g).slice(0,3).map(n=>n/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4);
    return c[0]*.2126+c[1]*.7152+c[2]*.0722;
  }
  const problems=[];
  if(document.body.classList.contains('night')!==night ||
     (luminance(getComputedStyle(document.body).backgroundColor)<.2)!==night)problems.push('theme');
  if(document.documentElement.scrollWidth>innerWidth)problems.push('overflow');
  for(const el of document.querySelectorAll('main *')){
    if(!el.offsetWidth||getComputedStyle(el).visibility==='hidden')continue;
    if(el.matches('a,button,label')&&(el.offsetWidth<44||el.offsetHeight<44||
       !(el.textContent.trim()||el.getAttribute('aria-label'))))problems.push(el.outerHTML.slice(0,110));
    if(![...el.childNodes].some(n=>n.nodeType===3&&n.textContent.trim()))continue;
    let bg=el;
    while(bg&&getComputedStyle(bg).backgroundColor==='rgba(0, 0, 0, 0)')bg=bg.parentElement;
    const style=getComputedStyle(el);
    const a=luminance(style.webkitTextFillColor||style.color),b=luminance(getComputedStyle(bg).backgroundColor);
    const ratio=(Math.max(a,b)+.05)/(Math.min(a,b)+.05);
    if(ratio<4.5)problems.push([el.tagName,el.id,el.className,ratio]);
  }
  return problems.slice(0,5);
}
async function run(engine,url){
  const browser=await pw[engine].launch(engine==='chromium'&&process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{});
  try{
    const p=await browser.newPage({hasTouch:true,viewport:{width:768,height:1024}});
    p.setDefaultTimeout(8000);
    const errors=[];p.on('pageerror',e=>errors.push(e.message));
    await p.goto(url);
    for(const night of [true,false]){
      const verify=async()=>assert.deepEqual(await p.evaluate(audit,night),[]);
      await p.tap('#settings');await p.setChecked('#night',night);await verify();
      await p.tap('#done');await p.reload();await p.waitForSelector('.tile');await verify();
      for(const {id} of apps){
        await p.tap('a.tile[href*="/'+id+'/"]');await p.waitForURL('**/apps/'+id+'/index.html');
        await p.waitForLoadState('load');await verify();
        if(id==='sample-frame'){await p.tap('#frame');await verify();await p.tap('#frame');}
        if(id==='daily-card'){await p.tap('#more');await verify();}
        if(id==='letter-cove'){await p.locator('#rack button').first().tap();await verify();await p.tap('#undo');}
        if(id==='mini-sudoku'){await p.locator('.open').first().tap();await p.locator('#numbers button').first().tap();await verify();}
        if(id==='pocket-palette'){await p.tap('#next');await verify();}
        await p.setViewportSize({width:1024,height:768});await verify();
        if(id==='pocket-palette')assert.equal(await p.textContent('#swatch'),'Red clay');
        await p.reload();await verify();
        await p.setViewportSize({width:768,height:1024});
        await p.tap('a[href="../../index.html"]');await p.waitForSelector('.tile');await verify();
      }
      console.log('PASS',engine,night?'dark':'light','Settings, eight tiles, rotate, reload, Home, text contrast and targets');
    }
    assert.deepEqual(errors,[]);
  }finally{await browser.close();}
}
server.listen(0,'127.0.0.1',async()=>{
  try{for(const engine of ['chromium','webkit'])await run(engine,'http://127.0.0.1:'+server.address().port+'/');}
  catch(e){console.error(e);process.exitCode=1;}finally{server.close();}
});
