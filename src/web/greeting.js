'use strict';
// Time in seconds. A greeting only holds the two sprites, never the task feed.
const patSeconds=1.16;
function roomForPat(person,cat,others){
 const paused={...person,hold:patSeconds};
 const remaining=person.route.end-person.u+patSeconds;
 for(const other of others){
   if(other===person||other.dir===1&&other.u>=other.route.end)continue;
   for(let at=0;at<remaining;at+=.07){
     const q=future(other,at);if(!q)continue;
     const p=future(paused,at);
     if(p&&Math.abs(q.x-p.x)<34&&Math.abs(q.y-p.y)<42)return false;
     if(at<patSeconds&&Math.abs(q.x-cat.x)<33&&Math.abs(q.y-cat.y)<28)return false
   }
 }
 return true
}
function meeting(people,cat){
 if(!cat||cat.greeting||cat.cooldown>0||!['walk','sit'].includes(cat.phase))return null;
 for(const p of people.values()){
   if(p.route.report||p.dir<0||p.greeted||p.hold>0||p.u<=0||p.u>=p.route.walk)continue;
   const pos=pathPose(p.route,p.u,1);
   if(pos.phase!=='walking')continue;
   const dx=cat.x-pos.x,dy=cat.y-pos.y;
   if(pos.y>H-5||Math.abs(dx)>29||Math.abs(dy)>12)continue;
   // Only stop for a cat within reach, ahead of the walker or right beside them.
   if(dx*pos.vx+dy*pos.vy<0&&Math.hypot(dx,dy)>13)continue;
   if(!roomForPat(p,cat,people.values()))continue;
   const face=Math.abs(dx)>3?Math.sign(dx):(pos.x<W/2?1:-1);
   const pair={person:p,cat,face,age:0};
   p.greeted=true;p.hold=patSeconds;cat.greeting=pair;
   return pair
 }
 return null
}
function endGreeting(pair){
 if(!pair)return;
 pair.person.hold=0;
 pair.cat.greeting=null;
 pair.cat.cooldown=20
}
// In a narrow aisle both take a small step sideways. The logical routes stay
// in place, so the two can resume from their exact waypoints after contact.
function patPose(pair){
 const {person,cat,face,age}=pair;
 const p=pathPose(person.route,person.u,1);
 const bend=smooth(0,.23,age)*(1-smooth(.91,patSeconds,age));
 const gap=face*(cat.x-p.x);
 const step=(29-gap)*.5*bend;
 const dy=(cat.y-p.y-1)*.5*bend;
 const stroke=(age-.23)/.68;
 const rub=(stroke>0&&stroke<1)?Math.sin(4*Math.PI*stroke):0;
 return {x:p.x-face*step,y:p.y+dy,cx:cat.x+face*step,cy:cat.y-dy,bend,rub}
}
function floatingHeart(age){
 const s=age-.19;
 if(s<0||s>.96)return;
 const pop=smooth(0,.14,s),fade=1-smooth(.73,.96,s);
 const size=pop*fade;
 const y=-26-Math.round(21*smooth(0,.92,s));
 const x=6+Math.round(2*Math.sin(s*5));
 if(size>.04){
   let pattern=['..###...###..','.##hh#.#hh##.','#hhrrr#rrrrr#','#hrrrrrrrrrr#','#rrrrrrrrrrr#','.#rrrrrrrrr#.','..#rrrrrrr#..','...#rrrrr#...','....#rrr#....','.....#r#.....','......#......'];
   if(size<.3)pattern=['.#.#.','#hrr#','.#r#.','..#..'];
   else if(size<.72)pattern=['.##..##.','#hh##rr#','#rrrrrr#','.#rrrr#.','..#rr#..','...##...'];
   const left=x-Math.floor(pattern[0].length/2);
   sprite(left,y-pattern.length,pattern,{'#':'#6d2848',h:'#fff0cc',r:'#ff4662'});
   if(s>.12&&s<.5){
     const spread=Math.round((s-.12)*11);
     for(const [a,b] of [[x-9-spread,y-10-spread],[x+9+spread,y-2+spread]]){
       r(a-1,b,3,1,gold);r(a,b-2,1,5,ivory)
     }
   }
 }
}
function drawPat(p,t,pair){
 const {x,y,cx,cy,bend,rub}=patPose(pair);
 const {face,cat,age}=pair;
 const [tone,,shirt]=cast[p.i],skin=faces[tone][0], [lit,base,shade]=shirt;
 const signal=providerColor(p.a.vendor),z=chibiInk;
 const sink=Math.round(7*bend),lean=Math.round(4*bend);
 const nod=Math.round(1.5*rub);
 // Feet planted, knees bend first, then the shoulders and head follow.
 layer(x,y,()=>{
   ctx.scale(face,1);
   oval(0,0,14,3,'#3b233274');
   for(const s of [-1,1]){
     const foot=s*6,knee=foot+Math.round(bend*5);
     line(-4+s*4,-18+sink,knee-4,-10,z,8);
     line(foot-4,-7,knee-4,-11,z,8);
     line(-2+s*4,-17+sink,knee-2,-9,'#565687',5);
     round(foot-5,-6,12,7,z,1);r(foot-3,-5,8,3,'#777297');r(foot-3,-2,8,1,ivory)
   }
   layer(lean,sink,()=>{
     round(-12,-34,24,22,z,3);r(-10,-31,20,16,base);r(-10,-18,20,3,shade);
     r(-9,-30,18,3,lit);r(-6,-27,2,8,shade);
     line(-5,-30,0,-23,z);line(6,-30,0,-23,z);box(-3,-24,7,7,signal);r(-1,-22,3,1,ivory);
     round(-14,-29,9,13,z);r(-12,-27,5,8,base);r(-12,-22,5,3,lit);
     round(-13,-20,8,7,z);r(-11,-18,4,3,skin);
   });
   layer(22+lean,-76+sink+Math.round(2*bend),()=>head(p.i,t,signal,false,age>.35&&age<.88?'happy':bend>.6))
 });
 // The tabby turns toward the hand, sits up, closes his eyes and flicks his tail.
 layer(cx,cy,()=>{
   ctx.scale(face,1);oval(2,0,13,2,'#432a4969');
   sittingCat(cat,nod,true,age>.17&&age<1.02)
 });
 // A two-part sleeve bends at the elbow. Both strokes follow the tabby's crown.
 layer(x,y,()=>{
   ctx.scale(face,1);
   const reach=Math.round(10+(face*(cx-x)-11+rub*2.7)*bend);
   const palm=Math.round(-18+(cy-y-4+nod)*bend);
   const ax=8+lean,ay=-27+sink,ex=11+lean,ey=-22+sink;
   for(const [w,col] of [[9,z],[5,base]]){
     const h=Math.floor(w/2);
     line(ax-h,ay-h,ex-h,ey-h,col,w);
     line(ex-h,ey-h,reach-h,palm-h,col,w)
   }
   r(reach-6,palm-2,4,6,lit);round(reach-4,palm-3,10,7,z,2);
   r(reach-2,palm-2,6,4,skin);r(reach-2,palm+1,6,1,faces[tone][1])
 });
 layer(cx,cy,()=>{ctx.scale(face,1);floatingHeart(age)})
}
