"""남성 합창과 외침을 소리마다 따로 만들어 voices.npy에 모은다. 단어는 없고 모음만 있다."""
import json,os
os.environ.update(VECLIB_MAXIMUM_THREADS='1',OMP_NUM_THREADS='1')
import numpy as np
from scipy import signal
from multiprocessing import Pool
SR=48000;N=int(SR*57);TAU=2*np.pi;r=np.random.default_rng(0)
def bp(x,a,b,o=2):return signal.sosfilt(signal.butter(o,[a,b],'band',fs=SR,output='sos'),x,axis=0)
def lp(x,f,o=2):return signal.sosfilt(signal.butter(o,f,'low',fs=SR,output='sos'),x,axis=0)
def pan(x,p):a=(p+1)*np.pi/4;return np.stack([x*np.cos(a),x*np.sin(a)],1)*1.414
FM=dict(u=((310,70,1),(720,90,.42),(2300,200,.05),(2900,260,.03)),o=((430,85,1),(820,110,.62),(2500,220,.14),(3000,260,.09)),a=((680,110,1),(1080,130,.75),(2550,220,.26),(3150,280,.16)))
def choir(d,note,vw,v,men=9):
    sh=d<.7;R=.16 if sh else .5;n=int(SR*(d+R));t=np.arange(n)/SR;f0=440*2**((note-69)/12);o=np.zeros((n,2));at=.018 if sh else .14
    for q in range(men):
        dl=abs(r.normal(0,.010 if sh else .03));f=f0*2**(r.normal(0,9)/1200)*(1+.007*np.sin(TAU*r.uniform(4.6,5.8)*t+r.uniform(0,6))*np.clip(t/.6,0,1));f=f*(1+(.10*np.exp(-t/.05)-.12*np.clip(t/d,0,1)**2 if sh else -.03*np.exp(-t/.08)))
        ph=np.cumsum(f)/SR+r.uniform();x=(ph%1)*2-1;x=np.sign(x)*np.abs(x)**1.0+r.standard_normal(n)*(.10 if sh else .035);tt=t-dl;e=np.clip(tt/at,0,1)**1.3*np.clip((d+R-t)/R,0,1)**1.5
        if sh:e=e*np.exp(-np.clip(tt,0,9)/(d*.75))
        o+=pan(x*e,r.uniform(-.85,.85))
    y=sum(signal.sosfilt(signal.butter(1,[max(60,c-w),c+w],'band',fs=SR,output='sos'),o,axis=0)*g for c,w,g in FM[vw])+lp(o,220)*.25
    if sh:y+=bp(r.standard_normal((n,2)),500,3500)*np.exp(-t/.03)[:,None]*men*.10;y=np.tanh(y*.5)*2
    return y*v/men**.5
def job(q):
    global r;i,a=q;r=np.random.default_rng(1592+i);s=a[1]<.7;return a[0],(choir(a[1],a[2],a[3],a[4],7 if s else 9)*(1.35 if s else .55)).astype('f4')
if __name__=='__main__':
    o=np.zeros((N,2),'f4')
    with Pool(5) as p:
        for t,x in p.imap_unordered(job,list(enumerate(json.load(open('voices.json'))['vox'])),2):
            i=int(t*SR);n=min(len(x),N-i);o[i:i+n]+=x[:n]
    np.save('voices.npy',o)
