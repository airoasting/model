/* ───── 연출: 「열네 폭」 ───── */
const W = 2560, H = 1440, FPS = 30, BAR = 2.4, BEAT = .6, DUR = 43;
renderer.setPixelRatio(1); renderer.setSize(W, H, false); cam.aspect = W / H; cam.updateProjectionMatrix();
main.setSize(W, H); b1.setSize(W >> 2, H >> 2); b2.setSize(W >> 2, H >> 2); b3.setSize(W >> 3, H >> 3); b4.setSize(W >> 3, H >> 3);
buni.asp.value = W / H; puni.px.value = 1.55;
const at = (b, k = 0) => b * BAR + k * BEAT;
const col = h => new THREE.Color(h);
const inout = v => v * v * (3 - 2 * v), expo = v => v >= 1 ? 1 : 1 - 2 ** (-9 * v);
const prog = (t, a, b) => clamp((t - a) / (b - a));
const pulse = (t, times, k = 8) => times.reduce((m, [x, s]) => t >= x ? m + s * Math.exp(-(t - x) * k) : m, 0);

comp.fragmentShader = `varying vec2 v; uniform sampler2D t,a,b; uniform float k,time,flash,fade,ab; void main(){
  vec2 q=v-.5; float r=dot(q,q);
  vec3 c=texture2D(t,v).rgb; c.r=texture2D(t,v+q*ab*r).r; c.b=texture2D(t,v-q*ab*r).b;
  c+=(texture2D(a,v).rgb*.75+texture2D(b,v).rgb*.9)*k;
  c*=1.-r*.6; c+=vec3(1.,.9,.7)*flash*(1.-r); c*=fade;
  c+=(fract(sin(dot(v*913.+fract(time),vec2(12.9,78.2)))*43758.5)-.5)*.022; gl_FragColor=vec4(c,1.); }`;
Object.assign(comp.uniforms, { flash: { value: 0 }, fade: { value: 1 }, ab: { value: 0 } });

const cur = { chart: 0, tail: 1 };
// 타격: 카메라가 움찔하고 화면이 번쩍인다
const HITS = [[.25, 1.3], [at(2), 1], [at(3), .6], [at(4), .6], [at(5), 1], [at(6), .7], [at(7), .9], [at(8), .8], [at(8, 2), .9], [at(9), 1.1], [at(10), .8], [at(11), .5], [at(11, 1), .6], [at(11, 2), .8], [at(11, 3), 1], [at(12), 1.7], [at(13), 1.3], [at(14), 1.4], [at(14, 3), 1.5], [at(15, 3), 1.3]];
const KICK = [...HITS]; for (const b of [2, 3, 4, 6, 7, 10, 12, 13, 14]) for (const k of [0, 1, 2, 3]) KICK.push([at(b, k), b >= 12 ? (k % 2 ? .3 : .55) : k % 2 ? .08 : .24]);
KICK.sort((p, q) => p[0] - q[0]);
const BURST = [[.25, 1.5], [at(1), .8], [at(2), 1.1], [at(3, 2), .9], [at(4, 2.5), .8], [at(5), 1], [at(7), 1], [at(9), .8], [at(12), 1.8], [at(13), 1.3], [at(14), 1.5], [at(15, 3), 1.2]];

