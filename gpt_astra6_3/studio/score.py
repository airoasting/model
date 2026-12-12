"""물음고기 | 22 bars at 120 BPM. Orchestra only. Sample player adapted from the 6.2 session."""
from functools import lru_cache
from pathlib import Path
import re
import numpy as np
import soundfile as sf
from scipy import signal
from scipy.ndimage import maximum_filter1d

ROOT = Path(__file__).resolve().parents[1]
LIB = Path('/Library/Application Support/GarageBand/Instrument Library/Sampler/Sampler Files')
CRASH = Path('/Library/Application Support/Logic/Ultrabeat Samples/Gritty Funk/SS_Kit05_Crash.aif')
SR = 44100
BEAT = 60 / 120
BAR = 4 * BEAT
SECONDS = BAR * 22
rng = np.random.default_rng(146)
mixes = {k: np.zeros((round(SECONDS * SR), 2), np.float32) for k in ('strings', 'winds', 'brass', 'drums')}

def mono_time(seconds):
    return np.arange(round(SR * seconds)) / SR

def mix(bus, sec, samples, gain, pan):
    start = max(0, round(sec * SR))
    data = samples[:len(mixes[bus])-start]
    if not len(data):
        return
    if data.ndim == 1:
        data = data[:, None]
    mixes[bus][start:start + len(data)] += data * gain * np.sqrt([1-pan, 1+pan])

paths = {
    'bow': ('strings','String Ensemble/*f*.wav'),
    'legato': ('strings','String Ensemble/*n*.wav'),
    'flute': ('winds','Flute Solo/Flute_stac_f1/*.wav'),
    'fluteleg': ('winds','Flute Solo/Flute_LV_na_sus_mf/*.wav'),
    'clarinet': ('winds','Clarinet Solo/Clarinet_stac_mp1/*.wav'),
    'horn': ('brass','French Horns/French Horns_stac_f1/*.wav'),
    'hornleg': ('brass','French Horns/French Horns_nA_sus_mf/*.wav'),
    'trumpet': ('brass','Trumpets/Trumpets_stac_f1/*.wav'),
    'trumpetleg': ('brass','Trumpets/Trumpets_nA_sus_f/*.wav'),
    'trombone': ('brass','Trombones/Trombones_stac_ff1/*.wav'),
    'tuba': ('brass','Tuba Solo/Tuba_stac_mf1/*.wav'),
}
banks = {}
for inst, (_, pattern) in paths.items():
    entries = []
    for p in sorted(LIB.glob(pattern)):
        m = re.search(r'([A-G])(#?)([0-9])(?: M)?$',p.stem)
        if m:
            name, sharp, octave = m.groups()
            key = 12*(int(octave)+1) + dict(C=0,D=2,E=4,F=5,G=7,A=9,B=11)[name] + bool(sharp)
            entries.append((key,p))
    assert entries, inst
    banks[inst] = entries

@lru_cache(maxsize=180)
def source(path):
    x, sr = sf.read(path, dtype='float32', always_2d=True)
    if sr != SR:
        x = signal.resample_poly(x, SR, sr, axis=0)
    x=x[:SR*5]
    # Preserve the bow and breath transients, while aligning attacks between libraries.
    active=np.flatnonzero(np.max(abs(x),axis=1) > .009*np.max(abs(x)))
    return x[max(0,int(active[0])-int(.004*SR)):]

@lru_cache(maxsize=380)
def sample(inst, key, beats, upbow):
    nearest,path=min(banks[inst],key=lambda k:abs(k[0]-key))
    x=source(path)
    speed=2**((key-nearest+(0.045 if upbow else 0))/12)
    length=min(round(SR*BEAT*beats), int((len(x)-1)/speed))
    base=np.arange(length)*speed
    ref=np.arange(min(len(x),int(base[-1])+2))
    y=np.column_stack([np.interp(base,ref,c[:len(ref)]) for c in x.T])
    time=np.arange(length)/SR
    stop=min(.115, time[-1]*.33)
    env=np.minimum(1,time/.0015)*np.minimum(1,(time[-1]-time)/stop)
    if inst=='bow' and beats<.77:
        env*=.48+.52*np.exp(-time/.08)
    return (y*env[:,None] / (.08 + np.max(np.abs(y)))).astype(np.float32)

