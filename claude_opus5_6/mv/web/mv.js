import * as T from 'three';
import * as S from './shaders.js';
import {buildShip,buildOar,buildFlag,POLES,loadDragon,islandGeo} from './ship.js';
import {film,shipX,bob,DUR,V,CUTS} from './film.js';
const q=new URLSearchParams(location.search),W=+q.get('w')||1920,H=W*9/16;
const R=new T.WebGLRenderer({canvas:document.getElementById('c'),antialias:false,preserveDrawingBuffer:true,powerPreference:'high-performance'});R.setPixelRatio(1);R.setSize(W,H,false);R.outputColorSpace=T.LinearSRGBColorSpace;R.autoClear=false;R.info.autoReset=false;
const gl=R.getContext();gl.getExtension('EXT_color_buffer_float');gl.getExtension('OES_texture_float_linear');
const GL3=T.GLSL3,U={};const u=(n,v)=>U[n]??={value:v};
// 3D 잡음
function noise3(){const N=96,d=new Uint8Array(N*N*N*4);const hs=(x,y,z,s)=>{let h=(x*374761393+y*668265263+z*2147483647+s*1274126177)|0;h=Math.imul(h^(h>>>13),1274126177);h^=h>>>16;return(h>>>0)/4294967296};const f=t=>t*t*t*(t*(t*6-15)+10);
 const vn=(x,y,z,p,s)=>{const X=Math.floor(x),Y=Math.floor(y),Z=Math.floor(z),a=f(x-X),b=f(y-Y),c=f(z-Z),w=v=>((v%p)+p)%p;const G=(i,j,k)=>{const h=hs(w(X+i),w(Y+j),w(Z+k),s)*6.2832,g=hs(w(X+i),w(Y+j),w(Z+k),s+9)*2-1,r=Math.sqrt(1-g*g);return(x-X-i)*r*Math.cos(h)+(y-Y-j)*r*Math.sin(h)+(z-Z-k)*g};const L=(a,b,t)=>a+(b-a)*t;return L(L(L(G(0,0,0),G(1,0,0),a),L(G(0,1,0),G(1,1,0),a),b),L(L(G(0,0,1),G(1,0,1),a),L(G(0,1,1),G(1,1,1),a),b),c)};
 const wp=[];for(let s=0;s<2;s++){const C=8,a=[];for(let i=0;i<C**3;i++){const x=i%C,y=(i/C|0)%C,z=i/C/C|0;a.push([x+hs(x,y,z,31+s),y+hs(x,y,z,47+s),z+hs(x,y,z,59+s)])}wp.push(a)}
 const wo=(x,y,z,s)=>{const C=8,X=Math.floor(x),Y=Math.floor(y),Z=Math.floor(z);let m=9;for(let k=-1;k<2;k++)for(let j=-1;j<2;j++)for(let i=-1;i<2;i++){const a=(X+i+C)%C,b=(Y+j+C)%C,c=(Z+k+C)%C,p=wp[s][a+C*(b+C*c)];const dx=p[0]-a+X+i-x,dy=p[1]-b+Y+j-y,dz=p[2]-c+Z+k-z;m=Math.min(m,dx*dx+dy*dy+dz*dz)}return Math.sqrt(m)};
 let o=0;for(let z=0;z<N;z++)for(let y=0;y<N;y++)for(let x=0;x<N;x++){const a=x/N,b=y/N,c=z/N;const F=(p,s)=>vn(a*p,b*p,c*p,p,s)+.5*vn(a*p*2,b*p*2,c*p*2,p*2,s+1)+.25*vn(a*p*4,b*p*4,c*p*4,p*4,s+2);d[o++]=Math.max(0,Math.min(255,(F(6,1)*.75+.5)*255));d[o++]=Math.max(0,Math.min(255,(1-wo(a*8,b*8,c*8,0))*255));d[o++]=Math.max(0,Math.min(255,(F(6,20)*.75+.5)*255));d[o++]=Math.max(0,Math.min(255,(F(12,40)*.75+.5)*255))}
 const t=new T.Data3DTexture(d,N,N,N);t.format=T.RGBAFormat;t.type=T.UnsignedByteType;t.minFilter=T.LinearMipmapLinearFilter;t.magFilter=T.LinearFilter;t.generateMipmaps=true;t.wrapS=t.wrapT=t.wrapR=T.RepeatWrapping;t.unpackAlignment=1;t.needsUpdate=true;return t}
