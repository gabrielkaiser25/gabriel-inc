'use strict';
const strideSpeed=132,stepIn=.31,sitTime=.38,standTime=stepIn+sitTime;
function makeRoute(d,points,source=null,standing=0){
 let total=standing;const segments=[];
 for(let k=1;k<points.length;k++){
   const {x:px,y:py}=points[k-1],dx=points[k].x-px,dy=points[k].y-py;
   const length=Math.hypot(dx,dy);if(length<.01)continue;
   const duration=length/strideSpeed;
   segments.push({px,py,dx,dy,start:total,duration,end:total+duration});total+=duration
 }
 return {segments,walk:total,end:total+standTime,d,source,standing,fromCooler:false}
}
function routeFor(d,origin=null){
 const target='chair'+d.i;
 const route=makeRoute(d,origin?connectPoint(origin,target):floorPath('street',target));
 route.fromCooler=!!origin;
 return route
}
const routes=stations.map(d=>routeFor(d));
function chairPose(d,u){
 const a=floorNodes.get('chair'+d.i),b=d.x-18*facing(d);
 const f=clamp(u/stepIn),bend=clamp((u-stepIn)/sitTime);
 if(d.lounge){
   return {x:a.x+(d.x-a.x)*f,y:a.y+(d.y-a.y)*f,vx:d.side,vy:0,station:d.i,
     phase:u>=standTime-.0001?'seated':f<1?'step':'bend',bend,step:f}
 }
 return {x:a.x+(b-a.x)*f,y:a.y+(d.y+69-a.y)*f,vx:facing(d),vy:0,station:d.i,
         phase:u>=standTime-.0001?'seated':f<1?'step':'bend',bend,step:f}
}
function pathPose(route,u,dir){
 const {d,walk,segments,source,standing}=route;
 if(route.report&&u>=route.report.arrive&&u<route.report.depart)return reportPose(route,u);
 if(source&&u<standing)return chairPose(source,standing-u);
 if(u>=walk&&!route.retreat)return chairPose(d,u-walk);
 const leg=segments.find(s=>s.end>=u)||segments.at(-1);
 if(!leg)return chairPose(d,0);
 const k=clamp((u-leg.start)/leg.duration);
 return {x:leg.px+leg.dx*k,y:leg.py+leg.dy*k,vx:dir*leg.dx,vy:dir*leg.dy,phase:'walking'}
}
function changeDesk(p,i){
 const old=pathPose(p.route,p.u,p.dir),d=stations[i],from=stations[old.station];
 const origin=from?floorNodes.get('chair'+from.i):old;
 const standing=from?(old.phase==='step'?old.step*stepIn:stepIn+old.bend*sitTime):0;
 p.route=makeRoute(d,connectPoint(origin,'chair'+i),from,standing);
 p.u=0;p.hold=0;p.i=i;p.dir=1;p.umbrella=false
}
function exitEarly(p){
 const pos=pathPose(p.route,p.u,p.dir),from=stations[pos.station];
 if(from){
   p.route=routes[from.i];p.u=p.route.walk+(pos.phase==='step'?pos.step*stepIn:stepIn+pos.bend*sitTime)
 }else{
   p.route=makeRoute(stations[p.i],connectPoint(pos,'street').reverse());
   p.route.retreat=true;p.u=p.route.walk
 }
}
function future(person,seconds){
 const u=clamp(person.u+person.dir*Math.max(0,seconds-person.hold),0,person.route.end);
 if(u<=0||u>=person.route.end)return null;
 return pathPose(person.route,u,person.dir)
}
// Stagger shared doors and intersections. Nothing here delays the live counts.
function departureGap(actor,others){
 const traveling=others.filter(o=>o!==actor&&(o.dir<0||o.u<o.route.end));
 if(!traveling.length)return 0;
 const duration=actor.dir>0?actor.route.end-actor.u:actor.u;
 const checks=[];
 for(let k=0;k<duration;k+=.065){
  const pos=future(actor,k);
  if(pos&&pos.y<H+40)checks.push([k,pos])
 }
 let best=0,bestCost=Infinity;
 const first=reportGap(actor,others),maxGap=first+Math.max(6,traveling.length*.85);
 for(let gap=first;gap<=maxGap;gap+=.1){
   let cost=0;
   for(const [k,p] of checks){
     for(const other of traveling){
       const q=future(other,k+gap);if(!q)continue;
       if(Math.abs(p.x-q.x)<37&&Math.abs(p.y-q.y)<49)cost+=1;
       if(Math.abs(p.x-q.x)<20&&Math.abs(p.y-q.y)<29)cost+=4
     }
     if(cost>=bestCost)break
   }
   if(cost<bestCost){bestCost=cost;best=gap}
   if(cost===0)break
 }
 return best
}
class OfficeTraffic {
 constructor(){this.people=new Map();this.mode='';this.time=0;this.greeting=null}
 reconcile(slots,mode,motion,origins=null,finished=[]){
   if(mode!==this.mode||!motion){this.people.clear();this.mode=mode}
   const jobs=new Map();
   slots.forEach((a,i)=>{if(a)jobs.set(a.id,{a,i})});
   const starts=[];
   for(const [id,p] of this.people){
     const job=jobs.get(id);
     if(job){
       jobs.delete(id);p.a=job.a;
       if(job.i!==p.i||p.route.retreat||p.route.d.i!==job.i){
         if(p.u<=0&&!p.route.source){p.i=job.i;p.route=routes[job.i];p.art=job.i;p.hold=0}
         else changeDesk(p,job.i);
         if(this.greeting?.person===p)this.releaseCat();
         starts.push(p)
       }
       if(p.dir<0){p.dir=1;p.hold=0}
     }else if(p.dir>0){
       if(p.u<=0&&!p.route.source&&!p.route.report){this.people.delete(id);continue}
       const report=p.route.report;
       if(report&&p.u>=report.arrive+receivedAt)continue;
       if(report||finished.includes(id)&&isSubagent(p.a)){
         const index=reportDesk(p.a,slots);
         if(index>=0){
           if(report?.seat===index&&report.recipient===slots[index].id)continue;
           if(this.greeting?.person===p)this.releaseCat();
           startReport(p,index,slots[index].id);starts.push(p);continue
         }
       }
       if(p.route!==routes[p.i])exitEarly(p)
       p.dir=-1;p.hold=0;
       if(p.u===p.route.end)starts.push(p)
     }
   }
   for(const [id,{a,i}] of jobs){
      const origin=motion&&origins?.get(i);
      const inUse=new Set(Array.from(this.people.values(),q=>q.art));
      const group=stations[i].lounge?loungeSeats:desks;
      const art=inUse.has(i)?(group.find(d=>!inUse.has(d.i)&&!slots[d.i])?.i??group.find(d=>!inUse.has(d.i))?.i??i):i;
      const route=origin?routeFor(stations[i],origin):routes[i],p={i,art,route,a,dir:1,u:motion?0:route.end,hold:0,umbrella:!origin&&typeof weather!=='undefined'&&weather.wet};
      this.people.set(id,p);if(motion)starts.push(p)
   }
   if(this.greeting){
     const p=this.greeting.person;
     if(this.people.get(p.a.id)!==p||p.dir<0||p.u>=p.route.walk)this.releaseCat()
   }
   // The far desks go in first, and the closest ones come out first.
   starts.sort((a,b)=>Number(!!a.route.report)-Number(!!b.route.report)||a.dir-b.dir||a.dir*(b.route.end-a.route.end));
   const planned=Array.from(this.people.values()).filter(p=>!starts.includes(p));
   for(const p of starts){p.hold=departureGap(p,planned);planned.push(p)}
 }
 releaseCat(){endGreeting(this.greeting);this.greeting=null}
 update(dt,cat=null){
   this.time+=dt;
   if(this.greeting)this.greeting.age+=dt;
   for(const [id,p] of this.people){
     const run=Math.max(0,dt-p.hold);
     p.hold=Math.max(0,p.hold-dt);
     const prior=p.u;
     p.u=clamp(p.u+p.dir*run,0,p.route.end);
     if(p.route.report){
       const {recipient,arrive}=p.route.report;
       const parent=this.people.get(recipient);
       // If the parent stopped to greet the cat, wait beside the desk.
       if(prior<arrive&&p.u>=arrive&&parent&&parent.u<parent.route.end&&dt<.5)p.u=arrive-.001;
       if(p.u>=p.route.end)this.people.delete(id);
       continue
     }
     // After sitting down the regular route leads back out through the front door.
     if(p.dir>0&&p.route!==routes[p.i]&&p.u>=p.route.end){p.route=routes[p.i];p.u=p.route.end}
     if(p.dir<0&&p.u===0)this.people.delete(id)
   }
   if(this.greeting&&this.greeting.age>=patSeconds)this.releaseCat();
   if(!this.greeting&&cat&&dt<=.25)this.greeting=meeting(this.people,cat)
 }
 get moving(){for(const p of this.people.values())if(p.dir<0||p.u<p.route.end)return true;return false}
 positions(){
   const chairs=Array(stations.length).fill(null),walkers=[];
   for(const p of this.people.values()){
     if(p.u<=0&&!p.route.fromCooler&&!p.route.source&&p.route===routes[p.i])continue;
     const pose=pathPose(p.route,p.u,p.dir);
     const actor={...pose,a:p.a,i:p.art,desk:p.i,dir:p.dir,dist:p.u*strideSpeed,umbrella:p.umbrella};
     const report=p.route.report;
     if(report){
       actor.carrying=p.u<report.arrive;
       actor.delivery=report
     }
     if(pose.phase==='walking'||pose.phase==='report')walkers.push(actor);
     else if(!chairs[pose.station]||p.dir>0)chairs[pose.station]=actor
   }
   for(const p of walkers)if(p.phase==='report'){
     const parent=chairs[p.delivery.seat];
     if(parent?.a.id===p.delivery.recipient&&parent.phase==='seated'){parent.receiving=p.age;p.recipient=parent}
   }
   return {chairs,walkers:walkers.sort((a,b)=>a.y-b.y)}
 }
}
const traffic=new OfficeTraffic();

