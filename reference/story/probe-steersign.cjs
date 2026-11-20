// Probe 6: empirical steer-sign test on a live boat
const { chromium } = require('playwright-core');
const URL = process.env.PROBE_URL || 'http://localhost:5173/?who=arjun';
(async () => {
  const b = await chromium.launchPersistentContext('reference/story/.edge-profile', { channel: 'msedge', headless: true, viewport: { width: 1280, height: 720 } });
  const p = b.pages()[0] || await b.newPage();
  const errs = [];
  p.on('pageerror', (e) => errs.push('PAGEERR: ' + String(e).slice(0, 150)));
  const t0 = Date.now();
  const log = (s) => console.log('[' + Math.round((Date.now() - t0) / 1000) + 's] ' + s);
  await p.goto(URL, { waitUntil: 'commit', timeout: 60000 });
  await p.waitForFunction('window.__game !== undefined', null, { timeout: 600000 });
  await p.waitForFunction(`!document.querySelector('.nu-screen.nu-loading')`, null, { timeout: 600000 }).catch(() => {});
  await p.waitForTimeout(2000);
  await p.evaluate(() => { (document.querySelector('[data-a=play]') || document.querySelector('.nu-play'))?.click(); });
  await p.waitForFunction('!!window.__game?.player', null, { timeout: 120000 }).catch(() => {});
  await p.waitForFunction('!window.__game.locked && !window.__game.paused', null, { timeout: 180000 }).catch(() => {});
  await p.waitForTimeout(1000);
  await p.evaluate(() => setInterval(() => { const g = window.__game; if (g) { g.locked = false; g.paused = false; } }, 400));
  await p.waitForFunction('window.__seaTraffic !== undefined', null, { timeout: 60000 }).catch(() => {});

  // spawn our own test boat in the sea near where we'll stand
  const setup = await p.evaluate(() => {
    const g = window.__game, s = g.phys.sea;
    const z = -2075, x = s.x1 - 30;
    const v = g.spawnVehicle('boat', { x, y: 0.3, z }, 0, 4242);
    window.__testBoat = v;
    g.player.teleport({ x: s.x1 + 10, y: 2.5, z }, 0);
    return { spawned: !!v, x, z };
  });
  log('setup: ' + JSON.stringify(setup));
  await p.waitForTimeout(4000);

  const test = await p.evaluate(async () => {
    const v = window.__testBoat;
    const hdg = () => {
      try { return +v.heading.toFixed(3); } catch { return v.heading; }
    };
    const out = { h0: hdg() };
    // +steer test
    v.controls.throttle = 0.45; v.controls.steer = 0.55; v.controls.brake = 0; v.controls.handbrake = false;
    await new Promise(r => setTimeout(r, 2500));
    out.h1 = hdg();
    v.controls.steer = -0.55;
    await new Promise(r => setTimeout(r, 2500));
    out.h2 = hdg();
    v.controls.throttle = 0; v.controls.steer = 0;
    out.vel = v.linvel ? { x: +v.linvel().x.toFixed(2), z: +v.linvel().z.toFixed(2) } : null;
    return out;
  });
  log('steer test: ' + JSON.stringify(test));
  const d1 = test.h1 - test.h0, d2 = test.h2 - test.h1;
  log('delta(+steer)=' + d1.toFixed(3) + '  delta(-steer)=' + d2.toFixed(3));
  log('=> +steer ' + (d1 > 0 ? 'INCREASES' : 'DECREASES') + ' heading');
  log('errors: ' + (errs.slice(0, 5).join(' | ') || 'none'));
  await b.close();
})().catch(e => { console.error('FATAL', e); process.exit(1); });
