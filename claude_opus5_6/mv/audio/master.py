"""합성해 둔 층(parts.npy)의 균형을 맞추고 마스터를 낸다. 균형만 바꿀 때는 이 파일만 실행한다."""
import numpy as np,soundfile as sf
from scipy import signal
SR=48000;DUR=53.6;N=int(SR*(DUR+2));tt=np.arange(N)/SR
def lp(x,f,o=2):return signal.sosfilt(signal.butter(o,f,'low',fs=SR,output='sos'),x,axis=0)
def hp(x,f,o=2):return signal.sosfilt(signal.butter(o,f,'high',fs=SR,output='sos'),x,axis=0)
fm=np.where(tt<25.6,tt,tt+4.8) # 아래 시각은 노 클로즈업을 빼기 전 기준
env=lambda P:np.interp(fm,[p[0] for p in P],[p[1] for p in P])[:,None]
env2=lambda P:np.interp(tt,[p[0] for p in P],[p[1] for p in P])[:,None] # 완성본 시각
drums,orc,sus,vox,brm,sea,fol,cn,ck=np.load('parts.npy').astype(float)
# 북이 칠 때 다른 악기가 비킨다. 길게 끄는 소리가 더 많이 비킨다
e=np.abs(lp(drums.mean(1),200));e=lp(e,7,1);duck=1/(1+2.0*np.clip(e,0,1))[:,None];duck2=1/(1+4.0*np.clip(e,0,1))[:,None]
sh=hp(sea,2500);se=np.abs(sh).max(1);from scipy.ndimage import maximum_filter1d as mf,uniform_filter1d as uf
sea=sea-sh*(1-uf(np.minimum(1,uf(se,SR//2)*np.where(tt<18.8,1.7,2.1)/np.maximum(mf(se,481),1e-6)),481))[:,None] # 혼자 튀는 물소리를 누른다
for c in(13.68,14.49):sea-=hp(sea,2000)*(.62*np.exp(-((tt-c-.01)/.05)**4))[:,None] # 유난히 날카로운 두 방울
drums=hp(drums,40)-.45*lp(drums,75);k=env2([(0,2.6),(5,2.4),(9,1.7),(16,1.3),(19.2,1),(60,1)])
O=env([(0,1.1),(12,1.3),(19.1,1.35),(19.2,1.9),(25.5,1.7),(30.4,1.45),(41.6,1.55),(57,1.5)])
# 강세마다 합주가 세게 치고 곧 물러났다가 다음 강세로 간다
acc=np.ones(N);on=sorted({round(t0+e*.4,3) for t0,n in((25.6,16),(32.0,12),(36.8,12),(41.6,8)) for e in range(n) if e%8 in(0,3,6)})
for q,t0 in enumerate(on):
    i=int((t0-.012)*SR);j=int(((on[q+1] if q+1<len(on) else 44.8)-.012)*SR);u=np.arange(j-i)/SR;acc[i:j]=.66+.50*np.exp(-u/.24)
i=int(44.788*SR);j=int(46.388*SR);acc[i:j]=np.linspace(.70,1.0,j-i);acc=signal.filtfilt(*signal.butter(1,60,fs=SR),acc)[:,None]
S=env2([(0,1.15),(19.2,.92),(25.5,.92),(25.6,.95),(36.7,.97),(36.8,.94),(41.5,.94),(41.6,1.0),(46.4,1.0),(46.62,.72),(47.3,.74),(47.6,.72),(47.9,.50),(60,.5)])
def air(x,d=5.):y=hp(x,2200);return hp(np.tanh(y*d*6)/(6*d)*1.0+np.abs(y)*.46,4200,2) # 세게 분 금관과 활의 윗배음
ck*=env2([(0,1),(25.5,1),(25.58,2.2),(27,1),(41.5,1),(41.58,2.4),(43,1),(60,1)]);L_=dict(북=drums*.50*k,채=ck*.85,악기=orc*duck*1.95*O*acc*1.25,지속=sus*duck2*1.95*O*S*(.35+.65*acc)*1.25,합창=vox*duck*env2([(0,3.6),(12,4.2),(19.2,3.6),(25.6,2.9),(41.6,3.3),(46.4,3.6),(46.62,1.75),(47.8,1.75),(60,1.9)])*(.4+.6*acc)*1.35,포효=brm*1.9*env2([(0,1),(46.4,1),(46.65,.45),(60,.45)]),바다=(sea+fol*.9*env2([(0,.5),(19,.5),(19.2,1),(60,1)]))*env2([(0,.55),(8,.8),(19.2,1),(25.6,.6),(46.4,.5),(60,.45)]),나각=cn*1.2)
L_['공기']=air(L_['악기']+L_['지속']*1.2+L_['합창']*.8)*1.05
mix=sum(L_.values())
# 숨: 큰 등장 직전에 모두가 멈춘다
br=np.interp(tt,[0,18.74,18.85,18.96,19.07,19.17,19.188,45.9,46.02,46.14,46.26,46.37,46.388,60],[1,1,.75,.56,.42,.34,1,1,.75,.56,.42,.33,1,1])[:,None]
pk=np.ones(N)
for c in(25.6,32.,36.8,41.6):
    u=tt-c;pk*=np.where(u<-.012,1-.50*np.clip((u+.22)/.10,0,1),1+.62*np.exp(-np.maximum(u,0)/.55))
mix*=signal.filtfilt(*signal.butter(1,40,fs=SR),pk)[:,None]
mix*=br*env2([(0,1.15),(9,1.05),(13,1.2),(18.7,1.25),(19.2,.86),(25.5,.84),(25.6,.84),(31.9,.88),(32,.90),(36.7,.94),(36.8,.98),(41.5,1.02),(41.6,1.12),(46.3,1.16),(46.4,1.22),(60,1.22)])
# 마지막 한 타의 여운: 악기를 놓은 뒤에도 큰 공간이 스스로 울린다
hall=sf.read('ir_03.9s_Prince_Hall_One-OST.SDIR.wav')[0];q=np.arange(len(hall))/SR;hall=hall*(np.exp(q*1.25)*np.clip((q-.05)/.08,0,1)*np.clip((3.6-q)/.8,0,1))[:,None];a_=int(46.38*SR);z=mix[a_:]*np.interp(tt[a_:],[46.38,47.7,48.6],[1,1,0])[:,None]
w_=np.stack([signal.fftconvolve(z[:,c],hall[:,c])[:len(z)] for c in(0,1)],1);w_*=np.sqrt((z[:int(1.5*SR)]**2).mean()/(w_[int(.5*SR):int(1.5*SR)]**2).mean())*1.6;mix[a_:]+=w_*np.interp(tt[a_:],[46.4,46.55,47.6,48.5,60],[.16,.16,.26,.80,.80])[:,None]
mix+=hp(mix,1800,1)*.9+hp(mix,5000,1)*.9+hp(mix,8000,1)*.25;mix=hp(mix,26)
b_=signal.sosfiltfilt(signal.butter(1,[400,2200],'band',fs=SR,output='sos'),(mix[:,0]-mix[:,1])/2);mix-=np.stack([b_,-b_],1)*.38;b_=hp((mix[:,:1]-mix[:,1:])/2,8000,1)[:,0];mix-=np.stack([b_,-b_],1)*.22 # 가운데를 또렷하게
mix*=env2([(0,0),(.4,1),(51.2,1),(51.9,.6),(52.6,.25),(53.2,.06),(53.55,0),(60,0)]);mix=mix[:int(DUR*SR)]
# 한 타의 날카로운 꼭대기만 먼저 둥글린다
_a=int(46.38*SR);_b=int(46.75*SR);_w=np.interp(tt[_a:_b],[46.38,46.39,46.6,46.75],[0,1,1,0])[:,None];mix[_a:_b]=mix[_a:_b]*(1-_w)+np.tanh(mix[_a:_b]/3.2)*3.2*_w
# 마지막 화음은 첫 타보다 튀지 않게 꼭대기만 누른다
_a=int(46.9*SR);_b=int(49.2*SR);_p=mf(np.abs(mix[_a:_b]).max(1),961);_c=np.percentile(_p,50)*.92;_g=uf(np.minimum(1,(_c/np.maximum(_p,1e-6))**.6),961);_g=1-(1-_g)*np.interp(tt[_a:_b],[46.9,47,49,49.2],[0,1,1,0]);mix[_a:_b]*=_g[:,None]*(1+.07*np.interp(tt[_a:_b],[46.9,47,49,49.2],[0,1,1,0]))[:,None]
# 마스터: 앞을 내다보는 제한기
def lim(x,c=.79):
    p=np.abs(x).max(1);n=int(.005*SR);from scipy.ndimage import maximum_filter1d,uniform_filter1d
    g=np.minimum(1,c/np.maximum(maximum_filter1d(p,2*n+1),1e-9));al=np.exp(-1/(.14*SR));g=1-g
    from scipy.signal import lfilter
    s=np.maximum(g,lfilter([1-al],[1,-al],g));return x*(1-uniform_filter1d(s,n))[:,None]
def lufs(x):
    y=signal.lfilter([1.53512485958697,-2.69169618940638,1.19839281085285],[1,-1.69065929318241,.73248077421585],x,axis=0);y=signal.lfilter([1,-2,1],[1,-1.99004745483398,.99007225036621],y,axis=0)
    b=int(.4*SR);z=np.array([(y[i:i+b]**2).mean(0).sum() for i in range(0,len(y)-b,b//4)]);l=-.691+10*np.log10(z+1e-12);z=z[l>-70];l=-.691+10*np.log10(z.mean())-10;return -.691+10*np.log10(z[-.691+10*np.log10(z)>l].mean()),l
g=1.
for _ in range(4):y=lim(np.tanh(mix*g*.8)/.8);L=lufs(y)[0];g*=10**((-14.8-L)/20)
y=np.clip(y,-.89,.89);sf.write('geobukseon.wav',y,SR,subtype='PCM_24')
print('LUFS',round(lufs(y)[0],2),'peak',np.abs(y).max().round(3))
print('구간별 RMS dB',[(int(i*3.2*10)/10,round(float(20*np.log10(np.sqrt((y[int(i*3.2*SR):int((i+1)*3.2*SR)]**2).mean())+1e-9)),1)) for i in range(15)])
PS=L_
def seg(x,a,b,f=None):
    z=x[int(a*SR):int(b*SR)];return 10*np.log10((z**2).mean()+1e-12)
hf=hp(lp(y,6000,4),2000,4);md=hp(lp(y,1000,4),250,4)
print('컷 솟음(타격음, 중역)',{t:(round(seg(hf,t,t+.12)-seg(hf,t-.35,t-.03),1),round(seg(md,t,t+.25)-seg(md,t-.35,t-.03),1)) for t in(19.2,25.6,32.,36.8,41.6,46.4)})
print('여운',[round(seg(y,t,t+.4),1) for t in(47,48,49,50,51,52,53.1)])
print('1.6초 음량',[round(seg(y,i*1.6,i*1.6+1.6),1) for i in range(33)])
F,P=signal.welch(y[int(25.6*SR):int(46*SR)].mean(1),SR,nperseg=8192);tot=P.sum();print({f'{l}-{h_}':round(float(10*np.log10(P[(F>=l)&(F<h_)].sum()/tot)),1) for l,h_ in((25,60),(60,120),(120,250),(250,500),(500,1000),(1000,2000),(2000,4000),(4000,8000),(8000,16000))})
print('크레스트',[round(20*np.log10(np.abs(y[int(a*SR):int(b*SR)]).max())-seg(y,a,b),1) for a,b in((19.2,25.6),(25.6,32),(32,36.8),(36.8,41.6),(41.6,46),(46.4,48.3))])
print('마지막 화음',[round(seg(y,46.4+d,46.6+d),1) for d in(0,.3,.8,1.4)])
