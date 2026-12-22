'use strict';
// Each stop is on the existing cross-aisle, just past the screen. The
// recipient and courier can face each other without either losing a seat.
const reportTime=2.15,receivedAt=1.22;
function reportDesk(worker,slots){
 const seen=new Set([worker.id]);
 let id=worker.parentId;
 while(id&&!seen.has(id)){
   seen.add(id);
   const index=slots.findIndex(a=>a?.id===id&&a.vendor===worker.vendor);
   if(index<0)return -1;
   if(index<desks.length)return index;
   id=slots[index].parentId
 }
 return -1
}
function startReport(p,seat,recipient){
 const pos=pathPose(p.route,p.u,p.dir),from=stations[pos.station];
 const start=from?floorNodes.get('chair'+from.i):pos;
 const rise=from?(pos.phase==='step'?pos.step*stepIn:stepIn+pos.bend*sitTime):0;
 const stop=floorNodes.get('report'+seat);
 const route=makeRoute(stations[p.i],connectPoint(start,stop.id),from,rise);
 const arrive=route.walk,depart=arrive+reportTime;
 const exit=makeRoute(stations[p.i],floorPath(stop.id,'street'),null,depart);
 route.segments.push(...exit.segments);
 route.walk=route.end=exit.walk;
 route.retreat=true;
 route.report={seat,recipient,stop,arrive,depart};
 p.route=route;p.u=0;p.dir=1;p.hold=0;p.umbrella=false
}
function reportPose(route,u){
 const {stop,seat,arrive}=route.report;
 return {x:stop.x,y:stop.y,vx:-facing(desks[seat]),vy:0,phase:'report',age:u-arrive}
}
function reportGap(p,others){
 const report=p.route.report;
 if(!report)return 0;
 let delay=0;
 for(const other of others){
   const prior=other.route.report;
   if(prior&&distance(prior.stop,report.stop)<58){
     delay=Math.max(delay,other.hold+prior.depart-other.u+.65-report.arrive)
   }
   if(other.a.id===report.recipient){
     delay=Math.max(delay,other.hold+other.route.end-other.u+.25-report.arrive)
   }
 }
 return delay
}

// A folded sheet, colored letterhead and a wax seal. No task text or
// actual messages are used. Coordinates below are local to the courier.
function reportSheet(x,y,color,scale=1){
 layer(x,y,()=>{
   ctx.scale(scale,scale);
   r(-8,-10,12,21,ink);r(-8,-6,16,17,ink);
   for(let j=0;j<4;j++)r(4,-9+j,j+1,4,ink);
   r(-7,-9,10,19,'#fff6d8');r(-7,-5,14,15,'#fff6d8');
   r(-7,8,14,2,'#ebc98e');r(-6,-8,8,3,color);
   for(let j=0;j<4;j++)r(3,-9+j,j+1,1,'#be9c73');
   for(let j=0;j<3;j++)r(-5,-3+j*3,10-j*2,1,'#756280');
   r(1,6,2,5,'#992947');r(4,6,2,6,'#ac3242');
   oval(3,5,3,3,'#9b3046');oval(3,5,2,2,'#f3534f');r(2,4,2,1,'#ffe690')
 })
}
function drawDelivery(p,t){
 const {age,vx:face}=p;
 const desk=desks[p.delivery.seat],atDesk=desk.y+53-p.y;
 const start=smooth(.12,.72,age),take=smooth(.73,receivedAt,age);
 const release=smooth(receivedAt,1.66,age),putAway=smooth(1.69,2.1,age);
 const reach=start*(1-release);
 const signal=providerColor(p.a.vendor);
 const courier=cast[p.i],skin=faces[courier[0]][0],shirt=courier[2];
 const parent=p.recipient;
 const x=14+14*start+11*take+3*putAway;
 const y=-21+(atDesk+21)*start-4*Math.sin(take*Math.PI)+4*putAway;
 layer(p.x,p.y,()=>{
   ctx.scale(face,1);
   const elbow=11+reach*5,handX=11+15*reach,handY=-18+(atDesk+23)*reach;
   for(const [w,c] of [[9,chibiInk],[5,shirt[1]]]){
     const h=Math.floor(w/2);
     line(9-h,-27-h,elbow-h,-24-h,c,w);
     line(elbow-h,-24-h,handX-h,handY-h,c,w)
   }
   if(parent){
     const owner=cast[parent.i],pull=smooth(.44,.9,age)*(1-putAway);
     const palm=42-8*pull+6*take*pull;
     round(palm-3,atDesk,11,8,chibiInk);r(palm-1,atDesk+2,8,4,faces[owner[0]][0])
   }
   if(putAway<1)reportSheet(x,y,signal,1-.94*putAway);
   round(handX-4,handY-3,9,7,chibiInk);r(handX-2,handY-2,5,4,skin);
   if(parent&&age>.73&&age<1.92){
     round(x+3,y+1,7,6,chibiInk);r(x+4,y+2,5,3,faces[cast[parent.i][0]][0])
   }
   if(age>receivedAt&&age<2.06){
     const lift=Math.round(5*smooth(receivedAt,2,age));
     for(const [x,y] of [[24,-59],[31,-66]]){
       r(x-2,y-lift,5,1,gold);r(x,y-lift-2,1,5,ivory)
     }
   }
 })
}
