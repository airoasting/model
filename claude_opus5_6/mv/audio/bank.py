"""녹음된 음원을 찾아 실제 음높이와 음량, 시작점을 재서 bank.json에 적는다. 음높이는 파일 이름이 아니라 소리로 확인한다."""
import json,re,glob,os,numpy as np,soundfile as sf
from multiprocessing import Pool
G='/Library/Application Support/GarageBand/Instrument Library/Sampler/Sampler Files/';V=os.path.abspath('../../../../20261219_에이전트 리더의 탄생/V20.1/assets/orchestra')+'/'
T='/Library/Application Support/Logic/Alchemy Samples/Vocals/Solo Vocals/Sustain/Tom Sustain/'
B={'horn.mf':G+'French Horns/French Horns_nA_sus_mf/*','horn.f':G+'French Horns/French Horns_nA_sus_f/*','horn.cre':G+'French Horns/French Horns_cre2_2s_mf-f/*','horn.st.mf':G+'French Horns/French Horns_stac_mf1/*','horn.st.f':G+'French Horns/French Horns_stac_f1/*',
'tbn.mf':G+'Trombones/Trombones_nA_sus_mf/*','tbn.f':G+'Trombones/Trombones_nA_sus_ff/*','tbn.st.mf':G+'Trombones/Trombones_stac_mf1/*','tbn.st.f':G+'Trombones/Trombones_stac_ff1/*',
'tpt.mf':G+'Trumpets/Trumpets_nA_sus_mf/*','tpt.f':G+'Trumpets/Trumpets_nA_sus_f/*','tpt.st.mf':G+'Trumpets/Trumpets_stac_mf1/*','tpt.st.f':G+'Trumpets/Trumpets_stac_f1/*',
'tuba.mf':G+'Tuba Solo/Tuba-L_nA_sus_mf/*','tuba.st.mf':G+'Tuba Solo/Tuba_stac_mf1/*','tuba.st.f':G+'Tuba Solo/Tuba_stac_ff1/*','str':G+'String Ensemble/*.wav',
'solo.mf':V+'MOHorn_sus*','ttbn.mf':V+'tenortbn_sus*','vc.sp':V+'spic_*','va.sp':V+'Violas_spic*','vn.sp':V+'VlnEns_Spic*','vc.mf':V+'susvib_*','vn.mf':V+'VlnEns_susVib*','vn.tr':V+'VlnEns_Trem*','flute':V+'LDFlute*',
'tom':T+'**/*.wav','perc':V+'[BTtcSL]*[HhRt][io]*'}
NM=dict(C=0,D=2,E=4,F=5,G=7,A=9,B=11)
def an(a):
    k,p=a
    try:x,sr=sf.read(p,always_2d=True)
    except Exception as e:return None
    m=x.mean(1);pk=np.abs(m).max()
    if pk<1e-4:return None
    on=int(np.argmax(np.abs(m)>pk*.06));o=dict(k=k,p=p,sr=sr,len=round(len(m)/sr,2),on=round(on/sr,4))
    e=np.sqrt(np.convolve(m**2,np.ones(int(.1*sr))/int(.1*sr),'same'));o['rms']=float(e.max());o['pkt']=round(float(e.argmax()/sr),3)
    q=re.findall(r'([A-G])(#?)(-?\d)(?=[_. ]|$)',os.path.basename(p).replace('.wav',''))
    if k!='perc' and q:
        n,s,c=q[0] if k.startswith(('vc','va','vn','solo','ttbn','flute')) else q[-1];g=60+NM[n]+(s=='#')+12*(int(c)-3)
        i=on+int(.15*sr if '.st' in k or '.sp' in k else .5*sr);w=m[i:i+int((.35 if '.st' in k or '.sp' in k else 1.)*sr)];w=w*np.hanning(len(w));N=2**19;S=np.abs(np.fft.rfft(w,N));df=sr/N;S=np.sqrt(S);best=(-1,0)
        for d in(-12,0,12):
            for c in range(-70,71,3):
                f=440*2**((g+d+c/100-69)/12);h=np.arange(1,9)*f/df;h=h[h<len(S)-1].astype(int);od=((np.arange(1,8)+.5)*f/df).astype(int);sc=S[h].sum()-.9*S[od[od<len(S)]].sum()+(S[h[0]]*.5)
                best=max(best,(sc,g+d+c/100))
        o['name']=g;o['root']=round(best[1],2)
    return o
if __name__=='__main__':
    J=[(k,p) for k,g in B.items() for p in sorted(glob.glob(g,recursive=True)) if p.lower().endswith('.wav')]
    with Pool(5) as p:R=[r for r in p.map(an,J,4) if r]
    json.dump(R,open('bank.json','w'),ensure_ascii=False,indent=0)
    for k in B:
        r=[x for x in R if x['k']==k];print(k,len(r),'길이',r and (min(x['len'] for x in r),max(x['len'] for x in r)),[(x.get('name'),x.get('root')) if x.get('name')!=round(x.get('root',0)) else x['root'] for x in r][:22] if k!='perc' else [(os.path.basename(x['p']),x['len']) for x in r])
