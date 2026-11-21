// Minimal: waitForFunction raf vs interval polling
const { chromium } = require('playwright-core');
(async () => {
  const b = await chromium.launchPersistentContext('reference/story/.edge-profile', { channel: 'msedge', headless: true, viewport: { width: 1280, height: 720 } });
  const p = b.pages()[0] || await b.newPage();
  await p.goto(process.env.PROBE_URL || 'http://localhost:5173/?who=arjun', { waitUntil: 'commit', timeout: 60000 });
  console.log('committed; testing raf-poll waitForFunction (15s cap)...');
  const t0 = Date.now();
  const r1 = await p.waitForFunction('window.__game !== undefined', null, { timeout: 15000 }).then(() => 'raf: resolved ' + Math.round((Date.now() - t0) / 1000) + 's').catch((e) => 'raf: TIMEOUT ' + Math.round((Date.now() - t0) / 1000) + 's');
  console.log(r1);
  const t1 = Date.now();
  const r2 = await p.waitForFunction('window.__game !== undefined', null, { timeout: 15000, polling: 500 }).then(() => 'interval: resolved ' + Math.round((Date.now() - t1) / 1000) + 's').catch(() => 'interval: TIMEOUT');
  console.log(r2);
  await b.close();
})().catch((e) => { console.error('FATAL', String(e).slice(0, 200)); process.exit(1); });
