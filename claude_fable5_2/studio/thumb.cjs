// 유튜브 썸네일(1280x720). 나무 장면을 어둡게 깔고 그 위에 'Fable 5.2'가 맞춰진 순간을 겹친다.
// 사용: node studio/thumb.cjs <playwright-core 경로>
const { chromium } = require(process.argv[2]), fs = require('fs'), path = require('path');
(async () => {
  const browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--enable-gpu', '--use-angle=metal', '--ignore-gpu-blocklist'] });
  try {
    const p = await browser.newPage({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1 });
    await p.goto('http://localhost:8781/claude_fable5_2/index.html');
    await p.addStyleTag({ content: '#frame{position:fixed!important;inset:0;width:1920px!important;height:1080px;border:0!important}#veil,#controls{display:none!important}' });
    await p.waitForFunction(() => window.MV && MV.buffer && document.querySelector('#gl').width === 1920, null, { timeout: 60000 });
    const data = await p.evaluate(async () => {
      const load = b => new Promise(r => { const i = new Image(); i.onload = () => r(i); i.src = 'data:image/jpeg;base64,' + b; });
      const bg = await load(MV.shot(31.6, .98)), title = await load(MV.shot(45.05, .98));
      const cv = document.createElement('canvas'); cv.width = 1280; cv.height = 720; const x = cv.getContext('2d');
      x.filter = 'brightness(.85) saturate(1.35) contrast(1.1)'; x.drawImage(bg, -160, -90, 1600, 900);
      const g = x.createRadialGradient(640, 360, 80, 640, 360, 640); g.addColorStop(0, 'rgba(4,4,10,.5)'); g.addColorStop(1, 'rgba(4,4,10,0)'); x.filter = 'none'; x.fillStyle = g; x.fillRect(0, 0, 1280, 720);
      x.globalCompositeOperation = 'lighter'; x.filter = 'contrast(1.35) brightness(1.5)'; x.drawImage(title, -32, -18, 1344, 756);
      x.filter = 'contrast(1.6) blur(16px)'; x.globalAlpha = .45; x.drawImage(title, -32, -18, 1344, 756);
      return cv.toDataURL('image/jpeg', .93).split(',')[1];
    });
    fs.writeFileSync(path.join(__dirname, '..', 'Fable-5.2-BLINK-thumbnail.jpg'), Buffer.from(data, 'base64'));
  } finally { await browser.close(); }
})();
