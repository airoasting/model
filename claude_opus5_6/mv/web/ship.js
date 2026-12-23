// 거북선: 판재 하나하나를 세워 만든다. 앞이 +x, 위가 +y, 좌우가 z. 단위는 미터.
import * as T from 'three';
import {SHIP} from './shaders.js';
const {sin,cos,abs,pow,PI,sqrt,min,max}=Math;
class B{constructor(){this.p=[];this.n=[];this.a=[];this.l=[];this.h=[];this.i=[];this.def=true}
 v(p,n,a,l,h){this.p.push(...p);this.n.push(...n);this.a.push(...a);this.l.push(...l);this.h.push(...h);return this.p.length/3-1}
 // 결이 hx 방향인 판재. m은 방향 행렬
 box(c,hs,mat,rot=null,seed=Math.random(),ao=1){const X=new T.Vector3(1,0,0),Y=new T.Vector3(0,1,0),Z=new T.Vector3(0,0,1);if(rot){X.applyEuler(rot);Y.applyEuler(rot);Z.applyEuler(rot)}
  const ax=[X,Y,Z];const seg=hs[0]>2?Math.ceil(hs[0]):1;
  for(let k=0;k<3;k++)for(const s of[-1,1]){const u=(k+1)%3,v=(k+2)%3,su=u===0?seg:1,sv=v===0?seg:1;const id=[];for(let iu=0;iu<=su;iu++)for(let iv=0;iv<=sv;iv++){const l=[0,0,0];l[k]=s*hs[k];l[u]=(iu/su*2-1)*hs[u];l[v]=(iv/sv*2-1)*hs[v];const p=[c[0],c[1],c[2]];for(let q=0;q<3;q++){p[0]+=ax[q].x*l[q];p[1]+=ax[q].y*l[q];p[2]+=ax[q].z*l[q]}
    // 셰이더의 y는 판 너비, z는 두께
    const wide=hs[1]>=hs[2];const L=wide?l:[l[0],l[2],l[1]],HH=wide?[hs[0],hs[1],k===2?9:hs[2]]:[hs[0],hs[2],k===1?9:hs[1]];
    id.push(this.v(p,[ax[k].x*s,ax[k].y*s,ax[k].z*s],[mat,seed,ao,0],L,HH))}
   for(let iu=0;iu<su;iu++)for(let iv=0;iv<sv;iv++){const a=id[iu*(sv+1)+iv],b=id[(iu+1)*(sv+1)+iv],d=id[iu*(sv+1)+iv+1],e=id[(iu+1)*(sv+1)+iv+1];s>0?this.i.push(a,b,e,a,e,d):this.i.push(a,e,b,a,d,e)}}}
 cyl(p0,p1,r0,r1,mat,n=10,seed=Math.random(),cap=true){const a=new T.Vector3(...p0),b=new T.Vector3(...p1),d=b.clone().sub(a),L=d.length();d.normalize();const u=new T.Vector3(abs(d.y)<.9?0:1,abs(d.y)<.9?1:0,0).cross(d).normalize(),w=d.clone().cross(u);const id=[];
  for(let k=0;k<2;k++)for(let i=0;i<=n;i++){const t=i/n*2*PI,N=u.clone().multiplyScalar(cos(t)).addScaledVector(w,sin(t)),P=(k?b:a).clone().addScaledVector(N,k?r1:r0);id.push(this.v(P.toArray(),N.toArray(),[mat,seed,1,0],[k*L,t*r0,0],[99,99,99]))}
  for(let i=0;i<n;i++){const A=id[i],C=id[i+1],D=id[n+1+i],E=id[n+2+i];this.i.push(A,C,E,A,E,D)}
  if(cap){const c=this.v(b.toArray(),d.toArray(),[mat,seed,1,0],[L,0,0],[99,99,99]);const e=[];for(let i=0;i<=n;i++){const j=id[n+1+i]*3;e.push(this.v([this.p[j],this.p[j+1],this.p[j+2]],d.toArray(),[mat,seed,.7,0],[L,.1,0],[99,99,99]))}for(let i=0;i<n;i++)this.i.push(c,e[i],e[i+1])}}
 grid(nu,nv,f){const id=[];for(let i=0;i<=nu;i++)for(let j=0;j<=nv;j++)id.push(this.v(...f(i/nu,j/nv)));for(let i=0;i<nu;i++)for(let j=0;j<nv;j++){const a=id[i*(nv+1)+j],b=id[(i+1)*(nv+1)+j],c=id[(i+1)*(nv+1)+j+1],d=id[i*(nv+1)+j+1];this.i.push(a,b,c,a,c,d)}}
 geo(){const g=new T.BufferGeometry(),f=(n,a,s)=>g.setAttribute(n,new T.Float32BufferAttribute(a,s));f('position',this.p,3);f('normal',this.n,3);f('aA',this.a,4);f('aL',this.l,3);f('aH',this.h,3);g.setIndex(this.i);return g}}
