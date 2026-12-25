// Builds footballer meshes: shared body data + a hairstyle, skinned to 15 bones, coloured per player in the shader.
import * as T from '../lib/three.module.min.js';
import {dec,Rig} from './anim.js';
export const HANDS=[];let D,base,face,cloth;const geoCache={};export const rigs=[];
export function initPlayers(d,faceImg,clothImg,aniso){D=d;
  const tx=(im,srgb)=>{const t=new T.Texture(im);t.flipY=false;t.needsUpdate=true;t.colorSpace=srgb?T.SRGBColorSpace:T.NoColorSpace;t.generateMipmaps=true;t.minFilter=T.LinearMipmapLinearFilter;t.anisotropy=aniso;return t};
  face=tx(faceImg,false);cloth=tx(clothImg,false);
  const n=d.n,uv=dec(d.uv,Int16Array),U=new Float32Array(n*2);for(let i=0;i<n*2;i++)U[i]=uv[i]/16000;
  const part=dec(d.part,Uint8Array),ao=dec(d.ao,Uint8Array),P=new Uint8Array(n*2);for(let i=0;i<n;i++){P[i*2]=part[i];P[i*2+1]=ao[i]}
  base={n,idx:dec(d.idx,Uint16Array),uv:U,wi:dec(d.wi,Uint8Array),ww:dec(d.ww,Uint8Array),P};
  for(const v of d.variants){rigs.push(new Rig(v));const p=dec(v.pos,Int16Array),h=[[0,0,0,0],[0,0,0,0]];for(let i=0;i<n;i++)if(part[i]===2){const k=p[i*3]>0?0:1;for(let c=0;c<3;c++)h[k][c]+=p[i*3+c]/32767*d.ps;h[k][3]++}HANDS.push(h.map(a=>[a[0]/a[3],a[1]/a[3],a[2]/a[3]]))}}
const f16=(s,k)=>{const a=dec(s,Int16Array),o=new Float32Array(a.length);for(let i=0;i<a.length;i++)o[i]=a[i]/32767*k;return o};
export function geometry(variant,hair){const key=variant+hair;if(geoCache[key])return geoCache[key];const v=D.variants[variant],H=D.hair,ps=D.ps;
  let pos=[f16(v.pos,ps)],nor=[dec(v.nor,Int8Array)],idx=[base.idx],cnt=[base.n];
  const cap=f16(v.cap,ps),add=(st)=>{const d=f16(H.styles[st].d,ps),p=new Float32Array(cap.length);for(let i=0;i<p.length;i++)p[i]=cap[i]+d[i];pos.push(p);nor.push(dec(H.styles[st].nor,Int8Array));idx.push(dec(H.idx,Uint16Array));cnt.push(H.n)};
  const ext=(p,ix)=>{const q=f16(p,ps),t=dec(ix,Uint16Array),g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(q,3));g.setIndex(new T.BufferAttribute(t,1));g.computeVertexNormals();const a=g.attributes.normal.array,b=new Int8Array(a.length);for(let i=0;i<a.length;i++)b[i]=a[i]*127;pos.push(q);nor.push(b);idx.push(t);cnt.push(q.length/3)};
  if(hair==='bun'){add('long');ext(v.bun,H.bun)}else if(hair==='locs'){add('crop');ext(v.locs,H.locs)}else if(hair!=='bald'&&hair!=='buzz')add(hair);
  const n=cnt.reduce((a,b)=>a+b),A=new Float32Array(n*3),N=new Int8Array(n*4),U=new Float32Array(n*2),WI=new Uint8Array(n*4),WW=new Uint8Array(n*4),P=new Uint8Array(n*4),I=new Uint16Array(idx.reduce((a,b)=>a+b.length,0));let o=0,io=0;
  pos.forEach((p,k)=>{A.set(p,o*3);const nn=nor[k];for(let i=0;i<cnt[k];i++){N[(o+i)*4]=nn[i*3];N[(o+i)*4+1]=nn[i*3+1];N[(o+i)*4+2]=nn[i*3+2];if(k===0){WI.set(base.wi.subarray(i*4,i*4+4),i*4);WW.set(base.ww.subarray(i*4,i*4+4),i*4);U[i*2]=base.uv[i*2];U[i*2+1]=base.uv[i*2+1];P[i*4]=base.P[i*2];P[i*4+1]=base.P[i*2+1]}else{WI[(o+i)*4]=4;WW[(o+i)*4]=255;P[(o+i)*4]=9;P[(o+i)*4+1]=235}}
    const x=idx[k];for(let i=0;i<x.length;i++)I[io+i]=x[i]+o;io+=x.length;o+=cnt[k]});
  const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(A,3));g.setAttribute('normal',new T.BufferAttribute(N,4,true));g.setAttribute('uv',new T.BufferAttribute(U,2));g.setAttribute('skinIndex',new T.BufferAttribute(WI,4));g.setAttribute('skinWeight',new T.BufferAttribute(WW,4,true));g.setAttribute('aP',new T.BufferAttribute(P,4));g.setIndex(new T.BufferAttribute(I,1));
  g.boundingSphere=new T.Sphere(new T.Vector3(0,1,0),2.2);return geoCache[key]=g}
