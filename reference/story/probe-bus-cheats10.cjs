// Probe 10: bus body velocity-slam into low wall + building wall; final cheat state
const { chromium } = require('playwright-core');
const URL = process.env.PROBE_URL || 'http://localhost:5173/';
const PROFILE = 'reference/story/.edge-profile';
(async () => {
  const b = await chromium.launchPersistentContext(PROFILE, { channel: 'msedge', headless: true, viewport: { width: 1280, height: 720 } });
  const p = b.pages()[0] || await b.newPage();
  const errs = [];
  p.on('pageerror', (e) => errs.push('pageerror: ' + String(e).slice(0, 250)));
  p.on('console', (m) => { if (m.type() === 'error') errs.push('console: ' + m.text().slice(0, 160)); });
  const t0 = Date.now();
  const log = (s) => console.log('[' + Math.round((Date.now() - t0) / 1000) + 's] ' + s);
  await p.goto(URL, { waitUntil: 'commit', timeout: 60000 });
  await p.waitForFunction('window.__game !== undefined', null, { timeout: 600000 });
  await p.waitForFunction(`!document.querySelector('.nu-screen.nu-loading')`, null, { timeout: 600000 }).catch(() => log('loading still up'));
  await p.waitForTimeout(2500);
  await p.evaluate(() => { (document.querySelector('[data-a=play]') || document.querySelector('.nu-play'))?.click(); });
  await p.waitForFunction('!!window.__game?.player', null, { timeout: 120000 }).catch(() => log('NO PLAYER'));
  await p.waitForTimeout(4000);
  await p.evaluate(() => { const g = window.__game; g.locked = false; g.paused = false; });

  const r = await p.evaluate(async () => {
    const g = window.__game;
    const out = { cheatsFinal: g.cheats?.constructor?.name, hasAddMoney: typeof g.addMoney === 'function', policeLevelType: typeof g.police?.level, policeSet: typeof g.police?.set };
    try { if (g.ride) g.exitVehicle(); } catch (e) {}
    const pp = { x: g.playerPos.x, z: g.playerPos.z };

    // slam test: spawn bus, aim at nearest static obstacle, set velocity straight at it, keep re-asserting velocity
    const slam = async (y) => {
      // find nearest static hit at this ray height
      let best = null, bd = 1e9;
      for (let a = 0; a < 24; a++) {
        const ang = (a / 24) * Math.PI * 2, dx = Math.sin(ang), dz = Math.cos(ang);
        const d = g.phys.rayStatic({ x: pp.x, y, z: pp.z }, { x: dx, y: 0, z: dz }, 50);
        if (d > 8 && d < bd) { bd = d; best = [dx, dz]; }
      }
      if (!best) return { skipped: 'no wall at y=' + y };
      const bus = g.spawnVehicle('bus', { x: pp.x, y: 0.6, z: pp.z }, Math.atan2(best[0], best[1]), 4242);
      const wallPt = { x: pp.x + best[0] * bd, z: pp.z + best[1] * bd };
      const series = [];
      let maxSigned = -1e9, maxSpeed = 0;
      for (let i = 0; i < 240; i++) { // 4 s
        await new Promise((res) => requestAnimationFrame(res));
        const s = (bus.position.x - wallPt.x) * best[0] + (bus.position.z - wallPt.z) * best[1];
        if (i % 20 === 0) series.push(+s.toFixed(1));
        if (s > maxSigned) maxSigned = s;
        const v = bus.body.linvel();
        maxSpeed = Math.max(maxSpeed, Math.hypot(v.x, v.z));
        if (s < -1.5) bus.body.setLinvel({ x: best[0] * 16, y: 0, z: best[1] * 16 }, true); // keep slamming at 16 m/s until close
      }
      const fin = bus.body.linvel();
      try { g.removeVehicle(bus); } catch (e) {}
      return { wallDist: +bd.toFixed(1), series, maxSigned: +maxSigned.toFixed(2), maxSpeed: +maxSpeed.toFixed(1), endSpeed: +Math.hypot(fin.x, fin.z).toFixed(1) };
    };
    out.lowWall = await slam(0.9);   // compound-wall height
    out.building = await slam(4.0);  // building height
    return out;
  });
  log('RESULT: ' + JSON.stringify(r, null, 1));
  log('errors: ' + (errs.length ? errs.slice(0, 6).join(' | ') : 'none'));
  await b.close();
})().catch((e) => { console.error('FATAL', e.message); process.exit(1); });