const hj=p=>{p=abs(p)*.1031%1;p*=p+33.33;p*=p+p;return p%1};
let sd=7;const rnd=()=>{sd=(sd*16807)%2147483647;return sd/2147483647};
const sh=x=>.62*pow(abs(x)/12,2.3);                      // 위로 휘는 선(현호)
const fx=u=>1-.34*pow(abs(u),2.6);
const hull=(u,v)=>{v=max(v,0);const x=u>0?u*(11.2+2.3*v):u*(11+2.6*v);const w=(3.0+1.5*pow(v,.8))*fx(u);return[x,-1.2+3.2*v+sh(x)*v*1.0+.5*pow(abs(u),5)*v,w]};
const RX=x=>(x+.3)/12.75;
export const roof=(x,a)=>{const k=RX(x),e=sqrt(max(0,1-pow(abs(k),3.4))),W=5.35*(1-.20*pow(abs(k),4));return[x,4.12+sh(x)*.9+2.75*pow(max(sin(a),0),.92)*(.12+.88*e),W*cos(a)]};
const roofN=(x,a)=>{const h=.01,p=roof(x+h,a),q=roof(x-h,a),r=roof(x,a+h),s=roof(x,a-h);const U=new T.Vector3(p[0]-q[0],p[1]-q[1],p[2]-q[2]),V=new T.Vector3(r[0]-s[0],r[1]-s[1],r[2]-s[2]);const n=V.cross(U).normalize();if(n.y<0)n.negate();return n};
export function buildShip(pan=0){sd=7;const b=new B();
 // 삼판: 아래 판 위에 윗판이 겹치는 한선식 외판
 const K=7;for(const s of[-1,1])for(let k=0;k<K;k++){const v0=k/K,v1=(k+1)/K+.012,out=.05+.045*k*.3;for(let j=0;j<3;j++){const u0=-1+j*2/3+(k%2?.12*(j>0):0),u1=j<2?-1+(j+1)*2/3+(k%2?.12:0):1,se=rnd();
   b.grid(18,1,(i,q)=>{const u=u0+(u1-u0)*i,v=v0+(v1-v0)*q,p=hull(u,v),h=.004,pa=hull(u+h,v),pb=hull(u-h,v),pc=hull(u,v+h),pd=hull(u,max(0,v-h));const o=.02+(1-q)*.055;const n=new T.Vector3(pa[0]-pb[0],pa[1]-pb[1],s*(pa[2]-pb[2])).cross(new T.Vector3(pc[0]-pd[0],pc[1]-pd[1],s*(pc[2]-pd[2]))).normalize();if(n.z*s<0)n.negate();return[[p[0],p[1],s*(p[2]+o)],n.toArray(),[0,se,1,0],[p[0],(q-.5)*.5,0],[99,.25,9]]});
   b.grid(18,1,(i,q)=>{const u=u0+(u1-u0)*i,p=hull(u,v0);return[[p[0],p[1],s*(p[2]+q*.075)],[0,-1,0],[0,se,.3,0],[p[0],0,0],[99,9,9]]})}}
 // 이물비우와 고물: 넓적한 앞뒤 판
 for(const e of[1,-1]){const n=7;for(let i=0;i<n;i++){const se=rnd();b.grid(1,6,(q,v)=>{const p=hull(e,v),z=((i+q)/n*2-1)*(p[2]+.03);return[[p[0]+e*.04,p[1],z],new T.Vector3(e,-.55,0).normalize().toArray(),[0,se,1,0],[p[1],(q-.5)*1.1,0],[99,.55,9]]})}
  for(const v of[.45,.78])b.box([hull(e,v)[0]+e*.1,hull(e,v)[1],0],[hull(e,v)[2]+.12,.11,.09],1,new T.Euler(0,PI/2,0),rnd())}
 for(const e of[1,-1])for(const s of[-1,1])for(let k=0;k<6;k++){const p=hull(e,k/6),q=hull(e,(k+1)/6);b.cyl([p[0],p[1],s*p[2]],[q[0],q[1]+.03,s*q[2]],.13,.13,1,8,.3,k===5)}
 // 멍에(가로 들보)와 갑판
 for(let i=0;i<16;i++){const x=-11.2+i*1.5;b.box([x,2.0+sh(x),0],[5.35,.13,.12],1,new T.Euler(0,PI/2,0),rnd());}
 for(const s of[-1,1]){for(let i=0;i<6;i++){const x=-10.2+i*4;b.box([x,2.22+sh(x),s*5.12],[2.02,.13,.17],1,new T.Euler(0,0,(sh(x+2)-sh(x-2))/4),rnd())}}
 for(let j=0;j<12;j++)for(let i=0;i<6;i++){const x=-10.2+i*4;b.box([x,2.12+sh(x),-4.6+j*.84],[2,.04,.41],1,new T.Euler(0,0,(sh(x+2)-sh(x-2))/4),rnd())}
 // 방패판: 세로 널, 기둥, 포문
 const panel=(cx,cz,ry,i)=>{const R=new T.Euler(0,ry,0),X=new T.Vector3(1,0,0).applyEuler(R),Z=new T.Vector3(0,0,1).applyEuler(R),at=(u,y,o)=>[cx+X.x*u+Z.x*o,y+sh(cx+X.x*u),cz+X.z*u+Z.z*o];const Q=new T.Quaternion().setFromEuler(R).multiply(new T.Quaternion().setFromEuler(new T.Euler(0,0,PI/2)));const V=new T.Euler().setFromQuaternion(Q);
  // 손으로 켠 널이라 두께와 기울기가 저마다 조금씩 다르다
  const j=(k,a)=>(hj(cx*3.1+cz*7.7+k*1.37)-.5)*a,VJ=k=>new T.Euler().setFromQuaternion(new T.Quaternion().setFromEuler(R).multiply(new T.Quaternion().setFromEuler(new T.Euler(j(k,.05),0,PI/2+j(k+9,.016)))));
  for(const u of[-.62,-.30,0,.30,.62]){const c=abs(u)<.4,k=u*10;if(!c)b.box(at(u,3.22,j(k,.035)),[.88,.153,.045],1,VJ(k),rnd());else{b.box(at(u,2.66,j(k,.035)),[.32,.149,.045],1,VJ(k),rnd());b.box(at(u,3.83,j(k+3,.035)),[.27,.149,.045],1,VJ(k+3),rnd())}}
  // 포문 안쪽의 방: 뒷벽과 기둥. 불빛은 셰이더의 lampIn이 방 안의 등불에서 계산한다
  const sIn=rnd();if(pan){for(let k=0;k<4;k++)b.box(at(-.585+k*.39,3.2,-1.55+j(k+20,.04)),[1.05,.192,.03],1,V,(sIn+k*.37)%1);b.box(at(-.77,3.2,-1.42),[1.05,.07,.07],1,V,.2);b.box(at(0,3.86,-1.42),[.78,.06,.06],1,R,.7)}
  else{ // 거북선은 포문을 닫았다: 널 셋을 이은 덮개, 가로띠쇠 둘, 위쪽 돌쩌귀, 고리
   const o=.012+j(40,.012);b.box(at(0,3.27,-.09),[.42,.38,.02],15,R,.5);for(let k=0;k<3;k++)b.box(at(-.212+k*.212,3.27+j(41+k,.012),o+j(44+k,.012)),[.315,.1045,.032],1,VJ(k+50),(sIn+k*.31)%1);
   for(const y of[3.09,3.45]){b.box(at(0,y,o+.040),[.305,.022,.010],16,R,.4);for(const u of[-.25,-.085,.085,.25])b.cyl(at(u,y,o+.045),at(u,y,o+.064),.017,.010,16,8)}
   for(const u of[-.2,.2]){b.box(at(u,3.545,o+.045),[.028,.085,.012],16,R,.3);b.cyl(at(u-.045,3.60,.075),at(u+.045,3.60,.075),.022,.022,16,10)}
   for(let k=0;k<10;k++){const p=k/10*2*PI,q=(k+1)/10*2*PI,c=t=>at(.042*sin(t),3.228-.042*cos(t),o+.055);b.cyl(c(p),c(q),.0065,.0065,16,6,.4,false)}b.cyl(at(0,3.27,o+.03),at(0,3.27,o+.075),.016,.012,16,8)}
  for(const y of[2.95,3.59])b.box(at(0,y,.04),[.40,.045,.06],1,R,rnd());for(const u of[-.36,.36])b.box(at(u,3.27,.04),[.36,.045,.06],1,V,rnd());
  b.box(at(-.77,3.22,.05),[.95,.075,.08],1,V,rnd());for(const y of[2.42,4.02])b.box(at(0,y,.07),[.80,.07,.05],1,R,rnd());
  // 판옥선의 총통은 포문 안으로 들여 놓았다. 포구가 판벽보다 한 뼘 안쪽에 있다
  if(pan&&i%2){const d=-.17+j(31,.08),y=3.19,q=j(33,.05),c=o=>at(q*(o-d),y-.02*(o-d),o);b.cyl(c(d-1.05),c(d-.02),.150,.118,16,24);for(const[o,r]of[[-.98,.172],[-.66,.158],[-.36,.146]])b.cyl(c(d+o),c(d+o+.05),r,r,16,24);b.cyl(c(d-.11),c(d-.03),.128,.150,16,24);b.cyl(c(d-.03),c(d),.150,.140,16,24);b.cyl(c(d-.01),c(d+.002),.078,.078,15,20);
   for(const u of[-.15,.15])b.box(at(u,2.98,d-.62),[.05,.16,.5],1,R,.35);b.box(at(0,2.86,d-.62),[.24,.05,.5],1,R,.6)}};
 for(let i=0;i<15;i++){const x=-11.1+i*1.55;panel(x,5.0,0,i);panel(x,-5.0,PI,i+1)}
 for(let i=0;i<6;i++){const z=-3.87+i*1.55;panel(11.45,z,PI/2,0);panel(-12.05,z,-PI/2,i)}
 for(const x of[11.45,-12.05])b.box([x,2.27+sh(x),0],[5.1,.15,.13],1,new T.Euler(0,PI/2,0),.42); // 앞뒤 판벽 밑을 막는 가로목
 for(const s of[-1,1])for(const x of[11.5,-12.1])b.box([x,3.2+sh(x),s*4.95],[1.05,.14,.14],1,new T.Euler(0,0,PI/2),rnd());
 // 판옥선은 여기서 갈라진다: 개판 대신 상장 갑판과 여장, 장대를 올린다
 if(pan){sd=pan>1?4242:77;return panTop(b,pan)}
 // 개판: 철갑 지붕
 const arc=[0];{let q=roof(0,0);for(let i=1;i<=200;i++){const p=roof(0,i/200*PI);arc.push(arc[i-1]+Math.hypot(p[1]-q[1],p[2]-q[2]));q=p}}const mid=arc[100],S=a=>{const t=a/PI*200,i=min(199,Math.floor(t));return arc[i]+(arc[i+1]-arc[i])*(t-i)-mid},A=s=>{let lo=0,hi=PI;for(let i=0;i<30;i++){const m=(lo+hi)/2;S(m)<s?lo=m:hi=m}return(lo+hi)/2};
 const x0=-13.0,x1=12.4;b.grid(170,72,(i,j)=>{const x=x0+(x1-x0)*(.5-.5*cos(i*PI)),a=j*PI,n=roofN(x,min(PI-.02,max(.02,a)));return[roof(x,a),n.toArray(),[2,.5,1,0],[x,S(a),0],[99,99,99]]});
 for(const s of[0,PI])b.grid(60,1,(i,q)=>{const x=x0+(x1-x0)*i,p=roof(x,s);return[[p[0],p[1]-q*.16,p[2]*(1+.004)],[0,0,s?-1:1],[1,.3,1,0],[x,q*.16,0],[99,.1,9]]});
 for(const e of[x0,x1])b.grid(30,1,(j,q)=>{const p=roof(e,j*PI),z=roof(e,0);return[[e,q?z[1]-.14:p[1],p[2]],[Math.sign(e),0,0],[1,.6,.8,0],[p[2],q*.4,0],[99,9,9]]});
 for(const e of[x0,x1]){const z=roof(e,0),g=Math.sign(e);b.box([e-g*.16,z[1]-.10,0],[abs(z[2])+.05,.13,.17],1,new T.Euler(0,PI/2,0),rnd());for(let i=0;i<7;i++)b.box([e-g*.55,z[1]-.22,-3.6+i*1.2],[.55,.09,.08],1,null,rnd())}
 // 지붕 가운데 좁은 길(십자로)
 for(let i=0;i<20;i++){const x=-9.6+i*1.0,p=roof(x,PI/2),q=roof(x+.5,PI/2),r=roof(x-.5,PI/2);b.box([x,p[1]+.05,0],[.49,.05,.62],1,new T.Euler(0,0,Math.atan2(q[1]-r[1],1)),rnd())}
 // 쇠못: 육각 철갑의 중심마다 하나
 const HS=.9,HR=HS*1.7320508;for(let i=-15;i<=15;i++)for(let j=-6;j<=6;j++)for(const o of[0,1]){const x=(i+.5+o*.5)*HS,s=(j+.5+o*.5)*HR;if(x<-11.6||x>10.9||abs(s)<.72||abs(s)>mid-.35||abs(x+.2)<.42)continue;const a=A(s),p=roof(x,a),n=roofN(x,a);const L=.50+.07*rnd();n.y+=.25;n.normalize();b.cyl([p[0]-n.x*.03,p[1]-n.y*.03,p[2]-n.z*.03],[p[0]+n.x*.06,p[1]+n.y*.06,p[2]+n.z*.06],.10,.085,3,8,rnd());b.cyl([p[0]+n.x*.04,p[1]+n.y*.04,p[2]+n.z*.04],[p[0]+n.x*L,p[1]+n.y*L,p[2]+n.z*L],.052,.004,3,8,rnd(),false)}
 // 꼬리와 깃대
 const tail=t=>[-12.4-3.6*t,4.4+3.6*t*t+.6*sin(t*3),0];for(let i=0;i<14;i++)b.cyl(tail(i/14),tail((i+1)/14),.42*(1-i/14*.86),.42*(1-(i+1)/14*.86),4,14,.4,false);
 const poles=[[-11.0,2.3,8.2],[-11.0,-2.3,8.2],[-6.8,0,10.6]];for(const p of poles){const y=roof(p[0],Math.acos(p[1]/5.35))[1]-.2;b.cyl([p[0],y,p[1]],[p[0]-.35,p[2]+3.0,p[1]],.055,.035,1,8);b.cyl([p[0]-.35,p[2]+3.0,p[1]],[p[0]-.36,p[2]+3.35,p[1]],.06,.004,9,8,.5,false)}
 // 닻줄과 뱃머리 고리
 for(const s of[-1,1])for(let k=0;k<5;k++)b.cyl([12.0,2.5+k*.075,s*1.6-.45],[12.0,2.5+k*.075,s*1.6+.45],.05,.05,10,8);
 return b.geo()}
