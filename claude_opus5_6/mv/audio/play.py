"""연주 엔진. score.json의 음을 녹음된 악기 소리로 연주해 orc.npy와 choir.npy를 낸다.
기계처럼 들리지 않게 하는 규칙:
1. 한 음을 연주자 둘 이상이 낸다. 저마다 다른 녹음(가까운 음높이의 다른 테이크)을 쓰고, 바로 앞에서 쓴 녹음은 피한다.
2. 시작 시각, 세기, 음정이 사람만큼 어긋난다. 악단 전체의 박도 컷 사이에서 조금 밀리고 당겨진다.
3. 세기가 변하면 음량만이 아니라 음색(여리게 분 녹음과 세게 분 녹음의 비율)이 변한다."""
import os;os.environ.update(VECLIB_MAXIMUM_THREADS='1',OMP_NUM_THREADS='1')
import json,zlib,numpy as np,soundfile as sf
from functools import lru_cache
from multiprocessing import Pool
from scipy import signal
from scipy.ndimage import map_coordinates
SR=48000;DUR=50.21;N=int(SR*(DUR+3));TAU=2*np.pi
CUT=[0,19.2,25.6,32.0,36.8,41.6,46.4,60]
def flex(t):
    """악단의 박. 컷에서는 정확히 맞고 그 사이에서 최대 14밀리초쯤 흔들린다."""
    a=max(c for c in CUT if c<=t+1e-6);b=min(c for c in CUT if c>t+1e-6);u=(t-a)/(b-a);return t+np.sin(np.pi*u)*(.009*np.sin(a*7.3+u*5.1)-.006*np.sin(a*3.1+u*11.7))
def shelf(x,f,db):
    y=signal.sosfilt(signal.butter(1,f,'high',fs=SR,output='sos'),x,axis=0);return x+y*(10**(db/20)-1)
BANK={}
for r in json.load(open('bank.json')):BANK.setdefault(r['k'],[]).append(r)
@lru_cache(64)
def load(p):
    x,s=sf.read(p,always_2d=True);x=x[:,:2] if x.shape[1]>1 else np.repeat(x,2,1);return x.astype('f4'),s
def long_(p,s,need,on):
    """녹음보다 긴 음은 고르게 울리는 구간을 겹쳐 이어 붙인다."""
    x,_=load(p);x=x[int(max(0,on-.004)*s):];L=len(x);need=int(need*s)
    if need<L*.86:return x
    a,b=int(L*.30),int(L*.74);xf=int(.28*s);o=x[:b].copy();w=np.sin(np.linspace(0,np.pi/2,xf))[:,None]
    while len(o)<need+xf:
        seg=x[a:b].copy();m=o[-xf:]*w[::-1]+seg[:xf]*w;o=np.concatenate([o[:-xf],m,seg[xf:]])
    return o
