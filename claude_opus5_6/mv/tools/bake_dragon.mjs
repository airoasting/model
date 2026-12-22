// 용머리를 거리함수(SDF)로 조각하고 surface nets로 메시를 뽑는다. 사용: node bake_dragon.mjs <해상도 m> <출력>
import fs from 'fs';
const H=+process.argv[2]||.02, OUT=process.argv[3];
const {min,max,abs,sqrt,sin,cos,PI,floor,hypot,atan2,exp}=Math;
const cl=(x,a=0,b=1)=>min(b,max(a,x)), mix=(a,b,t)=>a+(b-a)*t, ss=(a,b,x)=>{x=cl((x-a)/(b-a));return x*x*(3-2*x)};
const sm=(a,b,k)=>{const h=max(k-abs(a-b),0)/k;return min(a,b)-h*h*k*.25}, smx=(a,b,k)=>-sm(-a,-b,k);
const ell=(x,y,z,cx,cy,cz,rx,ry,rz)=>{x-=cx;y-=cy;z-=cz;const k0=hypot(x/rx,y/ry,z/rz),k1=hypot(x/rx/rx,y/ry/ry,z/rz/rz);return k0*(k0-1)/(k1+1e-9)};
const sph=(x,y,z,cx,cy,cz,r)=>hypot(x-cx,y-cy,z-cz)-r;
const cap=(x,y,z,a,b,ra,rb)=>{const dx=b[0]-a[0],dy=b[1]-a[1],dz=b[2]-a[2],px=x-a[0],py=y-a[1],pz=z-a[2];const h=cl((px*dx+py*dy+pz*dz)/(dx*dx+dy*dy+dz*dz));return hypot(px-dx*h,py-dy*h,pz-dz*h)-mix(ra,rb,h)};
const rbox=(x,y,z,hx,hy,hz,r)=>{const qx=abs(x)-hx+r,qy=abs(y)-hy+r,qz=abs(z)-hz+r;return hypot(max(qx,0),max(qy,0),max(qz,0))+min(max(qx,qy,qz),0)-r};
// 곡선 다발: 베지어를 짧은 원뿔로 나눈다
function curl(p0,p1,p2,p3,r0,r1,n=9,pw=1){const pts=[];for(let i=0;i<=n;i++){const t=i/n,u=1-t;pts.push([0,1,2].map(k=>u*u*u*p0[k]+3*u*u*t*p1[k]+3*u*t*t*p2[k]+t*t*t*p3[k]))}
 const s=[];let c=[0,0,0];pts.forEach(p=>p.forEach((v,k)=>c[k]+=v/(n+1)));let R=0;pts.forEach(p=>R=max(R,hypot(p[0]-c[0],p[1]-c[1],p[2]-c[2])+r0));
 for(let i=0;i<n;i++)s.push([pts[i],pts[i+1],mix(r0,r1,(i/n)**pw),mix(r0,r1,((i+1)/n)**pw)]);
 return {c,R,s,f(x,y,z){const b=hypot(x-c[0],y-c[1],z-c[2])-R;if(b>.5)return b;let d=9;for(const q of s)d=min(d,cap(x,y,z,...q));return d}}}
const neckP=t=>{const u=1-t,a=[-.1,.78],b=[-1.5,1.0],c=[-1.7,-.5],e=[-3.4,-1.7];return[0,1].map(k=>u*u*u*a[k]+3*u*u*t*b[k]+3*u*t*t*c[k]+t*t*t*e[k])};
const NK=40,neck=[];let acc=0;for(let i=0;i<=NK;i++){const p=neckP(i/NK);if(i){const q=neck[i-1];acc+=hypot(p[0]-q[0],p[1]-q[1])}neck.push([p[0],p[1],acc])}
function neckS(x,y,z){let bd=1e9,s=0,sx=0,sy=0,nx=0,ny=1;for(let i=0;i<NK;i++){const a=neck[i],b=neck[i+1],dx=b[0]-a[0],dy=b[1]-a[1],L=dx*dx+dy*dy,h=cl(((x-a[0])*dx+(y-a[1])*dy)/L),qx=x-a[0]-dx*h,qy=y-a[1]-dy*h,d=qx*qx+qy*qy;if(d<bd){bd=d;s=mix(a[2],b[2],h);const l=sqrt(L);nx=dy/l;ny=-dx/l;sx=qx;sy=qy}}
 return{s,up:sx*nx+sy*ny,dist:sqrt(bd+z*z)}}