/* 여러 자루: 같은 골격에 그림만 다른 부채를 더 만든다 */
const TEXS = [tWind, tBloom, tScroll, tDepth, tMoon, tPeaks];
const mats = TEXS.map(t => { const m = paperMat.clone(); m.uniforms = Object.assign({}, uni, { tA: { value: t }, tB: { value: t } }); return m; });
const echo = Array.from({ length: 18 }, () => { const f = makeFan(); f.visible = false; rig.add(f); clones.push(f); return f; });
let used = 0;
function put(tex, x, y, z, rz, sc, ry = 0) {
  const f = echo[used++]; f.visible = sc > .02; f.children[0].material = mats[TEXS.indexOf(tex)];
  f.position.set(x, y, z); f.rotation.set(0, ry, rz); f.scale.setScalar(sc); return f;
}
const bare = f => { f.ribs.forEach(r => r.visible = false); f.children[1].visible = false; };
const whole = f => { f.children[1].visible = true; };
/* 부채춤 대형: 주 부채의 사북을 중심으로 한 호. 서로 뚫지 않게 앞뒤를 번갈아 띄운다 */
function arc(n, R, half, sc, t, born, step, shift = 0, z = -1.4, dir = 1) {
  const beat = t / BEAT, k0 = floor(beat), sw = (k0 % 2 ? 1 : -1) * dir * expo(clamp((beat - k0) * 2.2)) - (k0 % 2 ? 1 : -1) * dir * (1 - expo(clamp((beat - k0) * 2.2)));
  const fold = Math.exp(-(beat - k0) * 4), boom = pulse(t, [[at(14, 3), 1]], 3.5), pinch = t < at(14, 3) ? inout(prog(t, at(14, 2.6), at(14, 3))) : 0;
  for (let k = 0; k < n; k++) {
    const a0 = n > 1 ? -half + 2 * half * k / (n - 1) : 0, order = Math.abs(k - (n - 1) / 2), g = expo(prog(t, born + order * step, born + order * step + .26));
    const a = a0 + (n > 1 ? sw * .12 : 0), r = R * (.55 + .45 * g) * (1 - .22 * pinch + .16 * boom);
    const f = put(TEXS[(Math.round(order) + shift) % TEXS.length], sin(a) * r, cos(a) * r, z - (k % 2) * .9, -a - .12 * sw * (k % 2 ? 1 : -1), sc * g * (1 + .17 * fold));
    f.scale.x *= 1 - .38 * fold * (k % 2 === k0 % 2 ? 1 : .25) - .5 * pinch;
    whole(f); f.ribs[0].visible = f.ribs[N].visible = false;
  }
}
/* 부채의 한가운데(사북에서 위로 2.2)를 중심으로 도는 겹 */
function ring(n, D, z, sc, spin, grow, shift = 0) {
  for (let k = 0; k < n; k++) { const a = k / n * TAU + spin; put(TEXS[(k + shift) % TEXS.length], sin(a) * D * grow, 2.2 + cos(a) * D * grow, z - k * .01, -a, sc * grow); }
}

/* 점수: 페이지의 값 그대로. 한 쌍씩 Sonnet 5.6과 5.5 */
const PAIR = [[52.1, 42.2], [67.9, 68.8], [74.9, 59.9], [50.0, 35.0], [76.1, 70.8], [82.0, 60.9], [59.6, 37.6]];

