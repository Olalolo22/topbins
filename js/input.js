// Touch pad, keyboard and gamepad, all feeding the same small set of actions.
const {hypot,min,max,abs}=Math;
export const BTN={// default spots, measured from the bottom-right corner in px at a 390px-tall screen
 sprint:{x:66,y:62,r:41},shoot:{x:78,y:160,r:44},pass:{x:164,y:66,r:40},through:{x:172,y:152,r:33},lob:{x:148,y:226,r:27},skill:{x:58,y:246,r:27}};
const LAB={att:{sprint:'Sprint',shoot:'Shoot',pass:'Pass',through:'Through',lob:'Lob',skill:'Skill'},def:{sprint:'Sprint',shoot:'Tackle',pass:'Switch',through:'Slide',lob:'Keeper',skill:'Press'}};
export class Input{
  constructor(root,api){this.root=root;this.api=api;this.move={x:0,y:0};this.sprint=false;this.held={};this.keys={};this.touch=matchMedia('(pointer:coarse)').matches||'ontouchstart'in window;this.pad=document.getElementById('pad');this.stick=document.getElementById('stick');this.box=document.getElementById('btns');this.els={};this.turn=false;this.mode='att';this.lay=JSON.parse(JSON.stringify(BTN));this.load();
    for(const k in BTN){const e=document.createElement('div');e.className='tb-b'+(k==='shoot'?' main':'');e.innerHTML='<svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="47"/></svg><span></span>';this.box.append(e);this.els[k]=e;e.addEventListener('pointerdown',ev=>this.bd(k,ev));e.addEventListener('pointermove',ev=>this.bm(k,ev));for(const t of['pointerup','pointercancel','lostpointercapture'])e.addEventListener(t,ev=>this.bu(k,ev,t))}
    this.labels('att');this.zone=document.getElementById('gl');this.sid=null;
    this.zone.addEventListener('pointerdown',e=>this.sd(e));this.zone.addEventListener('pointermove',e=>this.sm(e));for(const t of['pointerup','pointercancel'])this.zone.addEventListener(t,e=>this.su(e));
    addEventListener('keydown',e=>this.kd(e));addEventListener('keyup',e=>this.ku(e));addEventListener('blur',()=>this.reset());for(const t of['touchstart','touchmove','gesturestart','contextmenu','dblclick'])document.addEventListener(t,e=>{if(!e.target.closest?.('.body,input,select')||t==='gesturestart')e.cancelable&&e.preventDefault&&(t!=='touchstart'||e.target===this.zone||e.target.closest?.('.tb-b'))&&e.preventDefault()},{passive:false})}
  load(){try{const s=JSON.parse(localStorage.getItem('tbLay'));if(s)for(const k in BTN)if(s[k])Object.assign(this.lay[k],s[k])}catch{}}
  save(){try{localStorage.setItem('tbLay',JSON.stringify(this.lay))}catch{}}
  pt(e){return this.turn?[e.clientY,innerWidth-e.clientX]:[e.clientX,e.clientY]}
  place(w,h){this.w=w;this.h=h;const k=this.k=max(.82,min(1.5,h/390)),cs=getComputedStyle(this.root);const probe=document.createElement('div');probe.style.cssText='position:absolute;padding:var(--st) var(--sr) var(--sb) var(--sl);visibility:hidden';this.root.append(probe);const q=getComputedStyle(probe);const sr=parseFloat(q.paddingRight)||0,sb=parseFloat(q.paddingBottom)||0;this.sl=parseFloat(q.paddingLeft)||0;probe.remove();this.sr=sr;this.sb=sb;
    for(const n in this.lay){const b=this.lay[n],e=this.els[n],r=b.r*k;e.style.width=e.style.height=r*2+'px';e.style.left=w-sr-b.x*k-r+'px';e.style.top=h-sb*.6-b.y*k-r+'px';e.style.fontSize=max(12,r*.44)+'px'}
    this.rest=[this.sl+100*k,h-sb*.5-92*k];if(this.sid==null)this.drawStick(...this.rest,0,0)}
  drawStick(x,y,dx,dy){this.stick.style.left=x+'px';this.stick.style.top=y+'px';this.stick.firstChild.style.transform=`translate(${dx}px,${dy}px)`}
  labels(m){if(this.mode===m&&this.lab)return;this.mode=m;this.lab=1;for(const k in this.els)this.els[k].lastChild.textContent=LAB[m][k]}
  show(on){this.pad.hidden=!(on&&this.touch)}
  reset(){this.sid=null;this.move.x=this.move.y=0;this.stick.classList.remove('on');for(const k in this.held)this.rel(k,true);this.held={};this.keys={};this.sprint=false;if(this.rest)this.drawStick(...this.rest,0,0)}
  // left thumb
  sd(e){this.api.wake?.();if(this.api.tap?.())return;if(e.pointerType==='mouse'||!this.api.live())return;const[x,y]=this.pt(e);if(x>this.w*.5||this.sid!=null)return;this.sid=e.pointerId;try{this.zone.setPointerCapture(e.pointerId)}catch{}const R=64;this.o=[max(this.sl+R*.8,x),min(this.h-R*.8,y)];this.stick.classList.add('on');this.upd(x,y)}
  sm(e){if(e.pointerId===this.sid)this.upd(...this.pt(e))}
  upd(x,y){const R=52;let dx=x-this.o[0],dy=y-this.o[1],d=hypot(dx,dy);if(d>R*1.35){const k=(d-R*1.35)/d;this.o[0]+=dx*k;this.o[1]+=dy*k;dx=x-this.o[0];dy=y-this.o[1];d=hypot(dx,dy)}const m=min(1,d/R);const dz=m<.16?0:m;this.move.x=d?dx/d*dz:0;this.move.y=d?dy/d*dz:0;const c=min(d,R);this.drawStick(...this.o,d?dx/d*c:0,d?dy/d*c:0)}
  su(e){if(e.pointerId!==this.sid)return;this.sid=null;this.move.x=this.move.y=0;this.stick.classList.remove('on');this.drawStick(...this.rest,0,0)}
  // right-hand buttons
  bd(k,e){e.preventDefault();e.stopPropagation();this.api.wake?.();const[x,y]=this.pt(e);if(this.edit){this.sel=k;for(const n in this.els)this.els[n].classList.toggle('sel',n===k);this.drag={id:e.pointerId,x,y,bx:this.lay[k].x,by:this.lay[k].y};this.els[k].setPointerCapture(e.pointerId);this.onSel?.(k);return}
    try{this.els[k].setPointerCapture(e.pointerId)}catch{}this.press(k,x,y,e.pointerId)}
  bm(k,e){const[x,y]=this.pt(e);if(this.edit){const d=this.drag;if(d&&d.id===e.pointerId){const b=this.lay[k],r=b.r;b.x=min(this.w/this.k-r-8,max(r+4,d.bx-(x-d.x)/this.k));b.y=min(this.h/this.k-r-4,max(r+4,d.by-(y-d.y)/this.k));this.place(this.w,this.h)}return}
    const h=this.held[k];if(h&&h.id===e.pointerId){h.dx=x-h.x;h.dy=y-h.y;if(hypot(h.dx,h.dy)>16)h.drag=1}}
  bu(k,e,t){if(this.edit){if(this.drag&&this.drag.id===e.pointerId){this.drag=null;this.save()}return}const h=this.held[k];if(h&&h.id===e.pointerId)this.rel(k,t==='pointercancel')}
  press(k,x=0,y=0,id='k'){if(this.held[k])return;this.held[k]={x,y,id,dx:0,dy:0,t:performance.now(),drag:0};this.els[k].classList.add('dn');if(k==='sprint')this.sprint=true;this.api.down(k)}
  rel(k,cancel){const h=this.held[k];if(!h)return;delete this.held[k];this.els[k].classList.remove('dn');this.ring(k,0);if(k==='sprint')this.sprint=false;this.api.up(k,h,cancel)}
  ring(k,v){const c=this.els[k].querySelector('circle');const n=(v*295).toFixed(0);if(c._v!==n){c._v=n;c.style.strokeDasharray=n+' 400'}}
  kd(e){if(e.repeat)return;if(e.target.tagName==='INPUT')return;const k=MAP[e.code];if(e.code==='Escape'||e.code==='KeyP'){this.api.pause();return}if(e.code==='Enter'||e.code==='Space')this.api.tap?.();if(!k)return;if(this.api.live()){e.preventDefault();this.api.wake?.()}if(k[0]==='m'){this.keys[k]=1;this.km()}else if(this.api.live())this.press(k)}
  ku(e){const k=MAP[e.code];if(!k)return;if(k[0]==='m'){delete this.keys[k];this.km()}else this.rel(k)}
  km(){const K=this.keys;let x=(K.mr?1:0)-(K.ml?1:0),y=(K.md?1:0)-(K.mu?1:0);const d=hypot(x,y)||1;this.move.x=x/d;this.move.y=y/d}
  poll(){// gamepad
    const g=navigator.getGamepads?.()[0]||[...(navigator.getGamepads?.()||[])].find(Boolean);if(!g)return;const x=g.axes[0]||0,y=g.axes[1]||0,d=hypot(x,y);if(d>.18){this.move.x=x/max(1,d);this.move.y=y/max(1,d);this.gp=1}else if(this.gp){this.gp=0;this.move.x=this.move.y=0}
    const B={0:'pass',1:'shoot',2:'lob',3:'through',4:'skill',5:'sprint',7:'sprint'};for(const i in B){const p=g.buttons[i]?.pressed,w=(this.gb??={})[i];if(p&&!w&&this.api.live())this.press(B[i]);if(!p&&w)this.rel(B[i]);this.gb[i]=p}const h=this.held.shoot;if(h&&h.id==='k'){const ax=g.axes[2]||0,ay=g.axes[3]||0;if(hypot(ax,ay)>.3){h.drag=1;h.dx=ax*70;h.dy=ay*60}}const s=g.buttons[9]?.pressed;if(s&&!this.gs)this.api.pause();this.gs=s}
}
const MAP={ArrowLeft:'ml',ArrowRight:'mr',ArrowUp:'mu',ArrowDown:'md',KeyA:'ml',KeyD:'mr',KeyW:'mu',KeyS:'md',Space:'shoot',KeyJ:'shoot',KeyK:'pass',KeyL:'through',KeyI:'lob',ShiftLeft:'sprint',ShiftRight:'sprint',KeyF:'skill',KeyE:'skill'};
