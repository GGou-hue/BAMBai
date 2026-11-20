// Probe: verify per-vehicle collider dims (colDims) match authored values + drive smoke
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

  const expect = { auto: [.76, 1.37, 1.79], hatchback: [.86, 1.88, 1.42], sedan: [.88, 2.2, 1.49], taxi: [.95, 2.23, 1.54], suv: [.95, 2.18, 1.55], police: [.99, 2.24, 1.77], bus: [1.67, 5.4, 3.31], decker: [1.53, 5.42, 4.24], tanker: [1.33, 3.58, 2.65], minitruck: [1.19, 2.69, 2.57], garbage: [1.29, 3.77, 2.79], ambulance: [1.18, 3.12, 2.23], towtruck: [1.19, 3.52, 2.43], schoolbus: [1.35, 5.26, 2.94], firetruck: [1.25, 4.31, 2.76] };
  const kinds = Object.keys(expect);
  const out = await p.evaluate((kinds) => {
    const g = window.__game, res = [];
    const pp = g.playerPos, hd = g.playerHeading;
    for (const k of kinds) {
      try {
        const ax = pp.x + Math.sin(hd) * 4, az = pp.z + Math.cos(hd) * 4;
        const gy = g.phys.groundY(ax, pp.y + 3, az);
        const v = g.spawnVehicle(k, { x: ax, y: (Number.isFinite(gy) ? gy : pp.y) + 0.4, z: az }, hd, 7);
        const cd = v.colDims;
        res.push(k + '|colDims=' + (cd ? JSON.stringify(cd) : 'MISSING'));
        g.removeVehicle(v);
      } catch (e) { res.push(k + ': ERROR ' + String(e).slice(0, 90)); }
    }
    return res;
  }, kinds);
  let pass = 0, fail = 0;
  for (const r of out) {
    const k = r.split('|')[0];
    const m = r.match(/colDims=(\{.*\})/);
    if (!m) { log(r); fail++; continue; }
    const cd = JSON.parse(m[1]);
    const e = expect[k];
    const ok = Math.abs(cd.hx - e[0]) < .01 && Math.abs(cd.hz === undefined ? e[1] : cd.hz - e[1]) < .01 && Math.abs(cd.top - e[2]) < .01;
    if (ok) pass++; else fail++;
    log(r + ' => ' + (ok ? 'MATCH' : 'MISMATCH expected ' + JSON.stringify(e)));
  }
  log('collider check: ' + pass + ' pass, ' + fail + ' fail');
  // drive smoke: 3 kinds
  for (const kind of ['decker', 'firetruck', 'police']) {
    await p.evaluate((k) => {
      const g = window.__game;
      try { if (g.ride) { g.exitVehicle(); g.removeVehicle(g.ride); } } catch {}
      const pp = g.playerPos, hd = g.playerHeading;
      const ax = pp.x + Math.sin(hd) * 4, az = pp.z + Math.cos(hd) * 4;
      const gy = g.phys.groundY(ax, pp.y + 3, az);
      const v = g.spawnVehicle(k, { x: ax, y: (Number.isFinite(gy) ? gy : pp.y) + 0.4, z: az }, hd, 7);
      g.enterVehicle(v);
    }, kind);
    await p.waitForTimeout(600);
    await p.keyboard.down('KeyW');
    let maxS = 0;
    for (let i = 0; i < 12; i++) { await p.waitForTimeout(250); const s = await p.evaluate(() => +(window.__game.ride?.speed ?? 0).toFixed(1)); if (s > maxS) maxS = s; }
    await p.keyboard.up('KeyW');
    log(kind + ' drive smoke: max ' + maxS + ' m/s');
  }
  log('errors: ' + (errs.length ? errs.slice(0, 5).join(' | ') : 'none'));
  await b.close();
})().catch((e) => { console.error('FATAL', e.message); process.exit(1); });
