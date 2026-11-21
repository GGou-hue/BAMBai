// Probe 54: capture the ACTUAL main.js response the browser gets at boot
const { chromium } = require('playwright-core');
const URL = process.env.PROBE_URL || 'http://localhost:5173/?who=arjun';
(async () => {
  const b = await chromium.launchPersistentContext('reference/story/.edge-profile3', { channel: 'msedge', headless: true, viewport: { width: 800, height: 450 } });
  const p = b.pages()[0] || await b.newPage();
  const mainjs = [];
  p.on('response', async (r) => {
    if (/main\.js/.test(r.url())) {
      try {
        const t = await r.text();
        mainjs.push(r.url().slice(-50) + ' status=' + r.status() + ' len=' + t.length + ' hasDebug=' + t.includes('wire-debug') + ' hasStaged=' + t.includes('__stagedLoader'));
      } catch (e) { mainjs.push(r.url().slice(-50) + ' status=' + r.status() + ' body-err'); }
    }
  });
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
  for (const m of mainjs) console.log('MAINJS: ' + m);
  await sleep(1500);
  const chk = await p.evaluate(() => ({ staged: typeof window.__stagedLoader, tl: typeof window.__trainsLite }));
  console.log('handles: ' + JSON.stringify(chk));
  await b.close();
})().catch(e => { console.error('FATAL', String(e).slice(0, 300)); process.exit(1); });
