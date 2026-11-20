// Probe: KOLIBOAT cheat + lake/jetty water survey
const { chromium } = require('playwright-core');
const URL = process.env.PROBE_URL || 'http://localhost:5173/?who=arjun';
(async () => {
  const b = await chromium.launchPersistentContext('reference/story/.edge-profile', { channel: 'msedge', headless: true, viewport: { width: 1280, height: 720 } });
  const p = b.pages()[0] || await b.newPage();
  const errs = [];
  p.on('pageerror', (e) => errs.push(String(e).slice(0, 160)));
  p.on('console', (m) => { const t = m.text(); errs.push('CON: ' + t.slice(0, 200)); });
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
  await p.waitForFunction('window.__cheats !== undefined', null, { timeout: 120000 }).then(() => log('cheat layer attached')).catch(() => log('CHEAT LAYER NEVER ATTACHED'));
  const survey = await p.evaluate(() => {
    const g = window.__game, lk = g.phys.lake, sea = g.phys.sea;
    const wl = (x, z) => { const v = g.phys.waterLevel(x, z, 5); return Number.isFinite(v) ? +v.toFixed(2) : 'void'; };
    return {
      lake: lk ? { x0: lk.x0, x1: lk.x1, z0: lk.z0, z1: lk.z1, y: lk.y } : null,
      jettyArea: [[1658, -4211], [1620, -4180], [1700, -4250], [1658, -4150]].map(([x, z]) => wl(x, z)),
      lakeSample: lk ? [[lk.x0 + 50, (lk.z0 + lk.z1) / 2], [(lk.x0 + lk.x1) / 2, (lk.z0 + lk.z1) / 2]].map(([x, z]) => wl(x, z)) : null
    };
  });
  log('water survey: ' + JSON.stringify(survey));
  // KOLIBOAT cheat: run it near the sea shore (teleport to shore first)
  await p.evaluate(() => {
    const g = window.__game, s = g.phys.sea;
    g.player.teleport({ x: s.x1 + 30, y: 1.5, z: -2075 }, 0);
  });
  await p.waitForTimeout(1200);
  const cheat = await p.evaluate(() => {
    const g = window.__game;
    const ok = window.__cheats.run('KOLIBOAT');
    let boat = null;
    for (const v of g.vehicles) { if (v.model?.kind === 'boat') boat = v; }
    return { ok, boat: boat ? { pos: { x: +boat.position.x.toFixed(0), y: +boat.position.y.toFixed(2), z: +boat.position.z.toFixed(0) }, depth: +boat.depth.toFixed(2) } : null, ppos: { x: +g.playerPos.x.toFixed(0), z: +g.playerPos.z.toFixed(0) } };
  });
  log('KOLIBOAT: ' + JSON.stringify(cheat));
  await p.waitForTimeout(2500);
  const st = await p.evaluate(() => { const g = window.__game, v = g.ride; return v ? { y: +v.position.y.toFixed(2), depth: +v.depth.toFixed(2), stalled: v.stalled, dist: +Math.hypot(v.position.x - g.playerPos.x, v.position.z - g.playerPos.z).toFixed(1) } : null; });
  log('trawler state: ' + JSON.stringify(st));
  log('CONSOLE (' + errs.length + '): ' + errs.filter((e) => e.includes('gameplay') || e.includes('Cheat') || e.includes('rror') || e.includes('fail')).slice(0, 8).join(' | '));
  await b.close();
})().catch((e) => { console.error('FATAL', e.message); process.exit(1); });
