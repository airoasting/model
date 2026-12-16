/* 깜빡 (BLINK) · Claude Fable 5.2
   52초, 120 BPM. 모든 그림은 시간 t의 함수라서 어느 지점으로 옮겨도 같은 장면이 나온다.
   0  커서가 모델명을 친다        12 갈림길(확률이 낮은 쪽을 고른다)   28 고르지 않은 길 전체
   32 글자의 바다와 소용돌이      36 글자 터널                        40 한 자리에서만 읽히는 이름
   46 다시 커서 */
(() => {
'use strict';
const DUR = 52;
const $ = s => document.querySelector(s);
const sat = x => Math.min(1, Math.max(0, x));
const lerp = (a, b, x) => a + (b - a) * x;
const smooth = (a, b, x) => { x = sat((x - a) / (b - a)); return x * x * (3 - 2 * x); };
const outCubic = x => 1 - Math.pow(1 - sat(x), 3);
const inCubic = x => Math.pow(sat(x), 3);
const inOutCubic = x => { x = sat(x); return x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; };
const outExpo = x => x >= 1 ? 1 : 1 - Math.pow(2, -10 * sat(x));
const inExpo = x => x <= 0 ? 0 : Math.pow(2, 10 * sat(x) - 10);
const pulse = (t, t0, k) => t < t0 ? 0 : Math.exp(-(t - t0) * k);
const fract = x => x - Math.floor(x);
function rng(a) { return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

/* ───── 타자 일정: 소리와 그림이 같이 쓴다 ───── */
const LINES = {
  name:  { text: 'Claude Fable 5.2', t0: 1.2, t1: 3.3 },
  bland: { text: 'is a large language model that', t0: 4, t1: 7.3, del0: 8, del1: 8.9 },
  vow:   { text: 'blinks.', t0: 10, t1: 11.2 },
  bye:   { text: 'Claude Fable 5.2', t0: 48, t1: 50.2 },
};
{ const r = rng(31); for (const L of Object.values(LINES)) { const n = L.text.length; L.times = Array.from({ length: n }, (_, i) => L.t0 + (i + (i ? (r() - .5) * .5 : 0)) / n * (L.t1 - L.t0)); } }
function typed(L, t) { let n = 0; while (n < L.times.length && L.times[n] <= t) n++; if (L.del0 != null && t > L.del0) n = Math.ceil(n * (1 - sat((t - L.del0) / (L.del1 - L.del0)))); return n; }

/* 갈림길 16번. 맨 앞이 고른 쪽의 확률, 뒤 셋이 버린 쪽 */
const FORKS = [[.08, .61, .24, .07], [.11, .47, .22, .20], [.09, .52, .21, .18], [.06, .66, .19, .09], [.12, .44, .29, .15], [.21, .38, .26, .15], [.17, .41, .30, .12], [.13, .45, .31, .11],
  [.05, .50, .28, .17], [.14, .57, .18, .11], [.04, .63, .22, .11], [.10, .48, .27, .15], [.19, .46, .23, .12], [.09, .55, .21, .15], [.16, .39, .27, .18], [.07, .58, .20, .15]];
const MEL = [69, 72, 74, 69, 77, 76, 74, 72, 69, 72, 74, 77, 79, 81, 76, 79];
const VERSE = [[38, [62, 65, 69, 72]], [34, [58, 62, 65, 69]], [41, [60, 65, 69, 72]], [36, [60, 64, 67, 74]]];
const DROP = [[41, [65, 69, 72, 77]], [36, [64, 67, 72, 76]], [38, [65, 69, 74, 77]], [34, [65, 70, 74, 77]]];
const LEAD = [[69, 0, 72, 0, 77, 0, 76, 72], [79, 0, 76, 0, 72, 0, 74, 76], [77, 0, 74, 0, 69, 0, 74, 77], [77, 0, 74, 70, 0, 72, 74, 0]];

/* 악보. A는 악기 묶음이다. 그림 쪽은 킥과 클랩 시각만 받아 적고, 소리 쪽은 실제 노드를 만든다 */
function score(A) {
  A.thump(0); A.thump(1);
  const motif = [62, 69, 74, 77, 81, 77, 74, 69, 72, 77, 81, 84, 81, 77, 86, 89];
  LINES.name.times.forEach((t, i) => { A.click(t, .18); if (LINES.name.text[i] !== ' ') A.pluck(t, motif[i], .2, .5); });
  const dull = [60, 62, 64, 65, 67, 69, 71, 72, 71, 69, 67, 65, 64, 62];
  LINES.bland.times.forEach((t, i) => { A.click(t, .2); A.pluck(t, dull[i % 14], .11, .05); });
  for (let i = 0; i < 30; i++) { const t = 8 + i * .03; A.click(t, .12); A.pluck(t, 86 - i, .07, .1); }
  A.thump(9);
  A.pad([50, 57, 62, 65, 72], 9.7, 2.3, .05, 300, 3000); A.riser(10.5, 1.5, .3);
  LINES.vow.times.forEach((t, i) => { A.click(t, .2); A.pluck(t, [74, 77, 81, 84, 81, 86, 89][i], .3, .6); });
  A.impact(12, 1);
  // 갈림길: 매 초 킥에 후보가 돋고, 반 박 뒤에 고른 음이 울린다
  for (let k = 0; k < 16; k++) {
    const t = 12 + k, [root, tones] = VERSE[(k >> 1) % 4];
    A.kick(t); A.bass(t, root, .4, .5);
    for (let j = 0; j < 4; j++) A.arp(t + .03 + j * .11, tones[j] + 12, .06);
    A.click(t + .5, .25); A.pluck(t + .5, MEL[k], .42, k === 15 ? 1 : .45);
    if (k >= 4 && k < 15) { A.kick(t + .5); A.bass(t + .25, root, .2, .3); A.bass(t + .75, root, .2, .3); A.hat(t + .25, .12); A.hat(t + .75, .12); }
    if (k >= 8) { if (k < 15) A.clap(t + .5, .42); for (let i = 0; i < 8; i++) A.hat(t + i * .125, .05); if (!(k & 1)) A.pad(tones, t, 2, .035, 600, 2200); }
  }
  A.riser(26, 1.5, .34);
  for (let i = 0; i < 12; i++) A.clap(26.5 + i / 12, .12 + i * .028);
  // 드롭 8마디
  for (let b = 0; b < 8; b++) {
    const T = 28 + b * 2, [root, tones] = DROP[b % 4], full = b < 6;
    if (full) {
      for (let q = 0; q < 4; q++) { A.kick(T + q * .5); A.bass(T + q * .5 + .25, root, .2, .55); A.hat(T + q * .5 + .25, .15, true); if (b >= 4) A.bass(T + q * .5 + .375, root + 12, .1, .3); }
      A.clap(T + .5, .5); A.clap(T + 1.5, .5);
      for (let i = 0; i < 16; i++) A.hat(T + i * .125, .05);
      const notes = LEAD[b % 4], up = b >= 4 ? 12 : 0;
      for (let i = 0; i < 8; i++) if (notes[i]) { let d = .25; while (i + d * 4 < 8 && !notes[i + d * 4]) d += .25; A.lead(T + i * .25, notes[i] + up, d * .9, b >= 4 ? .13 : .11); }
      A.pad(tones, T, 2, .04, 700, 2400);
    } else A.pad(tones, T, 2, .07, b === 6 ? 400 : 1500, b === 6 ? 1500 : 5200);
    for (let i = 0; i < 16; i++) A.arp(T + i * .125, tones[(i * 3) % 4] + (i % 8 < 4 ? 12 : 24), full ? .05 : .04 + (b - 6) * .03 + i * .002);
  }
  A.impact(40, .7); A.lead(40, 81, .9, .1); A.lead(41, 79, .9, .1); A.lead(42, 77, .9, .11); A.lead(43, 79, .45, .12); A.lead(43.5, 81, .45, .13);
  A.riser(42, 2, .4);
  [43, 43.25, 43.5, 43.625, 43.75, 43.875].forEach(t => A.kick(t, .8));
  for (let i = 0; i < 16; i++) A.clap(43 + i / 16, .1 + i * .025);
  // 이름이 맞춰지는 순간
  A.kick(44); A.impact(44, 1); A.pad([53, 60, 65, 69, 72, 79], 44, 2.6, .075, 3200, 500);
  A.lead(44, 77, 1.6, .1); A.lead(44, 81, 1.6, .09); A.lead(44, 84, 1.6, .09);
  [89, 84, 81, 77, 72, 69, 65].forEach((m, i) => A.pluck(44.25 + i * .125, m, .16, .7));
  A.riser(45.2, .8, .3);
  A.thump(46); A.thump(47);
  LINES.bye.times.forEach((t, i) => { A.click(t, .18); if (LINES.bye.text[i] !== ' ') A.pluck(t, motif[i] - (i > 13 ? 12 : 0), .22, i === 15 ? 1 : .5); });
  A.thump(51);
}
const KICKS = [], CLAPS = [];
{ const no = () => {}; score({ thump: no, click: no, pluck: no, pad: no, riser: no, impact: no, bass: no, arp: no, hat: no, lead: no, kick: t => KICKS.push(t), clap: (t, v) => { if (v > .3) CLAPS.push(t); } }); KICKS.sort((a, b) => a - b); CLAPS.sort((a, b) => a - b); }
function env(list, t, k) { let lo = 0, hi = list.length - 1, at = -1; while (lo <= hi) { const m = lo + hi >> 1; if (list[m] <= t) { at = m; lo = m + 1; } else hi = m - 1; } return at < 0 ? 0 : Math.exp(-(t - list[at]) * k); }

/* ───── 작곡: 표본을 직접 계산해 배열에 쓴다. 웹 오디오 노드 수천 개를 엮는 것보다 수십 배 빠르다 ───── */
function compose() {
  const SR = 44100, N = Math.ceil(SR * (DUR + 1)), TAU = 6.2831853, r = rng(4);
  const dry = new Float32Array(N), mus = new Float32Array(N), rv = new Float32Array(N), dl = new Float32Array(N), duck = new Float32Array(N).fill(1);
  const noise = new Float32Array(SR * 2); for (let i = 0; i < noise.length; i++) noise[i] = r() * 2 - 1;
  const hz = m => 440 * Math.pow(2, (m - 69) / 12);
  const blep = (t, dt) => t < dt ? (t /= dt, t + t - t * t - 1) : t > 1 - dt ? (t = (t - 1) / dt, t * t + t + t + 1) : 0;
  const osc = (type, f, det = 0) => { const dp = f * Math.pow(2, det / 1200) / SR; let p = r();
    return () => { p += dp; if (p >= 1) p -= 1; if (type === 'tri') return 4 * Math.abs(p - .5) - 1; if (type === 'saw') return 2 * p - 1 - blep(p, dp); return (p < .5 ? 1 : -1) + blep(p, dp) - blep((p + .5) % 1, dp); }; };
  const sweep = (f0, f1, d) => { let p = 0; return tt => { p += (tt < d ? f0 * Math.pow(f1 / f0, tt / d) : f1) / SR; return Math.sin(TAU * p); }; };
  const nz = () => { let i = Math.floor(r() * SR); return () => noise[i++ % noise.length]; };
  // 상태 변수 필터. mode 0 저역, 1 대역, 2 고역
  const svf = (mode, q) => { let a = 0, b = 0, g = 0, a1 = 0, a2 = 0, a3 = 0; const k = 1 / q;
    return { set(fc) { g = Math.tan(Math.PI * Math.min(fc, SR * .45) / SR); a1 = 1 / (1 + g * (g + k)); a2 = g * a1; a3 = g * a2; },
      run(x) { const v3 = x - b, v1 = a1 * a + a2 * v3, v2 = b + a2 * a + a3 * v3; a = 2 * v1 - a; b = 2 * v2 - b; return mode === 0 ? v2 : mode === 1 ? v1 : x - k * v1 - v2; } }; };
  const voice = (t, dur, f, d, m, rs, ls) => { const i0 = Math.round(t * SR), n = Math.min(Math.round(dur * SR), N - i0);
    for (let i = 0; i < n; i++) { const x = f(i / SR, i), j = i0 + i; if (d) dry[j] += x * d; if (m) mus[j] += x * m; if (rs) rv[j] += x * rs; if (ls) dl[j] += x * ls; } };
  const xp = (tt, d) => Math.exp(-tt * 6.9 / d);
  const ar = (tt, at, d, rel) => tt < at ? tt / at : tt < d ? 1 : Math.max(0, 1 - (tt - d) / rel);
  const A = {
    kick(t, v = 1) { const o = sweep(150, 43, .11); voice(t, .36, tt => o(tt) * xp(tt, .34), v);
      const i0 = Math.round(t * SR), n = Math.round(.22 * SR); for (let i = 0; i < n && i0 + i < N; i++) duck[i0 + i] = Math.min(duck[i0 + i], .4 + .6 * i / n); },
    thump(t, v = .95) { const o = sweep(96, 38, .2); voice(t, .56, tt => o(tt) * xp(tt, .55), v, 0, v * .25); A.click(t, .1, 1800); },
    click(t, v = .2, f0) { const f = svf(1, 1.4), s = nz(); f.set(f0 || 2400 + r() * 2000); voice(t, .04, tt => f.run(s()) * xp(tt, .035), v * 1.6); },
    clap(t, v = .5) { const f = svf(1, .9), s = nz(); f.set(1700); voice(t, .2, tt => f.run(s()) * xp(tt, .19), v * 1.5, 0, v * .5); },
    hat(t, v = .1, open) { const f = svf(2, .7), s = nz(); f.set(7600); voice(t, open ? .21 : .05, tt => f.run(s()) * xp(tt, open ? .2 : .04), v); },
    bass(t, m, d, v = .5) { const f = svf(0, 3), a = osc('saw', hz(m)), b = osc('sq', hz(m - 12));
      voice(t, d, (tt, i) => { if (!(i & 15)) f.set(tt < .02 ? 180 + 920 * tt / .02 : 1100 * Math.pow(.2, (tt - .02) / d)); return f.run(a() + .7 * b()) * ar(tt, .006, d * .7, d * .3); }, 0, v * .55); },
    pluck(t, m, v = .3, rs = .3) { const f = svf(0, 2), a = osc('tri', hz(m)), b = osc('saw', hz(m), 8);
      voice(t, .56, (tt, i) => { if (!(i & 15)) f.set(Math.max(650, 5200 * Math.pow(.125, tt / .26))); return f.run(a() + .45 * b()) * xp(tt, .55); }, 0, v, v * rs, v * .28); },
    arp(t, m, v = .06) { const f = svf(0, 1), a = osc('sq', hz(m)); voice(t, .15, (tt, i) => { if (!(i & 15)) f.set(Math.max(500, 2800 * Math.pow(.18, tt / .12))); return f.run(a()) * xp(tt, .14); }, 0, v, v * .15, v * .3); },
    lead(t, m, d, v = .11) { const f = svf(0, 1), o = [osc('saw', hz(m), -13), osc('saw', hz(m)), osc('saw', hz(m), 12)], sub = osc('sq', hz(m - 12)); f.set(3600);
      voice(t, d + .15, tt => f.run(o[0]() + o[1]() + o[2]() + .5 * sub()) * ar(tt, .012, d, .14), 0, v, v * .4, v * .25); },
    pad(ms, t, d, v, f0, f1) { const f = svf(0, .7), o = ms.flatMap(m => [osc('saw', hz(m), -9), osc('saw', hz(m), 9)]), at = Math.min(1, d * .3);
      voice(t, d + .82, (tt, i) => { if (!(i & 31)) f.set(f0 * Math.pow(f1 / f0, Math.min(1, tt / d))); let x = 0; for (let k = 0; k < o.length; k++) x += o[k](); return f.run(x) * ar(tt, at, d, .8); }, 0, v, v * .5); },
    riser(t, d, v) { const f = svf(1, 1.2), s = nz(); voice(t, d, (tt, i) => { if (!(i & 15)) f.set(400 * Math.pow(22.5, tt / d)); return f.run(s()) * tt / d; }, v * 1.5, 0, v * .45); },
    impact(t, v) { const o = sweep(72, 28, 1.3); voice(t, 1.65, tt => o(tt) * xp(tt, 1.6), v);
      const f = svf(0, .5), s = nz(); f.set(1400); voice(t, .95, tt => f.run(s()) * xp(tt, .9), v * .5, 0, v * .45); },
  };
  score(A);
  // 되울림(점 8분 음표)
  const D = Math.round(.375 * SR), echo = new Float32Array(N); { let lp = 0; for (let i = D; i < N; i++) { lp += (echo[i - D] - lp) * .32; echo[i] = dl[i] + lp * .36; } }
  // 잔향: 빗살 필터 8개와 전역 통과 필터 4개, 좌우를 조금 어긋나게 둔다
  const reverb = spread => { const out = new Float32Array(N), combs = [1116, 1188, 1277, 1356, 1422, 1491, 1557, 1617].map(n => ({ b: new Float32Array(n + spread), i: 0, s: 0 })), aps = [556, 441, 341, 225].map(n => ({ b: new Float32Array(n + spread), i: 0 }));
    for (let i = 0; i < N; i++) { const x = rv[i] * .03; let y = 0;
      for (let c = 0; c < 8; c++) { const C = combs[c], o = C.b[C.i]; C.s = o * .72 + C.s * .28; C.b[C.i] = x + C.s * .87; if (++C.i >= C.b.length) C.i = 0; y += o; }
      for (let a = 0; a < 4; a++) { const P = aps[a], o = P.b[P.i], v = -y + o; P.b[P.i] = y + o * .5; if (++P.i >= P.b.length) P.i = 0; y = v; }
      out[i] = y; } return out; };
  const wetL = reverb(0), wetR = reverb(23), L = new Float32Array(N), R = new Float32Array(N); let peak = 0;
  for (let i = 0; i < N; i++) { const c = dry[i] + mus[i] * duck[i], e = i >= D ? echo[i - D] * duck[i] : 0;
    L[i] = Math.tanh((c + e * .9 + wetL[i] * 1.5) * .8); R[i] = Math.tanh((c + e * .6 + wetR[i] * 1.5) * .8); peak = Math.max(peak, Math.abs(L[i]), Math.abs(R[i])); }
  const g = .93 / Math.max(peak, .2), buf = new AudioBuffer({ length: N, numberOfChannels: 2, sampleRate: SR });
  for (let i = 0; i < N; i++) { L[i] *= g; R[i] *= g; }
  buf.copyToChannel(L, 0); buf.copyToChannel(R, 1);
  return buf;
}

/* ───── 렌더러와 후처리 ───── */
if (THREE.ColorManagement) THREE.ColorManagement.enabled = false;
const canvas = $('#gl'), frameEl = $('#frame');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: false, powerPreference: 'high-performance' });
renderer.outputColorSpace = THREE.LinearSRGBColorSpace;
const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(40, 16 / 9, .1, 600);
const V3 = THREE.Vector3, ADD = THREE.AdditiveBlending;
const rtOpt = { minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, depthBuffer: false };
const rtS = new THREE.WebGLRenderTarget(4, 4, { ...rtOpt, depthBuffer: true }), rtH1 = new THREE.WebGLRenderTarget(4, 4, rtOpt), rtH2 = new THREE.WebGLRenderTarget(4, 4, rtOpt), rtQ1 = new THREE.WebGLRenderTarget(4, 4, rtOpt), rtQ2 = new THREE.WebGLRenderTarget(4, 4, rtOpt);
const FSV = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }';
const fsCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), fsScene = new THREE.Scene(), fsQuad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); fsQuad.frustumCulled = false; fsScene.add(fsQuad);
const sm = (uniforms, frag) => new THREE.ShaderMaterial({ uniforms, vertexShader: FSV, fragmentShader: frag, depthTest: false, depthWrite: false });
const mBright = sm({ t: { value: null } }, 'uniform sampler2D t; varying vec2 vUv; void main(){ vec3 c = texture2D(t, vUv).rgb; float l = dot(c, vec3(.3, .5, .2)); gl_FragColor = vec4(c * (.3 + .9 * smoothstep(.35, 1., l)), 1.); }');
const mBlur = sm({ t: { value: null }, d: { value: new THREE.Vector2() } }, 'uniform sampler2D t; uniform vec2 d; varying vec2 vUv; void main(){ vec3 c = texture2D(t, vUv).rgb * .227; c += (texture2D(t, vUv + d).rgb + texture2D(t, vUv - d).rgb) * .194; c += (texture2D(t, vUv + d * 2.).rgb + texture2D(t, vUv - d * 2.).rgb) * .121; c += (texture2D(t, vUv + d * 3.).rgb + texture2D(t, vUv - d * 3.).rgb) * .054; c += (texture2D(t, vUv + d * 4.).rgb + texture2D(t, vUv - d * 4.).rgb) * .016; gl_FragColor = vec4(c, 1.); }');
const mOut = sm({ tS: { value: null }, tB1: { value: null }, tB2: { value: null }, uCA: { value: 0 }, uMirror: { value: 0 }, uFlash: { value: 0 }, uFade: { value: 1 }, uT: { value: 0 }, uBloom: { value: 1 }, uTint: { value: new THREE.Color(0) } }, `
uniform sampler2D tS, tB1, tB2; uniform float uCA, uMirror, uFlash, uFade, uT, uBloom; uniform vec3 uTint; varying vec2 vUv;
vec3 S(vec2 u){ return texture2D(tS, u).rgb + uBloom * (texture2D(tB1, u).rgb * .75 + texture2D(tB2, u).rgb * 1.15); }
void main(){
  vec2 uv = vUv;
  if (uMirror > .5) uv.x = .5 - abs(uv.x - .5);
  if (uMirror > 1.5) uv.y = .5 - abs(uv.y - .5);
  vec2 d = uv - .5; float r2 = dot(d, d); vec2 o = d * uCA * (1. + r2 * 4.);
  vec3 c = vec3(S(uv + o).r, S(uv).g, S(uv - o).b);
  c += uTint * (1. - smoothstep(0., .75, length((vUv - .5) * vec2(1., 1.5))));
  vec3 k = max(c - .7, 0.); c = min(c, .7) + .3 * (1. - exp(-k * 2.2));
  c *= 1. - dot(vUv - .5, vUv - .5) * 1.15;
  c += uFlash;
  float g = fract(sin(dot(gl_FragCoord.xy + uT * 61.3, vec2(12.9898, 78.233))) * 43758.5453);
  gl_FragColor = vec4((c + (g - .5) * .035) * uFade, 1.);
}`);
function pass(mat, target) { fsQuad.material = mat; renderer.setRenderTarget(target); renderer.render(fsScene, fsCam); }
let BH = 720;
function resize() {
  const dpr = Math.min(window.devicePixelRatio || 1, 2), w = Math.max(320, Math.round(frameEl.clientWidth * dpr)), h = Math.round(w * 9 / 16);
  renderer.setSize(w, h, false); BH = h;
  rtS.setSize(w, h); rtH1.setSize(w >> 1, h >> 1); rtH2.setSize(w >> 1, h >> 1); rtQ1.setSize(w >> 2, h >> 2); rtQ2.setSize(w >> 2, h >> 2);
  dirty = true;
}

