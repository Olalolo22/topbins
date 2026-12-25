// Pose maths: turns a football clip + time into 13 joint rotations, blends them, and builds bone matrices.
// Coordinates: +Y up, +Z forward, +X is the player's left.
const dec=(s,T)=>{const b=atob(s),u=new Uint8Array(b.length);for(let i=0;i<b.length;i++)u[i]=b.charCodeAt(i);return new T(u.buffer)};
export const NJ=13,PL=NJ*4+3; // pose length: joint quats + root x,y,z
const MIR=[0,1,2,5,6,3,4,10,11,12,7,8,9];
export class Clips{
  constructor(d){this.c=d.clips;const q=dec(d.q,Int16Array),r=dec(d.r,Int16Array);this.q=new Float32Array(q.length);for(let i=0;i<q.length;i++)this.q[i]=q[i]/32767;this.r=new Float32Array(r.length);for(let i=0;i<r.length;i++)this.r[i]=r[i]/1000}
  has(n){return !!this.c[n]}
  // write clip `n` at time t (seconds) into out; mir swaps left and right
  sample(n,t,mir,out){const c=this.c[n];if(!c)throw Error('clip '+n);const u=Math.max(0,Math.min(1,t/c.d))*(c.m-1),i=Math.min(c.m-2,u|0),f=u-i,a=(c.o+i)*52,b=a+52,Q=this.q,ra=(c.o+i)*3,R=this.r;
    for(let j=0;j<NJ;j++){const p=a+j*4,q=b+j*4;let x1=Q[q],y1=Q[q+1],z1=Q[q+2],w1=Q[q+3];if(Q[p]*x1+Q[p+1]*y1+Q[p+2]*z1+Q[p+3]*w1<0){x1=-x1;y1=-y1;z1=-z1;w1=-w1}
      let x=Q[p]+(x1-Q[p])*f,y=Q[p+1]+(y1-Q[p+1])*f,z=Q[p+2]+(z1-Q[p+2])*f,w=Q[p+3]+(w1-Q[p+3])*f;const l=1/Math.hypot(x,y,z,w);const k=(mir?MIR[j]:j)*4;out[k]=x*l;out[k+1]=(mir?-y:y)*l;out[k+2]=(mir?-z:z)*l;out[k+3]=w*l}
    const g=k=>R[ra+k]+(R[ra+3+k]-R[ra+k])*f;out[52]=mir?-g(0):g(0);out[53]=g(1);out[54]=g(2);return out}
  root(n,t,mir,o){const c=this.c[n],u=Math.max(0,Math.min(1,t/c.d))*(c.m-1),i=Math.min(c.m-2,u|0),f=u-i,ra=(c.o+i)*3,R=this.r;o[0]=(R[ra]+(R[ra+3]-R[ra])*f)*(mir?-1:1);o[1]=R[ra+1]+(R[ra+4]-R[ra+1])*f;o[2]=R[ra+2]+(R[ra+5]-R[ra+2])*f;return o}
}
export function blend(a,b,k,out){if(k<=0){if(out!==a)out.set(a);return out}if(k>=1){if(out!==b)out.set(b);return out}
  for(let j=0;j<52;j+=4){let s=a[j]*b[j]+a[j+1]*b[j+1]+a[j+2]*b[j+2]+a[j+3]*b[j+3]<0?-k:k,i=1-k,x=a[j]*i+b[j]*s,y=a[j+1]*i+b[j+1]*s,z=a[j+2]*i+b[j+2]*s,w=a[j+3]*i+b[j+3]*s,l=1/Math.hypot(x,y,z,w);out[j]=x*l;out[j+1]=y*l;out[j+2]=z*l;out[j+3]=w*l}
  for(let j=52;j<55;j++)out[j]=a[j]+(b[j]-a[j])*k;return out}
