import {renderFlashcards} from './flashcards.js?v=decks2';
import {renderDA40Training} from './da40-training.js';
import * as caaStore from './caa-state.js';
import {lessons,annexes} from './lessons.js';
import {tracks,sources,questions,pool,score} from './data.js';
import {caaA13,caaA14,caaDocuments} from './caa.js';
import * as caaUI from './caa-ui.js';
caaUI.registerDocs(...caaDocuments);
let study=typeof studyDocuments!=='undefined'?{docs:studyDocuments,cleanStudyState,chapterProgress,ensurePhak:typeof ensurePhak==='function'?ensurePhak:null}:null;
let studyPromise;
async function ensureStudy(){if(study)return study;if(!studyPromise)studyPromise=import('./study-core.js').then(m=>study={docs:m.studyDocuments,cleanStudyState:m.cleanStudyState,chapterProgress:m.chapterProgress,ensurePhak:m.ensurePhak}).catch(error=>{studyPromise=null;throw error;});return studyPromise;}
const $=s=>document.querySelector(s),app=$('#app');
let saved={track:'ICAO',attempts:[],wrong:[],read:[]},storageOK=true;
try{const x=JSON.parse(localStorage.getItem('flightdeck.v1'));if(x&&tracks.some(t=>t.id===x.track)&&Array.isArray(x.attempts)&&Array.isArray(x.wrong)){saved={read:Array.isArray(x.read)?x.read.filter(id=>lessons.some(l=>l.id===id)):[],track:x.track,attempts:x.attempts.filter(a=>a&&questions.some(q=>q.id===a.id)&&typeof a.correct==='boolean'),wrong:x.wrong.filter(id=>questions.some(q=>q.id===id))};}}catch{storageOK=false;}
let studyState=null,studyStorageOK=true;
function restoreStudyState(){if(studyState)return studyState;studyState=study.cleanStudyState(null);try{studyState=study.cleanStudyState(JSON.parse(localStorage.getItem('flightdeck.study.v1')));}catch{studyStorageOK=false;}return studyState;}
const caaDocById=Object.fromEntries(caaDocuments.map(doc=>[doc.key||doc.subject,doc]));
const caaLazyExams={
 CPL:{first:'CPL-A21',load:()=>import('./caa-cpl.js').then(m=>m.caaCplDocuments)},
 ATPL:{first:'ATPL-A41',load:()=>import('./caa-atpl.js').then(m=>m.caaAtplDocuments)},
 IR:{first:'IR-A03',load:()=>import('./caa-ir.js').then(m=>m.caaIrDocuments)},
 MPL:{first:'MPL-A31',load:()=>import('./caa-mpl.js').then(m=>m.caaMplDocuments)}
};
const caaExamPromises={};
function hasCaaHistory(license){try{return caaUI.exams.find(e=>e.id===license).subjects.some(code=>localStorage.getItem(caaStore.storageKey(caaUI.keyFor(license,code)))!==null);}catch{return false;}}
function needsCaaExam(license){return Object.hasOwn(caaLazyExams,license)&&!caaDocById[caaLazyExams[license].first];}
function ensureCaaExam(license){
 if(!needsCaaExam(license))return Promise.resolve();
 if(!caaExamPromises[license])caaExamPromises[license]=caaLazyExams[license].load().then(docs=>{for(const doc of docs)caaDocById[doc.key]=doc;caaUI.registerDocs(...Object.values(caaDocById));updateReviewBadge();}).catch(error=>{delete caaExamPromises[license];throw error;});
 return caaExamPromises[license];
}
function loadCaaView(licenses,render){
 const list=Array.isArray(licenses)?licenses:[licenses],hash=location.hash,label=list.join('／');
 app.innerHTML=`<p role="status">正在載入 ${label} 題庫…</p>`;
 Promise.all(list.map(ensureCaaExam)).then(()=>{if(location.hash===hash)render();}).catch(()=>{if(location.hash===hash)app.innerHTML=`<p role="alert">${label} 題庫載入失敗，請重新整理再試一次。已保存的作答紀錄會保留。</p>`;});
}
const caaDoc=code=>caaDocById[code]||null;
const caaQ=(code,id)=>{const d=caaDoc(code);return d?d.questions.find(q=>q.seq===id):null;};
function caaDocState(code){
 const doc=caaDoc(code);if(!doc)return{attempts:[],wrong:[]};
 const result=caaStore.readState(doc,localStorage);if(result.error)caaStorageOK=false;return result.state;
}
let caaState={attempts:[],wrong:[]},caaActiveCode='A14',caaStorageOK=true;
function caaRestore(code){caaActiveCode=code||caaActiveCode;caaStorageOK=true;caaState=caaDocState(caaActiveCode);updateReviewBadge();return caaState;}
function caaNotice(){return caaStorageOK?'':'<p class="storage-warning" role="status">瀏覽器無法儲存 CAA 練習紀錄；本次仍可使用，關閉頁面後可能遺失。</p>';}
function caaWrongTotal(){return Object.keys(caaDocById).reduce((n,c)=>caaDocState(c).wrong.length,0);}
function updateReviewBadge(){for(const license of Object.keys(caaLazyExams))if(hasCaaHistory(license)&&needsCaaExam(license))ensureCaaExam(license).catch(()=>{});const badge=$('#wrong-badge');if(badge)badge.textContent=saved.wrong.length+caaWrongTotal();}
function caaPersist(){caaStorageOK=caaStore.saveState(caaDoc(caaActiveCode),localStorage,caaState);updateReviewBadge();}
function caaRecord(q,answer){const id=q.id;caaState.attempts.push({id,correct:answer===q.answer,date:new Date().toISOString()});caaState.wrong=caaState.wrong.filter(x=>x!==id);if(answer!==q.answer)caaState.wrong.push(id);caaPersist();}
function caaProgress(code){const d=caaDoc(code);if(!d)return{done:0,total:0,correct:0};const st=caaDocState(code);const seen=new Map();st.attempts.forEach(a=>seen.set(a.id,a.correct));return{done:seen.size,total:d.questions.length,correct:[...seen.values()].filter(Boolean).length};}
function caaItem(q,code){code=code||q.code;const d=caaDoc(code);return{id:caaStore.questionId(code,q),code,subjectCode:d.subject,license:d.license||'PPL',track:'CAA',subject:q.subject,title:q.stem,options:q.options,answer:q.answer,explanation:'',source:'caa'+code.toLowerCase(),term:`${q.orig} · 官方題號`,kind:'官方題目範例',reviewed:d?d.fileVersion:'',effective:'官方範例；非本站自編',seq:q.seq,pdfQuestion:q.pdfQuestion||q.seq,sourcePage:q.sourcePage,figures:q.figures||[],sourceNote:q.sourceNote,orig:q.orig,difficulty:q.difficulty,lang:q.lang,phak:q.phak};}
function caaItems(code,seqs){return seqs.map(s=>caaQ(code,s)).filter(Boolean).map(q=>caaItem(q,code));}
function caaPool(code,subject='all',lang='all',query=''){const d=caaDoc(code);if(!d)return[];return [...d.questions,...(d.pendingQuestions||[])].filter(q=>(subject==='all'||q.subject===subject)&&(lang==='all'||q.lang===lang)&&(!query||(q.orig+q.stem+(q.options||[]).join(' ')).toLowerCase().includes(query.toLowerCase())));}
let includeCommon=false,subject='all',query='',session=null,clock=null;
const persist=()=>{try{localStorage.setItem('flightdeck.v1',JSON.stringify(saved));}catch{storageOK=false;}updateReviewBadge();};
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const track=()=>tracks.find(t=>t.id===saved.track);
const titles={ins:'INS · DA40 Avionics Lab',pof:'POF 航空原理練習',met:'MET 航空氣象練習',flashcards:'考試記憶卡',da40:'DA40 Training',home:'學習總覽',icao:'ICAO 知識專區',caa:'考試準備',review:'我的複習',courseReview:'課程複習',phak:'PHAK 飛行知識',documents:'官方文件學習庫',learn:'學習教室',practice:'主題題庫',exam:'模擬考試',mistakes:'我的錯題本',sources:'參考資料庫'};
function questionOriginHTML(q){const official=q.track==='CAA',source=official?caaDoc(q.code):sources[q.source];const number=official?`官方題號 ${esc(q.orig)} · ${q.subjectCode||q.code} PDF 第 ${q.pdfQuestion||q.seq} 題 · ${q.lang==='zh'?'中文':'英文'}`:`自編題號 ${esc(q.id)}`;return `<p class="muted question-origin">${number}<br>${official?'題目來源':'命題參考來源'}：<a href="${esc(official?source.fileUrl+(q.sourcePage?'#page='+q.sourcePage:''):source.url)}" target="_blank" rel="noopener noreferrer">${esc(official?source.authorityName+' · '+source.subject+' '+source.subjectName:source.title)} ↗</a></p>`;}
function questionFiguresHTML(q){return (q.sourceNote?`<p class="muted">${esc(q.sourceNote)}</p>`:'')+(q.figures||[]).map((figure,i)=>`<figure class="official-question-figure"><a href="${esc(figure.src)}" target="_blank" rel="noopener noreferrer"><img src="${esc(figure.src)}" width="${figure.width}" height="${figure.height}" alt="${q.subjectCode||q.code} 官方題號 ${q.orig} 附圖 ${i+1}" loading="lazy"></a><figcaption>官方題目附圖 · PDF 第 ${figure.page} 頁 · 點圖放大</figcaption></figure>`).join('');}
function sourceHTML(q){if(q.track==='CAA'){const d=caaDoc(q.code);if(!d)return'';return `<div class="muted">${esc(q.term)} · ${q.difficulty?'難易度：'+q.difficulty:''}<br>官方題目範例：<a href="${d.fileUrl}" target="_blank" rel="noopener noreferrer">${d.authorityName} · (${d.subject}) ${d.subjectName} ↗</a><br>版本：${d.fileVersion} · 來源清單：<a href="${d.sourceUrl}" target="_blank" rel="noopener noreferrer">學科檢定題目範例 ↗</a><br>官方答案僅供對照；本站不提供自編解析，不推定答案唯一性。</div>`;}const s=sources[q.source];return `<div class="muted">${esc(q.term)}<br>參考：<a href="${s.url}" target="_blank" rel="noopener noreferrer">${s.title} ↗</a><br>${s.section} · ${s.version}<br>示範題整理日期：${q.reviewed} · ${q.effective}</div>`;}
function heading(title,description){return `<div class="heading"><div><div class="eyebrow">YOUR NEXT CHAPTER IN AVIATION</div><h1>${title}</h1><p class="muted">${description}</p></div><span class="date-pill">✦ &nbsp; ${track().label}</span></div>`;}
function home(){caaRestore('A14');const count=new Set(saved.attempts.map(a=>a.id)).size,correct=saved.attempts.filter(a=>a.correct).length;app.innerHTML=heading('準備好，向下一個高度出發。','把每一次練習，變成更有把握的飛行。')+`${caaUI.homeCard(caaA14,caaState,caaLang)}<section class="hero"><div class="hero-copy"><div class="eyebrow">YOUR JOURNEY TO THE FLIGHT DECK</div><h2>從地面知識，<br>到天空中的每一個決定。</h2><p>四大學習體系・繁中解析・英文航空術語<br>依照你的步調，建立扎實的機師知識。</p><button class="button light" data-action="learn">開始閱讀教材 <span>↗</span></button></div><div class="hero-art" aria-hidden="true"><div class="ring"></div><div class="ring r2"></div><div class="ring r3"></div><div class="axis"></div><div class="plane">✈</div><span class="art-label">N 25° 04′<br>──────────<br>FLIGHT PLAN / 001</span><span class="coordinate">KNOWLEDGE → CONFIDENCE</span></div></section><section class="stats"><div class="stat"><span class="stat-label">已練習題目</span><strong>${count}<small> / ${questions.length}</small></strong><small>一步一步，累積飛行知識</small></div><div class="stat"><span class="stat-label">累計答題正確率</span><strong>${saved.attempts.length?Math.round(correct/saved.attempts.length*100)+'%':'—'}</strong><small>${saved.attempts.length?'依所有已提交答案計算':'完成第一次練習後顯示'}</small></div><div class="stat"><span class="stat-label">待複習錯題</span><strong>${saved.wrong.length}<small> 題</small></strong><small>理解錯誤，就是進步的開始</small></div><div class="stat"><span class="stat-label">目前學習體系</span><strong style="font-size:23px">${saved.track==='TW'?'CAA':saved.track}</strong><small>可隨時切換你的學習路徑</small></div></section><div class="section-heading"><h2>選擇你的學習航線</h2><span>04 LEARNING PATHS</span></div><section class="track-grid">${tracks.map(t=>`<button class="track-card ${t.color} ${saved.track===t.id?'selected':''}" data-track="${t.id}" aria-pressed="${saved.track===t.id}"><div class="track-top"><span class="track-mark">${t.mark}</span>${saved.track===t.id?'<span class="selected-label">● 目前學習</span>':'<span class="muted">↗</span>'}</div><h3>${t.name}</h3><div class="en">${t.label}</div><p>${t.description}</p><div class="track-meta"><span>${pool(t.id).length} 道入門示範題</span><span>探索航線 →</span></div></button>`).join('')}</section><section class="lower-grid"><div><div class="section-heading"><h2>從一個主題開始</h2><span>BUILD YOUR FOUNDATION</span></div><div class="panel">${['航空法規','飛行原理','導航','人因'].map((s,i)=>`<div class="subject-row"><span class="subject-icon">${['§','✈','⌖','◎'][i]}</span><div class="subject-info"><b>${s}</b><small>${['AIR LAW','PRINCIPLES OF FLIGHT','NAVIGATION','HUMAN PERFORMANCE'][i]} · ${pool(saved.track,s).length} 道題目</small></div><button class="text-button" data-subject="${s}" ${pool(saved.track,s).length?'':'disabled'}>${pool(saved.track,s).length?'開始練習 →':'尚無此體系題目'}</button></div>`).join('')}</div></div><div><div class="section-heading"><h2>準備一次小型檢核</h2><span>PRACTICE CHECK</span></div><div class="panel"><span class="tag">基礎混合練習</span><h3 style="margin-top:20px">把理解，變成答題的信心。</h3><p class="muted">隨機抽取最多 5 題，在 5 分鐘內完成。交卷後查看每題解析與參考來源。</p><button class="button secondary" data-action="exam-page">進入模擬考 →</button></div></div></section>`;}
function filters(){return `<div class="filters"><select id="track-filter" aria-label="學習體系">${tracks.map(t=>`<option value="${t.id}" ${saved.track===t.id?'selected':''}>${t.name}</option>`).join('')}</select><select id="scope-filter" aria-label="題庫範圍"><option value="exclusive" ${!includeCommon?'selected':''}>僅目前體系</option><option value="shared" ${includeCommon?'selected':''}>目前體系＋共通基礎</option></select><select id="subject-filter" aria-label="學習主題"><option value="all">所有主題</option>${[...new Set(questions.map(q=>q.subject))].map(s=>`<option ${subject===s?'selected':''}>${s}</option>`).join('')}</select><input id="search" aria-label="搜尋題目或英文術語" placeholder="搜尋題目、英文術語…" value="${esc(query)}"></div>`;}
function list(wrong=false){app.innerHTML=heading(wrong?'把錯題，變成下一次的把握。':'你的知識，從這一題開始。',wrong?'跨體系錯題集中整理；答對後自動移出待複習清單。':'預設只列所選體系；可切換包含共通基礎。台灣與 EASA 目前僅有制度入門示範題，尚非完整證照題庫。')+(wrong?'':filters())+`<div id="question-results"></div>`;drawList(wrong);}
function drawList(wrong=false){const items=wrong?questions.filter(q=>saved.wrong.includes(q.id)):pool(saved.track,subject,includeCommon).filter(q=>(q.title+q.term).toLowerCase().includes(query.toLowerCase()));$('#question-results').innerHTML=items.length?`<div class="section-heading"><span>共 ${items.length} 題 · 自編示範教材</span><button class="button secondary" data-action="${wrong?'review':'filtered'}">${wrong?'重練所有錯題':'練習篩選題目'} →</button></div><div class="question-list">${items.map(q=>`<article class="question-card"><div><span class="tag">${q.track==='ICAO'?'共通基礎':q.track}</span><span class="tag">${q.subject}</span><h3>${esc(q.title)}</h3>${questionOriginHTML(q)}<p class="muted">${esc(q.term)}</p></div><button class="button secondary" data-question="${q.id}">練習 →</button></article>`).join('')}</div>`:`<div class="empty"><div class="symbol">${wrong?'✓':'⌕'}</div><h2>${wrong?'目前沒有待複習錯題':'沒有符合的題目'}</h2><p class="muted">${wrong?'開始一次練習，系統會自動記錄需要加強的題目。':'試試其他主題或關鍵字。'}</p><button class="button" data-action="start">開始練習 →</button></div>`;}
function examPage(){app.innerHTML=heading('給自己一次起飛前的檢核。','短時間集中練習，確認你真正理解的知識。')+filters()+`<section class="panel quiz"><div class="eyebrow">MOCK EXAM / DEMO</div><h2>${track().name} · 基礎模擬考</h2><p class="muted">依目前體系與主題隨機抽取最多 5 題，共 5 分鐘。答案可在交卷前修改；時間到自動交卷，未答題以錯誤計。</p><div class="callout">這是本站的示範測驗設定，不代表任何主管機關的正式考試題數、時限或及格標準。第一版尚未提供 PPL／CPL／ATPL 完整專業題庫。</div><p class="muted">目前可用：${pool(saved.track,subject,includeCommon).length} 題</p><button class="button" data-action="begin-exam" ${pool(saved.track,subject,includeCommon).length?'':'disabled'}>開始計時測驗 →</button></section>`;$('#search').remove();}
let caaSubject='all',caaLang='zh',caaQuery='';
try{const pref=JSON.parse(localStorage.getItem('flightdeck.caa.preferences.v1'));if(['zh','en','all'].includes(pref?.lang))caaLang=pref.lang;}catch{}
function caaPage(){
 const license=location.hash.split('/')[1];if(needsCaaExam(license)){loadCaaView(license,caaPage);return;}
 const parts=location.hash.slice(1).split('/'),exam=caaUI.exams.find(e=>e.id===parts[1]),key=exam&&caaUI.keyFor(exam.id,parts[2]);
 if(parts.length===1)app.innerHTML=caaUI.catalog();
 else if(exam&&parts.length===2){const st={};for(const c of Object.keys(caaDocById))st[c]=caaRestore(c);app.innerHTML=caaUI.subjects(exam,st);}
 else if(exam?.subjects.includes(parts[2])&&caaDocById[key]&&parts.length===3){caaRestore(key);app.innerHTML=caaUI.subject(caaDoc(key),caaState,caaLang);}
 else if(exam?.subjects.includes(parts[2])&&caaDocById[key]&&parts[3]==='questions'&&parts.length===4){caaRestore(key);caaSubject='all';caaQuery='';app.innerHTML=caaUI.questionList(caaDoc(key),caaLang);drawCaa();}
 else app.innerHTML='<div class="empty"><h1>這個科目尚未提供</h1><a class="button" href="#caa">返回考試準備 →</a></div>';
 if(!caaStorageOK)app.insertAdjacentHTML('afterbegin',caaNotice());
}
function caaBatch(topic='all',wrongOnly=false){
 caaRestore(caaActiveCode);const items=caaPool(caaActiveCode,topic,caaLang).filter(q=>q.scorable!==false);const seen=new Set(caaState.attempts.map(a=>a.id));
 const selected=wrongOnly?items.filter(q=>caaState.wrong.includes(caaStore.questionId(caaActiveCode,q))):items.filter(q=>!seen.has(caaStore.questionId(caaActiveCode,q)));
 const queue=wrongOnly?selected:(selected.length?selected:items);start(caaItems(caaActiveCode,queue.slice(0,10).map(q=>q.seq)));
}
function abReviewIds(){try{const v=JSON.parse(localStorage.getItem('flightdeck.gn.sectional.legend.review.v1')||'[]');return Array.isArray(v)?v:[];}catch{return [];}}
function abReviewItems(){
const raw=[
['towered','Towered Airport','有塔台機場','●','藍色機場符號表示有 Control Tower，不保證塔台此刻開放。可辨識的跑道配置會畫在機場符號內。','KMHR 的藍色平行跑道符號。','機場',23,'AB 4B p2；AB 4C p3–4'],
['nonTower','Non-towered Airport','無塔台機場','●','Magenta（洋紅色）機場符號表示沒有 Control Tower；是否公用、是否有燃油或其他服務要看圖例及 Chart Supplement。','MC CLELLAN（MCC）的洋紅色跑道圖。','機場',23,'AB 4B p2；AB 4C p3–4','magenta'],
['airportID','Airport name / identifier','機場名稱與代號','(MHR)','括號內 MHR 是機場 Location Identifier，名稱用來定位這個 airport。美國本土許多機場 ICAO code 前面加 K，但並非所有機場都能直接套用。','SACRAMENTO MATHER (MHR)，ICAO KMHR。','機場',24,'AB 4C p3–4'],
['hard','Hard-surfaced runways','硬面跑道形狀','▰','機場符號可畫出可辨識的硬面跑道配置；圖上的長短和方向是示意，並非用於地面滑行。','兩條平行線代表平行跑道。','機場',23,'AB 4C p3–4'],
['beacon','Rotating Beacon','旋轉機場燈標','★','機場符號附近的星號表示從日落至日出運作的旋轉燈標。不要和 CT 頻率後的星號混淆：後者表示塔台非全天運作。','星號靠在跑道符號旁。','機場',24,'AB 4B p26'],
['fuel','Fuel available','有燃油服務','◉','基本機場符號外的刻度可表示燃油服務；硬面跑道機場的實際供應種類和時間須查 Chart Supplement。','不能僅靠圖例判斷是否有特定燃油。','機場',23,'AB 4C p3–4'],
['private','Private / Restricted use','私人／限制使用機場','(Pvt)','Pvt 表示私人使用。航空圖標示供位置辨識，不代表可以降落。圓圈內 R 也可表示 restricted/private-use landmark airport。','(Pvt) Skyway Estates。','機場',23,'AB 4C p3–4','magenta'],
['heli','Heliport','直升機場','Ⓗ','圓圈 H 是 Heliport。藍色與洋紅色依是否有 tower 區分。','H 不是一般固定翼跑道。','機場',23,'AB 4C p3–4','magenta'],
['abandoned','Abandoned airport','廢棄機場','⊗','有辨識價值的廢棄鋪面機場可能標示為帶叉號的機場符號，不能當作可用機場。','依圖例區分廢棄、關閉及私人使用機場。','機場',23,'AB 4C p3–4','magenta'],
['seaplane','Seaplane Base','水上飛機基地','⚓','錨形標示代表水上飛機基地，和一般地面跑道符號不同。','可能為公用、私人或軍用，查正式資料。','機場',23,'AB 4C p3–4'],
['ct','Control Tower (CT)','塔台主頻率','CT 120.65','CT 後方數字是 Control Tower 的主要頻率，單位 MHz。','CT - 120.65：圖示的塔台頻率為 120.65 MHz。','機場通訊',24,'AB 4C p3–4'],
['ctstar','Part-time tower','塔台非全天運作','★','CT 頻率後的星號表示塔台僅部分時間運作；控制塔及相關空域的有效時間須查 NOTAM 與 Chart Supplement。','CT - 120.65 ★，星號不是旋轉燈標。','機場通訊',24,'AB 4C p3–4'],
['ctaf','Common Traffic Advisory Frequency','共同交通諮詢頻率','Ⓒ','圓圈 C 跟在 CTAF 頻率後，表示該頻率也用於共同交通諮詢。','在 KMHR 航圖，圓圈 C 位於 CT 120.65 後。','機場通訊',24,'AB 4C p3–4'],
['atis','Automatic Terminal Information Service','自動終端資訊服務','ATIS','ATIS 提供錄製／自動播送的機場天氣、跑道及其他終端資訊。後方數字是頻率 MHz。','ATIS 118.325：圖示頻率 118.325 MHz。','機場通訊',24,'AB 4C p3–4'],
['awos','Automated Weather Observing System','自動氣象觀測系統','AWOS-3','AWOS 是自動氣象觀測播報；後面的型號表示設備能力，頻率以 MHz 表示。','AWOS-3 125.975。','機場通訊',24,'AB 4C p3–4'],
['asos','Automated Surface Observing System','自動地面觀測系統','ASOS','ASOS 是自動地面氣象觀測設備，可播報觀測資訊。','ASOS 後的頻率以 MHz 表示。','機場通訊',24,'AB 4C p3–4'],
['unicom','UNICOM / Aeronautical advisory','航空諮詢電台','122.95','機場資料列末尾常標出航空諮詢電台頻率；與塔台航空交通管制服務不同。','98 *L 113/122.95：122.95 為圖示諮詢頻率。','機場通訊',24,'AB 4C p3–4'],
['fss','Flight Service Station','飛航服務站','FSS','FSS 是 Flight Service Station 的縮寫；在機場位置亦可標註。','詳查正式出版物可得服務方式。','機場通訊',24,'AB 4C p3–4'],
['approach','Contact Approach Control','聯絡進場管制','CTC APP','方框中的 CTC 是 Contact、APP 是 Approach Control，包含適用距離或位置以及頻率。','CTC NORCAL APP WITHIN 20 NM：此類框是通訊提示。','機場通訊',52,'AB 4D p4–6'],
['elev','Airport Elevation','機場標高','98','機場資料列開頭通常是機場 elevation，單位 ft MSL。不是跑道長度或 AGL。','KMHR 資料中 98 代表約 98 ft MSL。','機場資料',24,'AB 4C p3–4'],
['lighting','Runway Lighting','跑道燈光','L','L 表示日落至日出有跑道燈光；*L 表示有燈光限制或需特定操作，詳見 Chart Supplement。','*L 不表示所有跑道整段皆有燈。','機場資料',24,'AB 4B p26–31'],
['length','Longest runway length','最長跑道長度','113','機場資料列的跑道長度以百英尺為單位，表示最長跑道的公布近似長度，不等於所有起降可用距離。','113 × 100 = 約 11,300 ft。','機場資料',24,'AB 4C p3–4'],
['rp','Right Traffic Pattern','右側航線起落航行','RP 4R,22R','RP 後方是採 Right Traffic Pattern 的跑道；*RP 表示另查 Chart Supplement。','RP 4R,22R 代表圖示兩個跑道方向有右側航線。','機場資料',24,'AB 4B p4–5'],
['svfr','No Special VFR','禁止特定 SVFR','NO SVFR','機場名稱上方 NO SVFR 表示禁止固定翼的 Special VFR 操作。','以正式限制及現行資料為準。','機場資料',24,'AB 4D Airspace'],
['aoe','Airport of Entry','入境機場','AOE','機場資料的 AOE 表示 Airport of Entry。實際服務與通關安排須查官方資訊。','不是一般飛行許可。','機場資料',24,'AB 4C p3–4'],
['classb','Class B Airspace','B 類空域','100/30','藍色實線描繪 Class B 空域界線。分數上方為 ceiling、下方為 floor，標示通常以百英尺 MSL。','100/30 = 10,000 ft MSL / 3,000 ft MSL。','空域',52,'AB 4D Airspace 2 p5–6','solid'],
['classc','Class C Airspace','C 類空域','40/15','Magenta 實線描繪 Class C 邊界。上方為 ceiling、下方為 floor，以百英尺 MSL 表示。','40/15 = 4,000 / 1,500 ft MSL。','空域',52,'AB 4D Airspace 2 p4–5','magenta solid'],
['classd','Class D Airspace','D 類空域','– – –','藍色虛線是 Class D 邊界，通常配合方括號高度。虛線與機場符號顏色不是同一概念。','KMHR 周圍的藍色虛線；空域有效時間另查。','空域',52,'AB 4D Airspace 2 p3–4','dash'],
['dceil','Class D Ceiling','D 類空域上限','[26]','藍色方括號內的數字以百英尺 MSL 為單位，代表 Class D 上限；前有減號表示不包含該上限。','[26] = 2,600 ft MSL，不是 2,600 ft AGL。','空域',52,'AB 4D Airspace 2 p3–4','dash'],
['esfc','Class E Surface Area','E 類地表空域','– – –','Magenta 虛線描繪從地表開始的 Class E airspace。有效時間或例外需查看附註。','與 Class D 的藍色虛線不同。','空域',52,'AB 4D Airspace 2 p3–4','magenta dash'],
['e700','Class E 700 ft AGL','E 類空域 700 ft AGL 起','▰','洋紅色漸層（不是單一實線或虛線）表示 Class E 從 700 ft AGL 開始；漸層的一側為該空域，另一側可能是從 1,200 ft AGL 或更高開始的 Class E，或 Class G。請對照圖例與附近高度。','700 ft AGL，不是 700 ft MSL。','空域',18,'AB 4D Airspace 2 p3','magenta vignette'],
['eblue','Class E vignette (blue)','E 類藍色漸層邊界','▱','藍色漸層用於高於或等於 1,200 ft AGL 的 Class E floor 與 Class G 相鄰的界線；也須看旁邊的高度說明。','不應將所有藍色漸層一律判為 1,200 ft。','空域',18,'AB 4D Airspace 2 p3'],
['classg','Class G Airspace','G 類非管制空域','G','Class G 是 uncontrolled airspace，其上界取決於相鄰 controlled airspace 的 floor。','空白顏色不表示沒有空域限制。','空域',18,'AB 4D Airspace 2 p2–3','black'],
['hours','Airspace effective hours','空域生效時間提示','NOTAM','See NOTAMs/Supplement for Class D eff hrs 指示去查空域生效時段。圖上的邊界不代表全天生效。','KMHR 圖中藍字提示。','空域',52,'AB 4D Airspace 2 p3–4'],
['sfc','Surface','地表高度基準','SFC','SFC 表示地表，常見於 Class B/C 的 floor。分數型高度需看上下排列及單位。','70/SFC：上限 7,000 ft MSL，下限 SFC。','空域',52,'AB 4D Airspace 2 p4–6'],
['modec','Mode C / ADS-B veil','Mode C / ADS-B 範圍線','◯','Class B 主要機場附近可能有 30 NM Mode C veil（洋紅色圓線）；它不等於整圈 Class B 邊界。','必須核對圖例及現行要求。','空域',18,'AB 4D Airspace 2','magenta solid'],
['restricted','Restricted Area','限制空域','R-','R- 後接識別號碼，表示 Restricted Area，另查垂直範圍、有效時間與管制資訊。','R-xxxx。','特殊空域',18,'AB 4D Airspace 2 p7–9'],
['prohibited','Prohibited Area','禁航空域','P-','P- 後接識別號碼，表示 Prohibited Area。','圖例及正式限制作為判讀依據。','特殊空域',18,'AB 4D Airspace 2 p7–9'],
['warning','Warning Area','警告空域','W-','W- 後接識別號碼，通常是海域上方的 Warning Area，警告可能危及飛行的活動。','須另查範圍與活動資訊。','特殊空域',18,'AB 4D Airspace 2 p7–9'],
['alert','Alert Area','警戒空域','A-','A- 表示 Alert Area，可能有大量訓練或特殊航空活動。','不是一條航路。','特殊空域',18,'AB 4D Airspace 2 p7–9','magenta'],
['moa','Military Operations Area','軍事作業區','MOA','MOA 為 Military Operations Area，常用洋紅色邊界及名稱標示；另查公布時段及高度。','XXXX MOA。','特殊空域',18,'AB 4D Airspace 2 p7–9','magenta'],
['mtr','Military Training Route','軍用訓練航路','VR / IR','VR 與 IR 開頭的路線代號為 Military Training Route。數字、方向和範圍須依圖例及補充資料判讀。','VR123、IR1234。','特殊空域',18,'AB 4D Airspace 2 p7–9','black'],
['tfr','Temporary Flight Restriction','臨時飛航限制','TFR','TFR 是臨時飛航限制，並非所有限制都會出現在靜態 sectional。','需使用現行官方 NOTAM / TFR。','特殊空域',18,'AB 08a p6–9'],
['vor','VOR','甚高頻全向無線電台','⬡','VOR 是提供磁方位的無線電助導航設施；radial 自地台向外。常見六角形符號及台站資訊框。','090 radial 表示位於台站磁東側。','無線電導航',29,'7 Radio Nav p4–6'],
['vordme','VOR/DME','VOR 與測距設備','▣','VOR 提供方位，DME 提供 aircraft 到地台的 slant range 距離。','符號與頻率／識別碼框一起判讀。','無線電導航',29,'7 Radio Nav p4–6, p51–52'],
['vortac','VORTAC','VOR 與 TACAN 結合台','✥','VORTAC 結合 VOR 與 TACAN 功能，依設備能力取得方位與距離資訊。','台站名稱、頻率和識別碼在資訊框。','無線電導航',29,'7 Radio Nav'],
['dme','Distance Measuring Equipment','測距設備','□','DME 顯示飛機到台站的斜距 slant range，單位 NM。','正上方的 DME 距離不一定等於零。','無線電導航',29,'7 Radio Nav p51–52'],
['ndb','Non-directional Beacon','無方向性無線電信標','◌','NDB 是無方向性無線電信標，可由 ADF 接收並取得 relative bearing 資訊。','NDB 頻率通常為 kHz。','無線電導航',29,'7 Radio Nav'],
['channel','Navaid channel / identifier','台站頻道與識別碼','Ch 29','Ch 是導航設備 channel；資訊框亦可能列出台站頻率、三字識別碼、Morse code。','109.2 Ch 29 MCC 等屬導航台資料格式。','無線電導航',29,'7 Radio Nav p4, p46'],
['radial','VOR Radial / bearing','VOR 磁方位線','036°','VOR radial 是自地台向外的磁方位線。若藍綠色航路旁印有角度，需看其兩端與台站，不能當作機頭航向。','例如 036° 為一種方位標示。','無線電導航',29,'7 Radio Nav；Kevin AB 01b p35–37'],
['airway','Victor Airway','VHF 低空航路','V12','V 加數字標示 Victor Airway。圖線可能與導航台、radial 和路徑距離相連。','V12 是航路識別，不是頻率。','無線電導航',29,'AB 4C p5'],
['waypoint','VFR waypoint / checkpoint','目視航點／檢查點','✦','VFR 航點可用四角星或與 checkpoint 旗幟一起標示；名稱可能以 VP 開頭。','需區別 RNAV 航點及目視檢查點。','無線電導航',33,'AB 4C p5–6','black'],
['obstacle','Obstruction','人工障礙物','▲','障礙物符號常呈藍色塔形，其旁的首個數字為頂端標高 ft MSL，括號內為高度 ft AGL。','598 (346) = 頂端 598 ft MSL、高 346 ft AGL。','地形與障礙物',33,'AB 4C p6'],
['groupob','Group Obstruction','成群障礙物','▲▲','兩個相連塔形通常代表多個障礙物的群組，旁邊標示其公布高度資料。','598 (346) 為此類格式。','地形與障礙物',33,'AB 4C p6'],
['bldg','Building','建築物障礙','bldg','bldg 是 Building；旁邊高度資訊通常為障礙物頂端標高 ft MSL，括號為高度 AGL（如有標示）。','434 bldg = 建築障礙的公布頂端標高 434 ft MSL。','地形與障礙物',33,'AB 4C p6'],
['wind','Wind Turbine / Farm','風力發電機／風場','✳','風力發電機與風場有專用障礙物圖示及高度資訊；風場邊界可有藍色點線。','括號內高度通常為 AGL。','地形與障礙物',33,'AB 4C p6'],
['uc','Under Construction / Unverified','施工中／待核實障礙物','UC','障礙物高度後的 UC 指施工中，或相關位置、高度尚未確認。','不能把數字當作已核實的安全高度。','地形與障礙物',33,'AB 4C p6'],
['mef','Maximum Elevation Figure','最大標高數字','2⁸','MEF 以千、百 ft MSL 表示該格最高已知地形或障礙物經規定處理後的高度。它不是保證安全的最低高度。','2⁸ = 2,800 ft MSL。','地形與障礙物',10,'AB 4C p6'],
['spot','Spot Elevation','地面點標高','• 167','黑色小點配合數字表示該位置的地面點標高，單位 ft MSL；不是 AGL 障礙物高度。','• 167 = 167 ft MSL。','地形與障礙物',10,'AB 4C p6','black'],
['contour','Contour Line / Relief','等高線與地形陰影','≈','等高線連接相同地面標高；線越密地形坡度通常越陡。地形顏色依圖邊標高色階判讀。','Sectional 基本等高距通常 500 ft。','地形與障礙物',10,'AB 4C p6','black'],
['urban','Populated Area','人口聚居地／市區','▰','黃色底色是城鎮或人口聚居地形標示，不等於管制空域。','Sacramento 市區黃色底。','地形與障礙物',10,'AB 4C p6','black'],
['water','Water / River','水域與河道','≈','藍色地形線及水域顯示河流、湖泊或海岸，可作地貌辨識；不等於藍色空域界線。','American River 周圍水系。','地形與障礙物',10,'AB 4C p6'],
['road','Road / Railway','道路及鐵路','━','地形線條表示道路、鐵路或其他交通設施，需依官方圖例分辨線型。','可當目視地標，不是航空航路。','地形與障礙物',10,'AB 4C p6','black'],
['landmark','Visual Landmark','目視地標','■','黑色小方塊與描述文字可指示易於從空中辨認的人工地標。','factories、drag strip 等。','地形與障礙物',10,'AB 4C p6','black'],
['parachute','Parachute Jumping Area','跳傘活動區','♧','洋紅色降落傘圖示表示跳傘活動區域；活動狀況需另外核實。','KMHR 南側的降落傘圖示。','其他標示',33,'AB 4D Airspace 2','magenta'],
['glider','Glider Activity','滑翔機活動','G','滑翔機活動標示提示可能有 glider 出沒；應依 FAA 圖例核對實際圖案。','圖示只表示活動，不表示即時交通。','其他標示',33,'AB 4C p6','magenta'],
['ultralight','Ultralight Activity','超輕型航空活動','F','圓圈內 F 可標示 Ultralight Flight Park。活動、機場類型需依圖例核對。','並不是燃油代號。','其他標示',23,'AB 4C p3–4','magenta'],
['variation','Isogonic Line','等磁差線','14°E','等磁差線連接相同 variation 的位置。True direction 換算 Magnetic direction 時東磁差通常減、西磁差加。','TC 090°，variation 14°E，MC = 076°。','其他標示',10,'Kevin AB 01b p9–14','black'],
['latlon','Latitude / Longitude','經緯度格線','38°','經線、緯線與刻度提供地理座標。緯度一分約 1 NM；經度一分距離依緯度而變。','黑色刻度不是航空空域邊界。','其他標示',10,'Kevin AB 01a p12–21, p34–36','black'],
['morse','Morse Code Identifier','摩斯電碼識別','· –','導航台資訊框內的點與線是該地台的 Morse code 識別。它與旁邊三字母代號對應。','MCC 或 SAC 的識別電碼。','無線電導航',29,'7 Radio Nav'],
['compass','VOR Compass Rose','VOR 方位羅盤','◯','環繞 VOR 的羅盤刻度用於辨讀以磁北為基準的方位，通常以十度為刻度。','27 表示 270° 方位刻度。','無線電導航',29,'7 Radio Nav'],
["tairway", "RNAV T-route", "低空 RNAV 航路", "T261", "T 加數字表示 T-route，是低空區域導航（RNAV）航路，與 VOR-based Victor airway 的 V 航路不同。", "T261 是航路代號，不是航向或通訊頻率。", "無線電導航", null, null],
["checkpoint", "VFR Checkpoint", "目視檢查點", "⚑", "航圖上的旗幟代表 VFR checkpoint，可用來辨讀目視通報位置；它與機場燈標的星號不同。", "例如旗幟鄰近機場或城鎮。", "無線電導航", null, null, "magenta"],
["classchours", "Class C effective hours", "Class C 空域生效時間", "NOTAM", "See NOTAMs/Supplement for Class C eff hrs：提醒使用 NOTAM 及 Chart Supplement 核對 Class C 空域有效時段。", "並非表示 Class C 全日生效。", "空域", null, null, "magenta"],
["refuge", "National Wildlife Refuge", "國家野生動物保護區", "REFUGE", "航圖上的 National Wildlife Refuge 標示保護區地理位置與範圍；適用飛航要求另查 FAA 圖例及現行資料。", "Sutter National Wildlife Refuge。", "其他標示", null, null],
['fix','Named fix / waypoint','具名定位點','ROZZY','航圖上的具名定位點可用作航路或導航參考。與 VFR checkpoint 的旗幟不同，是否為特定航路或程序的定位點，需依相鄰的航路、符號及相關出版物判讀。','ROZZY、CORLY、FOLLY。','無線電導航',null,null],
["airportdata", "Airport data line", "機場資料列", "98 *L 113 122.95", "依序辨讀機場標高（ft MSL）、燈光、最長跑道長度（百 ft）與公布的諮詢頻率（MHz）；各機場欄位可能省略。", "98 *L 113 122.95：98 ft MSL、燈光限制、約 11,300 ft、122.95 MHz。", "機場資料", null, "AB 4C p3–4"],
["caution", "Chart caution", "航圖警告文字", "CAUTION", "圖上 CAUTION 或 USE CAUTION 方框表示特殊活動、地形、交通或其他注意事項；完整文字須逐字閱讀。", "San Pablo Bay 的密集訓練及下降噴射客機提示。", "其他標示", null, null],
["magdist", "Magnetic disturbance", "局部磁場干擾", "2°", "Magnetic disturbance 說明局部磁場可能造成磁羅盤指示異常；這不是一般區域磁差 Variation。", "Ground level 2°：地面可能有達 2° 的磁場干擾。", "其他標示", null, "Kevin AB 01b"],
["wilderness", "Wilderness / protected landscape", "荒野或自然保護地區", "WILDERNESS", "航圖標出自然保護地區、國家海岸等地理參考；空域及飛航要求需另查適用規定。", "Bucks Lake Wilderness Area。", "其他標示", null, null],
["rco", "Remote Communications Outlet", "遠端通訊台", "RCO", "RCO 讓飛機透過遠端無線電設備聯絡 Flight Service；圖中相關 FSS 名稱和頻率須一同閱讀。", "MOUNTAIN VIEW RCO / OAKLAND。", "機場通訊", null, null],
["fssfreq", "Flight Service frequency", "飛航服務頻率", "122.1R", "通訊框周圍的頻率提供 Flight Service 通訊資料；R 表示地面台接收該頻率。實際通訊方式依圖例和 Chart Supplement。", "122.1R 表示地面設備接收 122.1 MHz。", "機場通訊", null, null],
["navaidbox", "Radio navigation facility information", "導航設施資料框", "112.1 Ch 58 SGD", "導航台資料框展示台站名稱、VHF 頻率、DME/TACAN 頻道及識別碼；台站型式另依實際符號和印出的類型判讀。", "112.1 Ch 58 SGD：112.1 MHz、Ch 58、SGD。", "無線電導航", null, "7 Radio Nav"],
["jumpfreq", "Parachute activity frequency", "跳傘活動頻率", "127.8", "跳傘符號附近可能印有相關通訊頻率。勿將它與機場資料列的 CTAF 或 UNICOM 混為一談；查正式資料確認用途。", "圖上降落傘符號旁的 127.8。", "其他標示", null, null],
["airwaydistance", "Airway segment mileage", "航段距離", "41", "航路上的方框距離數字以海里 NM 表示，須搭配航路與相鄰定位點判讀，不是高度或頻率。", "方框 41 表示該航段圖示距離 41 NM。", "無線電導航", null, "AB 4C"],
["soft","Other than hard-surfaced runways","非硬面跑道","○","空心圓表示非硬面跑道，例如草地或碎石。","確認跑道表面與性能限制。","機場",null,null],
["hardshort","Hard-surfaced runways 1500 ft. to 8069 ft. in length","硬面跑道 1,500 至 8,069 ft","●","實心圓內的白線表示跑道配置。","不可由圖示量測跑道長度。","機場",null,null],
["hardlong","Hard-surfaced runways greater than 8069 ft. or some multiple runways less than 8069 ft.","長硬面跑道或部分多跑道機場","▰","以跑道輪廓表示配置。","查 Chart Supplement 確認可用長度。","機場",null,null],
["airportnavaid","Open dot within hard-surfaced runway configuration","跑道圖案內空心點","⊙","表示 VOR、VOR-DME、DME 或 VORTAC 的大致位置。","不代表跑道交叉點。","機場",null,null],
["military","Military – Other than hard-surfaced","軍用非硬面跑道","◎","雙圓符號；軍用機場以 AFB、NAS、AAF 等縮寫辨識。","不代表民航可使用。","機場",null,null],
["unverified","Unverified","未經核實機場","Ⓤ","機場資料未核實。","不可假設跑道可用。","機場",null,null],
["objectionable","OBJECTIONABLE – Airport may adversely affect airspace use.","可能不利空域使用的機場","OBJECTIONABLE","表示機場可能對空域使用造成不利影響。","另查正式資料。","機場",null,null],
["far93","Box indicates FAR 93 Special Air Traffic Rules & Airport Traffic Patterns.","特殊航空交通規則","▣","機場名稱外框表示適用 FAR 93 特殊交通規則或航線。","查適用條文。","機場資料",null,null],
["afis","Automatic Flight Information Service (AK)","自動飛航資訊服務（阿拉斯加）","AFIS","提供飛航資訊的自動服務。","135.2 為照片中的示例頻率。","機場通訊",null,null],
["vfradvisory","VFR Advisory Service","目視飛航諮詢服務","VFR Advsy","無全天 ATIS 且頻率不同於主要 CT 頻率時可標示。","125.0 為示例頻率。","機場通訊",null,null],
["wxcam","Weather Camera (AK)","氣象攝影機（阿拉斯加）","WX CAM","表示氣象攝影機設施。","影像不能取代正式氣象評估。","機場資料",null,null],
["efloor","Differentiates floors of Class E Airspace greater than 700 ft. above surface.","區分不同 Class E 底部高度","2400 MSL / 4500 MSL","階梯狀界線兩側可有不同 Class E floor，依標示的 MSL 高度判讀。","不要將 MSL 誤讀成 AGL。","空域",null,null],
["edefault","Class E Airspace exists at 1200 ft AGL unless otherwise designated.","Class E 預設底部","1200 AGL","依此圖例，未另行指定時 Class E 通常從 1,200 ft AGL 開始。","須核對現行航圖與例外。","空域",null,null],
["adiz","Air Defense Identification Zone","防空識別區","ADIZ","涉及飛航識別與通報要求的區域。","查適用規定。","特殊空域",null,null],
["nsa","National Security Area","國家安全區","NSA","為地面設施安全而設的區域，可能有自願避讓或臨時強制限制。","查現行限制。","特殊空域",null,null],
["trsa","Terminal Radar Service Area","終端雷達服務區","TRSA","提供雷達服務的指定區域，不是獨立的空域分類。","確認底層空域及通訊要求。","空域",null,null],
["fssheavy","Heavy line box indicates Flight Service Station (FSS).","粗框飛航服務站","▣","粗框識別 FSS；照片列出部分常用頻率可能不印在框上。","歷史頻率不可直接用於現行飛行。","機場通訊",null,null],
["fssthin","Frequencies above thin line box are remoted to NAVAID site.","細框遠端通訊","□","細框上方頻率表示遠端設於導航台位置的通訊設備。","受高度及地形影響。","機場通訊",null,null],
["fssunderline","Underline indicates no voice on frequency.","底線表示無語音","＿","該頻率不提供語音。","不要將其當作語音通訊頻率。","機場通訊",null,null],
["fssshutdown","Crosshatch indicates Shutdown status.","斜線表示停用","▨","交叉斜線表示設施停用狀態。","查現行資料。","機場通訊",null,null],
["fssstar","Operates less than continuous or On-Request.","非連續運作或依請求","★","通訊框星號表示非連續服務或依請求運作。","不同於機場旋轉燈標。","機場通訊",null,null],
["tweb","TWEB","航路氣象廣播","Ⓣ","Transcribed Weather Broadcast，歷史航圖的氣象廣播符號。","不要假設目前仍提供。","機場通訊",null,null],
["ndbdme","NDB-DME","無方向信標與測距設備","◉","NDB 與 DME 組合設施，分別提供方位參考及斜距。","須有相應機載設備。","無線電導航",null,null],
["obhigh","1000 ft and higher AGL","高障礙物","▲","表示高度達 1,000 ft AGL 或以上的障礙物。","括號高度為 AGL。","地形與障礙物",null,null],
["oblow","Above 200 ft & below 1000 ft AGL (above 299 ft AGL in urban area)","較低障礙物","△","照片所列較低障礙物標示門檻，都市區另有條件。","未標示不代表沒有障礙物。","地形與障礙物",null,null],
["oblight","Obstruction with high-intensity lights; may operate part-time","高強度警示燈障礙物","✳","障礙物帶高強度燈，可能非全天運作。","不可依賴燈光確認障礙物。","地形與障礙物",null,null],
["guywire","Guy wires may extend outward from structures.","拉索可能向外延伸","NOTICE","塔架支撐拉索可能超出塔身範圍。","避障須考慮水平距離。","地形與障礙物",null,null],
["aerobatic","Aerobatic Practice Area","特技飛行練習區","A","表示特技飛行活動區。","查活動時間及範圍。","其他標示",null,null],
["hangglider","Hang Glider Activity","懸掛式滑翔翼活動","H","提示可能有懸掛式滑翔翼活動。","與圓圈 H 直升機場不同。","其他標示",null,null],
["ua","Unmanned Aircraft Activity","無人機活動","UA","表示無人航空器活動區。","查活動資訊及限制。","其他標示",null,null],
["ultraactivity","Ultralight Activity","超輕型航空器活動","U","表示超輕型航空活動。","不同於圓圈 F 飛行場。","其他標示",null,null],
["stadium","STADIUM – Intermittent TFR site","體育場間歇性 TFR","◆","照片標示可能有 3 NM、至含 3,000 ft AGL 的間歇性限制。","實際是否生效須查現行 TFR。","其他標示",null,null],
["launch","Space Launch Activity Area","太空發射活動區","▲","表示太空發射活動相關區域。","查現行限制及公告。","其他標示",null,null],
["marinelight","Marine Light","海上航標燈","•","可作目視地標的海事燈光。","不是機場燈標。","其他標示",null,null],
["powerline","Power Transmission Line","輸電線","━","表示輸電線路。","低空飛行須注意線纜及塔架。","地形與障礙物",null,null],
["cable","Aerial Cable","架空纜線","▪–▪","表示架空纜線。","不可假設航圖已收錄所有線纜。","地形與障礙物",null,null],
["lookout","Lookout Tower","瞭望塔","⊙","照片例示 618 為塔基標高。","不是塔頂標高。","地形與障礙物",null,null],
["pass","Mountain Pass","山口","⌢","山口符號及標高不代表建議航線、飛行方向或安全越障高度。","山口附近可能存在危險飛行條件。","地形與障礙物",null,null]
];

return raw.filter(r=>abReviewIds().includes(r[0])).map(r=>[r[0],{subject:'AB',deck:r[6],prompt:r[1],translation:r[2],answers:[r[4]],note:r[5],source:[r[7]?'FAA Legend p. '+r[7]:'',r[8]].filter(Boolean).join(' · ')}]);}
function courseReviewPage(){app.innerHTML='<div class="eyebrow">COURSE REVIEW</div><h1>課程複習</h1><p class="muted">只顯示自行加入的不熟題目，直接在此查看答案與解析。</p>';if(typeof document.createElement!=='function'||typeof app.prepend!=='function')return;
 const selected=location.hash.split('/')[1];const subjects=['MET','POF','INS','AB'];if(!subjects.includes(selected)){let saved={},ins={};try{saved=JSON.parse(localStorage.getItem('flight-subject-review-v1')||'{}');ins=JSON.parse(localStorage.getItem('flight-ins-review-v1')||'{}');}catch{}for(const subject of subjects){const card=document.createElement('section');card.className='panel course-nav-card';const title=document.createElement('h2');title.textContent=subject+' '+({MET:'航空氣象',POF:'航空原理',INS:'航空儀表',AB:'航圖學習'}[subject]);const count=document.createElement('p');count.className='muted';count.textContent=(subject==='AB'?abReviewIds().length:subject==='INS'?Object.keys(ins).length:Object.values(saved).filter(q=>q.subject===subject).length)+' 題待複習';const link=document.createElement('a');link.className='button';link.href='#courseReview/'+subject;link.textContent='開始複習';card.append(title,count,link);app.append(card);}return;}const back=document.createElement('a');back.href='#courseReview';back.className='button secondary';back.textContent='返回科目列表';app.append(back);
 if(selected!=='INS'){
 const personal=document.createElement('section');personal.className='panel';app.append(personal);
 function drawPersonal(){personal.replaceChildren();let items={};try{items=JSON.parse(localStorage.getItem('flight-subject-review-v1')||'{}');}catch{}for(const subject of [selected]){const entries=subject==='AB'?abReviewItems():Object.entries(items).filter(([,q])=>q.subject===subject);const h=document.createElement('h2');h.textContent=subject+' · 課程複習（'+entries.length+' 題）';personal.append(h);const groups=[...new Set(entries.map(([,q])=>q.deck))];for(const deck of groups){const heading=document.createElement('h3');heading.textContent=deck;personal.append(heading);for(const [id,q] of entries.filter(([,q])=>q.deck===deck).sort((a,b)=>Number(a[1].page)-Number(b[1].page))){const card=document.createElement('article');card.className='panel';const title=document.createElement('strong');title.textContent=q.prompt;const zh=document.createElement('p');zh.textContent=q.translation||'';const answer=document.createElement('div');answer.hidden=true;for(const line of [(q.answers||[]).join(' / '),q.note,q.source]){const p=document.createElement('p');p.textContent=line||'';answer.append(p);}for(const symbol of q.symbols||[]){if(symbol.src?.startsWith('data:image/svg+xml;charset=utf-8,')){const img=document.createElement('img');img.src=symbol.src;img.width=100;img.alt=symbol.label||'';answer.append(img);}}const reveal=document.createElement('button');reveal.className='button secondary';reveal.textContent='顯示答案';reveal.onclick=()=>{answer.hidden=!answer.hidden;reveal.textContent=answer.hidden?'顯示答案':'收合答案';};const remove=document.createElement('button');remove.className='button secondary';remove.textContent='移出複習';remove.onclick=()=>{delete items[id];try{if(subject==='AB')localStorage.setItem('flightdeck.gn.sectional.legend.review.v1',JSON.stringify(abReviewIds().filter(x=>x!==id)));else localStorage.setItem('flight-subject-review-v1',JSON.stringify(items));drawPersonal();}catch{}};const header=document.createElement('div');header.style.cssText='display:flex;align-items:center;gap:8px;';const wording=document.createElement('div');wording.style.cssText='flex:1;min-width:0;overflow-wrap:anywhere;';zh.style.margin='4px 0 0';wording.append(title,zh);const actions=document.createElement('div');actions.style.cssText='display:flex;flex-shrink:0;gap:4px;align-items:center;';for(const b of [remove,reveal])b.style.cssText='margin:0;min-height:44px;padding:6px 8px;';actions.append(remove,reveal);header.append(wording,actions);card.append(header,answer);personal.append(card);}}}}drawPersonal();return;}

 const insReviewHost=document.createElement('div');app.append(insReviewHost);const version=renderVersion;import('./ins-learning.js?v=6').then(m=>{if(version===renderVersion&&insReviewHost.isConnected)m.renderInsReview(insReviewHost);}).catch(()=>{if(insReviewHost.isConnected)insReviewHost.textContent='INS 複習列表載入失敗。';});
}
function reviewPage(){
 const missing=Object.keys(caaLazyExams).filter(license=>hasCaaHistory(license)&&needsCaaExam(license));if(missing.length){loadCaaView(missing,reviewPage);return;}
 const docs=Object.keys(caaDocById).map(code=>{const st=caaDocState(code);return{code,st};});
 const n=docs.reduce((x,d)=>x+d.st.wrong.length,0);
 const cards=docs.map(({code,st})=>{const zh=st.wrong.filter(id=>caaStore.resolveQuestion(caaDoc(code),id)?.lang==='zh').length,en=st.wrong.filter(id=>caaStore.resolveQuestion(caaDoc(code),id)?.lang==='en').length;return `<article class="exam-card"><span class="tag">CAA · ${caaDoc(code).license||'PPL'} ${caaDoc(code).subject}</span><h2>${caaDoc(code).subjectName}</h2><p>${st.wrong.length} 題待複習（中文 ${zh} · 英文 ${en}）</p><button class="button" data-action="caa-review-all" data-caa-code="${code}" ${st.wrong.length?'':'disabled'}>複習錯題（${st.wrong.length}）→</button><p><a href="${caaUI.subjectBase(code)}">返回 ${caaDoc(code).subject} 科目進度 →</a></p></article>`;}).join('');
 app.innerHTML=heading('把需要複習的，整理在一起。','官方題庫與自編練習分開記錄，從錯題回到觀念。')+`<section class="exam-grid">${cards}<article class="exam-card"><span class="tag">基礎示範題</span><h2>自編練習錯題</h2><p>${saved.wrong.length} 題待複習</p><a class="button secondary" href="#mistakes">查看自編錯題 →</a></article><article class="exam-card"><span class="tag">教材學習</span><h2>回到章節與筆記</h2><p>閱讀紀錄與筆記保存在原章節，可從教材目錄返回。</p><a class="button secondary" href="#documents">開啟教材目錄 →</a></article></section>`;
 if(typeof document.createElement!=='function'||typeof app.prepend!=='function')return;

}
function drawCaa(){const d=caaDoc(caaActiveCode);const items=caaPool(caaActiveCode,caaSubject,caaLang,caaQuery);const seen=new Map();caaState.attempts.forEach(a=>seen.set(a.id,a.correct));$('#caa-results').innerHTML=items.length?`<p class="muted">共 ${items.length} 題</p><div class="question-list">${items.map(q=>{const id=caaStore.questionId(caaActiveCode,q),done=seen.has(id),right=seen.get(id);return `<article class="question-card"><div><span class="tag">${d.subject} · ${q.subject}</span><span class="tag">${q.difficulty} · ${q.lang==='zh'?'中文':'英文'}</span><h3>${esc(q.stem)}</h3>${questionOriginHTML(caaItem(q,caaActiveCode))}${q.scorable===false?`<p class="storage-warning">待核對 · ${esc(q.sourceNote)}</p>`:""}<p class="muted">${q.phak?'<a href="#chapter/'+q.phak+'">PHAK 對應 ↗</a>':''}${done?` · ${right?'✓ 已答對':'✗ 待複習'}`:''}</p></div><button class="button secondary" data-caa-question="${id}" ${q.scorable===false?"disabled":""}>${q.scorable===false?"待核對，不計分":"練習 →"}</button></article>`;}).join('')}</div>`:`<div class="empty"><div class="symbol">⌕</div><h2>沒有符合的題目</h2><p class="muted">請更換主題或關鍵字。</p></div>`;}
function sourcePage(){app.innerHTML=heading('好的學習，從可靠的來源開始。','查閱官方入口，並核對文件版本與適用範圍。')+`<div class="callout">示範題整理日期：2026-09-06。入口網頁查核不代表所有條文均完成專業審校；未標示日期的文件不推定生效日。各地規範不可互相替代。</div>`+Object.values(sources).map(s=>`<article class="source-card"><h3>${s.title}</h3><p class="muted">${s.section}<br>版本／生效資訊：${s.version}</p><a href="${s.url}" target="_blank" rel="noopener noreferrer">開啟官方參考資料 ↗</a></article>`).join('');}
let renderVersion=0;
const da40Chrome = [...document.querySelectorAll('[data-da40-en]')].map(element => ({
  element, text: element.textContent, label: element.getAttribute('aria-label')
}));
const defaultPageTitle = document.title;
let da40EnglishActive = false;
const sidebarToggle = $('#sidebar-toggle');
const sidebarPreference = 'flightdeck.sidebar.collapsed';
function updateSidebarLabel() {
  if (!sidebarToggle?.getAttribute) return;
  const expanded = sidebarToggle.getAttribute('aria-expanded') === 'true';
  const label = da40EnglishActive
    ? (expanded ? 'Collapse sidebar' : 'Expand sidebar')
    : (expanded ? '收合側邊欄' : '展開側邊欄');
  sidebarToggle.setAttribute('aria-label', label);
  sidebarToggle.title = label;
}
if (sidebarToggle?.getAttribute) {
  const setCollapsed = collapsed => {
    document.documentElement.classList.toggle('sidebar-collapsed', collapsed);
    sidebarToggle.setAttribute('aria-expanded', String(!collapsed));
    updateSidebarLabel();
  };
  try { setCollapsed(localStorage.getItem(sidebarPreference) === 'true'); } catch {}
  sidebarToggle.addEventListener('click', () => {
    const collapsed = sidebarToggle.getAttribute('aria-expanded') === 'true';
    setCollapsed(collapsed);
    try { localStorage.setItem(sidebarPreference, String(collapsed)); } catch {}
  });
}
function setDA40Language(english) {
  if (da40EnglishActive === english) return;
  da40EnglishActive = english;
  updateSidebarLabel();
  document.documentElement.lang = english ? 'en' : 'zh-Hant';
  document.title = english ? 'DA40 Training | Flightdeck' : defaultPageTitle;
  for (const {element, text, label} of da40Chrome) {
    element.textContent = english ? element.dataset.da40En : text;
    if (label) element.setAttribute('aria-label', english ? element.dataset.da40EnLabel : label);
  }
}
function render(){renderVersion++;const route=location.hash.slice(1)||'home';if(session&&!session.done)return;setDA40Language(route==='da40');if(route==='phak'||route==='documents'||route.startsWith('document/')||route.startsWith('chapter/'))return studyRoute(route);const view=route.startsWith('courseReview/')?'courseReview':route.startsWith('caa/')?'caa':route.startsWith('icao/')?'icao':route.startsWith('lesson/')?'learn':route;document.querySelectorAll('nav a').forEach(a=>a.classList.toggle('active',a.dataset.view===(['icao','learn'].includes(view)?'learn':['practice','exam'].includes(view)?'caa':view==='mistakes'?'review':view)));$('#page-name').textContent=titles[view]||titles.home;persist();if(route.startsWith('icao/'))lessonPage(route.slice(5));else if(route.startsWith('lesson/'))lessonPage(route.slice(7));else if(view==='icao')icaoPage();else if(view==='caa')caaPage();else if(view==='met')renderMet();else if(view==='pof'){const version=renderVersion;import('./pof.js?v=12').then(m=>{if(version===renderVersion)m.renderPof(app,()=>version===renderVersion);}).catch(()=>{if(version===renderVersion)app.textContent='POF 題庫載入失敗，請重試。';});}else if(view==='ins'){const version=renderVersion;import('./ins-learning.js?v=6').then(m=>{if(version===renderVersion)m.renderInsLearning(app,()=>version===renderVersion);}).catch(()=>{if(version===renderVersion)app.textContent='INS Trainer 載入失敗，請重試。';});}else if(view==='flashcards')renderFlashcards(app);else if(view==='courseReview')courseReviewPage();else if(view==='review')reviewPage();else if(view==='learn')learningPage();else if(view==='da40')renderDA40Training(app);else if(view==='practice')list();else if(view==='mistakes')list(true);else if(view==='exam')examPage();else if(view==='sources')sourcePage();else home();if(!storageOK)app.insertAdjacentHTML('afterbegin',view==='da40'?'<p class="storage-warning">This browser could not save your progress. You can still use the exercises during this visit.</p>':'<p class="storage-warning">瀏覽器無法儲存紀錄；本次練習仍可使用，但關閉頁面後可能遺失。</p>');}
function studyRoute(route){const version=renderVersion;if(study)return dispatchStudy(route);app.innerHTML='<section class="panel"><p class="muted">載入學習資料…</p></section>';return ensureStudy().then(()=>{if(version===renderVersion)return dispatchStudy(route);}).catch(()=>{if(version!==renderVersion)return;app.innerHTML='<div class="empty"><div class="symbol">⚠</div><h2>無法載入學習資料</h2><p class="muted">請重新整理頁面再試一次。</p></div>';});}
function dispatchStudy(route){restoreStudyState();persist();const routeDoc=route.startsWith('document/')?study.docs.find(d=>d.id===route.slice(9)):route.startsWith('chapter/')?findChapter(route.slice(8))?.d:null;const view=routeDoc?(routeDoc.authority==='FAA'?'phak':'icao'):route;document.querySelectorAll('nav a').forEach(a=>a.classList.toggle('active',a.dataset.view==='learn'));$('#page-name').textContent=titles[view]||titles.home;if(route==='phak')documentPage('phak25c');else if(route==='documents')documentLibrary();else if(route.startsWith('document/'))documentPage(route.slice(9));else if(route.startsWith('chapter/'))chapterPage(route.slice(8));if(!storageOK)app.insertAdjacentHTML('afterbegin','<p class="storage-warning">瀏覽器無法儲存紀錄；本次練習仍可使用，但關閉頁面後可能遺失。</p>');}
function shuffle(items){const a=[...items];for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;}
function start(items,mode='practice'){if(!items.length)return;session={items:mode==='exam'?shuffle(items).slice(0,5):items,mode,index:0,answers:{},committed:new Set(),done:false,deadline:Date.now()+300000};clearInterval(clock);if(mode==='exam')clock=setInterval(()=>{if(Date.now()>=session.deadline)finish();else if($('#timer'))$('#timer').textContent=time();},500);quiz();window.scrollTo(0,0);}
function time(){const sec=Math.max(0,Math.ceil((session.deadline-Date.now())/1000));return `${Math.floor(sec/60)}:${String(sec%60).padStart(2,'0')}`;}
function record(q,answer){if(q.track==='CAA'){caaRecord(q,answer);return;}saved.attempts.push({id:q.id,correct:answer===q.answer,date:new Date().toISOString()});saved.wrong=saved.wrong.filter(id=>id!==q.id);if(answer!==q.answer)saved.wrong.push(q.id);persist();}
function navigationQuestions(){
 const s=session,current=s.items[s.index];if(s.mode==='exam')return s.items;
 if(current.track==='CAA')return caaDoc(current.code).questions.filter(q=>q.subject===current.subject&&q.lang===current.lang).map(q=>caaItem(q,current.code));
 return questions.filter(q=>q.subject===current.subject&&q.track===current.track);
}
function questionNavigationHTML(){
 const s=session,current=s.items[s.index],items=navigationQuestions();
 const answered=s.mode==='exam'?new Set(Object.keys(s.answers)):new Set([...(current.track==='CAA'?caaState.attempts:saved.attempts).map(a=>String(a.id)),...[...s.committed].map(String)]);
 const count=items.filter(q=>answered.has(String(q.id))).length;
 return `<aside class="question-navigation" aria-label="題號導覽"><div class="question-navigation-heading"><span class="eyebrow">QUESTION MAP</span><h2>${s.mode==='exam'?'本次測驗':esc(current.subject)}</h2><p>${current.track==='CAA'?(current.lang==='zh'?'中文':'英文')+' · ':''}${items.length} 題 · 已作答 ${count} 題</p></div><div class="question-number-grid">${items.map((q,i)=>{const active=q.id===current.id,done=answered.has(String(q.id)),number=q.track==='CAA'?(q.pdfQuestion||q.seq):s.mode==='exam'?i+1:q.id;const label=`${q.track==='CAA'?(current.subjectCode||current.code)+' PDF 第 '+(q.pdfQuestion||q.seq)+' 題，官方題號 '+q.orig:'自編題號 '+q.id}${done?'，已作答':'，尚未作答'}${active?'，目前題目':''}`;return `<button type="button" class="question-number ${done?'answered':''} ${active?'current':''}" data-quiz-jump="${esc(q.id)}" ${active?'aria-current="step"':''} aria-label="${esc(label)}" title="${esc(label)}">${esc(number)}${done?'<span class="question-number-check" aria-hidden="true">✓</span>':''}</button>`;}).join('')}</div><div class="question-navigation-legend"><span><i class="legend-current"></i>目前題目</span><span><i class="legend-answered"></i>已作答</span></div><p class="muted question-navigation-note">${s.mode==='exam'?'選取答案後即標亮，交卷前可修改。':(current.track==='CAA'?'題號依官方 PDF 題序顯示。':'依本站自編題號顯示。')+'確認答案後會標亮，並保留過往作答標記。點選其他題號可加入本次練習。'}</p></aside>`;
}
function quizToolbarHTML(){
 const s=session,current=s.items[s.index],official=current.track==='CAA';
 const history=official?caaState.attempts:saved.attempts;
 const hasAnswers=navigationQuestions().some(q=>history.some(a=>String(a.id)===String(q.id))||s.committed.has(q.id)||Object.hasOwn(s.answers,q.id));
 const destinations=official?[[caaUI.subjectBase(current.code).slice(1),'回到 '+(current.subjectCode||current.code)+' 科目首頁'],['caa/'+(current.license||'PPL'),'回到 '+(current.license||'PPL')+' 科目列表'],['caa','回到考試準備'],['home','回到學習總覽']]:[['practice','回到自編題庫'],['learn','回到教材學習'],['review','回到我的複習'],['home','回到學習總覽']];
 return `<div class="quiz-toolbar"><details class="practice-leave"><summary>← 離開／返回</summary><div class="practice-leave-menu"><p>${s.mode==='exam'?'離開時會先交卷並保存本次結果。':'已確認的答案會保留，未確認的選項不計入紀錄。'}</p>${destinations.map(([route,label])=>`<button type="button" data-leave-to="${route}">${label}</button>`).join('')}<button type="button" data-action="exit">${s.mode==='exam'?'交卷並看本次結果':'查看本次練習結果'}</button></div></details>${s.mode==='practice'?`<button type="button" class="button secondary quiz-clear-button" data-action="clear-topic" ${hasAnswers?'':'disabled'}>清除已作答</button>`:''}${official?caaUI.officialFileLink(current.code):''}</div>`;
}
function topicResetNoticeHTML(){
 const s=session,current=s.items[s.index];if(s.mode!=='practice')return'';
 return `${s.clearTopicPending?`<div class="topic-reset-confirm" role="group" aria-label="確認清除作答紀錄"><p>清除「${esc(current.subject)}」${current.track==='CAA'?(current.lang==='zh'?'中文':'英文'):''}的作答與錯題紀錄，重新開始練習。其他主題、語言與教材筆記會保留。</p><button type="button" class="button" data-action="confirm-clear-topic">確認清除</button><button type="button" class="text-button" data-action="cancel-clear-topic">取消</button></div>`:''}${s.topicResetDone?'<p class="topic-reset-status" role="status">已清除本主題作答紀錄。</p>':''}${s.topicResetError?'<p class="topic-reset-status" role="alert">儲存失敗，無法清除。原紀錄已保留，請再試一次。</p>':''}`;
}
function leavePractice(view){
 if(!session)return;
 const cur=session.items[session.index];
 const allowed=cur.track==='CAA'?[caaUI.subjectBase(cur.code).slice(1),'caa/'+(cur.license||'PPL'),'caa','home']:['practice','learn','review','home'];
 if(!allowed.includes(view))return;
 if(session.mode==='exam'&&!session.done)finish();
 go(view);
}
function clearTopicAnswers(){
 if(!session||session.done||session.mode!=='practice'||!session.clearTopicPending)return;
 const items=navigationQuestions(),ids=new Set(items.map(q=>String(q.id))),cur=session.items[session.index],official=cur.track==='CAA';
 const current=official?caaState:saved,next={...current,attempts:current.attempts.filter(a=>!ids.has(String(a.id))),wrong:current.wrong.filter(id=>!ids.has(String(id)))};
 try{if(official){if(!caaStore.saveState(caaDoc(cur.code),localStorage,next))throw new Error('Storage failed');}else localStorage.setItem('flightdeck.v1',JSON.stringify(next));}
 catch{session.clearTopicPending=false;session.topicResetError=true;session.topicResetDone=false;quiz();return;}
 if(official)caaState=next;else saved=next;
 for(const q of items){delete session.answers[q.id];session.committed.delete(q.id);}
 session.clearTopicPending=false;session.topicResetDone=true;session.topicResetError=false;updateReviewBadge();quiz();
}
function jumpQuestion(id){
 if(!session||session.done)return;
 const item=navigationQuestions().find(q=>String(q.id)===String(id));if(!item)return;
 let index=session.items.findIndex(q=>q.id===item.id);
 if(index<0){session.items.push(item);caaActiveCode=item.code;index=session.items.length-1;}
 session.index=index;session.clearTopicPending=false;session.topicResetDone=false;session.topicResetError=false;quiz();$('.quiz')?.scrollIntoView?.({block:'start'});
}
function quiz(){const s=session,q=s.items[s.index],committed=s.committed.has(q.id),selected=s.answers[q.id];app.innerHTML=`${q.track==='CAA'?caaNotice():''}<div class="quiz-layout"><section class="quiz"><div class="quiz-top">${quizToolbarHTML()}<span class="muted">${s.mode==='exam'?'<span id="timer" class="timer">'+time()+'</span> 剩餘 · ':''}${s.index+1} / ${s.items.length}</span></div>${topicResetNoticeHTML()}<div class="progress"><div style="width:${(s.index+1)/s.items.length*100}%"></div></div><article class="panel"><span class="tag">${q.track==='ICAO'?'共通基礎':q.track}</span><span class="tag">${q.subject}</span><span class="tag">${q.kind}</span><h2>${esc(q.title)}</h2>${questionOriginHTML(q)}${questionFiguresHTML(q)}<div class="options">${q.options.map((o,i)=>`<button class="option ${selected===i?'selected':''} ${committed&&i===q.answer?'correct':''} ${committed&&selected===i&&i!==q.answer?'wrong':''}" data-answer="${i}" ${committed?'disabled':''} aria-pressed="${selected===i}"><b>${String.fromCharCode(65+i)}</b>${esc(o)}</button>`).join('')}</div>${committed?`<div class="explanation" role="status"><b>${selected===q.answer?'✓ 答對了':'再理解一次'} · 正確答案 ${String.fromCharCode(65+q.answer)}</b>${q.track==='CAA'?`<p class="muted">官方題目範例僅提供答案標示，無官方解析；本站不推定答案唯一性，建議回查官方原文與對應知識主題。</p>${q.phak?`<p>相關知識主題：<a href="#chapter/${q.phak}">PHAK 對應章節 ↗</a></p>`:''}`:`<p>${q.explanation}</p>`}${sourceHTML(q)}</div>`:''}<div class="quiz-actions"><button class="button secondary" data-action="previous" ${s.index===0?'disabled':''}>← 上一題</button>${s.mode==='practice'&&!committed?`<button class="button" data-action="check" ${selected===undefined?'disabled':''}>確認答案 →</button>`:`<button class="button" data-action="next">${s.index===s.items.length-1?(s.mode==='exam'?'交卷並看結果':'查看練習結果'):'下一題 →'}</button>`}</div></article></section>${questionNavigationHTML()}</div>`;}
function finish(){clearInterval(clock);const s=session;if(!s||s.done)return;s.done=true;if(s.mode==='exam')s.items.forEach(q=>record(q,s.answers[q.id]));const items=s.mode==='exam'?s.items:s.items.filter(q=>s.committed.has(q.id));const correct=score(items,s.answers);const first=s.items[0];app.innerHTML=`${first?.track==='CAA'?caaNotice():''}<section class="quiz"><div class="empty"><div class="eyebrow">SESSION COMPLETE</div><h1>每次練習，都是向前一步。</h1><div class="result-number">${correct}<small> / ${items.length}</small></div><p class="muted">${items.length?'正確率 '+Math.round(correct/items.length*100)+'% · 錯題已加入複習清單':'尚未提交答案，本次沒有新增紀錄'}<br>這是示範練習結果，不代表證照考試資格或能力認證。</p><button class="button" data-action="${first?.track==='CAA'?'caa-return':'home'}" ${first?.track==='CAA'?`data-caa-code="${first.code}"`:''}>${first?.track==='CAA'?'回到 '+(first.subjectCode||first.code)+' 科目':'回到學習總覽'} →</button> <button class="button secondary" data-action="mistakes">查看錯題本</button></div>${items.length?'<div class="section-heading"><h2>逐題回顧</h2></div><div class="panel">'+items.map(q=>`<div class="review-row"><span class="tag">${s.answers[q.id]===q.answer?'✓ 正確':'需複習'}</span><h3>${esc(q.title)}</h3>${questionOriginHTML(q)}${questionFiguresHTML(q)}<p>你的答案：${esc(q.options[s.answers[q.id]]??'未作答')}<br>正確答案：${esc(q.options[q.answer])}</p><details><summary>${q.track==='CAA'?'官方答案與來源':'閱讀解析與来源'}</summary>${q.track==='CAA'?`<p class="muted">官方範例僅標示答案，無官方解析。正確答案：${esc(q.options[q.answer])}</p>`:`<p>${q.explanation}</p>`}${sourceHTML(q)}</details></div>`).join('')+'</div>':''}</section>`;window.scrollTo(0,0);}
function go(view){clearInterval(clock);session=null;if(location.hash==='#'+view)render();else location.hash='#'+view;}
document.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;if(b.dataset.leaveTo){leavePractice(b.dataset.leaveTo);return;}if(b.dataset.quizJump!==undefined){jumpQuestion(b.dataset.quizJump);return;}if(b.dataset.icaoLesson){go('icao/'+b.dataset.icaoLesson);return;}if(b.dataset.lesson){go('lesson/'+b.dataset.lesson);return;}if(b.dataset.read){saved.read=saved.read.includes(b.dataset.read)?saved.read.filter(id=>id!==b.dataset.read):[...saved.read,b.dataset.read];persist();lessonPage(b.dataset.read);return;}if(b.dataset.lessonQuiz){const l=lessons.find(l=>l.id===b.dataset.lessonQuiz);start(questions.filter(q=>l.questionIds.includes(q.id)));return;}if(b.dataset.section){document.getElementById(b.dataset.section)?.scrollIntoView({behavior:'smooth'});return;}if(b.dataset.track){saved.track=b.dataset.track;subject='all';persist();home();return;}if(b.dataset.subject){subject=b.dataset.subject;query='';start(pool(saved.track,subject,includeCommon));return;}if(b.dataset.question){start([questions.find(q=>q.id===b.dataset.question)]);return;}if(b.dataset.caaTopic){caaBatch(b.dataset.caaTopic);return;}if(b.dataset.caaQuestion){const parts2=String(b.dataset.caaQuestion).split(':');const q=caaDoc(parts2[0])&&caaStore.resolveQuestion(caaDoc(parts2[0]),b.dataset.caaQuestion);if(q){caaRestore(parts2[0]);start([caaItem(q,parts2[0])]);}return;}if(b.dataset.answer!==undefined){const q=session.items[session.index];if(!session.committed.has(q.id)){session.answers[q.id]=Number(b.dataset.answer);quiz();}return;}switch(b.dataset.action){case 'clear-topic':if(session&&!session.done&&session.mode==='practice'){session.clearTopicPending=true;session.topicResetError=false;session.topicResetDone=false;quiz();$('.quiz')?.scrollIntoView?.({block:'start'});}break;case 'cancel-clear-topic':if(session){session.clearTopicPending=false;quiz();}break;case 'confirm-clear-topic':clearTopicAnswers();break;case 'icao':go('icao');break;case 'learn':go('learn');break;case 'start':start(pool(saved.track,'all',includeCommon));break;case 'filtered':start(pool(saved.track,subject,includeCommon).filter(q=>(q.title+q.term).toLowerCase().includes(query.toLowerCase())));break;case 'review':start(questions.filter(q=>saved.wrong.includes(q.id)));break;case 'caa-wrong':caaBatch('all',true);break;case 'caa-continue':caaBatch();break;case 'caa-review-all':{const code=b.dataset.caaCode||caaActiveCode;caaRestore(code);start(caaState.wrong.map(id=>caaStore.resolveQuestion(caaDoc(code),id)).filter(Boolean).slice(0,10).map(q=>caaItem(q,code)));break;}case 'caa-return':{go(caaUI.subjectBase(b.dataset.caaCode||caaActiveCode).slice(1));break;}case 'exam-page':go('exam');break;case 'begin-exam':start(pool(saved.track,subject,includeCommon),'exam');break;case 'check':{const q=session.items[session.index];if(session.answers[q.id]===undefined||session.committed.has(q.id))break;record(q,session.answers[q.id]);session.committed.add(q.id);quiz();break;}case 'previous':if(session.index>0){session.index--;session.clearTopicPending=false;session.topicResetDone=false;session.topicResetError=false;quiz();}break;case 'next':if(session.index<session.items.length-1){session.index++;session.clearTopicPending=false;session.topicResetDone=false;session.topicResetError=false;quiz();}else finish();break;case 'exit':finish();break;case 'home':go('home');break;case 'mistakes':{const f=session?.items[0];go(f?.track==='CAA'?caaUI.subjectBase(f.code).slice(1):'mistakes');break;}}});
app.addEventListener('change',e=>{if(e.target.id==='scope-filter'){includeCommon=e.target.value==='shared';render();}if(e.target.id==='track-filter'){saved.track=e.target.value;subject='all';query='';persist();render();}if(e.target.id==='subject-filter'){subject=e.target.value;render();}});
app.addEventListener('change',e=>{if(e.target.id==='caa-subject'){caaSubject=e.target.value;drawCaa();}if(e.target.id==='caa-lang'){caaLang=e.target.value;try{localStorage.setItem('flightdeck.caa.preferences.v1',JSON.stringify({lang:caaLang}));}catch{}if(location.hash.endsWith('/questions'))drawCaa();else caaPage();}});
app.addEventListener('input',e=>{if(e.target.id==='search'){query=e.target.value;drawList();}if(e.target.id==='caa-search'){caaQuery=e.target.value;drawCaa();}});
window.addEventListener('hashchange',()=>{if(session&&!session.done){if(session.mode==='exam'){finish();return;}clearInterval(clock);session=null;}render();});
window.addEventListener('beforeunload',e=>{if(session&&!session.done&&session.mode==='exam'){e.preventDefault();e.returnValue='';}});