u('uN3',noise3());for(const[n,v]of Object.entries({uT:0,uDawn:0,uSigma:.05,uFogH:6,uShipX:0,uSea:1,uCam:new T.Vector3,uSun:new T.Vector3,uWind:new T.Vector3(-.55,.02,.35),uBob:new T.Vector4,uSeed:0,uLamp:1,uSmoke:0,uMouth:new T.Vector3,uIVP:new T.Matrix4,uVP:new T.Matrix4,uShM:new T.Matrix4,uCamW:new T.Matrix4,uPx:.001,uSteps:+q.get('steps')||30,uRefPass:0,uGlow:0,uND:1900,uGrid:new T.Vector4,uIR:new T.Vector4,uLs:new T.Vector3(223,41,8.3),uShips:Array.from({length:26},()=>new T.Vector4)}))u(n,v);
const mat=(vs,fs,un={},o={})=>new T.RawShaderMaterial({glslVersion:GL3,vertexShader:vs,fragmentShader:fs,uniforms:{...U,...un},...o});
const VH='precision highp float;in vec3 position;in vec3 normal;in vec2 uv;uniform mat4 projectionMatrix,viewMatrix,modelMatrix;\n';
const vh=s=>s.replace('precision highp float;precision highp int;precision highp sampler3D;precision highp sampler2D;','precision highp float;precision highp int;precision highp sampler3D;precision highp sampler2D;in vec3 position;in vec3 normal;in vec2 uv;uniform mat4 projectionMatrix,viewMatrix,modelMatrix;');
// 화면 전체 패스
const fsS=new T.Scene,fsM=new T.Mesh(new T.PlaneGeometry(2,2));fsM.frustumCulled=false;fsS.add(fsM);const fsC=new T.Camera;
const pass=(m,rt,clear=false)=>{fsM.material=m;R.setRenderTarget(rt);if(clear)R.clear();R.render(fsS,fsC)};
const fm=(fs,un={},o={})=>mat(VH+S.FSQ,fs,un,{depthTest:false,depthWrite:false,...o});
const RT=(w,h,o={})=>new T.WebGLRenderTarget(w,h,{type:T.HalfFloatType,format:T.RGBAFormat,minFilter:T.LinearFilter,magFilter:T.LinearFilter,depthBuffer:false,...o});
// ---- 바다: 세 겹의 FFT 파도 ----
const N=256,Ls=[223,41,8.3],G=9.81;let sd=20260;const rnd=()=>{sd=(sd*16807)%2147483647;return sd/2147483647},gs=()=>Math.sqrt(-2*Math.log(rnd()+1e-9))*Math.cos(6.2832*rnd());
const kb=[0,.62,3.1,1e9],wd=[-.87,.49];
const casc=Ls.map((L,c)=>{const S0=(kx,kz)=>{const k=Math.hypot(kx,kz);if(k<1e-6||k<kb[c]||k>=kb[c+1])return 0;const U0=6.4,Lw=U0*U0/G,d=(kx*wd[0]+kz*wd[1])/k;const dir=.18+.82*d*d*(d>0?1:.25);return Math.exp(-1/(k*Lw)**2)/k**4*dir*Math.exp(-k*k*.00007)};
 const h=new Float32Array(N*N*2),d=new Float32Array(N*N*4),dk=2*Math.PI/L;for(let j=0;j<N;j++)for(let i=0;i<N;i++){const n=i<N/2?i:i-N,m=j<N/2?j:j-N,a=Math.sqrt(S0(n*dk,m*dk)/2)*dk*(c==2?.098:.052),o=(j*N+i)*2;h[o]=a*gs();h[o+1]=a*gs();if(i===N/2||j===N/2)h[o]=h[o+1]=0}
 for(let j=0;j<N;j++)for(let i=0;i<N;i++){const o=j*N+i,m=((N-j)%N)*N+(N-i)%N;d[o*4]=h[o*2];d[o*4+1]=h[o*2+1];d[o*4+2]=h[m*2];d[o*4+3]=-h[m*2+1]}
 const t=new T.DataTexture(d,N,N,T.RGBAFormat,T.FloatType);t.needsUpdate=true;const mk=()=>new T.WebGLRenderTarget(N,N,{count:2,type:T.FloatType,minFilter:T.NearestFilter,magFilter:T.NearestFilter,depthBuffer:false});
 const out=new T.WebGLRenderTarget(N,N,{count:2,type:T.HalfFloatType,minFilter:T.LinearMipmapLinearFilter,magFilter:T.LinearFilter,generateMipmaps:true,wrapS:T.RepeatWrapping,wrapT:T.RepeatWrapping,anisotropy:16,depthBuffer:false});out.textures.forEach(x=>{x.wrapS=x.wrapT=T.RepeatWrapping;x.anisotropy=16;x.generateMipmaps=true;x.minFilter=T.LinearMipmapLinearFilter});
 u('uD'+c,out.textures[0]);u('uS'+c,out.textures[1]);return{L,t,out}});
