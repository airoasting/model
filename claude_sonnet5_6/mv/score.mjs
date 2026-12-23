// 「열네 폭」 음악. 외부 음원 없이 전부 합성한다. 실행: node score.mjs  →  work/fan.wav
import { writeFileSync, mkdirSync } from 'node:fs';
const SR = 48000, BEAT = .6, BAR = 2.4, LEN = 43;
const N = SR * LEN, L = new Float32Array(N), R = new Float32Array(N), SL = new Float32Array(N), SR_ = new Float32Array(N);
let seed = 56; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647, nz = () => rnd() * 2 - 1;
const TAU = Math.PI * 2, clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const at = (bar, beat = 0) => bar * BAR + beat * BEAT;
const hz = m => 440 * 2 ** ((m - 69) / 12);

// 한 소리를 좌우 위치와 울림 양을 정해 섞는다
function put(t0, dur, pan, send, fn) {
  const a = Math.round(t0 * SR), n = Math.round(dur * SR), gl = Math.cos((pan + 1) * Math.PI / 4), gr = Math.sin((pan + 1) * Math.PI / 4);
  for (let i = 0; i < n && a + i < N; i++) { const s = fn(i / SR, i); if (a + i < 0) continue; L[a + i] += s * gl; R[a + i] += s * gr; SL[a + i] += s * gl * send; SR_[a + i] += s * gr * send; }
}
// 대역 통과(상태 변수 필터)
const svf = (f, q) => { let lo = 0, bp = 0; const g = 2 * Math.sin(Math.PI * Math.min(f, SR / 6) / SR); return (x, f2) => { const k = f2 ? 2 * Math.sin(Math.PI * Math.min(f2, SR / 6) / SR) : g; lo += k * bp; const hi = x - lo - bp / q; bp += k * hi; return [lo, bp, hi]; }; };

