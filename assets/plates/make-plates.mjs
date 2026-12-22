// 허브 카드의 라인 아트 세밀화 18장을 만든다. 실행: node assets/plates/make-plates.mjs
// 모든 선은 굵기가 변하는 판화 선(eng)과 점(dots)으로 그린다. 시드가 고정이라 매번 같은 그림이 나온다.
import { writeFileSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
const DIR = dirname(fileURLToPath(import.meta.url));
const INK = '#16181c', { PI, sin, cos, hypot, atan2, max, min, abs, sqrt, floor } = Math, TAU = PI * 2;
const lerp = (a, b, t) => a + (b - a) * t, clamp = (v, a = 0, b = 1) => max(a, min(b, v));
const range = (n, f) => Array.from({ length: n }, (_, i) => f(i / (n - 1 || 1), i));
let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const h2 = (x, y) => { const s = sin(x * 127.1 + y * 311.7) * 43758.5453; return s - floor(s); };
const noise = (x, y) => { const i = floor(x), j = floor(y), u = x - i, v = y - j, s = t => t * t * (3 - 2 * t);
  return lerp(lerp(h2(i, j), h2(i + 1, j), s(u)), lerp(h2(i, j + 1), h2(i + 1, j + 1), s(u)), s(v)); };
const fbm = (x, y) => noise(x, y) * .55 + noise(x * 2.1, y * 2.1) * .3 + noise(x * 4.3, y * 4.3) * .15;
const f1 = v => { const s = (Math.round(v * 10) / 10).toString(); return s === '-0' ? '0' : s; };
// 상대 좌표로 짧게 쓴다
const f0 = v => { const s = (v / 10).toString(); return s.replace(/^(-?)0\./, '$1.'); };
const P = pts => { let x = 0, y = 0, o = ''; pts.forEach((p, i) => { const a = Math.round(p[0] * 10), b = Math.round(p[1] * 10); if (i && a === x && b === y) return; const u = f0(a - x), v = f0(b - y); o += (i ? (i === 1 || !o.includes('l') ? 'l' : u[0] === '-' ? '' : ' ') : 'M') + u + (v[0] === '-' ? '' : ' ') + v; x = a; y = b; }); return o; };
// 굵기까지 함께 보며 필요 없는 중간점을 덜어낸다
const thin = (pts, w, idx, tol = .13) => { const keep = new Set([idx[0], idx.at(-1)]), go = (a, b) => { let m = 0, k = -1; for (let i = a + 1; i < b; i++) { const A = pts[idx[a]], B = pts[idx[b]], q = pts[idx[i]], dx = B[0] - A[0], dy = B[1] - A[1], L = dx * dx + dy * dy || 1, t = clamp(((q[0] - A[0]) * dx + (q[1] - A[1]) * dy) / L), e = max(hypot(A[0] + dx * t - q[0], A[1] + dy * t - q[1]), abs(lerp(w[idx[a]], w[idx[b]], t) - w[idx[i]]) * .6); if (e > m) { m = e; k = i; } } if (m > tol) { keep.add(idx[k]); go(a, k); go(k, b); } }; go(0, idx.length - 1); return idx.filter(i => keep.has(i)); };
const inside = (g, x, y) => { let c = false; for (let i = 0, j = g.length - 1; i < g.length; j = i++) if ((g[i][1] > y) !== (g[j][1] > y) && x < (g[j][0] - g[i][0]) * (y - g[i][1]) / (g[j][1] - g[i][1]) + g[i][0]) c = !c; return c; };
const circ = (x, y, r, n = 90, ry = r, rot = 0) => range(n, t => { const a = t * TAU, u = r * cos(a), v = ry * sin(a); return [x + u * cos(rot) - v * sin(rot), y + u * sin(rot) + v * cos(rot)]; });
const quad = (a, c, b, n = 20) => range(n, t => [(1 - t) ** 2 * a[0] + 2 * t * (1 - t) * c[0] + t * t * b[0], (1 - t) ** 2 * a[1] + 2 * t * (1 - t) * c[1] + t * t * b[1]]);
const spline = (ps, k = 10) => { const o = []; for (let i = 0; i < ps.length - 1; i++) { const a = ps[max(0, i - 1)], b = ps[i], c = ps[i + 1], d = ps[min(ps.length - 1, i + 2)];
  for (let j = 0; j < k; j++) { const t = j / k, q = m => .5 * (2 * b[m] + (c[m] - a[m]) * t + (2 * a[m] - 5 * b[m] + 4 * c[m] - d[m]) * t * t + (3 * b[m] - a[m] - 3 * c[m] + d[m]) * t ** 3); o.push([q(0), q(1)]); } }
  o.push(ps.at(-1)); return o; };

class Plate {
  constructor(name) { this.name = name; this.out = []; this.buf = null; this.key = ''; this.n = 0; }
  put(key, attr, d) { if (key !== this.key) { this.flush(); this.key = key; this.attr = attr; this.buf = []; } this.buf.push(d); }
  flush() { if (this.buf?.length) this.out.push(`<path ${this.attr} d="${this.buf.join('')}"/>`); this.buf = null; this.key = ''; }
  raw(s) { this.flush(); this.out.push(s); }
  // 굵기가 변하는 선. wf(t, x, y)가 0.2보다 작은 곳은 끊긴다
  eng(pts, wf, c = INK) {
    const w = pts.map((p, i) => typeof wf === 'number' ? wf : wf(i / (pts.length - 1), p[0], p[1]));
    if (this.cut) { const v = pts.map(q => this.cut(q[0], q[1])); w.forEach((_, i) => { if (!v[i] && !v[i - 1] && !v[i + 1]) w[i] = 0; }); }
    let run = [];
    const end = () => { if (run.length > 1) { const L = [], R = [];
      thin(pts, w, run).forEach(i => { const a = pts[max(0, i - 1)], b = pts[min(pts.length - 1, i + 1)], dx = b[0] - a[0], dy = b[1] - a[1], m = hypot(dx, dy) || 1, k = w[i] / 2;
        L.push([pts[i][0] - dy / m * k, pts[i][1] + dx / m * k]); R.push([pts[i][0] + dy / m * k, pts[i][1] - dx / m * k]); });
      this.put('e' + c, `fill="${c}"`, P([...L, ...R.reverse()]) + 'Z'); } run = []; };
    pts.forEach((_, i) => w[i] >= .2 ? run.push(i) : end()); end(); return this;
  }
  line(pts, w = 1, c = INK) { this.put(`l${w}${c}`, `fill="none" stroke="${c}" stroke-width="${w}"`, P(pts)); return this; }
  dots(pts, w = 1.6, c = INK) { this.put(`d${w}${c}`, `fill="none" stroke="${c}" stroke-width="${w}"`, pts.map(p => `M${f1(p[0])} ${f1(p[1])}h0`).join('')); return this; }
  shape(pts, w = 1.2, fill = '#fff', c = INK) { this.flush(); this.out.push(`<path fill="${fill}" stroke="${c}" stroke-width="${w}" d="${P(pts)}Z"/>`); return this; }
  clip(pts, fn, cut) { this.flush(); this.cut = cut ?? ((x, y) => inside(pts, x, y)); const id = `${this.name}${++this.n}`; this.out.push(`<clipPath id="${id}"><path d="${typeof pts === 'string' ? pts : P(pts) + 'Z'}"/></clipPath><g clip-path="url(#${id})">`); fn(); this.cut = null; this.raw('</g>'); return this; }
  save() { this.flush(); const s = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 640" stroke-linecap="round" stroke-linejoin="round">${this.out.join('')}</svg>`;
    writeFileSync(join(DIR, this.name + '.svg'), s); console.log(this.name.padEnd(10), (s.length / 1024).toFixed(0) + 'KB'); }
  // 구: 기울어진 위도선으로 명암을 준다
  sphere(cx, cy, r, { gap = 5, tilt = -.5, tone = 1, c = INK, tex } = {}) {
    this.shape(circ(cx, cy, r), 1.3, '#fff', c);
    const n = floor(PI * r / gap);
    for (let i = 1; i < n; i++) { const la = -PI / 2 + PI * i / n, rr = r * cos(la), yy = r * sin(la);
      this.eng(range(60, t => { const lo = PI * t, x = -rr * cos(lo), z = rr * sin(lo), y = yy * cos(.45) + z * sin(.45); return [cx + x * cos(tilt) - y * sin(tilt), cy + x * sin(tilt) + y * cos(tilt)]; }),
        (t, x, y) => { const u = (x - cx) / r, v = (y - cy) / r, z = sqrt(max(0, 1 - u * u - v * v)), l = -u * .5 - v * .6 + z * .62; let d = clamp(.78 - l); if (tex) d = clamp(d * .7 + tex(u, v)); return u * u + v * v > .995 ? 0 : d * gap * .75 * tone; }, c); }
    return this;
  }
}

/* 1. Fable 5.1, 거울이 없는 부엉이 */
{ const p = new Plate('fable51'), A = '#a8741a';
  const feather = (x, y, len, wid, ang, dark = .5, n = 9, streak = 1.2) => { const R = (u, v) => [x + u * cos(ang) - v * sin(ang), y + u * sin(ang) + v * cos(ang)];
    const side = s => range(12, t => R(len * t, s * wid * sin(PI * t ** 1.25) ** .6 * (t > .98 ? 0 : 1)));
    p.shape([...side(-1), ...side(1).reverse()], .8);
    p.eng([R(0, 0), R(len * .5, wid * .05), R(len * .96, 0)], t => streak * sin(PI * min(1, t * .8 + .2)) + .4);
    for (let i = 1; i <= n; i++) for (const s of [-1, 1]) { const t = i / (n + 1) * .86, w = wid * sin(PI * min(.98, t + .1) ** 1.25) ** .6 * .92; p.eng([R(len * t, 0), R(len * (t + .07), s * w * .55), R(len * (t + .13), s * w)], q => (.45 + dark * 1.5 * (.4 + .6 * abs(sin(t * 9)))) * (1 - q * .4)); } };
  // 꼬리와 가지
  range(7, t => feather(lerp(270, 370, t), 470, 140, 15, PI / 2 + (0.5 - t) * .25, .9, 16));
  const by = x => 528 + 10 * sin(x / 90) + (x - 320) * -.05;
  const top = range(60, t => [lerp(30, 610, t), by(lerp(30, 610, t)) - 15 - 5 * noise(t * 14, 1)]), bot = range(60, t => [lerp(610, 30, t), by(lerp(610, 30, t)) + 16 + 6 * noise(t * 12, 5)]);
  p.shape([...top, ...bot], 1.4);
  for (let i = 1; i < 12; i++) p.eng(range(120, t => { const x = lerp(34, 606, t); return [x, by(x) - 15 + i * 2.7 + 3 * sin(x / 23 + i * .5) * noise(x / 40, i * .3)]; }), (t, x) => (noise(x / 16, i * 1.7) - .28) * (1 + i * .22));
  // 가지에서 나온 잔가지와 잎
  const leaf = (x, y, a, l) => { const R = (u, v) => [x + u * cos(a) - v * sin(a), y + u * sin(a) + v * cos(a)]; const s = k => range(14, t => R(l * t, k * l * .26 * sin(PI * t ** .8)));
    p.shape([...s(1), ...s(-1).reverse()], 1); p.eng([R(0, 0), R(l, 0)], t => 1.4 - t); for (let i = 1; i < 11; i++) for (const k of [-1, 1]) p.eng(quad(R(l * i / 12, 0), R(l * (i / 12 + .05), k * l * .1), R(l * (i / 12 + .13), k * l * .22 * sin(PI * min(1, i / 12 + .12) ** .8)), 6), k > 0 ? 1.1 : .5); };
  for (const [x, y, a, l] of [[90, 512, -2.2, 62], [104, 512, -1.2, 70], [82, 545, 2.2, 58], [548, 503, -.9, 74], [566, 505, -.1, 62], [540, 535, 1.1, 66], [530, 505, -1.9, 52]]) leaf(x, y, a, l);
  // 몸통
  const hw = y => 128 * sin(PI * clamp((y - 120) / 460) ** .85) ** .55;
  p.shape([...range(40, t => [320 - hw(lerp(180, 512, t)), lerp(180, 512, t)]), ...range(40, t => [320 + hw(lerp(512, 180, t)), lerp(512, 180, t)])], 1);
  for (let r = 0; r < 14; r++) { const y = 478 - r * 18, n = 9; for (let i = 0; i <= n; i++) { const u = (i + (r % 2) * .5) / n * 2 - 1; if (abs(u) > .96) continue; feather(320 + u * hw(y) * .92, y - 14, 40, 13, PI / 2 - u * .22, .1 + abs(u) * .35, 9, 5.5); } }
  // 날개
  for (const s of [-1, 1]) { for (let i = 0; i < 9; i++) feather(320 + s * (128 - i * 3), 330 + i * 5, 205 - i * 13, 15, PI / 2 + s * (.17 - i * .035), 1.3, 30, 1.6);
    for (let r = 0; r < 6; r++) for (let i = 0; i < 4; i++) feather(320 + s * (139 - i * 14 - r * 2), 395 - r * 27 + i * 6, 54, 12, PI / 2 + s * .12, 1.15 + .25 * (r % 2), 15, 2); }
  // 머리
  for (const s of [-1, 1]) for (let i = 0; i < 6; i++) feather(320 + s * (66 + i * 7), 128 + i * 7, 78 - i * 7, 9, -PI / 2 + s * (.28 + i * .1), .9, 11);
  p.shape(circ(320, 196, 136, 90, 108), 1);
  for (let r = 0; r < 9; r++) for (let i = 0; i < 90; i++) { const a = i / 90 * TAU + r * .035, q = 1 - r * .06; const x = 320 + 136 * q * cos(a), y = 196 + 108 * q * sin(a); p.eng([[x, y], [x - 7 * cos(a), y - 6 * sin(a) + 4], [x - 13 * cos(a), y - 11 * sin(a) + 10]], t => 1.6 * (1 - t) + .3); }
  for (const s of [-1, 1]) { const cx = 320 + s * 57, cy = 200; p.shape(circ(cx, cy, 65, 70, 72), 1.1);
    for (let i = 0; i < 150; i++) { const a = i / 150 * TAU, r1 = 60 + 6 * noise(i, 3), b = a + .12 * s; p.eng(quad([cx + 27 * cos(a), cy + 27 * sin(a)], [cx + 45 * cos(a), cy + 48 * sin(a)], [cx + r1 * cos(b), cy + r1 * 1.1 * sin(b)], 8), t => .4 + 1.1 * t * (.4 + noise(i / 4, t * 3))); }
    for (let k = 0; k < 3; k++) p.line(circ(cx, cy, 65 + k * 2.4, 70, 72 + k * 2.4), .8);
    p.shape(circ(cx, cy, 29), 2.4); for (let i = 0; i < 80; i++) { const a = i / 80 * TAU; p.eng([[cx + 14 * cos(a), cy + 14 * sin(a)], [cx + 27 * cos(a), cy + 27 * sin(a)]], t => 1.7 - t * .9, A); }
    p.shape(circ(cx, cy, 14.5), 1, INK); p.shape(circ(cx - 5, cy - 6, 3.6, 20), 0, '#fff', '#fff');
    p.eng(quad([320 + s * 8, 172], [320 + s * 50, 138], [320 + s * 118, 132], 24), t => 7 * sin(PI * min(1, t + .1)) + .4); }
  for (let i = 0; i < 26; i++) { const a = lerp(-.9, .9, i / 25); p.eng(quad([320 + a * 8, 176], [320 + a * 26, 140], [320 + a * 60, 98], 8), t => 1.3 - t); }
  const bk = [...quad([306, 208], [310, 190], [320, 186]), ...quad([320, 186], [330, 190], [334, 208]), ...quad([334, 208], [332, 236], [320, 256]), ...quad([320, 256], [308, 236], [306, 208])];
  p.shape(bk, 1.4); p.clip(bk, () => { for (let i = 0; i < 14; i++) p.eng(quad([321 + i, 186], [322 + i * 1.4, 220], [319, 256], 10), .5 + i * .1); });
  for (let i = 0; i < 26; i++) for (const s of [-1, 1]) p.eng(quad([320 + s * 14, 212 + i * .8], [320 + s * (22 + i * .6), 226 + i], [320 + s * (18 + i * 1.1), 246 + i * 1.3], 7), t => 1.1 - t * .8);
  // 발
  for (const s of [-1, 1]) for (let k = -1; k <= 1; k++) { const x = 320 + s * 44 + k * 15; p.shape([...quad([x - 7, 500], [x - 9, 530], [x - 3, 540]), ...quad([x + 3, 540], [x + 9, 530], [x + 7, 500])], 1.2); for (let i = 0; i < 6; i++) p.line(quad([x - 6, 506 + i * 5], [x, 510 + i * 5], [x + 6, 506 + i * 5], 5), .8); p.eng(quad([x, 537], [x + 4, 548], [x - 1, 560], 8), t => 6 * (1 - t) + .3); }
  p.save(); }

/* 2. Opus 5.5, 붓과 劃 */
{ const p = new Plate('opus55'), A = '#d24a22';
  const G = readFileSync(join(DIR, 'glyph-hoek.txt'), 'utf8').trim().split('\n');
  const T = d => { let i = 0; return d.replace(/-?\d+(\.\d+)?/g, m => { const v = +m; return f1(i++ % 2 ? 30 + (900 - v) * .54 : 20 + v * .54); }); };
  // 바탕의 정간 (글자 자리를 잡는 점선)
  for (const [a, b] of [[[40, 300], [560, 300]], [[300, 40], [300, 560]], [[40, 40], [560, 560]], [[560, 40], [40, 560]]]) p.dots(range(90, t => [lerp(a[0], b[0], t), lerp(a[1], b[1], t)]), 1, '#9a9ea6');
  p.line([[40, 40], [560, 40], [560, 560], [40, 560], [40, 40]], .8); p.line([[34, 34], [566, 34], [566, 566], [34, 566], [34, 34]], .5);
  G.forEach((d, k) => { const D = T(d), nm = D.match(/-?\d+(\.\d+)?/g).map(Number), xs = nm.filter((_, i) => i % 2 === 0), ys = nm.filter((_, i) => i % 2), x0 = min(...xs), x1 = max(...xs), y0 = min(...ys), y1 = max(...ys); p.raw(`<path d="${D}" fill="#fff"/>`);
    p.clip(D, () => { for (let i = -60; i < 330; i++) { const o = i * 2.6 - 60; p.eng(range(110, t => { const x = lerp(20, 580, t); return [x, o + x * -.17 + 9 * sin(x / 70 + k) + 2 * noise(x / 20, i)]; }), (t, x, y) => .7 + 2.1 * noise(x / 46, i * .55 + k * 9)); } }, (x, y) => x > x0 - 3 && x < x1 + 3 && y > y0 - 3 && y < y1 + 3);
    p.raw(`<path d="${D}" fill="none" stroke="${INK}" stroke-width="1.5"/>`); });
  // 붓: 끝점 (455,520)에서 오른쪽 위로
  const ax = 470, ay = 548, an = -1.2, R = (u, v) => [ax + u * cos(an) - v * sin(an), ay + u * sin(an) + v * cos(an)];
  const hb = u => 23 * sin(PI / 2 * clamp(u / 105)) ** .9;
  p.shape([...range(24, t => R(t * 118, -hb(t * 118))), ...range(24, t => R((1 - t) * 118, hb((1 - t) * 118)))], 1.2);
  for (let i = 0; i <= 44; i++) { const s = i / 22 - 1; p.eng(range(18, t => R(t * 118 + 1, s * hb(t * 118) + sin(t * 5 + i) * .6)), t => (t < .5 ? 1.9 : .7) + (s > .2 ? .7 : 0) - noise(i, t * 4) * .7); }
  const tube = (u0, u1, r, dens) => { p.shape([R(u0, -r), R(u1, -r), R(u1, r), R(u0, r)], 1.3); for (let i = 1; i < dens; i++) { const s = i / dens * 2 - 1; p.eng(range(40, t => R(lerp(u0, u1, t), s * r)), t => clamp(.2 + max(0, s) * 1.7 + (s < -.75 ? .7 : 0) + (noise(t * 12, i) - .5) * .8, 0, 2)); } };
  tube(118, 142, 25, 22); for (let k = 0; k < 8; k++) p.line([R(120 + k * 3, -25), R(122 + k * 3, 0), R(120 + k * 3, 25)], .9);
  tube(142, 400, 15, 15); for (const u of [220, 300, 370]) { p.shape([R(u - 3, -17), R(u + 3, -17), R(u + 3, 17), R(u - 3, 17)], 1.1); p.line([R(u, -17), R(u, 17)], .8); }
  tube(400, 420, 18, 15); p.eng(quad(R(420, 0), R(480, -50), R(440, 40), 24), 1.4);
  // 낙관
  p.shape([[62, 482], [122, 480], [123, 541], [61, 542]], 2, '#fff', A); for (let i = 0; i < 9; i++) if (i !== 4) p.line([[68, 488 + i * 6], [116, 487 + i * 6]], 1.1, A); p.line([[92, 486], [92, 537]], 3, A);
  p.save(); }

/* 3. Sonnet 5.5, 찌르레기 군무 */
{ const p = new Plate('sonnet55'), A = '#6a4fd0'; seed = 28;
  const bird = (x, y, s, a, fl, c = INK) => { const R = (u, v) => [x + s * (u * cos(a) - v * sin(a)), y + s * (u * sin(a) + v * cos(a))];
    p.eng([R(-5, 0), R(-1, 0), R(4, 0), R(6.5, 0)], t => s * 3 * sin(PI * min(.97, t * .8 + .15)), c);
    for (const k of [-1, 1]) p.eng(quad(R(1.5, 0), R(1, k * 6 * fl), R(-5, k * 10 * fl), 6), t => s * 2.8 * (1 - t) + .2, c); };
  const bs = [];
  for (let i = 0; i < 1700; i++) { const t = (rnd() + rnd() * .8) / 1.8, cx = 40 + 560 * t, cy = 252 + 100 * sin(t * PI * 2.1 + .4), th = 92 * sin(PI * t) ** .7 + 10, off = (rnd() + rnd() + rnd() + rnd() - 2) * th, dy = 105 * PI * 2.1 * cos(t * PI * 2.1 + .4) / 520, n = hypot(1, dy);
    bs.push([cx - dy / n * off * 1.2, cy + off / n, .42 + rnd() ** 3 * .55, atan2(dy, 1) + (rnd() - .5) * .8, .5 + rnd() * .5, i % 34 === 0 ? A : INK]); }
  bs.filter(b => b[1] > 16).forEach(b => bird(...b));
  for (const [x, y, s, a] of [[110, 92, 2.4, .5], [178, 58, 1.9, .3], [530, 116, 2.7, -.4], [470, 72, 1.7, -.2], [560, 402, 1.8, -.7], [88, 398, 2, -.6]]) bird(x, y, s, a, .9);
  // 먼 숲과 물
  p.shape([[20, 500], ...range(90, t => [20 + 600 * t, 482 - 26 * fbm(t * 9, 2) - 12 * noise(t * 50, 4)]), [620, 500]], .8);
  for (let i = 0; i < 260; i++) { const x = 22 + i * 2.3, h = 10 + 26 * fbm((x - 20) / 600 * 9, 2); p.eng([[x, 499], [x + 1, 499 - h * .6], [x - 1, 499 - h]], t => 1.6 * (.3 + noise(i / 5, 2)) * (1 - t * .6)); }
  for (let i = 0; i < 30; i++) { const y = 503 + i * 3.5 + i * i * .035; p.eng(range(110, t => [20 + 600 * t, y + sin(t * 40 + i * 2) * .7]), (t, x) => (noise(x / 38, i * .8) - .34 - .2 * (1 - abs(x - 320) / 320)) * 3.2 * (1 - i / 45)); }
  // 갈대
  for (let i = 0; i < 64; i++) { const L = i < 34, x = L ? 16 + rnd() ** 1.6 * 190 : 624 - rnd() ** 1.6 * 170, h = 90 + rnd() * 130 * (1 - abs(L ? x : 640 - x) / 300), b = 14 + rnd() * 26, st = quad([x, 622], [x, 622 - h * .6], [x + b, 622 - h], 18); p.eng(st, t => 2.2 - 1.5 * t);
    if (i % 3) { const [ex, ey] = st.at(-1); for (let k = 0; k < 16; k++) { const q = k / 16, px = ex - b * .5 * q, py = ey + 34 * q; p.eng(quad([px, py], [px + 6, py - 7], [px + 13, py - 5 + k * .4], 5), t => 1.3 - t); } }
    else p.eng(quad(st[8], [st[8][0] + 30, st[8][1] - 34], [st[8][0] + 58, st[8][1] + 8], 14), t => 3 * sin(PI * min(1, t + .2)) ** 1 + .2); }
  p.save(); }

/* 4. Haiku 5.5, 낮은 지평선 */
{ const p = new Plate('haiku55'), A = '#c78a10'; seed = 11; const cx = 410, cy = 230, r = 118;
  for (let i = 0; i < 66; i++) { const y = 40 + i * 6.2; p.eng(range(130, t => [30 + 580 * t, y + 2.4 * sin(t * 9 + i * .4)]), (t, x, yy) => { const d = hypot(x - cx, yy - cy); return d < r + 14 ? 0 : clamp((fbm(x / 120, i * .16) - .4) * 3.4, 0, 1.5) * min(1, (d - r) / 90); }); }
  p.line(circ(cx, cy, r, 140), 1.3, A);
  for (let i = 1; i < 44; i++) { const y = cy - r + i * 2 * r / 44, w = sqrt(r * r - (y - cy) ** 2); p.eng(range(40, t => [cx - w + 2 * w * t, y]), t => .5 + 2.6 * (i / 44) ** 1.6 * (.6 + .4 * t), A); }
  for (let i = 0; i < 120; i++) { const a = i / 120 * TAU, l = i % 4 ? 12 : 30; p.eng([[cx + (r + 9) * cos(a), cy + (r + 9) * sin(a)], [cx + (r + 9 + l) * cos(a), cy + (r + 9 + l) * sin(a)]], t => 1.3 - t, A); }
  const ridge = (f, amp, k) => { p.shape([[30, 610], ...range(100, t => [30 + 580 * t, f(t)]), [610, 610]], 0, '#fff', '#fff'); p.eng(range(100, t => [30 + 580 * t, f(t)]), 1.6);
    for (let i = 0; i < 230; i++) { const t = i / 230, l = 30 + 70 * noise(t * 22, k), sl = (f(t + .01) - f(t)) * 3; const X = v => max(30, v); p.eng(quad([30 + 580 * t, f(t) + 1], [X(30 + 580 * t - 6 + sl), f(t) + l * .5], [X(30 + 580 * t - 20 + sl * 2), f(t) + l], 8), q => amp * (1 - q) * (.3 + noise(t * 40, k + 3))); } };
  ridge(t => 388 - 44 * sin(t * PI * 1.3 + .3) - 26 * fbm(t * 7, 1), 1.9, 1); ridge(t => 436 - 30 * sin(t * PI * 1.7 + 2.2) - 18 * fbm(t * 6, 8), 2.6, 6);
  // 보리밭
  for (let row = 0; row < 7; row++) { if (row) p.shape([[30, 640], ...range(60, t => [30 + 580 * t, 470 + row * 21 + 7 * sin(t * 9 + row)]), [610, 640]], 0, '#fff', '#fff'); for (let i = 0; i < 40 - row * 3; i++) { const x = 30 + rnd() * 566, y = 480 + row * 21, s = .42 + row * .1, h = 74 * s, b = 16 * s + rnd() * 10; const st = quad([x, y + 26], [x, y - h * .5], [min(608, x + b), y - h], 10); p.eng(st, t => (1.9 - t) * (s + .2)); const [ex, ey] = st.at(-1);
    for (let k = 0; k < 6; k++) for (const q of [-1, 1]) { const u = k * 5 * s, px = ex - u * .35, py = ey + u; p.eng([[px, py], [px + q * 3 * s, py - 3 * s], [px + q * 2 * s + 1, py - 7 * s]], t => 3.2 * s * sin(PI * min(.98, t * .8 + .2)) + .2); p.eng([[px + q * 2 * s, py - 6 * s], [px + q * 6 * s + 3, py - 24 * s]], .5); } } }
  // 토큰: 오른쪽으로 갈수록 커지는 씨앗
  for (let i = 0; i < 34; i++) { const t = i / 33, x = 48 + t * 500, y = 330 - 90 * t + sin(t * PI * 2.4) * 48 + (h2(i, 3) - .5) * 34 * (1 - t), q = 1.6 + t * 6.4; p.shape(circ(x, y, q + 1.6, 30), 0, '#fff', '#fff'); p.shape(circ(x, y, q, 30), .6, INK); }
  p.save(); }

/* 5. Fable 5.2, 커서와 산호 입자 */
{ const p = new Plate('fable52'), A = '#e0702a'; seed = 52; const tips = [];
  const grow = (x, y, a, l, w, d) => { const b = a + (rnd() - .5) * .5, e = [x + l * cos(b), y + l * sin(b)]; if (hypot(e[0] - 320, e[1] - 320) > 296) { tips.push([x, y]); return; } p.eng(quad([x, y], [x + l * .5 * cos(a), y + l * .5 * sin(a)], e, 5), t => w * (1 - t * .3)); if (d <= 0) { tips.push(e); return; }
    const n = rnd() < .22 ? 3 : 2; for (let i = 0; i < n; i++) grow(...e, b + (i - (n - 1) / 2) * (.55 + rnd() * .35), l * (.8 + rnd() * .14), w * .72, d - 1); };
  for (let i = 0; i < 15; i++) grow(320, 325, i / 15 * TAU + .1, 58, 5.2, 7);
  p.dots(tips.filter((_, i) => i % 3), 3); p.dots(tips.filter((_, i) => i % 3 === 0), 4.4, A);
  p.dots(range(420, () => { const a = rnd() * TAU, r = 200 + rnd() * 100; return [320 + r * cos(a), 320 + r * sin(a)]; }), 1.5);
  const cur = [[236, 168], [236, 446], [298, 390], [340, 484], [386, 463], [345, 372], [428, 366]], off = cur.map(q => [q[0] + 16, q[1] + 14]);
  p.shape(cur.map(q => [320 + (q[0] - 318) * 1.17, 320 + (q[1] - 324) * 1.12]), 0, '#fff', '#fff'); p.shape(off, 1.4, INK);
  p.shape(cur, 2.2); p.clip(cur, () => { for (let i = 0; i < 130; i++) { const c = 60 + i * 5.2; p.eng(range(50, t => { const x = 230 + 205 * t; return [x, c + (x - 230) * .8 + 6 * sin(x / 28 + i * .1) - 160]; }), (t, x, y) => clamp(.3 + 3.3 * clamp((x - 236) / 200 * .8 + (y - 200) / 300 * .5 - .12) + (noise(x / 24, y / 24) - .5) * .8, 0, 4)); } });
  p.line([[245, 191], [245, 426], [301, 375], [345, 471], [374, 457], [331, 363], [407, 358], [245, 191]], .9);
  p.save(); }

/* 6. GPT-6 Astra, 혼천의 */
{ const p = new Plate('astra6'), A = '#8a63d8'; seed = 6; const C = [320, 288], els = [];
  const v3 = (n) => { const m = hypot(...n); n = n.map(q => q / m); let u = abs(n[1]) < .9 ? [n[2], 0, -n[0]] : [1, 0, 0]; const k = hypot(...u); u = u.map(q => q / k); return [n, u, [n[1] * u[2] - n[2] * u[1], n[2] * u[0] - n[0] * u[2], n[0] * u[1] - n[1] * u[0]]]; };
  const ring = (nn, R, h, major, c = INK) => { const [n, u, v] = v3(nn), N = 144, at = (i, k) => { const a = i / N * TAU, q = [0, 1, 2].map(j => R * (cos(a) * u[j] + sin(a) * v[j]) + n[j] * k); return [C[0] + q[0], C[1] - q[1], q[2]]; };
    for (let i = 0; i < N; i++) { const a = at(i, h), b = at(i + 1.15, h), d = at(i + 1.15, -h), e = at(i, -h), m1 = at(i, h * .35), m2 = at(i + 1.15, h * .35), z = (a[2] + d[2]) / 2, back = z < 0, tk = i % major === 0 ? -h : i % 2 ? h * .05 : -h * .4;
      let s = `<path fill="#fff" d="${P([a, b, d, e])}Z"/><path fill="none" stroke="${c}" stroke-width="${back ? .8 : 1.5}" d="${P([a, b])}${P([e, d])}"/><path fill="none" stroke="${c}" stroke-width="${back ? .5 : .8}" d="${P([m1, m2])}${P([m1, at(i, tk)])}`;
      if (back) for (let k = 1; k < 3; k++) s += P([at(i + k / 3, h), at(i + k / 3, -h)]); els.push([z, s + '"/>']); } };
  for (let i = 0; i < 260; i++) { const a = rnd() * TAU, r = 60 + 235 * sqrt(rnd()); const x = 320 + r * cos(a), y = 288 + r * sin(a); if (i % 13) p.dots([[x, y]], i % 3 ? 1.3 : 2.2); else for (let k = 0; k < 4; k++) p.eng([[x - 9 * cos(k * PI / 4), y - 9 * sin(k * PI / 4)], [x, y], [x + 9 * cos(k * PI / 4), y + 9 * sin(k * PI / 4)]], t => (k % 2 ? .9 : 2) * (1 - abs(t - .5) * 1.7)); }
  // 받침
  const st = (y0, y1, r0, r1, n = 26) => { const L = range(12, t => [320 - lerp(r0, r1, t), lerp(y0, y1, t)]), Q = range(12, t => [320 + lerp(r1, r0, t), lerp(y1, y0, t)]); p.shape([...L, ...Q], 1.3); for (let i = 1; i < n; i++) { const s = i / n * 2 - 1; p.eng(range(10, t => [320 + s * lerp(r0, r1, t), lerp(y0, y1, t)]), .3 + 2 * clamp(s * .8 + .15) + (s < -.8 ? .8 : 0)); } };
  st(490, 540, 9, 13, 10); st(528, 540, 22, 26); st(540, 560, 15, 40); st(560, 572, 62, 70, 50); st(572, 600, 84, 118, 80); st(600, 614, 126, 126, 90);
  ring([.12, 1, .32], 210, 13, 6); ring([1, .05, .28], 194, 11, 6); ring([-.42, 1, .62], 176, 10, 12, A); ring([.35, .3, 1], 158, 8, 6); ring([-.8, .5, .55], 138, 7, 6);
  els.sort((a, b) => a[0] - b[0]); let k = 0; for (; k < els.length && els[k][0] < 0; k++) p.raw(els[k][1]);
  p.eng([[320 - 60, 288 + 205], [320 + 60, 288 - 205]], 3); p.sphere(320, 288, 52, { gap: 3.6, tex: (u, v) => (fbm(u * 3 + 4, v * 3 + 2) - .42) * 1.1 });
  for (; k < els.length; k++) p.raw(els[k][1]);
  p.save(); }

/* 7. GPT-6 Sol, 해 */
{ const p = new Plate('sol6'), A = '#d9583c', c = 320;
  for (let i = 0; i < 40; i++) { const r = 292 - i * .001 - i * 3; if (i > 1) break; p.line(circ(c, c, r, 160), 1); }
  for (let i = 0; i < 360; i++) { const a = i / 360 * TAU, r = i % 30 === 0 ? 272 : i % 5 ? 283 : 278; p.line([[c + 289 * cos(a), c + 289 * sin(a)], [c + r * cos(a), c + r * sin(a)]], i % 30 ? .8 : 2); }
  const R = 128;
  for (let i = 0; i < 24; i++) { const a = i / 24 * TAU, wavy = i % 2, L = wavy ? 124 : 134, W = wavy ? 15 : 17, at = (u, v) => { const b = a + (wavy ? .055 * sin(u / L * TAU * 1.1) * (u / L) : 0), r = R + 4 + u; return [c + r * cos(b) - v * sin(b), c + r * sin(b) + v * cos(b)]; };
    const side = s => range(30, t => at(t * L, s * W * (1 - t) ** (wavy ? .75 : 1))); p.shape([...side(-1), ...side(1).reverse()], 1.2);
    for (let k = -7; k <= 7; k++) { const s = k / 8; p.eng(range(30, t => at(t * L * (1 - abs(s) * .5), s * W * (1 - t) ** .8)), t => k > 0 ? 1.9 * (1 - t * .6) : .55, k > 0 ? A : INK); } }
  for (let i = 0; i < 96; i++) { const a = (i + .5) / 96 * TAU; p.eng([[c + 250 * cos(a), c + 250 * sin(a)], [c + 268 * cos(a), c + 268 * sin(a)]], t => 1.4 - t); }
  p.shape(circ(c, c, R + 8, 140), 1.4); for (let i = 0; i < 180; i++) { const a = i / 180 * TAU; p.line([[c + (R + 1) * cos(a), c + (R + 1) * sin(a)], [c + (R + 8) * cos(a + .03), c + (R + 8) * sin(a + .03)]], .8); }
  p.sphere(c, c, R, { gap: 4.3, tilt: -.4, tex: (u, v) => (fbm(u * 5 + 9, v * 5 + 3) - .4) * .75 });
  // 궤도와 행성
  for (const [rx, ry, rot, n] of [[268, 96, -.32, 2], [250, 130, .5, 1]]) { const e = circ(c, c, rx, 220, ry, rot); p.line(e.filter(q => hypot(q[0] - c, q[1] - c) > R + 9 || 0).length ? e.slice(0, 111) : e, 0.01); const q = e.map((z, i) => [z, i]); p.eng(e, t => { const z = e[floor(t * 219)]; return t > .5 && hypot(z[0] - c, z[1] - c) < R + 9 ? 0 : 1.5; }); p.sphere(...e[n === 2 ? 14 : 96], n === 2 ? 16 : 11, { gap: 2.6 }); }
  p.save(); }

/* 8. GPT-6.1 Sol, 꼬인 크롬 고리 */
{ const p = new Plate('sol61'), A = '#7a5be0', L = 7, tw = 9, R0 = 178, a0 = 82;
  const S = (th, ph) => { const q = ph * L - th * tw * 1, r = a0 * (1 + .17 * cos(q)) + 8, k = R0 + r * cos(ph); return [k * cos(th), k * sin(th), r * sin(ph)]; };
  const N = (th, ph) => { const e = 1e-3, a = S(th, ph), b = S(th + e, ph), c = S(th, ph + e), u = b.map((v, i) => v - a[i]), v = c.map((w, i) => w - a[i]), n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], m = hypot(...n) || 1; return n.map(z => z / m); };
  const per = 12; // 가닥 하나에 긋는 선 수
  for (let s = 0; s < L; s++) for (let j = 0; j < per * tw / 1; j++) { }
  const total = 46; const lines = [];
  for (let g = 0; g < tw; g++) for (let j = 0; j < total; j++) { const q = (j / total) * TAU + g * TAU; // q = ph*L - th*tw 를 고정한 유선
    lines.push([range(120, t => { const ph = -.12 + (PI + .24) * t, th = (ph * L - q) / tw; return [th, ph]; }), cos(q), j]); }
  for (const [pts, ridge, j] of lines) { const xy = pts.map(([t, f]) => { const v = S(t, f); return [320 + v[0] * 1.02, 320 + v[1] * 1.02]; }), nn = pts.map(([t, f]) => N(t, f));
    p.eng(xy, t => { const n = nn[Math.round(t * 119)]; if (n[2] < .02) return 0; const refl = sin(n[0] * 5.2 + n[1] * 7.4 + 1) * .5 + .5, rim = (1 - n[2]) ** 2; return clamp(2.5 * (refl ** 1.6 * .85 + rim * .5 - .08) + (ridge < -.93 ? 1 : 0), 0, 2.5); }, j >= 8 && j <= 10 ? A : INK); }
  p.save(); }

