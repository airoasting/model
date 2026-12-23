// build.mjs가 만든 파일. 고칠 것은 director.js
(() => {
'use strict';
const $ = s => document.querySelector(s), $$ = () => [];
const { PI, sin, cos, min, max, abs, sqrt, floor, round } = Math, TAU = PI * 2;
const clamp = (v, a = 0, b = 1) => max(a, min(b, v)), lerp = (a, b, t) => a + (b - a) * t;
const ease = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const renderer = new THREE.WebGLRenderer({ canvas: $('#gl'), antialias: false, preserveDrawingBuffer: true });
renderer.outputColorSpace = THREE.LinearSRGBColorSpace; renderer.autoClear = false;
const TW = 2048, TH = 720;
let seed = 56;
const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
function paint(fn) {
  const c = document.createElement('canvas'); c.width = TW; c.height = TH; const g = c.getContext('2d'); fn(g);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.NoColorSpace; t.anisotropy = 8; return t;
}
const fill = (g, stops, vert = true) => { const gr = g.createLinearGradient(0, 0, vert ? 0 : TW, vert ? TH : 0); stops.forEach((s, i) => gr.addColorStop(i / (stops.length - 1), s)); g.fillStyle = gr; g.fillRect(0, 0, TW, TH); };
const disc = (g, x, y, r, c, glow) => { g.save(); if (glow) { g.shadowColor = glow; g.shadowBlur = 70; } g.fillStyle = c; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); g.restore(); };
const flecks = (g, n, c) => { g.fillStyle = c; for (let i = 0; i < n; i++) { const s = 1 + rnd() ** 4 * 11; g.save(); g.translate(rnd() * TW, rnd() * TH); g.rotate(rnd() * 3); g.globalAlpha = .25 + rnd() * .75; g.fillRect(-s / 2, -s / 3, s, s * .66); g.restore(); } g.globalAlpha = 1; };
function waves(g, y0, rows, R, bg, lines) { // 청해파
  for (let r = 0; r < rows; r++) for (let x = -R + (r % 2) * R; x < TW + R; x += R * 2) {
    const y = y0 + r * R * .55;
    for (let k = 0; k < 5; k++) { g.fillStyle = bg; g.strokeStyle = lines[k % lines.length]; g.lineWidth = 4; g.beginPath(); g.arc(x, y, R * (1 - k * .19), PI, TAU); if (!k) g.fill(); g.stroke(); }
  }
}
function branch(g, x, y, a, len, w, d) {
  const x2 = x + cos(a) * len, y2 = y + sin(a) * len;
  g.strokeStyle = '#090612'; g.lineWidth = w; g.lineCap = 'round'; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + cos(a + .35) * len * .5, y + sin(a + .35) * len * .5, x2, y2); g.stroke();
  if (d > 0) { branch(g, x2, y2, a - .35 - rnd() * .5, len * .74, w * .62, d - 1); branch(g, x2, y2, a + .3 + rnd() * .5, len * .68, w * .58, d - 1); }
  if (d < 3) for (let i = 0; i < 3; i++) blossom(g, lerp(x, x2, rnd()), lerp(y, y2, rnd()) + (rnd() - .5) * 30, 9 + rnd() * 17);
}
function blossom(g, x, y, r) {
  const c = rnd() < .6 ? '#ff5b3d' : '#ffe9dc';
  for (let i = 0; i < 5; i++) disc(g, x + cos(i * TAU / 5) * r * .72, y + sin(i * TAU / 5) * r * .72, r * .56, c);
  disc(g, x, y, r * .34, '#ffd25c');
}
function crane(g, x, y, s, a) {
  g.save(); g.translate(x, y); g.rotate(a); g.scale(s, s); g.fillStyle = '#fff6e6';
  const P = d => g.fill(new Path2D(d));
  P('M-10 0C10-40 40-85 120-96C90-70 95-62 70-48C78-46 60-32 48-30C52-24 36-14 30-12L20 4Z');
  P('M-10 0C-30-34-70-66-138-62C-106-46-110-36-84-30C-92-24-70-16-58-16C-60-8-44-2-34-2Z');
  P('M-44 6C-20-10 30-8 56 8C78 6 104-2 122 4C100 8 82 20 60 20C30 30-14 26-44 6Z');
  g.strokeStyle = '#1b0b10'; g.lineWidth = 5; g.beginPath(); g.moveTo(-40, 10); g.lineTo(-108, 30); g.moveTo(-36, 16); g.lineTo(-100, 40); g.stroke();
  disc(g, 122, 4, 8, '#e3301c'); g.restore();
}
const tMoon = paint(g => {
  seed = 11; fill(g, ['#080a2e', '#1b1c5e', '#3a2a72']);
  disc(g, TW * .66, 215, 150, '#ffd978', '#ffbf47'); disc(g, TW * .66, 215, 128, '#ffe6a3');
  flecks(g, 650, '#f6cb62');
  branch(g, -30, 640, -.62, 210, 30, 4);
  waves(g, 570, 6, 82, '#101750', ['#e9b755', '#3f6bd0', '#1b2a78']);
});
const tHanji = paint(g => {
  seed = 33; fill(g, ['#fbf1d8', '#efdcb2', '#d9b978']);
  for (let i = 0; i < 2600; i++) { g.strokeStyle = `rgba(120,82,30,${.04 + rnd() * .12})`; g.lineWidth = .6 + rnd(); const x = rnd() * TW, y = rnd() * TH, a = rnd() * TAU; g.beginPath(); g.moveTo(x, y); g.lineTo(x + cos(a) * 16, y + sin(a) * 16); g.stroke(); }
  g.globalAlpha = .16; disc(g, TW * .8, 640, 190, '#e8572f'); g.globalAlpha = .2; branch(g, -40, 760, -.5, 170, 22, 3); g.globalAlpha = 1;
  g.fillStyle = '#b32a18'; g.fillRect(TW - 74, TH - 96, 46, 46); g.fillStyle = '#fbf1d8'; g.font = '700 30px serif'; g.textAlign = 'center'; g.fillText('詩', TW - 51, TH - 62);
});
function inkTexture() {
  return paint(g => {
    g.fillStyle = '#000'; g.fillRect(0, 0, TW, TH); g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle';
    const w = TW / 14;
    $$('#poem li').forEach((l, i) => {
      const words = l.textContent.replace(/[,.]/g, '').split(' ');
      let cut = 1, best = 99;
      for (let c = 1; c < words.length; c++) { const d = abs(words.slice(0, c).join(' ').length - words.slice(c).join(' ').length); if (d < best) { best = d; cut = c; } }
      const tall = innerWidth < innerHeight;
      const cols = tall ? [words[0]] : [words.slice(0, cut).join(' '), words.slice(cut).join(' ')];
      const step = min(tall ? 92 : 44, 500 / max(...cols.map(c => c.length)));
      g.font = `700 ${min(tall ? 92 : 46, step * 1.14)}px "Gowun Batang", "Apple SD Gothic Neo", serif`;
      cols.forEach((t, n) => [...t].forEach((c, k) => { if (c !== ' ') g.fillText(c, w * (i + (tall ? .5 : n ? .71 : .29)), (tall ? 80 : 44) + k * step); }));
    });
  });
}
const tWind = paint(g => {
  seed = 7; fill(g, ['#8e1420', '#d8391f', '#ff8a3d']);
  for (let i = 0; i < 70; i++) { let x = rnd() * TW - 200, y = rnd() * TH; const L = 200 + rnd() * 600, am = 20 + rnd() * 60; g.strokeStyle = `rgba(255,238,205,${.12 + rnd() * .5})`; g.lineWidth = 2 + rnd() * 9; g.lineCap = 'round'; g.beginPath(); g.moveTo(x, y); g.bezierCurveTo(x + L * .3, y - am, x + L * .65, y + am, x + L, y - am * .4); g.arc(x + L, y - am * .4 - 22, 22, PI / 2, -PI * .9, true); g.stroke(); }
  crane(g, 560, 300, 1.7, -.22); crane(g, 1150, 190, 1.15, -.06); crane(g, 1600, 390, 1.45, -.3);
  flecks(g, 420, '#ffd56b');
  for (let i = 0; i < 60; i++) blossom(g, rnd() * TW, rnd() * TH, 5 + rnd() * 9);
});
const tScroll = paint(g => {
  seed = 23; fill(g, ['#03303a', '#0a5a5c', '#12a08c']);
  for (let i = 0; i < 46; i++) { const x = rnd() * TW, y = 60 + rnd() * 420, r = 18 + rnd() * 60; for (let k = 0; k < 4; k++) { g.strokeStyle = k % 2 ? '#7ff5d8' : '#ffd56b'; g.lineWidth = 3.5 - k * .6; g.beginPath(); g.arc(x, y, r * (1 - k * .22), 0, TAU); g.stroke(); } disc(g, x, y, r * .12, '#fff0b8'); }
  waves(g, 520, 7, 70, '#06383f', ['#ffd56b', '#2fc7ae', '#0a5a5c']);
  flecks(g, 500, '#ffe39a');
});
const tBloom = paint(g => {
  seed = 41; fill(g, ['#ff4f8b', '#a21f7a', '#3b0f5e']);
  const w = TW / 14;
  for (let i = 0; i < 14; i++) { const x = w * (i + .5);
    for (let k = 0; k < 4; k++) { const h = 600 - k * 135, ww = w * (.78 - k * .13); g.fillStyle = ['#ffb13b', '#ff5f6d', '#ffe08a', '#7b1fa2'][(k + i % 2) % 4]; g.beginPath(); g.moveTo(x, TH); g.bezierCurveTo(x - ww, TH - h * .4, x - ww * .7, TH - h, x, TH - h); g.bezierCurveTo(x + ww * .7, TH - h, x + ww, TH - h * .4, x, TH); g.fill(); g.strokeStyle = '#fff0c4'; g.lineWidth = 3; g.stroke(); }
    disc(g, x, 60, 20, '#ffe08a', '#ffb13b'); }
  flecks(g, 300, '#fff0b8');
});
const tDepth = paint(g => {
  seed = 5; fill(g, ['#161a6b', '#0e6f8e', '#d2452c', '#f2a62c'], false);
  for (let i = 0; i < 900; i++) { const u = rnd() ** .6, x = u * TW; g.strokeStyle = `rgba(255,240,200,${.08 + u * .4})`; g.lineWidth = 1 + rnd() * 3; g.beginPath(); const y = rnd() * TH; g.moveTo(x, y); g.lineTo(x, y + 20 + u * 190); g.stroke(); }
  for (let k = 0; k < 6; k++) { g.strokeStyle = '#ffe3a1'; g.lineWidth = 2 + k; g.beginPath(); for (let x = 0; x <= TW; x += 16) { const y = 640 - k * 100 + sin(x / 90 + k) * (8 + 46 * x / TW); x ? g.lineTo(x, y) : g.moveTo(x, y); } g.stroke(); }
});
const tChart = paint(g => {
  const w = TW / 14;
  for (let i = 0; i < 14; i++) { const gr = g.createLinearGradient(0, TH, 0, 0); const c = i % 2 ? ['#28354f', '#6d87ad', '#b9cbe6'] : ['#8c2313', '#e8892a', '#ffe38f']; c.forEach((s, k) => gr.addColorStop(k / 2, s)); g.fillStyle = gr; g.fillRect(i * w, 0, w + 1, TH); }
  g.strokeStyle = 'rgba(12,6,28,.55)'; g.lineWidth = 3; for (const q of [.25, .5, .75]) { g.beginPath(); g.moveTo(0, TH * (1 - q)); g.lineTo(TW, TH * (1 - q)); g.stroke(); }
});
const tPeaks = paint(g => { // 해와 달과 다섯 봉우리
  seed = 91; fill(g, ['#0a2a63', '#15498c', '#2a77a8']);
  disc(g, TW * .2, 170, 92, '#ff3d20', '#ff6a3c'); disc(g, TW * .8, 170, 92, '#fff7de', '#fff0c0');
  const peak = (x, h, w, c) => { // 바위 결이 선 뾰족한 봉우리
    const y = TH - h, L = [[x - w, TH], [x - w * .62, TH - h * .34], [x - w * .46, TH - h * .4], [x - w * .24, TH - h * .78], [x - w * .12, TH - h * .8], [x, y], [x + w * .1, TH - h * .84], [x + w * .2, TH - h * .83], [x + w * .44, TH - h * .46], [x + w * .6, TH - h * .4], [x + w, TH]];
    g.fillStyle = c; g.strokeStyle = '#f0c35a'; g.lineWidth = 7; g.lineJoin = 'round'; g.beginPath(); L.forEach((q, i) => i ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1])); g.fill(); g.stroke();
    g.save(); g.clip(); g.lineCap = 'round';
    for (let k = 0; k < 26; k++) { const u = rnd() - .5, x0 = x + u * w * .9, y0 = y + abs(u) * h * 1.1 + rnd() * h * .25; g.strokeStyle = k % 3 ? '#0b2f38' : '#7fd6a8'; g.lineWidth = 3 + rnd() * 9; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x0 + u * 70, y0 + 60 + rnd() * 150); g.stroke(); }
    g.restore(); };
  peak(TW * .15, 330, 250, '#135b62'); peak(TW * .85, 330, 250, '#135b62'); peak(TW * .31, 450, 270, '#177560'); peak(TW * .69, 450, 270, '#177560'); peak(TW * .5, 600, 330, '#1d9468');
  for (const x of [TW * .405, TW * .595]) for (let k = -3; k <= 3; k++) { g.strokeStyle = '#eafcff'; g.lineWidth = 4; g.beginPath(); g.moveTo(x + k * 5, 420); g.quadraticCurveTo(x + k * 6, 540, x + k * 13, 640); g.stroke(); }
  waves(g, 610, 5, 64, '#0b3a74', ['#fff3d6', '#2b86c5', '#0b3a74']);
  flecks(g, 260, '#ffd56b');
});

