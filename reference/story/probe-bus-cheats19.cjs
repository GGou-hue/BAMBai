// Probe 19 (final): per-code forced unpause, then typed COPTER / SKYFALL / PAISAPAISA
const { chromium } = require('playwright-core');
const URL = process.env.PROBE_URL || 'http://localhost:5173/';
const PROFILE = 'reference/story/.edge-profile';
(async () => {
  const b = await chromium.launchPersistentContext(PROFILE, { channel: 'msedge', headless: true, viewport: { width: 1280, height: 720 } });
  const p = b.pages()[0] || await b.newPage();
  const errs = [];
  p.on('pageerror', (e) => errs.push('pageerror: ' + String(e).slice(0, 250)));
  const t0 = Date.now();
  const log = (s) => console.log('[' + Math.round((Date.now() - t0) / 1000) + 's] ' + s);
  await p.goto(URL, { waitUntil: 'commit', timeout: 60000 });
  await p.waitForFunction('window.__game !== undefined', null, { timeout: 600000 });
  await p.waitForFunction(`!document.querySelector('.nu-screen.nu-loading')`, null, { timeout: 600000 }).catch(() => log('loading still up'));
  await p.waitForTimeout(2500);
  await p.evaluate(() => { (document.querySelector('[data-a=play]') || document.querySelector('.nu-play'))?.click(); });
  await p.waitForFunction('!!window.__game?.player', null, { timeout: 120000 }).catch(() => log('NO PLAYER'));
  await p.waitForFunction('!!window.__cheats', null, { timeout: 120000 }).then(() => log('cheat layer wired')).catch(() => log('CHEAT LAYER NOT WIRED'));
  await p.waitForFunction('!window.__game.locked && !window.__game.paused', null, { timeout: 180000 }).then(() => log('natural unlock')).catch(() => log('no natural unlock'));
  await p.waitForTimeout(1500);

  const clear = () => p.evaluate(() => { const g = window.__game; g.locked = false; g.paused = false; });
  const snap = (tag) => p.evaluate((t) => ({
    tag: t, locked: window.__game.locked, paused: window.__game.paused,
    buf: window.__cheats.keyBuffer, hist: window.__cheats.history.slice(-5),
    y: +window.__game.player.body.translation().y.toFixed(1),
    toasts: document.querySelector('.nu-toasts')?.textContent?.trim().slice(0, 120) || ''
  }), tag).then((r) => log(tag + ': ' + JSON.stringify(r)));

  await clear(); await p.keyboard.type('COPTER', { delay: 90 });
  await p.waitForTimeout(1000); await snap('COPTER');
  await clear(); await p.keyboard.type('SKYFALL', { delay: 90 });
  await p.waitForTimeout(1000);
  const sky = await p.evaluate(() => +window.__game.player.body.translation().y.toFixed(1));
  await snap('SKYFALL(y=' + sky + ')');
  await clear(); await p.keyboard.type('PAISAPAISA', { delay: 90 });
  await p.waitForTimeout(1000);
  const money = await p.evaluate(() => window.__game.money);
  log('PAISAPAISA money=' + money);
  log('errors: ' + (errs.length ? errs.slice(0, 6).join(' | ') : 'none'));
  await b.close();
})().catch((e) => { console.error('FATAL', e.message); process.exit(1); });
