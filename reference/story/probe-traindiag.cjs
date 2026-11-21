// Probe 48: why is trainsLite missing? capture console + module errors
const { chromium } = require('playwright-core');
const URL = process.env.PROBE_URL || 'http://localhost:5173/?who=arjun';
(async () => {
  const b = await chromium.launchPersistentContext('reference/story/.edge-profile', { channel: 'msedge', headless: true, viewport: { width: 800, height: 450 } });
  const p = b.pages()[0] || await b.newPage();
  const logs = [];
  p.on('console', (m) => { const t = m.text(); if (/trainsLite|train|error|fail/i.test(t)) logs.push(t.slice(0, 160)); });
  p.on('pageerror', (e) => logs.push('PAGEERROR: ' + String(e).slice(0, 200)));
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
  await sleep(3000);
  const chk = await p.evaluate(() => ({
    trainsLite: typeof window.__trainsLite,
    seaTraffic: typeof window.__seaTraffic,
    deliveryJobs: typeof window.__deliveryJobs,
  }));
  console.log('handles: ' + JSON.stringify(chk));
  console.log('console hits:\n' + (logs.slice(0, 10).join('\n') || '(none)'));
  await b.close();
})().catch(e => { console.error('FATAL', String(e).slice(0, 300)); process.exit(1); });