/* ───── 장면 ───── */
const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(32, 1, .1, 200);
cam.position.z = 22;
const uni = { tA: { value: tMoon }, tB: { value: tMoon }, tInk: { value: null }, ink: { value: 0 }, wr: { value: new Float32Array(14) }, mixv: { value: 0 }, time: { value: 0 }, hi: { value: new Float32Array(14) }, dim: { value: 0 }, sweep: { value: 0 } };

const N = 14, R0 = 1.75, R1 = 5, TAIL = .7, NA = 4, NR = 10, PV = (NA + 1) * (NR + 1);
const paperGeo = new THREE.BufferGeometry();
const pos = new Float32Array(N * PV * 3), uvs = new Float32Array(N * PV * 2), pid = new Float32Array(N * PV), vn = new Float32Array(N * PV), idx = [];
for (let i = 0; i < N; i++) for (let k = 0; k <= NR; k++) for (let j = 0; j <= NA; j++) {
  const v = i * PV + k * (NA + 1) + j; pid[v] = i; vn[v] = k / NR;
  if (k < NR && j < NA) idx.push(v, v + 1, v + NA + 1, v + 1, v + NA + 2, v + NA + 1);
}
paperGeo.setIndex(idx);
paperGeo.setAttribute('position', new THREE.BufferAttribute(pos, 3).setUsage(THREE.DynamicDrawUsage));
paperGeo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2).setUsage(THREE.DynamicDrawUsage));
paperGeo.setAttribute('pid', new THREE.BufferAttribute(pid, 1));
paperGeo.setAttribute('vn', new THREE.BufferAttribute(vn, 1));