function lessonCards(items){return items.map(l=>`<article class="lesson-card"><div><span class="tag">${l.track==='COMMON'?'共通基礎':l.track}</span><span class="tag">${l.subject}</span><span class="read-status">${saved.read.includes(l.id)?'✓ 已讀':''}</span></div><h2>${l.title}</h2><p class="muted">${l.summary}</p>${l.objectives?'<p class="lesson-features">學習目標 · 例題 · 誤解辨析 · 自我檢核</p>':''}<div class="lesson-meta"><span>${l.minutes} 分鐘 · ${l.refs.length} 個官方來源</span><button class="text-button" data-lesson="${l.id}">閱讀教材 →</button></div></article>`).join('');}
function learningPage(){app.innerHTML=heading('先理解，再練習。','閱讀完整入門文章，從概念、例題到官方出處，建立自己的知識脈絡。')+`<p><a class="button secondary" href="#icao">ICAO 知識專區 · 完整主題地圖 →</a> <a class="button secondary" href="#phak">PHAK · 17 章飛行知識 →</a> <a class="button secondary" href="#da40" lang="en">DA40 Training →</a></p><div class="reading-banner"><div><div class="eyebrow">GROUND SCHOOL / READING ROOM</div><h2>從飛行原理，到讀懂天氣電報</h2><p>已讀 ${saved.read.length} / ${lessons.length} 篇 · 閱讀進度保存在此裝置</p></div><span class="reading-symbol" aria-hidden="true">▤</span></div><div class="filters"><select id="lesson-track" aria-label="文章適用體系"><option value="all">所有體系</option><option value="COMMON">共通基礎</option>${tracks.map(t=>`<option value="${t.id}" ${saved.track===t.id?'selected':''}>${t.name}</option>`).join('')}</select><select id="lesson-subject" aria-label="文章主題"><option value="all">所有主題</option>${[...new Set(lessons.map(l=>l.subject))].map(subject=>`<option value="${subject}">${subject}</option>`).join('')}</select><input id="lesson-search" aria-label="搜尋教材" placeholder="搜尋教材、主題或英文術語…"></div><div class="learning-route"><b>建議入門順序</b><span>飛行原理 → 飛行操縱 → 儀表 → 重量與性能 → 航空氣象 → 導航與機場 → 各地制度</span><p>依主題逐步閱讀；已讀表示完成閱讀，不代表已通過能力評量。</p></div><p id="lesson-count" class="muted">共 ${lessons.length} 篇教材</p><div id="lesson-grid" class="lesson-grid">${lessonCards(lessons)}</div><p class="muted">內容為本站繁中改寫與自編例子，非官方翻譯。共通文章使用 FAA 教材說明原理；各地制度文章另標適用範圍。</p>`;filterLessons();}
function lessonPage(id){const inIcao=location.hash.startsWith('#icao/');const l=lessons.find(l=>l.id===id);if(!l){app.innerHTML='<div class="empty"><h1>找不到這篇文章</h1><button class="button" data-action="learn">返回學習教室</button></div>';return;}app.innerHTML=`<button class="text-button" data-action="${inIcao?'icao':'learn'}">← 返回${inIcao?'ICAO 知識專區':'學習教室'}</button><div class="article-layout"><aside class="article-toc"><details open><summary>本篇目錄</summary>${l.id==='metar-taiwan'?`<button class="text-button" data-section="metar-decoder">互動解碼</button>`:''}${l.id==='metar-taiwan'?'':l.sections.map((s,i)=>`<button class="text-button" data-section="section-${i}">${String(i+1).padStart(2,'0')} ${s.title}</button>`).join('')}${l.id==='metar-taiwan'?`<button class="text-button" data-section="atis-practice">ATIS 英文聽力</button>`:''}<button class="text-button" data-section="lesson-sources">官方來源與版本</button></details></aside><article class="article-body"><span class="tag">${l.track==='COMMON'?'共通基礎':l.track}</span><span class="tag">${l.subject}</span><h1>${l.title}</h1><p class="article-deck">${l.summary}</p><div class="article-byline">FLIGHTDECK 編寫 · 約 ${l.minutes} 分鐘 · 整理日期 ${l.updated ?? '2026-09-06'}</div>${l.id==='metar-taiwan'?metarDecoder():''}${l.objectives?`<section class="learning-goals"><div class="eyebrow">AFTER THIS LESSON</div><h2>這一課，你會學到</h2><ul>${l.objectives.map(g=>`<li>${g}</li>`).join('')}</ul><p class="muted">${l.prerequisite}</p></section>`:''}<div class="terms">${l.terms.map(t=>`<span>${t}</span>`).join('')}</div>${l.id==='metar-taiwan'?'<details class="metar-reading"><summary>展開 METAR 詳解與對照表</summary>':''}${l.sections.map((s,i)=>`<section id="section-${i}"><h2><small>${String(i+1).padStart(2,'0')}</small>${s.title}</h2><p>${s.text}</p><a class="inline-source" href="${l.refs[s.ref].url}" target="_blank" rel="noopener noreferrer">[${s.ref+1}] ${l.refs[s.ref].title} ↗</a></section>`).join('')}${lessonExtras(l)}${l.id==='metar-taiwan'?'</details>':''}${l.calculator?`<section class="calculator"><h2>試算看看：風改變了什麼？</h2><p class="muted">僅示範正頂風／順風。頂風填正值，順風填負值。</p><div class="calc-fields"><label>真空速（kt）<input id="tas" type="number" value="100" min="1" max="1000"></label><label>頂風（kt）<input id="wind" type="number" value="20" min="-500" max="500"></label><label>距離（NM）<input id="distance" type="number" value="60" min="0.1" max="10000"></label></div><output id="calc-result" aria-live="polite"></output></section>`:''}<section id="lesson-sources" class="article-sources"><h2>官方來源與版本</h2><p class="muted">以下列出本文參考文件。整理與查閱日期不等於法規生效日；本文不提供完整證照考綱或個人資格判定。</p>${l.refs.map((r,i)=>`<div class="source-card"><a href="${r.url}" target="_blank" rel="noopener noreferrer">[${i+1}] ${r.title} ↗</a><p class="muted">章節：${r.section}<br>版本：${r.version}<br>查閱日期：${r.checked}</p></div>`).join('')}</section><div class="lesson-end"><h2>把剛讀到的知識，留在腦海裡。</h2><div class="quiz-actions"><button class="button secondary" data-read="${l.id}" aria-pressed="${saved.read.includes(l.id)}">${saved.read.includes(l.id)?'✓ 已讀完（取消標記）':'標記為已讀'}</button>${l.questionIds.length?`<button class="button" data-lesson-quiz="${l.id}">章末練習 · ${l.questionIds.length} 題 →</button>`:'<span class="muted">本章可先完成文中的紙上練習</span>'}</div></div>${l.id==='metar-taiwan'?atisPractice():''}</article></div>`;if(l.calculator)calculate();}
function filterLessons(){const t=$('#lesson-track').value,subject=$('#lesson-subject').value,q=$('#lesson-search').value.trim().toLowerCase();const items=lessons.filter(l=>(t==='all'||l.track===t||(t!=='COMMON'&&l.track==='COMMON'))&&(subject==='all'||l.subject===subject)&&(l.title+l.summary+l.subject+l.terms.join(' ')+l.sections.map(s=>s.text).join(' ')).toLowerCase().includes(q));$('#lesson-count').textContent=`共 ${items.length} 篇教材`;$('#lesson-grid').innerHTML=items.length?lessonCards(items):'<div class="empty"><h2>沒有符合的文章</h2><p class="muted">請更換體系或搜尋關鍵字。</p></div>';}
function calculate(){const ids=['tas','wind','distance'];if(ids.some(id=>!$('#'+id).value||!$('#'+id).validity.valid)){$('#calc-result').textContent='請填入範圍內的有效數值。';return;}const gs=Number($('#tas').value)-Number($('#wind').value);$('#calc-result').textContent=gs>0?`地速 ${gs.toFixed(1)} kt · 所需時間 ${(Number($('#distance').value)/gs*60).toFixed(1)} 分鐘`:'地速需大於 0，才能計算此方向的航程時間。';}
app.addEventListener('input',e=>{if(e.target.id==='lesson-search')filterLessons();if(['tas','wind','distance'].includes(e.target.id))calculate();});
app.addEventListener('change',e=>{if(['lesson-track','lesson-subject'].includes(e.target.id))filterLessons();});

