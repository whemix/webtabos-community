const fs = require('node:fs');
const data = require('../platform/content');
const prompts = [
  ['Borrow a colour','Find the quietest colour in the room. Give it a name you have never heard before.','What object would look surprising in that colour?'],
  ['A tiny horizon','Look for a horizontal line. Imagine the view if that line were the edge of an ocean.','Which way would the wind be blowing?'],
  ['Two shadows','Choose two shadows. Follow their edges until you find the softest part.','Imagine drawing one without lifting your pencil.'],
  ['Small museum','Choose an ordinary object as an exhibit in a museum of daily life.','Invent a six-word label for it.'],
  ['A slow minute','Watch one thing that moves slowly. Notice what changes while everything else feels still.','Which detail did you miss at first?'],
  ['A different scale','Find a pattern on fabric or paper. Imagine it as a city seen from the air.','Where would you put a park?'],
  ['Three circles','Look for three circles of different sizes. Put them in order from near to far.','Which would make the best window?'],
  ['A postcard home','Think of a favourite place and pick one detail small enough to fit in a pocket.','Write a postcard in your head using just that detail.'],
  ['Between the leaves','Look at the gaps between objects rather than the objects themselves.','Can you spot a triangle in the empty space?'],
  ['Light collector','Find a reflection. Follow the light back to where you think it began.','How many colours can you see in it?'],
  ['A new purpose','Pick something with a handle. Imagine it redesigned for a creature the size of your thumb.','How would the creature carry it?'],
  ['Lines that wander','Follow the longest curved edge you can see with your eyes.','What would the curve look like upside down?'],
  ['A word in season','Choose a word that fits the light outside. Say it once, slowly.','Can you think of another word with the same rhythm?'],
  ['An imaginary garden','Choose three textures around you. Give each one a place in a garden.','Which texture belongs beside the water?']
];
function generate(first) {
  const cards = Array.from({length:14},(_,i)=>{
    if(first+i>=data.number('2027-01-05'))return data.local(first+i);
    const [title,prompt,extra]=prompts[(first+i)%prompts.length];
    return {date:data.date(first+i),title,prompt,extra};
  });
  const raw=JSON.stringify({schemaVersion:1,zone:'UTC+8',issued:data.date(first),expires:data.date(first+14),
    credit:'WebTabOS studio',rights:'Original synthetic sample',cards})+'\n';
  data.parse(raw,first);
  return raw;
}
function next(ms) {return (data.day(ms-300000)+1)*86400000-28800000+300000;}
function stage(now=Date.now()) {
  const today=data.day(now), name='sample-candidate.json';
  const raw=generate(today);
  if(fs.existsSync(name)){
    const stat=fs.lstatSync(name);
    if(!stat.isFile() || stat.size>data.limit)throw Error('Review existing candidate');
    const existing=fs.readFileSync(name,'utf8');
    const prior=data.parse(existing,today);
    if(existing===raw)return false;
    if(prior.issued===data.date(today))throw Error('Conflicting candidate');
  }
  const tmp=name+'.'+process.pid;
  fs.writeFileSync(tmp,raw,{flag:'wx'});
  try { fs.renameSync(tmp,name); } finally { fs.rmSync(tmp,{force:true}); }
  console.log('Ready for local review',data.date(today),name);
}
// A local restart after the daily cutoff stages only today's sample.
function resume(now=Date.now()) {
  if(data.day(now)===data.day(now-300000))stage(now);
}
function schedule() {
  const wait=next(Date.now())-Date.now();
  setTimeout(()=>{
    try { stage(); } catch(e) { console.error('Sample generation failed',e.message); }
    schedule();
  },Math.max(wait,1));
}
if(require.main===module) {
  if(process.argv[2]==='--schedule'){resume();schedule();}
  else if(process.argv.length===2)stage();
  else throw Error('Expected no arguments or --schedule');
}
module.exports={generate,next,stage,resume};
