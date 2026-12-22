"""전쟁 북, 쇳소리, 발소리, 남성 합창, 바다, 노 물소리, 나각을 합성하고 악기 음원과 섞는다."""
import os;os.environ.update(VECLIB_MAXIMUM_THREADS='2',OMP_NUM_THREADS='2')
import json,subprocess,numpy as np,soundfile as sf,os
from scipy import signal
from concurrent.futures import ThreadPoolExecutor
SR=48000;DUR=53.6;N=int(SR*(DUR+2));r=np.random.default_rng(1592);TAU=2*np.pi
def bp(x,a,b,o=2):return signal.sosfilt(signal.butter(o,[a,b],'band',fs=SR,output='sos'),x,axis=0)
def lp(x,f,o=2):return signal.sosfilt(signal.butter(o,f,'low',fs=SR,output='sos'),x,axis=0)
def hp(x,f,o=2):return signal.sosfilt(signal.butter(o,f,'high',fs=SR,output='sos'),x,axis=0)
def pan(x,p):a=(p+1)*np.pi/4;return np.stack([x*np.cos(a),x*np.sin(a)],1)*1.414
def put(d,x,t,g=1.):
    i=int(t*SR);
    if i<0:x=x[-i:];i=0
    n=min(len(x),len(d)-i)
    if n>0:d[i:i+n]+=x[:n]*g
def dec(p):
    c='ir_'+os.path.basename(p).replace(' ','_')+'.wav'
    if not os.path.exists(c):subprocess.run(['ffmpeg','-loglevel','error','-y','-i',p,'-ar',str(SR),'-ac','2',c],check=True)
    return sf.read(c,always_2d=True)[0]
IR='/Library/Audio/Impulse Responses/Apple/';hall=dec(IR+'01 Large Spaces/02 Halls/03.9s Prince Hall One-OST.SDIR');hall/=np.sqrt((hall**2).sum(0)).mean()
stage=dec(IR+'02 Medium Spaces/01 Rooms/02.6s Hansa Studio-OST.SDIR');stage/=np.sqrt((stage**2).sum(0)).mean()
def rev(x,ir=hall):return np.stack([signal.fftconvolve(x[:,c],ir[:,c])[:len(x)] for c in(0,1)],1)
# 실제 큰북과 팀파니 녹음. 느리게 돌려 더 큰 북으로 만들고, 한 번 칠 때마다 다른 녹음과 빠르기를 쓴다
VS=os.path.abspath('../../../../20261219_에이전트 리더의 탄생/V20.1/assets/orchestra')+'/'
def raw(f):
    x,q=sf.read(VS+f,always_2d=True);x=x[:,:2] if x.shape[1]>1 else np.repeat(x,2,1);m=np.abs(x).max();o=int(np.argmax(np.abs(x).max(1)>m*.05));return hp(x[max(0,o-40):int(o+5*q)],28)/m
BD,TA,TB=raw('BDrumNewhit_v2_rr1_Sum.wav'),raw('Timpani3_Hit_v3_rr1_Sum.wav'),raw('Timpani4_Hit_v4_rr1_Sum.wav')
CR=raw('crash_hit_mp_loose.wav')
def spin(x,k,sec):
    n=min(int(sec*SR),int(len(x)/k)-2);p=np.arange(n)*k*44100/SR;p=p[p<len(x)-2];return np.stack([np.interp(p,np.arange(len(x)),x[:,c]) for c in(0,1)],1)*np.clip((len(p)-np.arange(len(p)))/(.3*SR),0,1)[:,None]
def skin(v,mid=False):
    """북잽이 한 사람이 한 번 친 소리. 세게 칠수록 채 소리가 밝아진다."""
    src=(BD,TB,BD,TA)[r.integers(4)];k=(r.uniform(1.15,1.75) if src is BD else r.uniform(.9,1.3)) if mid else (r.uniform(.62,.92) if src is BD else r.uniform(.42,.60))
    x=spin(src,k,1.0 if mid else 2.6);u=np.arange(len(x))/SR;x=x*(np.exp(-u/(.28 if mid else .95)))[:,None];x=x+hp(x,900)*(1.2+3.2*v*v);return np.tanh(x*(1+1.1*v))*v*.62
