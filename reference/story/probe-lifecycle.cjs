// Probe 12: watch page lifecycle — navigation, __game presence, console, for 45s after unlock
const { chromium } = require('playwright-core');
const URL = process.env.PROBE_URL || 'http://localhost:5173/?who=arjun';
(async () => {
  const b = await chromium.launchPersistentContext('reference/story/.edge-profile', { channel: 'msedge', headless: true, viewport: { width: 1280, height: 720 } });
  const p = b.pages()[0] || await b.newPage();
  const t0 = Date.now();
  const log = (s) => console.log('[' + Math.round((Date.now() - t0) / 1000) + 's] ' + s);
  p.on('framenavigated', (f) => { if (f === p.mainFrame()) log('NAVIGATED: ' + f.url()); });
  p.on('console', (m) => { const t = m.text(); if (/reload|restart|story|boot|error|warn/i.test(t)) log('CONSOLE: ' + t.slice(0, 160)); });
  p.on('pageerror', (e) => log('PAGEERR: ' + String(e).slice(0, 160)));
  p.on('crash', () => log('PAGE CRASHED'));
  await p.goto(URL, { waitUntil: 'commit', timeout: 60000 });
  await p.waitForFunction('window.__game !== undefined', null, { timeout: 600000 });
  await p.waitForFunction(`!document.querySelector('.nu-screen.nu-loading')`, null, { timeout: 600000 }).catch(() => {});
  await p.waitForTimeout(2000);
  await p.evaluate(() => { (document.querySelector('[data-a=play]') || document.querySelector('.nu-play'))?.click(); });
  await p.waitForFunction('!!window.__game?.player', null, { timeout: 120000 }).catch(() => {});
  await p.waitForFunction('!window.__game.locked && !window.__game.paused', null, { timeout: 180000 }).catch(() => {});
  log('unlocked');
  await p.evaluate(() => setInterval(() => { const g = window.__game; if (g) { g.locked = false; g.paused = false; } }, 400));
  for (let i = 0; i < 22; i++) {
    await p.waitForTimeout(2000);
    const st = await p.evaluate(() => ({ g: !!window.__game, ready: !!window.__ready, url: location.href.length, story: !!document.querySelector('.story-card,[data-story]'), pp: window.__game?.playerPos ? +window.__game.playerPos.z.toFixed(0) : null })).catch(e => ({ evalErr: String(e).slice(0, 80) }));
    log('t+' + (i * 2) + 's: ' + JSON.stringify(st));
    if (st.evalErr) break;
  }
  await b.close();
})().catch(e => { console.error('FATAL', e); process.exit(1); });
