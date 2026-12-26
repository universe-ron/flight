import {createPofPdfViewer} from './pof-pdf-viewer.js?v=right-preview1';
const STORAGE='flight-ins-page-study-v1';
const node=(tag,text,cls)=>{const e=document.createElement(tag);if(text!=null)e.textContent=text;if(cls)e.className=cls;return e;};
const button=(text,fn,cls='button secondary')=>{const b=node('button',text,cls);b.type='button';b.onclick=fn;return b;};
const option=(value,text)=>{const e=node('option',text);e.value=value;return e;};
const norm=s=>String(s??'').normalize('NFKC').trim().toLowerCase().replace(/[’‘]/g,"'").replace(/\s+/g,'').replace(/,/g,'');
export function renderInsLearning(root,active=()=>true){
 let generation=0,viewer=null,chapter=null,page=1,catalog=null,studyHost=null,storageWarning=false,study=true;
 let state={marks:{},last:{},answers:{}};try{const saved=JSON.parse(localStorage.getItem(STORAGE)||'{}');state={marks:saved.marks||{},last:saved.last||{},answers:saved.answers||{}};}catch{storageWarning=true;}
 const save=()=>{try{localStorage.setItem(STORAGE,JSON.stringify(state));}catch{storageWarning=true;}};
 const alive=()=>active()&&root.isConnected;
 const clear=()=>{generation++;viewer?.disposeView();};
 const close=()=>{clear();viewer?.close();viewer=null;};
 const counts=c=>{const qs=c.pages.flatMap(p=>p.questions||[]);return {total:qs.length,done:qs.filter(q=>state.marks[q.id]==='mastered').length,review:qs.filter(q=>state.marks[q.id]==='review').length};};
 function menu(){
  close();root.replaceChildren();
  const panel=node('section',null,'panel met-practice');panel.append(node('h1','INS 航空儀表學習'));
  const trainer=node('section',null,'panel');trainer.append(node('h2','G1000 操作練習'),node('p','沿用 DA40 G1000 原有操作、導覽與練習。','muted'),button('開始 G1000 練習',async()=>{close();const token=generation;root.replaceChildren();const back=button('← 返回 INS',menu);const host=node('div');root.append(back,host);try{const m=await import('./ins-trainer.js?v=2');if(alive()&&token===generation&&host.isConnected)m.renderINS(host);}catch{if(host.isConnected)host.textContent='G1000 載入失敗，請重試。';}},'button'));
  const study=node('section',null,'panel');study.style.marginTop='14px';study.append(node('h2','逐頁知識學習與確認'),node('p','原始 PPT、逐項中英對照、觀念解析及獨立練習。','muted'),button('選擇講義',load,'button'));
  trainer.classList.add('course-nav-card');study.classList.add('course-nav-card');panel.append(trainer,study);root.append(panel);
 }
 async function load(){
  close();const token=generation;root.replaceChildren();studyHost=node('section',null,'panel met-slide-mode met-practice');root.append(studyHost);studyHost.append(node('p','正在讀取 INS 逐頁資料…','muted'));
  try{if(!catalog){const r=await fetch('./assets/ins-pages.json?v=1',{cache:'no-store'});if(!r.ok)throw Error('fetch');const data=await r.json();if(!Array.isArray(data.decks)||data.decks.some(c=>c.pages.length!==c.pageCount))throw Error('schema');catalog=data;}}
  catch{if(alive()&&token===generation)studyHost.replaceChildren(node('p','INS 資料讀取失敗。'),button('重試',load),button('返回 INS',menu));return;}
  if(!alive()||token!==generation)return;viewer=createPofPdfViewer({starOnly:true,horizontal:true});overview();
 }
 function heading(title){studyHost.replaceChildren(button('← 返回 INS',menu),node('h1',title));if(storageWarning)studyHost.append(node('p','本機儲存不可用，紀錄可能無法保存。','muted'));}
 function overview(){
  clear();heading('逐頁知識學習與確認');const all=catalog.decks;
  const total=all.reduce((s,c)=>s+counts(c).total,0),ready=all.reduce((s,c)=>s+c.pages.filter(p=>p.status==='ready').length,0),max=all.reduce((s,c)=>s+c.pageCount,0);
  studyHost.append(node('p',all.length+' 份講義 · '+ready+' / '+max+' 頁已整理 · '+total+' 題練習'));
  for(const c of all){const card=node('section',null,'panel met-slide-card'),n=counts(c);
   card.style.padding='12px';const wording=node('div');wording.style.cssText='min-width:0;flex:1;';const info=node('p',c.pages.filter(p=>p.status==='ready').length+' / '+c.pageCount+' 頁已整理 · '+n.total+' 題','muted');info.style.margin='4px 0 0';wording.append(node('strong',c.title),info);
   const actions=node('div',null,'course-nav-actions');actions.style.cssText='grid-column:2;grid-row:1 / span 2;display:flex;align-items:center;justify-content:flex-end;gap:6px;';actions.append(button('開啟講義',()=>open(c,1),'button'));
   if(state.last[c.id])actions.append(button('接續第 '+state.last[c.id]+' 頁',()=>open(c,state.last[c.id])));for(const b of actions.children)b.style.cssText='margin:0;min-height:44px;padding:6px 8px;white-space:nowrap;';const head=node('div');head.style.cssText='display:flex;align-items:flex-start;gap:8px;';head.append(wording,actions);card.append(head);studyHost.append(card);
  }
  studyHost.append(node('p','PDF 在本機載入，不上傳至網站。內容按教材逐批整理；尚未整理的頁面仍可預覽原始 PDF。','muted'));
 }
 function open(c,n){study=true;chapter=c;page=Math.max(1,Math.min(c.pageCount,Number(n)||1));show();}
 function show(preview=null){
  if(!alive())return;clear();const guard=generation,c=chapter,p=c.pages[page-1];state.last[c.id]=page;save();
  heading(c.title);const top=node('div');top.style.cssText='display:flex;align-items:center;justify-content:space-between;gap:8px;';
  const sel=node('select');sel.setAttribute('aria-label','選擇講義');for(const x of catalog.decks)sel.append(option(x.id,x.title));sel.value=c.id;sel.onchange=()=>{const x=catalog.decks.find(x=>x.id===sel.value);open(x,state.last[x.id]||1);};top.append(sel,button('← 所有講義',overview));studyHost.append(top);
  const progress=node('p','','muted');const updateProgress=()=>{const n=counts(c);progress.textContent=c.pages.filter(p=>p.status==='ready').length+' / '+c.pageCount+' 頁已整理';};updateProgress();studyHost.append(progress);
  function jump(n,anchor=null){if(!Number.isInteger(n)||n<1||n>c.pageCount)return;const scroll=document.scrollingElement;const position=scroll?.scrollTop??window.scrollY;page=n;show(anchor||{position});}
  function nav(location){const bar=node('div',null,'met-slide-toolbar');bar.dataset.insNav=location;const move=n=>{if(n<1||n>c.pageCount)return;page=n;show({nav:location,top:bar.getBoundingClientRect().top});};const prev=button('← 上一張',()=>move(page-1));prev.disabled=page===1;const next=button('下一張 →',()=>move(page+1),'button');next.disabled=page===c.pageCount;
   const form=node('form'),input=node('input');input.type='number';input.min='1';input.max=String(c.pageCount);input.value=String(page);input.required=true;input.setAttribute('aria-label','直接輸入 PDF 頁碼');const submit=node('button','跳頁','button secondary');submit.type='submit';form.onsubmit=e=>{e.preventDefault();move(Number(input.value));};form.append(node('span','頁碼'),input,node('span','/ '+c.pageCount),submit);bar.style.cssText='display:flex;align-items:center;justify-content:flex-end;gap:6px;flex-wrap:wrap;';form.style.cssText='display:flex;align-items:center;gap:4px;margin:0;';for(const b of [prev,next,submit])b.style.cssText='margin:0;min-height:44px;white-space:nowrap;';bar.append(form,prev,next);return bar;}
  studyHost.append(nav('top'),node('h2',(p.important?'★ ':'')+'PDF '+page+' · '+p.topic));
  const pdf=node('section',null,'panel met-slide-card');studyHost.append(pdf);const grid=viewer.mount(pdf,c,page,jump,true,preview?.scrollLeft!==undefined?preview:null);
  const card=node('section',null,'panel met-slide-card');studyHost.append(card);
  if(p.status!=='ready'){card.append(node('h3','尚未整理'),node('p','此頁的翻譯、解析及練習題尚未建立。可先檢視原始 PPT；不會以猜測內容補足。','muted'));}
  else{
   const knowledge=node('div');knowledge.hidden=!study;const learnHead=node('div');learnHead.style.cssText='display:flex;align-items:center;justify-content:space-between;gap:8px;';const title=node('h3','知識學習');title.style.margin='0';const toggle=button(study?'隱藏重點':'顯示知識重點',()=>{study=!study;knowledge.hidden=!study;toggle.textContent=study?'隱藏重點':'顯示知識重點';});toggle.style.cssText='margin:0;min-height:44px;padding:6px 8px;';learnHead.append(title,toggle);card.append(learnHead,knowledge);knowledge.append(node('h3','中英對照'));for(const t of p.translation||[]){const block=node('div');block.style.margin='12px 0';block.append(node('strong',t.en),node('p',t.zh));knowledge.append(block);}
   knowledge.append(node('h3','原理與觀念'),node('p',p.explanation||'本頁為章節導覽。'));
   const qs=p.questions||[];studyHost.append(node('h2','本頁練習 · '+qs.length+' 題','met-slide-question-heading'));
   if(!qs.length)studyHost.append(node('p','本頁為封面或章節導覽，無獨立考點。','muted'));
   for(const q of qs){const box=node('section',null,'panel met-slide-card');const header=node('div');header.style.cssText='display:flex;align-items:flex-start;gap:10px;';const wording=node('div');wording.style.cssText='flex:1;min-width:0;overflow-wrap:anywhere;';wording.append(node('h3',(q.important?'★ ':'')+q.prompt),node('p',q.translation));
    const feedback=node('div');feedback.hidden=true;feedback.id='ins-answer-'+q.id;feedback.append(node('p','Answer: '+q.answers.join(' / ')),node('p','解析：'+q.note),node('p','出處：'+q.source,'muted'));
    const check=button('顯示答案',()=>{feedback.hidden=!feedback.hidden;check.textContent=feedback.hidden?'顯示答案':'收合答案';check.setAttribute('aria-expanded',String(!feedback.hidden));},'button secondary');check.style.cssText='flex:0 0 auto;white-space:nowrap;min-height:44px;';check.setAttribute('aria-expanded','false');check.setAttribute('aria-controls',feedback.id);header.append(wording,check);box.append(header);
    const review=button('＋ 複習',()=>{let items=readInsReview();if(items[q.id])delete items[q.id];else items[q.id]={...q,deck:c.title,topic:p.topic};try{localStorage.setItem(REVIEW_STORAGE,JSON.stringify(items));}catch{alert('無法儲存複習列表');return;}refreshReview();});review.style.cssText='flex:0 0 auto;white-space:nowrap;min-height:44px;';review.title='加入我的複習列表';function refreshReview(){const added=!!readInsReview()[q.id];review.textContent=added?'✓ 已加入':'＋ 複習';review.setAttribute('aria-pressed',String(added));review.setAttribute('aria-label',added?'移出我的複習列表':'加入我的複習列表');}refreshReview();header.insertBefore(review,check);header.style.flexWrap='nowrap';for(const b of [review,check])b.style.cssText='flex:0 0 auto;white-space:nowrap;min-height:44px;margin:0;padding:6px 8px;';wording.firstChild.style.margin='0';wording.lastChild.style.margin='4px 0 0';box.append(feedback);studyHost.append(box);
   }
  }
  studyHost.append(nav('bottom'),node('p','地面知識複習；飛行操作依適用 AFM、核准程序及教官指導。','muted'));
  if(preview){const restore=()=>{if(guard!==generation||!grid.isConnected)return;const s=document.scrollingElement;if(!s)return;if(preview.nav){const target=studyHost.querySelector('[data-ins-nav="'+preview.nav+'"]');if(target)s.scrollTop+=target.getBoundingClientRect().top-preview.top;}else if(preview.position!==undefined){s.scrollTop=preview.position;}else{grid.scrollLeft=preview.scrollLeft??0;s.scrollTop+=grid.getBoundingClientRect().top-preview.top;}};restore();requestAnimationFrame(restore);}
 }
 menu();
}

