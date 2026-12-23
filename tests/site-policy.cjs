// Exercise CSP with inert fixtures only. Every request is fulfilled or blocked locally.
const assert=require('node:assert/strict'),fs=require('node:fs'),pw=require('playwright');
const origin='https://project.invalid',beacon='https://static.cloudflareinsights.com/beacon.min.js';
async function run(engine){
 const browser=await pw[engine].launch(engine==='chromium'&&process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{});
 try{
  for(const [root,hosted] of [['site',false],[process.argv[2],true]]){
   const page=await browser.newPage(),seen=[];
   const policy=fs.readFileSync(root+'/_headers','utf8').split('\n')[1].split(': ')[1];
   const expected="default-src 'none'; script-src 'self'"+(hosted?' '+beacon+' '+beacon+'/':'')+"; style-src 'self'; img-src 'self'; connect-src '"+(hosted?'self':'none')+"'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'";
   assert.equal(policy,expected);
   await page.route('**/*',async r=>{
    const url=r.request().url(),path=new URL(url).pathname;
    if(url===origin+'/')return r.fulfill({contentType:'text/html',headers:{'Content-Security-Policy':policy},body:fs.readFileSync(root+'/index.html','utf8')});
    if(url.startsWith(origin+'/')&&['/theme.js','/site.css','/sun.svg','/morning.svg','/evening.svg'].includes(path))return r.fulfill({path:root+path});
    seen.push(url);return r.fulfill({contentType:'text/javascript',body:'/* inert fixture */'});
   });
   await page.goto(origin+'/');
   assert(await page.locator('#theme').isVisible());
   const results=await page.evaluate(async base=>{
    const load=src=>new Promise(resolve=>{const el=document.createElement('script');el.onload=()=>resolve(true);el.onerror=()=>resolve(false);el.src=src;document.head.appendChild(el)});
    const send=url=>fetch(url,{method:'POST',credentials:'omit'}).then(()=>true,()=>false);
    return Promise.all([load(base),load(base+'/vtest'),load(base+'.extra'),load('https://other.invalid/file.js'),send('/cdn-cgi/rum'),send('https://other.invalid/rum')]);
   },beacon);
   assert.deepEqual(results,[hosted,hosted,false,false,hosted,false]);
   assert.deepEqual(seen.sort(),hosted?[beacon,beacon+'/vtest',origin+'/cdn-cgi/rum'].sort():[]);
   console.log('PASS',engine,hosted?'hosted':'portable',results);
   await page.close();
  }
 }finally{await browser.close();}
}
(async()=>{for(const engine of ['chromium','webkit'])await run(engine)})().catch(e=>{console.error(e);process.exitCode=1});