/* ───── 글자 텍스처 ───── */
function canvasTex(w, h, draw) { const cv = document.createElement('canvas'); cv.width = w; cv.height = h; draw(cv.getContext('2d'), w, h); const t = new THREE.CanvasTexture(cv); t.anisotropy = 4; return t; }
const SERIF = "900 150px Fraunces, Georgia, serif", MONO = "500 110px 'JetBrains Mono', ui-monospace, Menlo, monospace";

/* ───── 장면 1: 종이. 한 줄씩 왼쪽부터 드러난다 ───── */
const gPage = new THREE.Group(); scene.add(gPage);
function makeLine(L, font, px, color, em, y) {
  const m = document.createElement('canvas').getContext('2d'); m.font = font;
  const n = L.text.length, adv = Array.from({ length: n + 1 }, (_, i) => m.measureText(L.text.slice(0, i)).width), w = Math.ceil(adv[n]) + 40, h = Math.ceil(px * 1.5);
  const tex = canvasTex(w, h, x => { x.font = font; x.fillStyle = color; x.textBaseline = 'middle'; x.fillText(L.text, 20, h / 2); });
  const mat = new THREE.ShaderMaterial({ uniforms: { map: { value: tex }, uCut: { value: 0 }, uOp: { value: 1 } }, transparent: true, depthWrite: false, depthTest: false,
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: 'uniform sampler2D map; uniform float uCut, uOp; varying vec2 vUv; void main(){ if (vUv.x > uCut) discard; vec4 c = texture2D(map, vUv); gl_FragColor = vec4(c.rgb, c.a * uOp); }' });
  const k = em / px, mesh = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), mat), left = -6.3;
  mesh.scale.set(w * k, h * k, 1); mesh.position.set(left + w * k / 2, y, 0); gPage.add(mesh);
  Object.assign(L, { mesh, mat, adv, w, k, left, y, em });
}
const bar = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ color: 0xffb964, transparent: true, blending: ADD, depthWrite: false, depthTest: false }));
bar.renderOrder = 10; scene.add(bar);
function setLine(L, n, op) { L.mesh.visible = op > 0 && n > 0; L.mat.uniforms.uCut.value = (20 + L.adv[n] + 1) / L.w; L.mat.uniforms.uOp.value = op; }
function scenePage(t) {
  gPage.visible = true; cam.fov = 40; cam.position.set(0, 0, 12); cam.lookAt(0, 0, 0);
  const out = t >= 46, slit = out ? 0 : sat((t - 11.4) / .6), op = 1 - sat((t - 11.4) / .4);
  setLine(LINES.name, out ? 0 : typed(LINES.name, t), op); setLine(LINES.bland, out || t < 4 ? 0 : typed(LINES.bland, t), op * .9);
  setLine(LINES.vow, out ? 0 : typed(LINES.vow, t), op); setLine(LINES.bye, out ? typed(LINES.bye, t) : 0, 1);
  const L = out ? LINES.bye : t < 4 ? LINES.name : t < 10 ? LINES.bland : LINES.vow, n = typed(L, t);
  const busy = (t >= L.t0 - .05 && t <= L.t1 + .25) || (L.del0 != null && t >= L.del0 && t <= L.del1 + .1) || slit > 0;
  bar.visible = busy || fract(t) < .5;
  const bump = 1 + .3 * Math.max(pulse(t, Math.floor(t), 7) * (busy ? 0 : 1), 0), h = L.em * 1.12;
  bar.position.set(L.left + (20 + L.adv[n]) * L.k + L.em * .1, L.y, 0);
  bar.scale.set(Math.max(.05, L.em * .075) * (1 - slit * .4), h * bump * (1 + inExpo(slit) * 60), 1);
  bar.material.color.setRGB(1, lerp(.72, 1, slit), lerp(.39, .9, slit));
  P.tint.setRGB(.022, .014, .03); P.ca = .001 + slit * .004;
  creditOp = sat((t - 50.4) / .6);
}

