// Probe 49: full console capture during boot
const { chromium } = require('playwright-core');
const URL = process.env.PROBE_URL || 'http://localhost:5173/?who=arjun';
(async () => {
  const b = await chromium.launchPersistentContext('reference/story/.edge-profile', { channel: 'msedge', headless: true, viewport: { width: 800, height: 450 } });
  const p = b.pages()[0] || await b.newPage();
  const logs = [];
  p.on('console', (m) => logs.push(m.type().slice(0, 4) + ': ' + m.text().slice(0, 180)));
  p.on('pageerror', (e) => logs.push('PAGEERROR: ' + String(e).slice(0, 300)));
  p.on('requestfailed', (r) => logs.push('REQFAIL: ' + r.url().slice(-80) + ' ' + (r.failure()?.errorText || '')));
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
  await sleep(2500);
  const chk = await p.evaluate(() => ({ main: typeof window.__mainBooted, tl: typeof window.__trainsLite, st: typeof window.__seaTraffic }));
  console.log('handles: ' + JSON.stringify(chk));
  console.log('--- console (' + logs.length + '):');
  const fs2 = require('fs');
  fs2.writeFileSync('reference/story/tmp-console.log', logs.join('\n'));
  console.log('wrote ' + logs.length + ' logs');
  await b.close();
})().catch(e => { console.error('FATAL', String(e).slice(0, 300)); process.exit(1); });
