// Probe 14: lifecycle watch + teleport to -3800 — catch the reload cause
const { chromium } = require('playwright-core');
const URL = process.env.PROBE_URL || 'http://localhost:5173/?who=arjun';
(async () => {
  const b = await chromium.launchPersistentContext('reference/story/.edge-profile', { channel: 'msedge', headless: true, viewport: { width: 1280, height: 720 } });
  const p = b.pages()[0] || await b.newPage();
  const t0 = Date.now();
  const log = (s) => console.log('[' + Math.round((Date.now() - t0) / 1000) + 's] ' + s);
  const consoleBuf = [];
  p.on('framenavigated', (f) => { if (f === p.mainFrame()) log('*** NAVIGATED: ' + f.url()); });
  p.on('console', (m) => { const t = m.text(); consoleBuf.push(t.slice(0, 200)); if (consoleBuf.length > 12) consoleBuf.shift(); if (/error|fail|quit|menu|story|reload/i.test(t)) log('CONSOLE: ' + t.slice(0, 180)); });
  p.on('pageerror', (e) => log('PAGEERR: ' + String(e).slice(0, 200)));
  p.on('crash', () => log('*** PAGE CRASHED'));
  p.on('dialog', (d) => log('*** DIALOG: ' + d.message().slice(0, 100)));
  p.on('requestfailed', (r) => log('REQFAIL: ' + r.url().slice(-60) + ' ' + (r.failure()?.errorText || '')));
  await p.goto(URL, { waitUntil: 'commit', timeout: 60000 });
  await p.waitForFunction('window.__game !== undefined', null, { timeout: 600000 });
  await p.waitForFunction(`!document.querySelector('.nu-screen.nu-loading')`, null, { timeout: 600000 }).catch(() => {});
  await p.waitForTimeout(2000);
  await p.evaluate(() => { (document.querySelector('[data-a=play]') || document.querySelector('.nu-play'))?.click(); });
  await p.waitForFunction('!!window.__game?.player', null, { timeout: 120000 }).catch(() => {});
  await p.waitForFunction('!window.__game.locked && !window.__game.paused', null, { timeout: 180000 }).catch(() => {});
  log('unlocked');
  await p.evaluate(() => setInterval(() => { const g = window.__game; if (g) { g.locked = false; g.paused = false; } }, 400));
  await p.waitForFunction('window.__seaTraffic !== undefined', null, { timeout: 60000 }).catch(() => {});
  log('teleporting to -3800');
  await p.evaluate(() => { const g = window.__game; g.player.teleport({ x: -1920, y: 2.5, z: -3800 }, 0); });
  for (let i = 0; i < 12; i++) {
    await p.waitForTimeout(1000);
    const st = await p.evaluate(() => ({ g: !!window.__game, pp: window.__game?.playerPos ? +window.__game.playerPos.z.toFixed(0) : null, vis: document.visibilityState })).catch(e => ({ evalErr: String(e).slice(0, 90) }));
    log('t+' + i + 's: ' + JSON.stringify(st));
    if (st.evalErr || st.g === false) { log('last console: ' + consoleBuf.join(' || ').slice(-600)); break; }
  }
  await b.close();
})().catch(e => { console.error('FATAL', e); process.exit(1); });
