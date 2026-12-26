import {createPofPdfViewer} from './pof-pdf-viewer.js?v=ins-horizontal1';
const STORAGE='flight-ins-page-study-v1';
const node=(tag,text,cls)=>{const e=document.createElement(tag);if(text!=null)e.textContent=text;if(cls)e.className=cls;return e;};
const button=(text,fn,cls='button secondary')=>{const b=node('button',text,cls);b.type='button';b.onclick=fn;return b;};
const option=(value,text)=>{const e=node('option',text);e.value=value;return e;};
const norm=s=>String(s??'').normalize('NFKC').trim().toLowerCase().replace(/[’‘]/g,"'").replace(/\s+/g,'').replace(/,/g,'');
export function renderInsLearning(root,active=()=>true){
 let generation=0,viewer=null,chapter=null,page=1,catalog=null,studyHost=null,storageWarning=false;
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
  panel.append(trainer,study);root.append(panel);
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
   card.append(node('h2',c.title),node('p',c.completedThrough+' / '+c.pageCount+' 頁已整理 · '+n.total+' 題 · '+n.done+' 已熟練 · '+n.review+' 待複習','muted'),button('開啟講義',()=>open(c,state.last[c.id]||1),'button'));
   if(state.last[c.id])card.append(button('接續第 '+state.last[c.id]+' 頁',()=>open(c,state.last[c.id])));
   if(c.nextPage<=c.pageCount)card.append(node('p','下次資料整理起點：PDF 第 '+c.nextPage+' 頁','muted'));
   studyHost.append(card);
  }
  studyHost.append(node('p','PDF 在本機載入，不上傳至網站。內容按教材逐批整理；尚未整理的頁面仍可預覽原始 PDF。','muted'));
 }
 function open(c,n){chapter=c;page=Math.max(1,Math.min(c.pageCount,Number(n)||1));show();}
 function show(preview=null){
  if(!alive())return;clear();const guard=generation,c=chapter,p=c.pages[page-1];state.last[c.id]=page;save();
  heading(c.title);studyHost.append(button('← 所有講義',overview));
  const sel=node('select');sel.setAttribute('aria-label','選擇講義');for(const x of catalog.decks)sel.append(option(x.id,x.title));sel.value=c.id;sel.onchange=()=>{const x=catalog.decks.find(x=>x.id===sel.value);open(x,state.last[x.id]||1);};studyHost.append(sel);
  const progress=node('p','','muted');const updateProgress=()=>{const n=counts(c);progress.textContent=n.done+' / '+n.total+' 題已熟練 · '+n.review+' 題待複習 · '+c.completedThrough+' / '+c.pageCount+' 頁已整理';};updateProgress();studyHost.append(progress);
  function jump(n,anchor=null){if(!Number.isInteger(n)||n<1||n>c.pageCount)return;page=n;show(anchor);}
  function nav(){const bar=node('div',null,'met-slide-toolbar');const prev=button('← 上一張',()=>jump(page-1));prev.disabled=page===1;const next=button('下一張 →',()=>jump(page+1),'button');next.disabled=page===c.pageCount;
   const form=node('form'),input=node('input');input.type='number';input.min='1';input.max=String(c.pageCount);input.value=String(page);input.required=true;input.setAttribute('aria-label','直接輸入 PDF 頁碼');const submit=node('button','跳頁','button secondary');submit.type='submit';form.onsubmit=e=>{e.preventDefault();jump(Number(input.value));};form.append(node('span','頁碼'),input,node('span','/ '+c.pageCount),submit);bar.append(prev,form,next);return bar;}
  studyHost.append(nav(),node('h2',(p.important?'★ ':'')+'PDF '+page+' · '+p.topic));
  const pdf=node('section',null,'panel met-slide-card');studyHost.append(pdf);const grid=viewer.mount(pdf,c,page,jump,true,preview);
  const card=node('section',null,'panel met-slide-card');studyHost.append(card);
  if(p.status!=='ready'){card.append(node('h3','尚未整理'),node('p','此頁的翻譯、解析及練習題尚未建立。可先檢視原始 PPT；不會以猜測內容補足。','muted'));}
  else{
   card.append(node('h3','中英對照'));for(const t of p.translation||[]){const block=node('div');block.style.margin='12px 0';block.append(node('strong',t.en),node('p',t.zh));card.append(block);}
   card.append(node('h3','原理與觀念'),node('p',p.explanation||'本頁為章節導覽。'));
   const qs=p.questions||[];studyHost.append(node('h2','本頁練習 · '+qs.length+' 題','met-slide-question-heading'));
   if(!qs.length)studyHost.append(node('p','本頁為封面或章節導覽，無獨立考點。','muted'));
   for(const q of qs){const box=node('section',null,'panel met-slide-card');box.append(node('h3',(q.important?'★ ':'')+q.prompt),node('p',q.translation));
    const input=node(q.type==='short'?'textarea':'input');input.placeholder='輸入英文答案';input.setAttribute('aria-label','練習答案');input.style.cssText='width:100%;box-sizing:border-box;margin:8px 0;';input.value=state.answers[q.id]||'';input.oninput=()=>{state.answers[q.id]=input.value;save();};
    const feedback=node('div');feedback.hidden=true;feedback.setAttribute('role','status');const check=button('核對答案',()=>{feedback.replaceChildren();if(q.type==='short')feedback.append(node('strong','簡答題：請比對下列標準答案，自行確認。'));else if(input.value.trim())feedback.append(node('strong',q.answers.some(a=>norm(a)===norm(input.value))?'正確 ✓':'請比對標準答案（同義表達可自行確認）'));else feedback.append(node('strong','參考答案'));
      feedback.append(node('p','Answer: '+q.answers.join(' / ')),node('p','解析：'+q.note),node('p','出處：'+q.source,'muted'));feedback.hidden=false;},'button');
    const marks=node('div',null,'quiz-actions');marks.style.cssText='display:flex;flex-wrap:wrap;gap:8px;margin:10px 0;';const markStatus=node('p','','muted');markStatus.setAttribute('role','status');
    const toggle=(value)=>{if(state.marks[q.id]===value||!value)delete state.marks[q.id];else state.marks[q.id]=value;save();refresh();updateProgress();};const mastered=button('已熟練',()=>toggle('mastered')),review=button('待複習',()=>toggle('review')),reset=button('清除標記',()=>toggle(null));
    function refresh(){const m=state.marks[q.id];mastered.setAttribute('aria-pressed',String(m==='mastered'));review.setAttribute('aria-pressed',String(m==='review'));mastered.className=m==='mastered'?'button':'button secondary';review.className=m==='review'?'button':'button secondary';markStatus.textContent=m==='mastered'?'目前：已熟練':m==='review'?'目前：待複習':'目前：尚未標記';}refresh();marks.append(mastered,review,reset);box.append(input,check,feedback,marks,markStatus);studyHost.append(box);
   }
  }
  studyHost.append(nav(),node('p','地面知識複習；飛行操作依適用 AFM、核准程序及教官指導。','muted'));
  if(preview){const restore=()=>{if(guard!==generation||!grid.isConnected)return;grid.scrollLeft=preview.scrollLeft??0;const s=document.scrollingElement;if(s)s.scrollTop+=grid.getBoundingClientRect().top-preview.top;};restore();requestAnimationFrame(restore);}
 }
 menu();
}
