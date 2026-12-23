// 소개 페이지(../index.html)에서 부채 엔진만 뽑아 engine.js를 만든다
import { readFileSync, writeFileSync } from 'node:fs';
const s = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const cut = (a, b) => s.slice(s.indexOf(a), s.indexOf(b));
let e = cut('const TW = 2048', 'let W = 1, H = 1, port');
// 영상에는 글자를 넣지 않는다: 시 구절이 적힌 그림을 물결과 금박 그림으로 바꾼다
const a = e.indexOf('const tScroll = paint'), b = e.indexOf('const tBloom = paint');
e = e.slice(0, a) + `const tScroll = paint(g => {
  seed = 23; fill(g, ['#03303a', '#0a5a5c', '#12a08c']);
  for (let i = 0; i < 46; i++) { const x = rnd() * TW, y = 60 + rnd() * 420, r = 18 + rnd() * 60; for (let k = 0; k < 4; k++) { g.strokeStyle = k % 2 ? '#7ff5d8' : '#ffd56b'; g.lineWidth = 3.5 - k * .6; g.beginPath(); g.arc(x, y, r * (1 - k * .22), 0, TAU); g.stroke(); } disc(g, x, y, r * .12, '#fff0b8'); }
  waves(g, 520, 7, 70, '#06383f', ['#ffd56b', '#2fc7ae', '#0a5a5c']);
  flecks(g, 500, '#ffe39a');
});
` + e.slice(b);
const head = `// build.mjs가 만든 파일. 고칠 것은 director.js
(() => {
'use strict';
const $ = s => document.querySelector(s), $$ = () => [];
const { PI, sin, cos, min, max, abs, sqrt, floor, round } = Math, TAU = PI * 2;
const clamp = (v, a = 0, b = 1) => max(a, min(b, v)), lerp = (a, b, t) => a + (b - a) * t;
const ease = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const renderer = new THREE.WebGLRenderer({ canvas: $('#gl'), antialias: false, preserveDrawingBuffer: true });
renderer.outputColorSpace = THREE.LinearSRGBColorSpace; renderer.autoClear = false;
`;
const dir = readFileSync(new URL('director.js', import.meta.url), 'utf8');
writeFileSync(new URL('film.js', import.meta.url), head + e + '\nconst ONES_ = new Array(14).fill(1);\n' + dir + '\n})();\n');
console.log('film.js ok');