# 대북: 가죽 막의 비조화 진동, 채가 닿는 소리, 통 울림
def drum(v,f0=52,dec_=1.25,br=1.):
    n=int(SR*2.8);t=np.arange(n)/SR;o=np.zeros(n)
    for q,a,d in((1,1,1),(1.594,.55,.55),(2.136,.38,.42),(2.296,.25,.36),(2.653,.22,.30),(2.918,.17,.26),(3.6,.12,.2),(4.15,.08,.16)):
        f=f0*q*r.uniform(.992,1.008);ph=TAU*(f*t+f*.55*v*.05*(1-np.exp(-t/.05)));o+=a*(1 if q==1 else .5+.7*v)*np.exp(-t/(dec_*d*.62))*np.sin(ph)
    k=int(SR*.9);nz=r.standard_normal(k);u=t[:k];o[:k]+=bp(nz,180,900)*np.exp(-u/.022)*1.3*v*br+bp(nz,1200,5200)*np.exp(-u/.006)*.9*v*v*br+lp(nz,140)*np.exp(-u/.12)*2.2
    return np.tanh(o*(.7+.5*v))*v
def rim(v):
    n=int(SR*.25);t=np.arange(n)/SR;return(sum(a*np.sin(TAU*f*r.uniform(.98,1.02)*t)*np.exp(-t/d) for f,a,d in((410,.7,.035),(965,.6,.022),(1730,.35,.014)))+bp(r.standard_normal(n),1500,7000)*np.exp(-t/.005)*.6)*v
def gong(v):
    n=int(SR*6);t=np.arange(n)/SR;o=np.zeros(n)
    for i in range(46):f=92*(1+i*.61+r.uniform(-.2,.2))**1.02;o+=r.uniform(.4,1)/(1+i*.09)*np.sin(TAU*f*t+r.uniform(0,6))*(1-np.exp(-t/(.015+.012*i)))*np.exp(-t/(3.2/(1+i*.06)))
    return o*.055*v
# 쇠를 내려치는 소리: 두꺼운 쇳덩이의 비조화 배음
def anvil(v):
    n=int(SR*2.2);t=np.arange(n)/SR;b=r.uniform(.97,1.03);o=np.zeros(n)
    for f,a,d in((212,.9,.30),(347,.8,.42),(561,.9,.55),(823,.8,.50),(1187,.7,.62),(1694,.6,.45),(2311,.55,.38),(3127,.4,.26),(4290,.3,.18),(5630,.2,.12)):
        for k in(-1,1):o+=.5*a*np.sin(TAU*f*b*(1+k*.0016)*t+r.uniform(0,6))*np.exp(-t/d)
    o+=bp(r.standard_normal(n),900,9000)*np.exp(-t/.007)*2.2+bp(r.standard_normal(n),120,500)*np.exp(-t/.05)*2.;return np.tanh(o*.55)*v
# 발소리: 갑옷 입은 수십 명이 한 박에 딛는다. 조금씩 어긋난다
def step(v):
    n=int(SR*.6);o=np.zeros((n,2));t=np.arange(n)/SR
    for q in range(26):
        d=int(abs(r.normal(0,.016))*SR);m=n-d;tt=t[:m];x=lp(r.standard_normal(m),r.uniform(180,420))*np.exp(-tt/.05)*2.4+bp(r.standard_normal(m),500,3200)*np.exp(-tt/.022)*.28+bp(r.standard_normal(m),3500,9000)*np.exp(-tt/.05)*.05;o[d:]+=pan(x,r.uniform(-.9,.9))*r.uniform(.5,1)
    return o*.20*v
def sub(v):
    n=int(SR*2.4);t=np.arange(n)/SR;return np.tanh(1.6*np.sin(TAU*(31*t+34*.09*(1-np.exp(-t/.09))))*np.exp(-t/.75)*(1-np.exp(-t/.003)))*v
def rise(v):
    n=int(SR*1.6);t=np.arange(n)/SR;u=t/1.6;x=r.standard_normal((n,2));return(bp(x,200,1200)*(1-u)[:,None]+bp(x,900,7000)*u[:,None])*(u**2.6)[:,None]*v*.5