const paperMat = new THREE.ShaderMaterial({ uniforms: uni, side: THREE.DoubleSide, extensions: { derivatives: true },
  vertexShader: `attribute float pid,vn; varying vec2 vU; varying vec3 vP; varying float vI,vN;
  void main(){ vU=uv; vI=pid; vN=vn; vec4 w=modelMatrix*vec4(position,1.); vP=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }`,
  fragmentShader: `uniform sampler2D tA,tB,tInk; uniform float mixv,time,dim,sweep,ink; uniform float hi[14],wr[14]; varying vec2 vU; varying vec3 vP; varying float vI,vN;
  float h(vec2 p){ return fract(sin(dot(p,vec2(12.9,78.2)))*43758.5); }
  void main(){
    vec3 c=mix(texture2D(tA,vU).rgb,texture2D(tB,vU).rgb,smoothstep(0.,1.,clamp(mixv*1.6-vU.x*.6,0.,1.)));
    vec3 n=normalize(cross(dFdx(vP),dFdy(vP))), V=normalize(cameraPosition-vP); if(dot(n,V)<0.) n=-n;
    vec3 L=normalize(vec3(-.55,.6,.65));
    float d=max(dot(n,L),0.);
    float gold=smoothstep(.18,.45,c.r-c.b)*smoothstep(.45,.75,c.g);
    float band=exp(-pow((vU.x+vU.y*.25-fract(time*.09)*2.2+.4)*7.,2.));
    vec3 col=c*(.5+.66*d);
    col+=vec3(1.,.82,.45)*gold*(pow(max(dot(reflect(-L,n),V),0.),10.)*.8+band*(.35+sweep));
    col+=vec3(.05)*band;
    col*=.93+.14*h(floor(vU*vec2(900.,320.)));
    float H=hi[int(vI+.5)];
    col*=mix(1.,.26+.74*min(H,1.),dim);
    col+=vec3(1.,.72,.3)*max(H-1.,0.)*.55*(.5+c)*(1.-ink*.8);
    col*=1.-ink*.16;
    float t=texture2D(tInk,vU).r*ink*step(1.-vU.y,wr[int(vI+.5)]*1.02);
    col=mix(col,vec3(.09,.04,.03),t*.96);
    float rim=step(.978,vN)+step(vN,.022);
    col=mix(col,vec3(1.,.8,.4)*(.7+.5*d),clamp(rim,0.,1.));
    gl_FragColor=vec4(col,1.);
  }` });

