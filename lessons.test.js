import {caaMplDocuments} from './caa-mpl.js';
import {caaIrDocuments} from './caa-ir.js';
import {caaAtplDocuments} from './caa-atpl.js';
import {caaCplDocuments} from './caa-cpl.js';
import * as caaStore from './caa-state.js';
import {studyDocuments,cleanStudyState,chapterProgress} from './study.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
import {lessons,annexes} from './lessons.js';
import {tracks,sources,questions,pool,score} from './data.js';
import {caaA13,caaA14,caaDocuments} from './caa.js';
import * as caaUI from './caa-ui.js';
test('every article has substantial text, valid citations and working quiz references',()=>{assert.equal(new Set(lessons.map(l=>l.id)).size,lessons.length);for(const l of lessons){assert.ok(l.sections.length>=3);assert.ok(l.sections.every(s=>s.text.length>70&&l.refs[s.ref]));assert.ok(l.refs.every(r=>new URL(r.url).protocol==='https:'&&r.version&&r.checked));assert.ok(l.questionIds.every(id=>questions.some(q=>q.id===id)));}});
const caaExamDocuments=[...caaDocuments,...caaCplDocuments,...caaAtplDocuments,...caaIrDocuments,...caaMplDocuments];
test('METAR opens interactive groups and ATIS grades and resets a copy exercise', () => {
  const {element, events} = environment('#lesson/metar-taiwan');
  const html = element('#app').innerHTML;
  assert.match(html, /<summary><code>R05L\/1000U<\/code><\/summary>/);
  assert.match(html, /<details open><summary>本篇目錄/);
  assert.match(html, /330V030/);
  assert.equal((html.match(/<audio controls/g) || []).length, 5);
  assert.equal((html.match(/<fieldset data-atis-field>/g) || []).length, 70);
  assert.equal((html.match(/type="radio"/g) || []).length, 210);
  const groups = [{open: false}, {open: true}];
  element('#metar-decoder').querySelectorAll = () => groups;
  events['app:click']({target: {closest: () => ({dataset: {metarOpen: 'true'}})}});
  assert.ok(groups.every(group => group.open));
  events['app:click']({target: {closest: () => ({dataset: {metarOpen: 'false'}})}});
  assert.ok(groups.every(group => !group.open));
  const answers = ['Evergreen','Bravo','16:30 UTC','ILS RWY 04','04','050°','12 kt','22 kt','1 SM','小雨、輕霧','BKN 800 ft AGL','19°C','18°C','29.92 inHg'];
  const feedback = {textContent: ''};
  const form = {
    dataset: {atisClip: '0'},
    querySelector: () => feedback,
    elements: {namedItem: name => ({value: answers[Number(name.split('-')[1])]})}
  };
  events['app:submit']({target: form, preventDefault() {}});
  assert.match(feedback.textContent, /13／14.*高度表設定/);
  answers[13] = '30.00 inHg';
  events['app:submit']({target: form, preventDefault() {}});
  assert.match(feedback.textContent, /14／14/);
  events['app:reset']({target: form});
  assert.equal(feedback.textContent, '');
});
function environment(hash,existing,chapterStored){const elements=new Map(),events={};const element=id=>{if(!elements.has(id))elements.set(id,{innerHTML:'',textContent:'',value:id==='#lesson-track'?'all':id==='#lesson-subject'?'all':'',validity:{valid:true},addEventListener:(type,fn)=>{const key='app:'+type,previous=events[key];events[key]=event=>{previous?.(event);fn(event);};},insertAdjacentHTML(){}});return elements.get(id);};const stored=new Map([['flightdeck.v1',existing],['flightdeck.study.v1',chapterStored]]);const context={studyDocuments,cleanStudyState,chapterProgress,lessons,annexes,tracks,sources,questions,pool,score,caaA13,caaA14,caaDocuments:caaExamDocuments,caaUI,caaStore,document:{querySelector:element,querySelectorAll:()=>[],addEventListener:(type,fn)=>{const previous=events[type];events[type]=event=>{previous?.(event);fn(event);};}},location:{hash},localStorage:{getItem:key=>stored.get(key)??null,setItem:(key,value)=>{stored.set(key,value);}},window:{addEventListener:(type,fn)=>{const previous=events[type];events[type]=event=>{previous?.(event);fn(event);};},scrollTo(){}},setInterval:()=>1,clearInterval(){},console};vm.createContext(context);vm.runInContext(readFileSync('app.js','utf8').replace(/^import .*;$/gm,''),context);return {context,element,events,stored:()=>JSON.parse(stored.get('flightdeck.v1')),studyStored:()=>JSON.parse(stored.get('flightdeck.study.v1')||'null')};}
test('article routes render sources; old quiz history survives read-progress migration',()=>{const old=JSON.stringify({track:'FAA',attempts:[{id:'i1',correct:true}],wrong:[]});const env=environment('#lesson/angle-of-attack',old);assert.match(env.element('#app').innerHTML,/官方來源與版本/);assert.equal(env.stored().attempts.length,1);env.events.click({target:{closest:()=>({dataset:{read:'angle-of-attack'}})}});assert.deepEqual(env.stored().read,['angle-of-attack']);const reload=environment('#learn',JSON.stringify(env.stored()));assert.match(reload.element('#app').innerHTML,new RegExp(`已讀 1 / ${lessons.length}`));});
test('article quiz launches matching questions and unknown article has recovery link',()=>{const env=environment('#lesson/angle-of-attack');env.events.click({target:{closest:()=>({dataset:{lessonQuiz:'angle-of-attack'}})}});assert.match(env.element('#app').innerHTML,/迎角（Angle of attack）/);assert.match(environment('#lesson/missing').element('#app').innerHTML,/返回學習教室/);});
test('navigation calculator handles example and nonpositive groundspeed',()=>{const env=environment('#learn');for(const [id,value] of [['tas','100'],['wind','20'],['distance','60']])env.element('#'+id).value=value;vm.runInContext('calculate()',env.context);assert.match(env.element('#calc-result').textContent,/80.0 kt.*45.0 分鐘/);env.element('#wind').value='100';vm.runInContext('calculate()',env.context);assert.match(env.element('#calc-result').textContent,/地速需大於 0/);});
test('expanded lessons render goals, misconceptions, self checks and correct chapter quizzes',()=>{for(const l of lessons.filter(l=>l.objectives)){const env=environment('#lesson/'+l.id);const html=env.element('#app').innerHTML;assert.ok(html.includes(l.objectives[0]));assert.ok(html.includes(l.selfCheck.question));assert.ok(html.includes(l.misconception.correction));assert.ok(html.includes(l.refs[0].url));env.events.click({target:{closest:()=>({dataset:{lessonQuiz:l.id}})}});const q=questions.find(q=>q.id===l.questionIds[0]);assert.ok(env.element('#app').innerHTML.includes(q.title));}});
test('learning filters combine jurisdiction, subject and article body search',()=>{const env=environment('#learn');env.element('#lesson-track').value='TW';env.element('#lesson-subject').value='航空氣象';env.element('#lesson-search').value='';vm.runInContext('filterLessons()',env.context);assert.match(env.element('#lesson-grid').innerHTML,/溫度、露點與霧/);assert.doesNotMatch(env.element('#lesson-grid').innerHTML,/逐段讀 METAR/);env.element('#lesson-track').value='FAA';env.element('#lesson-search').value='A2992';vm.runInContext('filterLessons()',env.context);assert.match(env.element('#lesson-grid').innerHTML,/逐段讀 METAR/);assert.match(env.element('#lesson-grid').innerHTML,/metar-taiwan/);assert.match(env.element('#lesson-count').textContent,/2 篇/);env.element('#lesson-search').value='zzzz-no-match';vm.runInContext('filterLessons()',env.context);assert.match(env.element('#lesson-grid').innerHTML,/沒有符合的文章/);});
test('ICAO atlas covers all 19 annexes independently of selected track',()=>{assert.deepEqual(annexes.map(a=>a.number),Array.from({length:19},(_,i)=>i+1));const env=environment('#icao',JSON.stringify({track:'TW',attempts:[],wrong:[]}));assert.match(env.element('#app').innerHTML,/ANNEX 19/);assert.match(env.element('#app').innerHTML,/ICAO 全文教材/);env.element('#annex-group').value='all';env.element('#annex-search').value='Aerodromes';vm.runInContext('filterAnnexes()',env.context);assert.match(env.element('#annex-grid').innerHTML,/ANNEX 14/);assert.doesNotMatch(env.element('#annex-grid').innerHTML,/ANNEX 1<\/span>/);const guide=environment('#icao/icao-foundations');assert.match(guide.element('#app').innerHTML,/返回ICAO 知識專區/);guide.events.click({target:{closest:()=>({dataset:{read:'icao-foundations'}})}});assert.ok(guide.stored().read.includes('icao-foundations'));});
test('chapter navigation, notes and completion keep the original quiz history intact',()=>{const existing=JSON.stringify({track:'TW',attempts:[{id:'t1',correct:true}],wrong:['t2']});const env=environment('#chapter/smm4-1',existing);assert.match(env.element('#app').innerHTML,/官方唯讀文件/);assert.match(env.element('#app').innerHTML,/#chapter\/smm4-2/);env.events['app:input']({target:{id:'study-notes',dataset:{chapter:'smm4-1'},value:'<script>example</script>我的筆記'}});env.events.click({target:{closest:()=>({dataset:{studyRead:'smm4-1'}})}});const c=studyDocuments[0].chapters[0];env.events.click({target:{closest:()=>({dataset:{studyChapter:c.id,studyAnswer:String(c.answer)}})}});assert.match(env.element('#app').innerHTML,/本章閱讀與情境檢核已完成/);assert.match(env.element('#app').innerHTML,/&lt;script&gt;example&lt;\/script&gt;/);assert.ok(env.studyStored().read.includes(c.id));assert.equal(env.studyStored().notes[c.id],'<script>example</script>我的筆記');assert.equal(env.stored().attempts.length,1);assert.deepEqual(env.stored().wrong,['t2']);assert.match(environment('#chapter/missing').element('#app').innerHTML,/找不到這份文件或章節/);assert.match(environment('#document/smm4').element('#app').innerHTML,/0 \/ 9/);});

test('chapter notes and completed state restore after reload',()=>{const c=studyDocuments[0].chapters[0];const saved=JSON.stringify({read:[c.id],answers:{[c.id]:c.answer},notes:{[c.id]:'下次複習這個例子'}});const env=environment('#chapter/'+c.id,undefined,saved);assert.match(env.element('#app').innerHTML,/下次複習這個例子/);assert.match(env.element('#app').innerHTML,/本章閱讀與情境檢核已完成/);assert.match(environment('#document/smm4',undefined,saved).element('#app').innerHTML,/1 \/ 9/);});

test('PHAK entry and all chapters render FAA material without ICAO reader labels',()=>{
 const d=studyDocuments.find(d=>d.id==='phak25c');
 for(const route of ['#phak','#document/phak25c']){
  const env=environment(route);assert.equal(env.element('#page-name').textContent,'PHAK 飛行知識');
  assert.match(env.element('#app').innerHTML,/0 \/ 17/);assert.match(env.element('#app').innerHTML,/#chapter\/phak25c-17/);
 }
 for(const c of d.chapters){
  const env=environment('#chapter/'+c.id),html=env.element('#app').innerHTML;
  assert.equal(env.element('#page-name').textContent,'PHAK 飛行知識');
  assert.ok(html.includes(c.reader));assert.ok(html.includes(c.detailSections[4].title));
  assert.ok(html.includes(c.detailSections[0].locator));assert.match(html,/本章 FAA 原文 PDF/);
  assert.doesNotMatch(html,/ICAO 官方補充|唯讀文件|ICAO 官方文件/);
  if(c.number>1)assert.ok(html.includes('#chapter/phak25c-'+(c.number-1)));
  if(c.number<17)assert.ok(html.includes('#chapter/phak25c-'+(c.number+1)));
 }
 const library=environment('#documents');assert.equal(library.element('#page-name').textContent,'官方文件學習庫');
 assert.match(library.element('#app').innerHTML,/PHAK/);assert.match(library.element('#app').innerHTML,/Doc 9859/);
 assert.match(environment('#learn').element('#app').innerHTML,/#phak/);
});
test('PHAK read, answer and note changes preserve ICAO records after reload',()=>{
 const a=studyDocuments[0].chapters[0],b=studyDocuments.find(d=>d.id==='phak25c').chapters[9];
 const old={read:[a.id],answers:{[a.id]:a.answer},notes:{[a.id]:'保留 ICAO'}};
 const env=environment('#chapter/'+b.id,undefined,JSON.stringify(old));
 env.events['app:input']({target:{id:'study-notes',dataset:{chapter:b.id},value:'重心＝總力矩÷總重量'}});
 env.events.click({target:{closest:()=>({dataset:{studyRead:b.id}})}});
 env.events.click({target:{closest:()=>({dataset:{studyChapter:b.id,studyAnswer:String(b.answer)}})}});
 const state=env.studyStored();assert.equal(state.notes[a.id],'保留 ICAO');assert.ok(state.read.includes(a.id));
 const reload=environment('#chapter/'+b.id,undefined,JSON.stringify(state));
 assert.match(reload.element('#app').innerHTML,/重心＝總力矩÷總重量/);assert.match(reload.element('#app').innerHTML,/本章閱讀與情境檢核已完成/);
 assert.match(environment('#phak',undefined,JSON.stringify(state)).element('#app').innerHTML,/1 \/ 17/);
});

test('Chapter 1 hierarchical navigation reaches distinct sections and keeps chapter routes intact',()=>{
 const env=environment('#chapter/phak25c-1'),html=env.element('#app').innerHTML;
 assert.match(html,/本章分層目錄 · 54 節/);assert.match(html,/<ol>.*<ol>/s);
 assert.match(html,/Chapter 1 : Introduction to Flying/);
 for(const id of ['sport-privileges','recreational-privileges','medical','dpe-role']){
  const target='detail-phak25c-1-'+id;
  assert.equal(html.split('id="'+target+'"').length-1,1);
  assert.ok(html.includes('data-detail-target="'+target+'"'));
 }
 assert.match(html,/FAA 本節原文 · 1-24/);assert.match(html,/版本與現行資料/);
 let focused=false,scrolled=false;
 env.context.document.getElementById=id=>id==='detail-phak25c-1-medical'?{setAttribute(){},focus(){focused=true;},scrollIntoView(){scrolled=true;}}:null;
 env.events.click({target:{closest:()=>({dataset:{detailTarget:'detail-phak25c-1-medical'}})}});
 assert.ok(focused&&scrolled);assert.equal(env.context.location.hash,'#chapter/phak25c-1');
 const index=environment('#phak').element('#app').innerHTML;
 assert.match(index,/原書目錄逐節講解 · 54 節/);assert.match(index,/原書目錄逐節講解 · 73 節/);assert.equal(index.split("原書目錄逐節講解 · ").length-1,17);assert.doesNotMatch(index,/主題導讀 · 5 個主題/);
});

test('Chapter 2 renders model comparisons, subsection lists and preserves saved completion',()=>{
 const c=studyDocuments.find(d=>d.id==='phak25c').chapters[1];
 const saved=JSON.stringify({read:[c.id],answers:{[c.id]:c.answer},notes:{[c.id]:'第二章原有筆記'}});
 const env=environment('#chapter/'+c.id,undefined,saved),html=env.element('#app').innerHTML;
 assert.match(html,/本章分層目錄 · 60 節/);assert.match(html,/Chapter 2 : Aeronautical Decision-Making/);
 assert.match(html,/<caption>決策工具比較（本站整理）<\/caption>/);
 assert.match(html,/第二章原有筆記/);assert.match(html,/本章閱讀與情境檢核已完成/);
 for(const s of c.detailSections){const target='detail-'+c.id+'-'+s.id;assert.equal(html.split('id="'+target+'"').length-1,1);assert.ok(html.includes('data-detail-target="'+target+'"'));}
 assert.match(html,/FAA 本節原文 · 2-32/);
 assert.ok(html.includes(c.detailSections.find(s=>s.id==='pitfalls').points[11]));
 let reached=false;env.context.document.getElementById=id=>id==='detail-phak25c-2-automation-risk'?{setAttribute(){},focus(){},scrollIntoView(){reached=true;}}:null;
 env.events.click({target:{closest:()=>({dataset:{detailTarget:'detail-phak25c-2-automation-risk'}})}});
 assert.ok(reached);assert.equal(env.context.location.hash,'#chapter/phak25c-2');
});

test('Chapter 3 full outline renders supplemental headings, version note and retained study records',()=>{
 const c=studyDocuments.find(d=>d.id==='phak25c').chapters[2];
 const saved=JSON.stringify({read:[c.id],answers:{[c.id]:c.answer},notes:{[c.id]:'第三章原有筆記'}});
 const env=environment('#chapter/'+c.id,undefined,saved),html=env.element('#app').innerHTML;
 assert.match(html,/Chapter 3 : Aircraft Construction/);assert.match(html,/本章分層目錄 · 30 節/);
 assert.match(html,/補入原文標題/);assert.match(html,/FAA MOSAIC/);assert.match(html,/FAA 本節原文 · 3-13/);
 assert.match(html,/第三章原有筆記/);assert.match(html,/本章閱讀與情境檢核已完成/);
 for(const s of c.detailSections){const target='detail-'+c.id+'-'+s.id;assert.equal(html.split('id="'+target+'"').length-1,1);assert.ok(html.includes('data-detail-target="'+target+'"'));}
 assert.match(environment('#phak').element('#app').innerHTML,/原書目錄逐節講解 · 30 節/);
});

test('Chapter 4 renders all detailed sections and retains existing chapter records',()=>{
 const c=studyDocuments.find(d=>d.id==='phak25c').chapters[3];
 const saved=JSON.stringify({read:[c.id],answers:{[c.id]:c.answer},notes:{[c.id]:'第四章複習筆記'}});
 const env=environment('#chapter/'+c.id,undefined,saved),html=env.element('#app').innerHTML;
 assert.match(html,/Chapter 4 : Principles of Flight/);assert.match(html,/本章分層目錄 · 22 節/);
 assert.match(html,/FAA 本節原文 · 4-9/);assert.match(html,/NASA：Bernoulli and Newton/);
 assert.match(html,/第四章複習筆記/);assert.match(html,/本章閱讀與情境檢核已完成/);
 for(const s of c.detailSections){const target='detail-'+c.id+'-'+s.id;assert.equal(html.split('id="'+target+'"').length-1,1);assert.ok(html.includes('data-detail-target="'+target+'"'));}
 assert.match(environment('#phak').element('#app').innerHTML,/原書目錄逐節講解 · 22 節/);
});

test('Chapter 5 full outline, formula examples and source notes render without losing study history',()=>{
 const c=studyDocuments.find(d=>d.id==='phak25c').chapters[4];
 const saved=JSON.stringify({read:[c.id],answers:{[c.id]:c.answer},notes:{[c.id]:'第五章原有筆記'}});
 const env=environment('#chapter/'+c.id,undefined,saved),html=env.element('#app').innerHTML;
 assert.match(html,/Chapter 5 : Aerodynamics of Flight/);assert.match(html,/本章分層目錄 · 62 節/);
 assert.match(html,/FAA 本節原文 · 5-51/);assert.match(html,/FAA AIM 7-4/);assert.match(html,/70.7 kt/);
 assert.match(html,/第五章原有筆記/);assert.match(html,/本章閱讀與情境檢核已完成/);
 for(const s of c.detailSections){const target='detail-'+c.id+'-'+s.id;assert.equal(html.split('id="'+target+'"').length-1,1);assert.ok(html.includes('data-detail-target="'+target+'"'));}
 let reached=false;env.context.document.getElementById=id=>id==='detail-phak25c-5-buffet'?{setAttribute(){},focus(){},scrollIntoView(){reached=true;}}:null;
 env.events.click({target:{closest:()=>({dataset:{detailTarget:'detail-phak25c-5-buffet'}})}});
 assert.ok(reached);assert.equal(env.context.location.hash,'#chapter/phak25c-5');
 assert.match(environment('#phak').element('#app').innerHTML,/原書目錄逐節講解 · 62 節/);
});

test('Chapter 6 renders all sections and preserves existing notes and completion',()=>{
 const c=studyDocuments.find(d=>d.id==='phak25c').chapters[5];
 const saved=JSON.stringify({read:[c.id],answers:{[c.id]:c.answer},notes:{[c.id]:'第六章原有筆記'}});
 const html=environment('#chapter/'+c.id,undefined,saved).element('#app').innerHTML;
 assert.match(html,/Chapter 6 : Flight Controls/);assert.match(html,/本章分層目錄 · 29 節/);assert.match(html,/補入原文標題/);
 assert.match(html,/FAA 本節原文 · 6-12/);assert.match(html,/第六章原有筆記/);assert.match(html,/本章閱讀與情境檢核已完成/);
 for(const s of c.detailSections){const target='detail-'+c.id+'-'+s.id;assert.equal(html.split('id="'+target+'"').length-1,1);assert.ok(html.includes('data-detail-target="'+target+'"'));}
});

test('Chapter 7 renders all sections and restores notes and completion',()=>{
 const c=studyDocuments.find(d=>d.id==='phak25c').chapters[6];
 const saved=JSON.stringify({read:[c.id],answers:{[c.id]:c.answer},notes:{[c.id]:'第七章原有筆記'}});
 const html=environment('#chapter/'+c.id,undefined,saved).element('#app').innerHTML;
 assert.match(html,/Chapter 7 : Aircraft Systems/);assert.match(html,/本章分層目錄 · 89 節/);
 assert.match(html,/FAA 本節原文 · 7-41/);assert.match(html,/第七章原有筆記/);assert.match(html,/本章閱讀與情境檢核已完成/);
 assert.match(html,/Diluter-Demand Oxygen Systems/);assert.match(html,/www.fda.gov/);
 for(const s of c.detailSections){const target='detail-'+c.id+'-'+s.id;assert.equal(html.split('id="'+target+'"').length-1,1);assert.ok(html.includes('data-detail-target="'+target+'"'));}
});

test('Chapter 8 renders distinct duplicate headings and restores existing progress',()=>{
 const c=studyDocuments.find(d=>d.id==='phak25c').chapters[7];
 const saved=JSON.stringify({read:[c.id],answers:{[c.id]:c.answer},notes:{[c.id]:'第八章原有筆記'}});
 const env=environment('#chapter/'+c.id,undefined,saved),html=env.element('#app').innerHTML;
 assert.match(html,/Chapter 8 : Flight Instruments/);assert.match(html,/本章分層目錄 · 66 節/);
 assert.match(html,/FAA 本節原文 · 8-28/);assert.match(html,/第八章原有筆記/);assert.match(html,/本章閱讀與情境檢核已完成/);
 assert.match(html,/補入原文標題/);
 for(const s of c.detailSections){const target='detail-'+c.id+'-'+s.id;assert.equal(html.split('id="'+target+'"').length-1,1);assert.ok(html.includes('data-detail-target="'+target+'"'));}
 let reached=false;env.context.document.getElementById=id=>id==='detail-phak25c-8-heading-check'?{setAttribute(){},focus(){},scrollIntoView(){reached=true;}}:null;
 env.events.click({target:{closest:()=>({dataset:{detailTarget:'detail-phak25c-8-heading-check'}})}});
 assert.ok(reached);assert.equal(env.context.location.hash,'#chapter/phak25c-8');
 assert.match(environment('#phak').element('#app').innerHTML,/原書目錄逐節講解 · 66 節/);
});

test('Chapter 9 displays regulatory sources and preserves saved learning records',()=>{
 const c=studyDocuments.find(d=>d.id==='phak25c').chapters[8];
 const saved=JSON.stringify({read:[c.id],answers:{[c.id]:c.answer},notes:{[c.id]:'第九章原有筆記'}});
 const env=environment('#chapter/'+c.id,undefined,saved),html=env.element('#app').innerHTML;
 assert.match(html,/Chapter 9 : Flight Manuals and Other Documents/);assert.match(html,/本章分層目錄 · 39 節/);
 assert.match(html,/FAA 本節原文 · 9-13/);assert.match(html,/第九章原有筆記/);assert.match(html,/本章閱讀與情境檢核已完成/);
 assert.match(html,/AC 91-67A/);assert.match(html,/www.ecfr.gov/);assert.match(html,/十二個月/);
 for(const s of c.detailSections){const target='detail-'+c.id+'-'+s.id;assert.equal(html.split('id="'+target+'"').length-1,1);assert.ok(html.includes('data-detail-target="'+target+'"'));}
 let reached=false;env.context.document.getElementById=id=>id==='detail-phak25c-9-special-permit'?{setAttribute(){},focus(){},scrollIntoView(){reached=true;}}:null;
 env.events.click({target:{closest:()=>({dataset:{detailTarget:'detail-phak25c-9-special-permit'}})}});
 assert.ok(reached);assert.equal(env.context.location.hash,'#chapter/phak25c-9');
});

test('Chapter 10 renders calculations and preserves existing notes and completion',()=>{
 const c=studyDocuments.find(d=>d.id==='phak25c').chapters[9];
 const saved=JSON.stringify({read:[c.id],answers:{[c.id]:c.answer},notes:{[c.id]:'第十章原有筆記'}});
 const env=environment('#chapter/'+c.id,undefined,saved),html=env.element('#app').innerHTML;
 assert.match(html,/Chapter 10 : Weight and Balance/);assert.match(html,/本章分層目錄 · 23 節/);
 assert.match(html,/FAA 本節原文 · 10-11/);assert.match(html,/第十章原有筆記/);assert.match(html,/本章閱讀與情境檢核已完成/);
 assert.match(html,/88,620/);assert.match(html,/42.20/);assert.match(html,/−200/);assert.match(html,/MZFW/);
 for(const s of c.detailSections){const target='detail-'+c.id+'-'+s.id;assert.equal(html.split('id="'+target+'"').length-1,1);assert.ok(html.includes('data-detail-target="'+target+'"'));}
 let reached=false;env.context.document.getElementById=id=>id==='detail-phak25c-10-addition-removal'?{setAttribute(){},focus(){},scrollIntoView(){reached=true;}}:null;
 env.events.click({target:{closest:()=>({dataset:{detailTarget:'detail-phak25c-10-addition-removal'}})}});
 assert.ok(reached);assert.equal(env.context.location.hash,'#chapter/phak25c-10');
});

for(const [number,count,english,note,last] of [[11,34,'Aircraft Performance','第十一章原有筆記','obstacles'],[12,51,'Weather Theory','第十二章原有筆記','water-ingestion']]){
 test('Chapter '+number+' renders its full outline and restores saved progress',()=>{
  const c=studyDocuments.find(d=>d.id==='phak25c').chapters[number-1];
  const saved=JSON.stringify({read:[c.id],answers:{[c.id]:c.answer},notes:{[c.id]:note}});
  const env=environment('#chapter/'+c.id,undefined,saved),html=env.element('#app').innerHTML;
  assert.ok(html.includes('Chapter '+number+' : '+english));assert.ok(html.includes('本章分層目錄 · '+count+' 節'));
  assert.ok(html.includes(note));assert.match(html,/本章閱讀與情境檢核已完成/);
  for(const s of c.detailSections){const target='detail-'+c.id+'-'+s.id;assert.equal(html.split('id="'+target+'"').length-1,1);assert.ok(html.includes('data-detail-target="'+target+'"'));}
  const target='detail-'+c.id+'-'+last;let reached=false;env.context.document.getElementById=id=>id===target?{setAttribute(){},focus(){},scrollIntoView(){reached=true;}}:null;
  env.events.click({target:{closest:()=>({dataset:{detailTarget:target}})}});
  assert.ok(reached);assert.equal(env.context.location.hash,'#chapter/'+c.id);
  if(number===11){assert.match(html,/400 ft\/NM/);assert.match(html,/1,320 ft/);assert.match(html,/121.189/);}
  else{assert.match(html,/SCT010 BKN025/);assert.match(html,/chap7_section_1/);assert.match(html,/8083-28B/);}
 });
}


for(const [number,count,english,last] of [[13,45,'Aviation Weather Services','fisb'],[14,90,'Airport Operations','emas-pilot'],[15,33,'Airspace','vfr-minima']]){
 test('Chapter '+number+' renders its bilingual full outline, sources and saved learning state',()=>{
  const c=studyDocuments.find(d=>d.id==='phak25c').chapters[number-1],note='原有第 '+number+' 章筆記';
  const saved=JSON.stringify({read:[c.id],answers:{[c.id]:c.answer},notes:{[c.id]:note}});
  const env=environment('#chapter/'+c.id,undefined,saved),html=env.element('#app').innerHTML;
  assert.ok(html.includes('Chapter '+number+' : '+english));assert.ok(html.includes('Chapter '+number+' : '+c.title));
  assert.ok(html.includes('本章分層目錄 · '+count+' 節'));assert.ok(html.includes(note));assert.match(html,/本章閱讀與情境檢核已完成/);
  for(const s of c.detailSections){const target='detail-'+c.id+'-'+s.id;assert.equal(html.split('id="'+target+'"').length-1,1);assert.ok(html.includes('data-detail-target="'+target+'"'));assert.ok(html.includes(s.source));}
  const target='detail-'+c.id+'-'+last;let reached=false;env.context.document.getElementById=id=>id===target?{setAttribute(){},focus(){},scrollIntoView(){reached=true;}}:null;
  env.events.click({target:{closest:()=>({dataset:{detailTarget:target}})}});
  assert.ok(reached);assert.equal(env.context.location.hash,'#chapter/'+c.id);
  if(number===13){assert.match(html,/2025-01-27/);assert.match(html,/978 MHz/);assert.match(html,/A2992/);}
  if(number===14){assert.match(html,/16_phak_ch14_0/);assert.match(html,/14-30/);assert.match(html,/LUAW/);}
  if(number===15){assert.match(html,/1,200 ft AGL/);assert.match(html,/remain outside/);assert.match(html,/91.225/);}
 });
}


test('Chapter 16 renders 62 bilingual sections, source updates and saved progress',()=>{
 const c=studyDocuments.find(d=>d.id==='phak25c').chapters[15],note='第十六章既有導航筆記';
 const saved=JSON.stringify({read:[c.id],answers:{[c.id]:c.answer},notes:{[c.id]:note}});
 const env=environment('#chapter/'+c.id,undefined,saved),html=env.element('#app').innerHTML;
 assert.ok(html.includes('Chapter 16 : Navigation'));assert.ok(html.includes('Chapter 16 : 導航'));
 assert.ok(html.includes('本章分層目錄 · 62 節'));assert.ok(html.includes(note));assert.match(html,/本章閱讀與情境檢核已完成/);
 for(const s of c.detailSections){const target='detail-'+c.id+'-'+s.id;assert.equal(html.split('id="'+target+'"').length-1,1);assert.ok(html.includes('data-detail-target="'+target+'"'));assert.ok(html.includes(s.source));}
 for(const id of ['step-4','raim','diversion']){
  const target='detail-'+c.id+'-'+id;let reached=false;
  env.context.document.getElementById=id=>id===target?{setAttribute(){},focus(){},scrollIntoView(){reached=true;}}:null;
  env.events.click({target:{closest:()=>({dataset:{detailTarget:target}})}});
  assert.ok(reached);assert.equal(env.context.location.hash,'#chapter/'+c.id);
 }
 assert.match(html,/099.5°/);assert.match(html,/88.33/);assert.match(html,/7233-4/);assert.match(html,/56 天/);
});


test('Chapter 17 renders its 73 bilingual sections, medical updates and official back-matter links',()=>{
 const c=studyDocuments.find(d=>d.id==='phak25c').chapters[16],note='第十七章既有筆記';
 const saved=JSON.stringify({read:[c.id],answers:{[c.id]:c.answer},notes:{[c.id]:note}});
 const env=environment('#chapter/'+c.id,undefined,saved),html=env.element('#app').innerHTML;
 assert.ok(html.includes('Chapter 17 : Aeromedical Factors'));assert.ok(html.includes('Chapter 17 : '+c.title));
 assert.ok(html.includes('本章分層目錄 · 73 節'));assert.ok(html.includes(note));assert.match(html,/本章閱讀與情境檢核已完成/);
 for(const s of c.detailSections){const target='detail-'+c.id+'-'+s.id;assert.equal(html.split('id="'+target+'"').length-1,1);assert.ok(html.includes('data-detail-target="'+target+'"'));assert.ok(html.includes(s.source));}
 for(const id of ['hyperventilation','night-blind','efvs','summary']){
  const target='detail-'+c.id+'-'+id;let reached=false;
  env.context.document.getElementById=id=>id===target?{setAttribute(){},focus(){},scrollIntoView(){reached=true;}}:null;
  env.events.click({target:{closest:()=>({dataset:{detailTarget:target}})}});
  assert.ok(reached);assert.equal(env.context.location.hash,'#chapter/'+c.id);
 }
 assert.match(html,/ANZCOR/);assert.match(html,/12,500/);assert.match(html,/0.04/);assert.match(html,/AMSL/);
 assert.match(html,/20_phak_appendices.pdf#page=9/);assert.match(html,/20_phak_appendices.pdf#page=21/);
 assert.match(html,/Glossary/);assert.match(html,/Index/);
});

test('Chapter 3 deep reading renders tables, all 22 figure links and optional self checks safely',()=>{
 const c=studyDocuments.find(d=>d.id==='phak25c').chapters[2];
 const saved=JSON.stringify({read:[c.id],answers:{[c.id]:c.answer},notes:{[c.id]:'重心位置筆記'}});
 const env=environment('#chapter/'+c.id,undefined,saved),html=env.element('#app').innerHTML;
 const blocks=c.detailSections.flatMap(s=>s.lessonBlocks||[]);
 assert.equal(blocks.length,51);
 const figures=blocks.filter(b=>b.figure).map(b=>b.figure);
 assert.equal(figures.length,22);
 for(let i=1;i<=22;i++)assert.ok(figures.some(f=>f.label.startsWith('Figure 3-'+i+' ·')));
 const pages=[3,3,4,4,4,5,5,6,6,6,7,7,8,9,10,11,12,13,14,15,16,16];
 for(const f of figures){const n=Number(f.label.match(/Figure 3-(\d+)/)[1]);assert.equal(f.page,'3-'+pages[n-1]);assert.equal(new URL(f.url).hash,'#page='+pages[n-1]);}
 for(const b of blocks){
  assert.ok(html.includes(b.title));
  if(b.table){assert.ok(b.table.rows.every(r=>r.length===b.table.headers.length));assert.ok(html.includes('<caption>'+b.table.caption+'</caption>'));}
  if(b.figure)assert.ok(html.includes('href="'+b.figure.url+'"'));
  if(b.check)assert.ok(html.includes('<summary>想一想：'+b.check.question+'</summary>'));
 }
 assert.match(html,/本章閱讀與情境檢核已完成/);assert.match(html,/重心位置筆記/);
 env.context.probe=[{title:'<img>',paragraphs:['<script>'],table:{caption:'"test"',headers:['<header>'],rows:[['<cell>']]},check:{question:'<question>',answer:'<answer>'}}];
 const rendered=vm.runInContext('lessonBlocksHTML(probe)',env.context);
 assert.doesNotMatch(rendered,/<img>|<script>|<cell>|<question>/);assert.match(rendered,/&lt;cell&gt;/);
});

test('Chapter 4 deep lessons render all figure pages and preserve completed notes',()=>{
 const c=studyDocuments.find(d=>d.id==='phak25c').chapters[3];
 const state=JSON.stringify({read:[c.id],answers:{[c.id]:c.answer},notes:{[c.id]:'PA 與 DA 要分開'}});
 const html=environment('#chapter/'+c.id,undefined,state).element('#app').innerHTML;
 assert.equal(c.detailSections.length,22);
 assert.ok(c.detailSections.every(s=>s.lessonBlocks?.length));
 const blocks=c.detailSections.flatMap(s=>s.lessonBlocks);assert.equal(blocks.length,29);
 const figures=blocks.filter(b=>b.figure).map(b=>b.figure),pages=[2,3,3,6,7,7,8,9];
 assert.equal(figures.length,8);
 for(let i=1;i<=8;i++){
  const f=figures.find(f=>f.label.startsWith('Figure 4-'+i+' ·'));assert.ok(f);
  assert.equal(f.page,'4-'+pages[i-1]);assert.equal(new URL(f.url).hash,'#page='+pages[i-1]);assert.ok(html.includes(f.url));
 }
 for(const b of blocks){assert.ok(html.includes(b.title));if(b.table)assert.ok(b.table.rows.every(r=>r.length===b.table.headers.length));if(b.check)assert.ok(html.includes(b.check.answer));}
 assert.match(html,/本章閱讀與情境檢核已完成/);assert.match(html,/PA 與 DA 要分開/);
 assert.match(html,/5,768/);assert.match(html,/−720 Pa/);assert.match(html,/actual station pressure/);
});

test('Chapter 5 opening deep lessons link all 18 figures without changing chapter progress',()=>{
 const c=studyDocuments.find(d=>d.id==='phak25c').chapters[4];
 const saved=JSON.stringify({read:[c.id],answers:{[c.id]:c.answer},notes:{[c.id]:'升力與重量先分解方向'}});
 const html=environment('#chapter/'+c.id,undefined,saved).element('#app').innerHTML;
 assert.equal(c.detailSections.length,62);
 assert.ok(c.detailSections.slice(0,13).every(s=>s.lessonBlocks?.length));
 const blocks=c.detailSections.slice(0,13).flatMap(s=>s.id==='axes'?s.lessonBlocks.slice(0,1):s.lessonBlocks||[]);assert.equal(blocks.length,31);
 const figures=blocks.filter(b=>b.figure).map(b=>b.figure),pages=[2,2,3,4,4,5,6,6,7,7,8,9,9,10,10,11,11,12];
 assert.equal(figures.length,18);
 for(let i=1;i<=18;i++){const f=figures.find(f=>f.label.startsWith('Figure 5-'+i+' ·'));assert.ok(f);assert.equal(f.page,'5-'+pages[i-1]);assert.equal(new URL(f.url).hash,'#page='+pages[i-1]);assert.ok(html.includes(f.url));}
 for(const b of blocks){assert.ok(html.includes(b.title.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')));if(b.table)assert.ok(b.table.rows.every(r=>r.length===b.table.headers.length));if(b.check)assert.ok(html.includes(b.check.answer));}
 assert.match(html,/本章閱讀與情境檢核已完成/);assert.match(html,/升力與重量先分解方向/);assert.match(html,/9,848/);assert.match(html,/全章 62 節均已加入深入講解/);
});

test('Chapter 5 stability and maneuver expansion covers 39 figures and restores notes',()=>{
 const c=studyDocuments.find(d=>d.id==='phak25c').chapters[4];
 const html=environment('#chapter/'+c.id,undefined,JSON.stringify({read:[c.id],answers:{[c.id]:c.answer},notes:{[c.id]:'靜穩定不等於動穩定'}})).element('#app').innerHTML;
 const blocks=c.detailSections.slice(0,29).flatMap(s=>s.id==='stalls'?s.lessonBlocks.slice(0,4):s.lessonBlocks||[]);assert.equal(blocks.length,67);
 assert.ok(c.detailSections.slice(0,29).every(s=>s.lessonBlocks?.length));
 const figures=blocks.filter(b=>b.figure).map(b=>b.figure);assert.equal(figures.length,39);
 const pages=[13,13,14,15,16,16,16,17,17,18,18,18,19,19,21,22,24,24,24,26,26];
 for(let n=19;n<=39;n++){const f=figures.find(f=>f.label.startsWith('Figure 5-'+n+' ·'));assert.ok(f);assert.equal(f.page,'5-'+pages[n-19]);assert.equal(new URL(f.url).hash,'#page='+pages[n-19]);assert.ok(html.includes(f.url));}
 for(const b of blocks){assert.ok(html.includes(b.title.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')));if(b.table)assert.ok(b.table.rows.every(r=>r.length===b.table.headers.length));}
 assert.match(html,/71.9%/);assert.match(html,/靜穩定不等於動穩定/);assert.match(html,/本章閱讀與情境檢核已完成/);
});

test('Chapter 5 propulsion and load lessons cover figures 40 to 55',()=>{
 const c=studyDocuments.find(d=>d.id==='phak25c').chapters[4];const html=environment('#chapter/'+c.id).element('#app').innerHTML;
 const blocks=c.detailSections.slice(0,43).flatMap(s=>s.id==='turn-rate'?s.lessonBlocks.slice(0,1):s.lessonBlocks||[]);assert.equal(blocks.length,94);
 const figures=blocks.filter(b=>b.figure).map(b=>b.figure);assert.equal(figures.length,55);
 const pages=[26,27,28,29,29,30,30,31,31,32,32,33,34,34,35,38];
 for(let n=40;n<=55;n++){const f=figures.find(f=>f.label.startsWith('Figure 5-'+n+' ·'));assert.ok(f);assert.equal(f.page,'5-'+pages[n-40]);assert.equal(new URL(f.url).hash,'#page='+pages[n-40]);assert.ok(html.includes(f.url));}
 for(const b of blocks){assert.ok(html.includes(b.title.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')));if(b.table)assert.ok(b.table.rows.every(r=>r.length===b.table.headers.length));}
 assert.ok(c.detailSections.slice(0,43).every(s=>s.lessonBlocks?.length));
 assert.match(html,/199.5 m\/s/);assert.match(html,/86.6 kt/);
});

test('Chapter 5 complete deep content covers all sections and 71 figure references',()=>{
 const c=studyDocuments.find(d=>d.id==='phak25c').chapters[4];const html=environment('#chapter/'+c.id,undefined,JSON.stringify({read:[c.id],answers:{[c.id]:c.answer},notes:{[c.id]:'高速公式的適用條件'}})).element('#app').innerHTML;
 assert.equal(c.detailSections.length,62);assert.ok(c.detailSections.every(s=>s.lessonBlocks?.length));
 const blocks=c.detailSections.flatMap(s=>s.lessonBlocks);assert.equal(blocks.length,126);
 const figures=blocks.filter(b=>b.figure).map(b=>b.figure);assert.equal(figures.length,71);
 const pages=[39,39,39,39,40,40,41,43,45,45,47,47,48,49,49,50];
 for(let n=56;n<=71;n++){const f=figures.find(f=>f.label.startsWith('Figure 5-'+n+' ·'));assert.ok(f);assert.equal(f.page,'5-'+pages[n-56]);assert.equal(new URL(f.url).hash,'#page='+pages[n-56]);assert.ok(html.includes(f.url));}
 for(const b of blocks)assert.ok(html.includes(b.title.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')));
 assert.match(html,/高速公式的適用條件/);assert.match(html,/本章閱讀與情境檢核已完成/);assert.match(html,/manual reversion/);
});

test('Chapter 6 deep lessons render all 24 figures and preserve saved progress',()=>{
 const c=studyDocuments.find(d=>d.id==='phak25c').chapters[5];
 const state=JSON.stringify({read:[c.id],answers:{[c.id]:c.answer},notes:{[c.id]:'配平片與反伺服片分開辨認'}});
 const html=environment('#chapter/'+c.id,undefined,state).element('#app').innerHTML;
 assert.equal(c.detailSections.length,29);assert.ok(c.detailSections.every(s=>s.lessonBlocks?.length));
 const blocks=c.detailSections.flatMap(s=>s.lessonBlocks);assert.equal(blocks.length,38);
 const figures=blocks.filter(b=>b.figure).map(b=>b.figure);assert.equal(figures.length,24);
 const pages=[2,2,2,3,3,4,4,5,5,5,6,7,7,7,8,8,9,9,10,11,11,12,12,12];
 for(let n=1;n<=24;n++){
  const f=figures.find(f=>f.label.startsWith('Figure 6-'+n+' ·'));assert.ok(f);
  assert.equal(f.page,'6-'+pages[n-1]);assert.equal(new URL(f.url).hash,'#page='+pages[n-1]);assert.ok(html.includes(f.url));
 }
 const escape=s=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
 for(const b of blocks){
  assert.ok(html.includes(escape(b.title)));
  if(b.table){assert.ok(b.table.rows.every(r=>r.length===b.table.headers.length));assert.ok(html.includes('<caption>'+escape(b.table.caption)+'</caption>'));}
  if(b.check){assert.ok(html.includes('<summary>想一想：'+escape(b.check.question)+'</summary>'));assert.ok(html.includes(escape(b.check.answer)));}
 }
 assert.match(html,/本章閱讀與情境檢核已完成/);assert.match(html,/配平片與反伺服片分開辨認/);
 assert.match(html,/Tab down—elevator up/);assert.match(html,/預位不是立即執行/);
 assert.equal(blocks.filter(b=>b.table).length,8);assert.equal(blocks.filter(b=>b.check).length,12);
});

test('Chapter 7 opening deep lessons cover piston propulsion and induction with 15 figure links',()=>{
 const c=studyDocuments.find(d=>d.id==='phak25c').chapters[6];
 const state=JSON.stringify({read:[c.id],answers:{[c.id]:c.answer},notes:{[c.id]:'MAP 與 RPM 配合判讀'}});
 const html=environment('#chapter/'+c.id,undefined,state).element('#app').innerHTML;
 assert.equal(c.detailSections.length,89);assert.ok(c.detailSections.slice(0,18).every(s=>s.lessonBlocks?.length));
 const blocks=c.detailSections.slice(0,18).flatMap(s=>s.lessonBlocks);assert.equal(blocks.length,33);
 const figures=blocks.filter(b=>b.figure).map(b=>b.figure),pages=[2,2,3,3,4,5,5,5,6,8,9,10,11,13,14];
 assert.equal(figures.length,15);
 for(let n=1;n<=15;n++){
  const f=figures.find(f=>f.label.startsWith('Figure 7-'+n+' ·'));assert.ok(f);
  assert.equal(f.page,'7-'+pages[n-1]);assert.equal(new URL(f.url).hash,'#page='+pages[n-1]);assert.ok(html.includes(f.url));
 }
 const escape=s=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
 for(const b of blocks){assert.ok(html.includes(escape(b.title)));if(b.table){assert.ok(b.table.rows.every(r=>r.length===b.table.headers.length));assert.ok(html.includes('<caption>'+escape(b.table.caption)+'</caption>'));}if(b.check){assert.ok(html.includes(escape(b.check.answer)));}}
 assert.match(html,/MAP 與 RPM 配合判讀/);assert.match(html,/本章閱讀與情境檢核已完成/);
 assert.match(html,/2,400÷2÷60/);assert.match(html,/261.8 m\/s/);assert.match(html,/全章 89 節均已加入深入講解/);
});

test('Chapter 7 engine systems expansion renders figures 16 to 30 and preserves progress',()=>{
 const c=studyDocuments.find(d=>d.id==='phak25c').chapters[6];
 const state=JSON.stringify({read:[c.id],answers:{[c.id]:c.answer},notes:{[c.id]:'旁通比與扭矩要分清'}});
 const html=environment('#chapter/'+c.id,undefined,state).element('#app').innerHTML;
 assert.equal(c.detailSections.length,89);assert.ok(c.detailSections.slice(0,53).every(s=>s.lessonBlocks?.length));
 const blocks=c.detailSections.slice(18,53).flatMap(s=>s.lessonBlocks);assert.equal(blocks.length,44);
 assert.equal(c.detailSections.slice(0,53).flatMap(s=>s.lessonBlocks||[]).length,77);
 const figures=blocks.filter(b=>b.figure).map(b=>b.figure),pages=[15,16,17,17,19,19,20,21,21,22,22,23,24,25,26];
 assert.equal(figures.length,15);
 for(let n=16;n<=30;n++){
  const f=figures.find(f=>f.label.startsWith('Figure 7-'+n+' ·'));assert.ok(f);
  assert.equal(f.page,'7-'+pages[n-16]);assert.equal(new URL(f.url).hash,'#page='+pages[n-16]);assert.ok(html.includes(f.url));
 }
 const escape=s=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
 for(const b of blocks){
  assert.ok(html.includes(escape(b.title)));
  if(b.table){assert.ok(b.table.rows.every(r=>r.length===b.table.headers.length));assert.ok(html.includes('<caption>'+escape(b.table.caption)+'</caption>'));}
  if(b.check){assert.ok(html.includes('<summary>想一想：'+escape(b.check.question)+'</summary>'));assert.ok(html.includes(escape(b.check.answer)));}
 }
 assert.match(html,/旁通比與扭矩要分清/);assert.match(html,/本章閱讀與情境檢核已完成/);
 assert.match(html,/400÷100/);assert.match(html,/209.4 kW/);assert.match(html,/局部 stall 與整體系統 surge/);
 assert.match(html,/全章 89 節均已加入深入講解/);
});

test('Chapter 7 fuel heating electrical and hydraulic lessons render with progress intact',()=>{
 const c=studyDocuments.find(d=>d.id==='phak25c').chapters[6];
 const state=JSON.stringify({read:[c.id],answers:{[c.id]:c.answer},notes:{[c.id]:'跨接與接地不同'}});
 const html=environment('#chapter/'+c.id,undefined,state).element('#app').innerHTML;
 assert.equal(c.detailSections.length,89);assert.ok(c.detailSections.slice(0,68).every(s=>s.lessonBlocks?.length));
 const blocks=c.detailSections.slice(53,68).flatMap(s=>s.lessonBlocks);assert.equal(blocks.length,26);
 assert.equal(c.detailSections.slice(0,68).flatMap(s=>s.lessonBlocks||[]).length,103);
 const figures=blocks.filter(b=>b.figure).map(b=>b.figure),pages=[26,27,31,32,33,33];
 assert.equal(figures.length,6);
 for(let n=31;n<=36;n++){
  const f=figures.find(f=>f.label.startsWith('Figure 7-'+n+' ·'));assert.ok(f);
  assert.equal(f.page,'7-'+pages[n-31]);assert.equal(new URL(f.url).hash,'#page='+pages[n-31]);assert.ok(html.includes(f.url));
 }
 const escape=s=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
 for(const b of blocks){assert.ok(html.includes(escape(b.title)));if(b.table){assert.ok(b.table.rows.every(r=>r.length===b.table.headers.length));assert.ok(html.includes('<caption>'+escape(b.table.caption)+'</caption>'));}if(b.check){assert.ok(html.includes('<summary>想一想：'+escape(b.check.question)+'</summary>'));assert.ok(html.includes(escape(b.check.answer)));}}
 assert.match(html,/跨接與接地不同/);assert.match(html,/本章閱讀與情境檢核已完成/);
 assert.match(html,/NE-11-55/);assert.match(html,/entrained water 括註成 water in solution 並不正確/);
 assert.match(html,/2,000 N/);assert.match(html,/0.083 m\/s/);assert.match(html,/全章 89 節均已加入深入講解/);
});

test('Chapter 7 complete deep lessons render 50 figures and retain notes and completion',()=>{
 const c=studyDocuments.find(d=>d.id==='phak25c').chapters[6];
 const state=JSON.stringify({read:[c.id],answers:{[c.id]:c.answer},notes:{[c.id]:'座艙高度與飛行高度分開'}});
 const html=environment('#chapter/'+c.id,undefined,state).element('#app').innerHTML;
 assert.equal(c.detailSections.length,89);assert.ok(c.detailSections.every(s=>s.lessonBlocks?.length));
 const all=c.detailSections.flatMap(s=>s.lessonBlocks);assert.equal(all.length,133);
 assert.equal(all.filter(b=>b.figure).length,50);
 const blocks=c.detailSections.slice(68).flatMap(s=>s.lessonBlocks);assert.equal(blocks.length,30);
 const figures=blocks.filter(b=>b.figure).map(b=>b.figure),pages=[33,34,34,35,35,36,37,38,39,39,39,40,41,41];
 assert.equal(figures.length,14);
 for(let n=37;n<=50;n++){
  const f=figures.find(f=>f.label.startsWith('Figure 7-'+n+' ·'));assert.ok(f);
  assert.equal(f.page,'7-'+pages[n-37]);assert.equal(new URL(f.url).hash,'#page='+pages[n-37]);assert.ok(html.includes(f.url));
 }
 const escape=s=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
 for(const b of blocks){assert.ok(html.includes(escape(b.title)));if(b.table){assert.ok(b.table.rows.every(r=>r.length===b.table.headers.length));assert.ok(html.includes('<caption>'+escape(b.table.caption)+'</caption>'));}if(b.check){assert.ok(html.includes('<summary>想一想：'+escape(b.check.question)+'</summary>'));assert.ok(html.includes(escape(b.check.answer)));}}
 assert.match(html,/座艙高度與飛行高度分開/);assert.match(html,/本章閱讀與情境檢核已完成/);
 assert.match(html,/10.9−4.8＝6.1/);assert.match(html,/263／293＝0.898/);
 assert.match(html,/&gt;12,500 至 ≤14,000 ft/);assert.match(html,/每名乘員須獲提供補充氧氣/);
 assert.match(html,/誤印為 Figure 6-48/);assert.match(html,/普通血氧機不能排除一氧化碳暴露/);
 assert.match(html,/全章 89 節均已加入深入講解/);
});

test('Chapter 8 instruments expansion renders figure sources, tables and saved learning state',()=>{
 const c=studyDocuments.find(d=>d.id==='phak25c').chapters[7];
 const state=JSON.stringify({read:[c.id],answers:{[c.id]:c.answer},notes:{[c.id]:'總壓與靜壓要追到來源'}});
 const html=environment('#chapter/'+c.id,undefined,state).element('#app').innerHTML;
 assert.equal(c.detailSections.length,66);
 assert.ok(c.detailSections.slice(0,48).every(s=>s.lessonBlocks?.length));
 assert.equal(c.detailSections[47].id,'fluxgate');
 const blocks=c.detailSections.slice(0,48).flatMap(s=>s.id==='fluxgate'?s.lessonBlocks.slice(0,1):s.lessonBlocks);
 assert.equal(blocks.length,60);
 const figures=blocks.filter(b=>b.figure).map(b=>b.figure);
 assert.equal(figures.length,27);assert.equal(new Set(figures.map(f=>f.label)).size,27);
 const pages=[2,3,4,5,7,8,8,9,10,11,12,12,13,14,14,14,15,15,16,17,17,18,18,19,20,20,21];
 for(let n=1;n<=27;n++){
  const f=figures.find(f=>f.label.startsWith('Figure 8-'+n+' ·'));assert.ok(f);
  assert.equal(f.page,'8-'+pages[n-1]);assert.equal(new URL(f.url).hash,'#page='+pages[n-1]);assert.ok(html.includes(f.url));
 }
 const escape=s=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
 for(const b of blocks){
  assert.ok(html.includes(escape(b.title)));
  for(const p of b.paragraphs)assert.ok(html.includes(escape(p)));
  if(b.table){assert.ok(b.table.rows.every(r=>r.length===b.table.headers.length));assert.ok(html.includes('<caption>'+escape(b.table.caption)+'</caption>'));}
  if(b.check){assert.ok(html.includes('<summary>想一想：'+escape(b.check.question)+'</summary>'));assert.ok(html.includes(escape(b.check.answer)));}
 }
 assert.equal(blocks.filter(b=>b.table).length,14);assert.equal(blocks.filter(b=>b.check).length,18);
 assert.match(html,/總壓與靜壓要追到來源/);assert.match(html,/本章閱讀與情境檢核已完成/);
 assert.match(html,/全章 66 節均已加入深入講解/);
 assert.match(html,/101−100＝1 kPa/);assert.match(html,/120＋2×6＝132 kt/);
 assert.match(html,/不是膜盒內固定的殘留氣壓/);assert.match(html,/轉速表屬引擎資訊/);
});

test('Chapter 8 complete lessons render all compass figures and preserve saved completion',()=>{
 const c=studyDocuments.find(d=>d.id==='phak25c').chapters[7];
 const state=JSON.stringify({read:[c.id],answers:{[c.id]:c.answer},notes:{[c.id]:'磁差、自差與風修正分開'}});
 const html=environment('#chapter/'+c.id,undefined,state).element('#app').innerHTML;
 assert.equal(c.detailSections.length,66);assert.ok(c.detailSections.every(s=>s.lessonBlocks?.length));
 const all=c.detailSections.flatMap(s=>s.lessonBlocks);assert.equal(all.length,86);
 assert.equal(all.filter(b=>b.figure).length,39);
 const blocks=c.detailSections.slice(47).flatMap(s=>s.id==='fluxgate'?s.lessonBlocks.slice(1):s.lessonBlocks);
 assert.equal(blocks.length,26);
 const figures=blocks.filter(b=>b.figure).map(b=>b.figure),pages=[21,21,22,23,23,24,25,25,26,27,27,28];
 assert.equal(figures.length,12);
 for(let n=28;n<=39;n++){
  const f=figures.find(f=>f.label.startsWith('Figure 8-'+n+' ·'));assert.ok(f);
  assert.equal(f.page,'8-'+pages[n-28]);assert.equal(new URL(f.url).hash,'#page='+pages[n-28]);assert.ok(html.includes(f.url));
 }
 const escape=s=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
 for(const b of blocks){
  assert.ok(html.includes(escape(b.title)));for(const p of b.paragraphs)assert.ok(html.includes(escape(p)));
  if(b.table){assert.ok(b.table.rows.every(r=>r.length===b.table.headers.length));assert.ok(html.includes('<caption>'+escape(b.table.caption)+'</caption>'));}
  if(b.check){assert.ok(html.includes('<summary>想一想：'+escape(b.check.question)+'</summary>'));assert.ok(html.includes(escape(b.check.answer)));}
 }
 assert.equal(all.filter(b=>b.table).length,21);assert.equal(all.filter(b=>b.check).length,27);
 assert.match(html,/磁差、自差與風修正分開/);assert.match(html,/本章閱讀與情境檢核已完成/);
 assert.match(html,/FOR 195° STEER 193°/);assert.match(html,/20×9／5＋32＝68°F/);
 assert.match(html,/全章 66 節均已加入深入講解/);
 assert.doesNotMatch(html,/後續遠端羅盤至章末仍為原有概述/);
});

test('Chapter 9 full lessons render sources and preserve saved notes and completion',()=>{
 const c=studyDocuments.find(d=>d.id==='phak25c').chapters[8];
 const state=JSON.stringify({read:[c.id],answers:{[c.id]:c.answer},notes:{[c.id]:'檢查期限與設備延修分開核對'}});
 const html=environment('#chapter/'+c.id,undefined,state).element('#app').innerHTML;
 assert.equal(c.detailSections.length,39);assert.ok(c.detailSections.every(s=>s.lessonBlocks?.length));
 const blocks=c.detailSections.flatMap(s=>s.lessonBlocks);
 assert.equal(blocks.length,58);assert.equal(blocks.filter(b=>b.table).length,10);assert.equal(blocks.filter(b=>b.check).length,15);
 const figures=blocks.filter(b=>b.figure).map(b=>b.figure),pages=[3,3,3,3,4,5,5,6,7,13];
 assert.equal(figures.length,10);
 for(let n=1;n<=10;n++){
  const f=figures.find(f=>f.label.startsWith('Figure 9-'+n+' ·'));assert.ok(f);
  assert.equal(f.page,'9-'+pages[n-1]);assert.equal(new URL(f.url).hash,'#page='+pages[n-1]);assert.ok(html.includes(f.url));
 }
 const escape=s=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
 for(const b of blocks){
  assert.ok(html.includes(escape(b.title)));for(const p of b.paragraphs)assert.ok(html.includes(escape(p)));
  if(b.table){assert.ok(b.table.rows.every(r=>r.length===b.table.headers.length));assert.ok(html.includes('<caption>'+escape(b.table.caption)+'</caption>'));}
  if(b.check){assert.ok(html.includes('<summary>想一想：'+escape(b.check.question)+'</summary>'));assert.ok(html.includes(escape(b.check.answer)));}
 }
 assert.match(html,/檢查期限與設備延修分開核對/);assert.match(html,/本章閱讀與情境檢核已完成/);
 assert.match(html,/44 kt IAS/);assert.match(html,/93 小時/);assert.match(html,/2027-09-30/);
 assert.match(html,/AC 91-67A/);assert.match(html,/七年/);assert.match(html,/十二個月/);
 assert.match(html,/全章 39 節均已加入深入講解/);
});

test('Chapter 10 full lessons render all figure links and preserve learning state',()=>{
 const c=studyDocuments.find(d=>d.id==='phak25c').chapters[9];
 const state=JSON.stringify({read:[c.id],answers:{[c.id]:c.answer},notes:{[c.id]:'先看力矩倍率，再查重心包線'}});
 const html=environment('#chapter/'+c.id,undefined,state).element('#app').innerHTML;
 assert.equal(c.detailSections.length,23);assert.ok(c.detailSections.every(s=>s.lessonBlocks?.length));
 const blocks=c.detailSections.flatMap(s=>s.lessonBlocks);
 assert.equal(blocks.length,39);assert.equal(blocks.filter(b=>b.table).length,11);assert.equal(blocks.filter(b=>b.check).length,13);
 const figures=blocks.filter(b=>b.figure).map(b=>b.figure),pages=[2,6,6,6,7,7,8,8,9,10,10];
 assert.equal(figures.length,11);
 for(let n=1;n<=11;n++){
  const f=figures.find(f=>f.label.startsWith('Figure 10-'+n+' ·'));assert.ok(f);
  assert.equal(f.page,'10-'+pages[n-1]);assert.equal(new URL(f.url).hash,'#page='+pages[n-1]);assert.ok(html.includes(f.url));
 }
 const escape=s=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
 for(const b of blocks){
  assert.ok(html.includes(escape(b.title)));for(const p of b.paragraphs)assert.ok(html.includes(escape(p)));
  if(b.table){assert.ok(b.table.rows.every(r=>r.length===b.table.headers.length));assert.ok(html.includes('<caption>'+escape(b.table.caption)+'</caption>'));}
  if(b.check){assert.ok(html.includes('<summary>想一想：'+escape(b.check.question)+'</summary>'));assert.ok(html.includes(escape(b.check.answer)));}
 }
 assert.match(html,/先看力矩倍率，再查重心包線/);assert.match(html,/本章閱讀與情境檢核已完成/);
 assert.match(html,/全章 23 節均已加入深入講解/);assert.match(html,/最大允許 CG 範圍的 0.2%/);
 assert.match(html,/2,278 已是 M／100/);assert.match(html,/§23.2100/);
});

test('Chapter 11 initial performance expansion renders twelve figures and retains progress',()=>{
 const c=studyDocuments.find(d=>d.id==='phak25c').chapters[10];
 const state=JSON.stringify({read:[c.id],answers:{[c.id]:c.answer},notes:{[c.id]:'爬升率與地面梯度分開'}});
 const html=environment('#chapter/'+c.id,undefined,state).element('#app').innerHTML;
 assert.equal(c.detailSections.length,34);assert.equal(c.detailSections[15].id,'range');
 assert.ok(c.detailSections.slice(0,16).every(s=>s.lessonBlocks?.length));
 const blocks=c.detailSections.slice(0,16).flatMap(s=>s.id==='range'?s.lessonBlocks.slice(0,4):s.lessonBlocks);
 assert.equal(blocks.length,29);assert.equal(blocks.filter(b=>b.table).length,6);assert.equal(blocks.filter(b=>b.check).length,9);
 const figures=blocks.filter(b=>b.figure).map(b=>b.figure),pages=[2,3,3,4,6,6,7,7,8,9,9,10];
 assert.equal(figures.length,12);
 for(let n=1;n<=12;n++){
  const f=figures.find(f=>f.label.startsWith('Figure 11-'+n+' ·'));assert.ok(f);
  assert.equal(f.page,'11-'+pages[n-1]);assert.equal(new URL(f.url).hash,'#page='+pages[n-1]);assert.ok(html.includes(f.url));
 }
 const escape=s=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
 for(const b of blocks){
  assert.ok(html.includes(escape(b.title)));for(const p of b.paragraphs)assert.ok(html.includes(escape(p)));
  if(b.table){assert.ok(b.table.rows.every(r=>r.length===b.table.headers.length));assert.ok(html.includes('<caption>'+escape(b.table.caption)+'</caption>'));}
  if(b.check){assert.ok(html.includes('<summary>想一想：'+escape(b.check.question)+'</summary>'));assert.ok(html.includes(escape(b.check.answer)));}
 }
 assert.match(html,/爬升率與地面梯度分開/);assert.match(html,/本章閱讀與情境檢核已完成/);
 assert.match(html,/全章 34 節均已加入深入講解/);
 assert.match(html,/7,400 ft/);assert.match(html,/660 fpm/);assert.match(html,/站壓及露點/);
});

test('Chapter 11 complete lessons render all performance charts and preserve saved completion',()=>{
 const c=studyDocuments.find(d=>d.id==='phak25c').chapters[10];
 const state=JSON.stringify({read:[c.id],answers:{[c.id]:c.answer},notes:{[c.id]:'累計爬升時間要取差值'}});
 const html=environment('#chapter/'+c.id,undefined,state).element('#app').innerHTML;
 assert.equal(c.detailSections.length,34);assert.ok(c.detailSections.every(s=>s.lessonBlocks?.length));
 const all=c.detailSections.flatMap(s=>s.lessonBlocks);assert.equal(all.length,63);
 assert.equal(all.filter(b=>b.figure).length,34);assert.equal(all.filter(b=>b.table).length,11);assert.equal(all.filter(b=>b.check).length,23);
 const blocks=c.detailSections.slice(15).flatMap(s=>s.id==='range'?s.lessonBlocks.slice(4):s.lessonBlocks);
 assert.equal(blocks.length,34);
 const figures=blocks.filter(b=>b.figure).map(b=>b.figure),pages=[11,12,13,13,14,14,15,19,20,21,22,22,23,23,24,25,25,26,26,27,27,28];
 assert.equal(figures.length,22);
 for(let n=13;n<=34;n++){
  const f=figures.find(f=>f.label.startsWith('Figure 11-'+n+' ·'));assert.ok(f);
  assert.equal(f.page,'11-'+pages[n-13]);assert.equal(new URL(f.url).hash,'#page='+pages[n-13]);assert.ok(html.includes(f.url));
 }
 const escape=s=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
 for(const b of blocks){
  assert.ok(html.includes(escape(b.title)));for(const p of b.paragraphs)assert.ok(html.includes(escape(p)));
  if(b.table){assert.ok(b.table.rows.every(r=>r.length===b.table.headers.length));assert.ok(html.includes('<caption>'+escape(b.table.caption)+'</caption>'));}
  if(b.check){assert.ok(html.includes('<summary>想一想：'+escape(b.check.question)+'</summary>'));assert.ok(html.includes(escape(b.check.answer)));}
 }
 assert.match(html,/累計爬升時間要取差值/);assert.match(html,/本章閱讀與情境檢核已完成/);
 assert.match(html,/全章 34 節均已加入深入講解/);assert.doesNotMatch(html,/反操縱區至章末仍為既有概述/);
 assert.match(html,/best power 為實線、best economy 為虛線/);assert.match(html,/522 NM 與 581 NM/);
});

test('Chapter 12 weather foundations render figures, checks and saved learning state',()=>{
 const c=studyDocuments.find(d=>d.id==='phak25c').chapters[11];
 const state=JSON.stringify({read:[c.id],answers:{[c.id]:c.answer},notes:{[c.id]:'氣塊與環境的遞減率要分開'}});
 const html=environment('#chapter/'+c.id,undefined,state).element('#app').innerHTML;
 assert.equal(c.detailSections.length,51);assert.equal(c.detailSections[30].id,'warm-front');
 assert.ok(c.detailSections.slice(0,31).every(s=>s.lessonBlocks?.length));
 const blocks=c.detailSections.slice(0,31).flatMap(s=>s.id==='warm-front'?s.lessonBlocks.slice(0,1):s.lessonBlocks);
 assert.equal(blocks.length,42);assert.equal(blocks.filter(b=>b.table).length,8);assert.equal(blocks.filter(b=>b.check).length,13);
 const figures=blocks.filter(b=>b.figure).map(b=>b.figure),pages=[2,2,3,4,4,5,5,6,6,7,8,8,9,9,10,10,11,12,12,14,15,16,18,19];
 assert.equal(figures.length,24);
 for(let n=1;n<=24;n++){
  const f=figures.find(f=>f.label.startsWith('Figure 12-'+n+' ·'));assert.ok(f);
  assert.equal(f.page,'12-'+pages[n-1]);assert.equal(new URL(f.url).hash,'#page='+pages[n-1]);assert.ok(html.includes(f.url));
 }
 const escape=s=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
 for(const b of blocks){
  assert.ok(html.includes(escape(b.title)));for(const p of b.paragraphs)assert.ok(html.includes(escape(p)));
  if(b.table){assert.ok(b.table.rows.every(r=>r.length===b.table.headers.length));assert.ok(html.includes('<caption>'+escape(b.table.caption)+'</caption>'));}
  if(b.check){assert.ok(html.includes('<summary>想一想：'+escape(b.check.question)+'</summary>'));assert.ok(html.includes(escape(b.check.answer)));}
 }
 assert.match(html,/氣塊與環境的遞減率要分開/);assert.match(html,/本章閱讀與情境檢核已完成/);
 assert.match(html,/全章 51 節/);assert.match(html,/3,180 ft AGL/);assert.match(html,/VV003/);
 assert.match(html,/全章 51 節均已加入深入講解/);
});

test('Chapter 12 complete frontal and thunderstorm lessons preserve state and chart evidence',()=>{
 const c=studyDocuments.find(d=>d.id==='phak25c').chapters[11];
 const state=JSON.stringify({read:[c.id],answers:{[c.id]:c.answer},notes:{[c.id]:'鋒後晴朗不能抵銷航路雷暴'}});
 const html=environment('#chapter/'+c.id,undefined,state).element('#app').innerHTML;
 assert.equal(c.detailSections.length,51);assert.ok(c.detailSections.every(s=>s.lessonBlocks?.length));
 const all=c.detailSections.flatMap(s=>s.lessonBlocks);
 assert.equal(all.length,68);assert.equal(all.filter(b=>b.table).length,13);assert.equal(all.filter(b=>b.check).length,26);assert.equal(all.filter(b=>b.figure).length,29);
 const blocks=c.detailSections.slice(30).flatMap(s=>s.id==='warm-front'?s.lessonBlocks.slice(1):s.lessonBlocks);
 assert.equal(blocks.length,26);
 const figures=blocks.filter(b=>b.figure).map(b=>b.figure),pages=[19,21,22,23,24];
 for(let n=25;n<=29;n++){
  const f=figures.find(f=>f.label.startsWith('Figure 12-'+n+' ·'));assert.ok(f);
  assert.equal(f.page,'12-'+pages[n-25]);assert.equal(new URL(f.url).hash,'#page='+pages[n-25]);assert.ok(html.includes(f.url));
 }
 const escape=s=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
 for(const b of blocks){
  assert.ok(html.includes(escape(b.title)));for(const p of b.paragraphs)assert.ok(html.includes(escape(p)));
  if(b.table){assert.ok(b.table.rows.every(r=>r.length===b.table.headers.length));assert.ok(html.includes('<caption>'+escape(b.table.caption)+'</caption>'));}
  if(b.check){assert.ok(html.includes('<summary>想一想：'+escape(b.check.question)+'</summary>'));assert.ok(html.includes(escape(b.check.answer)));}
 }
 assert.match(html,/鋒後晴朗不能抵銷航路雷暴/);assert.match(html,/本章閱讀與情境檢核已完成/);
 assert.match(html,/全章 51 節均已加入深入講解/);assert.doesNotMatch(html,/飛向暖鋒至章末仍為既有概述/);
 assert.match(html,/−RA（小雨）/);assert.match(html,/29028G45KT/);assert.match(html,/75SM/);
 assert.match(html,/凝結漏斗只是其中可見部分/);assert.match(html,/AC 00-24C/);
});

test('Chapter 13 complete weather services render corrected examples and preserve state',()=>{
 const c=studyDocuments.find(d=>d.id==='phak25c').chapters[12];
 const state=JSON.stringify({read:[c.id],answers:{[c.id]:c.answer},notes:{[c.id]:'先對齊時間與高度基準'}});
 const html=environment('#chapter/'+c.id,undefined,state).element('#app').innerHTML;
 assert.equal(c.detailSections.length,45);assert.ok(c.detailSections.every(s=>s.lessonBlocks?.length));
 const blocks=c.detailSections.flatMap(s=>s.lessonBlocks);
 assert.equal(blocks.length,58);assert.equal(blocks.filter(b=>b.table).length,7);assert.equal(blocks.filter(b=>b.check).length,16);
 const figures=blocks.filter(b=>b.figure).map(b=>b.figure),pages=[3,3,3,4,7,7,8,11,13,14,14,15,16,17,19,19,20,20,22,22,23];
 assert.equal(figures.length,21);
 for(let n=1;n<=21;n++){
  const f=figures.find(f=>f.label.startsWith('Figure 13-'+n+' ·'));assert.ok(f);
  assert.equal(f.page,'13-'+pages[n-1]);assert.equal(new URL(f.url).hash,'#page='+pages[n-1]);assert.ok(html.includes(f.url));
 }
 const escape=s=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
 for(const b of blocks){
  assert.ok(html.includes(escape(b.title)));for(const p of b.paragraphs)assert.ok(html.includes(escape(p)));
  if(b.table){assert.ok(b.table.rows.every(r=>r.length===b.table.headers.length));assert.ok(html.includes('<caption>'+escape(b.table.caption)+'</caption>'));}
  if(b.check){assert.ok(html.includes('<summary>想一想：'+escape(b.check.question)+'</summary>'));assert.ok(html.includes(escape(b.check.answer)));}
 }
 assert.match(html,/先對齊時間與高度基準/);assert.match(html,/本章閱讀與情境檢核已完成/);
 assert.match(html,/全章 45 節均已加入深入講解/);assert.match(html,/SCN24-85/);
 assert.match(html,/FM111500/);assert.match(html,/14008KT/);assert.match(html,/Pendleton/);assert.match(html,/1013.2 hPa/);
});

test('Chapter 14 complete airport lessons render all sixty figures and retain saved progress',()=>{
 const c=studyDocuments.find(d=>d.id==='phak25c').chapters[13];
 const state=JSON.stringify({read:[c.id],answers:{[c.id]:c.answer},notes:{[c.id]:'等待線看整架航空器'}});
 const html=environment('#chapter/'+c.id,undefined,state).element('#app').innerHTML;
 assert.equal(c.detailSections.length,90);assert.ok(c.detailSections.every(s=>s.lessonBlocks?.length));
 const blocks=c.detailSections.flatMap(s=>s.lessonBlocks);
 assert.equal(blocks.length,112);assert.equal(blocks.filter(b=>b.table).length,12);assert.equal(blocks.filter(b=>b.check).length,24);
 const figures=blocks.filter(b=>b.figure).map(b=>b.figure);
 const pages=[3,4,4,4,6,7,7,7,7,8,9,10,10,10,10,11,11,12,12,13,13,14,14,14,14,15,15,16,17,17,17,18,18,19,20,20,21,21,22,23,24,25,25,26,27,27,29,32,33,33,34,34,34,34,36,37,38,38,39,40];
 assert.equal(figures.length,60);
 for(let n=1;n<=60;n++){
  const f=figures.find(f=>f.label.startsWith('Figure 14-'+n+' ·'));assert.ok(f,'Missing Figure 14-'+n);
  assert.equal(f.page,'14-'+pages[n-1]);assert.equal(f.url,'https://www.faa.gov/sites/faa.gov/files/16_phak_ch14_0.pdf#page='+pages[n-1]);assert.ok(html.includes(f.url));
 }
 const escape=s=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
 for(const b of blocks){
  assert.ok(html.includes(escape(b.title)));for(const p of b.paragraphs)assert.ok(html.includes(escape(p)));
  if(b.table){assert.ok(b.table.rows.every(r=>r.length===b.table.headers.length));assert.ok(html.includes('<caption>'+escape(b.table.caption)+'</caption>'));}
  if(b.check){assert.ok(html.includes('<summary>想一想：'+escape(b.check.question)+'</summary>'));assert.ok(html.includes(escape(b.check.answer)));}
 }
 assert.match(html,/等待線看整架航空器/);assert.match(html,/本章閱讀與情境檢核已完成/);
 assert.match(html,/全章 90 節均已加入深入講解/);assert.match(html,/JO 7110.118C/);
 assert.match(html,/不得跨越仍亮著的紅色stop bar/);assert.match(html,/GPS衛星提供定位/);
 assert.match(html,/不以差點碰撞為必要條件/);assert.match(html,/不能低於本機建議速度提早抬輪/);
});

test('Chapter 15 airspace lessons render all figures, tables and saved learning state',()=>{
 const c=studyDocuments.find(d=>d.id==='phak25c').chapters[14];
 const saved=JSON.stringify({read:[c.id],answers:{[c.id]:c.answer},notes:{[c.id]:'B許可與C通訊要分開'}});
 const html=environment('#chapter/'+c.id,undefined,saved).element('#app').innerHTML;
 assert.equal(c.detailSections.length,33);assert.ok(c.detailSections.every(s=>s.lessonBlocks?.length));
 const blocks=c.detailSections.flatMap(s=>s.lessonBlocks);
 assert.equal(blocks.length,43);assert.equal(blocks.filter(b=>b.table).length,7);assert.equal(blocks.filter(b=>b.check).length,16);
 const figures=blocks.filter(b=>b.figure).map(b=>b.figure),pages=[2,3,4,4,5,5,6,8,9];
 assert.equal(figures.length,9);
 for(let n=1;n<=9;n++){
  const f=figures.find(f=>f.label.startsWith('Figure 15-'+n+' ·'));assert.ok(f);
  assert.equal(f.page,'15-'+pages[n-1]);assert.equal(f.url,'https://www.faa.gov/sites/faa.gov/files/17_phak_ch15.pdf#page='+pages[n-1]);assert.ok(html.includes(f.url));
 }
 const escape=s=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
 for(const b of blocks){
  assert.ok(html.includes(escape(b.title)));for(const p of b.paragraphs)assert.ok(html.includes(escape(p)));
  if(b.table){assert.ok(b.table.rows.every(r=>r.length===b.table.headers.length));assert.ok(html.includes('<caption>'+escape(b.table.caption)+'</caption>'));}
  if(b.check){assert.ok(html.includes('<summary>想一想：'+escape(b.check.question)+'</summary>'));assert.ok(html.includes(escape(b.check.answer)));}
 }
 assert.match(html,/B許可與C通訊要分開/);assert.match(html,/本章閱讀與情境檢核已完成/);
 assert.match(html,/全章 33 節均已加入深入講解/);assert.match(html,/§91.155\(e\)/);
 assert.match(html,/Part 107已施行/);assert.match(html,/不能以目視空白作授權/);
 assert.ok(html.includes('https://sanctuaries.noaa.gov/flight/noaa-regulated-overflight-zones.html'));
});

test('Chapter 16 navigation foundations render twenty-three figures with honest partial coverage',()=>{
 const c=studyDocuments.find(d=>d.id==='phak25c').chapters[15];
 const saved=JSON.stringify({read:[c.id],answers:{[c.id]:c.answer},notes:{[c.id]:'風箭頭與來向相反'}});
 const html=environment('#chapter/'+c.id,undefined,saved).element('#app').innerHTML;
 assert.equal(c.detailSections.length,62);assert.ok(c.detailSections.slice(0,29).every(s=>s.lessonBlocks?.length));
 assert.ok(c.detailSections.slice(46).every(s=>!s.lessonBlocks?.length));
 const blocks=c.detailSections.slice(0,29).flatMap(s=>s.lessonBlocks);
 assert.equal(blocks.length,43);assert.equal(blocks.filter(b=>b.table).length,8);assert.equal(blocks.filter(b=>b.check).length,15);
 const figures=blocks.filter(b=>b.figure).map(b=>b.figure),pages=[2,3,4,4,5,6,6,6,7,7,8,8,9,10,10,10,11,13,14,14,15,16,16];
 assert.equal(figures.length,23);
 for(let n=1;n<=23;n++){
  const f=figures.find(f=>f.label.startsWith('Figure 16-'+n+' ·'));assert.ok(f);
  assert.equal(f.page,'16-'+pages[n-1]);assert.equal(f.url,'https://www.faa.gov/sites/faa.gov/files/18_phak_ch16.pdf#page='+pages[n-1]);assert.ok(html.includes(f.url));
 }
 const escape=s=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
 for(const b of blocks){
  assert.ok(html.includes(escape(b.title)));for(const p of b.paragraphs)assert.ok(html.includes(escape(p)));
  if(b.table){assert.ok(b.table.rows.every(r=>r.length===b.table.headers.length));assert.ok(html.includes('<caption>'+escape(b.table.caption)+'</caption>'));}
  if(b.check){assert.ok(html.includes('<summary>想一想：'+escape(b.check.question)+'</summary>'));assert.ok(html.includes(escape(b.check.answer)));}
 }
 assert.match(html,/風箭頭與來向相反/);assert.match(html,/本章閱讀與情境檢核已完成/);
 assert.match(html,/本輪深化前 46 節/);assert.match(html,/CDI時間／距離估算至章末仍為既有概述/);
 assert.match(html,/19.92421 US gal/);assert.match(html,/Figure 16-19的數字不能同時成立/);
 assert.match(html,/Figure 16-22實際是在量真航向/);assert.match(html,/Figure 16-23實際是在量風修正角/);
});

test('Chapter 16 continuation renders flight planning and VOR through the RMI example',()=>{
 const c=studyDocuments.find(d=>d.id==='phak25c').chapters[15];
 const saved=JSON.stringify({read:[c.id],answers:{[c.id]:c.answer},notes:{[c.id]:'38 gallons是機上可用油量'}});
 const html=environment('#chapter/'+c.id,undefined,saved).element('#app').innerHTML;
 const blocks=c.detailSections.slice(29,46).flatMap(s=>s.lessonBlocks);
 assert.ok(c.detailSections.slice(29,46).every(s=>s.lessonBlocks?.length));
 assert.equal(blocks.length,25);assert.equal(blocks.filter(b=>b.table).length,6);assert.equal(blocks.filter(b=>b.check).length,13);
 const pages=[17,19,20,21,22,24,24,25,25,26];
 for(let i=0;i<10;i++){
  const f=blocks.find(b=>b.figure?.label.startsWith('Figure 16-'+(24+i)+' ·'))?.figure;
  assert.ok(f);assert.equal(f.page,'16-'+pages[i]);assert.equal(f.url,'https://www.faa.gov/sites/faa.gov/files/18_phak_ch16.pdf#page='+pages[i]);assert.ok(html.includes(f.url));
 }
 const escape=s=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
 for(const b of blocks){
  assert.ok(html.includes(escape(b.title)));for(const p of b.paragraphs)assert.ok(html.includes(escape(p)));
  if(b.table){assert.ok(b.table.rows.every(r=>r.length===b.table.headers.length));assert.ok(html.includes('<caption>'+escape(b.table.caption)+'</caption>'));}
  if(b.check){assert.ok(html.includes('<summary>想一想：'+escape(b.check.question)+'</summary>'));assert.ok(html.includes(escape(b.check.answer)));}
 }
 assert.match(html,/38 gallons是機上可用油量/);assert.match(html,/本章閱讀與情境檢核已完成/);
 assert.match(html,/8,000／10,000/);assert.match(html,/FAA Form 7233-4/);assert.match(html,/高於發射天線/);
 assert.match(html,/CDI時間／距離估算至章末仍為既有概述/);
});


test('a delayed PHAK chapter cannot overwrite a newer route',async()=>{
 const env=environment('#home');
 let resolve;
 env.context.pendingChapter=new Promise(r=>{resolve=r;});
 env.context.lazyDocs=studyDocuments.map(d=>({...d,fullChapters:[]}));
 vm.runInContext('study={docs:lazyDocs,cleanStudyState,chapterProgress,ensurePhak:()=>pendingChapter}',env.context);
 env.context.location.hash='#chapter/phak25c-1';
 env.events.hashchange();
 assert.match(env.element('#app').innerHTML,/載入本章內容/);
 env.context.location.hash='#home';
 env.events.hashchange();
 const home=env.element('#app').innerHTML;
 env.context.lazyDocs[1].fullChapters.push('phak25c-1');
 resolve();
 await new Promise(r=>setImmediate(r));
 assert.equal(env.element('#app').innerHTML,home);
});

test('a failed obsolete chapter download does not replace the current page with an error',async()=>{
 const env=environment('#home');
 let reject;
 env.context.pendingChapter=new Promise((_,r)=>{reject=r;});
 env.context.lazyDocs=studyDocuments.map(d=>({...d,fullChapters:[]}));
 vm.runInContext('study={docs:lazyDocs,cleanStudyState,chapterProgress,ensurePhak:()=>pendingChapter}',env.context);
 env.context.location.hash='#chapter/phak25c-1';env.events.hashchange();
 env.context.location.hash='#learn';env.events.hashchange();
 const learning=env.element('#app').innerHTML;
 reject(new Error('Network unavailable'));
 await new Promise(r=>setImmediate(r));
 assert.equal(env.element('#app').innerHTML,learning);
});