const REVIEW_STORAGE='flight-ins-review-v1';
function readInsReview(){try{return JSON.parse(localStorage.getItem(REVIEW_STORAGE)||'{}')||{};}catch{return {};}}
export function renderInsReview(root){
 const items=Object.values(readInsReview());const section=node('section',null,'panel');section.append(node('h2','INS 航空儀表 · 我的複習'),node('p',items.length+' 題已加入'));
 const groups=new Map();for(const q of items){if(!groups.has(q.deck))groups.set(q.deck,[]);groups.get(q.deck).push(q);}
 for(const [deck,qs] of groups){section.append(node('h3',deck+' · '+qs.length+' 題'));for(const q of qs.sort((a,b)=>a.page-b.page)){const card=node('article',null,'panel met-slide-card');const header=node('div');header.style.cssText='display:flex;align-items:flex-start;gap:8px;';const wording=node('div');wording.style.cssText='flex:1;min-width:0;overflow-wrap:anywhere;';const meta=node('p','PDF '+q.page+' · '+q.topic,'muted'),zh=node('p',q.translation);meta.style.margin='0 0 4px';zh.style.margin='4px 0 0';wording.append(meta,node('strong',q.prompt),zh);const answer=node('div');answer.hidden=true;answer.append(node('p','Answer: '+q.answers.join(' / ')),node('p',q.note),node('p',q.source,'muted'));const reveal=button('顯示答案',()=>{answer.hidden=!answer.hidden;reveal.textContent=answer.hidden?'顯示答案':'收合答案';});const remove=button('移出複習',()=>{const all=readInsReview();delete all[q.id];try{localStorage.setItem(REVIEW_STORAGE,JSON.stringify(all));}catch{return;}root.replaceChildren();renderInsReview(root);});const actions=node('div');actions.style.cssText='display:flex;flex-shrink:0;gap:4px;align-items:center;';for(const b of [remove,reveal])b.style.cssText='margin:0;min-height:44px;padding:6px 8px;';actions.append(remove,reveal);header.append(wording,actions);card.append(header,answer);section.append(card);}}
 if(!items.length)section.append(node('p','尚未加入 INS 題目。','muted'));root.append(section);
}
