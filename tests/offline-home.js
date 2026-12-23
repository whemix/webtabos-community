const pw = require('playwright');
const assert = require('node:assert/strict');
const {apps,version} = require('../dist/registry.json');
const server = require('../scripts/serve');

async function test(engine, url) {
  const browser = await pw[engine].launch(engine === 'chromium' && process.env.CHROMIUM_PATH ?
    {executablePath:process.env.CHROMIUM_PATH} : {});
  try {
    const context = await browser.newContext({hasTouch:true});
    const page = await context.newPage(), errors = [], requests = [];
    page.setDefaultTimeout(6000);
    page.on('pageerror',e=>errors.push(e.message));
    page.on('request',r=>requests.push(r.url()));
    await page.goto(url);
    await page.waitForSelector('.tile');
    await page.tap('#settings');
    await page.check('#night');
    await page.tap('#done');
    for (const [width,height] of [[768,1024],[1024,768]]) {
      await page.setViewportSize({width,height});
      for (const {id,entry} of apps) {
        const file='apps/'+id+'/'+entry;
        const tile='a.tile[href="'+file+'"]';
        await page.tap(tile);
        await page.waitForURL(url+file);
        await page.waitForLoadState('load');
        const link='a[href="../../index.html"]';
        assert.equal(await page.locator(link).count(),1);
        const sudoku = id==='mini-sudoku';
        if(sudoku) {
          await page.locator('#board .open').first().tap();
          await page.locator('#numbers button').nth(width===768?2:3).tap();
        }
        const saves=()=>page.evaluate(()=>JSON.stringify(localStorage));
        const saved=await saves();
        await context.setOffline(true);
        const before=requests.length;
        await page.tap(link);
        await page.waitForSelector('.tile');
        assert.equal(await page.locator('.tile').count(),apps.length);
        assert.equal(await page.textContent('#release'),version);
        assert.equal(await page.getAttribute('body','class'),'night');
        assert.equal(await page.locator('#return-home').count(),0);
        assert.equal(await page.locator('main').count(),1);
        assert.equal(new URL(page.url()).pathname,'/index.html');
        assert.equal(await saves(),saved);
        await page.tap('#settings');await page.tap('#done');
        if(await page.evaluate(()=>navigator.onLine===false)){
          await page.tap(tile);
          assert.match(await page.textContent('#connection'),/Reconnect/);
        }
        assert.deepEqual(requests.slice(before),[]);
        await context.setOffline(false);
        await page.waitForFunction(()=>navigator.onLine!==false && !document.querySelector('#connection').textContent);
        await page.tap(tile);
        await page.waitForURL(url+file);
        await page.waitForLoadState('load');
        if(sudoku)assert.equal(await page.locator('#board .open').first().textContent(),width===768?'3':'4');
        await page.press(link,'Enter');
        await page.waitForSelector('.tile');
      }
      console.log('PASS HOME-04',engine,browser.version(),width,height,apps.length,'offline Home taps, zero requests, settings, reconnect, saved Sudoku, keyboard return');
    }
    assert.deepEqual(errors,[]);
  } finally { await browser.close(); }
}
server.listen(0,'127.0.0.1', async()=>{
  try {for(const name of ['chromium','webkit'])await test(name,'http://127.0.0.1:'+server.address().port+'/');}
  catch(e){console.error(e);process.exitCode=1;}
  finally{server.close();}
});
