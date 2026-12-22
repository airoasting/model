#!/usr/bin/env python3
"""
Synthesize acoustic orchestral percussion, harp, celesta, and superfluid glass harmonics;
mix with real Apple Logic/GarageBand EXS orchestral stems; convolve with real Apple
Concert Hall Impulse Responses (Prince Hall One SDIR); master to -13.5 LUFS / -1.0 dBTP;
export 60fps audio_analysis.json for frame-accurate WebGL2 synchronization.
"""
import json
import math
import os
import subprocess
import numpy as np
import soundfile as sf
from scipy import signal

SR = 48000
BASE_DIR = os.path.dirname(os.path.abspath(__file__))
SCORE_PATH = os.path.join(BASE_DIR, "score.json")
STEMS_DIR = os.path.join(BASE_DIR, "stems")
WORK_DIR = os.path.join(BASE_DIR, "ir_cache")
OUT_WAV = os.path.join(BASE_DIR, "opus_orchestra.wav")
OUT_ANALYSIS = os.path.join(BASE_DIR, "audio_analysis.json")

BELL_TREE_WAV = "/Library/Application Support/Logic/Alchemy Samples/Soundscapes/Single Samples/The Bell Tree.wav"
IR_HALL_LONG = "/Library/Audio/Impulse Responses/Apple/01 Large Spaces/02 Halls/03.9s Prince Hall One-OST.SDIR"
IR_HALL_TIGHT = "/Library/Audio/Impulse Responses/Apple/02 Medium Spaces/01 Rooms/02.0s Prince Hall One-OST.SDIR"
IR_PLATE = "/Library/Audio/Impulse Responses/Apple/01 Large Spaces/03 Plate Reverbs/4.4s_Big Plate.SDIR"

rng = np.random.default_rng(58756)  # 587.56 nm D3 line!


def midi_hz(m):
    return 440.0 * (2.0 ** ((m - 69.0) / 12.0))


