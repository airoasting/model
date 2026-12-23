// 타격 효과음 트랙. 타악은 VSCO 2 CE 녹음(CC0 1.0), 부채 '착'과 바람, 저음 낙하는 코드로 만든다. 실행: node sfx.mjs → work/music/sfx.wav
import { execFileSync } from 'node:child_process';
import { writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
const here = fileURLToPath(new URL('.', import.meta.url)), DIR = here + '../../../20261219_에이전트 리더의 탄생/V20.1/assets/orchestra/';
const SR = 48000, N = SR * 43, L = new Float32Array(N), R = new Float32Array(N), BAR = 2.4, BEAT = .6, at = (b, k = 0) => b * BAR + k * BEAT;
function load(name) {
  const b = execFileSync('ffmpeg', ['-loglevel', 'error', '-i', DIR + name, '-ac', '1', '-ar', String(SR), '-f', 'f32le', '-'], { maxBuffer: 1 << 27 });
  const x = new Float32Array(b.buffer, b.byteOffset, b.length >> 2); let pk = 0; for (const v of x) pk = Math.max(pk, Math.abs(v));
  let on = 0; while (Math.abs(x[on]) < pk * .06) on++;
  return x.slice(Math.max(0, on - 48)).map(v => v / pk);
}
const add = (t, i, s, pan = 0) => { const k = Math.round(t * SR) + i; if (k >= 0 && k < N) { L[k] += s * Math.min(1, 1 - pan); R[k] += s * Math.min(1, 1 + pan); } };
const play = (x, t, g, dur = 9, pan = 0) => { const n = Math.min(x.length, dur * SR); for (let i = 0; i < n; i++) add(t, i, x[i] * g * Math.min(1, (n - i) / (SR * .15)), pan); };
const bd = load('BDrumNewhit_v2_rr1_Sum.wav'), tp = load('Timpani3_Hit_v3_rr1_Sum.wav'), cr = load('crash_hit_mp_loose.wav'), log = load('LogDrumLo_MedM_v2_rr1_Sum.wav'), tri = load('Triangle3-Hit_v2_rr1_Sum.wav'), roll = load('Timpani1_Roll_v3_rr1_Sum.wav');
let seed = 56; const nz = () => (seed = (seed * 16807) % 2147483647) / 2147483647 * 2 - 1;
// 띠 통과 잡음
const band = () => { let lo = 0, bp = 0; return (x, f, q = 1.2) => { const k = 2 * Math.sin(Math.PI * Math.min(f, SR / 6) / SR); lo += k * bp; const hi = x - lo - bp / q; bp += k * hi; return bp; }; };
function snap(t, g, pan = 0) { // 열네 폭이 차례로 벌어지고 '착'
  for (let p = 0; p < 14; p++) { const f = band(); for (let i = 0; i < SR * .02; i++) add(t - .11 * (1 - (p / 13) ** .7), i, f(nz(), 2400 + p * 200) * Math.exp(-i / SR * 330) * g * (.15 + p * .016), pan + (p / 13 - .5) * .6); }
  const c = band(); for (let i = 0; i < SR * .25; i++) { const s = i / SR; add(t, i, (c(nz(), 1700, .9) * Math.exp(-s * 36) + Math.sin(2 * Math.PI * 190 * s) * Math.exp(-s * 30) * .4) * g * .7, pan); }
}
function whoosh(end, dur, g) { const f = band(); for (let i = 0; i < dur * SR; i++) { const u = i / (dur * SR); add(end - dur, i, f(nz(), 250 * 24 ** u, 1.6) * u ** 2.5 * Math.min(1, (1 - u) * 30) * g * .5, u - .5); } }
function boom(t, g) { let ph = 0; for (let i = 0; i < SR * 1.6; i++) { const s = i / SR; ph += (38 + 62 * Math.exp(-s * 9)) / SR; add(t, i, Math.sin(2 * Math.PI * ph) * Math.exp(-s * 2.6) * Math.min(1, s * 400) * g); } }
/* 큰 타격: 북 + 저음 낙하 + 팀파니 + 심벌 + 착 */
const big = (t, g, cym = 1) => { play(bd, t, .9 * g); boom(t, .5 * g); play(tp, t, .3 * g, 2.2); if (cym) play(cr, t, .28 * g * cym, 3); snap(t, .9 * g); };
const mid = (t, g, pan = 0) => { play(bd, t, .55 * g); snap(t, .8 * g, pan); };

big(.25, .9, .7);                                   // 부채가 열린다
whoosh(at(2), 1, .9); big(at(2), .8, .5);            // 바람
mid(at(2, 2), .6, .5); mid(at(3), .7); mid(at(3, 2), .6, -.5); mid(at(4), .7); mid(at(4, 2), .6, .5);
whoosh(at(5), .9, .9); big(at(5), .85, .6);          // 원
for (let k = 0; k < 6; k++) { snap(at(6, k * .25), .5 + k * .08, k % 2 ? .6 : -.6); play(log, at(6, k * .25), .35 + k * .05); }
mid(at(7), 1); mid(at(7, 2), .7);
big(at(8), .65, 0); big(at(8, 2), .75, 0); big(at(9), .95, .8); // 깊이: 세 번
mid(at(10), .9); for (let k = 0; k < 7; k++) play(log, at(10, k * .25), .3 + k * .07, 1, k / 6 - .5); mid(at(10, 2.3), 1); // 성적표
[0, 1, 2, 3].forEach(k => { play(bd, at(11, k), .3 + k * .12, .5); snap(at(11, k), .35 + k * .12); }); // 사북
for (let i = 0, n = 2.15 * SR; i < n; i++) { const u = i / n; add(at(11), i, roll[i + SR] * (.05 + .55 * u * u) * Math.min(1, (1 - u) * 25)); }
whoosh(at(12) - .25, 1.3, 1);
big(at(12), 1.25, 1.4);                             // 총출연
for (const b of [12, 13, 14]) for (const k of [1, 2, 3]) if (!(b === 14 && k === 3)) mid(at(b, k), k === 2 ? .75 : .5, k % 2 ? .5 : -.5);
big(at(13), 1.05, 1); big(at(14), 1.05, 1); whoosh(at(14, 3), .5, .9); big(at(14, 3), 1.3, 1.4);
big(at(15, 3), 1.15, .6);                           // 마지막 '착'
play(tri, at(16) + .3, .22, 4); play(tri, at(17, 2), .25, 1.6);

let pk = 0; for (let i = 0; i < N; i++) pk = Math.max(pk, Math.abs(L[i]), Math.abs(R[i]));
const w = Buffer.alloc(44 + N * 4);
w.write('RIFF'); w.writeUInt32LE(36 + N * 4, 4); w.write('WAVEfmt ', 8); w.writeUInt32LE(16, 16); w.writeUInt16LE(1, 20); w.writeUInt16LE(2, 22); w.writeUInt32LE(SR, 24); w.writeUInt32LE(SR * 4, 28); w.writeUInt16LE(4, 32); w.writeUInt16LE(16, 34); w.write('data', 36); w.writeUInt32LE(N * 4, 40);
for (let i = 0; i < N; i++) { const f = .95 / pk * Math.min(1, (N - i) / SR); w.writeInt16LE(Math.round(L[i] * f * 32767), 44 + i * 4); w.writeInt16LE(Math.round(R[i] * f * 32767), 46 + i * 4); }
writeFileSync(here + 'work/music/sfx.wav', w); console.log('peak', pk.toFixed(2));
