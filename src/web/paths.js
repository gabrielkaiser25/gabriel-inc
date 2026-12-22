'use strict';
// Coordinates are in floor pixels, at the feet. Only walkable adjacencies
// are connected. The same doorways serve arrivals, room transfers and the cat.
const floorNodes=new Map(),edges=new Map();
function locationNode(id,x,y){
 const p={id,x,y};floorNodes.set(id,p);edges.set(id,new Set());return p
}
function joinPath(...ids){
 for(let k=1;k<ids.length;k++){
   const a=ids[k-1],b=ids[k];
   if(!edges.has(a)||!edges.has(b))throw Error('Missing floor node');
   edges.get(a).add(b);edges.get(b).add(a)
 }
}
function corridor(list){
 for(const [id,x,y] of list)if(!floorNodes.has(id))locationNode(id,x,y);
 joinPath(...list.map(row=>row[0]))
}
// The sensors, tracks and nav graph use the same centers. Wall art is
// drawn at 2x resolution with a 22-pixel offset above the scene.
const panelX=641,northY=234,southY=360;
const doorways=[
 ['studioDoor',true,false,418,524],['labDoor',true,true,418,524],
 ['studyDoor',false,false,669,805],['opsDoor',false,true,685,805]
].map(([id,upper,right,y0,y1])=>{
 const gate=locationNode(id,right?W-panelX/2:panelX/2,upper?northY:southY);
 return {id,gate,upper,right,wood:!right,y0,y1,span:(y1-y0)/2}
});
corridor([['street',384,H+72],['rug',384,468],['entry',384,426],['bedside',384,388],['south',384,southY],['center',384,278],['north',384,northY],['gallery',384,93]]);
corridor([['bedside'],['bed',400,388]]);
corridor([['sun',183,93],['benchW',184,93],['benchC',232,93],['gallery'],['benchE',469,93],['perch',520,93],['cooler',651,93],['water',731,93]]);
// Cross at right angles. Turn only after clearing the jamb and its sensor.
corridor([['north'],['studioDoor'],['studio',292,northY],['artRow',276,246],['art2',230,246],['aisle5',185,246],['art1',134,246],['aisle0',86,246]]);
corridor([['north'],['labDoor'],['lab',476,northY],['labRow',492,246],['lab1',518,246],['lab2',603,246],['aisle2',648,246],['lab3',692,246],['aisle6',738,246]]);
corridor([['south'],['studyDoor'],['study',292,southY],['studyRow',292,405],['aisle4',286,405],['study2',237,405],['sofaR',150,405],['study1',127,405],['sofaL',105,405],['aisle7',77,405],['armchair',34,405]]);
corridor([['south'],['opsDoor'],['ops',476,southY],['opsRow',476,403],['ops1',desks[3].x,403],['tableL',529,403],['aisle8',572,403],['ops2',desks[8].x,403],['tableR',643,403],['ops3',desks[9].x,403],['aisle9',745,403]]);
const visitors=['art1','lab1','lab2','ops1','study2','art2','lab3','study1','ops2','ops3'];
for(const d of desks){
 const approach=d.i===1?'lab':d.i===3?'ops':'aisle'+d.i;
 const p=floorNodes.get(approach);
 // Code is next to the upper entrance. Step straight from the landing
 // into the chair rather than walking north along the door jamb first.
 locationNode('chair'+d.i,p.x,d.i===1?p.y:d.y+66);
 joinPath(approach,'chair'+d.i)
}
for(const [n,id] of ['sofaL','benchW','tableL','sofaR','benchE','tableR','armchair','benchC'].entries()){
 const d=loungeSeats[n],at=floorNodes.get(id);
 locationNode('chair'+d.i,at.x,at.y+(d.zone==='window'?-1:6));
 joinPath(id,'chair'+d.i);
 visitors.push(id)
}
// Link each visitor stop to both ends of its existing horizontal path.
for(const d of desks){
 const v=floorNodes.get(visitors[d.i]),x=v.x+28*d.side;
 const aisle=[...floorNodes.values()].filter(q=>q.y===v.y).sort((a,b)=>a.x-b.x);
 const right=aisle.findIndex(q=>q.x>x);
 const stop=locationNode('report'+d.i,x,v.y);
 joinPath(aisle[right-1].id,stop.id,aisle[right].id)
}
const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const floorCache=new Map();
function floorPath(start,end){
 const key=start+'-'+end;
 if(floorCache.has(key))return floorCache.get(key);
 if(!edges.has(start)||!edges.has(end))throw Error('Unknown aisle '+key);
 const costs=new Map([[start,0]]),prior=new Map(),frontier=new Set([start]);
 while(frontier.size){
   let best=null;
   for(const id of frontier)if(best===null||costs.get(id)<costs.get(best))best=id;
   if(best===end)break;
   frontier.delete(best);
   for(const to of edges.get(best)){
     const cost=costs.get(best)+distance(floorNodes.get(best),floorNodes.get(to));
     if(cost<(costs.get(to)??Infinity)){
       costs.set(to,cost);prior.set(to,best);frontier.add(to)
     }
   }
 }
 if(!costs.has(end))throw Error('Disconnected floor '+key);
 const path=[];for(let p=end;p!=null;p=prior.get(p))path.unshift(floorNodes.get(p));
 floorCache.set(key,path);return path
}
function compactPath(points){
 const out=[];
 for(const point of points){
   if(!out.length||distance(point,out.at(-1))>.001)out.push(point)
 }
 return out
}
// Reroute from the current floor segment via either endpoint. A newly
// assigned job never requires a shortcut across a desk, wall or furniture.
function connectPoint(point,target){
 const {x,y}=point;
 if(point.id)return floorPath(point.id,target);
 let best=Infinity,choices=[];
 for(const [a,links] of edges)for(const b of links){
   const p=floorNodes.get(a),q=floorNodes.get(b);
   const length=distance(p,q);if(length<.1)continue;
   const f=Math.min(1,Math.max(0,((x-p.x)*(q.x-p.x)+(y-p.y)*(q.y-p.y))/length**2));
   const anchor={x:p.x+(q.x-p.x)*f,y:p.y+(q.y-p.y)*f};
   const gap=distance(point,anchor);
   if(gap<best-.01){best=gap;choices=[]}
   if(gap<=best+.01)choices.push([anchor,a])
 }
 let answer,cost=Infinity;
 for(const [anchor,id] of choices){
   const trial=compactPath([point,anchor,...floorPath(id,target)]);
   const len=trial.reduce((s,p,k)=>s+(k?distance(trial[k-1],p):0),0);
   if(len<cost){answer=trial;cost=len}
 }
 return answer
}
function walkTour(first,stops){
 let point=first;const waypoints=[];
 for(const [id,wait=0,action] of stops){
   const route=connectPoint(point,id);
   for(const node of route.slice(1))waypoints.push([node.x,node.y]);
   const end=floorNodes.get(id);
   if(route.length===1)waypoints.push([end.x,end.y]);
   waypoints.at(-1).push(wait,action);point=end
 }
 return waypoints
}
