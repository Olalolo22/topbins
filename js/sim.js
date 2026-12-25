// The match itself: ball physics, movement, passing, shooting, tackling, keepers, team AI and the laws of the game.
// No drawing and no browser APIs in here, so thousands of matches can be run headless to test it.
export const HL=50,HW=32,GW=3.66,GH=2.44,BR=.11,BOXX=16.5,BOXZ=20.16,SIXX=5.5,SIXZ=9.16,SPOT=11;
const DT=1/60,PI=Math.PI,TAU=PI*2,{hypot,abs,min,max,sin,cos,atan2,exp,log,sign,sqrt,floor,pow}=Math;
export const clamp=(v,a,b)=>v<a?a:v>b?b:v;const lerp=(a,b,k)=>a+(b-a)*k;export const wrap=a=>{a=(a+PI)%TAU;return a<0?a+PI:a-PI};
const sig=x=>1/(1+exp(-x));const RAD=PI/180;
export const FORM={
 '4-3-3':[['GK',0,0],['LB',.12,.8],['CB',0,.28],['CB',0,-.28],['RB',.12,-.8],['DM',.32,0],['CM',.52,.4],['CM',.52,-.4],['LW',.9,.8],['ST',1,0],['RW',.9,-.8]],
 '4-4-2':[['GK',0,0],['LB',.12,.8],['CB',0,.28],['CB',0,-.28],['RB',.12,-.8],['LM',.55,.82],['CM',.42,.25],['CM',.42,-.25],['RM',.55,-.82],['ST',.98,.22],['ST',.98,-.22]],
 '4-2-3-1':[['GK',0,0],['LB',.12,.8],['CB',0,.28],['CB',0,-.28],['RB',.12,-.8],['DM',.33,.26],['DM',.33,-.26],['LW',.74,.8],['AM',.72,0],['RW',.74,-.8],['ST',1,0]],
 '3-5-2':[['GK',0,0],['CB',.02,.48],['CB',0,0],['CB',.02,-.48],['LM',.48,.88],['CM',.42,.34],['DM',.3,0],['CM',.42,-.34],['RM',.48,-.88],['ST',.98,.22],['ST',.98,-.22]],
 '5-3-2':[['GK',0,0],['LB',.2,.86],['CB',.02,.44],['CB',0,0],['CB',.02,-.44],['RB',.2,-.86],['CM',.46,.42],['DM',.36,0],['CM',.46,-.42],['ST',.96,.22],['ST',.96,-.22]]};
export const LEVELS=[{n:'Amateur',spd:.90,re:.52,err:2.4,gk:.70,press:.5,think:.55,tk:.45,gap:1.5,near:0.3,leg:.78,brush:.18},{n:'Pro',spd:.95,re:.40,err:1.8,gk:.82,press:.7,think:.40,tk:.62,gap:1.25,near:0.25,leg:.86,brush:.32},{n:'World class',spd:.99,re:.27,err:1.25,gk:.95,press:.92,think:.26,tk:.88,gap:1.08,near:0.19,leg:.94,brush:.62},{n:'Legend',spd:1.02,re:.15,err:.9,gk:1.07,press:1.1,think:.16,tk:1.1,gap:1,near:0.13,leg:1,brush:.95}];
// ---- ball flight
const GA=.5,GB=.24;
function fly(b,dt){const gr=b.y<=BR+.004&&abs(b.vy)<.45;
  if(gr){b.y=BR;b.vy=0;const s=hypot(b.vx,b.vz);if(s>.01){const k=max(0,s-(GA+GB*s)*dt)/s;b.vx*=k;b.vz*=k}else b.vx=b.vz=0;if(b.s){const c=b.s*.35*dt,x=b.vx;b.vx+=c*b.vz;b.vz-=c*x;b.s*=1-1.6*dt}}
  else{const s=hypot(b.vx,b.vy,b.vz),k=.0125*s*dt,c=b.s*dt,x=b.vx;b.vx+=-k*b.vx+c*b.vz;b.vz+=-k*b.vz-c*x;b.vy+=(-9.81-.0125*s*b.vy)*dt;b.s*=1-.25*dt}
  b.x+=b.vx*dt;b.y+=b.vy*dt;b.z+=b.vz*dt;
  if(b.y<BR&&b.vy<0){b.y=BR;const v=-b.vy;b.vy=v>1?v*.6:0;b.vx*=.84;b.vz*=.84;b.s*=.6;return v}return 0}