const lacquer = (a, b) => new THREE.ShaderMaterial({ uniforms: { a: { value: new THREE.Color(a) }, b: { value: new THREE.Color(b) } },
  vertexShader: `varying vec3 vN,vL; varying vec3 vP; void main(){ vL=position; vN=normalize(mat3(modelMatrix)*normal); vec4 w=modelMatrix*vec4(position,1.); vP=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }`,
  fragmentShader: `uniform vec3 a,b; varying vec3 vN,vL,vP; void main(){ vec3 n=normalize(vN),V=normalize(cameraPosition-vP),L=normalize(vec3(-.5,.6,.7));
  float d=abs(dot(n,L)); vec3 c=mix(a,b,.5+.5*sin(vL.x*90.+vL.y*3.)*.6);
  c*=.45+.7*d; c+=vec3(1.,.85,.55)*pow(max(dot(reflect(-L,n),V),0.),24.)*.9; c+=vec3(1.,.7,.35)*pow(1.-abs(dot(n,V)),3.)*.35; gl_FragColor=vec4(c,1.); }` });
const bamboo = lacquer('#8a3b17', '#c8772f'), guard = lacquer('#3a0d0a', '#7a1f12'), brass = lacquer('#c08a2a', '#ffe08a'), red = lacquer('#c2231a', '#ff5a36');

