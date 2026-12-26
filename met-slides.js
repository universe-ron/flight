// Local PDF slide viewer. No PDF bytes are sent to the website or stored in GitHub.
const CDN='https://cdn.jsdelivr.net/npm/pdfjs-dist@4.10.38/';
let libraryPromise, dbPromise;
const docs=new Map(), files=new Map(), loading=new Map();
function library(){
  if(!libraryPromise)libraryPromise=import(CDN+'legacy/build/pdf.min.mjs').then(lib=>{
    lib.GlobalWorkerOptions.workerSrc=CDN+'legacy/build/pdf.worker.min.mjs';
    return lib;
  }).catch(e=>{libraryPromise=null;throw e;});
  return libraryPromise;
}
function database(){
  if(!dbPromise)dbPromise=new Promise((resolve,reject)=>{
    if(!globalThis.indexedDB){reject(new Error('local storage unavailable'));return;}
    const req=indexedDB.open('flightdeck-met-local-pdfs',1);
    req.onupgradeneeded=()=>{if(!req.result.objectStoreNames.contains('pdfs'))req.result.createObjectStore('pdfs');};
    req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(req.error);req.onblocked=()=>reject(new Error('database blocked'));
  }).catch(e=>{dbPromise=null;throw e;});
  return dbPromise;
}
async function readFile(key){
  if(files.has(key))return files.get(key);
  const db=await database();
  return new Promise((resolve,reject)=>{
    const req=db.transaction('pdfs','readonly').objectStore('pdfs').get(key);
    req.onsuccess=()=>{const v=req.result;if(v?.file)files.set(key,v);resolve(v||null);};
    req.onerror=()=>reject(req.error);
  });
}
async function saveFile(key,value){
  files.set(key,value);
  const db=await database();
  return new Promise((resolve,reject)=>{
    const tx=db.transaction('pdfs','readwrite');tx.objectStore('pdfs').put(value,key);
    tx.oncomplete=resolve;tx.onerror=()=>reject(tx.error);tx.onabort=()=>reject(tx.error);
  });
}
async function readDocument(key,value,expected){
  if(docs.get(key)?.value===value)return docs.get(key).pdf;
  if(loading.get(key)?.value===value)return loading.get(key).promise;
  const entry={value};
  entry.promise=(async()=>{
    const lib=await library();
    const file=value.file;
    const task=lib.getDocument({data:new Uint8Array(await file.arrayBuffer()),isEvalSupported:false,cMapUrl:CDN+'cmaps/',cMapPacked:true,standardFontDataUrl:CDN+'standard_fonts/'});
    const pdf=await task.promise;
    if(pdf.numPages!==expected){await pdf.destroy();throw new Error('PAGECOUNT:'+pdf.numPages);}
    const prev=docs.get(key);
    docs.set(key,{value,pdf});
    if(prev&&prev.pdf!==pdf)prev.pdf.destroy().catch(()=>{});
    return pdf;
  })();
  loading.set(key,entry);
  try{return await entry.promise;}finally{if(loading.get(key)===entry)loading.delete(key);}
}
const errorText=e=>String(e?.message||e).startsWith('PAGECOUNT:')?'PDF 頁數不符：選到 '+String(e.message).split(':')[1]+' 頁的檔案，請確認講義版本。':'無法載入或渲染 PDF。請確認 PDF 未加密、網路可載入 PDF 閱讀器，或重新選取原始檔案。';
function make(tag,text){const e=document.createElement(tag);if(text!=null)e.textContent=text;return e;}
// Thumbnails share the actual local PDF document and never trigger an upload.
const thumbCache=new WeakMap(), thumbExpanded=new Map();
let activeView;
export function mountMetSlide(host,deck,page,onReady,go,preview){
  activeView?.dispose();
  let ready=false,disposed=false,token=0,generation=0,observer,mainTask,scrollListener,detachObserver;
  const thumbTasks=new Set();
  const alive=()=>!disposed&&host.isConnected;
  function stopThumbnails(){
    generation++;observer?.disconnect();observer=null;
    if(scrollListener){grid.removeEventListener('scroll',scrollListener);scrollListener=null;}
    for(const task of thumbTasks)try{task.cancel();}catch{}
    thumbTasks.clear();
  }
  function dispose(){
    if(disposed)return;disposed=true;token++;stopThumbnails();detachObserver?.disconnect();
    try{mainTask?.cancel();}catch{}
    if(activeView?.host===host)activeView=null;
  }
  const notifyReady=()=>{if(!ready&&alive()){ready=true;onReady?.();}};
  host.replaceChildren();
  const key=deck.name.match(/PPT\s+\d+/)?.[0]||deck.name, expected=deck.maxPage;
  const header=make('div');header.className='met-slide-file';
  const label=make('label','選取 '+key+'.pdf（僅本機）');
  const input=make('input');input.type='file';input.accept='application/pdf,.pdf';input.setAttribute('aria-label','選取 '+key+' 原始PDF');
  label.append(input);
  const state=make('p','準備讀取本機講義…');state.className='muted';state.setAttribute('role','status');
  header.append(label,state);host.append(header);
  const frame=make('div');frame.className='met-slide-frame';
  if(preview?.frameHeight>0)frame.style.minHeight=preview.frameHeight+'px';
  host.append(frame);
  const title=make('h4','投影片頁面預覽');title.className='met-preview-title';
  const toggle=make('button');toggle.type='button';toggle.className='button secondary';
  const grid=make('div');grid.className='met-thumbnail-grid';grid.dataset.metSlideThumbnails='';grid.setAttribute('aria-label','投影片頁面縮圖');
  const toolbar=make('div');toolbar.className='met-preview-toolbar';
  const controls=make('div');controls.className='met-preview-controls';
  const left=make('button','‹'),right=make('button','›');
  for(const b of [left,right]){b.type='button';b.className='button secondary met-preview-arrow';}
  left.setAttribute('aria-label','向左捲動縮圖');right.setAttribute('aria-label','向右捲動縮圖');
  const shift=direction=>grid.scrollBy({left:direction*Math.max(100,grid.clientWidth*0.8),behavior:'smooth'});
  left.onclick=()=>shift(-1);right.onclick=()=>shift(1);
  controls.append(toggle,left,right);toolbar.append(title,controls);host.append(toolbar,grid);
  let expanded=thumbExpanded.get(key)!==false;
  function setExpanded(value){
    expanded=value;thumbExpanded.set(key,value);grid.hidden=!value;left.hidden=!value;right.hidden=!value;
    toggle.textContent=value?'收合頁面預覽':'展開頁面預覽';toggle.setAttribute('aria-expanded',String(value));
  }
  toggle.onclick=()=>{setExpanded(!expanded);if(expanded){restoreGrid();if(scrollListener)requestAnimationFrame(scrollListener);}};setExpanded(expanded);
  activeView={host,dispose};
  if('MutationObserver' in globalThis){
    detachObserver=new MutationObserver(()=>{if(!host.isConnected)dispose();});
    detachObserver.observe(document.body,{childList:true,subtree:true});
  }
  const importantPages=new Set();
  for(const q of deck.questions||[]){
    if(!q.important)continue;
    const a=Number(String(q.page||'').match(/^\d+/)?.[0]||0);
    const b=Number(String(q.page||'').match(/[–-]\s*(\d+)$/)?.[1]||a);
    for(let n=Math.max(deck.minPage,a);n<=Math.min(expected,b);n++)importantPages.add(n);
  }
  function restoreGrid(){
    if(!alive())return;
    if(preview?.mode==='preview')grid.scrollLeft=preview.scrollLeft??preview.scrollTop??0;
    else{
      const selected=grid.querySelector('[aria-current="page"]');
      if(selected)grid.scrollLeft=Math.max(0,selected.offsetLeft-(grid.clientWidth-selected.offsetWidth)/2);
    }
  }
  function buildPreview(pdf,value,hasFile=!!pdf){
    stopThumbnails();const gen=generation;
    grid.replaceChildren();title.textContent=hasFile?'投影片縮圖（點選跳頁）':'頁碼快速導覽';
    let cache=value&&thumbCache.get(value);
    if(value&&!cache){cache=new Map();thumbCache.set(value,cache);}
    const queue=[],slots=[];let running=0;
    const valid=()=>alive()&&gen===generation;
    const draw=()=>{
      while(pdf&&valid()&&running<2&&queue.length){
        const {n,slot}=queue.shift();running++;
        (async()=>{
          let task;
          try{
            let data=cache?.get(n);
            if(!data){
              const p=await pdf.getPage(n);if(!valid())return;
              const initial=p.getViewport({scale:1}),vp=p.getViewport({scale:220/initial.width});
              const canvas=make('canvas');canvas.width=Math.ceil(vp.width);canvas.height=Math.ceil(vp.height);
              task=p.render({canvasContext:canvas.getContext('2d'),viewport:vp,background:'#ffffff'});thumbTasks.add(task);
              await task.promise;if(!valid())return;
              data=canvas.toDataURL('image/jpeg',0.76);cache?.set(n,data);
            }
            if(valid()){
              const img=make('img');img.src=data;img.alt='PDF 第 '+n+' 頁縮圖';img.decoding='async';slot.replaceChildren(img);
            }
          }catch{if(valid())slot.textContent='無法預覽';}
          finally{if(task)thumbTasks.delete(task);running--;draw();}
        })();
      }
    };
    function enqueue(slot){
      if(slot.dataset.queued)return;slot.dataset.queued='1';
      queue.push({n:Number(slot.dataset.page),slot});draw();
    }
    if(pdf&&'IntersectionObserver' in globalThis){
      observer=new IntersectionObserver(entries=>{
        if(!valid())return;
        for(const entry of entries)if(entry.isIntersecting){observer?.unobserve(entry.target);enqueue(entry.target);}
      },{root:grid,rootMargin:'100px'});
    }
    for(let n=deck.minPage;n<=expected;n++){
      const topic=String(deck.pageNotes?.[n]?.title||'').replace(/Hank/gi,'H');
      const button=make('button');button.type='button';button.className='button secondary met-thumbnail';
      button.setAttribute('aria-label','跳到 PDF 第 '+n+' 頁'+(topic?' '+topic:'')+(importantPages.has(n)?' 重點':''));
      const number=make('span','PDF p. '+n);number.className='met-thumbnail-number';
      if(importantPages.has(n)){const star=make('span','★');star.className='met-thumbnail-star';star.setAttribute('aria-label','重點');number.append(star);}
      button.append(number);
      if(n===page){button.setAttribute('aria-current','page');button.classList.remove('secondary');}
      button.onclick=()=>{
        if(n===page||!alive())return;
        go?.(n,{scrollLeft:grid.scrollLeft,scrollTop:grid.scrollLeft,top:grid.getBoundingClientRect().top,frameHeight:frame.getBoundingClientRect().height});
      };
      if(hasFile){
        const slot=make('div','…');slot.className='met-thumbnail-image';slot.dataset.page=String(n);
        button.append(slot);slots.push(slot);
      }
      if(topic){const label=make('span',topic);label.className='met-thumbnail-topic';button.append(label);}
      grid.append(button);
    }
    if(pdf&&observer)for(const slot of slots)observer.observe(slot);
    else if(pdf){
      const check=()=>{
        if(!valid()||grid.hidden)return;const r=grid.getBoundingClientRect();
        for(const slot of slots){const s=slot.getBoundingClientRect();if(s.right>=r.left-100&&s.left<=r.right+100)enqueue(slot);}
      };
      scrollListener=check;grid.addEventListener('scroll',check,{passive:true});
      requestAnimationFrame(check);
    }
    restoreGrid();requestAnimationFrame(restoreGrid);
  }
  // Keep the previous grid and canvas footprint during a page jump.
  buildPreview(null,null,files.has(key));
  const present=async(value,persist=false)=>{
    const stamp=++token;
    stopThumbnails();try{mainTask?.cancel();}catch{}mainTask=null;
    state.textContent='正在載入 '+key+' 第 '+page+' 頁…';frame.replaceChildren();
    try{
      const pdf=await readDocument(key,value,expected);
      if(persist){
        try{await saveFile(key,value);value.remembered=true;}catch{value.remembered=false;}
      }
      if(!alive()||stamp!==token)return;
      const slide=await pdf.getPage(page);
      if(!alive()||stamp!==token)return;
      const canvas=make('canvas');canvas.setAttribute('role','img');canvas.setAttribute('aria-label',key+' PDF 第 '+page+' 頁');
      const viewport0=slide.getViewport({scale:1});const viewport=slide.getViewport({scale:Math.min(3,1600/viewport0.width)});
      canvas.width=Math.ceil(viewport.width);canvas.height=Math.ceil(viewport.height);
      const ctx=canvas.getContext('2d');
      const task=slide.render({canvasContext:ctx,viewport,background:'#ffffff'});mainTask=task;
      await task.promise;
      if(!alive()||stamp!==token)return;
      mainTask=null;frame.replaceChildren(canvas);frame.style.minHeight='';
      state.textContent=value.name+' · PDF '+page+' / '+pdf.numPages+(value.remembered===false?' · 此次工作階段可使用，瀏覽器未能保存檔案':' · 本機講義');
      buildPreview(pdf,value,true);
      notifyReady();
    }catch(e){
      if(!alive()||stamp!==token)return;
      mainTask=null;frame.style.minHeight='';
      state.textContent=errorText(e);
      frame.replaceChildren(make('p','請選取正確的原始 PDF，題目仍可在下方練習。'));
      buildPreview(null,null,false);notifyReady();
    }
  };
  input.addEventListener('change',()=>{
    const file=input.files?.[0];if(!file)return;
    if(!/\.pdf$/i.test(file.name)&&file.type!=='application/pdf'){state.textContent='請選取 PDF 檔案。';return;}
    present({file,name:file.name},true);
  });
  const initial=token;
  readFile(key).catch(()=>null).then(value=>{
    if(!alive()||token!==initial)return;
    if(value){present(value);return;}
    frame.style.minHeight='';
    state.textContent='首次請從裝置選取 '+key+'.pdf（應有 '+expected+' 頁）。原始教材不會上傳，瀏覽器可記住檔案供下次使用。';
    frame.append(make('p','選取講義後，此處會顯示原始 PPT 第 '+page+' 頁。'));
    buildPreview(null,null,false);notifyReady();
  });
}
