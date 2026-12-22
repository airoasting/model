"""Astra, side A. 12 bars at 80 BPM. Render from gpt_astra6_2 with the local Logic/GarageBand sound library."""
import os, subprocess
from functools import lru_cache
from pathlib import Path
import re
import numpy as np
import soundfile as sf
from scipy import signal, ndimage

GB=Path('/Library/Application Support/GarageBand/Instrument Library/Sampler/Sampler Files')
LOGIC=Path('/Library/Application Support/Logic')
AL=LOGIC/'Alchemy Samples'
OUT=Path(os.environ.get('ASTRA_AUDIO_DIR','work/vinyl'))
OUT.mkdir(exist_ok=True,parents=True)
rng=np.random.default_rng(621)
R=44100
N=36*R
t=np.arange(N)/R
def filt(x,f,mode='lowpass',order=2):
    return signal.sosfilt(signal.butter(order,f,btype=mode,fs=R,output='sos'),x,axis=0)
def hp(x,f):return filt(x,f,'highpass')
def rms(x):return np.mean(x*x)**.5
def ramp(x):
    z=np.clip(x,0,1)
    return z*z*(3-2*z)
def env(knots,clock=t):
    return np.interp(clock,*zip(*knots))
def mono(x):return np.mean(x,axis=1)
def stereo(x):return np.column_stack([x,x])
def track():return np.zeros((N,2),dtype=np.float32)
buses={b:track() for b in ('ep','bass','sax','reeds','strings','horn','drums','room','disc')}
def add(bus,sec,x,level,pan=0):
    i=round(sec*R)
    if i<0:x=x[-i:];i=0
    if i>=N:return
    x=x[:N-i]
    if x.ndim==1:x=x[:,None]
    buses[bus][i:i+len(x)]+=x*(level*np.sqrt([1-pan,1+pan]))

def midi(name):
    note,sharp,octave=re.search(r'([A-G])(#?)([0-9])(?: M)?$',name).groups()
    return (int(octave)+1)*12+dict(C=0,D=2,E=4,F=5,G=7,A=9,B=11)[note]+bool(sharp)
def bank(root,pattern,octave=0):
    return sorted((midi(p.stem)+octave*12,p) for p in root.glob(pattern))
banks={
 'ep':bank(AL,'Keys/Electric Pianos/EPiano Mrk II/*.wav',1),
 'fl':bank(GB,'Flute Solo/Flute_LV_na_sus_mf/*.wav'),
 'cl':bank(GB,'Clarinet Solo/Clarinet-L_pA_sus_mf/*.wav'),
 'strings':bank(GB,'String Ensemble/*n*.wav'),
 'horn':bank(GB,'Horn Solo/*sus_mf/*.wav'),
 'sax':sorted((midi(p.name.split('X')[0])+12,p) for p in (GB/'Alto Sax').iterdir() if p.name.startswith('YTA')),
}
# The library uses different octave conventions for individual bass takes.
takes={'1E1X01':28,'1F1X02':29,'2A1X0':33,'2B1X0':35,'1C2X06':36,'1D3X0':38,'2E2X0':40,'2F2X0':41,'2G2X0':43,'2A2X0':45,'1G3X06':55}
banks['bass']=sorted((key,p) for token,key in takes.items() for p in (GB/'Upright Jazz Bass').glob('KBLONS'+token+'*'))
@lru_cache(maxsize=90)
def sample(path):
    x,s=sf.read(path,always_2d=True,frames=R*5,dtype='float32')
    assert s==R
    x=hp(x,27)
    start=np.flatnonzero(abs(x).max(axis=1)>.024*abs(x).max())[0]
    x=x[max(0,start-180):]
    amp=max(.045,rms(x[:int(R*.28)]))
    return x/(amp*4+np.max(np.abs(x))*.34)