const ribGeo = new THREE.BoxGeometry(1, 1, 1).translate(0, .5, 0);
function makeFan() {
  const g = new THREE.Group(), paper = new THREE.Mesh(paperGeo, paperMat); paper.frustumCulled = false; g.add(paper);
  g.ribs = [];
  const pin = new THREE.Mesh(new THREE.SphereGeometry(.13, 16, 12), brass); pin.position.z = .4; g.add(pin);
  for (let j = 0; j <= N; j++) {
    const edge = j === 0 || j === N, r = new THREE.Group(), m = new THREE.Mesh(ribGeo, edge ? guard : bamboo); r.add(m); r.m = m; g.add(r); g.ribs.push(r);
    if (edge) { r.dots = []; for (let k = 0; k < 7; k++) { const s = new THREE.Mesh(new THREE.OctahedronGeometry(.045), brass); r.add(s); r.dots.push(s); } }
  }
  return g;
}
const rig = new THREE.Group(); scene.add(rig);
const fan = makeFan(); rig.add(fan);
const clones = Array.from({ length: 5 }, () => { const f = makeFan(); f.visible = false; rig.add(f); return f; });
const rivet = new THREE.Group();
rivet.add(new THREE.Mesh(new THREE.SphereGeometry(.15, 32, 20), brass), new THREE.Mesh(new THREE.TorusGeometry(.25, .045, 16, 48), brass), new THREE.Mesh(new THREE.TorusGeometry(.34, .014, 8, 64), brass));
for (let i = 0; i < 12; i++) { const s = new THREE.Mesh(new THREE.OctahedronGeometry(.035), red); s.position.set(cos(i / 12 * TAU) * .25, sin(i / 12 * TAU) * .25, .045); rivet.add(s); }
rig.add(rivet);
const thr = new Float32Array(36), thrGeo = new THREE.BufferGeometry(); thrGeo.setAttribute('position', new THREE.BufferAttribute(thr, 3));
const threads = new THREE.LineSegments(thrGeo, new THREE.LineBasicMaterial({ color: 0xffd56b, transparent: true })); threads.frustumCulled = false; rig.add(threads);

