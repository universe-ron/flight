import {groups,menus,practice,initialState,auxOptions,sourceURL} from './ins-data.js';
const KEY='flightdeck.ins.trainer.v1';
const esc=s=>String(s??'').replace(/[&<>"']/g,x=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[x]));
const mod=(n,l)=>(n+l)%l;
export function renderINS(root){
 let state=initialState(),g=0,p=0,stack=['TOP'],selected=null,mode='learn',task=0,history=[],attempts=0,cursor=false,field=0,pending=null,codeBuffer='',mfdMenu=false,guide='navigation',notice='',examDone=false;
 let learned={};try{learned=JSON.parse(localStorage.getItem(KEY)||'{}')||{};}catch{}
 const cur=()=>groups[g].pages[p], menu=()=>stack.at(-1);
 const val=k=>state[k]??'OFF';
 const mapOpts={'TRAFFIC':['OFF','ON'],'TOPO':['OFF','ON'],'TERRAIN':['OFF','ON'],'AIRWAYS':['OFF','AIRWY ON','AIRWY LO','AIRWY HI'],'DCLTR':['DCLTR','DCLTR-1','DCLTR-2','DCLTR-3']};
 const mapHelp={'TRAFFIC':'Show available traffic information.','TOPO':'Show topographic information such as land/water features.','TERRAIN':'Show terrain information.','AIRWAYS':'Cycle airway layers: all, low, high, off.','DCLTR':'Cycle map detail from full to active-flight-plan only.'};
 const hints=['PFD → WIND → OPTN1','PFD → HSI FMT → ARC HSI','PFD → ALT UNIT → HPA','Top-level CDI: cycle until VOR2','Large FMS → AUX; small FMS → GPS Status','AUX → System Setup → FMS PUSH → Time Format → small FMS → ENT','AUX → Utility → FMS PUSH → Generic Timer direction → small FMS → ENT'];
 const mark=(key)=>{learned[key]=true;try{localStorage.setItem(KEY,JSON.stringify(learned));}catch{}};
 const log=text=>{history.push(text);if(history.length>120)history.shift();attempts++;};
 const btn=(label,action,active=false,extra='')=>'<button type="button" data-ins-act="'+esc(action)+'" class="'+(active?'ins-active':'')+'" '+extra+'>'+esc(label)+'</button>';
 const ref=page=>'<a href="'+sourceURL+'" target="_blank" rel="noopener">Garmin Pilot’s Guide · '+esc(page)+' ↗</a>';
 function reset(){state=initialState();g=0;p=0;stack=['TOP'];selected=null;cursor=false;field=0;pending=null;codeBuffer='';mfdMenu=false;history=[];attempts=0;notice='';examDone=false;}
 function fields(){return cur().options.filter(k=>Object.hasOwn(auxOptions,k));}
 function rotate(which,delta){
  log(which+' FMS '+(delta>0?'CW':'CCW'));guide='navigation';selected=null;
  if(cursor&&fields().length){if(which==='Large'){field=mod(field+delta,fields().length);pending=null;}else{const k=fields()[field],o=auxOptions[k];pending=o[mod(o.indexOf(pending??state[k])+delta,o.length)];}}
  else if(which==='Large'){g=mod(g+delta,groups.length);p=0;mfdMenu=false;}
  else{p=mod(p+delta,groups[g].pages.length);mfdMenu=false;}
  mark('page:'+cur().name);
 }
 function soft(name){
  const old=menu(),entry=menus[old].find(x=>x.name===name);if(!entry)return;
  log('PFD '+name);selected=entry;guide='pfd';mark('PFD:'+old+':'+name);
  if(entry.sub){if(name==='INSET')state.inset='ON';if(name==='CODE')codeBuffer='';stack.push(entry.sub);return;}
  if(entry.values){state[name]=entry.values[mod(entry.values.indexOf(val(name))+1,entry.values.length)];return;}
  if(old==='WIND')state.wind=name;
  else if(old==='HSI FMT')state.hsi=name;
  else if(old==='ALT UNIT')state.baroUnit=name;
  else if(old==='INSET'&&name==='OFF'){state.inset='OFF';stack=['TOP'];}
  else if(old==='XPDR'&&['STBY','ON','ALT','GND'].includes(name))state.xpdr=name;
  else if(old==='XPDR'&&name==='VFR')state.code='1200';
  else if(old==='CODE'){
   if(name==='BKSP')codeBuffer=codeBuffer.slice(0,-1);
   else if(/^\d$/.test(name)){codeBuffer+=name;if(codeBuffer.length===4){state.code=codeBuffer;stack.pop();codeBuffer='';}}
  }
  else if(name==='STD BARO')state.baro='29.92';
  else if(name==='DFLTS'){const d=initialState();for(const k of ['wind','hsi','baroUnit','CDI','inset','BRG1','BRG2','METERS','DME'])state[k]=d[k]??'OFF';}
  else notice='This item is included as a reference; its full device interaction is not implemented.';
 }
 function correct(){const q=practice[task];return q.key==='page'?cur().name===q.value:state[q.key]===q.value;}
 function knob(title,key){return '<div class="ins-knob"><span>'+title+'</span><div class="ins-knobrow">'+btn('−',key+':-1',false,'aria-label="'+title+' counterclockwise"')+'<div class="ins-dial" aria-hidden="true">◉</div>'+btn('+',key+':1',false,'aria-label="'+title+' clockwise"')+'</div></div>';}
 function draw(){
  const page=cur(),q=practice[task],sub=menus[menu()],hide=mode==='exam'&&!examDone;
  const opts=fields();
  root.innerHTML='<section class="ins-trainer"><div class="ins-top"><div><a href="#da40">← DA40 Training</a><h1>INS · DA40 Avionics Lab</h1><p>Explore each menu, explain its purpose, then perform the setting.</p></div><div class="ins-count">'+Object.keys(learned).length+' explored</div></div>'+
  '<div class="ins-mode" role="group" aria-label="Training mode">'+btn('Explore / 探索','mode:learn',mode==='learn')+btn('Guided / 練習','mode:guided',mode==='guided')+btn('Exam / 考試','mode:exam',mode==='exam')+btn('Reset panel','reset')+'</div>'+
  (mode!=='learn'?'<div class="ins-task"><b>Task '+(task+1)+' / '+practice.length+'</b><h3>'+esc(q.q)+'</h3><p>'+esc(q.zh)+'</p><div>'+btn('Check result','check')+btn('Next task','next')+' <span>'+attempts+' actions</span></div>'+(mode==='guided'?'<p><b>Hint:</b> '+esc(hints[task])+'</p>':'')+(examDone?'<strong class="'+(correct()?'ins-good':'ins-bad')+'">'+(correct()?'Correct / 正確':'Not completed / 尚未完成')+'</strong>':'')+'</div>':'')+
  '<div class="ins-cockpit"><section class="ins-panel" aria-label="PFD trainer"><div class="ins-panel-head"><span>01 / PFD</span><span>PRIMARY FLIGHT</span></div><div class="ins-indicators"><div><small>HDG / TRAINING</small><strong>090°</strong></div><div><small>ALT</small><strong>3,000 ft</strong></div><div><small>BARO</small><strong>'+esc(state.baroUnit==='HPA'?(Number(state.baro)*33.8639).toFixed(0)+' hPa':state.baro+' inHg')+'</strong></div></div>'+
  '<div class="ins-horizon"><span class="ins-level">— ◇ —</span><div class="ins-horizon-data"><small>CDI <b>'+esc(state.CDI)+'</b></small><small>HSI <b>'+esc(state.hsi)+'</b></small><small>WIND <b>'+esc(state.wind)+'</b></small></div></div>'+
  '<div class="ins-indicators"><div><small>XPDR</small><strong>'+esc(state.xpdr)+'</strong></div><div><small>CODE</small><strong>'+esc(codeBuffer||state.code)+'</strong></div><div><small>INSET</small><strong>'+esc(state.inset)+'</strong></div></div><div class="ins-path">'+esc(stack.join(' › '))+'</div><div class="ins-softkeys">'+sub.map(x=>btn(x.name,'pfd:'+x.name,selected?.name===x.name)).join('')+(stack.length>1?btn('BACK','back'):'')+'</div></section>'+
  '<section class="ins-panel" aria-label="MFD trainer"><div class="ins-panel-head"><span>02 / MFD</span><span>MULTI-FUNCTION</span></div><div class="ins-group">'+groups.map((x,i)=>'<span class="'+(g===i?'ins-current':'')+'">'+x.name+'</span>').join('')+'</div><div class="ins-screen"><div class="ins-page-title"><small>'+esc(groups[g].name)+' / '+(p+1)+' of '+groups[g].pages.length+'</small><h3>'+esc(page.name)+'</h3><p>'+esc(page.zh)+'</p></div>'+
  (hide?'<ul>'+page.fields.map(x=>'<li>'+esc(x)+'</li>').join('')+'</ul>':'<p>'+esc(page.purpose)+'</p><ul>'+page.fields.map(x=>'<li>'+esc(x)+'</li>').join('')+'</ul>')+
  (opts.length?'<div class="ins-fields">'+opts.map((k,i)=>'<div class="'+(cursor&&i===field?'ins-field-selected':'')+'"><span>'+esc(k)+'</span><b>'+esc(cursor&&i===field&&pending!==null?pending+' *':state[k])+'</b></div>').join('')+'</div>':'')+
  (page.name==='Navigation Map'?'<div class="ins-map-fields">'+Object.entries(mapOpts).map(([k,v])=>btn(k+' · '+(state['MAP:'+k]??v[0]),'map:'+k,(state['MAP:'+k]??v[0])!==v[0])).join('')+'</div>':'')+
  (mfdMenu?'<div class="ins-menu-note">'+(opts.length?'Use FMS cursor and ENT to configure the supported fields.':'Page-specific options are described in the linked guide. Full MENU behavior is not yet implemented.')+'</div>':'')+'</div>'+
  '<div class="ins-knobs">'+knob('Large FMS','large')+knob('Small FMS','small')+'</div><div class="ins-keys">'+btn('FMS PUSH','cursor',cursor)+btn('ENT','ent')+btn('CLR','clr')+btn('MENU','menu',mfdMenu)+'</div><small class="ins-mfd-hint">'+(cursor?'Cursor active · outer selects field · inner changes value':'Cursor off · outer selects group · inner selects page')+'</small></section></div>'+
  (notice?'<p class="ins-notice" role="status">'+esc(notice)+'</p>':'')+
  (!hide?'<div class="ins-teaching"><section><h2>What is on this page?</h2><div class="ins-tabs">'+btn('MFD page','guide:navigation',guide==='navigation')+btn('PFD option','guide:pfd',guide==='pfd')+'</div>'+
   (guide==='pfd'?'<h3>'+esc(selected?.name||menu())+' '+esc(selected?.zh||'')+'</h3><p>'+esc(selected?.purpose||'Select a PFD softkey above to inspect its meaning.')+'</p>'+(selected?'<p><b>Options / settings</b> '+esc(selected.sub?menus[selected.sub].map(v=>v.name).join(' · '):selected.values?selected.values.join(' / '):'See guide for operation details.')+'</p>'+ref(selected.ref):ref('1-20–1-24')):'<h3>'+esc(page.name)+'</h3><p><b>Purpose / 用途</b> '+esc(page.purpose)+'</p><p><b>On the page / 內容</b> '+esc(page.fields.join(' · '))+'</p><p><b>How to access or set / 操作</b> '+esc(page.steps)+'</p>'+(page.options.length?'<p><b>Options / 選項</b> '+esc(page.options.join(' · '))+'</p>':'')+'<small>'+ref(page.ref)+'</small>')+
   '</section><section><h2>Menu map</h2><p>Turn the virtual FMS knobs above; this is a reference index.</p>'+groups.map(x=>'<details '+(groups[g]===x?'open':'')+'><summary>'+esc(x.name)+' · '+x.pages.length+' pages</summary><ul>'+x.pages.map(v=>'<li>'+esc(v.name)+'</li>').join('')+'</ul></details>').join('')+'</section></div>':'')+
  (mode!=='learn'?'<details class="ins-log"><summary>Operation log / 操作紀錄</summary><ol>'+history.map(x=>'<li>'+esc(x)+'</li>').join('')+'</ol></details>':'')+
  '<p class="ins-disclaimer">Independent ground-study prototype · Garmin DA40/40F guide 190-00592-03 Rev A (2007), software 369.13+. The layout is an original teaching representation, not Garmin software. PFD menus, selected settings and MFD browsing are interactive; other page details are study references, not a full simulation. Actual installation and instructor guidance take precedence. <a href="'+sourceURL+'" target="_blank" rel="noopener">Open manual ↗</a></p></section>';
  root.querySelector('.ins-trainer').onclick=onClick;
 }
 function onClick(e){
  const b=e.target.closest('[data-ins-act]');if(!b||!root.querySelector('.ins-trainer'))return;
  const a=b.dataset.insAct;notice='';
  if(a.startsWith('mode:')){mode=a.split(':')[1];reset();}
  else if(a==='reset')reset();
  else if(a==='next'){task=mod(task+1,practice.length);reset();}
  else if(a==='check'){examDone=true;if(correct())mark('task:'+task);}
  else if(a.startsWith('pfd:'))soft(a.slice(4));
  else if(a.startsWith('map:')){const k=a.slice(4),v=mapOpts[k],id='MAP:'+k;state[id]=v[mod(v.indexOf(state[id]??v[0])+1,v.length)];notice=k+' — '+mapHelp[k];log('MFD '+k);mark(id);}
  else if(a==='back'){if(stack.length>1)stack.pop();selected=null;log('PFD BACK');}
  else if(a.startsWith('large:')||a.startsWith('small:'))rotate(a.startsWith('large')?'Large':'Small',Number(a.split(':')[1]));
  else if(a==='cursor'){log('FMS PUSH');if(!fields().length){notice='No editable fields implemented on this page.';}else{cursor=!cursor;field=0;pending=null;}}
  else if(a==='ent'){log('ENT');if(cursor&&pending!==null){state[fields()[field]]=pending;pending=null;notice='Setting confirmed.';}}
  else if(a==='clr'){log('CLR');cursor=false;pending=null;mfdMenu=false;}
  else if(a==='menu'){log('MENU');mfdMenu=!mfdMenu;}
  else if(a.startsWith('guide:'))guide=a.split(':')[1];
  draw();
 }
 draw();
}
