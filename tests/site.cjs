const assert=require('node:assert/strict'),fs=require('node:fs'),http=require('node:http'),pw=require('playwright');
require('acorn').parse(fs.readFileSync('site/theme.js','utf8'),{ecmaVersion:5});
const key='webtabos.site.theme.v1';
const server=http.createServer((req,res)=>{
 const name=req.url==='/'?'index.html':req.url.slice(1);
 if(!/^[a-z]+\.(html|css|js|svg|txt)$/.test(name)||!fs.existsSync('site/'+name))return res.writeHead(404).end();
 for(const line of fs.readFileSync('site/_headers','utf8').trim().split('\n').slice(1))res.setHeader(...line.trim().split(': '));
 res.setHeader('Content-Type',({txt:'text/plain',html:'text/html',css:'text/css',svg:'image/svg+xml',js:'text/javascript'})[name.split('.')[1]]+'; charset=utf-8');
 res.end(fs.readFileSync('site/'+name))
});
function audit(){
 function lum(s){const [r,g,b]=s.match(/[\d.]+/g).slice(0,3).map(v=>v/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4);return .2126*r+.7152*g+.0722*b}
 function ratio(a,b){a=lum(a);b=lum(b);return (Math.max(a,b)+.05)/(Math.min(a,b)+.05)}
 function bg(e){while(e&&getComputedStyle(e).backgroundColor==='rgba(0, 0, 0, 0)')e=e.parentElement;return getComputedStyle(e).backgroundColor}
 const fails=[];let min=100;
 for(const e of document.body.querySelectorAll('*')){
  if(!e.offsetWidth)continue;
  if(e.matches('button,a')){
   if(e.offsetWidth<44||e.offsetHeight<44)fails.push('target '+e.textContent);
   e.focus({preventScroll:true});
   const st=getComputedStyle(e);
   if(parseFloat(st.outlineWidth)<2||ratio(st.outlineColor,bg(e.parentElement))<3)fails.push('focus '+e.textContent);
   e.blur();
  }
  if([...e.childNodes].some(n=>n.nodeType===3&&n.textContent.trim())){
   const r=ratio(getComputedStyle(e).color,bg(e));min=Math.min(min,r);
   if(r<4.5)fails.push([e.textContent.slice(0,22),r]);
  }
 }
 const t=document.getElementById('theme'),dark=t.getAttribute('aria-pressed')==='true';
 const icons=[...t.querySelectorAll('svg')].filter(i=>i.getBoundingClientRect().width);
 if(icons.length!==1||!icons[0].classList.contains(dark?'sun':'moon')||t.textContent.trim()||t.getAttribute('aria-label')!=='Dark mode')fails.push('icon');
 if(ratio(getComputedStyle(t).borderTopColor,bg(t))<3||ratio(getComputedStyle(t).color,bg(t))<3)fails.push('switch');
 const foot=document.querySelector('footer'),box=foot.getBoundingClientRect();
 if(bg(foot)!==bg(document.body)||bg(document.documentElement)!==bg(document.body))fails.push('footer background');
 const links=[...foot.querySelectorAll('a')].map(a=>a.getBoundingClientRect());
 if(links.length!==3)fails.push('footer count');
 links.forEach((r,i)=>{
  if(r.left<0||r.right>innerWidth||r.bottom>box.bottom||r.top<box.top)fails.push('clipped footer');
  if(i&&r.top<links[i-1].bottom-1&&r.left-links[i-1].right<16)fails.push('footer spacing');
 });
 if(document.documentElement.scrollWidth>innerWidth)fails.push('width');
 if(document.querySelector('.brand').getBoundingClientRect().right>t.getBoundingClientRect().left)fails.push('overlap');
 return {min,fails};
}
async function run(engine,url){
 const b=await pw[engine].launch(engine==='chromium'&&process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{});
 try{
 const p=await b.newPage({hasTouch:true,colorScheme:'light'}),bad=[],seen=[];
 p.on('pageerror',e=>bad.push(e.message));p.on('response',r=>{if(!r.ok())bad.push(r.url())});
 await p.route('**/*',r=>{const u=r.request().url();seen.push(u);if(!u.startsWith(url)){bad.push(u);return r.abort()}return r.continue()});
 const btn=p.getByRole('button',{name:'Dark mode'});p.setDefaultTimeout(12000);
 async function mode(d){
  assert.equal(await btn.getAttribute('aria-pressed'),String(d));
  assert.equal(await p.getAttribute('html','data-theme'),d?'dark':'light');
 }
 await p.goto(url);await mode(false);
 await p.emulateMedia({colorScheme:'dark'});if(engine==='webkit')await p.reload();await p.waitForSelector('html[data-theme=dark]');await mode(true);
 assert.equal(await p.evaluate(()=>localStorage.length),0);
 await p.keyboard.press('Tab');assert.equal(await p.evaluate(()=>document.activeElement.className),'skip');
 await btn.focus();const n=seen.length;await p.keyboard.press('Space');await mode(false);await p.keyboard.press('Enter');await mode(true);
 await btn.tap();await mode(false);assert.equal(seen.length,n);
 await p.reload();await mode(false);await p.tap('nav a[href="guide.html"]');await p.waitForURL(url+'guide.html');await mode(false);
 assert.deepEqual(await p.evaluate(()=>Object.keys(localStorage)),[key]);
 let min=100,total=0;
 for(const width of [1440,1024,768,760,576,575,390,350,320]){
  await p.setViewportSize({width,height:width===1440?900:width===390?844:800});
  for(const file of ['','guide.html']){
   await p.goto(url+file);
   for(const d of [false,true]){
    if(await btn.getAttribute('aria-pressed')!==String(d))await btn.tap();
    await mode(d);await p.reload();await mode(d);
    await p.evaluate(()=>window.scrollTo(0,0));
    const result=await p.evaluate(audit);min=Math.min(min,result.min);
    if(result.fails.length)bad.push([width,file,d,result.fails.slice(0,3)]);
    if(process.env.SHOTS&&engine==='chromium'&&!file&&[390,1440].includes(width)){
      await p.mouse.move(0,0);await p.evaluate(()=>window.scrollTo(0,0));
      await p.screenshot({path:process.env.SHOTS+'/WebTabOS-site-'+(d?'dark':'light')+'-'+width+'.png',fullPage:true});
    }
    if([1440,390].includes(width)){
     const links=await p.locator('a').evaluateAll(a=>a.map(x=>x.href));
     for(const href of new Set(links)){
      if(!href.startsWith(url)){
       assert(['https://github.com/whemix/webtabos-community','https://demo.webtabos.com/'].includes(href));continue;
      }
      const response=await p.goto(href);if(response)assert.equal(response.status(),200);else assert.equal(p.url(),href);const hash=new URL(href).hash;
      if(hash)assert.equal(await p.locator(hash).count(),1);total++;
     }
     await p.goto(url+file);
    }
   }
  }
 }
 const legacy=await b.newPage({hasTouch:true});await legacy.addInitScript(()=>{Object.defineProperty(window,'matchMedia',{value:undefined});Object.defineProperty(window,'localStorage',{get(){throw Error('blocked')}})});
 await legacy.goto(url);await legacy.tap('#theme');assert.equal(await legacy.getAttribute('html','data-theme'),'dark');
 await legacy.reload();assert.equal(await legacy.getAttribute('html','data-theme'),'light');
 const off=await b.newPage({javaScriptEnabled:false});await off.goto(url);assert(!await off.isVisible('#theme'));assert(await off.isVisible('h1'));
 console.log(engine,b.version(),min,total,JSON.stringify(bad.slice(0,4)));assert.equal(bad.length,0);
 }finally{await b.close()}
}
server.listen(0,'127.0.0.1',async()=>{try{for(const e of ['chromium','webkit'])await run(e,'http://127.0.0.1:'+server.address().port+'/')}catch(e){console.error(e);process.exitCode=1}finally{server.close()}});