const S = { th: .06, len: new Float32Array(N).fill(1), gap: 0 };
function shapeFan() {
  const closed = clamp(1 - S.th / 1.2), full = 3.0 / N / 2;
  for (let i = 0; i < N; i++) {
    const r1 = R0 + (R1 - R0) * S.len[i];
    for (let k = 0; k <= NR; k++) {
      const r = R0 + (r1 - R0) * k / NR, half = S.th / N / 2;
      const amp = min(.34, sqrt(max(0, (r * full) ** 2 - (r * half) ** 2))) + .085 * r / R1;
      for (let j = 0; j <= NA; j++) {
        const t = j / NA, tt = .5 + (t - .5) * (1 - S.gap), a = S.th * ((i + tt) / N - .5), v = i * PV + k * (NA + 1) + j;
        pos[v * 3] = r * sin(a); pos[v * 3 + 1] = r * cos(a);
        pos[v * 3 + 2] = amp * (1 - abs(2 * t - 1)) + i * .016 * closed;
        uvs[v * 2] = (i + t) / N; uvs[v * 2 + 1] = (r - R0) / (R1 - R0);
      }
    }
  }
  paperGeo.attributes.position.needsUpdate = paperGeo.attributes.uv.needsUpdate = true;
  for (const f of [fan, ...clones]) f.ribs.forEach((r, j) => {
    const edge = j === 0 || j === N, a = S.th * (j / N - .5), near = min(S.len[min(j, N - 1)], S.len[max(j - 1, 0)]);
    const L = R0 + (R1 - R0) * (edge ? near : near * .93), w = (edge ? .17 : .06) * (edge ? 1 - clamp((S.th - 5.2) / .9) : 1);
    r.rotation.z = -a;
    r.position.z = edge ? (j ? N * .016 * closed + .07 : -.06) : -.035 + j * .016 * closed;
    r.m.position.y = -TAIL; r.m.scale.set(w, L + TAIL, edge ? .07 : .035);
    if (edge) r.dots.forEach((d, k) => { d.position.set(0, .2 + k * (L - .5) / 6, .045); d.visible = S.th < 5.6; });
    r.visible = !edge || w > .004;
  });
}

/* 술: 사북에 매달려 흔들리는 끈 */
const NT = 12, rope = Array.from({ length: NT }, (_, i) => ({ p: new THREE.Vector3(0, -i * .2, 0), q: new THREE.Vector3(0, -i * .2, 0) }));
const STR = 46, tGeo = new THREE.BufferGeometry(), tPos = new Float32Array((3 * (NT - 1) + STR * 3) * 6);
tGeo.setAttribute('position', new THREE.BufferAttribute(tPos, 3));
const tassel = new THREE.LineSegments(tGeo, new THREE.LineBasicMaterial({ color: 0xff4a2b })); tassel.frustumCulled = false; scene.add(tassel);
const bead = new THREE.Mesh(new THREE.SphereGeometry(1, 20, 14), brass); scene.add(bead);
const anchor = new THREE.Vector3(), tmp = new THREE.Vector3();
function updateTassel(dt, s, wind, t) {
  tassel.visible = bead.visible = cur.chart < .5;
  rivet.getWorldPosition(anchor); anchor.z += .1 * s;
  const seg = .17 * s * cur.tail;
  if (rope[0].p.distanceTo(anchor) > 2.5 * s + 1) rope.forEach((n, i) => { n.p.set(anchor.x, anchor.y - i * seg, anchor.z); n.q.copy(n.p); });
  rope.forEach((n, i) => { if (!i) return; tmp.copy(n.p).sub(n.q).multiplyScalar(.93); n.q.copy(n.p); n.p.add(tmp); n.p.y -= 14 * s * dt * dt; n.p.x += (wind * 9 * sin(t * 3 + i * .3) + .5 * sin(t * 1.3 + i)) * s * dt * dt; });
  rope[0].p.copy(anchor);
  for (let k = 0; k < 8; k++) for (let i = 1; i < NT; i++) { const a = rope[i - 1].p, b = rope[i].p; tmp.copy(b).sub(a); const d = tmp.length() || 1; tmp.multiplyScalar((d - seg) / d); if (i > 1) { tmp.multiplyScalar(.5); a.add(tmp); } b.sub(tmp); }
  let o = 0; const put = (x, y, z) => { tPos[o++] = x; tPos[o++] = y; tPos[o++] = z; };
  for (let c = -1; c <= 1; c++) for (let i = 1; i < NT; i++) { const a = rope[i - 1].p, b = rope[i].p; put(a.x + c * .018 * s, a.y, a.z); put(b.x + c * .018 * s, b.y, b.z); }
  const e = rope[NT - 1].p, pre = rope[NT - 2].p, dx = e.x - pre.x, dy = e.y - pre.y;
  for (let i = 0; i < STR; i++) { const u = i / (STR - 1) - .5, z = sin(i * 2.4) * .1 * s; let x = e.x, y = e.y, zz = e.z;
    for (let k = 1; k <= 3; k++) { const nx = e.x + u * (.12 + k * .09) * s + dx * k * 1.4 + sin(t * 2 + i + k) * .012 * s, ny = e.y + dy * k * 1.9 - (1 - u * u) * .03 * k * s, nz = e.z + z * k / 3; put(x, y, zz); put(nx, ny, nz); x = nx; y = ny; zz = nz; } }
  tGeo.attributes.position.needsUpdate = true;
  bead.position.copy(e); bead.scale.setScalar(.1 * s);
}