// 판옥선의 윗몸: 상장 갑판, 여장, 이층 장대, 돛대 둘. 『각선도본』 전선의 구성을 따랐다
function panTop(b,kind){const Y=x=>4.28+sh(x)*.95,tilt=x=>new T.Euler(0,0,(sh(x+1)-sh(x-1))*.95/2),up=new T.Euler(0,0,PI/2),side=new T.Euler(0,PI/2,0);
 for(let j=0;j<13;j++)for(let i=0;i<7;i++){const x=-10.7+i*3.7;b.box([x,Y(x),-5.22+j*.87],[1.86,.05,.42],1,tilt(x),rnd())}
 for(let i=0;i<14;i++){const x=-12.1+i*1.88;b.box([x,Y(x)-.15,0],[5.75,.10,.10],1,side,rnd())}
 // 여장: 어깨 높이 판자. 사이사이 활과 총통을 쏘는 틈이 있다
 const wall=(x,y,z,s)=>{const R=s?side:null,a=(u,h)=>s?[x,y+h,z+u]:[x+u,y+h,z],V=s?new T.Euler().setFromQuaternion(new T.Quaternion().setFromEuler(side).multiply(new T.Quaternion().setFromEuler(up))):up;
  for(const u of[-.62,-.21,.21,.62])b.box(a(u,abs(u)>.4?.60:.42),[abs(u)>.4?.60:.42,.195,.04],1,V,rnd());b.box(a(0,.16),[.84,.06,.07],1,R,rnd());b.box(a(-.84,.62),[.70,.07,.07],1,V,rnd())};
 for(const s of[-1,1])for(let i=0;i<15;i++){const x=-11.3+i*1.66;wall(x,Y(x),s*5.62,0)}
 for(const e of[-12.25,12.75])for(let i=0;i<7;i++)wall(e,Y(e),-4.95+i*1.65,1);
 // 장대: 장수가 서는 이층 누각
 const cx=-1.2,y0=Y(cx),y1=y0+2.35,y2=y1+2.15;for(const u of[-1.75,1.75])for(const w of[-1.75,1.75])b.cyl([cx+u,y0,w],[cx+u,y2,w],.12,.10,1,8);
 for(let i=0;i<6;i++)b.box([cx,y1,-1.75+i*.70],[2.15,.06,.34],1,null,rnd());
 for(const w of[-2.05,2.05]){for(const h of[.28,.72])b.box([cx,y1+h,w],[2.1,.05,.05],1,null,rnd());for(const h of[.28,.72])b.box([cx+w,y1+h,0],[2.1,.05,.05],1,side,rnd());for(let i=0;i<7;i++){b.box([cx-2.05+i*.683,y1+.38,w],[.38,.04,.04],1,up,rnd());b.box([cx+w,y1+.38,-2.05+i*.683],[.38,.04,.04],1,up,rnd())}}
 // 우진각 지붕. 처마 끝이 살짝 들린다
 const RW=2.95,RH=1.35;for(let k=0;k<4;k++){const c=cos(k*PI/2),s=sin(k*PI/2);b.grid(16,8,(i,q)=>{const w=RW*(1-q)+.12*q,z=(i*2-1)*w,e=pow(abs(i*2-1),3)*(1-q)*.34,h=RH*(.45*q+.55*q*q)+e,X=w;const n=new T.Vector3(c*.55,.84,-s*.55);return[[cx+X*c+z*s,y2+h,-X*s+z*c],n.normalize().toArray(),[2,.4,.9,0],[z*1.4,q*3,0],[99,99,99]]});b.box([cx+c*RW*.985,y2+.02,-s*RW*.985],[RW*.97,.07,.07],1,new T.Euler(0,PI/2+k*PI/2,0),rnd())}
 b.cyl([cx,y2+RH-.05,0],[cx,y2+RH+.38,0],.16,.05,9,10);
 // 누각 안의 등불
 b.box([cx,y1+1.65,0],[.16,.22,.16],11,null,.9);
 // 돛대 둘. 노를 젓는 동안 돛은 말아 묶어 둔다
 if(kind>1){b.cyl([1.8,Y(2)+.55,-1.9],[11.6,Y(11)+.5,-2.4],.17,.10,1,10);b.cyl([2.6,Y(3)+.85,-2.2],[10,Y(10)+.8,-2.5],.24,.20,10,10)} // 앞돛대를 눕혀 둔 배도 있다
 for(const[x,h,r]of kind>1?[[-7.0,13.7,.15]]:[[5.6,12.6,.17],[-7.0,13.7,.15]]){const y=Y(x);b.cyl([x,y,0],[x-.32,h,0],r,r*.55,1,10);b.cyl([x-.05,y+1.0,.32],[x-.25,h-1.9,.32],.27,.20,10,10);for(let k=0;k<5;k++){const yy=y+1.4+k*(h-y-3.6)/4;b.cyl([x-.12,yy,.32],[x-.12,yy+.12,.32],.31,.31,15,10)}for(const s of[-1,1])b.cyl([x-.3,h-.6,0],[x-3.4,Y(x-3.4),s*4.9],.025,.025,15,4,.5,false)}
 for(const s of[-1,1])b.cyl([-11.0,Y(-11),s*2.3],[-11.35,11.2,s*2.3],.055,.035,1,8);
 // 여장 뒤에 늘어선 군사들: 전립과 갑옷, 세운 창
 for(const s of[-1,1])for(let i=0;i<13;i++){const x=-10.6+i*1.72+(rnd()-.5)*.5,z=s*(4.75-rnd()*.35),y=Y(x),h=1.02+rnd()*.1;b.cyl([x,y,z],[x,y+h,z],.23,.20,10,7,rnd()*.3);b.cyl([x,y+h,z],[x,y+h+.36,z],.12,.11,15,6);b.cyl([x,y+h+.33,z],[x,y+h+.36,z],.27,.25,15,8);b.cyl([x,y+h+.36,z],[x,y+h+.54,z],.13,.06,15,6);if(i%2)b.cyl([x+.3,y,z],[x+.34,y+2.7+rnd()*.3,z],.022,.014,3,4,.5,false)}
 // 총통과 군기, 갑판을 오가는 군사들
 for(const s of[-1,1])for(let i=0;i<6;i++){const x=-9.2+i*3.6,y=Y(x);b.box([x,y+.22,s*3.75],[.34,.14,.52],1,null,rnd());b.cyl([x,y+.46,s*3.2],[x,y+.60,s*4.75],.15,.12,9,9)}
 for(let i=0;i<24;i++){const x=-10+rnd()*20.5,z=(rnd()-.5)*5.6,y=Y(x);if(abs(x+1.2)<2.4&&abs(z)<2.2)continue;const h=1.0+rnd()*.14;b.cyl([x,y,z],[x,y+h,z],.23,.20,10,7,rnd()*.3);b.cyl([x,y+h,z],[x,y+h+.36,z],.12,.11,15,6);b.cyl([x,y+h+.33,z],[x,y+h+.36,z],.27,.25,15,8);b.cyl([x,y+h+.36,z],[x,y+h+.54,z],.13,.06,15,6)}
 for(const[x,z]of[[3.2,1.5],[9.3,-1.2],[-9.3,.6]])b.box([x,Y(x)+.3,z],[.5,.26,.36],1,new T.Euler(0,.3*z,0),rnd());
 return b.geo()}
