// Probe 51: test whether dynamic imports resolve in the live page at all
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
  // can the page import a module right now?
  const imp = await p.evaluate(async () => {
    const race = (pr, ms) => Promise.race([pr, new Promise((r) => setTimeout(() => r('TIMEOUT'), ms))]);
    const a = await race(import('/vendor/story-state.js').then(() => 'ok').catch((e) => 'err:' + e.message), 8000);
    const c = await race(import('/src/sea-traffic.js').then(() => 'ok').catch((e) => 'err:' + e.message), 8000);
    return { storyState: a, seaTraffic: c };
  });
  console.log('in-page imports: ' + JSON.stringify(imp));
  await b.close();
})().catch(e => { console.error('FATAL', String(e).slice(0, 300)); process.exit(1); });
