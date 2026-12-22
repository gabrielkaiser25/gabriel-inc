'use strict';

function logo(){
 ctx=$('brand').getContext('2d');ctx.save();ctx.scale(2,2);
 round(1,3,19,15,'#51b5a2');round(1,2,19,14,'#abf7c8');r(3,4,15,10,ink);r(6,6,2,3,mint);r(13,6,2,3,mint);r(8,10,5,1,mint);
 r(8,17,5,2,'#51b5a2');r(4,19,13,2,'#a4ebbc');r(18,2,5,1,gold);r(20,0,1,5,gold);
 ctx.restore();
 // Square, three-pixel lettering on the original baseline.
 word(58,14,'GABRIEL INC.','#795568',3);
 word(58,12,'GABRIEL INC.',ivory,3);
}
for(const v of vendors)providerIcon($('icon'+v),v);logo();
const taskMap = {
 routine_documentation:[5,'Documentation'], worklog_and_roadmap_updates:[5,'Worklog & roadmap'],
 simple_bug_fixes:[1,'Bug fix'],code_refactoring:[1,'Refactoring'],unit_test_development:[2,'Unit tests'],
 ui_styling_and_visual_adjustments:[0,'Interface styling'],folio_frontend_development:[0,'Folio frontend'],
 backend_implementation:[1,'Backend work'],api_connectors_and_importers:[6,'API & imports'],
 architecture_and_system_design:[4,'System design'],database_design_and_migrations:[3,'Database design'],
 financial_calculations:[7,'Calculations'],portfolio_performance_and_valuation:[7,'Portfolio value'],
 cost_basis_and_tax_logic:[7,'Cost basis & tax'],reconciliation_and_completeness:[7,'Reconciliation'],
 security_and_credential_handling:[8,'Security checks'],backup_and_recovery_logic:[9,'Backup & recovery'],
 deployment_preparation:[9,'Deployment prep'],post_deployment_verification:[2,'Release checks'],
 research_and_alternative_designs:[4,'Research'],exceptionally_difficult_unresolved_problems:[4,'Investigation']
};
const patterns=[
 [8,/secur|credential|password|authenticat|secret|permission|vulnera|encryption/],
 [9,/backup|deploy|recovery|restore|release|devops|infra|homelab|docker/],
 [3,/database|postgres|migration|schema|sql|data model/],
 [7,/financ|reconcil|portfolio|valuati|tax|ledger|cost basis|balance|p&l|price|accounting|trading fee/],
 [6,/import|\bapi\b|connectors?|binance|coinbase|okx|ibkr|webhook|integrat/],
 [2,/\btests?\b|verif|pytest|qa\b|coverage|regression/],
 [0,/frontend|design|\bui\b|styling|pixel|visual|layout|animation|css|interface/],
 [5,/document|worklog|roadmap|readme|handbook|writing/],
 [4,/research|architect|explor|alternativ|investigat|analy[sz]|compare|review/],
 [1,/code|fix|bug|implement|backend|refactor|build/]
];
function identify(a){
 const toolDept=desks.findIndex(d=>d.title===a.toolDesk);
 if(toolDept>=0)return {dept:toolDept,topic:a.action,method:'Local tool'};
 if(taskMap[a.task])return {dept:taskMap[a.task][0],topic:taskMap[a.task][1],method:'Review task'};
 let title=(a.name||'').toLowerCase();
 if(a.vendor==='Claude'&&a.parentId){
   // Strip an issue key before matching. A UI ticket can be backend work.
   title=title.replace(/^[a-z]{2,12}-\d+\b[\s:–-]*/,'');
   const specific=[
     [2,'Parity tests',/\bparity tests?\b/],[2,'Testing',/\btests?\b|pytest|regression/],
     [1,'Backend',/\bbackend\b/],[0,'Frontend',/\b(frontend|page|interface)\b/],
     [1,'Command line',/\bcli\b|command.line/]
   ].find(([,topic,re])=>re.test(title));
   const match=specific||patterns.find(([,re])=>re.test(title));
   if(match)return {dept:match[0],topic:specific?specific[1]:desks[match[0]].title,method:'Subagent task'};
   return {dept:1,topic:'Subagent',method:'Default desk'}
 }
 const match=patterns.find(([i,re])=>re.test(title));
 if(match)return {dept:match[0],topic:desks[match[0]].title,method:'Session title'};
 return {dept:1,topic:'General task',method:'Default desk'};
}
function sampleAgents(){
 const main=[
 ['blue','Codex','ui_styling_and_visual_adjustments','Polish the portfolio overview','Editing layout','Astra 6.3','Medium',126],
 ['peach','Claude','unit_test_development','Check the importer test suite','Reviewing tests','Opus 5.5','Medium',312],
 ['cyan','Gemini','architecture_and_system_design','Compare two storage designs','Reading docs','','',442],
 ['amber','Claude','api_connectors_and_importers','Review an API connector','Needs approval','Opus 5.5','Extra high',86],
 ['purple','Codex','financial_calculations','Validate the fee calculation','Checking totals','Astra 6.3','Extra high',202],
 ['lime','Grok','deployment_preparation','Check the deployment configuration','Checking build','','',28]
 ].map(([id,vendor,task,name,action,model,effort,age])=>({id,vendor,task,name,action,model,effort,since:Date.now()/1000-age,status:id==='amber'?'waiting':'working',project:'Demo',source:'Simulated activity'}));
 const helpers=[
   ['Claude','peach','Check regression cases','Testing'],
   ['Codex','blue','Compare color palettes','Design'],
   ['Claude','peach','Check the API contract','APIs'],
   ['Codex','purple','Check the fee rules','Finance']
 ].map(([vendor,parent,name,toolDesk],i)=>({id:'demo-worker-'+i,vendor,name,toolDesk,
    parentId:parent,status:'working',action:toolDesk,
    source:vendor+' subagent',project:'Demo',since:Date.now()/1000-95}));
 return main.concat(helpers)
}
const state={live:null,mode:'live',sample:sampleAgents(),slots:Array(stations.length).fill(null),overflow:[], agents:[], pinned:new Map(),hover:-1,previous:new Map(),panel:null,history:[],tick:0,redraw:true,heard:0};
function loadPrefs(){try{return JSON.parse(localStorage.getItem('prefs')||'{}')}catch(e){return {}}}
let prefs={lightning:!matchMedia('(prefers-reduced-motion: reduce)').matches,titles:false,bubbles:true,cooler:true,animate:!matchMedia('(prefers-reduced-motion: reduce)').matches,...loadPrefs()};
function savePrefs(){try{localStorage.setItem('prefs',JSON.stringify(prefs))}catch(e){}applyPrefs();render()}
function applyPrefs(){
 document.body.classList.toggle('minimal',!prefs.bubbles);
 $('motion').title=prefs.animate?'Pause animation':'Resume animation';
 $('motion').setAttribute('aria-label',$('motion').title);
 $('motion').querySelector('path').setAttribute('d',prefs.animate?'M5 4h3.5v12H5zM12 4h3.5v12H12z':'M5 3l12 7-12 7z')
}
function allocate(agents,old,manual){
 const slots=Array(stations.length).fill(null),others=[];
 const seat=(a,k)=>{
   if(!Number.isInteger(k)||!stations[k]||!!stations[k].lounge!==isSubagent(a)||slots[k])return false;
   slots[k]=a;return true
 };
 // Keep each seated helper in place when another one finishes or joins.
 const auto=agents.filter(a=>!seat(a,manual.get(a.id)));
 const helpers=auto.filter(a=>isSubagent(a)&&!seat(a,old.get(a.id)));
 for(const a of helpers)if(!loungeSeats.some(d=>seat(a,d.i)))others.push(a);
 const pending=auto.filter(a=>!isSubagent(a));
 const waiting=pending.filter(a=>old.get(a.id)!==a.dept||!seat(a,a.dept));
 const spill=waiting.filter(a=>!seat(a,a.dept));
 for(const a of spill.filter(a=>!seat(a,old.get(a.id)))){if(!seat(a,slots.indexOf(null)))others.push(a)}
 return {slots,others}
}
function nameOf(a){return (state.mode==='demo'||prefs.titles)&&a.name?a.name:a.method==='Default desk'?a.action:a.topic}
function caption(a,d){
 if(a.status==='waiting')return a.action;
 if(a.status==='quiet')return 'No recent signal';
 if(a.parentId)return a.topic;
 if(a.childCount)return a.childCount+' subagent'+(a.childCount===1?'':'s');
 if(a.dept!==d.i && a.method!=='Default desk')return a.topic;
 if(a.action==='Working on task' && a.method!=='Default desk')return a.topic+' task';
 return a.action
}
function fmt(n){const k=Math.max(0,Math.floor(n));return (k>=3600?Math.floor(k/3600)+'h ':'')+Math.floor(k/60%60)+'m '+String(k%60).padStart(2,'0')+'s'}
function el(tag,cls='',text){
 const node=document.createElement(tag);if(cls)node.className=cls;if(text!=null)node.textContent=text;return node
}
const buttons=desks.map(d=>{
 const b=el('button','spot'),note=el('div','bubble');
 b.style.setProperty('--tail',facing(d)>0?'30%':'70%');
 const l=el('small'),v=el('span');note.append(l,v);b.append(note);
 Object.assign(b.style,{left:(d.x-41)*100/W+'%',top:d.y*100/H+'%',width:8200/W+'%',height:8500/H+'%'});
 b.addEventListener('mouseenter',()=>{state.hover=d.i;state.redraw=true});
 b.addEventListener('mouseleave',()=>{state.hover=-1;state.redraw=true});
 b.addEventListener('click',()=>show({kind:'desk',i:d.i}));
 $('spots').append(b);return {b,note,l,v}
});
const loungeButtons=new Map(loungeSeats.map(d=>{
 const b=el('button','loungeSpot'),note=el('div','bubble');
 note.append(el('small'),el('span'));b.append(note);
 Object.assign(b.style,{left:(d.x-20)*100/W+'%',top:(d.y-46)*100/H+'%',width:4000/W+'%',height:4800/H+'%'});
 if(d.x<60)b.classList.add('edge');
 b.onclick=()=>{const a=state.slots[d.i];if(a)show({kind:'agent',id:a.id})};
 b.onmouseenter=()=>{state.hover=d.i;state.redraw=true};
 b.onmouseleave=()=>{state.hover=-1;state.redraw=true};
 $('spots').append(b);return [d.i,b]
}));
function render(finished=[]){
 const demo=state.mode==='demo';
 const fresh=Date.now()-state.heard<16000;
 const raw=demo?state.sample:fresh?state.live?.agents||[]:[];
 state.agents=raw.map(a=>({...a,...identify(a)}));
 linkClaudeChats(state.agents,demo?new Map():chatNumbers);
 const {slots,others}=allocate(state.agents,state.previous,state.pinned);
 state.slots=slots;state.overflow=others;state.previous.clear();
 for(const d of loungeSeats){
   const a=slots[d.i],b=loungeButtons.get(d.i),note=b.firstChild;
   b.hidden=!a;if(!a)continue;
   state.previous.set(a.id,d.i);
   note.className='bubble '+a.vendor.toLowerCase()+' '+a.status;
   note.firstChild.textContent=a.vendor+' • Subagent';
   note.lastChild.textContent=a.status==='working'?nameOf(a):a.action;
   b.setAttribute('aria-label',[a.vendor+' subagent',d.title,a.status,nameOf(a)].join(' · '))
 }
 traffic.reconcile(slots,state.mode,prefs.animate,cooler.departures(state.mode,new Date(),prefs.cooler),finished);
 $('shift').hidden=!demo;
 $('report').hidden=!demo||!prefs.animate||!state.sample.some(isSubagent);
 $('report').disabled=true;
 $('tour').hidden=!demo||!state.sample.length||!prefs.animate;
 $('shift').textContent=state.sample.length?'End shift':'Start shift';
 $('shift').title=state.sample.length?'Simulate the team going home':'Simulate the team arriving';
 for(const d of desks){
   const a=slots[d.i],ui=buttons[d.i];
   if(a)state.previous.set(a.id,d.i);
   ui.note.className='bubble '+(a?a.vendor.toLowerCase()+' '+a.status:'empty');
   ui.l.textContent=a?(a.vendor+(a.parentId?' • Subagent':a.source==='Local review'?' • Review':'')):'Desk '+String(d.i+1).padStart(2,'0');
   ui.v.textContent=a?caption(a,d):'Available';
   ui.b.title=a&&prefs.titles&&a.name?a.name:'';
   ui.b.setAttribute('aria-label',d.title+' · '+(a?ui.l.textContent+' · '+a.status+' · '+caption(a,d):'Free'))
 }
 displayProviders();
 for(const st of ['working','waiting','quiet'])$(st).textContent=state.agents.filter(a=>a.status===st).length;
 $('quietSlot').hidden=$('quiet').textContent==='0';
 const free=desks.filter(d=>!slots[d.i]).length;
 $('free').textContent=free;$('deskCountLabel').textContent=free===1?'desk free':'desks free';
 $('extra').hidden=!others.length;$('extra').textContent='+'+others.length+' off floor';
 $('live').setAttribute('aria-pressed',!demo);$('demo').setAttribute('aria-pressed',demo);
 const healthy=state.live?.codex&&state.live.claude&&state.live.reviews&&fresh&&!vendors.some(v=>providerHealth(v).limited);
 $('sync').textContent=demo?'Simulated activity':(!state.live?'Connecting…':!fresh?'Signal lost':healthy?'Live · Every 3s':'Limited signal');
 $('info').className=demo?'sample':healthy?'':'warn';
 state.redraw=true;
 if(state.panel?.kind==='desk'&&state.panel.reveal&&state.panel.reveal!==state.slots[state.panel.i]?.id)state.panel.reveal=false;
 if(state.panel&&!['SELECT','INPUT'].includes(document.activeElement.tagName))drawPanel()
}
function switchMode(mode){
 if(state.mode===mode)return;
 state.mode=mode;state.previous.clear();
 if(mode==='demo'){
   for(const a of sampleAgents())state.pinned.delete(a.id);
   state.sample=sampleAgents();kitty=new OfficeCat(45);kitty.wake(0);cooler=new WaterCooler();previewWeather('Rain')
 }else{kitty=residentCat;cooler=liveCooler;previewWeather('')}
 render()
}
$('demo').onclick=()=>switchMode('demo');$('live').onclick=()=>switchMode('live');
function demoReporter(){
 if(state.mode!=='demo'||!prefs.animate)return null;
 const {chairs}=traffic.positions();
 for(const d of loungeSeats){
   const worker=state.slots[d.i];
   if(!worker||chairs[d.i]?.phase!=='seated'||chairs[d.i].a.id!==worker.id)continue;
   const seat=reportDesk(worker,state.slots);
   if(seat>=0&&chairs[seat]?.phase==='seated'&&chairs[seat].a.id===state.slots[seat].id)return worker
 }
 return null
}
$('report').onclick=()=>{
 const worker=demoReporter();if(!worker)return;
 state.sample=state.sample.filter(a=>a.id!==worker.id);
 render([worker.id]);frame()
};
function tourStop(){
 const order=[4,1,5,8],demoWorker=state.sample.find(a=>a.id==='cyan');
 if(state.mode!=='demo'||!demoWorker||!prefs.animate)return null;
 const from=state.slots.findIndex(a=>a?.id===demoWorker.id);
 if(from<0||traffic.positions().chairs[from]?.phase!=='seated')return null;
 const start=order.indexOf(from);
 const path=Array.from({length:order.length},(_,k)=>order[(start+k+1)%order.length]);
 const destination=[...path,...desks.map(d=>d.i)].find(i=>!state.slots[i]&&desks[i].room!==desks[from].room);
 return destination==null?null:{id:demoWorker.id,destination}
}
$('tour').onclick=()=>{
 const stop=tourStop();if(!stop)return;
 state.pinned.set(stop.id,stop.destination);kitty.visit(stop.destination);render();frame()
};
$('shift').onclick=()=>{
 if(state.mode!=='demo')return;
 state.sample=state.sample.length?[]:sampleAgents();render()
};
$('coolerZone').onclick=()=>{
 if(!coolerOpen(new Date())||!prefs.cooler||!prefs.animate)return;
 cooler.next(state.tick);state.redraw=true;frame()
};
$('roster').onclick=()=>show({kind:'roster'});
for(const vendor of vendors)$(vendor.toLowerCase()).onclick=()=>show({kind:'roster',vendor});
$('motion').onclick=()=>{prefs.animate=!prefs.animate;savePrefs()};
$('options').onclick=$('info').onclick=()=>show({kind:'options'});
const panel=$('panel'),detail=$('detail');
let lastFocus;
function show(page,back=false){
 if(!state.panel)lastFocus=document.activeElement;
 if(state.panel?.kind==='desk'&&state.panel.reveal&&state.panel.reveal!==state.slots[state.panel.i]?.id)state.panel.reveal=false;
 if(state.panel&&!back)state.history.push(state.panel);
 state.panel=page;panel.hidden=$('shade').hidden=false;
 for(const n of document.querySelectorAll('header,main,footer'))n.inert=true;
 drawPanel();detail.scrollTop=0;$('close').focus()
}
function closePanel(){
 state.panel=null;state.history=[];panel.hidden=$('shade').hidden=true;
 for(const n of document.querySelectorAll('header,main,footer'))n.inert=false;
 if(lastFocus)lastFocus.focus({preventScroll:true})
}
$('close').onclick=$('shade').onclick=closePanel;
$('back').onclick=()=>{if(state.history.length)show(state.history.pop(),true)};
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&state.panel)closePanel()});
function row(k,v,cls=''){
 const e=el('div','row');e.append(el('span','',k),el('b',cls,v));detail.append(e)
}
function choose(label,setting){
 const e=el('label','row'),input=el('input');input.type='checkbox';input.checked=prefs[setting];
 input.onchange=()=>{prefs[setting]=input.checked;savePrefs()};
 e.append(el('span','',label),input);detail.append(e)
}
function heading(t){const e=el('h1','',t);e.id='heading';detail.append(e)}
function p(t){detail.append(el('p','',t))}
function sub(t){detail.append(el('div','eyebrow',t))}
function detailAgent(a){
 heading(nameOf(a));p([a.vendor,a.source,a.project].filter(Boolean).join('  ·  '));
 row('Status',a.status==='working'?'Working':a.status==='waiting'?'Waiting':'Quiet',a.status);
 if(a.parentId&&a.vendor==='Claude')row('Parent chat',a.parentId.startsWith('p-')?'CLI task':a.chatLabel);
 if(a.parentId){
   const target=reportDesk(a,state.slots);
   if(target>=0)row('Reports to',seatName(target))
 }
 if(a.chatLabel&&!a.parentId&&!a.id.startsWith('p-'))row('Chat',a.chatLabel);
 if(a.childCount)row('Subagents',String(a.childCount));
 row(a.vendor==='Codex'&&a.last?'Last reported action':'Activity',a.action);
 row('Department',desks[a.dept].title);
 row('Task category',a.topic);row('Category source',a.method);
 if(a.model)row('Model',a.model);if(a.effort)row('Effort',a.effort);
 row(a.last?'Current turn':'Time observed',fmt(Date.now()/1000-a.since));
 const e=el('label','row'),sel=el('select');sel.append(new Option('Automatic',''));
 const options=isSubagent(a)?loungeSeats:desks;
 for(const d of options)sel.append(new Option(d.lounge?d.title:String(d.i+1).padStart(2,'0')+' · '+d.title,String(d.i)));
 sel.value=state.pinned.has(a.id)?String(state.pinned.get(a.id)):'';
 sel.onchange=()=>{
   const dest=sel.value===''?(isSubagent(a)?-1:a.dept):Number(sel.value);
   const other=state.slots[dest],origin=state.slots.indexOf(a);
   if(other&&other.id!==a.id){state.pinned.delete(other.id);if(origin>=0)state.previous.set(other.id,origin)}
   state.previous.delete(a.id);
   if(sel.value===''){state.pinned.delete(a.id);if(!isSubagent(a))state.previous.set(a.id,dest)}else state.pinned.set(a.id,dest);
   state.panel={kind:'agent',id:a.id};sel.blur();render();if(state.slots.findIndex(o=>o?.id===a.id)!==origin)closePanel()
 };
 e.append(el('span','','Seat assignment'),sel);detail.append(e);
 if(a.branches)row('Local tool groups',String(a.branches));
 if(a.status==='quiet')p('No new '+a.vendor+' activity for five minutes. This desk clears after twenty minutes without a signal.');
 if(['Gemini','Grok'].includes(a.vendor)&&state.mode==='live')p('This local activity label does not use conversation contents. Related tool processes are grouped.');
 if(a.method==='Default desk')p('No task category was available. Choose a seat to place this session manually.');
 if(a.name&&!prefs.titles&&state.mode==='live'){
   const label=a.parentId?'task title':'session title';
   const b=el('button','entry','Show '+label);b.onclick=()=>{state.panel.reveal=state.panel.reveal?null:a.id;drawPanel()};
   if(state.panel.reveal){b.textContent='Hide '+label;p(a.name)}detail.append(b)
 }
}
function drawPanel(){
 const page=state.panel,top=detail.scrollTop;
 const demo=state.mode==='demo';
 const base=demo?'DEMO':'LIVE';const d=page.kind==='desk'?desks[page.i]:null;
 const a=d?state.slots[page.i]:state.agents.find(o=>o.id===page.id);
 const seat=a?state.slots.indexOf(a):page.i;
 const desk=d||stations[seat];
 const focused=detail.contains(document.activeElement)?[...detail.querySelectorAll('button')].indexOf(document.activeElement):-1;
 detail.replaceChildren();$('back').hidden=!state.history.length;
 panel.style.setProperty('--accent',desk?.color||mint);
 $('label').textContent=base+'  /  '+(desk?seatName(seat).toUpperCase():page.kind==='options'?'SETTINGS':page.kind==='weather'?'WEATHER':page.kind==='agent'?'OFF FLOOR':'ACTIVITY');
 if(page.kind==='weather'){weatherPanel()}else if(page.kind==='options'){
   heading('Office settings');sub('Display');
   choose('Show speech bubbles','bubbles');choose('Animate the office','animate');choose('Show local session and task titles','titles');
   p('Bubbles describe reported activity. Titles stay on this Mac and can contain private information.');
   const skyButton=el('button','entry','Lisbon weather & rain sounds  ›');skyButton.onclick=()=>show({kind:'weather'});detail.append(skyButton);
   sub('Water cooler');
   choose('Idle conversations','cooler');
   p('Between 8 AM and 8 PM local time, pairs visit the top-right cooler for 2–5 minutes, with random gaps of 8–18 minutes. Work can call them away early. Click during a visit for another scripted exchange. Demo starts its first visit within 9 seconds.');
   sub('City & cat');
   p('The skyline follows '+(cityClock.coords.length===2?cityClock.name+' daylight using your Mac’s time zone':'your Mac’s clock')+'. Click either window to preview another sky for 30 seconds.');
   p('Click the cat to wake him or give him a pat. Demo starts with a 90-second rain preview. Watch him greet an agent, then follow a raindrop on the right window. Select Room tour after the Research agent sits down to send them to another room and call the cat along.');
   sub('Live connections');
   const lost=Date.now()-state.heard>16000;
   for(const [key,title] of [['codex','Codex turns'],['claude','Claude Code'],['reviews','Local CLI reviews']]){
     const ok=state.live?.[key]&&!lost;row(title,ok?'Connected':'Unavailable',ok?'working':'waiting')
   }
   if(state.live?.claude&&!lost)row('Idle Claude sessions',String(state.live.idle));
   for(const v of ['Gemini','Grok']){
     const s=state.live?.local?.[v.toLowerCase()]?.state;
     const text=lost?'Signal lost':({connected:'Connected',delayed:'Delayed report',uncertain:'Unconfirmed',toolsOnly:'Tools only',closed:'Not running'})[s]||'Unavailable';
     row(v==='Gemini'?'Gemini Antigravity':'Grok local host',text,text==='Connected'?'working':'waiting')
   }
   p('Select a provider in the header to inspect its signals. A dash means no local connection. A question mark means activity is uncertain. Only detected workers contribute to the counts.');
   sub('How seats work');
   p('The ten desks are for main agents. Subagents take a laptop to the sofa, reading chair, windows or Ops table. Click a worker to move them or call the cat. Extra workers appear off floor in the roster until a place opens up.');
   p('Codex uses local turn events. Claude counts active chats and their local subagents separately. Select Claude to see each team. A separate process check catches short-lived reviewers. Very brief tasks and cloud-only work can be missed.');
   p('In Demo, choose Send report to watch one seated subagent finish, visit its main agent and leave. End shift and Start shift bring back the full team. The animation never sends messages or changes real tasks.')
 }else if(page.kind==='roster'){
   heading(page.vendor||'Office roster');
   const list=state.agents.filter(a=>!page.vendor||a.vendor===page.vendor);
   const groups=!demo&&(!page.vendor||page.vendor==='Claude')&&list.some(a=>a.vendor==='Claude');
   if(!groups||!page.vendor)p(demo?'Example tasks and agents. Switch to Live for your Mac.':'Local agents currently working or waiting.');
   if(groups)claudeRoster(list.filter(a=>a.vendor==='Claude'));
   if(['Gemini','Grok'].includes(page.vendor))providerDetails(page.vendor);
   if(!list.length)p(page.vendor?'No local work detected for '+page.vendor+'.':'No local work detected. Open settings to check the connections.');
   for(const a of list){
    if(groups&&a.vendor==='Claude')continue;
    const i=state.slots.indexOf(a);
    const b=el('button','entry'),s=el('span','',nameOf(a));s.append(el('small','',a.vendor+(isSubagent(a)?' subagent':'')+' · '+seatName(i)));
    b.append(s,el('span',a.status,a.status));b.onclick=()=>show({kind:'agent',id:a.id});detail.append(b)
   }
 }else if(a){detailAgent(a)}
 else if(d){
   heading(d.title);p(d.room+' · '+d.desc+'.');row('Seat','Available','working');
   sub('Task types');
   for(const [key,[idx]] of Object.entries(taskMap))if(idx===d.i){
      const label=key.replaceAll('_',' ').replace('ui ','UI ').replace('api ','API ');
      detail.append(el('div','row',label[0].toUpperCase()+label.slice(1)))
   }
   p('Agents working on these tasks prefer this desk. Any available agent can use it when the office gets busy.')
 }else{heading('Session ended');p('This agent has left the office.')}
 if(desk&&prefs.animate){
   sub(desk.room);
   const summon=el('button','entry','Call the cat to '+desk.title);
   summon.onclick=()=>{kitty.visit(desk.i);closePanel();state.redraw=true};
   detail.append(summon)
 }
 detail.scrollTop=top;
 if(focused>=0)detail.querySelectorAll('button')[focused]?.focus({preventScroll:true})
}
const paint=makeOffice($('scene'));
let lastTick=performance.now(),ambient=0,lastWallSecond=-1;
// Walkers move at 30 fps. The office and cat retain their slower pixel-art rhythm.
function updateScene(){
 const now=performance.now(),dt=Math.max(0,(now-lastTick)/1000);lastTick=now;
 if(prefs.animate){
   const moving=traffic.moving;
   if(moving){traffic.update(dt,kitty);state.redraw=true}
   if(cooler.guests.length&&(Date.now()<cooler.seatedAt||Date.now()>=cooler.leaveAt))state.redraw=true;
   ambient+=Math.min(.25,dt);
   if(ambient>=.125){
     ambient%=.125;state.tick++;kitty.update(weather.wet);state.redraw=true
   }
 }
 // The calendar, cooler schedule and clock use local time even with motion paused.
 if(!prefs.animate&&Math.floor(Date.now()/1000)!==lastWallSecond)state.redraw=true;
 if(state.redraw||skyUntil&&Date.now()>=skyUntil||weatherUntil&&Date.now()>=weatherUntil)frame()
}
function frame(){
 if(skyUntil&&Date.now()>=skyUntil){return restoreSky()}
 if(state.redraw||prefs.animate){
   lastWallSecond=Math.floor(Date.now()/1000);
   paint(state.tick,state.slots,state.hover);
   if(!$('report').hidden)$('report').disabled=!demoReporter();
   if(!$('tour').hidden){
     const stop=tourStop();
     if($('tour').disabled===!!stop)$('tour').disabled=!stop;
     const tip=stop?'Move the Research agent to '+desks[stop.destination].title+' and call the cat':'Available when the agent sits down';
     if($('tour').title!==tip)$('tour').title=tip
   }
   state.redraw=false
 }
}
window.receive=snapshot=>{if(snapshot&&Array.isArray(snapshot.agents)){
 state.heard=Date.now();state.live=snapshot;if(snapshot.city)cityClock=snapshot.city;
 render(state.mode==='live'&&Array.isArray(snapshot.finished)?snapshot.finished:[])
}};
window.demoPreview=()=>{switchMode('demo');state.tick=8;frame()};
window.officeReady=true;
function launchOffice(){
applyPrefs();render();frame();setInterval(updateScene,1000/30);
setInterval(()=>{if(state.live&&Date.now()-state.heard>16000)render()},4000);
if(window.webkit?.messageHandlers?.office){document.body.classList.add('mac');window.webkit.messageHandlers.office.postMessage('ready')}
else switchMode('demo');

}
if($('rooms').complete&&$('rooms').naturalWidth)launchOffice();
else $('rooms').addEventListener('load',launchOffice,{once:true});
