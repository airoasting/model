// 지정한 시각의 정지 화면을 뽑는다. 로컬 서버(8781)가 떠 있어야 한다.
// 사용: node stills.cjs <playwright-core 경로> 1.2 4.5 ... (rs=1)
const [, , pw, ...ts] = process.argv, { chromium } = require(pw), fs = require('fs'), path = require('path');
(async () => {
  const out = path.join(__dirname, 'work'); fs.mkdirSync(out, { recursive: true });
  const browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--enable-gpu', '--use-angle=metal', '--ignore-gpu-blocklist'] });
  const p = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
  const errs = []; p.on('pageerror', e => errs.push(String(e))); p.on('console', m => { if (m.type() === 'error' && !m.text().includes('Failed to load resource')) errs.push(m.text()); });
  await p.goto('http://localhost:8781/claude_opus5_5/mv/web/index.html');
  await p.waitForFunction(() => window.MV, null, { timeout: 20000 }).catch(() => {});
  if (errs.length) { console.log(errs.join('\n').slice(0, 6000)); await browser.close(); return; }
  for (const t of ts) {
    const st = Date.now();
    const b = await p.evaluate(t => MV.shot(+t, .9), t);
    fs.writeFileSync(path.join(out, `s_${(+t).toFixed(2)}.jpg`), Buffer.from(b, 'base64'));
    console.log(t, (Date.now() - st) + 'ms');
  }
  if (errs.length) console.log(errs.join('\n').slice(0, 3000));
  await browser.close();
})();
