/* Theme preference is scoped to this browser; no study progress is modified. */
(() => {
  'use strict';
  const key='flightdeck.theme.v1', root=document.documentElement;
  let mode='day';
  try { if(localStorage.getItem(key)==='night')mode='night'; } catch {}
  const apply = (value, persist=false) => {
    mode=value==='night'?'night':'day';
    root.dataset.theme=mode;
    const themeColor=document.querySelector('meta[name="theme-color"]');
    if(themeColor)themeColor.content=mode==='night'?'#111918':'#152c27';
    const btn=document.getElementById('theme-toggle');
    if(btn){
      const night=mode==='night';
      btn.setAttribute('aria-pressed',String(night));
      btn.setAttribute('aria-label',night?'切換至白天模式 / Switch to day mode':'切換至夜間模式 / Switch to night mode');
      btn.title=night?'Switch to Day':'Switch to Night';
      btn.querySelector('.theme-icon').textContent=night?'☾':'☀';
      btn.querySelector('.theme-label').textContent=night?'Night':'Day';
    }
    if(persist){try { localStorage.setItem(key,mode); } catch {}}
  };
  apply(mode);
  const init=()=>{apply(mode);document.getElementById('theme-toggle')?.addEventListener('click',()=>apply(mode==='day'?'night':'day',true));};
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init();
  window.addEventListener('storage',event=>{if(event.key===key)apply(event.newValue==='night'?'night':'day');});
})();
