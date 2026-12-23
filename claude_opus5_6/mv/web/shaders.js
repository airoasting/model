// 모든 셰이더. 조명과 해무 색은 COMMON 한 곳에서 계산해 하늘, 바다, 배, 해무가 같은 빛을 쓴다.
export const COMMON=/*glsl*/`
precision highp float;precision highp int;precision highp sampler3D;precision highp sampler2D;
uniform float uGlow,uT,uDawn,uSigma,uFogH,uShipX,uSea;uniform vec3 uCam,uSun,uWind;uniform sampler3D uN3;uniform vec4 uBob;
#define PI 3.14159265
float sat(float x){return clamp(x,0.,1.);}
float h11(float p){p=fract(p*.1031);p*=p+33.33;p*=p+p;return fract(p);}
float h12(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
vec3 h31(float p){vec3 q=fract(vec3(p)*vec3(.1031,.1030,.0973));q+=dot(q,q.yzx+33.33);return fract((q.xxy+q.yzz)*q.zyx);}
vec4 n3(vec3 p){return texture(uN3,p);}
vec3 sunCol(){return mix(vec3(.55,.72,1.),vec3(1.,.60,.28),smoothstep(0.,.55,uDawn))*mix(.55,7.5,uDawn*uDawn);}
vec3 fogAmb(){return mix(vec3(.060,.083,.109),vec3(.148,.172,.215),smoothstep(0.,1.,uDawn));}
float hg(float m,float g){return (1.-g*g)/(4.*PI*pow(1.+g*g-2.*g*m,1.5));}
// 해가 뜨기 전에는 빛무리가 뭉치지 않고 넓게 번진다
float phase(float m){float k=smoothstep(.35,.9,uDawn);return .72*hg(m,mix(.47,.62,k))+mix(.022,.22,k)*hg(m,mix(.84,.90,k))+.06;}
// 수평선 아래의 해가 비치는 옅은 붉은 기운. 끝까지 이 이상 밝아지지 않는다
vec3 fogSun(vec3 d){float m=dot(d,uSun);return sunCol()*phase(m)*.42+vec3(.062,.021,.006)*exp(-abs(d.y)*5.5)*pow(sat(m),7.)*smoothstep(.06,.22,uDawn)*(1.+1.1*uGlow);}
vec3 sky(vec3 d){float y=max(d.y,0.);vec3 z=mix(vec3(.025,.038,.060),vec3(.140,.167,.210),uDawn);vec3 a=fogAmb();z=mix(z,a*.92,.25*uDawn/.24);
 vec3 c=mix(a,z,1.-exp(-y*3.2));float m=dot(d,uSun);
 vec2 q=d.xz/(y+.12);float cl=n3(vec3(q*.11+uT*.0006,.3)).r*.6+n3(vec3(q*.31+uT*.001,.7)).r*.4;cl=smoothstep(.46,.72,cl)*smoothstep(.02,.22,y);
 c=mix(c,a*1.25+sunCol()*(.05+.16*pow(sat(m),4.)),cl*.6);
 c+=fogSun(d)*exp(-y*1.6);c+=sunCol()*9.*smoothstep(.99955,.9998,m)*smoothstep(.4,1.,uDawn);return c;}
// 배의 흔들림(자바스크립트의 bob과 같은 식): x=heave y=pitch z=roll
float noff(float i){return (h11(i*3.7+1.3)-.5)*.085;}
const float OT=3.2,OL=6.7,OY=1.95,OZ=4.65;const float NO=16.;
vec3 oarPivot(float i){float s=i<8.?1.:-1.;float k=mod(i,8.);return vec3(-9.+k*2.3,OY,s*OZ);}
float oarLift(float p){return smoothstep(.40,.67,p)*(1.-smoothstep(.84,1.,p));}
vec3 oarPoint(float i,float p,float back){vec3 P=oarPivot(i);float s=sign(P.z);float q=p<.45?p/.45:1.+(p-.45)/.55;float f=.44*cos(PI*q);float y=mix(-.55,.80,oarLift(p));
 float se=(y-OY)/OL,ce=sqrt(1.-se*se);float L=OL-back;return P+vec3(ce*sin(f),se,s*ce*cos(f))*L;}
float shipY(vec3 q){return q.y+uBob.x+q.x*uBob.y-q.z*uBob.z;}
`;
export const FSQ=`out vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}`;
export const FFT={
evolve:`precision highp float;uniform sampler2D uH0;uniform float uT,uL;layout(location=0) out vec4 o0;layout(location=1) out vec4 o1;
vec2 cm(vec2 a,vec2 b){return vec2(a.x*b.x-a.y*b.y,a.x*b.y+a.y*b.x);}vec2 I(vec2 a){return vec2(-a.y,a.x);}
void main(){ivec2 ip=ivec2(gl_FragCoord.xy);vec2 n=vec2(ip);n-=step(128.,n)*256.;vec2 k=n*6.2831853/uL;float K=length(k);vec4 h=texelFetch(uH0,ip,0);
 float w=sqrt(9.81*K*(1.+K*K*7.4e-5))*uT;vec2 e=vec2(cos(w),sin(w));vec2 H=cm(h.xy,e)+cm(h.zw,vec2(e.x,-e.y));if(K<1e-5){o0=o1=vec4(0);return;}
 vec2 d=k/K;vec2 Dx=I(H)*d.x,Dz=I(H)*d.y,hx=I(H)*k.x,hz=I(H)*k.y;vec2 Dxx=-H*d.x*k.x,Dzz=-H*d.y*k.y,Dxz=-H*d.x*k.y;
 o0=vec4(H+I(Dx),Dz+I(hx));o1=vec4(hz+I(Dxx),Dzz+I(Dxz));}`,
pass:`precision highp float;uniform sampler2D uA,uB;uniform int uS,uV;layout(location=0) out vec4 o0;layout(location=1) out vec4 o1;
vec4 c2(vec4 a,vec2 t){return vec4(a.x*t.x-a.y*t.y,a.x*t.y+a.y*t.x,a.z*t.x-a.w*t.y,a.z*t.y+a.w*t.x);}
void main(){ivec2 ip=ivec2(gl_FragCoord.xy);int i=uV==0?ip.x:ip.y;int hs=uS/2;int e=(i/uS)*hs+(i%hs);ivec2 a=uV==0?ivec2(e,ip.y):ivec2(ip.x,e),b=a+(uV==0?ivec2(128,0):ivec2(0,128));
 float g=6.2831853*float(i)/float(uS);vec2 t=vec2(cos(g),sin(g));o0=texelFetch(uA,a,0)+c2(texelFetch(uA,b,0),t);o1=texelFetch(uB,a,0)+c2(texelFetch(uB,b,0),t);}`,
fin:`precision highp float;uniform sampler2D uA,uB;uniform float uC;layout(location=0) out vec4 o0;layout(location=1) out vec4 o1;
void main(){ivec2 p=ivec2(gl_FragCoord.xy);vec4 a=texelFetch(uA,p,0),b=texelFetch(uB,p,0);float J=(1.+uC*b.y)*(1.+uC*b.z)-uC*uC*b.w*b.w;o0=vec4(uC*a.y,a.x,uC*a.z,J);o1=vec4(a.w/(1.+uC*b.y),b.x/(1.+uC*b.z),0.,1.);}`};
export const OCEANF=/*glsl*/`
uniform sampler2D uD0,uD1,uD2,uS0,uS1,uS2,uInter;uniform vec3 uLs;uniform vec4 uIR;
vec3 disp(vec2 p,float lod0,float lod1,float lod2){vec3 d=textureLod(uD0,p/uLs.x,lod0).xyz;d+=textureLod(uD1,p/uLs.y,lod1).xyz;d+=textureLod(uD2,p/uLs.z,lod2).xyz;return d*uSea;}
float swell(vec2 p){return disp(p,1.,3.,6.).y;}
`;
export const OCEAN={vs:COMMON+OCEANF+/*glsl*/`
uniform vec4 uGrid;out vec3 vW;out vec2 vP;out float vWake;
float hullW(float x){float a=abs(x)/11.8;return a>1.?0.:3.45*(1.-.42*pow(a,3.2));}
void main(){float a=uGrid.x+(uv.x-.5)*2.*uGrid.y;float r=uGrid.z*(exp(uv.y*log(5200./uGrid.z+1.))-1.);vec2 p=uCam.xz+r*vec2(cos(a),sin(a));
 float sp=max(r*uGrid.y*2./760.,.004);vec3 L=log2(max(vec3(sp*256.)/uLs,vec3(1.)));float fade=exp(-r/900.);vec3 d=disp(p,L.x,L.y,L.z)*fade;
 vec2 q=vec2(p.x-uShipX,p.y);float w=hullW(q.x);float e=abs(q.y)-w;float b=0.;
 float nose=smoothstep(3.0,1.5,abs(q.y));b+=.62*nose*exp(-pow((q.x-12.75)/.62,2.))-.16*nose*exp(-pow((q.x-14.4)/.9,2.));
 if(q.x<13.5&&q.x>-60.){float s=12.4-q.x;float cr=max(s,0.)*.30;b+=.66*exp(-max(s,0.)/9.)*exp(-pow((e-cr*.8-.15)/(.42+.05*max(s,0.)),2.))*smoothstep(13.5,11.8,q.x);
  b-=.12*exp(-pow((e-cr*.8-1.3-.05*s)/(.7+.05*max(s,0.)),2.))*exp(-max(s,0.)/9.);}
 vWake=b;d.y+=b;vec2 iu=(p-uIR.xy)/uIR.zw+.5;if(all(greaterThan(iu,vec2(0)))&&all(lessThan(iu,vec2(1))))d.y+=textureLod(uInter,iu,0.).r;
 vP=p;vW=vec3(p.x+d.x,d.y,p.y+d.z);gl_Position=projectionMatrix*viewMatrix*vec4(vW,1.);}`,
fs:COMMON+OCEANF+/*glsl*/`
uniform sampler2D uRefl,uShadow;uniform mat4 uVP,uShM;uniform vec4 uShips[26];in vec3 vW;in vec2 vP;in float vWake;out vec4 o;
float hullW(float x){float a=abs(x)/11.8;return a>1.?0.:3.45*(1.-.42*pow(a,3.2));}
void main(){vec3 V=uCam-vW;float D=length(V);V/=D;
 vec2 g=(texture(uS0,vP/uLs.x).xy+texture(uS1,vP/uLs.y).xy+texture(uS2,vP/uLs.z).xy)*uSea;
 float J=(texture(uD0,vP/uLs.x).w+texture(uD1,vP/uLs.y).w+texture(uD2,vP/uLs.z).w-2.);
 // 멀어지면 잔물결을 거칠기로 바꾼다
 float foam=smoothstep(.42,-.1,J-.06)*.55*uSea;
 // 노와 물방울이 만든 파문
 vec2 iu=(vP-uIR.xy)/uIR.zw+.5;float ifo=0.;
 if(all(greaterThan(iu,vec2(.002)))&&all(lessThan(iu,vec2(.998)))){vec2 tx=1./vec2(textureSize(uInter,0));vec4 c=texture(uInter,iu);float hx=texture(uInter,iu+vec2(tx.x,0)).r-texture(uInter,iu-vec2(tx.x,0)).r,hz=texture(uInter,iu+vec2(0,tx.y)).r-texture(uInter,iu-vec2(0,tx.y)).r;g+=clamp(vec2(hx,hz)/(2.*tx*uIR.zw),-1.2,1.2);ifo=c.g;}
 float turb=0.,touch=0.;vec2 fp=vP;float wk=0.;
 for(int i=0;i<26;i++){vec4 S=uShips[i];if(S.w<.5)continue;vec2 q=vP-S.xz;if(q.x>16.||q.x<-150.||abs(q.y)>62.)continue;float w=hullW(q.x),e=abs(q.y)-w,s=max(12.4-q.x,0.);
  float cr=s*.24;
  float br=n3(vec3(vP*.16,uT*.05+.1)).r*.7+n3(vec3(vP*.55,uT*.08)).g*.5;wk+=exp(-pow((e-cr-.1)/(.36+.05*s),2.))*exp(-s/11.)*smoothstep(13.6,12.2,q.x)*(.75+.75*br);         // 뱃머리 물마루
  wk+=smoothstep(3.1,1.3,abs(q.y))*exp(-pow((q.x-12.65)/.60,2.))*(.75+.6*br);
  if(q.x>-12.){wk+=exp(-max(e,0.)/(.24+.6*br))*(.42+.72*br)*smoothstep(13.,11.,q.x)+exp(-max(e,0.)/1.5)*smoothstep(.42,.66,br)*.62*smoothstep(12.,8.,q.x);touch=max(touch,exp(-max(e,0.)/1.5)*smoothstep(12.6,10.5,q.x));}
  if(q.x<-10.){float b=-10.-q.x;float wd=2.5+b*.15;float ho=smoothstep(.30+b*.004,.72,br+.18*exp(-b/9.));wk+=pow(smoothstep(wd*1.25,0.,abs(q.y)+(br-.5)*3.4),1.5)*(exp(-b/14.)*.52+exp(-b/80.)*.86)*mix(.8,ho,sat(b/4.));wk+=exp(-pow((abs(q.y)-2.8-b*.30)/(.6+b*.035),2.))*exp(-b/65.)*.85*br;}
  float al=s-e*2.4;float kv=sin(al*1.35)*exp(-pow((e-s*.30)/(1.+s*.14),2.))*exp(-s/44.)*.27;g+=vec2(-kv,sign(q.y)*-kv*1.6);turb+=exp(-max(e,0.)/1.6)*step(-12.,q.x)*.8+smoothstep(4.+max(-10.-q.x,0.)*.05,0.,abs(q.y))*step(q.x,-10.)*exp((q.x+10.)/40.);}
 vec3 nb=n3(vec3(vP*.33,uT*.10)).xyz-.5,nc=n3(vec3(vP*1.13,uT*.17+.4)).xyz-.5;g+=(nb.xy*.9+nc.xy*.7)*sat(turb)*.75;
 // 바람결: 물 위에 거친 곳과 매끈한 곳
 float gust=smoothstep(.35,.65,n3(vec3(vP*.012+uT*.004,.2)).r);g*=mix(.72,1.12,gust);
 vec3 N=normalize(vec3(-g.x,1.,-g.y));float nv=dot(N,V);if(nv<.02){N=normalize(N+V*(.02-nv)*1.2);nv=.02;}
 float F=.02+.98*pow(1.-nv,5.);float calm=1.-smoothstep(.35,.9,uDawn);float rough=.055+.10*sat(D/160.)+.13*sat(D/700.)+.075*calm;
 vec3 R=reflect(-V,N);R.y=abs(R.y);vec3 re=sky(normalize(R+vec3(0,.04+.10*sat(D/200.),0)));
 vec3 Q=vW+R*5.5;Q.y=-Q.y+2.*vW.y*.0;vec4 c=uVP*vec4(Q,1.);vec2 ru=c.xy/c.w*.5+.5;vec4 rf=textureLod(uRefl,ru,1.2+sat(D/60.)*1.2);float in1=step(0.,ru.x)*step(ru.x,1.)*step(0.,ru.y)*step(ru.y,1.);re=mix(re,rf.rgb,sat(rf.a)*in1);float occ=sat(rf.a)*in1;
 vec3 sc=sunCol();re=min(re,vec3(2.2));vec4 sq=uShM*vec4(vW+vec3(0,.05,0),1.);vec3 s3=sq.xyz/sq.w*.5+.5;float sv=all(greaterThan(s3,vec3(0)))&&all(lessThan(s3,vec3(1)))?step(s3.z-.001,textureLod(uShadow,s3.xy,0.).r):1.;
 vec3 amb=fogAmb();vec3 body=mix(vec3(.010,.032,.040),vec3(.012,.046,.050),uDawn)*(amb*5.+sc*.05);
 float cre=sat(vW.y*.9+.25);body+=vec3(.02,.12,.10)*(sc*.10*pow(sat(dot(-V,uSun)*.5+.5),3.)+amb*.55)*cre*(.35+.65*sat(1.-nv));
 vec3 H=normalize(V+uSun);float a2=rough*rough;a2*=a2;float nh=sat(dot(N,H));float dd=nh*nh*(a2-1.)+1.;float spec=min(a2/(PI*dd*dd),160.)*(.02+.98*pow(1.-sat(dot(V,H)),5.))*.25/max(nv,.12);
 vec3 col=mix(body,re,F)+sc*spec*(1.-occ)*sv*sat(N.y)*smoothstep(0.,.3,uDawn+.1)*.8*mix(1.,.058,calm);
 // 선체 바로 옆 물은 하늘을 덜 받아 어둡다. 물빛은 납빛에 가깝다
 col*=1.-.52*touch;col=mix(vec3(dot(col,vec3(.25,.6,.15))),col,.74);
 // 거품: 물 위에 붙은 채 배가 지나간다
 float ft=n3(vec3(vP*.21,uT*.03)).r*.55+n3(vec3(vP*.83,uT*.06)).r*.45;float cel=n3(vec3(vP*.62,uT*.05+.5)).g*.6+n3(vec3(vP*2.3,uT*.08)).g*.45;
 float fm=sat(foam+wk+ifo*.75);vec2 fw=vP+nb.xy*.25;float lace=1.-(n3(vec3(fw*.55,uT*.05)).g*.42+n3(vec3(fw*1.7,uT*.07+.3)).g*.34+n3(vec3(fw*5.1,uT*.1+.6)).g*.24);float fc=smoothstep(1.-fm*.80,1.10-fm*.62,lace*.86+ft*.38);
 vec3 fcol=(vec3(dot(amb,vec3(.25,.5,.25)))*vec3(1.0,1.,1.04)*2.0+sc*(.030+.16*sat(dot(N,uSun)+.05))*mix(.4,1.,sv))*vec3(.98,1.,.98)*(.30+1.5*lace*lace);col=mix(col,fcol,sat(fc)*.80*sat(fm*1.7));
 o=vec4(col,1.);}`};
