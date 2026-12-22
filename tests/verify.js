(()=>{
 const assert=(cond,message)=>{if(!cond)throw new Error(message)};
 assert(document.querySelectorAll('.spot').length===10,'ten desks');
 assert(Object.keys(taskMap).length===21,'21 tasks');
 assert($('live').getAttribute('aria-pressed')==='true','live by default');
 assert(state.live?.codex&&state.live.claude&&state.live.reviews,'fixture bridge');
 assert(state.agents.length===state.live.agents.length,'bridge count');
 assert(state.agents.every(a=>a.vendor&&a.status&&a.action),'live metadata');
 assert(document.title==='Gabriel Inc.'&&$('brand').getAttribute('aria-label')===document.title,'new name');
 // Independent overlap checks against the floor's physical furniture and wall openings.
 function onFloor(p){
   if(!Number.isFinite(p.x)||!Number.isFinite(p.y))return false;
   if(desks.some(d=>Math.abs(p.x-d.x)<(d.x<380?44:40)&&p.y>=d.y+46&&p.y<=d.y+84))return false;
   // The moving feet must remain in the clear central portion of
   // each straight panel opening whenever they cross a room's wall.
   const west=Math.min(p.x,W-p.x);
   if(west>=299&&west<=342&&p.y>102&&p.y<262&&Math.abs(p.y-234)>5)return false;
   if(west>=299&&west<=342&&p.y>265&&p.y<=460&&Math.abs(p.y-360)>6)return false;
   if(p.x>523&&p.x<649&&p.y>410&&p.y<=460)return false;
   if(p.y>=252&&p.y<285&&(p.x<326||p.x>444))return false;
   if(p.y>443&&(p.x<364||p.x>404))return false;
   return true
 }
 assert($('rooms').naturalWidth===1536&&$('rooms').naturalHeight===1024,'environment loaded');
 assert(new Set(desks.map(d=>d.room)).size===4,'four rooms');
 const blanks=Array(10).fill(null),single={id:'passenger',name:'test',vendor:'Codex',status:'working'};
 function solo(i){const jobs=blanks.slice();jobs[i]=single;return jobs}
 const door=d=>d.y<270?(d.x<380?'studioDoor':'labDoor'):(d.x<380?'studyDoor':'opsDoor');
 // Check the physical tracks against the room art, independently of
 // the navigation graph. All dimensions below are in artwork pixels.
 const expectedTracks={
   studioDoor:[641,418,524,true],labDoor:[895,418,524,false],
   studyDoor:[641,669,805,true],opsDoor:[895,685,805,false]
 };
 assert(doorways.length===4,'four panel pairs');
 function clearPassage(d,p,bodies){
   const [x,y0,y1]=expectedTracks[d.id];
   const offset=Math.abs(2*p.x-x);
   // Both the courier's outstretched report and the tabby's tail clear
   // the track before the panels start to close.
   if(offset<=55&&Math.abs(p.y-d.gate.y)<60){
     const y=2*p.y+22;
     assert(y>=y0+16&&y<=y1-16,'feet clear the end stops '+d.id);
     assert(openingAt(d,bodies)===1,'panels fully retracted during crossing '+d.id);
   }
 }
 for(const d of doorways){
   const [x,y0,y1,wood]=expectedTracks[d.id],gate=floorNodes.get(d.id);
   assert(d.wood===wood&&d.y0===y0&&d.y1===y1&&x===2*gate.x,'material, rail and path '+d.id);
   const adjacent=[...edges.get(d.id)].map(k=>floorNodes.get(k));
   assert(adjacent.length===2&&adjacent.every(p=>p.y===gate.y)&&(adjacent[0].x-gate.x)*(adjacent[1].x-gate.x)<0,'straight crossing '+d.id);
   assert(panelShift(d,0)===0&&panelShift(d,1)*2===y1-y0,'meeting edges and full pocket depth');
   let prior=0;
   for(let j=0;j<=32;j++){
     const amount=openingAt(d,[{x:gate.x+60-j,y:gate.y,phase:'walking'}]);
     const travel=panelShift(d,amount);
     assert(travel>=prior&&travel<=d.span&&travel-prior<=5,'continuous opening');prior=travel
   }
   assert(openingAt(d,[])===0&&openingAt(d,[{x:gate.x,y:gate.y,phase:'seated'}])===0,'close at rest');
   for(let y=93;y<=490;y++)assert(openingAt(d,[{x:384,y,phase:'walking'}])===0,'passing the room');
   for(const phase of ['nap','wake','sit','stretch','walk'])assert(openingAt(d,[{x:400,y:388,phase}])===0,'bed does not open Ops');
   const pet={x:gate.x,y:gate.y,phase:'sit'};
   const worker={x:gate.x+48,y:gate.y,phase:'walking'};
   assert(openingAt(d,[pet,worker])===1&&openingAt(d,[worker,pet])===1,'held for overlapping traffic');
   assert(openingAt(d,[worker])>0&&openingAt(d,[worker])<1,'approaching worker');
   const active=new OfficeTraffic(),jobs=Array(10).fill(null),roomSlots=desks.filter(item=>door(item)===d.id);
   jobs[roomSlots.at(-1).i]=single;
   for(const set of [jobs,blanks]){
     active.reconcile(set,'live',true);let centered=false;
     for(let frame=0;frame<300;frame++){
       active.update(1/30);
       const {walkers,chairs}=active.positions();
       const fraction=openingAt(d,walkers);
       assert(fraction>=0&&fraction<=1,'slider range');
       for(const person of walkers){
         clearPassage(d,person,walkers);
         if(distance(person,gate)<4)centered=true
       }
     }
     assert(centered&&openingAt(d,active.positions().walkers)===0,'closes after passage')
   }
 }
 let combinations=0;
 for(const start of desks){
   for(const finish of desks){
     if(start===finish)continue;
     const team=new OfficeTraffic();
     team.reconcile(solo(start.i),'live',true);team.update(10);
     team.reconcile(solo(finish.i),'live',true);
     const crossed=new Set();
     let prev=null;
     for(let k=0;k<360;k++){
       team.update(1/30);
       if(k%80===0)team.reconcile(solo(finish.i),'live',true);
       const {walkers,chairs}=team.positions(),visible=[...walkers,...chairs.filter(Boolean)];
       assert(visible.length===1,'one employee during transfer');
       const p=visible[0];
       assert(p.i===start.i,'same outfit across rooms');
       assert(!prev||distance(prev,p)<5,'continuous motion');
       prev=p;
       if(p.phase==='walking'){
         for(const passage of doorways){
           clearPassage(passage,p,walkers)
         }
         assert(onFloor(p),'agent stays clear of furniture '+p.x+','+p.y);
         for(const d of [start,finish])if(distance(p,floorNodes.get(door(d)))<4)crossed.add(door(d))
       }
     }
     if(start.room!==finish.room)assert(crossed.size===2,'uses both doorways');
     assert(team.positions().chairs[finish.i]?.phase==='seated','transfer complete');
     team.reconcile(blanks,'live',true);team.update(10);assert(team.people.size===0,'exit after transfer');
     combinations++
   }
 }
 assert(combinations===90,'all desk pairs');
 for(const d of stations){
   const c=new OfficeCat(),target=floorNodes.get(visitors[d.i]);
   c.visit(d.i);let found=false;
   for(let j=0;j<800&&c.phase!=='nap';j++){
     c.update();assert(onFloor(c),'called cat walks in bounds');
     for(const passage of doorways){
       clearPassage(passage,c,[c])
     }
     if(c.phase==='sit'&&distance(c,target)<1)found=true
   }
   assert(found&&c.phase==='nap','call the cat to '+d.title)
 }
 // A report is an animation after completion. It must not occupy a desk,
 // re-add the worker to active counts, or visit a different parent.
 const blank27=()=>Array(stations.length).fill(null);
 function team27(d=2,children=[10],vendor='Claude'){
   const slots=blank27(),lead={id:'lead',vendor,status:'working',action:'Working on task'};
   slots[d]=lead;
   for(const i of children)slots[i]={id:'worker'+i,vendor,source:vendor+' subagent',parentId:lead.id,status:'working',action:'Subagent'};
   return slots
 }
 function finish27(crew,after,ids=['worker10']){crew.reconcile(after,'live',true,null,ids)}
 let reports27=0;
 for(const d of desks)for(const seat of loungeSeats){
   const crew=new OfficeTraffic(),vendor=seat.i%2?'Codex':'Claude',id='worker'+seat.i;
   const before=team27(d.i,[seat.i],vendor),after=team27(d.i,[],vendor);
   crew.reconcile(before,'live',false);finish27(crew,after,[id]);
   let handed=0,carried=false,gone=false;
   for(let j=0;j<620&&crew.people.has(id);j++){
     crew.update(1/30);
     if(j%89===0)finish27(crew,after,[id]);
     const {walkers,chairs}=crew.positions();
     assert(chairs[d.i]?.a.id==='lead','parent stays in place');
     for(const p of walkers){
       assert(onFloor(p),'report stays in the aisles');
       for(const door of doorways)clearPassage(door,p,walkers);
       if(p.carrying)carried=true;
       if(p.phase==='report'){
         assert(p.recipient?.a.id==='lead'&&p.delivery.seat===d.i&&p.vx===-d.side,'correct report recipient and direction');
         assert(Math.abs(p.x-d.x)===28&&p.y>d.y+84,'stand on visitor side');
         handed++
       }else if(handed){assert(!p.carrying,'leaves without the report');if(p.y>H)gone=true}
     }
   }
   assert(carried&&handed>=63&&handed<=66&&gone&&!crew.people.has(id),'one complete delivery and departure');
   reports27++
 }
 const group27=new OfficeTraffic(),crowd27=team27(0,[10,11,12,13]);
 group27.reconcile(crowd27,'live',false);
 finish27(group27,team27(0,[]),crowd27.filter(isSubagent).map(a=>a.id));
 const recipients27=new Set();
 for(let j=0;j<1600&&group27.moving;j++){
   group27.update(1/30);
   const here=group27.positions().walkers.filter(p=>p.phase==='report');
   assert(here.length<=1,'queue at the same desk');
   if(here.length)recipients27.add(here[0].a.id)
 }
 assert(recipients27.size===4&&group27.people.size===1,'all four report separately');
 for(const reason of ['missing','other chat','other provider','stale','reassigned','left','resume','pause']){
   const crew=new OfficeTraffic(),after=team27(2,[]),before=team27();
   if(reason==='missing')after[2]=null;
   if(reason==='other chat')after[2].id='someone-else';
   if(reason==='other provider')after[2].vendor='Codex';
   crew.reconcile(before,'live',false);
   finish27(crew,after,reason==='stale'?[]:['worker10']);
   if(['missing','other chat','other provider','stale'].includes(reason)){
     assert(!crew.people.get('worker10')?.route.report,'no report on '+reason);continue
   }
   crew.update(1.3);
   if(reason==='reassigned'){
     const moved=team27(9,[]);crew.reconcile(moved,'live',true);
     assert(crew.people.get('worker10').route.report?.seat===9,'follow parent seat change');
     let reached=false;
     for(let i=0;i<580&&crew.moving;i++){
       crew.update(1/30);
       for(const p of crew.positions().walkers)if(p.phase==='report')reached=p.recipient?.a.id==='lead'&&p.delivery.seat===9
     }
     assert(reached,'parent seated before handoff')
   }
   if(reason==='left'){crew.reconcile(blank27(),'live',true);assert(!crew.people.get('worker10')?.route.report,'parent left');crew.update(24);assert(!crew.people.size,'everyone exited')}
   if(reason==='resume'){crew.reconcile(before,'live',true);crew.update(24);assert(crew.positions().chairs[10]?.a.id==='worker10','resume returns to seat')}
   if(reason==='pause'){crew.reconcile(after,'live',false);assert(!crew.moving&&crew.people.size===1,'pause clears handoff')}
 }
 // Facing must stay consistent through the two upstairs openings,
 // both during delivery and when the courier walks out empty handed.
 for(const i of [0,2,5,6]){
   const crew=new OfficeTraffic(),west=desks[i].x<W/2;
   crew.reconcile(team27(i), 'live',false);finish27(crew,team27(i,[]));
   const gate=floorNodes.get(door(desks[i])),entry=west?-1:1;
   let trips=0,previous=0;
   for(let j=0;j<640&&crew.moving;j++){
     crew.update(1/30);
     const {walkers}=crew.positions();
     for(const actor of walkers){
       if(actor.phase!=='walking'||Math.abs(actor.x-gate.x)>44||Math.abs(actor.y-gate.y)>25)continue;
       const dir=actor.carrying?entry:-entry;
       assert(Math.sign(actor.vx)===dir&&Math.abs(actor.vy)<Math.abs(actor.vx),'no turn in top frame');
       if(distance(actor,gate)<35){
         assert(openingAt(doorways.find(d=>d.id===gate.id),walkers)===1,'panel stays open for whole sprite');
         if(previous!==dir){trips++;previous=dir}
       }
     }
   }
   assert(trips===2,'clean entry and exit')
 }
 const redirects=new OfficeTraffic();
 redirects.reconcile(solo(0),'live',true);redirects.update(10);
 redirects.reconcile(solo(9),'live',true);redirects.update(2.1);
 redirects.reconcile(solo(4),'live',true);redirects.update(.3);
 redirects.reconcile(blanks,'live',true);
 for(let i=0;i<330;i++){
   redirects.update(1/30);
   for(const p of redirects.positions().walkers)assert(onFloor(p),'canceled path stays on floor')
 }
 assert(!redirects.people.size,'cancellation exits');
 const coords=[38+43/60,-9-8/60];
 const sim=(utc)=>lightFor(new Date(utc),coords);
 assert(sim('2026-12-19T13:00:00Z').label==='Day','winter noon');
 assert(sim('2026-12-19T18:20:00Z').label==='Night','winter night');
 assert(sim('2026-06-19T18:20:00Z').label==='Day','summer evening');
 assert(sim('2026-12-19T08:00:00Z').label==='Dawn','winter dawn');
 assert(sim('2026-12-19T17:00:00Z').label==='Sunset','winter sunset');
 assert(lightFor(new Date(2026,1,1,12),[]).label==='Day','fallback day');
 assert(lightFor(new Date(2026,1,1,0),[]).label==='Night','fallback night');
 if(cityClock.zone==='Europe/Lisbon')assert(cityClock.coords.length===2&&Math.abs(cityClock.coords[0]-coords[0])<0.0001,'system zone');
 const seen=new Set();
 for(let i=0;i<4;i++){
   $('skyLeft').click();seen.add(light.label);
   const before=ctx,portrait=surface(80).getContext('2d');
   ctx=portrait;executivePortrait();ctx=before;
   const pixels=portrait.getImageData(0,0,164,140).data;
   const red=(x,y)=>pixels[4*(y*164+x)];
   assert(red(120,62)>175&&red(111,87)>150,'lit tabby and bow tie');
   for(const [index,c] of [...'CEO'].entries())for(let row=0;row<7;row++){
     const bits=parseInt(glyphs[c].slice(row*2,row*2+2),16);
     for(let col=0;col<5;col++){
       const value=red(103+index*12+col*2,117+row*2);
       assert(bits&(16>>col)?value<100:value>190,'brass plaque legibility at '+light.label)
     }
   }
 }
 assert(seen.size===4,'all sky previews');$('skyReset').click();
 assert(!skyOverride&&$('skyReset').hidden,'automatic sky');
 $('skyRight').click();skyUntil=Date.now()-1;frame();
 assert(!skyOverride&&$('skyReset').hidden,'automatically exit preview');
 for(const [index] of tours.entries()){
   const c=new OfficeCat();c.wake(index);
   const phases=new Set();
   for(let j=0;j<800&&c.phase!=='nap';j++){
     c.update();phases.add(c.phase);
     assert(onFloor(c),'walk stays in aisles');
   }
   assert(c.phase==='nap'&&c.x===homeBed[0]&&c.y===homeBed[1],'returns to bed');
   assert(['stretch','walk','sit','settle'].every(k=>phases.has(k)),'route phases');
   assert(c.next>=75*8&&c.next<=180*8,'occasional naps')
 }
 const lazy=new OfficeCat();for(let i=0;i<lazy.next&&lazy.phase==='nap';i++)lazy.update();
 assert(lazy.phase==='wake','wakes automatically');
 // A fresh test window may inherit Reduce Motion. Exercise both states
 // explicitly with a sleeping cat and keep animation on for the route suite.
 Object.assign(kitty,new OfficeCat());
 prefs.animate=false;applyPrefs();state.redraw=true;frame();
 const frozen=kitty.age;
 assert($('kitten').disabled,'paused pet target');
 $('kitten').click();state.redraw=true;frame();
 assert(kitty.age===frozen&&kitty.phase==='nap'&&kitty.affection===0,'paused');
 prefs.animate=true;applyPrefs();state.redraw=true;frame();
 assert(!$('kitten').disabled,'enabled pet target');
 $('kitten').click();assert(kitty.affection>0&&kitty.phase==='wake','pet cat');
 Object.assign(kitty,new OfficeCat());state.redraw=true;frame();
 assert(getComputedStyle($('kitten')).position==='absolute','cat target positioned');
 const k=$('kitten').getBoundingClientRect(),stage=$('scene').getBoundingClientRect();
 assert(Math.abs(k.left+k.width/2-(stage.left+homeBed[0]*stage.width/W))<2,'cat hit area');
 const mark=$('brand').getBoundingClientRect();
 assert(Math.abs(mark.width/mark.height-271/46)<0.02,'title aspect');
 assert(mark.right<$('providers').getBoundingClientRect().left,'title room');
 const bridge=cityClock.zone+' / '+light.label+' / Fixture agents '+state.agents.length+' / idle Claude '+state.live.idle;
 assert(state.live.local?.gemini?.state&&state.live.local?.grok?.state,'new native feeds');
 const banner=['codex','claude','gemini','grok','live'].map(id=>$(id).getBoundingClientRect());
 assert(banner[0].left>Math.max(mark.right,308),'all four buttons clear the title drag zone');
 assert(banner.slice(1).every((rect,i)=>banner[i].right<=rect.left),'separate provider buttons');
 const localJob=(id,vendor,toolDesk,action)=>({id,vendor,toolDesk,action,status:'working',since:Date.now()/1000});
 const sampleLocal={codex:true,claude:true,reviews:true,agents:[],local:{
   gemini:{state:'connected',sessions:0,tools:0},grok:{state:'delayed',reported:1,sampledAt:Date.now()/1000-43,tools:0}
 }};
 receive(sampleLocal);
 assert($('numGemini').textContent==='0'&&$('numGrok').textContent==='?'&&$('free').textContent==='10','delayed pulse cannot occupy a seat');
 $('grok').click();
 assert(detail.textContent.includes('Delayed report')&&detail.textContent.includes('Delayed turn count')&&!detail.querySelector('.entry'),'Grok timing details');
 $('close').click();
 const pair23=[localJob('g1','Gemini','Testing','Running tests'),localJob('g2','Grok','Data','Database task')];
 receive({...sampleLocal,agents:pair23,local:{gemini:{state:'connected',sessions:1,tools:1},grok:{state:'toolsOnly',tools:1}}});
 assert($('numGemini').textContent==='1'&&$('numGrok').textContent==='1'&&$('free').textContent==='8','tool counts');
 assert(state.slots[2]?.vendor==='Gemini'&&state.slots[desks.find(d=>d.title==='Data').i]?.vendor==='Grok','local departments');
 for(const name of ['Gemini','Grok']){
    $(name.toLowerCase()).click();
    assert(detail.querySelectorAll('.entry').length===1&&detail.querySelector('.entry').textContent.includes(name),'filtered activity');
    detail.querySelector('.entry').click();
    assert(detail.textContent.includes('Local tool')&&!detail.textContent.includes('undefined'),'inspect a local job');
    $('close').click()
 }
 receive({...sampleLocal,local:{gemini:{state:'closed'},grok:{state:'connected',reported:0,recent:true,sampledAt:Date.now()/1000}}});
 assert($('numGemini').textContent==='–'&&$('numGrok').textContent==='?'&&$('free').textContent==='10','missing host or recent edit');
 // Two local chats, one with four workers. No live titles in screenshots.
 const parent25=['c-main','c-other'].map((id,i)=>({...localJob(id,'Claude','','Working on task'),name:'Private chat '+i,source:'Claude Code'}));
 const workers25=['UI-31 backend: mock events','UI-31 page: mock badge','UI-32 CLI: flags','UI-32 parity tests: page vs CLI']
   .map((name,i)=>({...localJob('cs-job'+i,'Claude','','Subagent'),name,parentId:'c-main',source:'Claude subagent'}));
 const workersPacket=agents=>receive({...sampleLocal,agents});
 const priorMotion27=prefs.animate;
 prefs.animate=false;
 workersPacket([parent25[0],workers25[0]]);
 prefs.animate=true;
 receive({...sampleLocal,agents:[parent25[0]],finished:[workers25[0].id]});
 const dispatch27=traffic.people.get(workers25[0].id);
 assert(dispatch27.route.report?.recipient===parent25[0].id&&$('working').textContent==='1','native completion starts visual handoff only');
 traffic.update(1);
 const route27=dispatch27.route;
 workersPacket([parent25[0]]);
 assert(dispatch27.route===route27,'live poll preserves delivery');
 traffic.update(25);
 assert(traffic.people.size===1,'live handoff completes');
 prefs.animate=priorMotion27;
 workersPacket([...parent25,...workers25]);
 assert($('numClaude').textContent==='6'&&$('working').textContent==='6'&&$('free').textContent==='8','count chats and workers separately');
 const sub25=state.agents.filter(a=>a.parentId);
 assert(sub25.map(a=>a.topic).join()==='Backend,Frontend,Command line,Parity tests','task nouns beat issue keys');
 const main25=state.agents[0].chatLabel;
 assert(loungeSeats.length===8&&stations.length===18,'ten desks plus eight lounge seats');
 assert(state.slots.slice(0,10).filter(Boolean).length===2&&state.slots.slice(10).filter(Boolean).every(isSubagent),'keep main desks separate');
 assert(new Set(state.slots.map((a,i)=>a&&isSubagent(a)?stations[i].zone:null).filter(Boolean)).size===3,'use all three lounge areas');
 assert(sub25.every(a=>a.chatLabel===main25)&&state.agents[1].chatLabel!==main25,'correct chat relationships');
 const childSeats=new Map(state.previous);
 $('claude').click();
 assert(detail.querySelector('.claudeSummary').textContent==='2 chats · 4 subagents','Claude count breakdown');
 assert(detail.querySelectorAll('.claudeTeam').length===2&&detail.querySelectorAll('.childWorker').length===4&&
        detail.querySelector('.claudeTeam').querySelectorAll('.entry').length===5,'worker tree');
 assert(!detail.textContent.includes('Private chat')&&!detail.textContent.includes('UI-31'),'hide task descriptions by default');
 assert(detail.scrollWidth<=detail.clientWidth,'worker tree fits');
 detail.querySelector('.childWorker').click();
 assert(detail.textContent.includes('Parent chat')&&detail.textContent.includes(main25)&&!detail.textContent.includes('mock events'),'worker inspector');
 const revealTask=[...detail.querySelectorAll('.entry')].find(e=>e.textContent==='Show task title');
 revealTask.click();assert(detail.textContent.includes('mock events'),'intentional reveal');
 $('back').click();
 workersPacket([...parent25,...workers25.slice(0,3)]);
 assert($('numClaude').textContent==='5'&&detail.querySelectorAll('.childWorker').length===3&&!detail.textContent.includes('mock events'),'completion and private redraw');
 assert(state.agents.every(a=>childSeats.get(a.id)===state.slots.indexOf(a)),'completion preserves other seats');
 workersPacket([parent25[1],workers25[0]]);
 assert(state.agents[1].chatLabel===main25&&$('numClaude').textContent==='2'&&detail.querySelector('.idleChat'),'idle parent gets no desk');
 workersPacket([parent25[1]]);
 assert($('numClaude').textContent==='1'&&!detail.querySelector('.childWorker'),'last worker exits');
 $('close').click();
 const extraHelpers=Array.from({length:9},(_,i)=>({...workers25[0],source:'Codex subagent',vendor:'Codex',id:'helper'+i,parentId:undefined}));
 workersPacket(extraHelpers);traffic.update(25);frame();
 assert($('free').textContent==='10'&&$('numCodex').textContent==='9'&&state.overflow.length===1,'subagents never claim desks');
 assert(loungeSeats.every(d=>traffic.positions().chairs[d.i]?.phase==='seated'),'all eight seated');
 for(const d of loungeSeats){
   const b=loungeButtons.get(d.i),rect=b.getBoundingClientRect();
   assert(document.elementFromPoint(rect.left+rect.width/2,rect.top+rect.height/2)===b,'clickable '+d.title);
   b.click();
   assert($('label').textContent.includes(d.title.toUpperCase())&&detail.querySelector('select').options.length===9,'lounge inspector');
   assert(detail.textContent.includes('Codex subagent'),'worker identity');
   $('close').click()
 }
 workersPacket(extraHelpers.slice(1));traffic.update(25);
 assert(!state.overflow.length&&state.slots[10].id==='helper8','only open seat is backfilled');
 workersPacket(extraHelpers.slice(1,2));traffic.update(25);frame();
 const seated26=state.slots.findIndex(Boolean);
 loungeButtons.get(seated26).click();
 const move26=detail.querySelector('select');move26.value='12';move26.onchange();
 traffic.update(20);frame();
 assert(state.slots[12]?.id==='helper1'&&traffic.positions().chairs[12].i===seated26,'manually transfer helper and keep sprite');
 loungeButtons.get(12).click();detail.querySelectorAll('button.entry').item(detail.querySelectorAll('button.entry').length-1).click();
 assert(kitty.requested===12,'call cat to Ops table');kitty.requested=null;
 workersPacket([]);traffic.update(20);frame();
 assert(!traffic.people.size,'lounge empties after completion');
 for(const start of loungeSeats)for(const finish of loungeSeats){
   if(start===finish)continue;
   const team=new OfficeTraffic();
   team.reconcile(solo(start.i),'live',false);
   team.reconcile(solo(finish.i),'live',true);
   for(let j=0;j<320&&team.moving;j++){
     team.update(1/30);
     const {walkers,chairs}=team.positions();
     assert(walkers.length+chairs.filter(Boolean).length===1,'one worker per move');
     for(const actor of walkers)assert(onFloor(actor),'lounge route stays clear of furniture');
   }
   assert(team.positions().chairs[finish.i]?.phase==='seated','lounge transfer complete')
 }
 for(const [task,[k]] of Object.entries(taskMap))assert(identify({task,name:'test'}).dept===k,'category');
 demoPreview();
 assert(vendors.map(v=>$('num'+v).textContent).join()==='4,4,1,1','four-provider demo');
 assert(vendors.every(v=>!$(v.toLowerCase()).classList.contains('hint')),'demo hides live warnings');
 assert($('working').textContent==='9'&&$('waiting').textContent==='1'&&$('free').textContent==='4','demo occupancy');
 buttons[0].b.click();assert(!$('panel').hidden&&$('heading').textContent.includes('portfolio'),'open seat');
 $('close').click();$('live').click();
 const agents=Array.from({length:12},(_,i)=>({id:'s'+i,vendor:i%2?'Claude':'Codex',name:'test run',task:'unit_test_development',action:'Checked code',status:'working',since:Date.now()/1000}));
 receive({codex:true,claude:true,reviews:true,agents});
 assert(state.slots.filter(Boolean).length===10&&state.overflow.length===2,'overflow');
 for(const d of desks)assert(cast[d.i]&&Math.abs(facing(d))===1,'avatar and orientation');
 assert(new Set(desks.map(facing)).size===2,'mirrored workstations');
 for(const t of [0,5,13,22])paint(t,state.slots,-1);
 buttons[1].b.click();assert(!detail.textContent.includes('undefined'),'optional source');$('close').click();
 $('roster').click();assert(detail.querySelectorAll('.entry').length===12,'roster');$('close').click();
 receive({codex:true,claude:true,reviews:true,agents:[]});
 assert($('free').textContent==='10','all clear');
 receive({codex:true,claude:true,reviews:true,agents:agents.slice(0,1)});
 assert(state.slots[2].id==='s0','preferred department');
 buttons[2].b.click();let sel=detail.querySelector('select');sel.value='7';sel.onchange();
 assert(state.slots[7].id==='s0','seat change');$('close').click();
 receive({codex:true,claude:true,reviews:true,agents:[]});
 $('options').click();assert(detail.querySelectorAll('input').length===4,'settings');$('close').click();
 demoPreview();
 traffic.update(15);frame();
 assert($('demo').getAttribute('aria-pressed')==='true','demo switch');
 for(const b of document.querySelectorAll('.spot .bubble:not(.empty)')){
   assert(b.querySelector('span').scrollWidth<=b.querySelector('span').clientWidth+1,'clipped text');
   assert(getComputedStyle(b).color==='rgb(53, 44, 68)','bubble contrast');
 }
 assert(document.documentElement.scrollWidth===innerWidth,'fit');
 // Check movement independently of the live feed or test machine's animation settings.
 const testTraffic=new OfficeTraffic(),noJobs=Array(10).fill(null);
 const allJobs=desks.map(d=>({id:'job-'+d.i,vendor:d.i%2?'Claude':'Codex',status:'working'}));
 for(const jobs of [allJobs,noJobs]){
   testTraffic.reconcile(jobs,'check',true);
   const sequence=new Set();
   for(let j=0;j<345;j++){
     testTraffic.update(1/30);
     const {walkers,chairs}=testTraffic.positions();
     for(const actor of [...walkers,...chairs.filter(Boolean)])sequence.add(actor.phase);
     for(const a of walkers){
       assert(onFloor(a),'aisle routing');
       assert(!walkers.some(b=>b.i>a.i&&b.y<H+40&&a.y<H+40&&Math.abs(a.x-b.x)<22&&Math.abs(a.y-b.y)<29),'entrance spacing');
     }
     if(j%45===0)testTraffic.reconcile(jobs,'check',true)
   }
   assert(['walking','step','bend'].every(s=>sequence.has(s)),'walk, turn and sit');
   assert(!testTraffic.moving&&testTraffic.people.size===jobs.filter(Boolean).length,'finish shift')
 }
 const one=noJobs.slice();one[0]=allJobs[0];testTraffic.reconcile(one,'check',true);testTraffic.update(1.0);
 const startPose=testTraffic.positions().walkers[0];
 testTraffic.reconcile(noJobs,'check',true);testTraffic.update(.2);
 testTraffic.reconcile(one,'check',true);testTraffic.update(.2);
 assert(testTraffic.positions().walkers[0].y===startPose.y,'reverse an unfinished arrival');
 testTraffic.update(8);one[0]={...one[0],status:'waiting'};testTraffic.reconcile(one,'check',true);
 assert(testTraffic.positions().chairs[0].phase==='seated'&&!testTraffic.moving,'waiting keeps chair');
 testTraffic.reconcile(noJobs,'check',true);testTraffic.update(.35);testTraffic.reconcile(allJobs,'check',false);
 assert(!testTraffic.moving&&testTraffic.people.size===10,'paused motion seats everyone immediately');
 testTraffic.reconcile(noJobs,'other',true);assert(testTraffic.people.size===0,'no phantom workers on mode switch');
 const userAnimation=prefs.animate;prefs.animate=true;
 $('shift').click();traffic.update(12);frame();assert(traffic.people.size===0&&$('free').textContent==='10','end demo shift');
 $('shift').click();traffic.update(.55);frame();assert(traffic.positions().walkers.length>0,'start demo shift');
 traffic.update(12);frame();assert(traffic.positions().chairs.filter(Boolean).length===10,'demo seated');prefs.animate=userAnimation;
 // Validate contact, both orientations, interrupted arrivals and cat resumption.
 const startContact=(i=9,phase='walk')=>{
   const traffic=new OfficeTraffic(),c=new OfficeCat(),jobs=noJobs.slice();
   jobs[i]=allJobs[i];traffic.reconcile(jobs,'check',true);
   traffic.update(1.35);
   const p=traffic.people.get(jobs[i].id),pos=pathPose(p.route,p.u,1);
   c.x=Math.round(pos.x+(i===5?-1:1)*24);c.y=Math.round(pos.y)-4;
   c.phase=phase;c.next=60;c.path=[[c.x-32,c.y,20]];
   traffic.update(.01,c);
   return {traffic,c,jobs,p}
 };
 for(const i of [5,9]){
   const {traffic:crew,c,jobs,p}=startContact(i,i===5?'sit':'walk');
   assert(c.greeting&&c.greeting===crew.greeting&&c.greeting.face===(i===5?-1:1),'two-sided encounter');
   const [u,x,y]=[p.u,c.x,c.y];
   crew.reconcile(jobs,'check',true);
   for(let j=0;j<10;j++){crew.update(.1,c);c.update()}
   assert(c.x===x&&c.y===y&&u===p.u&&p.greeted,'both pause through refresh');
   crew.update(.2,c);
   assert(c.greeting===null&&p.u>u&&c.cooldown>0,'greeting ends after a second');
   c.update();assert(i===5?c.age>0:c.x!==x,'cat resumes original action');
   crew.update(10,c);assert(crew.positions().chairs[i]&&!crew.moving,'agent takes seat');
 }
 assert(!startContact(9,'nap').c.greeting,'sleeping cat left alone');
 for(const change of ['task ended','paused','mode switch','seat moved']){
   const {traffic:crew,c,jobs}=startContact();
   if(change==='task ended')crew.reconcile(noJobs,'check',true);
   if(change==='paused')crew.reconcile(jobs,'check',false);
   if(change==='mode switch')crew.reconcile(jobs,'demo',true);
   if(change==='seat moved'){jobs[2]=jobs[9];jobs[9]=null;crew.reconcile(jobs,'check',true)}
   assert(!c.greeting&&!crew.greeting,'clear encounter when '+change);
   crew.update(12,c);assert(!crew.moving,'no stuck actor after '+change)
 }
 const leaveCrew=new OfficeTraffic(),awake=new OfficeCat(),leavers=noJobs.slice();
 leavers[9]=allJobs[9];leaveCrew.reconcile(leavers,'check',false);leaveCrew.reconcile(noJobs,'check',true);
 awake.phase='sit';awake.x=400;awake.y=388;
 for(let j=0;j<140;j++){leaveCrew.update(1/30,awake);assert(!awake.greeting,'departing agents keep walking')}
 const wasAnimating=prefs.animate;prefs.animate=true;
 switchMode('live');const liveCat=kitty;
 switchMode('demo');assert(kitty!==liveCat,'demo cat isolation');
 let greetings=0,patFrames=0,lastPat=null;
 for(let j=1;j<=345;j++){
   traffic.update(1/30,kitty);
   if(Math.floor(j*8/30)>Math.floor((j-1)*8/30))kitty.update();
   if(j===100)render();
   if(kitty.greeting){
     if(!lastPat)greetings++;
     patFrames++;paint(j,state.slots,-1)
   }
   lastPat=kitty.greeting
 }
 assert(greetings===1&&patFrames>=33&&patFrames<=36,'one demo greeting');
 assert(!traffic.moving&&traffic.positions().chairs.filter(Boolean).length===10,'demo shift after greeting');
 switchMode('live');assert(kitty===liveCat,'restore live cat');
 switchMode('demo');traffic.update(12);prefs.animate=wasAnimating;frame();
 // Inject times without changing the Mac clock or the live schedule.
 const stamp=(h,m=0,s=0)=>new Date(2026,6,6,h,m,s);
 const openAt=stamp(8),noon=stamp(12),close=stamp(20);
 assert(!coolerOpen(stamp(7,59,59))&&coolerOpen(openAt),'opening time');
 assert(coolerOpen(stamp(19,59,59))&&!coolerOpen(close)&&!coolerOpen(stamp(0)),'closing time');
 const team=new OfficeTraffic();
 const visit=(room,date,jobs=noJobs,mode='live',animate=true,t=0)=>room.update(t,date,mode,true,animate,jobs,team);
 for(const draw of [0,.5,.999999]){
   const room=new WaterCooler(()=>draw);
   visit(room,stamp(7,59,59));assert(!room.open&&!room.pair.length,'closed overnight');
   visit(room,openAt);assert(!room.pair.length,'morning starts empty');
   const arrival=room.nextAt;
   assert(arrival===+openAt+(60+Math.floor(241*draw))*1000,'initial delay');
   visit(room,new Date(arrival-1));assert(!room.pair.length,'no early visit');
   visit(room,new Date(arrival));assert(room.pair.length===2&&!room.line,'walk in');
   assert(room.guests.every(g=>room.position(g,arrival).y>H),'enter from street');
   for(let ms=0;ms<coolerWalkMs;ms+=25){
     const pair=room.guests.map(g=>room.position(g,arrival+ms));
     if(pair.every(p=>p.y<H+40))assert(distance(pair[0],pair[1])>=55,'guests stay apart');
     for(const g of room.guests){
       const a=pair[g.side],b=room.position(g,room.leaveAt+coolerWalkMs-ms);
       assert(distance(a,b)<.01,'round trip through the entrance');
       assert(onFloor(a)&&a.x<=731&&a.y>=93&&(a.x===384||a.y===93),'front hall and gallery only');
       assert(a.y<=H||a.x===384,'no wall entry');
       const step=room.position(g,arrival+ms+25);
       assert(distance(a,step)<=2.8,'continuous break visit')
     }
   }
   const stay=room.leaveAt-room.seatedAt;
   assert(stay===(120+Math.floor(181*draw))*1000,'two to five minutes');
   visit(room,new Date(room.seatedAt));const speaker=room.speaker;
   assert(room.line&&new Set(room.pair).size===2,'pair chatting');
   visit(room,new Date(room.seatedAt+3000),noJobs,'live',true,24);
   assert(room.speaker!==speaker,'alternate speakers');
   const before=room.leaveAt;room.next(25);
   visit(room,new Date(before-1),noJobs,'live',false,25);
   assert(room.leaveAt===before&&room.pair.length===2&&!room.line,'paused or skipped lines never extend break');
   visit(room,new Date(before+800));
   assert(!room.line&&room.position(room.guests[0],before+800).x<coolerSeats[0].x,'walk out');
   const finished=before+coolerWalkMs;
   visit(room,new Date(finished));
   assert(!room.pair.length&&room.nextAt-finished===(480+Math.floor(601*draw))*1000,'8–18 minute gap');
   visit(room,new Date(room.nextAt-1));assert(!room.pair.length,'no lingering visitors');
   visit(room,new Date(room.nextAt));assert(room.pair.length===2,'later break');
   room.update(0,noon,'live',false,true,noJobs,team);
   assert(!room.open&&!room.pair.length,'disabled');
 }
 // Getting a task on either leg must not move either guest through a wall.
 for(const phase of ['arrival','exit'])for(const ms of [1250,3350,5050,6470])for(const side of [0,1]){
   const off=new WaterCooler(()=>.45),handoff=new OfficeTraffic();
   visit(off,noon);visit(off,new Date(off.nextAt));
   const date=new Date((phase==='arrival'?off.nextAt:off.leaveAt)+ms);
   visit(off,date);
   const person=off.guests[side],partner=off.guests[1-side],other=off.position(partner,+date);
   const pos=off.position(person,+date),claimed=noJobs.slice();claimed[person.i]=allJobs[person.i];
   handoff.reconcile(claimed,'live',true,off.departures('live',date,true));
   off.update(0,date,'live',true,true,claimed,handoff);
   assert(distance(other,off.position(partner,+date))<.01,'partner turns around from current position');
   const start=handoff.positions().walkers[0];
   assert(pos.y>=H+60||start&&distance(pos,start)<.01,'called worker takes over in place');
   for(let j=0;j<390&&handoff.moving;j++){
     handoff.update(1/30);
     for(const actor of handoff.positions().walkers)assert(onFloor(actor),'from break to desk stays on floor')
   }
   assert(handoff.positions().chairs[person.i]?.phase==='seated','called worker arrives')
 }
 // The free source seat of a transferred agent is not a second avatar.
 const changed=new OfficeTraffic(),moved=new WaterCooler(()=>.36);
 changed.reconcile(solo(4),'check',true);changed.update(15);
 changed.reconcile(solo(5),'check',true);changed.update(1.1);
 const duringMove=solo(5);
 moved.update(0,noon,'check',true,true,duringMove,changed);
 moved.update(66,new Date(moved.nextAt),'check',true,true,duringMove,changed);
 assert(moved.pair.length===2&&!moved.pair.includes(4)&&!moved.pair.includes(5),'worker and destination reserved at cooler');
 const late=new WaterCooler(()=>0);
 visit(late,stamp(19,57));visit(late,stamp(19,58));
 assert(!late.pair.length&&late.nextAt===+close,'too late to fit full visit');
 visit(late,close);assert(!late.pair.length&&!late.open,'no guests after 8 PM');
 for(let mask=0;mask<1024;mask++){
   const busy=allJobs.map((a,i)=>mask&(1<<i)?a:null);
   const area=new WaterCooler(()=>.3);
   visit(area,noon,busy);visit(area,new Date(area.nextAt),busy);
   const want=busy.filter(a=>!a).length>=2?2:0;
   assert(area.pair.length===want&&new Set(area.pair).size===want&&area.pair.every(i=>!busy[i]),'only available workers at cooler')
 }
 for(const side of [0,1]){
   const off=new WaterCooler(()=>.45),handoff=new OfficeTraffic();
   visit(off,noon);visit(off,new Date(off.nextAt));const date=new Date(off.seatedAt+5000);
   visit(off,date);
   const worker=off.pair[side],partner=off.pair[1-side],claimed=noJobs.slice();claimed[worker]=allJobs[worker];
   assert(off.departures('demo',date,true).size===0&&off.departures('live',close,true).size===0,'no carry across modes or hours');
   handoff.reconcile(claimed,'live',true,off.departures('live',date,true));
   const trip=handoff.people.get(allJobs[worker].id);
   assert(trip.route.fromCooler&&handoff.positions().walkers[0].x===coolerSeats[side].x,'starts from cooler');
   off.update(1,date,'live',true,true,claimed,handoff);
   assert(!off.pair.includes(worker)&&off.pair.includes(partner)&&!off.line,'no clone during handoff');
   handoff.update(10);off.update(80,new Date(+date+10000),'live',true,true,claimed,handoff);
   assert(handoff.positions().chairs[worker].phase==='seated'&&!off.pair.length,'partner goes home');
   handoff.reconcile(noJobs,'live',true);assert(trip.route===routes[worker],'ordinary exit after cooler')
 }
 for(const d of desks)for(const origin of coolerSeats){
   const route=routeFor(d,origin);
   assert(Number.isFinite(route.walk)&&route.walk>0,'finite walk');
   for(let a=0;a<route.walk;a+=1/30){
     const face=pathPose(route,a,1);
     assert(onFloor(face),'cooler path avoids other desks')
   }
 }
 const simulatedDate=window.Date,origPrefs={...prefs},keptTick=state.tick;
 const actualTotals=[$('working').textContent,$('waiting').textContent,$('free').textContent];
 let simulatedClock=noon.getTime();
 window.Date=class extends simulatedDate{constructor(...a){if(a.length)super(...a);else super(simulatedClock)}};
 prefs.animate=true;prefs.bubbles=true;prefs.cooler=true;
 const previousRoom=cooler;cooler=new WaterCooler(()=>0);state.tick=0;paint(0,state.slots,-1);
 assert(!cooler.pair.length&&$('smallTalk').hidden,'empty cooler initially');
 simulatedClock=cooler.nextAt;paint(0,state.slots,-1);
 simulatedClock=cooler.seatedAt;paint(0,state.slots,-1);
 assert(cooler.pair.length===2&&!$('smallTalk').hidden,'visible idle conversation');
 const prev=$('smallTalk').textContent;$('coolerZone').click();assert(prev!==$('smallTalk').textContent,'click next chat');
 for(let i=0;i<exchanges.length;i++){
   for(let j=0;j<3;j++){
     drawCooler(state.tick+j*turnTicks,new Date(simulatedClock));
     const rect=$('smallTalk').getBoundingClientRect();
     assert(rect.left>=stage.left+618*stage.width/W&&rect.right<=stage.left+765*stage.width/W&&rect.bottom<=stage.top+34*stage.height/H,'dialogue within alcove: '+$('smallTalk').textContent)
   }
   cooler.next(state.tick)
 }
 assert(JSON.stringify(actualTotals)===JSON.stringify([$('working').textContent,$('waiting').textContent,$('free').textContent]),'idle does not affect counts');
 prefs.bubbles=false;paint(0,state.slots,-1);assert($('smallTalk').hidden,'bubble setting');
 prefs.bubbles=true;skyOverride='Night';paint(0,state.slots,-1);assert(cooler.pair.length===2,'night preview does not close cooler');
 skyOverride='Day';simulatedClock=+close;paint(0,state.slots,-1);
 assert(!cooler.pair.length&&$('smallTalk').hidden&&!cooler.open,'day preview cannot open cooler');
 const calendarCases=[[2026,11,31,'DEC','31'],[2027,0,1,'JAN','1'],[2028,1,29,'FEB','29'],[2028,2,1,'MAR','1']];
 const stamps=new Set();
 prefs.animate=false;
 for(const [year,month,day,m,d] of calendarCases){
   simulatedClock=+new simulatedDate(year,month,day,0,0,0);
   const value=wallDate(new Date());assert(value.month===m&&value.day===d,'local calendar date');
   paint(100,state.slots,-1);
   // The WebKit file-backed environment is display-only. Inspect the same
   // calendar renderer independently without reading back a local image.
   const before=ctx,cal=surface(86,1);ctx=cal.getContext('2d');calendarPage(new Date());
   const card=ctx.getImageData(300,24,35,39).data;ctx=before;
   stamps.add(Array.from(card).join(','))
 }
 assert(stamps.size===4,'calendar redrawn during midnight and leap day changes');
 window.Date=simulatedDate;skyOverride='';Object.assign(prefs,origPrefs);state.tick=keptTick;cooler=previousRoom;cooler.reset();state.redraw=true;frame();
 // Weather model mapping, age limits and preview isolation.
 const truePacket={enabled:true,status:'live',checked:Date.now()/1000,next:Date.now()/1000+900,
     reading:{time:Date.now()/1000,temperature:14.5,code:3,cover:66,wind:19.6,direction:334,mm:0}};
 window.receiveWeather(truePacket);
 switchMode('live');frame();
 assert(reading.temperature===14.5&&weather.kind==='Overcast'&&!weather.wet,'live reading');
 assert(!rainSound.enabled&&!rainSound.context&&!rainSound.source,'sound starts muted');
 for(const key of Object.keys(weatherExamples)){
    previewWeather(key);paint(60,state.slots,-1);
    assert(weather.kind===key&&$('weatherReset').hidden===false,'scene '+key);
    assert(reading.temperature===14.5,'preview preserves live temperature')
 }
 for(const code of [51,53,55,56,57,61,63,65,66,67,80,81,82,95,96,99])
   assert(interpretWeather({...truePacket.reading,code}).wet,'rain code '+code);
 for(const code of [71,73,75,77,85,86])
   assert(!interpretWeather({...truePacket.reading,code,mm:1}).wet,'snow is distinct from rain');
 previewWeather('Storm');prefs.lightning=true;prefs.animate=true;assert(stormPulse(59)>0,'storm glow');
 prefs.animate=false;assert(stormPulse(59)===0,'no flashes when paused');prefs.animate=true;
 prefs.lightning=false;assert(stormPulse(59)===0,'lightning control');
 prefs.lightning=true;weatherUntil=Date.now()-1;updateWeather();
 assert(weather.kind==='Overcast'&&!weatherOverride&&$('weatherReset').hidden,'weather preview expires');
 window.receiveWeather({...truePacket,status:'cached'});assert(feedStatus==='cached','offline state');
 window.receiveWeather({...truePacket,status:'cached',reading:{...truePacket.reading,time:Date.now()/1000-3660}});
 assert(!reading&&weather.kind==='None','expired cache falls back');
 window.receiveWeather({enabled:false,status:'off'});assert(!reading&&feedStatus==='off','disabled');
 window.receiveWeather(truePacket);
 $('thermometer').click();
 assert($('heading').textContent==='Lisbon weather'&&detail.textContent.includes('14.5 °C'),'temperature access');
 assert(detail.querySelectorAll('a').length===2&&detail.querySelectorAll('.weatherGrid button').length===9,'credit and previews');
 detail.querySelector('.rainPreview').click();assert(weather.wet&&panel.hidden,'rain watch shortcut');
 const envCrew=new OfficeTraffic();
 envCrew.reconcile(allJobs,'test',true);
 assert([...envCrew.people.values()].every(item=>item.umbrella),'rain umbrellas');
 previewWeather('');envCrew.reconcile(allJobs,'other',true);
 assert([...envCrew.people.values()].every(item=>!item.umbrella),'no umbrellas when dry');
 for(const kind of Object.keys(weatherChats)){
   assert(breakChat(0,kind)===weatherChats[kind][0],'relevant water cooler chat');
   for(const topic of weatherChats[kind])for(const phrase of topic){
     const b=$('smallTalk');b.textContent=phrase;b.hidden=false;
     assert(b.getBoundingClientRect().bottom<=stage.top+34*stage.height/H,'weather line fits: '+phrase)
   }
 }
 $('smallTalk').hidden=true;
 // Rain can begin mid-walk, mid-nap, during a greeting or on an ordinary sit.
 for(const delay of [0,30,73,138,209,267,329]){
   for(let route=0;route<tours.length;route++){
     const c=new OfficeCat();if(delay)c.wake(route);
     for(let q=0;q<delay;q++)c.update(false);
     let seen=false;
     for(let q=0;q<500;q++){
       c.update(true);
       if(c.phase==='watch'){seen=true;break}
       if(c.phase==='walk')assert(onFloor(c),'rain cat stays in aisles')
     }
     assert(seen&&c.x===perch.x&&c.y===perch.y,'found right sill after route '+route);
     c.pet();assert(c.affection===13,'cat can be petted on sill');
     for(let q=0;q<410&&c.phase!=='nap';q++)c.update(false);
     assert(c.phase==='nap'&&c.x===homeBed[0]&&c.y===homeBed[1],'returns after rain')
   }
 }
 for(const stop of [1,18,22,63,92,98,115,280]){
   const c=new OfficeCat();
   for(let i=0;i<stop;i++)c.update(true);
   for(let i=0;i<800&&c.phase!=='nap';i++)c.update(false);
   assert(c.phase==='nap'&&c.x===homeBed[0]&&c.y===homeBed[1],'rain cancellation restores bed')
 }
 switchMode('demo');assert(weatherOverride==='Rain','rain demo');
 let pat=false,watch=false;
 for(let j=1;j<=660;j++){
   traffic.update(1/30,kitty);if(kitty.greeting)pat=true;
   if(Math.floor(j*8/30)>Math.floor((j-1)*8/30))kitty.update(weather.wet);
   if(kitty.phase==='watch'){watch=true;paint(j,state.slots,-1)}
 }
 assert(pat&&watch,'demo greeting then window watch');
 assert(traffic.positions().chairs.filter(Boolean).length===10,'rain demo seated');
 const center=$('kitten').getBoundingClientRect();
 assert(document.elementFromPoint(center.left+center.width/2,center.top+center.height/2).id==='kitten','perched cat click target');
 const aFooter=$('roster').getBoundingClientRect(),bFooter=$('weatherButton').getBoundingClientRect();
 assert(aFooter.right<=bFooter.left&&bFooter.right<=document.querySelector('.tools').getBoundingClientRect().left,'footer no overlap');
 // The tour uses the same assignment system as the real inspector.
 frame();
 for(const target of [1,5,8,4]){
   assert(!$('tour').hidden&&!$('tour').disabled,'tour ready');
   $('tour').click();
   assert(state.slots[target]?.id==='cyan'&&$('tour').disabled,'tour selected next room');
   assert(kitty.requested===target,'cat follows room tour');
   traffic.update(12);state.redraw=true;frame();
   assert(traffic.positions().chairs[target]?.i===4,'tour retains the research character')
 }
 assert(!$('report').hidden&&!$('report').disabled,'preview ready');
 $('report').click();
 assert($('working').textContent==='8'&&$('numClaude').textContent==='3'&&$('free').textContent==='4','drop active count immediately');
 const done=traffic.people.get('demo-worker-0');
 assert(done?.route.report?.seat===2,'first demo worker delivers to Testing');
 traffic.update(done.hold+done.route.report.arrive+1.5);frame();
 assert(buttons[2].v.textContent==='Got it!','visible receipt');
 traffic.update(20);frame();
 assert(!traffic.people.has('demo-worker-0')&&buttons[2].v.textContent!=='Got it!','exit and restore caption');
 $('live').click();assert($('report').hidden,'no live simulation button');
 demoPreview();traffic.update(16);state.redraw=true;frame();
 const offline=new OfflineAudioContext(2,44100*2,44100);
 rainSound.context=offline;rainSound.gain=offline.createGain();rainSound.gain.gain.value=0;rainSound.gain.connect(offline.destination);
 rainSound.enabled=true;tuneRain();
 assert(rainSound.source&&rainSound.source.loop,'looping stereo synth');
 const offlineDone=offline.startRendering().then(buf=>{
   for(let channel=0;channel<2;channel++){
     const samples=buf.getChannelData(channel);
     const rms=Math.sqrt(samples.reduce((sum,v)=>sum+v*v,0)/samples.length);
     assert(rms>.0005&&rms<.1&&samples.every(v=>Number.isFinite(v)&&Math.abs(v)<1),'valid audio levels')
   }
   rainSound.enabled=false;tuneRain();
   assert(!rainSound.source,'audio stops');
   rainSound.context=null;rainSound.gain=null;
   return 'offline stereo passed'
 });
 if(location.hash==='#panel')buttons[1].b.click();
 return offlineDone.then(msg=>msg+' / '+reports27+' report routes / 4 providers + 4 sliding doors + 90 desk transfers + 56 lounge transfers + 18 cat calls / '+bridge+' / '+[innerWidth,innerHeight,$('scene').clientWidth,$('scene').clientHeight,document.querySelector('.bubble').offsetWidth].join('/'));
})()
