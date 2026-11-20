// Probe: vehicle repair regression (boat+speedboat) + shore strip water/ground mapping
const { chromium } = require('playwright-core');
const URL = process.env.PROBE_URL || 'http://localhost:5173/?who=arjun';
(async () => {
  const b = await chromium.launchPersistentContext('reference/story/.edge-profile', { channel: 'msedge', headless: true, viewport: { width: 1280, height: 720 } });
  const p = b.pages()[0] || await b.newPage();
  const errs = [];
  p.on('pageerror', (e) => errs.push('PAGEERR: ' + String(e).slice(0, 200)));
  p.on('console', (m) => { const t = m.text(); if (/rror|fail/i.test(t)) errs.push('CON: ' + t.slice(0, 200)); });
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
  await p.waitForFunction('window.__seaTraffic !== undefined', null, { timeout: 120000 }).then(() => log('seaTraffic attached')).catch(() => log('no seaTraffic'));

  // 1) shore scan
  const scan = await p.evaluate(() => {
    const g = window.__game, s = g.phys.sea, out = [];
    for (let x = -1990; x <= -1860; x += 13) {
      const z = -2075;
      const gy = g.phys.groundY(x, 6, z);
      const wl = g.phys.waterLevel(x, z, Number.isFinite(gy) ? gy : 6);
      out.push({ x, gy: Number.isFinite(gy) ? +gy.toFixed(2) : 'ninf', wl: Number.isFinite(wl) ? +wl.toFixed(2) : 'ninf', inSea: g.phys.sea && (() => { const P = g.phys.sea.poly; let inside = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const xi = P[i][0], zi = P[i][1], xj = P[j][0], zj = P[j][1]; if (((zi > z) !== (zj > z)) && (x < (xj - xi) * (z - zi) / (zj - zi) + xi)) inside = !inside; } return inside; })() });
    }
    return out;
  });
  log('shore scan z=-2075: ' + scan.map(r => `x${r.x}[g${r.gy}/w${r.wl}${r.inSea ? 'S' : ''}]`).join(' '));

  // 2) teleport player to just east of sea edge, check swim
  await p.evaluate(() => { const g = window.__game, s = g.phys.sea; g.player.teleport({ x: s.x1 + 25, y: 2, z: -2075 }, 0); });
  await p.waitForTimeout(3500);
  const pp = await p.evaluate(() => { const g = window.__game; return { x: +g.playerPos.x.toFixed(0), y: +g.playerPos.y.toFixed(2), z: +g.playerPos.z.toFixed(0), swimming: !!g.player?.swimming, dead: !!g.player?.dead }; });
  log('player at x1+25: ' + JSON.stringify(pp));

  // 3) boat regression: spawn trawler + speedboat in sea
  const boats = await p.evaluate(() => {
    const g = window.__game, s = g.phys.sea;
    const out = {};
    try {
      const v1 = g.spawnVehicle('boat', new (g.playerPos.constructor === Object ? Object : Object)(), 0, 1);
    } catch (e) { out.err1 = String(e).slice(0, 80); }
    // use plain objects via game's own vector class if needed; try three-like first
    try {
      const mk = (x, y, z) => { const V = g.spawnVehicle.length >= 2 ? null : null; return { x, y, z }; };
      // find the vector constructor the game uses: probe via a known call pattern
      out.try1 = 'spawn with object';
      const v1 = g.spawnVehicle('boat', { x: s.x1 - 60, y: 0.3, z: -2075 }, 0, 9101);
      out.boat = v1 ? { kind: v1.kind || 'boat', y: +v1.position.y.toFixed(2) } : 'null';
    } catch (e) { out.err2 = String(e).slice(0, 120); }
    try {
      const v2 = g.spawnVehicle('speedboat', { x: s.x1 - 90, y: 0.3, z: -2075 }, 0, 9102);
      out.speed = v2 ? { kind: v2.kind || 'speedboat', y: +v2.position.y.toFixed(2) } : 'null';
    } catch (e) { out.err3 = String(e).slice(0, 120); }
    return out;
  });
  log('spawn result: ' + JSON.stringify(boats));
  await p.waitForTimeout(4000);
  const floats = await p.evaluate(() => {
    const g = window.__game;
    const out = [];
    for (const v of g.vehicles) {
      if (v.spec?.boat || v.kind === 'boat' || v.kind === 'speedboat') {
        const pos = v.position;
        out.push({ k: v.kind, x: +pos.x.toFixed(0), y: +pos.y.toFixed(2), z: +pos.z.toFixed(0), dep: +v.depth.toFixed(2) });
      }
    }
    return out;
  });
  log('floating boats: ' + JSON.stringify(floats));
  log('errors: ' + (errs.slice(0, 6).join(' | ') || 'none'));
  await b.close();
})().catch(e => { console.error('FATAL', e); process.exit(1); });