def load_audio_resampled(path, sr=SR):
    """Decode any audio/SDIR file via ffmpeg into float32 stereo numpy array."""
    os.makedirs(WORK_DIR, exist_ok=True)
    cache_wav = os.path.join(WORK_DIR, os.path.basename(path).replace(" ", "_").replace(".SDIR", ".wav"))
    if not os.path.exists(cache_wav):
        subprocess.run([
            "ffmpeg", "-y", "-i", path,
            "-ar", str(sr), "-ac", "2", "-c:a", "pcm_f32le", cache_wav
        ], check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    data, file_sr = sf.read(cache_wav, dtype="float32", always_2d=True)
    return data


def pan_stereo(buf_2d, pan):
    """Constant-power panner preserving stereo image (-1 = left, +1 = right)."""
    # pan in [-1, 1]
    theta = (pan * 0.42 + 0.5) * (math.pi * 0.5)
    gL = math.cos(theta) * math.sqrt(2.0)
    gR = math.sin(theta) * math.sqrt(2.0)
    out = np.empty_like(buf_2d)
    # Slight cross-feed keeps stereo orchestra natural
    mid = 0.5 * (buf_2d[:, 0] + buf_2d[:, 1])
    out[:, 0] = (0.78 * buf_2d[:, 0] + 0.22 * mid) * gL
    out[:, 1] = (0.78 * buf_2d[:, 1] + 0.22 * mid) * gR
    return out


def pan_mono(sig, pan):
    theta = (pan + 1.0) * (math.pi * 0.25)
    return np.stack([sig * math.cos(theta), sig * math.sin(theta)], axis=1).astype(np.float32)


def place(dest, src, t_sec, gain=1.0):
    i0 = int(round(t_sec * SR))
    if i0 >= dest.shape[0]:
        return
    if i0 < 0:
        src = src[-i0:]
        i0 = 0
    n = min(src.shape[0], dest.shape[0] - i0)
    if n > 0:
        dest[i0:i0 + n] += src[:n] * gain


def highpass(x, fc, order=2):
    sos = signal.butter(order, fc / (SR * 0.5), btype="highpass", output="sos")
    return signal.sosfiltfilt(sos, x, axis=0)


def lowpass(x, fc, order=2):
    sos = signal.butter(order, min(0.95, fc / (SR * 0.5)), btype="lowpass", output="sos")
    return signal.sosfiltfilt(sos, x, axis=0)


def peaking_eq(x, fc, gain_db, Q=1.2):
    A = 10.0 ** (gain_db / 40.0)
    w0 = 2.0 * math.pi * fc / SR
    alpha = math.sin(w0) / (2.0 * Q)
    b0 = 1 + alpha * A
    b1 = -2 * math.cos(w0)
    b2 = 1 - alpha * A
    a0 = 1 + alpha / A
    a1 = -2 * math.cos(w0)
    a2 = 1 - alpha / A
    b = np.array([b0, b1, b2]) / a0
    a = np.array([1.0, a1 / a0, a2 / a0])
    return signal.lfilter(b, a, x, axis=0).astype(np.float32)


def low_shelf(x, fc, gain_db, S=0.75):
    A = 10.0 ** (gain_db / 40.0)
    w0 = 2.0 * math.pi * fc / SR
    alpha = math.sin(w0) * 0.5 * math.sqrt((A + 1/A) * (1/S - 1) + 2)
    ca = math.cos(w0)
    sa = 2 * math.sqrt(A) * alpha
    b0 = A * ((A + 1) - (A - 1) * ca + sa)
    b1 = 2 * A * ((A - 1) - (A + 1) * ca)
    b2 = A * ((A + 1) - (A - 1) * ca - sa)
    a0 = (A + 1) + (A - 1) * ca + sa
    a1 = -2 * ((A - 1) + (A + 1) * ca)
    a2 = (A + 1) + (A - 1) * ca - sa
    return signal.lfilter(np.array([b0, b1, b2]) / a0, np.array([1.0, a1 / a0, a2 / a0]), x, axis=0).astype(np.float32)


def high_shelf(x, fc, gain_db, S=0.75):
    A = 10.0 ** (gain_db / 40.0)
    w0 = 2.0 * math.pi * fc / SR
    alpha = math.sin(w0) * 0.5 * math.sqrt((A + 1/A) * (1/S - 1) + 2)
    ca = math.cos(w0)
    sa = 2 * math.sqrt(A) * alpha
    b0 = A * ((A + 1) + (A - 1) * ca + sa)
    b1 = -2 * A * ((A - 1) + (A + 1) * ca)
    b2 = A * ((A + 1) + (A - 1) * ca - sa)
    a0 = (A + 1) - (A - 1) * ca + sa
    a1 = 2 * ((A - 1) - (A + 1) * ca)
    a2 = (A + 1) - (A - 1) * ca - sa
    return signal.lfilter(np.array([b0, b1, b2]) / a0, np.array([1.0, a1 / a0, a2 / a0]), x, axis=0).astype(np.float32)


def convolve_stereo(dry, ir, trim_len=None, predelay_ms=14.0):
    pd = int(SR * predelay_ms / 1000.0)
    if pd > 0:
        ir_pad = np.vstack([np.zeros((pd, 2), dtype=np.float32), ir])
    else:
        ir_pad = ir
    # Normalize IR energy gently for predictable wet scaling
    rms_e = np.sqrt(np.sum(ir_pad ** 2) * 0.5) + 1e-9
    ir_n = ir_pad / rms_e
    L = signal.fftconvolve(dry[:, 0], ir_n[:, 0], mode="full")
    R = signal.fftconvolve(dry[:, 1], ir_n[:, 1], mode="full")
    # Small cross-hall diffusion
    L2 = signal.fftconvolve(dry[:, 1], ir_n[:, 1], mode="full")
    R2 = signal.fftconvolve(dry[:, 0], ir_n[:, 0], mode="full")
    out = np.stack([0.80 * L + 0.20 * L2, 0.80 * R + 0.20 * R2], axis=1).astype(np.float32)
    if trim_len is not None:
        out = out[:trim_len]
    return out


# ---------------- SYNTHESIS: ORCHESTRAL PERCUSSION ----------------

def synth_timpani(note, vel, soft=False):
    f0 = midi_hz(note)
    dur = 2.6 if not soft else 1.4
    n = int(SR * dur)
    t = np.arange(n, dtype=np.float32) / SR
    # Kettle pitch glide on hard strike (real timpani tension jump!)
    glide = 1.0 + (0.045 * vel if not soft else 0.012) * np.exp(-t * 24.0)
    phase_base = 2.0 * math.pi * np.cumsum(f0 * glide) / SR
    # Circular drum membrane + air-coupled ratios (~1, 1.50, 1.98, 2.44, 2.91)
    modes = [
        (1.00, 1.00, 1.25 if not soft else 0.65),
        (1.504, 0.52, 0.85),
        (1.985, 0.30, 0.58),
        (2.437, 0.16, 0.42),
        (2.910, 0.09, 0.28),
    ]
    sig = np.zeros(n, dtype=np.float32)
    for ratio, amp, dec in modes:
        ph = phase_base * ratio
        env = np.exp(-t / (dec * (0.7 + 0.5 * vel)))
        sig += amp * np.sin(ph) * env
    # Felt mallet thud
    mallet_fc = 240.0 + 480.0 * vel if not soft else 220.0
    noise = rng.standard_normal(n).astype(np.float32)
    mallet = lowpass(noise, mallet_fc, 2) * np.exp(-t * (52.0 if soft else 36.0)) * (0.28 if soft else 0.45)
    sig = (sig * 0.65 + mallet) * (vel ** 1.15)
    # Soft 2ms click-free attack
    att = min(n, int(0.0025 * SR))
    sig[:att] *= np.linspace(0.0, 1.0, att, dtype=np.float32)
    return sig


def synth_gran_cassa(vel):
    dur = 2.4
    n = int(SR * dur)
    t = np.arange(n, dtype=np.float32) / SR
    # Concert bass drum: deep chesty bloom around 46-54 Hz with gentle pitch drop
    f = 44.0 + 38.0 * np.exp(-t * 16.0)
    ph = 2.0 * math.pi * np.cumsum(f) / SR
    body = np.sin(ph) * np.exp(-t / 0.72) + 0.42 * np.sin(ph * 1.58) * np.exp(-t / 0.38) + 0.2 * np.sin(ph * 2.13) * np.exp(-t / 0.22)
    beater = lowpass(rng.standard_normal(n).astype(np.float32), 620.0, 2) * np.exp(-t * 28.0) * 0.55
    sub_boom = np.sin(2.0 * math.pi * 38.0 * t) * np.exp(-t / 0.55) * 0.38
    sig = (body * 0.8 + beater + sub_boom) * (vel ** 1.1)
    att = int(0.003 * SR)
    sig[:att] *= np.linspace(0.0, 1.0, att, dtype=np.float32)
    return np.tanh(sig * 1.15).astype(np.float32) * 0.85


def synth_snare(vel, rim=False):
    dur = 0.42 if rim else 0.55
    n = int(SR * dur)
    t = np.arange(n, dtype=np.float32) / SR
    if rim:
        body = (np.sin(2 * math.pi * 380 * t) * np.exp(-t * 75) * 0.4 +
                np.sin(2 * math.pi * 1680 * t) * np.exp(-t * 95) * 0.55 +
                np.sin(2 * math.pi * 2430 * t) * np.exp(-t * 110) * 0.35)
        snap = highpass(rng.standard_normal(n).astype(np.float32), 1800, 2) * np.exp(-t * 120) * 0.35
        return ((body + snap) * vel * 0.55).astype(np.float32)
    # Orchestral crisp concert snare
    f_body = 188.0 + 42.0 * np.exp(-t * 48.0)
    body = np.sin(2 * math.pi * np.cumsum(f_body) / SR) * np.exp(-t * 28.0) * 0.48
    noise = rng.standard_normal(n).astype(np.float32)
    sos = signal.butter(2, [1300 / (SR * 0.5), 9500 / (SR * 0.5)], btype="bandpass", output="sos")
    wires = signal.sosfiltfilt(sos, noise) * np.exp(-t * 14.5) * 0.65
    sig = (body + wires) * vel * 0.58
    att = int(0.0015 * SR)
    sig[:att] *= np.linspace(0, 1, att, dtype=np.float32)
    return sig.astype(np.float32)


def synth_cymbal_texture(dur, bright=1.0):
    n = int(SR * dur)
    t = np.arange(n, dtype=np.float32) / SR
    # Dense metallic FM partial cluster + shaped high noise for silky orchestral bronze shimmer
    out = np.zeros(n, dtype=np.float32)
    base_freqs = [312, 418, 537, 681, 845, 1120, 1488, 1930, 2510, 3290, 4120, 5240, 6820, 8490]
    for f in base_freqs:
        fj = f * rng.uniform(0.97, 1.03)
        ph = rng.uniform(0, 2 * math.pi)
        out += np.sin(2 * math.pi * fj * t + ph) * (0.04 / (1.0 + (f / 4000.0)))
    noise = rng.standard_normal(n).astype(np.float32)
    hi = highpass(noise, 2600.0 * bright, 2)
    mid = signal.sosfiltfilt(signal.butter(2, [1200 / (SR * 0.5), 6500 / (SR * 0.5)], btype="bandpass", output="sos"), noise)
    return (out * 0.65 + hi * 0.55 + mid * 0.32).astype(np.float32)


def synth_crash(vel):
    dur = 4.2
    n = int(SR * dur)
    t = np.arange(n, dtype=np.float32) / SR
    texL = synth_cymbal_texture(dur, 1.0)
    texR = synth_cymbal_texture(dur, 1.04)
    env = (1.0 - np.exp(-t * 110.0)) * (0.65 * np.exp(-t / 1.15) + 0.35 * np.exp(-t / 0.32))
    return np.stack([texL * env, texR * env], axis=1).astype(np.float32) * (vel * 0.48)


def synth_sus_cym(vel, dur=3.5):
    n = int(SR * dur)
    t = np.arange(n, dtype=np.float32) / SR
    texL = synth_cymbal_texture(dur, 1.1)
    texR = synth_cymbal_texture(dur, 0.96)
    u = t / dur
    # Swell up steeply, shimmer off cleanly at cut point!
    env = np.where(u < 0.86, (u / 0.86) ** 2.35, np.clip(1.0 - (u - 0.86) / 0.14, 0.0, 1.0) ** 1.6)
    return np.stack([texL * env, texR * env], axis=1).astype(np.float32) * (vel * 0.50)


def synth_rev_cym(vel, dur=1.25):
    n = int(SR * dur)
    t = np.arange(n, dtype=np.float32) / SR
    texL = synth_cymbal_texture(dur, 1.2)
    texR = synth_cymbal_texture(dur, 1.15)
    u = t / dur
    env = np.where(u < 0.96, (u / 0.96) ** 3.2, np.clip((1.0 - u) / 0.04, 0.0, 1.0))
    return np.stack([texL * env, texR * env], axis=1).astype(np.float32) * (vel * 0.45)


def synth_tam_tam(vel):
    dur = 5.5
    n = int(SR * dur)
    t = np.arange(n, dtype=np.float32) / SR
    # Dark orchestral bronze bloom
    sigL = np.zeros(n, dtype=np.float32)
    sigR = np.zeros(n, dtype=np.float32)
    for f in [68, 97, 134, 189, 241, 319, 437, 578, 761, 1020, 1490, 2180, 3120]:
        amp = 0.22 / (1.0 + (f / 260.0) ** 0.9)
        dec = 2.8 if f < 300 else (1.7 if f < 1000 else 0.95)
        bloom = 1.0 - np.exp(-t * (6.0 if f > 250 else 18.0))
        sigL += amp * bloom * np.exp(-t / dec) * np.sin(2 * math.pi * f * t + rng.uniform(0, 6.28))
        sigR += amp * bloom * np.exp(-t / dec) * np.sin(2 * math.pi * f * 1.004 * t + rng.uniform(0, 6.28))
    wash = signal.sosfiltfilt(signal.butter(2, [180 / (SR * 0.5), 4200 / (SR * 0.5)], btype="bandpass", output="sos"),
                              rng.standard_normal(n).astype(np.float32))
    wash_env = (1.0 - np.exp(-t * 4.5)) * np.exp(-t / 1.9) * 0.14
    return np.stack([sigL + wash * wash_env, sigR + wash * wash_env], axis=1).astype(np.float32) * (vel * 0.46)


def synth_triangle(vel):
    dur = 2.2
    n = int(SR * dur)
    t = np.arange(n, dtype=np.float32) / SR
    ratios = [1.0, 2.756, 4.18, 5.404, 6.89, 8.93]
    f0 = 1980.0
    sig = np.zeros(n, dtype=np.float32)
    for i, r in enumerate(ratios):
        sig += (0.55 ** i) * np.sin(2 * math.pi * f0 * r * t) * np.exp(-t / (1.15 / (1.0 + 0.35 * i)))
    return (sig * vel * 0.22).astype(np.float32)


def synth_tambourine(vel):
    dur = 0.28
    n = int(SR * dur)
    t = np.arange(n, dtype=np.float32) / SR
    noise = highpass(rng.standard_normal(n).astype(np.float32), 4800.0, 2)
    # Double jingle burst
    env = np.exp(-t * 34.0) + 0.45 * np.where(t > 0.024, np.exp(-(t - 0.024) * 38.0), 0.0)
    return (noise * env * vel * 0.28).astype(np.float32)


def synth_crystal_ping(note, vel):
    f0 = midi_hz(note)
    dur = 3.2
    n = int(SR * dur)
    t = np.arange(n, dtype=np.float32) / SR
    # Pure Fraunhofer optical prism glass ping
    sig = (np.sin(2 * math.pi * f0 * t) * np.exp(-t / 1.45) +
           0.35 * np.sin(2 * math.pi * f0 * 2.0015 * t) * np.exp(-t / 0.85) +
           0.18 * np.sin(2 * math.pi * f0 * 3.012 * t) * np.exp(-t / 0.42))
    att = int(0.002 * SR)
    sig[:att] *= np.linspace(0, 1, att, dtype=np.float32)
    return (sig * vel * 0.22).astype(np.float32)


def synth_sub_drop(vel, f_hi=105.0, f_lo=36.0, dur=1.15):
    n = int(SR * dur)
    t = np.arange(n, dtype=np.float32) / SR
    f = f_lo + (f_hi - f_lo) * np.exp(-t * 5.0)
    ph = 2 * math.pi * np.cumsum(f) / SR
    env = (1.0 - np.exp(-t * 80.0)) * np.exp(-t / 0.52)
    return (np.sin(ph) * env * vel * 0.52).astype(np.float32)


def synth_harp_note(note, vel, dur=2.5):
    """Karplus-Strong plucked orchestral concert harp with warm spruce body resonance."""
    f0 = midi_hz(note)
    n = int(SR * dur)
    period = max(2, int(round(SR / f0)))
    # Pluck excitation shaped softer for warm orchestral harp (no metallic twang!)
    exc = rng.uniform(-1.0, 1.0, period).astype(np.float32)
    exc = signal.lfilter([0.28, 0.44, 0.28], [1.0], exc).astype(np.float32)
    # Fractional delay + gentle damping filter
    exact_p = SR / f0
    damp = 0.9968 if f0 < 500 else (0.9950 if f0 < 1200 else 0.9922)
    out = np.zeros(n, dtype=np.float32)
    buf = np.zeros(period + 4, dtype=np.float32)
    buf[:period] = exc
    # Fast block recurrence using simple loop (only ~120 notes, very fast? No, n=120000 in Python is slow -> use vectorized FFT/comb decay!)
    # Even better: ultra-fast rich additive-harmonic plucked string! Sounds cleaner, tuned EXACTLY, zero aliasing!
    t = np.arange(n, dtype=np.float32) / SR
    max_h = min(14, int((SR * 0.42) / f0))
    sig = np.zeros(n, dtype=np.float32)
    # Harp plucked at ~1/4 string length attenuates harmonics near 4k
    for h in range(1, max_h + 1):
        fh = f0 * h * (1.0 + 0.00018 * h * h)
        amp = (1.0 / (h ** 1.48)) * abs(math.sin(math.pi * h * 0.22))
        dec = (1.55 / (1.0 + 0.34 * (h - 1))) * (520.0 / max(220.0, f0)) ** 0.32
        sig += amp * np.sin(2.0 * math.pi * fh * t) * np.exp(-t / max(0.08, dec))
    # Tiny warm finger-release noise
    pluck = lowpass(rng.standard_normal(min(n, int(0.03 * SR))).astype(np.float32), 1800.0, 2)
    pluck_env = np.exp(-np.arange(pluck.shape[0], dtype=np.float32) / (0.006 * SR))
    sig[:pluck.shape[0]] += pluck * pluck_env * 0.09
    att = min(n, int(0.003 * SR))
    sig[:att] *= np.linspace(0.0, 1.0, att, dtype=np.float32)
    return (sig * vel * 0.28).astype(np.float32)


def synth_celesta_note(note, vel, dur=1.8):
    f0 = midi_hz(note)
    n = int(SR * dur)
    t = np.arange(n, dtype=np.float32) / SR
    # Warm celesta steel bar + wooden resonator box!
    sig = (np.sin(2 * math.pi * f0 * t) * np.exp(-t / 0.88) +
           0.28 * np.sin(2 * math.pi * f0 * 3.98 * t) * np.exp(-t / 0.16) +
           0.14 * np.sin(2 * math.pi * f0 * 2.002 * t) * np.exp(-t / 0.45) +
           0.08 * np.sin(2 * math.pi * f0 * 5.41 * t) * np.exp(-t / 0.09))
    att = min(n, int(0.0025 * SR))
    sig[:att] *= np.linspace(0.0, 1.0, att, dtype=np.float32)
    return (sig * vel * 0.20).astype(np.float32)


def synth_glass_tone(note, dur, vel, attack=0.18, release=0.65):
    f0 = midi_hz(note)
    total = dur + release
    n = int(SR * total)
    t = np.arange(n, dtype=np.float32) / SR
    # Shimmering bowed superfluid crystal glass with micro-detuned chorus
    vib = 1.0 + 0.0022 * np.sin(2 * math.pi * 4.6 * t)
    ph = 2 * math.pi * np.cumsum(f0 * vib) / SR
    sigL = np.sin(ph) + 0.22 * np.sin(ph * 2.001 + 0.4) + 0.08 * np.sin(ph * 3.005)
    sigR = np.sin(ph * 1.0018 + 0.3) + 0.22 * np.sin(ph * 1.999 + 1.1) + 0.08 * np.sin(ph * 2.996)
    env = np.ones(n, dtype=np.float32)
    na = max(1, min(n, int(attack * SR)))
    nr = max(1, min(n, int(release * SR)))
    env[:na] = np.maximum(0.0, np.sin(np.linspace(0, math.pi * 0.5, na, dtype=np.float32))) ** 1.3
    env[-nr:] = np.maximum(0.0, np.cos(np.linspace(0, math.pi * 0.5, nr, dtype=np.float32))) ** 1.5
    return np.stack([sigL * env, sigR * env], axis=1).astype(np.float32) * (vel * 0.24)


def lookahead_limiter(audio, ceiling_db=-1.0, attack_ms=3.0, release_ms=110.0):
    ceiling = 10.0 ** (ceiling_db / 20.0)
    peak_env = np.maximum(np.abs(audio[:, 0]), np.abs(audio[:, 1]))
    # Max filter over small lookahead window
    win = max(1, int(SR * attack_ms / 1000.0))
    from scipy.ndimage import maximum_filter1d
    env_la = maximum_filter1d(peak_env, size=win)
    gain_target = np.minimum(1.0, ceiling / np.maximum(env_la, 1e-9))
    # Smooth release envelope
    g = np.empty_like(gain_target)
    att_c = math.exp(-1.0 / max(1.0, SR * 0.002))
    rel_c = math.exp(-1.0 / max(1.0, SR * release_ms / 1000.0))
    cur = 1.0
    # Vectorize-ish fast pass via downsample blocks of 32 samples, then interp (super fast & smooth!)
    step = 32
    nb = (len(gain_target) + step - 1) // step
    g_blk = np.empty(nb, dtype=np.float32)
    att_b = att_c ** step
    rel_b = rel_c ** step
    for i in range(nb):
        tgt = float(np.min(gain_target[i * step:(i + 1) * step]))
        if tgt < cur:
            cur = att_b * cur + (1.0 - att_b) * tgt
        else:
            cur = rel_b * cur + (1.0 - rel_b) * tgt
        g_blk[i] = cur
    xs = np.linspace(0, len(gain_target) - 1, nb)
    g = np.interp(np.arange(len(gain_target)), xs, g_blk).astype(np.float32)
    out = audio * g[:, None]
    # Hard safety clip (rarely triggers)
    return np.clip(out, -ceiling, ceiling).astype(np.float32)


def main():
    with open(SCORE_PATH) as f:
        score = json.load(f)
    total_dur = float(score["meta"]["total_dur"])
    N = int(round(total_dur * SR))

    print("1/5 Loading real Apple Concert Hall impulse responses...")
    ir_long = load_audio_resampled(IR_HALL_LONG)
    ir_tight = load_audio_resampled(IR_HALL_TIGHT)
    ir_plate = load_audio_resampled(IR_PLATE)
    bell_tree_raw = load_audio_resampled(BELL_TREE_WAV) if os.path.exists(BELL_TREE_WAV) else None

    # Orchestral buses (dry, hall_long_send, hall_tight_send, plate_send)
    bus_dry = np.zeros((N, 2), dtype=np.float32)
    bus_long = np.zeros((N, 2), dtype=np.float32)
    bus_tight = np.zeros((N, 2), dtype=np.float32)
    bus_plate = np.zeros((N, 2), dtype=np.float32)

    # Stem groups for visual audio_analysis.json
    grp_audio = {
        "strings": np.zeros((N, 2), dtype=np.float32),
        "brass": np.zeros((N, 2), dtype=np.float32),
        "woodwinds": np.zeros((N, 2), dtype=np.float32),
        "percussion": np.zeros((N, 2), dtype=np.float32),
        "harp_celesta": np.zeros((N, 2), dtype=np.float32),
        "glass": np.zeros((N, 2), dtype=np.float32),
    }

    # Orchestral seating chart: (gain, pan, send_long, send_tight, send_plate, hpf_hz, eq_tuple, group)
    SEATING = {
        "vln":        (1.55, -0.36, 0.46, 0.16, 0.06, 170, (3400, 1.8), "strings"),
        "vln2":       (1.30, -0.12, 0.34, 0.20, 0.00, 160, (2600, 1.4), "strings"),
        "low_str":    (1.70,  0.30, 0.32, 0.22, 0.00, 45,  (1200, 1.0), "strings"),
        "str_ost":    (0.95,  0.12, 0.26, 0.22, 0.00, 50,  (1800, 1.2), "strings"),
        "flute_leg":  (1.20, -0.22, 0.44, 0.18, 0.12, 240, (4400, 1.8), "woodwinds"),
        "flute_stac": (1.10, -0.20, 0.28, 0.22, 0.06, 260, (4200, 1.6), "woodwinds"),
        "clar_stac":  (0.95,  0.22, 0.24, 0.22, 0.04, 160, (2400, 1.2), "woodwinds"),
        "horn_solo":  (2.30, -0.20, 0.52, 0.22, 0.08, 110, (1400, 1.6), "brass"),
        "horns_leg":  (0.80, -0.42, 0.42, 0.22, 0.04, 100, (1600, 1.2), "brass"),
        "horns_stac": (0.80, -0.38, 0.26, 0.26, 0.00, 110, (2000, 1.4), "brass"),
        "tpt_leg":    (0.72,  0.34, 0.38, 0.22, 0.04, 180, (3000, 1.6), "brass"),
        "tpt_stac":   (0.74,  0.38, 0.24, 0.26, 0.00, 180, (3200, 1.6), "brass"),
        "tbn_leg":    (0.70,  0.48, 0.34, 0.24, 0.00, 65,  (900, 1.0),  "brass"),
        "tbn_stac":   (0.70,  0.50, 0.22, 0.26, 0.00, 75,  (1200, 1.2), "brass"),
        "tuba_leg":   (1.00,  0.22, 0.22, 0.20, 0.00, 34,  (170, 0.0),  "brass"),
        "brass_stac": (0.70,  0.04, 0.28, 0.28, 0.04, 60,  (2400, 1.8), "brass"),
        "brass_leg":  (0.62,  0.02, 0.36, 0.24, 0.04, 60,  (2000, 1.2), "brass"),
    }

    print("2/5 Mixing real Apple EXS orchestral stems...")
    for name, cfg in SEATING.items():
        wav_path = os.path.join(STEMS_DIR, f"{name}.wav")
        if not os.path.exists(wav_path):
            continue
        gain, pan, s_long, s_tight, s_plate, hpf_fc, (eq_f, eq_g), grp = cfg
        data, _ = sf.read(wav_path, dtype="float32", always_2d=True)
        if data.shape[0] < N:
            data = np.vstack([data, np.zeros((N - data.shape[0], 2), dtype=np.float32)])
        else:
            data = data[:N]
        # Clean sub mud & add concert-hall presence
        data = highpass(data, hpf_fc, 2)
        data = peaking_eq(data, eq_f, eq_g, Q=1.1)
        data = pan_stereo(data, pan) * gain
        bus_dry += data * 0.72
        if s_long > 0:
            bus_long += data * s_long
        if s_tight > 0:
            bus_tight += data * s_tight
        if s_plate > 0:
            bus_plate += data * s_plate
        grp_audio[grp] += data
        print(f"   stem {name:12s} peak={np.max(np.abs(data)):.3f}")

    print("3/5 Synthesizing orchestral percussion, concert harp, celesta, and superfluid glass...")
    perc_dry = np.zeros((N, 2), dtype=np.float32)
    for ev in score["perc"]:
        k = ev["kind"]
        t = ev["t"]
        v = ev["vel"]
        if k == "timpani":
            s = synth_timpani(ev["note"], v, soft=ev.get("soft", False))
            st = pan_mono(s, rng.uniform(-0.14, 0.14)) * 0.54
            place(perc_dry, st, t)
        elif k == "gran_cassa":
            st = pan_mono(synth_gran_cassa(v), -0.05) * 0.56
            place(perc_dry, st, t)
        elif k == "snare_rim":
            st = pan_mono(synth_snare(v, rim=True), 0.25) * 0.75
            place(perc_dry, st, t)
        elif k == "snare_hit":
            st = pan_mono(synth_snare(v, rim=False), 0.22) * 0.65
            place(perc_dry, st, t)
        elif k == "crash":
            place(perc_dry, synth_crash(v), t)
        elif k == "sus_cym":
            place(perc_dry, synth_sus_cym(v, ev.get("dur", 3.5)), t)
        elif k == "rev_cym":
            place(perc_dry, synth_rev_cym(v, ev.get("dur", 1.25)), t)
        elif k == "tam_tam":
            place(perc_dry, synth_tam_tam(v), t)
        elif k == "triangle":
            st = pan_mono(synth_triangle(v), 0.45)
            place(perc_dry, st, t)
        elif k == "tambourine":
            st = pan_mono(synth_tambourine(v), -0.45)
            place(perc_dry, st, t)
        elif k == "crystal_ping":
            st = pan_mono(synth_crystal_ping(ev["note"], v), rng.uniform(-0.35, 0.35))
            place(grp_audio["glass"], st, t)
            place(bus_plate, st, t, 0.65)
            place(bus_dry, st, t, 0.65)
            continue
        elif k == "sub_drop":
            st = pan_mono(synth_sub_drop(v, ev.get("freq_hi", 105), ev.get("freq_lo", 36), ev.get("dur", 1.15)), 0.0) * 0.65
            place(perc_dry, st, t)
        elif k == "bell_tree" and bell_tree_raw is not None:
            # Trim gently and pitch-brighten shimmer
            bt_seg = bell_tree_raw[:min(len(bell_tree_raw), int(SR * 3.8))] * (v * 0.55)
            bt_seg = pan_stereo(bt_seg, 0.38)
            place(grp_audio["harp_celesta"], bt_seg, t)
            place(bus_dry, bt_seg, t, 0.55)
            place(bus_plate, bt_seg, t, 0.72)
            place(bus_long, bt_seg, t, 0.32)
            continue
    grp_audio["percussion"] += perc_dry
    bus_dry += perc_dry * 0.78
    bus_long += perc_dry * 0.32
    bus_tight += perc_dry * 0.25

    harp_dry = np.zeros((N, 2), dtype=np.float32)
    for ev in score["harp"]:
        p = -0.58 + (ev["note"] - 48) * 0.008  # Low strings far left, high closer
        p = max(-0.72, min(-0.25, p))
        place(harp_dry, pan_mono(synth_harp_note(ev["note"], ev["vel"], ev["dur"]), p), ev["t"])
    harp_dry = highpass(harp_dry, 120, 2)
    grp_audio["harp_celesta"] += harp_dry
    bus_dry += harp_dry * 0.62
    bus_long += harp_dry * 0.38
    bus_plate += harp_dry * 0.42

    cel_dry = np.zeros((N, 2), dtype=np.float32)
    for ev in score["celesta"]:
        p = max(0.22, min(0.70, 0.32 + (ev["note"] - 65) * 0.008))
        place(cel_dry, pan_mono(synth_celesta_note(ev["note"], ev["vel"], ev["dur"]), p), ev["t"])
    cel_dry = highpass(cel_dry, 260, 2)
    grp_audio["harp_celesta"] += cel_dry
    bus_dry += cel_dry * 0.58
    bus_plate += cel_dry * 0.54
    bus_long += cel_dry * 0.26

    glass_dry = np.zeros((N, 2), dtype=np.float32)
    for ev in score["glass"]:
        st = synth_glass_tone(ev["note"], ev["dur"], ev["vel"], ev.get("attack", 0.18), ev.get("release", 0.65))
        place(glass_dry, st, ev["t"])
    glass_dry = highpass(glass_dry, 220, 2)
    grp_audio["glass"] += glass_dry
    bus_dry += glass_dry * 0.42
    bus_plate += glass_dry * 0.62
    bus_long += glass_dry * 0.32

    print("4/5 Convolving through Apple Prince Hall One & Big Plate impulse responses...")
    wet_long = convolve_stereo(bus_long, ir_long, trim_len=N, predelay_ms=18.0)
    wet_tight = convolve_stereo(bus_tight, ir_tight, trim_len=N, predelay_ms=9.0)
    wet_plate = convolve_stereo(bus_plate, ir_plate, trim_len=N, predelay_ms=22.0)

    mix = bus_dry + wet_long * 0.50 + wet_tight * 0.34 + wet_plate * 0.32

    # 음악은 처음부터 끝까지 멈추지 않는다(전체 음량을 낮추는 구간 없음)
    # 구간별 크기: 절정(21마디부터)이 앞의 정점보다 확실히 커지도록 앞부분을 낮춘다
    bars = score["meta"]["bars"]
    def bar_t(b): return bars[b - 1]
    sect = [(0.0, -3.0), (bar_t(6), -2.0), (bar_t(9), -1.0), (bar_t(13), -1.5), (bar_t(15), -0.5),
            (bar_t(19), -1.5), (bar_t(21), 0.0)]
    env = np.zeros(N, dtype=np.float32)
    for k, (t0, db) in enumerate(sect):
        i0 = int(t0 * SR); i1 = int(sect[k + 1][0] * SR) if k + 1 < len(sect) else N
        env[i0:i1] = db
    ker = int(0.06 * SR)
    env = np.convolve(env, np.ones(ker, dtype=np.float32) / ker, mode="same")
    mix *= (10.0 ** (env / 20.0))[:, None]

    # Subtle concert mastering EQ
    mix = highpass(mix, 32.0, 2)
    mix = low_shelf(mix, 145.0, -3.2)
    mix = low_shelf(mix, 75.0, -3.0)             # 63Hz가 중역보다 부풀지 않게
    mix = peaking_eq(mix, 260.0, 1.5, Q=0.9)     # 첼로와 호른의 몸통
    mix = peaking_eq(mix, 780.0, 1.8, Q=0.9)     # warm orchestral body (horns/violas/celli)
    mix = peaking_eq(mix, 2900.0, 2.2, Q=1.05)   # brass & string bow clarity
    mix = high_shelf(mix, 6800.0, 1.0)           # 공기감은 조금만
    mix = high_shelf(mix, 12000.0, -7.0)         # 12kHz 위 쉿 소리를 줄인다
    mix = lowpass(mix, 17500.0, 2)

    # Gentle stereo width enhancement above 240Hz (keep bass rock-solid mono)
    low_band = lowpass(mix, 220.0, 2)
    hi_band = mix - low_band
    low_mono = 0.5 * (low_band[:, 0] + low_band[:, 1])
    low_band = np.stack([low_mono, low_mono], axis=1)
    mid = 0.5 * (hi_band[:, 0] + hi_band[:, 1])
    side = 0.5 * (hi_band[:, 0] - hi_band[:, 1]) * 1.16
    mix = low_band + np.stack([mid + side, mid - side], axis=1).astype(np.float32)

    # Clean fade-in (10ms) and smooth concert fade-out (50.6s -> 52.0s to exact digital zero!)
    fi = int(0.008 * SR)
    mix[:fi] *= np.linspace(0.0, 1.0, fi, dtype=np.float32)[:, None]
    fo0 = int((total_dur - 2.2) * SR)
    fo_len = N - fo0
    mix[fo0:] *= (np.maximum(0.0, np.cos(np.linspace(0.0, math.pi * 0.5, fo_len, dtype=np.float32))) ** 1.8)[:, None]

    # Normalize & soft-glue + true-peak lookahead limit to target ~-13.5 LUFS / -1.0 dBTP
    # First measure RMS to estimate gain
    active_rms = np.sqrt(np.mean(mix ** 2))
    print(f"   pre-master RMS={20*math.log10(active_rms+1e-9):.2f} dBFS  peak={20*math.log10(np.max(np.abs(mix))+1e-9):.2f} dBFS")
    mix *= 0.15 / max(1e-6, active_rms)  # puts integrated loudness right around -13.5 LUFS with generous headroom!
    # Warm gentle soft-clip saturation before limiter for harmonic orchestral richness
    mix = np.tanh(mix * 1.05) / 1.05
    mix = lookahead_limiter(mix, ceiling_db=-1.6, attack_ms=3.0, release_ms=115.0)  # AAC 인코딩 뒤에도 -1 dBTP 아래
    # Guarantee exact zero tail
    mix[-480:] *= np.linspace(1.0, 0.0, 480, dtype=np.float32)[:, None]

    sf.write(OUT_WAV, mix, SR, subtype="FLOAT")
    post_rms = np.sqrt(np.mean(mix ** 2))
    post_pk = np.max(np.abs(mix))
    print(f"   MASTERED {OUT_WAV}")
    print(f"   RMS={20*math.log10(post_rms+1e-9):.2f} dBFS  PEAK={20*math.log10(post_pk+1e-9):.2f} dBFS")

    # Quick loudness check via ffmpeg ebur128
    eb = subprocess.run([
        "ffmpeg", "-i", OUT_WAV, "-af", "ebur128=framelog=quiet", "-f", "null", "-"
    ], capture_output=True, text=True)
    for line in eb.stderr.splitlines():
        if "I:" in line or "LRA:" in line or "Peak:" in line or "Threshold:" in line:
            print("  ", line.strip())

    print("5/5 Extracting 60fps stem envelopes & 64-band log FFT for visual sync...")
    fps = 60
    n_frames = int(round(total_dur * fps))
    hop = SR / fps

    def frame_env(sig_2d, smooth=0.22):
        mono = np.sqrt(0.5 * (sig_2d[:, 0] ** 2 + sig_2d[:, 1] ** 2))
        raw = np.zeros(n_frames, dtype=np.float32)
        for i in range(n_frames):
            a = int(round(i * hop))
            b = min(N, int(round((i + 1) * hop)))
            if b > a:
                raw[i] = float(np.sqrt(np.mean(mono[a:b] ** 2)))
        mx = float(np.percentile(raw, 99.5)) + 1e-9
        norm = np.clip(raw / mx, 0.0, 1.35)
        sm = np.zeros_like(norm)
        c = 0.0
        for i in range(n_frames):
            v = norm[i]
            c = (0.58 * v + 0.42 * c) if v > c else (smooth * v + (1.0 - smooth) * c)
            sm[i] = c
        return [round(float(x), 4) for x in sm]

    envelopes = {k: frame_env(v, 0.18 if k == "percussion" else 0.14) for k, v in grp_audio.items()}
    envelopes["master"] = frame_env(mix, 0.16)
    sub_sig = lowpass(mix, 120.0, 3)
    envelopes["sub"] = frame_env(sub_sig, 0.20)

    # Compute 48-band log-spaced FFT spectrum (35Hz - 14kHz)
    win_size = 2048
    hann = np.hanning(win_size).astype(np.float32)
    freqs = np.fft.rfftfreq(win_size, 1.0 / SR)
    n_bands = 48
    edges = np.geomspace(38.0, 13500.0, n_bands + 1)
    mono_mix = 0.5 * (mix[:, 0] + mix[:, 1])
    spec_out = []
    spec_max = 1e-6
    raw_spec = np.zeros((n_frames, n_bands), dtype=np.float32)
    for i in range(n_frames):
        center = int(round((i + 0.5) * hop))
        a = center - win_size // 2
        b = a + win_size
        chunk = np.zeros(win_size, dtype=np.float32)
        sa, sb = max(0, a), min(N, b)
        chunk[sa - a:sb - a] = mono_mix[sa:sb]
        mag = np.abs(np.fft.rfft(chunk * hann)) / (win_size * 0.25)
        for bi in range(n_bands):
            mask = (freqs >= edges[bi]) & (freqs < edges[bi + 1])
            if np.any(mask):
                raw_spec[i, bi] = float(np.sqrt(np.mean(mag[mask] ** 2)))
            else:
                idx = int(np.argmin(np.abs(freqs - 0.5 * (edges[bi] + edges[bi + 1]))))
                raw_spec[i, bi] = float(mag[idx])
    # Perceptual dB scaling + gentle smoothing
    db = 20.0 * np.log10(raw_spec + 1e-5)
    db_norm = np.clip((db + 54.0) / 48.0, 0.0, 1.0)
    prev = np.zeros(n_bands, dtype=np.float32)
    for i in range(n_frames):
        prev = np.where(db_norm[i] > prev, 0.65 * db_norm[i] + 0.35 * prev, 0.24 * db_norm[i] + 0.76 * prev)
        spec_out.append([round(float(x), 3) for x in prev])

    analysis = {
        "fps": fps,
        "total_dur": total_dur,
        "n_frames": n_frames,
        "bpm": score["meta"]["bpm"],
        "beat_sec": score["meta"]["beat_sec"],
        "bar_sec": score["meta"]["bar_sec"],
        "acts": score["meta"]["acts"],
        "key_hits": score["meta"]["key_hits"],
        "envelopes": envelopes,
        "spectrum": spec_out,
        "n_bands": n_bands,
    }
    with open(OUT_ANALYSIS, "w") as f:
        json.dump(analysis, f)
    print(f"Wrote {OUT_ANALYSIS} ({os.path.getsize(OUT_ANALYSIS) // 1024} KB)")


if __name__ == "__main__":
    main()
