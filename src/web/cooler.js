'use strict';
// Local set dressing. No transcripts, prompts or model requests enter this scene.
const exchanges=[
 ['Did the cat get a raise?','Two extra naps a day.','I should ask for one.'],
 ['Who warmed my chair?','A small orange colleague.','Employee of the month.'],
 ['Fancy a coffee?','I just had three.','So that’s a yes?'],
 ['Nice view today.','I saw a bird out there.','So did the cat.'],
 ['Is that your mug?','The one with the duck?','That’s the duck’s mug.'],
 ['Where’s the laser pen?','The cat hid it.','He’s learning.'],
 ['What’s for lunch?','Something with noodles.','Save me a seat!'],
 ['Hear that purring?','That’s the server rack.','It sounds happy.'],
 ['Is it Friday yet?','Ask the wall clock.','It’s giving me the time.'],
 ['Who ate my toast?','I saw crumbs by the rug.','We have a suspect.'],
 ['That plant looks taller.','I read it the changelog.','It likes new features.'],
 ['Any plans after work?','A walk by the river.','Count me in.'],
 ['Do you play chess?','Only against the cat.','He knocks the pieces off.'],
 ['Sparkling or still?','Surprise me.','Still. With one bubble.'],
 ['You brought cookies?','There’s one left.','Let’s split it.'],
 ['How’s the new chair?','It spins really well.','I noticed.']
];
const weatherChats={
 Clear:[['Lunch in the sun?', 'By the river?', 'I’ll bring the oranges.'],['Look at that blue sky!', 'Who ordered the sun?', 'The cat, obviously.']],
 Clouds:[['That cloud looks familiar.', 'A little orange cat?', 'Now I see two.']],
 Overcast:[['Quite grey out there.', 'Good day for a puzzle.', 'Or a second pastry.']],
 Wind:[['Did you hear that gust?', 'My hair did.', 'It suits you!']],
 Fog:[['Where did the city go?', 'Behind the fog.', 'I can still see the cat.']],
 Rain:[['Who’s on rain duty?', 'The cat, of course.', 'He takes it seriously.'],['Share my umbrella?', 'Only if we skip puddles.', 'No promises.'],['Can you hear the rain?', 'Sounds like typing.', 'Even the sky is busy.']],
 Drizzle:[['Just a little drizzle.', 'Still bringing a coat?', 'And a tiny one for him.']],
 Storm:[['That sky looks dramatic.', 'Indoor picnic?', 'I’ll bring the blanket.']],
 Snow:[['Snow in Lisbon?', 'Look at the rooftops!', 'Get the camera!']]
};
function breakChat(topic,kind){
 const lines=weatherChats[kind];
 return lines&&topic%2===0?lines[(topic/2)%lines.length]:exchanges[topic]
}
const coolerOffset=333;
const coolerSeats=['cooler','water'].map((node,side)=>{
 const {x,y}=floorNodes.get(node);
 const route=makeRoute(null,floorPath('street',node));
 return {x,y,side,route}
});
const coolerOpen=date=>date.getHours()>=8&&date.getHours()<20;
const turnTicks=24,chatTicks=120;
// The far guest arrives first and leaves last. Reverse the same walk
// when a break ends early, even if the pair is still in the hallway.
const coolerPace=.84;
const coolerWalkMs=Math.ceil(coolerSeats[1].route.walk*1000/coolerPace)+550;
class WaterCooler {
 constructor(random=Math.random){
   this.random=random;this.reset()
 }
 reset(){
   this.mode=null;this.open=false;this.day='';this.last=0;this.nextAt=0;this.guests=[];
   this.seatedAt=0;this.leaveAt=0;this.line='';this.speaker=-1;this.start=null;this.topic=0;this.chat=null
 }
 get pair(){return this.guests.map(g=>g.i)}
 wait(low,high){return 1000*(low+Math.floor(this.random()*(high-low+1)))}
 position(guest,now){
   const {x,y,side,route}=coolerSeats[guest.side];
   const away=Math.max(this.seatedAt-now,now-this.leaveAt)-side*550;
   if(away<=0)return {x,y,traveling:false};
   const u=Math.max(0,route.walk-away*coolerPace/1000);
   return {...pathPose(route,u,now<this.seatedAt?1:-1),dist:u*strideSpeed,traveling:true}
 }
 departures(mode,date,enabled){
   const origin=new Map(),now=date.getTime();
   if(mode===this.mode&&enabled&&coolerOpen(date)&&date.toDateString()===this.day&&now<this.leaveAt+coolerWalkMs){
     for(const g of this.guests){
       const point=this.position(g,now);
       if(point.y<H+65)origin.set(g.i,point)
     }
   }
   return origin
 }
 next(t){
   if(this.guests.length!==2||this.start===null)return;
   this.start=t;this.chat=null;this.topic=(this.topic+1)%exchanges.length
 }
 scheduleGap(now){
   this.guests=[];this.start=null;
   this.nextAt=now+this.wait(8*60,18*60)
 }
 begin(now,close,free,mode){
   // Reserve enough time to walk in and out on either side of the full visit.
   const max=Math.min(300,Math.floor((close-now-2*coolerWalkMs)/1000));
   if(max<120){this.nextAt=close;return}
   if(free.length<2){this.nextAt=now+this.wait(60,180);return}
   this.guests=[0,1].map(side=>({side,i:free.splice(Math.floor(this.random()*free.length),1)[0]}));
   this.seatedAt=now+coolerWalkMs;
   this.leaveAt=this.seatedAt+this.wait(120,max);
   this.start=null;
   this.chat=null;this.topic=mode==='demo'?0:Math.floor(this.random()*8)*2
 }
 update(t,date,mode,enabled,animate,slots,crew){
   this.line='';this.speaker=-1;
   if(!enabled||!coolerOpen(date)){if(this.open)this.reset();return}
   const now=date.getTime(),day=date.toDateString();
   if(!this.open||mode!==this.mode||day!==this.day||now<this.last){
     this.reset();this.mode=mode;this.day=day;this.open=true;
     this.nextAt=now+(mode==='demo'?this.wait(4,9):this.wait(60,300))
   }
   this.last=now;
   if(this.guests.length&&now>=this.leaveAt+coolerWalkMs)this.scheduleGap(now);
   if(!this.guests.length&&now<this.nextAt)return;
   const occupied=new Set();
   slots.forEach((a,i)=>{if(a)occupied.add(i)});
   for(const person of crew.people.values()){
     occupied.add(person.i);
     // A transferred worker keeps the same clothes and face between departments.
     if(person.art!=null)occupied.add(person.art)
   }
   if(!this.guests.length){
     // Let an arriving shift clear the front rug first.
     if(animate&&[...crew.people.values()].some(p=>p.dir===1&&p.route===routes[p.i]&&p.u<1.2))return;
     const close=new Date(now).setHours(20,0,0,0);
     const free=desks.map(d=>d.i).filter(i=>!occupied.has(i));
     this.begin(now,close,free,mode)
   }
   if(!this.guests.length)return;
   // Work takes priority. A called worker walks from their actual position.
   // Their partner heads out instead of starting another back-to-back chat.
   if(this.guests.some(g=>occupied.has(g.i))){
     this.guests=this.guests.filter(g=>!occupied.has(g.i));
     if(!this.guests.length){this.scheduleGap(now);return}
     if(now<this.leaveAt){
       this.leaveAt=now-Math.max(0,this.seatedAt-now);this.seatedAt=this.leaveAt
     }
   }
   if(now<this.seatedAt||now>=this.leaveAt||this.guests.length<2){this.start=null;return}
   if(this.start===null)this.start=t;
   const elapsed=Math.max(0,t-this.start);
   if(elapsed>=chatTicks){
     const n=Math.floor(elapsed/chatTicks);
     this.chat=null;this.start+=n*chatTicks;this.topic=(this.topic+n)%exchanges.length
   }
   const beat=Math.max(0,t-this.start),line=Math.floor(beat/turnTicks);
   this.speaker=animate&&line<3&&beat%turnTicks<22?(line+this.topic)%2:-1;
   if(!this.chat)this.chat=breakChat(this.topic,typeof weather==='undefined'?'None':weather.kind);
   this.line=this.speaker>=0?this.chat[line]:''
 }
}
const liveCooler=new WaterCooler();
let cooler=liveCooler;
function coolerAgent(i,j,t,room,animate){
 const {x,y}=coolerSeats[j],s=j===0?1:-1;
 const [tone,,shirt]=cast[i],skin=faces[tone][0],[lit,base,shade]=shirt;
 const talking=room.speaker===j;
 const beat=(t-room.start)%chatTicks;
 const tip=animate&&!talking&&beat>0&&((beat+j*28)%56);
 const sip=tip?smooth(31,35,tip)*(1-smooth(41,45,tip)):0;
 const nod=!animate?0:talking&&t%8<3?1:!talking&&beat%24>=16&&beat%24<=18?2:0;
 const laugh=animate&&beat>68&&beat<79;
 const bounce=laugh&&t%4<2?-2:0;
 const wave=talking?Math.round((1+Math.sin(t*.8))*2):0;
 const liner=chibiInk,accent=j?'#ffa36e':'#8cddff';
 layer(x,y,()=>{
   ctx.scale(s,1);
   oval(1,0,15,3,'#48253c88');
   for(const k of [-1,1]){
     const fx=k*6;
     box(fx-4,-16,10,14,'#55537b',liner,2);r(fx-2,-10,5,3,'#716c97');
     round(fx-5,-6,13,7,liner);r(fx-3,-5,9,3,'#77749a');r(fx-3,-2,9,1,ivory)
   }
   layer(0,bounce,()=>{
     round(-12,-34,24,22,liner,3);r(-10,-31,20,16,base);r(-10,-18,20,3,shade);
     r(-9,-30,18,3,lit);r(-6,-27,2,8,shade);
     line(-5,-30,0,-23,liner);line(6,-30,0,-23,liner);box(-3,-24,7,7,accent);r(-1,-22,3,1,ivory);
     round(-15,-29,9,14,liner);r(-13,-27,5,9,base);r(-13,-21,5,3,lit);
     round(-14,-18,8,6,liner);r(-12,-17,4,3,skin);
     layer(22+nod,-76+nod,()=>head(i,t,accent,false,laugh?'happy':talking&&t%4<2?'talk':false));
     // A cup follows the hand during sips and conversational gestures.
     const hx=16-Math.round(6*sip),hy=-19-Math.round(12*sip)-wave;
     for(const [w,c] of [[8,liner],[5,base]]){
       const h=Math.floor(w/2);
       line(9-h,-26-h,12-h,-19-h,c,w);line(12-h,-19-h,hx-h,hy-h,c,w)
     }
     round(hx-4,hy-3,8,7,liner);r(hx-2,hy-2,4,4,skin);
     box(hx-1,hy-8,8,10,ivory,liner);r(hx-2,hy-8,10,3,liner);r(hx-1,hy-7,8,1,ivory);
     r(hx,hy-4,6,3,j?'#f69265':'#65bed5');r(hx+5,hy-5,1,6,'#a69697')
   })
 })
}
function drawCooler(t,now){
 const ready=state.mode==='demo'||!!state.live;
 cooler.update(t,now,state.mode,prefs.cooler&&ready,prefs.animate,state.slots,traffic);
 const bubble=$('smallTalk'),show=!!cooler.line&&prefs.bubbles;
 layer(coolerOffset,0,()=>{
   box(350,65,20,10,'#323044','#554956');
   ctx.save();ctx.translate(352,66);ctx.scale(.72,.85);
   word(0,0,cooler.open?'IDLE':'REST',cooler.open?mint:'#c8bbd4');
   ctx.restore();
   for(const [k,dx] of [[0,0],[1,4],[2,2]]){
     const y=34-(Math.floor(t/3)+k*4)%16;
     r(358+dx,y,2,2,'#abf7ff');r(358+dx,y,1,1,ivory)
   }
 });
 const walkers=[];
 for(const guest of cooler.guests){
   const pos=cooler.position(guest,now.getTime());
   if(pos.traveling&&prefs.animate){
     const a={id:'break-'+guest.side,vendor:guest.side?'Claude':'Codex'};
     walkers.push({...pos,i:guest.i,a})
   }else if(!pos.traveling)coolerAgent(guest.i,guest.side,t,cooler,prefs.animate)
 }
 if(bubble.hidden===show)bubble.hidden=!show;
 if(show&&bubble.textContent!==cooler.line)bubble.textContent=cooler.line;
 if(show)bubble.classList.toggle('reply',cooler.speaker===1);
 const area=$('coolerZone'),canTalk=cooler.start!==null&&prefs.animate&&prefs.bubbles;
 const label=canTalk?'Water cooler · Next conversation':!cooler.open?'Water cooler · 8 AM to 8 PM':'Water cooler · Between visits';
 if(area.title!==label){area.title=label;area.setAttribute('aria-label',label)}
 if(area.disabled===canTalk)area.disabled=!canTalk;
 return walkers
}