// Reverse-view sprite for walking away from the door. Hair, headgear, clothes
// and provider colors match the same character sitting at this desk.
function backOfHead(i,signal,bob){
 const [face,hair,shirt,style,acc]=cast[i], [shade,base,lit,glint]=hair, z=chibiInk;
 ctx.save();ctx.translate(-20,-62+bob);ctx.scale(2,2);
 const long=style==='long'||style==='bob';
 if(style==='bun'){
  round(5,-2,9,6,z);round(6,-1,7,4,base,1);r(7,-1,3,1,lit)
 }
 for(const [y,x,w] of [[0,6,8],[1,4,12],[2,3,14],[3,2,16],[5,1,18],[8,0,20],[11,1,18],[13,3,14],[14,5,10]]){
   r(x,y,w,y===5||y===8?3:2,z)
 }
 if(long)round(1,8,18,style==='long'?11:9,z);
 r(6,1,8,2,base);r(4,2,12,2,base);r(3,3,14,9,base);r(2,5,16,6,base);
 r(2,9,16,long?7:4,shade);r(4,11,12,long?5:3,shade);
 r(4,3,5,2,lit);r(6,2,6,1,lit);r(5,3,2,1,glint);
 for(const x of [3,6,9,12,15]){
   const h=(x+i)%4;
   r(x,5+h,2,4,base);r(x,4+h,2,1,lit);r(x,10,1,long?5:2,base)
 }
 if(!long){r(7,14,6,1,faces[face][1]);r(1,9,1,2,faces[face][0]);r(18,9,1,2,faces[face][0])}
 if(style==='pony'){
   round(6,6,8,5,z);r(7,7,6,3,shirt[1]);round(6,9,8,9,z);
   round(7,10,6,7,base);r(8,10,2,4,lit);r(11,14,2,3,shade)
 }
 if(style==='curl')for(let x=2;x<16;x+=4){round(x,7+(x%3),4,4,shade,1);r(x+1,7+(x%3),2,1,lit)}
 if(acc==='headset'){
   r(6,0,8,1,signal);r(4,1,3,1,z);r(13,1,3,1,z);
   for(const x of [0,16]){
    r(x+1,4,2,6,z);round(x,7,4,6,z,1);r(x+1,8,2,4,signal)
   }
 }
 if(acc==='bow'){r(4,3,3,3,'#e46572');r(8,3,3,3,'#e46572');r(7,4,1,1,gold)}
 if(acc==='clip'){r(14,3,3,1,gold);r(15,2,1,3,ivory)}
 ctx.restore()
}
function pedestrian(p,t){
 const [face,,shirt]=cast[p.i],skin=faces[face][0], [lit,base,shadow]=shirt;
 const signal=providerColor(p.a.vendor),z=chibiInk;
 const up=p.vy<0&&Math.abs(p.vy)>Math.abs(p.vx), vertical=up||Math.abs(p.vy)>Math.abs(p.vx);
 const sideDir=vertical?(p.x>W/2?-1:1):Math.sign(p.vx)||1;
 const delivering=p.phase==='report',cycle=delivering?0:p.dist/37*Math.PI*2;
 const swing=Math.sin(cycle),bob=Math.round(2*Math.abs(swing));
 ctx.save();ctx.scale(sideDir,1);
 oval(0,0,14,3,'#3b233274');
 // The planted foot stays low while the opposite foot lifts and advances.
 for(const s of [-1,1]){
   const f=s*swing,lift=Math.round(4*Math.max(0,s*Math.cos(cycle)));
   const x=vertical?s*5:s*3+Math.round(6*f),y=-2-lift+(vertical?Math.round(f*2):0);
   line(s*4-4,-16+bob,x-4,y-8,z,8);
   line(s*4-2,-15+bob,x-2,y-7,'#525683',5);
   round(x-5,y-4,vertical?10:12,7,z,1);r(x-3,y-3,vertical?6:8,3,'#746a96');
   r(x-3,y,vertical?6:8,1,ivory)
 }
 layer(0,bob,()=>{
   round(-11,-36,23,23,z,3);r(-9,-32,19,17,base);r(-9,-18,19,3,shadow);
   r(-8,-30,17,3,lit);r(-6,-27,2,8,shadow);
   // Sleeves swing opposite the feet.
   for(const s of [-1,1]){
    let x=s*10+(vertical?0:Math.round(-s*5*swing));
    let y=-19+(vertical?Math.round(2*s*swing):0);
    line(s*9-4,-30,x-4,y-4,z,8);line(s*9-3,-29,x-3,y-5,base,6);
    round(x-4,y-2,8,7,z,1);r(x-2,y,4,3,skin);r(x-3,y-4,6,2,lit)
   }
   if(up){
     round(-8,-31,17,16,z,3);round(-6,-29,13,12,'#515277');
     r(-5,-28,11,2,signal);r(-5,-22,11,4,'#383658');r(-1,-23,3,3,signal)
   }else{
     line(-4,-31,1,-23,z);line(6,-31,1,-23,z);
     box(-2,-24,7,7,signal);r(0,-22,3,1,ivory)
   }
 });
 if(up)backOfHead(p.i,signal,bob);
 else{
   const nod=delivering?Math.round(3*Math.sin(Math.PI*smooth(.28,1.22,p.age))):0;
   layer(22+nod,-76+bob+nod,()=>head(p.i,t,signal,false,delivering&&p.age>receivedAt?'happy':false))
 }
 if(p.carrying)reportSheet(14,-19+bob,signal,.86);
 ctx.restore()
}
const laneCanvas=$('walkLayer'),laneCtx=laneCanvas.getContext('2d');laneCtx.scale(2,2);
let clearWalkers=false;
function drawWalkers(walkers,t,cat,catInFront){
 if(!walkers.length&&!clearWalkers)return;
 const target=ctx;ctx=laneCtx;ctx.clearRect(0,0,W,H);
 for(const p of walkers){
   if(cat.greeting?.person.a.id===p.a.id)drawPat(p,t,cat.greeting);
   else{
     layer(p.x,p.y,()=>pedestrian(p,t));drawUmbrella(p,t);
     if(p.phase==='report')drawDelivery(p,t)
   }
 }
 if(catInFront)wanderingCat(cat);
 ctx=target;clearWalkers=walkers.length>0
}