/* 9. GPT-6.1 Terra, 조준경 안의 지구 */
{ const p = new Plate('terra61'), A = '#4f8f2a', c = 320, r = 196;
  for (const q of [288, 282, 236]) p.line(circ(c, c, q, 180), q === 288 ? 1.8 : .8); for (let i = 0; i < 360; i++) { const a = i / 360 * TAU, l = i % 10 === 0 ? 24 : i % 5 === 0 ? 16 : 9; p.line([[c + 282 * cos(a), c + 282 * sin(a)], [c + (282 - l) * cos(a), c + (282 - l) * sin(a)]], i % 10 ? .8 : 1.6); }
  p.shape(circ(c, c, r, 160), 1.8);
  const tl = .41, rot = 1.9, G = (la, lo) => { const x = cos(la) * sin(lo), y = sin(la), z = cos(la) * cos(lo); const Y = y * cos(.35) - z * sin(.35), Z = y * sin(.35) + z * cos(.35); return [c + r * (x * cos(tl) - Y * sin(-tl)), c - r * (Y * cos(tl) - x * sin(tl)), Z]; };
  const land = (la, lo) => { const X = cos(la) * sin(lo + rot) * 2.6 + 5, Y = sin(la) * 2.6 + 3, Z = cos(la) * cos(lo + rot) * 2.6; return fbm(X + Z * .7, Y + Z * .9) - .5; };
  for (let i = 1; i < 104; i++) { const la = -PI / 2 + PI * i / 104, q = range(170, t => { const lo = -PI + TAU * t; return [...G(la, lo), lo]; });
    p.eng(q, t => { const z = q[Math.round(t * 169)]; if (z[2] < .02) return 0; const u = (z[0] - c) / r, v = (z[1] - c) / r, sh = clamp(.62 + u * .5 + v * .5 - z[2] * .55), k = land(la, z[3]); return k > 0 ? 1.3 + 2 * min(1, k * 5) * (.4 + sh * .8) : .15 + sh * 1.9; }); }
  for (let i = 0; i < 12; i++) { const lo = i / 12 * TAU, q = range(80, t => G(-PI / 2 + PI * t, lo)); p.eng(q, t => q[Math.round(t * 79)][2] > 0 ? .9 : 0); }
  for (let i = 0; i < 90; i++) { const a = lerp(-.3, 1.9, i / 89); p.eng([[c + (r + 3) * cos(a), c + (r + 3) * sin(a)], [c + (r + 26) * cos(a), c + (r + 26) * sin(a)]], t => 1.5 * (1 - t) * sin(PI * i / 89) + .2); }
  for (const a of [0, PI / 2, PI, 1.5 * PI]) p.eng([[c + 300 * cos(a), c + 300 * sin(a)], [c + 214 * cos(a), c + 214 * sin(a)]], 3, A);
  const bx = 236, by = 214, w = 74; for (const [W, col] of [[7, '#fff'], [0, A]]) { for (const [x, y] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) p.line([[bx + x * w, by + y * w * .6], [bx + x * w, by + y * w], [bx + x * w * .6, by + y * w]], 3.4 + W, col); p.line(circ(bx, by, 16, 40), 2.4 + W, col); p.line([[bx - 30, by], [bx + 30, by]], 1.8 + W, col); p.line([[bx, by - 30], [bx, by + 30]], 1.8 + W, col); }
  p.save(); }

