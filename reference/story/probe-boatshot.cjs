// Probe: screenshot the trawler for visual review
const { chromium } = require('playwright-core');
const URL = process.env.PROBE_URL || 'http://localhost:5173/?who=arjun';
(async () => {
  const b = await chromium.launchPersistentContext('reference/story/.edge-profile', { channel: 'msedge', headless: true, viewport: { width: 1280, height: 720 } });
  const p = b.pages()[0] || await b.newPage();
  const t0 = Date.now();
  const log = (s) => console.log('[' + Math.round((Date.now() - t0) / 1000) + 's] ' + s);
  await p.goto(URL, { waitUntil: 'commit', timeout: 60000 });
  await p.waitForFunction('window.__game !== undefined', null, { timeout: 600000 });
  await p.waitForFunction(`!document.querySelector('.nu-screen.nu-loading')`, null, { timeout: 600000 }).catch(() => {});
  await p.waitForTimeout(2500);
  await p.evaluate(() => { (document.querySelector('[data-a=play]') || document.querySelector('.nu-play'))?.click(); });
  await p.waitForFunction('!!window.__game?.player', null, { timeout: 120000 }).catch(() => {});
  await p.waitForFunction('!window.__game.locked && !window.__game.paused', null, { timeout: 180000 }).catch(() => {});
  await p.waitForTimeout(1500);
  await p.evaluate(() => setInterval(() => { const g = window.__game; if (g) { g.locked = false; g.paused = false; } }, 400));
  await p.waitForFunction('window.__cheats !== undefined', null, { timeout: 120000 }).catch(() => {});
  // teleport to shore, spawn boat 12m out, camera looks at it
  await p.evaluate(() => {
    const g = window.__game, s = g.phys.sea;
    const z = -2075, xSea = s.x1 - 14;
    const wl = g.phys.waterLevel(xSea, z, 10);
    g.player.teleport({ x: s.x1 + 6, y: 1.4, z }, 0);
    const v = g.spawnVehicle('boat', { x: xSea, y: wl + .3, z }, 2.4, 7);
    g.player.teleport({ x: xSea + 2, y: wl + 1, z }, 0);
    g.enterVehicle(v);
    window.__boat = v;
  });
  const ui = await p.evaluate(() => {
    const els = [...document.querySelectorAll('body *')].filter((e) => { const r = e.getBoundingClientRect(); return r.width > 300 && r.height > 300 && getComputedStyle(e).position === 'fixed'; });
    return els.slice(0, 8).map((e) => (e.className.toString().slice(0, 70)) + '|id=' + e.id + '|kids=' + [...e.children].slice(0, 4).map((c) => c.className.toString().slice(0, 30)).join(';'));
  });
  log('overlays: ' + JSON.stringify(ui));
  await p.waitForTimeout(500);
  // dismiss any modal/profile panel overlays
  for (const sel of ['[data-a=ok]', '[data-a=close]', '[data-a=continue]', '.nu-card button', '.ph-chat button']) {
    try { await p.locator(sel).first().click({ timeout: 700 }); } catch {}
  }
  await p.evaluate(() => { [...document.body.children].forEach((e) => { if (e.id !== 'game') e.style.display = 'none'; }); const gm = document.getElementById('game'); if (gm) [...gm.children].forEach((e) => { if (e.id !== 'c' && !e.tagName.match(/canvas/i) && e.getBoundingClientRect().width > 500 && e.getBoundingClientRect().height > 400) e.style.display = 'none'; }); const g = window.__game, v = window.__boat; if (g?.cam && v) { const dx = v.position.x - g.playerPos.x, dz = v.position.z - g.playerPos.z; g.cam.yaw = Math.atan2(dx, dz); } });
  await p.waitForTimeout(2500);
  await p.screenshot({ path: 'reference/story/shot-boat.png' });
  log('screenshot saved');
  await b.close();
})().catch((e) => { console.error('FATAL', e.message); process.exit(1); });
