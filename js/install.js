// Offline copy, and a one-time hint about adding the game to the home screen.
const alone=matchMedia('(display-mode: standalone), (display-mode: fullscreen)').matches||navigator.standalone;
const ios=/iPhone|iPad|iPod/.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
if('serviceWorker'in navigator){const had=!!navigator.serviceWorker.controller;let fresh=false;
 navigator.serviceWorker.register('sw.js').then(r=>document.addEventListener('visibilitychange',()=>{if(!document.hidden)r.update().catch(()=>{})})).catch(()=>{});
 // a new version has arrived: switch to it, but never in the middle of a match
 navigator.serviceWorker.addEventListener('controllerchange',()=>{if(had)fresh=true});setInterval(()=>{if(fresh&&window.TB?.mode==='menu'&&window.TB.ui.cur==='home'){fresh=false;location.reload()}},1500)}
navigator.storage?.persist?.().catch(()=>{});
let seen=0;try{seen=localStorage.getItem('tbInstall')}catch{}
let ask;addEventListener('beforeinstallprompt',e=>{e.preventDefault();ask=e;show('Install TOPBINS to play full screen and offline.','Install',()=>ask.prompt())});
function show(t,b,f){if(seen||alone||document.getElementById('inst'))return;const d=document.createElement('div');d.id='inst';d.style.cssText='position:absolute;right:calc(14px + var(--sr));bottom:calc(14px + var(--sb));max-width:300px;background:var(--dug);padding:12px 14px;display:flex;gap:14px;align-items:center;z-index:9;pointer-events:auto';const p=document.createElement('span');p.textContent=t;const k=document.createElement('button');k.className='alt';k.textContent=b;k.onclick=()=>{d.remove();try{localStorage.setItem('tbInstall','1')}catch{}seen=1;f?.()};d.append(p,k);document.getElementById('root').append(d);const o=setInterval(()=>{if(window.TB?.mode!=='menu'){d.remove();clearInterval(o)}},700)}
const w=setInterval(()=>{if(!window.ready)return;clearInterval(w);if(ios&&!alone)setTimeout(()=>show('For full screen, tap Share, then Add to Home Screen.','Got it'),900)},300);