const metarGroups = [
  [
    "RCTP",
    "觀測站",
    "臺灣桃園國際機場。",
    "四字 ICAO 地名代碼，例如 RCSS（松山）、RCKH（高雄）、KSEA（西雅圖）。"
  ],
  [
    "121630Z",
    "觀測時間",
    "12 日 16:30 UTC，臺灣時間 13 日 00:30。",
    "DDHHMMZ 依序是日期 01–31、UTC 小時 00–23、分鐘 00–59。例：010030Z 是 1 日 00:30 UTC。月份與年份由報告上下文確認。"
  ],
  [
    "05012G22KT",
    "地面風",
    "真北 050°，12 節，陣風 22 節。",
    "有方向的風以 010°–360° 表示，360° 是正北。00000KT 是靜風，VRB03KT 是 3 節的變向風；G 後面是陣風風速。"
  ],
  [
    "020V080",
    "風向變化",
    "風向在真北 020° 到 080° 之間變化。",
    "dddVddd 由起點順時針讀到終點；例如 330V030 跨過真北，從 330° 變動到 030°。沒有這組時仍可有風。"
  ],
  [
    "1200",
    "盛行能見度",
    "1,200 公尺。",
    "公制最低碼 0000 表示少於 50 公尺，9999 表示至少 10 公里；6000 是 6 公里。美式 1/2SM 是半法定英里。"
  ],
  [
    "R05L/1000U",
    "跑道視程",
    "05L 跑道視程 1,000 公尺，趨勢上升。",
    "跑道號 01–36，可帶 L／C／R。U、D、N 分別為上升、下降、無明顯變化；如 R27/0600D 為 600 公尺且下降。P、M 表示超過或低於可報界限；美式 FT 表示呎。"
  ],
  [
    "-RA BR",
    "天氣現象",
    "小雨、輕霧。",
    "降水強度可用 -（小）、無符號（中）、+（大）。常見代碼有 FG（霧）、SN（雪）、SHRA（陣雨）、TSRA（雷雨）、VCSH（附近有陣雨）。"
  ],
  [
    "SCT004 BKN008",
    "雲況",
    "400 呎疏雲，800 呎多雲，雲幕高度 800 呎 AGL。",
    "FEW＝1–2/8，SCT＝3–4/8，BKN＝5–7/8，OVC＝8/8。高度碼以百呎計。例：OVC015 是 1,500 呎密雲，VV002 是垂直能見度 200 呎；CB／TCU 可標在雲層後。"
  ],
  [
    "19/18",
    "溫度與露點",
    "氣溫 19°C，露點 18°C。",
    "兩個數都以整數攝氏度表示，先氣溫後露點，M 表示負值。例：02/M01 是 2°C／−1°C；M03/M05 是 −3°C／−5°C。"
  ],
  [
    "Q1016",
    "高度表設定",
    "QNH 1016 hPa。",
    "Q 後接四位整數 hPa，例如 Q0998。美式 A2992 是 29.92 inHg，A 後四位通常在第二位後加小數點。"
  ],
  [
    "NOSIG",
    "趨勢預報",
    "從報告時間起兩小時內預期無顯著變化。",
    "有趨勢預報時也可能看到 BECMG（逐漸變為）或 TEMPO（短暫變化）。例：TEMPO 3000 RA 是期間可能短暫降至 3,000 公尺並有雨。"
  ]
];
const atisLabels = ["機場名稱","資訊代碼／首次通聯回報","觀測時間","進場方式","落地跑道","風向","風速","陣風","能見度","天氣現象","雲幕／垂直能見度","氣溫","露點","高度表設定"];
const atisClips = [
  {
    "file": "atis-evergreen-bravo",
    "transcript": "Evergreen arrival information Bravo. One six three zero Zulu. I L S runway zero four approach in use. Landing runway zero four. Wind zero five zero at one two, gust two two. Visibility one. Light rain, mist. Ceiling eight hundred broken. Temperature one niner, dew point one eight. Altimeter three zero zero zero. Advise on initial contact you have Bravo.",
    "values": [
      "Evergreen",
      "Bravo",
      "16:30 UTC",
      "ILS RWY 04",
      "04",
      "050°",
      "12 kt",
      "22 kt",
      "1 SM",
      "小雨、輕霧",
      "BKN 800 ft AGL",
      "19°C",
      "18°C",
      "30.00 inHg"
    ]
  },
  {
    "file": "atis-birch-charlie",
    "transcript": "Birch Valley arrival information Charlie. Zero niner one five Zulu. R Nav runway two seven approach in use. Landing runway two seven. Wind two six zero at one eight, gust three zero. Visibility six. Light snow. Ceiling two thousand overcast. Temperature minus zero two, dew point minus zero four. Altimeter two niner eight five. Advise on initial contact you have Charlie.",
    "values": [
      "Birch Valley",
      "Charlie",
      "09:15 UTC",
      "RNAV RWY 27",
      "27",
      "260°",
      "18 kt",
      "30 kt",
      "6 SM",
      "小雪",
      "OVC 2,000 ft AGL",
      "−2°C",
      "−4°C",
      "29.85 inHg"
    ]
  },
  {
    "file": "atis-lakeview-delta",
    "transcript": "Lakeview arrival information Delta. Two one four five Zulu. Expect visual approach runway one eight left. Landing runway one eight left. Wind one niner zero at zero seven. Visibility one zero. Sky clear. Temperature two six, dew point one three. Altimeter three zero one two. Advise on initial contact you have Delta.",
    "values": [
      "Lakeview",
      "Delta",
      "21:45 UTC",
      "Visual RWY 18L",
      "18L",
      "190°",
      "7 kt",
      "未播報陣風",
      "10 SM",
      "未播報天氣現象",
      "晴空，無雲幕",
      "26°C",
      "13°C",
      "30.12 inHg"
    ]
  },
  {
    "file": "atis-cedar-echo",
    "transcript": "Cedar Bay arrival information Echo. Zero five five zero Zulu. I L S runway three one right approach in use. Landing runway three one right. Wind three zero zero at zero five. Visibility one quarter. Fog. Indefinite ceiling, vertical visibility two hundred. Temperature zero six, dew point zero six. Altimeter three zero two one. Advise on initial contact you have Echo.",
    "values": [
      "Cedar Bay",
      "Echo",
      "05:50 UTC",
      "ILS RWY 31R",
      "31R",
      "300°",
      "5 kt",
      "未播報陣風",
      "¼ SM",
      "霧",
      "VV 200 ft",
      "6°C",
      "6°C",
      "30.21 inHg"
    ]
  },
  {
    "file": "atis-pine-foxtrot",
    "transcript": "Pine Ridge arrival information Foxtrot. One two two zero Zulu. R Nav runway one one approach in use. Landing runway one one. Wind one two zero at one five, gust two five. Visibility three. Moderate rain showers. Ceiling one thousand five hundred broken. Temperature one four, dew point one two. Altimeter two niner seven six. Advise on initial contact you have Foxtrot.",
    "values": [
      "Pine Ridge",
      "Foxtrot",
      "12:20 UTC",
      "RNAV RWY 11",
      "11",
      "120°",
      "15 kt",
      "25 kt",
      "3 SM",
      "中度陣雨",
      "BKN 1,500 ft AGL",
      "14°C",
      "12°C",
      "29.76 inHg"
    ]
  }
];