class Skel extends T.Skeleton{constructor(){super([]);this.boneMatrices=new Float32Array(16*16*4);this.computeBoneTexture2()}
  computeBoneTexture2(){const t=new T.DataTexture(this.boneMatrices,16,16,T.RGBAFormat,T.FloatType);t.needsUpdate=true;this.boneTexture=t}
  calculateInverses(){}pose(){}update(){}computeBoneTexture(){return this}}
export function playerMaterial(low){const m=new T.MeshStandardMaterial({roughness:.8,metalness:0,side:T.DoubleSide});m.uv=true;m.defines={USE_UV:'',...(low?{}:{CLOTH:''})};
  m.userData.u={uKit:{value:null},uNum:{value:null},uFace:{value:face},uCloth:{value:cloth},uSkin:{value:new T.Color('#8a5c40')},uLip:{value:new T.Color('#7a3f38')},uHair:{value:new T.Color('#120d0a')},uBoot:{value:new T.Color('#e8431f')},uGlove:{value:new T.Vector4(0,0,0,0)},uSleeve:{value:new T.Vector4(0,0,0,0)},uLook:{value:new T.Vector4(.85,.4,0,0)},uCell:{value:new T.Vector2()},uWet:{value:0}};
  m.onBeforeCompile=s=>{Object.assign(s.uniforms,m.userData.u);
    s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nattribute vec4 aP;varying float vPart;varying float vAO;varying vec3 vObj;uniform vec4 uGlove;')
     .replace('#include <begin_vertex>','#include <begin_vertex>\nvPart=aP.x;vAO=aP.y/255.;vObj=position;if(aP.x>1.5&&aP.x<2.5)transformed+=objectNormal*uGlove.w*.011;')
     // nudge clothes towards the camera in depth only, so shorts never poke through the shirt when a knee lifts
     .replace('#include <project_vertex>','#include <project_vertex>\nfloat lift=aP.x<3.5?0.:aP.x<4.5?.05:aP.x<5.5?.022:aP.x<6.5?.012:aP.x<7.5?.02:aP.x>8.5?.012:0.;vec4 pz=projectionMatrix*(mvPosition+vec4(0.,0.,lift,0.));gl_Position.z=pz.z/pz.w*gl_Position.w;');
    s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying float vPart;varying float vAO;varying vec3 vObj;uniform sampler2D uKit,uNum,uFace,uCloth;uniform vec3 uSkin,uLip,uHair,uBoot;uniform vec4 uGlove,uSleeve,uLook;uniform vec2 uCell;uniform float uWet;float gRough;')
     .replace('#include <map_fragment>',`float pt=floor(vPart+.5);vec3 col;gRough=.82;vec2 k=vUv;
      if(pt<.5){vec3 A=texture2D(uFace,vec2(k.x*.5,k.y)).rgb,B=texture2D(uFace,vec2(.5+k.x*.5,k.y)).rgb;float sh=A.r/.78;col=uSkin*sh;col=mix(col,uLip,A.g*.55);col=mix(col,uHair,A.b*.88);col=mix(col,uHair*1.15,max(B.r*uLook.x,B.g*uLook.y));gRough=mix(.5,.9,max(B.r*uLook.x,B.g*uLook.y));}
      else if(pt<1.5){col=mix(uSkin,uSleeve.rgb,uSleeve.w);gRough=mix(.55,.85,uSleeve.w);}
      else if(pt<2.5){col=mix(uSkin*1.03,uGlove.rgb,uGlove.w);gRough=.6;}
      else if(pt<3.5){col=uSkin;gRough=.55;}
      else if(pt<7.5){col=texture2D(uKit,k).rgb;
        if(pt<4.5){vec2 q=(k-vec2(.75,.185))/vec2(.215,.215)+.5;vec2 f=(k-vec2(.205,.125))/vec2(.085,.085)+.5;
          if(q.x>0.&&q.x<1.&&q.y>0.&&q.y<1.){vec4 n=texture2D(uNum,(uCell+q)*vec2(.2,.25));col=mix(col,n.rgb/max(n.a,.01),n.a);}
          else if(f.x>0.&&f.x<1.&&f.y>.22&&f.y<1.){vec4 n=texture2D(uNum,(uCell+f)*vec2(.2,.25));col=mix(col,n.rgb/max(n.a,.01),n.a);}}
        else if(pt<5.5){vec2 f=(k-vec2(.318,.505))/vec2(.052,.052)+.5;if(f.x>0.&&f.x<1.&&f.y>.22&&f.y<1.){vec4 n=texture2D(uNum,(uCell+f)*vec2(.2,.25));col=mix(col,n.rgb/max(n.a,.01),n.a);}}
        else if(pt>6.5){col*=uBoot;gRough=.35;}}
      else if(pt<8.5){float r=length(k);col=mix(vec3(.86,.84,.82),vec3(.16,.09,.05),smoothstep(.56,.48,r));col=mix(col,vec3(.01),smoothstep(.26,.2,r));gRough=.15;}
      else{float s=sin(vObj.x*420.)*sin(vObj.z*390.)*sin(vObj.y*300.);col=uHair*(1.+.35*s);gRough=.75;}
      diffuseColor.rgb=col*mix(.42,1.,vAO);`)
     .replace('#include <roughnessmap_fragment>','float roughnessFactor=gRough*(1.-uWet*.45);')
     .replace('#include <normal_fragment_maps>',`
      #ifdef CLOTH
      if(vPart>3.5&&vPart<6.5){vec3 mn=texture2D(uCloth,vUv).xyz*2.-1.;mn.xy*=.9;vec3 q0=dFdx(-vViewPosition),q1=dFdy(-vViewPosition);vec2 s0=dFdx(vUv),s1=dFdy(vUv);vec3 q1p=cross(q1,normal),q0p=cross(normal,q0);vec3 tt=q1p*s0.x+q0p*s1.x,bb=q1p*s0.y+q0p*s1.y;float d=max(dot(tt,tt),dot(bb,bb));float sc=d==0.?0.:inversesqrt(d);normal=normalize(tt*(mn.x*sc)-bb*(mn.y*sc)+normal*mn.z);}
      #endif`)
     // soft rim so players lift off the grass under floodlights
     .replace('#include <opaque_fragment>','float rim=pow(1.-saturate(dot(normal,normalize(vViewPosition))),3.);outgoingLight+=diffuseColor.rgb*rim*.35;\n#include <opaque_fragment>')};
  m.customProgramCacheKey=()=>'pl'+(low?1:0);return m}
