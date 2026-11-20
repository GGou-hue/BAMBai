// Probe: fair same-session A/B — police vs taxi vs sedan, identical standstill procedure
const { chromium } = require('playwright-core');
const URL = process.env.PROBE_URL || 'http://localhost:5173/?who=arjun';
(async () => {
  const b = await chromium.launchPersistentContext('reference/story/.edge-profile', { channel: 'msedge', headless: true, viewport: { width: 1280, height: 720 } });
  const p = b.pages()[0] || await b.newPage();
  const errs = [];
  p.on('pageerror', (e) => errs.push(String(e).slice(0, 160)));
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
  // warm streaming with one sedan run (not measured)
  await p.evaluate(() => {
    const g = window.__game;
    const pp = g.playerPos, hd = g.playerHeading;
    const ax = pp.x + Math.sin(hd) * 4, az = pp.z + Math.cos(hd) * 4;
    const gy = g.phys.groundY(ax, pp.y + 3, az);
    const v = g.spawnVehicle('sedan', { x: ax, y: (Number.isFinite(gy) ? gy : pp.y) + 0.4, z: az }, hd, 7);
    g.enterVehicle(v);
  });
  await p.waitForTimeout(600);
  await p.keyboard.down('KeyW'); await p.waitForTimeout(8000); await p.keyboard.up('KeyW');
  await p.evaluate(() => { const g = window.__game; try { if (g.ride) { g.exitVehicle(); g.removeVehicle(g.ride); } } catch {} });
  await p.waitForTimeout(800);

  for (const kind of ['taxi', 'police', 'sedan']) {
    // spawn fresh at player, drive 1s to settle on ground, unstick-align, brake to full stop, then measured run
    await p.evaluate((k) => {
      const g = window.__game;
      try { if (g.ride) { g.exitVehicle(); g.removeVehicle(g.ride); } } catch {}
      const pp = g.playerPos, hd = g.playerHeading;
      const ax = pp.x + Math.sin(hd) * 4, az = pp.z + Math.cos(hd) * 4;
      const gy = g.phys.groundY(ax, pp.y + 3, az);
      const v = g.spawnVehicle(k, { x: ax, y: (Number.isFinite(gy) ? gy : pp.y) + 0.4, z: az }, hd, 7);
      g.enterVehicle(v);
    }, kind);
    await p.waitForTimeout(700);
    await p.keyboard.down('KeyU'); await p.waitForTimeout(120); await p.keyboard.up('KeyU');
    await p.waitForTimeout(900);
    // ensure full stop before measured run
    await p.keyboard.down('KeyS'); await p.waitForTimeout(800); await p.keyboard.up('KeyS');
    await p.waitForTimeout(600);
    let s0 = await p.evaluate(() => +(window.__game.ride?.speed ?? 0).toFixed(1));
    if (Math.abs(s0) > 0.4) { await p.keyboard.down('KeyS'); await p.waitForTimeout(1200); await p.keyboard.up('KeyS'); s0 = await p.evaluate(() => +(window.__game.ride?.speed ?? 0).toFixed(1)); }
    // measured: full throttle, no recovery interruptions unless fully stuck 3s
    await p.keyboard.down('KeyW');
    let hit15 = -1, hit10 = -1, t = 0, maxS = 0, stuckT = 0;
    while (t < 25) {
      await p.waitForTimeout(250); t += 0.25;
      const s = await p.evaluate(() => { const v = window.__game.ride; return v ? +(v.speed ?? 0).toFixed(1) : null; });
      if (s === null) break;
      if (s >= 10 && hit10 < 0) hit10 = t;
      if (s >= 15 && hit15 < 0) hit15 = t;
      maxS = Math.max(maxS, s);
      stuckT = s < 0.5 ? stuckT + 0.25 : 0;
      if (stuckT >= 3) { await p.keyboard.up('KeyW'); await p.keyboard.down('KeyU'); await p.waitForTimeout(120); await p.keyboard.up('KeyU'); await p.waitForTimeout(700); await p.keyboard.down('KeyW'); stuckT = 0; }
      if (s >= 32) break;
    }
    await p.keyboard.up('KeyW');
    log(kind + ' (from standstill ' + s0 + '): 0->10=' + (hit10 >= 0 ? hit10 + 's' : 'n/a') + ', 0->15=' + (hit15 >= 0 ? hit15 + 's' : 'n/a') + ', max=' + maxS);
  }
  log('errors: ' + (errs.length ? errs.slice(0, 5).join(' | ') : 'none'));
  await b.close();
})().catch((e) => { console.error('FATAL', e.message); process.exit(1); });
