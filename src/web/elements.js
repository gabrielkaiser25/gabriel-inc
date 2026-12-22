'use strict';
// All outdoor layers are composited behind the real window frames, lamps,
// books and sill. An opaque wall clips every effect outside the two panes.
function weatherLight(base,w){
 if(w.kind==='None')return base;
 const night=base.night;
 const gray=['5a7495','7899b8','a0b7cb','cad6d8'].map((col,i)=>mix(col,['111632','1c2847','2b3c58','3a4d6c'][i],night).slice(1));
 const strength=clamp(w.shade*1.52+(w.fog ? 0.15:0));
 const palette=base.palette.map((color,i)=>{
   let shifted=color;
   if(i<10)shifted=mix(color.slice(1),gray[Math.floor(i/3)],strength);
   if(i>=10&&i<16)shifted=mix(color.slice(1),gray[1],strength*.4);
   if(w.storm&&i<16)shifted=mix(shifted.slice(1),'15172e',.39);
   if(w.fog&&i<16)shifted=mix(shifted.slice(1),night>.5?'697591':'c3d4d7',i<12 ? 0.76:i<14 ? 0.57:.25);
   return shifted
 });
 return {...base,palette}
}
function driftClouds(t){
 const w=weather,night=light.night;
 const cover=w.kind==='None' ? 0.41:w.cloud;
 if(cover<.06)return;
 const prev=seed;seed=921;ctx.save();
 const sign=w.drift<0?-1:1;
 const speed=sign*(.09+Math.abs(w.drift)*.9+w.wind*.008);
 const shade=w.fog?'#e7e8df':w.storm?'#253451':cover>.8?(night>.45?'#3b466b':'#8c9fb7'):light.palette[17];
 for(let j=0;j<Math.ceil(cover*42);j++){
   const k=j%3;
   const x=((rnd(840)+t*(.55+k*.24)*speed)%840+840)%840-65;
   const y=18+rnd(26),b=8+rnd(19);
   ctx.globalAlpha=(.46+k*.14)*(1-night*.54);
   r(x-17,y,b+32,3,shade);r(x-7,y-4,b+15,5,shade);r(x,y-7,b,4,shade);
   r(x+b+14,y+3,28,1,shade);
   ctx.globalAlpha*=.55;r(x-6,y-4,b+12,1,night>.5?'#b4b1d5':'#fffdf9')
 }
 ctx.restore();seed=prev
}
function stormPulse(t){
 if(!weather.storm||!prefs.animate||!prefs.lightning)return 0;
 // One low-contrast, slow pulse, spaced well apart. Never strobe.
 const phase=(t+89)%144;
 return smooth(0,3,phase)*(1-smooth(3,10,phase))
}
function beyondGlass(t,city){
 const w=weather,lightning=stormPulse(t);
 driftClouds(t);
 if(lightning){
   ctx.save();ctx.globalAlpha=.46*lightning;
   for(const [x,y,a,b] of [[225,16,215,29],[215,29,220,29],[220,29,207,47],[219,24,229,32]])line(x,y,a,b,'#eff7ff',1);
   ctx.restore()
 }
 ctx.drawImage(city,0,0);
 if(w.fog){
   ctx.save();ctx.globalAlpha=.43;
   for(let j=0;j<5;j++){
     const y=27+j*10+Math.round(Math.sin(t*.035+j)*2);
     r(0,y,W,6,light.night>.5?'#70789747':'#eaf5f757');
     for(let k=0;k<8;k++)r(((k*103+Math.floor(t*.6)+j*57)%840)-90,y-2,85,3,'#e5e9f435')
   }
   ctx.restore()
 }
 if(lightning){ctx.save();ctx.globalAlpha=lightning*.3;r(0,0,W,80,'#ebf3ff');ctx.restore()}
 if(!w.wet&&!w.snow)return;
 const before=seed;seed=153;
 for(const [start,span] of [[112,203],[452,146]]){
   const strength=w.wet?w.rain:w.snow;
   const count=Math.floor(span*(.17+.52*strength));
   for(let j=0;j<count;j++){
      const v=.65+rnd(60)/100;
      const travel=t*(w.snow?1.12:5+strength*4)*v+rnd(96);
      const y=Math.floor(travel%96)-8;
      const x=start+Math.floor(((rnd(span)+travel*w.drift*.56+(w.snow?Math.sin(t*.17+j)*4:0))%span+span)%span);
      const length=(2+rnd(5)+strength*3)*v;
      if(w.snow){r(x,y,j%3?1:2,j%3?1:2,'#fffaffd0');continue}
      const c=j%4===0?'#ecfaffc4':j%3?'#d7f0ff8c':'#88bcdd88';
      line(x,y,x+Math.round(w.drift*length*.56),y+Math.floor(length),c)
   }
   if(!w.wet)continue;
   // Beads stick, then leave a thin trail as they slide down the glass.
   for(let j=0;j<span/8;j++){
     const x=start+4+rnd(span-9),delay=rnd(56),age=(t+delay)%56;
     const y=19+rnd(20)+Math.floor(Math.max(0,age-24)**2*.052);
     if(y>76)continue;
     r(x,y-6,1,7,'#ebfaff36');r(x-1,y,3,2,'#35557683');r(x,y-1,2,2,'#e7f8ffcc');r(x,y+1,1,1,'#a1d9ff')
   }
 }
 seed=before
}
function interiorWeather(t){
 const w=weather,n=light.night;
 if(w.kind==='None')return;
 ctx.save();
 // Gently drifting shade below the windows.
 const shift=Math.floor(Math.sin(t*.014)*68);
 if(w.cloud>.18&&w.cloud<.84&&n<.8)for(const x of [118,441]){
    ctx.globalAlpha=.045*w.cloud;
    for(let k=0;k<4;k++)for(let y=102;y<376;y+=2)r(x+shift+Math.floor((y-102)*.27)+k*13,y,104,2,'#2c3c6b')
 }
 if(w.wet&&n>.12){
    const before=seed;seed=445;
    for(const x of [122,158,195,222,256,292,467,501,532,560]){
      const col=x%3===0?'#fda373':x%3===1?'#81ddff':'#dd9de5';
      for(let j=0;j<18;j++){
        ctx.globalAlpha=n*(.06+rnd(18)/100)*(.76+.24*Math.cos(t*.32+x+j));
        r(x+rnd(7)-4,81+j,3+rnd(13),1,col)
      }
    }
    seed=before
 }
 const flash=stormPulse(t);
 if(flash){ctx.globalAlpha=.074*flash;r(0,0,W,H,'#dae9ff')}
 ctx.restore()
}
function temperatureLight(){
 const {night}=light;
 if(night<.05)return;
 ctx.save();ctx.globalAlpha=.06*night;oval(395,41,20,24,'#7be0ff');ctx.restore()
}
function drawUmbrella(p,t){
 if(!p.umbrella||p.dir!==1||p.phase!=='walking'||p.y<407)return;
 // Fold the canopy just past the entrance rug. The tips shed a few drops.
 const open=smooth(106,68,p.dist);
 const sign=p.x<W/2?-1:1,body=providerColor(p.a.vendor);
 if(p.dist>129)return;
 const y=-73+Math.round(39*(1-open)),x=sign*Math.round(6+16*(1-open));
 layer(p.x,p.y,()=>{
   if(open>.12){
     line(11*sign,-24,x,y,'#2e2c47',3);line(11*sign+1,-24,x+1,y,'#d3c7b1',1)
   }
   const radius=4+Math.round(open*26),h=15+Math.round(8*(1-open));
   layer(x,y,()=>{
     r(-1,-3,3,5,ink);
     for(let j=0;j<h;j++){
       const f=(j+1)/h,span=Math.max(2,Math.round(radius*Math.sqrt(1-(1-f)**2)));
       r(-span,j,span*2+1,1,ink);
       r(-span+2,j,span*2-3,1,body);
       r(-Math.floor(span*.52),j,Math.max(1,Math.floor(span*.65)),1,'#fff0cda0');
       r(Math.floor(span*.45),j,Math.max(1,Math.floor(span*.5)),1,'#43266255')
     }
     r(-radius,h,2*radius,2,ink);for(let n=-2;n<=2;n++)r(Math.round(n*radius/2)-1,h+1,3,2,ink);
     r(-4,1,9,1,ivory);
     if(open<.15){r(-4,12,9,3,ink);r(-2,-6,5,4,ink);r(0,-5,1,1,ivory)}
     for(let n=0;n<3;n++)r((n-1)*radius,h+4+(t+n*4)%10,1,2,'#bde6ff')
   })
 })
}