export const RING={vs:COMMON+OCEANF+/*glsl*/`
uniform float uND;uniform float uMode;uniform vec2 uKeep;out vec2 vQ;out float vA,vR,vK,vF;
void drop(float id,out vec3 p0,out vec3 v0,out float te,out float rad,out float oar);
void main(){float id=float(gl_InstanceID);vec2 q=position.xy;vQ=q;vec2 c;float age,R;vF=0.;vK=uMode;
 if(uMode<.5){ // 노가 물에서 빠지고 들어갈 때 남기는 소용돌이와 큰 파문
  float i=mod(id,NO),m=floor(id/NO);float bk=floor(m/6.),sub=mod(m,6.);float ev=sub<.5?.0:sub<4.5?.08+.09*(sub-1.):.46;float ph=uT/OT+noff(i);float k=floor(ph-ev)-bk;float te=(k+ev-noff(i))*OT;age=uT-te;
  vec3 w=oarPoint(i,ev,sub<4.5?.7:.4);c=vec2(w.x+uShipX-3.*(uT-te),w.z);R=.55+age*(sub>4.?1.25:.62);vA=exp(-age*.62)*smoothstep(0.,.12,age)*(sub<.5?1.:sub>4.?.9:.55);vF=sub>.5&&sub<4.5?1.:.7;}
 else{vec3 p,v;float te,rad,oar;drop(id,p,v,te,rad,oar);float w=swell(p.xz);float th=(v.y+sqrt(max(v.y*v.y+19.62*(p.y-w),0.)))/9.81;age=uT-te-th;c=p.xz+v.xz*th;R=.03+age*.50+rad*3.;vA=age<0.||age>1.4?0.:1.9*exp(-age*2.8)*sat(rad*95.)*(1.-age/1.4);if(h11(id)<.45)vA=0.;}
 vR=R;R*=1.25;if(vA<=0.)R=0.;gl_Position=vec4(((c+q*R)-uIR.xy)/uIR.zw*2.,0.,1.);}`,
fs:`precision highp float;in vec2 vQ;in float vA,vR,vK,vF;out vec4 o;
void main(){float r=length(vQ)*1.25*vR;if(length(vQ)>1.)discard;float x=vR-r;
 if(vK<.5){float w=.16+.05*vR;float h=sin(x/w*3.0)*exp(-pow((x-.12)/(w*2.2),2.))*.055;float f=exp(-pow((r)/(vR*.62),2.))*vF;h+=-.05*exp(-r*r/(.12))*vF;o=vec4(h*vA,f*vA*.62,0,0);}
 else{float w=.022+.03*vR;float h=sin(x/w*2.6)*exp(-pow(x/(w*2.4),2.))*.0075;o=vec4(h*vA,0,0,0);}}`};
