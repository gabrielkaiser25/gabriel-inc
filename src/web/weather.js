'use strict';
// Open-Meteo's WMO codes describe model conditions in a Lisbon grid cell.
const weatherExamples={
 'Clear':[0,0,3,7,10],'Clouds':[2,0,51,14,100],'Overcast':[3,0,94,12,270],
 'Wind':[2,0,54,46,285],'Fog':[45,0,94,7,270],'Drizzle':[53,.2,85,11,245],
 'Rain':[63,1.3,96,23,260],'Storm':[95,2.4,100,41,252],'Snow':[73,.5,90,9,119]
};
function exampleSky(key){
 const [code,mm,cover,wind,direction]=weatherExamples[key];
 return {code,mm,cover,wind,direction}
}
function interpretWeather(data){
 if(!data)return {kind:'None',name:'Local sky',wet:false,cloud:0,rain:0,snow:0,wind:0,drift:.28,storm:false,fog:false,shade:0};
 const {code,mm,cover,wind,direction}=data;
 const snow=[71,73,75,77,85,86].includes(code),storm=code>=95,fog=code===45||code===48;
 const drizzle=code>=51&&code<=57;
 const wet=!snow&&(storm||drizzle||[61,63,65,66,67,80,81,82].includes(code)||mm>0);
 const rain=wet?clamp(Math.max(drizzle ? 0.2:storm ? 0.88:([65,67,82].includes(code) ? 0.84:[63,81].includes(code) ? 0.53:.31),Math.sqrt(mm)*.5),.18,1):0;
 const cloud=clamp(Math.max(cover/100,code===3 ? 0.85:code===2 ? 0.35:0,wet||snow ? 0.75:0,fog ? 0.85:0));
 const kind=storm?'Storm':snow?'Snow':wet?(drizzle?'Drizzle':'Rain'):fog?'Fog':wind>=28?'Wind':code===3||cloud>.85?'Overcast':code!==0||cloud>.22?'Clouds':'Clear';
 const name={Storm:'Thunderstorm',Snow:'Snow',Rain:code>=80?'Rain showers':'Rain',Drizzle:'Drizzle',Fog:'Fog',Wind:'Windy',Overcast:'Overcast',Clouds:cloud<.33?'Mostly clear':'Partly cloudy',Clear:'Clear'}[kind];
 const drift=-Math.sin(direction*DEG)*Math.min(1.3,wind/36);
 return {kind,name,cloud,wind,drift,wet,rain,snow:snow?clamp(.3+mm*.4):0,storm,fog,
   shade:clamp(cloud*.42+rain*.36+(storm ? 0.2:fog ? 0.22:0))}
}
let weatherPacket={status:'loading',enabled:true},weatherOverride='',weatherUntil=0;
let weather=interpretWeather(null),reading=null,feedStatus='loading',weatherKey='';
function updateWeather(){
 const now=Date.now()/1000,packet=weatherPacket;
 const record=packet.enabled&&packet.reading;
 reading=record&&record.time>=now-3600&&record.time<=now+120?record:null;
 feedStatus=record&&!reading?'unavailable':packet.status;
 if(weatherOverride&&now*1000>=weatherUntil){weatherOverride='';weatherUntil=0}
 const key=JSON.stringify([reading,weatherOverride,feedStatus]);
 if(key===weatherKey)return;
 weatherKey=key;
 weather=interpretWeather(weatherOverride?exampleSky(weatherOverride):reading);
 const temp=reading?Math.round(reading.temperature)+'°C':'—';
 const label=weatherOverride?weather.name+' preview':reading?'Lisbon · '+temp+(feedStatus==='cached'?' · Cached':''):'Lisbon · '+(feedStatus==='off'?'Off':feedStatus==='loading'?'…':'Offline');
 $('weatherText').textContent=label;
 $('weatherButton').className=weatherOverride?'sample':'';
 $('thermometer').title='Lisbon weather · '+temp+' · '+weather.name;
 $('weatherButton').title=$('thermometer').title+' · Weather by Open-Meteo';
 $('weatherReset').hidden=!weatherOverride;
 if(weatherOverride)$('weatherReset').textContent=weather.name+' preview';
 const prev=ctx;ctx=$('wxIcon').getContext('2d');ctx.clearRect(0,0,20,18);weatherIcon(1,1,weather);ctx=prev;
 tuneRain();state.redraw=true
}
window.receiveWeather=packet=>{
 if(!packet||typeof packet.enabled!=='boolean')return;
 weatherPacket=packet;updateWeather();
 if(state.panel?.kind==='weather'&&!['SELECT','INPUT'].includes(document.activeElement.tagName))drawPanel()
};
function previewWeather(name){
 if(name&&!Object.hasOwn(weatherExamples,name))return;
 if(name&&interpretWeather(exampleSky(name)).wet&&!kitty.toGlass)kitty.curious=true;
 weatherOverride=name;weatherUntil=name?Date.now()+90000:0;
 updateWeather();state.redraw=true
}
function weatherIcon(x,y,w){
 layer(x,y,()=>{
  const sky='#8fdefd',cloud=w.storm?'#9499d7':'#d7efff';
  if(w.kind==='None'){r(2,7,13,2,'#90a3b4');return}
  if(w.fog){for(let j=0;j<4;j++)r(1+j%2*3,2+j*3,12,2,cloud);return}
  if(w.kind==='Clear'||w.kind==='Clouds'||w.kind==='Wind'){
   const ax=w.kind==='Clear'?8:5,ay=w.kind==='Clear'?8:5;
   oval(ax,ay,4,4,gold);
   for(let j=0;j<8;j++){const a=j*Math.PI/4;r(ax+6*Math.cos(a),ay+6*Math.sin(a),2,2,'#ffd56d')}
   if(w.kind==='Clear')return
  }
  round(1,6,16,5,cloud,1);round(4,3,10,7,cloud);r(7,2,4,2,cloud);r(2,10,14,1,'#94b4d7');
  if(w.storm){r(8,9,4,3,gold);r(6,12,5,2,gold);r(7,14,2,2,gold)}
  else if(w.wet||w.snow)for(let k=0;k<3;k++)line(5+k*5,12,4+k*5,14,w.snow?ivory:sky,2);
  else if(w.kind==='Wind'){r(0,12,12,1,sky);r(6,15,12,1,sky)}
 })
}
function temperatureDisplay(){
 box(381,23,28,33,'#945052','#573243',1);
 box(382,24,26,30,'#25304a','#f7bc7e');
 weatherIcon(386,26,weather);
 const value=reading?String(Math.round(reading.temperature)):'';
 if(value){
   const label=value.replace('-',''),start=395-Math.floor((label.length*6+10+(value.startsWith('-')?4:0))/2);
   if(value.startsWith('-'))r(start,47,3,1,mint);
   const p=start+(value.startsWith('-')?4:0);
   word(p,44,label,mint);const u=p+label.length*6;box(u,44,3,3,'#25304a',mint);word(u+4,44,'C',mint);
   if(feedStatus==='cached')r(384,26,2,2,gold)
 }else{r(388,47,5,1,'#b3c1d5');r(396,47,5,1,'#b3c1d5')}
}
function lisbonTime(ts){return new Date(ts*1000).toLocaleTimeString('en-GB',{timeZone:'Europe/Lisbon',hour:'2-digit',minute:'2-digit'})}
function weatherPanel(){
 heading('Lisbon weather');
 const tags={off:'Off',loading:'Connecting…',live:'Live',cached:'Cached',unavailable:'Unavailable'};
 row('Open-Meteo',tags[feedStatus]||'Unavailable',feedStatus==='live'?'working':'waiting');
 if(reading){
   row(interpretWeather(reading).name,reading.temperature.toFixed(1)+' °C');
   row('Precipitation · 15 min',reading.mm.toFixed(2)+' mm');
   row('Cloud cover',reading.cover+'%');
   row('Wind',Math.round(reading.wind)+' km/h · '+['N','NE','E','SE','S','SW','W','NW'][Math.round(reading.direction/45)%8]);
   row('Model time in Lisbon',lisbonTime(reading.time))
 }else p(weatherPacket.enabled?'The office uses its local sky until a current reading is available.':'The city is using the local sky. Weather requests are off.');
 if(weatherPacket.enabled&&weatherPacket.next)row('Next check in Lisbon',lisbonTime(weatherPacket.next));
 const label=el('label','row'),input=el('input');input.type='checkbox';input.checked=weatherPacket.enabled;
 input.onchange=()=>{
   const on=input.checked;input.blur();
   if(window.webkit?.messageHandlers?.office)window.webkit.messageHandlers.office.postMessage(on?'weather-on':'weather-off');
   else window.receiveWeather({enabled:on,status:on?'unavailable':'off'})
 };
 label.append(el('span','','Refresh every 15 minutes'),input);detail.append(label);
 p('Optional Lisbon weather uses Open-Meteo’s free API for non-commercial use. Only the fixed Lisbon forecast is requested.');
 sub('Rain sounds');
 const sound=el('label','row'),enable=el('input');enable.type='checkbox';enable.checked=rainSound.enabled;
 enable.onchange=()=>toggleRain(enable.checked).then(()=>{enable.checked=rainSound.enabled});
 sound.append(el('span','','Play when it rains'),enable);detail.append(sound);
 const vol=el('label','row'),slider=el('input');slider.type='range';slider.min=0;slider.max=100;slider.step=1;slider.value=rainSound.volume;
 slider.oninput=()=>{rainSound.volume=Number(slider.value);tuneRain()};
 vol.append(el('span','','Volume'),slider);detail.append(vol);
 p('Rain is generated on this Mac. Sound starts muted each time the app opens.');
 sub('Preview for 90 seconds');
 const tip=el('button','entry rainPreview','Watch the cat in the rain  ↗');
 tip.onclick=()=>{previewWeather('Rain');closePanel()};detail.append(tip);
 const grid=el('div','weatherGrid');
 for(const key of Object.keys(weatherExamples)){
   const b=el('button','',key);b.setAttribute('aria-pressed',weatherOverride===key);
   b.onclick=()=>{previewWeather(key);closePanel()};grid.append(b)
 }
 detail.append(grid);
 if(weatherOverride){const reset=el('button','entry','End weather preview');reset.onclick=()=>{previewWeather('');closePanel()};detail.append(reset)}
 p('The wall temperature always shows Lisbon’s reading. Previews change the scene, sounds and character behavior.');
 choose('Gentle storm lighting','lightning');
 sub('About the data');
 p('The only automatic network request sends fixed Lisbon coordinates and weather fields to Open-Meteo. The app keeps the latest reading locally for up to an hour of offline display. Model estimates may differ from the view on your street.');
 const credit=el('p','credit');
 const src=el('a','','Weather data by Open-Meteo'),license=el('a','','CC BY 4.0');
 src.href='https://open-meteo.com/';license.href='https://creativecommons.org/licenses/by/4.0/';
 credit.append(src,' · ',license,'. Adapted for pixel art and sound.');detail.append(credit)
}
$('weatherButton').onclick=$('thermometer').onclick=()=>show({kind:'weather'});
$('weatherReset').onclick=()=>previewWeather('');
