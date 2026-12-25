import {groups,menus,practice,initialState,auxOptions,sourceURL,pfdSlots,mfdSlots} from './ins-data.js?v=2';
const KEY='flightdeck.ins.trainer.v1';
const esc=s=>String(s??'').replace(/[&<>"']/g,x=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[x]));
const mod=(n,l)=>(n+l)%l;
export function renderINS(root){
 let state=initialState(),g=0,p=0,stack=['TOP'],selected=null,mode='learn',task=0,history=[],attempts=0,cursor=false,field=0,pending=null,codeBuffer='',mfdMenu=false,guide='navigation',notice='',examDone=false;
 let focus='all',mfdLayer='TOP',pfdPopup='',mfdPopup='',tx='COM1',rx=new Set(['COM1']),navSel=1,comSel=1,radios={},heading=90,altSel=3000,course=90,range=10,gpsReceiver='GPS1',navVol=50,comVol=50,ident=false,squelch=true,pan=false,backup=false;
 const initHardware=()=>{mfdLayer='TOP';pfdPopup='';mfdPopup='';tx='COM1';rx=new Set(['COM1']);navSel=1;comSel=1;radios={NAV1:[113.0,115.2],NAV2:[110.3,114.5],COM1:[118.0,121.85],COM2:[120.5,122.8]};heading=90;altSel=3000;course=90;range=10;gpsReceiver='GPS1';navVol=50;comVol=50;ident=false;squelch=true;pan=false;backup=false;};initHardware();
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
 function reset(){initHardware();state=initialState();g=0;p=0;stack=['TOP'];selected=null;cursor=false;field=0;pending=null;codeBuffer='';mfdMenu=false;history=[];attempts=0;notice='';examDone=false;}
 function fields(){return cur().options.filter(k=>Object.hasOwn(auxOptions,k));}
 function rotate(which,delta){
  log(which+' FMS '+(delta>0?'CW':'CCW'));guide='navigation';selected=null;mfdLayer='TOP';mfdPopup='';
  if(cursor&&fields().length){if(which==='Large'){field=mod(field+delta,fields().length);pending=null;}else{const k=fields()[field],o=auxOptions[k];pending=o[mod(o.indexOf(pending??state[k])+delta,o.length)];}}
  else if(which==='Large'){g=mod(g+delta,groups.length);p=0;mfdMenu=false;}
  else{p=mod(p+delta,groups[g].pages.length);mfdMenu=false;}
  mark('page:'+cur().name);
 }
 function soft(name){
  const old=menu(),entry=menus[old].find(x=>x.name===name)||menus.TOP.find(x=>x.name===name);
  if(name==='ARC HSI'&&old==='PFD'){state.hsi='ARC HSI';log('PFD ARC HSI');selected=menus['HSI FMT'][1];guide='pfd';return;}
  if(!entry)return;
  log('PFD '+name);selected=entry;guide='pfd';mark('PFD:'+old+':'+name);
  if(['ALERTS','TMR/REF','NRST','ADF/DME'].includes(name)){pfdPopup=pfdPopup===name?'':name;return;}
  if(name==='IDENT'){pfdPopup='IDENT · training indication';if(old==='CODE')stack=['TOP'];return;}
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
   else if(/^\d$/.test(name)){codeBuffer+=name;if(codeBuffer.length===4){state.code=codeBuffer;stack=['TOP'];codeBuffer='';}}
  }
  else if(name==='STD BARO'){state.baro='29.92';stack=['TOP'];}
  else if(name==='DFLTS'){const d=initialState();for(const k of ['wind','hsi','baroUnit','CDI','inset','BRG1','BRG2','METERS','DME'])state[k]=d[k]??'OFF';}
  else notice='This item is included as a reference; its full device interaction is not implemented.';
 }
 function correct(){const q=practice[task];return q.key==='page'?cur().name===q.value:state[q.key]===q.value;}
 function knob(title,key){return '<div class="ins-knob"><span>'+title+'</span><div class="ins-knobrow">'+btn('−',key+':-1',false,'aria-label="'+title+' counterclockwise"')+'<div class="ins-dial" aria-hidden="true">◉</div>'+btn('+',key+':1',false,'aria-label="'+title+' clockwise"')+'</div></div>';}

 function blankSlot(){return '<div class="ins-slot ins-empty" aria-hidden="true"><span></span><i></i></div>';}
 function slots(names,kind){return '<div class="ins-slotbar" aria-label="'+kind+' physical softkeys">'+names.map((name,i)=>{if(!name)return blankSlot();let action=kind==='PFD'?(name==='BACK'?'back':'pfd:'+name):'mfdsoft:'+name;let display=name;if(kind==='PFD'&&name==='DCLTR')display=state.DCLTR||name;if(kind==='MFD'&&name==='DCLTR')display=state['MAP:DCLTR']||name;if(kind==='MFD'&&name==='AIRWAYS')display=state['MAP:AIRWAYS']==='OFF'||!state['MAP:AIRWAYS']?'AIRWAYS':state['MAP:AIRWAYS'];let active=kind==='PFD'&&(name===state.wind||name===state.hsi||name===state.baroUnit||name===state.xpdr||state[name]==='ON')||kind==='MFD'&&(state['MAP:'+name]==='ON'||name===gpsReceiver);return '<div class="ins-slot" data-slot="'+(i+1)+'">'+btn(display,action,active,'aria-label="'+esc(kind+' softkey '+(i+1)+' '+display)+'"')+'<i aria-hidden="true"></i></div>';}).join('')+'</div>';}
 function rotary(label,id,dual=false,push=true){const arrows=(k,n)=>'<div class="ins-rot-step"><small>'+n+'</small>'+btn('−','hardware:'+k+':-1',false,'aria-label="'+label+' '+n+' counterclockwise"')+btn('+','hardware:'+k+':1',false,'aria-label="'+label+' '+n+' clockwise"')+'</div>';return '<div class="ins-rotary"><span>'+label+'</span>'+(push?btn('●','hardware:'+id+':push',false,'aria-label="'+label+' knob push"'):'<span class="ins-knob-cap">●</span>')+arrows(id,dual?'outer':'turn')+(dual?arrows(id+'inner','inner'):'')+'</div>';}
 function bezel(kind,content,softbar){const isMFD=kind==='MFD';return '<section class="ins-deck-unit ins-'+kind.toLowerCase()+'-unit" aria-label="'+kind+' training panel"><div class="ins-panel-head">'+kind+' <span>DA40 · TRAINING</span></div><div class="ins-bezel"><aside class="ins-edge ins-left">'+rotary('NAV VOL/ID','navvol')+btn('↔ NAV','hardware:navswap:push')+rotary('NAV','nav',true)+rotary('HDG','hdg')+(isMFD?'<div class="ins-afcs">'+['AP','','FD','HDG','NAV','APR','ALT','VNV','VS','NOSE UP','FLC','NOSE DN'].map(n=>n?btn(n,'ref:AFCS '+n):'<span></span>').join('')+'</div>':'<div class="ins-edge-spacer"></div>')+rotary('ALT','alt',true,false)+'</aside><div class="ins-glass">'+radioBar()+content+softbar+'</div><aside class="ins-edge ins-right">'+rotary('COM VOL/SQ','comvol')+btn('↔ COM','hardware:comswap:push')+rotary('COM','com',true)+rotary('CRS/BARO','baro',true)+rotary('RANGE','range')+'<div class="ins-hardkeys">'+['D→','MENU','FPL','PROC','CLR','ENT'].map(n=>btn(n,'hard:'+kind+':'+n)).join('')+'</div>'+rotary('FMS',isMFD?'mfdFms':'pfdFms',true)+'</aside></div></section>';}
 function radioBar(){const format=(k,n)=>Number(radios[k][n]).toFixed(k.startsWith('COM')?3:2);return '<div class="ins-radio-bar">'+['NAV1','NAV2','COM1','COM2'].map(k=>'<div><small>'+k+(tx===k?' · TX':'')+'</small><b>'+format(k,0)+'</b><em class="'+((k==='NAV'+navSel||k==='COM'+comSel)?'ins-tuned':'')+'">'+format(k,1)+'</em></div>').join('')+'</div>';}
 function audio(){return '<section class="ins-audio-unit" aria-label="Audio panel"><div class="ins-panel-head">AUDIO</div><div class="ins-audio-grid">'+['COM1 MIC','COM1','COM2 MIC','COM2','COM3 MIC','COM3','COM 1/2','TEL','PA','SPKR','MKR MUTE','HI SENS','DME','NAV1','ADF','NAV2','AUX','','MAN SQ','PLAY','PILOT','COPLT'].map(n=>n?btn(n,'audio:'+n,rx.has(n)||n===tx+' MIC'):'<span></span>').join('')+'</div>'+btn('VOL / SQ','ref:Audio volume and squelch')+btn('DISPLAY BACKUP','audio:DISPLAY BACKUP',backup)+'</section>';}
 function hsiDisplay(){const arc=state.hsi==='ARC HSI';return '<div class="ins-hsi-figure '+(arc?'ins-hsi-arc':'')+'"><div class="ins-compass"><span class="ins-compass-n">N</span><span class="ins-compass-e">E</span><span class="ins-compass-s">S</span><span class="ins-compass-w">W</span><i style="transform:rotate('+(heading-90)+'deg)" class="ins-heading-pointer"></i><i style="transform:rotate('+(course-90)+'deg)" class="ins-course-pointer '+(state.CDI==='GPS'?'ins-gps':'')+'"></i><b>090°</b></div><small>HDG '+String(heading).padStart(3,'0')+'° · CRS '+String(course).padStart(3,'0')+'°</small></div>';}
 function windDisplay(){if(state.wind==='OFF')return '';const values={OPTN1:'HEAD 12 kt · FROM R 5 kt',OPTN2:'113° / 13 kt',OPTN3:'113° · HEAD 12 · FROM R 5'};return '<div class="ins-wind-box"><small>WIND '+esc(state.wind)+'</small><b>'+values[state.wind]+'</b></div>';}
 function mfdPageSlots(page){if(mfdLayer!=='TOP'||page.name==='Navigation Map')return mfdSlots[mfdLayer];if(page.name==='GPS Status')return ['ENGINE','','','GPS1','GPS2','','RAIM','SBAS','','','',''];const arr=Array(12).fill('');arr[0]='ENGINE';return arr;}
 function eis(){return '<aside class="ins-eis"><small>EIS · SAMPLE</small>'+[['MAN IN','24.0'],['RPM','2300'],['FUEL FLOW','9.4'],['FUEL PRES','5.0'],['CHT','340'],['OIL TEMP','180'],['OIL PRES','65'],['AMPS','5'],['VOLTS','28'],['FUEL QTY','15 / 15']].map(([k,v])=>'<div><span>'+k+'</span><b>'+v+'</b><i></i></div>').join('')+'</aside>';}
 function gpsView(){return '<div class="ins-gps-grid"><div><h4>Constellation</h4><div class="ins-skyplot"><span>01</span><span>07</span><span>11</span><span>03</span><span>09</span><b>N</b></div></div><div><h4>Satellite status</h4><small>GPS receiver: '+gpsReceiver+'</small><dl><dt>EPU</dt><dd>0.05 NM</dd><dt>HDOP</dt><dd>1.2</dd><dt>HFOM</dt><dd>16 ft</dd><dt>VFOM</dt><dd>23 ft</dd></dl></div><div><h4>GPS status</h4><dl><dt>ACTIVE GPS</dt><dd>'+gpsReceiver+'</dd><dt>GPS SOLUTION</dt><dd>3D DIFF NAV</dd><dt>SBAS</dt><dd>ACTIVE</dd></dl></div><div><h4>RAIM prediction</h4><small>Waypoint · arrival time · arrival date (reference only)</small></div><div class="ins-signal"><h4>GPS signal strength · sample</h4><div>'+[12,35,26,44,65,38,72,56,83,67,91,48].map((h,i)=>'<span style="--strength:'+h+'%"><i></i><small>'+String(i+1).padStart(2,'0')+'</small></span>').join('')+'</div></div></div>';}
 function hard(kind,n){log(kind+' '+n);guide=kind==='PFD'?'pfd':'navigation';if(kind==='MFD'&&['CLR','ENT','MENU'].includes(n)){if(n==='CLR'){cursor=false;pending=null;mfdMenu=false;mfdPopup='';}else if(n==='ENT'&&cursor&&pending!==null){state[fields()[field]]=pending;pending=null;notice='Setting confirmed.';}else if(n==='MENU')mfdMenu=!mfdMenu;return;}if(n==='CLR'){pfdPopup='';return;}const msg={'D→':'Direct-to','FPL':'Flight Plan','PROC':'Procedures','MENU':'Page Menu','ENT':'Confirm'}[n];if(kind==='PFD')pfdPopup=msg;else mfdPopup=msg;notice=msg+' — reference only; complete workflow is not implemented.';}
 function hardware(key,op){log(key+' '+op);const delta=Number(op);
  if(key==='mfdFms'||key==='mfdFmsinner'){if(op==='push'){if(fields().length){cursor=!cursor;field=0;pending=null;}else notice='No editable fields implemented on this page.';}else rotate(key.endsWith('inner')?'Small':'Large',delta);return;}
  if(key.startsWith('pfdFms')){notice='PFD FMS: cursor/data entry in PFD windows; detailed entries are not implemented.';return;}
  if(key==='navswap'||key==='comswap'){const k=key==='navswap'?'NAV'+navSel:'COM'+comSel;radios[k].reverse();return;}
  if(key==='nav'||key==='navinner'||key==='com'||key==='cominner'){const nav=key.startsWith('nav');if(op==='push'){if(nav)navSel=3-navSel;else comSel=3-comSel;return;}const k=nav?'NAV'+navSel:'COM'+comSel;const step=key.endsWith('inner')?(nav?.05:.025):1;const lo=nav?108:118,hi=nav?117.95:136.975;let v=radios[k][1]+step*delta;if(v>hi+.00001)v=lo;if(v<lo-.00001)v=hi;radios[k][1]=Math.round(v*1000)/1000;return;}
  if(key==='hdg'){heading=op==='push'?90:mod(heading+delta,360);return;}
  if(key==='alt'||key==='altinner'){altSel=Math.max(0,Math.min(20000,altSel+delta*(key==='alt'?1000:100)));return;}
  if(key==='baro'){if(op==='push'){if(state.CDI!=='GPS')course=90;}else state.baro=Math.max(22,Math.min(32,Number(state.baro)+delta*.01)).toFixed(2);return;}
  if(key==='baroinner'){if(state.CDI!=='GPS')course=mod(course+delta,360);else notice='CRS adjustment requires VOR or eligible OBS mode.';return;}
  if(key==='range'){if(op==='push')pan=!pan;else range=Math.max(1,Math.min(200,range*(delta>0?2:.5)));return;}
  if(key==='navvol'){if(op==='push')ident=!ident;else navVol=Math.max(0,Math.min(100,navVol+delta*5));notice='NAV audio '+navVol+'% · ID '+(ident?'ON':'OFF');return;}
  if(key==='comvol'){if(op==='push')squelch=!squelch;else comVol=Math.max(0,Math.min(100,comVol+delta*5));notice='COM audio '+comVol+'% · Squelch '+(squelch?'ON':'OFF');}
 }
 function mfdSoft(n){log('MFD '+n);guide='navigation';if(n==='GPS1'||n==='GPS2'){gpsReceiver=n;return;}if(n==='RAIM'||n==='SBAS'){mfdPopup=n;notice=n+' — receiver configuration or prediction workflow is reference-only.';return;}if(n==='MAP'){mfdLayer='MAP';return;}if(n==='BACK'||n==='EXIT'){mfdLayer='TOP';return;}if(n==='ENGINE'){mfdLayer=mfdLayer==='ENGINE'?'TOP':'ENGINE';return;}if(n==='CHKLIST'){mfdLayer='CHKLIST';return;}if(mapOpts[n]){const v=mapOpts[n],id='MAP:'+n;state[id]=v[mod(v.indexOf(state[id]??v[0])+1,v.length)];notice=n+' — '+mapHelp[n];mark(id);return;}notice=n+' — installation-dependent or reference-only feature.';}
 function draw(){
  const page=cur(),q=practice[task],sub=menus[menu()],hide=mode==='exam'&&!examDone;
  const opts=fields();
  root.innerHTML='<section class="ins-trainer"><div class="ins-top"><div><a href="#da40">← DA40 Training</a><h1>INS · DA40 Avionics Lab</h1><p>Explore each menu, explain its purpose, then perform the setting.</p></div><div class="ins-count">'+Object.keys(learned).length+' explored</div></div>'+
  '<div class="ins-mode" role="group" aria-label="Training mode">'+btn('Explore / 探索','mode:learn',mode==='learn')+btn('Guided / 練習','mode:guided',mode==='guided')+btn('Exam / 考試','mode:exam',mode==='exam')+btn('Reset panel','reset')+'</div>'+
  (mode!=='learn'?'<div class="ins-task"><b>Task '+(task+1)+' / '+practice.length+'</b><h3>'+esc(q.q)+'</h3><p>'+esc(q.zh)+'</p><div>'+btn('Check result','check')+btn('Next task','next')+' <span>'+attempts+' actions</span></div>'+(mode==='guided'?'<p><b>Hint:</b> '+esc(hints[task])+'</p>':'')+(examDone?'<strong class="'+(correct()?'ins-good':'ins-bad')+'">'+(correct()?'Correct / 正確':'Not completed / 尚未完成')+'</strong>':'')+'</div>':'')+

  '<div class="ins-view-picker">'+btn('Full panel','focus:all',focus==='all')+btn('PFD enlarged','focus:pfd',focus==='pfd')+btn('MFD enlarged','focus:mfd',focus==='mfd')+'</div>'+
  '<div class="ins-cockpit ins-focus-'+focus+'">'+bezel('PFD','<div class="ins-pfd-window"><div class="ins-indicators"><div><small>IAS</small><strong>105 kt</strong></div><div><small>SELECTED ALT</small><strong>'+altSel.toLocaleString()+' ft'+(state.METERS==='ON'?' / '+Math.round(altSel*.3048)+' m':'')+'</strong></div><div><small>BARO</small><strong>'+esc(state.baroUnit==='HPA'?(Number(state.baro)*33.8639).toFixed(0)+' hPa':state.baro+' inHg')+'</strong></div></div><div class="ins-horizon"><span class="ins-level">— ◇ —</span>'+windDisplay()+'<div class="ins-horizon-data"><small>CDI <b>'+esc(state.CDI)+'</b></small><small>HSI <b>'+esc(state.hsi)+'</b></small><small>WIND <b>'+esc(state.wind)+'</b></small></div></div>'+hsiDisplay()+(state.inset==='ON'?'<div class="ins-inset-preview"><b>INSET MAP · SAMPLE</b><span>✈</span><small>'+['TRAFFIC','TOPO','TERRAIN','DCLTR'].map(k=>k+' '+(state[k]||'OFF')).join(' · ')+'</small></div>':'')+(state.hsi==='360 HSI'?(state.BRG1&&state.BRG1!=='OFF'||state.BRG2&&state.BRG2!=='OFF'?'<div class="ins-bearing"><small>BRG1 '+esc(state.BRG1||'OFF')+' · BRG2 '+esc(state.BRG2||'OFF')+'</small></div>':''):'')+'<div class="ins-indicators"><div><small>XPDR</small><strong>'+esc(state.xpdr)+'</strong></div><div><small>CODE</small><strong>'+esc(codeBuffer||state.code)+'</strong></div><div><small>INSET</small><strong>'+esc(state.inset)+'</strong></div></div>'+(pfdPopup?'<div class="ins-popup"><b>'+esc(pfdPopup)+'</b><p>Training reference · detailed window not yet simulated.</p></div>':'')+'</div>',slots(pfdSlots[menu()],'PFD'))+audio()+
  bezel('MFD','<div class="ins-group">'+groups.map((x,i)=>'<span class="'+(g===i?'ins-current':'')+'">'+x.name+'</span>').join('')+'</div><div class="ins-mfd-body">'+eis()+'<div class="ins-screen"><div class="ins-page-title"><small>'+esc(groups[g].name)+' / '+(p+1)+' of '+groups[g].pages.length+'</small><h3>'+esc(mfdLayer==='ENGINE'?'Engine Information':mfdLayer==='CHKLIST'?'Checklist':page.name)+'</h3><p>'+esc(page.zh)+'</p></div>'+
  (mfdLayer==='TOP'&&page.name==='GPS Status'?gpsView():mfdLayer==='ENGINE'||mfdLayer==='CHKLIST'?'<p>Reference view only — complete engine and checklist interaction is not yet simulated.</p>':(hide?'':'<p>'+esc(page.purpose)+'</p>')+'<ul>'+page.fields.map(x=>'<li>'+esc(x)+'</li>').join('')+'</ul>')+
  (opts.length?'<div class="ins-fields">'+opts.map((k,i)=>'<div class="'+(cursor&&i===field?'ins-field-selected':'')+'"><span>'+esc(k)+'</span><b>'+esc(cursor&&i===field&&pending!==null?pending+' *':state[k])+'</b></div>').join('')+'</div>':'')+
  (page.name==='Navigation Map'&&mfdLayer!=='ENGINE'&&mfdLayer!=='CHKLIST'?'<div class="ins-map-preview"><span>✈</span><b>Range '+range+' NM</b><small>'+Object.keys(mapOpts).map(k=>k+' '+(state['MAP:'+k]??mapOpts[k][0])).join(' · ')+'</small>'+(pan?'<i>Pointer active</i>':'')+'</div>':'')+
  (mfdMenu?'<div class="ins-menu-note">'+(opts.length?'Use FMS cursor and ENT to configure the supported fields.':'Page-specific options are described in the linked guide. Full MENU behavior is not yet implemented.')+'</div>':'')+(mfdPopup?'<div class="ins-popup"><b>'+esc(mfdPopup)+'</b><p>Reference window · full workflow not implemented.</p></div>':'')+'</div></div><small class="ins-mfd-hint">'+(cursor?'Cursor active: outer selects field · inner changes value':'Outer selects group · inner selects page')+'</small>',slots(mfdPageSlots(page),'MFD'))+'</div>'+
  '<p class="ins-panel-note">Control positions: Garmin figures 1-13, 1-16–1-20, 4-2 and 7-1. Optional AFCS shown for identification only. Simulated numbers, 25 kHz COM tuning, not live aircraft data. Unsupported controls are explicitly marked as reference-only.</p>'+
  (notice?'<p class="ins-notice" role="status">'+esc(notice)+'</p>':'')+
  (!hide?'<div class="ins-teaching"><section><h2>What is on this page?</h2><div class="ins-tabs">'+btn('MFD page','guide:navigation',guide==='navigation')+btn('PFD option','guide:pfd',guide==='pfd')+'</div>'+
   (guide==='pfd'?'<h3>'+esc(selected?.name||menu())+' '+esc(selected?.zh||'')+'</h3><p>'+esc(selected?.purpose||'Select a PFD softkey above to inspect its meaning.')+'</p>'+(selected?'<p><b>Options / settings</b> '+esc(selected.sub?menus[selected.sub].map(v=>v.name).join(' · '):selected.values?selected.values.join(' / '):'See guide for operation details.')+'</p>'+ref(selected.ref):ref('1-20–1-24')):'<h3>'+esc(page.name)+'</h3><p><b>Purpose / 用途</b> '+esc(page.purpose)+'</p><p><b>On the page / 內容</b> '+esc(page.fields.join(' · '))+'</p><p><b>How to access or set / 操作</b> '+esc(page.steps)+'</p>'+(page.options.length?'<p><b>Options / 選項</b> '+esc(page.options.join(' · '))+'</p>':'')+'<small>'+ref(page.ref)+'</small>')+
   '</section><section><h2>Menu map</h2><p>Turn the virtual FMS knobs above; this is a reference index.</p>'+groups.map(x=>'<details '+(groups[g]===x?'open':'')+'><summary>'+esc(x.name)+' · '+x.pages.length+' pages</summary><ul>'+x.pages.map(v=>'<li>'+esc(v.name)+'</li>').join('')+'</ul></details>').join('')+'</section></div>':'')+
  (mode!=='learn'?'<details class="ins-log"><summary>Operation log / 操作紀錄</summary><ol>'+history.map(x=>'<li>'+esc(x)+'</li>').join('')+'</ol></details>':'')+
  '<p class="ins-disclaimer">Independent ground-study prototype · Garmin DA40/40F guide 190-00592-03 Rev A (2007), software 369.13+. The layout is an original teaching representation, not Garmin software. PFD menu positions, radio tuning, selected settings and MFD browsing are interactive; unsupported options are reference views, not a full simulation. Actual installation and instructor guidance take precedence. <a href="'+sourceURL+'" target="_blank" rel="noopener">Open manual ↗</a></p></section>';
  root.querySelector('.ins-trainer').onclick=onClick;
 }
 function onClick(e){
  const b=e.target.closest('[data-ins-act]');if(!b||!root.querySelector('.ins-trainer'))return;
  const a=b.dataset.insAct;notice='';
  if(a.startsWith('mode:')){mode=a.split(':')[1];reset();}
  else if(a==='reset')reset();
  else if(a.startsWith('focus:'))focus=a.slice(6);
  else if(a.startsWith('hardware:')){const [,key,op]=a.split(':');hardware(key,op);}
  else if(a.startsWith('hard:')){const [,kind,n]=a.split(':');hard(kind,n);}
  else if(a.startsWith('mfdsoft:'))mfdSoft(a.slice(8));
  else if(a.startsWith('audio:')){const n=a.slice(6);log('Audio '+n);if(n==='COM1 MIC'||n==='COM2 MIC'){tx=n.slice(0,4);rx.add(tx);}else if(['COM1','COM2','NAV1','NAV2','SPKR','DME','ADF','AUX'].includes(n)){if(n!==tx){if(rx.has(n))rx.delete(n);else rx.add(n);}}else if(n==='DISPLAY BACKUP'){backup=!backup;notice='Display backup selection: reference only; reversionary instruments not simulated.';}else notice=n+' — reference only.';}
  else if(a.startsWith('ref:')){notice=a.slice(4)+' — reference only.';log(a.slice(4));}
  else if(a==='next'){task=mod(task+1,practice.length);reset();}
  else if(a==='check'){examDone=true;if(correct())mark('task:'+task);}
  else if(a.startsWith('pfd:'))soft(a.slice(4));
  else if(a.startsWith('map:')){const k=a.slice(4),v=mapOpts[k],id='MAP:'+k;state[id]=v[mod(v.indexOf(state[id]??v[0])+1,v.length)];notice=k+' — '+mapHelp[k];log('MFD '+k);mark(id);}
  else if(a==='back'){if(menu()==='CODE')stack=['TOP'];else if(stack.length>1)stack.pop();selected=null;log('PFD BACK');}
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