export class PlayerMesh{
  constructor(low){this.mat=playerMaterial(low);this.mesh=new T.SkinnedMesh(new T.BufferGeometry(),this.mat);this.skel=new Skel;this.mesh.bindMode='detached';this.mesh.bind(this.skel,new T.Matrix4);this.mesh.frustumCulled=true;this.mesh.castShadow=true;this.mesh.computeBoundingSphere=()=>{};this.mesh.boundingSphere=new T.Sphere(new T.Vector3(0,1,0),2.2);
    this.dm=new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking});this.mats=new Float32Array(240)}
  dress(look,kitTex,numTex,cell,keeper){this.look=look;this.rig=rigs[look.v];this.mesh.geometry=geometry(look.v,look.hair);const u=this.mat.userData.u;u.uKit.value=kitTex;u.uNum.value=numTex;u.uCell.value.set(cell%5,cell/5|0);u.uSkin.value.set(look.skin);u.uLip.value.set(look.skin).lerp(new T.Color('#a8453f'),.42);u.uHair.value.set(look.hc||'#120d0a');u.uBoot.value.set(look.boot);u.uLook.value.set(look.hair==='bald'?.12:look.hair==='buzz'?.8:.92,look.beard||0,0,0);
    if(keeper){const c=new T.Color(keeper.glove),s=new T.Color(keeper.sleeve);u.uGlove.value.set(c.r,c.g,c.b,1);u.uSleeve.value.set(s.r,s.g,s.b,1)}else{u.uGlove.value.set(0,0,0,0);u.uSleeve.value.set(0,0,0,look.ls?1:0);if(look.ls){const s=new T.Color(look.ls);u.uSleeve.value.set(s.r,s.g,s.b,1)}}}
  pose(p){this.rig.solve(p,this.mats);this.skel.boneMatrices.set(this.mats);this.skel.boneTexture.needsUpdate=true}
}