const pp=[0,1].map(()=>new T.WebGLRenderTarget(N,N,{count:2,type:T.FloatType,minFilter:T.NearestFilter,magFilter:T.NearestFilter,depthBuffer:false}));
const mE=fm(S.FFT.evolve,{uH0:{value:null},uL:{value:1}}),mF=fm(S.FFT.pass,{uA:{value:null},uB:{value:null},uS:{value:2},uV:{value:0}}),mO=fm(S.FFT.fin,{uA:{value:null},uB:{value:null},uC:{value:1.15}});
function ocean(){for(const c of casc){mE.uniforms.uH0.value=c.t;mE.uniforms.uL.value=c.L;pass(mE,pp[0]);let a=0;for(let v=0;v<2;v++)for(let s=2;s<=N;s*=2){mF.uniforms.uA.value=pp[a].textures[0];mF.uniforms.uB.value=pp[a].textures[1];mF.uniforms.uS.value=s;mF.uniforms.uV.value=v;pass(mF,pp[1-a]);a=1-a}mO.uniforms.uA.value=pp[a].textures[0];mO.uniforms.uB.value=pp[a].textures[1];pass(mO,c.out)}}
// ---- 렌더 표적 ----
const depth=(w,h)=>{const d=new T.DepthTexture(w,h,T.FloatType);d.minFilter=d.magFilter=T.NearestFilter;return d};
const rtS=new T.WebGLRenderTarget(2048,2048,{depthTexture:depth(2048,2048),minFilter:T.NearestFilter,magFilter:T.NearestFilter});
const rtR=RT(W/2,H/2,{depthBuffer:true,generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter}),rtM=RT(W,H,{depthBuffer:true,depthTexture:depth(W,H)}),rtF=RT(W,H),rtA=RT(W,H,{type:T.FloatType}),rtI=RT(2048,2048);
const bl=[];for(let i=1;i<=7;i++){const w=Math.max(4,W>>i),h=Math.max(4,Math.round(H/2**i));bl.push([RT(w,h),RT(w,h)])}
u('uShadow',rtS.depthTexture);u('uRefl',rtR.texture);u('uInter',rtI.texture);
// ---- 장면 ----
const scene=new T.Scene,water=new T.Scene,drops=new T.Scene,inter=new T.Scene;scene.matrixWorldAutoUpdate=true;
function flagTex(ch,bg,fg,bd){const c=document.createElement('canvas');c.width=768;c.height=600;const x=c.getContext('2d');x.fillStyle=bd;x.fillRect(0,0,768,600);x.fillStyle=bg;x.beginPath();x.moveTo(0,46);for(let i=0;i<=14;i++)x.lineTo(i*50,i%2?46:70);x.lineTo(700,46);for(let i=0;i<=10;i++)x.lineTo(i%2?722:696,46+i*50.8);for(let i=14;i>=0;i--)x.lineTo(i*50,i%2?554:530);x.fill();x.font='900 390px "AppleMyungjo","Nanum Myeongjo",serif';x.textAlign='center';x.textBaseline='middle';x.lineWidth=ch==='龜'?7:15;x.strokeStyle=x.fillStyle=fg;x.lineJoin='round';x.strokeText(ch,365,308);x.fillText(ch,365,308)
 for(let i=0;i<2600;i++){x.fillStyle=`rgba(${rnd()<.5?'20,12,8':'200,180,150'},${rnd()*.07})`;x.fillRect(rnd()*768,rnd()*600,rnd()*60,1.5)}const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.flipY=true;t.anisotropy=8;return t}
