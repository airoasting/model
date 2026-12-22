const [, , pw, mb, ...ts] = process.argv, { chromium } = require(pw), fs = require('fs'), path = require('path');
(async () => {
  const browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--enable-gpu', '--use-angle=metal', '--ignore-gpu-blocklist'] });
  const p = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
  const errs = []; p.on('pageerror', e => errs.push(String(e)));
  await p.goto('http://localhost:8781/claude_opus5_5/mv/web/index.html');
  await p.waitForFunction(() => window.MV, null, { timeout: 20000 }).catch(() => {});
  if (errs.length) { console.log(errs.join('\n').slice(0, 6000)); await browser.close(); return; }
  await p.evaluate(m => MV.setMB(+m), mb);
  for (const t of ts) { const st = Date.now(); const b = await p.evaluate(t => MV.shot(+t, .92), t); fs.writeFileSync(path.join(__dirname, 'work', `m_${(+t).toFixed(2)}.jpg`), Buffer.from(b, 'base64')); console.log(t, Date.now() - st, 'ms'); }
  await browser.close();
})();