/* 바람에 날리는 금박과 꽃잎 */
const NP = 2600, pg = new THREE.BufferGeometry(), sd = new Float32Array(NP * 4), pp = new Float32Array(NP * 3);
for (let i = 0; i < NP * 4; i++) sd[i] = rnd();
pg.setAttribute('position', new THREE.BufferAttribute(pp, 3)); pg.setAttribute('sd', new THREE.BufferAttribute(sd, 4));
const puni = { time: uni.time, flow: { value: 0 }, wind: { value: 0 }, span: { value: new THREE.Vector2(30, 16) }, px: { value: 1 }, c1: { value: new THREE.Color('#ffd56b') }, c2: { value: new THREE.Color('#ff6a7a') } };
const parts = new THREE.Points(pg, new THREE.ShaderMaterial({ uniforms: puni, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
  vertexShader: `attribute vec4 sd; uniform float time,flow,wind,px; uniform vec2 span; uniform vec3 c1,c2; varying vec3 vC; varying float vA,vR,vS;
  void main(){ float sp=.4+sd.w;
    vec3 p; p.x=mod(sd.x*span.x+flow*sp*6.+time*.12*(sd.z-.5),span.x)-span.x*.5;
    p.y=mod(sd.y*span.y-time*(.08+.22*sd.w)+sin(p.x*.45+sd.z*6.+time*.6)*(.3+wind*1.4),span.y)-span.y*.5;
    p.z=(sd.z-.5)*14.;
    float big=step(.93-wind*.12,sd.w);
    vec4 m=modelViewMatrix*vec4(p,1.); gl_Position=projectionMatrix*m;
    gl_PointSize=px*(2.+sd.z*4.+big*(5.+wind*16.))*(20./-m.z);
    vC=mix(c1,c2,step(.6,sd.x)*big); vA=(.18+.55*sd.y)*(.55+.45*sin(time*(1.+sd.x*3.)+sd.y*30.)); vR=time*(sd.x-.5)*4.+flow*3.+sd.y*9.; vS=big*min(wind*2.,1.); }`,
  fragmentShader: `varying vec3 vC; varying float vA,vR,vS;
  void main(){ vec2 q=gl_PointCoord-.5; float c=cos(vR),s=sin(vR); q=mat2(c,-s,s,c)*q;
    float dotA=smoothstep(.5,.05,length(q)); float petal=smoothstep(.5,.42,length(q*vec2(1.,2.1)));
    float a=mix(dotA,petal,vS)*vA; if(a<.01) discard; gl_FragColor=vec4(vC*(1.+vS*.2),a*(1.+vS*.5)); }` }));
parts.frustumCulled = false; scene.add(parts);