def note(inst,pos,key,dur,vol,pan=0,bend=0,late=0):
    base=min(banks[inst],key=lambda pair:abs(pair[0]-key))[0]
    opts=[p for n,p in banks[inst] if n==base]
    x=sample(opts[rng.integers(len(opts))])
    # Breath and embouchure, including a small scoop into selected long notes.
    wind=inst in ('sax','cl','fl','horn')
    offset={'ep':.009,'bass':-.006,'sax':.014,'fl':.011,'cl':-.013,'strings':-.058,'horn':-.018}[inst]
    start=.75*pos+late+offset+rng.normal(0,.009)
    release=min(dur*.75*.44,{'ep':.27,'bass':.10,'strings':.32}.get(inst,.115))
    u=np.arange(round(R*(dur*.75+release*.65)))/R
    tune=key-base+rng.normal(0,.018 if wind else .008)
    # Measured offsets of these upright and ensemble takes, in semitones.
    if inst=='bass':tune-={28:-.1,29:-.18,33:.04,35:-.03,36:.14,38:.02,40:.15,41:.12,43:.08,45:.08}.get(base,0)
    if inst=='strings':tune+={51:.08,54:.04,57:.06,63:.02,66:.05}.get(base,0)
    pitch=tune+bend*.58*np.exp(-u/.054)
    if wind:
        if inst=='sax':
            pitch+=.026*np.sin(12.5*u)-(.105 if dur>1.0 else .06)*ramp((u-u[-1]+.139)/.139)
            pitch+=.032*np.sin(2*np.pi*u*4.91)*ramp((u-.25)/.33)
        pitch+=.026*ramp((u-.17)/.23)*np.sin(2*np.pi*(5.19+rng.normal(0,.24))*u)-.055*ramp((u-u[-1]+release)/release)
    loc=np.cumsum(2**(pitch/12))
    loc=loc[loc<len(x)-2];u=u[:len(loc)]
    attack={'ep':.0007,'bass':.001,'strings':.163}.get(inst,.027)
    e=ramp(u/attack)*ramp((u[-1]-u)/release)
    if wind:
        e*=.72+.33*np.sin(np.pi*u/u[-1])
        if inst=='sax' and dur>1.05:e*=1-.31*ramp((u-u[-1]+.34)/.27)
    if inst=='strings':e*=.54+.5*np.sin(np.pi*u/u[-1])
    a=loc.astype(int); f=(loc-a)[:,None]
    y=x[a]*(1-f)+x[a+1]*f
    if inst=='bass':y=mono(y)[:,None]
    if inst=='ep' and key>=60:
        # Damped tine returns a little of each attack to the other channel.
        add('ep',start+.164,filt(y*e[:,None],3250),vol*.104,.5)
    add('reeds' if inst in ('fl','cl') else inst,start,y*e[:,None],vol*rng.uniform(.95,1.05),pan)

# The opening D minor phrase opens onto its relative major, F.
# Keep the top of the keyboard below the winds. Let the bass carry each root.
changes=[
 (1.04,[53,57,60,62],2.43,.35),(3.81,[50,55,59,64],2.02,.36),
 (6.17,[52,55,59,62],1.17,.27),(7.84,[52,55,60,64],1.95,.35),
 (10.03,[52,55,60,64],1.49,.31),(11.83,[53,57,60,65],2.01,.36),
 (14.04,[50,53,57,60],1.40,.30),(15.96,[53,57,62,65],1.59,.34),
 (17.92,[52,55,60,64],1.78,.31),(20.04,[53,57,60,67],1.51,.32),
 (21.91,[50,53,58,62],1.79,.30),(24.03,[50,55,58,65],1.56,.32),
 (25.94,[52,55,60,64],1.54,.34),(27.79,[53,57,60,65],2.00,.35),
 (30.06,[52,55,60,64],1.27,.35),(31.91,[53,57,60,65],1.64,.37),
 (33.93,[52,55,60,64],1.67,.35),(35.96,[50,55,58,65],1.52,.36),
 (37.82,[52,55,60,64],1.78,.36),(39.91,[53,57,60,65],1.80,.37),
 (41.97,[50,55,58,65],.86,.31),(43.04,[52,55,60,64],.75,.30),
 (44.02,[52,55,60,64],1.46,.34),(46,[53,57,60,65,69,72],1.76,.34)]