/* ───── 글자 가루: 장면마다 다른 꼴로 모이는 점 26,000개 ───── */
const GN = 26000, gpGeo = new THREE.BufferGeometry();
const gpU = { uT: { value: 0 }, uW0: { value: 1 }, uW1: { value: 0 }, uW2: { value: 0 }, uW3: { value: 0 }, uSize: { value: .5 }, uPx: { value: 600 }, uK: { value: 1 }, uTw: { value: 0 }, uCam: { value: new V3() }, uAtlas: { value: null }, uA: { value: new THREE.Color() }, uB: { value: new THREE.Color() }, uBr: { value: 1 } };
const gp = new THREE.Points(gpGeo, new THREE.ShaderMaterial({ uniforms: gpU, transparent: true, blending: ADD, depthWrite: false, depthTest: false, vertexShader: `
attribute vec4 aSeed; attribute float aS;
uniform float uT, uW0, uW1, uW2, uW3, uSize, uPx, uK, uTw; uniform vec3 uCam;
varying float vCell, vTw, vMix;
void main(){
  vec3 p = vec3(0.);
  if (uW0 > 0.) { vec3 R = vec3(90., 56., 170.), o = uCam + vec3(45., 28., 24.), w = o - mod(o - aSeed.xyz * R, R); w.y += sin(uT * .7 + aSeed.w * 40.) * .6; p += uW0 * w; }
  if (uW1 > 0.) { float x = (aSeed.x - .5) * 120., z = (aSeed.y - .5) * 120., r = length(vec2(x, z));
    float y = sin(x * .16 + uT * 1.7) * 1.5 + sin(z * .21 - uT * 1.3) * 1.3 + 5. * sin(r * .34 - uT * 12.566) * exp(-r * .04) - 4.; p += uW1 * vec3(x, y, z); }
  if (uW2 > 0.) { float v = aSeed.y, a = aSeed.x * 6.2832 + uT * (.5 + 2.4 * (1. - v)), r = 2. + v * v * 48.;
    p += uW2 * vec3(cos(a) * r, -2. - 22. * pow(1. - v, 2.5) + sin(a * 3. + uT * 2.) * .4, sin(a) * r); }
  if (uW3 > 0.) { vec3 a = position * uK; float an = uTw * (.4 + aSeed.z), c = cos(an), s = sin(an); a.xy = mat2(c, -s, s, c) * a.xy; p += uW3 * a; }
  vec4 mv = modelViewMatrix * vec4(p, 1.);
  gl_Position = projectionMatrix * mv;
  gl_PointSize = min(uSize * (.55 + aSeed.w * .9) * mix(1., aS, uW3) * uPx / max(-mv.z, .1), 150.);
  vCell = floor(aSeed.z * 63.99); vTw = .65 + .35 * sin(uT * 3. + aSeed.w * 50.); vMix = fract(aSeed.x * 7.3 + aSeed.y * 3.1);
}`, fragmentShader: `
uniform sampler2D uAtlas; uniform vec3 uA, uB; uniform float uBr; varying float vCell, vTw, vMix;
void main(){ vec2 pc = gl_PointCoord; vec2 uv = vec2((mod(vCell, 8.) + pc.x) / 8., 1. - (floor(vCell / 8.) + pc.y) / 8.);
  float a = texture2D(uAtlas, uv).r; if (a < .06) discard; gl_FragColor = vec4(mix(uA, uB, vMix) * a * uBr * vTw, 1.); }` }));