def voice(rec,m,d,rng,rel=.12,start=0.,cents=0.,vib=0.,bend=None,at=.004):
    """녹음 하나를 음높이 m으로 d초 연주한다."""
    r=2**((m-rec['root'])/12)*rec['sr']/SR;n=int((d+rel)*SR);t=np.arange(n)/SR
    k=np.cumsum(rng.standard_normal(n//4800+3));k-=k.mean();k/=(np.abs(k).max()+1e-9);c=cents+3.5*np.interp(t,np.arange(len(k))*.1,k)
    if vib:c=c+vib*np.sin(TAU*(rng.uniform(4.5,5.6)*t+.12*np.sin(TAU*.7*t))+rng.uniform(0,6))*np.clip((t-.25)/.7,0,1)
    if bend is not None:c=c+bend(t)
    pos=np.cumsum(r*2**(c/1200));x=long_(rec['p'],rec['sr'],pos[-1]/rec['sr']+start+.05,rec['on']);pos+=start*rec['sr'];pos=np.minimum(pos,len(x)-2)
    o=np.stack([map_coordinates(x[:,q],[pos],order=3,mode='nearest') for q in(0,1)],1)/(rec['rms']+1e-6)*.12
    end=(len(x)-3)/rec['sr'];e=np.clip(t/at,0,1)*np.clip((d+rel-t)/rel,0,1)**1.4;return o*e[:,None]
def pick(k,m,rng,mem,span=3.6):
    c=[r for r in BANK[k] if abs(r['root']-m)<=span] or sorted(BANK[k],key=lambda r:abs(r['root']-m))[:2]
    f=[r for r in c if r['p'] not in mem[-2:]] or c;w=np.array([1/(1+.35*abs(r['root']-m)) for r in f]);r=f[rng.choice(len(f),p=w/w.sum())];mem.append(r['p']);return r
def pan(x,p):a=(p+1)*np.pi/4;m=x.mean(1,keepdims=True);w=x*.55+m*.45;return w*np.array([np.cos(a),np.sin(a)])*1.414
def put(o,x,t):
    i=int(t*SR)
    if i<0:x=x[-i:];i=0
    n=min(len(x),len(o)-i)
    if n>0:o[i:i+n]+=x[:n]
# 악기 배치: (여리게, 세게, 자리, 연주자 수, 늦게 울리는 정도, 최대 이조)
ST=dict(hornst=('horn.st.mf','horn.st.f',-.38,3,.004,3.6),tbnst=('tbn.st.mf','tbn.st.f',.30,3,0,3.6),tubast=('tuba.st.mf','tuba.st.f',.12,2,-.006,4.2))
SU=dict(horns=('horn.mf','horn.f',-.36,2,.004,2.6),tbn=('tbn.mf','tbn.f',.30,2,0,2.6),tuba=('tuba.mf','tuba.mf',.12,1,-.012,3),tpt=('tpt.mf','tpt.f',.22,2,.002,2.6))
def curve(st):
    c=st.get('cc11') or []
    return (lambda t:np.interp(t,[q['t'] for q in c],[q['val']/127 for q in c])) if c else (lambda t:np.full_like(t,.85) if hasattr(t,'shape') else .85)
def part(a):
    name,st=a;rng=np.random.default_rng(zlib.crc32(name.encode()));o=np.zeros((N,2),'f4');NT=sorted(st['notes'],key=lambda q:(q['t'],q['note']));cc=curve(st);mem={};G=lambda k:mem.setdefault(k,[]);last={}
    bar=lambda t:1+.05*np.sin(t*1.7)+.03*np.sin(t*4.1) # 악구마다 조금씩 다른 숨
    for z in NT:
        t,d,m=z['t'],z['dur'],z['note'];v=min(1.,z['vel']/122)*bar(t);T=flex(t)
        if name in ST:
            lo,hi,p,pl,lag,sp=ST[name]
            while m>74:m-=12
            for q in range(pl):
                k=hi if rng.random()<np.clip((v-.45)*2.2,0,.92) else lo;r=pick(k,m,rng,G((k,m)),sp);x=voice(r,m,min(d*rng.uniform(1.0,1.35),r['len']*.8),rng,.10,rng.uniform(0,.006),rng.normal(0,6))
                x=shelf(x,1600,(v-.8)*9+rng.normal(0,1.2));put(o,pan(x,p+(q-1)*.10)*v**1.4*10**(rng.normal(0,.09))/pl**.5,T+lag+rng.normal(.004,.008))
        elif name=='stac':
            for k,mm,p in(('horn.st.f',m if m>47 else m+12,-.35),('tbn.st.f',m if m<68 else m-12,.28)):
                if not 38<=mm<=74:continue
                r=pick(k,mm,rng,G((k,mm)),3.6);x=shelf(voice(r,mm,d*rng.uniform(1.,1.3),rng,.10,rng.uniform(0,.006),rng.normal(0,6)),1600,(v-.8)*8+rng.normal(0,1));put(o,pan(x,p)*v**1.4*10**rng.normal(0,.08)*.6,T+rng.normal(.005,.008))
        elif name in SU or name=='brass':
            for (lo,hi,p,pl,lag,sp) in ([SU[name]] if name in SU else [SU['horns'],SU['tbn'],SU['tpt']]):
                if name=='brass':
                    if lo[0]=='h' and not 46<=m<=70 or lo[:3]=='tbn' and not 38<=m<=60 or lo[:3]=='tpt' and m<62:continue
                for q in range(pl):
                    r=pick(lo,m,rng,G((lo,m)),sp);rh=min(BANK[hi],key=lambda y:abs(y['root']-r['root']));pr=last.get((name,q));bd=None
                    if pr and .0<=t-pr[1]<.12 and 0<abs(pr[0]-m)<=5 and name in('horns','tpt'):bd=lambda u,s=np.sign(pr[0]-m):s*70*np.exp(-u/.035) # 앞 음에서 미끄러져 들어온다
                    c=rng.normal(0,5);tt=T+lag+rng.normal(.006,.010);n=int((d+.22)*SR);u=np.arange(n)/SR;s=rng.integers(1<<30)
                    X=[voice(w,m,d,np.random.default_rng(s),.22,0,c,(5 if name=='horns' else 7 if name=='tpt' else 0),bd,.018) for w in((r,rh) if hi!=lo else (r,))]
                    # 세게 내고 물러났다가 다시 부푼다
                    sh=1.0*np.exp(-u/.16)*.35+.74+.30*np.clip(u/max(d,.3),0,1)**1.6 if d>.9 else 1.05+.15*np.exp(-u/.12);lv=np.clip(v*cc(T+u)*sh,0,1.25)
                    if len(X)==2:b=np.clip((lv-.38)/.5,0,1);y=X[0]*(np.cos(b*np.pi/2)*lv)[:,None]+X[1]*(np.sin(b*np.pi/2)*lv*1.15)[:,None]
                    else:y=X[0]*lv[:,None]
                    put(o,pan(y,p+(q-.5)*.16*(pl>1))*(.55 if name=='brass' else 1)/pl**.5,tt);last[(name,q)]=(m,t+d)
        elif name=='ost':
            i=round(t/.2);up=i%2;ac=(1.18 if i%8==0 else 1.08 if i%8 in(3,6) else .84)*(1 if up else .95) # 활을 내리고 올리는 차이
            for k,mm,p,g in(('vc.sp',m-12 if m>=49 else m,.28,1.15),('va.sp',m if m>=50 else m+12,.10,.9),('vn.sp',m+12 if m<62 else m,-.32,.62*np.clip((v-.6)*3,.25,1))):
                for q in range(2):
                    r=pick(k,mm,rng,G((k,mm)),4.6);x=voice(r,mm,.17+rng.uniform(0,.05),rng,.16,rng.uniform(0,.008),rng.normal(0,7),at=.003);x=shelf(x,2200,(v*ac-.8)*8+(0 if up else 1.2)+rng.normal(0,1));put(o,pan(x,p+rng.uniform(-.12,.12))*g*v*ac*10**rng.normal(0,.07)*.7,T+rng.normal(.002,.010))
        elif name in('low','hi'):
            for k,g,q in(('str',.9,0),('str',.6,1),('vc.mf' if m<60 else 'vn.mf',.7,0)):
                mm=m if k!='vc.mf' or m>=33 else m+12
                r=pick(k,mm,rng,G((k,mm)),4.5);n=int((d+.5)*SR);u=np.arange(n)/SR;tt=T+rng.normal(.0,.014)
                x=voice(r,mm,d,rng,.5,0 if d>1 else .05,rng.normal(0,6),6 if k!='str' else 0,None,.10 if name=='low' and d>2 else .05);lv=v*cc(T+u)
                b=lv*(1 if d<1 else .82+.22*np.sin(np.pi*np.clip(u/d,0,1)));put(o,pan(x,(.25 if m<55 else -.3)*(1 if q else .6)+rng.uniform(-.1,.1))*g*b[:,None],tt)
        elif name=='trem':
            for k in('vn.tr','vn.tr','str'):
                r=pick(k,m,rng,G((k,m)),12 if k=='vn.tr' else 4);n=int((d+.4)*SR);u=np.arange(n)/SR;x=voice(r,m,d,rng,.4,rng.uniform(.3,1.5),rng.normal(0,9),at=.15)
                if k=='str':x=x*(.55+.45*np.sin(TAU*np.cumsum(9.5+rng.normal(0,.6)*np.sin(u*3))/SR))[:,None]*.6
                put(o,pan(x,rng.uniform(-.5,.2))*(v*cc(T+u))[:,None]*.7,T+rng.normal(0,.02))
        elif name=='daegeum':
            r=pick('flute',m,rng,G('f'),12);n=int((d+.35)*SR);u=np.arange(n)/SR;w=min(1,d/1.5)
            f=lambda q:-110*np.exp(-q/.07)+w*42*np.sin(TAU*(4.4*q+.25*q*q/2))*np.clip((q-.45)/.8,0,1)-60*np.clip((q-d*.86)/.3,0,1) # 추성, 농현, 퇴성
            x=voice(r,m,d,rng,.35,.08,0,0,f,.05);b=signal.sosfilt(signal.butter(2,[700,5200],'band',fs=SR,output='sos'),rng.standard_normal(n))*(.10*np.exp(-u/.10)+.022)*np.clip((d+.35-u)/.3,0,1)*np.clip(u/.02,0,1)
            put(o,(pan(x,.2)+b[:,None]*.5)*(v*cc(T+u)*1.3)[:,None],T)
    return name,o
# 남성 합창: 실제 성악가의 '아'와 '오'를 여러 사람 몫으로 나눠 부른다. 낮게 옮겨 몸집 큰 목소리가 된다
AH=[r for r in BANK['tom'] if 'Ahh' in r['p']];OH=[r for r in BANK['tom'] if ' Oh ' in r['p'].split('/')[-1]]
def sing(a):
    i,(t,d,m,k,v)=a;rng=np.random.default_rng(9000+i);sh=d<.7;T=flex(t);men=6 if sh else 7;rel=.16 if sh else .42;n=int((d+rel)*SR)+int(.12*SR);o=np.zeros((n,2));src=AH+OH[:2] if k=='a' else OH;mem=[]
    c=sorted(src,key=lambda r:abs(r['root']-m-5))[:5]
    for q in range(men):
        r=c[(q+int(rng.integers(3)))%len(c)];dl=abs(rng.normal(0,.013 if sh else .035));vb=0 if sh else rng.uniform(8,20);fall=(lambda u:-190*np.clip(u/d-.45,0,2)**1.5+70*np.exp(-u/.04)) if sh else (lambda u:-55*np.exp(-u/.09))
        x=voice(r,m,d*rng.uniform(.9,1.05),rng,rel,rng.uniform(0,.05) if sh else rng.uniform(.02,.4),rng.normal(0,11),vb,fall,.012 if sh else .09)
        j=int(dl*SR);x=pan(x,rng.uniform(-.85,.85))*10**rng.normal(0,.10);L=min(len(x),n-j);o[j:j+L]+=x[:L]
    u=np.arange(n)/SR
    if sh:
        b=signal.sosfilt(signal.butter(2,[450,3800],'band',fs=SR,output='sos'),rng.standard_normal((n,2)),axis=0)*(np.exp(-u/.05)*.16)[:,None];o=np.tanh((o+b)*2.6)/1.7
    else:o*=(.80+.25*np.clip(u/d,0,1))[:,None]
    return T,(o*v/men**.5).astype('f4')
if __name__=='__main__':
    S=json.load(open('score.json'))['stems'];V=json.load(open('voices.json'))['vox'];ch=np.zeros((N,2),'f4')
    with Pool(6) as p:
        a=p.imap_unordered(part,sorted(S.items(),key=lambda q:-len(q[1]['notes'])));b=p.imap_unordered(sing,list(enumerate(V)),3);R=dict(a)
        for T,x in b:put(ch,x,T)
    np.savez('orc.npz',**R);np.save('choir.npy',ch);print({k:round(float(np.abs(x).max()),3) for k,x in R.items()},'choir',np.abs(ch).max())
