// 「획」 Opus 5.5 뮤직비디오 엔진.
// 한 장의 한지 위에서 일어나는 일을 시간 t의 함수로 그린다. 상태를 쌓지 않으므로 어느 시각으로 옮겨도 같은 화면이 나온다.
// 획은 좌표 목록에서 바로 계산하므로(해석적 렌더) 붓끝 높이로 다가가도 깨지지 않는다.
(() => {
'use strict';
const C = window.CUES, DUR = C.total;
const BAR = b => C.bars[b - 1];
const BEAT = b => 60 / (b < 9 ? 132 : 171.6);
const B = (b, be = 0) => BAR(b) + be * BEAT(b);
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const mix = (a, b, u) => a + (b - a) * u;
const sstep = (a, b, x) => { const u = clamp((x - a) / (b - a)); return u * u * (3 - 2 * u); };
const ease = u => u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2;
const hash = n => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
const V = { add: (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]], sub: (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]],
  mul: (a, s) => [a[0] * s, a[1] * s, a[2] * s], dot: (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2],
  cross: (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]],
  norm: a => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; },
  lerp: (a, b, u) => [mix(a[0], b[0], u), mix(a[1], b[1], u), mix(a[2], b[2], u)] };

// ---------------------------------------------------------------------------
// 글자 설계: "Opus 5.5". 붓의 중심선과 누르는 힘(세 번째 값)
// ---------------------------------------------------------------------------
const GLYPH = [
  ['O', -1.4, [[-9.8, 4.45, .9], [-11.2, 4.3, 1], [-12.6, 3.4, 1.05], [-13.4, 1.4, 1.1], [-13.2, -.8, 1.1], [-12.2, -2.3, 1], [-10.6, -2.75, .95], [-9, -2.2, .95], [-8.1, -.6, 1], [-7.95, 1.3, 1], [-8.5, 3.2, .85], [-9.6, 4.35, .6], [-10.7, 4.6, .3]]],
  ['p_stem', -1.4, [[-6.2, 2, .9], [-6.25, .5, 1.05], [-6.3, -1.5, 1.1], [-6.38, -3.6, .85], [-6.45, -5.3, .2]]],
  ['p_bowl', -1.4, [[-6.15, .9, .5], [-5.5, 1.75, .85], [-4.4, 1.85, 1], [-3.55, .8, 1.05], [-3.7, -.8, 1], [-4.6, -1.6, .85], [-5.7, -1.45, .55], [-6.15, -1, .3]]],
  ['u_body', -1.4, [[-2.65, 1.95, .9], [-2.62, .6, 1], [-2.5, -.9, 1], [-1.9, -2, .95], [-.9, -2.3, .85], [0, -1.6, .7], [.45, -.2, .55], [.55, 1, .4]]],
  ['u_stem', -1.4, [[.5, 1.95, .95], [.55, .5, 1.05], [.6, -1, 1.05], [.75, -2, .8], [1.15, -2.45, .35]]],
  ['s', -1.4, [[4, 1.45, .6], [3.3, 1.95, .85], [2.3, 1.8, .95], [1.95, .9, 1], [2.6, 0, 1.05], [3.7, -.6, 1.05], [3.95, -1.6, 1], [3.2, -2.35, .85], [2.1, -2.4, .6], [1.4, -1.9, .3]]],
  ['a_stem', -.3, [[6.2, 4.45, .9], [6.05, 3, 1], [5.9, 1.5, .8]]],
  ['a_bowl', -.3, [[5.85, 1.55, .6], [6.8, 2.05, .9], [8.1, 1.85, 1], [8.95, .7, 1.1], [8.85, -1, 1.1], [7.9, -2.25, .95], [6.6, -2.55, .8], [5.6, -2, .5], [5.15, -1.3, .2]]],
  ['b_bar', 0, [[11.9, 4.4, .9], [12.6, 4.42, .85], [13.6, 4.5, .8], [14.4, 4.58, .85], [14.98, 4.62, .95]]],
  ['b_stem', 0, [[12, 4.45, .9], [11.85, 3, 1], [11.7, 1.5, .8]]],
  ['b_bowl', 0, [[11.65, 1.55, .6], [12.6, 2.05, .9], [13.9, 1.85, 1], [14.75, .7, 1.1], [14.65, -1, 1.1], [13.7, -2.25, .95], [12.4, -2.55, .8], [11.4, -2, .5], [10.95, -1.3, .2]]],
  ['a_bar', -.3, [[6.1, 4.4, .9], [7, 4.45, .85], [8, 4.52, .8], [8.9, 4.6, .6], [9.3, 4.66, .25]]],
];
const DOT0 = [10.0 - .3, -2.05];
const SCALE = .9, HALFW = .7 * SCALE;
// 오른쪽 테두리는 마지막 5의 가로획 끝에서 붓끝 너비만큼 떨어진 곳에 둔다
const raw = GLYPH.map(([, dx, pts]) => pts.map(([x, y, w]) => [(x + dx) * SCALE, y * SCALE, w]));
const minX = Math.min(...raw.flat().map(p => p[0] - HALFW * p[2]));
const barEnd = raw[8][raw[8].length - 1][0];
const GAP = .2, ML = 1.4;
const SHIFT = (ML - minX - barEnd - GAP) / 2;
const BORDER = barEnd + SHIFT + GAP;          // 안쪽 붉은 선의 x
const SHEET_W = BORDER + 1.25, SHEET_H = SHEET_W * 9 / 16;
const BORDER_Y = SHEET_H - 1.15;
const YSH = .35;
const DOT = [DOT0[0] * SCALE + SHIFT, DOT0[1] * SCALE + YSH];

function catmull(pts, per) {
  const out = [];
  const P = i => pts[Math.max(0, Math.min(pts.length - 1, i))];
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = P(i - 1), p1 = P(i), p2 = P(i + 1), p3 = P(i + 2);
    for (let k = 0; k < per; k++) {
      const t = k / per, t2 = t * t, t3 = t2 * t;
      out.push([0, 1, 2].map(j => .5 * ((2 * p1[j]) + (-p0[j] + p2[j]) * t + (2 * p0[j] - 5 * p1[j] + 4 * p2[j] - p3[j]) * t2 + (-p0[j] + 3 * p1[j] - 3 * p2[j] + p3[j]) * t3)));
    }
  }
  out.push(pts[pts.length - 1].slice());
  return out;
}
const MAXP = 160;
const STROKES = raw.map((pts, i) => {
  const per = Math.max(6, Math.floor((MAXP - 2) / (pts.length - 1)));
  const sm = catmull(pts.map(([x, y, w]) => [x + SHIFT, y + YSH, w]), per);
  let s = 0;
  const P = sm.map((p, k) => { if (k) s += Math.hypot(p[0] - sm[k - 1][0], p[1] - sm[k - 1][1]); return [p[0], p[1], Math.max(.05, p[2]) * HALFW, s]; });
  const xs = P.map(p => p[0]), ys = P.map(p => p[1]);
  return { name: GLYPH[i][0], P, len: s, box: [Math.min(...xs) - 1.4, Math.min(...ys) - 1.4, Math.max(...xs) + 1.4, Math.max(...ys) + 1.4] };
});
function along(st, s) { // 획 위의 점과 접선
  const P = st.P; s = clamp(s, 0, st.len);
  let k = 1; while (k < P.length - 1 && P[k][3] < s) k++;
  const a = P[k - 1], b = P[k], u = (s - a[3]) / Math.max(1e-6, b[3] - a[3]);
  const T = [b[0] - a[0], b[1] - a[1]], l = Math.hypot(...T) || 1;
  return { x: mix(a[0], b[0], u), y: mix(a[1], b[1], u), w: mix(a[2], b[2], u), tx: T[0] / l, ty: T[1] / l };
}

// 획을 긋는 시각 [시작, 끝, 가속 지수, 마른 정도, 물방울 튐]
const ST = {
  O: [B(6), B(8, 2), 1.25, .22, 1], p_stem: [B(9), B(9, 3), 1.1, .45, 1], p_bowl: [B(10), B(10, 3.5), 1.15, .42, 1],
  u_body: [B(11), B(11, 2.5), 1.1, .45, 1], u_stem: [B(11, 2.5), B(12, 1.5), 1.2, .4, 1], s: [B(13), B(16, 2), 1, .3, 0],
  a_stem: [B(19), B(19, 1), 1.1, .3, 1], a_bowl: [B(19, 1), B(20), 1.15, .35, 1], b_bar: [B(20), B(20, 2), 1.0, .48, 1],
  b_stem: [B(21), B(21, 1), 1.1, .3, 1], b_bowl: [B(21, 1), B(22), 1.15, .35, 1], a_bar: [B(22), B(22, 1), 1.1, .45, 1],
};
STROKES.forEach(st => { const [t0, t1, k, dry, spray] = ST[st.name]; Object.assign(st, { t0, t1, k, dry, spray }); });
const head = (st, t) => st.len * Math.pow(clamp((t - st.t0) / (st.t1 - st.t0)), st.k);
const SI = n => STROKES.findIndex(s => s.name === n);

// 물방울: 첫 방울은 소수점, 나머지 여섯은 나중에 여러 글자가 덮을 자리에 흩어져 떨어진다(O 모양으로 늘어서지 않게)
const DROP_AT = [['p_bowl', .55], ['u_body', .3], ['a_bowl', .62], ['s', .2], ['b_bowl', .45], ['u_stem', .75]];
const DROPS = C.drops.map((d, i) => {
  if (i === 0) return { t: d.t, x: DOT[0], y: DOT[1], r: .62 };
  const o = STROKES[SI(DROP_AT[i - 1][0])], q = along(o, o.len * DROP_AT[i - 1][1]);
  return { t: d.t, x: q.x + (hash(i) - .5) * .15, y: q.y + (hash(i + 9) - .5) * .15, r: .3 + .05 * hash(i * 3) };
});
DROPS.push({ t: C.lastdrop, x: 0, y: -BORDER_Y + 1.6, r: .42, last: true });
// 서곡: 번개 사이 박마다 먹 한 방울이 빈 종이를 때린다. 모두 나중에 획이 덮을 자리다(p 아래끝, 둘째 5 가로획, s 가운데)
const INTRO = [[1, .93, B(1, 1)], [SI('b_bar'), .62, B(1, 3)], [SI('s'), .5, B(2, 1)]].map(([si, fr, t]) => {
  const st = STROKES[si], q = along(st, st.len * fr); return { t, x: q.x, y: q.y, r: .36 };
});
INTRO.forEach(d => DROPS.push(d));
const SEALS = [];  // O 위로 내리꽂히던 여덟 방울은 작위적이라 없앴다
// 직인: AI 로스팅 하나. 마지막 화음(28마디 첫 박)에 찍는다
const SEAL_SIZE = 2.75;
const BRAND = { t: C.final, x: BORDER - 2.05, y: -BORDER_Y + 1.95, rot: -.035 };
const STOP = C.stop.t, STOP_END = C.stop.end;

