'use strict';
// The center pane of the right window is clear of the books and planter.
const perch={x:520,y:69};
function pathToWindow(c){return walkTour(c,[['perch',0,'jump']])}
function catWeather(c,wet){
 if(wet&&!c.raining){
   c.curious=true;c.turnsInRain=0
 }
 c.raining=wet;
 if(!wet){
   c.curious=false;
   if(c.phase==='watch')c.set('down',7);
 }
 if(c.curious&&!c.greeting&&!c.waitHello){
   if(c.phase==='nap')c.wake(0);
   if(c.phase==='walk'||c.phase==='sit'){
     c.curious=false;c.toGlass=true;c.path=pathToWindow(c);c.set('walk')
   }else if(['up','down','watch'].includes(c.phase))c.curious=false
 }
}
function windowStep(c){
 const p=clamp(c.age/c.next);
 if(c.phase==='watch'){
   if(c.age>=c.next||!c.raining)c.set('down',7);
   return
 }
 const up=c.phase==='up',a=up?p:1-p;
 c.y=Math.round(93-24*a-9*Math.sin(a*Math.PI));
 if(p>=1){
   if(up){
     c.y=perch.y;c.set('watch',8*(23+Math.floor(Math.random()*11)))
   }else{
     c.y=93;c.toGlass=false;
     c.path=walkTour(c,[['bed']]);
     c.set('walk')
   }
 }
}
function sillTail(t){
 // A soft hook hangs down over the sill. The tip twitches independently.
 const swing=Math.sin(t*.16),flick=Math.sin(t*.41);
 const knots=[[-5,-4],[-11,0],[-13,4],[-13+swing*3,11],[-11+swing*5,15],[-7+swing*6,16],[-5+swing*6,14+2*flick]];
 for(const size of [5,3]){
  const off=Math.floor(size/2);
  for(let k=1;k<knots.length;k++){
    const [x,y]=knots[k-1],[u,v]=knots[k];
    line(x-off,y-off,u-off,v-off,size===5?ink:k===6?cream:k%2?fur:russet,size)
  }
 }
}
function drawnDrop(x,y){
 r(x,y-8,1,7,'#c7ebff98');r(x-1,y-4,2,4,'#e3faffad');
 oval(x,y,3,3,'#345e88');oval(x,y,2,2,'#90dcff');r(x-1,y-1,2,2,'#fffafa');r(x+1,y+1,1,1,'#468abe')
}
function catAtWindow(c){
 const t=c.age;
 if(c.phase!=='watch'){
   const up=c.phase==='up';
   oval(520,93,8,2,'#502f453d');
   layer(c.x,c.y,()=>{
      line(-2,-6,-5,3,ink,4);line(-1,-6,-4,4,fur,2);
      oval(0,-10,6,9,ink);oval(0,-10,5,8,fur);
      for(const x of [-5,3]){r(x,-4,3,5,ink);r(x+1,-4,1,4,cream)}
      r(-4,-9,9,2,russet);r(-3,-6,7,1,russet);
      catHead(0,-18,false,false,up)
   });
   return
 }
 const interval=42,a=t%interval,count=Math.floor(t/interval);
 const side=[1,-1,1,1,-1,-1][count%6],reach=smooth(18,25,a)*(1-smooth(28,35,a));
 const look=smooth(2,12,a)*(1-smooth(30,40,a));
 const tx=side*16,ty=-23;
 const headX=Math.round(side*(look+1.6*reach)),headY=-19-Math.round(3*reach)+Math.round(look*2);
 layer(c.x,c.y,()=>{
   // The paw and the bead use the same point to keep contact exact.
   if(a<26){
     const y=-36+Math.round(13*smooth(4,25,a));
     clip(-22,-40,44,40,()=>{
       if(a<4){r(tx,-39,2,2+a,'#a4dcfc');r(tx,-39,1,a+1,ivory)}
       else drawnDrop(tx+Math.round(side*(1-smooth(4,22,a))),y)
     })
   }else if(a<34){
     const k=a-26;
     for(const [dx,dy] of [[-1,-1],[1,-1],[.5,-1.7],[1.4,0],[-.6,.6]]){
       r(tx+dx*(2+k),ty+dy*(2+k)+.14*k*k,k<4?2:1,2,ivory)
     }
   }
   oval(0,-1,13,3,'#55253b70');
   sillTail(c.tail);
   oval(0,-7,9,8,ink);oval(0,-7,8,7,'#d87338');
   oval(0,-10,7,8,ink);oval(0,-10,6,7,fur);
   r(-5,-13,11,3,cream);r(-5,-10,11,2,'#218b87');r(-4,-10,7,1,mint);
   r(-5,-8,3,2,russet);r(3,-8,3,2,russet);r(-3,-5,7,2,russet);
   for(const s of [-1,1]){
     round(s*7-3,-5,6,6,ink,1);r(s*7-2,-4,4,3,cream);
     const f=s===side?reach:0;
     if(f>.02){
       const x=Math.round(7*s+9*s*f),y=Math.round(-5-18*f);
       for(const [size,col] of [[5,ink],[3,fur]])line(s*5-(size>>1),-10-(size>>1),x-(size>>1),y-(size>>1),col,size);
       oval(x,y,3,3,ink);oval(x,y,2,2,cream);
       if(f>.8){r(x-1,y-1,2,2,'#f49381');r(x-1,y-2,1,1,ivory)}
     }
   }
   // Back view with swivelling ears, then a glance into the room.
   if(a>=34&&count%2===1){
     layer(0,-19,()=>{ctx.scale(-side*1.35,1.35);catHead(0,0,true,a===36)});
   }else layer(headX,headY,()=>{
     const twitch=a===28||a===29?1:0;
     round(-9,-7,19,15,ink,4);round(-8,-6,17,13,'#ed8544',3);
     for(let s of [-1,1]){
       let x=s<0?-8:3,y=-11+(s===side?twitch:0);
       r(x,y,6,8,ink);r(x+1,y+1,4,7,fur);r(x+2,y+2,2,3,'#f48b75');
       r(s<0?-7:4,-3,4,2,russet);r(s<0?-8:5,1,4,1,russet)
     }
     r(-6,-5,13,8,fur);
     for(const x of [-4,0,4])r(x-1,-6,2,x===0?6:4,russet);
     r(-4,4,9,2,'#ffa553');
     if(look>.7){
       r(side>0?7:-8,-2,2,3,ink);r(side>0?8:-9,1,2,2,cream);
       r(side>0?9:-12,3,3,1,'#ffecb78c')
     }
   });
   if(c.affection>0)layer(-9,-13,()=>floatingHeart(.24+(13-c.affection)*.06))
 })
}