H=json.load(open('hits.json'));dry,wet=np.zeros((N,2)),np.zeros((N,2));far=np.zeros((N,2))
for t,v,d,k in H:
    if k=='gong':x=pan(gong(v),.1);put(dry,x,t,.55);put(wet,x,t,.4);continue
    if k=='anvil':x=pan(anvil(v),r.uniform(-.5,.5));put(dry,x,t,.26);put(wet,x,t,.34);continue
    if k=='step':x=step(v);put(dry,x,t,.60);put(wet,x,t,.30);continue
    if k=='sub':put(dry,pan(sub(v),0),t,.62);continue
    if k=='rise':x=rise(v);put(dry,x,t,.5);put(wet,x,t,.4);continue
    if k=='rim':x=pan(rim(v),r.uniform(-.6,.6));put(dry,x,t+r.uniform(-.004,.004),.30);put(wet,x,t,.16);continue
    m=k=='mid';lay=(6 if d>.9 else 3 if d>.6 else 1) if not m else 2
    for q in range(lay):
        x=.42*drum(min(1.2,v)*(1 if q==0 else .7),(r.uniform(88,118) if m else (44 if d>.9 else 52)*(1+.12*q)+r.uniform(-1,1)),(.55 if m else 1.3),1.2 if m else 1.)
        ps=(0 if q==0 and not m else r.uniform(-.6,.6));p=pan(x,ps);w=skin(min(1.25,v*10**r.normal(0,.05)),m);L_=max(len(p),len(w));p=np.pad(p,((0,L_-len(p)),(0,0)));p[:len(w)]+=w*np.array([np.cos((ps+1)*np.pi/4),np.sin((ps+1)*np.pi/4)])*1.6;tt=t+r.normal(0,.004)+(0 if q==0 else abs(r.normal(0,.014)));g=(.95 if q<3 else .6) if not m else .40
        put(far,p,tt,g*(1-d)**1.3*.62);put(dry,p,tt,g*d**1.2);put(wet,p,tt,g*.42)
far=lp(far,420,2);far=rev(far)*1.75+far*.16 # 먼 북: 높은 소리는 해무에 먹히고 울림만 온다
for t,v in((25.6,.5),(32.0,.6),(36.8,.7),(41.6,.85),(46.4,1.2)):
    x=spin(CR,.72,6.5);put(dry,x,t-.012,.30*v);put(wet,x,t,.35*v)
# 컷이 바뀌는 강세에는 채가 가죽을 때리는 맑은 소리를 여러 사람 몫으로 겹친다
ck=np.zeros((N,2))
for t,v in((19.2,.75),(25.6,.8),(32.0,.95),(36.8,1.1),(41.6,1.3),(46.4,2.0)):
    for q in range(9):
        x=hp(skin(1.2,True),1300,2);x=x*np.array([1+r.uniform(-.7,.7),1+r.uniform(-.7,.7)]);put(ck,x,t+abs(r.normal(0,.007)),.55*v)
    for q in range(2):put(ck,pan(rim(1.1),r.uniform(-.5,.5)),t+abs(r.normal(0,.006)),.5*v)
