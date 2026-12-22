#!/usr/bin/env python3
"""
「획」 Opus 5.5 뮤직비디오 악보.

132 BPM으로 시작해 9마디에서 171.6 BPM(정확히 30% 빠르게)으로 기어를 바꾼다.
D단조에서 E단조로 올라가고, 끝은 E장조로 맺는다. 1~28마디, 끝 울림 포함 47초.

페이지 내용을 소리에 넣은 자리
- 2장 "30% 이상 빨라진 출력 속도": 9마디부터 템포가 132에서 171.6으로 1.3배가 된다.
- 3장 여덟 종목, 진 두 종목: 13~14마디의 먹방울 여덟 번. 5번째와 7번째는 획을 비껴가고 그 타격만 불협화음이며, 고치지 않고 그대로 둔다.
- 4장 두 시계: 15~17마디에서 플루트는 16분음표 3개, 저음 현은 4개 단위로 돌아 서로 엇갈린다.
- 5장 군더더기 덜기: 18마디 첫 박 총주 뒤에 호른 독주와 낮은 현의 맥박만 남는다.
- 6장 경계 앞에서 멈춤: 20마디 셋째 박에서 화면의 붓은 멈추지만 음악은 멈추지 않는다. 반음 상행이 21마디 절정으로 밀고 간다.
- 끝: 25~27마디 C#단조, A, B를 거쳐 28마디 E장조. 모델명과 AI 로스팅 직인은 28마디 첫 박에 처음 드러난다.

출력: score.json (악기별 음표, 타악기, 화면 동기용 cue)
"""
import json
import os
import random

random.seed(55)

BPM1, BPM2 = 132.0, 132.0 * 1.3
SHIFT_BAR = 9
TOTAL_DUR = 47.0


def bar_start(b):
    if b <= SHIFT_BAR:
        return (b - 1) * 4 * 60.0 / BPM1
    return (SHIFT_BAR - 1) * 4 * 60.0 / BPM1 + (b - SHIFT_BAR) * 4 * 60.0 / BPM2


def beat_len(b):
    return 60.0 / (BPM1 if b < SHIFT_BAR else BPM2)


def bt(b, beat=0.0):
    return bar_start(b) + beat * beat_len(b)


EXS = "/Library/Application Support/Logic/Sampler Instruments"
ORC = f"{EXS}/09 Orchestral"
STEM_DEFS = {
    "vln": f"{ORC}/09 Strings/String Ensemble.exs",
    "vln2": f"{ORC}/09 Strings/String Ensemble.exs",
    "low_str": f"{ORC}/09 Strings/String Ensemble.exs",
    "str_ost": f"{ORC}/09 Strings/String Ensemble.exs",
    "flute_leg": f"{ORC}/01 Woodwinds/Flute Solo Legato.exs",
    "flute_stac": f"{ORC}/01 Woodwinds/Flute Solo Staccato.exs",
    "clar_stac": f"{ORC}/01 Woodwinds/Clarinet Solo Staccato.exs",
    "horn_solo": f"{ORC}/02 Brass/French Horn Solo Legato.exs",
    "horns_leg": f"{ORC}/02 Brass/French Horns Legato.exs",
    "horns_stac": f"{ORC}/02 Brass/French Horns Staccato.exs",
    "tpt_leg": f"{ORC}/02 Brass/Trumpets Legato.exs",
    "tpt_stac": f"{ORC}/02 Brass/Trumpets Staccato.exs",
    "tbn_leg": f"{ORC}/02 Brass/Trombones Legato.exs",
    "tbn_stac": f"{ORC}/02 Brass/Trombones Staccato.exs",
    "tuba_leg": f"{ORC}/02 Brass/Tuba Solo Legato.exs",
    "brass_stac": f"{ORC}/02 Brass/Full Brass Staccato.exs",
    "brass_leg": f"{ORC}/02 Brass/Full Brass Legato.exs",
}

NOTE_MAP = {"C": 0, "C#": 1, "Db": 1, "D": 2, "D#": 3, "Eb": 3, "E": 4, "F": 5, "F#": 6, "Gb": 6,
            "G": 7, "G#": 8, "Ab": 8, "A": 9, "A#": 10, "Bb": 10, "B": 11}


def n(p):
    if isinstance(p, int):
        return p
    name, octv = (p[:2], int(p[2:])) if len(p) >= 2 and p[1] in "#b" else (p[:1], int(p[1:]))
    return (octv + 1) * 12 + NOTE_MAP[name]


stems = {k: {"exs": v, "notes": [], "cc11": [], "cc1": []} for k, v in STEM_DEFS.items()}
perc, harp, celesta, glass = [], [], [], []
cues = {"hits": [], "drops": [], "seals": [], "slashes": []}  # slashes는 비워 둔다(화면 갈라짐 효과 없음)


