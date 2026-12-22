// Run with Node from the extracted source tree. No GUI or live agents required.
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const assert=require('node:assert/strict');
const root=path.join(__dirname,'..','src','web');
const modules=['office','studio','lounge','sky','paths','doors','cat','window-cat','greeting','handoff','commute','cooler'];
const source=modules.map(file=>fs.readFileSync(path.join(root,file+'.js'),'utf8')).join('\n;');
const sandbox={document:{getElementById:()=>({getContext:()=>({scale(){}})})}};
const {office,cat,doors,seats,visitors,nodes,gap,point,photo}=vm.runInNewContext(source+
 '\n;({office:OfficeTraffic,cat:OfficeCat,doors:doorways,seats:stations,visitors,nodes:floorNodes,gap:openingAt,point:pathPose,photo:patPose})',sandbox);
const empty=()=>Array(seats.length).fill(null);
const slots=i=>{const a=empty();a[i]={id:'worker',vendor:'Codex',status:'working'};return a};
const crossings=new Map();
const key=(d,sign,kind)=>d.id+' '+sign+' '+kind;
const dims={studioDoor:[641,418,524],labDoor:[895,418,524],studyDoor:[641,669,805],opsDoor:[895,685,805]};
function inspect(before,after,kind){
 for(const d of doors){
   const [x,t,b]=dims[d.id];
   assert.equal(d.wood,x===641);
   const p=after.x*2,q=before.x*2,y=after.y*2+22;
   if(Math.abs(x-p)<55&&Math.abs(y-(t+b)/2)<120){
     assert(y>t+15&&y<b-15,d.id+' overlaps end stop');
     assert.equal(gap(d,[after]),1,d.id+' not open for full sprite')
   }
   const dir=q<x&&p>=x?1:q>x&&p<=x?-1:0;
   if(!dir||y<t-130||y>b+130)continue;
   assert(y>t+15&&y<b-15,d.id+' crossed wall outside track');
   assert(Math.abs(after.y-before.y)<.001,d.id+' turned in opening');
   const k=key(d,dir,kind);crossings.set(k,(crossings.get(k)||0)+1)
 }
}
for(const from of seats)for(const to of seats){
 if(from===to)continue;
 const team=new office();
 team.reconcile(slots(from.i),'test',false);
 team.reconcile(slots(to.i),'test',true);
 let prior={x:from.x,y:from.y},n=0;
 while(team.moving&&n++<480){
   team.update(1/30);
   const p=team.people.get('worker'),pos=point(p.route,p.u,p.dir);
   if(prior.phase==='walking'&&pos.phase==='walking')inspect(prior,pos,'agent');
   prior=pos
 }
 assert(team.positions().chairs[to.i]?.phase==='seated','transfer unfinished')
}
for(const seat of seats){
 const c=new cat();c.visit(seat.i);
 let n=0,arrived=false;
 while(c.phase!=='nap'&&n++<850){
   const prior={x:c.x,y:c.y};c.update(false);
   inspect(prior,c,'cat');
   const v=nodes.get(visitors[seat.i]);
   if(c.phase==='sit'&&v.x===c.x&&v.y===c.y)arrived=true
 }
 assert(arrived&&c.phase==='nap','cat visit unfinished')
}
for(const d of doors){
 for(const kind of ['agent','cat'])for(const sign of [-1,1])assert(crossings.get(key(d,sign,kind))>0,'missing '+key(d,sign,kind));
 const c=new cat();c.phase='sit';c.next=120;c.x=d.gate.x;c.y=d.gate.y;
 const team=new office(),goal=seats.find(s=>!s.lounge&&(s.x>384)===d.right&&(s.y<260)===d.upper);
 team.reconcile(slots(goal.i),'test',true);
 let pats=0;
 for(let f=0;f<380;f++){
   team.update(1/30,c);
   if(team.greeting){
     const g=photo(team.greeting);
     assert.equal(gap(d,[g,{x:g.cx,y:g.cy}]),1,'petting pause');
     pats++
   }
 }
 assert(pats>30&&!team.moving,d.id+' greeting');
 assert.equal(gap(d,[new cat()]),0,'sleeping cat')
}
console.log('Passed 306 seat transfers, 18 cat visits and four mid-door greetings. All four tracks clear in both directions for agents and cat.');
