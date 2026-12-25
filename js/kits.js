// Paints a full kit (shirt, shorts, socks, boots) and a sheet of names and numbers onto canvases.
const N=1024;
const mk=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c};
export const lum=h=>{const n=parseInt(h.slice(1),16);return(.3*(n>>16)+.59*(n>>8&255)+.11*(n&255))/255};
export const mix=(a,b,k)=>{const p=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16));const x=p(a),y=p(b);return'#'+x.map((v,i)=>Math.round(v+(y[i]-v)*k).toString(16).padStart(2,'0')).join('')};
export function paintKit(k,size=N){
  const c=mk(size,size),g=c.getContext('2d');g.scale(size/N,size/N);const{a,b,t='solid',s=a,k:sock=a,trim=b,sl=a}=k;
  g.fillStyle=a;g.fillRect(0,0,N,432);
  const panel=(x0,back)=>{g.save();g.beginPath();g.rect(x0,0,512,432);g.clip();const cx=x0+256;g.fillStyle=b;
    const L=cx-150,W=300;
    if(t==='stripes')for(let i=-3;i<=3;i+=2)g.fillRect(cx+i*50-25,0,50,432);
    if(t==='pin')for(let i=-7;i<=7;i++)g.fillRect(cx+i*21-1.5,0,3,432);
    if(t==='hoops')for(let y=52;y<432;y+=110)g.fillRect(x0,y,512,55);
    if(t==='halves')g.fillRect(back?cx-256:cx,0,256,432);
    if(t==='band')g.fillRect(x0,150,512,74);
    if(t==='centre')g.fillRect(cx-46,0,92,432);
    if(t==='sash'){g.beginPath();const m=back?-1:1;g.moveTo(cx-m*150,30);g.lineTo(cx-m*60,10);g.lineTo(cx+m*170,370);g.lineTo(cx+m*100,425);g.fill()}
    if(t==='chevron'){for(let y=90;y<240;y+=62){g.beginPath();g.moveTo(cx-150,y);g.lineTo(cx,y+90);g.lineTo(cx+150,y);g.lineTo(cx+150,y+28);g.lineTo(cx,y+118);g.lineTo(cx-150,y+28);g.fill()}}
    if(t==='fade'){const q=g.createLinearGradient(0,120,0,430);q.addColorStop(0,a);q.addColorStop(1,b);g.fillStyle=q;g.fillRect(x0,120,512,312)}
    if(t==='zig'){g.globalAlpha=.55;g.lineWidth=16;g.strokeStyle=b;for(let y=-20;y<460;y+=44){g.beginPath();for(let i=0;i<=16;i++)g.lineTo(x0+i*32,y+(i%2?18:0));g.stroke()}g.globalAlpha=1}
    if(t==='check'){for(let y=0;y<8;y++)for(let x=-3;x<3;x++)if((x+y)&1)g.fillRect(cx+x*50,y*54,50,54)}
    // sleeves
    g.fillStyle=sl;if(sl!==a){g.beginPath();g.moveTo(x0,0);g.lineTo(cx-128,0);g.lineTo(cx-150,160);g.lineTo(x0,190);g.fill();g.beginPath();g.moveTo(x0+512,0);g.lineTo(cx+128,0);g.lineTo(cx+150,160);g.lineTo(x0+512,190);g.fill()}
    g.fillStyle=trim;g.fillRect(x0,0,24,190);g.fillRect(x0+488,0,24,190);
    g.fillRect(x0,424,512,8);
    // side piping
    g.globalAlpha=.85;g.fillRect(cx-147,150,7,282);g.fillRect(cx+140,150,7,282);g.globalAlpha=1;
    if(!back){g.fillStyle=trim;g.beginPath();g.ellipse(cx,-6,72,66,0,0,7);g.fill();
      // badge
      g.fillStyle=trim===a?b:trim;g.beginPath();g.moveTo(cx+52,108);g.lineTo(cx+84,108);g.lineTo(cx+84,130);g.quadraticCurveTo(cx+82,146,cx+68,152);g.quadraticCurveTo(cx+54,146,cx+52,130);g.fill();g.fillStyle=a;g.beginPath();g.arc(cx+68,126,7,0,7);g.fill()}
    else{g.fillStyle=trim;g.beginPath();g.ellipse(cx,0,70,24,0,0,7);g.fill()}
    g.restore()};
  panel(0,false);panel(512,true);
  g.fillStyle=s;g.fillRect(0,432,N,160);g.fillStyle=trim===s?b:trim;for(const cx of[256,768]){g.fillRect(cx-150,432,9,160);g.fillRect(cx+141,432,9,160)}
  g.fillStyle=sock;g.fillRect(0,592,N,180);g.fillStyle=trim===sock?b:trim;g.fillRect(0,600,N,10);g.fillRect(0,618,N,8);
  // boots: white here, tinted per player; sole, heel tab, laces and a side flash
  g.fillStyle='#fff';g.fillRect(0,772,N,252);g.fillStyle='#15171a';g.fillRect(0,862,N,60);g.fillStyle='#777';g.fillRect(0,772,60,40);
  g.fillStyle='#2a2d33';g.beginPath();g.moveTo(150,850);g.quadraticCurveTo(230,846,300,800);g.lineTo(318,808);g.quadraticCurveTo(250,862,150,860);g.fill();
  g.strokeStyle='#333';g.lineWidth=5;for(let i=0;i<5;i++){g.beginPath();g.moveTo(190+i*26,776);g.lineTo(200+i*26,792);g.stroke()}
  return c}
// 5 x 4 cells: name on top, number below
export function paintNumbers(squad,col,edge){const c=mk(1280,1024),g=c.getContext('2d');g.textAlign='center';g.fillStyle=col;g.strokeStyle=edge;g.lineJoin='round';
  squad.slice(0,20).forEach((p,i)=>{const x=(i%5)*256,y=(i/5|0)*256;g.save();g.beginPath();g.rect(x+2,y+2,252,252);g.clip();g.font='700 34px Shoulders, "Arial Narrow", sans-serif';g.letterSpacing='3px';const nm=p.name.toUpperCase();const w=g.measureText(nm).width;g.save();g.translate(x+128,y+44);if(w>228)g.scale(228/w,1);g.fillText(nm,0,0);g.restore();g.letterSpacing='0px';g.font='900 226px Shoulders, "Arial Narrow", sans-serif';g.lineWidth=12;g.strokeText(p.n,x+128,y+236);g.fillText(p.n,x+128,y+236);g.restore()});return c}