/* 10. GPT-6.2 Astra, LP의 홈과 현 */
{ const p = new Plate('astra62'), A = '#c8372d', cx = 320, cy = 420, R = 278, k = .5;
  for (let i = 0; i < 13; i++) { const x = 92 + i * 38, by = cy - sqrt(max(0, 1 - ((x - cx) / (R * .93)) ** 2)) * R * k * .7, vib = i % 3 === 1 ? 7 : 3; for (const s of [-1, -.5, .5, 1]) p.eng(range(40, t => [x + s * vib * sin(PI * t) * sin(PI * t * 3), lerp(28, by, t)]), .5); p.eng([[x, 28], [x, by]], 1.4 + (i % 4) * .5, i % 4 === 2 ? A : INK); }
  p.shape([[70, 18], [570, 18], [570, 34], [70, 34]], 1.2); for (let i = 0; i < 5; i++) p.line([[72, 21 + i * 2.6], [568, 21 + i * 2.6]], .8); for (let i = 0; i < 13; i++) p.shape(circ(92 + i * 38, 26, 6, 20), 1.2);
  p.shape([...circ(cx, cy + 12, R, 160, R * k)], 1.4); p.shape(circ(cx, cy, R, 200, R * k), 1.8);
  for (let i = 0; i < 74; i++) { const r = R - 5 - i * 2.55; if (i % 19 === 18) continue; p.eng(circ(cx, cy, r, 150, r * k), t => { const a = t * TAU, g = max(abs(cos(a - .5)) ** 18, abs(cos(a - 2.5)) ** 26 * .9); return clamp(2 * (1 - g * 1.15) * (.72 + .5 * noise(i * .7, 2 + sin(a))) , 0, 2.1); }); }
  p.shape(circ(cx, cy, 82, 90, 41), 1.4); for (let i = 0; i < 13; i++) p.eng(circ(cx, cy, 78 - i * 4.4, 80, (78 - i * 4.4) * k), t => .7 + 1.3 * noise(t * 8, i), A); p.shape(circ(cx, cy, 20, 40, 10), 1.2); p.shape(circ(cx, cy, 5, 20, 3), 1, INK);
  // 톤암
  const arm = spline([[592, 262], [588, 330], [540, 392], [452, 446]], 14); p.shape(circ(592, 262, 36, 60, 22), 1.5); for (let i = 1; i < 8; i++) p.eng(circ(592, 262, 36 - i * 4.3, 60, 22 - i * 2.6), t => .5 + 1.3 * max(0, sin(t * TAU)));
  p.line(arm, 13); p.line(arm, 10.4, '#fff'); for (const o of [1.5, 2.8, 4]) p.line(arm.map(q => [q[0] + o * .7, q[1] + o * .7]), .9);
  const hd = [[466, 424], [482, 448], [430, 482], [408, 470], [414, 456]]; p.shape(hd, 1.6); p.clip(hd, () => { for (let i = 0; i < 26; i++) p.eng(range(20, t => [400 + i * 4 + 20 * t, 420 + 70 * t]), .5 + i * .06); }); p.eng([[420, 474], [414, 492]], t => 3.5 - 3 * t); for (let i = 1; i < 5; i++) p.line(circ(414, 493, i * 8, 40, i * 4), .9, A);
  p.save(); }