export const DROP=/*glsl*/`
// 물방울 하나는 번호만으로 결정된다. 언제, 어느 노의 어디에서, 어떤 속도로 떨어졌는지가 모두 시각 t의 함수다.
// 노깃에서 가장 낮은 뒷모서리. 물은 여기로 모여 떨어진다
vec3 oarLip(float p){float ro=mix(1.25,.25,oarLift(p));return vec3(-cos(ro),-sin(ro),0.)*.185;}
void drop(float id,out vec3 p0,out vec3 v0,out float te,out float rad,out float oar){
 oar=mod(id,NO);float j=floor(id/NO);vec3 a=h31(id*1.37+.5),b=h31(id*2.11+7.7);float kd=j/uND;float off=noff(oar);float ph=uT/OT+off;
 if(kd<.60){ // 노깃 아랫변에서 줄지어 떨어지는 방울
  float pr=.545+.44*pow(a.x,1.6);float k=floor(ph-pr);te=(k+pr-off)*OT;vec3 c=h31(id*1.37+k*17.3);float s=c.x*c.x*c.x*1.9;s=mix(s,(floor(s*9.)+.5)/9.,.55);
  p0=oarPoint(oar,pr,s);vec3 p1=oarPoint(oar,pr+.004,s);v0=(p1-p0)/(.004*OT)*.92;v0.y*=v0.y>0.?.45:1.;v0.x+=3.;v0+=(c-.5)*vec3(.12,.12,.12);p0+=oarLip(pr)*(s<1.7?1.:.6);p0.y-=.012;rad=mix(.0028,.0150,pow(b.x,5.))*(1.+.35*(1.-a.x));}
 else if(kd<.84){ // 노가 물을 떠나는 순간 딸려 올라온 물막
  float pr=.478+.095*a.x*a.x;float k=floor(ph-pr);te=(k+pr-off)*OT;vec3 c=h31(id*1.37+k*17.3);float s=c.x*c.x*1.8;p0=oarPoint(oar,pr,s);vec3 p1=oarPoint(oar,pr+.004,s);v0=(p1-p0)/(.004*OT)*(.30+.55*c.y);v0.x+=3.-1.8*b.y;v0+=(b-.5)*vec3(.9,.7,.9);v0.y=v0.y*.55+c.z*.3;p0+=oarLip(pr)*mix(1.,.2,c.z*c.z*c.z);p0.y-=.02;rad=p0.y<.03?0.:mix(.0015,.0080,pow(b.z,4.));}
 else{ // 노가 물에 꽂힐 때의 물보라
  float pr=.945+.05*a.x;float k=floor(ph-pr);te=(k+pr-off)*OT;vec3 c=h31(id*1.37+k*17.3);p0=oarPoint(oar,pr,c.x*1.3);p0.y=.03;float an=c.y*6.283;float sp=.35+1.0*b.x;v0=vec3(cos(an)*sp+1.2,1.0+2.3*b.y*c.z,sin(an)*sp);rad=mix(.0028,.0095,b.z*b.z);}
 p0.y=shipY(p0);p0.x+=uShipX-3.*(uT-te);}
// 뱃머리 물보라
void spray(float id,out vec3 p0,out vec3 v0,out float te,out float rad){vec3 a=h31(id*1.71+3.),b=h31(id*2.93+1.);float T=1.7;float k=floor(uT/T-a.x);te=(k+a.x)*T;vec3 c=h31(id*.77+k*13.1);float sd=c.x<.5?-1.:1.;float pw=.65+1.15*pow(.5+.5*sin(te*1.55+.6),2.);
 float s=c.y*c.y*5.;p0=vec3(12.0-s+uShipX-3.*(uT-te),.1+uBob.x*.3,sd*(2.25+s*.28+b.x*.15));if(c.z<.35){p0.x=12.2+uShipX-3.*(uT-te);p0.z=(b.y-.5)*4.2;}
 v0=vec3(3.1+b.z*1.5-s*.4,(1.1+3.1*b.y*b.y)*pw*exp(-s*.22),sd*(.8+2.3*b.x*(.6+.4*pw)));rad=mix(.0022,.019,pow(a.y,6.));}
`;
export const DROPS={vs:COMMON+OCEANF+/*glsl*/`
uniform float uND,uSpray,uPx,uExp;out vec2 vQ;out vec3 vW;flat out float vCov;out vec3 vVd;
`+DROP+/*glsl*/`
void main(){float id=float(gl_InstanceID);vec3 p,v;float te,rad,oar=0.;if(uSpray>.5)spray(id,p,v,te,rad);else drop(id,p,v,te,rad,oar);
 float a=uT-te;vec3 w=p+v*a;w.y-=4.905*a*a;vec3 vel=v;vel.y-=9.81*a;float hw=swell(w.xz);
 vec4 vp=viewMatrix*vec4(w,1.);float z=-vp.z;bool dead=rad<=0.||a<0.||(w.y<hw-.01&&a>.02)||z<.12;
 vec3 vv=(viewMatrix*vec4(vel-vec3(0),0.)).xyz;float px=z*uPx; // 한 화소의 크기(m)
 float r=max(rad,px*.62);vCov=min(1.,rad*rad/(r*r)*1.5)*smoothstep(1.1,2.2,z);if(z<1.1)dead=true;vec2 d=length(vv.xy)>1e-3?normalize(vv.xy):vec2(0,1);
 float st=1.+min(length(vv.xy)*.035,.4)+smoothstep(.26,0.,a)*3.2*(1.-uSpray);vec2 q=position.xy;vQ=q;vec2 e=d*q.y*r*st+vec2(d.y,-d.x)*q.x*r/sqrt(st);vp.xy+=e;vW=w;gl_Position=projectionMatrix*vp;if(dead)gl_Position=vec4(2,2,2,1);}`,
fs:COMMON+/*glsl*/`
uniform mat4 uCamW;in vec2 vQ;in vec3 vW;flat in float vCov;out vec4 o;uniform float uSeed;
void main(){float r2=dot(vQ,vQ);if(r2>1.)discard;if(h12(gl_FragCoord.xy+uSeed)>vCov)discard;
 vec3 n=vec3(vQ,sqrt(1.-r2));vec3 N=normalize((uCamW*vec4(n,0.)).xyz),V=normalize(uCam-vW),L=uSun;
 float F=.03+.97*pow(1.-n.z,4.);vec3 R=reflect(-V,N);vec3 rc=min(sky(vec3(R.x,abs(R.y),R.z)),vec3(1.6))*(R.y>0.?1.:.35);
 // 방울은 뒤집힌 렌즈다: 하늘은 아랫배에, 물은 위쪽에 맺힌다
 vec3 T=normalize(-V-N*1.15);float up=smoothstep(-.12,.45,T.y);vec3 tc=mix(fogAmb()*.16,min(sky(vec3(T.x,abs(T.y),T.z)),vec3(2.)),up);
 vec3 H=normalize(V+L);float sp=pow(sat(dot(N,H)),260.)*7.+pow(sat(dot(T,L)),46.)*2.6;
 float rim=smoothstep(.55,1.,r2);float a=clamp(.13+.55*up*(1.-r2*.6)+F*.42+sp+rim*.12,0.,1.)*exp(-r2*1.5)*1.25;if(h12(gl_FragCoord.yx*1.37+uSeed*3.1+11.)>a)discard;
 o=vec4(mix(tc*(1.-.75*rim),rc,F)+sunCol()*sp*.55,1.);}`};