// ---------------------------------------------------------------------------
// 시간에 따른 값: 섬광, 흔들림, 빛
// ---------------------------------------------------------------------------
function pulse(t, kinds, decay = 6) {
  let v = 0;
  for (const h of C.hits) if ((!kinds || kinds.includes(h.kind)) && t >= h.t) v = Math.max(v, h.s * Math.exp(-(t - h.t) * decay));
  return v;
}
function lighting(t) {
  const L = { sunDir: [-.6, .35, .45], sunCol: [0, 0, 0], sky: [.02, .025, .04], amb: [.01, .01, .012], lattice: 0, spot: [0, 0, 6, 0], exposure: 1, flash: [0, 0, 0], ca: 0, wetMin: .25 };
  const fl = pulse(t, null, 7);
  L.ca = fl * .9;
  if (t < B(3)) { // 서곡: 어둠 속 번개
    const f = pulse(t, ['flash'], 4.5), u = t / B(3);
    const az = mix(-2.7, -2.0, u);
    L.sunDir = [Math.cos(az), Math.sin(az), mix(.16, .3, u)];
    L.sunCol = V.add(V.mul([1.3, 1.0, .7], .2 + 1.0 * u * u), V.mul([.8, .9, 1.2], 2.9 * f * f));
    L.amb = V.mul([.5, .55, .7], .02 + .08 * f);
    L.exposure = 1 + pulse(t, ['idrop'], 9) * .5;
    L.sky = V.mul([.35, .45, .7], .04 + .7 * f);
    L.wetMin = 1;
  } else if (t < B(6)) { // 점: 밤, 핀 조명, 끝에서 동이 튼다
    const dawn = sstep(B(5), B(6), t);
    const sp = t < B(4) ? [DROPS[0].x, DROPS[0].y, 5.5, .75] : [-1.2, .3, mix(5.5, 17, sstep(B(4), B(4) + 1.1, t)), .7];
    L.spot = sp;
    // 서곡의 빛에서 갑자기 꺼지지 않게, 달빛 정도는 남겨 앞서 떨어진 먹이 계속 보이게 한다
    const keep = .55 + .45 * (1 - sstep(B(3), B(3, 3), t));
    L.sunDir = V.norm([.7, -.3, .35 + .2 * (1 - dawn)]); L.sunCol = V.add(V.mul([1.2, .8, .5], 1.4 * dawn), V.mul([1.0, .95, .9], .55 * keep * (1 - dawn)));
    L.amb = V.mul([.35, .4, .55], .06 + .1 * dawn); L.sky = V.mul([.5, .55, .8], .12 + .5 * dawn);
    L.exposure = 1 + pulse(t, ['drop'], 9) * .6;
  } else if (t < B(9)) { // 아침, 창살 그림자
    L.sunDir = V.norm([.75, -.35, .42]); L.sunCol = [1.9, 1.35, .85]; L.amb = [.13, .14, .18]; L.sky = [.5, .55, .7]; L.lattice = .55;
    L.exposure = 1 + fl * .5;
  } else if (t < B(13)) { // 대낮, 30% 빨라진 구간
    L.sunDir = V.norm([-.4, .3, .8]); L.sunCol = [1.9, 1.8, 1.65]; L.amb = [.16, .17, .2]; L.sky = [.55, .6, .75]; L.lattice = .35;
    L.exposure = 1 + fl * .45;
  } else if (t < B(15)) { // 도장: 측면 강광
    L.sunDir = V.norm([.9, .2, .5]); L.sunCol = [2.2, 1.8, 1.4]; L.amb = [.05, .045, .05]; L.sky = [.3, .25, .25];
    const lost = pulse(t, ['seal_lost'], 9);
    L.flash = V.mul([1.6, .25, .08], lost * lost * .07);
    L.exposure = 1 + pulse(t, ['seal'], 9) * .7;
  } else if (t < B(18)) { // 몇 주를 하루에: 해가 한 바퀴 돈다
    const u = (t - B(15)) / (B(18) - B(15));
    const ph = u * Math.PI * 2 - Math.PI * .35;
    const el = Math.sin(ph), az = ph * .5 + 1.2;
    const day = mix(.5, 1, clamp(el * 1.6 + .25));
    L.sunDir = V.norm([Math.cos(az) * .9, Math.sin(az) * .9, Math.max(.2, el * .9 + .2)]);
    L.sunCol = V.mul(V.lerp([2.2, 1.15, .55], [1.9, 1.8, 1.65], clamp(el)), day);
    L.amb = V.lerp([.1, .085, .07], [.15, .16, .2], day); L.sky = V.lerp([.3, .24, .2], [.55, .6, .75], day);
    L.exposure = 1 + pulse(t, ['bar'], 5) * .25;
    L.lattice = .85;
  } else if (t < B(19)) {
    L.sunDir = V.norm([-.3, .5, .8]); L.sunCol = [2.0, 1.95, 1.85]; L.amb = [.18, .18, .21]; L.sky = [.6, .62, .72];
    L.exposure = 1 + fl * .8;
  } else if (t < STOP_END) { // 칸 앞에서 멈춤: 낮게 깔린 금빛
    L.sunDir = V.norm([-.85, -.2, .3]); L.sunCol = [2.4, 1.5, .7]; L.amb = [.08, .07, .07]; L.sky = [.5, .38, .3];
    if (t >= STOP) { L.sunDir = V.norm([.3, .9, .35]); L.sunCol = [1.7, 1.75, 1.9]; L.amb = [.03, .035, .06]; L.sky = [.25, .3, .45]; L.exposure = .95; L.flash = V.mul([.05, .07, .12], Math.exp(-(t - STOP) * 8)); }
  } else if (t < B(25)) { // 절정: 젖은 먹 위의 햇빛
    L.sunDir = V.norm([.4, .8, .6]); L.sunCol = [2.6, 2.3, 1.85]; L.amb = [.15, .15, .16]; L.sky = [.95, .88, .76]; L.lattice = .2;
    L.exposure = 1 + fl * .55;
    L.flash = V.mul([.1, .06, .015], pulse(t, ['bar', 'climax'], 5));
  } else { // 종장: 창살 사이 금빛, 끝에서 어둠
    const fu = clamp((t - B(25)) / (DUR - B(25)));
    const fa = mix(2.5, .9, fu);
    L.sunDir = V.norm([Math.cos(fa) * .8, Math.sin(fa) * .8, .5]); L.sunCol = [2.1, 1.6, 1.05]; L.amb = [.15, .14, .14]; L.sky = [.55, .5, .45]; L.lattice = 0;
    L.exposure = 1 + pulse(t, ['final', 'reveal', 'bar'], 3) * .5;
    L.wetMin = .7;
  }
  return unify(L);
}
// 종이 색은 처음부터 끝까지 하나로 둔다. 장면마다 바뀌는 것은 빛의 방향(그림자)뿐이다.
// 해의 색과 세기를 거꾸로 맞춰, 그림자 밖 종이가 언제나 같은 크림빛 흰색이 되게 한다.
const PAPER_LIT = [1.4, 1.3, 1.12], AMB_ONE = [.15, .148, .142], SKY_ONE = [.62, .6, .57];
function unify(L) {
  let d = V.norm(L.sunDir);
  if (d[2] < .5) { const k = Math.sqrt(1 - .5 * .5) / (Math.hypot(d[0], d[1]) || 1); d = [d[0] * k, d[1] * k, .5]; }
  L.sunDir = d;
  L.sunCol = PAPER_LIT.map((v, i) => (v - AMB_ONE[i]) / d[2]);
  L.amb = AMB_ONE; L.sky = SKY_ONE;
  L.spot = [0, 0, 6, 0]; L.flash = [0, 0, 0];
  L.lattice = Math.min(L.lattice, .5);
  L.exposure = 1 + (L.exposure - 1) * .2;  // 박마다 번쩍이는 노출은 아주 작게만 남긴다
  return L;
}