// 비늘: 겹친 반원판의 높이
function scales(u,v){let h=0;for(let r=-1;r<=1;r++){const row=floor(u)+r,off=(row&1)*.5,c=Math.round(v-off)+off;const du=u-row,dv=v-c;const d=hypot(du*.62-.0,dv*1.0);if(du>-.2&&d<.62)h=max(h,(1-ss(.5,.62,d))*(.35+.65*du/1.0)*(1-.35*exp(-dv*dv*400)))}return h}
const headW=u=>mix(.60,.40,ss(0,1,u))+.07*exp(-(((u-.93)/.13)**2));
const topY=u=>mix(1.42,1.17,ss(-.1,.62,u))+.16*exp(-(((u-.95)/.13)**2));
const botY=u=>.74-.07*sin(cl(u)*PI*1.0)+.07*ss(.8,1.05,u);
const jawY=u=>mix(.40,-.02,ss(-.1,.75,u))+.13*ss(.7,1.05,u);
function skin(x,y,z){const az=abs(z);let d=ell(x,y,az,-.1,.98,0,.98,.62,.66);
 {const u=(x-.35)/1.75,uc=cl(u,-.2,1),t=topY(uc),b=botY(uc),w=headW(uc)*(1-.22*ss(b,t,y));d=sm(d,rbox(x-1.12,y-(t+b)/2,az,.98,(t-b)/2,w,.13)*.72,.16)}
 d=sm(d,ell(x,y,az,2.0,1.17,.21,.25,.20,.20),.10);
 d=sm(d,cap(x,y,az,[1.98,1.3,.24],[1.72,1.42,.36],.09,.035),.08);           // 콧방울 말림
 d=smx(d,-sph(x,y,az,2.2,1.2,.24,.085),.05);
 d=sm(d,ell(x,y,az,.18,.66,.52,.55,.40,.24),.16);                              // 볼
 d-=.018*max(0,sin(x*21))*ss(.75,1.0,x)*(1-ss(1.65,1.85,x))*ss(.98,1.1,y);       // 콧등 주름
 d=smx(d,-sph(x,y,az,.82,1.20,.62,.215),.06);
 d=sm(d,cap(x,y,az,[1.20,1.27,.33],[.72,1.47,.56],.115,.15),.07);d=sm(d,cap(x,y,az,[.72,1.47,.56],[.18,1.60,.72],.15,.10),.07);d=sm(d,cap(x,y,az,[.18,1.60,.72],[-.14,1.93,.86],.10,.02),.06);
 d=sm(d,cap(x,y,az,[1.12,1.03,.44],[.45,.95,.58],.05,.09),.12);              // 눈 밑
 // 윗입술 테
 {const u=cl((x-.35)/1.75);const q=hypot(y-botY(u)-.03,az-headW(u)+.02)-.055;if(x>.3&&x<2.05)d=sm(d,q,.05)}
 // 아래턱
 {const u=(x-.15)/1.75,uc=cl(u),c=jawY(uc),w=mix(.52,.31,uc);let j=rbox(x-1.0,y-c+.10,az,.90,.115,w,.10)*.75;j=sm(j,hypot(x>1.8?x-1.8:x<.2?x-.2:0,y-c-.02,az-w+.04)-.05,.05);d=sm(d,j,.09);d=sm(d,ell(x,y,az,1.72,jawY(1)-.12,0,.2,.15,.22),.08)}
 d=sm(d,cap(x,y,az,[.12,.95,.56],[.18,.36,.50],.2,.2),.12);
 // 목
 const n=neckS(x,y,z),r=mix(.56,.98,ss(0,3.6,n.s));let nd=(n.dist-r)*.9;const th=atan2(az,n.up);
 if(nd<.2){const belly=ss(2.35,2.6,th);const f=ss(.45,.8,n.s);nd-=f*.05*mix(scales(n.s*4.6,th*4.4+100),.55*abs(sin(n.s*9))**.5,belly)}
 d=sm(d,nd,.22);
 if(d<.12&&x<.62&&x>-1.1&&y<1.5&&az>.3)d-=.022*scales(-x*6.5+40,y*6.5+100)*ss(.62,.2,x);if(d<.1&&x>.5&&x<2&&y>.75){const q=hypot((x-1.62)*1.0,(y-1.0)*1.3);d-=.010*sin(q*34+atan2(y-1.0,x-1.62)*1.0)*ss(.55,.3,q)*ss(.2,.34,az)}
 return d}
