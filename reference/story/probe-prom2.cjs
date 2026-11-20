// Probe 2: do promenade colliders exist in the physics world? + full teleport dumps
const { chromium } = require('playwright-core');
const URL = process.env.PROBE_URL || 'http://localhost:5173/?who=arjun';
(async () => {
  const b = await chromium.launchPersistentContext('reference/story/.edge-profile', { channel: 'msedge', headless: true, viewport: { width: 1280, height: 720 } });
  const p = b.pages()[0] || await b.newPage();
  const errs = [], logs = [];
  p.on('pageerror', (e) => errs.push('PAGEERR: ' + String(e).slice(0, 200)));
  p.on('console', (m) => { const t = m.text(); if (/\[city\]|rror|fail/i.test(t)) { logs.push(t.slice(0, 250)); errs.push('CON: ' + t.slice(0, 200)); } });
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
  for (const l of logs) if (l.includes('[city]')) log('BOOTLOG: ' + l);

  // scan rapier colliders near the deck at z=-2075
  const scan = await p.evaluate(() => {
    const g = window.__game;
    const world = g.phys.world;
    const out = { total: 0, near: [] };
    try {
      const cs = world.colliders;
      const n = cs.len ? cs.len() : 0;
      out.total = n;
      for (let i = 0; i < n && out.near.length < 12; i++) {
        const c = cs.get(i);
        if (!c) continue;
        const t = c.translation();
        if (t.x > -1950 && t.x < -1880 && Math.abs(t.z + 2075) < 130) {
          out.near.push({ x: +t.x.toFixed(1), y: +t.y.toFixed(2), z: +t.z.toFixed(1) });
        }
      }
    } catch (e) { out.err = String(e).slice(0, 120); }
    return out;
  });
  log('colliders near deck z=-2075: ' + JSON.stringify(scan));

  // teleport tests with full dumps
  for (const z of [-2075, -1000, 0]) {
    await p.evaluate((zz) => { const g = window.__game; g.player.teleport({ x: -1920, y: 2.5, z: zz }, 0); }, z);
    await p.waitForTimeout(1600);
    const st = await p.evaluate(() => {
      const g = window.__game, pp = g.playerPos;
      const gy = g.phys.groundY(pp.x, pp.y + 3, pp.z);
      const wl = g.phys.waterLevel(pp.x, pp.z, Number.isFinite(gy) ? gy : 6);
      return { x: +pp.x.toFixed(1), y: +pp.y.toFixed(2), z: +pp.z.toFixed(0), swim: !!g.player?.swimming, dead: !!g.player?.dead, gy: Number.isFinite(gy) ? +gy.toFixed(2) : 'ninf', wl: Number.isFinite(wl) ? +wl.toFixed(2) : 'ninf' };
    });
    log('teleport z=' + z + ' -> ' + JSON.stringify(st));
    if (st.dead) await p.waitForTimeout(2500);
  }

  // fleet
  const fleet = await p.evaluate(() => {
    const st = window.__seaTraffic;
    if (!st) return null;
    return { n: st.boats.length, boats: st.boats.map((r) => { try { const v = r.v; return { m: r.mode[0] + (r.fast ? 'F' : ''), x: +v.position.x.toFixed(0), y: +v.position.y.toFixed(2), z: +v.position.z.toFixed(0), sp: +Math.hypot(v.linvel?.().x || 0, v.linvel?.().z || 0).toFixed(1) }; } catch (e) { return { err: 1 }; } }) };
  });
  log('fleet: ' + JSON.stringify(fleet));
  await b.close();
})().catch(e => { console.error('FATAL', e); process.exit(1); });
