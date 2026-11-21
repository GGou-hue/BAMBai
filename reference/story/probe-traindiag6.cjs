// Probe 53: what does the PAGE actually receive for main.js? any service workers?
const { chromium } = require('playwright-core');
const URL = process.env.PROBE_URL || 'http://localhost:5173/?who=arjun';
(async () => {
  const b = await chromium.launchPersistentContext('reference/story/.edge-profile3', { channel: 'msedge', headless: true, viewport: { width: 800, height: 450 } });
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
  const chk = await p.evaluate(async () => {
    const t = await (await fetch('/src/main.js', { cache: 'no-store' })).text();
    const h = await (await fetch('/', { cache: 'no-store' })).text();
    const scripts = [...h.matchAll(/<script[^>]*src="([^"]+)"[^>]*>/g)].map((m) => m[1]);
    const sws = navigator.serviceWorker ? await navigator.serviceWorker.getRegistrations() : [];
    return {
      mainHasWireDebug: t.includes('wire-debug'),
      mainHasTrains: t.includes('trains-lite'),
      mainLen: t.length,
      pageScripts: scripts,
      indexHasMain: h.includes('src="/src/main.js"'),
      swCount: sws.length,
      swScopes: sws.map((s) => s.scope),
    };
  });
  console.log('in-page fetch: ' + JSON.stringify(chk));
  await b.close();
})().catch(e => { console.error('FATAL', String(e).slice(0, 300)); process.exit(1); });
