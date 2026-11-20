// Probe: Phase 2 — boat spawns & sails; cars float & stall in sea; player swims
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
  await p.waitForFunction('!!window.__game?.player', null, { timeout: 120000 }).catch(() => log('NO PLAYER'));
  await p.waitForFunction('!window.__game.locked && !window.__game.paused', null, { timeout: 180000 }).then(() => log('unlocked')).catch(() => log('no natural unlock'));
  await p.waitForTimeout(1500);
  await p.evaluate(() => setInterval(() => { const g = window.__game; if (g) { g.locked = false; g.paused = false; } }, 400));

  // 1) boat spawns on land without error
  const boatSpawn = await p.evaluate(() => {
    const g = window.__game;
    try { if (g.ride) { g.exitVehicle(); g.removeVehicle(g.ride); } } catch {}
    const pp = g.playerPos, hd = g.playerHeading;
    const ax = pp.x + Math.sin(hd) * 4, az = pp.z + Math.cos(hd) * 4;
    const gy = g.phys.groundY(ax, pp.y + 3, az);
    const v = g.spawnVehicle('boat', { x: ax, y: (Number.isFinite(gy) ? gy : pp.y) + 0.4, z: az }, hd, 7);
    return { kind: v.model?.kind, cls: v.cls, mass: v.model?.mass, colDims: v.colDims, wheels: v.model?.wheels?.length, name: v.model?.kind };
  });
  log('boat spawn: ' + JSON.stringify(boatSpawn));

  // 2) find sea point
  const sea = await p.evaluate(() => {
    const s = window.__game.phys.sea;
    if (!s) return null;
    const b = s.bounds || s.b || null;
    return { keys: Object.keys(s), bounds: b ? JSON.parse(JSON.stringify(b)) : null, polyLen: (s.poly || s.pts || []).length };
  });
  log('sea: ' + JSON.stringify(sea));
  if (!sea) { log('NO SEA REGISTERED — abort water tests'); await b.close(); return; }

  const seaPt = await p.evaluate(() => {
    const g = window.__game, s = g.phys.sea;
    const x = s.x1 - 45, z = -2075;
    const wl = g.phys.waterLevel(x, z, 10);
    return { x, z, wl, shoreX: s.x1 + 8 };
  });
  log('sea point: ' + JSON.stringify(seaPt));

  // 3) boat at sea: teleport player into water, spawn boat, enter, throttle
  await p.evaluate((pt) => {
    const g = window.__game;
    try { if (g.ride) { g.exitVehicle(); g.removeVehicle(g.ride); } } catch {}
    g.player.teleport({ x: pt.shoreX, y: 1.2, z: pt.z }, 0);
  }, seaPt);
  await p.waitForTimeout(1200);
  await p.evaluate((pt) => {
    const g = window.__game;
    const v = g.spawnVehicle('boat', { x: pt.x, y: pt.wl + .3, z: pt.z }, 0, 7);
    g.player.teleport({ x: pt.x + 2.5, y: pt.wl + 1, z: pt.z }, 0);
    return g.enterVehicle(v);
  }, seaPt);
  await p.waitForTimeout(1500);
  const boatState0 = await p.evaluate(() => { const g = window.__game, v = g.ride; return v ? { kind: v.model?.kind, speed: +v.speed.toFixed(2), depth: +v.depth.toFixed(2), y: +v.position.y.toFixed(2), stalled: v.stalled } : null; });
  log('boat at sea: ' + JSON.stringify(boatState0));
  await p.keyboard.down('KeyW');
  const boatCurve = [];
  for (let i = 0; i < 24; i++) { await p.waitForTimeout(500); boatCurve.push(await p.evaluate(() => { const v = window.__game.ride; return v ? +(v.speed ?? 0).toFixed(1) + '/' + (v.depth ?? 0).toFixed(2) : 'x'; })); }
  await p.keyboard.up('KeyW');
  log('boat throttle (speed/depth): ' + boatCurve.filter((_, i) => i % 2 === 0).join(' '));
  // rudder turn
  const h0 = await p.evaluate(() => +(window.__game.ride?.heading ?? 0).toFixed(2));
  await p.keyboard.down('KeyA'); await p.waitForTimeout(2500); await p.keyboard.up('KeyA');
  const h1 = await p.evaluate(() => +(window.__game.ride?.heading ?? 0).toFixed(2));
  let dh = Math.abs(h1 - h0); if (dh > Math.PI) dh = 2 * Math.PI - dh;
  log('boat rudder: turned ' + dh.toFixed(2) + ' rad in 2.5s');
  // 4) exit boat -> swim?
  const swim = await p.evaluate(() => { const g = window.__game; g.exitVehicle(); return { swimming: g.player?.swimming, py: +g.playerPos.y.toFixed(2), rideGone: !g.ride }; });
  log('after exit: ' + JSON.stringify(swim));

  // 5) sedan into sea: floats + stalls
  await p.evaluate((pt) => {
    const g = window.__game;
    const pp = g.playerPos;
    const v = g.spawnVehicle('sedan', { x: pt.x, y: pt.wl + .3, z: pt.z + 6 }, 0, 7);
    g.player.teleport({ x: pt.x + 2.5, y: pt.wl + 1, z: pt.z + 6 }, 0);
    g.enterVehicle(v);
    v.body.setTranslation({ x: pt.x, y: pt.wl - .4, z: pt.z }, !0);
    v.body.setLinvel({ x: 0, y: 0, z: 0 }, !0);
  }, seaPt);
  await p.keyboard.down('KeyW');
  const carCurve = [];
  for (let i = 0; i < 20; i++) { await p.waitForTimeout(500); carCurve.push(await p.evaluate(() => { const v = window.__game.ride; return v ? +(v.speed ?? 0).toFixed(1) + '/' + (v.depth ?? 0).toFixed(2) + '/' + (v.stalled ? 'S' : 'r') : 'x'; })); }
  await p.keyboard.up('KeyW');
  log('sedan in sea (speed/depth/stall): ' + carCurve.filter((_, i) => i % 2 === 0).join(' '));
  const carEnd = await p.evaluate(() => { const g = window.__game, v = g.ride; return v ? { y: +v.position.y.toFixed(2), depth: +v.depth.toFixed(2), stalled: v.stalled } : null; });
  log('sedan end state: ' + JSON.stringify(carEnd));

  // 6) scooter floats higher
  await p.evaluate((pt) => {
    const g = window.__game;
    try { if (g.ride) { g.exitVehicle(); g.removeVehicle(g.ride); } } catch {}
    const v = g.spawnVehicle('scooter', { x: pt.x, y: pt.wl + .3, z: pt.z + 6 }, 0, 7);
    g.player.teleport({ x: pt.x + 2, y: pt.wl + 1, z: pt.z + 6 }, 0);
    g.enterVehicle(v);
    v.body.setTranslation({ x: pt.x, y: pt.wl - .3, z: pt.z }, !0);
    v.body.setLinvel({ x: 0, y: 0, z: 0 }, !0);
  }, seaPt);
  await p.waitForTimeout(4000);
  const scoot = await p.evaluate(() => { const v = window.__game.ride; return v ? { depth: +v.depth.toFixed(2), y: +v.position.y.toFixed(2), stalled: v.stalled } : null; });
  log('scooter equilibrium: ' + JSON.stringify(scoot));
  log('errors: ' + (errs.length ? errs.slice(0, 5).join(' | ') : 'none'));
  await b.close();
})().catch((e) => { console.error('FATAL', e.message); process.exit(1); });