function metarDecoder() {
  return `<section id="metar-decoder" class="weather-practice"><h2>點電報，逐段解碼</h2>
    <p>自編桃園 METAR。先猜代碼的意思，再點開看解釋和常見變體。</p>
    <div class="atis-actions"><button class="button secondary" data-metar-open="true">全部展開</button>
    <button class="button secondary" data-metar-open="false">全部收合</button></div>
    <div class="metar-groups">${metarGroups.map(([code, label, meaning, variants]) => `<details>
      <summary><code>${code}</code></summary><p><strong>${label}</strong> · ${meaning}</p>
      <p><strong>範圍與其他寫法</strong><br>${variants}</p>
    </details>`).join('')}</div>
    <a class="inline-source" href="https://docs.mavis.metoffice.gov.uk/guidance/metar-decode/" target="_blank" rel="noopener noreferrer">Met Office · METAR 編碼指南 ↗</a>
  </section>`;
}

function atisPractice() {
  return `<section id="atis-practice" class="weather-practice"><h2>ATIS 英文聽力</h2>
    <p>五段虛構的美式到場廣播。每題先播放語音，再直接點選聽到的資訊。答題後可看逐字稿核對。</p>
    ${atisClips.map((clip, index) => atisExercise(clip, index)).join('')}
    <a class="inline-source" href="https://www.faa.gov/air_traffic/publications/aim_html/chap4_section_1.html" target="_blank" rel="noopener noreferrer">FAA AIM §4-1-13 · Automatic Terminal Information Service ↗</a>
  </section>`;
}

