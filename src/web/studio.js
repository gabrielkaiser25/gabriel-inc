'use strict';
// Angled screens sit on front-facing worktables with room-specific finishes.
// Two horizontal pixels per vertical pixel give the room its foreshortening.
function facing(d){return d.side}
function side(x,y,w,h,slope,c){
 for(let q=0;q<w;q+=2)r(x+q,y+slope*(q>>1),Math.min(w-q,2),h,c)
}
function topFace(x,y,width,depth,c){
 // Start at the left corner. The first edge recedes, the second approaches.
 const a=width/2,b=depth/2;
 for(let j=0;j<a+b;j++){
  const left=2*Math.abs(a-j-0.5);
  const right=width+depth-2*Math.abs(b-j-0.5);
  r(x+left-1,y-a+j,right-left+2,1,c)
 }
}
function solid(x,y,w,d,h,top,l,rgt){
 side(x,y,d,h,1,l);side(x+d,y+d/2,w,h,-1,rgt);
 topFace(x,y,w,d,top)
}
function monitor(d,a,t){
 const on=!!a,waiting=a?.status==='waiting',quiet=a?.status==='quiet';
 const signal=waiting?gold:quiet?'#b0a2be':providerColor(a?.vendor);
 // Back of monitor. Its face points toward the chair, with a bright edge on
 // the employee's side. The support foot and the keyboard share the same axes.
 topFace(5,62,24,10,'#82464688');
 solid(9,62,16,8,2,'#9090a2',ink,ink);topFace(11,62,14,6,'#5e607b');
 box(17,48,7,15,'#73748f');r(18,55,2,7,'#bfb5b0');
 if(on){
  oval(6,48,7,12,signal+'23');oval(0,51,10,6,signal+'2a');
  side(-1,39,26,2,-1,signal+'cc')
 }
 // Stepped pixel edges rather than shearing a flat screen sprite.
 side(2,38,30,24,-1,night);side(5,40,30,24,-1,night);
 side(3,38,28,1,-1,on?signal:'#d1c0b9');side(5,39,28,1,-1,'#aeb1bf');
 r(3,40,2,20,on?signal:'#625f79');r(5,40,1,21,'#484158');
 side(7,41,26,20,-1,'#49465f');side(7,41,26,2,-1,'#77768c');
 side(9,44,22,13,-1,'#56526a');
 side(7,60,26,1,-1,'#736d7f');
 for(let k=0;k<6;k++)side(10+k*3,44-Math.floor(k*1.5),2,1,-1,night);
 if(on){
   // Illuminated provider emblem on the casing.
   if(a.vendor==='Grok'||a.vendor==='Gemini')drawMark(a.vendor,signal);
   else if(a.vendor==='Claude'){
    for(let n=0;n<10;n++){
     const rad=n*Math.PI/5;line(20,46,20+Math.round(5*Math.cos(rad)),46+Math.round(4*Math.sin(rad)-2*Math.cos(rad)),signal)
    }
    r(19,45,3,3,signal)
   }else{
     side(14,46,12,8,-1,signal);side(15,47,10,5,-1,'#26314d');
     r(17,47,1,2,mint);r(22,45,1,2,mint);side(18,50,4,1,-1,mint);
     side(17,55,6,1,-1,signal);r(19,53,2,1,signal)
   }
   side(27,48,4,1,-1,(t+d.i)%10<6?signal:ivory);
   if(!waiting&&!quiet)r(3,41+(t+d.i)%17,2,3,ivory)
 }else{
   side(16,48,9,2,-1,'#82798e');side(28,48,3,1,-1,'#a49ba5')
 }
}
// Colors under a shared outline keep the little sprites legible at 1x.
const chibiInk='#221e38';
const faces=[
 ['#ffe2b7','#efaa78','#cf704f','#ff9781'],
 ['#ffdaaa','#e69964','#b8644a','#fa9072'],
 ['#d58a61','#a75546','#81413e','#f79776'],
 ['#f2b378','#ca7657','#9f5149','#fc8164']
];
const cast=[
 // complexions, four hair tones, shirt highlight/base/shadow and accessories
 [0,['#643048','#ad4a41','#e87b47','#ffc171'],['#e4caff','#b588f6','#7051ae'],'pony','headset'],
 [3,['#302445','#534074','#876fa0','#c7b1da'],['#bcf6fe','#50c6dd','#35669f'],'sweep','glasses'],
 [2,['#402337','#683741','#975251','#cc8063'],['#baf3ce','#56cda3','#368183'],'curl','clip'],
 [1,['#40275b','#70468c','#9966b1','#e7a8d7'],['#d8edff','#819bea','#5559b6'],'bob','headset'],
 [0,['#8f4645','#f38c36','#ffbd4f','#fff2a1'],['#fff2e4','#fb7e89','#c94465'],'long','glasses'],
 [3,['#422942','#784252','#bc655c','#f69877'],['#fff9cf','#ffcb63','#c47745'],'bun','bow'],
 [1,['#202344','#383b61','#656b96','#b5bbd5'],['#d9f7bc','#8fc26b','#447c58'],'sweep','headset'],
 [0,['#a6653c','#f9b743','#ffe676','#fff9d6'],['#ffdc9e','#fc925c','#b65246'],'part','glasses'],
 [2,['#292240','#4f3968','#805697','#c289bc'],['#ffc4c4','#ed6c89','#ac385b'],'long','headset'],
 [0,['#36405b','#466792','#6aadd2','#aff3f3'],['#e0e9ff','#8781e1','#514893'],'part','headset']
];
// Forelocks are asymmetric. The open side of the face always looks toward the screen.
const forelocks={
 sweep:['...DDDMMMMMMMHHM...','...DDDMMMMMMMDMMMD.','..DDDMMMMMDD..DMMD.','..DDMMMD....ss..DD.','..DDMMD..........D.','..DDMD............','...DD.............'],
 part:['...DMMHHMMMMMHHM...','...DMMMMMMMDMMHMM..','..DDMMMMMDD..DMMMD.','..DDMMMDD.....DMMM.','..DDMMD........DMD.','..DDMD..........DD.','...DD............D.'],
 curl:['...DMMHMDMMHMDDH...','..DMMHMDDMMDMMHHM..','.DDMMMDDMMMDMMMDMD.','.DMMDD..DD...DDMD..','..DMD..........D...','...D...............'],
 bob:['..DDMHHHHMMMMHHMM..','..DDMMMMMMMMMMMMMD.','..DMMMMMMMMMMMMMMD.','..DMMMMMMMMDMMMMMD.','..DDMDD.DD..D..DD..','..DDMD...........D.','..DDMD...........D.']
};
function head(i,t,signal,waiting,lookingDown=false){
 const [face,hair,shirt,style,acc]=cast[i], [skin,shade,deep,blush]=faces[face];
 const [dark,mid,hi,shine]=hair, z=chibiInk;
 const blink=(t+i*7)%46===3||(t+i*17)%97===18;
 ctx.save();ctx.translate(-42,14+((t+i*4)%18<8?1:0));ctx.scale(2,2);
 // Hair behind the shoulders, including ponytails and buns.
 if(style==='pony'){
   round(-1,5,8,11,z,2);round(0,6,6,9,dark);r(0,8,2,5,mid);r(-1,13,4,2,z);r(0,13,2,1,hi);
   round(0,3,6,6,z);r(1,4,4,4,mid);r(1,4,3,1,shine);r(3,5,2,3,shirt[1])
 }
 if(style==='long'||style==='bob'){
   const h=style==='long'?13:11;
   round(1,5,18,h,z,2);r(2,7,5,h-3,dark);r(3,7,2,h-4,mid);
   r(17,9,1,h-5,dark);r(2,9,1,3,hi)
 }
 if(style==='bun'){
   round(2,-2,8,7,z);round(3,-1,6,5,mid,1);r(4,-1,3,2,hi);r(3,2,6,1,shirt[0])
 }
 // A stepped silhouette with a highlighted crown and a shaded hairline.
 const rows=[[6,9],[4,13],[3,15],[2,17],[2,17],[1,19],[1,19],[1,19],[1,19],[1,19],[1,19],[2,18],[3,17],[4,15],[5,13],[7,10]];
 rows.forEach(([x,w],j)=>r(x,j,w,1,z));
 r(6,1,9,1,mid);r(4,2,13,1,mid);r(3,3,15,2,mid);r(2,5,17,5,dark);r(3,9,14,3,dark);
 r(4,3,3,4,hi);r(6,2,5,2,hi);r(8,1,4,1,hi);
 r(6,3,2,1,shine);r(4,4,1,2,shine);r(13,2,2,1,hi);
 r(2,6,2,4,mid);r(4,8,1,3,mid);r(2,8,1,1,hi);
 if(style==='curl'){
   for(const [x,y] of [[2,3],[5,1],[10,0],[14,2],[1,7]]){
     round(x-1,y,6,5,z,1);round(x,y+1,4,3,mid,1);r(x+1,y+1,2,1,hi)
   }
 }
 // Small ear, cheeks and a three-quarter face.
 r(5,6,13,8,shade);r(7,7,12,6,skin);r(7,12,11,2,skin);
 r(7,14,10,1,shade);r(4,10,3,3,deep);r(4,10,2,2,shade);r(5,10,1,1,skin);
 r(7,7,11,1,shade);r(18,9,1,3,'#fff6bb70');
 const fringe=forelocks[style]||forelocks[style==='long'?'part':'sweep'];
 sprite(0,3,fringe,{D:dark,M:mid,H:hi,s:shade});
 if(style==='bob'||style==='long'){r(3,9,2,5,mid);r(3,9,1,3,hi);r(5,7,1,3,dark)}
 if(style==='part'){r(9,1,4,1,shine);r(12,2,3,1,hi);r(5,5,3,1,shine);r(14,4,2,1,shine)}
 if(style==='sweep'){r(15,1,2,2,z);r(16,0,2,1,z);r(15,2,2,1,mid)}
 // Big white eye shapes and inky pupils on the screen-facing edge.
 ctx.save();if(lookingDown===true||lookingDown==='happy')ctx.translate(0,.5);
 for(const x of [8,15]){
   if(lookingDown==='happy'){
     r(x-1,10,1,1,z);r(x,9,2,1,z);r(x+2,10,1,1,z)
   }else if(blink){
     r(x,11,3,1,z);r(x-1,10,1,1,z)
   }else{
     if(acc==='glasses'){
       ctx.save();ctx.scale(.5,.5);
       r(x*2-1,16,7,8,'#fffced');r(x*2+2,17,3,7,z);r(x*2+2,17,1,1,ivory);
       ctx.restore()
     }else{
       r(x,8,3,4,'#fffdf2');r(x+1,8,2,4,z);r(x+1,11,1,1,'#514264');
       r(x+1,8,1,1,waiting?'#fffce7':'#625783')
     }
   }
 }
 ctx.restore();
 r(7,12,2,1,blush);r(17,12,1,1,blush);
 if(lookingDown==='happy'){r(11,12,4,1,deep);r(12,13,2,1,'#ed7069')}
 else if(lookingDown==='talk'){r(11,12,3,2,deep);r(12,13,2,1,'#f9857a')}
 else if(waiting){r(12,12,2,2,deep);r(12,13,2,1,'#ffb399')}
 else{r(12,13,2,1,deep);r(14,12,1,1,deep)}
 if(acc==='glasses'){
   for(const x of [7,14]){
    r(x,7,5,1,z);r(x,12,5,1,z);r(x-1,8,1,4,z);r(x+4,8,1,4,z);r(x,8,1,1,'#e6feff')
   }
   r(11,9,3,1,z);r(4,8,3,1,z);r(7,7,3,1,'#67506c');r(14,7,3,1,'#67506c')
 }
 if(acc==='headset'){
   // Slim crown band, round ear cup and a one-sided boom.
   r(7,0,6,1,z);r(6,1,3,1,z);r(5,2,2,1,z);r(4,3,2,2,z);r(3,5,2,4,z);
   r(6,2,1,1,signal);r(5,3,1,2,signal);r(4,5,1,3,signal);
   round(1,7,5,7,z,1);r(2,8,3,5,signal);r(2,9,2,3,'#48507a');r(4,9,1,2,ivory);
   r(4,13,2,1,z);r(5,14,4,1,z);r(8,13,3,2,z);r(9,13,1,1,signal)
 }
 if(acc==='clip'){r(3,6,3,1,gold);r(4,5,1,3,gold);r(4,6,1,1,ivory)}
 if(acc==='bow'){r(2,2,2,3,'#ee676f');r(5,2,2,3,'#ee676f');r(4,3,1,1,gold)}
 ctx.restore()
}
function employee(d,a,t,front,bend=1,receiving=null){
 const {i}=d,[face,,shirt]=cast[i], [skin,shade]=faces[face], [lit,base,shadeShirt]=shirt;
 const z=chibiInk,waiting=a.status==='waiting',quiet=a.status==='quiet';
 const signal=providerColor(a.vendor);
 const movement=waiting||quiet||bend<1||receiving!=null?0:(t+i)%5;
 if(!front){
   // Compact seated silhouette with little shoes tucked under the desk.
   round(-37,50,24,16,z,4);r(-34,55,17,7,'#4e4c77');r(-33,58,14,2,'#7775a0');
   round(-27,61,12,11,z);r(-25,62,7,5,'#575782');r(-24,68,8,2,ivory);
   round(-36,39,28,21,z,5);round(-34,42,24,15,base,3);
   r(-33,46,6,11,shadeShirt);r(-29,54,18,3,shadeShirt);r(-30,43,20,3,lit);
   r(-22,45,9,2,lit);r(-20,46,5,4,shadeShirt);r(-21,47,2,5,lit);r(-14,46,2,5,lit);
   if(i===2||i===6||i===9){r(-27,48,16,2,lit);r(-27,52,15,2,lit)}
   return
 }
 const reach=Math.round((1-bend)*5);
 const far=movement===1||movement===2?-2:0,near=movement>=3?-2:0;
 ctx.save();ctx.translate(-reach,reach);
 // The far hand falls behind the face and the nearer one rests over the keys.
 round(-13,43,10,9,z);r(-12,44,7,6,base);
 round(-8,46+far,9,7,z,2);r(-7,48+far,7,3,shade);r(-6,47+far,5,3,skin);
 ctx.restore();
 const accepting=receiving!=null&&receiving>=receivedAt;
 const nod=accepting?Math.round(3*Math.sin(Math.PI*smooth(receivedAt,1.78,receiving))):0;
 layer(0,nod,()=>head(i,t,signal,waiting,accepting?'happy':false));
 round(-35,46,11,11,z,3);r(-33,48,7,8,base);r(-32,48,5,2,lit);
 ctx.save();ctx.translate(-reach,Math.round(reach*.7));
 round(-32,51+near,17,10,z,3);r(-30,53+near,14,6,base);r(-30,56+near,13,3,shadeShirt);
 r(-23,52+near,4,7,lit);r(-23,57+near,4,2,base);
 round(-20,53+near,10,8,z,2);r(-18,55+near,7,4,shade);r(-18,54+near,6,4,skin);ctx.restore()
}
const finishes=[
 ['#f3bf85','#a46740','#684135','#ffdfa0'],
 ['#efd3a7','#407171','#214650','#fff1cb'],
 ['#e7b87d','#91532d','#5f352a','#ffda99'],
 ['#bd936c','#505069','#272c43','#e4ba83']
];
function furnitureIndex(d){return d.x<380?(d.y<260?0:2):(d.y<260?1:3)}
function deskChair(c){
 round(-31,20,28,37,ink,4);round(-29,22,24,29,'#494353',3);
 r(-26,22,18,2,'#81737b');r(-28,25,2,20,'#5e596a');
 round(-28,25,22,13,'#36323f');r(-26,37,18,1,'#655666');r(-25,40,16,2,c+'77');
 for(const i of [-34,-4]){box(i,43,5,11,'#5d5864');r(i,43,6,2,ink)}
}
function consoleTable(d){
 const k=furnitureIndex(d),[wood,body,shade,rim]=finishes[k],wide=k%2===0;
 const half=wide?41:37;
 for(let x of [-half+2,half-8]){box(x,70,7,15,shade);r(x+1,80,5,2,'#302437')}
 box(-half+1,58,2*half-2,24,body,night,1);
 r(-half+3,62,half*2-6,17,shade);
 r(-half+4,65,2*half-8,14,body);r(-half+4,79,2*half-8,1,rim);
 for(const x of [-half+2,half-4])r(x,66,2,13,shade);
 for(let j=0;j<=18;j++){
   const l=half-3+Math.floor(j/6);
   r(-l,46+j,l*2,1,ink);
   if(j>0&&j<18)r(-l+1,46+j,l*2-2,1,j===1||j===17?rim:wood)
 }
 for(let j=0;j<20;j++)r(-half+5+rnd(2*half-19),48+rnd(15),3+rnd(10),1,j%2?'#ffffff2e':'#89442c26');
 r(-half,64,2*half,2,shade);r(-half+1,64,2*half-2,1,body);
 // Low black keyboard and mouse angled toward the monitor.
 round(-15,53,22,8,ink,1);r(-14,54,20,5,'#615971');
 for(let y=0;y<2;y++)for(let x=0;x<6;x++)r(-13+3*x,54+2*y,2,1,'#d7cfc2');
 r(-9,58,9,1,ivory);oval(-20,58,3,3,ink);oval(-20,57,2,2,'#827b89')
}
function deskProps(d,a,t){
 const i=d.i;
 if(i===5){
   // Drafts, editorial pencil and a brass reading light.
   oval(30,53,5,2,ink);line(30,50,33,32,ink,2);line(33,32,23,26,ink,2);
   line(31,50,34,32,gold);line(34,32,24,26,gold);
   round(18,23,11,7,ink);r(20,24,7,4,gold);r(17,29,12,2,ink);r(20,30,7,1,ivory);
   if(!a){
     for(const x of [-9,7]){
       box(x,42,16,14,'#fff2c9','#815046');
       for(let j=0;j<4;j++)r(x+2,45+2*j,8+(j%3),1,'#c1926f')
     }
     line(11,60,24,58,'#9b342e',2);line(11,60,22,58,'#e45c4d')
   }
 }
 if(i===0){
   box(26,45,9,10,'#b85c42');
   for(let j=0;j<4;j++)line(27+2*j,46,25+j*3,37+j%3,ink,1);
   box(17,56,17,7,ivory,'#bc734f');
   for(let j=0;j<4;j++)r(19+3*j,58,3,3,['#bf7166',gold,'#75b3b0','#555680'][j])
 }else if(i===2){
   // Rubber duck on the testing bench.
   oval(30,53,5,3,ink);oval(30,52,4,2,gold);box(26,45,6,6,gold);
   r(25,48,3,2,'#e66c35');r(28,46,1,1,ink)
 }else if(i!==5){
   layer(30,55,()=>plant(0,0,.54,i%2?'#ca8367':'#ead9af',i%2));
 }
 if(i!==0)cup(-34,55,i===3?'#7fc4bd':'#e6d9bb');
 if([1,2,6].includes(i)){
   box(23,56,11,6,i===1?'#449052':'#556779');r(25,57,4,3,ink);r(31,58,1,2,a?mint:gold)
 }
 if([3,8,9].includes(i)&&!a){
   // Dim paired displays in the operations room.
   side(-27,35,22,17,1,ink);side(-25,36,18,13,1,'#1c344b');
   for(let n=0;n<6;n++)r(-23+2*n,39+n,1,3+(n%3),'#51959c');
   r(-18,50,3,4,ink);r(-22,53,12,2,ink)
 }
}
function stationLabel(d,a,hover){
 const k=furnitureIndex(d),w=k%2===0?68:66,x=-w/2,y=66;
 box(x,y,w,14,hover?'#463f59':'#231f32',hover?ivory:'#100f22');
 r(x+1,y+1,w-2,1,hover?gold:'#756560');r(x+1,y+12,w-2,1,'#3f394c');
 sprite(x+4,y+3,symbols[d.icon],{'#':d.color});
 const len=d.title.length*6-1;
 word(5-Math.floor(len/2),y+4,d.title,a?ivory:'#f1e4ce');
 const led=!a?'#554e5f':a.status==='waiting'?gold:a.status==='quiet'?'#afa6be':mint;
 r(x+w-3,y+3,2,7,led);if(a)r(x+w-3,y+3,2,1,ivory)
}
function workstation(d,a,t,focus,actor=null){
 layer(d.x,d.y,()=>{
   seed=4235+d.i*169;
   oval(0,80,41,7,'#28172c4c');oval(0,80,36,5,'#25132151');
   ctx.save();ctx.scale(facing(d),1);
   const bending=actor&&actor.phase!=='step';
   const amount=bending?actor.bend:0;
   const lower=amount*amount*(3-2*amount);
   const chairShift=Math.round((1-lower)*4);
   layer(-chairShift,Math.round(chairShift*.5),()=>deskChair(d.color));
   const person=front=>layer(4-chairShift,Math.round(-7*(1-lower)),()=>employee({...d,i:actor.i},actor.a,t,front,lower,actor.receiving));
   if(bending)person(false);
   else if(actor){
     const x=(actor.x-d.x)*facing(d),y=actor.y-d.y;
     layer(x-actor.step*4,y,()=>pedestrian({...actor,vx:1,vy:0},t))
   }
   consoleTable(d);deskProps(d,actor,t);
   if(bending)person(true);
   const live=actor&&a&&actor.a.id===a.id&&actor.dir===1&&amount>.6?actor.a:null;
   if(d.i!==5||actor){
      layer(-1,4,()=>{ctx.scale(.8,.82);monitor(d,live,t)});
      if(live&&d.i===0){
        side(7,40,14,10,-1,'#7fc2da');side(7,46,14,4,-1,'#629571');
        side(10,43,9,4,-1,'#ed9846');r(13,42,2,2,'#412c46')
      }
   }
   ctx.restore();
   stationLabel(d,a,focus);
 })
}