const shipG=buildShip(),panG=buildShip(1),panH=buildShip(2),oarG=buildOar(),fl=[buildFlag(2.5,1.9),buildFlag(3.9,3.0)],dHi=await loadDragon('dragon.bin');
const tRed=flagTex('令','#7d1510','#150807','#17120f'),tBlu=flagTex('令','#1d2c3d','#05070a','#0d0f12'),tWht=flagTex('令','#8d8778','#14100c','#2a1512'),tYel=flagTex('龜','#b98a2c','#160b06','#5e0f0b');
// 사천으로 가는 길(1592년 음력 5월 29일). 전라좌수영 23척과 원균의 3척이 노량에서 만났다. 거북선 한 척을 가운데 두고
// 판옥선 스물다섯 척이 저마다의 간격과 방향으로 간다(배치는 연출): [앞뒤, 뱃머리 각도, 좌우]
const FL=[[0,0,0],[106,-0.08,42],[469,0.02,110],[264,0.10,-91],[407,0.12,150],[241,0.09,-21],[380,0.00,19],[497,0.03,-184],[331,-0.02,-45],[409,-0.10,-74],[232,-0.04,117],[365,0.08,109],[34,0.02,45],[16,-0.03,-47],[385,-0.08,332],[221,-0.01,256],[457,-0.05,5],[214,0.00,172],[340,0.04,200],[41,-0.18,95],[84,-0.01,-30],[491,-0.12,-109],[186,-0.07,-101],[308,-0.10,31],[146,0.09,-4],[219,0.05,40]];
const FB=[[0,0,0],[16,0,38],[18,0,-38],[-24,0,42],[-26,0,-40]];
const h11=p=>{p=p*.1031%1;p*=p+33.33;p*=p+p;return p%1};const oars=[],si_=i=>i?.95+.10*h11(i*2.9+.4):1;
const ships=FL.map((f,si)=>{const g=new T.Group,un={uVar:{value:new T.Vector2(si?h11(si*7.7+.3):.45,si?h11(si*3.1+1.9):0)},uHero:{value:si?0:1},uFlag:{value:0},uFx:{value:si*7.3},uFlagT:{value:tRed}};const m=mat(vh(S.SHIP.vs),S.SHIP.fs,un,{side:T.DoubleSide}),md=mat('#define DRAGON\n'+vh(S.SHIP.vs),S.SHIP.fs,un,{side:T.DoubleSide});md.vertexShader=md.vertexShader;
 const add=(ge,ma,p=g)=>{const k=new T.Mesh(ge,ma);k.frustumCulled=false;p.add(k);return k};add(si?(si%3==1?panH:panG):shipG,m);if(!si){const d=add(dHi,md);d.scale.setScalar(1.18);d.position.set(15.0,5.55,0);d.rotation.z=.03}
 POLES.forEach((p,i)=>{if(si&&(si+i)%4==0&&i<2)return;const y=add(fl[i===2?1:0],mat(vh(S.SHIP.vs),S.SHIP.fs,{...un,uFlag:{value:1},uFx:{value:si*7.3+i*2.1},uFlagT:{value:i===2&&!si?tYel:si&&i===2&&si%4==2?tBlu:si&&si%5==3?tWht:tRed}},{side:T.DoubleSide}));y.position.set(p[0],p[1]-(i===2?1.5:.2),p[2]);y.userData.flag=1});
 for(let i=0;i<16;i++){const o=add(oarG,m);o.matrixAutoUpdate=false;oars.push([o,i,si?(h11(si*5.3+.7)-.5)*1.1:0])}
 g.matrixAutoUpdate=false;scene.add(g);return g});