/* 가야금: 뜯은 줄. 뜯은 뒤 농현(떠는 음)과 꺾기를 준다 */
function gaya(t, m, v = 1, o = {}) {
  const f = hz(m), dur = o.dur || 2.2, size = 4096, buf = new Float32Array(size);
  let w = 0, lp = 0, prev = 0; const P0 = SR / f, pick = svf(2600, .8);
  for (let i = 0; i < Math.ceil(P0) + 2; i++) buf[i] = pick(nz())[0] * 1.6;
  w = Math.ceil(P0) + 2;
  const decay = .996 - Math.max(0, (m - 62)) * .00012;
  put(t + nz() * .004, dur, o.pan ?? (m - 66) / 40, .35, (s) => {
    const bend = (o.bend ? o.bend * clamp((s - .12) / .25, 0, 1) : 0) + (o.vib ?? .18) * clamp((s - .25) / .4, 0, 1) * Math.sin(TAU * 5.4 * s);
    const P = P0 / 2 ** (bend / 12) - .5, r = (w - P + size) % size, i0 = r | 0, fr = r - i0;
    const x = buf[i0] * (1 - fr) + buf[(i0 + 1) % size] * fr;
    const y = (x + prev) * .5 * decay; prev = x; buf[w] = y; w = (w + 1) % size;
    lp += (x - lp) * .65;
    return lp * v * .42 * Math.min(1, s * 900) * Math.min(1, (dur - s) * 8);
  });
}
/* 가락: 관악 합성음은 미디처럼 들려서 쓰지 않고, 가락도 가야금이 뜯는다. 긴 음은 농현을 깊게 준다 */
function solo(t, m, dur, v = 1, o = {}) {
  const up = Math.min(o.scoop ?? 0, 2), ring = Math.max(1.4, dur + 1);
  gaya(t, m - up, v * 1.05, { dur: ring, bend: up, vib: dur > .8 ? .42 : .2, pan: o.pan ?? .15 });
  gaya(t + .012, m - 12, v * .5, { dur: ring, vib: .12, pan: -(o.pan ?? .15) });
}
/* 북과 장구 */
function buk(t, v = 1) {
  let ph = 0; const sk = svf(420, 1.2);
  put(t, 1.3, 0, .22, s => { ph += (46 + 70 * Math.exp(-s * 26)) / SR; return (Math.sin(TAU * ph) * Math.exp(-s * 4.2) + sk(nz())[0] * Math.exp(-s * 38) * 1.3) * v * .62 * Math.min(1, s * 1500); });
}
function kung(t, v = 1) { let ph = 0; put(t, .5, -.3, .18, s => { ph += (84 + 40 * Math.exp(-s * 35)) / SR; return (Math.sin(TAU * ph) + .25 * Math.sin(TAU * ph * 1.6)) * Math.exp(-s * 11) * v * .34 * Math.min(1, s * 1200); }); }
function deok(t, v = 1) { const b = svf(1850, 2.2); let ph = 0; put(t, .22, .35, .25, s => { ph += 430 / SR; return (b(nz())[1] * .9 * Math.exp(-s * 34) + Math.sin(TAU * ph) * .35 * Math.exp(-s * 40)) * v * .34; }); }
function jing(t, v = 1, dur = 6) {
  const P = [[1, 1, .5], [1.483, .6, .7], [2.01, .5, .9], [2.74, .34, 1.3], [3.76, .22, 1.8], [5.1, .12, 2.6]], ph = P.map(() => rnd());
  put(t, dur, 0, .6, s => { let x = 0; for (let i = 0; i < P.length; i++) { const [r, a, d] = P[i]; ph[i] += 98 * r * (1 + .012 * (1 - Math.exp(-s * 2))) / SR; x += Math.sin(TAU * ph[i]) * a * Math.exp(-s * d * .8) * (1 + .3 * Math.sin(TAU * (2.1 + i * .7) * s)); } return x * v * .15 * Math.min(1, s * 120) * Math.min(1, (dur - s) * 2); });
}
/* 부채 소리: 열네 폭이 차례로 벌어지는 마른 종이의 연타와 마지막 '착' */
function snap(t, v = 1, spread = .11, pan = 0) {
  for (let i = 0; i < 14; i++) { const u = i / 13, b = svf(2400 + u * 2600, 1.4); put(t - spread * (1 - u ** .7), .03, pan + (u - .5) * .9, .2, s => b(nz())[1] * Math.exp(-s * 330) * v * (.12 + u * .2)); }
  const c = svf(1500, .9), h = svf(6000, .8); let ph = 0;
  put(t, .35, pan, .5, s => { ph += 190 / SR; return (c(nz())[1] * Math.exp(-s * 40) * .75 + h(nz())[2] * Math.exp(-s * 90) * .25 + Math.sin(TAU * ph) * Math.exp(-s * 30) * .35) * v * .6; });
}
function whoosh(t, dur, v = 1, f0 = 250, f1 = 3200, pan = 0) {
  const b = svf(f0, 1.6); put(t, dur, pan, .35, s => { const u = s / dur; return b(nz(), f0 * (f1 / f0) ** u)[1] * Math.sin(Math.PI * u ** 1.6) ** 2 * v * .3; });
}
/* 밑음: 낮은 줄 하나를 뜯는다 */
function drone(t, dur, m, v = 1) { gaya(t, m + 12, v * .55, { dur: Math.max(1.6, dur), vib: .25, pan: -.15 }); }
/* 반짝임: 높은 줄을 살짝 튕긴다 */
function chime(t, m, v = 1, pan = 0) { gaya(t + .006, m > 86 ? m - 12 : m, v * .32, { dur: 1.3, vib: 0, pan }); }

/* 장단: 자진모리. 한 박을 셋으로 나눈다 */
function jangdan(bar, v = 1, fill = false) {
  const T = BEAT / 3, g = (b, k) => at(bar, b) + k * T + nz() * .004;
  buk(g(0, 0), .75 * v); deok(g(0, 0), .9 * v); deok(g(0, 2), .45 * v);
  kung(g(1, 0), v); deok(g(1, 2), .8 * v);
  kung(g(2, 0), .9 * v); kung(g(2, 2), .6 * v); deok(g(2, 1), .35 * v);
  kung(g(3, 0), v); deok(g(3, 0), .85 * v); deok(g(3, 2), .5 * v);
  if (fill) for (let k = 0; k < 6; k++) deok(g(2, 0) + k * T, (.35 + k * .11) * v);
}