for pos,voicing,duration,vel in changes:
    for j,key in enumerate(voicing):
        lag=j*rng.uniform(.009,.019)
        # Let the hand open up as the grooves rise, then play the cadence together.
        if pos==10.03:lag+=.043*j
        if pos==46:lag*=.67
        note('ep',pos,key,duration-lag/.75,vel*(.88 if j<len(voicing)-1 else 1.07),-.19+(key-60)*.015,late=lag)
# Record pickup, top notes, grace notes and short answers between the wind phrases.
for pos,key,dur,v in [
 (.61,62,.57,.51),(1.19,65,.64,.51),(1.84,69,.92,.57),(2.99,62,.74,.42),
 (5.66,62,.40,.33),(6.57,69,.44,.38),(7.12,71,.47,.38),
 (10.70,67,.21,.29),(10.90,69,.41,.40),(11.39,72,.47,.33),
 (14.7,69,.52,.36),(15.30,65,.32,.26),(19.57,67,.73,.3),
 (22.66,65,.51,.26),(23.33,72,.25,.20),(24.54,65,.38,.33),(25.1,67,.42,.29),
 (28.58,65,.52,.36),(29.3,69,.6,.32),(30.57,67,.3,.29),(30.93,74,.5,.28),
 (34.55,67,.36,.29),(35.14,64,.33,.26),(39.10,67,.45,.34),
 (41.18,69,.67,.32),(44.72,67,.41,.22),(45.34,64,.33,.23),(46.22,77,1.25,.21)]:
    note('ep',pos,key,dur,v,-.11)
# Pizzicato, leaving rests around the snare and short diatonic approaches.
for pos,key,dur,vel in [
 (1.12,38,1.72,.66),(3.46,33,.36,.36),(4,31,1.22,.78),(5.51,38,.51,.52),(6.45,43,.67,.50),(7.56,38,.35,.41),
 (8,36,1.38,.80),(9.55,31,.39,.46),(10,33,1.14,.74),(11.6,33,.31,.49),
 (12,38,1.29,.79),(13.37,45,.39,.44),(14.03,38,.62,.63),(14.85,36,.43,.4),(15.55,33,.32,.52),
 (16,31,1.35,.78),(17.58,38,.34,.4),(18,36,1.49,.74),(19.62,40,.31,.52),
 (20,41,1.56,.76),(21.67,36,.24,.44),(22,34,1.07,.73),(23.36,38,.41,.53),
 (24,31,1.1,.69),(25.44,34,.43,.38),(26,36,1.29,.79),(27.54,36,.32,.52),
 (28,38,1.23,.77),(29.5,36,.41,.5),(30,36,.94,.71),(31.45,33,.28,.42),
 (32,38,1.48,.86),(33.53,41,.38,.60),(34,33,1.34,.77),(35.58,33,.31,.56),
 (36,31,1.16,.84),(37.52,38,.39,.49),(38,36,1.23,.74),(39.62,40,.35,.52),
 (40,41,1.03,.75),(41.34,36,.49,.48),(42,31,.84,.67),(43,36,.78,.60),
 (44,36,.98,.76),(45.22,31,.32,.48),(46,41,1.63,.92)]:
    note('bass',pos,key,dur,vel,bend=.09 if dur<.4 else .032)
def phrase(inst,pan,events):
    for pos,key,dur,level,*bend in events:
        note(inst,pos,key,dur,level,pan,bend[0] if bend else -.09)