const isl=new T.Group,mI=mat(vh(S.SHIP.vs),S.SHIP.fs,{uVar:{value:new T.Vector2(.5,0)},uHero:{value:0},uFlag:{value:0},uFx:{value:0},uFlagT:{value:tRed}},{side:T.DoubleSide});
[[900,-330,210,95],[1250,240,300,150],[640,520,170,80],[1700,-90,360,170],[2300,-760,560,260],[2500,620,600,300],[200,-820,260,120],[-250,-1050,330,170],[760,-1000,330,190],[-600,-900,280,120],[420,-560,120,55]].forEach((p,i)=>{const m=new T.Mesh(islandGeo(i+1.3,p[2],p[3]),mI);m.position.set(p[0],0,p[1]);m.frustumCulled=false;isl.add(m)});scene.add(isl);
// 남해의 흩어진 섬. 마지막 장면에서만 보인다
const str=new T.Group;[[430,-400,105,44],[820,390,150,72],[700,-560,150,66],[1180,-300,150,74],[330,520,110,46],[1450,330,170,96],[1250,-640,230,120],[1900,-60,200,70]].forEach((p,i)=>{const m=new T.Mesh(islandGeo(i*1.7+4.1,p[2],p[3]),mI);m.position.set(p[0],0,p[1]);m.frustumCulled=false;str.add(m)});scene.add(str);
const oc=(()=>{const g=new T.PlaneGeometry(1,1,760,620);const m=new T.Mesh(g,mat(vh(S.OCEAN.vs),S.OCEAN.fs,{},{side:T.DoubleSide}));m.frustumCulled=false;return m})();
const sk=new T.Mesh(new T.PlaneGeometry(2,2),mat(VH+S.SKY.vs,S.SKY.fs,{},{depthWrite:false,depthFunc:T.LessEqualDepth}));sk.frustumCulled=false;sk.renderOrder=9;water.add(oc,sk);
const inst=(n,m,sc)=>{const g=new T.InstancedBufferGeometry,p=new T.PlaneGeometry(2,2);g.setIndex(p.index);g.attributes.position=p.attributes.position;g.attributes.normal=p.attributes.normal;g.attributes.uv=p.attributes.uv;g.instanceCount=n;const k=new T.Mesh(g,m);k.frustumCulled=false;sc.add(k);return k};
const ND=1900;const dr=inst(16*ND,mat(vh(S.DROPS.vs),S.DROPS.fs,{uSpray:{value:0}}),drops),sp=inst(14000,mat(vh(S.DROPS.vs),S.DROPS.fs,{uSpray:{value:1}}),drops);
const ms=inst(1500,mat(vh(S.MIST.vs),S.MIST.fs,{},{transparent:true,depthWrite:false,blending:T.CustomBlending,blendSrc:T.SrcAlphaFactor,blendDst:T.OneMinusSrcAlphaFactor}),drops);ms.renderOrder=5;
const addB={blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneFactor,depthTest:false,depthWrite:false,transparent:true};const ringV=vh(S.RING.vs).replace('void main',S.DROP+'\nvoid main').replace('void drop(float id,out vec3 p0,out vec3 v0,out float te,out float rad,out float oar);','');
const r0=inst(16*12,mat(ringV,S.RING.fs,{uMode:{value:0}},addB),inter),r1=inst(16*ND,mat(ringV,S.RING.fs,{uMode:{value:1}},addB),inter);
const depM=mat(VH+'void main(){gl_Position=projectionMatrix*viewMatrix*modelMatrix*vec4(position,1.);}','precision highp float;out vec4 o;void main(){o=vec4(1);}',{}, {side:T.DoubleSide});
const mA=fm(S.POST.acc,{uC:{value:rtF.texture},uW:{value:1}},{blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneFactor,transparent:true}),mFog=fm(S.FOG.fs,{uC:{value:rtM.texture},uZ:{value:rtM.depthTexture}}),mD=fm(S.POST.down,{uC:{value:null}}),mU=fm(S.POST.up,{uC:{value:null},uB:{value:null}}),mZ=fm(S.POST.final,{uC:{value:rtA.texture},uB:{value:bl[0][1].texture},uFade:{value:1},uFr:{value:0},uExpo:{value:1}});
const cam=new T.PerspectiveCamera(40,16/9,.12,7000),rc=new T.PerspectiveCamera,sc=new T.OrthographicCamera(-30,30,30,-30,1,200);cam.matrixAutoUpdate=false;cam.matrixWorldAutoUpdate=false;rc.matrixAutoUpdate=false;rc.matrixWorldAutoUpdate=false;
const v3=(a)=>new T.Vector3(...a),M=new T.Matrix4,Mi=new T.Matrix4().makeScale(1,-1,1);
function oarMat(o,i,t){const off=(h11(i*3.7+1.3)-.5)*.085,p=((t/3.2+off)%1+1)%1,st=(a,b,x)=>{x=Math.min(1,Math.max(0,(x-a)/(b-a)));return x*x*(3-2*x)},lift=st(.40,.67,p)*(1-st(.84,1,p)),s=i<8?1:-1,qq=p<.45?p/.45:1+(p-.45)/.55,f=.44*Math.cos(Math.PI*qq),se=(-.55+1.35*lift-1.95)/6.7,ce=Math.sqrt(1-se*se);
 const z=new T.Vector3(ce*Math.sin(f),se,s*ce*Math.cos(f)),x=new T.Vector3(0,1,0).cross(z).normalize(),y=z.clone().cross(x);const ro=mix(1.25,.25,lift)*s*1;const c=Math.cos(ro),n=Math.sin(ro),X=x.clone().multiplyScalar(c).addScaledVector(y,n),Y=y.clone().multiplyScalar(c).addScaledVector(x,-n);o.matrix.makeBasis(X,Y,z).setPosition(-9+(i%8)*2.3,1.95,s*4.65)}
