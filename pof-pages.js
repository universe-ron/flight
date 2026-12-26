import {createPofPdfViewer} from './pof-pdf-viewer.js?v=right-preview1';
// POF chapter page study: independent from existing quiz bank and progress.
const STORAGE='flight-pof-page-study-v1';
const node=(tag,text,cls)=>{const e=document.createElement(tag);if(text!=null)e.textContent=text;if(cls)e.className=cls;return e;};
const button=(label,action,cls='button secondary')=>{const e=node('button',label,cls);e.type='button';e.addEventListener('click',action);return e;};
const label=(name,body)=>{const p=node('p');p.append(node('strong',name+'｜'),document.createTextNode(body));return p;};
function option(value,text){const o=node('option',text);o.value=String(value);return o;}
function source(c,p){return c.source+' · PDF 第 '+p.page+' 頁'+(p.slide?'（投影片標示 '+p.slide+'）':'');}
// Match exact lecture filenames, never infer a page from the chapter label.
export function midtermPageNumbers(catalog,quizDecks){
 const out=new Map();
 for(const c of catalog.chapters){
  const byPage=new Map();out.set(c.id,byPage);
  const prefix=c.source+' · PDF p.';
  for(const deck of quizDecks||[])for(const q of deck.questions||[]){
   if(q.unavailable||!Number.isInteger(q.number)||q.number<1||!q.source?.startsWith(prefix))continue;
   const raw=q.source.slice(prefix.length).trim();
   if(!/^\d+(?:\s*[–—-]\s*\d+)?(?:\s*,\s*\d+(?:\s*[–—-]\s*\d+)?)*$/.test(raw))continue;
   for(const part of raw.split(',')){
    const [a,b=a]=part.trim().split(/\s*[–—-]\s*/).map(Number);
    if(a<1||b<a||b>c.pageCount)continue;
    for(let n=a;n<=b;n++){if(!byPage.has(n))byPage.set(n,new Set());byPage.get(n).add(q.number);}
   }
  }
  // Ch.8 has direct lecture evidence for earlier wake questions, including
  // questions withheld from practice for missing original diagrams.
  // Checked against actual Ch.8 PDF pages 9, 18–20, 29, 33, and 36.
  if(c.source==='EVA MPL POF_8 Wake turbulence.pdf'){
   const wakeRefs={
    'POF-SN-02':[18,19,20],'POF-SEAN-02':[18,19,20],
    'POF-TRIM-36':[9,33],'POF-TRIM-37':[9,29],
    'POF-SN-07':[9,36],'POF-SEAN-07':[9,29,36]
   };
   for(const deck of quizDecks||[])for(const q of deck.questions||[]){
    if(!Number.isInteger(q.number)||q.number<1)continue;
    for(const n of wakeRefs[q.id]||[])if(n<=c.pageCount){if(!byPage.has(n))byPage.set(n,new Set());byPage.get(n).add(q.number);}
   }
  }
  for(const [n,nums] of byPage)byPage.set(n,[...nums].sort((a,b)=>a-b));
 }
 return out;
}
function examText(p){return p.midtermNumbers?.length?'★ '+p.midtermNumbers.map(n=>'Q'+n).join('、'):'';}
export async function renderPofPages(panel,back,quizDecks=[]){
 panel.replaceChildren(node('p','正在讀取逐頁學習資料…','muted'));
 let catalog;
 try{const r=await fetch('./assets/pof-pages.json?v=2',{cache:'no-store'});if(!r.ok)throw Error('fetch');catalog=await r.json();if(!Array.isArray(catalog.chapters)||!catalog.chapters.length)throw Error('schema');}
 catch{if(panel.isConnected)panel.replaceChildren(node('p','逐頁學習資料無法讀取。'),button('重試',()=>renderPofPages(panel,back,quizDecks)),button('返回 POF',back));return;}
 if(!panel.isConnected)return;
 const midterm=midtermPageNumbers(catalog,quizDecks);
 for(const c of catalog.chapters)for(const p of c.pages)p.midtermNumbers=midterm.get(c.id).get(p.page)||[];
 let state={marks:{},last:{}},storageWarning=false;
 try{const saved=JSON.parse(localStorage.getItem(STORAGE)||'{}');state={marks:saved?.marks||{},last:saved?.last||{}};}catch{storageWarning=true;}
 const save=()=>{try{localStorage.setItem(STORAGE,JSON.stringify(state));}catch{storageWarning=true;}};
 const imgs=new Map(),pdfViewer=createPofPdfViewer({horizontal:true});let chapter=null,page=1,filter='all',study=true,renderId=0;
 function counts(c){const qs=c.pages.flatMap(p=>p.questions);return {total:qs.length,mastered:qs.filter(q=>state.marks[q.id]==='mastered').length,review:qs.filter(q=>state.marks[q.id]==='review').length};}
 function progress(c){const a=counts(c);return a.total+' 題確認練習';}
 function header(title){
  panel.replaceChildren(node('div','POF · PAGE STUDY','eyebrow'),button('← 返回 POF 分類',()=>{renderId++;pdfViewer.close();back();}),node('h1',title));
  if(storageWarning)panel.append(node('p','裝置儲存不可用，本次紀錄可能無法保存。','muted'));
 }
 function overview(){
  renderId++;pdfViewer.disposeView();header('第三部分｜逐頁知識學習與確認');
  panel.append(node('p','依上課講義的實際 PDF 頁碼，先學習中文重點與圖表，再用英文題目確認知識。答案揭曉不會自動標記為熟練。','muted'));
  const all=catalog.chapters.map(counts);
  const total=all.reduce((s,a)=>s+a.total,0),mastered=all.reduce((s,a)=>s+a.mastered,0),review=all.reduce((s,a)=>s+a.review,0);
  panel.append(node('p',catalog.chapters.length+' 份講義 · '+catalog.chapters.reduce((s,c)=>s+c.pageCount,0)+' 頁 · '+total+' 題確認練習'));
  const meter=node('progress');meter.max=total;meter.value=mastered;meter.style.width='100%';meter.setAttribute('aria-label','整體逐頁學習進度');
  for(const c of catalog.chapters){
   const card=node('section',null,'panel');card.style.marginTop='14px';
   const name='Ch. '+c.id+' · '+c.title;
   
   const head=node('div');head.style.cssText='display:flex;align-items:flex-start;gap:8px;';const wording=node('div');wording.style.cssText='flex:1;min-width:0;overflow-wrap:anywhere;';wording.append(node('strong',name),node('p',c.pageCount+' 頁 · '+progress(c),'muted'));const actions=node('div');actions.style.cssText='display:flex;gap:6px;flex-shrink:0;';actions.append(button('開啟講義',()=>open(c,1),'button'));if(state.last[c.id])actions.append(button('接續第 '+state.last[c.id]+' 頁',()=>open(c,state.last[c.id])));wording.lastChild.style.margin='4px 0 0';for(const b of actions.children)b.style.cssText='margin:0;padding:6px 8px;min-height:44px;white-space:nowrap;';card.style.padding='12px';head.append(wording,actions);card.append(head);
   panel.append(card);
  }
  panel.append(node('p','只提供自編知識整理與選擇性講義圖表摘錄；未上傳完整講義或私人筆記。課堂操作與間隔示例不替代適用 AFM、教官或現行程序。','muted'));
 }
 function open(c,n){chapter=c;page=Math.max(1,Math.min(c.pageCount,Number(n)||1));filter='all';study=true;show();}
 function selectedPages(){
  if(filter==='all')return chapter.pages;
  return chapter.pages.filter(p=>p.questions.some(q=>filter==='review'?state.marks[q.id]==='review':filter==='mastered'?state.marks[q.id]==='mastered':!state.marks[q.id]));
 }
 async function loadImages(c){
  if(imgs.has(c.id))return imgs.get(c.id);
  try{const r=await fetch('./assets/pof-pages-img-'+c.id+'.json?v=1');if(!r.ok)throw Error();const d=await r.json();imgs.set(c.id,d);return d;}catch{return {};}
 }
 function figure(target,p,c,guard){
  if(!p.image)return;
  const container=node('figure');container.style.margin='12px 0';const msg=node('figcaption','講義圖表載入中…','muted');container.append(msg);target.append(container);
  loadImages(c).then(data=>{
   if(guard!==renderId||!container.isConnected)return;
   if(!data[p.image]){msg.textContent='圖表暫時無法載入，可查閱原 PDF。';return;}
   const im=node('img');im.src=data[p.image];im.alt=p.topic+'－上課講義圖表摘錄';im.style.cssText='display:block;max-width:100%;height:auto;width:auto;max-height:540px;border-radius:6px;background:white;object-fit:contain;margin:0 auto;';
   msg.textContent='Original Text｜講義圖表／公式摘錄 · PDF 第 '+p.page+' 頁';container.prepend(im);
  });
 }
 function forceFigures(target,p){
  for(const d of p.forceDiagrams||[]){const fig=node('figure');fig.style.margin='14px 0';const im=node('img');im.src=d.file;im.alt=d.caption;im.loading='lazy';im.style.cssText='display:block;width:100%;max-width:640px;height:auto;margin:0 auto;background:white;border-radius:8px;';fig.append(im,node('figcaption',d.caption,'muted'));target.append(fig);}
 }
 function show(preview=null){
  pdfViewer.disposeView();const guard=++renderId;const c=chapter;let pages=selectedPages();
  if(!pages.some(p=>p.page===page)&&pages.length)page=pages[0].page;
  header('Ch. '+c.id+' · '+c.title);
  const sourceRow=node('div');sourceRow.style.cssText='display:flex;align-items:center;justify-content:space-between;gap:8px;';sourceRow.append(node('p',c.source,'muted'),button('← 所有講義',overview));panel.append(sourceRow);
  const info=node('p',progress(c),'muted');info.setAttribute('role','status');panel.append(info);
  const controls=node('div',null,'quiz-actions');controls.style.flexWrap='wrap';
  const sel=node('select');sel.setAttribute('aria-label','講義');for(const x of catalog.chapters)sel.append(option(x.id,'Ch. '+x.id+' · '+x.title));sel.value=c.id;sel.onchange=()=>{const x=catalog.chapters.find(x=>x.id===sel.value);open(x,state.last[x.id]||1);};
  const mode=node('select');mode.setAttribute('aria-label','頁面篩選');for(const [v,t] of [['all','所有 PDF 頁面'],['review','需要複習'],['unmarked','尚未確認'],['mastered','已熟練']])mode.append(option(v,t));mode.value=filter;mode.onchange=()=>{filter=mode.value;show();};
  controls.append(sel);panel.append(controls);
  if(!pages.length){panel.append(node('p','此篩選條件沒有符合的頁面。','muted'),button('顯示所有頁面',()=>{filter='all';show();}));return;}
  const p=c.pages[page-1];state.last[c.id]=page;save();
  const index=pages.findIndex(x=>x.page===page);
  const navigate=n=>{if(n<0||n>=pages.length)return;page=pages[n].page;show();panel.scrollIntoView({block:'start'});};
  function jumpTo(n,preview=null){if(!Number.isInteger(n)||n<1||n>c.pageCount)return;filter='all';page=n;show(preview);if(!preview)panel.scrollIntoView({block:'start'});}
  function nav(){
   const bar=node('div',null,'quiz-actions');bar.style.cssText='display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin:12px 0;';
   const prev=button('← 上一頁',()=>navigate(index-1));prev.disabled=index<=0;
   const next=button('下一頁 →',()=>navigate(index+1),'button');next.disabled=index>=pages.length-1;
   const jump=node('select');jump.setAttribute('aria-label','跳至實際 PDF 頁碼');for(const x of pages)jump.append(option(x.page,'PDF '+x.page+' / '+c.pageCount+' · '+x.topic+(examText(x)?' · '+examText(x):'')));jump.value=String(page);jump.style.cssText='min-width:0;max-width:100%;flex:1 1 150px';jump.onchange=()=>{page=Number(jump.value);show();};
   const num=node('input');num.type='number';num.min='1';num.max=String(c.pageCount);num.step='1';num.inputMode='numeric';num.value=String(page);num.setAttribute('aria-label','輸入 PDF 頁碼');num.style.cssText='width:82px;max-width:100%;font:inherit;padding:8px;box-sizing:border-box;';const go=()=>{if(!num.reportValidity()||!num.value)return;jumpTo(Number(num.value));};num.addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();go();}});bar.append(prev,jump,next,num,button('跳至頁碼',go));return bar;
  }
  panel.append(nav(),node('h2','PDF 第 '+page+' / '+c.pageCount+' 頁｜'+p.topic),node('p',source(c,p),'muted'));
  if(examText(p)){const exam=node('p',examText(p));exam.style.cssText='font-weight:700;color:#b45309;background:#fff3cc;border-radius:5px;padding:5px 8px;width:fit-content;max-width:100%;margin:6px 0;overflow-wrap:anywhere;';exam.setAttribute('aria-label','期中考相關原始題號 '+p.midtermNumbers.map(n=>'Q'+n).join('、'));panel.append(exam);}
  const local=node('section',null,'panel');panel.append(local);const grid=pdfViewer.mount(local,c,page,jumpTo,study,preview);
  const learning=node('section',null,'panel');learning.style.margin='14px 0';
  const learnBtn=button(study?'隱藏重點':'顯示知識重點',()=>{study=!study;knowledge.hidden=!study;pdfViewer.setStudy(study);learnBtn.textContent=study?'隱藏重點，開始自我確認':'顯示知識重點';});
  const learningHead=node('div');learningHead.style.cssText='display:flex;align-items:center;justify-content:space-between;gap:8px;';const learningTitle=node('h3','知識學習');learningTitle.style.margin='0';learnBtn.style.cssText='margin:0;min-height:44px;padding:6px 8px;';learningHead.append(learningTitle,learnBtn);learning.append(learningHead);
  const knowledge=node('div');knowledge.hidden=!study;knowledge.append(node('p',p.knowledge));
  if(p.formula)knowledge.append(label('公式',p.formula));figure(knowledge,p,c,guard);forceFigures(knowledge,p);
  learning.append(knowledge);panel.append(learning);
  panel.append(node('h3','知識確認 · '+p.questions.length+' 題'));
  if(!p.questions.length)panel.append(node('p','此頁無獨立考點，可直接進入下一頁。','muted'));
  for(const [i,q] of p.questions.entries()){
   const card=node('article',null,'panel');card.style.cssText='margin:12px 0;overflow-wrap:anywhere;';
   const head=node('div');head.style.cssText='display:flex;align-items:flex-start;gap:8px;';const wording=node('div');wording.style.cssText='flex:1;min-width:0;overflow-wrap:anywhere;';wording.append(node('p','P'+p.page+'-'+(i+1)+' · 教材自編 · 簡答自評','eyebrow'),node('strong',q.prompt),node('p',q.zh,'muted'));
   const answer=node('div');answer.hidden=true;answer.append(label('Answer',q.answer),label('Explanation',q.explanation));
   if(p.formula)answer.append(label('Original Text（公式）',p.formula));
   if(p.image)figure(answer,p,c,guard);forceFigures(answer,p);
   if(!p.formula&&!p.image)answer.append(node('p','Original Text｜本頁文字以重點轉述呈現，完整原文請查看上課講義。','muted'));
   answer.append(label('Source',source(c,p)));
   const reveal=button('顯示答案',()=>{answer.hidden=!answer.hidden;reveal.textContent=answer.hidden?'顯示答案':'收合答案';},'button');
   const bar=node('div',null,'quiz-actions');bar.style.cssText='display:flex;justify-content:flex-end;gap:8px;flex-wrap:wrap;';
   const review=button('＋ 複習',()=>{try{const items=JSON.parse(localStorage.getItem('flight-subject-review-v1')||'{}');const id='POF:'+q.id;if(items[id])delete items[id];else items[id]={subject:'POF',deck:c.title,page:p.page,prompt:q.prompt,translation:q.zh,answers:[q.answer],note:q.explanation,source:source(c,p)};localStorage.setItem('flight-subject-review-v1',JSON.stringify(items));refresh();}catch{alert('無法儲存複習列表');}});
   function refresh(){try{review.textContent=JSON.parse(localStorage.getItem('flight-subject-review-v1')||'{}')['POF:'+q.id]?'✓ 已加入':'＋ 複習';}catch{}}refresh();bar.style.cssText='display:flex;justify-content:flex-end;align-items:center;gap:4px;flex:0 0 auto;margin:0;padding:0;';for(const b of [review,reveal])b.style.cssText='margin:0;padding:6px 8px;min-height:44px;white-space:nowrap;';bar.append(review,reveal);head.append(wording,bar);card.append(head,answer);panel.append(card);
  }
  panel.append(nav());
  // Rebuilds the question area without snapping the document or thumbnail list to the top.
  if(preview&&grid){const restore=()=>{if(guard!==renderId||!grid.isConnected)return;grid.scrollLeft=preview.scrollLeft??0;const scrolling=document.scrollingElement;if(scrolling)scrolling.scrollTop+=grid.getBoundingClientRect().top-preview.top;};restore();requestAnimationFrame(restore);}
 }
 overview();
}