const rollV0=(d,v1)=>{let a=v1,b=45;const c=GA/GB;for(let i=0;i<22;i++){const v=(a+b)/2,T=log((v+c)/(v1+c))/GB,x=(v+c)*(1-exp(-GB*T))/GB-c*T;if(x<d)a=v;else b=v}return b};
const rollT=(v0,d)=>{const c=GA/GB;let a=0,b=log((v0+c)/c)/GB;if((v0+c)*(1-exp(-GB*b))/GB-c*b<d)return b+3;for(let i=0;i<18;i++){const T=(a+b)/2;if((v0+c)*(1-exp(-GB*T))/GB-c*T<d)a=T;else b=T}return b};
export function solveTo(f,x,y,z,T,s=0){let vx=(x-f.x)/T,vz=(z-f.z)/T,vy=(y-f.y)/T+4.905*T;for(let k=0;k<5;k++){const b={x:f.x,y:f.y,z:f.z,vx,vy,vz,s};let t=0;while(t<T-.001){const h=min(1/40,T-t);const g=b.y;fly(b,h);if(b.y<=BR&&g>BR&&t<T-.1){}t+=h}vx+=(x-b.x)/T;vz+=(z-b.z)/T;vy+=(y-b.y)/T*.9}return{vx,vy,vz,s}}
// ---- clip tables
const SHOTS=['shot/idle/020','shot/idle/090','shot/sprint/010_close','shot/sprint/010_short_bit_longer','shot/sprint/030','shot/sprint/020_left','shot/walk/010_short','shot/walk/010_short_bit_longer','shot/walk/090_2step','shot/sprint/090_2step','shot/walk/180_turn'];
const PASSES=['pass/idle/000','pass/idle/090','pass/idle/180','pass/sprint/000','pass/sprint/045','pass/sprint/090','pass/sprint/180','pass/walk/000','pass/walk/000_short','pass/walk/045','pass/walk/090','pass/walk/090_short','pass/walk/135','pass/dribble/180_turn'];
const LOBS=['highpass/idle/020','highpass/idle/090','highpass/dribble/000','highpass/walk/000','highpass/walk/080','highpass/sprint/090','highpass/walk/180_turn'];
const NOM={idle:.8,dribble:3.5,walk:5,sprint:7.3};
export class Match{
  constructor(clips,o){this.C=clips.c||clips;this.o={half:180,offside:true,level:1,mode:'match',...o};let s=(o.seed??Math.random()*1e9)|0;this.rnd=()=>{s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
    this.ev=[];this.t=0;this.clock=0;this.period=1;this.state='kickoff';this.st=0;this.score=[0,0];this.goals=[];this.lv=LEVELS[this.o.level];
    this.b={x:0,y:BR,z:0,vx:0,vy:0,vz:0,s:0};this.owner=null;this.last=null;this.lastTeam=0;this.pred=null;this.net=null;this.offs=null;this.passTo=null;this.added=0;this.slow=1;
    this.teams=[0,1].map(i=>{const d=o.teams[i],f=FORM[d.form||'4-3-3'];const T={i,d,dir:i?-1:1,human:o.human===i||o.human==='both',ctrl:null,att:.5,line:-20,P:[],stats:{shots:0,on:0,poss:0,passes:0,passOk:0,tackles:0,fouls:0,corners:0,saves:0,offs:0},lastSwitch:-9,think:0,press:null,cover:null,in:{x:0,z:0}};
      T.P=d.squad.slice(0,11).map((q,k)=>({team:T,i:k,id:i*11+k,q,pos:f[k][0],d0:f[k][1],v0:f[k][2],gk:k===0,x:0,z:0,vx:0,vz:0,face:i?-PI/2:PI/2,act:null,wx:0,wz:0,ws:0,fb:0,fat:0,cool:0,stun:0,tt:0,think:this.rnd()*.3,run:0,yel:0,off:false,jx:0,jz:0,aim:null,lean:0,ph:this.rnd()}));return T});
    this.all=[...this.teams[0].P,...this.teams[1].P];this.kickTeam=this.rnd()<.5?0:1;this.first=this.kickTeam;
    if(this.o.mode==='shootout')this.startShootout();else this.arrange({type:'kickoff',team:this.kickTeam})}
  R(a=1){return(this.rnd()-.5)*2*a}
  G(){return(this.rnd()+this.rnd()+this.rnd()+this.rnd()-2)*.87}
  emit(t,d={}){this.ev.push({t,at:this.t,clock:this.clock,...d})}
  skill(p,k){const v=p.q[k]/100;return clamp(v*(1-.12*p.fat),.2,1)}
  vmax(p){const lv=p.team.human?1:this.lv.spd;return(6.7+1.9*this.skill(p,'pac'))*lv*(1-.10*p.fat)}
  opp(T){return this.teams[1-T.i]}
  live(T){return T.P.filter(p=>!p.off)}
  // ---------- actions
  act(p,clip,o={}){const c=this.C[clip];p.act={clip,mir:!!o.mir,ct:o.t0||0,rate:o.rate||1,dur:c.d,contact:o.contact??null,fire:o.fire||null,kind:o.kind||'',move:o.move||'glide',keep:o.keep??.75,scale:o.scale||1,sx:o.sx??1,next:o.next||null,face0:p.face,yaw:((c.y1-c.y0)*RAD)*(o.mir?-1:1),nudge:o.nudge||null,turn:o.turn||0,free:o.free??c.d,rx:0,rz:0,id:++this.aid||(this.aid=1),data:o.data};
    const r=this.rootAt(p.act,p.act.ct);p.act.rx=r[0];p.act.rz=r[1];return p.act}
  rootAt(a,t){const c=this.C[a.clip];const R=this.roots?.(a.clip,t);if(R)return[R[0]*(a.mir?-1:1),R[2]];return[0,0]}
  pickClip(list,p,dl,want=.16){const sp=hypot(p.vx,p.vz);let best=null,bc=1e9;for(const n of list){const c=this.C[n];if(!c||!c.b)continue;const nom=NOM[n.split('/')[1]]||3;for(const mir of[false,true]){const bd=(c.bd||0)*(mir?-1:1)*RAD,foot=mir?(c.f==='L'?'R':'L'):c.f;const cost=abs(wrap(bd-dl))*2.2+abs(nom-sp)*.16+(foot===(p.q.foot||'R')?0:.28)+max(0,c.b[0]-want)*1.5;if(cost<bc){bc=cost;best={n,mir,c,bd,rest:wrap(dl-bd)}}}}return best}
  // swing at a ball the player has at his feet
  kick(p,kind,dirAng,list,fire,want=.15,extra={}){const dl=wrap(dirAng-p.face),k=this.pickClip(list,p,dl,want),tc=k.c.b[0],rate=clamp(tc/max(want,.06),.9,2.0),t0=max(0,tc-want*rate);const a=this.act(p,k.n,{mir:k.mir,rate,t0,contact:tc,kind,fire,keep:.72,turn:k.rest/((tc-t0)/rate),free:min(k.c.d,tc+.26*rate),...extra});a.dirAng=dirAng;p.cool=.2;return a}
  // ---------- passing
  mateFor(p,ax,az,mode,wide){let best=null,bs=-1e9;const T=p.team,d=T.dir,m=hypot(ax,az);const fx=m>.2?ax/m:sin(p.face),fz=m>.2?az/m:cos(p.face);
    for(const q of T.P){if(q===p||q.off)continue;const lead=mode==='through'?.9:.45,x=q.x+q.vx*lead-p.x+(mode==='through'?d*5:0),z=q.z+q.vz*lead-p.z,D=hypot(x,z);if(D<3||D>(mode==='lob'?62:46))continue;const c=(x*fx+z*fz)/D;if(c<(wide?-.5:.35))continue;
      const T0=D/14,s=this.laneRisk(p,p.x+x,p.z+z,T0+.1,mode==='lob',q);const hu=T.human&&mode!=='lob',ca=hu?min(1,c/.95):c;let v=ca*ca*ca*(hu?3.6:3.2)-abs(D-14)*.028-s*(hu?2.3:.85)-(hu&&mode==='pass'?max(0,D-19)*.13:0);if(T.human&&T.tgt===q&&mode==='pass')v+=.35;if(mode==='through')v+=clamp((q.x-p.x)*d,-15,25)*.035;if(q.gk)v-=1.2;if(this.o.offside&&this.isOff(q))v-=mode==='through'?1.4:.8;if(v>bs){bs=v;best=q}}
    return best||(wide?null:this.mateFor(p,ax,az,mode,1))}
  // chance that the other side gets to a pass first: walk along the lane until the receiver can meet it
  laneRisk(p,x,z,T,high,rec){const O=this.opp(p.team),re=.27+(O.human?.05:this.lv.re*.4);let r=0,r2=0;
    for(const s of high?[.94,1]:[.1,.22,.34,.46,.58,.7,.82,.92,1]){const px=lerp(p.x,x,s),pz=lerp(p.z,z,s),tb=T*s;let m1=9,m2=9;for(const q of O.P){if(q.off)continue;const d=hypot(q.x+q.vx*.3-px,q.z+q.vz*.3-pz),to=max(0,d-.65)/6.5+re*min(1,d/1.8);if(to<m1){m2=m1;m1=to}else if(to<m2)m2=to}
      const got=rec&&max(0,hypot(rec.x+rec.vx*.3-px,rec.z+rec.vz*.3-pz)-.55)/7;if(rec&&got<=tb||s===1){const a=max(got||0,tb),e=sig((a-max(m1,tb*.55)+(high?.12:.10))/.2)*(high?.92:.9),e2=sig((a-max(m2,tb*.55)-.1)/.17)*.35;return 1-(1-r)*(1-r2*.4)*(1-e)*(1-e2)}
      r=max(r,sig(-(m1-tb)/.10));r2=max(r2,sig(-(m2-tb)/.10))}return r}
  pv(D,h){return 6.6+min(D,30)*.07+(h?.5+min(D,30)*.05:0)}
  passTime(D,v1=6){const v0=min(27,rollV0(D,v1));return[v0,rollT(v0,D)]}
  doPass(p,m,mode,o={}){const T=p.team,b=this.b;let ang;if(m)ang=atan2(m.x+m.vx*.5-p.x+(mode==='through'?T.dir*4:0),m.z+m.vz*.5-p.z);else ang=o.ang??p.face;
    const high=mode==='lob'||mode==='highthrough'||mode==='cross';
    this.kick(p,'pass',ang,high?LOBS:PASSES,()=>this.releasePass(p,m,mode,o,ang),high?.2:o.quick?.11:.14)}
  releasePass(p,m,mode,o,ang){const T=p.team,b=this.b,high=mode==='lob'||mode==='highthrough'||mode==='cross';const press=this.pressure(p),sk=this.skill(p,'pas');const E=(T.human?.85:this.lv.err)*(1.18-sk)*(1+press*.7);let tx,tz,D,v;
    b.y=max(b.y,BR);
    if(m){let Tm=.6;for(let k=0;k<4;k++){const L=mode==='through'||mode==='highthrough'?1:.8;let mx=m.vx,mz=m.vz;if(mode==='through'||mode==='highthrough'){const vv=this.vmax(m)*.8;let gx=T.dir*HL-m.x,gz=-m.z*.4;const g=hypot(gx,gz)||1;mx=lerp(mx,gx/g*vv,.75);mz=lerp(mz,gz/g*vv,.75)}tx=m.x+mx*Tm*L;tz=m.z+mz*Tm*L;tx=clamp(tx,-HL+1,HL-1.2);tz=clamp(tz,-HW+1,HW-1);D=hypot(tx-b.x,tz-b.z);Tm=high?.75+D*.031:this.passTime(D,mode==='through'?4.4:this.pv(D,T.human))[1]}}
    else{D=o.dist||18;tx=b.x+sin(ang)*D;tz=b.z+cos(ang)*D}
    if(o.at){tx=o.at[0];tz=o.at[1];D=hypot(tx-b.x,tz-b.z)}
    const ea=this.G()*.068*E*(high?1.15:1);const c=cos(ea),s=sin(ea),dx=tx-b.x,dz=tz-b.z;tx=b.x+dx*c-dz*s;tz=b.z+dx*s+dz*c;
    if(high){const Tf=(mode==='cross'?.8:.75)+D*(mode==='cross'?.026:.031)*(1+this.G()*.05*E);const side=mode==='cross'?sign(b.z)*T.dir*-.12:0;const q=solveTo(b,tx,mode==='cross'?1.75:.4,tz,Tf,side);Object.assign(b,q);b.top=0}
    else{const v0=this.passTime(D,mode==='through'?4.4:this.pv(D,T.human))[0]*(1+this.G()*.06*E);const n=hypot(tx-b.x,tz-b.z)||1;b.vx=(tx-b.x)/n*v0;b.vz=(tz-b.z)/n*v0;b.vy=v0>17?.9:.15;b.s=0}
    this.struck(p,mode);this.passTo=m;this.passFrom=p;this.passT=this.t;T.stats.passes++;this.pp=T.i;if(m&&T.human&&!m.gk)this.control(T,m);this.markOffside(p);
    this.emit('kick',{p,pow:hypot(b.vx,b.vy,b.vz)/30,mode,to:m})}
  struck(p,why){this.pp=null;this.owner=null;this.last=p;this.lastTeam=p.team.i;this.kickT=this.t;p.cool=.38;this.pred=null;this.shot=null;this.passTo=null;p.tt=0;this.why=why}
  // ---------- shooting
  shotAim(p,o){const T=p.team,g=T.dir*HL,K=this.opp(T).P[0];let az,ay;if(o.az!=null){az=o.az*3.42;ay=.18+clamp(o.ay,0,1.15)*2.12}
    else{const st=o.sz;if(st!=null&&abs(st)>.25)az=st*2.9;else{const kz=K.off?0:K.z,near=sign(p.z||1);az=kz>.35?-2.75:kz<-.35?2.75:-near*2.75;if(abs(p.z)>9&&this.rnd()<.35)az=near*2.7}ay=.25+(o.pow||.5)*1.55*(.75+this.rnd()*.4);if((o.pow||0)>.93)ay+=(this.rnd()*1.1)}
    return[g,ay,az]}
  doShot(p,o={}){const[gx,ay,az]=this.shotAim(p,o),ang=atan2(gx-p.x,az-p.z);p.tt=0;this.kick(p,'shot',ang,SHOTS,()=>this.releaseShot(p,o,gx,ay,az),o.quick?.12:.18)}
  releaseShot(p,o,gx,ay,az,first=0){const b=this.b,T=p.team,D=hypot(gx-b.x,az-b.z),pow=o.pow??.6,sk=this.skill(p,'sho'),press=this.pressure(p);let sp=(19.5+12.5*pow)*(.88+.17*this.skill(p,'pow'));if(first===2)sp*=.62;
    const off=abs(wrap(atan2(gx-p.x,az-p.z)-p.face));const E=(T.human?.62+.13*this.o.level:this.lv.err)*(.55+D*.085)*(1.45-sk)*(1+press*.55+min(1.2,off)*.45+(first?.55:0)+max(0,pow-.8)*1.6)*(o.finesse?.72:1)*(o.kind==='pen'?.42:o.kind==='free'?.62:1);
    let tz=az+this.G()*E*1.15,ty=max(.12,ay+this.G()*E*.62);if(o.finesse&&o.kind!=='free')sp*=.84;const spin=(o.finesse?.42:.10)*(az-p.z>0?1:-1)*T.dir*(first===2?0:1)*(o.curl??1);
    const Tm=D/(sp*.93);const q=solveTo(b,gx,ty,tz,Tm,spin);Object.assign(b,q);this.struck(p,'shot');const on=abs(tz)<GW+.05&&ty<GH;T.stats.shots++;if(on)T.stats.on++;this.shot={p,on,z:tz,y:ty,at:this.t,D,aim:[ay,az],gk:0,pow};this.lastShot=this.shot;this.assist=this.passFrom&&this.passFrom.team===T&&this.passFrom!==p&&this.t-this.passT<9&&p.own>=this.passT-.1?this.passFrom:null;this.markOffside(p);this.opp(T).P[0].re=0;
    this.emit('shot',{p,on,D,pow:hypot(b.vx,b.vy,b.vz)/34,first,why:o.kind})}
  pressure(p){let m=0;for(const q of this.opp(p.team).P){if(q.off)continue;const d=hypot(q.x-p.x,q.z-p.z);if(d<3.2)m+=(1-d/3.2)}return min(1.3,m)}
  isOff(q){const T=q.team,d=T.dir,x=q.x*d;if(x<0)return false;const O=this.opp(T).P.filter(o=>!o.off).map(o=>o.x*d).sort((a,b)=>b-a);return x>max(O[1]??HL,this.b.x*d)+.12}
  markOffside(p){this.offs=null;if(!this.o.offside||this.sp&&['throw','corner','goalkick'].includes(this.sp.type))return;const s=[];for(const q of p.team.P)if(q!==p&&!q.off&&this.isOff(q))s.push(q);if(s.length)this.offs={team:p.team,set:s,line:[...this.opp(p.team).P].filter(o=>!o.off).map(o=>o.x*p.team.dir).sort((a,b)=>b-a)[1]}}
  // ---------- possession
  gain(p,soft){const b=this.b,T=p.team,prev=this.owner;if(this.offs&&this.offs.team===T&&this.offs.set.includes(p)){return this.offside(p)}
    if(this.lastTeam===T.i&&this.last!==p&&this.pp===T.i&&!prev)T.stats.passOk++;else if(this.lastTeam!==T.i&&this.last){this.emit('win',{p,from:this.last});this.turn=this.t}
    if(this.offs&&this.offs.team!==T)this.offs=null;
    this.pp=null;this.owner=p;this.last=p;this.lastTeam=T.i;this.pred=null;this.passTo=null;this.shot=null;p.tt=0;p.own=this.t;p.touch=0;p.think=T.human?0:max(p.think,this.lv.re*(.4+this.rnd()*.6));p.run=0;if(T.human&&!p.gk)this.control(T,p);if(p.gk&&T.human)T.gkBall=1;const rel=hypot(b.vx-p.vx,b.vz-p.vz);
    p.heavy=clamp((rel-9)/16,0,1)*(1.25-this.skill(p,'dri'));if(!soft)this.emit('touch',{p,rel})}
  drop(){this.owner=null;this.pred=null}
  control(T,p){if(!p||p.off||T.ctrl===p)return;T.ctrl=p;T.lastSwitch=this.t;this.emit('switch',{p})}
  forecast(){if(this.pred)return this.pred;const b={...this.b},P=[{x:b.x,y:b.y,z:b.z,t:0,v:hypot(b.vx,b.vz)}];for(let i=1;i<=80;i++){fly(b,.025);fly(b,.025);P.push({x:b.x,y:b.y,z:b.z,t:i*.05,v:hypot(b.vx,b.vz)})}this.predAt=this.t;return this.pred=P}
  // earliest moment p can meet the ball: {t,x,z,y}
  meet(p,maxY=1.9){const P=this.forecast(),age=this.t-this.predAt,vm=this.vmax(p);for(let i=0;i<P.length;i++){const q=P[i],t=q.t-age;if(t<0||q.y>maxY)continue;const dx=q.x-p.x-p.vx*.18,dz=q.z-p.z-p.vz*.18;const need=max(0,hypot(dx,dz)-.55)/vm+(.16);if(need<=t||i===P.length-1)return{t,x:q.x,z:q.z,y:q.y,need}}return null}
  // ---------- main step
  step(){const dt=DT;this.t+=dt;this.st+=dt;const b=this.b;
    if(this.state==='play'||this.state==='set')this.clock+=dt*(45/this.o.half);
    for(const T of this.teams)T.ctrlOwn=T.human&&this.owner===T.ctrl;
    this.rules(dt);
    if(this.state!=='pause'&&this.state!=='end'){this.brain(dt);for(const p of this.all)if(!p.off)this.move(p,dt);this.collide();this.ballStep(dt);if(this.state==='play')this.contacts(dt)}
    const T=this.owner?.team||this.teams[this.lastTeam];if(this.state==='play')T.stats.poss+=dt;for(const q of this.teams)q.att=clamp(q.att+((q===T?1:0)-q.att)*dt*1.8,0,1)}
  // ---------- moving players
  move(p,dt){p.cool=max(0,p.cool-dt);p.stun=max(0,p.stun-dt);let a=p.act;const vm=this.vmax(p);
    if(a){const pt=a.ct;a.ct+=dt*a.rate;const el=(a.ct-pt)/a.rate;
      if(a.move==='root'){const r=this.rootAt(a,min(a.ct,a.dur)),dx=(r[0]-a.rx)*a.sx,dz=(r[1]-a.rz)*a.scale;a.rx=r[0];a.rz=r[1];const c=cos(a.face0),s=sin(a.face0);p.vx=(dx*c+dz*s)/dt;p.vz=(-dx*s+dz*c)/dt}
      else{const k=a.move==='stop'?exp(-9*dt):exp(-(1-a.keep)*2.6*dt);p.vx*=k;p.vz*=k;if(a.steer&&p.ws>0){p.vx+=p.wx*a.steer*dt;p.vz+=p.wz*a.steer*dt}}
      if(a.nudge&&a.contact!=null&&pt<a.contact){p.x+=a.nudge[0]*dt;p.z+=a.nudge[1]*dt}
      if(a.turn&&a.contact!=null&&pt<a.contact){p.face=wrap(p.face+a.turn*dt);a.face0=p.face}
      if(a.contact!=null&&pt<a.contact&&a.ct>=a.contact&&a.fire){const f=a.fire;a.fire=null;f(a)}
      if(p.act===a&&a.ct>=min(a.dur,(a.free<a.dur&&!a.next)?a.free+(p.ws>.5&&a.kind!=='celebrate'?0:.1):a.dur)){const prog=clamp(a.ct/a.dur,0,1);p.face=wrap(p.face+a.yaw*(a.ct>=a.dur-.02?1:prog));p.yawFix=(p.yawFix||0)+1;p.act=null;p.lastAct=a;if(a.next)a.next()}
      p.x+=p.vx*dt;p.z+=p.vz*dt}
    else{let tx=p.wx*p.ws,tz=p.wz*p.ws;if(p.stun>0){tx*=.35;tz*=.35}const has=this.owner===p;const lim=vm*(has?.93:1);const s=hypot(tx,tz);if(s>lim){tx*=lim/s;tz*=lim/s}
      let dx=tx-p.vx,dz=tz-p.vz;const d=hypot(dx,dz),sp=hypot(p.vx,p.vz),br=(tx*p.vx+tz*p.vz)<sp*sp*.5;const A=(br?19:13)*(.82+.36*this.skill(p,'agi'))*(p.team.human&&p===p.team.ctrl?1.15:1)*(has?.92:1)*(sp>5.5&&!br?.72:1)*dt;if(d>A){dx*=A/d;dz*=A/d}p.vx+=dx;p.vz+=dz;p.x+=p.vx*dt;p.z+=p.vz*dt;
      const n=hypot(p.vx,p.vz);let want=null;if(p.fb>0||n<.6&&!has)want=p.lookX!=null?atan2(p.lookX-p.x,p.lookZ-p.z):atan2(this.b.x-p.x,this.b.z-p.z);else if(n>.35)want=atan2(p.vx,p.vz);if(has&&s>.5)want=atan2(lerp(p.vx,tx,.55),lerp(p.vz,tz,.55));
      if(want!=null){const e=wrap(want-p.face),r=(n>6?7.5:n>2?10:7)*dt;p.face=wrap(p.face+clamp(e,-r,r));p.turnRate=clamp(e,-r,r)/dt}
      const run=n>vm*.8;p.fat=clamp(p.fat+(run?.0052:-.0022)*dt*(1.5-this.skill(p,'sta'))*(180/this.o.half),0,1)}
    if(this.state==='play'||this.state==='dead'){p.x=clamp(p.x,-HL-4,HL+4);p.z=clamp(p.z,-HW-3.6,HW+3.6)}}
  collide(){const A=this.all;for(let i=0;i<A.length;i++){const p=A[i];if(p.off)continue;for(let j=i+1;j<A.length;j++){const q=A[j];if(q.off)continue;const dx=q.x-p.x,dz=q.z-p.z,d2=dx*dx+dz*dz;if(d2>.6||d2<1e-6)continue;const low=p.act?.kind==='slide'||q.act?.kind==='slide'||p.act?.kind==='down'||q.act?.kind==='down'||p.act?.kind==='dive'||q.act?.kind==='dive';const R=low?.4:.68,d=sqrt(d2);if(d>=R)continue;const o=(R-d)*.5,nx=dx/d,nz=dz/d;let a=.5;if(p.team!==q.team){a=clamp(.5+(this.skill(q,'phy')-this.skill(p,'phy'))*.8,.2,.8)}p.x-=nx*o*2*a;p.z-=nz*o*2*a;q.x+=nx*o*2*(1-a);q.z+=nz*o*2*(1-a);const rv=(q.vx-p.vx)*nx+(q.vz-p.vz)*nz;if(rv<0&&!low){p.vx+=nx*rv*.45;p.vz+=nz*rv*.45;q.vx-=nx*rv*.45;q.vz-=nz*rv*.45}}}}
  // ---------- ball
  ballStep(dt){const b=this.b,p=this.owner;
    if(this.hold){const h=this.hold;b.vx=h.vx;b.vz=h.vz;b.vy=0;b.held=h;b.x=h.x+sin(h.face)*.34;b.z=h.z+cos(h.face)*.34;b.y=1.12;return}b.held=null;
    if(this.state==='set'){b.vx=b.vy=b.vz=0;b.x=this.sp.x;b.z=this.sp.z;b.y=BR;return}
    if(p&&this.state!=='goal'){this.dribble(p,dt);return}
    const px=b.x,py=b.y,pz=b.z;const n=2;for(let i=0;i<n;i++){const v=fly(b,dt/n);if(v>1.4)this.emit('bounce',{v});this.frame(b)}
    this.inNet(b,px,pz,dt)}
  frame(b){// posts, bar
    const sx=sign(b.x)||1,gx=sx*(HL+.06),r=BR+.06;for(const z of[-GW-.06,GW+.06]){const dx=b.x-gx,dz=b.z-z,d=hypot(dx,dz);if(d<r&&b.y<GH+.1&&d>1e-5){const nx=dx/d,nz=dz/d,vn=b.vx*nx+b.vz*nz;if(vn<0){b.vx-=1.62*vn*nx;b.vz-=1.62*vn*nz;b.x=gx+nx*r;b.z=z+nz*r;this.pred=null;if(vn<-3)this.emit('post',{v:-vn,bar:0});if(this.shot)this.shot.post=1}}}
    if(abs(b.z)<GW+.1){const dx=b.x-gx,dy=b.y-(GH+.06),d=hypot(dx,dy);if(d<r&&d>1e-5){const nx=dx/d,ny=dy/d,vn=b.vx*nx+b.vy*ny;if(vn<0){b.vx-=1.6*vn*nx;b.vy-=1.6*vn*ny;b.x=gx+nx*r;b.y=GH+.06+ny*r;this.pred=null;if(vn<-3)this.emit('post',{v:-vn,bar:1});if(this.shot)this.shot.post=1}}}}
  inNet(b,px,pz,dt){const s=sign(b.x),X=abs(b.x),dep=2.1;if(X>HL&&X<HL+dep+.6&&abs(b.z)<GW+.9&&b.y<GH+.5){const inside=abs(b.z)<GW&&b.y<GH;
      const wasIn=this.netIn;if(!wasIn&&abs(px)<=HL+.12&&inside)this.netIn=1;
      if(this.netIn){const back=HL+dep-(b.y/GH)*.7;if(X>back&&b.vx*s>0){if(!this.net||this.t-this.net.t>.25)this.net={t:this.t,x:b.x,y:b.y,z:b.z,v:hypot(b.vx,b.vy,b.vz),s,side:0};b.vx*=-.12;b.vy*=.35;b.vz*=.35;b.x=s*back;this.emit('net',{v:this.net.v})}
        if(abs(b.z)>GW-BR&&b.vz*b.z>0){b.vz*=-.15;b.vx*=.5;b.z=sign(b.z)*(GW-BR);if(!this.net||this.t-this.net.t>.25){this.net={t:this.t,x:b.x,y:b.y,z:b.z,v:8,s,side:sign(b.z)}}}if(b.y>GH-BR&&b.vy>0){b.vy*=-.2;b.y=GH-BR}
        if(this.netIn&&X<HL+.12){b.x=s*(HL+.12);b.vx=0}}
      else{// outside of the net
        if(abs(b.z)<GW+.12&&b.y<GH+.1&&X>HL+.1){if(abs(pz)>GW){b.vz*=-.2;b.vx*=.4;b.z=sign(b.z)*(GW+.13);if(!this.net||this.t-this.net.t>.3)this.net={t:this.t,x:b.x,y:b.y,z:b.z,v:6,s,side:-sign(b.z)}}else if(b.vy<0&&b.y>GH-.4){b.vy*=-.25;b.vx*=.6;b.y=GH+.12}}}}
    else this.netIn=0;
    // boards
    if(X>HL+5.4&&b.vx*s>0&&b.y<1.2){b.vx*=-.35;b.x=s*(HL+5.4)}if(abs(b.z)>HW+4.6&&b.vz*b.z>0&&b.y<1.2){b.vz*=-.35;b.z=sign(b.z)*(HW+4.6)}}
  dribble(p,dt){const b=this.b,a=p.act;if(a&&a.contact!=null&&a.fire&&(a.kind==='pass'||a.kind==='shot'||a.kind==='skill')){// roll the ball onto the kicking foot
      const c=this.C[a.clip],left=max(dt,(a.contact-a.ct)/a.rate),ox=(c.rb?c.rb[0]:0)*(a.mir?-1:1),oz=c.rb?c.rb[1]:.5,f=p.face+(a.turn||0)*left,cx=cos(f),sx=sin(f),tx=p.x+p.vx*left+ox*cx+oz*sx,tz=p.z+p.vz*left-ox*sx+oz*cx;b.vx=(tx-b.x)/left;b.vz=(tz-b.z)/left;b.x+=b.vx*dt;b.z+=b.vz*dt;b.y+=(BR-b.y)*min(1,dt*20);b.vy=0;return}
    const sp=hypot(p.vx,p.vz),want=p.ws*(p.stun>0?.35:1);p.tt-=dt;const fx=sin(p.face),fz=cos(p.face);
    // where the ball should be at the next touch
    const fast=clamp((sp-3)/5,0,1),gap=lerp(.42,1.05,fast)+(p.heavy||0)*1.5;const ddir=want>.4?wrap(atan2(p.wx,p.wz)-(p.tdir??p.face)):0;
    if(p.tt<=0||(abs(ddir)>.38&&p.since>.09)){const T=lerp(.24,.42,fast);p.tt=T;p.since=0;const ang=want>.4?atan2(p.wx,p.wz):p.face;p.tdir=ang;const e=wrap(ang-p.face),af=p.face+clamp(e,-1.9,1.9);const sv=want>.4?lerp(sp,want,.6):sp*.3;const vx=want>.4?lerp(p.vx,p.wx*want,.65):p.vx*.4,vz=want>.4?lerp(p.vz,p.wz*want,.65):p.vz*.4;const side=((p.touch=(p.touch||0)+1)&1?.09:-.09);const tx=p.x+vx*T+sin(af)*gap+cos(af)*side,tz=p.z+vz*T+cos(af)*gap-sin(af)*side;p.bt=[(tx-b.x)/T,(tz-b.z)/T];if(p.heavy>0)p.heavy=max(0,p.heavy-.5);if(sp>2)this.emit('dribble',{p,v:sp})}
    p.since=(p.since||0)+dt;if(p.bt){const k=p.tt/.42;b.vx=p.bt[0];b.vz=p.bt[1]}
    if(b.y>BR+.02){b.vy-=9.81*dt;b.y=max(BR,b.y+b.vy*dt);if(b.y<=BR)b.vy=0}else{b.y=BR;b.vy=0}
    b.x+=b.vx*dt;b.z+=b.vz*dt;
    const d=hypot(b.x-p.x,b.z-p.z);if(d>2.7||(p.act&&p.act.kind==='down')){b.vx*=.6;b.vz*=.6;this.drop();p.cool=.12}
    this.frame(b)}
  // ---------- who touches the ball
  contacts(dt){const b=this.b,O=this.owner;
    if(this.hold)return;
    if(O){for(const q of this.opp(O.team).P){if(q.off||q.act||q.stun>0||q.cool>0)continue;const d=hypot(b.x-q.x-sin(q.face)*.22,b.z-q.z-cos(q.face)*.22);if(q.gk&&this.inBox(q)&&d<1.0&&b.y<1.6&&!(O.act&&O.act.kind==='shot'&&O.act.fire)){this.gkGrab(q);return}
        if(d<.62){const od=hypot(b.x-O.x,b.z-O.z);const adv=clamp((od-hypot(b.x-q.x,b.z-q.z))*1.6+.35,.05,1.4);const human=q.team.human&&q===q.team.ctrl;const r=(1.15+2*(this.skill(q,'def')-this.skill(O,'dri')))*adv*(human?1.25:q.team.human?.8:this.lv.tk*(O.team.human?this.lv.brush:.95));if(this.rnd()<r*dt*1.5*(O.team.human&&O.act&&O.act.fire?.3:1)){this.steal(q,O,.35);return}}}
      return}
    const sp=hypot(b.vx,b.vy,b.vz);let best=null,bd=9;
    for(const p of this.all){if(p.off||p.cool>0||p.stun>.25)continue;const a=p.act;if(a&&!(a.kind==='trap'&&a.ct>(a.contact??0)))continue;const dx=b.x-p.x,dz=b.z-p.z,d=hypot(dx,dz);if(d>1.7)continue;
      if(p.gk&&this.inBox(p)&&d<.95&&b.y<2.1&&!(this.lastTeam===p.team.i&&this.why!=='head'&&this.last!==p&&this.why!=='def')){if(sp<17){this.gkGrab(p);return}}
      const fd=hypot(dx-sin(p.face)*.25,dz-cos(p.face)*.25);const rv=hypot(b.vx-p.vx,b.vz-p.vz),alien=this.lastTeam!==p.team.i;const vs=alien&&!p.team.human&&this.teams[this.lastTeam].human;if(alien&&this.kickT!=null&&this.t-this.kickT<(vs?this.lv.near:.12))continue;if(b.y<.62&&fd<(alien?lerp(.80,.52,clamp((rv-6)/10,0,1))*(vs?this.lv.leg:1):.80)+(p===this.passTo?.2:0)){if(d<bd){bd=d;best=p}}
      // blocks
      else if(sp>13&&d<.36&&b.y<1.75&&p!==this.last&&!p.gk){const n=atan2(b.vx,b.vz)+PI+this.R(1.1),v=sp*(.18+this.rnd()*.25);if(this.offs&&this.offs.team===p.team&&this.offs.set.includes(p))return this.offside(p);b.vx=sin(n)*v;b.vz=cos(n)*v;b.vy=abs(b.vy)*.4+this.rnd()*3;b.s=0;if(this.shot&&this.rnd()<.45){const g=sign(b.x);b.vx=g*(5+this.rnd()*7);b.vz=(this.rnd()<.5?-1:1)*(4+this.rnd()*5);b.vy=2+this.rnd()*4}const was=this.shot;this.pred=null;this.last=p;this.lastTeam=p.team.i;this.why='block';p.cool=.3;if(was){this.emit('block',{p});this.shot=null}return}}
    if(best){const p=best,rel=hypot(b.vx-p.vx,b.vz-p.vz);const mine=this.lastTeam===p.team.i;
      if(rel>15&&!mine&&this.rnd()<clamp((rel-13)/16,0,.75)*(1.3-this.skill(p,'def'))){const n=atan2(b.vx,b.vz)+this.R(.7),v=rel*(.25+.3*this.rnd());b.vx=sin(n)*v;b.vz=cos(n)*v;b.vy=this.rnd()*2.5;this.last=p;this.lastTeam=p.team.i;this.pred=null;this.why='block';p.cool=.3;if(this.shot){this.emit('block',{p});this.shot=null}this.offs=null;return}
      // buffered one-touch
      const T=p.team;if(T.human&&p===T.ctrl&&T.buf&&this.t-T.buf.t<(p===this.passTo?2.6:.9)){const q=T.buf;T.buf=null;this.gain(p,1);if(this.owner!==p)return;this.act1(p,q,true);return}
      const wasShot=this.shot;this.gain(p);if(this.owner!==p)return;
      if(rel>6.5&&hypot(p.vx,p.vz)<6.2){const inc=wrap(atan2(-b.vx,-b.vz)-p.face);const list=abs(inc)<1?(hypot(p.vx,p.vz)<2?['trap/idle/000_IB000']:['trap/walk/000_D000_IB000_short']):['trap/walk/lastditch/000_D000_IB090_decel_short_lastditch','trap/sprint/000_D000_IB090_decel'];const n=list[floor(this.rnd()*list.length)],c=this.C[n];this.act(p,n,{mir:inc>0,t0:max(0,c.b[0]-.03),contact:c.b[0],kind:'trap',keep:.8,free:c.b[0]+.1,rate:1.15}).steer=9}
      if(wasShot&&!p.gk)this.emit('block',{p})}}
  steal(q,O,clean=.5){const b=this.b;this.emit('tackle',{p:q,on:O});q.team.stats.tackles++;O.stun=.42;O.cool=.55;O.act=null;if(this.rnd()<.55+clean*.5){this.gain(q)}else{const a=q.face+this.R(.9),v=3+this.rnd()*4;b.vx=sin(a)*v+q.vx*.5;b.vz=cos(a)*v+q.vz*.5;b.vy=this.rnd()*1.5;this.owner=null;this.last=q;this.lastTeam=q.team.i;this.why='tackle';this.pred=null;q.cool=.12;this.offs=null}
    if(this.rnd()<.35)this.trip(O,1)}
  trip(p,lv){const s=hypot(p.vx,p.vz);const n=lv>=3?(s>4?'trip/trip_t3/sprint/000':'trip/trip_t3/walk/000_000'):lv===2?(s>4.5?'trip/trip_t2/sprint/side_behind':'trip/trip_t2/idle/000_000'):(s>4?'trip/trip_t1/sprint/000_sidebump':'trip/trip_t1/walk/000_protectback');const c=this.C[n];this.act(p,n,{kind:lv>1?'down':'stumble',move:lv>1&&s>3?'root':'glide',scale:clamp(s/(c.vi||5),.5,1.1),keep:.55,mir:this.rnd()<.5,next:c.so?()=>this.getUp(p,c.so):null});if(this.owner===p&&lv>1)this.drop()}
  getUp(p,how){const n=how==='lay_back'?'movement_special/idle/special/000_stand_up_from_back':'movement_special/idle/special/000_stand_up_from_front';p.vx=p.vz=0;this.act(p,n,{kind:'down',move:'stop',rate:1.25})}
  inBox(p,T=p.team){return p.x*T.dir<-(HL-BOXX)&&abs(p.z)<BOXZ}
  tackle(p){if(p.act||p.stun>0)return;const b=this.b,d=hypot(b.x-p.x,b.z-p.z),s=hypot(p.vx,p.vz),ang=atan2(b.x-p.x+(this.owner?this.owner.vx*.1:0),b.z-p.z+(this.owner?this.owner.vz*.1:0));const n=s>6?'interfere/sprint/000_reach':s>2.5?'interfere/walk/000_stretch':'interfere/idle/000_front',c=this.C[n];p.face=wrap(p.face+clamp(wrap(ang-p.face),-1,1));
    const g=clamp(d-.75,0,1.0)/(c.b[0]/1.05);this.act(p,n,{contact:c.b[0],rate:1.05,kind:'tackle',keep:.8,nudge:[sin(ang)*g*.75,cos(ang)*g*.75],mir:this.rnd()<.5,fire:()=>{const O=this.owner,x=b.x-p.x,z=b.z-p.z,D=hypot(x,z);if(O&&O.team===p.team)return;if(D>1.35||b.y>.7)return;if(O){const hum=p.team.human&&p===p.team.ctrl,front=cos(wrap(atan2(p.x-O.x,p.z-O.z)-O.face));let r=.5+(this.skill(p,'def')-this.skill(O,'dri'))*.9+(front>0?.14:-.2)+(1-D)*.22;r*=hum?1.08:p.team.human?1:this.lv.tk;if(O.act?.kind==='skill')r*=.45;if(this.rnd()<r)this.steal(p,O,.6);else{p.stun=.45;p.cool=.5;if(front<-.3&&this.rnd()<.16)this.foul(p,O,0)}}else{const v=5;b.vx=sin(p.face)*v;b.vz=cos(p.face)*v;this.last=p;this.lastTeam=p.team.i;this.pred=null;p.cool=0;this.gain(p)}}})}
  slide(p){if(p.act)return;const b=this.b,s=hypot(p.vx,p.vz),n=s>5.8?'sliding/sprint/000':s>2.5?'sliding/walk/000':'sliding/idle/000',c=this.C[n];const t=.3,O=this.owner,ang=atan2(b.x+(O?O.vx:b.vx)*t-p.x,b.z+(O?O.vz:b.vz)*t-p.z);p.face=wrap(p.face+clamp(wrap(ang-p.face),-1.2,1.2));let done=0;const me=this.act(p,n,{kind:'slide',move:'root',rate:1.05,scale:s>5.8?1.05:1.3,contact:c.b[0]*.5,next:()=>{p.stun=.25},fire:()=>{}});p.cool=.1;
    me.tick=()=>{if(done||me.ct<.12||me.ct>c.b[0]+.16)return;const fx=p.x+sin(me.face0)*.75,fz=p.z+cos(me.face0)*.75,O=this.owner;const db=hypot(b.x-fx,b.z-fz);if(db<.85&&b.y<.7){done=1;const r=.72+(this.skill(p,'def')-(O?this.skill(O,'dri'):.6))*.7;if(!O||O.team===p.team||this.rnd()<r){const a=me.face0+this.R(.8),v=6+this.rnd()*5;if(O&&O.team!==p.team){O.stun=.5;O.cool=.6;this.emit('tackle',{p,on:O,slide:1});p.team.stats.tackles++;if(this.rnd()<.5)this.trip(O,2)}this.owner=null;b.vx=sin(a)*v;b.vz=cos(a)*v;b.vy=this.rnd()*1.6;this.last=p;this.lastTeam=p.team.i;this.why='tackle';this.pred=null;this.offs=null;return}}
      for(const q of this.opp(p.team).P){if(q.off||q.act?.kind==='down')continue;if(hypot(q.x-fx,q.z-fz)<.55){done=1;const near=this.owner===q||hypot(b.x-q.x,b.z-q.z)<3;this.trip(q,this.rnd()<.4?3:2);this.foul(p,q,near?1:2);return}}}}
  foul(p,q,lv){if(this.state!=='play')return;const T=p.team;T.stats.fouls++;const inb=q.x*q.team.dir>HL-BOXX&&abs(q.z)<BOXZ;let card=0;const behind=cos(wrap(atan2(p.x-q.x,p.z-q.z)-q.face))<-.2;const last=q.x*q.team.dir>18&&this.owner===q&&this.opp(q.team).P.filter(o=>!o.off&&!o.gk&&o.x*q.team.dir>q.x*q.team.dir+1).length===0;if(lv>=1){const r=this.rnd();if(last&&r<.7||behind&&r<.12||lv===2&&r<.25)card=2;else if(r<.42||behind&&r<.7)card=1}if(card===1&&++p.yel>1)card=3;
    this.emit('foul',{p,on:q,card,pen:inb});this.whistle();if(card>1){p.sent=1}else if(card===1){}const x=clamp(inb?q.team.dir*(HL-SPOT):q.x,-HL+1,HL-1),z=inb?0:clamp(q.z,-HW+1,HW-1);this.dead({type:inb?'pen':'free',team:q.team.i,x,z},1.6,card?p:null)}
  offside(p){const T=p.team;T.stats.offs++;this.emit('offside',{p,line:this.offs.line*T.dir});this.offs=null;this.whistle();this.dead({type:'free',team:1-T.i,x:clamp(p.x,-HL+2,HL-2),z:p.z},1.3)}
  whistle(k=1){this.emit('whistle',{k})}
  // ---------- keeper
  gkGrab(p){const b=this.b;const v=hypot(b.vx,b.vy,b.vz);const wasShot=this.shot;this.owner=null;this.hold=p;this.last=p;this.lastTeam=p.team.i;this.offs=null;this.pred=null;this.shot=null;p.hold=this.t;p.think=.9+this.rnd()*.8;this.emit(wasShot&&wasShot.p.team!==p.team?'save':'claim',{p,catch:1,v});if(wasShot&&wasShot.p.team!==p.team&&wasShot.on)p.team.stats.saves++;if(p.team.human)this.control(p.team,p)}
  gkBrain(p,dt){const T=p.team,b=this.b,gx=-T.dir*HL,O=this.owner,hum=T.human&&T.ctrl===p;
    if(this.hold===p){p.fb=0;p.think-=dt;const F=T.dir>0?PI/2:-PI/2;p.wx=T.dir;p.wz=0;const lim=-(HL-BOXX+1.5);const adv=p.x*T.dir<lim&&this.t-p.hold<2.2;p.ws=hum?0:adv?2.4:0;if(hum){const m=hypot(T.in.x,T.in.z);if(m>.2){p.wx=T.in.x/m;p.wz=T.in.z/m;p.ws=3.2*m;if((p.x+p.wx*.3)*T.dir>lim+1||abs(p.z+p.wz*.3)>BOXZ-.6)p.ws=0}if(this.t-p.hold>6)this.gkRelease(p,'throw')}else if(p.think<=0&&!p.act)this.gkRelease(p,null);return}
    if(p.act)return;
    // a shot (or anything flying at goal)
    if(!O&&!this.hold&&b.vx*-T.dir>5&&this.lastTeam!==T.i){const P=this.forecast(),age=this.t-this.predAt;let c=null,cr=null;for(let i=1;i<P.length;i++){const q=P[i];if(!c&&(q.x-p.x)*-T.dir>=-.15){const o=P[i-1],k=clamp((p.x-o.x)/((q.x-o.x)||1e-6),0,1);c={t:lerp(o.t,q.t,k)-age,y:lerp(o.y,q.y,k),z:lerp(o.z,q.z,k),v:q.v}}if((q.x-gx)*-T.dir>=0){cr=q;break}}
      if(cr&&abs(cr.z)<GW+.7&&cr.y<GH+.5&&c&&c.t<1.35){p.re=(p.re||0)+dt;const rt=(T.human?.19:lerp(.27,.12,clamp(this.lv.gk-.3,0,1)))*(1.35-this.skill(p,'ref')*.45);if(p.re>rt+(this.shot?.fk?.2:0)){const lat=c.z-p.z;if(this.dive(p,lat,c.y,c.t,c.v))return}
        // shuffle across while the ball travels
        p.fb=1;const s=clamp((c.z-p.z)*4,-3.6,3.6);p.wx=0;p.wz=sign(s);p.ws=abs(s);return}}
    else p.re=0;
    // sweep up loose balls and one-on-ones
    const bd=hypot(b.x-p.x,b.z-p.z),bIn=b.x*T.dir<-(HL-BOXX-2)&&abs(b.z)<BOXZ;let rush=false;
    if(!O&&!this.hold){const m=this.meet(p,2.2);if(m&&m.x*T.dir<-(HL-BOXX-3)&&abs(m.z)<BOXZ){let fo=9;for(const q of this.opp(T).P)if(!q.off){const k=this.meet(q,1.2);if(k)fo=min(fo,k.t)}if(m.t<fo-.12||bd<2.2){this.go(p,m.x,m.z,9);if(bd<1.35&&b.y<2.3&&b.y>1.15&&!p.act){this.act(p,'deflect/idle/000_high_holdball',{t0:.02,kind:'claim',move:'glide',rate:1.6,free:.2})}return}}}
    if(O&&O.team!==T&&bIn){const def=T.P.some(q=>q!==p&&!q.off&&q.x*T.dir<O.x*T.dir-.4&&abs(q.z-O.z)<3.4);const D=hypot(O.x-gx,O.z);if((!def&&D<17)||D<6)rush=true;if(hum)rush=T.rush;if(bd<1.9&&!p.act){const lat=(b.x-p.x)*0+(b.z-p.z);const F=atan2(b.x-p.x,b.z-p.z);if(this.rnd()<dt*6){p.face=F;this.act(p,'deflect/idle/000_ground_holdball',{contact:.14,t0:.04,rate:1.3,kind:'dive',move:'glide',keep:.5,fire:()=>{const d=hypot(b.x-p.x,b.z-p.z);if(d<1.5&&b.y<1&&this.rnd()<.62+.3*(this.skill(p,'ref')-this.skill(O,'dri')))this.gkGrab(p);else p.stun=.3}})}}}
    if(rush){this.go(p,lerp(O.x,b.x,.7),lerp(O.z,b.z,.7),this.vmax(p));p.fb=bd<4?1:0;return}
    const dx=b.x-gx,dz=b.z,D=hypot(dx,dz)||1;let out=clamp(D*.115,.7,4.2);if(D>45)out=min(9,3+(D-45)*.16);const tx=gx+dx/D*out,tz=clamp(dz/D*out*1.05,-3.1,3.1);const ex=tx-p.x,ez=tz-p.z,e=hypot(ex,ez);p.fb=1;p.wx=ex/(e||1);p.wz=ez/(e||1);p.ws=min(e*3.2,D<28?4.6:3.4);if(e<.12)p.ws=0}
  dive(p,lat,y,t,v){const T=p.team,b=this.b,A=abs(lat);p.face=T.dir>0?PI/2:-PI/2;/* facing up the pitch: left is -z for +x */const left=-lat*T.dir>0;let n;
    if(A<.55)n=y<.45?'deflect/idle/000_ground_holdball':y<1?'deflect/idle/000_kneeheight_holdball':y<1.75?'deflect/idle/000_trunk_holdball':y<2.2?'deflect/idle/000_high_holdball':'deflect/idle/000_high_deflect_far';
    else if(A<1.5)n=y<.45?'deflect/idle/090_ground_holdball_close':y<1.25?'deflect/idle/090_midheight_holdball_close':y<1.85?'deflect/idle/090_trunk_deflect_far':'deflect/idle/000_high_deflect_sideclose';
    else n=y<.5?'deflect/idle/090_ground_deflect_far':y<1.3?'deflect/idle/090_midheight_deflect_far':y<1.85?'deflect/idle/090_trunk_deflect_far':'deflect/idle/090_high_deflect_far';
    const c=this.C[n],tc=c.b[0],bx=c.b[1],mir=A<.3?false:(bx>0)!==left,reach=abs(bx);const maxR=(T.human?1.55:1.3+.35*this.lv.gk)*(.85+.3*this.skill(p,'ref'));if(t>tc/1.0+.03)return false;const rate=clamp(tc/max(t,.02),.85,maxR*1.5),late=tc/rate-t;const sx=A<.3?1:clamp(A/max(reach,.3),.45,1.32);const cover=A<.55?1:clamp(1-(A-reach*1.32)*1.6,0,1);
    const spd=hypot(b.vx,b.vy,b.vz);const sk=this.skill(p,'ref')*(T.human?.96:.70+.3*this.lv.gk);let P=(1.09-clamp((spd-12)/40,0,.55)*.62-clamp(A/3,0,1)*.27-clamp((y-1.5)/1,0,1)*.10)*(.60+.5*sk)*cover*(late>.03?exp(-(late-.03)*11):1);if(this.shot?.pen)P*=A<.9?.95:lerp(.74,.16,clamp((A-.9)/2,0,1));else if(this.shot?.fk)P*=lerp(.95,.55,clamp((A-.8)/1.8,0,1));const ok=this.rnd()<P,hold=/holdball/.test(n)&&spd<27&&this.rnd()<.88-clamp((spd-15)/22,0,.5);const drift=ok?1:.0;
    p.re=0;this.act(p,n,{mir,rate,contact:tc,kind:'dive',move:'root',sx,next:c.so?()=>{if(this.hold===p){this.act(p,'movement_special/idle/special/000_stand_up_from_front_holdball',{kind:'down',move:'stop',rate:1.5})}else this.getUp(p,c.so)}:null,fire:()=>{const q=this.forecast();const near=abs(b.x-p.x)<1.9;if(!ok||!near||this.owner||this.hold)return;const shot=this.shot;if(hold){this.gkGrab(p);return}
      if(shot&&shot.on)T.stats.saves++;const s=sign(b.z-p.z||this.R());const wide=abs(b.z)>2.1||this.rnd()<.5;b.vx=T.dir*(wide?-1.5+this.rnd()*5:4+this.rnd()*6)*(this.rnd()<.8?1:-.6);b.vz=s*(3+this.rnd()*7);b.vy=b.y>1.7?2+this.rnd()*3:this.rnd()*2.6;if(b.y>1.95&&this.rnd()<.75){b.vx=-T.dir*4;b.vy=4.5}b.s=0;this.last=p;this.lastTeam=T.i;this.why='save';this.pred=null;this.offs=null;this.shot=null;p.cool=.5;this.emit('save',{p,catch:0,v:spd,shot,y})}});return true}
  gkRelease(p,how,aim){if(this.hold!==p||p.act)return;const T=p.team,b=this.b;let m=null;const far=how==='kick';if(aim)m=this.mateFor(p,aim[0],aim[1],far?'lob':'pass');if(!m){let bs=-9;for(const q of T.P){if(q===p||q.off)continue;const D=hypot(q.x-p.x,q.z-p.z);if(D<8)continue;const r=this.laneRisk(p,q.x,q.z,D/13,D>30,q);let s=-r*1.6-abs(D-(far?45:20))*.02+(q.x-p.x)*T.dir*.006+this.rnd()*.3;if(s>bs){bs=s;m=q}}}
    if(!m)return;const D=hypot(m.x-p.x,m.z-p.z),kickit=far||(how==null&&D>30);const ang=atan2(m.x-p.x,m.z-p.z);p.face=ang;const n=kickit?'highpass/idle/020':'pass/idle/special/000_throw',c=this.C[n];const a=this.act(p,n,{contact:c.b[0],kind:'pass',move:'stop',rate:1.1,fire:()=>{this.hold=null;b.x=p.x+sin(p.face)*.7;b.z=p.z+cos(p.face)*.7;b.y=kickit?.6:1.7;b.s=0;const tx=m.x+m.vx*.8,tz=m.z+m.vz*.8,d=hypot(tx-b.x,tz-b.z);if(kickit)Object.assign(b,solveTo(b,tx,.5,tz,.9+d*.034,0));else Object.assign(b,solveTo(b,lerp(b.x,tx,.72),BR,lerp(b.z,tz,.72),.35+d*.032,0));this.struck(p,'gk');this.passTo=m;this.passFrom=p;this.passT=this.t;T.stats.passes++;this.pp=T.i;if(T.human)this.control(T,m);this.markOffside(p);this.emit('kick',{p,pow:kickit?.7:.2,mode:kickit?'lob':'throw'})}})}
  go(p,x,z,sp,stop=.25){const dx=x-p.x,dz=z-p.z,d=hypot(dx,dz);p.wx=dx/(d||1);p.wz=dz/(d||1);p.ws=d<stop?0:min(sp,d*3.4+.6);return d}
  // ---------- thinking
  brain(dt){for(const T of this.teams){if(T.human)this.human(T,dt)}
    for(const T of this.teams)this.shape(T,dt);
    for(const p of this.all){if(p.off)continue;p.act?.tick?.();if(this.state==='set'||this.state==='goal'||this.state==='dead'){this.idle(p,dt);continue}if(p.gk){this.gkBrain(p,dt);if(this.owner!==p)continue}
      if(p.team.human&&p===p.team.ctrl&&!(p.gk))continue;
      if(p.gk&&p.team.human&&p===p.team.ctrl&&this.owner===p)continue;
      if(this.owner===p)this.carrier(p,dt);else this.offBall(p,dt)}}
  idle(p,dt){p.fb=1;if(this.state==='goal'){const c=this.celeb;if(c&&p.team===c.p.team){if(p===c.p)return this.celebrate(p,dt);if(!p.act&&!p.gk&&this.st>.5){const d=this.go(p,c.p.x+sin(p.i*2.4)*1.6,c.p.z+cos(p.i*2.4)*1.6,6.2,.6);p.fb=0;if(d<2&&this.st>1.6&&!p.cel){p.cel=1;p.vx=p.vz=0;p.face=atan2(c.p.x-p.x,c.p.z-p.z);this.act(p,'celebration/happy_normal/000',{kind:'celebrate',move:'stop',rate:.9+this.rnd()*.3})}}else if(!p.act)p.ws=0}else{p.ws=p.i%3?1.2:0;p.fb=0;const h=p.home;if(h)this.go(p,h[0],h[1],1.5);if(!p.sad&&this.st>.7+p.i*.12&&!p.act&&p.i%2===0){p.sad=1;p.vx=p.vz=0;this.act(p,'celebration/sad_normal/000',{kind:'sad',move:'stop',rate:.7})}}return}
    if(this.state==='dead'){p.fb=0;const s=this.next;if(s&&s.home?.[p.id]){const h=s.home[p.id];const d=this.go(p,h[0],h[1],4.2,.5);if(d<1){p.fb=1}}else p.ws*=.9;return}
    if(p.act){return}if(this.sp&&p===this.sp.taker){p.fb=1;p.ws=0;return}
    // jostle at set pieces
    p.ws=0;if(this.sp?.type==='corner'&&!p.gk&&abs(p.x)>30){const w=sin(this.t*2.2+p.id*1.7);p.wx=w>0?1:-1;p.wz=0;p.ws=abs(w)*1.3}}
  celebrate(p,dt){p.fb=0;if(p.act)return;const s=this.celeb;if(s.stage==null){s.stage=0;s.tx=p.team.dir*(HL-4);s.tz=sign(p.z||1)*(HW-5)}if(s.stage===0){const d=this.go(p,s.tx,s.tz,6.6,1);if(d<7||this.st>1.5){s.stage=1;p.face=atan2(p.vx,p.vz)||p.face;this.act(p,this.rnd()<.6?'celebration/happy_extreme/000_decel_decel':'celebration/happy_normal/000',{kind:'celebrate',move:'root',scale:.8})}}else p.ws=0}
  // team block: a target for every outfield player
  shape(T,dt){const d=T.dir,b=this.b,O=this.opp(T);T.think-=dt;const bu=clamp((d*b.x+HL)/(2*HL),0,1),bz=clamp(b.z/HW,-1,1);const own=(this.owner||this.hold)?((this.owner||this.hold).team===T):this.lastTeam===T.i;const at=T.att;
    const mind=(T.d.mind??0)*.03;const lineD=clamp(bu-.21+mind,.115,.40),lineA=clamp(bu-.27+mind,.17,.53);const base=lerp(lineD,lineA,at),len=lerp(.36,.47,at);const wid=lerp(.60,.93,at),sh=lerp(.42,.16,at);
    T.line=d*(base*2-1)*HL;let last=[];for(const q of O.P)if(!q.off)last.push(q.x*d);last.sort((a,c)=>c-a);T.offLine=max(last[1]??HL,b.x*d,0);
    if(T.think<=0){T.think=.18;// pressing roles
      T.press=T.cover=null;if(!own){let c=[];const tgt=this.owner||null;const bx=tgt?tgt.x+tgt.vx*.35:b.x,bzz=tgt?tgt.z+tgt.vz*.35:b.z;for(const p of T.P){if(p.off||p.gk||p.act?.kind==='down')continue;const gs=(p.x-bx)*d;c.push([hypot(p.x-bx,p.z-bzz)+(gs>0?gs*.5:0)+(T.human&&p===T.ctrl?-1.2:0),p])}c.sort((a,e)=>a[0]-e[0]);T.press=c[0]?.[1];T.cover=c[1]?.[1]}
      // forward runs
      if(own&&this.owner&&!this.owner.gk){const o=this.owner;for(const p of T.P){if(p===o||p.off||p.gk)continue;if(p.run>0)continue;const adv=p.d0>.7?.19:p.d0>.4?.07:p.pos==='LB'||p.pos==='RB'?.035:.004;const ahead=(p.x-o.x)*d;if(ahead>-12&&ahead<26&&p.x*d<HL-14&&this.rnd()<adv*(p.team.human?1.15:1)){p.run=1.6+this.rnd()*1.1;p.rz=clamp(p.z+this.R(7)-(p.d0>.8?p.z*.18:0),-HW+4,HW-4)}}}}
    for(const p of T.P){if(p.gk||p.off)continue;p.run=max(0,p.run-dt);let u=base+p.d0*len,v=-d*p.v0*wid+bz*sh;v=clamp(v,-.93,.93);if(own&&abs(p.v0)>.7&&sign(v)!==sign(bz||1)&&at>.5)v*=.86;
      let x=d*(u*2-1)*HL,z=v*HW;
      if(own&&at>.45){const lim=T.offLine-.7;if(x*d>lim)x=d*lim;if(p.run>0&&this.owner){x=d*min(HL-7,max(T.offLine+(this.owner.act?.kind==='pass'?6:-.5),p.x*d+4));if(x*d>T.offLine-.5&&!(this.owner.act?.kind==='pass'))x=d*(T.offLine-.5);z=p.rz}
        // crowd the box for crosses
        if(bu>.80&&abs(bz)>.38&&p.d0>.45&&this.owner!==p){const k=p.d0>.8?0:1;x=d*(HL-(k?13:6.5)-abs(p.v0)*3);z=clamp(-bz*4*(p.v0*d>0?1:-.3)+p.v0*-d*6,-9,9)}}
      p.tx=x;p.tz=z}
    if(!own){// mark: slide goal-side of the nearest threat in the zone
      const used=new Set;const gx=-d*HL;for(const p of T.P){if(p.gk||p.off||p===T.press||p===T.cover)continue;let bq=null,bs=11;for(const q of O.P){if(q.off||q.gk||q===this.owner||used.has(q))continue;const D=hypot(q.x-p.tx,q.z-p.tz)+max(0,(q.x*-d)*-.0);const R=p.d0<.2?11:8.5;if(D<R&&D<bs){bs=D;bq=q}}if(bq){used.add(bq);const vx=gx-bq.x,vz=-bq.z*.9,n=hypot(vx,vz)||1,deep=clamp((-d*bq.x+10)/40,0,1);const gap=lerp(3.6,1.7,deep)*(T.human?1:this.lv.gap);const mx=bq.x+vx/n*gap+bq.vx*.25,mz=bq.z+vz/n*gap+bq.vz*.25;const k=p.d0<.2?lerp(.45,.92,deep):lerp(.3,.75,deep);p.tx=lerp(p.tx,mx,k);p.tz=lerp(p.tz,mz,k);p.mk=bq}else p.mk=null}}}
  offBall(p,dt){if(p.act)return;const T=p.team,b=this.b,O=this.owner,d=T.dir;p.fb=0;const vm=this.vmax(p),lvp=T.human?1.1:this.lv.press;
    if(!O&&!this.hold){// loose ball: the best-placed man goes, or the intended receiver
      if(T.bestAt!==this.t){T.bestAt=this.t;let bt=99,bp=null;const slow=this.kickT!=null&&T.i!==this.lastTeam&&this.t-this.kickT<(T.human?.24:.12+this.lv.re);if(!slow)for(const q of T.P){if(q.off||q.act?.kind==='down'||q.gk||q.cool>.25)continue;const m=this.meet(q);if(!m)continue;q.m=m;const t=m.t+(q===this.passTo?-.55:0);if(t<bt){bt=t;bp=q}}T.best=bp;T.bestT=bt}
      if(p===T.best&&p.m){this.chase(p,dt);return}}
    const mine=(O||this.hold)?.team===T||(!O&&!this.hold&&this.lastTeam===T.i);
    if(!mine&&O&&(p===T.press||(p===T.cover&&T.human&&T.ctrl===T.press&&T.callPress))){return this.pressBall(p,O,dt,lvp)}
    if(!mine&&O&&p===T.cover){const gx=-d*HL,vx=gx-O.x,vz=-O.z,n=hypot(vx,vz)||1;this.go(p,O.x+vx/n*4.6+O.vx*.4,O.z+vz/n*4.6+O.vz*.4,vm*.92);p.fb=hypot(p.x-b.x,p.z-b.z)<9?1:0;return}
    // support the carrier
    let x=p.tx,z=p.tz,sp;if(mine&&O&&O!==p){const D=hypot(p.x-O.x,p.z-O.z);if(D<7.5){const k=(7.5-D)/7.5;const nx=(p.x-O.x)/(D||1),nz=(p.z-O.z)/(D||1);x+=nx*7*k;z+=nz*7*k}
      // step out of a covered passing lane
      if(D<24){if((p.ln=(p.ln||0)-dt)<=0){p.ln=.35+this.rnd()*.25;const r=this.laneRisk(O,p.x,p.z,D/13,false,p);p.dodge=r>.5?(this.rnd()<.5?1:-1)*3.5:0}if(p.dodge){const nx=-(p.z-O.z)/(D||1),nz=(p.x-O.x)/(D||1);x+=nx*p.dodge;z+=nz*p.dodge}}}
    const e=hypot(x-p.x,z-p.z);const hurry=p.run>0?1:clamp((e-3)/11,0,1);sp=lerp(2.6,vm,hurry);if(!mine&&p.mk)sp=max(sp,hypot(p.mk.vx,p.mk.vz)*1.02);if(p.run>0)sp=vm;this.go(p,x,z,sp,.8);if(e<6&&p.run<=0)p.fb=1}
  chase(p,dt){const b=this.b,m=p.m;const vm=this.vmax(p);if(this.aerial(p,false))return;const close=hypot(b.x-p.x,b.z-p.z);let x=m.x,z=m.z;const slack=m.t-m.need;let sp=vm;if(p===this.passTo&&this.lastTeam===p.team.i){// come to the ball, but do not overrun it
      const no=this.nearOpp(p);const w=clamp(slack*1.6,0,1)*(no&&no[0]<4.5?.25:1);sp=lerp(vm,3.2,w)}this.go(p,x,z,sp,.12);if(slack>.5&&close>3)p.fb=1}
  pressBall(p,O,dt,lvp){const b=this.b,d=p.team.dir,gx=-d*HL,D=hypot(b.x-p.x,b.z-p.z);const vx=gx-O.x,vz=-O.z*.8,n=hypot(vx,vz)||1;const goalSide=(p.x-O.x)*d<0;const stand=D>5?1.6:.75;let x=O.x+O.vx*.32+vx/n*stand,z=O.z+O.vz*.32+vz/n*stand;const vm=this.vmax(p);let sp=vm*(D>9?1:lerp(.82,1,clamp(lvp-.3,0,1)));if(!goalSide)sp=vm;
    this.go(p,x,z,sp,.1);p.fb=D<5.5&&goalSide?1:0;if(D<1.75&&p.cool<=0&&!p.act&&!(O.gk&&this.hold)){const r=(p.team.human?.9:(.75*lvp+.35)*(O.team.human?.45+.55*this.lv.brush:1))*(goalSide?1.1:.5);if(this.rnd()<r*dt*1.9)this.tackle(p)}
    else if(D<3&&!goalSide&&this.rnd()<dt*.24*lvp&&p.x*d<14&&!this.inBox(p))this.slide(p)}
  // ---------- meeting the ball in the air or first time
  aerial(p,human){const b=this.b;if(p.act||this.owner||p.cool>0)return false;const P=this.forecast(),age=this.t-this.predAt,T=p.team;const near=hypot(b.x-p.x,b.z-p.z);if(near>16)return false;const gx=T.dir*HL,Dg=hypot(gx-p.x,p.z);
    for(let i=1;i<18;i++){const q=P[i],t=q.t-age;if(t<.02||t>.62)continue;const dx=q.x-p.x-p.vx*t,dz=q.z-p.z-p.vz*t,D=hypot(dx,dz);if(D>.5+t*2.6)continue;if(q.y<.62)return false;if(q.y>2.62)continue;
      const buf=human?T.buf:null;let want=buf&&this.t-buf.t<1.1?buf.k:null;if(!human){want=Dg<15&&abs(p.z)<13?'shoot':p.x*T.dir<-HL+26?'clear':this.pressure(p)>.35||q.y>1.7?'pass':null}
      let n,mir=false,first=1,kind,F;const ga=atan2(gx-p.x,-p.z*.5-p.z*.5),fg=wrap(ga-p.face);const inA=atan2(-b.vx,-b.vz);
      if(want==='shoot'){F=ga;if(q.y>1.35){if(abs(fg)>2.1&&q.y<2.15&&Dg<18&&this.rnd()<(human?.8:.3)){n='shot/idle/180_bicycle';F=ga+PI;first=1;kind='bicycle'}else{n=q.y>1.72?(hypot(p.vx,p.vz)>4?'pass/sprint/nonbase/000_header_jump':'pass/idle/nonbase/000_header_jump_forwards'):'pass/idle/nonbase/000_header';first=2;kind='header'}}else if(q.y>.85&&hypot(p.vx,p.vz)>4&&abs(fg)<.8){n='shot/sprint/000_headerdive';first=2;kind='diving header'}else{n='shot/dribble/090_zidane';F=ga;const c=this.C[n];mir=wrap(inA-ga)<0;F=ga-(c.bd*(mir?-1:1))*RAD;kind='volley'}}
      else if(want==='pass'||want==='clear'||want==='through'||want==='lob'){const m=want==='clear'?null:this.mateFor(p,human?T.in.x:T.dir,human?T.in.z:0,'pass');const a=m?atan2(m.x-p.x,m.z-p.z):atan2(T.dir,sign(p.z)*.6);F=a;n=q.y>1.72?(hypot(p.vx,p.vz)>4?'pass/sprint/nonbase/000_header_jump':'pass/idle/nonbase/000_header_jump_forwards'):q.y>1.35?'pass/idle/nonbase/000_header':'pass/walk/nonbase/000_kneeheight';kind='head';first=m||0}
      else{F=inA;if(q.y>1.75){n=null;continue}n=q.y>1.0?(hypot(p.vx,p.vz)>3?'trap/walk/highballs/000_chest_ballfrombelow':'trap/idle/highballs/000_chest'):'trap/walk/highballs/000_knee';kind='trap'}
      const c=this.C[n],tc=c.b[0];if(t>tc+.02)return false;const rate=clamp(tc/max(t,.05),.8,2.4),t0=max(0,tc-t*rate);const e=wrap(F-p.face);const f1=p.face+clamp(e,-t*13-.5,t*13+.5);const ox=c.rb[0]*(mir?-1:1),oz=c.rb[1];const X=p.x+p.vx*t+ox*cos(f1)+oz*sin(f1),Z=p.z+p.vz*t-ox*sin(f1)+oz*cos(f1);let nx=(q.x-X)/t,nz=(q.z-Z)/t;const nn=hypot(nx,nz);if(nn>6){nx*=6/nn;nz*=6/nn}if(buf)T.buf=null;
      this.act(p,n,{mir,rate,t0,contact:tc,kind:kind==='trap'?'trap':'aerial',keep:.8,nudge:[nx,nz],turn:clamp(e,-t*13-.5,t*13+.5)/t,free:kind==='trap'?tc+.1:min(c.d,tc+.4),next:c.so?()=>this.getUp(p,c.so):(kind==='bicycle'?()=>this.getUp(p,'lay_back'):kind==='diving header'?()=>this.getUp(p,'lay_front'):null),fire:()=>{if(this.owner||this.hold)return;const D3=hypot(b.x-p.x,b.z-p.z);if(D3>1.75||b.y>2.9)return;if(this.offs&&this.offs.team===T&&this.offs.set.includes(p))return this.offside(p);
        // aerial duel
        for(const o of this.opp(T).P)if(!o.off&&!o.gk&&o.act&&o.act.kind==='aerial'&&hypot(o.x-p.x,o.z-p.z)<1.2&&this.rnd()<.35+(this.skill(o,'phy')-this.skill(p,'phy')))return;
        if(kind==='trap'){b.vx=p.vx*.8+sin(p.face)*1.2;b.vz=p.vz*.8+cos(p.face)*1.2;b.vy=min(b.vy,0)*.1;this.gain(p);return}
        if(want==='shoot'){this.offs=null;const pw=buf?.pow??(.55+this.rnd()*.3);const o={pow:pw,kind,az:buf?.az,ay:buf?.ay,sz:human?T.in.z:null};const[gx2,ay,az]=this.shotAim(p,o);p.face=wrap(p.face);this.releaseShot(p,o,gx2,first===2?min(ay,1.6):ay,az,first);return}
        const m=first||null,a=m?atan2(m.x-b.x,m.z-b.z):atan2(T.dir,sign(b.z)*.7+this.R(.4));const dd=m?hypot(m.x-b.x,m.z-b.z):22;this.offs=null;Object.assign(b,solveTo(b,b.x+sin(a)*min(dd,24),BR,b.z+cos(a)*min(dd,24),.55+min(dd,24)*.038,0));this.struck(p,'head');this.passTo=m;this.passFrom=p;this.markOffside(p);this.emit('head',{p})}});return true}
    return false}
  // ---------- the man on the ball (AI)
  threat(T,x,z){const gx=T.dir*HL,D=hypot(gx-x,z*1.15),u=(x*T.dir+HL)/(2*HL);return .010+.085*pow(u,1.6)+.46*exp(-D/10.5)*clamp(1.15-abs(atan2(abs(z)-GW*.6,abs(gx-x)))*.45,.2,1.1)}
  xg(p,x=p.x,z=p.z){const T=p.team,gx=T.dir*HL,dx=abs(gx-x),D=hypot(dx,z),ang=abs(atan2(GW-z,dx)-atan2(-GW-z,dx));if((gx-x)*T.dir<.5)return 0;let g=.95*sig(-(D-9.6)/4.1)*clamp(ang/.62,.05,1.15);for(const q of this.opp(T).P){if(q.off||q.gk)continue;const t=((q.x-x)*(gx-x)+(q.z-z)*(-z))/(D*D);if(t>0&&t<.9){const d=hypot(q.x-x-(gx-x)*t,q.z-z+z*t);if(d<1.1)g*=.62}}return min(.9,g)}
  carrier(p,dt){if(p.act)return;const T=p.team,d=T.dir,b=this.b;p.think-=dt;const L=T.human?LEVELS[2]:this.lv;
    if(p.think<=0){p.think=L.think*(.6+this.rnd()*.8)+(this.t-p.own<.3?.1:0);const press=this.pressure(p),base=this.threat(T,p.x,p.z);let best={k:'run',v:-1};const held=this.t-p.own;
      const g=this.xg(p);const Dg=hypot(d*HL-p.x,p.z);const lane=clamp((this.space(T,p.x+(d*HL-p.x)*.16,p.z*.84)-.7)/2.2,0,1);let sv=g*(1.9+(p.pos==='ST'?.25:0))+(Dg<30&&Dg>11?.085*lane:0)-.004;if(Dg>30)sv=-1;if(Dg<24&&held>1.2)sv+=.02;if(sv>best.v)best={k:'shoot',v:sv};
      const sk=this.skill(p,'pas');for(const q of T.P){if(q===p||q.off||q.act?.kind==='down')continue;const D=hypot(q.x-p.x,q.z-p.z);if(D<4||D>48)continue;if(this.o.offside&&this.isOff(q))continue;if(q===p.from&&held<.6)continue;
        for(const mode of D>28?['lob']:D>9&&(q.x-p.x)*d>-3&&(q.run>0||q.d0>.6)?['pass','through','through2']:D>17?['pass','lob']:['pass']){const th=mode[0]==='t',tx=clamp(q.x+(th?d*((mode==='through'?5:10)+max(0,q.vx*d)*.6):q.vx*.5),-HL+1,HL-3),tz=q.z+q.vz*(th?.6:.5),dd=hypot(tx-p.x,tz-p.z);const Tm=mode==='lob'?.75+dd*.031:this.passTime(dd,th?4.4:this.pv(dd))[1];let r=this.laneRisk(p,tx,tz,Tm,mode==='lob',q);if(mode==='lob')r=max(r,.36+dd*.004);let ok=(1-r)*(1-dd*.004*(1.6-sk));let val=this.threat(T,tx,tz);const o=min(6,this.space(q.team,tx,tz));val*=.72+o*.055;const lose=this.threat(this.opp(T),-0+p.x*.5+tx*.5,(p.z+tz)*.5)*.8+.012;let v=ok*val-(1-ok)*(lose*1.3+.032);v+=ok*(press>.45?.020:.006)+(q.gk?-.03:0)+ok*clamp((q.x-p.x)*d,-12,22)*.0007;if(T.d.style==='direct'&&(q.x-p.x)*d>12)v+=.006;if(this.passFrom===q&&this.t-this.passT<2.5)v-=.008;if(th&&tx*d>T.offLine)v+=.035*ok;v+=this.G()*.006*L.err;if(this.dbgT&&th)this.dbgT(r,val,v,dd,p,q);if(v>best.v)best={k:th?'through':mode,m:q,v,at:th?[tx,tz]:null}}}
      // crosses
      if(p.x*d>HL-20&&abs(p.z)>13){let c=0,cm=null;for(const q of T.P)if(q!==p&&!q.off&&q.x*d>HL-15&&abs(q.z)<9){c++;if(!cm||abs(q.z)<abs(cm.z))cm=q}if(c){const v=.030+.012*c+this.G()*.008;if(v>best.v)best={k:'cross',m:cm,v}}}
      let rb=null,rv=-9;for(let i=0;i<9;i++){const a=(d>0?PI/2:-PI/2)+(i-4)*.52,x=p.x+sin(a)*6,z=p.z+cos(a)*6;if(abs(x)>HL-1||abs(z)>HW-1)continue;const s=this.space(T,x,z),s2=this.space(T,p.x+sin(a)*2.6,p.z+cos(a)*2.6);const keep=clamp((s2-.6)/2.4,.05,1)*clamp((s+.6)/3.8,.25,1);let v=this.threat(T,x,z)*keep*.86-(1-keep)*(.035+base*.45)-min(.06,held*.012);if(p.gk)v-=.1;const turn=abs(wrap(a-p.face));v-=turn*.0035;if(v>rv){rv=v;rb=a}}
      if(rv>best.v-.002)best={k:'run',v:rv,a:rb};
      const danger=p.x*d<-HL+20&&press>.75;if(danger&&best.v<.012)best={k:'clear',v:1};
      p.dec=best;if(this.dbg)this.dbg(p,{best,rv,sv,g,Dg,press,base});
      if(best.k==='shoot'){this.doShot(p,{pow:clamp(.42+Dg*.017+this.rnd()*.2,.4,.95),finesse:Dg>13&&Dg<23&&abs(p.z)>4&&this.rnd()<.35});return}
      if(best.k==='pass'||best.k==='through'||best.k==='lob'){this.doPass(p,best.m,best.k==='lob'&&best.m.run>0?'highthrough':best.k,{quick:press>.6,at:best.at});if(best.at){best.m.run=max(best.m.run,1.6);best.m.rz=best.at[1]};return}
      if(best.k==='cross'){this.doPass(p,best.m,'cross',{at:[d*(HL-7+this.R(2)),clamp(best.m.z+this.R(2),-7,7)]});return}
      if(best.k==='clear'){this.doPass(p,null,'lob',{ang:atan2(d,sign(p.z)*.8),dist:38});return}
      p.ra=best.a??(d>0?PI/2:-PI/2)}
    const a=p.ra??(d>0?PI/2:-PI/2);p.wx=sin(a);p.wz=cos(a);const f=this.space(T,p.x+sin(a)*5,p.z+cos(a)*5);p.ws=this.vmax(p)*(f>4.5?.95:f>2.4?.78:.56);
    if(!T.human&&this.o.level>1||T.human){if(this.rnd()<dt*.35*this.skill(p,'dri')){const q=this.nearOpp(p);if(q&&q[0]<2.3&&q[0]>1.1)this.skillMove(p)}}}
  space(T,x,z){let m=20;for(const q of this.opp(T).P){if(q.off)continue;const d=hypot(q.x+q.vx*.35-x,q.z+q.vz*.35-z);if(d<m)m=d}return m}
  nearOpp(p){let m=99,b=null;for(const q of this.opp(p.team).P){if(q.off)continue;const d=hypot(q.x-p.x,q.z-p.z);if(d<m){m=d;b=q}}return b&&[m,b]}
  // roulette: spin 360 away from the nearest defender, ball glued to the feet
  skillMove(p,side){if(p.act||this.owner!==p)return;const q=this.nearOpp(p);let s=side;if(!s){s=1;if(q){s=wrap(atan2(q[1].x-p.x,q[1].z-p.z)-p.face)>0?-1:1}}const sp=max(3.6,hypot(p.vx,p.vz)*.9);p.skill={t:0,s,sp};const a=this.act(p,'movement/dribble/angled/newangles/D135_to_D-135_left',{kind:'spin',move:'glide',keep:1,rate:.62,mir:s<0});a.yaw=0;a.dur=.24;p.face=wrap(p.face+s*.32);const f=p.face;p.vx=sin(f)*sp;p.vz=cos(f)*sp;p.wx=sin(f);p.wz=cos(f);p.ws=sp;p.cool=.1;p.spin=.42;this.emit('skill',{p})}
  // ---------- human input. T.in={x,z,sprint}; presses arrive through press()
  human(T,dt){const I=T.in,p=T.ctrl,b=this.b;if(!p||p.off){this.control(T,this.nearest(T));return}const m=hypot(I.x,I.z);if(this.state!=='play')return;
    const O=this.owner,mine=O===p;p.fb=0;if(T.buf&&this.t-T.buf.t>(this.passTo===p?2.6:1.1))T.buf=null;
    if(p.gk&&(this.hold===p||!mine))return;
    // switch to the man on the ball automatically
    if(!O&&!this.hold&&this.passTo&&this.passTo.team===T&&!this.passTo.gk)this.control(T,this.passTo);
    if(!mine&&!(O&&O.team===T)&&this.t-T.lastSwitch>.9&&T.auto!==false){const q=this.nearest(T);const dq=hypot(q.x-b.x,q.z-b.z),dp=hypot(p.x-b.x,p.z-b.z);if(q!==p&&dq<dp-(m>.3?7:3.5)){this.control(T,q);return}}
    if(p.act&&p.act.kind!=='trap'){p.wx=m>.1?I.x/m:0;p.wz=m>.1?I.z/m:0;p.ws=m>.1?5:0;return}
    const vm=this.vmax(p);let x=I.x,z=I.z,s=m<.12?0:(I.sprint?vm:lerp(2,mine?5.1:5.6,min(1,m*1.05)));
    if(!O&&!this.hold){// loose ball or a pass on its way: lean on assistance
      const mt=this.meet(p);p.m=mt;if(this.aerial(p,true))return;if(mt){const ax=mt.x-p.x,az=mt.z-p.z,D=hypot(ax,az)||1,al=m>.12?(ax*I.x+az*I.z)/(D*m):1;const rec=this.passTo===p&&this.lastTeam===T.i;if(rec){// a pass on its way to you: he meets it, whatever the thumb is doing
        const no=this.nearOpp(p),slack=mt.t-mt.need,easy=clamp(slack*1.6,0,1)*(no&&no[0]<5?.2:1);p.wx=ax/D;p.wz=az/D;p.ws=D<.12?0:lerp(vm,3.4,easy);if(slack>.5&&D>3)p.fb=1;return}const best=this.nearest(T)===p;if(m<.12&&best||al>(best?.1:.6)&&D<9){const k=m<.12?1:.7;const sx=m<.12?ax/D:lerp(I.x/m,ax/D,k),sz=m<.12?az/D:lerp(I.z/m,az/D,k),n=hypot(sx,sz)||1;x=sx/n;z=sz/n;const slack=mt.t-mt.need;s=I.sprint||slack<.25?vm:5.4;if(D<.15)s=0;p.wx=x;p.wz=z;p.ws=s;return}}}
    if(T.hold2&&O&&O.team!==T){// contain: hold the tackle button to shadow the carrier
      const gx=-T.dir*HL,vx=gx-O.x,vz=-O.z*.8,n=hypot(vx,vz)||1;this.go(p,O.x+O.vx*.3+vx/n*1.7,O.z+O.vz*.3+vz/n*1.7,vm,.1);if(m>.3){p.wx=lerp(p.wx,I.x/m,.45);p.wz=lerp(p.wz,I.z/m,.45)}p.fb=hypot(p.x-b.x,p.z-b.z)<5?1:0;return}
    if(mine&&!p.act){if((T.tk=(T.tk||0)-dt)<=0){T.tk=.07;T.tgt=this.mateFor(p,I.x,I.z,'pass')}}else if(!mine)T.tgt=null;
    if(p.spin>0)p.spin-=dt;p.wx=m?x/m:0;p.wz=m?z/m:0;p.ws=s;if(!mine&&O&&O.team!==T&&!I.sprint&&hypot(p.x-b.x,p.z-b.z)<4.5)p.fb=1;if(mine&&this.pressure(p)>.5&&m<.12)p.fb=0}
  nearest(T,skip){const b=this.b,O=this.owner;let bp=null,bs=1e9;const bx=b.x+b.vx*.4,bz=b.z+b.vz*.4;for(const p of T.P){if(p.off||p.gk||p===skip||p.act?.kind==='down')continue;let s=hypot(p.x-bx,p.z-bz);if(O&&O.team!==T&&(p.x-O.x)*T.dir>1)s+=4;if(s<bs){bs=s;bp=p}}return bp||T.P[1]}
  // k: shoot|pass|through|lob|tackle|slide|switch|skill|rush
  press(ti,k,o={}){const T=this.teams[ti],p=T.ctrl;if(!p)return;if(this.state==='set')return this.setPress(T,k,o);if(this.state!=='play')return;const mine=this.owner===p;
    if(this.hold===p){if(k==='pass'||k==='through')this.gkRelease(p,'throw',[T.in.x,T.in.z]);if(k==='lob'||k==='shoot')this.gkRelease(p,'kick',[T.in.x,T.in.z]);return}
    if(mine&&(!p.act||p.act.kind==='trap'||p.act.kind==='spin'))return this.act1(p,{k,...o});
    if(k==='switch'){const O=this.owner;const c=T.P.filter(q=>!q.gk&&!q.off&&q!==p).sort((a,e)=>hypot(a.x-this.b.x,a.z-this.b.z)-hypot(e.x-this.b.x,e.z-this.b.z));this.control(T,c[0]);T.lastSwitch=this.t+.6;return}
    if(O_(this.owner,T)){if(k==='tackle')return this.tackle(p);if(k==='slide')return this.slide(p)}
    if(['shoot','pass','through','lob'].includes(k)&&!(this.owner&&this.owner.team!==T)){if(mine&&p.act&&p.act.ct*1<.10&&k!=='shoot'&&(p.act.kind==='pass'))return;T.buf={k,t:this.t,...o}}else if(!this.owner){if(k==='slide')this.slide(p);if(k==='tackle')this.tackle(p)}}
  act1(p,q,quick){const T=p.team,I=T.in;p.act=null;if(q.k==='shoot'){const far=hypot(T.dir*HL-p.x,p.z)>34;if(far&&q.az==null&&(q.pow||0)<.55)return this.doPass(p,this.mateFor(p,I.x,I.z,'through'),'highthrough');return this.doShot(p,{pow:q.pow??.5,az:q.az,ay:q.ay,sz:abs(I.z)>.3?I.z:null,finesse:q.finesse,quick})}
    if(q.k==='pass'){const w=p.x*T.dir>HL-20&&abs(p.z)>14&&(q.pow||0)>.45;if(w)return this.crossIn(p);if((q.pow||0)>.55)return this.doPass(p,this.mateFor(p,I.x,I.z,'lob'),'lob',{ang:hypot(I.x,I.z)>.2?atan2(I.x,I.z):p.face,dist:18+q.pow*22});return this.doPass(p,this.mateFor(p,I.x,I.z,'pass'),'pass',{ang:hypot(I.x,I.z)>.2?atan2(I.x,I.z):p.face,dist:14,quick:1})}
    if(q.k==='through'){const m=this.mateFor(p,I.x,I.z,'through');if(m&&!m.gk)m.run=2.2,m.rz=m.z;return this.doPass(p,m,(q.pow||0)>.5?'highthrough':'through',{ang:hypot(I.x,I.z)>.2?atan2(I.x,I.z):p.face,dist:20})}
    if(q.k==='lob'){if(p.x*T.dir>HL-24&&abs(p.z)>12)return this.crossIn(p);return this.doPass(p,this.mateFor(p,I.x,I.z,'lob'),'lob',{ang:hypot(I.x,I.z)>.2?atan2(I.x,I.z):p.face,dist:18+(q.pow||.4)*26})}
    if(q.k==='skill')return this.skillMove(p,q.side)}
  crossIn(p){const T=p.team,d=T.dir;let m=null,bs=-9;for(const q of T.P){if(q===p||q.off||q.gk)continue;if(q.x*d<HL-20||abs(q.z)>12)continue;const s=min(5,this.space(T,q.x,q.z))-abs(q.z)*.1;if(s>bs){bs=s;m=q}}const z=m?m.z+m.vz*.8:-sign(p.z)*2,x=m?clamp((m.x+m.vx*.8)*d,HL-13,HL-4.5)*d:d*(HL-8);this.doPass(p,m,'cross',{at:[x,clamp(z,-8,8)]})}
  // ---------- laws of the game
  rules(dt){const b=this.b,s=this.state;
    if(this.o.mode==='shootout')return this.shootoutRules(dt);
    if(s==='play'){const X=abs(b.x),Z=abs(b.z);
      if(X>HL+BR&&(this.netIn||abs(b.z)<GW&&b.y<GH&&X<HL+1)){return this.goal(sign(b.x))}
      if(X>HL+BR){const side=sign(b.x);const att=this.teams.find(t=>t.dir===side),def=this.opp(att);const z=sign(b.z||1);if(this.shot&&!this.shot.gk&&this.shot.p.team===att)this.emit('miss',{p:this.shot.p,post:this.shot.post,D:this.shot.D,near:abs(b.z)<GW+2.2&&b.y<GH+1.6});if(this.lastTeam===att.i){return this.dead({type:'goalkick',team:def.i,x:side*(HL-SIXX),z:z*5},.9)}att.stats.corners++;this.emit('corner',{team:att});return this.dead({type:'corner',team:att.i,x:side*(HL-.35),z:z*(HW-.35)},1.1)}
      if(Z>HW+BR){return this.dead({type:'throw',team:1-this.lastTeam,x:clamp(b.x,-HL+1,HL-1),z:sign(b.z)*(HW+.15)},.7)}
      if(this.last&&this.last.act?.kind==='x'){}
      this.time()}
    else if(s==='dead'){if(this.st>this.next.wait){this.arrange(this.next)}}
    else if(s==='set'){const q=this.sp;if(q.taker.act)return;const T=q.taker.team;if(!T.human){if(this.st>q.delay)this.aiSet()}else if(this.st>(q.type==='pen'||q.type==='free'?14:9))this.setPress(T,q.type==='pen'||q.type==='free'&&q.direct?'shoot':'pass',{pow:.55})}
    else if(s==='goal'){if(this.st>(this.goalWait||5.2)){this.celeb=null;for(const p of this.all){p.cel=p.sad=0;p.act=null}if(this.clock>=45*this.period+this.added)return this.periodEnd();this.arrange({type:'kickoff',team:this.kickTeam})}}}
  time(){const lim=this.period<=2?45*this.period:90+15*(this.period-2);if(this.added===0&&this.clock>=lim-1){this.added=1+floor(this.rnd()*3);this.emit('added',{n:this.added})}
    if(this.clock>=lim+this.added){const b=this.b;const hot=abs(b.x)>HL-24&&(this.owner?this.owner.team.dir===sign(b.x):hypot(b.vx,b.vz)>9);if(!hot||this.clock>lim+this.added+2.5)this.periodEnd()}}
  periodEnd(){this.whistle(this.period%2?2:3);this.added=0;const lv=this.score[0]===this.score[1];const more=this.period===1||(this.period===2&&this.o.et&&lv)||this.period===3;if(more){this.state='half';this.st=0;this.emit('half',{period:this.period});return}
    if(this.o.et&&lv&&this.period>=2){this.state='half';this.st=0;this.toPens=1;this.emit('half',{period:this.period,pens:1});return}this.state='end';this.emit('end',{score:[...this.score]})}
  resume(){if(this.state!=='half')return;if(this.toPens){this.o.mode='shootout';this.startShootout();return}this.period++;this.clock=this.period===2?45:this.period===3?90:105;for(const T of this.teams){T.dir*=-1;for(const p of T.P)p.fat*=.55}this.kickTeam=this.period%2?this.first:1-this.first;this.arrange({type:'kickoff',team:this.kickTeam})}
  goal(side){const att=this.teams.find(t=>t.dir===side);let p=this.last;const own=p.team!==att;if(own&&this.why!=='x'&&this.lastShot&&this.t-this.lastShot.at<2.5&&this.lastShot.p.team===att)p=this.lastShot.p;const og=p.team!==att;this.score[att.i]++;const b=this.b;const sh=this.lastShot;const top=!og&&sh&&this.t-sh.at<3&&b.y>1.62&&abs(b.z)>2.35;const g={p,team:att.i,og,min:max(1,floor(this.clock)+1),top};this.goals.push(g);this.state='goal';this.st=0;this.owner=null;this.hold=null;this.kickTeam=1-att.i;this.celeb={p:og?att.P[9]:p};this.whistle(1);this.emit('goal',{...g,D:sh?.D,from:this.assist});this.goalWait=5.2}
  dead(sp,wait,carded){if(this.state!=='play')return;this.state='dead';this.st=0;sp.wait=wait;this.next=sp;this.owner=null;this.shot=null;this.carded=carded;this.passTo=null;for(const T of this.teams)T.buf=null;if(this.hold){this.hold=null}sp.home=this.layout(sp)}
  // spots for all 22 at a restart
  layout(sp){const H={},A=this.teams[sp.team],D=this.opp(A),d=A.dir,{x,z,type}=sp;const put=(p,X,Z)=>{H[p.id]=[clamp(X,-HL+.6,HL-.6),clamp(Z,-HW-.4,HW+.4)]};const bu=clamp((d*x+HL)/(2*HL),0,1);
    for(const T of this.teams){const at=T===A,dd=T.dir,u0=clamp((dd*x+HL)/(2*HL),0,1),base=at?clamp(u0-.25,.17,.55):clamp(u0-.17,.10,.42),len=at?.44:.33;for(const p of T.P){if(p.gk){put(p,-dd*(HL-(u0>.6?6:2.2)),0);continue}put(p,dd*((base+p.d0*len)*2-1)*HL,(-dd*p.v0*(at?.85:.58)+z/HW*.25)*HW)}}
    const by=(T,f)=>T.P.filter(p=>!p.gk&&!p.off).sort((a,b)=>f(a)-f(b));
    if(type==='kickoff'){for(const T of this.teams)for(const p of T.P){if(p.gk){put(p,-T.dir*(HL-2),0);continue}put(p,T.dir*(-HL+9+p.d0*(HL-13)),-T.dir*p.v0*HW*.78)}const f=by(A,p=>-p.d0*2+abs(p.v0));sp.taker=f[0];sp.mate=f[1];put(f[0],-d*.45,0);put(f[1],-d*3.2,4.5);sp.x=0;sp.z=0;for(const p of D.P){const h=H[p.id];if(hypot(h[0],h[1])<9.6){const n=9.8/(hypot(h[0],h[1])||1);h[0]=-d*-1*abs(h[0]*n||9.8);h[1]*=n}h[0]=D.dir*-max(abs(h[0]),.8);}for(const p of A.P)if(p!==f[0]&&!p.gk){const h=H[p.id];h[0]=-d*max(.8,-h[0]*d)}}
    if(type==='throw'){const t=by(A,p=>hypot(H[p.id][0]-x,H[p.id][1]-z)-(abs(p.v0)>.6?5:0))[0];sp.taker=t;put(t,x,sign(z)*(HW+.35));const near=by(A,p=>p===t?99:hypot(H[p.id][0]-x,H[p.id][1]-z));[[6,-7],[-7,-6],[10,-14]].forEach(([a,c],i)=>near[i]&&put(near[i],x+d*a,z+sign(z)*c));const nd=by(D,p=>hypot(H[p.id][0]-x,H[p.id][1]-z));[0,1,2].forEach(i=>{const m=H[near[i].id];nd[i]&&put(nd[i],m[0]+d*1.8,m[1]*.94)})}
    if(type==='corner'){const g=d*HL,s=sign(z);const t=by(A,p=>(p.pos==='LW'||p.pos==='RW'||p.pos==='LM'||p.pos==='RM'?0:p.pos==='CM'||p.pos==='AM'?1:5)+abs(p.i-8)*.1)[0];sp.taker=t;put(t,g-d*.05+d*.5,z+s*.45);const att=by(A,p=>p===t?99:-(p.q.phy+p.q.sho*.5)-(p.pos==='CB'?22:0)-(p.d0>.8?15:0));const S=[[6,-3.5],[8.5,0],[6.5,3],[10.5,-1.5],[11,4.5]];S.forEach(([a,c],i)=>put(att[i],g-d*a,c*-s));put(att[5],g-d*7,s*14);put(att[6],g-d*21,s*3);put(att[7],g-d*22,-s*9);put(att[8],-d*2,6);const df=by(D,p=>-p.q.def);S.forEach(([a,c],i)=>df[i]&&put(df[i],g-d*(a-1.3),c*-s*.92));df[5]&&put(df[5],g-d*1,s*3.3);df[6]&&put(df[6],g-d*5,s*6);df[7]&&put(df[7],g-d*13,s*1);df[8]&&put(df[8],g-d*17,-s*6);df[9]&&put(df[9],g-d*32,s*4);put(D.P[0],g-d*1,0)}
    if(type==='goalkick'){sp.taker=A.P[0];put(A.P[0],x-d*1.6,z*.9);for(const p of D.P)if(!p.gk){const h=H[p.id];if(h[0]*-d>HL-BOXX-1)h[0]=-d*(HL-BOXX-2)}const cb=A.P.filter(p=>p.pos==='CB');cb.forEach((p,i)=>put(p,-d*(HL-9),(i%2?1:-1)*(13+i)))}
    if(type==='free'){const gx=d*HL,Dg=hypot(gx-x,z);sp.direct=Dg<31&&abs(z)<21;const t=by(A,p=>-(sp.direct?p.q.sho+p.q.pas*.6:p.q.pas)+(sp.direct?0:hypot(H[p.id][0]-x,H[p.id][1]-z)*3))[0];sp.taker=t;const ax=sp.direct?gx-x:d,az=sp.direct?-z:0,n=hypot(ax,az)||1;put(t,x-ax/n*2.1+az/n*1.0,z-az/n*2.1-ax/n*1.0);if(sp.direct){const w=by(D,p=>-p.q.phy*.2+(p.d0<.2?6:0)+(p.d0>.9?3:0));const k=Dg<26?4:3;const px=-az/n,pz=ax/n;for(let i=0;i<k;i++){const o=(i-(k-1)/2)*.62+(z>0?-.5:.5)*sign(d)*.0;put(w[i],x+ax/n*9.2+px*o,z+az/n*9.2+pz*o);sp.wall=(sp.wall||[]).concat(w[i])}const r=by(A,p=>p===t?99:-p.q.phy-(p.d0>.8?20:0));[[9,-5],[8,4],[11,7],[12,-9]].forEach(([a,c],i)=>put(r[i],gx-d*max(a,min(a,Dg-4)),c));for(let i=0;i<4;i++)w[k+i]&&put(w[k+i],gx-d*8.5,[-4.2,3.2,6.2,-8][i])}
      for(const p of D.P){const h=H[p.id],q=hypot(h[0]-x,h[1]-z);if(q<9.1&&!(sp.wall||[]).includes(p)&&!p.gk){const k=9.4/(q||1);h[0]=x+(h[0]-x||-d)*k;h[1]=z+(h[1]-z)*k}}}
    if(type==='pen'){const g=d*HL;const t=by(A,p=>-p.q.sho)[0];sp.taker=t;put(t,x-d*3.4,-d*1.1);let i=0;for(const T of this.teams)for(const p of T.P){if(p===t||p.gk)continue;put(p,g-d*(BOXX+1.2+(i%4)*1.5),((i*5)%19-9)*1.3);i++}put(D.P[0],g-d*.15,0);if(!A.P[0].off)put(A.P[0],-g+d*3,0)}
    return H}
  arrange(sp){if(this.carded?.sent){this.carded.off=true;const T=this.carded.team;if(T.ctrl===this.carded)T.ctrl=null}this.carded=null;const H=sp.home&&!sp.stale?sp.home:this.layout(sp);const near=sp.type==='throw'||sp.type==='goalkick'&&0;
    for(const p of this.all){if(p.off)continue;const h=H[p.id];p.home=h;p.act=null;p.stun=0;p.cool=0;p.run=0;p.vx=p.vz=0;p.ws=0;p.x=h[0];p.z=h[1];p.face=atan2(sp.x-p.x,sp.z-p.z);p.tt=0;p.heavy=0;p.re=0}
    const t=sp.taker;if(!t||t.off){sp.taker=this.teams[sp.team].P.find(p=>!p.off&&!p.gk);sp.taker.x=sp.x;sp.taker.z=sp.z}
    this.owner=null;this.hold=null;this.netIn=0;this.net=null;this.offs=null;this.shot=null;this.passTo=null;this.pred=null;const b=this.b;b.x=sp.x;b.z=sp.z;b.y=BR;b.vx=b.vy=b.vz=b.s=0;this.sp=sp;this.lastTeam=sp.team;this.last=null;this.state='set';this.st=0;sp.delay=sp.type==='kickoff'?1.3:sp.type==='pen'?1.8:sp.type==='free'?1.3:sp.type==='corner'?1.2:.75+this.rnd()*.4;sp.aim=[0,.35];for(const T of this.teams){T.buf=null;T.think=0;T.att=T.i===sp.team?.8:.2;if(T.human)this.control(T,T.i===sp.team?sp.taker:sp.type==='pen'?T.P[0]:this.nearest(T))}
    const T=this.teams[sp.team],F=sp.taker;if(sp.type==='throw'){F.face=sp.z>0?PI:0;this.hold=F}if(sp.type==='kickoff')F.face=T.dir>0?-PI/2:PI/2;this.emit('set',{sp})}
  aiSet(){const q=this.sp,p=q.taker,T=p.team,d=T.dir;if(q.type==='kickoff')return this.setPress(T,'pass',{});if(q.type==='throw')return this.setPress(T,'pass',{});if(q.type==='goalkick')return this.setPress(T,this.rnd()<.45?'pass':'lob',{});if(q.type==='corner')return this.setPress(T,'lob',{});if(q.type==='pen')return this.setPress(T,'shoot',{pow:.5+this.rnd()*.3,az:(this.rnd()<.5?-1:1)*(.45+this.rnd()*.45),ay:this.rnd()*.75});if(q.direct){const near=sign(q.z||1);return this.setPress(T,'shoot',{pow:.5+this.rnd()*.15,az:(this.rnd()<.7?-near:near)*(.6+this.rnd()*.3)*1,ay:.55+this.rnd()*.35})}this.setPress(T,q.x*d>18?'lob':'pass',{})}
  setPress(T,k,o){const q=this.sp,p=q.taker,b=this.b,d=T.dir;if(p.team!==T){if(q.type==='pen'&&T.P[0]===T.ctrl){}return}if(p.act||this.st<.35)return;const I=T.human?T.in:{x:0,z:0};
    const go=(n,ang,fire,want,ex={})=>{const c=this.C[n];p.face=ang;this.act(p,n,{contact:c.b[0],rate:ex.rate||1,kind:'pass',move:ex.move||'glide',keep:.9,free:c.b[0]+.3,...ex,fire:()=>{this.state='play';this.st=0;this.hold=null;fire()}})};
    const start=(n,mir,ang)=>{// put the taker so his foot arrives on the ball
      const c=this.C[n],ox=c.rb[0]*(mir?-1:1),oz=c.rb[1],r=this.roots?this.roots(n,c.b[0]):[0,0,0],rx=r[0]*(mir?-1:1),rz=r[2],X=ox+rx,Z=oz+rz;p.face=ang;p.x=b.x-(X*cos(ang)+Z*sin(ang));p.z=b.z-(-X*sin(ang)+Z*cos(ang))};
    if(q.type==='throw'){const m=this.mateFor(p,hypot(I.x,I.z)>.2?I.x:d*.3,hypot(I.x,I.z)>.2?I.z:-sign(q.z),'pass')||this.near2(p);const ang=atan2(m.x-p.x,m.z-p.z);go('pass/idle/special/000_throw',ang,()=>{b.x=p.x+sin(p.face)*.5;b.z=p.z+cos(p.face)*.5;b.y=1.95;const t=.35,tx=m.x+m.vx*.5,tz=m.z+m.vz*.5,D=hypot(tx-b.x,tz-b.z);Object.assign(b,solveTo(b,tx,min(1,.3+D*.02),tz,.35+D*.045,0));this.struck(p,'throw');this.passTo=m;this.passFrom=p;this.passT=this.t;this.offs=null;if(T.human)this.control(T,m);this.emit('kick',{p,pow:.1,mode:'throw'})},.2,{move:'stop'});return}
    if(q.type==='kickoff'){const m=q.mate;const ang=atan2(m.x-b.x,m.z-b.z);start('pass/walk/000_short',false,ang);go('pass/walk/000_short',ang,()=>{b.vx=sin(ang)*8;b.vz=cos(ang)*8;this.struck(p,'pass');this.passTo=m;this.passFrom=p;if(T.human)this.control(T,m);this.emit('kick',{p,pow:.2,mode:'pass'});this.emit('kickoff')},.1,{move:'stop'});return}
    if(q.type==='pen'||q.type==='free'&&k==='shoot'){const az=o.az??q.aim[0],ay=o.ay??q.aim[1],gx=d*HL,ang=atan2(gx-b.x,az*3.42-b.z),n=q.type==='pen'?'shot/walk/010_short_bit_longer':'shot/sprint/010_short_bit_longer',mir=(p.q.foot||'R')==='R';const c=this.C[n];const f=ang-(c.bd*(mir?-1:1))*RAD;start(n,mir,f);go(n,f,()=>{b.y=BR;const pw=o.pow??.55;const wall=q.type==='free';this.releaseShot(p,{pow:wall?min(pw,.62)*.72:.3+pw*.5,az,ay:wall?max(ay,.12):ay,curl:wall?1.6:0,finesse:wall,kind:q.type},gx,.18+clamp(ay,0,1.15)*2.12,az*3.42);if(this.shot){this.shot.pen=q.type==='pen';this.shot.fk=q.type==='free'}if(wall)for(const w of q.wall||[])if(!w.off&&this.rnd()<.8){this.act(w,'pass/idle/nonbase/000_header_jump_backwards',{t0:.12,rate:1.15,kind:'jump',move:'stop'})}if(q.type==='pen')this.penDive()},.2,{mir,move:'root'});return}
    const cross=q.type==='corner'||(q.type==='free'&&q.x*d>14&&k!=='pass');
    if(cross){const m=null;const tx=d*(HL-6.5-this.rnd()*3-(I.x*d<-.3?4:0)),tz=clamp((abs(I.z)>.3?I.z*6:this.R(4.5)),-7,7);const ang=atan2(tx-b.x,tz-b.z);start('highpass/idle/020',true,ang);go('highpass/idle/020',ang,()=>{const D=hypot(tx-b.x,tz-b.z);Object.assign(b,solveTo(b,tx+this.R(1.5),1.95,tz+this.R(1.5),.75+D*.026,(q.type==='corner'?-.16*sign(b.z)*d:0)));const off=q.type!=='corner';this.struck(p,'cross');if(off)this.markOffside(p);let m2=null,bs=99;for(const r of T.P)if(r!==p&&!r.off&&!r.gk){const e=hypot(r.x-tx,r.z-tz);if(e<bs){bs=e;m2=r}}this.passTo=m2;this.passFrom=p;if(T.human&&m2)this.control(T,m2);this.emit('kick',{p,pow:.6,mode:'cross'})},.2,{mir:true,move:'root'});return}
    const far=k==='lob'||k==='shoot';const aim=hypot(I.x,I.z)>.2?[I.x,I.z]:null;let m=this.mateFor(p,aim?aim[0]:d,aim?aim[1]:(q.type==='goalkick'&&!far?sign(q.z)*2:0),far?'lob':'pass')||this.near2(p);const ang=atan2(m.x-b.x,m.z-b.z),n=far?'highpass/idle/020':'pass/idle/000';start(n,false,ang-(this.C[n].bd||0)*RAD);go(n,ang-(this.C[n].bd||0)*RAD,()=>{const sp=this.sp;this.releasePass(p,m,far?'lob':'pass',{},ang)},.2,{move:'root',rate:far?1:1.3})}
  near2(p){return p.team.P.filter(q=>q!==p&&!q.off&&!q.gk).sort((a,b)=>hypot(a.x-p.x,a.z-p.z)-hypot(b.x-p.x,b.z-p.z))[0]}
  // keeper guesses at penalties; a human keeper follows the stick
  penDive(){const T=this.opp(this.last.team),k=T.P[0];if(k.off)return;const s=this.shot;let side;if(T.human){side=abs(T.in.z)>.3?sign(T.in.z):0}else{const read=[.12,.2,.28,.36][this.o.level];side=this.rnd()<read?(abs(s.z)<.9?0:sign(s.z)):[-1,1,0,-1,1][floor(this.rnd()*5)]}
    const ok=side===(abs(s.z)<.9?0:sign(s.z));const b=this.b;k.act=null;const t=SPOT/(hypot(b.vx,b.vz)||20);const lat=ok?s.z-k.z:side*2.2,y=ok?s.y:.4+this.rnd();const n0=this.rnd;if(!ok){this.dive(k,lat,y,t*.98,20);if(k.act)k.act.fire=()=>{}}else{this.dive(k,clamp(lat,-2.6,2.6),y,t*.98,20)}if(!k.act){k.pend={lat,y,t:t*.98-.4,ok}}}
  // ---------- shoot-out
  startShootout(){this.so={kicks:[[],[]],turn:this.rnd()<.5?0:1,n:[0,0],done:0};this.so.first=this.so.turn;this.state='set';this.teams[0].dir=1;this.nextPen()}
  nextPen(){const S=this.so,A=this.teams[S.turn],D=this.opp(A);A.dir=1;D.dir=-1;for(const p of this.all){p.act=null;p.cool=p.stun=0}const list=A.P.filter(p=>!p.off&&!p.gk).sort((a,b)=>b.q.sho-a.q.sho);const t=list[S.n[S.turn]%list.length];const sp={type:'pen',team:A.i,x:HL-SPOT,z:0,so:1};sp.home=this.layout(sp);const H=sp.home;let i=0;for(const T of this.teams)for(const p of T.P){if(p.gk)continue;H[p.id]=[(T.i?-1:1)*(1.5+(i%10)*1.0)*.9,T.i?3:-3];H[p.id][0]=(T.i?1:-1)*(2+(p.i)*.95);H[p.id][1]=0+(T.i?.0:.0);i++}sp.taker=t;H[t.id]=[HL-SPOT-3.4,-1.1];H[D.P[0].id]=[HL-.15,0];H[A.P[0].id]=[HL-8,HW*.62];this.shot=null;this.arrange(sp);sp.taker=t;if(A.human)this.control(A,t);if(D.human)this.control(D,D.P[0]);this.soWait=0}
  shootoutRules(dt){const S=this.so,b=this.b;if(this.state==='set'){const q=this.sp;if(q.taker.act)return;if(!q.taker.team.human){if(this.st>2.1)this.aiSet()}else if(this.st>15)this.setPress(q.taker.team,'shoot',{pow:.5});return}
    if(this.state==='play'){let r=null;const v=hypot(b.vx,b.vy,b.vz);if(b.x>HL+BR&&(this.netIn||abs(b.z)<GW&&b.y<GH))r=1;else if(b.x>HL+.3||abs(b.z)>HW||this.hold||this.why==='save'&&this.st>.5||this.st>2.6)r=0;if(r!=null){S.kicks[S.turn].push(r);S.n[S.turn]++;this.emit(r?'pengoal':'penmiss',{p:this.sp.taker,team:S.turn});this.state='sodone';this.st=0;if(r){this.score;S.t=0}const T=this.sp.taker;this.owner=null;T.act=null;T.vx=T.vz=0;this.act(T,r?'celebration/happy_normal/000':'celebration/sad_normal/000',{kind:'celebrate',move:'stop'})}return}
    if(this.state==='sodone'&&this.st>2.2){const[a,c]=S.kicks,sa=a.reduce((x,y)=>x+y,0),sc=c.reduce((x,y)=>x+y,0),ra=max(0,5-a.length),rc=max(0,5-c.length);let w=null;if(a.length<=5&&c.length<=5){if(sa>sc+rc)w=0;else if(sc>sa+ra)w=1}if(w==null&&a.length>=5&&a.length===c.length&&sa!==sc)w=sa>sc?0:1;if(w!=null){S.win=w;this.state='end';this.whistle(3);this.emit('end',{score:[...this.score],pens:[sa,sc],win:w});return}S.turn=1-S.turn;this.nextPen()}}
}
function O_(o,T){return o&&o.team!==T}