gp.frustumCulled = false; scene.add(gp);
const ANA_Z = 34, ANA_FOV = 30;
function buildGlyphs() {
  const chars = Array.from('FABLEfable520173{}<>/;=+*#?!|&%$@^~_:()[]abcdxyzNEXTnext0189∑∫πλ→'.padEnd(64, '.')).slice(0, 64);
  gpU.uAtlas.value = canvasTex(1024, 1024, x => { x.fillStyle = '#000'; x.fillRect(0, 0, 1024, 1024); x.fillStyle = '#fff'; x.textAlign = 'center'; x.textBaseline = 'middle';
    chars.forEach((ch, i) => { x.font = i % 3 ? "500 84px 'JetBrains Mono', Menlo, monospace" : '900 92px Fraunces, Georgia, serif'; x.fillText(ch, (i % 8) * 128 + 64, (i >> 3) * 128 + 68); }); });
  // 한 점(0, 0, 34)에서 볼 때만 'Fable 5.2'로 읽히도록, 각 점을 그 시선 위 아무 깊이에나 둔다
  const cv = document.createElement('canvas'); cv.width = 1600; cv.height = 900; const x = cv.getContext('2d', { willReadFrequently: true });
  x.fillStyle = '#fff'; x.textBaseline = 'middle'; x.textAlign = 'center';
  x.font = 'italic 900 330px Fraunces, Georgia, serif'; const wA = x.measureText('Fable').width; x.font = '900 330px Fraunces, Georgia, serif'; const wB = x.measureText('5.2').width, gap = 70, x0 = 800 - (wA + gap + wB) / 2;
  x.font = 'italic 900 330px Fraunces, Georgia, serif'; x.fillText('Fable', x0 + wA / 2, 450); x.font = '900 330px Fraunces, Georgia, serif'; x.fillText('5.2', x0 + wA + gap + wB / 2, 450);
  const img = x.getImageData(0, 0, 1600, 900).data, hit = [];
  for (let py = 0; py < 900; py += 2) for (let px = 0; px < 1600; px += 2) if (img[(py * 1600 + px) * 4 + 3] > 120) hit.push(px, py);
  const r = rng(520), pos = new Float32Array(GN * 3), seed = new Float32Array(GN * 4), sc = new Float32Array(GN), hh = ANA_Z * Math.tan(ANA_FOV * Math.PI / 360), hw = hh * 16 / 9;
  for (let i = 0; i < GN; i++) {
    const j = Math.floor(r() * (hit.length / 2)) * 2, X = ((hit[j] + r() * 2) / 1600 - .5) * 2 * hw, Y = -((hit[j + 1] + r() * 2) / 900 - .5) * 2 * hh, s = .38 + Math.pow(r(), 1.3) * 1.5;
    pos.set([X * s, Y * s, ANA_Z - ANA_Z * s], i * 3); sc[i] = s; seed.set([r(), r(), r(), r()], i * 4);
  }
  gpGeo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); gpGeo.setAttribute('aSeed', new THREE.BufferAttribute(seed, 4)); gpGeo.setAttribute('aS', new THREE.BufferAttribute(sc, 1));
}
function dust(t, size, br, a, b, w) { gp.visible = true; const u = gpU; u.uW0.value = w ? w[0] : 1; u.uW1.value = w ? w[1] : 0; u.uW2.value = w ? w[2] : 0; u.uW3.value = w ? w[3] : 0; u.uSize.value = size; u.uBr.value = br; u.uA.value.setHex(a); u.uB.value.setHex(b); }