const fins=[];for(let i=0;i<13;i++){const t=.02+i*.066,p=neckP(t),q=neckP(t+.01),l=hypot(q[0]-p[0],q[1]-p[1]),n=[(q[1]-p[1])/l,-(q[0]-p[0])/l],T=[(q[0]-p[0])/l,(q[1]-p[1])/l];const r=mix(.56,.98,ss(0,3.6,t*4.3)),s=mix(.52,.34,i/12);fins.push(curl([p[0]+n[0]*(r-.1),p[1]+n[1]*(r-.1),0],[p[0]+n[0]*(r+.15),p[1]+n[1]*(r+.15),0],[p[0]+n[0]*(r+s*.7)+T[0]*.1,p[1]+n[1]*(r+s*.7)+T[1]*.1,0],[p[0]+n[0]*(r+s*.95)+T[0]*.5,p[1]+n[1]*(r+s*.95)+T[1]*.5,0],.15,.015,7))}
const mane=[];for(let i=0;i<9;i++){const a=mix(.25,2.75,i/8),cy=.85,R0=.60,b=[-.30-.08*(i%2),cy+cos(a)*R0,.05+sin(a)*R0],l=mix(1.35,1.05,i/8)*(i%2?.82:1),oy=cos(a),oz=sin(a);
 mane.push(curl(b,[b[0]-.35*l,b[1]+oy*.45*l,b[2]+oz*.42*l],[b[0]-.95*l,b[1]+oy*.25*l-.08,b[2]+oz*.30*l],[b[0]-1.25*l,b[1]+oy*.62*l+.18,b[2]+oz*.55*l],.17,.012,10,.8));
 mane.push(curl([b[0]+.12,b[1]-.05*oy,b[2]*.98],[b[0]-.1*l,b[1]+oy*.36*l,b[2]+oz*.34*l],[b[0]-.45*l,b[1]+oy*.28*l,b[2]+oz*.30*l],[b[0]-.62*l,b[1]+oy*.55*l+.1,b[2]+oz*.45*l],.11,.01,8,.8))}
