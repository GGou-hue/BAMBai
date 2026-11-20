// Boot timing probe: run until title (window.__boot.total recorded), log all
// city/physics/walk lines so the deterministic counts can be verified.
const { chromium } = require('playwright-core');

(async () => {
  const b = await chromium.launch({ channel: 'msedge', headless: true });
  const p = await b.newPage({ viewport: { width: 1280, height: 720 } });
  const t0 = Date.now();
  const at = () => '[' + Math.round((Date.now() - t0) / 1000) + 's]';
  let errs = 0;
  p.on('pageerror', (e) => { errs++; console.log(at(), 'PAGEERROR:', String(e).slice(0, 300)); });
  p.on('console', (m) => {
    const t = m.text();
    if (/\[city\]|\[physics\]|\[walks\]|\[life\]|\[boot\]|\[atlas\]|\[trace\]|stale/.test(t)) console.log(at(), 'console:', t.slice(0, 220));
  });

  await p.goto('http://localhost:5173/', { waitUntil: 'commit', timeout: 60000 });

  let total = 0;
  for (let i = 0; i < 400; i++) { // up to 20 min
    await p.waitForTimeout(3000);
    try { total = await p.evaluate(() => (window.__boot && window.__boot.total) || 0); } catch { }
    if (total > 0) break;
  }
  console.log(at(), 'BOOT total:', total, 'ms, pageerrors:', errs);
  await b.close();
  process.exit(total > 0 && errs === 0 ? 0 : 2);
})().catch((e) => { console.error('FATAL', e); process.exit(1); });