/* 11. GPT-6.2 Sol, 조리개 */
{ const p = new Plate('sol62'), A = '#d0781c', c = 320, C = r => circ(c, c, r, 180);
  p.shape(C(292), 1.8); for (let i = 0; i < 240; i++) { const a = i / 240 * TAU; p.eng([[c + 290 * cos(a), c + 290 * sin(a)], [c + 268 * cos(a), c + 268 * sin(a)]], 1 + 2.2 * clamp(.5 + .5 * sin(a - .6))); }
  p.shape(C(266), 1.6); for (let i = 0; i < 9; i++) p.eng(C(262 - i * 2.8), t => .4 + 1.6 * clamp(sin(t * TAU - .5 + i * .16)));
  p.shape(C(236), 1.6); for (let i = 0; i < 180; i++) { const a = i / 180 * TAU, l = i % 15 ? i % 5 ? 6 : 10 : 17; p.line([[c + 233 * cos(a), c + 233 * sin(a)], [c + (233 - l) * cos(a), c + (233 - l) * sin(a)]], i % 15 ? .8 : 2); }
  p.shape(C(212), 2); const n = 9, ro = 208, ri = 76;
  const pol = (r, a) => [c + r * cos(a), c + r * sin(a)];
  for (let b = 0; b < n; b++) { const a = b / n * TAU, d = TAU / n, e1 = quad(pol(ri, a), pol(140, a + .42), pol(ro, a + .95), 24), e2 = quad(pol(ri, a + d), pol(140, a + d + .42), pol(ro, a + d + .95), 24), rim = range(14, t => pol(ro, a + .95 + d * t)), blade = [...e1, ...rim, ...e2.slice().reverse()];
    p.shape(blade, 1.6); const K = 38; for (let i = 1; i < K; i++) { const s = i / K; p.eng(range(24, t => { const j = floor(t * 23); return [lerp(e1[j][0], e2[j][0], s), lerp(e1[j][1], e2[j][1], s)]; }), t => { const l = .5 + .5 * sin(a * 1 + 1.2 + s * 1.6); return clamp((.25 + 2.5 * l * (1 - s * .75)) * (.3 + t * .8) + (s < .12 ? 1.2 : 0), 0, .9 + t * 2.4); }); }
    p.shape(circ(...pol(190, a + 1.05), 6, 24), 1.3); p.line([pol(186, a + 1.05), pol(194, a + 1.05)], 1.1); }
  const hole = range(n * 6 + 1, t => { const q = t * n, i = floor(q), u = q - i, A0 = pol(ri, i / n * TAU), B = pol(ri, (i + 1) / n * TAU); return [lerp(A0[0], B[0], u), lerp(A0[1], B[1], u)]; }); p.shape(hole, 2);
  p.clip(hole, () => { for (let i = 0; i < 72; i++) { const a = i / 72 * TAU; p.eng([pol(47, a), pol(i % 2 ? 62 : 76, a)], t => 1.9 - 1.5 * t, A); } }); p.sphere(c, c, 42, { gap: 3, c: A });
  p.save(); }