// rotate the hips joint about world Y (used to undo / apply body yaw)
export function yawHips(p,a){const s=Math.sin(a/2),c=Math.cos(a/2),x=p[0],y=p[1],z=p[2],w=p[3];p[0]=c*x+s*z;p[1]=c*y+s*w;p[2]=c*z-s*x;p[3]=c*w-s*y}
export const hipsYaw=p=>Math.atan2(2*(p[0]*p[2]+p[3]*p[1]),1-2*(p[0]*p[0]+p[1]*p[1]));
const PAR=[-1,0,1,2,3,2,5,2,7,0,9,10,0,12,13];
// which clip joint drives each bone, and how much of its rotation
const SRC=[0,1,1,2,2,3,4,5,6,7,8,9,10,11,12],HALF=[0,1,1,1,1,0,0,0,0,0,0,0,0,0,0];
const wq=new Float32Array(15*4),wp=new Float32Array(15*3);
export class Rig{
  constructor(v,hipScale=1){const s=v.skel;this.off=new Float32Array(s.off.flat());this.inv=[];this.hipY=s.off[0][1];this.k=this.hipY/.96;
    for(let i=0;i<15;i++){const R=s.R[i],P=s.P[i];/* rows of R are given row-major */const a=[R[0],R[3],R[6],R[1],R[4],R[7],R[2],R[5],R[8]];// transpose
      this.inv.push([a[0],a[3],a[6],a[1],a[4],a[7],a[2],a[5],a[8],-(a[0]*P[0]+a[1]*P[1]+a[2]*P[2]),-(a[3]*P[0]+a[4]*P[1]+a[5]*P[2]),-(a[6]*P[0]+a[7]*P[1]+a[8]*P[2])])}}
  // pose -> 15 column-major mat4s in out (player space). Also leaves world joint positions in this.wp
  solve(p,out,armLift){const off=this.off;for(let i=0;i<15;i++){const s=SRC[i]*4;let x=p[s],y=p[s+1],z=p[s+2],w=p[s+3];if(HALF[i]){if(w<0){x=-x;y=-y;z=-z;w=-w}w+=1;const l=1/Math.hypot(x,y,z,w);x*=l;y*=l;z*=l;w*=l}
      const q=i*4,o=i*3,pr=PAR[i];if(pr<0){wq[0]=x;wq[1]=y;wq[2]=z;wq[3]=w;wp[0]=off[0];wp[1]=off[1]+p[53]*this.k;wp[2]=off[2]}
      else{const a=wq[pr*4],b=wq[pr*4+1],c=wq[pr*4+2],d=wq[pr*4+3];wq[q]=d*x+a*w+b*z-c*y;wq[q+1]=d*y-a*z+b*w+c*x;wq[q+2]=d*z+a*y-b*x+c*w;wq[q+3]=d*w-a*x-b*y-c*z;
        const vx=off[o],vy=off[o+1],vz=off[o+2],tx=2*(b*vz-c*vy),ty=2*(c*vx-a*vz),tz=2*(a*vy-b*vx);wp[o]=wp[pr*3]+vx+d*tx+b*tz-c*ty;wp[o+1]=wp[pr*3+1]+vy+d*ty+c*tx-a*tz;wp[o+2]=wp[pr*3+2]+vz+d*tz+a*ty-b*tx}
      const X=wq[q],Y=wq[q+1],Z=wq[q+2],W=wq[q+3],r0=1-2*(Y*Y+Z*Z),r1=2*(X*Y+W*Z),r2=2*(X*Z-W*Y),r3=2*(X*Y-W*Z),r4=1-2*(X*X+Z*Z),r5=2*(Y*Z+W*X),r6=2*(X*Z+W*Y),r7=2*(Y*Z-W*X),r8=1-2*(X*X+Y*Y),v=this.inv[i],m=i*16;
      for(let c=0;c<4;c++){const e=v[c*3],f=v[c*3+1],g=v[c*3+2];out[m+c*4]=r0*e+r3*f+r6*g;out[m+c*4+1]=r1*e+r4*f+r7*g;out[m+c*4+2]=r2*e+r5*f+r8*g;out[m+c*4+3]=0}
      out[m+12]+=wp[o];out[m+13]+=wp[o+1];out[m+14]+=wp[o+2];out[m+15]=1}
    this.wp=wp;return out}
}
export {dec};