/* ───── 장면 2: 갈림길 ───── */
const gFork = new THREE.Group(); scene.add(gFork);
const NODES = []; { const r = rng(5252); let x = 0, y = 0; for (let k = -2; k <= 19; k++) { if (k > 0) { x += (r() - .5) * 15; y += (r() - .5) * 6; } NODES.push(new V3(x, y, -k * 13)); } }
const curve = new THREE.CatmullRomCurve3(NODES, false, 'catmullrom', .5);
const PT = (s, v) => curve.getPoint(sat((s + 2) / 21), v || new V3());
const SEG = 40, ribbon = new THREE.BufferGeometry();
{ const M = 21 * SEG, pos = [], idx = [], w = .07, p = new V3();
  for (let i = 0; i <= M; i++) { PT(i / SEG - 2, p); pos.push(p.x - w, p.y, p.z, p.x + w, p.y, p.z, p.x, p.y - w, p.z, p.x, p.y + w, p.z); if (i < M) { const a = i * 4, b = a + 4; idx.push(a, a + 1, b, a + 1, b + 1, b, a + 2, a + 3, b + 2, a + 3, b + 3, b + 2); } }
  ribbon.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); ribbon.setIndex(idx); }
const path = new THREE.Mesh(ribbon, new THREE.MeshBasicMaterial({ color: 0xffd9a0, side: THREE.DoubleSide, transparent: true, blending: ADD, depthWrite: false })); path.frustumCulled = false; gFork.add(path);
const forks = [];
function buildForks() {
  const r = rng(808), Y = new V3(0, 1, 0);
  for (let k = 0; k < 16; k++) {
    // 처음 네 번만 확률 숫자를 붙인다. 그 뒤로는 숫자 없이 가지 수만 늘어난다
    const p0 = PT(k), d = PT(k + .5).sub(p0).normalize(), u = new V3().crossVectors(d, Y).normalize(), v = new V3().crossVectors(u, d), items = [], many = k >= 4, count = many ? 6 + k : 4;
    for (let j = 0; j < count; j++) {
      let pts, tip;
      if (j === 0) { pts = Array.from({ length: 21 }, (_, i) => PT(k + i / 20 * .62)); tip = pts[20].clone().add(new V3(0, 1.5, 0)); }
      else { const a = many ? j / (count - 1) * 6.283 + r() * .5 : j * 2.094 + k * 1.3 + r() * 1.1, flat = many ? .9 : .55, lat = u.clone().multiplyScalar(Math.cos(a)).addScaledVector(v, Math.sin(a) * flat), reach = many ? 5 + r() * 9 : 5 + r() * 2.5, fwd = many ? 3 + r() * 9 : 8;
        const end = p0.clone().addScaledVector(d, fwd).addScaledVector(lat, reach), mid = p0.clone().addScaledVector(d, fwd * .7).addScaledVector(lat, reach * .15);
        pts = new THREE.QuadraticBezierCurve3(p0, mid, end).getPoints(20); tip = end.clone().add(new V3(0, .9, 0)); }
      const line = new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), new THREE.LineBasicMaterial({ color: j ? [0x7f95ff, 0xff5d8f, 0x57d9ff][k < 8 ? 0 : (j + k) % 3] : 0xffe2b0, transparent: true, blending: ADD, depthWrite: false })); line.frustumCulled = false; gFork.add(line);
      let label = null;
      if (!many) { const tex = canvasTex(360, 170, x => { x.font = MONO; x.fillStyle = '#fff'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(FORKS[k][j].toFixed(2).slice(1), 180, 90); });
        label = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, depthTest: false })); label.renderOrder = 5; gFork.add(label); }
      items.push({ line, label, tip, j });
    }
    forks.push(items);
  }
}
function sceneFork(t) {
  gFork.visible = true; const tau = t - 12, k = Math.min(15, Math.floor(tau)), f = tau - k, ph = Math.min(3, k >> 2), ke = env(KICKS, t, 7);
  // 네 마디마다 보는 자리가 바뀐다: 뒤따르기, 옆에서 돌기, 위에서 내려다보기, 올라타기
  const s = ph === 3 ? Math.min(16, tau + .3) : Math.min(16, k + (f < .5 ? 0 : inOutCubic((f - .5) * 2)));
  ribbon.setDrawRange(2 * SEG * 12, Math.floor(s * SEG) * 12);
  const head = PT(s);
  if (ph === 0) { cam.fov = 56 + 4 * ke; cam.position.copy(PT(tau - .95)).add(new V3(Math.sin(tau * .45) * 1.6, 3.1, 0)); cam.lookAt(PT(tau + .45).add(new V3(0, .9, 0))); P.roll = Math.sin(tau * .8) * .06; }
  else if (ph === 1) { const a = tau * .55 + 1; cam.fov = 50 + 4 * ke; cam.position.copy(PT(tau - .1)).add(new V3(Math.cos(a) * 17, 5 + Math.sin(tau) * 2, Math.sin(a) * 17)); cam.lookAt(PT(tau + .2)); P.roll = -.08; }
  else if (ph === 2) { cam.fov = 58 + 4 * ke; cam.up.set(0, 0, -1); cam.position.copy(PT(tau - .2)).add(new V3(0, 30 - (tau - 8) * 3, 0)); cam.lookAt(PT(tau + .2)); P.roll = (tau - 8) * .4; }
  else { cam.fov = 84 + 8 * ke; cam.position.copy(PT(tau - .1)).add(new V3(0, .7, 0)); cam.lookAt(PT(tau + .7).add(new V3(0, .3, 0))); P.roll = Math.sin(tau * 1.6) * .35; P.mirror = tau >= 15 ? 1 : 0; }
  bar.visible = ph === 3 || f >= .5 || fract(f * 8) < .6; bar.position.copy(head); bar.scale.set(ph === 2 ? .3 : .13, (ph === 2 ? 3 : 1.5) + .7 * pulse(f, .5, 8), 1); bar.material.color.setRGB(1, .85, .6);
  const ghost = [.13, .25, .6, .45][ph];
  forks.forEach((items, i) => { const lt = tau - i;
    items.forEach(({ line, label, tip, j }) => {
      if (lt < 0) { line.visible = false; if (label) label.visible = false; return; }
      line.visible = true; line.geometry.setDrawRange(0, 2 + Math.floor(outCubic((lt - (j % 4) * .04) / .36) * 19));
      line.material.opacity = j ? (lt < .5 ? .9 : Math.max(ghost, .9 - (lt - .5) * 1.7)) : (lt < .5 ? .9 : 0);
      if (!label) return;
      const a = sat((lt - j * .06) / .12) * (ph === 0 ? 1 : 0), pick = lt >= .5, H = 2.1;
      let op, sc = 1, y = 0;
      if (j) { const g = sat((lt - .5) / .45); op = a * (1 - g) * .8; sc = 1 - g * .25; y = -g * g * 1.6; label.material.color.setHex(0x8fa2ff); }
      else { op = a * (1 - sat((lt - 1.05) / .3)); sc = pick ? 1.25 + .5 * pulse(lt, .5, 7) : 1; label.material.color.setHex(pick ? 0xffb35c : 0xfff1d6); }
      label.visible = op > .01; label.material.opacity = op; label.position.copy(tip); label.position.y += y; label.quaternion.copy(cam.quaternion); label.scale.set(360 / 170 * H * sc, H * sc, 1);
    }); });
  dust(t, ph === 3 ? .6 : .42, .5, 0x4a5cff, 0xffb070); P.tint.setRGB(.01 + ph * .008, .014, .045); P.ca = .0012 + ke * .0025 + ph * .0008;
}

