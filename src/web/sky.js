'use strict';
// Solar elevation, using NOAA's General Solar Position Calculations.
// https://gml.noaa.gov/grad/solcalc/solareqns.PDF
const DEG=Math.PI/180;
const clamp=(v,lo=0,hi=1)=>Math.min(hi,Math.max(lo,v));
const smooth=(a,b,x)=>{const u=clamp((x-a)/(b-a));return u*u*(3-2*u)};
function solarPosition(date,coords){
 if(!coords||coords.length!==2){
   const h=date.getHours()+date.getMinutes()/60;
   return {elevation:37*Math.cos((h-12)*Math.PI/12),morning:h<12};
 }
 const y=date.getUTCFullYear(),start=Date.UTC(y,0,1),len=Date.UTC(y+1,0,1)-start;
 const g=2*Math.PI*(date.getTime()-start-43200000)/len;
 const {sin,cos,asin}=Math;
 const eq=229.18*(.000075+.001868*cos(g)-.032077*sin(g)-.014615*cos(2*g)-.040849*sin(2*g));
 const decl=.006918-.399912*cos(g)+.070257*sin(g)-.006758*cos(2*g)+.000907*sin(2*g)-.002697*cos(3*g)+.00148*sin(3*g);
 const mins=date.getUTCHours()*60+date.getUTCMinutes()+date.getUTCSeconds()/60;
 const hour=((mins+eq+4*coords[1]+1440)%1440)/4-180;
 const lat=coords[0]*DEG;
 return {elevation:asin(clamp(sin(lat)*sin(decl)+cos(lat)*cos(decl)*cos(hour*DEG),-1,1))/DEG,morning:hour<0}
}
const skyModes=['Dawn','Day','Sunset','Night'];
const skyPresets={Dawn:[1,true],Day:[38,false],Sunset:[1,false],Night:[-25,false]};
let skyOverride='',skyUntil=0,cityClock={coords:[],name:''};
const palettes={
 night:['101333','141941','1d2454','252e65','323777','403e83','534986','71538c','996192','c97999','4d467a','60528b','333765','3e4274','232848','2c2d59','b4d7ff','474271','3d3769','302e5d'],
 blue:['262655','31326f','484484','655198','8e5c9e','b06ca5','d47b9d','ee949c','ffac99','ffc59e','915784','aa6391','5c457b','654983','363366','473966','ffd394','ab75a5','a06d9d','8b669e'],
 dawn:['6387bf','7a9acb','97a9d8','c7b1da','efb2c5','ffc1b6','ffd1ad','ffe2b6','ffebb1','fff3bb','be91ac','dda0ad','9083aa','a485aa','675d8d','7b719c','ffdaab','ffe3d4','ffdddd','efa9bd'],
 sunset:['8783bd','9a8ec9','aea0d8','ce9ad2','ec9eb5','ffaf9e','ffc296','ffd693','ffe7aa','ffe9b3','d98d9f','ed9c9b','ac7596','c27d95','655a86','81688f','ffd29a','ffd3c4','ffc6c0','f49da7'],
 day:['498fd6','56a3e6','6db5ec','82c4ee','99d3f3','b5e3f7','c6eeff','d4f1f7','e1faf9','e9fbfc','89b8cf','9fc3d6','6d95be','729fc7','566891','6077a0','e1faff','fffdf3','ffffff','dcefff']
};
function mix(a,b,x){
 let c='#';for(const k of [0,2,4])c+=Math.round((1-x)*parseInt(a.slice(k,k+2),16)+x*parseInt(b.slice(k,k+2),16)).toString(16).padStart(2,'0');
 return c
}
function lightFor(date,coords,mode=''){
 const sun=solarPosition(date,coords);
 const [e,morning]=skyPresets[mode]||[sun.elevation,sun.morning];
 const amber=morning?'dawn':'sunset';
 const [first,second,progress]=e<-5?['night','blue',smooth(-10,-5,e)]:e<1?['blue',amber,smooth(-5,1,e)]:[amber,'day',smooth(1,14,e)];
 return {e,morning,night:1-smooth(-9,2,e),day:smooth(1,14,e),
   label:e<-5?'Night':e<8?(morning?'Dawn':'Sunset'):'Day',
   palette:palettes[first].map((c,k)=>mix(c,palettes[second][k],progress))}
}
let light;
function peekSky(){
 const current=skyOverride||light.label;
 skyOverride=skyModes[(skyModes.indexOf(current)+1)%skyModes.length];
 skyUntil=Date.now()+30000;
 $('skyReset').hidden=false;
 $('skyReset').textContent=skyOverride+' preview';
 state.redraw=true;frame()
}
function restoreSky(){
 skyOverride='';skyUntil=0;$('skyReset').hidden=true;state.redraw=true;frame()
}
for(const id of ['skyLeft','skyRight'])$(id).onclick=peekSky;
$('skyReset').onclick=restoreSky;
function drawSky(){
 const {palette:p,e,night:n,day,morning}=light;
 // The seed stays fixed so the same roofs and towers are visible all day.
 const previous=seed;seed=1277;
 for(let i=8;i<86;i++)r(0,i,W,1,p[Math.min(9,Math.floor(i/7))]);
 if(n>0){
   ctx.save();ctx.globalAlpha=n*(1-weather.cloud);
   for(let j=0;j<90;j++){
     let x=65+rnd(590),y=18+rnd(28);
     r(x,y,1,1,j%2?'#fffbd9':'#a6cbff');
     if(j%13===0){r(x-1,y,3,1,'#abc8fa');r(x,y-1,1,3,'#ecfbff')}
   }
   ctx.restore()
 }
 if(e>-5){
   // A western sunset, an eastern sunrise. At midday the sun passes overhead.
   const x=morning?192:513,y=46-Math.round(19*smooth(0,22,e))+Math.round(11*smooth(1,-5,e));
   ctx.save();ctx.globalAlpha=smooth(-5,0,e)*(1-smooth(.2,.8,weather.cloud));
   oval(x,y,17,17,day>.6?'#fffbc652':'#ffdf925c');oval(x,y,13,13,day>.6?'#fffdda':'#fff4bc');
   ctx.restore()
 }
 if(n>0){
   ctx.save();ctx.globalAlpha=n*(1-smooth(.2,.83,weather.cloud));
   const x=191,y=30;
   oval(x,y,15,15,'#91bdff18');oval(x,y,12,12,'#bedcff22');
   for(let yy=-9;yy<=9;yy++)for(let xx=-9;xx<=9;xx++){
    if(xx*xx+yy*yy<=81&&(xx-4)**2+(yy+3)**2>70)r(x+xx,y+yy,1,1,yy>5?'#ffda90':'#fff6ca')
   }
   ctx.restore()
 }
 seed=previous
}
function cityBuildings(){
 const {palette:p,night:n,day}=light,previous=seed;
 seed=847;
 for(let i=0;i<3;i++)for(let x=0;x<W;){
   const w=7+rnd(18),y=34+i*11+rnd(22);
   const c=p[10+2*i+rnd(2)];
   r(x,y,w,85-y,c);r(x+1,y,2,87-y,p[16]+'4f');
   if(rnd(2))r(x+3,y-3,5,3,c);
   if(!rnd(5))r(x+5,y-9,1,8,c);
   for(let j=x+3;j<x+w-1;j+=4)for(let k=y+3;k<80;k+=5){
     const roll=rnd(100);
     if(roll<30+n*27)r(j,k,2,2,day>.35?'#d8f6ff99':n>.25?(roll%4?'#ffda86':'#92dfff'):'#ffe294')
   }
   x+=w+1
 }
 for(const x of [140,536]){
    r(x,22,2,42,p[12]);r(x-2,32,6,31,p[12]);r(x-4,37,10,28,p[13]);r(x-6,43,14,27,p[12]);
    r(x,20,2,2,n>.4?'#ff8786':'#ffe89a');
    for(let i=45;i<70;i+=4){r(x-4,i,3,2,n>.3?'#ffe59c':p[16]);r(x+1,i,3,2,n>.3?'#90bce3':p[16])}
 }
 seed=previous
}
function indoorLighting(){
 const n=Math.max(light.night,weather.shade*.65);
 if(n<.001)return;
 ctx.save();ctx.globalAlpha=n;
 r(0,0,W,H,'#15134580');
 // Each room has an independent pool of light.
 for(const [x,y,radius,h,c] of [[149,172,166,110,'#ffae46'],[608,169,152,90,'#80e3f7'],[136,377,182,117,'#f5ad48'],[599,369,174,111,'#62a1dd'],[386,245,104,235,'#827389']]){
   const g=ctx.createRadialGradient(0,0,0,0,0,1);
   g.addColorStop(0,c+'38');g.addColorStop(1,c+'00');
   ctx.save();ctx.translate(x,y);ctx.scale(radius,h);ctx.fillStyle=g;ctx.fillRect(-1,-1,2,2);ctx.restore()
 }
 for(const x of [159,282,487]){
   oval(x,26,17,7,'#ffd98e26');oval(x,26,12,4,'#ffcd6d45');
   r(x-7,25,15,2,'#ffcd71');r(x-5,27,11,1,'#fffada');
 }
 for(const [x,y] of [[106,124],[225,124],[44,286],[205,285]]){
   for(let k=1;k<=5;k++)oval(x,y,6*k,6*k,'#ffb44d0d')
 }
 ctx.restore()
}
function nightDesk(d,a){
 const lamps=Math.max(light.night,weather.shade*.45);if(lamps<.001)return;
 layer(d.x,d.y,()=>{
  ctx.globalAlpha=lamps;ctx.globalCompositeOperation='source-atop';
  r(-43,0,86,66,a?'#2018511a':'#2320524f');
  if(a){
   oval(3*facing(d),45,17,15,providerColor(a.vendor)+'25')
  }
 })
}
function sparkle(t){
 if(light.night<.08||weather.cloud>.72)return;
 ctx.save();ctx.globalAlpha=light.night;
 for(const [i,[x,y]] of [[127,30],[168,23],[206,31],[258,26],[463,29],[505,24],[544,31],[578,23]].entries()){
   const k=(t+i*11)%42;r(x,y,1,1,k<28?'#a1beff':'#fff4be');
   if(k<4){r(x-1,y,3,1,ivory);r(x,y-1,1,3,ivory)}
 }
 for(const x of [140,536])if(t%21<5)r(x,20,2,2,'#ffdad2');
 ctx.restore()
}
