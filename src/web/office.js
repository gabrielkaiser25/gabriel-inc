'use strict';
const $=id=>document.getElementById(id);
// Gabriel Inc. All scenery and sprites are drawn in integer pixel coordinates.
const W=768,H=492, ink='#302940',night='#201f38',ivory='#fff1ce',mint='#86f2bb',gold='#ffd276';
const departments=[
 ['Design','#c6a2ff','pen','UI styling and frontend development'],
 ['Code','#89c7ff','code','Implementation, bug fixes and refactoring'],
 ['Testing','#8de5cf','test','Unit tests and verification'],
 ['Data','#80d7ef','db','Databases, schema changes and migrations'],
 ['Research','#f1a8da','scope','Architecture, research and complex problems'],
 ['Docs','#ffe498','doc','Documentation, worklogs and roadmaps'],
 ['APIs','#b5de90','plug','API connections and data imports'],
 ['Finance','#ffc18c','chart','Valuation, tax, cost basis and reconciliation'],
 ['Security','#ff9d9c','lock','Security and credential handling'],
 ['Ops','#a5baff','ops','Deployment, backups and recovery']
];
const locations=[
 [134,150,1,'Creative studio'],[518,150,1,'Engineering lab'],
 [603,150,-1,'Engineering lab'],[528,307,1,'Operations center'],
 [237,307,-1,'Research & finance'],[230,150,1,'Creative studio'],
 [692,150,-1,'Engineering lab'],[127,307,1,'Research & finance'],
 [615,307,1,'Operations center'],[702,307,-1,'Operations center']
];
const desks=departments.map(([title,color,icon,desc],i)=>{
 const [x,y,side,room]=locations[i];return {x,y,side,room,title,color,icon,desc,i}
});
const glyphs={
 '.':'00000000000606',
 A:'0e11111f111111',B:'1e11111e11111e',C:'0f10101010100f',D:'1e11111111111e',E:'1f10101e10101f',F:'1f10101e101010',G:'0f10101711110f',H:'1111111f111111',I:'1f04040404041f',J:'0702020212120c',K:'11121418141211',L:'1010101010101f',M:'111b1515111111',N:'11191515131111',O:'0e11111111110e',P:'1e11111e101010',Q:'0e11111115120d',R:'1e11111e141211',S:'0f10100e01011e',T:'1f040404040404',U:'1111111111110e',V:'11111111110a04',W:'11111115151b11',X:'11110a040a1111',Y:'11110a04040404',Z:'1f01020408101f',
 '0':'0e11131519110e','1':'040c040404040e','2':'0e11010204081f','3':'1e01010e01011e','4':'02060a121f0202','5':'1f10101e01011e','6':'0e10101e11110e','7':'1f010204080808','8':'0e11110e11110e','9':'0e11110f01010e','!':'04040404040004'
};
let ctx,seed=423;
function rnd(n){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return Math.floor(seed/4294967296*n)}
function pick(a){return a[rnd(a.length)]}
const r=(x,y,w,h,c)=>{ctx.fillStyle=c;ctx.fillRect(Math.round(x),Math.round(y),Math.round(w),Math.round(h))};
function layer(x,y,fn){ctx.save();ctx.translate(Math.round(x),Math.round(y));fn();ctx.restore()}
function clip(x,y,w,h,fn){ctx.save();ctx.beginPath();ctx.rect(x,y,w,h);ctx.clip();fn();ctx.restore()}
function box(x,y,w,h,c,b=ink,d=1){r(x,y,w,h,b);r(x+d,y+d,w-d*2,h-d*2,c)}
function round(x,y,w,h,c,d=2){r(x+d,y,w-2*d,h,c);r(x,y+d,w,h-2*d,c)}
function oval(x,y,rx,ry,c){for(let i=-ry;i<=ry;i++){const a=Math.round(rx*Math.sqrt(1-i*i/(ry*ry)));r(x-a,y+i,a*2+1,1,c)}}
function line(x,y,a,b,c,size=1){const n=Math.max(Math.abs(x-a),Math.abs(y-b),1);for(let i=0;i<=n;i++)r(x+(a-x)*i/n,y+(b-y)*i/n,size,size,c)}
function word(x,y,s,c,z=1){for(const k of s.toUpperCase()){const g=glyphs[k];if(g)for(let i=0;i<7;i++){const bits=parseInt(g.slice(i*2,i*2+2),16);for(let j=0;j<5;j++)if(bits&(16>>j))r(x+j*z,y+i*z,z,z,c)}x+=6*z}}
function sprite(x,y,pattern,palette){pattern.forEach((s,i)=>[...s].forEach((p,j)=>{if(palette[p])r(x+j,y+i,1,1,palette[p])}))}
const symbols={
 pen:['......##.','.....####','....#.##.','...###...','..###....','.###.....','.#.......','##.......'],
 code:['.....#...','..#..#.#.','.#..#...#','#...#...#','.#..#..#.','..##..#..','...#.....'],
 test:['..#####..','...#.#...','...#.#...','..#...#..','..#####..','.#######.','.#.#####.','#########'],
 db:['..#####..','.#######.','.#.....#.','.#######.','.#.....#.','.#######.','.#.....#.','..#####..'],
 scope:['..####...','.#....#..','#......#.','#......#.','.#....#..','..####...','......##.','.......##'],
 doc:['.#####...','.#...##..','.#...###.','.#.....#.','.#.###.#.','.#.....#.','.#.###.#.','.#######.'],
 plug:['..#...#..','..#...#..','#########','.#######.','.#######.','..#####..','....#....','....#....'],
 chart:['.......##','.......##','....##.##','....##.##','....##.##','.##.##.##','.##.##.##','#########'],
 lock:['...###...','..#...#..','..#...#..','.#######.','.###.###.','.###.###.','.#######.','.#######.'],
 ops:['..#####..','.###.###.','###...###','##..#..##','##..#..##','###...###','.###.###.','..#####..']
};
function plant(x,y,s=1,pot='#dc8164',kind=0){
 layer(x,y,()=>{
 ctx.scale(s,s);
 const greens=kind?['#204950','#397468','#579971','#9bc67b','#d5e693']:['#24474b','#326255','#4b9061','#84b968','#c5dc7a'];
 for(let i=0;i<9;i++){
   const dx=[-11,11,-7,7,-4,4,0,-10,9][i],dy=[-14,-16,-21,-23,-17,-19,-26,-10,-11][i];
   line(0,-6,dx,dy,greens[0]);line(0,-7,dx,dy+1,greens[2]);
   const face=dx<0?-1:1;
   let a=i%3===0?0:1; if(i>6)a=0;
   for(let j=0;j<7;j++){
     let w=[2,4,6,6,5,4,2][j],lx=dx-Math.floor(w/2)-face*Math.floor(j/3);
     r(lx,dy+j,w,1,greens[a]);r(lx+1,dy+j,Math.max(1,w-2),1,greens[a+1]);if(j<5)r(lx+1,dy+j,Math.ceil(w/2),1,greens[a+2]);
   }
   r(dx-1,dy,2,1,greens[4])
 }
 box(-6,-7,12,8,pot);box(-7,-8,14,3,pot);r(-5,-7,9,1,ivory);r(-4,-5,2,4,'#ffb187');r(3,-5,2,5,'#8e4c57');r(-5,0,10,1,ink)
 })
}
function books(x,y,n){
 for(let j=0;j<n;j++){
 let w=3+rnd(4),h=8+rnd(8);const c=pick(['#f8ae68','#ce6767','#58a499','#9d83aa','#5283a2','#f4e1b4']);
 box(x,y-h,w,h,c,'#643e53');r(x+1,y-h+2,w-2,1,ivory);if(w>4)r(x+1,y-3,w-2,1,'#743e50');x+=w
 }
}
const months=['JAN','FEB','MAR','APR','MAY','JUN','JUL','AUG','SEP','OCT','NOV','DEC'];
function wallDate(now){return {month:months[now.getMonth()],day:String(now.getDate())}}
function calendarPage(now){
 const {month,day}=wallDate(now);
 layer(300,24,()=>{
   // A tear-off calendar with a folded lower corner and brass rings.
   r(2,3,35,39,'#763e4677');box(0,0,35,39,'#f3c796','#533042',2);
   r(2,2,31,13,'#c24c49');r(2,2,31,2,'#ee7c57');r(2,15,31,21,'#fff5d5');
   r(2,36,31,1,'#e1ac79');r(2,17,31,1,'#ffdea4');
   for(const x of [6,25]){
     box(x,-2,4,7,gold,ink);r(x+1,-1,1,3,ivory)
   }
   word(9,6,month,'#fff8df');
   word(day.length===1?12:6,20,day,'#573448',2);
   for(let j=0;j<4;j++)r(32-j,32+j,j+1,1,'#eac291')
 })
}
function cup(x,y,c){box(x,y-6,7,7,c);box(x+6,y-5,3,4,c);r(x+1,y-5,5,1,'#7f4244');r(x+1,y-4,1,3,ivory)}
function catBasket(x,y){
 layer(x,y,()=>{
   oval(0,0,21,5,'#7e4957a8');oval(0,-2,20,5,'#814252');oval(0,-3,19,4,'#c9615e');oval(0,-4,17,3,'#f69972');
 })
}
function sleepingCat(x,y,t){
 layer(x,y,()=>{
   const off=t%36<17?1:0;
   oval(1,-8,12,6+off,ink);oval(1,-8,11,5+off,'#ed924b');
   for(let k=0;k<3;k++)r(-1+k*4,-13-off,2,3,'#a45439')
   round(-14,-13,13,11,ink);r(-13,-16,3,5,ink);r(-5,-16,3,5,ink);r(-12,-14,2,4,'#ffb96a');r(-5,-14,2,3,'#ffcd81');r(-13,-11,11,7,'#ffb664');r(-10,-7,5,4,'#ffedbe');r(-12,-8,3,1,ink);r(-6,-8,3,1,ink);r(-8,-7,1,1,ink);
   r(0,-6,15,4,ink);r(1,-6,13,3,'#d96f3a');r(-2,-6,5,3,ivory);
   if(t%64<48)word(-18,-24-Math.floor((t%64)/8),'Z','#fff2c2')
 })
}
const windows=[{x:112,w:203,post:216},{x:452,w:146,post:555}];
function wall(now){
 const art=$('rooms');
 if(!art.complete||!art.naturalWidth)return;
 // High-resolution art and a deeper gallery floor for the cross-office aisle.
 ctx.drawImage(art,0,54,1536,162,0,0,W,81);
 // Clear a spot on the awards wall and shift the books under the medals.
 // Use the same wood panels as the gallery so they share its lighting.
 ctx.drawImage(art,702,70,88,94,38,8,44,47);
 ctx.drawImage(art,162,164,54,46,51,55,27,23);
 ctx.drawImage(art,103,166,59,42,78,56,29.5,21);
 ctx.drawImage(art,0,216,1536,9,0,81,W,21);
 ctx.drawImage(art,0,226,1536,780,0,102,W,390);
 // The gallery is a safe passage behind all four room entrances.
 for(let x=14;x<754;x+=32)r(x,84,1,16,'#29222f32');
 r(10,92,748,1,'#ad9fa32d');
 for(const w of windows){
   ctx.clearRect(w.x,16,w.w,52);
   r(w.post-2,16,5,52,'#41283a');r(w.post,16,2,52,'#b7714c');r(w.post+1,16,1,52,'#ffcd85')
 }
 for(const x of [159,282,487]){
   r(x-1,9,2,12,ink);box(x-3,17,6,5,'#786050');
   oval(x,23,7,5,'#343045');r(x-10,23,21,3,ink);r(x-8,25,17,2,gold);r(x-5,27,11,1,ivory)
 }
 plant(123,70,1,'#b25f46');plant(584,70,1,'#c07852',1);books(261,69,4);
 // The date and the clock are always driven by local time.
 layer(28,-3,()=>calendarPage(now));
 oval(384,40,19,19,'#713c4c');oval(384,38,19,19,ink);oval(384,38,17,17,'#fac384');oval(384,38,15,15,ivory);
 for(let j=0;j<12;j++){const a=j*Math.PI/6;r(384+Math.sin(a)*13,38+Math.cos(a)*13,j%3?1:2,j%3?1:2,ink)}
 drawDoorways(art);
 for(const [x,y,s] of [[354,457,1.08],[414,457,1.08],[342,285,.96],[426,285,.96]]){
   oval(x,y+1,11,3,'#2019296b');plant(x,y,s,'#bd794a')
 }
 loungeFurniture(art);
 layer(400,388,()=>{ctx.scale(.8,1);catBasket(0,0)});
 // Keep the windows transparent for the live skyline.
 ctx.save();ctx.globalCompositeOperation='source-atop';indoorLighting();ctx.restore()
 executivePortrait()
}
function dynamic(t,now){
 const hour=now.getHours(),min=now.getMinutes();
 for(const [a,len] of [[min*Math.PI/30,12],[(hour+min/60)*Math.PI/6,8]]){
   line(384,38,Math.round(384+Math.sin(a)*len),Math.round(38-Math.cos(a)*len),ink,2)
 }
 r(383,37,3,3,'#db574d');
 for(const [x,width] of [[116,193],[459,126]])if(light.night<.5&&!weather.wet&&!weather.snow&&!weather.fog)clip(x,22,width,41,()=>{
   for(let j=0;j<3;j++){
     let bx=x+((Math.floor(t/3)+j*9)%241)-29,by=26+Math.round(2*Math.cos(t/30))+[4,0,6][j], k=(t+j)%8<4?1:-1;
     r(bx,by,2,1,'#744a62');r(bx-1,by-k,1,1,'#744a62');r(bx+2,by-k,1,1,'#744a62')
   }
 });
 sparkle(t);
 for(let j=0;j<3;j++){const k=(t+j*6)%20;r(152+Math.floor(Math.sin(k*.5+j)),314-k*.56,2,2,'#fff8d688')}
 // Tiny server status lights, printer activity and a pulse across the wall map.
 for(let j=0;j<10;j++)for(let q=0;q<3;q++){
   r(689+26*q,283+5*j,1,1,(t+q*7+j)%21<5?mint:'#799494')
 }
 for(const [x,y] of [[536,310],[574,301],[604,296],[622,309]]){
    const c=(Math.floor(t/4)+x)%9;
    if(c<4)oval(x,y,3-c,3-c,'#ffdb7b55')
 }
 if(t%28<9)r(496,171,3,1,mint);
}
function surface(h=H,scale=2){
 const el=document.createElement('canvas');el.width=W*scale;el.height=h*scale;
 const c=el.getContext('2d');c.imageSmoothingEnabled=false;c.scale(scale,scale);
 return el
}
function makeOffice(canvas){
 ctx=canvas.getContext('2d',{alpha:false});ctx.imageSmoothingEnabled=false;ctx.scale(2,2);
 const sky=surface(86,1),city=surface(86,1);
 const target=ctx,base=surface(),vacant=surface(),workstations=surface();
 let cacheKey='';
 function updateRoom(now){
   const key=[Math.floor(now.getTime()/60000),now.getTimezoneOffset(),skyOverride,cityClock.zone,weatherKey].join('/');
   if(cacheKey===key)return;cacheKey=key;
   light=weatherLight(lightFor(now,cityClock.coords,skyOverride),weather);
   ctx=sky.getContext('2d');ctx.clearRect(0,0,W,86);drawSky();
   ctx=city.getContext('2d');ctx.clearRect(0,0,W,86);cityBuildings();
   ctx=base.getContext('2d');ctx.clearRect(0,0,W,H);seed=306;wall(now);ctx=target;
 }
 ctx=vacant.getContext('2d');for(const d of desks)workstation(d,null,0,false);ctx=target;
 const floorLayer=workstations.getContext('2d');
 return (t,slots,focus)=>{
  const now=new Date();updateWeather();updateRoom(now);
  ctx=target;ctx.drawImage(sky,0,0);beyondGlass(t,city);ctx.drawImage(base,0,0,W,H);
  dynamic(t,now);interiorWeather(t);layer(29,-3,()=>{temperatureLight();temperatureDisplay()});
  const guests=drawCooler(t,now);
  ctx=floorLayer;ctx.clearRect(0,0,W,H);
  const {chairs,walkers}=traffic.positions();
  if(guests.length)walkers.push(...guests);
  walkers.sort((a,b)=>a.y-b.y);
  drawMovingDoors(walkers,chairs,kitty);
  for(const d of desks){
   const person=chairs[d.i],task=slots[d.i];
   if(task){
     const label=person?.receiving>=receivedAt?'Got it!':caption(task,d);
     if(buttons[d.i].v.textContent!==label)buttons[d.i].v.textContent=label
   }
   if(person||task||focus===d.i)workstation(d,task,t,focus===d.i,person);
   else ctx.drawImage(vacant,(d.x-43)*2,d.y*2,86*2,90*2,d.x-43,d.y,86,90);
   nightDesk(d,person?.dir===1?person.a:null);
   const inTransit=!!task&&(person?.phase!=='seated'||person.a.id!==task.id);
   buttons[d.i].b.classList.toggle('onWay',inTransit)
  }
  for(const d of loungeSeats){
   const person=chairs[d.i];
   if(person)loungePerson(d,person,t,focus===d.i);
   loungeButtons.get(d.i).classList.toggle('onWay',person?.phase!=='seated'||person.a.id!==slots[d.i]?.id)
  }
  ctx=target;ctx.drawImage(workstations,0,0,W,H);
  const catInFront=!kitty.greeting&&walkers.some(p=>Math.abs(p.x-kitty.x)<38&&p.y<=kitty.y+3&&p.y>kitty.y-24);
  if(!kitty.greeting&&!catInFront)wanderingCat(kitty);
  petTarget();drawWalkers(walkers,t,kitty,catInFront);
 }
}