/* ───── 장면 3: 고르지 않은 길 전부 ───── */
const gTree = new THREE.Group(); scene.add(gTree);
const treeU = { uGrow: { value: 0 }, uT: { value: 0 }, uBr: { value: 1 } };
{ const r = rng(77), pos = [], birth = [], MAXL = 9, rv = () => new V3(r() - .5, r() - .5, r() - .5);
  const g = function grow(p, d, L, len) {
    let q = p; const dir = d.clone();
    for (let i = 0; i < 3; i++) { dir.addScaledVector(rv(), .4).normalize(); const n = q.clone().addScaledVector(dir, len / 3); pos.push(q.x, q.y, q.z, n.x, n.y, n.z); birth.push(L + i / 3, L + (i + 1) / 3); q = n; }
    if (L >= MAXL) return;
    const kids = L < 2 ? 3 : r() < .82 ? 2 : 3;
    for (let i = 0; i < kids; i++) grow(q, dir.clone().addScaledVector(rv(), 1.5).addScaledVector(q.clone().normalize(), .3).normalize(), L + 1, len * .8);
  };
  for (let i = 0; i < 7; i++) { const y = 1 - (i + .5) / 3.5, rad = Math.sqrt(1 - y * y), a = i * 2.39996; g(new V3(), new V3(Math.cos(a) * rad, y, Math.sin(a) * rad), 0, 7); }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('aB', new THREE.Float32BufferAttribute(birth, 1));
  const tree = new THREE.LineSegments(geo, new THREE.ShaderMaterial({ uniforms: treeU, transparent: true, blending: ADD, depthWrite: false, depthTest: false,
    vertexShader: 'attribute float aB; uniform float uT; varying float vB; void main(){ vB = aB; vec3 p = position; p += sin(p.yzx * .35 + uT * 1.4) * .05 * aB; gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.); }',
    fragmentShader: 'uniform float uGrow, uT, uBr; varying float vB; void main(){ float d = uGrow - vB; if (d < 0.) discard; float l = vB / 10.; vec3 c = mix(mix(vec3(1., .9, .68), vec3(1., .34, .2), clamp(l * 2., 0., 1.)), vec3(.5, .3, 1.), clamp(l * 2. - 1., 0., 1.)); float a = .2 + 1.5 * exp(-d * 2.2) + .5 * pow(sin(vB * 5. - uT * 9.) * .5 + .5, 10.); gl_FragColor = vec4(c * a * uBr, 1.); }' }));
  tree.frustumCulled = false; gTree.add(tree); }
function sceneTree(t) {
  gTree.visible = true; const lt = t - 28, b = lt / .5, ke = env(KICKS, t, 6);
  treeU.uGrow.value = 1.7 + Math.floor(b) + outCubic(fract(b)) * 1.05; treeU.uT.value = t; treeU.uBr.value = 1 + .7 * ke;
  const ang = lt * .5 + 1, rad = 12 + 44 * outCubic(lt / 1.3) - 12 * smooth(2, 4, lt);
  cam.fov = 52 + 5 * ke; cam.position.set(Math.sin(ang) * rad, 5 + 9 * Math.sin(lt * .55), Math.cos(ang) * rad); cam.lookAt(0, 0, 0); P.roll = lt * .11;
  gTree.rotation.y = lt * .12;
  bar.visible = true; bar.position.set(0, 0, 0); bar.scale.set(.3, 4.5 + ke * 2, 1); bar.material.color.setRGB(1, .9, .7);
  dust(t, .4, .35, 0xff4d8d, 0xffc070); P.tint.setRGB(.05, .012, .045); P.ca = .002 + ke * .004;
}

/* ───── 장면 4: 글자의 바다, 그리고 소용돌이 ───── */
function sceneSea(t) {
  const lt = t - 32, m = smooth(1.6, 2.5, lt), ke = env(KICKS, t, 6), a = lt * .32;
  dust(t, lerp(1.4, 1.05, m), lerp(.5, .33, m) + ke * .2, 0x45d6ff, 0x9a6bff, [0, 1 - m, m, 0]);
  cam.fov = 58 + 4 * ke; cam.position.set(Math.sin(a) * lerp(40, 17, m), lerp(4 + lt * 1.6, 27, m), Math.cos(a) * lerp(40, 17, m)); cam.lookAt(0, lerp(-2, -10, m), 0); P.roll = m * (lt - 2) * .35;
  bar.visible = true; bar.position.set(0, lerp(8, -4, m), 0); bar.scale.set(.45, 44, 1); bar.material.color.setRGB(.75, .95, 1);
  P.mirror = lt >= 2 ? 1 : 0; P.tint.setRGB(.008, .03, .06); P.ca = .0016 + ke * .004;
}

