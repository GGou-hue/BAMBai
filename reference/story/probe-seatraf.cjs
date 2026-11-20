// Probe: sea traffic — moored + cruising trawlers (rich diagnostics)
const { chromium } = require('playwright-core');
const URL = process.env.PROBE_URL || 'http://localhost:5173/?who=arjun';
(async () => {
  const b = await chromium.launchPersistentContext('reference/story/.edge-profile', { channel: 'msedge', headless: true, viewport: { width: 1280, height: 720 } });
  const p = b.pages()[0] || await b.newPage();
  const errs = [];
  p.on('pageerror', (e) => errs.push('PAGEERR: ' + String(e).slice(0, 200)));
  p.on('console', (m) => { const t = m.text(); if (/seaTraffic|rror|fail/i.test(t)) errs.push('CON: ' + t.slice(0, 200)); });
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
  await p.waitForFunction('window.__seaTraffic !== undefined', null, { timeout: 120000 }).then(() => log('seaTraffic attached')).catch(() => log('SEA TRAFFIC NEVER ATTACHED'));
  const inv = await p.evaluate(() => {
    const st = window.__seaTraffic;
    if (!st) return null;
    return { boats: st.boats.length, modes: st.boats.map((r) => r.mode).join(','), hasSea: !!st.sea };
  });
  log('inventory: ' + JSON.stringify(inv));
  if (!inv) { log('CONSOLE HITS: ' + errs.slice(0, 8).join(' | ')); await b.close(); return; }
  // find a coastal spot that actually has ground (teleporting over the void
  // hole kills the player and respawns them at an outpost)
  const scan = await p.evaluate(() => {
    const g = window.__game, s = g.phys.sea, out = [];
    for (const z of [-2075, -1500, -1000, -500, 0, 500, 1000]) {
      const gx = s.x1 + 25;
      const gy = g.phys.groundY(gx, 6, z);
      const wx = s.x1 - 15;
      const wl = g.phys.waterLevel(wx, z, 5);
      out.push({ z, gy: Number.isFinite(gy) ? +gy.toFixed(2) : 'ninf', wl: Number.isFinite(wl) ? +wl.toFixed(2) : 'ninf' });
    }
    return out;
  });
  log('coast scan: ' + JSON.stringify(scan));
  const good = scan.filter((r) => r.gy !== 'ninf' && r.gy > -2 && r.wl !== 'ninf' && r.wl > -1 && r.wl < 0.5);
  const zPick = good.length ? good[Math.floor(good.length / 2)].z : -1000;
  log('teleport target z: ' + zPick);
  await p.evaluate((zz) => {
    const g = window.__game, s = g.phys.sea;
    g.player.teleport({ x: s.x1 + 25, y: 2, z: zz }, 0);
  }, zPick);
  await p.waitForTimeout(4000);
  const pp0 = await p.evaluate(() => { const g = window.__game; return { x: +g.playerPos.x.toFixed(0), y: +g.playerPos.y.toFixed(1), z: +g.playerPos.z.toFixed(0), dead: !!g.player?.dead, swimming: !!g.player?.swimming }; });
  log('player after teleport: ' + JSON.stringify(pp0));
  const dump = await p.evaluate(() => {
    const g = window.__game, st = window.__seaTraffic;
    const pp = g.playerPos ? { x: +g.playerPos.x.toFixed(0), y: +g.playerPos.y.toFixed(1), z: +g.playerPos.z.toFixed(0) } : null;
    if (!st) return { pp, boats: 'NO SEA TRAFFIC' };
    return {
      pp,
      boats: st.boats.map((r) => {
        try {
          const v = r.v, pos = v.position;
          const wl = g.phys.waterLevel(pos.x, pos.z, pos.y);
          return {
            m: r.mode[0], z0: +r.z0.toFixed(0),
            x: +pos.x.toFixed(0), y: +pos.y.toFixed(2), z: +pos.z.toFixed(0),
            dep: +v.depth.toFixed(2), wl: Number.isFinite(wl) ? +wl.toFixed(2) : 'ninf',
            inSea: st.inSea(pos.x, pos.z), sp: +Math.hypot(v.linvel?.().x || 0, v.linvel?.().z || 0).toFixed(1)
          };
        } catch (e) { return { m: r.mode[0], err: String(e).slice(0, 60) }; }
      })
    };
  });
  log('state: ' + JSON.stringify(dump));
  // wait for streaming to bring boats near the player's latitude
  await p.waitForTimeout(6000);
  const dump2 = await p.evaluate(() => {
    const g = window.__game, st = window.__seaTraffic;
    if (!st) return { boats: 'GONE' };
    return {
      pp: { x: +g.playerPos.x.toFixed(0), z: +g.playerPos.z.toFixed(0) },
      boats: st.boats.map((r) => {
        try {
          const v = r.v, pos = v.position;
          return { m: r.mode[0], x: +pos.x.toFixed(0), y: +pos.y.toFixed(2), z: +pos.z.toFixed(0), dep: +v.depth.toFixed(2), inSea: st.inSea(pos.x, pos.z) };
        } catch (e) { return { m: r.mode[0], err: String(e).slice(0, 50) }; }
      })
    };
  });
  log('state+6s: ' + JSON.stringify(dump2));
  const sail = [];
  for (let i = 0; i < 12; i++) {
    await p.waitForTimeout(1000);
    sail.push(await p.evaluate(() => {
      const st = window.__seaTraffic;
      if (!st) return 'x';
      const c = st.boats.find((r) => r.mode === 'cruise' && r.v && Number.isFinite(r.v.position?.x));
      if (!c) return 'x';
      return `${(+c.v.position.x).toFixed(0)},${(+c.v.position.z).toFixed(0)}/${(+c.v.speed).toFixed(1)}/d${c.dir}`;
    }));
  }
  log('cruiser x,z/speed/dir: ' + sail.join(' '));
  log('CONSOLE HITS: ' + (errs.slice(0, 6).join(' | ') || 'none'));
  await b.close();
})().catch((e) => { console.error('FATAL', e.message); process.exit(1); });
