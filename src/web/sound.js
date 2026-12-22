'use strict';
// A stereo bed of soft filtered noise and separate short impacts on the glass.
// Built only after a click. No recording, remote sound files or microphone.
const rainSound={enabled:false,volume:32,context:null,source:null,gain:null};
function rainBuffer(audio,seconds=13,random=Math.random){
 const rate=audio.sampleRate,len=Math.ceil(rate*seconds);
 const buffer=audio.createBuffer(2,len,rate);
 for(let ch=0;ch<2;ch++){
   const out=buffer.getChannelData(ch);
   let smooth=0,low=0,slow=0;
   for(let i=0;i<len;i++){
     const noise=random()*2-1;
     smooth+=(noise-smooth)*.34;low+=(smooth-low)*.042;slow+=(low-slow)*.007;
     const swell=.88+.08*Math.sin(2*Math.PI*3*i/len)+.04*Math.sin(2*Math.PI*7*i/len+ch);
     out[i]=((smooth-low)*.29+(low-slow)*.51+noise*.032)*swell
   }
   for(let j=0;j<seconds*52;j++){
     const start=Math.floor(random()*len),amp=.01+.11*random()**3,frequency=650+random()*2600;
     const decay=.004+random()*.018;
     for(let k=0;k<rate*decay*5;k++){
       const t=k/rate;
       out[(start+k)%len]+=amp*Math.min(1,t*1200)*Math.exp(-t/decay)*(.68*Math.sin(2*Math.PI*frequency*t*(1+.9*t))+.32*(random()*2-1))
     }
   }
   const edge=Math.round(.012*rate);
   for(let k=0;k<edge;k++){out[k]*=k/edge;out[len-1-k]*=k/edge}
 }
 return buffer
}
function tuneRain(){
 const {context,gain,enabled,volume}=rainSound;
 if(!context||!gain)return;
 const target=enabled&&weather.wet?(.16+.48*weather.rain)*(volume/100)**1.4:0;
 const now=context.currentTime;
 gain.gain.cancelScheduledValues(now);gain.gain.setTargetAtTime(target,now,.14);
 if(target>0&&!rainSound.source){
   const src=context.createBufferSource();src.buffer=rainBuffer(context);src.loop=true;src.connect(gain);src.start();rainSound.source=src
 }
 if(!target&&rainSound.source){
   const src=rainSound.source;src.stop(now+.85);src.onended=()=>src.disconnect();rainSound.source=null
 }
}
async function toggleRain(on){
 if(on){
   try{
     if(!rainSound.context){
       const c=new AudioContext();rainSound.context=c;rainSound.gain=c.createGain();rainSound.gain.gain.value=0;rainSound.gain.connect(c.destination)
     }
     await rainSound.context.resume()
   }catch{rainSound.enabled=false;return}
 }
 rainSound.enabled=on;tuneRain()
}
