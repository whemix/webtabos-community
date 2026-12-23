const assert=require('node:assert/strict');
const D=require('../dist/daily');
const app=id=>require('../dist/apps/'+id+'/app');
const clock=app('clock'), cove=app('letter-cove'), sudoku=app('mini-sudoku'), trail=app('word-trail');
const midnight=Date.UTC(2028,1,29,16);
assert.equal(D.date(D.day(midnight-1)),'2028-02-29');
assert.equal(D.date(D.day(midnight)),'2028-03-01');
assert.equal(D.date(D.day(Date.UTC(2026,11,31,16))),'2027-01-01');
assert.equal(clock.format(new Date(2026,0,1,0,3),true),'12:03 AM');
assert.equal(clock.format(new Date(2026,0,1,12,5),true),'12:05 PM');
assert.equal(clock.format(new Date(2026,0,1,23,59),false),'23:59');
assert.deepEqual(clock.calendar(new Date(2024,1,29)),{offset:3,days:29});
assert.equal(clock.calendar(new Date(2100,1,1)).days,28);
assert.equal(new Set(cove.bank.map(pair=>pair[0])).size,cove.bank.length);
for(const [answer,clue] of cove.bank) {
  assert.match(answer,/^[A-Z]{5}$/);assert(clue.length>8 && !clue.toUpperCase().includes(answer));
}
assert.deepEqual(cove.score('APPLE','PAPAL'),[1,3]);
assert.deepEqual(cove.score('SHELL','LLLLL'),[2,0]);
assert.deepEqual(cove.score('SHELL','SHLEL'),[3,2]);
assert(!cove.valid(cove.make(0),['SHELL','SHELL']));
assert(!cove.valid(cove.make(0),['XXXXX']));
assert(!cove.valid(cove.make(0),['SHELL','HELLS']));
assert(!sudoku.valid(sudoku.make(0),Array(36).fill(0)));
assert(!sudoku.valid(sudoku.make(0),Array(36).fill(7)));
assert(sudoku.conflict([1,1],0));
assert(sudoku.conflict([1,0,0,0,0,0,0,1],0));
assert(!sudoku.conflict([1,0,0,0,0,0,0,0,0,1],0));
assert(!trail.valid(trail.make(0),[[0,37]]));
assert.deepEqual(trail.line(0,15),[]);
assert.deepEqual(trail.line(5,6),[]);
// Independent backtracking oracle. Stop at the second solution.
function solutions(input){
  const board=input.slice(), result=[];
  function visit() {
    if(result.length>=2)return;
    let best,cell;
    for(let i=0;i<36;i++) if(!board[i]){
      const row=Math.floor(i/6), col=i%6, used=new Set();
      for(let j=0;j<6;j++){
        used.add(board[row*6+j]);used.add(board[col+j*6]);
        used.add(board[(row-row%2+Math.floor(j/3))*6+col-col%3+j%3]);
      }
      const choices=[1,2,3,4,5,6].filter(v=>!used.has(v));
      if(!choices.length)return;
      if(!best||choices.length<best.length){best=choices;cell=i;}
    }
    if(!best) {result.push(board.slice());return;}
    for(const v of best){board[cell]=v;visit();board[cell]=0;}
  }
  visit();return result;
}
function verifyBoard(p){
  assert.equal(p.clues.length,36);
  assert.equal(p.answer.length,36);
  assert(sudoku.valid(p,p.answer));
  assert(p.answer.every((v,i)=>v && !sudoku.conflict(p.answer,i)));
  assert.deepEqual(solutions(p.clues),[p.answer]);
}
function pairs(p){
  const found=[];
  for(let i=0;i<36;i++)for(let j=i+1;j<36;j++){
    const k=trail.match(p,trail.line(i,j));
    if(k>=0)found[k]=[i,j];
  }
  return found;
}
const unique=new Set();
for(let n=20000;n<20366;n++){
  const a=cove.make(n), b=sudoku.make(n), t=trail.make(n);
  assert.deepEqual(a,cove.make(n));assert.deepEqual(b,sudoku.make(n));assert.deepEqual(t,trail.make(n));
  assert.notEqual(a.answer,cove.make(n+1).answer);
  assert.equal(a.rack.length,7);assert(cove.valid(a,[a.answer]));
  if(!unique.has(b.clues.join(''))){verifyBoard(b);unique.add(b.clues.join(''));}
  assert.notDeepEqual(b.clues,sudoku.make(n+1).clues);
  assert.equal(new Set(t.words).size,3);
  assert(t.letters.every(c=>/^[A-Z]$/.test(c)));
  const moves=pairs(t);
  for(let i=0;i<3;i++){
    assert.match(t.words[i],/^[A-Z]{4}$/);
    assert(moves[i]);assert.equal(trail.match(t,trail.line(...moves[i].slice().reverse())),i);
  }
  assert(trail.valid(t,moves));assert(!trail.valid(t,[moves[0],moves[0]]));
}
assert.equal(unique.size,36);
console.log('PASS DAY-01 CLK-01 COVE-01 SUD-01 TRAIL-01 366 dates, 36 unique-solution Sudoku variants, malformed saves and duplicates');