/* 장면: [시작 시각, 함수(u=장면 안 진행, t)] */
const base = () => ({ tex: tMoon, th: 2.9, s: 1.5, x: 0, y: 0, py: 2.15, rx: 0, ry: 0, rz: 0, len: null, gap: 0, chart: 0, tail: .5, wind: .1, spread: 0, dim: 0, hi: null, keep: false, layers: null, noTail: false, main: true, top: '#060517', bot: '#241348', glow: '#ffbe55', moon: [0, .06, .3, 1], stars: 1, mtn: .6, bloom: .62, sweep: 0, fov: 32 });
const flower = (k, t) => pulse(t, [0, 1, 2, 3].map(j => [at(k, j), 1]), 8);
const cranes = { tex: tWind, top: '#1a0613', bot: '#7a1826', glow: '#ff8a45', wind: .95, stars: .3, mtn: .8 };
const SHOTS = [
  // 첫 박: 접힌 부채가 터지듯 열린다
  [0, (u, t) => ({ tex: tPeaks, keep: true, th: t < .25 ? .12 : 3.1 - pulse(t, [[at(0, 2), 1.7]], 7), s: lerp(2.0, 1.45, expo(u * .8)) + u * .08, y: .02, ry: lerp(-.55, .25, inout(u)), rz: lerp(.16, -.04, expo(u)), top: '#0a0620', bot: '#8c241c', glow: '#ffb845', moon: [0, .03, .44, .95], mtn: 1, bloom: .65, sweep: pulse(t, [[.25, 1.4], [at(0, 2), .8]], 2), wind: .3, tail: .28 })],
  // 소네트 14행: 한 음에 한 폭
  [at(1), (u, t) => ({ tex: tMoon, th: 3.05, s: lerp(1.45, 1.78, u * u), y: -.05 - .04 * u, ry: lerp(.3, -.2, inout(u)), dim: .26 * (1 - inout(prog(t, at(1, 2.2), at(1, 2.6)))), len: Array.from({ length: N }, (_, k) => { const a = t - at(1) - k * .1; return a < 0 ? 1 : 1; }), hi: Array.from({ length: N }, (_, k) => { const a = t - at(1) - k * .1; return a < 0 ? 0 : 1 + 1.15 * Math.exp(-a * 6); }), top: '#120a2c', bot: '#5a2158', glow: '#ffc45a', moon: [0, .08, .42, lerp(.85, 1, u)], mtn: .5, bloom: .7 })],
  // 바람: 마디마다 새 각도
  [at(2), (u, t) => { const w = sin((t - at(2)) / BEAT * PI / 2); return { ...cranes, th: 2.55 + .3 * abs(w), s: 1.45, x: lerp(-.16, .1, inout(u)), y: -.04 + .03 * abs(w), rz: w * .32, ry: w * .5, rx: -.08, moon: [lerp(.55, .1, u), .14, .26, .8], sweep: .3 }; }],
  [at(3), (u, t) => { const w = sin((t - at(3)) / BEAT * PI / 2); return { ...cranes, th: 2.85 + .2 * flower(3, t), s: lerp(2.15, 2.4, u), x: lerp(.1, -.1, u), y: -.1, py: 2.9, rz: lerp(-.22, .18, u) + w * .08, ry: lerp(-.5, .35, u), top: '#2a0712', bot: '#a62a1c', glow: '#ffb35a', moon: [.3, .2, .3, .7], stars: .2, mtn: .4, bloom: .55, noTail: true }; }],
  [at(4), (u, t) => ({ ...cranes, th: 3.05 - pulse(t, [[at(4, 1), 1.3], [at(4, 3), 1.6]], 6), s: lerp(1.3, 1.55, u), y: -.04, rz: -.1 + pulse(t, [[at(4, 1), .2], [at(4, 3), -.3]], 4), ry: lerp(.6, -.5, inout(u)), layers: () => { const g = expo(prog(t, at(4, 1), at(4, 1) + .6)), w = sin((t - at(4)) / BEAT * PI); put(tWind, -5.6 * g, 1.6, -3, .5 + w * .12, .55 * g, .4); put(tWind, 5.6 * g, 1.6, -3, -.5 - w * .12, .55 * g, -.4); }, moon: [0, .06, .42, .9], sweep: .5 })],
  // 원: 음마다 한 폭씩 켜지고, 뒤의 원은 반대로 돈다
  [at(5), (u, t) => { const k = floor((t - at(5)) / (BEAT / 3)); return { tex: tScroll, keep: true, th: lerp(1.2, TAU, expo(prog(t, at(5), at(5) + .9))), s: lerp(.8, .88, inout(u)) * (1 + .075 * flower(5, t)), py: 0, rz: -u * u * 2.6, rx: -.22 * (1 - inout(prog(u, 0, .7))), ry: sin(u * PI) * .35, dim: .5, hi: Array.from({ length: N }, (_, i) => { const d = ((k - i) % N + N) % N, e = ((k + 7 - i) % N + N) % N; return d === 0 || e === 0 ? 1.4 : d < 4 || e < 4 ? 1.1 : .65; }), layers: () => { const g = expo(prog(t, at(5, 1), at(5, 1) + .7)); bare(put(tBloom, 0, 0, -1, u * 5.6, 1.18 * g)); bare(put(tWind, 0, 0, -2, -u * 4.2, 1.36 * g)); }, top: '#02131c', bot: '#07474a', glow: '#53f0d0', moon: [0, 0, .46, .5], mtn: 0, bloom: .55, sweep: .4, noTail: true }; }],
  // 여섯 자루: 반 박마다 하나
  [at(6), (u, t) => ({ tex: tBloom, spread: 1, th: 1.6 + .5 * flower(6, t), s: lerp(.94, .9, u), py: 0, rz: inout(u) * .9, top: '#14041f', bot: '#560f50', glow: '#ff5fa8', moon: [0, 0, .26, .75], mtn: .15, bloom: .6, noTail: true })],
  [at(7), (u, t) => ({ tex: tBloom, spread: 1 - expo(prog(t, at(7), at(7) + 1)), th: lerp(1.6, 1.06, inout(prog(u, 0, .4))) + .1 * flower(7, t), s: lerp(.95, 1.22, inout(u)), py: 0, rz: .9 + u * u * 4.2, top: '#14041f', bot: '#6a1550', glow: '#ff7ab0', moon: [0, 0, .48, .5], mtn: 0, bloom: .65, noTail: true })],
  // 깊이: 세 번에 걸쳐 넓어진다
  [at(8), (u, t) => { const i = t < at(8, 2) ? 0 : 1; return { tex: tDepth, th: [1.15, 2.1][i] + pulse(t, [[at(8, 1), .2], [at(8, 3), .2]], 7), s: [1.8, 1.68][i] + u * .1, y: -.04, ry: [-.5, .42][i], rz: [.14, -.1][i], top: '#05102a', bot: ['#141550', '#0c3348'][i], glow: ['#6d7bff', '#3fd0e0'][i], moon: [0, -.03, [.2, .32][i], [.6, .8][i]], bloom: .6, wind: .2 + i * .3, sweep: .3 }; }],
  [at(9), (u, t) => ({ tex: tDepth, th: 3.1 + .06 * flower(9, t), s: lerp(1.24, 1.36, inout(u)), y: -.08, ry: lerp(-.22, .22, u), len: Array.from({ length: N }, (_, i) => 1 - .13 * Math.pow(Math.max(0, sin((t - at(9)) / BEAT * PI * 2 - i * .55)), 2)), layers: () => { const g = expo(prog(t, at(9, .5), at(9, 1.5))), h = expo(prog(t, at(9, 2), at(9, 3))); bare(put(tScroll, 0, 0, -1, 0, 1 + .26 * g)); bare(put(tBloom, 0, 0, -2, 0, 1 + .52 * h)); }, top: '#05102a', bot: '#5a2014', glow: '#ffb13b', moon: [0, -.02, .46, .95], bloom: .6, wind: .7, sweep: .8 })],
  // 점수: 폭의 길이가 값이다
  [at(10), (u, t) => ({ tex: tChart, th: 3.08, len: Array.from({ length: N }, (_, i) => { const p = i >> 1; return lerp(.06, PAIR[p][i & 1] / 82, expo(prog(t, at(10, p * .25), at(10, p * .25) + .35))); }), dim: .75 * inout(prog(t, at(10, 2.3), at(10, 2.7))), hi: Array.from({ length: N }, (_, i) => { const a = t - at(10, (i >> 1) * .25), lit = i & 1 ? .15 : 1.45; return t > at(10, 2.3) ? lit : a < 0 ? 1 : 1 + 1.3 * Math.exp(-a * 6); }), gap: .12, chart: 1, keep: false, s: lerp(1.76, 1.9, u) + .07 * (floor((t - at(10)) / BEAT) + expo(clamp(((t - at(10)) / BEAT % 1) * 3)) - 1) * .7 + .1 * Math.exp(-Math.max(0, t - at(10, 2.3)) * 6) * (t > at(10, 2.3) ? 1 : 0), y: -.09, ry: lerp(-.22, .22, u), top: '#0b0826', bot: '#4a1d4e', glow: '#ffb845', moon: [0, -.12, .46, .85], mtn: .3, bloom: .55, noTail: true })],
  // 사북: 숨을 참는다
  [at(11), (u, t) => { const k = Math.min(3, floor((t - at(11)) / BEAT)), h = t - at(11, k); return { key: k, tex: tMoon, th: [.55, 1.1, 1.8, 2.7][k], s: [5.3, 4.1, 2.9, 1.9][k] - h * .25, y: [0, -.04, -.04, -.04][k], py: [.5, 1, 1.6, 2.15][k], rz: [-.32, .22, -.12, 0][k], ry: [.7, -.5, .3, 0][k], rx: [-.15, -.1, -.05, 0][k], top: '#030208', bot: ['#140810', '#2a0f14', '#46180f', '#6a2a0e'][k], glow: '#ffb845', moon: [0, 0, [.24, .3, .38, .46][k], [.15, .35, .65, 1][k]], mtn: k / 3, stars: .35, bloom: .8, sweep: .7 + pulse(t, [[at(11, k), 1]], 5), wind: .1 * k, noTail: true }; }],
  // 총출연: 마디마다 대형이 커진다
  [at(12), (u, t) => ({ tex: tPeaks, keep: true, th: 3.05 + .12 * flower(12, t), s: lerp(1.04, 1.1, u), py: 0, y: -.31, ry: sin(u * PI * 2) * .08, layers: () => {
      const g = expo(prog(t, at(12, 1), at(12, 1) + .4)), w = sin((t - at(12)) / BEAT * PI) * .09;
      whole(put(tWind, -7.6 * g, .4, -1.4, .42 + w, .55 * g)); whole(put(tBloom, 7.6 * g, .4, -1.4, -.42 - w, .55 * g));
      arc(2, 6.4, .55, .5, t, at(12, 2), 0, 2); arc(1, 6.7, 0, .5, t, at(12, 3), 0, 4);
    }, top: '#0a0620', bot: '#9a2a1c', glow: '#ffb845', moon: [0, -.08, .5, .85], mtn: 1, bloom: .5, wind: .8, sweep: flower(12, t), tail: .25 })],
  [at(13), (u, t) => ({ tex: tPeaks, th: 2.8 + .3 * flower(13, t), s: lerp(1.04, .98, inout(u)), py: 0, y: -.33, ry: lerp(-.1, .1, u), layers: () => {
      fan.scale.setScalar(1 + .28 * expo(prog(t, at(13), at(13) + .4))); arc(7, 7.2, 1.38, .66, t, at(13) - .2, .09);
    }, top: '#10062a', bot: '#7a1550', glow: '#ff9ad0', moon: [0, -.1, .52, .8], mtn: .6, bloom: .5, wind: .9, sweep: .6, noTail: true })],
  [at(14), (u, t) => ({ tex: tPeaks, th: 2.85 + .25 * flower(14, t), s: lerp(.84, .8, inout(u)), py: 0, y: -.405, ry: lerp(.1, -.1, u), layers: () => {
      fan.scale.setScalar(1 + .5 * expo(prog(t, at(14), at(14) + .4))); arc(9, 8.7 + .7 * expo(prog(t, at(14, 3.25), at(15))), 1.45, .68, t, at(14) - .42, .03, 1, -1.8, -1);
    }, top: '#04101e', bot: '#8c3a12', glow: '#ffd56b', moon: [0, -.14, .44 + .13 * expo(prog(t, at(14, 3), at(15))), .7], mtn: .5, bloom: .5, wind: 1, sweep: 1, noTail: true })],
  // 접었다가 마지막 '착'
  [at(15), (u, t) => { const down = at(15, 3), k = t < down; return { key: k, tex: k ? tPeaks : tMoon, keep: true, th: k ? lerp(3.1, .08, inout(prog(t, at(15) + .1, down - .15))) : 2.66, s: k ? lerp(1.55, 1.3, u) : 1.14, y: k ? 0 : -.18, rz: k ? -.28 * inout(prog(t, at(15), down)) : 0, ry: k ? .6 * inout(prog(t, at(15), down)) : 0, top: k ? '#0a0620' : '#060517', bot: k ? '#5a1a20' : '#2a1552', glow: '#ffb845', moon: k ? [0, .02, .44, 1] : [0, -.18, .36, 1], mtn: .9, wind: k ? .25 : .55, sweep: pulse(t, [[down, 1.3]], 1.6) }; }],
  // 이름
  [at(16), (u, t) => ({ tex: tMoon, keep: true, th: 2.66 + sin((t - at(16)) * 1.7) * .07 + pulse(t, [[at(17, 2), .22]], 3), s: lerp(1.16, .98, inout(u)), y: lerp(-.18, -.21, u), rz: sin((t - at(16)) * .9) * .025, ry: sin((t - at(16)) * .8) * .16, top: '#060517', bot: '#2a1552', glow: '#ffb845', moon: [0, -.19, .36, lerp(1, .8, u)], mtn: .9, wind: .2, tail: .2, bloom: .62, sweep: pulse(t, [[at(17, 2), 1.6]], 1.5) })],
];

