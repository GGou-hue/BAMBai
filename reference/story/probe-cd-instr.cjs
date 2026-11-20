// Run boot until the grass-lawn log appears, then exit (measures Cd internals).
const { chromium } = require('playwright-core');

(async () => {
  const b = await chromium.launch({ channel: 'msedge', headless: true });
  const p = await b.newPage({ viewport: { width: 1280, height: 720 } });
  const t0 = Date.now();
  const at = () => '[' + Math.round((Date.now() - t0) / 1000) + 's]';
  p.on('console', (m) => {
    const t = m.text();
    if (/\[cd|\[city\] grass|\[city\] stray/.test(t)) console.log(at(), 'console:', t.slice(0, 260));
    if (t.includes('[city] grass lawn')) { console.log(at(), 'DONE'); b.close(); process.exit(0); }
  });
  await p.goto('http://localhost:5173/', { waitUntil: 'commit', timeout: 60000 });
  for (let i = 0; i < 250; i++) { // up to ~12.5 min
    await p.waitForTimeout(3000);
  }
  console.log(at(), 'TIMEOUT');
  await b.close(); process.exit(2);
})().catch((e) => { console.error('FATAL', e); process.exit(1); });