// ---------------------------------------------------------------------------
// 카메라: 장면마다 함수 하나
// ---------------------------------------------------------------------------
function headCam(st, t, back, up, side, ahead, lift = 0) {
  const h = head(st, t), q = along(st, Math.max(.05, h));
  const qa = along(st, Math.min(st.len, h + 1.5)), qb = along(st, Math.max(0, h - 1.5));
  const tx = qa.x - qb.x, ty = qa.y - qb.y, tl = Math.hypot(tx, ty) || 1, T = [tx / tl, ty / tl];
  const Nn = [-T[1], T[0]];
  return { pos: [q.x - T[0] * back + Nn[0] * side, q.y - T[1] * back + Nn[1] * side, up], tgt: [q.x + T[0] * ahead, q.y + T[1] * ahead, lift], hx: q.x, hy: q.y, T };
}
const CENTER_O = [(STROKES[0].box[0] + STROKES[0].box[2]) / 2, (STROKES[0].box[1] + STROKES[0].box[3]) / 2];
function camera(t) {
  let c;
  if (t < B(3)) { // 서곡: 아직 아무것도 쓰지 않은 종이를 번개가 비춘다. 번개마다 컷
    if (t < B(1, 2)) { const u = t / B(1, 2);
      const d = INTRO[0]; c = { pos: [d.x - 5.6 + u * 1.2, d.y - 3.4, .8], tgt: [d.x + .3, d.y + .2, .1], fov: 50, roll: -.06 }; }
    else if (t < B(2)) { const u = (t - B(1, 2)) / (B(2) - B(1, 2));
      const d = INTRO[1]; c = { pos: [d.x - 3.4 + u * .6, d.y - 2.8, 1.35 - u * .25], tgt: [d.x + .5, d.y + .5, .1], fov: 46, roll: .12 }; }
    else if (t < B(2, 2)) { const u = (t - B(2)) / (B(2, 2) - B(2));
      c = { pos: [Math.sin(u * .6) * 1.5, -1.2, 15.5 - u * 2.2], tgt: [0, 0, 0], fov: 52, roll: mix(.35, .05, u) }; }
    else { const u = ease((t - B(2, 2)) / (B(3) - B(2, 2))), d = DROPS[0], a = -2.2;
      // 앞 컷(위에서 내려다본 종이)에서 끊지 않고 내려간다. 방금 떨어진 세 방울이 화면에서 갑자기 사라지지 않게 한다
      const c0 = camera(B(2, 2) - 1e-4);
      c = { pos: V.lerp(c0.pos, [d.x + Math.cos(a) * 3.2, d.y + Math.sin(a) * 3.2, 1.15], u), tgt: V.lerp(c0.tgt, [d.x, d.y, .75], u), fov: mix(c0.fov, 38, u), roll: mix(c0.roll, 0, u) }; }
  } else if (t < B(4)) { // 첫 방울
    const u = (t - B(3)) / (B(4) - B(3)), d = DROPS[0];
    const a = mix(-2.2, -1.75, u);
    c = { pos: [d.x + Math.cos(a) * 3.2, d.y + Math.sin(a) * 3.2, mix(1.15, .9, u)], tgt: [d.x, d.y, mix(.75, .35, u)], fov: 38, roll: 0 };
  } else if (t < B(6)) { // O 자리에 떨어지는 여섯 방울: 끊지 않고 솟아 종이 전체를 본다. 첫 방울 자국이 화면에서 사라지지 않는다
    const c0 = camera(B(4) - 1e-4), w = ease(clamp((t - B(4)) / 1.1)), u = (t - B(4)) / (B(6) - B(4));
    const wide = { pos: [mix(-.6, -2.0, u), mix(-15.2, -14.4, u), mix(10.6, 9.6, u)], tgt: [mix(-1.2, -2.4, u), .6, 0], fov: 50 };
    c = { pos: V.lerp(c0.pos, wide.pos, w), tgt: V.lerp(c0.tgt, wide.tgt, w), fov: mix(c0.fov, wide.fov, w), roll: 0 };
  } else if (t < B(8, 2)) { // O를 탄다
    const h = headCam(STROKES[0], t, 1.1, .75, -2.1, .9, .0);
    const k = sstep(B(6), B(6) + .5, t);
    c = { pos: [h.pos[0], h.pos[1], mix(2.2, .75, k)], tgt: h.tgt, fov: 60, roll: -.12 };
  } else if (t < B(9)) { // 위로 솟아 O가 닫히는 것을 본다
    const u = ease(clamp((t - B(8, 2)) / (B(9) - B(8, 2))));
    const h = headCam(STROKES[0], t, 1.9, .62, .35, 1.6, .05);
    // 비스듬히 낮게 솟는다: O가 정면의 글자가 아니라 납작한 고리로 보이게
    c = { pos: V.lerp([h.pos[0], h.pos[1], .62], [CENTER_O[0] + 3.2, CENTER_O[1] - 6.4, 4.2], u), tgt: V.lerp(h.tgt, [CENTER_O[0] - .3, CENTER_O[1] + .6, 0], u), fov: mix(58, 50, u), roll: mix(-.22, -.38, u) };
  } else if (t < B(10)) { // p 세로획을 낮게 질주
    const h = headCam(STROKES[1], t, 1.2, .34, -.25, 2.4, 0);
    c = { pos: h.pos, tgt: h.tgt, fov: 66, roll: .12 };
  } else if (t < B(11)) { // p 둥근 획 주위를 돈다
    const st = STROKES[2], h = head(st, t), q = along(st, h);
    const cx = (st.box[0] + st.box[2]) / 2, cy = (st.box[1] + st.box[3]) / 2;
    const a = Math.atan2(q.y - cy, q.x - cx) - .55;  // 낮고 가깝게: 둥근 획 하나로만 보이고 p로 읽히지 않게
    c = { pos: [mix(cx, q.x, .45) + Math.cos(a) * 1.45, mix(cy, q.y, .45) + Math.sin(a) * 1.45, .48], tgt: [q.x * .85 + cx * .15, q.y * .85 + cy * .15, .05], fov: 60, roll: .08 };
  } else if (t < B(13)) { // u: 옆에서 따라간다
    const st = t < ST.u_stem[0] ? STROKES[3] : STROKES[4];
    const q = along(st, head(st, t));
    const u = (t - B(11)) / (B(13) - B(11));
    c = { pos: [q.x - 1.45 + u * .7, q.y - 1.75, mix(.5, .6, u)], tgt: [q.x + .2, q.y, .05], fov: 58, roll: mix(.12, -.1, u) };  // u 전체가 한 화면에 들지 않게 붙는다
    if (t > B(12, 2)) { const w = ease(clamp((t - B(12, 2)) / (B(13) - B(12, 2)))); c.pos = V.lerp(c.pos, [q.x + 1.7, q.y - 1.4, .38], w); c.roll = mix(c.roll, -.5, w); }
  } else if (t < B(18)) { // s를 길게 긋는 동안 해가 돌고 잔선이 쌓인다
    const st = STROKES[SI('s')], u = (t - B(13)) / (B(18) - B(13));
    const h = headCam(st, Math.max(t, st.t0 + .12), 1.5, mix(.95, .62, sstep(B(13), B(13) + .6, t)), .55, 1.5, .02);
    const w = ease(clamp((t - st.t1) / (B(18) - st.t1)));  // 다 쓴 뒤에는 낮게 옆으로 비켜 난다
    c = { pos: [h.pos[0] - h.T[1] * 1.3 * w, h.pos[1] + h.T[0] * 1.3 * w, h.pos[2] - .1 * w], tgt: h.tgt, fov: 60, roll: mix(-.14, .1, u) };
  } else if (t < B(19)) { // 덧칠을 걷어낸다: 글자 위쪽 빈 여백을 바로 위에서. 잔선이 걷히고 흰 종이와 붉은 선만 남는다
    const u = (t - B(18)) / (B(19) - B(18)), a = mix(1.25, 1.95, ease(u)), x = mix(-1.2, 1.2, u);
    c = { pos: [x - Math.cos(a) * .35, 6.55 - Math.sin(a) * .35, mix(3.3, 4.1, ease(u))], tgt: [x, 6.55, 0], fov: 50, roll: 0 };
  } else if (t < B(20)) { // 첫 5
    const st = t < ST.a_bowl[0] ? STROKES[SI('a_stem')] : STROKES[SI('a_bowl')];
    const h = headCam(st, t, 1.6, .55, .4, 1.8, .02);
    c = { pos: h.pos, tgt: h.tgt, fov: 60, roll: -.15 };
  } else if (t < STOP) { // 테두리를 향해 내달린다
    const st = STROKES[SI('b_bar')];
    const h = headCam(st, t, 2.3, .42, -.55, 2.0, .05);
    c = { pos: h.pos, tgt: [h.tgt[0], h.tgt[1], .05], fov: 62, roll: .08 };
  } else if (t < STOP_END) { // 멈춘 시간 안을 돌아본다
    const st = STROKES[SI('b_bar')], q = along(st, st.len);
    const u = ease((t - STOP) / (STOP_END - STOP));
    const a = mix(Math.PI + .45, Math.PI * .5 + .15, u);
    c = { pos: [q.x + .25 + Math.cos(a) * 2.3, q.y + Math.sin(a) * 2.3, mix(.42, .75, u)], tgt: [q.x + .15, q.y, .35], fov: 55, roll: mix(.08, 0, u) };
  } else if (t < B(22)) { // 둘째 5
    const st = t < ST.b_bowl[0] ? STROKES[SI('b_stem')] : STROKES[SI('b_bowl')];
    const h = headCam(st, t, 1.7, .6, -.45, 1.8, .02);
    c = { pos: h.pos, tgt: h.tgt, fov: 60, roll: .18 };
  } else if (t < B(23)) { // 첫 5 가로획과 젖은 O를 바로 위에서 쫓는다: 흰 화면을 검은 띠가 가로지른다
    const st = t < B(22, 1.6) ? STROKES[SI('a_bar')] : STROKES[0];
    const f = t < B(22, 1.6) ? Math.max(.08, head(st, t) / st.len) : mix(.25, .5, (t - B(22, 1.6)) / (B(23) - B(22, 1.6)));
    const q = along(st, f * st.len), qa = along(st, Math.min(st.len, f * st.len + .6));
    const T = V.norm([qa.x - q.x + 1e-4, qa.y - q.y, 0]);
    c = { pos: [q.x - T[0] * .32, q.y - T[1] * .32, 2.3], tgt: [q.x + T[0] * .05, q.y + T[1] * .05, 0], fov: 52, roll: 0 };
  } else if (t < B(24, 2)) { // 젖은 먹 표면에 눈을 대고: 금빛 반사 속을 스친다
    const st = t < B(23, 2) ? STROKES[SI('u_body')] : STROKES[SI('s')], t0 = t < B(23, 2) ? B(23) : B(23, 2), t1 = t < B(23, 2) ? B(23, 2) : B(24, 2);
    const u = (t - t0) / (t1 - t0), q = along(st, mix(.15, .85, u) * st.len), qa = along(st, mix(.15, .85, u) * st.len + .9);
    c = { pos: [q.x - (qa.x - q.x) * .3, q.y - (qa.y - q.y) * .3, .13], tgt: [qa.x, qa.y, .03], fov: 70, roll: -.28 };
  } else if (t < B(25)) { // 첫 5의 둥근 획을 낮게 따라간다
    const st = STROKES[SI('a_bowl')], u = (t - B(24, 2)) / (B(25) - B(24, 2));
    const q = along(st, mix(.05, .55, u) * st.len), qa = along(st, mix(.05, .55, u) * st.len + 1.5);
    c = { pos: [q.x - (qa.x - q.x) * .7, q.y - (qa.y - q.y) * .7, .34], tgt: [qa.x, qa.y, .02], fov: 64, roll: .22 };
  } else if (t < B(26)) { // 첫 5 둘레를 돈다
    const st = STROKES[SI('a_bowl')], u = ease((t - B(25)) / (B(26) - B(25)));
    const cx = (st.box[0] + st.box[2]) / 2, cy = (st.box[1] + st.box[3]) / 2, a = mix(-.4, 2.5, u);
    c = { pos: [cx + Math.cos(a) * 2.0, cy + Math.sin(a) * 2.0, mix(.6, 1.1, u)], tgt: [cx, cy, 0], fov: 64, roll: mix(.15, -.1, u) };
  } else if (t < B(27)) { // 둘째 5의 둥근 획 위에서 내려다보며 돈다
    const st = STROKES[SI('b_bowl')], u = (t - B(26)) / (B(27) - B(26));
    const q = along(st, mix(.15, .75, ease(u)) * st.len), a = mix(-.4, 2.6, ease(u));
    c = { pos: [q.x - Math.cos(a) * .4, q.y - Math.sin(a) * .4, mix(2.0, 2.8, u)], tgt: [q.x, q.y, 0], fov: 54, roll: 0 };
  } else if (t < B(27, 2)) { // 붉은 선 앞에서 멈췄던 획을 다시 달린다
    const st = STROKES[SI('b_bar')], u = (t - B(27)) / (B(27, 2) - B(27));
    const q = along(st, mix(.15, .9, u) * st.len), qa = along(st, Math.min(st.len, mix(.15, .9, u) * st.len + 1.4));
    c = { pos: [q.x - (qa.x - q.x) * .8, q.y - (qa.y - q.y) * .8 - .3, .3], tgt: [qa.x + .6, qa.y, .05], fov: 66, roll: -.15 };
  } else if (t < B(28)) { // 솟구쳐 한 장 전체로. 마지막 화음에 착지
    const c0 = camera(B(27, 2) - 1e-4), u = ease((t - B(27, 2)) / (B(28) - B(27, 2)));
    c = { pos: V.lerp(c0.pos, [-1.1, -7.6, 23.6], u), tgt: V.lerp(c0.tgt, [-.25, -.7, 0], u), fov: mix(66, 46, u), roll: mix(-.15, -.03, u) };
  } else { // 종장: 이름과 직인
    const u = (t - B(28)) / (DUR - B(28)), w = ease(u);
    c = { pos: [mix(-1.1, .25, w), mix(-7.6, -5.6, w), mix(23.6, 21.5, w)], tgt: [mix(-.25, .1, w), mix(-.7, -.4, w), 0], fov: 46, roll: mix(-.03, .01, w) };
  }
  // 타격에 맞춘 흔들림
  const sh = pulse(t, ['open', 'launch', 'gear', 'seal', 'seal_lost', 'remove', 'climax', 'reveal', 'final', 'stab', 'stop'], 11);
  const dz = Math.max(.3, c.pos[2]);
  const n1 = Math.sin(t * 91.7) * .5 + Math.sin(t * 57.3) * .5, n2 = Math.sin(t * 73.1 + 1) * .5 + Math.sin(t * 43.9) * .5;
  if (!(t >= STOP && t < STOP_END)) {
    c.pos = [c.pos[0] + n1 * sh * .05 * dz, c.pos[1] + n2 * sh * .05 * dz, c.pos[2]];
    c.roll += n1 * sh * .03;
  }
  return c;
}

