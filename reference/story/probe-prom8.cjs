// Probe 8: final verification — south deck walk early, SPEEDBOAT cheat, freeze diagnosis, sea-side shot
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

  // 1) SOUTH deck walk immediately (early session)
  const walk = [];
  for (const z of [-2075, -3000, -3800, -4400, -5000, -5600]) {
    await p.evaluate((zz) => { const g = window.__game; g.player.teleport({ x: -1920, y: 2.5, z: zz }, 0); }, z);
    await p.waitForTimeout(1800);
    const st = await p.evaluate(() => { const g = window.__game, pp = g.playerPos, bt = g.player?.body?.translation?.(); return { pz: +pp.z.toFixed(0), py: +pp.y.toFixed(2), bz: bt ? +bt.z.toFixed(0) : null, by: bt ? +bt.y.toFixed(2) : null, swim: !!g.player?.swimming, dead: !!g.player?.dead }; });
    walk.push({ z, ...st });
  }
  log('south walk: ' + walk.map(r => `z${r.z}->(${r.pz},${r.py}|body ${r.bz},${r.by}) ${r.swim ? 'SWIM' : r.dead ? 'DEAD' : 'stand'}`).join(' | '));

  // 2) SPEEDBOAT cheat
  await p.waitForFunction('window.__cheats !== undefined', null, { timeout: 60000 }).catch(() => {});
  await p.evaluate(() => { const g = window.__game; g.player.teleport({ x: -1918, y: 2.5, z: -2075 }, 0); });
  await p.waitForTimeout(1500);
  const cheat = await p.evaluate(() => {
    const g = window.__game;
    try { g.cheats.run('SPEEDBOAT'); } catch (e) { return { err: String(e).slice(0, 120) }; }
    return { ran: true };
  });
  await p.waitForTimeout(2500);
  const cveh = await p.evaluate(() => {
    const g = window.__game;
    let found = null;
    g.vehicles.forEach((v) => { if (v.spec?.kind === 'speedboat' || (v.spec?.boat && v.spec?.topSpeed > 30)) found = { x: +v.position.x.toFixed(0), y: +v.position.y.toFixed(2), z: +v.position.z.toFixed(0), top: v.spec.topSpeed }; });
    return found;
  });
  log('SPEEDBOAT cheat: ' + JSON.stringify(cheat) + ' -> ' + JSON.stringify(cveh));

  // 3) late freeze diagnosis
  await p.waitForTimeout(60000);
  await p.evaluate(() => { const g = window.__game; g.player.teleport({ x: -1920, y: 2.5, z: -3000 }, 0); });
  await p.waitForTimeout(2500);
  const late = await p.evaluate(() => {
    const g = window.__game, pp = g.playerPos, bt = g.player?.body?.translation?.();
    return { playerPos: { x: +pp.x.toFixed(0), y: +pp.y.toFixed(2), z: +pp.z.toFixed(0) }, body: bt ? { x: +bt.x.toFixed(0), y: +bt.y.toFixed(2), z: +bt.z.toFixed(0) } : null, locked: !!g.locked, paused: !!g.paused, script: g.script?.active ?? g.cutscene ?? 'n/a', riding: g.ride ? 'veh' : 'foot' };
  });
  log('late teleport check: ' + JSON.stringify(late));

  // 4) sea-side screenshot: stand in the water west of the wall, look east at the promenade
  await p.evaluate(() => { const g = window.__game; g.player.teleport({ x: -1948, y: 0.5, z: -2075 }, 0); if (g.cam) { g.cam.yaw = Math.PI / 2; } });
  await p.waitForTimeout(2500);
  await p.screenshot({ path: 'reference/story/shot-prom-seaside.png' });
  log('seaside screenshot saved');
  log('errors: ' + (errs.slice(0, 5).join(' | ') || 'none'));
  await b.close();
})().catch(e => { console.error('FATAL', e); process.exit(1); });
