'use strict';
// Lounge positions are measured at the feet. Their indices follow the ten
// workstations, so the traffic controller can use a single set of routes.
const loungeSeats=[
 ['Sofa left',105,455,1,'study'],
 ['Window west',184,87,1,'window'],
 ['Ops table left',529,451,1,'table'],
 ['Sofa right',150,455,-1,'study'],
 ['Window east',469,87,1,'window'],
 ['Ops table right',643,451,-1,'table'],
 ['Reading chair',34,449,1,'study'],
 ['Window center',232,87,-1,'window']
].map(([title,x,y,side,zone],n)=>({
 title,x,y,side,zone,i:desks.length+n,lounge:true,
 room:{window:'Window gallery',study:'Research & finance',table:'Operations center'}[zone],
 color:{window:'#99e8d3',study:'#ffca94',table:'#a8c7ff'}[zone]
}));
const stations=[...desks,...loungeSeats];
const isSubagent=a=>!!a&&(!!a.parentId||a.source==='Claude subagent'||a.source==='Codex subagent');
function seatName(i){
 return i<0?'Off floor':stations[i].lounge?stations[i].title:'Desk '+String(i+1).padStart(2,'0')+' · '+stations[i].title
}
// Extra characters use the regular walking, greeting and seated sprites.
for(const [tone,hair,shirt,style,accessory] of [
 [1,1,2,'bun','bow'],[2,0,5,'sweep','glasses'],[0,6,1,'bob','headset'],
 [3,7,0,'curl','glasses'],[0,3,7,'pony','clip'],[1,2,4,'part','headset'],
 [3,9,6,'long','clip'],[2,4,9,'sweep','headset']
])cast.push([tone,cast[hair][1],cast[shirt][2],style,accessory]);

