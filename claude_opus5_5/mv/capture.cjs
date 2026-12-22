// 「획」을 MP4로 뽑는다. 로컬 서버(8781)가 떠 있어야 한다.
// 사용: node capture.cjs <playwright-core 경로> [fps=60] [모션블러 표본=4] [출력 파일]
const [, , pw, fpsArg, mbArg, outArg] = process.argv, { chromium } = require(pw), fs = require('fs'), path = require('path'), { spawn } = require('child_process');
const FPS = +fpsArg || 60, MBN = +mbArg || 4, DUR = 47, root = path.join(__dirname, '..');
const OUT = outArg || path.join(root, 'Opus-5.5-MV.mp4');
(async () => {
  const browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--enable-gpu', '--use-angle=metal', '--ignore-gpu-blocklist', '--disable-background-timer-throttling'] });
  try {
    const p = await browser.newPage({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1 });
    let failed = false; p.on('pageerror', e => { console.error(e); failed = true; });
    await p.goto('http://localhost:8781/claude_opus5_5/mv/web/index.html');
    await p.waitForFunction(() => window.MV, null, { timeout: 30000 });
    await p.evaluate(m => MV.setMB(m), MBN);
    const out = spawn('ffmpeg', ['-loglevel', 'error', '-y', '-f', 'image2pipe', '-framerate', String(FPS), '-i', '-', '-i', path.join(__dirname, 'audio', 'opus_orchestra.wav'), '-map', '0:v', '-map', '1:a',
      '-vf', 'scale=in_range=full:out_range=limited:out_color_matrix=bt709,format=yuv420p', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709',
      '-c:v', 'libx264', '-preset', 'slow', '-crf', '16', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-colorspace', 'bt709', '-c:a', 'aac', '-b:a', '320k', '-movflags', '+faststart', '-shortest', OUT], { stdio: ['pipe', 'ignore', 'inherit'] });
    const st = Date.now(), N = Math.round(DUR * FPS);
    for (let i = 0; i < N; i++) {
      const b = Buffer.from(await p.evaluate(t => MV.shot(t, .96), i / FPS), 'base64'); if (failed) throw Error('render failed');
      if (!out.stdin.write(b)) await new Promise(r => out.stdin.once('drain', r));
      if (i % 300 === 0) console.log(i + '/' + N, ((Date.now() - st) / 1000).toFixed(1) + 's');
    }
    out.stdin.end(); await new Promise((res, rej) => out.on('exit', c => c ? rej(c) : res()));
    console.log('done', ((Date.now() - st) / 1000).toFixed(1) + 's');
  } finally { await browser.close(); }
})();