// ---------------------------------------------------------------------------
// 물방울 (구): 떨어지는 방울, 왕관처럼 튀는 방울, 붓끝에서 튀는 먹, 멈춘 시간 속 먹
// ---------------------------------------------------------------------------
function spheres(t, cam) {
  const S = [];
  const G = 38;
  DROPS.forEach((d, i) => {
    const dt = d.t - t;
    if (dt > 0 && dt < .62) { const z = .5 * G * dt * dt + d.r * .55; S.push([d.x, d.y, z, d.r * .62]); } // 떨어지는 방울은 실제처럼 거의 둥글다
    const a = t - d.t;
    if (a >= 0 && a < .55) for (let k = 0; k < 11; k++) {
      const ang = k / 11 * Math.PI * 2 + hash(i * 13 + k) * .5, sp = 2.2 + 2.4 * hash(k + i * 7), vz = 3 + 3.5 * hash(k * 3 + i);
      const z = .05 + vz * a - .5 * G * a * a;
      if (z > 0) S.push([d.x + Math.cos(ang) * sp * a * (d.r + .4), d.y + Math.sin(ang) * sp * a * (d.r + .4), z, (.035 + .05 * hash(k + 31 * i)) * (1 - a)]);
    }
  });
  // 붓끝에서 튀는 먹
  for (const st of STROKES) {
    if (!st.spray || t < st.t0 || t > st.t1 + .6) continue;
    for (let k = 0; ; k++) {
      const ts = st.t0 + k * .085;
      if (ts > st.t1 || ts > t) break;
      const a = t - ts; if (a > .55) continue;
      const q = along(st, head(st, ts)), h = hash(k * 7.3 + st.len);
      const Nn = [-q.ty, q.tx], side = h < .5 ? -1 : 1;
      const vx = q.tx * (1.5 + 2 * hash(k + 3)) + Nn[0] * side * (1 + 1.5 * hash(k + 5)), vy = q.ty * (1.5 + 2 * hash(k + 3)) + Nn[1] * side * (1 + 1.5 * hash(k + 5));
      const vz = 2 + 3 * hash(k + 11), z = .12 + vz * a - .5 * G * a * a;
      if (z > 0) S.push([q.x + Nn[0] * side * q.w + vx * a, q.y + Nn[1] * side * q.w + vy * a, z, .03 + .045 * hash(k + 17)]);
    }
  }
  // 칸 앞에서 멈춘 먹 (20마디 셋째 박부터 21마디까지 시간이 멈춘다)
  if (t >= STOP - .08 && t < STOP_END + .2) {
    // 멈춘 순간의 먹 구름: 붓끝 뒤에서 위로 흩어지고, 어느 것도 붉은 선을 넘지 않는다
    const st = STROKES[SI('b_bar')], q = along(st, st.len);
    const a = ease(clamp((t - (STOP - .08)) / .1));
    for (let k = 0; k < 26; k++) {
      const h1 = hash(k + 200), h2 = hash(k + 300), h3 = hash(k + 400);
      const r = .025 + .085 * Math.pow(hash(k + 600), 2);
      const tx = Math.min(q.x - 1.6 * h1 * h1 + .1, BORDER - .06 - r), ty = q.y + (h2 - .5) * 1.5 * (.4 + h1), tz = .1 + 1.6 * Math.pow(h3, 1.4) * (.5 + h1);
      S.push([mix(q.x - .2, tx, a), mix(q.y, ty, a), mix(.1, tz, a), r * (.3 + .7 * a)]);
    }
  }
  if (S.length > 48) { S.sort((p, q) => V.dot(V.sub(p, cam.pos), V.sub(p, cam.pos)) - V.dot(V.sub(q, cam.pos), V.sub(q, cam.pos))); S.length = 48; }
  return S;
}

// ---------------------------------------------------------------------------
// WebGL
// ---------------------------------------------------------------------------
const cv = document.getElementById('gl');
const W = 1920, H = 1080;
cv.width = W; cv.height = H;
const gl = cv.getContext('webgl2', { antialias: false, preserveDrawingBuffer: true, alpha: false });
if (!gl) throw Error('WebGL2 not available');
gl.getExtension('EXT_color_buffer_float');
gl.getExtension('EXT_color_buffer_half_float');

const VS = `#version 300 es
in vec2 a; out vec2 vUv; void main(){ vUv = a*.5+.5; gl_Position = vec4(a,0,1); }`;

const COMMON = `
float h11(float p){ p = fract(p*.1031); p *= p+33.33; p *= p+p; return fract(p); }
float h21(vec2 p){ vec3 p3 = fract(vec3(p.xyx)*.1031); p3 += dot(p3, p3.yzx+33.33); return fract((p3.x+p3.y)*p3.z); }
vec2 h22(vec2 p){ vec3 p3 = fract(vec3(p.xyx)*vec3(.1031,.1030,.0973)); p3 += dot(p3, p3.yzx+33.33); return fract((p3.xx+p3.yz)*p3.zy); }
float vn(vec2 p){ vec2 i = floor(p), f = fract(p); vec2 u = f*f*(3.-2.*f);
  return mix(mix(h21(i), h21(i+vec2(1,0)), u.x), mix(h21(i+vec2(0,1)), h21(i+vec2(1,1)), u.x), u.y); }
float vn1(float x){ float i = floor(x), f = fract(x); return mix(h11(i), h11(i+1.), f*f*(3.-2.*f)); }
float fbm(vec2 p){ float s = 0., a = .5; for(int i=0;i<5;i++){ s += a*vn(p); p = mat2(1.6,1.2,-1.2,1.6)*p; a *= .5; } return s; }
`;

