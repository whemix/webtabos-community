const assert=require('node:assert/strict'),pw=require('playwright'),server=require('../scripts/serve');
function inspect(){
  const face=document.querySelector('#clock-face,#welcome'),style=getComputedStyle(face);
  const problems=[];
  function luminance(s){
    const c=s.match(/[\d.]+/g).slice(0,3).map(v=>v/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4);
    return .2126*c[0]+.7152*c[1]+.0722*c[2];
  }
  function ratio(fg,bg){
    const a=luminance(fg),b=luminance(bg);
    return (Math.max(a,b)+.05)/(Math.min(a,b)+.05);
  }
  const detail=[style.backgroundColor],checks=[];
  for(const id of ['time','date']){
    const e=document.getElementById(id),s=getComputedStyle(e),range=document.createRange();
    range.selectNodeContents(e);
    const rect=range.getBoundingClientRect();
    if(Math.abs((rect.left+rect.right)/2-document.documentElement.clientWidth/2)>2)problems.push([id,rect.left,rect.right,innerWidth]);
    detail.push(s.color,s.fontSize,s.fontWeight);
    checks.push(ratio(s.color,style.backgroundColor));
  }
  if(face.id==='welcome'){
    const r=face.getBoundingClientRect();
    if(r.top<document.querySelector('#settings').getBoundingClientRect().bottom ||
       r.bottom>document.querySelector('#home').getBoundingClientRect().top)problems.push('overlap');
    if(ratio(getComputedStyle(face).outlineColor,getComputedStyle(document.body).backgroundColor)<3)problems.push('focus');
  }
  for(const button of document.querySelectorAll('#colours button')){
    const s=getComputedStyle(button);
    checks.push(ratio(s.color,s.backgroundColor));
    if(button.offsetHeight<44||button.offsetWidth<44||!button.textContent.trim())problems.push('target');
  }
  if(document.documentElement.scrollWidth>innerWidth)problems.push('overflow');
  return {detail,problems,min:Math.min(...checks),tone:face.getAttribute('data-tone')};
}
async function run(engine,url){
  const b=await pw[engine].launch(engine==='chromium'&&process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{});
  try{
    const ctx=await b.newContext({hasTouch:true,timezoneId:'Asia/Manila'});
    const p=await ctx.newPage(),errors=[],requests=[];
    p.setDefaultTimeout(9000);
    p.on('pageerror',e=>errors.push(e.message));p.on('request',r=>requests.push(r.url()));
    await p.clock.setFixedTime(new Date('2026-12-22T03:59:00Z'));
    await p.goto(url);await p.waitForSelector('.tile');
    const key='webtabos.community.v2.clock.colour.v1';
    let min=100;
    async function check(tone){
      const v=await p.evaluate(inspect);
      assert.deepEqual(v.problems,[]);assert.equal(v.tone,tone);
      min=Math.min(min,v.min);assert(v.min>=4.5);
      return v.detail;
    }
    const backgrounds=new Set();
    for(const dark of [false,true]){
      await p.tap('#settings');await p.setChecked('#night',dark);await p.tap('#done');
      for(const tone of ['ocean','sage','berry','auto']){
        await p.tap('#welcome');await p.waitForSelector('#colours');
        assert.equal(await p.textContent('h1'),'Calendar');
        if(await p.textContent('#format')==='Use 12 hours')await p.tap('#format');
        const button=p.locator('#colours [data-tone='+tone+']');
        const before=requests.length;
        if(dark)await button.press('Space');else await button.tap();
        assert.equal(requests.length,before);
        assert.equal(await button.getAttribute('aria-pressed'),'true');
        await p.reload();await p.waitForSelector('#colours');
        assert.equal(await button.getAttribute('aria-pressed'),'true');
        assert.equal(await p.locator('#colours [aria-pressed=true]').count(),1);
        const layouts=[[768,1024],[1024,768],[390,844],[320,568]],faces=[];
        for(const [width,height] of layouts){
          await p.setViewportSize({width,height});faces.push(await check(tone));
        }
        backgrounds.add(faces[0][0]);
        await ctx.setOffline(true);await p.tap('header a');await p.waitForSelector('.tile');
        assert.equal(await p.textContent('#time'),'11:59 AM');
        await ctx.setOffline(false);await p.reload();await p.waitForSelector('.tile');
        for(const [width,height] of layouts){
          await p.setViewportSize({width,height});await p.focus('#welcome');
          assert.deepEqual(await check(tone),faces.shift());
        }
      }
    }
    assert.equal(backgrounds.size,8);
    await p.evaluate(k=>localStorage.setItem(k,'invalid'),key);
    await p.reload();await p.waitForSelector('.tile');await check('auto');
    assert.equal(await p.evaluate(k=>localStorage.getItem(k),key),'invalid');
    await p.tap('#welcome');await p.waitForSelector('#colours');
    await p.evaluate(()=>{Storage.prototype.setItem=function(){throw Error('quota');};});
    await p.tap('[data-tone="sage"]');await p.waitForSelector('#colour-note:not(:empty)');
    assert.equal(await p.getAttribute('#clock-face','data-tone'),'sage');
    assert.deepEqual(errors,[]);
    console.log('PASS',engine,'8 palettes across 4 layouts, alignment, persistence, offline Home, invalid and quota fallback. Minimum contrast',min);
  }finally{await b.close();}
}
server.listen(0,'127.0.0.1',async()=>{
  try{for(const engine of ['chromium','webkit'])await run(engine,'http://127.0.0.1:'+server.address().port+'/');}
  catch(e){console.error(e);process.exitCode=1;}finally{server.close();}
});
