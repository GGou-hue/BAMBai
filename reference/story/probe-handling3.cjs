// Probe: taxi vs bus back-to-back — accel, brake, steady-turn yaw & bank at comparable speeds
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
  await p.waitForFunction(`!document.querySelector('.nu-screen.nu-loading')`, null, { timeout: 600000 }).catch(() => log('loading still up'));
  await p.waitForTimeout(2500);
  await p.evaluate(() => { (document.querySelector('[data-a=play]') || document.querySelector('.nu-play'))?.click(); });
  await p.waitForFunction('!!window.__game?.player', null, { timeout: 120000 }).catch(() => log('NO PLAYER'));
  await p.waitForFunction('!window.__game.locked && !window.__game.paused', null, { timeout: 180000 }).then(() => log('unlocked')).catch(() => log('no natural unlock'));
  await p.waitForTimeout(1500);
  await p.evaluate(() => setInterval(() => { const g = window.__game; if (g) { g.locked = false; g.paused = false; } }, 400));

  const spawn = async (kind) => p.evaluate((k) => {
    const g = window.__game;
    try { if (g.ride) g.exitVehicle(); } catch {}
    const pp = g.playerPos, hd = g.playerHeading;
    const off = (window.__spawnTries = (window.__spawnTries || 0) + 1);
    const lat = ((off % 3) - 1) * 3; // vary lateral offset per try
    const ax = pp.x + Math.sin(hd) * (4 + (off > 3 ? 4 : 0)) + Math.cos(hd) * lat;
    const az = pp.z + Math.cos(hd) * (4 + (off > 3 ? 4 : 0)) + Math.sin(hd) * lat;
    const gy = g.phys.groundY(ax, pp.y + 3, az);
    const v = g.spawnVehicle(k, { x: ax, y: (Number.isFinite(gy) ? gy : pp.y) + 0.4, z: az }, hd, 7);
    g.enterVehicle(v);
    return v.model?.spec?.topSpeed;
  }, kind);

  const spawnOk = async (kind) => {
    for (let t = 0; t < 4; t++) {
      const top = await spawn(kind);
      await p.waitForTimeout(800);
      await p.keyboard.down('KeyW');
      await p.waitForTimeout(2500);
      const s = await p.evaluate(() => +(window.__game.ride?.speed ?? 0).toFixed(1));
      await p.keyboard.up('KeyW');
      if (s > 1) { log(kind + ' spawn try ' + (t + 1) + ' OK (top ' + top + ')');
        // align to nearest road before the measured run
        await p.keyboard.up('KeyW');
        await p.keyboard.down('KeyU'); await p.waitForTimeout(120); await p.keyboard.up('KeyU');
        await p.waitForTimeout(900);
        return top; }
      log(kind + ' spawn try ' + (t + 1) + ' stuck at ' + s + ', respawning');
      await p.evaluate(() => { const g = window.__game; try { if (g.ride) { g.exitVehicle(); g.removeVehicle(g.ride); } } catch {} });
      await p.waitForTimeout(600);
    }
    return null;
  };

  const driveTo = async (target, capS) => {
    await p.keyboard.down('KeyW');
    let stuck = 0, t = 0, s = 0, maxS = 0;
    const curve = [];
    while (t < capS) {
      await p.waitForTimeout(250); t += 0.25;
      s = await p.evaluate(() => { const v = window.__game.ride; return v ? +(v.speed ?? 0).toFixed(1) : null; });
      curve.push(s);
      if (s === null) break; // ride gone
      maxS = Math.max(maxS, s);
      if (s < 0.6) { stuck++; if (stuck >= 5) { // unstick: snap back onto nearest road, aligned
        await p.keyboard.up('KeyW');
        await p.keyboard.down('KeyU'); await p.waitForTimeout(120); await p.keyboard.up('KeyU');
        await p.waitForTimeout(700);
        await p.keyboard.down('KeyW');
        stuck = 0;
      } } else stuck = 0;
      if (s >= target) break;
    }
    await p.keyboard.up('KeyW');
    return { max: maxS, last: s, curve: curve.filter((_, i) => i % 4 === 0).join(',') };
  };

  for (const kind of ['taxi', 'bus', 'sedan']) {
    const top = await spawnOk(kind);
    if (!top) { log(kind + ': could not spawn moving vehicle, skipping'); continue; }
    await p.waitForTimeout(600);
    const target = Math.round(top * .65);
    const drive = await driveTo(target, 16);
    log(kind + ': target ' + target + ' (top ' + top + '), max=' + drive.max + ' last=' + drive.last + ' | curve=' + drive.curve);
    // rolling turn: accelerate 5s then full-left 3s
    await p.keyboard.down('KeyW'); await p.waitForTimeout(5000);
    await p.keyboard.up('KeyW'); await p.waitForTimeout(400);
    const vs = await p.evaluate(() => +(window.__game.ride?.speed ?? 0).toFixed(1));
    await p.keyboard.down('KeyA');
    const h0 = await p.evaluate(() => +(window.__game.ride?.heading ?? 0).toFixed(3));
    let minUp = 1, sum = 0, n = 0;
    for (let i = 0; i < 12; i++) {
      await p.waitForTimeout(250);
      const r = await p.evaluate(() => { const v = window.__game.ride; if (!v) return null; const q = v.body.rotation(); return { h: +v.heading.toFixed(3), up: +(1 - 2 * (q.x * q.x + q.z * q.z)).toFixed(3), s: +(v.speed ?? 0).toFixed(1) }; });
      if (r) { minUp = Math.min(minUp, r.up); sum += r.s; n++; }
    }
    const h1 = await p.evaluate(() => +(window.__game.ride?.heading ?? 0).toFixed(3));
    await p.keyboard.up('KeyA'); await p.keyboard.up('KeyW');
    let dh = Math.abs(h1 - h0); if (dh > Math.PI) dh = 2 * Math.PI - dh;
    log(kind + ' turn: yawRate=' + (dh / 3).toFixed(2) + ' rad/s, avgSpeed=' + (sum / n).toFixed(1) + ' (entry ' + vs + '), maxBank=' + ((1 - minUp) * 100).toFixed(1) + '%');
  }
  log('errors: ' + (errs.length ? errs.slice(0, 5).join(' | ') : 'none'));
  await b.close();
})().catch((e) => { console.error('FATAL', e.message); process.exit(1); });
