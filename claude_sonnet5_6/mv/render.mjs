// 실행: node render.mjs sheet 1.2,5,9   (시각별 정지 화면)  |  node render.mjs video  |  node render.mjs thumb 32.5
import { spawn } from 'node:child_process';
import { writeFileSync, mkdirSync } from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';
const here = fileURLToPath(new URL('.', import.meta.url)), work = here + 'work/'; mkdirSync(work, { recursive: true });
const mode = process.argv[2] || 'video', port = 9360;
const ch = spawn('/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', ['--headless=new', `--remote-debugging-port=${port}`, `--user-data-dir=${work}chrome`, '--no-first-run', '--use-angle=metal', '--enable-gpu', '--allow-file-access-from-files', 'about:blank'], { stdio: 'ignore' });
const sleep = ms => new Promise(r => setTimeout(r, ms));
try {
  let list; for (let i = 0; i < 60; i++) { await sleep(250); try { list = await (await fetch(`http://127.0.0.1:${port}/json/list`)).json(); if (list.some(t => t.type === 'page')) break; } catch {} }
  const ws = new WebSocket(list.find(t => t.type === 'page').webSocketDebuggerUrl); await new Promise(r => ws.onopen = r);
  let id = 0; const wait = new Map(), errs = [];
  ws.onmessage = e => { const m = JSON.parse(e.data); if (m.id) wait.get(m.id)?.(m); else if (m.method === 'Runtime.exceptionThrown') errs.push(m.params.exceptionDetails.exception?.description); };
  const send = (method, params = {}) => new Promise(r => { wait.set(++id, r); ws.send(JSON.stringify({ id, method, params })); });
  const ev = async x => (await send('Runtime.evaluate', { expression: x, awaitPromise: true, returnByValue: true })).result?.result?.value;
  await send('Runtime.enable'); await send('Page.enable');
  await send('Page.navigate', { url: pathToFileURL(here + 'film.html').href }); await sleep(2500);
  const fonts = await ev('window.ready');
  if (!fonts || errs.length) throw new Error('준비 실패: 글꼴 ' + fonts + ' ' + errs.join('\n'));
  const grab = async n => Buffer.from((await ev(`frame(${n})`)).split(',')[1], 'base64');
  if (mode === 'thumb') {
    // 유튜브 썸네일: 절정 장면을 조금 물러서 아래로 내려 찍고, 위에 이름을 얹는다
    await ev('cam.setViewOffset(2560, 1440, -90, -250, 2740, 1541)');
    const out = here + '../youtube/';
    writeFileSync(out + 'thumbnail-bg.jpg', await grab(Math.round(Number(process.argv[3] || 32.5) * 30)));
    await send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 720, deviceScaleFactor: 1, mobile: false });
    await send('Page.navigate', { url: pathToFileURL(out + 'thumbnail.html').href }); await sleep(2500);
    if (!await ev("document.fonts.ready.then(() => document.fonts.check(\"italic 700 220px 'Cormorant Garamond'\"))")) throw new Error('글꼴 없음');
    const shot = await send('Page.captureScreenshot', { format: 'jpeg', quality: 93 });
    writeFileSync(out + 'Sonnet-5.6-Fan-youtube-thumbnail.jpg', Buffer.from(shot.result.data, 'base64'));
  } else if (mode === 'sheet') {
    for (const t of process.argv[3].split(',').map(Number)) writeFileSync(`${work}f-${t}.jpg`, await grab(Math.round(t * 30)));
  } else {
    const ff = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', '30', '-i', '-', '-i', work + 'fan.wav', '-vf', 'scale=1920:1080:flags=lanczos:in_range=pc:out_range=tv:out_color_matrix=bt709,format=yuv420p', '-color_range', 'tv', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-af', 'volume=3.2dB,alimiter=limit=0.7:level=false', '-ar', '48000', '-c:v', 'libx264', '-preset', 'slow', '-crf', '17', '-c:a', 'aac', '-b:a', '256k', '-shortest', '-movflags', '+faststart', here + '../Sonnet-5.6-Fan.mp4'], { stdio: ['pipe', 'inherit', 'inherit'] });
    for (let n = 0; n < 43 * 30; n++) { const b = await grab(n); if (!ff.stdin.write(b)) await new Promise(r => ff.stdin.once('drain', r)); if (n % 300 === 0) console.log('frame', n); }
    ff.stdin.end(); await new Promise((ok, no) => ff.on('close', c => c ? no(new Error('ffmpeg ' + c)) : ok()));
  }
  if (errs.length) console.log('errors', errs.slice(0, 3));
  ws.close();
} finally { ch.kill(); }
