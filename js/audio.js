// Crowd, ball and referee sounds plus the commentator. Everything is decoded on demand.
const {min,max,random}=Math;const pick=a=>a[Math.floor(random()*a.length)];
const b64=s=>{const b=atob(s),u=new Uint8Array(b.length);for(let i=0;i<b.length;i++)u[i]=b.charCodeAt(i);return u.buffer};
export class Sound{
  constructor(set){this.set=set;this.buf={};this.last={};this.q=null;this.talk=0;this.pr=0}
  async init(){if(this.c)return;const C=window.AudioContext||window.webkitAudioContext;if(!C)return;try{const c=this.c=new C;this.m=c.createGain();this.cg=c.createGain();this.sg=c.createGain();this.vg=c.createGain();this.duck=c.createGain();const k=c.createDynamicsCompressor();k.threshold.value=-10;k.ratio.value=4;this.cg.connect(this.duck);this.duck.connect(this.m);this.sg.connect(this.m);this.vg.connect(this.m);this.m.connect(k);k.connect(c.destination);this.vol();
      this.lib=await(await fetch('snd/sfx.json')).json();await Promise.all(Object.keys(this.lib).map(async n=>{this.buf[n]=await this.dec(b64(this.lib[n]))}));this.lib=null;this.beds();fetch('snd/voice.json').then(r=>r.json()).then(j=>{this.vo=j}).catch(()=>{})}catch(e){console.warn('sound off',e)}}
  dec(b){return new Promise((r,j)=>{const p=this.c.decodeAudioData(b,r,j);p?.catch?.(()=>{})})}
  vol(){if(!this.c)return;const s=this.set;this.cg.gain.value=s.crowd*.9;this.sg.gain.value=s.sfx;this.vg.gain.value=s.voice*1.25}
  wake(){if(!this.c)this.init();else if(this.c.state!=='running')this.c.resume?.()}
  sleep(){this.c?.suspend?.()}
  beds(){const mk=(n,P)=>{const s=this.c.createBufferSource(),g=this.c.createGain();s.buffer=this.buf[n];s.loop=true;s.loopStart=.25;s.loopEnd=.25+P;g.gain.value=0;s.connect(g);g.connect(this.cg);s.start(0,.25);return g};this.bed=mk('bed',11);this.hot=mk('hot',9)}
  crowd(ex,on){if(!this.bed)return;const t=this.c.currentTime;this.bed.gain.setTargetAtTime(on?.34+ex*.16:.13,t,.5);this.hot.gain.setTargetAtTime(on?max(0,ex-.22)*.85:0,t,.35)}
  play(n,v=1,r=1,to){const b=this.buf[n];if(!b||!this.c)return;const s=this.c.createBufferSource(),g=this.c.createGain();s.buffer=b;s.playbackRate.value=r;g.gain.value=v;s.connect(g);g.connect(to||(['goal','ooh','aww','yes','boo','clap','chant1','chant2'].includes(n)?this.cg:this.sg));s.start();return s}
  every(n,gap,v,r){const t=this.c?.currentTime||0;if(t-(this.last[n]||-99)<gap)return;this.last[n]=t;return this.play(n,v,r)}
  // commentator: one line at a time; bigger moments interrupt smaller ones
  async say(k,pr=1,delay=0){if(!this.vo||!this.set.voice||!this.c)return false;const t=this.c.currentTime;if(t<this.talk&&pr<=this.pr)return false;if(pr<2&&t<this.talk+.7)return false;let names=Array.isArray(k)?k:[k];const seq=[];for(const n of names){let c=Object.keys(this.vo).filter(x=>x===n||x.replace(/\d+$/,'')===n&&!n.startsWith('t_'));if(!c.length)continue;const f=c.filter(x=>x!==this.last['v'+n]);const x=pick(f.length?f:c);this.last['v'+n]=x;seq.push(x)}if(!seq.length)return false;
    this.pr=pr;this.talk=t+delay+2;const id=this.sid=(this.sid||0)+1;const bufs=[];for(const x of seq){this.vb??={};bufs.push(this.vb[x]??=await this.dec(b64(this.vo[x])).catch(()=>null))}if(id!==this.sid)return;try{this.cur?.forEach(s=>s.stop())}catch{}this.cur=[];let at=max(this.c.currentTime,t+delay);for(const b of bufs){if(!b)continue;const s=this.c.createBufferSource();s.buffer=b;s.connect(this.vg);s.start(at);this.cur.push(s);at+=b.duration+.04}this.talk=at;const g=this.duck.gain,n=this.c.currentTime;g.cancelScheduledValues(n);g.setTargetAtTime(pr>=3?.72:.62,max(n,t+delay-.05),.08);g.setTargetAtTime(1,at-.1,.35);return true}
  hush(){try{this.cur?.forEach(s=>s.stop())}catch{}this.talk=0}
}