/* ───── 장면 5: 글자 터널 ───── */
const gTunnel = new THREE.Group(); scene.add(gTunnel);
const rings = [];
function buildTunnel() {
  const phrases = ['def next(token): return blink()   ', 'SELECT word FROM everything WHERE p < 0.1   ', '∫ eˣ dx = eˣ + C   ∑ 1/n² = π²/6   ', 'git commit -m "choose the unlikely one"   ', 'E = mc²  ·  a² + b² = c²  ·  F = ma   ',
    '<svg><path d="M0 0 L5 2"/></svg>   ', '0.61  0.24  0.07  0.04  0.03  0.01   ', 'once upon a time | there was a cursor |   ', 'for (;;) { read(); think(); write(); }   ', 'do re mi fa sol la ti do  ♪ ♫   '];
  const fonts = [MONO, "italic 900 110px Fraunces, Georgia, serif"], m = document.createElement('canvas').getContext('2d'), r = rng(36), cols = [0xffb35c, 0xff4d6d, 0x8f7bff, 0x45d6ff, 0xfff1d6];
  const tex = phrases.map((s, i) => { m.font = fonts[i % 2]; const w = Math.min(4096, Math.ceil(m.measureText(s).width));
    const t = canvasTex(w, 160, x => { x.font = fonts[i % 2]; x.fillStyle = '#fff'; x.textBaseline = 'middle'; x.fillText(s, 0, 84); }); t.wrapS = THREE.RepeatWrapping; t.userData.w = w; return t; });
  for (let i = 0; i < 38; i++) {
    const R = 4.5 + r() * 4.5, h = 1 + r() * 1.7, base = tex[i % tex.length], t = base.clone(); t.needsUpdate = true; t.repeat.x = Math.max(1, Math.round(2 * Math.PI * R / (base.userData.w / 160 * h)));
    const geo = new THREE.CylinderGeometry(R, R, h, 72, 1, true); geo.rotateX(Math.PI / 2);
    const ring = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ map: t, color: cols[i % 5], transparent: true, side: THREE.DoubleSide, blending: ADD, depthWrite: false }));
    ring.position.z = -8 - i * 6; ring.scale.x = -1; ring.userData = { dir: i % 2 ? 1 : -1, sp: .3 + r() * .7 }; gTunnel.add(ring); rings.push(ring);
  }
}
function sceneTunnel(t) {
  gTunnel.visible = true; const lt = t - 36, z = -lt * 46, ke = env(KICKS, t, 7), ce = env(CLAPS, t, 6);
  cam.fov = 74 + 7 * ke; cam.position.set(Math.sin(lt * 1.7) * .9, Math.cos(lt * 1.3) * .7, z); cam.lookAt(0, 0, z - 30); P.roll = lt * .8;
  rings.forEach((g, i) => { g.rotation.z = g.userData.dir * (t * g.userData.sp + i); g.material.opacity = .5 + .5 * Math.max(ce, pulse(fract(t * 2 - i * .07), 0, 5) * .7); });
  bar.visible = true; bar.position.set(0, 0, z - 75); bar.scale.set(.7, 7 + ke * 3, 1); bar.material.color.setRGB(1, .95, .85);
  dust(t, .7, .7, 0xffffff, 0xffb35c); P.mirror = lt >= 3 ? 2 : 0; P.tint.setRGB(.02, .008, .03); P.ca = .003 + ke * .006;
}

/* ───── 장면 6: 한 자리에서만 읽히는 이름 ───── */
function sceneAna(t) {
  const lt = t - 40, K = t < 45.5 ? outExpo(lt / 1.6) : 1 - inCubic((t - 45.5) / .5), th = 2.15 * (1 - inOutCubic((lt - .3) / 3.7)), ph = .5 * sat(th / 2.15), hit = pulse(t, 44, 2.2);
  dust(t, .36, .13 + hit * .12 + (1 - K) * .7, 0xfff1d6, 0xffa84a, [0, 0, 0, 1]); gpU.uK.value = Math.max(K, .001); gpU.uTw.value = (1 - K) * 5;
  cam.fov = ANA_FOV - 2.5 * smooth(44, 46, t) + 14 * (1 - outCubic(lt / 1.2));
  cam.position.set(ANA_Z * Math.sin(th) * Math.cos(ph), ANA_Z * Math.sin(ph), ANA_Z * Math.cos(th) * Math.cos(ph)); cam.lookAt(0, 0, 0);
  bar.visible = false; P.tint.setRGB(.03, .016, .02); P.ca = .0012 + hit * .004 + sat(th) * .002;
}

/* ───── 한 장면 그리기 ───── */
const P = { tint: mOut.uniforms.uTint.value, ca: 0, mirror: 0, roll: 0 };
let poster = true, creditOp = 0;
function frame(t) {
  creditOp = 0; gPage.visible = gFork.visible = gTree.visible = gTunnel.visible = gp.visible = false; P.mirror = 0; P.roll = 0; cam.up.set(0, 1, 0); gpU.uK.value = 1; gpU.uTw.value = 0;
  if (t < 12 || t >= 46) scenePage(t); else if (t < 28) sceneFork(t); else if (t < 32) sceneTree(t); else if (t < 36) sceneSea(t); else if (t < 40) sceneTunnel(t); else sceneAna(t);
  $('#credit').style.opacity = poster ? 0 : creditOp;
  if (P.roll) cam.rotateZ(P.roll);
  cam.updateProjectionMatrix(); bar.quaternion.copy(cam.quaternion);
  gpU.uT.value = t; gpU.uCam.value.copy(cam.position); gpU.uPx.value = BH / (2 * Math.tan(cam.fov * Math.PI / 360));
  const u = mOut.uniforms;
  u.uCA.value = P.ca; u.uMirror.value = P.mirror; u.uT.value = t;
  u.uFlash.value = pulse(t, 12, 5) * .9 + (pulse(t, 16, 8) + pulse(t, 20, 8) + pulse(t, 24, 8)) * .35 + pulse(t, 28, 4) + pulse(t, 32, 6) * .5 + pulse(t, 36, 6) * .5 + pulse(t, 40, 5) * .8 + pulse(t, 44, 3.5) * .7 + pulse(t, 46, 9) * .6;
  u.uFade.value = poster ? .7 : sat(t / .35) * sat((DUR - t) / .45);
  renderer.setClearColor(0x000000, 1); renderer.setRenderTarget(rtS); renderer.render(scene, cam);
  const bw = rtH1.width, bh = rtH1.height;
  mBright.uniforms.t.value = rtS.texture; pass(mBright, rtH1);
  mBlur.uniforms.t.value = rtH1.texture; mBlur.uniforms.d.value.set(1.3 / bw, 0); pass(mBlur, rtH2);
  mBlur.uniforms.t.value = rtH2.texture; mBlur.uniforms.d.value.set(0, 1.3 / bh); pass(mBlur, rtH1);
  mBlur.uniforms.t.value = rtH1.texture; mBlur.uniforms.d.value.set(3.2 / bw, 0); pass(mBlur, rtQ2);
  mBlur.uniforms.t.value = rtQ2.texture; mBlur.uniforms.d.value.set(0, 3.2 / bh); pass(mBlur, rtQ1);
  u.tS.value = rtS.texture; u.tB1.value = rtH1.texture; u.tB2.value = rtQ1.texture; pass(mOut, null);
}

