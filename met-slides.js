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
export function mountMetSlide(host,deck,page,onReady){
  let ready=false;
  const notifyReady=()=>{if(!ready&&host.isConnected){ready=true;onReady?.();}};
  host.replaceChildren();
  const key=deck.name.match(/PPT\s+\d+/)?.[0]||deck.name, expected=deck.maxPage;
  const header=make('div');header.className='met-slide-file';
  const label=make('label','選取 '+key+'.pdf（僅本機）');
  const input=make('input');input.type='file';input.accept='application/pdf,.pdf';input.setAttribute('aria-label','選取 '+key+' 原始PDF');
  label.append(input);
  const state=make('p','準備讀取本機講義…');state.className='muted';state.setAttribute('role','status');
  header.append(label,state);host.append(header);
  const frame=make('div');frame.className='met-slide-frame';host.append(frame);
  let token=0;
  const present=async(value,persist=false)=>{
    const stamp=++token;
    state.textContent='正在載入 '+key+' 第 '+page+' 頁…';frame.replaceChildren();
    try{
      const pdf=await readDocument(key,value,expected);
      if(persist){
        try{await saveFile(key,value);value.remembered=true;}catch{value.remembered=false;}
      }
      if(!host.isConnected||stamp!==token)return;
      const slide=await pdf.getPage(page);
      if(!host.isConnected||stamp!==token)return;
      const canvas=make('canvas');canvas.setAttribute('role','img');canvas.setAttribute('aria-label',key+' PDF 第 '+page+' 頁');
      const viewport0=slide.getViewport({scale:1});const viewport=slide.getViewport({scale:Math.min(3,1600/viewport0.width)});
      canvas.width=Math.ceil(viewport.width);canvas.height=Math.ceil(viewport.height);
      const ctx=canvas.getContext('2d');
      await slide.render({canvasContext:ctx,viewport,background:'#ffffff'}).promise;
      if(!host.isConnected||stamp!==token)return;
      frame.replaceChildren(canvas);
      state.textContent=value.name+' · PDF '+page+' / '+pdf.numPages+(value.remembered===false?' · 此次工作階段可使用，瀏覽器未能保存檔案':' · 本機講義');
      notifyReady();
    }catch(e){
      if(!host.isConnected||stamp!==token)return;
      state.textContent=errorText(e);
      frame.replaceChildren(make('p','請選取正確的原始 PDF，題目仍可在下方練習。'));
      notifyReady();
    }
  };
  input.addEventListener('change',()=>{
    const file=input.files?.[0];if(!file)return;
    if(!/\.pdf$/i.test(file.name)&&file.type!=='application/pdf'){state.textContent='請選取 PDF 檔案。';return;}
    present({file,name:file.name},true);
  });
  const initial=token;
  readFile(key).catch(()=>null).then(value=>{
    if(!host.isConnected||token!==initial)return;
    if(value){present(value);return;}
    state.textContent='首次請從裝置選取 '+key+'.pdf（應有 '+expected+' 頁）。原始教材不會上傳，瀏覽器可記住檔案供下次使用。';
    frame.append(make('p','選取講義後，此處會顯示原始 PPT 第 '+page+' 頁。'));
    notifyReady();
  });
}