/* 불꽃: [시각, x, y, 크기, 색] */
const FW = [[.28, -.55, .35, 1, 0], [.45, .6, .45, .9, 1], [.7, .05, .7, .7, 0], [at(2), .65, .5, .6, 0], [at(5), -.7, .5, .7, 2], [at(10, 2.3), -.62, .5, 1, 0], [at(10, 2.3), .62, .5, 1, 2], [at(12), -.68, .52, 1.2, 0], [at(12, .25), .68, .52, 1.2, 1], [at(12, 2), 0, .72, 1, 2], [at(13), -.75, -.4, 1, 1], [at(13), .75, -.4, 1, 0], [at(13, 2), -.6, .6, .9, 2], [at(13, 3), .6, .6, .9, 0], [at(14), 0, .65, 1.4, 0], [at(14, 1), -.78, .3, 1.1, 1], [at(14, 2), .78, .3, 1.1, 2], [at(14, 3), -.4, -.55, 1, 0], [at(14, 3), -.3, .55, 1.6, 0], [at(14, 3), .32, .5, 1.6, 1], [at(14, 3), 0, -.1, 1.8, 2], [at(15, 3), -.6, .2, .8, 0], [at(15, 3), .6, .2, .8, 0], [at(17, 1), -.7, .3, 1.25, 0], [at(17, 2), .7, .38, 1.25, 1]];
let fw;
function makeFireworks() {
  const M = 260, n = FW.length * M, c = new Float32Array(n * 4), d = new Float32Array(n * 3), p = new Float32Array(n * 3);
  seed = 77;
  FW.forEach(([t0, x, y, s, k], j) => { for (let i = 0; i < M; i++) { const o = j * M + i, a = rnd() * TAU, v = i % 3 === 0 ? .42 + rnd() * .03 : .1 + rnd() * .3; c.set([t0, x, y, k], o * 4); d.set([cos(a) * v * s, sin(a) * v * s, rnd()], o * 3); } });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('c', new THREE.BufferAttribute(c, 4)); g.setAttribute('d', new THREE.BufferAttribute(d, 3));
  fw = new THREE.Points(g, new THREE.ShaderMaterial({ uniforms: { time: uni.time }, transparent: true, depthTest: false, blending: THREE.AdditiveBlending,
    vertexShader: `attribute vec4 c; attribute vec3 d; uniform float time; varying vec3 col; varying float o;
    void main(){ float a=time-c.x, e=1.-exp(-a*4.2); vec2 p=c.yz+vec2(d.x*.5625,d.y)*e*1.5-vec2(0.,a*a*.09);
      gl_Position=vec4(p,0.,1.); gl_PointSize=(9.+d.z*16.)*exp(-a*.7);
      o=(a<0.||a>1.6)?0.:smoothstep(.02,.16,a)*min(1.,1.5*exp(-a*1.8))*(.75+.25*sin(time*30.+d.z*60.));
      col=c.w<.5?vec3(1.,.78,.35):c.w<1.5?vec3(1.,.38,.55):vec3(.35,1.,.85); col=mix(vec3(1.),col,clamp(a*5.,0.,1.)); }`,
    fragmentShader: `varying vec3 col; varying float o; void main(){ float r=length(gl_PointCoord-.5); if(r>.5||o<.01) discard; gl_FragColor=vec4(col,smoothstep(.5,.05,r)*o); }` }));
  fw.frustumCulled = false; over.add(fw);
}