def note(stem, b, beat, dur_beats, pitch, vel=96, hum=4):
    t = max(0.0, bt(b, beat) + random.uniform(-hum, hum) / 1000.0)
    d = max(0.05, dur_beats * beat_len(b))
    stems[stem]["notes"].append({"t": round(t, 5), "dur": round(d, 5), "note": n(pitch),
                                 "vel": int(max(1, min(127, round(vel))))})


def chord(stem, b, beat, dur_beats, pitches, vel=96, spread=0):
    for i, p in enumerate(pitches):
        t = bt(b, beat) + i * spread / 1000.0
        d = max(0.05, dur_beats * beat_len(b))
        v = int(max(1, min(127, round(vel + random.uniform(-3, 3)))))
        stems[stem]["notes"].append({"t": round(t, 5), "dur": round(d, 5), "note": n(p), "vel": v})


def cc(stem, b, beat, val, kind="cc11"):
    stems[stem][kind].append({"t": round(max(0.0, bt(b, beat)), 5), "val": int(max(1, min(127, round(val))))})


def ramp(stem, b1, be1, v1, b2, be2, v2, steps=16, kind="cc11", curve=1.0):
    t1, t2 = bt(b1, be1), bt(b2, be2)
    for i in range(steps + 1):
        u = i / steps
        stems[stem][kind].append({"t": round(t1 + (t2 - t1) * u, 5),
                                  "val": int(max(1, min(127, round(v1 + (v2 - v1) * u ** curve))))})


def P(kind, b, beat, vel=0.8, **kw):
    d = {"kind": kind, "t": round(max(0.0, bt(b, beat)), 5), "vel": round(vel, 3)}
    for k, v in kw.items():
        d[k] = n(v) if k == "note" and isinstance(v, str) else v
    perc.append(d)


def timp_roll(b1, be1, b2, be2, pitch, v1=0.2, v2=0.95, rate=12.0):
    t1, t2 = bt(b1, be1), bt(b2, be2)
    t, i = t1, 0
    while t < t2 - 0.02:
        u = (t - t1) / max(1e-5, t2 - t1)
        vel = (v1 + (v2 - v1) * u ** 1.4) * (0.92 + 0.14 * (i % 2 == 0))
        perc.append({"kind": "timpani", "t": round(t, 5), "vel": round(vel, 3), "note": n(pitch), "soft": True})
        t += 1.0 / rate
        i += 1


def snare_roll(b1, be1, b2, be2, v1=0.15, v2=0.8, rate=16.0):
    t1, t2 = bt(b1, be1), bt(b2, be2)
    t = t1
    while t < t2 - 0.01:
        u = (t - t1) / max(1e-5, t2 - t1)
        perc.append({"kind": "snare_hit", "t": round(t, 5), "vel": round(v1 + (v2 - v1) * u ** 1.3, 3)})
        t += 1.0 / rate


def hit(b, beat, strength=1.0, kind="hit"):
    cues["hits"].append({"t": round(bt(b, beat), 5), "s": strength, "kind": kind})


def harp_gliss(b, beat, dur_beats, pitches, v1=0.5, v2=0.9, nd=2.2):
    t0 = bt(b, beat)
    dt = dur_beats * beat_len(b) / max(1, len(pitches) - 1)
    for i, p in enumerate(pitches):
        u = i / max(1, len(pitches) - 1)
        harp.append({"t": round(t0 + i * dt, 5), "note": n(p), "vel": round(v1 + (v2 - v1) * u, 3), "dur": nd})


def cel(b, beat, pitch, vel=0.6, dur=1.6):
    celesta.append({"t": round(bt(b, beat), 5), "note": n(pitch), "vel": vel, "dur": dur})


def glass_tone(b, beat, dur_beats, pitch, vel=0.35, attack=0.12, release=0.8):
    glass.append({"t": round(bt(b, beat), 5), "dur": round(dur_beats * beat_len(b), 5), "note": n(pitch),
                  "vel": vel, "attack": attack, "release": release})


def up(p, k):
    return n(p) + k


for k in stems:
    cc(k, 1, 0, 100)
    cc(k, 1, 0, 70, "cc1")

# 공통 리듬 엔진 -----------------------------------------------------------------
def ostinato(b, root, pattern, stem="vln", octave_notes=None, vel=(104, 84), sixteenth=True, piano=True):
    """root 기준 음정 패턴을 16분(또는 8분)음표로 한 마디 채운다."""
    step = 0.25 if sixteenth else 0.5
    count = 16 if sixteenth else 8
    r = n(root)
    for i in range(count):
        iv = pattern[i % len(pattern)]
        acc = (i % 4 == 0) or (i in (3, 6, 10, 13))
        note(stem, b, i * step, step * 0.9, r + iv, vel[0] if acc else vel[1], hum=2)
        if piano:
            note("str_ost", b, i * step, step * 0.85, r + iv - 12, 96 if acc else 74, hum=1)