/* 12. GPT-6.3 Astra, 물음고기 */
{ const p = new Plate('astra63'), A = '#d0301f'; seed = 63; const sx = 402, sy = 250, sr = 172;
  p.line(circ(sx, sy, sr, 160), 1.3, A); for (let i = 1; i < 58; i++) { const y = sy - sr + i * 2 * sr / 58, w = sqrt(sr * sr - (y - sy) ** 2); p.eng(range(60, t => [sx - w + 2 * w * t, y + sin(t * 8 + i) * .8]), (t, x) => clamp(1.9 - 2.6 * max(0, noise(x / 70, i * .22) - .45)), A); }
  for (let k = 0; k < 3; k++) p.dots(circ(sx, sy, sr + 10 + k * 9, 150 - k * 30), 1.3);
  // 물결
  const wl = 478; for (let i = 0; i < 34; i++) { const y = wl + i * 2.6 + i * i * .062; p.eng(range(130, t => [24 + 592 * t, y + (1 + i * .09) * sin(t * (46 - i * .6) + i * 1.9)]), (t, x) => (noise(x / (16 + i * 1.6), i * 1.3) - .36) * (2.4 + i * .16), i % 5 === 2 ? A : INK); }
  const fin = (b0, b1, a0, a1, len, curl, n, w = 1.5, sd = 1) => { const rays = range(n, t => { const a = lerp(a0, a1, t), o = [lerp(b0[0], b1[0], t), lerp(b0[1], b1[1], t)], l = len * (.72 + .28 * sin(PI * t)) * (.86 + .24 * noise(t * 9, sd)), cu = curl * (t - .45) + .13 * sin(t * 13 + sd); return range(22, u => { const g = a + cu * u * u, q = l * u; return [o[0] + q * cos(g), o[1] + q * sin(g) + 5 * u * sin(t * 24 + sd)]; }); });
    p.shape([...rays[0], ...rays.map(r => r.at(-1)), ...rays.at(-1).slice().reverse()], 1.2); rays.forEach((r, i) => p.eng(r, t => (i % 4 ? .5 + w * .55 * (1 - t) + .6 * noise(i * .5, t * 5) : w * 1.7 * (1 - t * .55))));
    for (let k = 0; k < 3; k++) p.eng(rays.map(r => r[19 - k * 2]), t => 1.1 - k * .3); };
  const bx = u => 520 - 258 * u, sp = u => 268 + 22 * sin(u * 2.2), hh = u => 74 * sin(PI * (.006 + .9 * u) ** .6) ** .85 + 3;
  fin([276, 262], [270, 300], 3.3, 4.55, 262, .5, 64, 1.7, 2); fin([274, 300], [282, 318], 3.25, 1.95, 236, -.5, 58, 1.7, 5); fin([272, 280], [272, 300], 2.75, 3.55, 236, .3, 40, 1.4, 9);
  fin([330, 226], [446, 210], 3.95, 4.75, 138, -.5, 46, 1.5, 4); fin([318, 336], [362, 346], 2.5, 1.7, 104, .5, 28, 1.4, 7);
  const body = [...range(50, t => [bx(t), sp(t) - hh(t)]), ...range(50, t => [bx(1 - t), sp(1 - t) + hh(1 - t)])]; p.shape(body, 1.8);
  p.clip(body, () => { for (let i = 0; i < 26; i++) for (let j = -7; j <= 7; j++) { const u = .3 + i * .029, v = (j + (i % 2) * .5) / 7; if (abs(v) > 1.05) continue; const x = bx(u), y = sp(u) + v * hh(u), s = 11.5 * (1 - u * .35), sc = range(12, t => { const a = PI / 2 + PI * t; return [x + s * cos(a) * 1.05, y + s * .78 * sin(a)]; }); p.eng(sc, 1 + (v > 0 ? .3 : .9) * (1 - abs(v) * .3)); const m = v < -.2 ? 6 : v < .4 ? 4 : 2; for (let k = 0; k < m; k++) { const g = (k + .5) / m * 2 - 1; p.eng([[x - 1, y + g * s * .55], [x - s * .85, y + g * s * .45]], t => 1.5 - t, v < -.2 ? INK : A); } }
    for (let i = 0; i < 24; i++) p.eng(range(20, t => [bx(.02 + .24 * t), sp(.02 + .24 * t) - hh(.02 + .24 * t) * (1 - i * .035)]), (t) => max(0, 1.6 - i * .06) * (.4 + t)); });
  p.eng(quad([452, 200], [420, 268], [456, 338], 24), t => 3.4 * sin(PI * t) + .5); for (let i = 1; i < 9; i++) p.eng(quad([453 + i * 2, 208 + i * 3], [423 + i * 3.4, 268], [456 + i * 2, 330 - i * 3], 20), t => 1.1 * sin(PI * t));
  p.shape(circ(480, 252, 15, 50), 1.8); for (let i = 0; i < 40; i++) { const a = i / 40 * TAU; p.line([[480 + 9 * cos(a), 252 + 9 * sin(a)], [480 + 14 * cos(a), 252 + 14.5 * sin(a)]], .9, A); } p.shape(circ(480, 252, 8.5, 30), 1, INK); p.shape(circ(477, 249, 2.6, 16), 0, '#fff', '#fff');
  p.eng(quad([519, 274], [508, 278], [500, 288], 10), t => 2.2 - t); fin([432, 306], [442, 326], 2.75, 1.6, 98, .4, 26, 1.4, 3);
  for (const [x, y, r] of [[556, 236, 9], [572, 206, 6], [562, 182, 4], [548, 520, 0]]) if (r) { p.shape(circ(x, y, r, 30), 1.2); p.eng(circ(x, y, r * .7, 30).slice(16, 24), 1.4); }
  p.save(); }

