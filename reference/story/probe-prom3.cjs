// Probe 3: map lake/ground east of the sea edge + check sea mesh exists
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

  const res = await p.evaluate(() => {
    const g = window.__game, out = { grid: [], seaMesh: false, prom: window.__prom || null };
    // sea water mesh in scene?
    g.r?.scene?.traverse?.((o) => { if (o.name === 'sea water') out.seaMesh = true; });
    // lake extent east of sea edge: for each z, find the smallest x where ground is solid (wl not water)
    for (const z of [-4000, -3000, -2075, -1500, -1000, -500, 0, 500, 1000, 1500]) {
      let solidX = null;
      for (let x = -1900; x <= -1500; x += 20) {
        const gy = g.phys.groundY(x, 6, z);
        const wl = g.phys.waterLevel(x, z, Number.isFinite(gy) ? gy : 6);
        // "solid walkable" = waterLevel is NOT a water surface (lake -0.55 / sea 0.05 / drain -1)
        const isWater = (wl > -2 && wl < 1);
        if (!isWater) { solidX = x; break; }
      }
      out.grid.push({ z, solidX });
    }
    return out;
  });
  log('seaMesh in scene: ' + res.seaMesh);
  log('prom debug: ' + JSON.stringify(res.prom));
  log('first solid x east of sea edge (by z): ' + res.grid.map(r => `z${r.z}:x${r.solidX ?? 'NONE<1500'}`).join(' '));
  log('errors: ' + (errs.slice(0, 5).join(' | ') || 'none'));
  await b.close();
})().catch(e => { console.error('FATAL', e); process.exit(1); });