// 뱃머리의 물안개: 부드러운 덩이가 솟았다가 바람에 풀린다
export const MIST={vs:COMMON+OCEANF+`out vec2 vQ;out vec3 vW;flat out float vA,vId;uniform float uND;`+DROP+`
void main(){float id=float(gl_InstanceID);vec3 p,v;float te,rad;spray(id*1.93+.7,p,v,te,rad);vec3 a=h31(id*2.7+4.);float g=uT-te;float dr=(1.-exp(-g*2.2))/2.2;vec3 w=p+v*vec3(.75,.62,.75)*dr;w.y-=.8*g*g;w+=uWind*g*.8;float pw=.35+.65*pow(.5+.5*sin(te*1.55+.6),2.);
 float r=(.10+.22*a.x)+g*(.35+.4*a.y);vA=.038*pw*smoothstep(0.,.10,g)*pow(sat(1.-g/1.65),1.6);vec4 vp=viewMatrix*vec4(w,1.);vQ=position.xy;vId=id;vW=w;vA*=smoothstep(.8,3.,-vp.z);vp.xy+=position.xy*r;gl_Position=projectionMatrix*vp;if(vA<=0.||w.y<swell(w.xz)-.35)gl_Position=vec4(2,2,2,1);}`,
fs:COMMON+`in vec2 vQ;in vec3 vW;flat in float vA,vId;out vec4 o;void main(){float r2=dot(vQ,vQ);if(r2>1.)discard;float n=n3(vec3(vQ*.13+vId*.37,uT*.05+vId*.11)).r*.6+n3(vec3(vQ*.41+vId*.71,.3)).r*.5;vec3 d=normalize(vW-uCam);vec3 c=fogAmb()*1.75+fogSun(d)*1.2;o=vec4(c,vA*pow(1.-r2,1.6)*smoothstep(.30,.72,n)*1.9);}`};
export const SHIP={vs:COMMON+/*glsl*/`
#ifdef DRAGON
in vec2 a2;
#else
in vec4 aA;in vec3 aL,aH;
#endif
uniform float uFlag,uFx;out vec3 vW,vN,vS,vL,vH;out vec4 vA;
void main(){vec3 p=position,n=normal;
#ifdef DRAGON
 float m=floor(a2.y+.01);vA=vec4(m==0.?4.:m==1.?8.:m==2.?5.:m==3.?6.:7.,.3,a2.x,m==0.?fract(a2.y)*2.:0.);vL=p;vH=vec3(9.);
#else
 vA=aA;vL=aL;vH=aH;
 if(uFlag>.5){float s=aL.x;float tt=uT+uFx;float am=s*.16;p.z+=am*sin(s*3.1-tt*5.2+p.y*.7)+am*.45*sin(s*6.7-tt*8.3+p.y*1.9);p.y-=s*s*.045+.03*s*sin(tt*2.-s*2.);p.x+=s*.06*sin(tt*3.1+p.y);
  float dz=am*(3.1*cos(s*3.1-tt*5.2+p.y*.7)+.45*6.7*cos(s*6.7-tt*8.3+p.y*1.9))+.16*sin(s*3.1-tt*5.2);n=normalize(vec3(dz,.0,1.));}
#endif
 vec4 w=modelMatrix*vec4(p,1.);vW=w.xyz;vS=p;vN=normalize(mat3(modelMatrix)*n);gl_Position=projectionMatrix*viewMatrix*w;}`,
fs:COMMON+/*glsl*/`
uniform sampler2D uShadow,uFlagT;uniform mat4 uShM;uniform float uRefPass,uFlag,uHero,uLamp;uniform vec2 uVar;uniform vec3 uMouth;
in vec3 vW,vN,vS,vL,vH;in vec4 vA;out vec4 o;
float shadow(vec3 p){vec4 c=uShM*vec4(p,1.);vec3 q=c.xyz/c.w*.5+.5;if(any(lessThan(q,vec3(0)))||any(greaterThan(q,vec3(1))))return 1.;float s=0.;for(int i=0;i<4;i++){vec2 of=vec2(float(i&1)-.5,float(i>>1)-.5)*1.4/2048.;s+=step(q.z-.0012,texture(uShadow,q.xy+of).r);}return s*.25;}
vec3 bump(vec3 N,vec3 p,float h,float k){vec3 dx=dFdx(p),dy=dFdy(p);float hx=dFdx(h),hy=dFdy(h);vec3 r1=cross(dy,N),r2=cross(N,dx);float det=dot(dx,r1);vec3 g=sign(det)*(hx*r1+hy*r2)*k/max(abs(det),1e-9);float l=length(g);g*=min(1.,.8/max(l,1e-6));return normalize(N-g);}
vec2 hexC(vec2 p,out float e){const float S=.9;vec2 r=vec2(S,S*1.7320508);vec2 a=mod(p,r)-r*.5,b=mod(p-r*.5,r)-r*.5;vec2 g=dot(a,a)<dot(b,b)?a:b;vec2 q=abs(g);e=S*.5-max(q.x,dot(q,vec2(.5,.8660254)));return p-g;}
float sheer(float x){return .62*pow(abs(x)/12.,2.3);}
// 판벽 안쪽의 등불. 옆줄은 x를 따라, 앞뒤 줄은 z를 따라 띄엄띄엄 걸려 있다
vec3 lampIn(vec3 p,vec3 n){vec3 c=vec3(0);float sg=p.z<0.?-1.:1.,ex=p.x<0.?-1.:1.;for(int i=0;i<4;i++){bool e=i>1;float st=e?2.4:2.9,q=(e?p.z:p.x)/st-.5,k=floor(q)+float(i&1),id=k*7.3+sg*(e?0.:31.)+ex*(e?57.:0.)+uVar.y*91.;float u=(k+.5+(h11(id)-.5)*.5)*st;vec3 L=e?vec3(ex*10.45-.3,0,u):vec3(u,0,sg*4.05);L.y=3.72+sheer(L.x);vec3 d=L-p;float d2=dot(d,d),fl=.85+.15*sin(uT*7.3+id)*sin(uT*4.1+id*1.7);c+=vec3(1.,.33,.075)*fl*mix(.10,1.,pow(h11(id+3.),1.4))*(.22+.78*sat(dot(n,d)/sqrt(d2)))/(.16+d2*1.25);}return c*uLamp;}
void main(){if(uRefPass>.5&&vW.y<-.05)discard;
 vec3 V=normalize(uCam-vW);float D=length(uCam-vW);vec3 N=normalize(vN);int m=int(vA.x+.5);if(m!=4&&dot(N,V)<0.&&(m==12||m==1&&false))N=-N;
 vec3 Ng=N;vec3 alb=vec3(.1);float ro=.6,F0=.04,ao=vA.z,met=0.;vec3 em=vec3(0);float seed=vA.y;float hgt=0.,bk=1.;vec3 tl=vec3(0);
 vec3 g=vL;vec4 w1=n3(vec3(g.x*.05,g.y*.9,g.z*.9)+seed*7.3),w2=n3(vec3(g.x*.22,g.y*3.7,g.z*3.7)+seed*3.1),w3=n3(vS*.21+.3),w4=n3(vS*1.3);
 float lod=sat(1.-D/70.);
 float yr=vS.y-sheer(vS.x);bool band=m==1&&yr>2.25&&yr<4.35&&abs(vS.x)<12.4,room=(m==1||m==15||m==16)&&yr>2.15&&yr<4.0&&abs(vS.z)<4.80&&vS.x<11.25&&vS.x>-11.85,wall=band&&!room;
 if(m==0||m==1||m==13){ // 나무
  float gr=w1.r*.55+w2.r*.45;float ln=abs(fract(gr*5.+g.y*3.)-.5)*2.;vec3 a=mix(vec3(.060,.038,.024),vec3(.185,.122,.074),gr*.75+ln*.25);a*=.62+.76*h11(seed*91.7);a=mix(a,vec3(.125,.120,.108)*(.6+gr*.8),smoothstep(.48,.72,w3.r)*.55);
  if(m==13)a=mix(a,vec3(.20,.135,.08)*(.5+gr),.5);
  vec3 ed=vH-abs(vL);float e=min(ed.y,ed.z>1.?9.:max(ed.z,ed.y));e=min(e,ed.x);float gap=smoothstep(0.,.022,ed.y);if(wall||room){float wv=n3(vec3(g.x*.9,seed*5.,g.y*2.)).r;gap=mix(1.,smoothstep(-.004,.006+.030*wv*wv,ed.y),.55+.45*wv);}a*=mix(.32,1.,gap);
  alb=a;float near=sat(1.-D/16.);hgt=((gr*.012+ln*.006)*near+gap*.010*sat(1.-D/40.))*(m==13?.05:1.);ro=mix(.66,.50,near)-.12*w3.g;alb*=mix(vec3(.78,.80,.84),vec3(1.28,1.16,1.02),uVar.x);
  float wl=smoothstep(1.7,.3,vW.y+(w3.r-.5)*1.3+(w4.g-.5)*.5);alb*=mix(1.,.42,wl);ro=mix(ro,.16,wl);if(m==0)alb=mix(alb,vec3(.05,.065,.03)*(.5+w2.g),wl*.45*smoothstep(.4,.6,w4.r));
  if(wall){ // 바닷바람을 맞은 판벽: 가는 결, 갈라진 틈, 처마에서 흘러내린 빗물 자국, 소금기
   float al=vS.x+vS.z*1.3,nr=sat(1.-D/60.);float fb=n3(vec3(g.x*.42,g.y*9.,g.z*9.)+seed*5.7).r,f2=n3(vec3(g.x*1.3,g.y*23.,g.z*23.)+seed*2.3).b;
   float ck=smoothstep(.60,.74,n3(vec3(g.x*.30,g.y*6.5,g.z*6.5)+seed*11.).a)*smoothstep(.35,.6,w2.b);
   float dr=n3(vec3(al*1.15,yr*.10,.37)).r*.6+n3(vec3(al*3.9,yr*.16,.71)).b*.4;float run=smoothstep(.46,.66,dr)*smoothstep(2.3,4.,yr);
   float blo=n3(vec3(al*.33,yr*.5,.13)).r;
   alb*=mix(1.,(.45+1.1*fb)*(.72+.56*f2),.35+.65*nr);alb*=mix(1.42,.46,run);alb=mix(alb,vec3(dot(alb,vec3(.35,.45,.2)))*vec3(1.05,1.03,1.),.45);
   alb=mix(alb,vec3(.135,.136,.132)*(.5+fb),.42*smoothstep(.50,.66,blo)*smoothstep(3.4,2.4,yr));alb*=mix(1.,.22,ck*nr);
   hgt+=(fb*.011+f2*.003-ck*.012)*nr;ro=mix(.74,.34,run*.8+.2*smoothstep(.55,.7,w4.r));
   ao*=mix(.30,1.,smoothstep(4.20,3.45,yr))*mix(.62,1.,smoothstep(2.35,2.75,yr));
   // 쇠못 머리와 녹물
   if(D<40.&&ed.z<9.){vec2 nq=vec2(mod(vL.x+.31,.62)-.31,abs(vL.y)-vH.y*.55);float nd=length(nq);float hd=smoothstep(.017,.010,nd)*step(.06,vH.y);alb=mix(alb,vec3(.022,.018,.016),hd);alb=mix(alb,vec3(.060,.030,.016),.4*smoothstep(.020,0.,abs(nq.y))*smoothstep(.20,0.,abs(nq.x))*(1.-hd)*step(.06,vH.y));}}
  else if(m!=13&&!room){float nr=sat(1.-D/60.);float fb=n3(vec3(g.x*.30,g.y*8.,g.z*8.)+seed*5.7).r,f2=n3(vec3(g.x*.9,g.y*21.,g.z*21.)+seed*2.3).b,al=abs(Ng.x)>.55?vS.z:vS.x;
   float st=smoothstep(.44,.74,n3(vec3(al*.9,vS.y*.12,.53)).r*.6+n3(vec3(al*3.1,vS.y*.2,.17)).b*.4);
   alb*=mix(1.,(.50+1.0*fb)*(.74+.52*f2),.75*nr);if(m==0)alb*=mix(1.15,.74,st);hgt+=(fb*.009+f2*.002)*nr*(m==0?1.:.6);}
  if(m==13){float wet=smoothstep(3.6,5.2,vL.x);ro=mix(ro,.62,wet);alb*=mix(1.,.38,wet);ao*=mix(1.,.45,wet);}
 }else if(m==2||m==3){ // 철갑과 쇠못
  float e=0.;float id=0.;if(m==2){vec2 c=hexC(vL.xy,e);id=h12(floor(c*7.)+3.);float r=smoothstep(0.,.05,e);hgt=r*.045+.012*sat((e)*2.2)+w4.r*.010;vec2 dv=vL.xy-c;float bolt=0.;for(int i=0;i<6;i++){float an=float(i)*1.0472+.5236;bolt+=smoothstep(.030,.018,length(dv-.345*vec2(cos(an),sin(an))));}hgt+=bolt*.022*lod*(D>12.?smoothstep(.25,.75,dot(Ng,V))*.6:1.);ao*=mix(.35,1.,r);}
  float ru=smoothstep(.45,.70,w3.r*.6+w2.g*.25+id*.22);alb=mix(vec3(.060,.064,.070),vec3(.155,.070,.032),ru*.62)*(.75+.5*id);if(m==3)alb=mix(vec3(.10,.105,.11),vec3(.11,.055,.03),.35*w3.r);met=.75*(1.-ru*.7);F0=.35;if(m==2){tl=(h31(id*91.7+3.)-.5)*.13;}if(m==3)F0=.16;ro=mix(.30,.62,ru)+.10*w4.g;
 }else if(m==4||m==8||m==7){ // 용머리: 두드려 만든 검은 쇠. 골은 그을음, 모서리는 닳아 번득인다
  vec4 q1=n3(vS*1.1),q2=n3(vS*3.7),q3=n3(vS*9.);float gr=n3(vec3(vS.x*.35,vS.y*2.6,vS.z*2.6)).r;
  float edge=smoothstep(.70,1.02,ao+(q2.r-.5)*.30);float ru=smoothstep(.56,.74,q1.r*.55+q2.g*.45)*smoothstep(1.,.45,ao);
  alb=mix(vec3(.0045,.0044,.0044),vec3(.046,.045,.044),edge*(.6+.4*q2.b));alb*=.75+.5*q1.g;alb=mix(alb,vec3(.030,.020,.015),ru*.30);
  met=1.-ru*.45;F0=.30;ro=mix(.34,.17,edge)+.16*(q2.g-.5)*(1.-edge*.5)+ru*.12;ao=mix(.22,1.,smoothstep(.12,.85,ao));
  hgt=(q2.r*.0055+q3.g*.0006)*lod+gr*(m==8?.009:.0015)-smoothstep(.55,.35,n3(vS*1.1).g)*.0014*lod;if(m==4)alb=mix(alb,vec3(.020,.010,.007),vA.w*.7);
 }else if(m==5){alb=mix(vec3(.02),vec3(.15,.155,.165),smoothstep(.35,.85,ao)*(.7+.3*w4.r));met=1.;F0=.45;ro=.20+.10*w4.g; // 이빨과 뿔: 벼린 쇠
 }else if(m==6){vec3 q=vec3(vS.x-.80,vS.y-1.215,abs(vS.z)-.475)/.185;vec3 ax=normalize(vec3(.62,-.02,.78));float d=dot(normalize(q),ax);vec3 tv=normalize(cross(ax,vec3(0,1,0)));float pu=smoothstep(.13,.09,length(vec2(dot(q,tv)*.8,dot(q,cross(ax,tv))*.33)))*step(0.,d);float ir=smoothstep(.2,.9,d);alb=mix(vec3(.07,.018,.005),vec3(.25,.080,.006),ir);alb=mix(alb,vec3(.004),pu);ro=.07;F0=.03;float lid=smoothstep(.55,-.25,normalize(q).y);alb*=mix(.25,1.,lid);em=vec3(1.,.22,.012)*pow(ir,3.)*(1.-pu)*(.35+.65*n3(q*2.1).g)*.115*uLamp*mix(.15,1.,lid);
 }else if(m==7){alb=vec3(.15,.016,.011)*(.6+.6*w4.r);ro=.22;
 }else if(m==16){float ru=smoothstep(.42,.66,n3(vS*1.9).r*.6+w4.g*.4);alb=mix(vec3(.030,.030,.031),vec3(.075,.040,.022),ru*.7)*(.6+.8*n3(vS*5.).r);met=.8*(1.-ru*.8);F0=.22;ro=mix(.42,.72,ru);hgt=n3(vS*4.).r*.004*lod;if(!room){ao*=.62;ro=max(ro,.6);alb=mix(alb,vec3(.075,.058,.046)*(.5+w4.r),.55);met*=.5;} // 무쇠 총통과 띠쇠
 }else if(m==9){alb=vec3(.11,.085,.045);met=.8;F0=.4;ro=.38;
 }else if(m==10){alb=vec3(.16,.12,.075)*(.6+.8*step(.5,fract(vL.x*9.+vL.y*3.)));ro=.8;
 }else if(m==11){float fl=.8+.2*sin(uT*7.3+seed*40.)*sin(uT*4.1+seed*17.);alb=vec3(.01);vec2 q=vec2(vH.x>vH.z?vL.x/vH.x:vL.z/vH.z,vL.y/vH.y);float on=step(.38+.25*uVar.y,h11(seed*57.+uVar.y*31.));vec2 c=q-vec2((h11(seed*33.)-.5)*.9,-.38);float bx=smoothstep(1.,.62,abs(q.x))*smoothstep(1.,.70,abs(q.y));em=vec3(1.,.30,.055)*fl*uLamp*(.018+.40*exp(-dot(c,c)*2.6)+2.7*exp(-dot(c*vec2(1.5,.9),c*vec2(1.5,.9))*11.))*mix(.10,1.,on)*mix(.25,1.,bx);
 }else if(m==12){vec4 t=texture(uFlagT,vec2(fract(1.+vL.x/vH.x*.999),vL.y/vH.y+.5));alb=t.rgb*.8;ro=.85;em=t.rgb*sunCol()*.10*pow(sat(dot(-V,uSun)*.5+.5),3.);
 }else if(m==15){alb=vec3(.012,.009,.007);ro=.9;
 }else{ // 섬
  float t=w3.r;alb=mix(vec3(.018,.030,.020),vec3(.05,.052,.035),t)*.8;ro=1.;}
 if(m==2&&dot(Ng,V)<0.){alb=vec3(.022,.016,.012);met=0.;F0=.02;ro=.9;hgt=0.;ao=.5;N=-N;}
 if(hgt!=0.)N=bump(N,vW,hgt,(m==4||m==8||m==7)?1.5:1.);N=normalize(N+tl);
 {vec3 a_=dFdx(N),b_=dFdy(N);ro=sqrt(ro*ro+min(.20,.55*(dot(a_,a_)+dot(b_,b_))));}
 // 선체 위치에서 계산한 가림
 if(!room&&(m==0||m==1||m==13||m==9)){float un=smoothstep(2.4,1.7,vS.y)*smoothstep(.9,1.9,vS.y);if(m!=13)ao*=mix(1.,.38,un*step(vA.x,.5));ao*=mix(.55,1.,sat(vW.y*.4+.45));}
 float sh=shadow(vW+Ng*.03);vec3 sc=sunCol();float nl=sat(dot(N,uSun));vec3 amb=mix(fogAmb()*.40,mix(fogAmb(),sky(vec3(0,1,0)),.4)*1.25,N.y*.5+.5)+fogSun(N)*.55;
 float tr=exp(-uSigma*9.);vec3 c=alb*(1.-met)*(amb*ao*1.7+sc*nl*sh*.36*mix(.5,1.,tr));
 vec3 Ns=N;if(m==2)Ns=normalize(mix(N,normalize(Ng+tl),.72));else if(m==4)Ns=normalize(mix(N,Ng,.38));vec3 R=reflect(-V,Ns);float ry=R.y;R.y=max(R.y,-.1);vec3 H=normalize(V+uSun);float nv=clamp(dot(N,V),.001,1.),a=ro*ro,a2=a*a,nh=sat(dot(N,H)),dd=nh*nh*(a2-1.)+1.;vec3 f0=mix(vec3(F0),alb*3.+.15,met);bool irn=m==4||m==7||m==8;if(irn)f0*=.72;
 vec3 Fr=f0+(1.-f0)*pow(1.-sat(dot(V,H)),5.);float vis=.25/(mix(a*.5,1.,nl)*mix(a*.5,1.,nv)+.001);c+=sc*Fr*min(a2/(PI*dd*dd)*vis,24.)*nl*sh*.42;
 vec3 Fe=f0+(max(vec3(1.-ro),f0)-f0)*pow(1.-nv,5.);if(irn)Fe=f0+(vec3(.50)-f0)*pow(1.-nv,5.);vec3 er=min(sky(normalize(R+vec3(0,.15,0)+N*ro*.5)),vec3(1.1));if(irn||m==5){float hz=exp(-pow((R.y-.06)/.115,2.));float az=pow(sat(dot(normalize(R.xz+1e-4),normalize(uSun.xz))*.5+.5),2.2);er=mix(er,vec3(dot(er,vec3(.3,.5,.2)))*vec3(1.03,1.,.97),.72);er=er*(irn?.33:.50)+vec3(.84,.79,.77)*hz*hz*(.24+az*(.35+az))*1.45;
  float rm=pow(1.-nv,5.)*pow(sat(dot(-V,normalize(vec3(uSun.x,.12,uSun.z)))*.5+.55),2.);c+=vec3(.62,.50,.43)*rm*ao*(uT>25.6&&uT<32.?.24:.42)*smoothstep(-.5,.3,N.y+.25);}
 if(m==2||m==3)er=mix(er,vec3(dot(er,vec3(.3,.5,.2)))*vec3(1.02,1.,.98),.55);if(m==2){float hb=exp(-pow((R.y-.16)/.13,2.));er=er*.80+vec3(.60,.57,.56)*hb*.36;}
 c+=er*Fe*ao*mix(1.,.45,ro)*(m==2?smoothstep(-.55,.45,ry):smoothstep(-.35,.15,ry))*(irn&&uT>25.6&&uT<32.?.55:1.);
 if(uHero>.5){vec3 l=uMouth-vW;float d2=dot(l,l);float fl=.85+.15*sin(uT*9.)*sin(uT*5.3);vec3 la=(m==4||m==5||m==7||m==8)?f0*.7:alb;c+=la*vec3(1.,.32,.07)*uLamp*fl*1.15*(.25+.75*sat(dot(N,normalize(l))))/(.22+d2*2.2)*smoothstep(9.,2.,d2);}
 if(room)c*=.10;if(room&&uHero<.5){c+=(alb*(1.-met*.5)+(met>.0?.012:0.))*lampIn(vS,N)*(m==16?1.1:3.3)*mix(.35,1.,vA.z);if(m==16)c+=vec3(1.,.36,.09)*.030*pow(1.-nv,3.)*uLamp;}
 c+=em;
 if(uRefPass>.5){float f=1.-exp(-uSigma*D*.9);vec3 dr=normalize(vW-uCam);c=mix(c,fogAmb()+fogSun(vec3(dr.x,max(dr.y,0.),dr.z)),f);}
 o=vec4(c,1.);}`};
