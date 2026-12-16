// 깜빡을 MP4로 뽑는다. 로컬 서버(8781)가 떠 있어야 한다.
// 사용: node studio/capture.cjs <playwright-core 경로> [fps=60]
const [, , pw, fpsArg] = process.argv, { chromium } = require(pw), fs = require('fs'), path = require('path'), { spawn } = require('child_process');
const FPS = +fpsArg || 60, DUR = 52, root = path.join(__dirname, '..'), work = path.join(__dirname, 'work');
(async () => {
  fs.mkdirSync(work, { recursive: true });
  const browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--enable-gpu', '--use-angle=metal', '--ignore-gpu-blocklist', '--disable-background-timer-throttling'] });
  try {
    const p = await browser.newPage({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1 });
    let failed = false; p.on('pageerror', e => { console.error(e); failed = true; });
    await p.goto('http://localhost:8781/claude_fable5_2/index.html');
    await p.addStyleTag({ content: '#frame{position:fixed!important;inset:0;width:1920px!important;height:1080px;border:0!important}#veil,#controls{display:none!important}' });
    await p.waitForFunction(() => window.MV && MV.buffer, null, { timeout: 60000 });
    await p.waitForFunction(() => document.querySelector('#gl').width === 1920, null, { timeout: 10000 });
    fs.writeFileSync(path.join(work, 'score.wav'), Buffer.from(await p.evaluate(() => MV.wav()), 'base64'));
    const out = spawn('ffmpeg', ['-loglevel', 'error', '-y', '-f', 'image2pipe', '-framerate', String(FPS), '-i', '-', '-i', path.join(work, 'score.wav'), '-map', '0:v', '-map', '1:a',
      '-vf', 'scale=in_range=full:out_range=limited:out_color_matrix=bt709,format=yuv420p', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709',
      '-c:v', 'libx264', '-preset', 'slow', '-crf', '15', '-c:a', 'aac', '-b:a', '320k', '-movflags', '+faststart', '-shortest', path.join(root, 'Fable-5.2-BLINK.mp4')], { stdio: ['pipe', 'ignore', 'inherit'] });
    const st = Date.now(), N = DUR * FPS;
    for (let i = 0; i < N; i++) {
      const b = Buffer.from(await p.evaluate(t => MV.shot(t), i / FPS), 'base64'); if (failed) throw Error('render failed');
      if (!out.stdin.write(b)) await new Promise(r => out.stdin.once('drain', r));
      if (i % 300 === 0) console.log(i + '/' + N, ((Date.now() - st) / 1000).toFixed(1) + 's');
    }
    out.stdin.end(); await new Promise((res, rej) => out.on('exit', c => c ? rej(c) : res()));
    console.log('done', ((Date.now() - st) / 1000).toFixed(1) + 's');
  } finally { await browser.close(); }
})();
