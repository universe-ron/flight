// Standalone POF practice module; no MET state or data is mutated.
export function equivalent(a,b){const canonical=v=>String(v).normalize('NFKC').trim().toLowerCase().replace(/−/g,'-').replace(/^\+/,'').replace(/\s*([;,，；:])\s*/g,(_m,c)=>c===':'?':':';').replace(/\s+/g,' ');let x=canonical(a),y=canonical(b);if(x===y)return true;const unit=s=>s.match(/\b(kias|ktas|kts|kt)\b/)?.[1];if(unit(x)&&unit(y)&&unit(x)!==unit(y)&&!(['kt','kts'].includes(unit(x))&&['kt','kts'].includes(unit(y))))return false;const number=s=>{if(!/^-?\d+(?:\.\d+)?(?::\d+(?:\.\d+)?)?(?:\s*(?:kias|kt|kts|ktas|times|x))?$/.test(s))return null;const parts=s.replace(/\s*(?:kias|kt|kts|ktas|times|x)$/,'').split(':').map(Number);return parts.length===2?(parts[1]?parts[0]/parts[1]:null):parts[0];};const nx=number(x),ny=number(y);return nx!==null&&ny!==null&&Math.abs(nx-ny)<=1e-6*Math.max(1,Math.abs(nx));}
export async function renderPof(app,isCurrent) {
  app.innerHTML = '<section class="panel met-practice"><p role="status">正在讀取 POF 題庫…</p></section>';
  const panel = app.firstElementChild;
  try {
    const [response, quizResponse,formulaData] = await Promise.all([
      fetch('./assets/pof.json?v='+Date.now(),{cache:'no-store'}),
      fetch('./assets/pof-quizzes.json?v='+Date.now(),{cache:'no-store'}),
      fetch('./assets/pof-formulas.json?v=1',{cache:'no-store'}).then(r=>r.ok?r.json():null).catch(()=>null)
    ]);
    if (!response.ok || !quizResponse.ok) throw Error();
    const [bank,quizDecks] = await Promise.all([response.json(),quizResponse.json()]);
    if (!Array.isArray(bank) || !bank.length || !Array.isArray(quizDecks)) throw Error();
    if (isCurrent()) showPof(panel,bank,quizDecks,formulaData);
  } catch (error) {
    if (!isCurrent()) return;
    panel.replaceChildren();
    const message=document.createElement('p');message.setAttribute('role','status');message.textContent='無法讀取題庫，請重試。';
    const retry=document.createElement('button');retry.type='button';retry.className='button';retry.textContent='重新載入';retry.onclick=()=>renderPof(app,isCurrent);
    panel.append(message,retry);
  }
}

