"""거북선 인트로의 악보. 75 BPM, 한 마디 3.2초. 한 마디가 노 한 번이다.
주제는 레 프리지아 계열의 낮은 금관 진군 동기다. 반음(Eb)과 증4도(Ab)로 위협을 만들고, 3+3+2 박으로 밀어붙인다."""
import json
BT=.8;E8=.4;BAR=3.2;DUR=57
L="/Library/Application Support/Logic/Sampler Instruments/09 Orchestral/";B=L+"02 Brass/"
S={}
def st(n,exs):S[n]=dict(exs=exs,notes=[],cc11=[],cc1=[]);return S[n]
def nt(s,t,d,ns,v):
    for n in (ns if isinstance(ns,(list,tuple)) else [ns]): s['notes'].append(dict(t=round(t,4),dur=round(d,4),note=n,vel=int(max(1,min(127,v)))))
def cc(s,pts):
    t=pts[0][0];i=0
    while t<=pts[-1][0]:
        while i<len(pts)-2 and t>pts[i+1][0]:i+=1
        a,b=pts[i],pts[i+1];u=min(1,max(0,(t-a[0])/(b[0]-a[0])));s['cc11'].append(dict(t=round(t,3),val=int(a[1]+(b[1]-a[1])*u)));t+=.05
STR=L+"09 Strings/String Ensemble.exs"
low=st('low',STR);hi=st('hi',STR);ost=st('ost',STR);trm=st('trem','gm:44')
hn=st('horns',B+"French Horns Legato.exs");tb=st('tbn',B+"Trombones Legato.exs");tu=st('tuba',B+"Tuba Solo Legato.exs");tp=st('tpt',B+"Trumpets Legato.exs")
hs=st('hornst',B+"French Horns Staccato.exs");ts=st('tbnst',B+"Trombones Staccato.exs");us=st('tubast',B+"Tuba Solo Staccato.exs");bs=st('stac',B+"Full Brass Staccato.exs");bf=st('brass',B+"Full Brass Legato.exs")
dg=st('daegeum','gm:77');tk=st('taiko','gm:116')
VOX=[];H=[];BR=[] # 합창(시각, 길이, 음, 모음, 세기) / 타악 / 낮은 포효
def vx(t,d,ns,k,v):VOX.extend((round(t,4),d,n,k,v) for n in ns)
def h(t,v,dist=1,k='big'):H.append((round(t,4),v,round(min(1,max(0,dist)),3),k))
# 1. 해무(0~19.2). 멀리서 북이 하나씩, 남자들의 낮은 웅얼거림이 다가온다
nt(low,2.4,17.0,[26,38],62);cc(low,[(0,0),(2.4,8),(9,44),(16,90),(19.0,112),(19.3,86),(25.4,116),(30.4,112),(41.6,118),(51,127),(54,90),(57,0)])
nt(trm,8,8,[62,63],50);nt(trm,14.4,4.8,[62,63,68],64);cc(trm,[(0,0),(8,0),(13,36),(18.9,110),(19.3,0),(23.2,0),(25.5,118),(25.6,0),(48,0),(51,120),(51.4,0),(57,0)])
for t,d,n,v in[(6.4,1.5,74,58),(8.0,.35,75,56),(8.4,1.9,69,60),(11.2,.5,68,58),(11.7,2.4,62,62)]:nt(dg,t,d,n,v)
cc(dg,[(0,70),(6.4,66),(12,78),(14.5,20),(57,0)])
vx(9.6,3.1,[38],'u',.30);vx(12.8,3.1,[38,45],'u',.45);vx(16.0,3.1,[38,44,50],'o',.75)
h(1.6,.55,0);h(4.8,.62,.03);h(6.4,.55,.06);h(8.0,.64,.10);h(9.2,.35,.12);h(9.6,.78,.16)
for i in(3.5,4):
    for k in([1,2,3.5] if i==3.5 else [0,1.5,2,3]):h((3 if i==3.5 else i)*BAR+k*BT,.64+.2*(k==0),.10+(i-3)*.22+k*.03)
for e,a in[(0,1.1),(3,.8),(4,.7),(6,.9),(7,.7)]:h(16+e*E8,a,.6+e*.04)
for t,n in[(12.8,[38]),(14.4,[39]),(16.0,[38]),(17.2,[44]),(18.0,[43])]:nt(tb,t,1.5 if t<16 else 1.0,n,70);nt(tu,t,1.5 if t<16 else 1.0,n,72)
for i in range(8):h(18.0+i*.1,.24+i*.10,.75,'mid')
# 진군 동기. 여덟분음표 16칸. 강세는 3+3+2
RIFF={0:0,3:0,4:0,6:1,8:0,11:6,12:0,14:5,15:1}
def riff(t0,n,root,v,full=1):
    """root: 화음 밑음(D2=38). root가 칸마다 바뀌면 목록으로 준다."""
    for e,o in RIFF.items():
        if e>=n:continue
        r=root[e] if isinstance(root,list) else root;t=t0+e*E8;a=v*(1 if e%8 in(0,3,6) else .82);o=o if r==38 else (0 if o in(0,6) else o)
        nt(ts,t,.3,[r+o,r+o+7] if full>1 and o==0 else r+o,a);nt(us,t,.3,r+o if r+o<48 else r+o-12,a);nt(bs,t,.3,[r+o,r+o+12],a*.9)
        if full>1:nt(hs,t,.3,r+o+12,a)