const WORLD = `#version 300 es
precision highp float; precision highp int; precision highp sampler2D;
in vec2 vUv; out vec4 o;
uniform vec2 uRes; uniform float uTime; uniform vec2 uJit;
uniform vec3 uCamPos, uCamF, uCamR, uCamU; uniform float uTanHalf;
uniform sampler2D uStroke;
uniform vec4 uSInfo[12]; uniform vec4 uSTime[12]; uniform vec4 uSBox[12]; uniform int uNS;
uniform float uWetOv; uniform float uWetMin;
uniform vec4 uSph[48]; uniform int uNSph;
uniform vec4 uSplat[20]; uniform int uNSplat;
uniform vec4 uSeal[8]; uniform vec4 uSealS[8]; uniform vec4 uBrand; uniform float uBrandT; uniform sampler2D uSealTex;
uniform vec4 uStone; uniform float uStoneOn;
uniform vec4 uHair;
uniform vec3 uSunDir, uSunCol, uSky, uAmb; uniform float uLattice;
uniform vec4 uSpot; uniform vec4 uRip[6];
uniform vec4 uSheet; // halfW, halfH, border x, border y
uniform float uExposure; uniform vec3 uFlash;
${COMMON}

vec3 VERM = vec3(.78,.12,.05);

float fibers(vec2 p, float px, vec2 wp){
  float f = 0.;
  for(int k=0;k<3;k++){
    float a = float(k)*2.09+.4; mat2 R = mat2(cos(a),-sin(a),sin(a),cos(a));
    vec2 q = R*(p+wp);
    f += .8*smoothstep(.72,.93, vn(vec2(q.x*.45, q.y*8.)+float(k)*17.3)) * (1.-smoothstep(.02,.08,px));
    f += .5*smoothstep(.74,.94, vn(vec2(q.x*2.2, q.y*42.)+float(k)*7.1)) * (1.-smoothstep(.004,.014,px));
    f += .4*smoothstep(.76,.95, vn(vec2(q.x*11., q.y*230.)+float(k)*3.7)) * (1.-smoothstep(.0008,.003,px));
  }
  return f;
}

// 창살 그림자: 해 방향으로 투영한 창 무늬
float lattice(vec2 p){
  vec2 sh = uSunDir.xy/max(uSunDir.z,.15)*5.5;
  vec2 q = p + sh;
  float rect = smoothstep(-.3,.3, 12.5-abs(q.x)) * smoothstep(-.3,.3, 7.5-abs(q.y));
  vec2 g = abs(fract(q/vec2(1.9,3.4))-.5)*vec2(1.9,3.4);
  float bars = 1.-smoothstep(.05,.32, min(g.x, g.y));
  float big = 1.-smoothstep(.12,.3, abs(fract(q.x/8.4)-.5)*8.4);
  return rect*(1.-max(bars*.9, big));
}

struct Ink { float c; float wet; vec2 g; float bead; };

void strokeInk(vec2 p, float px, inout Ink ink){
  for(int i=0;i<12;i++){
    if(i>=uNS) break;
    vec4 bx = uSBox[i];
    if(p.x<bx.x||p.y<bx.y||p.x>bx.z||p.y>bx.w) continue;
    vec4 inf = uSInfo[i]; // npts, len, head, dry
    if(inf.z<=0.) continue;
    int n = int(inf.x);
    float bestM = 1e9, bd = 0., bs = 0., bw = 1., bside = 1.; vec2 bT = vec2(1,0);
    vec4 a = texelFetch(uStroke, ivec2(0,i), 0);
    for(int j=1;j<160;j++){
      if(j>=n) break;
      if(a.w>inf.z) break;
      vec4 b = texelFetch(uStroke, ivec2(j,i), 0);
      vec4 bb = b;
      if(b.w>inf.z){ float u = (inf.z-a.w)/max(1e-5,b.w-a.w); bb = mix(a,b,u); }
      vec2 pa = p-a.xy, ba = bb.xy-a.xy;
      float hh = clamp(dot(pa,ba)/max(1e-8,dot(ba,ba)),0.,1.);
      float d = length(pa-ba*hh);
      float w = mix(a.z,bb.z,hh);
      float m = d/w;
      if(m<bestM){ bestM = m; bd = d; bw = w; bs = mix(a.w,bb.w,hh); bside = sign(ba.x*pa.y-ba.y*pa.x); bT = normalize(ba+1e-6); }
      a = b;
    }
    if(bestM>1.6) continue;
    vec4 tm = uSTime[i];
    float seed = tm.w;
    // 가장자리: 한지 섬유를 따라 번진다
    float edge = (vn(p*9.+seed)-.5)*.16 + (vn(p*40.+seed)-.5)*.08*(1.-smoothstep(.003,.02,px));
    float r = bestM + edge;
    float v = clamp(bside*bestM,-1.,1.);
    // 붓털: 가로 방향 무늬, 획 방향으로는 천천히 변한다
    float f27 = 1.-smoothstep(.2,.45, px*27./max(bw,.05)), f70 = 1.-smoothstep(.2,.45, px*70./max(bw,.05));
    float br = .55*vn1(v*9.+seed) + .3*mix(.5, vn1(v*27.+seed*3.+bs*.15), f27) + .15*mix(.5, vn1(v*70.+bs*.4), f70);
    float prog = bs/max(1e-3,inf.y);
    float load = 1. - inf.w*(.25+.95*smoothstep(.3,1.,prog));
    load -= r*r*.5*inf.w;
    load += smoothstep(1.2,.0,inf.z-bs)*.35; // 붓끝에는 먹이 고인다
    float cov = smoothstep(load+.07, load-.07, br) * smoothstep(1.0,.86,r);
    // 붓을 처음 댄 자리
    cov = max(cov, smoothstep(.95,.8,r)*smoothstep(.9,.2,bs/max(.2,bw*1.6)));
    if(cov>ink.c){
      float k = tm.z;
      float td = tm.x + (tm.y-tm.x)*pow(clamp(bs/max(1e-4,inf.y),0.,1.), 1./k);
      float wet = clamp(1.-(uTime-td)/9., 0., 1.);
      wet = max(wet, uWetMin);
      if(uWetOv>=0.) wet = uWetOv;
      vec2 perp = vec2(-bT.y,bT.x)*bside;
      float rr = clamp(bestM,0.,.98);
      float slope = rr/sqrt(1.-rr*rr+.04);
      float dbr = (vn1((v+.02)*27.+seed*3.+bs*.15)-vn1((v-.02)*27.+seed*3.+bs*.15))*8.;
      ink.c = cov; ink.wet = wet;
      ink.g = perp*slope*.18*smoothstep(.55,.95,rr) + perp*dbr*.03*bside;
      ink.bead = 1.-rr*rr;
    }
  }
}

void splatInk(vec2 p, float px, inout Ink ink){
  for(int i=0;i<20;i++){
    if(i>=uNSplat) break;
    vec4 s = uSplat[i];
    float age = uTime - s.w;
    if(age<0.) continue;
    vec2 d = p - s.xy;
    float R = s.z*(.55+.45*smoothstep(0.,.09,age));
    float ang = atan(d.y,d.x);
    float rr = length(d)/(R*(1.+.13*(vn1(ang*2.4+float(i)*7.)-.5)+.06*(vn1(ang*9.+float(i))-.5)));
    float cov = smoothstep(1.,.9,rr+(vn(p*30.)-.5)*.1);
    vec2 g = normalize(d+1e-5)*clamp(rr,0.,.97)/sqrt(1.-min(rr,.97)*min(rr,.97)+.05)*.5;
    // 위성 방울
    for(int k=0;k<7;k++){
      float a2 = h11(float(k)+float(i)*13.)*6.283;
      float dist = R*(1.25+1.1*h11(float(k)*3.1+float(i)));
      vec2 c = s.xy + vec2(cos(a2),sin(a2))*dist*smoothstep(0.,.12,age);
      float rk = R*(.06+.12*h11(float(k)*5.7+float(i)));
      float dk = length(p-c)/rk;
      if(dk<1.){ float ck = smoothstep(1.,.85,dk); if(ck>cov){ cov = ck; g = normalize(p-c+1e-5)*dk*.5; rr = dk; } }
    }
    if(cov>ink.c){
      ink.c = cov; ink.g = g; ink.bead = 1.-clamp(rr*rr,0.,1.);
      ink.wet = uWetOv>=0. ? uWetOv : max(uWetMin, clamp(1.-age/9.,0.,1.));
    }
  }
}

vec4 sealPrint(vec2 p){ // rgb 색, a 덮임. AI 로스팅 직인 하나
  float age = uTime - uBrandT;
  if(age<0.) return vec4(0);
  float sc = 1.+.3*exp(-age*38.);
  float rot = uBrand.w;
  vec2 q = mat2(cos(rot),sin(rot),-sin(rot),cos(rot))*(p-uBrand.xy)/(uBrand.z*sc);
  float bxd = max(abs(q.x),abs(q.y));
  if(bxd>.56) return vec4(0);
  float inside = smoothstep(.5,.485,bxd + (vn(q*30.)-.5)*.03);
  float txt = texture(uSealTex, vec2(q.x+.5, .5-q.y)).r;
  float carve = smoothstep(.35,.65, txt + (vn(q*40.)-.5)*.35);
  float frame = 1.-smoothstep(.016,.034,abs(bxd-.44)+(vn(q*25.)-.5)*.01);
  carve = max(carve, frame);
  float paste = smoothstep(.02,.32, vn(q*55.)*.6+vn(q*9.+3.)*.6);
  float c = inside*(1.-carve)*paste*smoothstep(-.01,.03,age);
  return vec4(VERM*(.9+.2*vn(q*12.)), c);
}

float hairLines(vec2 p, float px){
  if(uHair.z<=0.) return 0.;
  vec2 wind = vec2(1.,.35)*uHair.y*uHair.y*9.;
  vec2 pp = p - wind*(.4+.6*vn(p*.3));
  float psi = pp.y*1.7 + 4.2*fbm(pp*.07+vec2(3.1,1.7)) + .9*sin(pp.x*.19+pp.y*.11) + 1.8*(fbm(pp*.32+vec2(7.,2.))-.5);
  float idx = floor(psi*5.);
  float fr = fract(psi*5.);
  float dw = min(fr,1.-fr)/5./ (1.7) ;  // 세계 단위의 근사 거리
  float lw = .006 + .005*h11(idx);
  float line = mix(1.-smoothstep(lw, lw+px*1.2, dw), .1, smoothstep(.02,.05,px));
  // 줄마다 다른 시각에 왼쪽에서 오른쪽으로 자란다
  float st = h11(idx*1.7)*.55;
  float front = -uSheet.x + (uHair.x - st)*uSheet.x*2.*2.4;
  line *= smoothstep(front, front-.6, pp.x);
  // 걷어낼 때: 조각나며 사라진다
  float frag = h21(vec2(idx, floor(pp.x*1.3)));
  line *= 1.-smoothstep(frag-.05, frag+.05, uHair.y*1.25);
  return line*uHair.z*(.55+.45*h11(idx*3.3));
}

float sphereShadow(vec3 P, vec3 L){
  float s = 1.;
  for(int i=0;i<48;i++){
    if(i>=uNSph) break;
    vec4 S = uSph[i];
    vec3 cp = S.xyz-P;
    float tt = dot(cp,L);
    if(tt<0.) continue;
    float d = length(cp-L*tt);
    float pen = S.w*.4 + tt*.06;
    s *= mix(1., smoothstep(S.w*.5-pen, S.w+pen, d), .85);
  }
  return s;
}
float stoneShadow(vec3 P, vec3 L){
  if(uStoneOn<.5) return 1.;
  vec3 Q = P + L*(uStone.z/max(L.z,.1));
  vec2 q = Q.xy-uStone.xy; float c = cos(-uStone.w), s = sin(-uStone.w);
  q = mat2(c,s,-s,c)*q;
  float hs = .5*${SEAL_SIZE.toFixed(3)}*1.02;
  float d = max(abs(q.x),abs(q.y))-hs;
  float pen = .05+uStone.z*.12;
  return mix(1., smoothstep(-pen,pen,d), .8);
}

vec3 shade(vec3 P, vec3 N, vec3 Vd, vec3 alb, float gloss, float specAmt, float shadow, float lat){
  vec3 L = normalize(uSunDir);
  float ndl = max(dot(N,L),0.);
  vec3 col = alb*(uSunCol*ndl*shadow*lat + uAmb*(.55+.45*N.z));
  // 핀 조명
  if(uSpot.w>0.){
    vec3 sp = vec3(uSpot.xy, 7.5);
    vec3 Ls = normalize(sp-P);
    float at = smoothstep(uSpot.z, uSpot.z*.25, length(P.xy-uSpot.xy));
    float shs = sphereShadow(P, Ls);
    vec3 sc = vec3(1.,.93,.85)*uSpot.w*at;
    col += alb*sc*max(dot(N,Ls),0.)*shs;
    vec3 Hs = normalize(Ls+Vd);
    col += specAmt*sc*pow(max(dot(N,Hs),0.),gloss)*(gloss+8.)/40.*shs;
  }
  vec3 Hh = normalize(L+Vd);
  float sp = pow(max(dot(N,Hh),0.), gloss)*(gloss+8.)/40.;
  vec3 R = reflect(-Vd,N);
  vec3 env = mix(uAmb*.1, uSky*.16, smoothstep(-.1,.9,R.z));
  env += uSunCol*pow(max(dot(R,L),0.), 900.)*10.;
  env += uSunCol*pow(max(dot(R,L),0.), 26.)*.55 + uSky*pow(max(R.z,0.),6.)*.35;
  float fres = .04+.96*pow(1.-max(dot(N,Vd),0.),5.);
  col += specAmt*(uSunCol*sp*shadow*lat + env*fres);
  return col;
}

void main(){
  vec2 uv = ((gl_FragCoord.xy+uJit)*2.-uRes)/uRes.y;
  vec3 rd = normalize(uCamF + uv.x*uTanHalf*uCamR + uv.y*uTanHalf*uCamU);
  vec3 ro = uCamPos;
  float tHit = 1e9; int kind = 0; int idx = -1;
  if(rd.z<-1e-4){ tHit = -ro.z/rd.z; kind = 1; }
  for(int i=0;i<48;i++){
    if(i>=uNSph) break;
    vec4 S = uSph[i];
    vec3 oc = ro-S.xyz; float b = dot(oc,rd), c = dot(oc,oc)-S.w*S.w, h = b*b-c;
    if(h>0.){ float t = -b-sqrt(h); if(t>0. && t<tHit){ tHit = t; kind = 2; idx = i; } }
  }
  vec3 boxN = vec3(0); float boxBottom = 0.;
  if(uStoneOn>.5){
    float c = cos(-uStone.w), s = sin(-uStone.w);
    mat2 Rm = mat2(c,s,-s,c);
    vec3 lo = ro - vec3(uStone.xy, uStone.z+.5);
    lo.xy = Rm*lo.xy; vec3 ld = rd; ld.xy = Rm*ld.xy;
    vec3 hb = vec3(.5*${SEAL_SIZE.toFixed(3)}, .5*${SEAL_SIZE.toFixed(3)}, .5);
    vec3 m = 1./ld, nn = m*lo, k = abs(m)*hb;
    vec3 t1 = -nn-k, t2 = -nn+k;
    float tN = max(max(t1.x,t1.y),t1.z), tF = min(min(t2.x,t2.y),t2.z);
    if(tN<tF && tF>0. && tN<tHit){
      tHit = tN; kind = 3;
      vec3 nl = -sign(ld)*step(t1.yzx,t1.xyz)*step(t1.zxy,t1.xyz);
      mat2 Ri = mat2(c,-s,s,c); boxN = vec3(Ri*nl.xy, nl.z);
      boxBottom = step(.5,-nl.z);
    }
  }
  vec3 col;
  vec3 Vd = -rd;
  float px = tHit*2.*uTanHalf/uRes.y/max(abs(rd.z),.06);
  if(kind==1){
    vec3 P = ro+rd*tHit; vec2 p = P.xy;
    bool onSheet = abs(p.x)<uSheet.x && abs(p.y)<uSheet.y;
    float deckle = (vn(p*3.)-.5)*.12;
    float sheetM = smoothstep(0.,.06, min(uSheet.x-abs(p.x), uSheet.y-abs(p.y))+deckle);
    // 한지
    vec2 wp = vec2(vn(p*.45), vn(p*.45+9.))*1.6;
    float fib = fibers(p, px, wp);
    float mott = fbm(p*.3);
    vec3 paper = vec3(.86,.80,.69)*(.9+.14*mott) + vec3(.035,.03,.02)*(fib-.4) - vec3(.03,.035,.04)*smoothstep(.55,.8,fbm(p*1.7+4.));
    float e = .02;
    float fx = fibers(p+vec2(e,0), px, wp)-fib, fy = fibers(p+vec2(0,e), px, wp)-fib;
    vec2 shock = vec2(0);
    for(int i=0;i<8;i++){
      if(uSealS[i].x<.5) continue;
      float a = uTime-uSealS[i].w; if(a<0.||a>.6) continue;
      vec2 d = p-uSeal[i].xy; float r = length(d);
      shock += normalize(d+1e-4)*sin((r-a*7.)*6.)*exp(-abs(r-a*7.)*2.5)*exp(-a*5.)*.9;
    }
    { float a = uTime-uBrandT; if(a>=0. && a<.8){ vec2 d = p-uBrand.xy; float r = length(d);
      shock += normalize(d+1e-4)*sin((r-a*8.)*5.)*exp(-abs(r-a*8.)*2.)*exp(-a*4.)*1.2; } }
    vec3 N = normalize(vec3(-fx*.12+shock.x, -fy*.12+shock.y, 1.));
    float lat = mix(1., lattice(p), uLattice);
    float shadow = sphereShadow(P, normalize(uSunDir))*stoneShadow(P, normalize(uSunDir));
    // 붉은 테두리 (안쪽 가는 선, 바깥 굵은 선)
    vec2 ap = abs(p);
    float dIn = max(ap.x-uSheet.z, ap.y-uSheet.w);
    float bIn = 1.-smoothstep(.028,.028+px*1.5, abs(dIn));
    float bOut = 1.-smoothstep(.11,.11+px*1.5, abs(dIn-.3));
    float bordM = max(bIn,bOut)*smoothstep(.2,.55, vn(p*14.)*.5+.5);
    paper = mix(paper, VERM*1.05, bordM*.92);
    // 잔털 같은 선(4장)
    float hl = hairLines(p, px)*smoothstep(.05,-.05,dIn);
    paper = mix(paper, vec3(.05,.045,.045), hl*.9);
    // 도장
    vec4 sp = sealPrint(p);
    paper = mix(paper, sp.rgb, sp.a);
    // 먹
    Ink ink = Ink(0.,0.,vec2(0),0.);
    strokeInk(p, px, ink);
    splatInk(p, px, ink);
    float ic = ink.c;
    // 젖은 먹 위의 물결 (절정)
    vec2 rip = vec2(0);
    for(int i=0;i<6;i++){
      vec4 R = uRip[i]; float a = uTime-R.z; if(a<0.||R.w<=0.) continue;
      float d = length(p-R.xy); float ph = d*9.-a*16.;
      rip += normalize(p-R.xy+1e-4)*cos(ph)*exp(-a*1.6)*exp(-abs(d-a*1.8)*1.5)*R.w;
    }
    vec3 Ni = normalize(vec3(-(ink.g+rip*ink.wet)*.9, 1.));
    float wet = ink.wet;
    vec3 inkAlb = mix(vec3(.03,.028,.03), vec3(.008,.008,.01), wet);
    vec3 alb = mix(paper, inkAlb, ic);
    vec3 Nm = normalize(mix(N, Ni, ic));
    float gloss = mix(14., mix(50., 600., wet), ic);
    float specA = mix(.02, mix(.04, .75, wet), ic);
    col = shade(P, Nm, Vd, alb, gloss, specA, shadow, lat);
    if(!onSheet || sheetM<1.){
      // 옻칠한 검은 상
      vec3 tN = normalize(vec3((vn(p*.8)-.5)*.04,(vn(p*.8+5.)-.5)*.04,1.));
      vec3 tab = shade(P, tN, Vd, vec3(.01,.008,.007), 300., .05, shadow, lat);
      col = mix(tab, col, sheetM);
    }
  } else if(kind==2){
    vec4 S = uSph[idx];
    vec3 P = ro+rd*tHit; vec3 N = normalize(P-S.xyz);
    col = shade(P, N, Vd, vec3(.014,.012,.013), 140., .05, 1., mix(1., lattice(P.xy), uLattice));
  } else if(kind==3){
    vec3 P = ro+rd*tHit;
    float vein = fbm(P.xy*3.+P.z*2.);
    vec3 jade = mix(vec3(.10,.26,.19), vec3(.35,.55,.42), vein);
    vec3 alb = boxBottom>.5 ? VERM : jade;
    col = shade(P, boxN, Vd, alb, 160., .45, 1., 1.);
  } else {
    col = mix(vec3(.006,.006,.008), uSky*.08, smoothstep(-.1,.4,rd.z));
  }
  col = col*uExposure + uFlash;
  o = vec4(col, 1.);
}`;

