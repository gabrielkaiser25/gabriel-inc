'use strict';
// Colors and pixel emblems are shared by the toolbar and the room sprites.
const vendors=['Codex','Claude','Gemini','Grok'];
const providerArt={
 Codex:{base:'#78ceff',trim:'#91f2ff',dark:'#294365'},
 Claude:{base:'#ff9b72',trim:'#ffca98',dark:'#873d36'},
 Gemini:{base:'#bc9bff',trim:'#85cbff',dark:'#6744bd'},
 Grok:{base:'#d8e1f1',trim:'#ffffff',dark:'#191c2b'}
};
function providerColor(v){return (providerArt[v]||providerArt.Codex).base}
function providerIcon(canvas,vendor){
 ctx=canvas.getContext('2d');
 const art=providerArt[vendor];
 if(vendor==='Gemini'){
   const colors=['#77caff','#82baff','#959dff','#b68aff','#d59bf9','#f7a2eb'];
   for(let j=0;j<16;j++){
     const w=[1,1,2,2,3,4,6,8,8,6,4,3,2,2,1,1][j];
     r(8-w,j,2*w,1,colors[Math.floor(j/3)])
   }
   r(13,2,5,1,art.trim);r(15,0,1,5,art.trim);r(5,7,5,2,'#efe4ff')
 }else if(vendor==='Grok'){
   oval(8,8,7,7,art.base);oval(8,8,5,5,art.dark);
   line(1,14,15,0,art.dark,2);line(2,14,16,0,art.trim,2);
   r(1,14,3,1,art.base);r(14,1,2,2,art.trim)
 }else if(vendor==='Claude'){
   for(let n=0;n<12;n++){const a=n*Math.PI/6;line(8,7,Math.round(8+6.6*Math.cos(a)),Math.round(7+6.6*Math.sin(a)), '#ff9d72',2)}
   r(4,4,10,8,'#ffb283');r(6,6,2,3,ink);r(10,6,2,3,ink)
 }else{
   round(1,3,16,12,'#72bfff');r(8,0,2,4,'#72bfff');r(6,0,6,2,'#b3efff');r(3,5,12,7,'#253657');
   r(5,7,2,3,'#9bfbf2');r(11,7,2,3,'#9bfbf2');r(4,14,3,2,'#72bfff');r(11,14,3,2,'#72bfff')
 }
}
function providerHealth(name){
 if(state.mode==='demo')return {title:'Simulated activity',demo:true};
 if(!state.live||Date.now()-state.heard>16000)return {title:state.live?'Signal lost':'Connecting…',off:true};
 const key=name.toLowerCase(),s=state.live.local?.[key];
 if(!['Gemini','Grok'].includes(name)){
   return state.live[key]?{title:'Connected'}:{title:'Unavailable',off:true,limited:true}
 }
 const fallback=name==='Grok'?'No Grok host':'No Antigravity host';
 const labels={connected:'Connected',delayed:'Delayed report',toolsOnly:'Local tools only',
               uncertain:'Unconfirmed status',closed:fallback,offline:'Unavailable'};
 const status=s?.state||'offline';
 const recent=s?.recent&&!s?.tools&&status==='connected';
 return {title:recent?'Recent update':labels[status]||'Unavailable',
         warn:recent||['uncertain','toolsOnly','delayed'].includes(status),
         off:['closed','offline'].includes(status),
         limited:['offline','toolsOnly','uncertain'].includes(status),signal:s}
}
function displayProviders(){
 for(const v of vendors){
   const el=$(v.toLowerCase()),health=providerHealth(v),count=state.agents.filter(a=>a.vendor===v).length;
   $('num'+v).textContent=count?String(count):health.off?'–':health.warn?'?':'0';
   el.classList.toggle('hint',!!health.warn);
   el.classList.toggle('unavailable',!!health.off&&!count);
   const desc=(v==='Claude'&&count&&!health.demo?claudeBreakdown(state.agents.filter(a=>a.vendor===v)):count+' detected')+' · '+health.title;
   el.title=v+' · '+desc+' · Show details';
   el.setAttribute('aria-label',v+', '+desc)
 }
}
// A chat keeps its number across polls, seat changes and trips to Demo.
// The UI never needs to print the underlying session identifier.
const chatNumbers=new Map();
function linkClaudeChats(agents,numbers){
 const children=new Map();
 for(const a of agents)if(a.parentId)children.set(a.parentId,(children.get(a.parentId)||0)+1);
 for(const a of agents){
   if(a.vendor!=='Claude')continue;
   const key=a.parentId||a.id;
   if(!numbers.has(key))numbers.set(key,numbers.size+1);
   a.chatLabel='Chat '+numbers.get(key);
   a.childCount=children.get(a.id)||0
 }
}
function claudeBreakdown(list){
 const subs=list.filter(a=>a.parentId).length,cli=list.filter(a=>a.id.startsWith('p-')).length;
 const count=(n,label)=>n+' '+label+(n===1?'':'s');
 return [count(list.length-subs-cli,'chat'),count(subs,'subagent'),cli&&count(cli,'CLI task')].filter(Boolean).join(' · ')
}
function claudeRoster(list){
 const teams=new Map();
 for(const a of list){
   const id=a.parentId||a.id;
   if(!teams.has(id))teams.set(id,{children:[]});
   const team=teams.get(id);
   if(a.parentId)team.children.push(a);else team.lead=a
 }
 const summary=el('p','claudeSummary',(state.panel.vendor?'':'Claude · ')+claudeBreakdown(list));detail.append(summary);
 for(const [id,{lead,children}] of teams){
   const agent=lead||children[0],cli=id.startsWith('p-');
   const team=el('section','claudeTeam'),title=el('div','teamTitle');
   const titleText=[cli?'CLI task':agent.chatLabel,agent.project].filter(Boolean).join(' · ');
   title.append(el('span','',titleText));
   if(children.length)title.append(el('span','',children.length+' subagent'+(children.length===1?'':'s')));
   team.append(title);
   if(!lead)team.append(el('small','idleChat','Parent chat idle · no desk'));
   for(const a of lead?[lead,...children]:children){
     const i=state.slots.indexOf(a);
     const desk=seatName(i);
     const btn=el('button','entry'+(a.parentId?' childWorker':''));
     const role=a.parentId?'Subagent':cli?'CLI task':'Main chat';
     const name=(prefs.titles&&a.name)||(!a.parentId&&!cli?role:nameOf(a));
     const label=el('span','',name);
     label.append(el('small','',(name===role?'':role+' · ')+desk));
     btn.append(label,el('span',a.status,a.status));
     btn.onclick=()=>show({kind:'agent',id:a.id});
     team.append(btn)
   }
   detail.append(team)
 }
}
function providerDetails(name){
 const h=providerHealth(name);
 if(h.demo)return;
 const s=h.signal;
 row(name==='Gemini'?'Antigravity':'Grok local host',h.title,h.off||h.warn?'waiting':'working');
 if(s&&!h.off)row('Local tool groups',String(s.tools||0));
 if(name==='Gemini'){
   if(s?.sessions!=null)row('Active session signals',String(s.sessions));
   p('A recent Antigravity turn or a recognized local task can occupy a desk. A running command keeps the desk while Gemini reports idle. Normal Gemini chats and cloud-only work can be missed.')
 }else{
   if(s?.reported!=null){
     row('Delayed turn count',String(s.reported));
     row('Host sample',new Date(s.sampledAt*1000).toLocaleTimeString([],{hour:'2-digit',minute:'2-digit',second:'2-digit'}))
   }
   if(s?.recent&&!s?.tools)p('A session just changed. This can indicate a start or a finish.');
   p('Grok’s counter can lag by minutes. Local commands share one desk per Grok host. A delayed count or a session update alone never occupies a desk. Cloud-only work can be missed.')
 }
}
function drawMark(v,signal){
 if(v==='Gemini'){
    const shades=['#84d8ff','#a1baff','#d8b1ff','#eb9ced'];
    for(let i=0;i<12;i++){
      const radius=[1,1,1,2,4,6,5,3,2,1,1,1][i];
      r(20-radius,40+i,2*radius,1,shades[Math.floor(i/3)])
    }
    r(23,40,4,1,'#e5e3ff');r(24,39,1,4,'#e5e3ff')
 }else if(v==='Grok'){
    oval(20,46,6,6,'#161b2a');oval(20,46,5,5,signal);oval(20,46,4,4,'#171c28');
    line(15,50,24,41,'#292d41',2);line(16,50,25,40,'#f3f6ff',1)
 }
}