ck=ck+rev(ck,stage)*.35+rev(ck)*.2
drums=dry*.8+rev(hp(wet,45),stage)*.55+rev(hp(wet,60))*.40+far
# 바다
w=dec('/Library/Application Support/Logic/Alchemy Samples/Sound Effects/Ambience Nature/Crystal Clear Waves.wav');xf=SR*3;W=np.zeros((N,2));step=len(w)-xf;e=np.ones(len(w));e[:xf]=np.sin(np.linspace(0,np.pi/2,xf));e[-xf:]=np.cos(np.linspace(0,np.pi/2,xf))
for i in range(3):put(W,w*e[:,None],i*step/SR-4*(i==0)*0)
W/=np.sqrt((W**2).mean());we=np.sqrt(np.convolve((W**2).mean(1),np.ones(SR//2)/(SR//2),'same')+1e-4);W/=(we**.75)[:,None];tt=np.arange(N)/SR
fm=np.where(tt<25.6,tt,tt+4.8) # 악보와 그림의 시각은 노 클로즈업을 빼기 전 기준
env=lambda P:np.interp(fm,[p[0] for p in P],[p[1] for p in P])[:,None]
bn=lp(r.standard_normal((N,2)),260,1);bn/=np.sqrt((bn**2).mean());sw=(.6+.4*np.sin(TAU*tt/6.4-1))[:,None]
sea=(lp(hp(W,120),5200)*.036+bn*.026*sw)*env([(0,0),(2.5,1),(17,1),(19.2,1.5),(25.6,1.7),(30.4,1.0),(41.6,.8),(51,.7),(55,.6),(57,0)])
# 노: 꽂힘, 떠오름, 떨어지는 방울(물방울 소리는 공기방울의 공명이라 끝이 살짝 올라간다)
fol=np.zeros((N,2))
def splash(v,l=.5,f=(300,4200)):
    n=int(SR*l*2.2);t=np.arange(n)/SR;return bp(r.standard_normal(n),*f)*(1-np.exp(-t/.02))*np.exp(-t/(l*.42))*v+lp(r.standard_normal(n),260)*np.exp(-t/.09)*v*1.6
def plink(v):
    n=int(SR*.07);t=np.arange(n)/SR;f=np.exp(r.uniform(np.log(900),np.log(4600)));return np.sin(TAU*(f*t+f*r.uniform(.5,2.2)*t*t))*np.exp(-t/r.uniform(.006,.018))*v*(1-np.exp(-t/.0008))
lev=lambda t:float(np.interp(t,[0,9,14,19.1,19.2,25.5,30.4,30.5,36.8,46.4,55],[0,.06,.22,.35,1,1,1,.55,.45,.25,.1]))
def stroke(t0,k,s=1.):
    for q in range(5):put(fol,pan(splash(.10*k,.42),r.uniform(-.7,.7)),t0+r.uniform(-.05,.05))
    for q in range(4):put(fol,pan(splash(.055*k,.7,(700,6500)),r.uniform(-.7,.7)),t0+1.36*s+r.uniform(-.06,.06))
    for q in range(int(150*min(1,k*1.2))):put(fol,pan(plink(r.uniform(.008,.05)*k),r.uniform(-.85,.85)),t0+(1.75+r.exponential(.42))*s)
for i in range(3,17):
    t=i*3.2
    if 25<t<30:continue
    stroke(t if t<25.6 else t-4.8,lev(t+.01))
# 나무 삐걱임
def creak(v):
    n=int(SR*r.uniform(.5,.9));t=np.arange(n)/SR;f=r.uniform(38,60)*(1+.5*np.sin(np.pi*t/t[-1]));p=(np.cumsum(f)/SR)%1;x=np.exp(-p*14)-.07;return(bp(x,260,900)+bp(x,1100,1900)*.6)*np.clip(np.sin(np.pi*t/t[-1]),0,1)**1.5*v
for i in(4,5,6,7,10,11,12,13,14,15):
    t=i*3.2;l_=lev(t+.01);t-=4.8*(t>25.6);put(fol,pan(creak(.8*l_+.05),r.uniform(-.5,.5)),t+.35+r.uniform(0,.3));put(fol,pan(creak(.5*l_),r.uniform(-.5,.5)),t+1.9)
fol+=rev(fol)*.22
# 나각: 입술 떨림으로 우는 소라 나팔
def conch(d,f0,f1,v):
    n=int(SR*d);t=np.arange(n)/SR;g=np.clip(t/.55,0,1);f=f0*.94+(f1-f0*.94)*g*g*(3-2*g);f=f*(1+.006*np.sin(TAU*4.6*t)*np.clip((t-.8)/1,0,1));ph=TAU*np.cumsum(f)/SR;e=np.clip(t/.35,0,1)**1.5*np.clip((d-t)/.7,0,1);b=e*(.8+.2*np.sin(TAU*.7*t));o=sum(np.sin(k*ph)*b**(1+k*.35)/k**1.05 for k in range(1,14));return(bp(o,120,1500)+bp(r.standard_normal(n),300,1400)*.05*e)*v
cn=np.zeros((N,2))
# 남성 합창은 voices.py가 만들어 둔다
VJ=json.load(open('voices.json'));vox=np.load('choir.npy').astype(float)[:N];vox=np.pad(vox,((0,N-len(vox)),(0,0)))
vox=hp(vox,55);vox=vox*.55+rev(hp(vox,110),stage)*.40+rev(hp(vox,130))*.60;vox*=.16/np.sqrt(np.convolve((vox**2).sum(1)/2,np.ones(SR//4)/(SR//4),'same').max())
# 포효: 낮은 톱니파 묶음의 어두운 문이 열렸다 닫힌다
brm=np.zeros((N,2))
for t0,root,v in VJ['braam']:
    n=int(SR*3.6);t=np.arange(n)/SR;o=np.zeros((n,2))
    for m,g in((root,1),(root+12,.9),(root+19,.5),(root+24,.4)):
        for c in(-14,-6,0,7,13):f=440*2**((m-69+c/100)/12)*(1-.04*np.exp(-t/.05));o+=pan(((np.cumsum(f)/SR+r.uniform())%1)*2-1,c/16)*g*.2
    dk,md,br_=lp(o,170),lp(o,650),lp(o,2600);k=(np.clip(t/.05,0,1)*np.exp(-t/.8))[:,None];y=np.tanh((dk*1.2+md*k*1.1+br_*k**2*1.0)*1.7)*(np.clip(t/.02,0,1)*np.exp(-t/1.25)*np.clip((3.6-t)/.4,0,1))[:,None];put(brm,y,t0,v)
brm=brm*.20+rev(hp(brm,60))*.10
for t,d,a,b,v,p in((10.6,3.3,110,146.8,.10,-.35),(14.0,2.0,146.8,146.8,.13,-.2),(32.1,3.6,146.8,220,.14,.5),(41.8,3.8,146.8,146.8,.13,-.4),(42.2,3.6,220,220,.09,.5)):put(cn,pan(conch(d,a,b,v),p),t)
cn=lp(cn,1300)*.5+rev(cn)*.95
# 악기: (크기, 가까운 소리, 스튜디오 울림, 공연장 울림). 금관은 뒤, 현은 앞에 앉는다
G=dict(low=(.95,.8,.30,.30),hi=(.50,.6,.35,.55),ost=(1.10,.85,.38,.22),horns=(1.05,.5,.50,.60),tbn=(.72,.65,.45,.42),tuba=(.50,.75,.35,.30),tpt=(.60,.55,.45,.55),stac=(.85,.7,.45,.34),brass=(.42,.5,.45,.5),hornst=(1.05,.6,.50,.45),tbnst=(1.55,.78,.42,.30),tubast=(1.15,.8,.38,.26),daegeum=(.24,.40,.25,1.0),trem=(.34,.5,.4,.6))
OZ=np.load('orc.npz')
def stem(k):
    x=OZ_[k];g,a,b,c=G[k];x=np.pad(x,((0,max(0,N-len(x))),(0,0)))[:N].astype(float);x=hp(x,140 if k in('ost','hi') else 32)
    pk=np.sqrt(np.percentile(np.convolve((x**2).sum(1)/2,np.ones(SR//4)/(SR//4),'same')[x.any(1)],99.5))+1e-9;x=x/pk*.16*g
    if k in('tbnst','tubast','tbn','brass'):x=x*.72+np.tanh(x*6)/6*.42 # 세게 분 금관의 거친 배음
    return x*a+rev(hp(x,90),stage)*b+rev(hp(x,130))*c
OZ_={k:OZ[k] for k in G if k in OZ.files}
with ThreadPoolExecutor(5) as ex:SX=dict(zip(OZ_,ex.map(stem,list(OZ_))))
SU=('low','hi','horns','tbn','tuba','tpt','brass','trem');orc=sum(SX[k] for k in SX if k not in SU);sus=sum(SX[k] for k in SX if k in SU)
np.save('parts.npy',np.array([drums,orc,sus,vox,brm,sea,fol,cn,ck],'f4'))
exec(open('master.py').read())