const COMP = `#version 300 es
precision highp float;
in vec2 vUv; out vec4 o;
uniform sampler2D uA, uB; uniform vec4 uSl; uniform vec3 uSlCol; uniform vec2 uRes; uniform float uSeed;
${COMMON}
void main(){
  vec2 uv = vUv;
  vec3 A = texture(uA, uv).rgb;
  if(uSl.x<=0.){ o = vec4(A,1.); return; }
  float ang = uSl.w; vec2 d = vec2(cos(ang), sin(ang)), n = vec2(-d.y, d.x);
  vec2 asp = vec2(uRes.x/uRes.y, 1.);
  vec2 q = (uv-.5)*asp;
  float along = dot(q,d), s = dot(q,n) + .04*sin(along*2.3+uSeed);
  float g = uSl.z;     // 벌어진 정도
  float drawn = uSl.y; // 그어진 정도
  vec3 col;
  float sA = s - g*.5, sB = s + g*.5;
  if(s>0. && sA>0.) col = texture(uA, uv - n*g*.5/asp + d*g*.15/asp).rgb;
  else if(s<0. && sB<0.) col = texture(uA, uv + n*g*.5/asp - d*g*.15/asp).rgb;
  else col = texture(uB, uv).rgb;
  // 베는 획 자체: 붓 자국처럼 마른 가장자리
  float L = 1.1*asp.x;
  float headx = mix(-L, L, drawn);
  float u = clamp((along+L)/(2.*L),0.,1.);
  float w = (.012 + .03*sin(3.1416*u)) * (1.-smoothstep(.0,.9,g*2.2));
  float br = vn1(s/max(w,1e-4)*6.+uSeed) ;
  float m = (1.-smoothstep(w*.7, w, abs(s)))*step(along, headx)*smoothstep(.35, .55, br+.35-u*.25);
  col = mix(col, uSlCol, m);
  // 갈라진 면의 가장자리
  float edge = (1.-smoothstep(0., .004, abs(abs(s)-g*.5)))*step(.001,g);
  col += uSlCol*edge*.6;
  o = vec4(col,1.);
}`;