def n(inst, bar, offset, key, length, gain, pan, offset_swing=0, up=False):
    mix(paths[inst][0],bar*BAR+offset*BEAT+offset_swing,sample(inst,key,length,up),gain,pan)

def timp(bar, pos, key, gain, duration=.63, pan=-.12):
    t=mono_time(duration); f=440*2**((key-69)/12)
    # Stretched membrane modes and a soft mallet transient.
    y=np.zeros(len(t))
    for j,(ratio,amp) in enumerate([(1,1),(1.505,.55),(1.996,.38),(2.43,.17),(2.92,.12),(3.52,.075)]):
        phase=2*np.pi*f*ratio*(t+.0009*(1-np.exp(-t/.024)))
        y+=amp*np.sin(phase)*np.exp(-t*(3.5+j*1.8))
    attack=signal.sosfilt(signal.butter(2,[130,1800],btype='bandpass',fs=SR,output='sos'),rng.normal(size=len(t)))
    y=(y+attack*np.exp(-t/.013)*.75)*np.minimum(1,t/.003)*np.minimum(1,(duration-t)/.06)
    mix('drums',bar*BAR+pos*BEAT,y*.59,gain,pan)

def snare(bar,pos,gain,index):
    t=mono_time(.16)
    noise=signal.sosfilt(signal.butter(2,[1050,10100],btype='bandpass',fs=SR,output='sos'),rng.normal(size=len(t)))
    body=np.sin(2*np.pi*(155+7*(index%3))*t)*np.exp(-t/.035)
    y=(noise*np.exp(-t/.032)*.70+body*.7)*np.minimum(1,t/.0015)
    mix('drums',bar*BAR+pos*BEAT+.001*(index%2),y,gain,-.42+.03*(index%3))

def cymbal(bar,pos,gain,reverse=False):
    x=source(CRASH)
    count=min(len(x),round(SR*(1.15 if reverse else 2.6)))
    x=x[:count].copy()
    if reverse:
        x=x[::-1]*np.linspace(0,1,count)[:,None]**1.3
    else:
        x*=np.minimum(1,np.arange(count)[::-1]/(.18*SR))[:,None]
    mix('drums',bar*BAR+pos*BEAT,x/(.05+np.max(abs(x))),gain,.34)

# Each bar specifies the bass, the inner string parts and a melodic phrase.
# The opening D-F-A-C figure returns with the full winds over a wider string voicing.
bars = [
 (38,[50,57,65],[(0,74,1.5),(1.5,77,.5),(2,81,2.1)]),
 (34,[53,58,62],[(0,84,1.4),(1.5,81,.55),(2,77,1.08),(3,74,1.1)]),
 (31,[50,58,67],[(0,79,1.5),(1.5,77,.5),(2,74,1.5),(3.5,70,.54)]),
 (33,[52,57,61],[(0,73,1.8),(2,76,1.13),(3,81,1.06)]),
 (38,[50,57,65],[(0,74,.8),(.75,77,.78),(1.5,81,.53),(2,84,1.18),(3.25,81,.77)]),
 (36,[52,55,64],[(0,79,1.55),(1.5,76,.55),(2,72,1.86)]),
 (34,[50,58,65],[(0,74,1.6),(1.5,77,.63),(2,81,2.17)]),
 (41,[53,57,60],[(0,84,2.48),(2.5,81,.54),(3,77,1.12)]),
 (31,[50,55,58],[(0,79,2.18),(2,74,1.12),(3,70,1.05)]),
 (33,[49,55,64],[(0,69,1.51),(1.5,73,.51),(2,76,1.86)]),
 (38,[50,57,65],[(0,74,.69),(1,77,.69),(2,81,.84)]),
 (33,[49,52,57],[(2,85,.98)]),
 (38,[50,57,65],[(0,74,.8),(.75,77,.77),(1.5,81,.54),(2,84,1.12),(3,81,.54),(3.5,77,.55)]),
 (34,[53,58,62],[(0,74,1.52),(1.5,77,.54),(2,82,1.4),(3.5,81,.52)]),
 (41,[53,57,60],[(0,81,1.49),(1.5,84,.54),(2,89,1.6),(3.5,88,.55)]),
 (36,[52,55,60],[(0,84,1.56),(1.5,81,.56),(2,79,2.06)]),
 (34,[50,58,65],[(0,74,.82),(.75,77,.78),(1.5,82,.54),(2,86,1.46),(3.5,84,.56)]),
 (33,[52,57,61],[(0,81,1.12),(1,76,1.12),(2,73,1.08),(3,69,.97)]),
 (38,[50,57,65],[(0,74,2.55),(2.5,69,.6),(3,65,1.08)]),
 (33,[52,55,61],[(0,64,1.52),(1.5,67,.56),(2,69,1.88)]),
 (38,[50,57,66],[(0,74,3.85)]),
 (38,[54,57,62],[]),
]