/* 유리관 공용: 경로를 따라 양쪽 벽, 반사, 단면 고리를 그린다 */
const tubeAlong = (p, path, r, { c = INK, glow = c, step = 1, dens = 1 } = {}) => { const n = path.map((_, i) => { const a = path[max(0, i - 1)], b = path[min(path.length - 1, i + 1)], m = hypot(b[0] - a[0], b[1] - a[1]) || 1; return [-(b[1] - a[1]) / m, (b[0] - a[0]) / m]; }), at = (i, o) => [path[i][0] + n[i][0] * o, path[i][1] + n[i][1] * o];
  p.flush(); p.raw(`<path fill="none" stroke="#fff" stroke-width="${2 * r + 8}" d="${P(path)}"/>`);
  for (const [o, w] of [[-r, 1.8], [r, 1.8], [-r + 3, .7], [r - 3, 1]]) p.eng(path.map((_, i) => at(i, o)), w);
  for (let k = 0; k < 9; k++) { const o = (k / 8 * 2 - 1) * r * .42; p.eng(path.map((_, i) => at(i, o)), (t, x, y) => (.7 + 1.7 * noise(x / 22 + k * 3, y / 22)) * dens, glow); }
  for (let i = 0; i < path.length; i += step) for (const s of [1]) { const l = n[i][1] * .6 + n[i][0] * .6; p.eng([at(i, s * r * .96), at(i, s * r * .55)], t => 1.1 * (1 - t) + .2); if (i % (step * 2) === 0) p.eng([at(i, -r * .96), at(i, -r * .7)], .7); } };

/* 13. Gemini 4 Argon, 가이슬러 방전관과 스펙트럼 */
{ const p = new Plate('argon4'), A = '#6a3fe0', c = 320; seed = 18;
  const W = y => { const g = (m, s, a) => a * Math.exp(-(((y - m) / s) ** 4)); return 13 + g(130, 48, 44) + g(400, 48, 44) + g(265, 26, 16); };
  const ys = range(150, t => lerp(74, 456, t)), out = [...ys.map(y => [c - W(y), y]), ...ys.slice().reverse().map(y => [c + W(y), y])];
  // 방전 후광
  for (let i = 0; i < 130; i++) { const y = lerp(84, 448, i / 129); for (const s of [-1, 1]) p.eng([[c + s * (W(y) + 9), y], [c + s * (W(y) + 26 + 26 * noise(i / 4, s + 2)), y + (y - 265) * .05]], t => 1.2 * (1 - t) + .15, A); }
  p.shape(out, 2); p.clip(out, () => { for (let k = 0; k <= 26; k++) { const s = k / 13 - 1; p.eng(ys.map((y, i) => [c + s * W(y) * .93 + 1.4 * sin(y / 9 + k * 2), y]), (t, x, y) => { const e = abs(s); return e > .78 ? 1.5 : clamp((.35 + 1.5 * noise(y / 13, k * .6)) * (1.25 - e), 0, 2.4); }, abs(s) < .7 ? A : INK); }
    for (let i = 0; i < 74; i++) { const y = 80 + i * 5.1; p.eng(quad([c - W(y) * .6, y], [c, y + 9], [c + W(y) * .6, y], 14), t => (i % 4 ? .5 : 1.8) * sin(PI * t), A); } });
  p.eng(range(40, t => [c - W(lerp(94, 166, t)) * .8, lerp(94, 166, t)]), t => 4 * sin(PI * t)); p.eng(range(40, t => [c - W(lerp(364, 436, t)) * .8, lerp(364, 436, t)]), t => 4 * sin(PI * t));
  for (const [y, s] of [[74, -1], [456, 1]]) { p.shape([[c - 24, y], [c + 24, y], [c + 24, y + s * 24], [c - 24, y + s * 24]], 1.6); for (let i = 1; i < 16; i++) p.eng([[c - 24 + i * 3, y], [c - 24 + i * 3, y + s * 24]], .4 + i * .13); p.shape(circ(c, y + s * 32, 9, 30), 1.6); p.eng([[c, y], [c, y - s * 44]], 3); p.shape(circ(c, y - s * 48, 11, 30, 5), 1.5); }
  // 받침대와 코일
  p.shape([[96, 60], [106, 60], [106, 494], [96, 494]], 1.4); for (let i = 1; i < 5; i++) p.eng([[96 + i * 2, 62], [96 + i * 2, 492]], .4 + i * .3); for (const y of [265, 214]) { p.shape([[90, y - 7], [c - W(y) - 2, y - 5], [c - W(y) - 2, y + 5], [90, y + 7]], 1.3); for (let i = 0; i < 4; i++) p.eng([[92, y - 1 + i * 2], [c - W(y) - 4, y - 1 + i * 1.3]], .6 + i * .2); p.shape(circ(101, y, 13, 40), 1.4); for (let i = 0; i < 24; i++) { const a = i / 24 * TAU; p.line([[101 + 9 * cos(a), y + 9 * sin(a)], [101 + 13 * cos(a), y + 13 * sin(a)]], .9); } }
  for (let i = 0; i < 26; i++) { const y = 200 + i * 7.6; p.shape(circ(520, y, 42, 40, 12), 1.1); p.eng(circ(520, y, 40, 40, 10).slice(0, 21), t => .5 + 2.4 * (1 - t)); } p.eng(spline([[c, 42 - 8], [400, 22], [500, 60], [520, 190]], 14), 2); p.eng(spline([[c, 488 + 8], [400, 512], [500, 470], [520, 410]], 14), 2);
  p.shape([[60, 494], [580, 494], [596, 516], [44, 516]], 1.5); for (let i = 0; i < 8; i++) p.eng(range(50, t => [58 - i * 2 + (524 + i * 4) * t, 496 + i * 2.6]), (t) => .4 + 1.3 * noise(t * 20, i));
  // 스펙트럼
  p.line([[44, 540], [596, 540], [596, 604], [44, 604], [44, 540]], 1.2); for (const [x, w] of [[1.4, 1], [4.9, 6], [6.3, 2], [8.5, 1.5], [10.9, 2], [16, 1.5], [23.9, 2], [27.5, 3], [35.8, 1.5], [46.8, 1.5], [63.5, 2], [80, 3.5], [88, 2.5], [92, 4], [96, 2]]) p.line([[44 + 5.52 * x, 543], [44 + 5.52 * x, 601]], w, x < 11 ? A : INK); for (let i = 0; i <= 110; i++) p.line([[44 + i * 5.018, 604], [44 + i * 5.018, i % 10 ? 609 : 616]], .8);
  p.save(); }