for(let i=0;i<4;i++){const z=.04+.09*i,x=1.62-.24*i;mane.push(curl([x,-.12,z],[x-.05,-.42,z],[x-.35,-.55,z+.05],[x-.45,-.95+.08*i,z+.10],.08,.01,8))}
const whisk=[curl([1.95,1.0,.36],[2.5,.85,.75],[1.9,.3,1.35],[.9,.75,1.45],.045,.012,14)];
const horn=[curl([-.02,1.42,.32],[-.45,2.0,.42],[-1.2,1.9,.66],[-2.05,2.55,.62],.135,.03,14),curl([-.72,1.93,.50],[-.85,2.2,.55],[-.88,2.45,.68],[-1.12,2.72,.80],.08,.018,7),curl([-1.28,2.09,.61],[-1.5,2.05,.7],[-1.75,2.05,.8],[-2.05,2.12,.92],.06,.015,6)];
const teeth=[];for(let i=0;i<8;i++){const x=.72+i*.155,u=(x-.35)/1.75,big=i===6;teeth.push([[x,botY(u)+.05,headW(u)-.075],[x+.02,botY(u)-(big?.36:.125),headW(u)-.085],big?.075:.052,.008])}
for(const z of[.07,.2])teeth.push([[2.0,.78,z],[2.03,.63,z],.055,.012]);
for(let i=0;i<7;i++){const x=.78+i*.15,u=(x-.15)/1.75,w=mix(.52,.31,u),big=i===6;teeth.push([[x,jawY(u)-.02,w-.06],[x+.01,jawY(u)+(big?.32:.125),w-.07],big?.07:.05,.008])}
const F={
 0:skin,
 1:(x,y,z)=>{const a=abs(z);let d=9;for(const m of mane)d=sm(d,m.f(x,y,a),.05);for(const f of fins)d=min(d,f.f(x,y,a*1.6));for(const f of whisk)d=min(d,f.f(x,y,a));{const ex=x+.38,ey=y-1.38,ez=a-.86,c=.8,s=.6;d=min(d,max(ell(ex*c-ey*s,ex*s+ey*c,ez-.12,0,0,0,.40,.17,.07),-ell(ex*c-ey*s,ex*s+ey*c,ez-.19,0,0,0,.30,.10,.07)))}return d},
 2:(x,y,z)=>{const a=abs(z);let d=9;for(const m of horn)d=sm(d,m.f(x,y,a),.06);for(const q of teeth)d=min(d,cap(x,y,a,...q));return d-(d<.05&&x<-.1?.006*sin(hypot(x,y)*48):0)},
 3:(x,y,z)=>sph(x,y,abs(z),.80,1.215,.475,.185),
 4:(x,y,z)=>{let d=cap(x,y*1.5-.0,z*.62,[.45,.66,0],[1.25,.42,0],.15,.13);d=sm(d,cap(x,y*1.5,z*.62,[1.25,.42,0],[1.78,.66,0],.13,.05),.08);return d*.62}
};
const bounds={0:[-4.4,2.6,-2.9,2.3,-1.3,1.3],1:[-3.6,2.7,-1.4,2.9,-1.85,1.85],2:[-2.4,2.3,-.2,3.0,-1.15,1.15],3:[.5,1.1,.9,1.6,-.8,.8],4:[.2,2.0,0,.8,-.5,.5]};
const all=(x,y,z)=>{let d=9;for(const k in F)d=min(d,F[k](x,y,z));return d};
const P=[],N=[],A=[],I=[];
for(const g in F){const f=F[g],b=bounds[g],n=[0,1,2].map(k=>Math.ceil((b[2*k+1]-b[2*k])/H)+1),S=8;const D=new Float32Array(n[0]*n[1]*n[2]).fill(9);const id=(i,j,k)=>i+n[0]*(j+n[1]*k);
 for(let K=0;K<n[2];K+=S)for(let J=0;J<n[1];J+=S)for(let Q=0;Q<n[0];Q+=S){const c=S/2*H;if(abs(f(b[0]+Q*H+c,b[2]+J*H+c,b[4]+K*H+c))>S*H*1.5+.05)continue;for(let k=K;k<min(K+S,n[2]);k++)for(let j=J;j<min(J+S,n[1]);j++)for(let i=Q;i<min(Q+S,n[0]);i++)D[id(i,j,k)]=f(b[0]+i*H,b[2]+j*H,b[4]+k*H)}
 const V=new Int32Array(D.length).fill(-1);
 for(let k=0;k<n[2]-1;k++)for(let j=0;j<n[1]-1;j++)for(let i=0;i<n[0]-1;i++){let m=0,q=[];let far=false;for(let c=0;c<8;c++){const v=D[id(i+(c&1),j+(c>>1&1),k+(c>>2))];if(v===9)far=true;q.push(v);if(v<0)m|=1<<c}if(!m||m===255||far)continue;
  let sx=0,sy=0,sz=0,e=0;for(let c=0;c<8;c++)for(const s of[1,2,4])if(!(c&s)){const o=c|s;if((q[c]<0)!==(q[o]<0)){const t=q[c]/(q[c]-q[o]);sx+=(c&1)+(s===1?t:0);sy+=(c>>1&1)+(s===2?t:0);sz+=(c>>2)+(s===4?t:0);e++}}
  const x=b[0]+(i+sx/e)*H,y=b[2]+(j+sy/e)*H,z=b[4]+(k+sz/e)*H,h=.006;let gx=f(x+h,y,z)-f(x-h,y,z),gy=f(x,y+h,z)-f(x,y-h,z),gz=f(x,y,z+h)-f(x,y,z-h);const l=hypot(gx,gy,gz)||1;gx/=l;gy/=l;gz/=l;
  let ao=0,w=0;for(const r of[.05,.12,.25,.45]){ao+=cl(all(x+gx*r,y+gy*r,z+gz*r)/r)*(.3/ (r+.2));w+=.3/(r+.2)}
  let mat=+g;if(g==0){const u=(x-.35)/1.75;if(x>.35&&x<2.1&&y<botY(cl(u))+.02&&y>jawY(cl((x-.15)/1.75))-.03&&abs(z)<headW(cl(u))-.06)mat=.5}
  V[id(i,j,k)]=P.length/3;P.push(x,y,z);N.push(gx,gy,gz);A.push(ao/w,mat)}
 const quad=(a,b,c,d,fl)=>{if(a<0||b<0||c<0||d<0)return;fl?I.push(a,c,b,a,d,c):I.push(a,b,c,a,c,d)};
 for(let k=1;k<n[2]-1;k++)for(let j=1;j<n[1]-1;j++)for(let i=1;i<n[0]-1;i++){const s=D[id(i,j,k)];if(s===9)continue;const t=s<0;if((D[id(i+1,j,k)]<0)!==t)quad(V[id(i,j,k)],V[id(i,j-1,k)],V[id(i,j-1,k-1)],V[id(i,j,k-1)],!t);if((D[id(i,j+1,k)]<0)!==t)quad(V[id(i,j,k)],V[id(i,j,k-1)],V[id(i-1,j,k-1)],V[id(i-1,j,k)],!t);if((D[id(i,j,k+1)]<0)!==t)quad(V[id(i,j,k)],V[id(i-1,j,k)],V[id(i-1,j-1,k)],V[id(i,j-1,k)],!t)}
}
const nv=P.length/3,h=Buffer.alloc(8);h.writeUInt32LE(nv,0);h.writeUInt32LE(I.length,4);
fs.writeFileSync(OUT,Buffer.concat([h,Buffer.from(new Float32Array(P).buffer),Buffer.from(new Float32Array(N).buffer),Buffer.from(new Float32Array(A).buffer),Buffer.from(new Uint32Array(I).buffer)]));console.log(OUT,'verts',nv,'tris',I.length/3);