/* ── 곡 ── 레 평조: 레 미 솔 라 시 */
const D4 = 62, E4 = 64, G4 = 67, A4 = 69, B4 = 71, D5 = 74, E5 = 76, G5 = 79, A5 = 81, B5 = 83, D3 = 50, A3 = 57;
const line = (inst, bar, seq, v, o) => { let b = 0; for (const [m, len, opt] of seq) { if (m) inst === gaya ? gaya(at(bar, b), m, v, { ...o, ...opt }) : inst(at(bar, b), m, len * BEAT * .96, v, { ...o, ...opt }); b += len; } };
/* 절정: 두 옥타브를 겹쳐 여럿이 함께 뜯는 병주 */
function ensemble(t, m, dur, v = 1) {
  for (const [dm, dt, pan, g] of [[-12, 0, -.45, .8], [-12, .016, .45, .65], [0, .008, .1, .75], [-24, .022, -.1, .55]]) gaya(t + dt, m + dm, v * g, { dur: Math.max(1.2, dur + .8), vib: dur > .8 ? .35 : .15, pan });
}
const SC = [D4, E4, G4, A4, B4, D5, E5, G5, A5, B5, D5 + 12, E5 + 12, G5 + 12, A5 + 12];

// 0마디: 첫 박에 부채가 터지듯 열린다
whoosh(0, .25, 1.2, 600, 6000); snap(.25, 1.5, .2); buk(.25, 1.2); jing(.25, .9, 5);
drone(0, 4.9, 38, .9); [D4, A4, D5, A5].forEach((m, i) => gaya(.25 + i * .03, m, .9, { dur: 2.2 }));
solo(at(0, 1), A5, 1.7, .75, { scoop: 2, fall: 1 });
// 1마디: 소네트 14행. 한 음에 한 폭씩 켜진다
SC.forEach((m, k) => { gaya(at(1) + k * .1, m, .72, { dur: 1.2, pan: k / 13 * 1.4 - .7, vib: 0 }); chime(at(1) + k * .1, m + 12, .45, k / 13 - .5); });
for (let b = 0; b < 4; b++) kung(at(1, b), .5);
snap(at(1, 3.6), .8, .08); whoosh(at(1, 2.6), .8, .9, 300, 6000);
// 2–4마디: 바람. 장단이 들어오고 가야금이 가락을 탄다
snap(at(2), 1.1); buk(at(2), 1.1);
for (const b of [2, 3, 4]) { jangdan(b, .95, b === 4); drone(at(b), BAR + .2, [38, 43, 45][b - 2], .7); snap(at(b, 2), .5, .05, b % 2 ? .5 : -.5); }
line(solo, 2, [[D5, 1.5], [E5, .5], [G5, 1], [A5, 1], [B5, 1.5, { fall: 1 }], [A5, .5], [G5, 2], [E5, .67], [G5, .33], [A5, 1], [E5, 1], [D5, 1, { fall: 2 }]], 1);
for (let k = 0; k < 36; k++) gaya(at(2) + k * BEAT / 3, [D4, A4, D5, A4, B4, A4][k % 6] - (k >= 12 && k < 24 ? -2 : 0), .34, { dur: .6, vib: 0 });
whoosh(at(3, 2), 1.4, 1, 300, 6000, .7); whoosh(at(4, 2.5), .9, 1, 500, 7000, -.6);
// 5마디: 원
snap(at(5), 1.2, .25); jing(at(5), 1); buk(at(5), 1); jangdan(5, .75, true); drone(at(5), BAR + .3, 43, 1.1);
for (let k = 0; k < 12; k++) { gaya(at(5) + k * BEAT / 3, SC[[0, 2, 4, 5, 7, 9, 8, 6, 5, 4, 2, 1][k]], .65, { dur: 1.4, pan: Math.sin(k / 2) * .8 }); chime(at(5) + k * BEAT / 3, SC[(k * 3) % 10] + 12, .4, -Math.sin(k / 2)); }
line(solo, 5, [[G5, 2], [B5, 2, { fall: 1 }]], .8);
// 6–7마디: 여섯 자루, 그리고 송이
for (let k = 0; k < 6; k++) { snap(at(6, k * .25), .55 + k * .08, .04, (k % 2 ? .7 : -.7)); gaya(at(6, k * .25), [D4, G4, A4, B4, D5, E5][k], 1, { dur: 1 }); }
for (const b of [6, 7]) { jangdan(b, 1.05, b === 7); drone(at(b), BAR + .2, b === 6 ? 38 : 45, .85); }
const riff = [D5, D5, B4, A4, D5, E5, G5, E5, D5, B4, A4, G4];
for (let k = 0; k < 12; k++) { gaya(at(7) + k * BEAT / 3, riff[k], .75, { dur: .8, pan: -.5 }); if (k % 3 === 0) gaya(at(7) + k * BEAT / 3, riff[(k + 5) % 12] - 12, .6, { pan: .5 }); }
line(solo, 7, [[D5, .67], [E5, .33], [G5, 1], [E5, .67], [G5, .33], [A5, 1]], .95);
snap(at(7), 1); buk(at(7), 1); whoosh(at(7, 2.5), .9, .9, 3000, 200);
// 8–9마디: 깊이. 세 번에 걸쳐 더 넓게
[[at(8), 38, D4], [at(8, 2), 43, G4], [at(9), 45, A4]].forEach(([t, m, n], i) => { snap(t, .7 + i * .3, .1 + i * .06); buk(t, .7 + i * .2); drone(t, i === 2 ? 2.4 : 1.3, m, 1 + i * .25); for (let k = 0; k <= i + 1; k++) gaya(t + k * .045, n + [0, 7, 12, 19][k], .9); solo(t, n + 12, i === 2 ? 2 : 1, .6 + i * .2); });
for (let b = 0; b < 4; b++) { kung(at(8, b), .5); kung(at(9, b), .8); deok(at(9, b) + BEAT * 2 / 3, .5); }
// 10마디: 성적표. 한 쌍이 반 박마다 솟는다
jangdan(10, 1.1, true); drone(at(10), BAR, 38, .8); snap(at(10), .9);
for (let k = 0; k < 7; k++) { gaya(at(10, k * .25), SC[5 + k], 1, { dur: .7, pan: k / 6 - .5 }); deok(at(10, k * .25), .6); chime(at(10, k * .25), SC[5 + k] + 12, .5, k / 6 - .5); }
snap(at(10, 2.3), 1); buk(at(10, 2.3), 1); [D5, A5, D5 + 12].forEach(m => gaya(at(10, 2.3), m, .9));
// 11마디: 사북. 숨을 참는다. 마지막 반 초는 완전한 정적
chime(at(11), D5 + 12, 1.3); gaya(at(11, .25), D3, 1.3, { dur: 2, vib: .6 }); gaya(at(11, 1.5), A3, .9, { dur: 1.2, bend: 2 }); solo(at(11, .5), A4, 1.1, .5, { scoop: 2 });
for (let k = 0; k < 8; k++) deok(at(11, 2) + k * BEAT / 7, .06 + k * .08); whoosh(at(11, 1.6), .95, 1.2, 150, 8000);
[[0, D4], [1, A4], [2, D5], [3, A5]].forEach(([k, n], i) => { snap(at(11, k), .6 + i * .2, .06); buk(at(11, k), .5 + i * .2); gaya(at(11, k), n, .8 + i * .1); });
snap(at(14, 3), 1.4, .2); buk(at(14, 3), 1.4); jing(at(14, 3), .8, 3);
// 12–14마디: 총출연
jing(at(12), 1.2); snap(at(12), 1.7, .15); buk(at(12), 1.5); jing(at(14), .9, 4);
for (const b of [12, 13, 14]) { jangdan(b, 1.3, b === 14); drone(at(b), BAR + .2, [38, 43, 45][b - 12], 1); for (const k of [0, 1, 2, 3]) { buk(at(b, k), k ? .55 : .9); snap(at(b, k), k % 2 ? .45 : .75, .04, k % 2 ? .7 : -.7); } for (let k = 0; k < 24; k++) deok(at(b) + k * BEAT / 6, k % 3 ? .12 : .3); }
const theme = [[D5 + 12, 1.5], [B5, .5], [A5, 1], [B5, 1], [D5 + 12, 1], [E5 + 12, 1.5, { fall: 1 }], [D5 + 12, .5], [B5, 1], [A5, .67], [B5, .33], [A5, 1], [G5, 1], [A5, 1]];
line(ensemble, 12, theme, 1.15);
for (let k = 0; k < 36; k++) { const c = [[D4, A4, D5], [G4, B4, D5], [A4, D5, E5]][(k / 12) | 0]; gaya(at(12) + k * BEAT / 3, c[k % 3] + (k % 6 > 2 ? 12 : 0), .65, { dur: .9 }); if (k % 3 === 0) { gaya(at(12) + k * BEAT / 3, c[0] - 12, .85); chime(at(12) + k * BEAT / 3, c[2] + 12, .5, k % 6 ? .7 : -.7); } }
// 15마디: 접었다가 마지막 '착'
jing(at(15), .8, 4); buk(at(15), 1.1); drone(at(15), 2.2, 38, .9);
[D5 + 12, B5, A5, G5, E5, D5, B4, A4].forEach((m, i) => gaya(at(15) + i * .16, m, .8 - i * .04, { dur: 1.2 }));
snap(at(15, 3), 1.6, .3); buk(at(15, 3), 1);
// 16마디부터: 금박이 모여 이름이 된다
drone(at(16), 5.4, 38, .75); whoosh(at(16) - .2, 1.7, .7, 500, 6000);
[D5, A5, D5 + 12, E5 + 12, A5 + 12].forEach((m, i) => chime(at(16) + .3 + i * .22, m, 1.1, (i - 2) / 3));
gaya(at(16, 2.5), D3, 1.2, { dur: 4, vib: .5 }); gaya(at(16, 2.6), A3, .9, { dur: 4 }); gaya(at(16, 2.7), D4, .9, { dur: 4 }); jing(at(16, 2.5), .7, 4);
solo(at(16, 2.5), D5, 2.4, .5, { scoop: 2 });
chime(at(17, 2), A5 + 12, 1.2); gaya(at(17, 2), D5, .7, { dur: 2.5 });

