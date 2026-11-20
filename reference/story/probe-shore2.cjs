// Probe 2: map exactly where walkable ground ends near sea edge + dump boats correctly
const { chromium } = require('playwright-core');
const URL = process.env.PROBE_URL || 'http://localhost:5173/?who=arjun';
(async () => {
  const b = await chromium.launchPersistentContext('reference/story/.edge-profile', { channel: 'msedge', headless: true, viewport: { width: 1280, height: 720 } });
  const p = b.pages()[0] || await b.newPage();
  const errs = [];
  p.on('pageerror', (e) => errs.push('PAGEERR: ' + String(e).slice(0, 200)));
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

  // teleport march: x from -1960 (in water) to -1860, record where player survives & stands
  const march = [];
  for (const x of [-1960, -1945, -1937, -1930, -1922, -1914, -1905, -1895, -1885, -1875, -1860]) {
    const r = await p.evaluate((xx) => {
      const g = window.__game;
      g.player.teleport({ x: xx, y: 2.5, z: -2075 }, 0);
      return true;
    }, x);
    await p.waitForTimeout(1800);
    const st = await p.evaluate(() => {
      const g = window.__game;
      const pp = g.playerPos;
      const gy = g.phys.groundY(pp.x, pp.y + 3, pp.z);
      return { x: +pp.x.toFixed(0), y: +pp.y.toFixed(2), z: +pp.z.toFixed(0), swimming: !!g.player?.swimming, dead: !!g.player?.dead, gy: Number.isFinite(gy) ? +gy.toFixed(2) : 'ninf' };
    });
    march.push({ tx: x, ...st });
    if (st.dead) { log('died at tx=' + x + ', reviving via teleport to last good'); await p.evaluate(() => { const g = window.__game; g.player.teleport({ x: -1860, y: 2.5, z: -2075 }, 0); }); await p.waitForTimeout(1500); }
  }
  log('march: ' + march.map(r => `tx${r.tx}->(${r.x},${r.y},${r.z}) ${r.swimming ? 'SWIM' : r.dead ? 'DEAD' : 'stand'} g${r.gy}`).join(' | '));

  // boats dump
  const bd = await p.evaluate(() => {
    const g = window.__game;
    const out = { vt: typeof g.vehicles, n: 0, boats: [] };
    const vs = g.vehicles;
    const arr = vs instanceof Map ? [...vs.values()] : vs instanceof Set ? [...vs] : Array.from(vs || []);
    out.n = arr.length;
    for (const v of arr) {
      try {
        const k = v.kind || (v.spec?.boat ? 'boat?' : '?');
        if (k === 'boat' || k === 'speedboat' || v.spec?.boat) {
          out.boats.push({ k, x: +v.position.x.toFixed(0), y: +v.position.y.toFixed(2), z: +v.position.z.toFixed(0), dep: v.depth !== undefined ? +v.depth.toFixed(2) : '?' });
        }
      } catch (e) { out.boats.push({ err: String(e).slice(0, 60) }); }
    }
    return out;
  });
  log('vehicles: ' + JSON.stringify(bd).slice(0, 600));
  log('errors: ' + (errs.slice(0, 6).join(' | ') || 'none'));
  await b.close();
})().catch(e => { console.error('FATAL', e); process.exit(1); });