/* 이름: 부채가 흩뿌린 금박이 모여 글자가 된다 */
const over = new THREE.Scene();
const tw = 2048, tht = 512, nameC = document.createElement('canvas'); nameC.width = tw; nameC.height = tht;
let nameMesh, dust;
const NAME_W = .66, NAME_Y = .5, NAME_H = NAME_W * 2 * (tht / tw) * (W / H);
function makeName() {
  const g = nameC.getContext('2d'); g.font = 'italic 600 380px "Cormorant Garamond"'; g.textAlign = 'center'; g.textBaseline = 'middle';
  const gr = g.createLinearGradient(0, 100, 0, 420); gr.addColorStop(0, '#fffbe9'); gr.addColorStop(.55, '#ffe09a'); gr.addColorStop(1, '#d99a35');
  g.fillStyle = gr; g.fillText('Sonnet 5.6', tw / 2, tht / 2);
  const tx = new THREE.CanvasTexture(nameC); tx.colorSpace = THREE.NoColorSpace;
  nameMesh = new THREE.Mesh(new THREE.PlaneGeometry(NAME_W * 2, NAME_H), new THREE.ShaderMaterial({ uniforms: { t: { value: tx }, o: { value: 0 }, time: uni.time }, transparent: true, depthTest: false,
    vertexShader: 'varying vec2 v; void main(){ v=uv; gl_Position=vec4(position.xy+vec2(0.,' + NAME_Y + '),0.,1.); }',
    fragmentShader: 'varying vec2 v; uniform sampler2D t; uniform float o,time; void main(){ vec4 c=texture2D(t,v); float band=exp(-pow((v.x+v.y*.12-(time-40.1)*.8)*11.,2.)); gl_FragColor=vec4(c.rgb*.93+vec3(.55,.45,.25)*band, c.a*o); }' }));
  nameMesh.frustumCulled = false; over.add(nameMesh);
  const d = g.getImageData(0, 0, tw, tht).data, pts = [];
  for (let y = 0; y < tht; y += 3) for (let x = 0; x < tw; x += 3) if (d[(y * tw + x) * 4 + 3] > 120) pts.push([x, y]);
  const n = pts.length, from = new Float32Array(n * 2), to = new Float32Array(n * 2), r = new Float32Array(n * 3), p = new Float32Array(n * 3);
  seed = 2026;
  pts.forEach(([x, y], i) => {
    to.set([(x / tw * 2 - 1) * NAME_W, NAME_Y + (.5 - y / tht) * NAME_H], i * 2);
    const a = (x / tw - .5) * 2.3 + (rnd() - .5) * .25, q = .6 + rnd() * .1; from.set([sin(a) * q * 9 / 16, -.7 + cos(a) * q], i * 2);
    r.set([rnd(), rnd(), rnd()], i * 3);
  });
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(p, 3)); geo.setAttribute('a', new THREE.BufferAttribute(from, 2)); geo.setAttribute('b', new THREE.BufferAttribute(to, 2)); geo.setAttribute('r', new THREE.BufferAttribute(r, 3));
  dust = new THREE.Points(geo, new THREE.ShaderMaterial({ uniforms: { T: { value: -1 }, time: uni.time }, transparent: true, depthTest: false, blending: THREE.AdditiveBlending,
    vertexShader: `attribute vec2 a,b; attribute vec3 r; uniform float T,time; varying float o;
    void main(){ float u=clamp((T-r.x*.35-(b.x+1.)*.15)/.9,0.,1.); float e=u*u*(3.-2.*u);
      vec2 p=mix(a,b,e); float sw=sin(u*3.14159); p+=vec2(sin(r.y*6.28+u*5.)*.1, cos(r.z*6.28+u*4.)*.13+.06)*sw;
      gl_Position=vec4(p,0.,1.); gl_PointSize=mix(3.+r.z*9., 3.1, e)+sw*3.; o=step(.001,u)*mix(mix(1.,.9,smoothstep(.55,1.,u)),.06+.6*step(.86,fract(r.y*9.+time*.5)),smoothstep(.9,1.,u)*smoothstep(2.8,3.3,T)); }`,
    fragmentShader: `varying float o; void main(){ float d=length(gl_PointCoord-.5); if(d>.5||o<.01) discard; gl_FragColor=vec4(1.,.8,.4,smoothstep(.5,.1,d)*o*.8); }` }));
  dust.frustumCulled = false; over.add(dust);
  makeFireworks();
}