const mix=(a,b,t)=>a+(b-a)*t;const hal=(i,b)=>{let f=1,r=0;while(i>0){f/=b;r+=f*(i%b);i=Math.floor(i/b)}return r};
function sub(t,s,Sn,fr){const F=film(t);t=F.ts;const b=bob(t);U.uT.value=t;U.uDawn.value=F.dawn;U.uSigma.value=F.sig;U.uFogH.value=F.fh;U.uShipX.value=F.X;U.uSea.value=F.sea??1;U.uSun.value.set(...F.sun);U.uBob.value.set(...b,0);U.uSeed.value=(fr*7+s)%64+s*.37;U.uLamp.value=F.lamp;U.uSmoke.value=F.smoke;U.uIR.value.set(F.ir[0],F.ir[1],F.ir[2],F.ir[2]);
 ships.forEach((g,i)=>{const on=i===0||F.fleet&&(i<5||t>=41.6);g.visible=!!on;const f=t<41.6&&i<5?FB[i]:FL[i],bb=i?bob(t+i*5.7):b;const far=t>=41.6&&i,x=F.X+f[0]+(far?1.5*Math.sin(t*.21+i*2.3)+(h11(i*4.3+.6)-.5)*.9*(t-47):0),z=f[2]+(far?1.6*Math.sin(t*.13+i*1.7):0);g.matrix.makeRotationFromEuler(new T.Euler(bb[2],far?f[1]+.035*Math.sin(t*(.45+.25*h11(i*1.3+.2))+i*2.1):0,bb[1],'YXZ')).scale(new T.Vector3().setScalar(si_(i))).setPosition(x,bb[0],z);U.uShips.value[i].set(x,0,z,on?1:0)});for(const[o,i,q]of oars)if(o.parent.visible)oarMat(o,i,t+q);isl.visible=!!F.islands;isl.position.x=F.X*.985;str.visible=t>=41.6;str.position.x=179;U.uGlow.value=t>=41.6?1+.35*Math.max(0,Math.min(1,(t-46)/6)):0;isl.scale.y=t>=41.6?.5:1;
 U.uMouth.value.set(16.75,6.15,0).applyMatrix4(ships[0].matrix);
 // 카메라: 렌즈 위 한 점을 골라 아웃포커스와 안티에일리어싱을 함께 얻는다
 cam.fov=F.fov;cam.updateProjectionMatrix();M.lookAt(v3(F.p),v3(F.l),new T.Vector3(Math.sin(F.roll)*.0,1,0));M.multiply(new T.Matrix4().makeRotationZ(F.roll));const e=M.elements,rt=[e[0],e[1],e[2]],up=[e[4],e[5],e[6]];const an=6.2832*hal(s+1+fr%5*0,2),rr=Math.sqrt(hal(s+1,3))*F.ap*(Sn>1?1:0),ex=Math.cos(an)*rr,ey=Math.sin(an)*rr;const P=F.p.map((v,k)=>v+rt[k]*ex+up[k]*ey);
 cam.matrixWorld.copy(M).setPosition(...P);cam.matrixWorldInverse.copy(cam.matrixWorld).invert();const pe=cam.projectionMatrix.elements;pe[8]+=-pe[0]*ex/F.f*1+(hal(s+1,5)-.5)*2/W;pe[9]+=-pe[5]*ey/F.f*1+(hal(s+1,7)-.5)*2/H;cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert();
 pe;U.uCam.value.set(...P);U.uCamW.value.copy(cam.matrixWorld);U.uVP.value.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse);U.uIVP.value.copy(U.uVP.value).invert();U.uPx.value=2*Math.tan(F.fov*Math.PI/360)/H;
 const fw=v3(F.l).sub(v3(F.p)).normalize(),pit=Math.asin(fw.y);U.uGrid.value.set(Math.atan2(fw.z,fw.x),Math.min(Math.PI,Math.atan(Math.tan(F.fov*Math.PI/360)*16/9)*(1.12+1.6*Math.max(0,-pit))+.30),Math.max(.7,P[1]*.75),0);
 ocean();
 // 그림자
 const c=new T.Vector3(F.X,3.5,0),sr=F.fleet?48:27;sc.left=-sr;sc.right=sr;sc.top=sr*.7;sc.bottom=-sr*.7;sc.position.copy(c).addScaledVector(U.uSun.value,90);sc.lookAt(c);sc.updateProjectionMatrix();sc.updateMatrixWorld();U.uShM.value.multiplyMatrices(sc.projectionMatrix,sc.matrixWorldInverse);
 const iv=isl.visible,sv=str.visible;isl.visible=str.visible=false;scene.overrideMaterial=depM;ships.forEach(g=>g.children.forEach(k=>{if(k.userData.flag)k.visible=false}));R.setRenderTarget(rtS);R.clear();R.render(scene,sc);scene.overrideMaterial=null;ships.forEach(g=>g.children.forEach(k=>k.visible=true));isl.visible=iv;str.visible=sv;
 R.setClearColor(0,0);R.setRenderTarget(rtI);R.clear();R.render(inter,cam);
 // 물에 비친 배
 rc.projectionMatrix.copy(cam.projectionMatrix);rc.projectionMatrixInverse.copy(cam.projectionMatrixInverse);rc.matrixWorldInverse.multiplyMatrices(cam.matrixWorldInverse,Mi);rc.matrixWorld.copy(rc.matrixWorldInverse).invert();U.uCam.value.y*=-1;U.uRefPass.value=1;R.setRenderTarget(rtR);R.clear();R.render(scene,rc);U.uRefPass.value=0;U.uCam.value.y*=-1;
 R.setRenderTarget(rtM);R.clear();R.render(scene,cam);R.render(water,cam);dr.visible=t<36.8||t>=41.6;if(F.X>-62)R.render(drops,cam);
 pass(mFog,rtF);mA.uniforms.uW.value=1/Sn;pass(mA,rtA,s===0);return F}