/* 14. Gemini 4 Carbon, 브릴리언트 컷과 흑연 격자 */
{ const p = new Plate('carbon4'), A = '#1187a0'; const M = 320, T = 92, Gd = 190, Cu = 420;
  // 흑연 층
  const iso = (x, y, l) => [M + (x - y * .1) * 1.0, 508 + y * .34 + l * 34]; for (let l = 1; l >= 0; l--) { const a = 27, V = new Map(), E = []; for (let r = -3; r <= 3; r++) for (let q = -7; q <= 7; q++) { const hx = (q + (r & 1) * .5) * a * 1.732 + l * 14, hy = r * a * 1.5; if (hypot(hx / 275, hy / 118) > 1) continue; range(6, (_, i) => { const w = PI / 6 + i * PI / 3, v = [hx + a * cos(w), hy + a * sin(w)], w2 = w + PI / 3; V.set(v.map(z => z.toFixed(0)).join(), v); E.push([v, [hx + a * cos(w2), hy + a * sin(w2)]]); }); }
    E.forEach(([a, b]) => p.line([iso(...a, l), iso(...b, l)], l ? .6 : 1.3)); [...V.values()].sort((a, b) => a[1] - b[1]).forEach(v => { const [x, y] = iso(...v, l); if (l) p.dots([[x, y]], 4); else p.sphere(x, y, 5.6, { gap: 2.1, tone: 1.3 }); }); }
  // 다이아몬드
  const X = [-230, -168, -86, 0, 86, 168, 230].map(x => M + x), tb = [-128, -64, 0, 64, 128].map(x => M + x), g = (x, y) => [x, y], cul = [M, Cu], fac = [];
  const up = [[tb[0], T], [tb[2], T], [tb[4], T]], gy = Gd, mid = [[M - 176, 138], [M - 78, 140], [M + 78, 140], [M + 176, 138]];
  fac.push([up[0], [M - 230, gy], mid[0]], [up[0], mid[0], [M - 128, gy - 4], mid[1]], [mid[0], [M - 230, gy], [M - 128, gy]], [up[0], mid[1], up[1]], [mid[1], [M - 128, gy], [M, gy]], [up[1], mid[1], [M, gy], mid[2]], [up[1], mid[2], up[2]], [mid[2], [M, gy], [M + 128, gy]], [up[2], mid[2], [M + 128, gy - 4], mid[3]], [mid[3], [M + 128, gy], [M + 230, gy]], [up[2], mid[3], [M + 230, gy]]);
  const pv = [M - 230, M - 128, M, M + 128, M + 230], lo = [[M - 110, 322], [M - 38, 340], [M + 38, 340], [M + 110, 322]];
  const gg = gy + 9; fac.push([[pv[0], gg], [pv[1], gg], lo[0]], [[pv[1], gg], lo[0], cul, lo[1]], [[pv[1], gg], [pv[2], gg], lo[1]], [[pv[2], gg], lo[1], cul, lo[2]], [[pv[2], gg], [pv[3], gg], lo[2]], [[pv[3], gg], lo[2], cul, lo[3]], [[pv[3], gg], [pv[4], gg], lo[3]], [[pv[0], gg], lo[0], cul], [[pv[4], gg], lo[3], cul]);
  for (let i = 0; i < 90; i++) { const a = -PI * (.04 + .92 * i / 89), r0 = 262, L = i % 3 ? 14 : 36; p.eng([[M + r0 * cos(a), 232 + r0 * .82 * sin(a)], [M + (r0 + L) * cos(a), 232 + (r0 + L) * .82 * sin(a)]], t => 1.5 - 1.3 * t, i % 3 ? INK : A); }
  p.shape([up[0], up[2], [M + 230, gy], [M + 230, gg], cul, [M - 230, gg], [M - 230, gy]], 0, '#fff', '#fff');
  fac.forEach((f, k) => { p.shape(f, 1.4); const an = [.9, 2.1, .3, 1.5, 2.6, 1.2, 1.9, .5, 1, 2.8, 2.2, 1.1, 1.75, .2, 1.45, 2.95, 1.36, 2, .85, 2.3][k], tn = [.5, .9, 1.5, .45, .8, .3, .7, 1.7, .6, 1.3, 1.9, 1.5, .6, 1.8, .5, 1.2, 2, 1, 1.9, 2.2][k], cx = f.reduce((s, q) => s + q[0], 0) / f.length, cy = f.reduce((s, q) => s + q[1], 0) / f.length;
    p.clip(f, () => { for (let i = -48; i <= 48; i++) { const o = i * 3.6, dx = cos(an), dy = sin(an); p.eng(range(16, t => [cx - dy * o + dx * lerp(-150, 150, t), cy + dx * o + dy * lerp(-150, 150, t)]), (t, x, y) => clamp(tn * (.55 + .8 * noise(x / 60 + k * 5, y / 60)), .3, 2.8), k % 7 === 3 ? A : INK); } }); p.line([...f, f[0]], 1.7); });
  p.line([up[0], up[2], [M + 230, gy], [M + 230, gg], cul, [M - 230, gg], [M - 230, gy], up[0]], 2.6); for (let i = 0; i < 116; i++) p.line([[M - 230 + i * 4, gy], [M - 230 + i * 4, gg]], .8);
  p.save(); }

/* 15. Gemini 4 Neon, 구부린 유리관 Ne */
{ const p = new Plate('neon4'), A = '#e2402c'; seed = 10;
  const seg = (a, b, n) => range(n, t => [lerp(a[0], b[0], t), lerp(a[1], b[1], t)]); const arc = (x, y, r, a0, a1, n = 14) => range(n, t => [x + r * cos(lerp(a0, a1, t)), y + r * sin(lerp(a0, a1, t))]);
  const res = (pts, d) => { const o = [pts[0]]; let acc = 0; for (let i = 1; i < pts.length; i++) { let [ax, ay] = pts[i - 1], [bx, by] = pts[i], L = hypot(bx - ax, by - ay), s = d - acc; while (s <= L) { o.push([ax + (bx - ax) * s / L, ay + (by - ay) * s / L]); s += d; } acc = L - (s - d); } return o; };
  // 뒤판 틀과 지지대
  p.line([[36, 60], [604, 60], [604, 580], [36, 580], [36, 60]], 1.6); p.line([[46, 70], [594, 70], [594, 570], [46, 570], [46, 70]], .8); for (const [x, y] of [[41, 65], [599, 65], [41, 575], [599, 575]]) p.shape(circ(x, y, 9, 30), 1.4);
  for (let i = 0; i < 62; i++) { const y = 78 + i * 8; p.eng(range(90, t => [50 + 540 * t, y]), (t, x) => { const d = min(abs(x - 200), abs(x - 460)); return clamp(.95 - noise(x / 40, i * .4) * .5 - .5 * Math.exp(-((d / 90) ** 2)), .25, 1); }); }
  const N = res([...seg([104, 470], [104, 190], 3), ...arc(130, 190, 26, PI, TAU - .55, 14), ...seg([153, 178], [258, 434], 3), ...arc(282, 422, 26, PI - .5, .05, 14), ...seg([308, 420], [308, 160], 3)], 5);
  const e = res([...seg([392, 366], [512, 366], 3), ...arc(512, 340, 26, PI / 2, 0, 8), ...arc(464, 334, 74, -.05, -PI, 26), ...seg([390, 340], [390, 392], 3), ...arc(464, 392, 74, PI, .55, 26)], 5);
  for (const path of [N, e]) { path.forEach((q, i) => { if (i % 2) return; const a = path[max(0, i - 1)], b = path[min(path.length - 1, i + 1)], m = hypot(b[0] - a[0], b[1] - a[1]), n = [-(b[1] - a[1]) / m, (b[0] - a[0]) / m]; for (const s of [-1, 1]) p.eng([[q[0] + n[0] * s * 26, q[1] + n[1] * s * 26], [q[0] + n[0] * s * (38 + 9 * (i % 4)), q[1] + n[1] * s * (38 + 9 * (i % 4))]], t => 1.7 * (1 - t) + .2, A); }); }
  for (const path of [N, e]) tubeAlong(p, path, 17, { glow: A, step: 1, dens: .62 });
  for (const [x, y, v] of [[104, 470, 1], [308, 160, -1]]) { p.shape([[x - 20, y], [x + 20, y], [x + 16, y + v * 44], [x - 16, y + v * 44]], 1.6); for (let i = 1; i < 14; i++) p.eng([[x - 20 + i * 2.9, y], [x - 16 + i * 2.3, y + v * 44]], .4 + i * .14); for (let i = 0; i < 4; i++) p.line([[x - 19, y + v * (6 + i * 5)], [x + 19, y + v * (6 + i * 5)]], 1.1); }
  for (const [x, y] of [[392, 366], [e.at(-1)[0], e.at(-1)[1]]]) { p.shape(circ(x, y, 21, 40), 1.7); for (let i = 1; i < 6; i++) p.eng(circ(x, y, 21 - i * 3, 40), t => .5 + 1.5 * clamp(sin(t * TAU))); }
  for (const [x, y] of [[104, 330], [308, 290], [206, 307], [464, 260], [390, 380], [464, 466]]) { p.shape([[x - 25, y - 5], [x + 25, y - 5], [x + 25, y + 5], [x - 25, y + 5]], 1.4); for (let i = 0; i < 10; i++) p.line([[x - 22 + i * 5, y - 5], [x - 22 + i * 5, y + 5]], .8); }
  p.eng(spline([[104, 514], [110, 552], [200, 548], [300, 552], [430, 536], [e.at(-1)[0], e.at(-1)[1] + 20]], 14), 3); p.eng(spline([[308, 116], [316, 92], [360, 96], [372, 200], [384, 346]], 14), 3);
  p.save(); }