let flow = 0, th = .07, thv = 0, last = null, lastKey;
const v3 = new THREE.Vector3();
function draw(t) {
  const dt = 1 / FPS;
  let i = 0; while (i < SHOTS.length - 1 && t >= SHOTS[i + 1][0]) i++;
  const t0 = SHOTS[i][0], t1 = i < SHOTS.length - 1 ? SHOTS[i + 1][0] : DUR;
  const S0 = Object.assign(base(), SHOTS[i][1](clamp((t - t0) / (t1 - t0)), t));
  // 부채의 각도는 용수철로 따라가서 '착' 하고 살짝 넘친다
  if (i !== last || S0.key !== lastKey) { if (!S0.keep) { th = S0.th; thv = 0; } rope[0].p.set(999, 999, 0); last = i; lastKey = S0.key; }
  for (let k = 0; k < 4; k++) { thv += ((S0.th - th) * 420 - thv * 24) * dt / 4; th += thv * dt / 4; }
  S.th = clamp(th, .05, TAU); S.len = S0.len || ONES_; S.gap = S0.gap; shapeFan();
  cur.tail = S0.tail;
  uni.tA.value = uni.tB.value = S0.tex; uni.mixv.value = 0; uni.ink.value = 0; uni.time.value = t; uni.dim.value = S0.dim; uni.sweep.value = S0.sweep;
  for (let n = 0; n < N; n++) { uni.hi.value[n] = S0.hi ? S0.hi[n] : 1; uni.wr.value[n] = 1; }

  const punch = pulse(t, KICK, 9), wind = clamp(S0.wind + pulse(t, BURST, 1.7));
  flow += dt * (.04 + wind * .55); puni.flow.value = flow; puni.wind.value = wind;
  cam.fov = S0.fov * (1 - punch * .032); cam.position.set(sin(t * 37) * punch * .06, cos(t * 41) * punch * .06, 22); cam.updateProjectionMatrix();
  const VH = 2 * 22 * Math.tan(32 * PI / 360), VW = VH * W / H, s = S0.s;
  rig.scale.setScalar(s);
  rig.rotation.set(S0.rx, S0.ry, S0.rz);
  v3.set(0, S0.py * s, 0).applyEuler(rig.rotation);
  rig.position.set(S0.x * VW - v3.x, S0.y * VH - v3.y + sin(t * .9) * .05, -v3.z);
  rivet.position.z = .42 + clamp(1 - S.th / 1.2) * .1;

  clones.forEach(c => c.visible = false); threads.visible = false; used = 0;
  fan.position.set(0, 0, 0); fan.rotation.set(0, 0, 0); fan.scale.setScalar(1);
  if (i === 6 || i === 7) {
    // 여섯 자루: 서로 다른 그림
    const sp = S0.spread;
    for (let n = 0; n < 6; n++) {
      const a = n * TAU / 6 + (t - at(6)) * .4 * sp, D = 3.1 * sp, born = at(6, n * .25) - .2, pop = i === 6 ? expo(prog(t, born, born + .3)) : 1;
      const x = sin(a) * D * pop, y = cos(a) * D * pop, rz = -a + sp * sin((t - at(6)) / BEAT * PI + n) * .2, sc = (1 - .3 * sp) * (.6 + .4 * pop), ry = sp * sin((t - at(6)) / BEAT * PI + n * 1.7) * .5;
      if (!n) { fan.position.set(x, y, 0); fan.rotation.set(0, ry, rz); fan.scale.setScalar(sc); }
      else if (t >= born) whole(put([tWind, tMoon, tScroll, tPeaks, tDepth][n - 1], x, y, -n * .5 * (1 - sp) - n * .02, rz, sc, ry));
      thr.set([0, 0, 0, x, y, 0], n * 6);
    }
    threads.visible = sp > .02; threads.material.opacity = sp * .8; threads.geometry.attributes.position.needsUpdate = true;
  }
  if (S0.layers) S0.layers();
  rig.updateMatrixWorld(true);
  cur.chart = S0.noTail || S.th > 5 ? 1 : 0;
  updateTassel(dt, s, wind, t);

  buni.top.value.set(S0.top); buni.bot.value.set(S0.bot); buni.glow.value.set(S0.glow);
  buni.c.value.set(S0.moon[0] * W / H, S0.moon[1]); buni.r.value = S0.moon[2] * (1 + punch * .04); buni.moon.value = S0.moon[3];
  buni.stars.value = S0.stars; buni.mtn.value = S0.mtn; buni.sc.value = t * .12;
  puni.span.value.set(VW * 1.5, VH * 1.3);
  comp.uniforms.k.value = S0.bloom + pulse(t, HITS, 4) * .2;
  comp.uniforms.flash.value = pulse(t, HITS, 11) * .16;
  // 절정 직전 반 초는 암전, 끝은 천천히
  comp.uniforms.fade.value = lerp(.55, 1, prog(t, 0, .2)) * (t < at(12) ? 1 - .6 * inout(prog(t, at(11, 3.55), at(11, 3.9))) : 1) * (1 - inout(prog(t, DUR - .8, DUR - .03)));
  comp.uniforms.ab.value = punch * .05;

  nameMesh.material.uniforms.o.value = inout(prog(t, at(16) + 1.0, at(16) + 1.35));
  dust.material.uniforms.T.value = t - at(16) + .35;
  dust.visible = t > at(16) - .35;

  renderer.setRenderTarget(main); renderer.clear(); renderer.render(bgScene, ocam); renderer.clearDepth(); renderer.render(scene, cam);
  renderer.render(over, ocam);
  bright.uniforms.t.value = main.texture; pass(bright, b1);
  blur.uniforms.t.value = b1.texture; blur.uniforms.d.value.set(4 / main.width, 0); pass(blur, b2);
  blur.uniforms.t.value = b2.texture; blur.uniforms.d.value.set(0, 4 / main.height); pass(blur, b1);
  blur.uniforms.t.value = b1.texture; blur.uniforms.d.value.set(8 / main.width, 0); pass(blur, b3);
  blur.uniforms.t.value = b3.texture; blur.uniforms.d.value.set(0, 8 / main.height); pass(blur, b4);
  blur.uniforms.t.value = b1.texture; blur.uniforms.d.value.set(4 / main.width, 0); pass(blur, b2);
  pass(comp, null);
}
// 앞 프레임의 상태(술, 바람, 용수철)를 이어 가므로, 건너뛸 때도 중간을 밟고 간다
let done = -1;
window.frame = async (n, q = .95) => { while (done < n) { done++; draw(done / FPS); } return $('#gl').toDataURL('image/jpeg', q); };
window.ready = document.fonts.load('italic 600 380px "Cormorant Garamond"').then(f => { makeName(); return f.length; });