const BRIGHT = `#version 300 es
precision highp float; in vec2 vUv; out vec4 o; uniform sampler2D uT;
void main(){ vec3 c = texture(uT, vUv).rgb; float l = max(max(c.r,c.g),c.b); o = vec4(c*smoothstep(1.4,3.5,l),1.); }`;
const BLUR = `#version 300 es
precision highp float; in vec2 vUv; out vec4 o; uniform sampler2D uT; uniform vec2 uDir;
void main(){ vec3 s = vec3(0); float w[5] = float[5](.227,.194,.121,.054,.016);
  s += texture(uT,vUv).rgb*w[0];
  for(int i=1;i<5;i++){ s += texture(uT,vUv+uDir*float(i)).rgb*w[i]; s += texture(uT,vUv-uDir*float(i)).rgb*w[i]; }
  o = vec4(s,1.); }`;
const FINAL = `#version 300 es
precision highp float; in vec2 vUv; out vec4 o;
uniform sampler2D uT, uB1, uB2; uniform float uCA, uTime, uFade, uGrain;
${COMMON}
vec3 aces(vec3 x){ return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.); }
void main(){
  vec2 uv = vUv, c = uv-.5;
  float ca = uCA*.0025 + .0004;
  vec3 col;
  col.r = texture(uT, uv - c*ca).r; col.g = texture(uT, uv).g; col.b = texture(uT, uv + c*ca).b;
  col += texture(uB1, uv).rgb*.55 + texture(uB2, uv).rgb*.7;
  col = aces(col*1.05);
  col = pow(col, vec3(1./2.2));
  float vig = 1.-dot(c,c)*.75;
  col *= vig;
  col += (h21(uv*vec2(1920,1080)+fract(uTime*7.)*100.)-.5)*uGrain;
  o = vec4(col*uFade,1.);
}`;

function compile(fs) {
  const p = gl.createProgram();
  for (const [type, src] of [[gl.VERTEX_SHADER, VS], [gl.FRAGMENT_SHADER, fs]]) {
    const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(s) + '\n' + src.split('\n').map((l, i) => (i + 1) + ': ' + l).join('\n').slice(0, 30000));
    gl.attachShader(p, s);
  }
  gl.bindAttribLocation(p, 0, 'a'); gl.linkProgram(p);
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(p));
  const U = {}; const n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS);
  for (let i = 0; i < n; i++) { const info = gl.getActiveUniform(p, i); U[info.name.replace('[0]', '')] = gl.getUniformLocation(p, info.name); }
  return { p, U };
}
const COPY = `#version 300 es
precision highp float; in vec2 vUv; out vec4 o; uniform sampler2D uT; uniform float uW;
void main(){ o = vec4(texture(uT, vUv).rgb*uW, 1.); }`;
const P_COPY = compile(COPY);
const P_WORLD = compile(WORLD), P_COMP = compile(COMP), P_BRIGHT = compile(BRIGHT), P_BLUR = compile(BLUR), P_FINAL = compile(FINAL);
const vb = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, vb);
gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);

function target(w, h) {
  const tex = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, tex);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, w, h, 0, gl.RGBA, gl.HALF_FLOAT, null);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  const fb = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
  gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
  return { tex, fb, w, h };
}
let RS = 1; // 세계 렌더 배율
let TA, TB, TC, TACC, BL = [];
function makeTargets() {
  const w = Math.round(W * RS), h = Math.round(H * RS);
  TA = target(w, h); TB = target(w, h); TC = target(w, h); TACC = target(w, h);
  BL = [target(W / 4, H / 4), target(W / 4, H / 4), target(W / 8, H / 8), target(W / 8, H / 8)];
}
makeTargets();

// 획 좌표 텍스처
const strokeTex = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, strokeTex);
const sdata = new Float32Array(MAXP * 12 * 4);
STROKES.forEach((st, i) => st.P.forEach((p, k) => sdata.set(p, (i * MAXP + k) * 4)));
gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA32F, MAXP, 12, 0, gl.RGBA, gl.FLOAT, sdata);
gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);

// 직인 글자: 흰 부분이 새겨져 종이색으로 남는다
const sealTex = (() => {
  const S = 512, c = document.createElement('canvas'); c.width = c.height = S;
  const x = c.getContext('2d');
  x.fillStyle = '#000'; x.fillRect(0, 0, S, S); x.fillStyle = '#fff'; x.textAlign = 'center'; x.textBaseline = 'alphabetic';
  const fit = (str, cy, boxW, boxH) => {
    x.font = `800 200px "Apple SD Gothic Neo", "AppleSDGothicNeo-Heavy", sans-serif`;
    const m = x.measureText(str), w = m.width, h = m.actualBoundingBoxAscent + m.actualBoundingBoxDescent;
    x.save(); x.translate(S / 2, cy); x.scale(boxW / w, boxH / h);
    x.fillText(str, 0, (m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2); x.restore();
  };
  fit('AI', S * .31, S * .5, S * .3);
  fit('로스팅', S * .69, S * .76, S * .29);
  const tex = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, tex);
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c);
  gl.generateMipmap(gl.TEXTURE_2D);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  return tex;
})();

function draw(prog, fb, w, h) { gl.useProgram(prog.p); gl.bindFramebuffer(gl.FRAMEBUFFER, fb ? fb.fb : null); gl.viewport(0, 0, w, h); return prog.U; }
function bindTex(U, name, unit, tex) { gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, tex); gl.uniform1i(U[name], unit); }

function worldState(t, override) {
  const info = [], time = [], box = [];
  STROKES.forEach((st, i) => {
    const h = override ? st.len : head(st, t);
    info.push(st.P.length, st.len, h, override ? Math.min(st.dry, .35) : st.dry);
    time.push(st.t0, st.t1, st.k, i * 17.31 + 3);
    box.push(...st.box);
  });
  const splats = [];
  DROPS.forEach((d, i) => { if (override ? i === 0 : t >= d.t) splats.push(d.x, d.y, d.r, override ? -10 : d.t); });
  while (splats.length < 80) splats.push(0, 0, 0, 1e9);
  const seal = [], sealS = [];
  while (seal.length < 32) { seal.push(0, 0, 0, 0); sealS.push(0, 0, 0, 0); }
  const brand = [BRAND.x, BRAND.y, SEAL_SIZE, BRAND.rot], brandT = override ? 1e9 : BRAND.t;
  // 도장 돌: 박자마다 내려찍고 들린다
  let stone = [0, 0, 5, 0], stoneOn = 0;
  if (!override && t > B(13) - .2 && t < B(15) + .2) {
    for (const s of SEALS) {
      const a = t - s.t;
      if (a > -.16 && a < .26) {
        const z = a < 0 ? 3.2 * Math.pow(-a / .16, 1.6) : a < .07 ? 0 : 2.6 * Math.pow((a - .07) / .19, 1.4);
        stone = [s.x, s.y, z, s.rot]; stoneOn = 0;
      }
    }
  }
  // 4장 잔선
  let hair = [0, 0, 0, 0];
  if (!override && t > B(15) - .1 && t < B(19)) {
    hair = [clamp((t - B(15)) / (B(17, 3) - B(15))), clamp((t - B(18)) / (B(18, 3.2) - B(18))), 1, 0];
  }
  return { info, time, box, splats, nSplat: splats.filter((_, k) => k % 4 === 2 && splats[k] > 0).length, seal, sealS, brand, brandT, stone, stoneOn, hair };
}

function ripples(t) {
  const R = [];
  if (t > B(21) && t < B(28) + .5) {
    for (const h of C.hits) {
      if (h.t > B(21) - .01 && h.t <= t && t - h.t < 2.5) {
        const c = camera(h.t), f = V.norm(V.sub(c.tgt, c.pos));
        const k = -c.pos[2] / Math.min(-.05, f[2]);
        R.push([c.pos[0] + f[0] * k, c.pos[1] + f[1] * k, h.t, .9]);
      }
    }
    for (const be of [0.75, 1.5, 2.75, 3.5]) for (const b of [21, 22, 23, 24]) {
      const ht = B(b, be); if (ht <= t && t - ht < 1.6) { const c = camera(ht), f = V.norm(V.sub(c.tgt, c.pos)); const k = -c.pos[2] / Math.min(-.05, f[2]); R.push([c.pos[0] + f[0] * k * .7, c.pos[1] + f[1] * k * .7, ht, .5]); }
    }
  }
  for (const s of SEALS) if (s.t <= t && t - s.t < 1.4) R.push([s.x, s.y, s.t, s.lost ? .4 : .9]);
  for (const d of INTRO) if (d.t <= t && t - d.t < 1.4) R.push([d.x, d.y, d.t, .7]);
  R.sort((a, b) => b[2] - a[2]);
  const out = []; for (let i = 0; i < 6; i++) out.push(...(R[i] || [0, 0, 0, 0]));
  return out;
}