export const SKY={vs:`out vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,1.,1.);}`,fs:COMMON+`uniform mat4 uIVP;in vec2 vUv;out vec4 o;void main(){vec4 p=uIVP*vec4(vUv*2.-1.,1.,1.);vec3 d=normalize(p.xyz/p.w-uCam);o=vec4(sky(d),1.);}`};
export const FOG={vs:FSQ,fs:COMMON+/*glsl*/`
uniform sampler2D uC,uZ,uShadow;uniform mat4 uIVP,uShM;uniform float uSeed,uSteps,uLamp,uSmoke;uniform vec3 uMouth;in vec2 vUv;out vec4 o;
float shadow(vec3 p){vec4 c=uShM*vec4(p,1.);vec3 q=c.xyz/c.w*.5+.5;if(any(lessThan(q,vec3(0)))||any(greaterThan(q,vec3(1))))return 1.;return step(q.z-.001,textureLod(uShadow,q.xy,0.).r);}
float smoke(vec3 p){vec3 q=p-uMouth;if(q.x>2.6||q.x<-26.||abs(q.z)>7.)return 0.;float s=2.3-q.x;float age=s/3.4;float cy=-.25+.10*s+.9*(1.-exp(-age*.5));float r=.16+.17*s*exp(-s*.05);
 vec4 n=n3(vec3(p.x*.16,p.y*.16-uT*.05,p.z*.16)),n2=n3(p*.45-vec3(0,uT*.12,0));float side=1.25*(1.-exp(-s*1.1))+.16*s;vec2 d=vec2(q.y-cy+(n.r-.5)*r*2.4,abs(q.z)-side+(n.b-.5)*r*2.4);float f=exp(-dot(d,d)/(r*r));f*=smoothstep(.46,.74,n2.r*.62+n.g*.5);return f*1.7*exp(-s*.13)*smoothstep(0.,.7,s);}
void main(){vec3 c=texture(uC,vUv).rgb;float z=texture(uZ,vUv).r;vec4 P=uIVP*vec4(vec3(vUv,z)*2.-1.,1.);P/=P.w;vec3 d=P.xyz-uCam;float D=length(d);d/=D;if(z>=.99999)D=6000.;
 float mx=min(D,170.);float j=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715)))+uSeed*.61803399);float tr=1.;vec3 L=vec3(0);vec3 fa=fogAmb(),fs=fogSun(d);float N=uSteps,pt=0.;
 for(float i=0.;i<N;i++){float u=(i+j)/N;float t=mx*u*u;float u2=(i+1.)/N;float nt=mx*u2*u2;float ds=nt-pt;pt=nt;vec3 p=uCam+d*t;float h=max(p.y,0.);
  float n=n3((p-uWind*uT)*vec3(.021,.040,.021)).r*.62+n3((p-uWind*uT*1.6)*vec3(.075,.12,.075)+.3).r*.38;float bank=smoothstep(.36,.66,n);float s=uSigma*exp(-h/uFogH)*(.13+2.05*bank*bank+.35*bank);
  float sm=uSmoke>0.?smoke(p)*uSmoke:0.;float S=s+sm;float a=1.-exp(-S*ds);float sh=t<120.?shadow(p):1.;
  vec3 l=fa*(1.+.12*min(h*.1,1.))+fs*mix(.18,1.,sh);vec3 mq=uMouth-p;float md=dot(mq,mq);l+=vec3(1.,.36,.09)*uLamp*.05/(.10+md*2.2);
  if(sm>0.)l=mix(l,l*1.15+fa*.25,sm/S);L+=tr*a*l;tr*=1.-a;if(tr<.004)break;}
 if(D>170.){float hc=uCam.y+d.y*170.;float dh=max(D-170.,0.);float y0=max(hc,0.);float k=d.y/uFogH/1.6;float od=uSigma*.75*exp(-y0/(uFogH*1.6))*(abs(k)<1e-5?dh:(1.-exp(-k*dh))/k);od+=z<.99999?dh*.00055:0.;float a=1.-exp(-max(od,0.));L+=tr*a*(fa+fs);tr*=1.-a;}
 o=vec4(min(c*tr+L,vec3(60.)),1.);}`};
