'use strict';
function doorLocal(d,fn){
 ctx.save();ctx.scale(.5,.5);ctx.translate(0,-22);
 if(d.right){ctx.translate(1536,0);ctx.scale(-1,1)}
 fn();ctx.restore()
}
const trimShadow='#312333';
function wallStrip(x,y,w,h){
 r(x,y,w,h,trimShadow);r(x+2,y+2,w-4,h-4,'#a57860');
 r(x+3,y+2,w-7,h-6,'#ffe0bb');r(x+4,y+3,w-9,3,'#fff5df');
 r(x+4,y+3,4,h-7,'#fff5df');r(x+w-4,y+2,2,h-5,'#c89e84')
}
function wallBeam(x,y,w){
 r(x,y,w,16,trimShadow);r(x,y+2,w,12,'#ba8564');r(x,y+2,w,9,'#ffe1bc');
 r(x,y+3,w,4,'#fff6dc');r(x,y+12,w,1,'#e4b692')
}
function wallPanel(x,y,w,h,right,top){
 const col=right?(top?['#414f54','#6a837f','#8a9e8e','#58716b']:['#162137','#263753','#384b6b','#23304b']):(top?['#693326','#ac5740','#c96e4a','#974a33']:['#8e4e32','#c08052','#df9e65','#be774c']);
 const [dark,mid,high,lo]=col;
 r(x,y,w,h,mid);r(x,y,3,h,dark);r(x+3,y,w-3,4,lo);
 for(let j=x+6;j<x+w-5;j+=24){r(j,y,2,h,lo);r(j+2,y,1,h,high)}
 r(x,y+h-10,w,10,dark);r(x,y+h-9,w,5,lo);r(x,y+h-9,w,2,high);
}
function roomFloor(art,d,x0,y0,x1,y1){
 // Carry the boards or tile to the square edge of the room.
 for(let x=x0;x<x1;x++){
   const pitch=d.upper?(d.right?34:22):36;
   const source=d.upper?590:578;
   let from=source-pitch+(x-source+pitch*20)%pitch;
   if(d.upper&&!d.right)from=574+(x-574)%14;
   if(!d.upper&&!d.right){
     ctx.drawImage(art,from,736,1,44,x,670,1,53);
     if(y1>723)ctx.drawImage(art,from,723,1,Math.min(y1,846)-723,x,723,1,Math.min(y1,846)-723);
     if(y1>846)ctx.drawImage(art,245+(x%61),738,1,84,x,846,1,100);
   }else{
     ctx.drawImage(art,d.right?1535-from:from,y0,1,y1-y0,x,y0,1,y1-y0)
   }
 }
}
function drawDoorways(art){
 // Extend the hall tiles only as far as the two original planters.
 for(const d of doorways)doorLocal(d,()=>{
   const upper=d.upper;
   const top=upper?226:540,end=upper?540:946;
   const back=upper?420:(d.right?686:670);
   const start=upper?590:582;
   for(let x=start;x<705;x++){
     const off=x<632?154:77,from=d.right?1535-x-off:x+off;
     ctx.drawImage(art,from,top,1,Math.min(840,end)-top,x,top,1,Math.min(840,end)-top);
     if(!upper)ctx.drawImage(art,from,686,1,106,x,840,1,106)
   }
   const jamb=panelX-10;
   const wallX=upper&&d.right?600:start;
   wallPanel(wallX,top+13,jamb-wallX,back-top-13,d.right,upper);
   if(upper&&d.right){
     ctx.save();ctx.translate(1536,0);ctx.scale(-1,1);
     ctx.drawImage(art,936,274,10,106,936,274,10,106);
     ctx.drawImage(art,946,380,10,40,936,380,10,40);
     ctx.restore();
     wallPanel(start,top+13,10,36,true,true)
   }
   roomFloor(art,d,start,back,panelX,end);
   wallStrip(jamb,top,20,back-top);
   const low=upper?523:801;
   wallStrip(jamb,low,20,end-low+2);
   wallBeam(start,top,jamb-start+20);
   if(!upper){
     // Centre the two entrance plants clear of the wider marble runner.
     for(let x=704;x<744;x++){
       const col=d.right?1535-x:x;
       ctx.drawImage(art,col,686,1,106,x,840,1,106)
     }
     if(!d.right){
       const endX=626;
       ctx.drawImage(art,410,847,214,99,410,847,endX-410,99)
     }
     wallBeam(582,946,119);
   }
 })
}
// The two materials share the opening and track. Each leaf translates
// at its full length behind a fixed clip so the texture moves with it.
function glassPanel(h){
 const rim='#192d40';
 box(-17,0,34,h,'#568194',rim,2);
 r(-14,1,3,h-3,'#b1dae1');r(12,1,2,h-3,'#8bbcc6');
 r(-12,0,24,h-5,'#1d4b5a');
 r(-10,1,20,h-7,'#4395aa');r(-8,1,15,h-9,'#65b9c9');
 r(-7,1,4,h-9,'#8ad6da');r(6,0,3,h-9,'#529eaf');
 // Two hairline reflections on a frosted blue-green pane.
 for(let x=-10;x<10;x++){
   const y=8+Math.floor((10-x)*.65);
   r(x,y,1,5,'#c8fcf3');r(x,y+5,1,2,'#9be5ed');r(x,y+10,1,2,'#ddffff')
 }
 r(-10,h-17,20,6,'#a5e1df');r(-10,h-17,20,1,'#e1fff6');
 r(-10,h-10,20,2,'#2d6c83');
 r(-14,h-7,28,5,'#2b495e');r(-14,h-6,28,1,'#c2e6e5');
 r(-5,h-5,10,2,'#8cc6d5');r(-14,2,1,h-8,'#eeffff')
}
function oakPanel(h){
 const dark='#47202a';
 box(-17,0,34,h,'#894425',dark,2);
 r(-15,1,3,h-4,'#e2a35a');r(10,1,3,h-5,'#c47139');
 r(-12,1,2,h-5,'#b56631');r(14,1,1,h-4,'#74351f');
 // Bevelled frame with a bookmatched inset and a brass finger pull.
 box(-11,2,22,h-15,'#edac61','#71331e',2);
 box(-9,4,18,h-20,'#c57438','#9b4e27',1);
 r(-8,5,4,h-23,'#d78945');r(4,6,3,h-24,'#ae5727');
 for(const [x,y,n,c] of [[-7,8,11,'#eb9f50'],[-3,9,16,'#a7592b'],[-1,23,9,'#a7592b'],[2,12,16,'#e69a53'],[5,19,12,'#9f4e27']]){
   r(x,y,1,Math.min(n,h-19-y),c)
 }
 r(-10,h-14,20,1,'#f6b25e');r(-14,h-4,28,2,'#5e2a1b');
 box(-9,h-12,18,8,'#b27032','#51251c');
 r(-7,h-11,14,2,'#ffe393');r(-5,h-9,10,2,'#51221d');r(-5,h-7,10,1,'#ffc864');
}
function sensor(wood,amount){
 const dark=wood?'#3e2130':'#182338';
 const active=amount>.05;
 const led=active?'#97ffc1':wood?'#ffcd70':'#a2f4ff';
 const c=wood?['#75402e','#b86a3c','#e2a160','#532738']:['#394660','#728498','#bfdae0','#203344'];
 round(-20,-31,40,36,dark,3);
 box(-18,-29,36,32,c[0],c[2],2);
 r(-16,-26,32,3,c[1]);r(-17,-2,34,4,c[3]);
 for(const x of [-14,12]){r(x,-23,2,17,c[1]);r(x,-25,2,2,c[2]);r(x,-7,2,2,c[2])}
 box(-9,-24,18,17,c[3],dark,1);
 for(let i=0;i<5;i++){
   const y=active?-14-i:-18+i;
   r(-6+i,y,3,2,led);r(3-i,y,3,2,led)
 }
 r(-13,-3,26,2,led);
}
function panelShift(d,opening){return Math.round(d.span*clamp(opening))}
function slidingPair(d,opening){
 const {y0,y1,span,wood}=d;
 const shift=panelShift(d,opening);
 // The floor is visible through the opening, with two fine guide rails.
 r(-13,y0,26,2*span,'#15132655');r(-10,y0,2,2*span,wood?'#dda466':'#a7cdd5');
 r(8,y0,2,2*span,wood?'#9a6950':'#748699');r(-12,y0,1,2*span,'#272237');
 for(const dir of [1,-1])layer(0,dir>0?y0:y1,()=>{
   ctx.scale(1,dir);
   clip(-22,0,44,span,()=>layer(0,-shift,()=>wood?oakPanel(span):glassPanel(span)));
   sensor(wood,opening)
 })
}
function drawJoinery(d,opening){
 doorLocal(d,()=>{
   layer(panelX,0,()=>slidingPair(d,opening));
   const dim=Math.max(light.night,weather.shade*.65);
   if(dim<.01)return;
   ctx.save();ctx.globalCompositeOperation='source-atop';ctx.globalAlpha=.32*dim;
   r(panelX-22,d.y0-33,44,d.y1-d.y0+66,'#17164a');ctx.restore();
   const c=opening>.05?'#89ffb7':d.wood?'#ffc565':'#8de6ff';
   ctx.globalAlpha=dim;
   for(const at of [d.y0-2,d.y1+2]){
     for(let i=3;i>0;i--)oval(panelX,at,12+4*i,i*4,c+'12');
     r(panelX-13,at-1,26,2,c)
   }
 })
}

// The sensor is centered on the walking lane, not the artwork's edge.
// A 36px clear radius covers the half-track (10), a walker's outstretched
// hand and report (22), plus a stride. The corners taper before the cat bed.
function openingAt(d,bodies){
 let widest=0;
 for(const p of bodies){
   if(!p||['nap','seated','watch','settle'].includes(p.phase))continue;
   const dx=Math.abs(p.x-d.gate.x),dy=Math.abs(p.y-d.gate.y);
   const range=Math.max(dx,dy*1.55,dx+dy-12);
   if(range<=36)return 1;
   if(range<60)widest=Math.max(widest,1-smooth(36,60,range))
 }
 return widest
}
function drawMovingDoors(walkers,chairs,cat){
 const bodies=[...walkers,cat,...chairs.filter(p=>p&&p.phase!=='seated')];
 if(cat.greeting){
   const {x,y,cx,cy}=patPose(cat.greeting);
   bodies.push({x,y},{x:cx,y:cy})
 }
 for(const d of doorways)drawJoinery(d,openingAt(d,bodies))
}