function renderWorld(t, cam, fbo, override) {
  const U = draw(P_WORLD, fbo, fbo.w, fbo.h);
  const L = lighting(t);
  const f = V.norm(V.sub(cam.tgt, cam.pos));
  let r = V.norm(V.cross(f, [0, 0, 1])); let u = V.cross(r, f);
  const cr = Math.cos(cam.roll), sr = Math.sin(cam.roll);
  const r2 = V.add(V.mul(r, cr), V.mul(u, sr)), u2 = V.sub(V.mul(u, cr), V.mul(r, sr));
  gl.uniform2f(U.uRes, fbo.w, fbo.h); gl.uniform2fv(U.uJit, JIT); gl.uniform1f(U.uTime, override ? DUR : t);
  gl.uniform3fv(U.uCamPos, cam.pos); gl.uniform3fv(U.uCamF, f); gl.uniform3fv(U.uCamR, r2); gl.uniform3fv(U.uCamU, u2);
  gl.uniform1f(U.uTanHalf, Math.tan(cam.fov * Math.PI / 360));
  const S = worldState(t, override);
  bindTex(U, 'uStroke', 0, strokeTex);
  gl.uniform4fv(U.uSInfo, S.info); gl.uniform4fv(U.uSTime, S.time); gl.uniform4fv(U.uSBox, S.box); gl.uniform1i(U.uNS, STROKES.length);
  gl.uniform1f(U.uWetOv, override ? .9 : -1); gl.uniform1f(U.uWetMin, L.wetMin);
  const sph = override ? [] : spheres(t, cam);
  const sa = new Float32Array(48 * 4); sph.forEach((s, i) => sa.set(s, i * 4));
  gl.uniform4fv(U.uSph, sa); gl.uniform1i(U.uNSph, sph.length);
  gl.uniform4fv(U.uSplat, S.splats); gl.uniform1i(U.uNSplat, 20);
  gl.uniform4fv(U.uSeal, S.seal); gl.uniform4fv(U.uSealS, S.sealS);
  gl.uniform4fv(U.uBrand, S.brand); gl.uniform1f(U.uBrandT, S.brandT); bindTex(U, 'uSealTex', 1, sealTex);
  gl.uniform4fv(U.uStone, S.stone); gl.uniform1f(U.uStoneOn, S.stoneOn);
  gl.uniform4fv(U.uHair, S.hair);
  gl.uniform3fv(U.uSunDir, V.norm(L.sunDir)); gl.uniform3fv(U.uSunCol, L.sunCol); gl.uniform3fv(U.uSky, L.sky); gl.uniform3fv(U.uAmb, L.amb);
  gl.uniform1f(U.uLattice, L.lattice); gl.uniform4fv(U.uSpot, L.spot);
  gl.uniform4fv(U.uRip, override ? new Float32Array(24) : ripples(t));
  gl.uniform4f(U.uSheet, SHEET_W, SHEET_H, BORDER, BORDER_Y);
  gl.uniform1f(U.uExposure, L.exposure); gl.uniform3fv(U.uFlash, L.flash);
  gl.drawArrays(gl.TRIANGLES, 0, 3);
  return L;
}

// 베는 획: 장면이 바뀌는 순간
const SL_DUR = .42, SL_PRE = .09;
function slashAt(t) {
  for (const s of C.slashes) if (t >= s.t - SL_PRE && t < s.t + SL_DUR) return s;
  return null;
}
const SL_COL = { 0: [2.6, .5, .18] };

let MB = 1, SHUTTER = .5 / 60, JIT = [0, 0];
const JITS = [[-.125, -.375], [.375, -.125], [.125, .375], [-.375, .125], [0, 0], [-.25, .25], [.25, -.25], [.4, .4]];
function compose(t) {
  const intro = false; // 처음에는 모델명을 보이지 않는다
  const sl = slashAt(t);
  let L;
  if (sl) {
    const before = Math.max(0, sl.t - 1e-3), after = sl.t + 1e-3;
    const tA = t < sl.t ? t : before;          // 앞 장면은 벤 순간에 멈춘다
    L = renderWorld(tA, camera(tA), TA, tA < B(3));
    renderWorld(Math.max(t, after), camera(Math.max(t, after)), TB, false);
  } else {
    L = renderWorld(t, camera(t), TA, intro);
  }
  const U = draw(P_COMP, TC, TC.w, TC.h);
  bindTex(U, 'uA', 0, TA.tex); bindTex(U, 'uB', 1, TB.tex);
  if (sl) {
    const drawn = clamp((t - (sl.t - SL_PRE)) / SL_PRE), split = clamp((t - sl.t) / SL_DUR);
    gl.uniform4f(U.uSl, 1, drawn, ease(split) * 1.9, sl.angle);
    gl.uniform3fv(U.uSlCol, sl.t < B(4) ? [3.2, .7, .25] : [.02, .02, .025]);
  } else gl.uniform4f(U.uSl, 0, 0, 0, 0);
  gl.uniform2f(U.uRes, TC.w, TC.h); gl.uniform1f(U.uSeed, sl ? sl.t * 7 : 0);
  gl.drawArrays(gl.TRIANGLES, 0, 3);
  return L;
}
function frame(t) {
  t = clamp(t, 0, DUR - 1e-4);
  let L, src = TC;
  // 멈춘 시간에는 흐림을 쓰지 않는다
  const frozen = t >= STOP && t < STOP_END;
  if (MB > 1) {
    for (let k = 0; k < MB; k++) {
      const tk = frozen ? t : clamp(t + ((k + .5) / MB - .5) * SHUTTER, 0, DUR - 1e-4);
      JIT = JITS[k % JITS.length];
      const Lk = compose(tk); if (k === MB >> 1) L = Lk;
      const U = draw(P_COPY, TACC, TACC.w, TACC.h);
      if (k === 0) gl.disable(gl.BLEND); else { gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); }
      bindTex(U, 'uT', 0, TC.tex); gl.uniform1f(U.uW, 1 / MB);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      gl.disable(gl.BLEND);
    }
    src = TACC; JIT = [0, 0];
  } else L = compose(t);
  // 번짐 빛
  let U = draw(P_BRIGHT, BL[0], BL[0].w, BL[0].h); bindTex(U, 'uT', 0, src.tex); gl.drawArrays(gl.TRIANGLES, 0, 3);
  for (let k = 0; k < 2; k++) {
    U = draw(P_BLUR, BL[1], BL[1].w, BL[1].h); bindTex(U, 'uT', 0, BL[0].tex); gl.uniform2f(U.uDir, 1.6 / BL[0].w, 0); gl.drawArrays(gl.TRIANGLES, 0, 3);
    U = draw(P_BLUR, BL[0], BL[0].w, BL[0].h); bindTex(U, 'uT', 0, BL[1].tex); gl.uniform2f(U.uDir, 0, 1.6 / BL[0].h); gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
  U = draw(P_BLUR, BL[2], BL[2].w, BL[2].h); bindTex(U, 'uT', 0, BL[0].tex); gl.uniform2f(U.uDir, 2.5 / BL[0].w, 0); gl.drawArrays(gl.TRIANGLES, 0, 3);
  U = draw(P_BLUR, BL[3], BL[3].w, BL[3].h); bindTex(U, 'uT', 0, BL[2].tex); gl.uniform2f(U.uDir, 0, 2.5 / BL[2].h); gl.drawArrays(gl.TRIANGLES, 0, 3);
  U = draw(P_FINAL, null, W, H);
  bindTex(U, 'uT', 0, src.tex); bindTex(U, 'uB1', 1, BL[0].tex); bindTex(U, 'uB2', 2, BL[3].tex);
  const fade = 1 - sstep(DUR - 2.6, DUR - .25, t);
  gl.uniform1f(U.uCA, L.ca); gl.uniform1f(U.uTime, t); gl.uniform1f(U.uFade, fade); gl.uniform1f(U.uGrain, .035);
  gl.drawArrays(gl.TRIANGLES, 0, 3);
}

// ---------------------------------------------------------------------------
// 재생
// ---------------------------------------------------------------------------
const audio = document.getElementById('audio');
let playing = false, cur = 0;
const qs = new URLSearchParams(location.search);
if (qs.has('rs')) { RS = +qs.get('rs'); makeTargets(); }
function loop() {
  if (playing) { cur = audio.currentTime; if (audio.ended) playing = false; }
  frame(cur);
  const el = document.getElementById('time'); if (el) el.textContent = cur.toFixed(2);
  if (playing) requestAnimationFrame(loop);
}
window.MV = {
  DUR, B, STROKES, BORDER,
  seek(t) { cur = clamp(t, 0, DUR); audio.currentTime = cur; frame(cur); },
  play() { audio.currentTime = cur; audio.play(); playing = true; requestAnimationFrame(loop); },
  pause() { audio.pause(); playing = false; },
  render(t) { frame(t); gl.finish(); },
  shot(t, q = .95) { frame(t); return cv.toDataURL('image/jpeg', q).split(',')[1]; },
  setScale(s) { RS = s; makeTargets(); },
  setMB(n, shutter = .5) { MB = n; SHUTTER = shutter / 60; },
};
cur = qs.has('t') ? +qs.get('t') : 0;
frame(cur);
document.addEventListener('keydown', e => {
  if (e.code === 'Space') { playing ? MV.pause() : MV.play(); e.preventDefault(); }
  if (e.code === 'ArrowRight') MV.seek(cur + (e.shiftKey ? 5 : 1));
  if (e.code === 'ArrowLeft') MV.seek(cur - (e.shiftKey ? 5 : 1));
});
cv.addEventListener('click', () => playing ? MV.pause() : MV.play());
})();
