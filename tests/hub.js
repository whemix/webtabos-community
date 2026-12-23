const assert=require('node:assert/strict'),pw=require('playwright');
const D=require('../dist/daily'),server=require('../scripts/serve');
const cove=require('../dist/apps/letter-cove/app'),sudoku=require('../dist/apps/mini-sudoku/app');
const start=Date.UTC(2026,11,22,1,32),n=D.day(start);
async function test(engine,url) {
  const browser=await pw[engine].launch(engine==='chromium'&&process.env.CHROMIUM_PATH?
    {executablePath:process.env.CHROMIUM_PATH}:{});
  try {
    const context=await browser.newContext({hasTouch:true,timezoneId:'Asia/Singapore'});
    const p=await context.newPage(),errors=[],outside=[];
    p.on('pageerror',e=>errors.push(e.message));
    p.on('request',r=>{if(!r.url().startsWith(url))outside.push(r.url());});
    p.setDefaultTimeout(6000);
    const wait=(selector,part)=>p.waitForFunction(([s,t])=>document.querySelector(s)?.textContent.includes(t),[selector,part]);
    const tap=(s,i)=>p.locator(s).nth(i).tap();
    async function fits(){
      const issues=await p.evaluate(()=>[...document.querySelectorAll('button,a')].filter(b=>b.offsetWidth&&
        (b.offsetWidth<44||b.offsetHeight<44||b.getBoundingClientRect().right>innerWidth)).map(b=>b.outerHTML));
      assert.deepEqual(issues,[]);assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
    }
    async function open(id){
      await p.tap('a.tile[href="apps/'+id+'/index.html"]');
      await p.waitForURL('**/apps/'+id+'/index.html');
      await p.waitForSelector('#day:not(:empty)');await fits();
    }
    async function home(){await p.tap('header a');await p.waitForSelector('.tile');}
    async function reset(){await p.tap('#reset');await p.tap('#restart');}
    async function guess(w){
      for(const letter of w){
        const i=await p.locator('#rack button').evaluateAll((bs,c)=>bs.findIndex(b=>!b.disabled&&b.textContent===c),letter);
        assert(i>=0);await tap('#rack button',i);
      }
      await p.tap('#submit');
    }
    await p.clock.setFixedTime(new Date(start));
    await p.goto(url);
    await wait('#release','2.0.0');
    for(const [width,height] of [[768,1024],[1024,768]]){
      await p.setViewportSize({width,height});await p.waitForSelector('.tile');await fits();
      await open('clock');await wait('#time','09:32');await p.tap('#format');await p.reload();
      await wait('#time','9:32 AM');await p.tap('#reset');await wait('#time','09:32');
      await p.clock.setFixedTime(new Date(Date.UTC(2026,11,31,16)));
      await wait('#month','January 2027');await wait('.today','1');await wait('#time','00:00');
      await p.clock.setFixedTime(new Date(start));await home();
      await open('letter-cove');await reset();
      await p.tap('#submit');await wait('#message','five letters');
      const puzzle=cove.make(n),wrong=puzzle.answer.slice(1)+puzzle.answer[0];
      await guess(wrong);await p.reload();await wait('#history',wrong);
      await p.tap('#reset');await p.tap('#cancel');await wait('#history',wrong);
      await context.setOffline(true);await guess(puzzle.answer);await wait('#message','Solved in 2');
      await context.setOffline(false);await home();await open('letter-cove');await wait('#message','Solved in 2');
      await p.clock.setFixedTime(new Date(Date.UTC(2026,11,22,16)));await wait('#day','2026-12-23');
      await wait('#message','new day');assert.equal(await p.locator('#history li').count(),0);
      await p.clock.setFixedTime(new Date(start));await wait('#message','Solved in 2');await home();
      await open('mini-sudoku');await reset();
      const board=sudoku.make(n),blank=board.clues.indexOf(0);
      const given=board.clues.findIndex((v,i)=>v&&Math.floor(i/6)===Math.floor(blank/6));
      assert(given>=0);assert(await p.locator('#board button').nth(given).isDisabled());
      await tap('#board button',blank);await tap('#numbers button',board.clues[given]-1);
      await wait('#message','Duplicate');await p.tap('#erase');await p.tap('#check');await wait('#message','Correct');
      for(let i=0;i<36;i++)if(!board.clues[i]){
        await tap('#board button',i);await tap('#numbers button',board.answer[i]-1);
        if(i===blank){await p.reload();assert.equal(await p.locator('#board button').nth(i).textContent(),String(board.answer[i]));}
      }
      await wait('#message','Solved!');await p.reload();await wait('#message','Solved!');await home();
      await open('word-trail');await reset();
      await tap('#board button',0);await tap('#board button',1);await wait('#message','No match');
      const letters=await p.locator('#board button').allTextContents();
      const words=await p.locator('#words li').allTextContents();
      for(const word of words){
        let pair;
        for(let a=0;a<36;a++)for(const d of [-7,-6,-5,-1,1,5,6,7]){
          const end=a+d*3;
          if(end<0||end>=36||Math.abs(a%6-end%6)>3)continue;
          if([0,1,2,3].map(k=>letters[a+k*d]).join('')===word)pair=[a,end];
        }
        assert(pair);await tap('#board button',pair[1]);await tap('#board button',pair[0]);
        await wait('#words',word+' · found');
        if(word===words[0]){await p.reload();await wait('#words',word+' · found');}
      }
      await wait('#message','All three');await home();
      console.log('PASS',engine,browser.version(),width,height,'Home, local midnight, UTC+8 rollover, all puzzles solved, offline, save/reset/resume');
    }
    const key='webtabos.community.v2.letter-cove.v1.'+D.mod(n,7);
    await p.evaluate(k=>localStorage.setItem(k,'bad'),key);
    await open('letter-cove');await wait('#storage','Temporary');await guess(cove.make(n).answer);
    assert.equal(await p.evaluate(k=>localStorage.getItem(k),key),'bad');
    await reset();assert.equal(await p.evaluate(k=>localStorage.getItem(k),key),null);
    await p.evaluate(()=>{Storage.prototype.setItem=()=>{throw Error('full')};});
    await guess(cove.make(n).answer);await wait('#storage','Temporary');await wait('#message','Solved');
    assert.deepEqual(errors,[]);assert.deepEqual(outside,[]);
    console.log('PASS',engine,'storage corruption, quota, same origin');
  } finally {await browser.close();}
}
server.listen(0,'127.0.0.1',async()=>{
  try{for(const engine of ['chromium','webkit'])await test(engine,'http://127.0.0.1:'+server.address().port+'/');}
  catch(e){console.error(e);process.exitCode=1;}
  finally{server.close();}
});