function studyInterior(art){
 // Restore the wall, floor trim and planks separately, at the plate's
 // native resolution. The upper bookshelf continues down to the skirting.
 ctx.save();ctx.scale(.5,.5);ctx.translate(0,-22);
 ctx.drawImage(art,398,600,40,17,392,620,191,40);
 ctx.drawImage(art,199,659,16,11,392,659,191,11);
 ctx.drawImage(art,392,736,191,44,392,670,191,53);
 ctx.drawImage(art,440,565,123,54,440,615,123,54);
 r(443,667,119,3,'#562e2488');
 // Clear the old brown seating under the new reading nook.
 ctx.drawImage(art,234,790,72,65,23,790,72,65);
 ctx.drawImage(art,115,791,322,51,23,855,322,52);
 ctx.drawImage(art,115,791,322,38,23,907,322,39);
 ctx.restore();
 // Patterned wool rug. Keep the entire aisle in front of the desks clear.
 box(13,414,163,47,'#715041','#51383a');
 box(15,416,159,43,'#46617a','#deb068');
 box(18,419,153,37,'#374d6a','#9f8061');
 for(let i=20;i<172;i+=8)for(const y of [417,457]){
   r(i,y,4,1,'#e1b172');r(i+1,y-1,2,3,'#c6975f')
 }
 for(let x=22;x<170;x+=16)for(let y=426;y<453;y+=12){
   line(x-4,y,x,y-3,'#536880');line(x,y-3,x+4,y,'#536880');
   line(x-4,y,x,y+3,'#536880');line(x,y+3,x+4,y,'#536880');r(x-1,y,3,1,'#987b5c')
 }
 sofa(34,449,42,1);sofa(128,455,98,2);
 // Low occasional table between the two seats.
 oval(66,446,12,4,'#1c182f77');
 for(const x of [59,72])box(x,436,3,10,'#aa6547');
 oval(66,437,12,6,ink);oval(66,436,11,5,'#995334');oval(66,434,11,5,'#e6a862');
 oval(66,433,9,4,'#f5bf7c');cup(63,433,'#9bdbca')
}
function sofa(x,y,w,seats){
 layer(x-Math.floor(w/2),y,()=>{
   oval(w/2,0,w/2+1,4,'#18192c77');
   for(const a of [5,w-10])box(a,-5,5,7,'#8e5643');
   round(0,-33,w,31,night,4);round(2,-32,w-4,28,'#26446b',3);
   const width=(w-10)/seats;
   for(let j=0;j<seats;j++){
     const a=5+j*width;
     round(a,-31,width-1,18,'#152e53');
     round(a+1,-30,width-3,16,'#3b6390');
     r(a+3,-30,width-7,2,'#648ab0');r(a+2,-27,2,11,'#4d719a');
     for(const dx of [-5,5]){r(a+width/2+dx,-23,2,2,'#294a76');r(a+width/2+dx,-21,2,1,'#709abb')}
     round(a,-15,width-1,9,'#203c62',1);r(a+1,-14,width-3,6,'#4a76a1');
     r(a+1,-10,width-3,2,'#7294b1');r(a+1,-7,width-3,3,'#2c527c')
   }
   for(const a of [0,w-7]){
     round(a,-19,7,16,night);round(a+1,-18,5,14,'#335782',1);
     r(a+1,-17,5,3,'#6088ac');r(a+2,-18,3,1,'#91afc0')
   }
 })
}
function galleryBench(x,w){
 layer(x,86,()=>{
   oval(w/2,0,w/2+1,2,'#23172777');
   for(const a of [2,w-6])box(a,-7,4,9,'#a86645');
   box(0,-12,w,10,'#895333');r(1,-5,w-2,1,'#ebb271');
   const span=w>60?w/2:w;
   for(let j=0;j<w;j+=span){
     round(j,-16,span,11,ink,2);round(j+1,-15,span-2,9,'#28515d',1);
     round(j+2,-15,span-4,7,'#3f827d',1);r(j+4,-15,span-8,1,'#8dc6a5');
     r(j+3,-10,span-6,1,'#5ca38c');
     for(const dx of [-8,8]){r(j+span/2+dx,-13,2,2,'#326464');r(j+span/2+dx,-11,2,1,'#78b996')}
   }
   for(const a of [0,w-4]){box(a,-18,4,14,'#ae7146');r(a+1,-17,2,2,'#ffcb83')}
 })
}
function loungeFurniture(art){
 studyInterior(art);
 galleryBench(160,96);galleryBench(446,46);
 for(const d of loungeSeats.filter(s=>s.zone==='table'))layer(d.x,d.y,()=>{
   oval(0,0,17,4,'#14152a66');
   for(const x of [-10,8])box(x,-12,4,13,'#505779');
   round(-15,-35,31,31,night,4);round(-13,-33,27,26,'#404963',3);
   r(-10,-32,21,2,'#7683a1');r(-10,-28,21,12,'#313958');
   round(-16,-15,33,10,night);r(-14,-14,29,6,'#596484');r(-13,-14,27,1,'#9ba5bc');
   for(const x of [-16,12])box(x,-20,5,13,'#404662')
 })
}
function loungePerson(d,actor,t,focus){
 const {a,i,bend}=actor;
 const signal=providerColor(a.vendor),accent=a.status==='waiting'?gold:a.status==='quiet'?'#9c98b6':signal;
 const [tone,,shirt]=cast[i],skin=faces[tone][0],z=chibiInk;
 if(actor.phase==='step'){
   layer(actor.x,actor.y,()=>{const s=1-.20*actor.step;ctx.scale(s,s);pedestrian(actor,t)});
   return
 }
 const seated=bend*bend*(3-2*bend),working=a.status==='working'&&seated>.9,table=d.zone==='table';
 layer(d.x,d.y,()=>{
   ctx.scale(d.side*.8,.8);
   const lift=Math.round((1-seated)*7);
   // Knees and shoes stay below the laptop as the worker settles in.
   for(const side of [-1,1]){
     const x=side*7;
     round(x-5,-17,11,16,z);r(x-3,-15,7,11,'#424472');
     round(x-4,-6,12,7,z);r(x-2,-5,8,3,'#757ca1');r(x-2,-2,8,2,ivory)
   }
   layer(0,-lift,()=>{
     round(-14,-34,29,22,z,4);round(-12,-32,25,18,shirt[1],3);
     r(-9,-25,19,4,shirt[0]);
     layer(21,-68,()=>head(i,t,signal,a.status==='waiting',true));
     for(const side of [-1,1]){
       const tap=working&&(t+i+side)%5===0?2:0;
       round(side*12-5,-21,10,12,z);r(side*12-3,-19,6,8,shirt[1]);r(side*12-3,-18,5,2,shirt[0]);
       if(table&&side<0){
         layer(0,-tap,()=>{
           round(-14,-16,19,9,z,2);r(-12,-14,14,5,shirt[1]);r(-10,-11,11,2,shirt[2]);
           r(-2,-15,4,6,shirt[0]);round(2,-16,10,8,z);
           r(4,-15,6,5,skin);r(5,-11,5,2,faces[tone][1])
         });
         continue
       }
       const reach=table?15:side*9,y=(table?-20:-15)-tap;
       round(reach-4,y,10,7,z);r(reach-2,y+1,6,4,skin)
     }
     if(seated>.35){
       // The bright edge faces the worker, the provider badge faces the room.
       if(table){
         oval(30,-14,18,4,'#29193466');
         box(12,-17,29,5,'#555378');r(13,-16,26,1,'#b3b0bb');
         ctx.translate(23,-7)
       }
       round(-10,-11,32,5,z,1);r(-8,-10,28,2,'#a7afc7');
       round(-6,-24,27,17,z);r(-4,-22,23,13,'#444a69');
       r(-4,-22,23,2,accent);r(17,-20,2,10,'#606a8e');
       if(a.vendor==='Claude'){
         for(let j=0;j<8;j++){const f=j*Math.PI/4;line(6,-16,Math.round(6+4*Math.cos(f)),Math.round(-16+4*Math.sin(f)),accent,2)}
       }else{
         round(2,-19,10,8,accent,1);r(4,-17,6,4,z);r(5,-16,1,2,ivory);r(8,-16,1,2,ivory)
       }
       r(15,-9,2,1,focus||working&&t%8<6?mint:accent)
     }
   })
 })
}