# Keep long phrases connected and place the string desks across the stage.
for b,(root,ch,phrase) in enumerate(bars):
    if b == 21: break
    tutti = b in (12,13,16,17)
    solo = b in (14,15)
    quiet = b in (10,11)
    arc = [.56,.60,.73,.78,.9,.8,.70,.74,.8,.64,.23,.21,1.,.91,.72,.77,1.08,.99,.63,.65,1.03][b]
    if b==20:
        # D major, gradually release the orchestral desks over the final title.
        for inst,k,d,g,pan in [('bow',38,5.1,.31,.29),('legato',50,5.36,.22,.38),
                 ('legato',57,5.6,.19,.21),('legato',66,5.88,.17,-.52),
                 ('hornleg',62,4.5,.36,-.27),('hornleg',57,4.04,.23,-.11),
                 ('trumpetleg',74,3.16,.16,.24),('bow',74,5.46,.25,-.61),
                 ('fluteleg',81,5.25,.14,.34)]:
            n(inst,b,0,k,d,g,pan,.012)
        # Let D ring out as the fish crosses the right side of the title.
        n('legato',20,2.84,69,3.76,.112,-.26)
        n('bow',20,3.28,74,3.41,.106,-.58)
        n('fluteleg',20,3.49,86,3.10,.094,.29)
        timp(20,0,38,.70,1.85)
        cymbal(20,0,.34)
        for i,k in enumerate([62,66,69,74,78,81,86]):
            n('flute',20,1.65+i*.29,k,.66,.115,.41)
        break
    # Basses, cellos, violas and second violins.
    n('bow',b,0,root,3.96 if b!=11 else 2.35,.24*arc,.33,.005)
    for j,k in enumerate(ch):
        n('legato',b,.028*j,k,3.98-.018*j,.15*arc,[.49,.04,-.37][j],.008)
    if quiet:
        # Three short woodwind droplets and an answering fourth two beats later.
        for pos,key,dur in phrase:
            n('clarinet',b,pos,key-12,.83,.31,-.20)
            n('flute',b,pos,key,dur,.26,.31,.012)
            n('bow',b,pos,key-24,.32,.11,.51,.004)
        if b==11:
            for i,k in enumerate([57,61,64,69,73,76]):
                n('bow',b,2.5+i*.25,k,.36,.08+.025*i,-.57,.002,i%2)
            cymbal(b,1.7,.2,True)
            for i in range(6): timp(b,2.5+.25*i,45,.052+.027*i,.38)
        continue
    # Alternating violin bows turn to sustained chords underneath the long tracking shot.
    if b<6 or tutti or b==19:
        pattern=[0,1,2,1,0,2,1,2] if b%2==0 else [2,1,0,1,2,1,0,1]
        for i,j in enumerate(pattern):
            gain=.155*arc*(1 if i%2 else 1.24)
            n('bow',b,.5*i,ch[j]+(12 if j<2 else 0),.48,gain,-.49,.004*(i%2),i%2)
            if tutti:
                n('bow',b,.5*i,ch[(i//2)%2],.44,gain*.84,.49,.012,i%2)
        if b in (3,5,13,15,17):
            for i,k in enumerate(ch+[ch[0]+12]):
                n('flute',b,3+.25*i,k+12,.36,.105,.54)
    else:
        for i,k in enumerate(ch):
            n('clarinet',b,1.54+i*.5,k+12,.6,.105,.11,.014)
        n('legato',b,0,ch[0]+12,3.83,.145,-.54)
    for pos,key,dur in phrase:
        # The flute opens. Horns take up the same line as the red fish enters.
        if solo:
            # Flute and first desk exchange the melody: no brass in the blue fish solo.
            if b==14:
                n('fluteleg',b,pos,key,dur,.335,.15)
                n('legato',b,pos,key-12,dur,.121,-.34,.028)
            else:
                n('bow',b,pos,key,dur,.245,-.53,.012)
                n('fluteleg',b,pos,key-12,dur,.184,.31)
        elif b<=3 or b in (18,19):
            n('fluteleg',b,pos,key,dur,.32,-.09)
            n('legato',b,pos,key-12,dur,.16,.38,.012)
        else:
            n('bow',b,pos,key,dur,.28*arc,-.59,.007)
            n('hornleg' if dur>=1 else 'horn',b,pos,key-12,dur,.338*arc,-.18)
            if tutti:
                n('trumpetleg' if dur>1 else 'trumpet',b,pos,key-12 if key>83 else key,dur,.156,.24,.013)
                n('fluteleg',b,pos,key,dur,.13,.36,.009)
            if 6<=b<=9:
                n('fluteleg',b,pos,key,dur,.132,.29,.006)
    if b==15:
        # Crescendo to the red fish on the 32-second downbeat.
        for i,k in enumerate([55,60,64,67,72,76]):
            n('bow',b,2.5+i*.25,k,.41,.066+.019*i,.4-.16*i,.004,i%2)
        cymbal(b,1.70,.145,True)
    if b in (0,4,6,8,12,16,18):
        timp(b,0,root,.49*arc,1.26)
        if b in (0,4,12,16): cymbal(b,0,.24*arc)
    if tutti or b in (4,5):
        for pos,g in [(0,.96),(2.5,.56)]:
            n('tuba',b,pos,root,.9,.26*g,.07)
            n('trombone',b,pos,root+12,.76,.191*g,.41,.01)
        timp(b,2.5,root+12,.26,.67)
        if b in (13,15,17):
            for j in range(4):timp(b,3+.25*j,root+12,.10+.049*j,.38)
    elif b in (2,3,19):
        n('hornleg',b,0,ch[1],3.56,.18,-.27)
        if b==19:cymbal(b,1.7,.205,True)

# One concert hall, with early reflections and decorrelated tails.
mix=np.zeros_like(mixes['strings'])
for bus,amount in [('winds',.22),('strings',.22),('brass',.25),('drums',.24)]:
    x=mixes[bus]
    mix+=x
    for side in range(2):
        t=mono_time(2.24)
        ir=rng.normal(size=len(t))*np.exp(-t/.307)
        ir[t<.029+side*.005]=0
        ir=signal.sosfilt(signal.butter(2,6500,fs=SR,output='sos'),ir)
        ir/=np.sqrt(np.sum(ir**2))
        mix[:,side]+=signal.oaconvolve(x[:,side]+.18*x[:,1-side],ir,mode='full')[:len(x)]*amount
mix=signal.sosfilt(signal.butter(2,32,fs=SR,btype='highpass',output='sos'),mix,axis=0)
mix[-int(.72*SR):]*=np.linspace(1,0,int(.72*SR))[:,None]**1.2
mix*=.94/np.max(abs(mix))
(ROOT/'work').mkdir(exist_ok=True)
sf.write(ROOT/'work/orchestra.wav',mix,SR,subtype='PCM_24')
