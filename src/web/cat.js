'use strict';
// Each waypoint uses floor coordinates at the paws. Vertical lanes pass between
// the cubicles. The narrower front and back sprites fit those lanes.
const homeBed=[400,388];
const tours=[
 [['art1',22],['lab3',24],['bed']],
 [['study1',21],['ops1',26],['ops3',20],['bed']],
 [['studio',16],['sun',30],['lab1',12],['bed']],
 [['study2',19],['art2',24],['lab2',18],['ops2',28],['bed']],
 [['ops3',18],['lab3',20],['perch',22],['study2',16],['bed']]
];
class OfficeCat{
 constructor(greetingWait=20){
   this.greetingWait=greetingWait;this.x=homeBed[0];this.y=homeBed[1];this.requested=null;this.waitHello=false;this.dir='left';this.phase='nap';this.age=0;this.next=144+Math.floor(Math.random()*80);
   this.curious=false;this.toGlass=false;this.raining=false;this.turnsInRain=0;
   this.greeting=null;this.cooldown=0;this.lastTour=-1;this.affection=0;this.tail=0;this.path=[]
 }
 wake(tour){
   if(this.phase!=='nap')return;
   if(tour==null){
     if(this.lastTour<0)tour=0;
     else tour=(this.lastTour+1+Math.floor(Math.random()*(tours.length-1)))%tours.length
   }
   if(this.raining&&this.turnsInRain++%2===0)this.curious=true;
   this.lastTour=tour;this.path=walkTour(this,tours[tour]);this.dir='left';this.set('wake',9)
 }
 visit(i){
   this.requested=i;this.curious=false;this.waitHello=false;
   if(this.phase==='watch')this.set('down',7);
   else if(this.phase==='nap'){this.wake(0);this.curious=false}
 }
 set(phase,next=0){this.phase=phase;this.next=next;this.age=0}
 pet(){
   this.affection=13;
   if(this.phase==='nap')this.wake()
 }
 update(wet=false){
   catWeather(this,wet);
   this.tail++;if(this.affection>0)this.affection--;
   if(this.greeting)return;
   if(this.cooldown>0)this.cooldown--;
   if(this.requested!==null&&['walk','sit'].includes(this.phase)){
     this.path=walkTour(this,[[visitors[this.requested],44],['bed']]);
     this.toGlass=false;this.curious=false;this.requested=null;this.set('walk')
   }
   this.age++;
   switch(this.phase){
   case 'up':case 'down':case 'watch':windowStep(this);break;
   case 'nap': if(this.age>=this.next)this.wake();break;
   case 'wake': if(this.age>=this.next)this.set('stretch',10);break;
   case 'stretch':
     if(this.age>=this.next){
       this.waitHello=this.lastTour===0&&this.requested===null;
       if(this.waitHello)this.set('sit',this.greetingWait);else this.set('walk')
     }
     break;
   case 'sit': if(this.age>=this.next){this.waitHello=false;this.set('walk')}break;
   case 'settle': if(this.age>=this.next)this.set('nap',8*(75+Math.floor(Math.random()*106)));break;
   case 'walk':{
      const [x,y,wait,action]=this.path[0],dx=x-this.x,dy=y-this.y;
      const step=this.toGlass?7:dx?5:4;
      this.dir=dx?(dx>0?'right':'left'):(dy>0?'down':'up');
      const span=Math.hypot(dx,dy);
      if(span<=step){this.x=x;this.y=y}
      else{this.x+=step*dx/span;this.y+=step*dy/span}
      if(this.x===x&&this.y===y){
        this.path.shift();
        if(action==='jump'){
          if(this.raining)this.set('up',7);
          else{this.toGlass=false;this.path=walkTour(this,[['bed']])}
        }else if(!this.path.length){this.dir='left';this.set('settle',13)}
        else if(wait)this.set('sit',wait)
      }
      break
   }
   }
 }
}
const residentCat=new OfficeCat();
let kitty=residentCat;
const fur='#f99a46',cream='#fff0c8',stripe='#a7492e',russet='#cb5e31';
function catHead(x,y,side,blink,back=false){
 layer(x,y,()=>{
   round(-6,-5,13,10,ink,2);r(-5,-7,3,4,ink);r(3,-7,3,4,ink);
   r(-4,-6,1,3,'#ffb18d');r(4,-6,1,3,'#ffb18d');
   r(-5,-3,11,6,fur);r(-4,-4,9,8,'#ffb556');
   for(let q=-2;q<=2;q+=2)r(q,-4,1,q===0?3:2,russet);
   if(back){r(-4,1,9,3,fur);r(-3,1,1,2,russet);r(3,1,1,2,russet);return}
   const cx=side?-1:0;
   r(cx-2,1,5,3,cream);r(cx,1,1,1,'#662d40');r(cx-1,2,1,1,'#b86350');r(cx+1,2,1,1,'#b86350');
   for(let v of [-1,1]){
     const sx=cx+v*3;
     if(blink)r(sx-1,0,3,1,ink);
     else{r(sx-1,-1,2,3,ink);r(sx-1,-1,1,1,ivory)}
     r(sx-1,2,2,1,'#f68361')
   }
   if(side)r(4,-2,2,1,russet)
 })
}
// One cached picture on the awards wall. Work at the background's native
// resolution for the gilt trim, then use the resident cat's actual sprite.
function executivePortrait(){
 ctx.save();ctx.scale(.5,.5);
 const dim=Math.max(light.night,weather.shade*.65);
 // Picture light, shadow and walnut moulding.
 round(99,14,42,8,'#472731',2);r(101,15,38,2,'#ac6b35');
 r(104,17,32,4,'#ffcb70');r(108,18,24,2,ivory);
 const glow=ctx.createRadialGradient(120,22,1,120,22,42);
 glow.addColorStop(0,'#ffdc7f8c');glow.addColorStop(1,'#ffb44c00');
 ctx.fillStyle=glow;ctx.fillRect(76,16,88,57);
 round(80,28,82,82,'#35172a72',3);
 round(79,24,82,82,'#361e2b',3);
 box(81,26,78,78,'#894432','#bc7040',2);
 r(82,26,76,2,'#efab59');r(82,101,76,3,'#542a2a');r(156,28,3,73,'#602f2f');
 box(84,29,72,72,'#e5a450','#472636',2);
 r(86,31,68,1,'#fff2a1');r(86,32,1,66,'#ffe091');
 box(88,33,64,64,'#204054','#362133',2);
 for(const x of [83,157])for(const y of [28,102]){
   r(x-1,y-2,2,4,'#e49c44');r(x-2,y-1,4,2,'#ffca65');r(x-1,y-1,2,2,'#fff4b7')
 }
 clip(90,35,60,60,()=>{
   oval(120,69,32,34,'#275667');oval(118,70,28,30,'#326b76');
   oval(116,71,24,26,'#488985');
   // Midnight jacket, ivory shirt and a little silk bow tie.
   oval(120,96,28,19,ink);oval(120,96,25,17,'#333758');
   r(103,81,34,14,'#55587c');r(109,81,22,14,cream);
   for(let j=0;j<7;j++){
     r(102+j*2,83+j*2,6,2,'#23273f');r(132-j*2,83+j*2,6,2,'#23273f')
   }
   layer(118,65,()=>{ctx.scale(4,4);catHead(0,0,false,false)});
   for(const x of [91,140]){r(x,71,9,2,cream);r(x+1,76,7,2,'#f8cf95')}
   layer(108,83,()=>{
     ctx.scale(2,2);
     sprite(0,0,['.##......##.','#rr##..##rr#','#rhhr##rhhr#','#rrrdrrdrrr#','#rdd#hh#ddr#','#dd##rr##dd#','.##..##..##.'],
       {'#':'#4c203c',r:'#dd384b',d:'#a71e42',h:'#ff8461'})
   })
 });
 // A separate brass nameplate, lettered in the same pixels as the desks.
 round(86,113,69,29,'#44213170',3);round(86,110,68,28,'#432332',2);
 box(88,112,64,24,'#f1bb5a','#a46133',2);
 r(90,114,60,2,'#fff0a1');r(90,116,60,6,'#ffd978');r(90,133,60,1,'#c6863a');
 for(const x of [95,145]){oval(x,124,2,2,'#81402b');r(x-1,123,2,2,'#ffe599')}
 word(103,117,'CEO','#482535',2);
 // The picture lamp keeps the face and lettering readable after sunset.
 ctx.globalAlpha=dim;r(81,26,78,78,'#23153830');r(88,112,64,24,'#2315381c');
 ctx.restore()
}
function drawTail(t,low=false){
 const flick=Math.round(Math.sin(t*.38)*2);
 const path=low?[[6,-5],[13,-4],[16,-6],[18,-5+flick]]:[[6,-8],[11,-10],[12,-15],[15+flick,-17],[17+flick,-16]];
 for(const [width,col] of [[4,ink],[2,fur]]){
  const adj=width/2;
  for(let i=1;i<path.length;i++){
    const [x,y]=path[i-1],[u,v]=path[i];
    line(x-adj,y-adj,u-adj,v-adj,i===path.length-1&&width===2?cream:col,width)
  }
 }
}
function drawPaws(t){
 const frames=[[0,0],[1,0],[2,1],[1,2],[0,2],[-1,1],[-2,0],[-1,0]];
 for(const [x,k] of [[-4,0],[4,2],[-7,4],[6,6]]){
   const [step,lift]=frames[(t+k)%8];
   line(x-1,-6,x+step-1,-3-lift,ink,3);r(x+step-1,-3-lift,1,2,fur);
   r(x+step-2,-2-lift,4,2,ink);r(x+step-1,-2-lift,2,1,k<4?'#dea370':cream)
 }
}
function sittingCat(c,nod,side,blink){
 const t=c.tail;
 drawTail(t,true);
 oval(2,-6,7,6,ink);oval(2,-6,6,5,fur);r(4,-8,4,2,russet);r(4,-4,4,2,russet);
 r(-4,-9,6,8,cream);r(-5,-1,4,1,ink);r(0,-1,4,1,ink);r(-5,-3,3,2,cream);r(0,-3,3,2,cream);
 catHead(-1,-13+nod,side,blink);
}
function wanderingCat(c){
 if(['watch','up','down'].includes(c.phase)){catAtWindow(c);return}
 const t=c.tail,vertical=c.dir==='up'||c.dir==='down',b=t%4<2?0:1,blink=t%41<2;
 const sleeping=c.phase==='nap';
 if(sleeping){sleepingCat(c.x,c.y,t);return}
 layer(c.x,c.y,()=>{
   oval(0,0,vertical?7:13,2,'#432a4969');
   if(['wake','sit','settle'].includes(c.phase)){
     const nod=(c.age<3||c.age>c.next-4)?2:0;
     sittingCat(c,nod,false,blink||c.phase==='settle'||c.affection>4);
     if(c.phase==='sit'&&c.age>6&&c.age<c.next-3){round(1,-10+(t%4<2?2:0),4,5,ink,1);r(2,-9+(t%4<2?2:0),2,3,cream)}
   }else if(c.phase==='stretch'){
     drawTail(t);
     line(-9,-7,6,-13,ink,6);line(-8,-6,6,-12,fur,4);
     r(6,-10,5,10,ink);r(7,-10,3,8,fur);r(7,-2,3,1,cream);r(-15,-4,12,4,ink);r(-14,-3,9,2,cream);
     catHead(-9,-7,true,true);
   }else if(vertical){
     const back=c.dir==='up';
     if(back)catHead(0,-15+b,false,true,true);
     for(const s of [-1,1]){
       const h=s*(t%6<3?1:-1);
       r(s*3-2,-6,4,5+h,ink);r(s*3-1,-5,2,3+h,cream)
     }
     oval(0,-9,5,7,ink);oval(0,-9,4,6,fur);
     r(-4,-11,9,2,russet);r(-4,-7,9,1,russet);
     const tw=Math.round(Math.sin(t*.48)*3);
     if(back){line(-1,-6,tw-1,-13,ink,3);line(0,-6,tw,-13,russet);r(tw,-13,1,2,cream)}
     else{line(-1,-14,tw-1,-19,ink,3);line(0,-14,tw,-19,fur);r(tw,-19,1,2,cream);catHead(0,-8+b,false,blink)}
   }else{
     if(c.dir==='right')ctx.scale(-1,1);
     drawTail(t);drawPaws(t);
     oval(0,-8+b,10,5,ink);oval(0,-8+b,9,4,fur);r(-7,-6+b,9,2,cream);
     for(let q=0;q<3;q++)r(q*3-2,-12+b+(q===2?1:0),2,3,russet);
     catHead(-8,-11+b,true,blink)
   }
   if(c.affection>0){
     sprite(-5,-26-Math.floor((13-c.affection)/2),['.##...##.','#hh#.#hh#','#hrrrrrr#','#rrrrrrr#','.#rrrrr#.','..#rrr#..','...#r#...','....#....'],{'#':ink,h:'#ffb6a1',r:'#f55068'})
   }
 })
}
function petTarget(){
 const b=$('kitten');
 const pos=kitty.greeting?patPose(kitty.greeting):{cx:kitty.x,cy:kitty.y};
 b.style.left=pos.cx*100/W+'%';b.style.top=pos.cy*100/H+'%';
 b.disabled=!prefs.animate;
 const label=b.disabled?'Animation paused':kitty.phase==='nap'?'Wake the office cat':'Pet the office cat';
 if(b.title!==label){b.title=label;b.setAttribute('aria-label',label)}
}
$('kitten').onclick=()=>{if(prefs.animate){kitty.pet();state.redraw=true;frame()}};