/* 울림(FDN 8줄)과 마무리 */
const dl = [1423, 1777, 2137, 2557, 2903, 3251, 3697, 4201], buf = dl.map(n => new Float32Array(n)), idx = dl.map(() => 0), damp = dl.map(() => 0), out = dl.map(() => 0);
const g = dl.map(n => 10 ** (-3 * (n / SR) / 2.4));
for (let i = 0; i < N; i++) {
  let sum = 0; for (let k = 0; k < 8; k++) { damp[k] += (buf[k][idx[k]] - damp[k]) * .55; out[k] = damp[k] * g[k]; sum += out[k]; }
  for (let k = 0; k < 8; k++) { buf[k][idx[k]] = out[k] - sum * .25 + (k % 2 ? SR_[i] : SL[i]) * .5; idx[k] = (idx[k] + 1) % dl[k]; }
  L[i] += (out[0] - out[2] + out[4] - out[6]) * .5; R[i] += (out[1] - out[3] + out[5] - out[7]) * .5;
}
const AUTO = [[0, 1], [at(1), .7], [at(2), .72], [at(8), .74], [at(10), .9], [at(11), .85], [at(11, 3.55), 1.05], [at(11, 3.75), 0], [at(12) - .02, 0], [at(12), 1.1], [at(13), 1.2], [at(14), 1.4], [at(15), .9], [at(16), .95], [LEN, .95]];
let ai = 0, peak = 0; for (let i = 0; i < N; i++) { const t = i / SR; while (t > AUTO[ai + 1][0]) ai++; const [t0, v0] = AUTO[ai], [t1, v1] = AUTO[ai + 1], a = v0 + (v1 - v0) * clamp((t - t0) / (t1 - t0 || 1), 0, 1);
  const f = Math.min(1, i / (SR * .01), (N - i) / (SR * 1.2)); L[i] = Math.tanh(L[i] * a * 1.1) * f; R[i] = Math.tanh(R[i] * a * 1.1) * f; peak = Math.max(peak, Math.abs(L[i]), Math.abs(R[i])); }
const k = .94 / peak, w = Buffer.alloc(44 + N * 4);
w.write('RIFF'); w.writeUInt32LE(36 + N * 4, 4); w.write('WAVEfmt ', 8); w.writeUInt32LE(16, 16); w.writeUInt16LE(1, 20); w.writeUInt16LE(2, 22); w.writeUInt32LE(SR, 24); w.writeUInt32LE(SR * 4, 28); w.writeUInt16LE(4, 32); w.writeUInt16LE(16, 34); w.write('data', 36); w.writeUInt32LE(N * 4, 40);
for (let i = 0; i < N; i++) { w.writeInt16LE(Math.round(L[i] * k * 32767), 44 + i * 4); w.writeInt16LE(Math.round(R[i] * k * 32767), 46 + i * 4); }
mkdirSync(new URL('work/', import.meta.url), { recursive: true }); writeFileSync(new URL('work/fan.wav', import.meta.url), w);
console.log('peak before norm', peak.toFixed(3));
