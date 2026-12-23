"""힉스필드(ElevenLabs Music v2.5)로 만든 두 곡을 영상 컷에 맞춰 잇고, 북과 노와 바다 소리(parts.npy)를 얹어 마스터를 낸다."""
import numpy as np,soundfile as sf
from scipy import signal
from scipy.ndimage import maximum_filter1d as mf,uniform_filter1d as uf
SR=48000;DUR=53.6;N=int(SR*(DUR+2));tt=np.arange(N)/SR
def lp(x,f,o=2):return signal.sosfilt(signal.butter(o,f,'low',fs=SR,output='sos'),x,axis=0)
def hp(x,f,o=2):return signal.sosfilt(signal.butter(o,f,'high',fs=SR,output='sos'),x,axis=0)
env=lambda P:np.interp(tt,[p[0] for p in P],[p[1] for p in P])[:,None]
def place(x,s):
    """곡의 s초가 영상의 0초가 되게 옮긴다."""
    y=x[int(s*SR):][:N];return np.pad(y,((0,N-len(y)),(0,0)))
A=sf.read('hf/a.wav')[0];B=sf.read('hf/b.wav')[0]
# A에는 32초 뒤로 뜻 모를 합창이 있다. 보컬 분리로 악기만 남긴 판(a_nv)으로 31초부터 갈아탄다. 줄어든 만큼 살짝 올린다
LAG=0;An=np.roll(sf.read('hf/a_nv.wav')[0],-LAG,0);n_=min(len(A),len(An));A,An=A[:n_],An[:n_];k_=np.interp(np.arange(n_)/SR,[31.0,31.3],[0,1])[:,None];A=A*(1-k_)+An*k_*1.06
SA=.36;SB=.85     # 곡을 당기는 시간. 두 곡 모두 75 BPM이라 이 값 하나로 컷이 모두 맞는다
HIT=48.30         # A의 마지막 한 타가 시작되는 시각. 영상의 46.4초로 옮긴다
a=place(A,SA);last=place(A,HIT-46.4)
# 마지막 한 타: 그 앞 네 박을 덜어 내고 46.4초에 떨어지게 한다
w=env([(0,0),(46.372,0),(46.392,1),(60,1)]);a=a*(1-w)+last*w
b=place(B,SB)
# 도입: 해무 속 먼 북과 피리(B). 처음에는 멀고 어둡다가 용머리가 스치는 12.8초에 가까워진다
far=lp(b,900,1);near=env([(0,.12),(5,.35),(6.3,.5),(11,.8),(12.7,1),(60,1)])
b=(far*(1-near)+b*near)*env([(0,0),(.25,.12),(4,.30),(6.4,.26),(12.7,.42),(14,.46),(17,.30),(18.7,0),(60,0)])
a*=env([(0,1.0),(10,1.1),(14,1.1),(18.9,1.0),(19.2,1.05),(19.9,1.35),(25.4,1.4),(25.6,1.05),(41.5,1),(41.6,1.05),(60,1.05)])
drums,orc,sus,vox,brm,sea,fol,cn,ck=np.load('parts.npy').astype(float)
sh=hp(sea,2500);se=np.abs(sh).max(1)
sea=sea-sh*(1-uf(np.minimum(1,uf(se,SR//2)*np.where(tt<18.8,1.7,2.1)/np.maximum(mf(se,481),1e-6)),481))[:,None]
for c in(13.68,14.49):sea-=hp(sea,2000)*(.62*np.exp(-((tt-c-.01)/.05)**4))[:,None]
drums=hp(drums,40)-.45*lp(drums,75)
# 북: 도입에서는 다가오고, 본편에서는 컷이 바뀌는 첫 타만 앞에 세운다
cut=np.full(N,.16)
for c in(19.2,25.6,32.,36.8,41.6,46.4):cut=np.maximum(cut,np.where(tt<c-.02,0,np.exp(-np.maximum(tt-c-.35,0)/.45)))
cut=np.where(tt<18.9,1,cut);D=drums*uf(cut,480)[:,None]*env([(0,.85),(5,.75),(9,.55),(16,.45),(19,.42),(60,.42)])*.55;D=hp(D,45)
W=(sea+fol*.9*env([(0,.5),(19,.5),(19.2,1),(60,1)]))*env([(0,.45),(8,.6),(19.2,.75),(25.6,.42),(46.4,.42),(60,.45)])*.8
M=a+b;M=hp(M,28)
# 좌우로 너무 퍼진 낮은 소리는 가운데로 모으고, 옆 소리는 조금 줄여 중심을 세운다
s=(M[:,0]-M[:,1])/2;m=M.mean(1);s=signal.sosfiltfilt(signal.butter(1,140,'high',fs=SR,output='sos'),s)*.80;M=np.stack([m+s,m-s],1)
M+=hp(M,2500,1)*.45+hp(M,6500,1)*.35   # 압축 음원이라 어두워진 활과 금관의 윗소리
# 큰 등장 직전의 숨
br=env([(0,1),(18.78,1),(18.98,.6),(19.17,.38),(19.188,1),(46.05,1),(46.2,.7),(46.37,.4),(46.388,1),(60,1)])
# 여운: 마지막 한 타 뒤에도 홀이 울린다
hall=sf.read('ir_03.9s_Prince_Hall_One-OST.SDIR.wav')[0];z=M*env([(0,0),(46.38,0),(46.4,1),(47.8,1),(48.8,0),(60,0)])
r=np.stack([signal.fftconvolve(z[:,c],hall[:,c])[:N] for c in(0,1)],1);q=lambda x,u,v:np.sqrt((x[int(u*SR):int(v*SR)]**2).mean())
r*=q(z,46.4,47.2)/q(r,46.9,47.9)*1.0
mix=(M+D+W)*br+r*env([(0,0),(46.4,.15),(47.2,.7),(48,1),(60,1)])
mix*=env([(0,0),(.4,1),(51.2,1),(51.9,.6),(52.6,.25),(53.2,.06),(53.55,0),(60,0)]);mix=mix[:int(DUR*SR)]
# 한 타의 뾰족한 꼭대기는 제한기 전에 둥글린다
soft=lambda x:np.where(np.abs(x)<.6,x,np.sign(x)*(.6+.5*np.tanh((np.abs(x)-.6)/.5)))
def lim(x,c=.80):
    p=np.abs(x).max(1);n=int(.005*SR);g=1-np.minimum(1,c/np.maximum(mf(p,2*n+1),1e-9));al=np.exp(-1/(.14*SR))
    s=np.maximum(g,signal.lfilter([1-al],[1,-al],g));return x*(1-uf(s,n))[:,None]
def lufs(x):
    y=signal.lfilter([1.53512485958697,-2.69169618940638,1.19839281085285],[1,-1.69065929318241,.73248077421585],x,axis=0);y=signal.lfilter([1,-2,1],[1,-1.99004745483398,.99007225036621],y,axis=0)
    n=int(.4*SR);z=np.array([(y[i:i+n]**2).mean(0).sum() for i in range(0,len(y)-n,n//4)]);l=-.691+10*np.log10(z+1e-12);z=z[l>-70];t=-10.691+10*np.log10(z.mean());return -.691+10*np.log10(z[-.691+10*np.log10(z)>t].mean())
g=1.
for _ in range(4):y=lim(soft(mix*g));g*=10**((-14.8-lufs(y))/20)
y=np.clip(lim(soft(mix*g)),-.89,.89);sf.write('geobukseon.wav',y,SR,subtype='PCM_24')
if __name__=='__main__':
    db=lambda x,u,v:round(float(20*np.log10(np.sqrt((x[int(u*SR):int(v*SR)]**2).mean())+1e-9)),1)
    print('LUFS',round(lufs(y),2),'peak',round(float(np.abs(y).max()),3),'제한기 최대',round(float(20*np.log10(np.abs(mix*g).max()/.8)),1))
    print('1.6초 음량',[db(y,i*1.6,i*1.6+1.6) for i in range(33)])
    print('컷 솟음',{c:round(db(y,c,c+.25)-db(y,c-.3,c-.03),1) for c in(19.2,25.6,32.,36.8,41.6,46.4)})
    for n,x in(('북',D),('바다',W)):print(n,'음악 대비',[round(db(x*g,i*3.2,i*3.2+3.2)-db(M*g,i*3.2,i*3.2+3.2)) for i in range(16)])
