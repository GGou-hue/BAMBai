// Probe 52: resource timeline — was story-state.js ever requested? how many boots?
const { chromium } = require('playwright-core');
const URL = process.env.PROBE_URL || 'http://localhost:5173/?who=arjun';
(async () => {
  const b = await chromium.launchPersistentContext('reference/story/.edge-profile', { channel: 'msedge', headless: true, viewport: { width: 800, height: 450 } });
  const p = b.pages()[0] || await b.newPage();
  const poll = async (fn, timeoutMs, everyMs = 1500) => {
    const end = Date.now() + timeoutMs;
    while (Date.now() < end) {
      try { const v = await p.evaluate(fn); if (v) return v; } catch { }
      await new Promise((r) => setTimeout(r, everyMs));
    }
    return null;
  };
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  await p.goto(URL, { waitUntil: 'commit', timeout: 60000 });
  const booted = await poll(() => {
    const g = window.__game;
    if (!g || !g.player) return false;
    (document.querySelector('[data-a=play]') || document.querySelector('.nu-play'))?.click();
    return !g.locked && !g.paused;
  }, 420000, 2000);
  console.log('booted: ' + !!booted);
  await p.evaluate(() => { window.__probeToken = 1; setInterval(() => { const g = window.__game; if (g) { g.locked = false; g.paused = false; } }, 400); document.querySelector('#nu-story-card')?.click(); });
  await sleep(2000);
  const res = await p.evaluate(() => {
    const es = performance.getEntriesByType('resource').filter((e) => /main\.js|story-state|sea-traffic|delivery-jobs|trains-lite|signature-mech/.test(e.name));
    return es.map((e) => e.name.slice(-40) + ' @' + Math.round(e.startTime / 1000) + 's dur=' + Math.round(e.duration / 1000) + 's size=' + e.transferSize);
  });
  for (const r of res) console.log(r);
  const nav = await p.evaluate(() => performance.getEntriesByType('navigation').map((n) => n.name.slice(-30) + ' start=' + Math.round(n.startTime / 1000)));
  console.log('nav: ' + JSON.stringify(nav));
  await b.close();
})().catch(e => { console.error('FATAL', String(e).slice(0, 300)); process.exit(1); });