function atisExercise(clip, index) {
  const fields = atisLabels.map((label, field) => {
    const answer = clip.values[field];
    const alternatives = [...new Set(atisClips.map(item => item.values[field]).filter(value => value !== answer))];
    const choices = alternatives.slice(index % 2, index % 2 + 2);
    choices.splice((field + index) % 3, 0, answer);
    return `<fieldset data-atis-field><legend>${label}</legend><div class="atis-options">
      ${choices.map(value => `<label><input type="radio" name="field-${field}" value="${value}" required><span>${value}</span></label>`).join('')}
      </div></fieldset>`;
  }).join('');
  return `<details class="atis-exercise"${index === 0 ? ' open' : ''}>
    <summary>聽力第 ${index + 1} 題 · ${atisLabels.length} 個抄收欄位</summary>
    <audio controls preload="none" aria-label="第 ${index + 1} 題 ATIS 模擬語音" src="./assets/${clip.file}.mp3"></audio>
    <form data-atis-clip="${index}">
      <div class="atis-fields">${fields}</div>
      <div class="atis-actions"><button class="button" type="submit">核對抄收</button><button class="button secondary" type="reset">重填本題</button></div>
      <p class="atis-feedback" role="status"></p>
    </form>
    <details class="atis-transcript"><summary>展開英文逐字稿</summary><p lang="en">${clip.transcript}</p></details>
  </details>`;
}