def drums(b, pattern="drive", vel=1.0):
    """오케스트라 타악: 큰북과 팀파니가 박을 끌고, 작은북은 마디 끝 장식에만 쓴다."""
    root = "D2" if b < SHIFT_BAR else "E2"
    fifth = "A1" if b < SHIFT_BAR else "B1"
    if pattern == "drive":
        for be in (0, 1.5, 2.5):
            P("gran_cassa", b, be, 0.82 * vel)
        P("timpani", b, 0, 0.9 * vel, note=root)
        P("timpani", b, 2, 0.75 * vel, note=fifth)
        for be in (3.5, 3.75):
            P("timpani", b, be, 0.6 * vel, note=root)
    elif pattern == "epic":
        for be in (0, 0.75, 1.5, 2, 2.75, 3.5):
            P("gran_cassa", b, be, (0.95 if be in (0, 2) else 0.72) * vel)
        P("timpani", b, 2, 0.85 * vel, note=fifth)
        for be in (3.25, 3.5, 3.75):
            P("timpani", b, be, (0.55 + 0.1 * (be - 3.25) * 4) * vel, note=root)
        for be in (3.5, 3.625, 3.75, 3.875):
            P("snare_hit", b, be, (0.3 + 0.08 * (be - 3.5) * 8) * vel)


