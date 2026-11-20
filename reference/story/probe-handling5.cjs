// Probe: coasting-turn heaviness metric — taxi vs bus vs sedan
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

  for (const kind of ['taxi', 'bus', 'sedan']) {
    for (let attempt = 0; attempt < 3; attempt++) {
      await p.evaluate((k) => {
        const g = window.__game;
        try { if (g.ride) { g.exitVehicle(); g.removeVehicle(g.ride); } } catch {}
        const pp = g.playerPos, hd = g.playerHeading;
        const ax = pp.x + Math.sin(hd) * 4, az = pp.z + Math.cos(hd) * 4;
        const gy = g.phys.groundY(ax, pp.y + 3, az);
        const v = g.spawnVehicle(k, { x: ax, y: (Number.isFinite(gy) ? gy : pp.y) + 0.4, z: az }, hd, 7);
        g.enterVehicle(v);
      }, kind);
      await p.waitForTimeout(800);
      // align to road
      await p.keyboard.down('KeyU'); await p.waitForTimeout(120); await p.keyboard.up('KeyU');
      await p.waitForTimeout(800);
      // drive to entry speed
      const entry = kind === 'bus' ? 9 : 12;
      await p.keyboard.down('KeyW');
      let s = 0, guard = 0;
      while (s < entry && guard < 60) { await p.waitForTimeout(250); guard++; s = await p.evaluate(() => +(window.__game.ride?.speed ?? 0).toFixed(1)); if (s !== null && s < 0.5 && guard > 8) break; }
      await p.keyboard.up('KeyW');
      await p.waitForTimeout(300);
      s = await p.evaluate(() => +(window.__game.ride?.speed ?? 0).toFixed(1));
      if (s < entry * 0.6) { log(kind + ' attempt ' + attempt + ': only reached ' + s + ', retrying'); continue; }
      // coasting full-left turn 3s
      const h0 = await p.evaluate(() => +(window.__game.ride?.heading ?? 0).toFixed(3));
      await p.keyboard.down('KeyA');
      let minUp = 1, sum = 0, n = 0;
      for (let i = 0; i < 12; i++) {
        await p.waitForTimeout(250);
        const r = await p.evaluate(() => { const v = window.__game.ride; if (!v) return null; const q = v.body.rotation(); return { h: +v.heading.toFixed(3), up: +(1 - 2 * (q.x * q.x + q.z * q.z)).toFixed(3), s: +(v.speed ?? 0).toFixed(1) }; });
        if (r) { minUp = Math.min(minUp, r.up); sum += r.s; n++; }
      }
      const h1 = await p.evaluate(() => +(window.__game.ride?.heading ?? 0).toFixed(3));
      await p.keyboard.up('KeyA');
      let dh = Math.abs(h1 - h0); if (dh > Math.PI) dh = 2 * Math.PI - dh;
      log(kind + ' coast-turn @' + s + ' m/s: yawRate=' + (dh / 3).toFixed(2) + ' rad/s, avgSpeed=' + (sum / n).toFixed(1) + ', maxBank=' + ((1 - minUp) * 100).toFixed(1) + '%');
      break;
    }
  }
  log('errors: ' + (errs.length ? errs.slice(0, 5).join(' | ') : 'none'));
  await b.close();
})().catch((e) => { console.error('FATAL', e.message); process.exit(1); });