app.addEventListener('click', event => {
  const button = event.target.closest('[data-metar-open]');
  if (!button) return;
  const open = button.dataset.metarOpen === 'true';
  for (const group of $('#metar-decoder').querySelectorAll('.metar-groups details')) group.open = open;
});
app.addEventListener('submit', event => {
  const form = event.target;
  const clip = atisClips[form.dataset.atisClip];
  if (!clip) return;
  event.preventDefault();
  const missed = atisLabels.filter((label, index) => form.elements.namedItem('field-' + index).value !== clip.values[index]);
  const score = atisLabels.length - missed.length;
  form.querySelector('.atis-feedback').textContent = missed.length
    ? `答對 ${score}／${atisLabels.length}。重聽並確認 ${missed.join('、')}。`
    : `答對 ${score}／${atisLabels.length}。全部抄收正確。`;
});
app.addEventListener('reset', event => {
  if (event.target.dataset.atisClip !== undefined) event.target.querySelector('.atis-feedback').textContent = '';
});

function lessonExtras(l){return `${l.table?`<section class="lesson-table"><h2>把資訊放在一起看</h2><div class="table-scroll" role="region" aria-label="${l.title} 對照表" tabindex="0"><table><thead><tr>${l.table.headers.map(h=>`<th scope="col">${h}</th>`).join('')}</tr></thead><tbody>${l.table.rows.map(row=>`<tr>${row.map(c=>`<td>${c}</td>`).join('')}</tr>`).join('')}</tbody></table></div><p class="muted">本站依本章來源整理；數值例題為自編教學情境。</p></section>`:''}${l.misconception?`<section class="misconception"><div class="eyebrow">COMMON MISCONCEPTION</div><h2>這個想法，少了什麼？</h2><p class="myth-claim">「${l.misconception.claim}」</p><p>${l.misconception.correction}</p></section>`:''}${l.selfCheck?`<section class="self-check"><div class="eyebrow">PAUSE & EXPLAIN</div><h2>先用自己的話回答</h2><p>${l.selfCheck.question}</p><details><summary>展開參考答案</summary><p>${l.selfCheck.answer}</p></details><p class="muted">口頭解釋後再比對答案；下方章末練習會另行記錄答題結果。</p></section>`:''}`;}

function icaoPage(){const ids=['icao-foundations','icao-document-types','icao-local-differences','icao-reading'];const guides=lessons.filter(l=>ids.includes(l.id));app.innerHTML=`<div class="heading"><div><div class="eyebrow">ICAO KNOWLEDGE ATLAS</div><h1>理解國際航空，從這裡開始。</h1><p class="muted">獨立的 ICAO 學習分類 · 不受台灣、FAA 或 EASA 航線篩選影響</p></div></div><div class="reading-banner"><div><h2>19 個附件主題，一張學習地圖</h2><p>先讀文件導引，再沿著主題深入。已讀導讀 ${guides.filter(l=>saved.read.includes(l.id)).length} / ${guides.length} 篇</p></div></div><div class="callout" style="margin-top:18px">目前提供 19 個附件索引與 4 篇入門文章，並非 ICAO 全文教材。各附件的深入條文、分冊與案例仍待擴充；完整文件可能需要授權存取。</div><section class="source-card"><span class="tag">新增 · 逐章學習</span><h3>Doc 9859 安全管理手冊 · 九章閱讀路徑</h3><p class="muted">從官方原文到閱讀提示、自編情境題與個人筆記，逐章留下學習成果。</p><a class="button" href="#documents">進入官方文件學習庫 →</a></section><div class="section-heading"><h2>第一站：學會找對文件</h2></div><div class="lesson-grid">${guides.map(l=>`<article class="lesson-card"><span class="tag">可閱讀 · ${saved.read.includes(l.id)?'已讀':'未讀'}</span><h2>${l.title}</h2><p class="muted">${l.summary}</p><button class="text-button" data-icao-lesson="${l.id}">閱讀導讀 →</button></article>`).join('')}</div><div class="section-heading"><h2>第二站：探索所有附件主題</h2></div><div class="filters"><select id="annex-group" aria-label="ICAO 主題分類"><option value="all">所有主題</option>${[...new Set(annexes.map(a=>a.group))].map(g=>`<option>${g}</option>`).join('')}</select><input id="annex-search" aria-label="搜尋 ICAO 附件" placeholder="搜尋編號、中文或英文名稱…"></div><p id="annex-count" class="muted">19 個附件</p><div id="annex-grid" class="lesson-grid">${annexCards(annexes)}</div><section class="source-card"><h3>延伸文件與官方查閱</h3><p class="muted">附件地圖是起點；程序、手冊、修正與各國資料需另行查閱。本站分組與閱讀順序為自編學習安排。</p><p><a href="https://www.icao.int/how-icao-develops-standards" target="_blank" rel="noopener noreferrer">標準與程序如何制定 ↗</a></p><p><a href="https://store.icao.int/en/procedures-for-air-navigation-services-air-traffic-management-doc-4444" target="_blank" rel="noopener noreferrer">PANS-ATM · Doc 4444 官方文件入口 ↗</a></p><p><a href="https://www.icao.int/airnavigation/differences-from-icao-standards" target="_blank" rel="noopener noreferrer">國家差異與 AIP ↗</a></p><p><a href="https://www.icao.int/sites/default/files/postalhistory/standards_and_recommended_practices.htm" target="_blank" rel="noopener noreferrer">附件名稱與架構參考 ↗</a></p><p class="muted">查閱日期 2026-09-07 · 官方歷史介紹供架構參考；最新版本與適用日期請回查文件發布資訊。</p></section>`;}
function annexCards(items){return items.map(a=>`<article class="lesson-card"><div><span class="tag">ANNEX ${a.number}</span><span class="tag">${a.group}</span></div><h2>${a.title}</h2><p class="muted">${a.english}</p><p class="lesson-features">${a.lesson?'入門導讀可閱讀；深入教材待擴充':'已建立主題索引；深入教材待擴充'}</p><details><summary>本主題怎麼學？</summary><p class="muted">先辨認「${a.title}」涉及的對象與資料，再記錄文件版本、適用範圍與需要查證的問題。此處為閱讀提示，尚未提供本附件逐章教學。</p></details>${a.lesson?`<button class="text-button" data-icao-lesson="${a.lesson}">閱讀入門導讀 →</button>`:''}<a class="text-button" href="https://www.icao.int/sites/default/files/postalhistory/standards_and_recommended_practices.htm" target="_blank" rel="noopener noreferrer">官方附件架構說明 ↗</a></article>`).join('');}
function filterAnnexes(){const group=$('#annex-group').value,q=$('#annex-search').value.trim().toLowerCase();const items=annexes.filter(a=>(group==='all'||a.group===group)&&(`annex ${a.number} ${a.title} ${a.english}`).toLowerCase().includes(q));$('#annex-count').textContent=`${items.length} 個附件`;$('#annex-grid').innerHTML=items.length?annexCards(items):'<div class="empty">沒有符合的附件，請調整分類或關鍵字。</div>';}
app.addEventListener('input',e=>{if(e.target.id==='annex-search')filterAnnexes();});
app.addEventListener('change',e=>{if(e.target.id==='annex-group')filterAnnexes();});

