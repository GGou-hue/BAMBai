// Probe: smoke-test handling blocks across all vehicle kinds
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

  const kinds = ['scooter', 'delivery', 'motorbike', 'policeBike', 'hatchback', 'sedan', 'suv', 'police', 'minitruck', 'tanker', 'garbage', 'ambulance', 'towtruck', 'schoolbus', 'firetruck', 'decker', 'boat'];
  const results = await p.evaluate((kinds) => {
    const g = window.__game, out = [];
    const pp = g.playerPos, hd = g.playerHeading;
    for (const k of kinds) {
      try {
        const ax = pp.x + Math.sin(hd) * 4, az = pp.z + Math.cos(hd) * 4;
        const gy = g.phys.groundY(ax, pp.y + 3, az);
        const v = g.spawnVehicle(k, { x: ax, y: (Number.isFinite(gy) ? gy : pp.y) + 0.4, z: az }, hd, 7);
        const h = v.model?.spec?.handling;
        out.push(k + ': handling=' + (h ? 'YES(' + Object.keys(h).length + ' keys)' : 'MISSING') + (h?.gears ? ' gears=' + h.gears : '') + (h?.inertiaMul ? ' inertia=' + h.inertiaMul : ''));
        g.removeVehicle(v);
      } catch (e) { out.push(k + ': ERROR ' + String(e).slice(0, 80)); }
    }
    return out;
  }, kinds);
  results.forEach((r) => log(r));

  // drive three representative kinds for 3s each
  for (const kind of ['scooter', 'police', 'firetruck']) {
    await p.evaluate((k) => {
      const g = window.__game;
      const pp = g.playerPos, hd = g.playerHeading;
      const ax = pp.x + Math.sin(hd) * 4, az = pp.z + Math.cos(hd) * 4;
      const gy = g.phys.groundY(ax, pp.y + 3, az);
      const v = g.spawnVehicle(k, { x: ax, y: (Number.isFinite(gy) ? gy : pp.y) + 0.4, z: az }, hd, 7);
      g.enterVehicle(v);
    }, kind);
    await p.waitForTimeout(600);
    await p.keyboard.down('KeyU'); await p.waitForTimeout(120); await p.keyboard.up('KeyU');
    await p.waitForTimeout(600);
    await p.keyboard.down('KeyW');
    let maxS = 0;
    for (let i = 0; i < 12; i++) { await p.waitForTimeout(250); const s = await p.evaluate(() => +(window.__game.ride?.speed ?? 0).toFixed(1)); if (s > maxS) maxS = s; }
    await p.keyboard.up('KeyW');
    log(kind + ' drive: max ' + maxS + ' m/s in 3s');
    await p.evaluate(() => { const g = window.__game; try { if (g.ride) { g.exitVehicle(); g.removeVehicle(g.ride); } } catch {} });
    await p.waitForTimeout(400);
  }
  log('errors: ' + (errs.length ? errs.slice(0, 5).join(' | ') : 'none'));
  await b.close();
})().catch((e) => { console.error('FATAL', e.message); process.exit(1); });
