// diag5: catch silent rejections — hook unhandledrejection + wrap story.run
const { chromium } = require('playwright-core');
(async () => {
  const b = await chromium.launchPersistentContext('reference/story/.edge-profile5', { channel: 'msedge', headless: true, viewport: { width: 800, height: 450 } });
  const p = b.pages()[0] || await b.newPage();
  const errs = [];
  p.on('pageerror', (e) => errs.push('PAGEERR: ' + String(e).slice(0, 300)));
  p.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning') errs.push(m.type() + ': ' + m.text().slice(0, 250)); });
  await p.addInitScript(() => {
    addEventListener('unhandledrejection', (e) => {
      const r = e.reason;
      (window.__rej = window.__rej || []).push(String(r?.stack || r?.message || r).slice(0, 400));
    });
  });
  const t0 = Date.now();
  const log = (s) => console.log('[' + Math.round((Date.now() - t0) / 1000) + 's] ' + s);
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  await p.goto('http://localhost:5173/?who=arjun', { waitUntil: 'commit', timeout: 60000 });
  for (let i = 0; i < 80; i++) {
    await sleep(2500);
    await p.evaluate(() => {
      const g = window.__game;
      if (g && g.player) (document.querySelector('[data-a=play]') || document.querySelector('.nu-play'))?.click();
      document.querySelector('#nu-story-card')?.click();
    });
    if (await p.evaluate(() => window.__ready === true)) { log('ready @' + (i + 1) * 2.5 + 's'); break; }
  }
  await sleep(15000);
  const st = await p.evaluate(() => ({
    rej: window.__rej ?? null,
    cur: window.__game?.story?.current?.id ?? null,
    step: window.__game?.story?.step ?? null,
    pos: window.__game?.playerPos ? { x: +window.__game.playerPos.x.toFixed(0), z: +window.__game.playerPos.z.toFixed(0) } : null,
  }));
  log(JSON.stringify(st, null, 1).slice(0, 1200));
  console.log('pageerrs:', errs.slice(0, 6));
  await b.close();
})().catch(e => { console.error('FATAL', String(e).slice(0, 300)); process.exit(1); });