/* 16. Gemini Helium, 핵 네 개와 1s 전자구름 */
{ const p = new Plate('helium'), A = '#c98a08', c = 320; seed = 2;
  const cloud = [[], [], []]; for (let i = 0; i < 9500; i++) { const r = -Math.log(1 - rnd() * .985) * 62 + 40 + 34 * rnd(), a = rnd() * TAU; if (r > 292 || r < 92) continue; const x = c + r * cos(a), y = c + r * sin(a); cloud[r < 150 ? (i % 3 ? 0 : 2) : r < 215 ? (i % 4 ? 1 : 2) : 1].push([x, y]); }
  p.dots(cloud[0], 2); p.dots(cloud[1], 1.4); p.dots(cloud[2], 2.1, A);
  for (const [rot, rx, ry] of [[-.5, 282, 104], [.62, 282, 104]]) { const e = circ(c, c, rx, 240, ry, rot); for (const k of [0, 5]) p.eng(circ(c, c, rx - k, 240, ry - k * .6, rot), t => .5 + 1.5 * (t < .5 ? 1 : .35)); e.forEach((q, i) => i % 2 || p.line([q, [lerp(q[0], c, .018), lerp(q[1], c, .018)]], .8)); }
  p.shape(circ(c, c, 96, 100), 0, '#fff', '#fff'); for (let i = 0; i < 120; i++) { const a = i / 120 * TAU; p.eng([[c + 92 * cos(a), c + 92 * sin(a)], [c + (i % 2 ? 104 : 118) * cos(a), c + (i % 2 ? 104 : 118) * sin(a)]], t => 1.6 - 1.4 * t, A); }
  const tex = k => (u, v) => (fbm(u * 3 + k * 7, v * 3 + k) - .45) * .5;
  p.sphere(c + 34, c - 32, 44, { gap: 3.6, tex: tex(1), tilt: .4 }); p.sphere(c - 34, c + 30, 44, { gap: 3.6, tex: tex(2), tilt: .3 }); p.sphere(c - 32, c - 32, 46, { gap: 3.6, c: A, tone: 1.1 }); p.sphere(c + 34, c + 34, 46, { gap: 3.6, c: A, tone: 1.1 });
  for (const [x, y] of [circ(c, c, 282, 240, 104, -.5)[18], circ(c, c, 282, 240, 104, .62)[104]]) { p.shape(circ(x, y, 20, 40), 0, '#fff', '#fff'); p.sphere(x, y, 15, { gap: 2.4, tone: 1.2 }); }
  p.save(); }
/* 17. Opus 5.6, 해무를 헤치는 거북선의 용머리. 머리는 영상의 3D 모형에서 뽑은 선(dragon-opus56.txt)이다 */
{ const p = new Plate('opus56'), A = '#c4461c', B = '#1f5a74'; seed = 56;
  const G = readFileSync(join(DIR, 'dragon-opus56.txt'), 'utf8').trim().split('\n').map(l => [l[0], l.slice(2)]);
  const D = s => s.split('|').map(r => { const n = r.split(' ').map(Number), o = []; for (let i = 0; i < n.length; i += 2) o.push([n[i] / 10, n[i + 1] / 10]); return P(o) + 'Z'; }).join('');
  // 해무: 낮게 깔린 점과 가로 결
  const fog = [[], []]; for (let i = 0; i < 5200; i++) { const x = 20 + 600 * rnd(), y = 90 + 420 * rnd(), d = fbm(x / 95, y / 34), e = min(1, x / 90, (640 - x) / 90) * min(1, (y - 90) / 120); if (d * e > .47 + .2 * rnd()) fog[i % 5 ? 0 : 1].push([x, y]); }
  p.dots(fog[0], 1.3); p.dots(fog[1], 1.9, B);
  // 용머리
  p.raw('<clipPath id="opus56sea"><path d="M0 0H640V474H0Z"/></clipPath><g clip-path="url(#opus56sea)">');
  for (const [k, d] of G) if (k === 'm') p.raw(`<path d="${D(d)}" fill="#fff"/>`);
  for (const [k, d] of G) if (k === 'h') { const n = d.split(' ').map(Number), q = [], w = []; for (let i = 0; i < n.length; i += 3) { q.push([n[i] / 10, n[i + 1] / 10]); w.push(n[i + 2] / 10); } p.eng(q, t => w[Math.round(t * (w.length - 1))]); }
  for (const [k, d] of G) if (k === 'e') p.raw(`<path d="${D(d)}" fill="${A}" fill-rule="evenodd"/>`);
  for (const [k, d] of G) if (k === 'o') p.raw(`<path d="${D(d)}" fill="${INK}" fill-rule="evenodd"/>`); p.raw('</g>');
  // 물결: 앞으로 올수록 크고 진하다. 뒤 물결을 흰 면으로 덮으며 쌓는다
  for (let r = 0; r < 7; r++) { const y0 = 466 + r * 14 + r * r * 1.1, am = 5 + r * 2.2, L = 62 + r * 17, x0 = 6 + 13 * r * (r > 1), x1 = 640 - 26 - 11 * abs(2 - r);
    const Y = x => y0 - am * abs(sin(x / L * 1.55 + r * 2.1 + .5 * sin(x / 47 + r))) ** 1.5 * 1.7 + 4 * noise(x / 30, r * 3);
    const top = range(150, t => [lerp(x0, x1, t), Y(lerp(x0, x1, t))]);
    p.shape([...top, [x1, y0 + 34], [x0, y0 + 34]], 0, '#fff', '#fff');
    p.eng(top, (t, x) => (1 + r * .16 + 1.2 * noise(x / 18, r)) * min(1, t * 9, (1 - t) * 9), r % 3 === 1 ? B : INK);
    for (let j = 1; j < 7 + r; j++) p.eng(range(110, t => { const x = lerp(x0, x1, t); return [x + j * 1.2, lerp(Y(x), y0 + 17 + r, .12 + j / (8 + r)) + j * 1.1]; }), (t, x) => max(0, noise(x / 34 + j * .33, r * 5 + j * .22) * 2.7 - .75 - j * .03) * min(1, t * 8, (1 - t) * 8), j % 3 ? B : INK); }
  p.save(); }
/* 18. Sonnet 5.6, 열네 폭의 부채 */
{ const p = new Plate('sonnet56'), A = '#b8321f'; seed = 56;
  const cx = 320, cy = 452, R = 292, r0 = 112, TH = 2.76, at = (a, r) => [cx + r * sin(a), cy - r * cos(a)];
  const edge = i => TH * (i / 14 - .5);
  // 뒤의 달무리와 바람결
  for (const [r, w] of [[120, 1.1], [132, .7]]) p.line(circ(cx, 150, r, 160), w, A);
  for (let i = 0; i < 26; i++) { const y = 34 + i * 17 + rnd() * 9, x = 18 + rnd() * 120 + (i % 2) * 330, L = 70 + rnd() * 130; p.eng(range(60, t => [x + L * t, y + 9 * sin(t * PI * 1.6 + i)]), t => 1.5 * sin(PI * t), i % 5 ? INK : A); }
  // 폭: 마루와 골이 번갈아 지는 주름
  for (let i = 0; i < 14; i++) { const a = edge(i), b = edge(i + 1), m = (a + b) / 2;
    const up = i2 => R + (i2 ? 9 : 0);
    p.shape([...range(8, t => at(lerp(a, m, t), lerp(R, up(1), t))), ...range(8, t => at(lerp(m, b, t), lerp(up(1), R, t))), ...range(8, t => at(lerp(b, a, t), r0))], 1.5);
    p.line([at(m, r0), at(m, R + 9)], .8);
    for (let k = 1; k < 9; k++) { const q = lerp(m, b, k / 9); p.eng(range(40, t => at(q, lerp(r0 + 3, R - 3, t))), t => (.25 + 1.5 * (k / 9)) * (.35 + .65 * t), INK); }
    for (let k = 1; k < 4; k++) { const q = lerp(a, m, k / 4); p.eng(range(30, t => at(q, lerp(r0 + 3, r0 + 46 + 20 * noise(i + k, 2), t))), t => 1.1 * (1 - t), INK); } }
  // 그림: 바깥 테와 물결 비늘
  for (const r of [R - 14, R - 22]) p.line(range(200, t => at(lerp(-TH / 2, TH / 2, t), r)), 1.2, A);
  for (let row = 0; row < 3; row++) { const r = r0 + 24 + row * 20, n = 17 + row * 3; for (let i = 0; i < n; i++) { const a = lerp(-TH / 2 + .07, TH / 2 - .07, (i + (row % 2) * .5) / (n - .5)), [x, y] = at(a, r); for (const q of [13, 8, 3.5]) p.line(range(16, t => { const u = a - PI / 2 + PI * t; return [x + q * sin(u), y - q * cos(u)]; }), 1.1, row === 1 ? A : INK); } }
  // 해
  { const [x, y] = at(.62, 232); p.shape(circ(x, y, 30, 60), 1.4, '#fff', A); for (let i = -13; i <= 13; i++) { const w = sqrt(max(0, 900 - (i * 2.2) ** 2)); p.eng(range(20, t => [x - w + 2 * w * t, y + i * 2.2]), t => .5 + 1.6 * t, A); } }
  // 살과 갓대
  for (let i = 0; i <= 14; i++) { const a = edge(i), big = i === 0 || i === 14; p.eng(range(40, t => at(a, lerp(-44, big ? R + 8 : r0, t))), t => big ? 11 - 4 * t : 3.4 - 1.2 * t, INK);
    if (big) for (let k = 0; k < 7; k++) p.shape(circ(...at(a, 60 + k * 34), 2.2, 12), 0, '#fff', '#fff'); }
  // 사북
  p.shape(circ(cx, cy, 24, 60), 2, '#fff', INK); p.sphere(cx, cy, 13, { gap: 2.2, c: INK }); p.line(circ(cx, cy, 19, 60), 2.6, A);
  // 술
  p.eng(spline([[cx, cy + 22], [cx - 10, cy + 58], [cx + 6, cy + 88], [cx + 2, cy + 106]]), () => 2.6, A); p.shape(circ(cx + 2, cy + 112, 8, 30), 1.4, '#fff', A);
  for (let i = -14; i <= 14; i++) p.eng(quad([cx + 2 + i * .4, cy + 120], [cx + 2 + i * .9, cy + 142], [cx + 2 + i * 1.9 + rnd() * 5, cy + 172 - abs(i) * .6], 12), t => 1.5 - .9 * t, A);
  p.save(); }