export function buildOar(){const b=new B();b.cyl([0,0,-1.3],[0,0,5.0],.075,.062,13,12);b.i.length&&0;
 const prof=[[4.6,.06,.055],[4.95,.10,.04],[5.4,.16,.026],[6.0,.185,.022],[6.55,.185,.018],[6.7,.16,.012]];
 for(const s of[-1,1])for(let k=0;k<prof.length-1;k++){const[a,w,t]=prof[k],[c,W,U]=prof[k+1];const pt=(z,x,y)=>[x,y,z];b.grid(4,1,(i,q)=>{const x=(i*2-1)*(q?W:w),e=1-pow(abs(i*2-1),4),z=q?c:a;return[pt(z,x,s*(q?U:t)*(.25+.75*e)),new T.Vector3((i*2-1)*.25,s,0).normalize().toArray(),[13,.37,1,0],[z,x,0],[99,9,9]]})}
 const g=b.geo();const l=g.attributes.aL;for(let i=0;i<l.count;i++)if(g.attributes.position.getZ(i)<4.95&&l.getX(i)<=6.31&&i<2*13+15)l.setX(i,g.attributes.position.getZ(i));return g}
export function buildFlag(w,h){const b=new B();b.grid(44,20,(i,j)=>[[-i*w,(j-.5)*h,0],[0,0,1],[12,0,1,0],[i*w,(j-.5)*h,0],[-w,h,1]]);return b.geo()}
export const POLES=[[-11.35,11.2,2.3],[-11.35,11.2,-2.3],[-7.15,13.6,0]];
export async function loadDragon(u){const b=await(await fetch(u)).arrayBuffer(),H=new Uint32Array(b,0,2),n=H[0];let o=8;const g=new T.BufferGeometry();for(const[k,s]of[['position',3],['normal',3],['a2',2]]){g.setAttribute(k,new T.BufferAttribute(new Float32Array(b,o,n*s),s));o+=n*s*4}g.setIndex(new T.BufferAttribute(new Uint32Array(b,o,H[1]),1));return g}
export function islandGeo(seed,R,Ht){const b=new B();const f=(x,z)=>{let h=0,a=1,k=1.6/R;for(let i=0;i<6;i++){h+=a*(1-abs(sin(x*k+seed*3.1+i*1.7+sin(z*k*.8+seed)*1.1)*cos(z*k*1.1+seed*1.7+i*2.3)));a*=.48;k*=2.07}const r=Math.hypot(x/1.7,z)/R;return Ht*(h/1.95)*pow(max(0,1-r*r),1.15)*1.25-3};
 b.grid(120,70,(i,j)=>{const x=(i-.5)*3.4*R,z=(j-.5)*2*R,e=R*.01,y=f(x,z);const n=new T.Vector3(f(x-e,z)-f(x+e,z),2*e,f(x,z-e)-f(x,z+e)).normalize();return[[x,y,z],n.toArray(),[14,seed,1,0],[x,z,0],[99,99,99]]});return b.geo()}
