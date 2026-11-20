// Probe: police interceptor vs tanker duel (+ taxi benchmark) — accel, brake, coast-turn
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

  const spawnOk = async (kind) => {
    for (let t = 0; t < 4; t++) {
      await p.evaluate((k) => {
        const g = window.__game;
        try { if (g.ride) { g.exitVehicle(); g.removeVehicle(g.ride); } } catch {}
        const pp = g.playerPos, hd = g.playerHeading;
        const off = (window.__spawnTries = (window.__spawnTries || 0) + 1);
        const lat = ((off % 3) - 1) * 3;
        const ax = pp.x + Math.sin(hd) * (4 + (off > 3 ? 4 : 0)) + Math.cos(hd) * lat;
        const az = pp.z + Math.cos(hd) * (4 + (off > 3 ? 4 : 0)) + Math.sin(hd) * lat;
        const gy = g.phys.groundY(ax, pp.y + 3, az);
        const v = g.spawnVehicle(k, { x: ax, y: (Number.isFinite(gy) ? gy : pp.y) + 0.4, z: az }, hd, 7);
        g.enterVehicle(v);
      }, kind);
      await p.waitForTimeout(800);
      await p.keyboard.down('KeyU'); await p.waitForTimeout(120); await p.keyboard.up('KeyU');
      await p.waitForTimeout(800);
      await p.keyboard.down('KeyW');
      await p.waitForTimeout(2500);
      const s = await p.evaluate(() => +(window.__game.ride?.speed ?? 0).toFixed(1));
      await p.keyboard.up('KeyW');
      if (s > 1) { log(kind + ' spawn try ' + (t + 1) + ' OK'); return true; }
      log(kind + ' spawn try ' + (t + 1) + ' stuck, respawning');
      await p.waitForTimeout(500);
    }
    return false;
  };

  const accelRun = async (target, capS) => {
    await p.keyboard.down('KeyW');
    let stuck = 0, t = 0, maxS = 0;
    const curve = [];
    while (t < capS) {
      await p.waitForTimeout(250); t += 0.25;
      const s = await p.evaluate(() => { const v = window.__game.ride; return v ? +(v.speed ?? 0).toFixed(1) : null; });
      curve.push(s);
      if (s === null) break;
      maxS = Math.max(maxS, s);
      if (s < 0.6) { stuck++; if (stuck >= 5) { await p.keyboard.up('KeyW'); await p.keyboard.down('KeyU'); await p.waitForTimeout(120); await p.keyboard.up('KeyU'); await p.waitForTimeout(700); await p.keyboard.down('KeyW'); stuck = 0; } } else stuck = 0;
      if (s >= target) break;
    }
    await p.keyboard.up('KeyW');
    return { max: maxS, curve };
  };

  for (const kind of ['police', 'tanker', 'taxi']) {
    if (!(await spawnOk(kind))) { log(kind + ': spawn failed, skipping'); continue; }
    const top = await p.evaluate(() => window.__game.ride?.model?.spec?.topSpeed);
    const target = kind === 'police' ? 30 : Math.round(top * .8);
    const r = await accelRun(target, kind === 'police' ? 30 : 20);
    const t30 = r.curve.findIndex((s) => s !== null && s >= 30) * 0.25;
    const t15 = r.curve.findIndex((s) => s !== null && s >= 15) * 0.25;
    log(kind + ' (top ' + top + '): 0->15=' + t15 + 's, 0->30=' + (t30 >= 0 ? t30 + 's' : 'n/a') + ', max=' + r.max + ' | curve=' + r.curve.filter((_, i) => i % 4 === 0).join(','));
    // brake from current speed
    const v0 = await p.evaluate(() => +(window.__game.ride?.speed ?? 0).toFixed(1));
    if (v0 > 3) {
      await p.keyboard.down('KeyS');
      let tStop = 0;
      while (tStop < 8) { await p.waitForTimeout(250); tStop += 0.25; const s = await p.evaluate(() => +(window.__game.ride?.speed ?? 0).toFixed(1)); if (s < 0.5) break; }
      await p.keyboard.up('KeyS');
      log(kind + ' brake: ' + v0 + '->0 in ' + tStop.toFixed(2) + 's');
    }
    // coasting turn at moderate entry
    const entry = kind === 'tanker' ? 7 : 12;
    await p.keyboard.down('KeyW');
    let s = 0, guard = 0;
    while (s < entry && guard < 60) { await p.waitForTimeout(250); guard++; s = await p.evaluate(() => +(window.__game.ride?.speed ?? 0).toFixed(1)); if (s !== null && s < 0.5 && guard > 8) break; }
    await p.keyboard.up('KeyW');
    await p.waitForTimeout(300);
    const sIn = await p.evaluate(() => +(window.__game.ride?.speed ?? 0).toFixed(1));
    if (sIn > entry * 0.5) {
      const h0 = await p.evaluate(() => +(window.__game.ride?.heading ?? 0).toFixed(3));
      await p.keyboard.down('KeyA');
      let minUp = 1, sum = 0, n = 0;
      for (let i = 0; i < 12; i++) { await p.waitForTimeout(250); const rr = await p.evaluate(() => { const v = window.__game.ride; if (!v) return null; const q = v.body.rotation(); return { h: +v.heading.toFixed(3), up: +(1 - 2 * (q.x * q.x + q.z * q.z)).toFixed(3), s: +(v.speed ?? 0).toFixed(1) }; }); if (rr) { minUp = Math.min(minUp, rr.up); sum += rr.s; n++; } }
      const h1 = await p.evaluate(() => +(window.__game.ride?.heading ?? 0).toFixed(3));
      await p.keyboard.up('KeyA');
      let dh = Math.abs(h1 - h0); if (dh > Math.PI) dh = 2 * Math.PI - dh;
      log(kind + ' coast-turn @' + sIn + ': yawRate=' + (dh / 3).toFixed(2) + ' rad/s, avgSpeed=' + (sum / n).toFixed(1) + ', maxBank=' + ((1 - minUp) * 100).toFixed(1) + '%');
    } else log(kind + ' turn skipped (speed ' + sIn + ')');
  }
  log('errors: ' + (errs.length ? errs.slice(0, 5).join(' | ') : 'none'));
  await b.close();
})().catch((e) => { console.error('FATAL', e.message); process.exit(1); });