phrase('sax',.11,[
 (3.65,62,.49,.37,-.38),(4.25,67,.65,.43),(5.09,69,1.17,.57,-.24),(6.46,67,.47,.43),(7.04,64,1.42,.52),
 (8.99,62,.28,.29),(9.49,60,.52,.4),(10.21,60,.97,.42,-.13),(11.6,62,1.65,.53),
 (13.48,57,.32,.23),(13.89,59,.126,.24),(14.04,60,.57,.4),(14.94,57,.72,.40),
 (31.52,65,.41,.34),(32,69,1.18,.56,-.36),(33.39,72,.39,.47),(34,69,.66,.44),(34.69,67,.92,.47),
 (35.87,62,.124,.22),(36,65,.73,.47,-.36),(36.93,62,.51,.42),(37.55,64,.41,.34),(38,64,1.36,.5),
 (39.58,67,.40,.39),(40,69,1.18,.56,-.24),(41.51,67,.39,.39),(42,65,.47,.42),(42.63,62,.34,.36),
 (43.13,67,.56,.34),(44.05,64,.70,.39,-.12),(45.05,67,.62,.36),(46.01,65,1.52,.46)])
phrase('cl',-.21,[(16,62,.46,.40),(16.51,65,.49,.4),(17.07,69,.78,.47),(18.22,64,.85,.39),
 (20.01,60,.43,.35),(20.58,64,.45,.36),(21.04,67,.75,.41),(22.09,65,.96,.36)])
phrase('fl',.26,[(17.59,74,.38,.32),(18.17,76,.52,.36),(18.77,74,.43,.31),(19.22,72,.63,.33),
 (21.55,72,.55,.32),(22.27,70,.92,.33),(24.1,67,.51,.29),(24.65,70,.48,.30),(25.19,74,1.06,.32),
 (26.49,72,.39,.28),(27,70,.48,.26),(27.55,69,1.59,.32),(29.54,65,.38,.23),(30.05,64,.76,.27)])
# A soft string section gradually opens out behind the soloists.
for pos,dur,notes,level in [
 (7.97,1.84,[55,60,64],.10),(9.97,1.85,[52,60,67],.12),(11.96,1.92,[53,60,65],.13),
 (13.97,1.79,[53,57,62],.11),(21.94,1.82,[53,58,62],.10),
 (23.97,1.87,[55,58,62],.12),(25.99,1.63,[55,60,64],.13),(27.90,1.91,[53,60,65],.15),
 (29.99,1.55,[55,60,64],.15),(31.96,1.89,[53,57,62],.16),(33.96,1.93,[52,60,64],.14),
 (35.96,1.79,[53,58,62],.15),(37.92,1.90,[52,55,60],.15),(39.95,1.88,[53,57,60],.16),
 (41.96,.89,[55,58,62],.13),(42.97,.84,[55,60,64],.11),(43.98,1.61,[55,60,64],.14),
 (45.99,1.72,[57,60,65],.16)]:
    for k,pan in zip(notes,[.47,-.38,-.57]):note('strings',pos,k,dur,level,pan)
phrase('horn',-.26,[(32,62,1.78,.28),(34.03,60,1.81,.24),(36.02,58,1.64,.25),
 (38,55,1.44,.19),(40,60,1.30,.21),(42.08,58,.74,.18),(43,60,.65,.17),
 (44,55,1.39,.19),(46,57,1.54,.22)])

# Keep the acoustic drummer's ghost notes. Fit the four-bar take to the picture.
def loop(name):
    path=Path('/Library/Audio/Apple Loops/Apple/10 Vintage Breaks')/(name+'.caf')
    raw=subprocess.check_output(['ffmpeg','-v','error','-i',str(path),'-ac','2','-ar',str(R),'-f','f32le','-'])
    return np.frombuffer(raw,dtype='f').reshape(-1,2)
breaks=signal.resample_poly(loop('Midnight Break'),19,20,axis=0)[:12*R]
# Change the drummer's voicing each phrase. Hold back before the returns at 18 and 24s.
for j,k in enumerate([None,1,2,3,0,2,1,3,0,1,2,3]):
    if k is None: continue
    beat=breaks[k*3*R:(k+1)*3*R].copy()
    clock=np.arange(len(beat))/R
    beat*= (ramp(clock/.002)*ramp((3-clock)/.012))[:,None]
    if j in [5,7,11]:
        cut={5:2.57,7:2.53,11:1.76}[j]
        beat*=ramp((cut-clock)/.17)[:,None]
    beat=filt(beat,4200 if j in (4,5) else 8400)
    add('drums',3*j,beat,[0,.31,.37,.39,.23,.25,.34,.38,.42,.41,.43,.39][j])