/* ───── 재생기 ───── */
let actx, gain, src, buffer = null, playing = false, offset = 0, startAt = 0, muted = false, dirty = true, ready = false;
const go = $('#go'), veil = $('#veil'), seekEl = $('#seek'), nowEl = $('#now'), playBtn = $('#play'), notice = $('#notice');
const ICON = { play: '<svg viewBox="0 0 24 24"><path d="M6 3 21 12 6 21Z"/></svg>', pause: '<svg viewBox="0 0 24 24"><path d="M6 4h4v16H6zM14 4h4v16h-4z"/></svg>' };
const clock = () => buffer && actx ? actx.currentTime : performance.now() / 1000;
const now = () => playing ? Math.min(DUR, offset + clock() - startAt) : offset;
function play() {
  if (!ready || playing) return;
  if (offset >= DUR - .05) offset = 0;
  if (buffer) {
    if (!actx) { actx = new (window.AudioContext || window.webkitAudioContext)(); gain = actx.createGain(); gain.gain.value = muted ? 0 : 1; gain.connect(actx.destination); }
    actx.resume(); src = actx.createBufferSource(); src.buffer = buffer; src.connect(gain); src.start(0, offset);
  }
  startAt = clock(); playing = true; poster = false; veil.hidden = true; frameEl.classList.remove('idle', 'paused'); playBtn.innerHTML = ICON.pause; playBtn.setAttribute('aria-label', '일시 정지');
}
function pause() {
  if (!playing) return; offset = now(); playing = false; if (src) { try { src.stop(); } catch (e) {} src = null; }
  frameEl.classList.add('paused'); playBtn.innerHTML = ICON.play; playBtn.setAttribute('aria-label', '재생'); dirty = true;
}
function seek(t) { const was = playing; pause(); offset = Math.min(DUR, Math.max(0, t)); poster = false; veil.hidden = true; frameEl.classList.remove('idle'); dirty = true; if (was) play(); }
function ended() { pause(); offset = DUR; poster = true; veil.hidden = false; go.querySelector('span').textContent = '다시 보기'; frameEl.classList.add('idle'); dirty = true; }
function loop() {
  requestAnimationFrame(loop);
  if (!ready) return;
  const t = now();
  if (playing && t >= DUR) { ended(); return; }
  if (playing || dirty) {
    frame(poster ? 44.9 : t); dirty = false;
    if (!poster) { nowEl.textContent = '0:' + String(Math.floor(t)).padStart(2, '0'); seekEl.value = t; seekEl.style.setProperty('--p', (t / DUR * 100) + '%'); }
  }
}
go.addEventListener('click', () => { offset = 0; play(); });
playBtn.addEventListener('click', () => playing ? pause() : play());
canvas.addEventListener('click', () => { if (!poster) playing ? pause() : play(); });
seekEl.addEventListener('input', () => seek(+seekEl.value));
$('#sound').addEventListener('click', e => { muted = !muted; if (gain) gain.gain.value = muted ? 0 : 1; e.currentTarget.classList.toggle('muted', muted); e.currentTarget.setAttribute('aria-label', muted ? '소리 켜기' : '소리 끄기'); });
const fullscreen = () => document.fullscreenElement ? document.exitFullscreen() : $('#stage').requestFullscreen && $('#stage').requestFullscreen();
$('#full').addEventListener('click', fullscreen);
addEventListener('keydown', e => { if (e.target.tagName === 'INPUT') return; if (e.code === 'Space') { e.preventDefault(); if (poster) { offset = 0; play(); } else playing ? pause() : play(); } else if (e.key === 'f' || e.key === 'F') fullscreen(); });
new ResizeObserver(resize).observe(frameEl);
window.MV = { seek, frame, get t() { return now(); }, get buffer() { return buffer; },
  // MP4로 뽑을 때 쓴다. shot은 시각 t의 화면(크레딧 포함)을 JPEG로, wav는 합성한 소리를 16비트 WAV로 돌려준다. 둘 다 base64다
  shot(t, q = .97) { poster = false; frame(t); const cv = MV._cv || (MV._cv = document.createElement('canvas')), w = canvas.width, h = canvas.height; cv.width = w; cv.height = h; const x = cv.getContext('2d'); x.drawImage(canvas, 0, 0);
    if (creditOp > 0) { const u = w / 100, px = 1.25 * u, y = h - 9 * u - px * 1.7 * 1.5; x.globalAlpha = creditOp; x.textBaseline = 'middle'; x.letterSpacing = (.04 * px) + 'px';
      x.font = `500 ${px}px 'JetBrains Mono', Menlo, monospace`; x.fillStyle = '#ffb35c'; x.fillText('BLINK', 9.2 * u, y); const bw = x.measureText('BLINK').width;
      x.font = `400 ${px}px 'JetBrains Mono', Menlo, monospace`; x.fillStyle = '#b9b5ac'; x.fillText(' · Claude Fable 5.2', 9.2 * u + bw, y); x.fillText('music: Web Audio code · picture: three.js · no recorded files', 9.2 * u, y + px * 1.7); x.globalAlpha = 1; }
    return cv.toDataURL('image/jpeg', q).split(',')[1]; },
  wav() { const n = Math.round(DUR * buffer.sampleRate), L = buffer.getChannelData(0), R = buffer.getChannelData(1), b = new DataView(new ArrayBuffer(44 + n * 4)), W = (o, str) => [...str].forEach((c, i) => b.setUint8(o + i, c.charCodeAt(0)));
    W(0, 'RIFF'); b.setUint32(4, 36 + n * 4, true); W(8, 'WAVEfmt '); b.setUint32(16, 16, true); b.setUint16(20, 1, true); b.setUint16(22, 2, true); b.setUint32(24, buffer.sampleRate, true); b.setUint32(28, buffer.sampleRate * 4, true); b.setUint16(32, 4, true); b.setUint16(34, 16, true); W(36, 'data'); b.setUint32(40, n * 4, true);
    for (let i = 0; i < n; i++) { const f = Math.min(1, (n - i) / 2000); b.setInt16(44 + i * 4, Math.max(-1, Math.min(1, L[i] * f)) * 32767, true); b.setInt16(46 + i * 4, Math.max(-1, Math.min(1, R[i] * f)) * 32767, true); }
    const u8 = new Uint8Array(b.buffer); let out = ''; for (let i = 0; i < u8.length; i += 32768) out += String.fromCharCode.apply(null, u8.subarray(i, i + 32768)); return btoa(out); } };

(async () => {
  const fonts = ['900 100px Fraunces', 'italic 900 100px Fraunces', "500 100px 'JetBrains Mono'"];
  try { await Promise.race([Promise.all(fonts.map(f => document.fonts.load(f, 'Fable 5.2'))), new Promise(r => setTimeout(r, 2500))]); } catch (e) {}
  makeLine(LINES.name, SERIF, 150, '#fff3de', 1.3, .55); makeLine(LINES.bye, SERIF, 150, '#fff3de', 1.3, .55);
  makeLine(LINES.bland, MONO, 110, '#8d8a84', .42, -1.05); makeLine(LINES.vow, MONO, 110, '#ffb35c', .42, -1.05);
  buildGlyphs(); buildForks(); buildTunnel(); resize();
  ready = true; loop();
  const q = new URLSearchParams(location.search).get('t');
  await new Promise(r => setTimeout(r, 60));
  try { const t0 = performance.now(); buffer = compose(); window.MV.composeMs = Math.round(performance.now() - t0); } catch (e) { console.error(e); notice.textContent = '이 브라우저에서는 소리를 합성하지 못해 그림만 재생한다.'; }
  go.disabled = false; go.querySelector('span').textContent = '재생';
  if (q != null) seek(+q);
})();
})();