function frame(t,Sn=1,shut=t>=19.2&&t<25.6?1/170:t>=36.8&&t<41.6?1/130:1/48){const fr=Math.round(t*24);const c0=CUTS.filter(c=>c<=t+1e-6).pop(),c1=CUTS.find(c=>c>t+1e-6)??DUR+1;/* 표본이 컷을 넘지 않게 */for(let s=0;s<Sn;s++)sub(Math.min(c1-1e-4,Math.max(c0,t+(Sn>1?(s+.5)/Sn-.5:0)*shut)),s,Sn,fr);const F0=film(t);let src=rtA.texture;for(const[a]of bl){mD.uniforms.uC.value=src;pass(mD,a);src=a.texture}for(let i=bl.length-2;i>=0;i--){mU.uniforms.uC.value=bl[i][0].texture;mU.uniforms.uB.value=i===bl.length-2?bl[i+1][0].texture:bl[i+1][1].texture;pass(mU,bl[i][1])}
 mZ.uniforms.uFade.value=F0.fade;mZ.uniforms.uFr.value=fr%997;mZ.uniforms.uExpo.value=F0.ex;pass(mZ,null);R.info.reset()}
window.MV={DUR,frame,shot:async(t,Sn,ql=.97)=>{frame(t,Sn);const b=await new Promise(r=>R.domElement.toBlob(r,'image/jpeg',ql));return new Promise(r=>{const f=new FileReader;f.onload=()=>r(f.result.split(',')[1]);f.readAsDataURL(b)})}};
// ---- 재생 ----
if(!q.has('cap')){const au=document.getElementById('a'),hint=document.getElementById('h');let pt=+q.get('t')||0;const go=()=>{if(au.paused){au.currentTime=pt;au.play();hint.style.opacity=0}else{au.pause();pt=au.currentTime;hint.style.opacity=1}};addEventListener('pointerdown',go);addEventListener('keydown',e=>{if(e.code==='Space'){e.preventDefault();go()}const d={ArrowRight:1,ArrowLeft:-1}[e.key];if(d){pt=Math.max(0,Math.min(DUR,(au.paused?pt:au.currentTime)+d*(e.shiftKey?5:1)));au.currentTime=pt;if(au.paused)frame(pt,8)}});
 frame(pt||16.4,4);let last=0;const lp=()=>{if(!au.paused){const n=au.currentTime;if(n!==last)frame(Math.min(n,DUR),1);last=n}requestAnimationFrame(lp)};lp()}