# ==============================================================================
# 1~2마디 (0.00~3.64초) 서곡: 번개가 아직 아무것도 쓰지 않은 종이를 비춘다. D단조
# ==============================================================================
P("tam_tam", 1, 0, 0.9)
P("gran_cassa", 1, 0, 1.0)
P("sub_drop", 1, 0, 0.8, freq_hi=90.0, freq_lo=32.0, dur=1.6)
P("timpani", 1, 0, 1.0, note="D2")
hit(1, 0, 1.0, "flash")
note("tuba_leg", 1, 0, 7.9, "D1", 118)
chord("tbn_leg", 1, 0, 7.9, ["D2", "A2"], 112)
chord("horns_leg", 1, 0, 7.9, ["D3", "F3", "A3", "D4"], 108)
ramp("horns_leg", 1, 0, 70, 2, 3.5, 124, curve=1.6)
ramp("tbn_leg", 1, 0, 80, 2, 3.5, 124, curve=1.6)
chord("brass_stac", 1, 0, 0.5, ["D3", "A3", "D4", "F4", "A4"], 127)
chord("low_str", 1, 0, 7.9, ["D2", "D3"], 110)
for i in range(32):  # 현 트레몰로 크레셴도
    note("vln", 1 + i // 16, (i % 16) * 0.25, 0.24, "A4" if i % 2 else "D5", 60 + i * 1.9, hum=1)
    note("vln2", 1 + i // 16, (i % 16) * 0.25, 0.24, "F4", 56 + i * 1.8, hum=1)
# 번개 두 번 (1마디 3박, 2마디 1박)과 세 번째(2마디 3박)
for (b, be, ch, s) in [(1, 2, ["D3", "A3", "D4", "F4"], 0.75), (2, 0, ["Bb2", "F3", "Bb3", "D4"], 0.85),
                       (2, 2, ["C3", "G3", "C4", "E4"], 0.9)]:
    chord("brass_stac", b, be, 0.45, ch, 124)
    chord("tpt_stac", b, be, 0.4, [up(ch[-1], 12), up(ch[-2], 12)], 120)
    P("gran_cassa", b, be, 0.9)
    P("timpani", b, be, 0.9, note=ch[0])
    P("crash", b, be, 0.55)
    hit(b, be, s, "flash")
timp_roll(2, 2.5, 3, 0, "A2", 0.25, 1.0, rate=14)
# 번개 사이 박마다 먹 한 방울이 빈 종이를 때린다
for (b, be, pitch) in [(1, 1, "A6"), (1, 3, "F6"), (2, 1, "D7")]:
    P("crystal_ping", b, be, 0.6, note=pitch)
    P("timpani", b, be, 0.55, note="A2")
    P("snare_rim", b, be, 0.5)
    hit(b, be, 0.7, "idrop")
P("rev_cym", 5, 2.2, 0.7, dur=0.85)   # 6마디 타격 앞의 숨을 채운다
P("rev_cym", 8, 2.0, 0.75, dur=0.9)   # 9마디 변속 앞
P("sus_cym", 12, 0, 0.45, dur=1.4)    # 13마디 앞
P("rev_cym", 2, 2.0, 0.85, dur=0.9)
for i, p in enumerate(["D4", "E4", "F4", "G4", "A4", "Bb4", "C5", "D5"]):  # 상행 질주
    note("flute_stac", 2, 2 + i * 0.25, 0.22, up(p, 12), 92 + i * 4)
    note("clar_stac", 2, 2 + i * 0.25, 0.22, p, 90 + i * 4)

# ==============================================================================
# 3~5마디 (3.64~9.09초) 점: 먹 방울이 떨어진다. 첫 방울은 5.5의 소수점이 된다
# ==============================================================================
# 3마디 첫 박: 점의 장으로 넘어가는 타격
hit(3, 0, 1.0, "open")
P("gran_cassa", 3, 0, 1.0)
P("crash", 3, 0, 0.95)
P("timpani", 3, 0, 1.0, note="D2")
P("sub_drop", 3, 0, 0.7, freq_hi=110.0, freq_lo=36.0, dur=1.0)
chord("brass_stac", 3, 0, 0.6, ["D2", "A2", "D3", "F3", "A3", "D4"], 127)
chord("tpt_stac", 3, 0, 0.5, ["D5", "A5"], 124)
chord("low_str", 3, 0, 0.6, ["D2", "D3"], 120)
chord("vln", 3, 0, 0.6, ["D5", "F5", "A5", "D6"], 118)

DROPS = [(3, 2), (4, 0), (4, 2), (5, 0), (5, 1), (5, 2), (5, 3)]
drop_pitch = ["A5", "D6", "F6", "E6", "A6", "C7", "D7"]
for i, (b, be) in enumerate(DROPS):
    cues["drops"].append({"t": round(bt(b, be), 5), "i": i})
    P("timpani", b, be, 0.75 + 0.03 * i, note="D2" if i % 2 == 0 else "A1")
    P("crystal_ping", b, be, 0.55 + 0.05 * i, note=drop_pitch[i])
    cel(b, be, drop_pitch[i], 0.55, 1.4)
    chord("horns_stac", b, be, 0.4, ["D3", "A3"], 104 + 3 * i)
    note("low_str", b, be, 0.5, "D2", 112)
    hit(b, be, 0.45 + 0.07 * i, "drop")
# 바닥에 깔리는 심장 박동과 점점 촘촘해지는 현
for b in (3, 4):
    for be in range(4):
        note("low_str", b, be, 0.45, "D2", 96)
        note("str_ost", b, be, 0.4, "D1", 100)
        note("str_ost", b, be + 0.5, 0.3, "D2", 80)
    for i in range(8):
        note("vln2", b, i * 0.5, 0.45, ["D4", "A4", "D4", "F4", "D4", "A4", "D4", "G4"][i], 84 + b * 3)
for i in range(8):
    P("timpani", 4, i * 0.5, 0.35 + 0.06 * i, note="D2" if i % 2 == 0 else "A1")
    P("gran_cassa", 4, i * 0.5, 0.3 + 0.05 * i)
for i in range(16):
    note("vln", 4, i * 0.25, 0.22, ["D5", "A5", "F5", "A5"][i % 4], 70 + i * 2, hum=1)
chord("horns_leg", 3, 0.5, 7.4, ["D3", "A3", "D4"], 96)
ramp("horns_leg", 3, 0.5, 60, 5, 3.9, 122, curve=1.5)
note("tuba_leg", 3, 0.5, 11.4, "D1", 110)
ostinato(5, "D4", [0, 0, 7, 0, 3, 0, 7, 12, 0, 0, 7, 0, 5, 3, 2, 0], vel=(108, 88))
note("low_str", 5, 0, 3.9, "D2", 118)
snare_roll(5, 0, 6, 0, 0.15, 0.85)
P("rev_cym", 5, 2.2, 0.9, dur=0.95)
harp_gliss(5, 2, 2, ["D4", "E4", "F4", "G4", "A4", "Bb4", "C5", "D5", "E5", "F5", "G5", "A5", "D6"], 0.5, 1.0)

# ==============================================================================
# 6~8마디 (9.09~14.55초) 획: 점을 이어 O를 긋는다. 주제 A
# ==============================================================================
THEME_D = [  # (마디 오프셋, 박, 길이, 음)
    (0, 0, 1.5, "D4"), (0, 1.5, 0.5, "A3"), (0, 2, 0.5, "D4"), (0, 2.5, 0.5, "E4"), (0, 3, 1, "F4"),
    (1, 0, 1.5, "G4"), (1, 1.5, 0.5, "F4"), (1, 2, 1, "E4"), (1, 3, 1, "C4"),
    (2, 0, 1, "D4"), (2, 1, 1, "A4"), (2, 2, 1, "Bb4"), (2, 3, 1, "B4"),
]
hit(6, 0, 1.0, "launch")
P("crash", 6, 0, 1.0)
P("sub_drop", 6, 0, 0.75, freq_hi=100.0, freq_lo=34.0, dur=1.1)
for (bo, be, d, p) in THEME_D:
    b = 6 + bo
    note("horns_leg", b, be, d * 0.96, p, 118)
    note("horns_leg", b, be, d * 0.96, up(p, -12), 112)
    note("tbn_leg", b, be, d * 0.96, up(p, -12), 114)
    note("vln", b, be, d * 0.96, up(p, 12), 112)
for b in (6, 7, 8):
    cc("horns_leg", b, 0, 120)
    cc("tbn_leg", b, 0, 118)
    cc("vln", b, 0, 116)
CH_D = {6: ("D3", [0, 0, 7, 0, 3, 0, 7, 0, 0, 0, 7, 0, 3, 0, 10, 7]),
        7: ("G3", [0, 0, 7, 0, 3, 0, 7, 0, -2, -2, 5, -2, 2, -2, 5, 0])}
for b, (root, pat) in CH_D.items():
    ostinato(b, up(root, 12), pat, stem="vln2", vel=(106, 86))
    drums(b, "drive")
    for be in range(4):
        note("low_str", b, be, 0.9, root if be < 2 or b == 6 else "C3", 112)
        note("tuba_leg", b, be, 0.9, up(root, -12) if b == 6 else ("G1" if be < 2 else "C2"), 104)
    for be in (0.5, 1.5, 2.5, 3.5):  # 트럼펫 엇박 찌르기
        chord("tpt_stac", b, be, 0.3, ["D5", "A5"] if b == 6 else ["D5", "G5"], 102)
# 8마디: Bb에서 B장조(새 조의 딸림화음)로 반음 밀어 올린다
ostinato(8, "Bb4", [0, 0, 7, 0, 4, 0, 7, 0], stem="vln2", vel=(108, 88))
for be in (0, 1):
    note("low_str", 8, be, 0.9, "Bb2", 114)
    note("tuba_leg", 8, be, 0.9, "Bb1", 108)
chord("brass_stac", 8, 0, 0.5, ["Bb2", "F3", "Bb3", "D4"], 120)
P("gran_cassa", 8, 0, 0.9)
P("timpani", 8, 0, 0.9, note="Bb1")
for be in (2, 3):
    chord("brass_stac", 8, be, 0.45, ["B2", "F#3", "B3", "D#4", "F#4"], 127)
    chord("tpt_stac", 8, be, 0.4, ["D#5", "F#5", "B5"], 124)
    note("low_str", 8, be, 0.9, "B2", 120)
    note("tuba_leg", 8, be, 0.9, "B1", 116)
    P("gran_cassa", 8, be, 1.0)
    P("timpani", 8, be, 1.0, note="B1")
    hit(8, be, 0.8, "stab")
timp_roll(8, 3.0, 9, 0, "B1", 0.4, 1.0, rate=16)
snare_roll(8, 2.5, 9, 0, 0.3, 0.95, rate=18)
P("rev_cym", 8, 2.6, 1.0, dur=0.6)

# ==============================================================================
# 9~12마디 (14.55~20.14초) 30% 빠르게: 171.6 BPM. 먹을 아껴도 붓은 더 멀리. E단조
# ==============================================================================
hit(9, 0, 1.0, "gear")
P("crash", 9, 0, 1.0)
P("tam_tam", 9, 0, 0.6)
P("sub_drop", 9, 0, 0.9, freq_hi=120.0, freq_lo=30.0, dur=1.2)
THEME_E = [
    (0, 0, 1.5, "E5"), (0, 1.5, 0.5, "B4"), (0, 2, 0.5, "E5"), (0, 2.5, 0.5, "F#5"), (0, 3, 1, "G5"),
    (1, 0, 1.5, "A5"), (1, 1.5, 0.5, "G5"), (1, 2, 1, "F#5"), (1, 3, 1, "D5"),
    (2, 0, 1, "E5"), (2, 1, 1, "C5"), (2, 2, 1, "A4"), (2, 3, 1, "E5"),
    (3, 0, 2, "F#5"), (3, 2, 1, "D#5"), (3, 3, 1, "B4"),
]
for (bo, be, d, p) in THEME_E:
    b = 9 + bo
    note("tpt_leg", b, be, d * 0.95, p, 122)
    note("horns_leg", b, be, d * 0.95, up(p, -12), 118)
    note("vln", b, be, d * 0.95, up(p, 12), 110)
    note("flute_leg", b, be, d * 0.95, up(p, 12), 100)
CH_E = {9: ("E3", "minor"), 10: ("C3", "major"), 11: ("A2", "minor"), 12: ("B2", "major")}
PAT = {"minor": [0, 0, 7, 0, 3, 0, 7, 12, 0, 0, 7, 0, 3, 7, 10, 7],
       "major": [0, 0, 7, 0, 4, 0, 7, 12, 0, 0, 7, 0, 4, 7, 11, 7]}
for b, (root, q) in CH_E.items():
    ostinato(b, up(root, 12), PAT[q], stem="vln2", vel=(110, 90))
    drums(b, "epic")
    P("timpani", b, 0, 0.95, note=up(root, -12) if n(root) >= n("C3") else root)
    for be in range(4):
        note("low_str", b, be, 0.45, root, 116)
        note("low_str", b, be + 0.5, 0.4, up(root, 12), 96)
        note("tuba_leg", b, be, 0.45, up(root, -12), 110)
        chord("tbn_stac", b, be + 0.5, 0.3, [up(root, 0), up(root, 7)], 104)
    chord("horns_stac", b, 1.5, 0.3, [up(root, 12), up(root, 19)], 110)
    chord("horns_stac", b, 3.5, 0.3, [up(root, 12), up(root, 19)], 110)
    hit(b, 0, 0.7 if b > 9 else 1.0, "bar")
harp_gliss(12, 2, 2, ["B3", "C#4", "D#4", "E4", "F#4", "G#4", "A#4", "B4", "C#5", "D#5", "F#5", "B5"], 0.5, 1.0)
snare_roll(12, 2, 13, 0, 0.35, 1.0, rate=20)

# ==============================================================================
# 13~18마디 (20.14~28.53초) 9~12마디의 총주를 그대로 이어 간다. 같은 E단조, 같은 악기, 같은 리듬
# (음색이 중간에 바뀌면 어색하다는 지적으로, 어긋난 화음과 플루트 시계와 호른 독주를 걷어냈다)
# ==============================================================================
CH_M = {13: ("E3", "minor"), 14: ("C3", "major"), 15: ("A2", "minor"), 16: ("B2", "major"),
        17: ("C3", "major"), 18: ("D3", "major")}
for b, (root, q) in CH_M.items():
    ostinato(b, up(root, 12), PAT[q], stem="vln2", vel=(110, 90))
    drums(b, "epic")
    P("timpani", b, 0, 0.9, note=up(root, -12) if n(root) >= n("C3") else root)
    for be in range(4):
        note("low_str", b, be, 0.45, root, 116)
        note("low_str", b, be + 0.5, 0.4, up(root, 12), 96)
        note("tuba_leg", b, be, 0.45, up(root, -12), 110)
        chord("tbn_stac", b, be + 0.5, 0.3, [up(root, 0), up(root, 7)], 104)
    chord("horns_stac", b, 1.5, 0.3, [up(root, 12), up(root, 19)], 110)
    chord("horns_stac", b, 3.5, 0.3, [up(root, 12), up(root, 19)], 110)
    hit(b, 0, 0.7, "bar")
# 주제를 한 번 더, 이번에는 한 옥타브 아래 호른과 첼로가 받는다
for (bo, be, d, p) in THEME_E:
    b = 13 + bo
    note("horns_leg", b, be, d * 0.95, p, 116)
    note("vln", b, be, d * 0.95, up(p, 12), 104)
    note("tpt_leg", b, be, d * 0.95, p, 110)
# 17~18마디: 호른과 트롬본이 길게 올라가 절정으로 민다
for b, chs in [(17, ["E3", "C4", "G4"]), (18, ["F#3", "D4", "A4"])]:
    chord("horns_leg", b, 0, 3.9, chs, 116)
    chord("tbn_leg", b, 0, 3.9, [up(chs[0], -12), chs[0]], 110)
ramp("horns_leg", 17, 0, 90, 18, 3.9, 127, curve=1.3)
hit(15, 0, 0.85, "timelapse")
hit(18, 0, 0.85, "remove")
P("crash", 15, 0, 0.7)
P("crash", 18, 0, 0.7)

# ==============================================================================
# 19~20마디 (28.53~31.33초) 칸을 넘기 전에 붓을 거둔다. 20마디 셋째 박에서 멈춤
# ==============================================================================
hit(19, 0, 0.8, "rush")
for b, (root, q) in {19: ("C3", "major"), 20: ("D3", "major")}.items():
    ostinato(b, up(root, 12), PAT[q], stem="vln2", vel=(112, 94))
    drums(b, "epic", 1.0)
    for be in range(4):
        note("low_str", b, be, 0.45, root, 118)
        note("tuba_leg", b, be, 0.45, up(root, -12), 112)
for i, (b, be, p) in enumerate([(19, 0, "C4"), (19, 1, "C#4"), (19, 2, "D4"), (19, 3, "D#4"), (20, 0, "E4"),
                                 (20, 1, "F4")]):
    chord("brass_leg", b, be, 0.95, [p, up(p, 7), up(p, 12)], 112 + i * 3)
    chord("tpt_leg", b, be, 0.95, [up(p, 12)], 116 + i * 2)
STOP_T = bt(20, 2)
cues["stop"] = {"t": round(STOP_T, 5), "end": round(bt(21, 0), 5)}
hit(20, 2, 1.0, "stop")
# 붓은 멈춰도 음악은 멈추지 않는다: 반음 상행을 F#, G까지 이어 21마디 C장조로 떨어뜨린다
for i, (be, p) in enumerate([(2, "F#4"), (3, "G4")]):
    chord("brass_leg", 20, be, 0.95, [p, up(p, 7), up(p, 12)], 122 + i * 3)
    chord("tpt_leg", 20, be, 0.95, [up(p, 12)], 122 + i * 3)
    chord("horns_leg", 20, be, 0.95, [up(p, -12), p], 118 + i * 3)
    P("timpani", 20, be, 0.9, note="D2" if be == 2 else "G1")
chord("low_str", 20, 2, 1.9, ["G1", "G2"], 124)
note("tuba_leg", 20, 2, 1.9, "G1", 120)
snare_roll(20, 0, 21, 0, 0.45, 1.0, rate=22)
timp_roll(20, 3, 21, 0, "G1", 0.6, 1.0, rate=18)
P("rev_cym", 20, 2.6, 1.0, dur=0.62)
glass_tone(20, 2.05, 1.9, "E7", 0.3, attack=0.05, release=0.3)

# ==============================================================================
# 21~24마디 (31.33~36.92초) 절정: 아직 마르지 않은 글씨. 총주
# ==============================================================================
hit(21, 0, 1.0, "climax")
P("tam_tam", 21, 0, 1.0)
P("sub_drop", 21, 0, 1.0, freq_hi=120.0, freq_lo=28.0, dur=1.6)
THEME_C = [
    (0, 0, 1.5, "E5"), (0, 1.5, 0.5, "B4"), (0, 2, 0.5, "E5"), (0, 2.5, 0.5, "F#5"), (0, 3, 1, "G5"),
    (1, 0, 1.5, "A5"), (1, 1.5, 0.5, "G5"), (1, 2, 1, "F#5"), (1, 3, 1, "A5"),
    (2, 0, 1.5, "B5"), (2, 1.5, 0.5, "A5"), (2, 2, 0.5, "G5"), (2, 2.5, 0.5, "F#5"), (2, 3, 1, "E5"),
    (3, 0, 1, "G5"), (3, 1, 1, "F#5"), (3, 2, 1, "A5"), (3, 3, 1, "B5"),
]
for (bo, be, d, p) in THEME_C:
    b = 21 + bo
    note("tpt_leg", b, be, d * 0.95, p, 126)
    note("horns_leg", b, be, d * 0.95, up(p, -12), 124)
    note("tbn_leg", b, be, d * 0.95, up(p, -24), 118)
    note("vln", b, be, d * 0.95, up(p, 12), 120)
    note("flute_leg", b, be, d * 0.95, up(p, 12), 108)
CH_C = {21: ("C3", "major"), 22: ("D3", "major"), 23: ("E3", "minor"), 24: ("C3", "major")}
for b, (root, q) in CH_C.items():
    ostinato(b, up(root, 12), PAT[q], stem="vln2", vel=(116, 98))
    drums(b, "epic", 1.08)
    P("crash", b, 0, 0.9)
    P("timpani", b, 0, 1.0, note=up(root, -12) if n(root) >= n("C3") else root)
    P("timpani", b, 2, 0.85, note=up(root, -5))
    for be in range(4):
        note("low_str", b, be, 0.45, root, 122)
        note("low_str", b, be + 0.5, 0.4, up(root, 12), 104)
        note("tuba_leg", b, be, 0.45, up(root, -12), 118)
        chord("tbn_stac", b, be + 0.5, 0.3, [root, up(root, 7)], 112)
    hit(b, 0, 1.0 if b == 21 else 0.85, "bar")
for k in ("tpt_leg", "horns_leg", "tbn_leg", "vln", "flute_leg"):
    cc(k, 21, 0, 124)
# 24마디 후반: D로 들어 올리고 팀파니 질주
for be in (2, 2.5, 3, 3.25, 3.5, 3.75):
    P("timpani", 24, be, 0.95, note="D2" if be < 3 else "B1")
    P("gran_cassa", 24, be, 0.9)
chord("brass_stac", 24, 2, 0.4, ["D3", "A3", "D4", "F#4"], 126)
chord("brass_stac", 24, 3, 0.4, ["B2", "F#3", "B3", "D#4"], 127)
P("rev_cym", 24, 2.6, 1.0, dur=0.6)

# ==============================================================================
# 25~28마디 (36.92~42.52초) 종장: 이름이 완성된다. E장조로 맺는다
# ==============================================================================
cues["reveal"] = round(bt(25, 0), 5)
hit(25, 0, 1.0, "reveal")
P("crash", 25, 0, 1.0)
P("tam_tam", 25, 0, 0.9)
P("sub_drop", 25, 0, 0.8, freq_hi=100.0, freq_lo=30.0, dur=1.5)
FIN = [(25, ["C#3", "G#3", "C#4", "E4"], "C#2"), (26, ["A2", "E3", "A3", "C#4"], "A1"), (27, ["B2", "F#3", "A3", "D#4"], "B1")]
for b, ch, bass in FIN:
    chord("brass_leg", b, 0, 3.9, ch, 120)
    chord("horns_leg", b, 0, 3.9, [up(p, 12) for p in ch[1:]], 116)
    chord("low_str", b, 0, 3.9, [bass, up(bass, 12)], 120)
    note("tuba_leg", b, 0, 3.9, up(bass, -12), 116)
    chord("vln2", b, 0, 3.9, [up(p, 12) for p in ch[1:]], 112)
    P("gran_cassa", b, 0, 1.0)
    P("timpani", b, 0, 1.0, note=bass)
    P("crash", b, 0, 0.8)
    for be in (1, 2, 3, 3.5):
        P("timpani", b, be, 0.7, note=bass)
    hit(b, 0, 0.8, "bar")
for (bo, be, d, p) in [(0, 0, 2, "E5"), (0, 2, 1, "C#5"), (0, 3, 1, "G#5"), (1, 0, 2, "A5"), (1, 2, 1, "E5"),
                       (1, 3, 1, "C#6"), (2, 0, 2, "B5"), (2, 2, 1, "A5"), (2, 3, 1, "D#5")]:
    b = 25 + bo
    note("tpt_leg", b, be, d * 0.96, p, 126)
    note("vln", b, be, d * 0.96, up(p, 12), 122)
    note("horns_leg", b, be, d * 0.96, up(p, -12), 120)
for i in range(16):  # 끝으로 몰아가는 현 16분음표
    note("vln2", 27, i * 0.25, 0.22, ["B4", "D#5", "F#5", "A5"][i % 4], 100 + i)
timp_roll(27, 2, 28, 0, "B1", 0.4, 1.0, rate=18)
snare_roll(27, 2, 28, 0, 0.3, 1.0, rate=22)
P("rev_cym", 27, 2.4, 1.0, dur=1.0)
# 28마디 첫 박: 마지막 화음 (E장조, 9도 추가). 길게 울린다
cues["final"] = round(bt(28, 0), 5)
hit(28, 0, 1.0, "final")
P("gran_cassa", 28, 0, 1.0)
P("crash", 28, 0, 1.0)
P("tam_tam", 28, 0, 1.0)
P("timpani", 28, 0, 1.0, note="E2")
P("sub_drop", 28, 0, 0.9, freq_hi=90.0, freq_lo=28.0, dur=2.4)
FINAL_T = bt(28, 0)
fin_beats = (TOTAL_DUR - 1.6 - FINAL_T) / beat_len(28)
chord("brass_leg", 28, 0, fin_beats, ["E2", "B2", "E3", "G#3", "B3", "E4", "F#4"], 124)
chord("horns_leg", 28, 0, fin_beats, ["B3", "E4", "G#4"], 120)
chord("tpt_leg", 28, 0, fin_beats * 0.7, ["E5", "G#5", "B5"], 124)
chord("vln", 28, 0, fin_beats, ["E5", "G#5", "B5", "E6", "F#6"], 120)
chord("vln2", 28, 0, fin_beats, ["B4", "E5", "G#5"], 116)
chord("low_str", 28, 0, fin_beats, ["E2", "E3"], 124)
note("tuba_leg", 28, 0, fin_beats, "E1", 120)
for k in ("brass_leg", "horns_leg", "vln", "vln2", "low_str", "tuba_leg"):
    ramp(k, 28, 0.2, 124, 28, fin_beats, 40, curve=0.8)
ramp("tpt_leg", 28, 0.2, 124, 28, fin_beats * 0.7, 30, curve=0.8)
timp_roll(28, 0.25, 28, fin_beats * 0.75, "E2", 0.9, 0.08, rate=14)
harp_gliss(28, 0, 2, ["E3", "F#3", "G#3", "B3", "C#4", "E4", "F#4", "G#4", "B4", "C#5", "E5", "F#5", "G#5", "B5", "E6"], 0.6, 1.0, 3.5)
glass_tone(28, 0.5, fin_beats, "B6", 0.22, attack=0.4, release=1.2)
glass_tone(28, 0.5, fin_beats, "E7", 0.16, attack=0.6, release=1.2)

# 마지막 한 방울: 다음 획을 함께 긋자는 자리
cues["lastdrop"] = round(bt(28, 3), 5)
P("crystal_ping", 28, 3, 0.75, note="E7")
cel(28, 3, "B6", 0.55, 2.4)
P("timpani", 28, 3, 0.35, note="E2")

# ------------------------------------------------------------------------------
for k in stems:
    stems[k]["notes"].sort(key=lambda x: x["t"])
    stems[k]["cc11"].sort(key=lambda x: x["t"])
    stems[k]["cc1"].sort(key=lambda x: x["t"])
for lst in (perc, harp, celesta, glass):
    lst.sort(key=lambda x: x["t"])

bars = [round(bar_start(b), 5) for b in range(1, 30)]
meta = {
    "total_dur": TOTAL_DUR, "bpm": [BPM1, BPM2], "shift_bar": SHIFT_BAR,
    "beat_sec": [60 / BPM1, 60 / BPM2], "bar_sec": [240 / BPM1, 240 / BPM2],
    "bars": bars, "cues": cues, "acts": [], "key_hits": {},
}
out = {"meta": meta, "stems": stems, "perc": perc, "harp": harp, "celesta": celesta, "glass": glass}
base = os.path.dirname(os.path.abspath(__file__))
with open(os.path.join(base, "score.json"), "w") as f:
    json.dump(out, f)
with open(os.path.join(base, "..", "web", "cues.js"), "w") as f:
    f.write("// compose_score.py가 만든 파일. 고치지 않는다.\nwindow.CUES = " + json.dumps({"bars": bars, **cues, "total": TOTAL_DUR}) + ";\n")
print("bars:", [round(x, 2) for x in bars[:4]], "...", round(bars[24], 2), round(bars[27], 2))
print("notes:", sum(len(s["notes"]) for s in stems.values()), "perc:", len(perc))
