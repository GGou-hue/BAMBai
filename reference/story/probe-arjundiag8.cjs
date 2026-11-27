// diag8: wrap fetch/XHR to find the pending request blocking the mission preload
const { chromium } = require('playwright-core');
(async () => {
  const b = await chromium.launchPersistentContext('reference/story/.edge-profile5', { channel: 'msedge', headless: true, viewport: { width: 800, height: 450 } });
  const p = b.pages()[0] || await b.newPage();
  await p.addInitScript(() => {
    window.__fetchLog = [];
    const of = window.fetch;
    window.fetch = async (...a) => {
      const url = String(a[0]?.url ?? a[0]).slice(-70);
      const t0 = performance.now();
      window.__fetchLog.push({ url, t0, done: false });
      try { const r = await of(...a); window.__fetchLog[window.__fetchLog.length - 1].ms = Math.round(performance.now() - t0); window.__fetchLog[window.__fetchLog.length - 1].done = true; return r; }
      catch (e) { window.__fetchLog[window.__fetchLog.length - 1].err = String(e).slice(0, 60); throw e; }
    };
  });
  const t0 = Date.now();
  const log = (s) => console.log('[' + Math.round((Date.now() - t0) / 1000) + 's] ' + s);
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  await p.goto('http://localhost:5173/?who=arjun', { waitUntil: 'commit', timeout: 60000 });
  for (let i = 0; i < 90; i++) {
    await sleep(2000);
    await p.evaluate(() => {
      const g = window.__game;
      if (g && g.player) (document.querySelector('[data-a=play]') || document.querySelector('.nu-play'))?.click();
      document.querySelector('#nu-story-card')?.click();
    });
    if (await p.evaluate(() => window.__ready === true)) { log('ready @' + (i + 1) * 2 + 's'); break; }
  }
  for (let i = 0; i < 10; i++) {
    await sleep(10000);
    const st = await p.evaluate(() => ({
      cur: window.__game?.story?.current?.id ?? null,
      step: window.__game?.story?.step ?? null,
      pending: (window.__fetchLog ?? []).filter((f) => !f.done).map((f) => f.url + ' @' + Math.round(performance.now() - f.t0) + 'ms'),
      slow: (window.__fetchLog ?? []).filter((f) => f.done && f.ms > 5000).map((f) => f.url + ' ' + f.ms + 'ms'),
    }));
    log(JSON.stringify(st));
    if (st.step !== null && st.step > 0) break;
  }
  await b.close();
})().catch(e => { console.error('FATAL', String(e).slice(0, 300)); process.exit(1); });
