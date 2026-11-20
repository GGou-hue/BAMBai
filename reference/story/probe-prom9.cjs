// Probe 9: far-south deck (with streaming waits) + SPEEDBOAT cheat vehicle check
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

  // far-south deck with streaming waits + retry
  const walk = [];
  for (const z of [-4400, -5000, -5600]) {
    let ok = false;
    for (let attempt = 0; attempt < 3 && !ok; attempt++) {
      await p.evaluate((zz) => { const g = window.__game; g.player.teleport({ x: -1920, y: 2.5, z: zz }, 0); }, z);
      await p.waitForTimeout(attempt === 0 ? 6000 : 10000);
      const st = await p.evaluate((zz) => { const g = window.__game, pp = g.playerPos; return { at: Math.abs(pp.z - zz) < 40 && Math.abs(pp.x + 1920) < 40, y: +pp.y.toFixed(2), swim: !!g.player?.swimming, dead: !!g.player?.dead }; }, z);
      if (st.at) { walk.push({ z, ...st }); ok = true; }
    }
    if (!ok) walk.push({ z, fail: true });
  }
  log('far-south walk: ' + walk.map(r => r.fail ? `z${r.z} FAIL` : `z${r.z}->y${r.y} ${r.swim ? 'SWIM' : r.dead ? 'DEAD' : 'stand'}`).join(' | '));

  // SPEEDBOAT cheat: count + identify new vehicle
  await p.evaluate(() => { const g = window.__game; g.player.teleport({ x: -1918, y: 2.5, z: -2075 }, 0); });
  await p.waitForTimeout(2000);
  const res = await p.evaluate(() => {
    const g = window.__game;
    const before = g.vehicles.size;
    let err = null;
    try { g.cheats.run('SPEEDBOAT'); } catch (e) { err = String(e).slice(0, 120); }
    return { before, err };
  });
  await p.waitForTimeout(3000);
  const res2 = await p.evaluate((before) => {
    const g = window.__game;
    const list = [];
    g.vehicles.forEach((v) => { try { const nm = v.root?.name || v.model?.root?.name || '?'; list.push(nm + '@' + v.position.x.toFixed(0) + ',' + v.position.z.toFixed(0)); } catch { list.push('?'); } });
    return { after: g.vehicles.size, list: list.filter(n => n.includes('boat') || n.includes('speed')) };
  }, res.before);
  log('SPEEDBOAT cheat: before=' + res.before + ' after=' + res2.after + ' err=' + res.err + ' boats=' + JSON.stringify(res2.list));
  log('errors: ' + (errs.slice(0, 5).join(' | ') || 'none'));
  await b.close();
})().catch(e => { console.error('FATAL', e); process.exit(1); });
