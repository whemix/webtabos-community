// The only inputs are the three original palettes and fixed shapes below.
// No SVG files or arbitrary markup are accepted from content.
const skies = [
  ['#f3b588','#fff1bd','#bd756c','#743c52','#316673','#163f51'],
  ['#8dc5c8','#ffe1ab','#639f93','#2e6a65','#247487','#103c48'],
  ['#4f527c','#ffdeb4','#826b91','#403864','#404f79','#242945']
];
const names=['morning','lagoon','evening'];
function draw(i){
  const [sky,sun,far,near,water,ink]=skies[i];
  const x=[264,680,496][i], y=[210,120,162][i];
  const shore=[
    'M0 302V129L147 220 210 258 294 268 356 302Z M960 302V180L810 238 764 280 652 302Z',
    'M0 302V85Q132 90 192 208T375 302Z M960 302V78Q870 126 828 204T756 302Z',
    'M0 302V164L120 257 313 302Z M960 302V100L849 246 683 302Z'
  ][i];
  const gleams=Array.from({length:13},(_,j)=>{
    const width=26+((j*37)%95);
    return '<path d="M'+(x-width/2+(j%3-1)*18)+' '+(317+j*14)+'h'+width+'" stroke="'+sun+'" stroke-width="5" opacity=".62"/>';
  }).join('');
  return `<svg xmlns="http://www.w3.org/2000/svg" width="960" height="540" viewBox="0 0 960 540">
<path fill="${sky}" d="M0 0h960v540H0z"/><circle cx="${x}" cy="${y}" r="77" fill="${sun}"/>
<path fill="${far}" d="M0 304V211L123 132 205 225 299 257 413 207 518 273 642 253 792 161 960 244V304Z"/>
<path fill="${near}" d="${shore}"/><path fill="${water}" d="M0 302h960v238H0z"/>
${gleams}
<g transform="translate(${[637,362,229][i]} 358)"><path fill="${sun}" d="M0 -104V0H-66Z M7 -73V0H46Z"/><path fill="${ink}" d="M-82 6H64L42 24H-54Z"/></g>
<path stroke="${ink}" fill="none" stroke-width="6" d="M360 92q20 -7 32 11q9 -17 28 -16 M429 68q12 -7 22 6q7 -12 22 -11"/>
<path fill="${ink}" d="M0 540V380Q120 422 179 465L382 524 502 540Z M960 540V402L871 430 770 499 584 540Z"/>
</svg>\n`;
}
module.exports=()=>names.map((name,i)=>['scenes/'+name+'.svg',draw(i)]);