function saveStudy(){try{localStorage.setItem('flightdeck.study.v1',JSON.stringify(studyState));studyStorageOK=true;}catch{studyStorageOK=false;}return studyStorageOK;}
function studyNotice(){return studyStorageOK?'':'<p class="storage-warning" role="status">此瀏覽器無法儲存章節紀錄。請保留重要筆記，關閉頁面後可能遺失。</p>';}
function documentLibrary(){app.innerHTML=`<a class="text-button" href="#learn">← 學習教室</a><div class="heading"><div><div class="eyebrow">READ THE SOURCE · LEARN BY CHAPTER</div><h1>官方文件，逐章學習。</h1><p class="muted">免費可讀不等於開放轉載；原文在官方網站閱讀，本頁提供原創閱讀輔助。</p></div></div>${studyNotice()}<div class="lesson-grid">${study.docs.map(d=>`<article class="lesson-card"><span class="tag">${d.authority||'ICAO'} · ${d.number} · ${d.edition}</span><h2>${d.title}</h2><p class="muted">${d.english}<br>${d.chapters.length} 章 · 每章含詳細講解、重點整理、易混淆觀念、情境題與筆記<br>已完成 ${d.chapters.filter(c=>study.chapterProgress(c,studyState).complete).length} / ${d.chapters.length} 章</p><a class="button" href="#document/${d.id}">開啟章節目錄 →</a></article>`).join('')}</div><div class="callout" style="margin-top:20px">目前收錄 ICAO Doc 9859 九章與 FAA PHAK 十七章。兩套教材分開標示來源與適用體系；本站講解未涵蓋每一個原文細節。</div><section class="source-card"><h3>其他官方免費唯讀文件</h3><p class="muted">Annex 19 與 Doc 10159：官方提供閱讀入口，本站逐章教材尚待建立。</p><a href="https://www.icao.int/safety-management/access-icao-annexes-and-guidance" target="_blank" rel="noopener noreferrer">查看官方免費存取說明 ↗</a></section>`;}
function documentPage(id){const d=study.docs.find(d=>d.id===id);if(!d){studyNotFound();return;}const finished=d.chapters.filter(c=>study.chapterProgress(c,studyState).complete).length;const next=d.chapters.find(c=>!study.chapterProgress(c,studyState).complete)||d.chapters[0];app.innerHTML=`<a class="text-button" href="#documents">← 官方文件學習庫</a><div class="heading"><div><div class="eyebrow">${d.number} / ${d.edition}</div><h1>${d.title}</h1><p class="muted">${d.english} · 查閱日期 ${d.checked}</p></div></div>${studyNotice()}<div class="reading-banner"><div><h2>已完成 ${finished} / ${d.chapters.length} 章</h2><p>完成 = 自行標記已閱讀原文，並答對本站情境題。這不是官方能力認證。</p><a class="button" href="#chapter/${next.id}">${finished===d.chapters.length?'重新複習':'繼續學習'} →</a></div></div><p class="muted">先看導讀 → 開啟官方原文 → 回答閱讀問題 → 做情境題 → 留下筆記</p><div class="question-list">${d.chapters.map(c=>{const p=study.chapterProgress(c,studyState);return `<article class="question-card"><div><span class="tag">CH ${String(c.number).padStart(2,'0')}</span><span class="tag">${p.complete?'✓ 已完成':p.read||p.answered?'學習中':'未開始'}</span>${d.id==='phak25c'?`<h3 class="bilingual-chapter"><span lang="en">Chapter ${c.number} : ${esc(c.english)}</span><span lang="zh-Hant">Chapter ${c.number} : ${esc(c.title)}</span></h3><p class="muted">${c.goal}<br>${c.detailMode==='outline'?'原書目錄逐節講解 · '+(c.detailSectionsCount??c.detailSections.length)+' 節':'主題導讀 · '+(c.detailSectionsCount??c.detailSections.length)+' 個主題'}</p>`:`<h3>${c.title}</h3><p class="muted">${c.english}<br>${c.goal}</p>`}</div><a class="button secondary" href="#chapter/${c.id}">閱讀本章 →</a></article>`;}).join('')}</div><section class="source-card"><h3>官方版本與存取</h3><p class="muted">${d.authority==='FAA'?'本教材依 FAA-H-8083-25C（2023）編寫。PHAK 是飛行知識手冊；美國制度內容不直接等同 ICAO 或其他國家規定。操作限制依適用 AFM／POH，法規、天氣產品及空域資訊需查現行資料。':'本學習路徑固定對應第四版；不將它標為全部現行規範。章節補充頁可能列出其他機關的案例，需分別辨認來源與日期。'}</p><p><a href="${d.reader}" target="_blank" rel="noopener noreferrer">${d.authority==='FAA'?'開啟 FAA 全書 PDF':'開啟官方整本唯讀文件'} ↗</a></p><p><a href="${d.source}" target="_blank" rel="noopener noreferrer">官方章節目錄與補充資源 ↗</a></p><p><a href="${d.accessSource}" target="_blank" rel="noopener noreferrer">${d.authority==='FAA'?'FAA 下載頁與版本資訊':'免費唯讀與存取說明'} ↗</a></p></section>`;}
function findChapter(id){for(const d of study.docs){const c=d.chapters.find(c=>c.id===id);if(c)return {d,c};}return null;}
function studyNotFound(){app.innerHTML='<div class="empty"><h1>找不到這份文件或章節</h1><a class="button" href="#documents">返回文件學習庫</a></div>';}
function lessonBlocksHTML(blocks=[],level=4){return blocks.map(b=>`<div class="lesson-block"><h${Math.min(level,6)}>${esc(b.title)}</h${Math.min(level,6)}>${b.paragraphs.map(p=>`<p>${esc(p)}</p>`).join('')}${b.table?`<div class="table-scroll lesson-table" role="region" aria-label="${esc(b.table.caption)}" tabindex="0"><table><caption>${esc(b.table.caption)}</caption><thead><tr>${b.table.headers.map(h=>`<th scope="col">${esc(h)}</th>`).join('')}</tr></thead><tbody>${b.table.rows.map(row=>`<tr>${row.map((cell,i)=>i===0?`<th scope="row">${esc(cell)}</th>`:`<td>${esc(cell)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`:''}${b.figure?`<p class="figure-guide"><a href="${esc(b.figure.url)}" target="_blank" rel="noopener noreferrer">搭配 FAA 原圖：${esc(b.figure.label)} · ${esc(b.figure.page)} ↗</a><small>開啟官方 PDF 對照上述讀圖解說；若未自動跳頁，請找印刷頁碼。</small></p>`:''}${b.check?`<details class="inline-check"><summary>想一想：${esc(b.check.question)}</summary><p>${esc(b.check.answer)}</p><small>本站自編理解練習，不計入章節完成紀錄。</small></details>`:''}</div>`).join('');}
function chapterDetailHTML(c){
 const outline=c.detailMode==='outline';
 const entries=c.detailSections.map((part,index)=>({part,index}));
 const children=parent=>entries.filter(({part})=>(part.parent||null)===parent);
 const target=({part,index})=>`detail-${c.id}-${part.id||index}`;
 const label=part=>part.english?`<span lang="en">${esc(part.english)}</span><span lang="zh-Hant">${esc(part.title)}</span>`:esc(part.title);
 function links(parent=null){return `<ol>${children(parent).map(entry=>`<li><button type="button" class="text-button ${outline?'bilingual-chapter':''}" data-detail-target="${target(entry)}">${label(entry.part)}${outline?`<small>原文 ${esc(entry.part.printedPage)}</small>`:''}</button>${entry.part.id&&children(entry.part.id).length?links(entry.part.id):''}</li>`).join('')}</ol>`;}
 function articles(parent=null,depth=0){return children(parent).map(entry=>{
  const {part}=entry,level=Math.min(3+depth,6);
  return `<section id="${target(entry)}" class="detail-part"><h${level} class="${part.english?'bilingual-chapter':''}">${label(part)}</h${level}>${part.locator?`<p class="muted">原文定位：${esc(part.locator)}${part.supplementalHeading?' · 補入原文標題':''}</p>`:''}${part.paragraphs.map(text=>`<p>${esc(text)}</p>`).join('')}${part.points?.length?`<ul class="reading-prompts">${part.points.map(point=>`<li>${esc(point)}</li>`).join('')}</ul>`:''}${lessonBlocksHTML(part.lessonBlocks,level+1)}${part.source?`<a class="inline-source" href="${part.source}" target="_blank" rel="noopener noreferrer">FAA 本節原文 · ${esc(part.printedPage)} ↗</a>`:''}${part.currentNote?`<div class="callout"><b>版本與現行資料</b><p>${esc(part.currentNote)}</p></div>`:''}${part.references?.length?`<div class="section-references">${part.references.map(ref=>`<p><a class="inline-source" href="${ref.url}" target="_blank" rel="noopener noreferrer">${esc(ref.title)} ↗</a><small> · 查閱 ${esc(ref.checked)}</small></p>`).join('')}</div>`:''}${part.id?articles(part.id,depth+1):''}</section>`;
 }).join('');}
 if(!outline)return `<nav class="detail-nav" aria-label="本章講解目錄">${entries.map(entry=>`<button type="button" class="text-button" data-detail-target="${target(entry)}">${esc(entry.part.title)}</button>`).join('')}</nav>${articles()}`;
 return `<p class="callout">${esc(c.coverageNote)}</p>${c.modelComparison?.length?`<div class="table-scroll lesson-table"><table><caption>決策工具比較（本站整理）</caption><thead><tr><th scope="col">工具</th><th scope="col">先問什麼</th><th scope="col">用途</th></tr></thead><tbody>${c.modelComparison.map(row=>`<tr>${row.map((cell,i)=>i===0?`<th scope="row">${esc(cell)}</th>`:`<td>${esc(cell)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`:''}<details class="outline-menu" open><summary>本章分層目錄 · ${entries.length} 節（可收合）</summary><nav aria-label="本章講解目錄">${links()}</nav></details>${articles()}`;
}
function chapterPage(id){const version=renderVersion;const found=findChapter(id);if(!found){studyNotFound();return;}if(found.d.id==='phak25c'&&!found.d.fullChapters.includes(id)){if(!study.ensurePhak){app.innerHTML='<div class="empty"><h2>找不到本章完整內容</h2><p class="muted">請重新整理頁面。</p></div>';return;}app.innerHTML='<section class="panel"><p class="muted">載入本章內容…</p></section>';return study.ensurePhak(id).then(()=>{if(version===renderVersion)return chapterPage(id);}).catch(()=>{if(version!==renderVersion)return;app.innerHTML='<div class="empty"><div class="symbol">⚠</div><h2>載入本章失敗</h2><p class="muted">請重新整理頁面再試一次。</p></div>';});}const {d,c}=found,p=study.chapterProgress(c,studyState),answer=studyState.answers[c.id];app.innerHTML=`<a class="text-button" href="#document/${d.id}">← ${d.number} 章節目錄</a><div class="article-layout"><aside class="article-toc"><div class="eyebrow">CHAPTERS / ${d.edition}</div>${d.chapters.map(ch=>`<a class="text-button chapter-link ${ch.id===id?'current':''}" href="#chapter/${ch.id}" ${ch.id===id?'aria-current="page"':''}>${d.id==='phak25c'?`<span class="bilingual-chapter"><span lang="en">Chapter ${ch.number} : ${esc(ch.english)}</span><span lang="zh-Hant">Chapter ${ch.number} : ${esc(ch.title)}</span></span>`:`${ch.number}. ${ch.title}`}</a>`).join('')}</aside><article class="article-body"><span class="tag">${d.number} · CH ${c.number}</span>${d.id==='phak25c'?`<h1 class="bilingual-chapter"><span lang="en">Chapter ${c.number} : ${esc(c.english)}</span><span lang="zh-Hant">Chapter ${c.number} : ${esc(c.title)}</span></h1>`:`<h1>${c.title}</h1><p class="article-deck">${c.english}</p>`}<div class="article-byline">${d.edition} · 導讀定位 ${c.section} · 查閱 ${c.checked||d.checked}</div>${studyNotice()}<section class="learning-goals"><h2>這章的閱讀目標</h2><p>${c.goal}</p><p>${c.primer}</p></section><div class="terms">${c.terms.map(t=>`<span>${t}</span>`).join('')}</div><section><h2>01 · 開啟官方原文</h2><p>本頁是閱讀輔助，不是官方翻譯或手冊全文。請在官方文件中找到第 ${c.number} 章，搭配下方問題閱讀。</p><p><a class="button" href="${c.reader||d.reader}" target="_blank" rel="noopener noreferrer">${d.authority==='FAA'?'開啟本章 FAA 原文 PDF':'開啟官方唯讀文件'} ↗</a></p><p><a class="inline-source" href="${c.verified?c.source:d.source}" target="_blank" rel="noopener noreferrer">${c.verified?(d.authority==='FAA'?'FAA 原文章節與導讀依據':'本章官方補充資源與導讀依據'):'官方目錄（本章補充頁未成功查核）'} ↗</a></p><p class="muted">${d.authority==='FAA'?'PDF 連結定位至全書章節首頁；若閱讀器未跳頁，可依下方印刷頁碼查找。本站例題數值為教學用途。':'電子書可能需要完成官方網站的存取步驟。本站不提供原文下載或鏡像。'}</p></section><section class="chapter-summary"><h2>02 · 重點整理</h2><p class="muted">${c.verified?'依官方來源整理的重點，搭配下方詳細講解與原文閱讀。':'本章為閱讀重點提醒；保護條件與例外仍待原文查核。'}</p><ul class="reading-prompts">${c.keyPoints.map(point=>`<li>${esc(point)}</li>`).join('')}</ul><a class="inline-source" href="${c.verified?c.source:d.source}" target="_blank" rel="noopener noreferrer">${c.verified?'整理依據：本章官方來源':'閱讀依據：ICAO 官方章節目錄'} ↗</a></section><section class="chapter-detail"><h2>03 · 詳細講解</h2><p class="muted">${c.verified?'概念依本章官方來源；案例與學習步驟為本站自編，並非原文逐節翻譯。':'本章提供詳細閱讀方法與一般資料觀念；法律保護條件仍待查核，不作條文解釋。'}</p>${chapterDetailHTML(c)}<a class="inline-source" href="${c.verified?c.source:d.source}" target="_blank" rel="noopener noreferrer">${c.verified?'概念來源：本章官方文件':'章節範圍：ICAO 官方目錄'} ↗</a></section><section class="misconception"><h2>04 · 易混淆觀念</h2><p class="muted">下列例子為本站自編，用來練習辨別概念。</p>${c.confusions.map(item=>`<div class="chapter-confusion"><h3>${esc(item.title)}</h3><p>${esc(item.clarification)}</p><p class="confusion-example"><b>例子：</b>${esc(item.example)}</p></div>`).join('')}</section><section><h2>05 · 帶著問題閱讀</h2><ol class="reading-prompts">${c.prompts.map(q=>`<li>${q}</li>`).join('')}</ol><button class="button secondary" data-study-read="${c.id}" aria-pressed="${p.read}">${p.read?'✓ 已閱讀原文（取消標記）':'我已閱讀本章原文'}</button></section><section class="self-check"><div class="eyebrow">ORIGINAL PRACTICE / FICTIONAL SCENARIO</div><h2>06 · 自編情境練習</h2><p>${c.scenario}</p><h3>${c.question}</h3><div class="options">${c.options.map((option,i)=>`<button class="option ${answer===i?'selected':''}" data-study-answer="${i}" data-study-chapter="${c.id}" aria-pressed="${answer===i}"><b>${String.fromCharCode(65+i)}</b>${option}</button>`).join('')}</div>${p.answered?`<div class="explanation" role="status"><b>${p.correct?'✓ 答對了':'再想一下'} · 自編參考解析</b><p>${c.explanation}</p><p class="muted">這是閱讀後的情境思考，不是官方考題或法規判定。</p></div>`:''}</section><section><h2>07 · 留下自己的理解</h2><label for="study-notes" class="muted">記錄答案、原文章節位置與還想確認的問題（最多 6,000 字元）</label><textarea id="study-notes" data-chapter="${c.id}" maxlength="6000" rows="7" placeholder="這章我學到…／原文位置…／仍有疑問…">${esc(studyState.notes[c.id]||'')}</textarea><p id="study-save-status" class="muted" role="status">${studyStorageOK?'筆記自動保存於此瀏覽器；重新整理後保留。':'目前無法儲存，請自行保留筆記。'}</p></section><div class="callout">${p.complete?'✓ 本章閱讀與情境檢核已完成':'閱讀原文並答對情境題後，此章會標記完成。'}<br>章節紀錄與一般題庫分開計算；不會改動原有錯題本。</div><div class="quiz-actions">${c.number>1?`<a class="button secondary" href="#chapter/${d.chapters[c.number-2].id}">← 上一章</a>`:'<span></span>'}${c.number<d.chapters.length?`<a class="button" href="#chapter/${d.chapters[c.number].id}">下一章 →</a>`:`<a class="button" href="#document/${d.id}">查看全書進度 →</a>`}</div></article></div>`;}
document.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;if(b.dataset.studyRead&&findChapter(b.dataset.studyRead)){const id=b.dataset.studyRead;studyState.read=studyState.read.includes(id)?studyState.read.filter(x=>x!==id):[...studyState.read,id];saveStudy();chapterPage(id);}if(b.dataset.studyAnswer!==undefined){const found=findChapter(b.dataset.studyChapter),value=Number(b.dataset.studyAnswer);if(found&&Number.isInteger(value)&&value>=0&&value<found.c.options.length){studyState.answers[found.c.id]=value;saveStudy();chapterPage(found.c.id);}}});
app.addEventListener('input',e=>{if(e.target.id==='study-notes'&&findChapter(e.target.dataset.chapter)){studyState.notes[e.target.dataset.chapter]=e.target.value.slice(0,6000);const ok=saveStudy();$('#study-save-status').textContent=ok?'✓ 筆記已儲存於此瀏覽器':'儲存失敗，請自行保留筆記。';}});

document.addEventListener('click',e=>{const button=e.target.closest('button');if(button?.dataset.detailTarget){const section=document.getElementById(button.dataset.detailTarget);if(section){section.setAttribute('tabindex','-1');section.focus({preventScroll:true});section.scrollIntoView({block:'start'});}}});

render();

async function renderMet() {
  const version = renderVersion;
  app.innerHTML = '<section class="panel met-practice"><p role="status">正在讀取 MET 題庫…</p></section>';
  const panel = app.firstElementChild;
  try {
    const [response, quizResponse, predictionDecks] = await Promise.all([
      fetch('./assets/met.json?v='+Date.now(),{cache:'no-store'}),
      fetch('./assets/met-quizzes.json?v='+Date.now(),{cache:'no-store'}),
      fetch('./assets/met-predictions.json?v='+Date.now(),{cache:'no-store'}).then(r=>{if(!r.ok)throw Error();return r.json();}).then(d=>Array.isArray(d)?d:null).catch(()=>null)
    ]);
    if (!response.ok || !quizResponse.ok) throw Error();
    const [bank,quizDecks] = await Promise.all([response.json(),quizResponse.json()]);
    if (!Array.isArray(bank) || !bank.length || !Array.isArray(quizDecks)) throw Error();
    if (version === renderVersion) showMet(panel,bank,quizDecks,predictionDecks);
  } catch (error) {
    if (version !== renderVersion) return;
    panel.replaceChildren();
    const message=document.createElement('p');message.setAttribute('role','status');message.textContent='無法讀取題庫，請重試。';
    const retry=document.createElement('button');retry.type='button';retry.className='button';retry.textContent='重新載入';retry.onclick=renderMet;
    panel.append(message,retry);
  }
}

function showMet(panel,allBank,quizDecks,predictionDecks) {
  const teacherCount=quizDecks.length;
  const groups=new Map();
  for(const item of (Array.isArray(predictionDecks)?predictionDecks:[])){
    const name=item.name.match(/^PPT\s+\d+/)?.[0], range=item.range.match(/(\d+)\s*[–-]\s*(\d+)/);
    if(!name||!range)continue;
    if(!groups.has(name))groups.set(name,{name,minPage:Number(range[1]),maxPage:Number(range[2]),questions:[]});
    const group=groups.get(name);
    group.minPage=Math.min(group.minPage,Number(range[1]));group.maxPage=Math.max(group.maxPage,Number(range[2]));
    group.questions.push(...(item.questions||[]));
    group.pageNotes={...(group.pageNotes||{}),...(item.pageNotes||{})};
  }
  const predictions=[...groups.values()];
  quizDecks=[...quizDecks,...predictions];
  let bank=allBank, deckIndex=-1, slidePage=0;
  const questionPage=q=>Number(String(q.page||'').match(/^\d+/)?.[0]||0);
  const lastQuestionPage=q=>Number(String(q.page||'').match(/[–-]\s*(\d+)$/)?.[1]||questionPage(q));
  const slideKey=deck=>'flight-met-slide-page-v1-'+deck.name;
  function rememberSlide(deck){try{localStorage.setItem(slideKey(deck),String(slidePage));}catch{}}
  // The controls under the slide stay in place; controls after the questions
  // return to the new slide card, rather than to the top of the MET section.
  function slideViewport(position,preview){
    if(position==='preview'&&preview){
      const host=panel.querySelector('[data-met-slide-host]');
      return {mode:'preview',offset:preview.top,scrollLeft:preview.scrollLeft??preview.scrollTop??0,frameHeight:preview.frameHeight,hostHeight:host?.getBoundingClientRect().height??0};
    }
    if(position!=='top')return {mode:'slide'};
    const nav=panel.querySelector('[data-met-slide-nav="top"]');
    const host=panel.querySelector('[data-met-slide-host]');
    return {mode:'keep',offset:nav?.getBoundingClientRect().top??0,hostHeight:host?.getBoundingClientRect().height??0};
  }
  function alignSlideViewport(viewport){
    if(!viewport)return;
    if(viewport.mode==='preview'){
      const grid=panel.querySelector('[data-met-slide-thumbnails]');
      if(grid){
        grid.scrollLeft=viewport.scrollLeft;
        window.scrollBy({top:grid.getBoundingClientRect().top-viewport.offset,behavior:'instant'});
      }
    }else if(viewport.mode==='keep'){
      const nav=panel.querySelector('[data-met-slide-nav="top"]');
      if(nav)window.scrollBy({top:nav.getBoundingClientRect().top-viewport.offset,behavior:'instant'});
    }else{
      panel.querySelector('[data-met-slide-card]')?.scrollIntoView({block:'start',behavior:'instant'});
    }
  }
  function goSlide(target,position='bottom',preview){
    const deck=quizDecks[deckIndex];
    if(!Number.isInteger(target)||target<deck.minPage||target>deck.maxPage)return;
    const viewport=slideViewport(position,preview);
    slidePage=target;rememberSlide(deck);practice(viewport);
  }
  function shiftSlide(delta,position){
    const deck=quizDecks[deckIndex], target=slidePage+delta;
    if(target>=deck.minPage&&target<=deck.maxPage){goSlide(target,position);return;}
    const next=deckIndex+delta;
    if(next>=teacherCount&&next<quizDecks.length){
      const viewport=slideViewport(position);
      openDeck(next,delta>0?quizDecks[next].minPage:quizDecks[next].maxPage,viewport);
    }
  }
  function slideNav(position){
    const deck=quizDecks[deckIndex],bar=el('div',null,'met-slide-toolbar');
    bar.dataset.metSlideNav=position;
    bar.setAttribute('role','navigation');bar.setAttribute('aria-label',position==='top'?'上方講義頁面導覽':'下方講義頁面導覽');
    const prev=btn('← 上一張',()=>shiftSlide(-1,position)),next=btn('下一張 →',()=>shiftSlide(1,position),'button');
    prev.disabled=slidePage===deck.minPage&&deckIndex===teacherCount;
    next.disabled=slidePage===deck.maxPage&&deckIndex===quizDecks.length-1;
    const form=el('form',null,'met-slide-jump'),input=el('input');
    input.type='number';input.min=deck.minPage;input.max=deck.maxPage;input.value=slidePage;input.required=true;input.setAttribute('aria-label','PDF 頁碼');
    const submit=el('button','前往','button secondary');submit.type='submit';
    form.append(el('span','PDF p.'),input,el('span','/ '+deck.maxPage),submit);form.onsubmit=e=>{e.preventDefault();goSlide(Number(input.value),position);};
    bar.append(prev,form,next);return bar;
  }
  const key = q => q.id || q.prompt;
  const type = q => q.type || (q.prompt.includes('___') ? 'fill' : 'short');
  let mastery = {};
  try { mastery = JSON.parse(localStorage.getItem('flight-met-mastery-v1') || '{}') || {}; } catch {}
  // Preserve device-local mastery when stable practice identifiers are normalized.
  const normalizedPracticeId = value => {
    let h=2166136261;
    for(let i=0;i<value.length;i++)h=Math.imul(h^value.charCodeAt(i),16777619);
    return 'MET-R-'+(h>>>0).toString(16).padStart(8,'0');
  };
  for(const [id,value] of Object.entries(mastery)){
    if(!id.startsWith('MET-R-')){
      const newId=normalizedPracticeId(id);
      if(mastery[newId]===undefined)mastery[newId]=value;
    }
  }
  const save = () => { try { localStorage.setItem('flight-met-mastery-v1',JSON.stringify(mastery)); } catch {} };
  const displayMetText = value => typeof value==='string'?value.replace(/Hank/gi,'H'):value;
  const el = (tag, text, cls) => { const node=document.createElement(tag); if(text!=null) node.textContent=displayMetText(text); if(cls) node.className=cls; return node; };
  const btn = (text, action, cls='button secondary') => { const b=el('button',text,cls); b.type='button'; b.onclick=action; return b; };
  const reviewed = new Set();
  const rows = new Map();
  const pageSize = 10;
  let filter='all', page=1, refresh;
  function openDeck(index,preferredPage,viewport) {
    deckIndex=index;
    bank=index===-1?allBank:quizDecks[index].questions.filter(q=>!q.unavailable);
    if(index>=teacherCount){
      const deck=quizDecks[index];let saved;
      try{saved=Number(localStorage.getItem(slideKey(deck)));}catch{}
      slidePage=Math.max(deck.minPage,Math.min(deck.maxPage,preferredPage||saved||deck.minPage));rememberSlide(deck);
    }
    filter='all'; page=1; rows.clear(); practice(viewport);
  }
  function menu() {
    panel.classList.remove('met-slide-mode');
    panel.replaceChildren();
    panel.append(el('div','MET · AVIATION WEATHER','eyebrow'),el('h1','航空氣象練習'));
    const section=el('section',null,'panel');
    section.style.marginTop='24px';
    section.append(el('h2','第一部分｜分組重點練習'),el('p','五組獨立練習，逐題核對與複習。','muted'));
    for(const [i,deck] of quizDecks.slice(0,teacherCount).entries()){
      const count=deck.questions.filter(q=>!q.unavailable).length;
      const line=el('div',null,'quiz-actions');
      line.style.margin='12px 0';
      const b=btn(deck.name.replace('.pdf','')+' · '+count+' 題 →',()=>openDeck(i),'button secondary');
      b.style.width='100%';b.style.textAlign='left';line.append(b);section.append(line);
    }
    const cumulative=el('section',null,'panel');cumulative.style.marginTop='24px';
    cumulative.append(el('h2','第二部分｜累積練習題庫'),el('p','保留原有題目與熟練度，後續新練習仍加到此處。','muted'),btn('全部累積題目 · '+allBank.length+' 題 →',()=>openDeck(-1),'button'));
    const prediction=el('section',null,'panel');prediction.style.marginTop='24px';
    prediction.append(el('h2','第三部分｜逐頁講義與考題預測'),el('p','先閱讀原始 PDF 當頁，文字較多的頁面提供繁中翻譯與原理解析，再練習本頁考題；各 PPT 依頁碼逐步擴展。未補題的頁面仍可查看講義。','muted'));
    if(!predictionDecks)prediction.append(el('p','預測題庫暫時無法讀取，請稍後重試。','muted'));
    for(const [i,deck] of predictions.entries()){
      const line=el('div',null,'quiz-actions');line.style.margin='12px 0';
      const count=(deck.questions||[]).length;
      const b=btn(deck.name+' · p.'+deck.minPage+'–'+deck.maxPage+' · '+(count?count+' 題':'題目待補')+' →',()=>openDeck(teacherCount+i),'button secondary');b.style.width='100%';b.style.textAlign='left';line.append(b);
      prediction.append(line);
    }
    cumulative.classList.add('course-nav-card');panel.append(section,cumulative,prediction);
  }
  function practice(viewport) {
    const slideMode=deckIndex>=teacherCount;
    panel.classList.toggle('met-slide-mode',slideMode);
    panel.replaceChildren();
    panel.append(el('div','MET · AVIATION WEATHER','eyebrow'),btn('← 返回 MET 分類',menu),el('h1',deckIndex===-1?'累積練習題庫':quizDecks[deckIndex].name.replace('.pdf','')));
    if(slideMode){
      const deck=quizDecks[deckIndex], current=slidePage;
      panel.append(el('p','逐頁講義・重點練習｜PDF p.'+deck.minPage+'–'+deck.maxPage,'muted'));
      const card=el('section',null,'panel met-slide-card');
      card.dataset.metSlideCard='';card.style.scrollMarginTop='16px';
      card.append(el('h2',deck.name+' · PDF p.'+current));
      const host=el('div','載入講義閱讀器…');host.dataset.metSlideHost='';
      // Reserve the previous rendered slide's height while the next PDF page loads.
      if(['keep','preview'].includes(viewport?.mode)&&viewport.hostHeight>0)host.style.minHeight=viewport.hostHeight+'px';
      card.append(host);panel.append(card);
      // PDF layout changes can move the viewport by themselves. Only cancel
      // restoration when the reader actually interacts while the page loads.
      const controller=['keep','preview'].includes(viewport?.mode)?new AbortController():null;
      if(controller){
        for(const event of ['wheel','touchstart','keydown','pointerdown']){
          window.addEventListener(event,()=>{viewport.cancelled=true;controller.abort();},{once:true,passive:true,signal:controller.signal});
        }
      }
      const releaseHeight=()=>{
        if(!host.isConnected){controller?.abort();return;}
        host.style.minHeight='';
        if(['keep','preview'].includes(viewport?.mode)){
          requestAnimationFrame(()=>{
            if(host.isConnected&&!viewport.cancelled)alignSlideViewport(viewport);
            controller?.abort();
          });
        }
      };
      import('./met-slides.js?v=thumb-horizontal1').then(m=>{if(host.isConnected)m.mountMetSlide(host,deck,current,releaseHeight,(target,preview)=>goSlide(target,'preview',preview),viewport);}).catch(()=>{if(host.isConnected){host.textContent='講義閱讀器無法載入，請重新整理或檢查網路。';releaseHeight();}});
      panel.append(slideNav('top'));
      const pageNote=deck.pageNotes?.[current];
      if(pageNote){
        const box=el('section',null,'panel met-slide-card');
        box.append(el('h3',pageNote.title));
        if(pageNote.translation || pageNote.translationParagraphs?.length){
          box.append(el('h4','Translation｜繁體中文翻譯'));
          const sentences=(Array.isArray(pageNote.translationParagraphs)&&pageNote.translationParagraphs.length
            ? pageNote.translationParagraphs.map(String)
            : String(pageNote.translation||'').split(/\n+/).flatMap(line=>line.match(/[^。！？；]+[。！？；]*|[。！？；]+/g)||[])).map(t=>t.trim()).filter(Boolean);
          if(sentences.length){
            const list=el('ul',null,'met-translation-list');
            list.style.listStyleType='disc';list.style.paddingInlineStart='1.45em';list.style.margin='0.65em 0 1em';list.style.lineHeight='1.75';
            for(const sentence of sentences){
              const item=el('li',sentence);item.style.margin='0.45em 0';item.style.whiteSpace='pre-line';list.append(item);
            }
            box.append(list);
          }
        }
        if(pageNote.explanation){
          box.append(el('h4','Explanation｜原理與考點'));
          const text=el('p',pageNote.explanation);text.style.whiteSpace='pre-line';box.append(text);
        }
        if(Array.isArray(pageNote.rows)&&pageNote.rows.length){
          const table=el('table');table.style.width='100%';table.style.borderCollapse='collapse';table.style.tableLayout='auto';
          const head=el('thead'), header=el('tr');
          for(const value of ['Code','English','中文']){const cell=el('th',value);cell.scope='col';cell.style.textAlign='left';cell.style.padding='8px 6px';header.append(cell);}
          head.append(header);table.append(head);
          const body=el('tbody');
          for(const values of pageNote.rows||[]){
            const row=el('tr');for(const [i,value] of values.entries()){const cell=el(i===0?'th':'td',value);if(i===0)cell.scope='row';cell.style.textAlign='left';cell.style.verticalAlign='top';cell.style.padding='8px 6px';cell.style.borderTop='1px solid var(--line)';cell.style.overflowWrap='anywhere';row.append(cell);}body.append(row);
          }
          table.append(body);box.append(table);
        }
        if(pageNote.summary)box.append(el('p',pageNote.summary));
        if(pageNote.source)box.append(el('p','出處：'+pageNote.source,'muted'));
        panel.append(box);
      }
      panel.append(el('h2','本頁練習','met-slide-question-heading'));
    }else if(deckIndex!==-1){
      panel.append(el('p','先在心中作答，再點選右側答案與解析自行核對。','muted'));
    }
    const status=el('p','','muted'); status.setAttribute('role','status'); panel.append(status);
    const controls=el('div',null,'quiz-actions'); if(!slideMode)panel.append(controls);
    const select=el('select'); select.setAttribute('aria-label','題型篩選');
    for(const [v,t] of [['all','全部題目'],['choice','選擇題'],['fill','填充題'],['short','簡答題']]) { const o=el('option',t); o.value=v; select.append(o); }
    select.value=filter; select.onchange=()=>{filter=select.value;page=1;practice();};
    controls.append(select,btn('重新練習',()=>{for(const q of bank) reviewed.delete(key(q));rows.clear();page=1;practice();}));
    const items=slideMode?bank.filter(q=>questionPage(q)===slidePage):bank.filter(q=>filter==='all'||(filter==='review'?(mastery[key(q)]==='no'):type(q)===filter));
    const pages = slideMode?1:Math.ceil(items.length / pageSize);
    page = Math.min(page, pages || 1);
    const start = slideMode?0:(page - 1) * pageSize;
    const visible = slideMode?items:items.slice(start, start + pageSize);
    function pagination(position) {
      if(slideMode){if(position==='下方')panel.append(slideNav('bottom'));return;}
      if (!pages) return;
      const bar = el('div', null, 'met-pages');
      bar.setAttribute('role', 'navigation');
      bar.setAttribute('aria-label', position + '分頁');
      function link(label, target) {
        const current = target === page;
        const button = btn(label, () => {
          page = target;
          practice();
          status.tabIndex = -1;
          status.focus({preventScroll:true});
          panel.scrollIntoView({block:'start'});
        }, current ? 'button' : 'button secondary');
        button.disabled = current || target < 1 || target > pages;
        if (current) button.setAttribute('aria-current', 'page');
        bar.append(button);
      }
      link('上一頁', page - 1);
      for (let n = 1; n <= pages; n++) link(String(n), n);
      link('下一頁', page + 1);
      if (position === '上方') controls.before(bar);
      else panel.append(bar);
    }
    const range = items.length ? '第 '+page+' / '+pages+' 頁 · 第 '+(start+1)+'–'+(start+visible.length)+' 題' : '沒有題目';
    const summary = el('strong', range+'（共 '+items.length+' 題，每頁 10 題）','met-range');
    if(!slideMode)controls.before(summary);
    pagination('上方');
    if(slideMode){
      const current=slidePage;
      if(items.length)panel.append(el('p','本頁 '+items.length+' 題。跨頁考點集中在來源的第一頁。','muted'),btn('重練本頁',()=>{for(const q of items){reviewed.delete(key(q));rows.delete(q);}practice();}));
      const shared=[...new Set(bank.filter(q=>questionPage(q)<current&&lastQuestionPage(q)>=current).map(questionPage))];
      for(const p of shared)panel.append(btn('共用跨頁考題：前往 PDF p.'+p,()=>goSlide(p)));
      if(!items.length&&!shared.length)panel.append(el('p','此頁目前沒有獨立題目（尚待補題或無新增考點），仍可閱讀原始講義後前往下一張。','muted'));
    }else if (!items.length) panel.append(el('p','目前沒有符合的題目。','muted'));
    refresh=()=>{status.textContent='本題庫 '+bank.length+' 題｜已查看答案 '+bank.filter(q=>reviewed.has(key(q))).length;};
    refresh();
    for(const [offset,q] of visible.entries()){
      if (rows.has(q)) {
        panel.append(rows.get(q));
        continue;
      }
      const i = start + offset;
      const row=el('article',null,'panel met-self-question');
      const k=key(q), t=type(q);
      const questionMeta=el('p','第 '+(i+1)+' 題｜'+({choice:'選擇題',fill:'填充題',short:'簡答題'}[t]||t)+(q.source?'｜'+q.source:''),'muted');
      if(q.important){
        const star=el('span','★');star.style.color='#d59a27';star.style.marginInlineEnd='0.4em';star.setAttribute('aria-label','重點');questionMeta.prepend(star);
      }
      const questionHead=el('div',null,'met-question-head');questionHead.append(questionMeta);
      row.append(questionHead,el('h3',q.prompt));
      if(q.translation)row.append(el('p',q.translation));
      function appendSymbolFigures(container,questionOnly=false) {
        if(!Array.isArray(q.symbols)||!q.symbols.length)return;
        const group=el('div'); group.style.display='flex'; group.style.flexWrap='wrap'; group.style.gap='12px';group.style.margin='12px 0';
        for(const symbol of q.symbols){
          if(typeof symbol.src!=='string'||!symbol.src.startsWith('data:image/svg+xml;charset=utf-8,'))continue;
          const fig=el('figure'); fig.style.margin='0';fig.style.padding='12px';fig.style.border='1px solid #c6d4d0';fig.style.borderRadius='10px';fig.style.textAlign='center';fig.style.minWidth='100px';
          const img=el('img'); img.src=symbol.src; img.alt=questionOnly?'Weather symbol to identify':displayMetText(symbol.label);img.width=100;img.height=100;img.style.background='white';img.style.borderRadius='6px';img.style.objectFit='contain';fig.append(img);
          if(!questionOnly){
            fig.append(el('figcaption',symbol.code+' — '+symbol.label));
            if(symbol.url==='https://aviationweather.gov/gfa/help/#symbols'){
              const link=el('a','AWC 官方符號表','inline-source');link.href=symbol.url;link.target='_blank';link.rel='noopener noreferrer';fig.append(link);
            }else if(symbol.reference)fig.append(el('p',symbol.reference,'muted'));
          }
          group.append(fig);
        }
        container.append(group);
      }
      if(q.symbol_question)appendSymbolFigures(row,true);
      const answer=el('div',null,'panel met-self-answer'); answer.hidden=true; answer.style.whiteSpace='pre-wrap';
      answer.id='met-answer-'+deckIndex+'-'+bank.indexOf(q);
      answer.append(el('strong','Answer｜英文答案'),el('p',(q.answers||[]).join(' ／ ')||''),el('strong','Explanation｜中文解析'),el('p',q.note||''));
      if(Array.isArray(q.symbols)&&q.symbols.length){answer.append(el('strong','Symbol｜圖示答案'));appendSymbolFigures(answer);}
      if(q.original)answer.append(el('strong','Original Text｜教材原文'),el('p',q.original));
      if(q.source)answer.append(el('p','出處：'+q.source,'muted'));
      const review=btn('＋ 複習',()=>{try{const items=JSON.parse(localStorage.getItem('flight-subject-review-v1')||'{}');const id='MET:'+k;if(items[id])delete items[id];else items[id]={subject:'MET',deck:String(q.source||'MET').match(/PPT\s*\d+/i)?.[0]||'MET 練習',page:questionPage(q),prompt:q.prompt,translation:q.translation,answers:q.answers||[],note:q.note,source:q.source,symbols:q.symbols};localStorage.setItem('flight-subject-review-v1',JSON.stringify(items));refreshReview();}catch{alert('無法儲存複習列表');}},'button secondary');
      function refreshReview(){try{review.textContent=JSON.parse(localStorage.getItem('flight-subject-review-v1')||'{}')['MET:'+k]?'✓ 已加入':'＋ 複習';}catch{}}refreshReview();
      const reveal=btn('顯示答案',()=>toggleAnswer(answer.hidden),'button secondary met-answer-toggle');
      reveal.setAttribute('aria-expanded','false');reveal.setAttribute('aria-controls',answer.id);
      const actions=el('div');actions.style.cssText='display:flex;gap:8px;flex-wrap:wrap;justify-content:flex-end;';actions.append(review,reveal);questionHead.append(actions);
      function toggleAnswer(open){answer.hidden=!open;reveal.textContent=open?'收合答案':'顯示答案';reveal.setAttribute('aria-expanded',String(open));if(open){reviewed.add(k);refresh();}}
      if(t==='choice'){
        const group=el('div',null,'met-self-options');
        for(const [j,opt] of (q.options||[]).entries())group.append(el('div',String.fromCharCode(65+j)+'. '+displayMetText(opt)));
        row.append(group);
      }
      rows.set(q,row);
      row.append(answer);panel.append(row);
    }
    pagination('下方');
    if(slideMode&&viewport){
      alignSlideViewport(viewport);
    }
  }
  menu();
}