def perc(name,sec,level,pan,rate):
    x,s=sf.read(LOGIC/('Ultrabeat Samples/Gritty Funk/SS_Kit05_'+name+'.aif'),always_2d=True)
    x=signal.resample_poly(x,100,round(rate*100*s/R),axis=0)
    add('drums',sec,x/abs(x).max(),level,pan)
for j in [3,6,8,9,10]:
    for b in range(8):
        perc('Maraca',3*j+b*.375+.018*(b%2)+rng.normal(0,.008),(.037 if b%2 else .022)*rng.uniform(.8,1.1),.44,rng.uniform(.86,1.04))
for sec,level in [(2.978,.125),(17.992,.097),(23.984,.147),(30,.101),(34.49,.118)]:
    perc('Crash',sec,level,.32,.81)
for pos,level in [(3.59,.055),(15.56,.075),(23.44,.061),(31.41,.087),(31.68,.09),(45.24,.069)]:
    perc('Rim',pos*.75,level,-.32,.86)
# Dry instruments into a shared chamber, stereo overheads, mono bass.
for bus,low,high,gain in [('ep',96,7400,.81),('sax',154,4100,.73),('bass',37,3550,1.08),('reeds',175,6600,.83),
                          ('drums',41,9300,1.61),('strings',167,5400,.60),('horn',140,3900,.68)]:
    x=filt(hp(buses[bus],low),high)*gain
    if bus=='ep':
        trem=np.sin(t*2*np.pi*4.32)
        x*=1+.092*np.column_stack([trem,-trem])
        x+=.38*hp(x,1640)
        x=np.tanh(x*1.22)/1.21
    if bus=='sax':
        x=filt(x,2750)
        x-=.31*filt(x,[850,1800],'bandpass')
    if bus=='bass':
        x+=.4*hp(x,540)
        x=np.tanh(x*1.48)/1.36
    if bus=='drums':
        x+=.17*filt(x,135)
        x=np.tanh(x*1.48)/1.35
    # Phrase-level rides preserve the drummer’s swing and the acoustic attacks.
    if bus=='ep':
        x*=env([(0,1),(7.22,1),(7.56,1.13),(8.59,1.10),(9,1),(31,1),(31.5,1.10),
                (32.28,1.12),(33.1,1.03),(34.47,1.03),(34.65,1.10),(36,1.06)])[:,None]
    if bus=='strings':
        x*=env([(0,.92),(7.2,.92),(7.84,1.13),(8.96,1.13),(11.78,.9),(18,.91),(20.19,.91),
                (21,1.12),(22.6,.98),(23.86,.83),(24.2,.93),(30,.96),(34,1.02),(36,1.04)])[:,None]
    if bus=='horn':
        x*=env([(0,1),(23.9,1.20),(25.57,1.17),(26.46,1.13),(27,.96),(36,.96)])[:,None]
    if bus=='sax':
        x*=env([(0,.97),(23.65,.97),(24,.90),(25.32,.93),(26.6,1),(33,1),(34.55,.945),(36,.95)])[:,None]
    buses[bus][:]=x
    print(bus,'rms',round(rms(x),4),'peak',round(abs(x).max(),3))
send=sum(buses[k]*g for k,g in [('ep',.16),('sax',.29),('bass',.063),('reeds',.28),('strings',.23),('horn',.28),('drums',.13)])
for i in range(2):
    clock=t[:round(1.76*R)]
    ir=rng.normal(size=len(clock))*np.exp(-clock/.198)*ramp((clock-.018)/.042)
    ir=filt(hp(ir,220),4700)
    ir/=np.linalg.norm(ir)
    for ms,g in [(17,.41),(34,.34),(48,-.26),(63,.23),(81,-.13)]:
        ir[round((ms+rng.uniform(-4,4))*R/1000)]+=g
    buses['room'][:,i]=signal.oaconvolve(send[:,i]*.76+send[:,1-i]*.24,ir)[:N]
