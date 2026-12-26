// Source PDFs never leave the user's device. PDF.js is version-pinned and served from this site.
const el=(tag,text,cls)=>{const e=document.createElement(tag);if(text!=null)e.textContent=text;if(cls)e.className=cls;return e;};
const btn=(text,fn)=>{const b=el('button',text,'button secondary');b.type='button';b.onclick=fn;return b;};
let library;
async function loadLibrary(){
 if(!library)library=import('./vendor/pdfjs/pdf.min.js?v=5.6.205').then(m=>{m.GlobalWorkerOptions.workerSrc=new URL('./vendor/pdfjs/pdf.worker.min.js?v=5.6.205',import.meta.url).href;return m;}).catch(e=>{library=null;throw e;});
 return library;
}
export function createPofPdfViewer({starOnly=false,horizontal=false}={}){
 const docs=new Map(),pending=new Map(),thumbCache=new Map();let view=null,closed=false;
 function disposeView(){if(!view)return;view.observer?.disconnect();for(const task of view.tasks)try{task.cancel();}catch{}view=null;}
 function close(){closed=true;disposeView();for(const d of docs.values()){d.pdf.destroy().catch(()=>{});URL.revokeObjectURL(d.url);}docs.clear();thumbCache.clear();}
 async function pick(c,file){
  if(!file)return;
  if(file.type&&file.type!=='application/pdf'&&!/\.pdf$/i.test(file.name))throw Error('請選取 PDF 檔案。');
  if(file.size>100*1024*1024)throw Error('PDF 超過 100 MB，請使用原始講義檔案。');
  const token=Symbol(c.id);pending.set(c.id,token);
  let pdf,buffer;
  try{
   buffer=await file.arrayBuffer();
   const isOriginal=c.sha256&&globalThis.crypto?.subtle?Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',buffer)),b=>b.toString(16).padStart(2,'0')).join('')===c.sha256:null;
   const engine=await loadLibrary();
   const task=engine.getDocument({data:new Uint8Array(buffer),isEvalSupported:false,useWasm:false,useSystemFonts:true});
   pdf=await task.promise;
   if(pdf.numPages!==c.pageCount)throw Error('這份 PDF 有 '+pdf.numPages+' 頁，但 '+c.title+' 應為 '+c.pageCount+' 頁。請選取正確講義。');
   if(closed||pending.get(c.id)!==token){await pdf.destroy();return false;}
   const old=docs.get(c.id);if(old){await old.pdf.destroy().catch(()=>{});URL.revokeObjectURL(old.url);}
   docs.set(c.id,{pdf,url:URL.createObjectURL(file),name:file.name,isOriginal});thumbCache.delete(c.id);return true;
  }catch(e){if(pdf)await pdf.destroy().catch(()=>{});throw e;}
  finally{if(pending.get(c.id)===token)pending.delete(c.id);}
 }
 function valid(v){return view===v&&v.host.isConnected&&!closed;}
 async function renderCanvas(v,doc,n,canvas,width,keepAnchor=false){
  const p=await doc.pdf.getPage(n);if(!valid(v))return false;
  const base=p.getViewport({scale:1});const vp=p.getViewport({scale:width/base.width});
  const anchor=keepAnchor&&v.grid?.getBoundingClientRect();const scrolling=document.scrollingElement;
  canvas.width=Math.ceil(vp.width);canvas.height=Math.ceil(vp.height);
  if(anchor&&scrolling&&anchor.bottom>0&&anchor.top<innerHeight)scrolling.scrollTop+=v.grid.getBoundingClientRect().top-anchor.top;
  const task=p.render({canvas:canvas,canvasContext:canvas.getContext('2d',{alpha:false}),viewport:vp,background:'white'});v.tasks.add(task);
  try{await task.promise;return valid(v);}finally{v.tasks.delete(task);}
 }
 function mount(host,c,page,go,study=true,preview=null){
  disposeView();const v={host,c,page,go,tasks:new Set(),observer:null,study,showThumbs:true};view=v;host.replaceChildren();
  host.style.cssText='margin:14px 0;min-width:0;overflow:hidden;';
  const heading=el('h3','原始上課講義');
  const controls=el('div');controls.style.cssText='display:flex;flex-wrap:wrap;gap:8px;align-items:center;';
  const upload=el('input');upload.type='file';upload.accept='.pdf,application/pdf';upload.setAttribute('aria-label','選擇本機講義 PDF');upload.style.cssText='max-width:100%;font:inherit;';
  const notice=el('p','','muted');notice.setAttribute('role','status');
  const current=docs.get(c.id);
  notice.textContent=current?(current.isOriginal===true?'已選取 · 與原始講義版本相符：':current.isOriginal===false?'注意：檔案版本不同，僅頁數符合，請自行確認頁碼：':'已選取（未驗證文件版本）：')+current.name:'選取本機的 '+c.source+'，即可在此顯示完整投影片與縮圖。檔案不會上傳，離開本次學習後需重新選取。';
  controls.append(upload);
  if(current){const open=el('a','另開 PDF','button secondary');open.href=current.url+'#page='+page;open.target='_blank';open.rel='noopener';controls.append(open);}
  host.append(heading,controls,notice);
  upload.onchange=async()=>{
   const file=upload.files?.[0];if(!file)return;upload.disabled=true;notice.textContent='正在驗證及讀取 PDF…';
   try{const ok=await pick(c,file);if(ok&&view?.c.id===c.id)mount(view.host,view.c,view.page,view.go,view.study);}
   catch(e){if(valid(v))notice.textContent='無法讀取：'+(e?.message||'請重試。');}
   finally{if(valid(v)){upload.disabled=false;upload.value='';}}
  };
  const content=el('div');content.hidden=!study;
  if(current){
   const frame=el('div');frame.style.cssText='background:#e5e7eb;border:1px solid #9ca3af;border-radius:8px;overflow:auto;max-width:100%;position:relative;';
   const canvas=el('canvas');if(preview?.canvasWidth&&preview.canvasHeight){canvas.width=preview.canvasWidth;canvas.height=preview.canvasHeight;}canvas.setAttribute('aria-label','原始講義 PDF 第 '+page+' 頁');canvas.setAttribute('role','img');canvas.style.cssText='display:block;width:100%;height:auto;background:white;';
   const caption=el('p','正在渲染 PDF 第 '+page+' 頁…','muted');caption.setAttribute('role','status');frame.append(canvas);content.append(frame,caption);
   // Pixel density improves formula legibility; displayed width is responsive.
   const width=Math.min(1800,Math.max(1100,Math.ceil(host.clientWidth*Math.min(2,devicePixelRatio||1))));
   renderCanvas(v,current,page,canvas,width,!!preview).then(ok=>{if(ok)caption.textContent='PDF '+page+' / '+c.pageCount+' · '+(current.isOriginal===true?'原始版本已驗證':'本機 PDF（版本未完全核對）');}).catch(e=>{if(valid(v))caption.textContent='頁面渲染失敗，仍可使用「另開 PDF」查看。';});
  }
  const title=el('h4',current?'投影片縮圖（點選跳頁）':'頁碼快速導覽');title.style.margin='12px 0 6px';
  const grid=el('div');grid.setAttribute('aria-label','投影片頁面縮圖');grid.style.cssText=horizontal?'position:relative;display:flex;flex-wrap:nowrap;align-items:stretch;gap:8px;width:100%;min-width:0;max-width:100%;overflow-x:auto;overflow-y:hidden;padding:5px 5px 9px;overscroll-behavior-x:contain;overflow-anchor:none;-webkit-overflow-scrolling:touch;':'position:relative;display:grid;grid-template-columns:repeat(auto-fill,minmax(100px,1fr));gap:8px;max-height:310px;overflow-y:auto;padding:5px;overscroll-behavior:contain;overflow-anchor:none;';v.grid=grid;
  const toggle=btn('收合頁面預覽',()=>{v.showThumbs=!v.showThumbs;grid.hidden=!v.showThumbs;grid.style.display=v.showThumbs?(horizontal?'flex':'grid'):'none';toggle.textContent=v.showThumbs?'收合頁面預覽':'展開頁面預覽';});
  const legend=el('p',starOnly?'★ 重點頁面':'★ 期中考相關題號（依題庫講義出處，包含頁碼範圍）','muted');legend.style.cssText='font-size:12px;margin:6px 0;';
  if(horizontal){title.textContent=current?'投影片縮圖（左右滑動）':'頁碼快速導覽（左右滑動）';const toolbar=el('div');toolbar.style.cssText='display:flex;gap:4px;align-items:center;justify-content:flex-end;min-width:0;margin:8px 0 4px;';const left=btn('‹',()=>grid.scrollBy({left:-Math.max(136,grid.clientWidth*.85),behavior:'smooth'}));left.setAttribute('aria-label','預覽往左');const right=btn('›',()=>grid.scrollBy({left:Math.max(136,grid.clientWidth*.85),behavior:'smooth'}));right.setAttribute('aria-label','預覽往右');title.style.cssText='margin:0;flex:1;min-width:0;';for(const b of [toggle,left,right])b.style.cssText='margin:0;min-height:44px;flex-shrink:0;padding:6px 10px;';left.style.minWidth=right.style.minWidth='44px';toolbar.append(title,toggle,left,right);content.append(toolbar,legend,grid);}else content.append(title,toggle,legend,grid);host.append(content);
  const cache=thumbCache.get(c.id)||new Map();thumbCache.set(c.id,cache);
  const queue=[];let running=0;
  function runQueue(){while(valid(v)&&running<2&&queue.length){
    const entry=queue.shift();running++;const {n,slot}=entry;
    (async()=>{try{
      let data=cache.get(n);
      if(!data){const cv=el('canvas');if(!await renderCanvas(v,current,n,cv,220))return;data=cv.toDataURL('image/jpeg',.75);cache.set(n,data);}
      if(valid(v)){const img=el('img');img.src=data;img.alt='PDF 第 '+n+' 頁縮圖';img.style.cssText=horizontal?'width:100%;height:100%;object-fit:contain;display:block;border-radius:3px;background:white;':'width:100%;height:auto;display:block;border-radius:3px;background:white;';slot.replaceChildren(img);}
     }catch{if(valid(v))slot.textContent='無法預覽';}finally{running--;runQueue();}
    })();
   }}
  if(current&&'IntersectionObserver' in globalThis)v.observer=new IntersectionObserver(entries=>{for(const entry of entries)if(entry.isIntersecting){v.observer.unobserve(entry.target);queue.push({n:Number(entry.target.dataset.page),slot:entry.target});}runQueue();},{root:grid,rootMargin:'100px'});
  for(const p of c.pages){
   const nums=p.midtermNumbers||[];const star=starOnly?(p.important?'★':''):(nums.length?'★ '+nums.map(n=>'Q'+n).join('、'):'');
   const b=btn(String(p.page),()=>{if(p.page===page)return;const main=host.querySelector('canvas');go(p.page,{scrollTop:grid.scrollTop,scrollLeft:grid.scrollLeft,top:grid.getBoundingClientRect().top,canvasWidth:main?.width,canvasHeight:main?.height});});b.setAttribute('aria-label','跳到 PDF 第 '+p.page+' 頁 '+p.topic+(star?' '+star:''));b.style.cssText='display:flex;flex-direction:column;min-width:0;align-items:stretch;gap:3px;padding:5px;text-align:left;white-space:normal;line-height:1.25;'+(horizontal?'flex:0 0 clamp(106px,20vw,136px);height:auto;':'');
   if(p.page===page){b.setAttribute('aria-current','page');b.className='button';b.style.outline='2px solid currentColor';}
   if(current){const slot=el('div','…');slot.dataset.page=p.page;slot.style.cssText='display:grid;place-items:center;aspect-ratio:16/9;min-height:45px;background:#e5e7eb;color:#374151;border-radius:3px;'+(horizontal?'overflow:hidden;':'');b.append(slot);if(v.observer)v.observer.observe(slot);else if(Math.abs(p.page-page)<8)queue.push({n:p.page,slot});}
   const topic=el('span',p.topic);topic.style.cssText='font-size:11px;overflow:hidden;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;min-height:2.5em;';b.append(topic);if(star){const mark=el('span',star);mark.style.cssText='font-size:12px;font-weight:700;color:#b45309;overflow-wrap:anywhere;background:#fff3cc;border-radius:4px;padding:3px;';b.append(mark);}grid.append(b);
  }
  runQueue();
  if(preview){if(horizontal)grid.scrollLeft=preview.scrollLeft??0;else grid.scrollTop=preview.scrollTop??0;}
  else requestAnimationFrame(()=>{if(valid(v)){const active=grid.querySelector('[aria-current="page"]');if(active){if(horizontal)grid.scrollLeft=Math.max(0,active.offsetLeft-(grid.clientWidth-active.offsetWidth)/2);else grid.scrollTop=Math.max(0,active.offsetTop-grid.clientHeight/3);}}});
  v.content=content;return grid;
 }
 function setStudy(study){if(view){view.study=study;view.content.hidden=!study;}}
 return {mount,setStudy,disposeView,close};
}
