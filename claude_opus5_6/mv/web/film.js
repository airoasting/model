// 연출표: 시각 t를 넣으면 카메라, 빛, 해무가 나온다. 상태를 쌓지 않는다.
export const DUR=53.6, V=3.0;
const {sin,cos,min,max,PI}=Math,cl=(x,a=0,b=1)=>min(b,max(a,x)),mix=(a,b,t)=>a+(b-a)*t;
export const ss=(a,b,x)=>{x=cl((x-a)/(b-a));return x*x*(3-2*x)};const s5=(a,b,x)=>{x=cl((x-a)/(b-a));return x*x*x*(x*(x*6-15)+10)};
export const shipX=t=>V*t-62;
export const bob=t=>[.13*sin(t*1.05)+.07*sin(t*.63+1),.0085*sin(t*.92+.6),.020*sin(t*.74+1.2)];
// 시간 열쇠를 부드럽게 잇는 에르미트 곡선
function key(t,K){let i=0;while(i<K.length-2&&t>K[i+1][0])i++;const a=K[i],b=K[i+1],p=K[max(0,i-1)],n=K[min(K.length-1,i+2)],h=b[0]-a[0],u=cl((t-a[0])/h,0,1.0);return a[1].map((v,k)=>{const m0=i>0?(b[1][k]-p[1][k])/(b[0]-p[0]):0,m1=i<K.length-2?(n[1][k]-a[1][k])/(n[0]-a[0]):(b[1][k]-v)/h*.6;const u2=u*u,u3=u2*u;return v*(2*u3-3*u2+1)+m0*h*(u3-2*u2+u)+b[1][k]*(-2*u3+3*u2)+m1*h*(u3-u2)})}
const az=(d,e)=>{const a=d*PI/180,b=e*PI/180;return[cos(a)*cos(b),sin(b),sin(a)*cos(b)]};
// 새벽빛은 모든 장면이 같은 값을 쓴다. 해가 뜰 듯 말 듯한 푸른 여명이고, 해는 끝까지 떠오르지 않는다
const DAWN=.24;
export const CUTS=[0,19.2,25.6,32,36.8,41.6];
export function film(t){const X=shipX(t),hd=[X+16.6,6.5,0];let r;
 if(t<19.2){ // 1. 해무 속 바다. 용머리가 다가오고, 카메라는 비스듬한 앞쪽에서 멈춰 눈을 마주 본다(한 번에 이어 찍은 장면)
  const p=key(t,[[0,[21,1.5,-7]],[6,[14.5,1.05,.6]],[11,[11.4,1.1,4.4]],[14.6,[12.0,1.9,5.9]],[17.2,[15.2,3.35,5.45]],[19.3,[18.4,4.75,3.95]]]);
  const l0=key(t,[[0,[-14,1.0,3]],[6,[-20,2.1,1.0]],[10,[-16,3.6,0]],[19.3,[-10,5,0]]]),k=s5(8.5,14.5,t);const hh=[hd[0]-1.1*ss(15,18.5,t),hd[1]-.2-.35*(1-ss(13,17,t))+.35*ss(16,18.6,t),0];
  r={p,l:l0.map((v,i)=>mix(v,hh[i],k)),fov:mix(38,41,ss(12,16,t))-5*ss(15.5,19.2,t),sun:az(218,6),dawn:mix(.135,DAWN,ss(2,12,t)),sig:mix(.105,.023,ss(5.5,17,t)),fh:mix(5.5,8,ss(6,16,t)),ap:.018,smoke:.5*ss(9,12,t)*(1-.75*ss(14.5,16.8,t)),ir:[p[0]-10,0,56],lamp:1,ex:1.5-.12*ss(5,10,t)+.24*ss(14,18,t)};r.f=(Math.hypot(p[0]-hh[0],p[1]-hh[1],p[2])-.5)*k+14*(1-k)}
 else if(t<25.6){const u=(t-19.2)/6.4; // 2. 노가 줄지어 물을 가른다. 노를 저는 장면은 여기 한 번뿐이다
  const p=[X-15.4+4.0*u,2.25-.55*u,15.2-.7*u];r={p,l:[X+2.6,.55+.25*u,8.2],fov:27,sun:az(-20,5),dawn:DAWN,sig:.026,fh:5,ap:.004,f:14,smoke:0,ir:[X-1,9,38],lamp:1,ex:1.70}}
 else if(t<32){const p=key(t,[[25.6,[-10.6,8.35,2.7]],[28.4,[-7.8,8.5,2.35]],[30.4,[-2.2,9.0,1.95]],[32.1,[6.2,9.8,1.8]]]),l=key(t,[[25.6,[4,6.9,.6]],[28.4,[9,6.7,.3]],[32.1,[18,6.5,0]]]); // 3. 철갑 지붕의 쇠못 위를 낮게 훑어 용머리 뒤로 나아간다
  r={p:[p[0]+X,p[1],p[2]],l:[l[0]+X,l[1],l[2]],fov:42,sun:az(-14,5),dawn:DAWN,sig:.024,fh:6,ap:.012,f:mix(9,14,ss(27,31.5,t)),smoke:.25,ir:[X,0,64],lamp:.8,ex:1.68}}
 else if(t<36.8){const u=(t-32)/4.8,x0=shipX(32); // 4. 물 위에 바짝 붙은 카메라 위로 뱃머리가 덮쳐 온다
  const p=[x0+33.2+.4*u,.75+.45*u,-1.6+6.0*u],k=ss(.25,1,u);r={p,l:[X+mix(12.5,15.6,k),mix(4.3,6.0,k),0],fov:mix(43,50,k),sun:az(196,6),dawn:DAWN,sig:.021,fh:7,ap:.010,f:Math.max(3.6,p[0]-X-16),smoke:.5,ir:[X+14,0,44],lamp:1.2,ex:mix(1.76,2.12,k),fleet:1,bow:1}}
 else if(t<41.6){const u=(t-36.8)/4.8,x0=shipX(36.8); // 5. 배가 코앞을 지나간다. 용머리, 포문, 깃발이 차례로 화면을 가로지른다
  const p=[x0+25.0-19.8*u,1.05+.45*u,20.6-.8*u];r={p,l:[p[0]-8.5+8.*u,3.75+.55*u,0],fov:35,sun:az(-84,5.5),dawn:DAWN,sig:.0135,fh:7.5,ap:0,f:15,smoke:.3,ir:[X+4,0,60],lamp:1.1,ex:mix(1.70,2.26,ss(.1,1,u)),fleet:0,bow:1}}
 else{const u=s5(40.4,51.4,t),w=(t-41.6)/12; // 6. 비스듬히 물러나 오르며 사천으로 가는 선단이 드러난다. 카메라는 끝까지 멈추지 않는다
  const p=[X-41-76*u-10*w,8.5+31*u+9*w,5-26*u-3*w],l=[X+26-4*u,5.2+6*u,-.6+14*u+1.5*w];r={p,l,fov:mix(40,37,u),sun:az(8.5,4.5),dawn:DAWN,sig:.0105,fh:mix(5.5,6.5,u),ap:0,f:50,smoke:.4,ir:[X,0,90],lamp:1.2,ex:1.66,fleet:1}}
 // 손이 아니라 큰 배 위에서 찍은 듯한 느린 흔들림
 const q=t>=36.8&&t<41.6?.012:.05;r.p[1]+=q*(sin(t*.9)+.5*sin(t*1.7+1));r.roll=.006*sin(t*.6)+.004*sin(t*1.1+2);r.ts??=t;r.X=shipX(r.ts);r.fleet??=0;r.islands=t>=25.6?1:0;
 r.fade=ss(.2,3.4,t)*(1-ss(50.4,53.2,t));
 return r}