music=sum(x for name,x in buses.items() if name!='disc')
# Small pitch deviations from eccentricity, capstan flutter and a worn stereo pickup.
speed=1+.00142*np.sin(2*np.pi*t/1.8+.52)+.00056*np.sin(t*2*np.pi*1.12)+.00029*np.sin(t*2*np.pi*6.1+.63)
drift=ndimage.gaussian_filter1d(rng.normal(size=36*100),4)
speed+=.00125*np.interp(t,np.arange(len(drift))*.01,drift)
speed-=.014*np.exp(-np.maximum(0,t-.43)/.074)*(t>.43)
sample_pos=np.cumsum(speed)-1
music=np.column_stack([np.interp(sample_pos,np.arange(N),x) for x in music.T])
mid=mono(music)
side=hp((music[:,0]-music[:,1])/2,156)
music=stereo(mid)+.81*np.column_stack([side,-side])
music=hp(filt(music,10200,order=3),32)
music+=.095*filt(music,[170,410],'bandpass')
music-=.085*filt(music,[2350,4500],'bandpass')
# Tape compression and a gentle 2:1 bus compressor, before surface noise.
power=ndimage.uniform_filter1d(np.mean(music**2,axis=1),size=round(.14*R))
music*=(np.maximum(1,power/.037)**(-.19))[:,None]
music=np.tanh(music*1.14)*.88
music*=env([(0,.83),(2.4,.84),(3.1,.98),(9.3,1),(11.63,.93),(12.14,.8),(16.92,.82),
             (17.82,.76),(18.07,.92),(22.15,.98),(23.72,.89),(24.06,1.055),(27.2,1.01),
             (30.35,1.06),(32.8,1.01),(33.93,.86),(34.5,1.06),(35.85,.88)])[:,None]
music*=ramp((35.965-t)/.59)[:,None]
# A recorded lead-in and two overlapping stretches of surface sound. No noise gate.
for sec,num in [(0,'7 Long'),(16.92,'7 Long'),(33.91,'1')]:
    x,s=sf.read(AL/f'Sound Effects/Technology/Vinyl Noise {num}.wav',always_2d=True)
    x=filt(hp(x,51),10500)
    x=np.tanh(x/(rms(x)*4))*4
    clock=np.arange(len(x))/s
    x*= (ramp(clock/(.026 if not sec else .92))*ramp((clock[-1]-clock)/.98))[:,None]
    add('disc',sec,x,1)
disc=buses['disc']
disc*=env([(0,0),(.105,.029),(.36,.023),(.87,.010),(2.71,.009),(2.98,.015),(3.35,.0062),
          (11.85,.0062),(12.32,.008),(17.6,.008),(18.03,.006),(23.8,.0076),(24.1,.0055),
          (33.6,.0065),(34.65,.008),(35.58,.016),(35.91,.015),(36,0)])[:,None]
# A soft stylus contact, then a worn patch crossing the stylus once per rotation.
u=t[:round(.245*R)]
for i in range(20):
    noise=rng.standard_normal(len(u))
    click=filt(noise,5900)*np.exp(-u/.0013)+.26*np.sin(2*np.pi*112*u)*np.exp(-u/.0052)
    add('disc',.122+i*1.8+rng.normal(0,.001),click,.078 if i==0 else .017*rng.uniform(.44,1.12),-.14)
thump=np.sin(2*np.pi*57*u+.23)*np.exp(-u/.045)+.42*np.sin(2*np.pi*123*u)*np.exp(-u/.022)
add('disc',.124,thump*ramp(u/.002),.168)
mix=music+disc
mix=hp(mix,27)
mix*=ramp((36-t)/.077)[:,None]
mix*=.781/np.max(abs(mix))
sf.write(OUT/'side-a.wav',mix,R,subtype='PCM_24')