def sixt(t0,n,root,v,tri=(0,3,7)):
    for i in range(n*2):
        r=(root[i//2] if isinstance(root,list) else root)+12;p=[0,0,tri[1],0,0,1 if r==50 else tri[1],tri[2],0][i%8];nt(ost,t0+i*.2,.16,[r+p]+([r+p+12] if v>95 else []),v*(1 if i%8 in(0,6) or i%16==12 else .70))
def war(t0,n,g,anv=1,shout=0,step=1):
    """n칸(여덟분음표)짜리 전쟁 북. 강세마다 큰북, 뒤 칸에 쇠, 박마다 발소리"""
    for e in range(n):
        t=t0+e*E8;x=e%8 in(0,3,6)
        if e%8==0:h(t,1.18*g);h(t,.9*g,1,'sub')
        elif x:h(t,1.0*g)
        elif e%8 in(4,7):h(t,.62*g)
        if e%2==0:h(t,(.9 if e%4==0 else .7)*g*step,1,'step')
        if anv and e%8 in(2,5):h(t,(.85 if e%8==2 else .65)*g*anv,1,'anvil')
        if e%8==7:h(t+.2,.75*g,1,'mid');h(t+.3,.6*g,1,'mid')
        h(t,.55*g*(1 if x else .55),1,'mid');h(t+.2,.32*g,1,'mid')
        if shout and x:vx(t,.34 if e%8!=6 else .6,[38,45,50] if e%8==0 else [38,45],'a' if e%8==0 else 'o',shout*(1 if e%8==0 else .8))
def hit(t,v,root=26,braam=1):
    h(t,1.35*v);h(t,1.1*v,1,'sub');h(t,.8*v,1,'gong');h(t,.7*v,1,'anvil');BR.append((round(t,3),root,braam*v))
    nt(bs,t,.6,[root+12,root+19,root+24,root+31],122)
# 2. 노의 대열(19.2~25.6): 동기가 처음 나온다
hit(19.2,.8);riff(19.2,16,38,96);war(19.2,16,.80,.8,.0);sixt(19.2,16,38,78);nt(low,19.2,6.3,[26,38],100)
vx(19.2,3.1,[38,45],'o',.6);vx(22.4,3.1,[39,46],'o',.7)
for t,d,n in[(22.4,1.15,50),(23.6,1.15,51),(24.8,.8,56)]:nt(hn,t,d,[n,n-12],96)
# 노 장면의 끝(24.0~25.6): 북이 몰아치고 합창이 차올라 다음 컷을 연다
h(24.0,.9,1,'rise');vx(24.0,1.5,[44,50,56],'o',.95);nt(trm,23.2,2.3,[62,63,68,74],92)
for i in range(16):h(24.0+i*.1,.30+.05*i,.95,'mid')
# 화음을 쌓는다
def chord(t,d,root,tri,v,top=0):
    nt(low,t,d*.98,[root-12,root],v);nt(tu,t,d*.96,root if root<46 else root-12,v);nt(tb,t,d*.96,[root+12+q for q in tri[1:]],v-6);nt(bf,t,d*.96,[root,root+7,root+12],v-4)
    nt(hi,t,d*.98,[root+24+q+(12 if top else 0) for q in tri],v-10);vx(t,d*.97,[root+(0 if root>=38 else 12),root+7]+[root+12+q for q in tri[:2]],'a' if v>104 else 'o',min(1.1,v/108))
mi=(0,3,7);ma=(0,4,7)
def mel(seq,t,v,up=0,tpt=0):
    for d,n in seq:
        nt(hn,t,d*BT*.98,[n,n-12],v);nt(tb,t,d*BT*.98,n-12,v-4)
        if tpt:nt(tp,t,d*BT*.98,[n+12*up] if n+12*up<=82 else n,v)
        if up:nt(hi,t,d*BT*.98,[n+12,n+24] if n<70 else [n,n+12],v)
        t+=d*BT
cc(hi,[(0,60),(30.4,88),(41.6,112),(51,127),(53,116),(56.5,0)]);cc(ost,[(0,80),(19.2,74),(25.5,100),(30.4,100),(41.6,118),(51,127),(57,110)])
# 4. 철갑 지붕(30.4~36.8): 레단조, 파단조, 내림마장조
R=[38]*8+[41]*4+[39]*4;hit(30.4,1.0);riff(30.4,16,R,108,2);war(30.4,16,.95,1,.75);sixt(30.4,16,R,96)
for t,d,r,q in[(30.4,3.2,38,mi),(33.6,1.6,41,mi),(35.2,1.6,39,ma)]:chord(t,d,r,q,96)
mel([(1.5,62),(.5,65),(1,63),(1,62),(1.5,68),(.5,67),(1,65),(1,63)],30.4,108)
# 5. 뱃머리 정면(36.8~41.6): 레단조, 내림나단조
R=[38]*6+[34]*6;hit(36.8,1.05);riff(36.8,12,R,112,2);war(36.8,12,1.0,1,.9);sixt(36.8,12,R,102)
for t,d,r,q in[(36.8,2.4,38,mi),(39.2,2.4,34,mi)]:chord(t,d,r,q,103,1)
mel([(1.5,69),(1.5,65),(1.5,73),(.5,72),(1,70)],36.8,114,0,1)
# 6. 옆모습(41.6~46.4): 증4도로 마주 선 두 단조, 레와 내림라
R=[38]*6+[44]*6;hit(41.6,1.12);riff(41.6,12,R,118,2);war(41.6,12,1.10,1.1,1.05);sixt(41.6,12,R,110)
for t,d,r,q in[(41.6,2.4,38,mi),(44.0,2.4,32,mi)]:chord(t,d,r,q,110,1)
mel([(1.5,74),(1.5,77),(1.5,75),(.5,71),(1,75)],41.6,120,0,1)
# 7. 학익진(46.4~51.2): 내림나단조, 내림사장조, 내림마단조, 가장조로 끌어올린다
R=[34]*3+[42]*3+[39]*2+[33]*4;hit(46.4,1.18,22);riff(46.4,8,R,122,2);war(46.4,8,1.18,1.15,1.1);sixt(46.4,12,R,116)
for t,d,r,q in[(46.4,1.2,34,mi),(47.6,1.2,42,ma),(48.8,.8,39,mi),(49.6,1.2,33,ma)]:chord(t,d,r,q,116,1)
mel([(1.5,77),(1.5,78),(1,75),(1.5,76)],46.4,124,0,1);nt(trm,49,1.8,[69,70,73,76],110)
for i in range(12):h(49.6+i*.1,.45+.05*i,1,'mid')
for k in range(3):h(49.6+k*.4,.85+k*.12);h(49.6+k*.4,.7+k*.1,1,'step')
h(49.6,1.1,1,'rise')
# 마지막 한 타: 장조로 풀지 않고 레와 라만 울린다
hit(51.2,1.5,26,1.3);h(51.2,1.4,1,'big');h(51.215,1.3,1,'big')
nt(hs,51.2,.3,[50,57,62],126);nt(ts,51.2,.3,[38,45,50],126);nt(us,51.2,.3,38,126)
nt(low,51.2,1.7,[26,33,38],127);nt(tu,51.3,1.4,38,122);nt(tb,51.3,1.4,[38,45,50],122);nt(hn,51.3,1.45,[50,57,62],122);nt(bf,51.3,1.4,[38,45,50,57],122);nt(tp,51.3,1.3,[62,69,74],118);nt(hi,51.3,1.6,[62,69,74,86],116);vx(51.3,1.7,[38,45,50,57,62],'a',1.25)
for s_,p in((hn,[(0,100),(19,100),(25.5,116),(30.4,118),(41.6,118),(51.2,127),(53.5,112),(56,0)]),(tp,[(0,90),(41.6,108),(51.2,124),(53.5,108),(56,0)]),(tb,[(0,60),(12.8,50),(19,112),(25.5,116),(30.4,118),(51.2,127),(53.5,112),(56,0)]),(tu,[(0,60),(12.8,60),(19,112),(30,112),(51,127),(56,0)]),(bf,[(0,90),(30,100),(51,127),(53.5,112),(56,0)])):cc(s_,p)
for t,v,d,k in H:
    if k=='big' and d>.5:nt(tk,t,1.,45,60+50*v)
# 악보의 시각은 처음 판 기준이다. 25.6~30.4초(노 클로즈업)를 뺐으므로 그 뒤를 4.8초 당긴다
Z=4.8;sh=lambda t:t if t<25.6 else t-Z
def keep(t):return t<25.6-1e-6 or t>=30.4-1e-6
for q in S.values():
    q['notes']=[dict(n,t=round(sh(n['t']),4)) for n in q['notes'] if keep(n['t'])]
    for c in('cc11','cc1'):q[c]=[dict(n,t=round(sh(n['t']),3)) for n in q[c] if keep(n['t'])]
VOX=[(round(sh(a[0]),4),*a[1:]) for a in VOX if keep(a[0])];H=[(round(sh(a[0]),4),*a[1:]) for a in H if keep(a[0])];BR=[(round(sh(a[0]),3),*a[1:]) for a in BR if keep(a[0])];DUR-=Z
json.dump(dict(meta=dict(total_dur=DUR),stems={k:v for k,v in S.items() if v['notes']}),open('score.json','w'));json.dump(H,open('hits.json','w'));json.dump(dict(vox=VOX,braam=BR),open('voices.json','w'))
print({k:(len(v['notes']),min(n['note'] for n in v['notes']),max(n['note'] for n in v['notes'])) for k,v in S.items()},len(VOX),len(H))