function showPof(panel,allBank,quizDecks,formulaData) {
  let bank=allBank, deckIndex=-1;
  
  const key = q => q.id || q.prompt;
  const type = q => q.type || (q.prompt.includes('___') ? 'fill' : 'short');
  let mastery = {}, storedResults = {};
  try { mastery = JSON.parse(localStorage.getItem('flight-pof-mastery-v1') || '{}') || {}; } catch {}
  try { storedResults=JSON.parse(localStorage.getItem('flight-pof-results-v1')||'{}')||{}; } catch {}
  const save = () => { try { localStorage.setItem('flight-pof-mastery-v1',JSON.stringify(mastery)); localStorage.setItem('flight-pof-results-v1',JSON.stringify(Object.fromEntries(results))); } catch { panel.dataset.storageWarning='true'; } };
  const el = (tag, text, cls) => { const node=document.createElement(tag); if(text!=null) node.textContent=text; if(cls) node.className=cls; return node; };
  const btn = (text, action, cls='button secondary') => { const b=el('button',text,cls); b.type='button'; b.onclick=action; return b; };
  const results = new Map(Object.entries(storedResults).filter(([k,v])=>typeof v==='boolean'));
  const rows = new Map();
  const pageSize = 10;
  let filter='all', chapter='all', page=1, refresh;
  function openDeck(index) {
    deckIndex=index;
    bank=index===-1?allBank:quizDecks[index].questions.filter(q=>!q.unavailable);
    filter='all'; chapter='all'; page=1; rows.clear(); practice();
  }
  const deckLabel=i=>'練習 '+String.fromCharCode(65+i);
  function menu() {
    panel.replaceChildren();
    panel.append(el('div','POF · PRINCIPLES OF FLIGHT','eyebrow'),el('h1','航空原理練習'));
    const section=el('section',null,'panel');
    section.style.marginTop='24px';
    section.append(el('h2','第一部分｜綜合練習'),el('p','選擇各組練習，獨立作答與核對。','muted'));
    for(const [i,deck] of quizDecks.entries()){
      const count=deck.questions.filter(q=>!q.unavailable).length;
      const line=el('div',null,'quiz-actions');
      line.style.margin='12px 0';
      const b=btn(deckLabel(i)+' · '+count+' 題 →',()=>openDeck(i),'button secondary');
      b.style.width='100%';b.style.textAlign='left';line.append(b);section.append(line);
    }
    const cumulative=el('section',null,'panel');cumulative.style.marginTop='24px';
    cumulative.append(el('h2','第二部分｜累積練習題庫'),el('p','保留原有題目與熟練度，後續新練習仍加到此處。','muted'),btn('全部累積題目 · '+allBank.length+' 題 →',()=>openDeck(-1),'button'));
    const pageStudy=el('section',null,'panel');pageStudy.style.marginTop='24px';
    const studyButton=btn('開啟逐頁學習 · Ch.1–8 →',async()=>{
      try{const m=await import('./pof-pages.js?v=3');if(panel.isConnected)m.renderPofPages(panel,menu,quizDecks);}
      catch{if(panel.isConnected)pageStudy.append(el('p','無法載入逐頁學習，請稍後重試。','muted'));}
    },'button');
    pageStudy.append(el('h2','第三部分｜逐頁知識學習與確認'),el('p','依 9 份上課講義的實際 PDF 頁碼逐頁學習，確認重點並追蹤熟練度。','muted'),studyButton);
    panel.append(section,cumulative,pageStudy);
  }
  function practice() {
    panel.replaceChildren();
    panel.append(el('div','POF · PRINCIPLES OF FLIGHT','eyebrow'),btn('← 返回 POF 分類',menu),el('h1',deckIndex===-1?'累積練習題庫':deckLabel(deckIndex)));
    if(deckIndex!==-1){
      const missing=quizDecks[deckIndex].questions.filter(q=>q.unavailable);
      if(missing.length) panel.append(el('p','暫不開放（原圖缺失／直接教材未核對）：'+missing.map(q=>'Q'+q.number).join('、')+'（僅保留題號，不計分）','muted'));
      panel.append(el('p','原題順序不變；簡答、圖示及題幹不完整題以自我核對為主。','muted'));
    }
    const status=el('p','','muted'); status.setAttribute('role','status'); panel.append(status);
    const controls=el('div',null,'quiz-actions'); panel.append(controls);
    const select=el('select'); select.setAttribute('aria-label','題型篩選');
    for(const [v,t] of [['all','全部題目'],['choice','選擇題'],['fill','填充題'],['short','簡答題'],['drawing','繪圖題'],['review','需要複習'],['mastered','已熟練'],['unmarked','尚未標記']]) { const o=el('option',t); o.value=v; select.append(o); }
    select.value=filter; select.onchange=()=>{filter=select.value;page=1;practice();};
    const chapterSelect=el('select');chapterSelect.setAttribute('aria-label','教材章節篩選');for (const [v,t] of [['all','所有章節'],['1','Ch.1 Basics'],['2','Ch.2(a) Aerodynamics'],['2b','Ch.2(b) Lift and drag'],['3','Ch.3 High-lift devices'],['4','Ch.4 Controls'],['5','Ch.5 Stability'],['6','Ch.6 Stall'],['7','Ch.7 Maneuvers']]) { const o=el('option',t);o.value=v;chapterSelect.append(o); } chapterSelect.value=chapter;chapterSelect.onchange=()=>{chapter=chapterSelect.value;page=1;practice();};controls.append(select,chapterSelect,btn('重新練習',()=>{if(!confirm('清除本分類的答對／答錯紀錄？熟練度會保留。'))return;for(const q of bank) results.delete(key(q));save();rows.clear();page=1;practice();}));
    const items=bank.filter(q=>(chapter==='all'||q.chapter===chapter)&&(filter==='all'||(filter==='review'?(mastery[key(q)]==='no'||(results.get(key(q))===false&&mastery[key(q)]!=='yes')):filter==='mastered'?mastery[key(q)]==='yes':filter==='unmarked'?!mastery[key(q)]:type(q)===filter)));
    const pages = Math.ceil(items.length / pageSize);
    page = Math.min(page, pages || 1);
    const start = (page - 1) * pageSize;
    const visible = items.slice(start, start + pageSize);
    function pagination(position) {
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
    controls.before(summary);
    pagination('上方');
    if (!items.length) panel.append(el('p','目前沒有符合的題目。','muted'));
    refresh=()=>{status.textContent='本題庫 '+bank.length+' 題｜已作答 '+bank.filter(q=>results.has(key(q))).length+'｜答對 '+bank.filter(q=>results.get(key(q))===true).length+'｜已熟練 '+bank.filter(q=>mastery[key(q)]==='yes').length+(panel.dataset.storageWarning?'｜無法儲存本機紀錄':'');};
    refresh();
    for(const [offset,q] of visible.entries()){
      if (rows.has(q)) {
        panel.append(rows.get(q));
        continue;
      }
      const i = start + offset;
      const row=el('article',null,'panel'); row.style.marginTop='16px'; row.style.padding='16px';
      const k=key(q), t=type(q);
      const meta=el('p','第 '+(q.number||i+1)+' 題｜'+({choice:'選擇題',fill:'填充題',short:'簡答題',drawing:'繪圖題'}[t]||t)+(deckIndex===-1&&q.kind?'｜'+q.kind:''),'muted');
      if(deckIndex!==-1){const star=el('span',' ★');star.style.cssText='color:#d99b18;font-weight:700;';star.setAttribute('aria-label','重點');meta.append(star);}
      row.append(meta,el('h3',q.prompt));
      if(q.translation)row.append(el('p',q.translation)); if(q.completion)row.append(el('p','補全說明：'+q.completion,'muted')); if(q.source)row.append(el('p','出處｜上課講義：'+q.source,'muted'));
      const feedback=el('p'); feedback.setAttribute('role','status'); if(results.has(k)){feedback.className=results.get(k)?'met-ok':'met-error';feedback.textContent=results.get(k)?'上次作答：正確':'上次作答：需複習';}
      const answer=el('div',null,'panel'); answer.hidden=true; answer.style.whiteSpace='pre-wrap';
      answer.append(el('strong','Answer｜英文答案'),el('p',q.answers?.[0]||''));
      const formulaIds=formulaData?.byQuestion?.[q.id];
      if(Array.isArray(formulaIds)&&formulaIds.length){
        const group=el('section');group.style.margin='14px 0';group.append(el('strong','Formula｜上課講義公式／圖表'));
        for(const id of formulaIds){
          const image=formulaData?.images?.[id];if(!image?.src?.startsWith('data:image/png;base64,'))continue;
          const figure=el('figure');figure.style.margin='12px 0';figure.style.padding='10px';figure.style.border='1px solid #dfe7e2';figure.style.borderRadius='8px';figure.style.background='#fff';
          const img=el('img');img.src=image.src;img.alt=image.label;img.loading='lazy';img.decoding='async';img.style.display='block';img.style.width=Math.min(620,Math.max(190,Math.round(image.width/1.5)))+'px';img.style.maxWidth='100%';img.style.height='auto';
          figure.append(img,el('figcaption',image.label+' · '+image.source,'muted'));group.append(figure);
        }answer.append(group);
      }answer.append(el('strong','Explanation｜中文解析'),el('p',q.note||''));
      if(q.diagram?.src?.startsWith('data:image/svg+xml;charset=utf-8,')){const figure=el('figure');figure.style.margin='12px 0';const img=el('img');img.src=q.diagram.src;img.alt=q.diagram.label;img.style.width='100%';img.style.maxWidth='620px';img.style.height='auto';img.style.display='block';figure.append(img,el('figcaption',q.diagram.label,'muted'));answer.append(figure);}
      if(q.original)answer.append(el('strong','Original Text｜教材原文、公式或圖表標題'),el('p',q.original));
      if(q.source)answer.append(el('p','Source｜'+q.source,'muted'));
      const marks=el('div',null,'quiz-actions');
      const mark=el('span',mastery[k]==='yes'?'已熟練':mastery[k]==='no'?'需要複習':'尚未標記','muted');
      for(const [v,label] of [['no','需要複習'],['yes','已熟練']])marks.append(btn(label,()=>{mastery[k]=v;save();mark.textContent=label;refresh();}));
      marks.append(mark);row.append(marks);
      const reveal=btn('顯示答案與解析',()=>{answer.hidden=!answer.hidden;reveal.textContent=answer.hidden?'顯示答案與解析':'隱藏答案';});
      function check(value){const ok=(q.answers||[]).some(a=>equivalent(a,value));results.set(k,ok);save();feedback.className=ok?'met-ok':'met-error';feedback.textContent=ok?'✓ Correct — 正確':'✗ Incorrect — 再複習';answer.hidden=false;reveal.textContent='隱藏答案';if(!ok){mastery[k]='no';save();mark.textContent='需要複習';}refresh();}
      if(t==='choice'){
        const group=el('div'); for(const [j,opt] of (q.options||[]).entries()){const label=el('label');label.style.display='block';label.style.margin='10px 0';const radio=el('input');radio.type='radio';radio.name='pof-choice-'+k;radio.value=opt;radio.style.width='auto';radio.onchange=()=>check(opt);label.append(radio,' '+String.fromCharCode(65+j)+'. '+opt);group.append(label);}row.append(group);
      }else if(t==='fill'){
        const form=el('form');const input=el('input');input.autocomplete='off';input.spellcheck=false;input.style.width='min(100%, 28em)';input.placeholder=q.multi?'多個答案請以分號 ; 隔開':'輸入英文答案或數值';input.setAttribute('aria-label','填充答案');const submit=el('button','確認答案','button');submit.type='submit';form.append(input,submit);form.onsubmit=e=>{e.preventDefault();if(input.value.trim())check(input.value);};row.append(form);
      }else {row.append(el('p',t==='drawing'?'先在紙上畫圖，再揭曉對照。':'先口頭作答，再揭曉對照。','muted'));const self=el('div',null,'quiz-actions'); self.append(btn('自評：答對',()=>{results.set(k,true);save();feedback.className='met-ok';feedback.textContent='✓ 自評正確';refresh();}),btn('自評：答錯',()=>{results.set(k,false);mastery[k]='no';save();mark.textContent='需要複習';feedback.className='met-error';feedback.textContent='需複習';refresh();}));answer.append(self);}
      rows.set(q,row);
      row.append(feedback,reveal,answer);panel.append(row);
    }
    pagination('下方');
  }
  menu();
}