/* 배경: 밤하늘, 달무리, 수묵 산 */
const quad = new THREE.PlaneGeometry(2, 2), ocam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
const fs = (frag, uniforms, extra) => new THREE.ShaderMaterial(Object.assign({ uniforms, depthTest: false, depthWrite: false, vertexShader: 'varying vec2 v; void main(){ v=uv; gl_Position=vec4(position.xy,0.,1.); }', fragmentShader: 'varying vec2 v;\n' + frag }, extra));
const buni = { top: { value: new THREE.Color() }, bot: { value: new THREE.Color() }, glow: { value: new THREE.Color() }, c: { value: new THREE.Vector2() }, r: { value: .3 }, moon: { value: 0 }, stars: { value: 1 }, mtn: { value: 0 }, asp: { value: 1 }, time: uni.time, sc: { value: 0 } };
const bg = new THREE.Mesh(quad, fs(`
uniform vec3 top,bot,glow; uniform vec2 c; uniform float r,moon,stars,mtn,asp,time,sc;
float h(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
float n(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y); }
float fbm(vec2 p){ return n(p)*.55+n(p*2.1)*.3+n(p*4.3)*.15; }
void main(){
  vec3 col=mix(bot,top,smoothstep(0.,1.,v.y));
  vec2 q=(v-.5)*vec2(asp,1.), d=q-c; float L=length(d);
  col+=glow*(exp(-L*L/(r*r*2.6))*.5);
  float disc=smoothstep(r,r-.004,L);
  col=mix(col, glow*(.82+.3*fbm(d*14./max(r,.1))), disc*moon);
  col+=glow*smoothstep(.006,0.,abs(L-r*1.22))*.35*moon;
  vec2 g=q*42.+vec2(0.,sc*3.); vec2 id=floor(g); float s=h(id);
  if(s>.93){ vec2 f=fract(g)-.5-(vec2(h(id+3.),h(id+7.))-.5)*.6; col+=vec3(1.,.92,.75)*smoothstep(.09,0.,length(f))*stars*(.4+.6*sin(time*(1.+s*4.)+s*90.))*(1.-disc*moon); }
  col+=glow*fbm(vec2(q.x*1.6-time*.025,q.y*4.5+sc*.4))*.11*smoothstep(.7,0.,v.y);
  for(int i=0;i<3;i++){ float k=float(i); float y=-.2-k*.11+(fbm(vec2(q.x*(2.1+k*.8)+k*7.+sc*(.05+k*.04),k))-.5)*(.34-k*.07);
    col=mix(col, mix(bot,top,.2)*(.75-k*.22)+glow*.04, smoothstep(.003,-.003,q.y-y)*mtn*(.55+k*.2)*smoothstep(y-.3,y,q.y+.02*k)); }
  gl_FragColor=vec4(col,1.);
}`, buni));
const bgScene = new THREE.Scene(); bg.frustumCulled = false; bgScene.add(bg);

/* 빛 번짐 */
const rtO = { depthBuffer: false };
const main = new THREE.WebGLRenderTarget(4, 4, { samples: 4 }), b1 = new THREE.WebGLRenderTarget(4, 4, rtO), b2 = new THREE.WebGLRenderTarget(4, 4, rtO), b3 = new THREE.WebGLRenderTarget(4, 4, rtO), b4 = new THREE.WebGLRenderTarget(4, 4, rtO);
const bright = fs('uniform sampler2D t; void main(){ vec3 c=texture2D(t,v).rgb; float l=max(c.r,max(c.g,c.b)); gl_FragColor=vec4(c*smoothstep(.68,1.05,l),1.); }', { t: { value: null } });
const blur = fs('uniform sampler2D t; uniform vec2 d; void main(){ vec3 c=texture2D(t,v).rgb*.227; c+=(texture2D(t,v+d*1.385).rgb+texture2D(t,v-d*1.385).rgb)*.316; c+=(texture2D(t,v+d*3.231).rgb+texture2D(t,v-d*3.231).rgb)*.07; gl_FragColor=vec4(c,1.); }', { t: { value: null }, d: { value: new THREE.Vector2() } });
const comp = fs(`uniform sampler2D t,a,b; uniform float k,time; void main(){ vec3 c=texture2D(t,v).rgb+(texture2D(a,v).rgb*.75+texture2D(b,v).rgb*.9)*k;
  vec2 q=v-.5; c*=1.-dot(q,q)*.55; c+=(fract(sin(dot(v*913.+fract(time),vec2(12.9,78.2)))*43758.5)-.5)*.028; gl_FragColor=vec4(c,1.); }`, { t: { value: main.texture }, a: { value: b2.texture }, b: { value: b4.texture }, k: { value: .6 }, time: uni.time });
const post = new THREE.Mesh(quad, bright), postScene = new THREE.Scene(); post.frustumCulled = false; postScene.add(post);
const pass = (m, target) => { post.material = m; renderer.setRenderTarget(target); renderer.render(postScene, ocam); };


const ONES_ = new Array(14).fill(1);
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

})();
