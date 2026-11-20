// Probe 23: traffic behavior audit at a busy junction
const { chromium } = require('playwright-core');
const URL = process.env.PROBE_URL || 'http://localhost:5173/?who=arjun';
(async () => {
  const b = await chromium.launchPersistentContext('reference/story/.edge-profile', { channel: 'msedge', headless: true, viewport: { width: 1280, height: 720 } });
  const p = b.pages()[0] || await b.newPage();
  const errs = [];
  p.on('pageerror', (e) => errs.push(String(e).slice(0, 120)));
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
  await p.evaluate(() => { try { window.__game.weather.hour = 9; } catch (e) {} }); // morning rush

  const sample = () => p.evaluate(() => {
    const g = window.__game;
    const T = g.traffic;
    if (!T || !T.cars) return { err: 'no traffic mgr' };
    const px = g.playerPos.x, pz = g.playerPos.z;
    let states = {}, moving = 0, stuck = 0, indOn = 0, red = 0, dodge = 0, near = 0, spd = 0, n = 0;
    for (const c of T.cars) {
      states[c.state] = (states[c.state] || 0) + 1;
      const d = Math.hypot(c.v.position.x - px, c.v.position.z - pz);
      if (d < 120) {
        near++;
        const sp = Math.abs(c.v.speed ?? 0);
        spd += sp; n++;
        if (sp > 2) moving++;
        if (c.idle > 4 || c.stuck > 2) stuck++;
        if (c.ind) indOn++;
        if (c.red) red++;
        if (c.dodge > 0) dodge++;
      }
    }
    return { total: T.cars.length, states, near, avgSpd: n ? +(spd / n).toFixed(1) : 0, moving, stuck, indOn, red, dodge };
  });

  // stand at a central junction for 15s
  await p.evaluate(() => { const g = window.__game; g.player.teleport({ x: 52, y: 1.5, z: 131 }, 0); });
  await p.waitForTimeout(3000);
  for (let i = 0; i < 6; i++) { log('sample ' + i + ': ' + JSON.stringify(await sample())); await p.waitForTimeout(2500); }
  log('errors: ' + (errs.slice(0, 4).join(' | ') || 'none'));
  await b.close();
})().catch(e => { console.error('FATAL', e); process.exit(1); });