export const POST={
acc:`precision highp float;uniform sampler2D uC;uniform float uW;in vec2 vUv;out vec4 o;void main(){vec4 c=texture(uC,vUv);if(any(isnan(c))||any(isinf(c)))c=vec4(0);o=c*uW;}`,
down:`precision highp float;uniform sampler2D uC;in vec2 vUv;out vec4 o;void main(){vec2 t=1./vec2(textureSize(uC,0));vec3 s=vec3(0);for(int x=-1;x<=1;x++)for(int y=-1;y<=1;y++){float w=(2.-abs(float(x)))*(2.-abs(float(y)))/16.;s+=min(texture(uC,vUv+vec2(x,y)*t*1.5).rgb,vec3(30.))*w;}o=vec4(s,1.);}`,
up:`precision highp float;uniform sampler2D uC,uB;in vec2 vUv;out vec4 o;void main(){vec2 t=1./vec2(textureSize(uB,0));vec3 s=vec3(0);for(int x=-1;x<=1;x++)for(int y=-1;y<=1;y++){float w=(2.-abs(float(x)))*(2.-abs(float(y)))/16.;s+=texture(uB,vUv+vec2(x,y)*t).rgb*w;}o=vec4(mix(texture(uC,vUv).rgb,s,.62),1.);}`,
final:`precision highp float;uniform sampler2D uC,uB;uniform float uFade,uFr,uExpo,uDawn,uT;in vec2 vUv;out vec4 o;
float h(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
vec3 aces(vec3 x){const mat3 a=mat3(.59719,.076,.0284,.35458,.90834,.13383,.04823,.01566,.83777),b=mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602);x=a*x;x=(x*(x+.0245786)-.000090537)/(x*(.983729*x+.432951)+.238081);return clamp(b*x,0.,1.);}
void main(){vec2 q=vUv-.5;float r=dot(q,q);vec2 ca=q*r*.0035;vec3 c=vec3(texture(uC,vUv+ca).r,texture(uC,vUv).g,texture(uC,vUv-ca).b);vec3 b=texture(uB,vUv).rgb;c=mix(c,b,.13);c*=uExpo;
 c*=1.-r*.85;
 c=aces(c*1.55);float l=dot(c,vec3(.2126,.7152,.0722));c=mix(c,c*mix(vec3(.88,1.,1.10),vec3(1.05,1.,.93),smoothstep(.06,.62,l)),.6);c=mix(vec3(l),c,1.07);
 c=mix(12.92*c,1.055*pow(max(c,vec3(1e-5)),vec3(1./2.4))-.055,step(.0031308,c));float g=h(gl_FragCoord.xy+uFr*vec2(17.3,91.7))+h(gl_FragCoord.xy*1.3+uFr*vec2(51.1,7.7))-1.;c+=g*.020*(1.-.5*l);o=vec4(c*uFade,1.);}`};
