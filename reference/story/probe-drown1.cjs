// Probe 15: verify seaWater loop, lake sewage loop, boat minimap blip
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

  const rd = () => p.evaluate(() => { const g = window.__game; if (!g) return { gone: 1 }; return { seaT: +(g.seaT || 0).toFixed(1), swimT: +(g.swimT || 0).toFixed(1), hz: g.hz?.water ? { title: g.hz.water.title, line: (g.hz.water.line || '').slice(0, 40), hurting: !!g.hz.water.hurting } : null, hp: +g.health.toFixed(3), swim: !!g.player?.swimming }; });

  // 1) SEA swim: teleport into the sea just off the promenade
  await p.evaluate(() => { const g = window.__game; g.player.teleport({ x: -1950, y: 0.5, z: -2075 }, 0); });
  await p.waitForTimeout(3000);
  log('sea t+3s: ' + JSON.stringify(await rd()));
  await p.waitForTimeout(7000);
  log('sea t+10s: ' + JSON.stringify(await rd()));
  // health must NOT have drained (grace 40s)
  const seaOk = await p.evaluate(() => { const g = window.__game; return { hp: +g.health.toFixed(3), title: g.hz?.water?.title || null, seaT: +(g.seaT || 0).toFixed(1) }; });
  log('sea verdict: ' + (seaOk.hp > 0.95 && seaOk.seaT > 8 ? 'PASS (no drain in grace, sea timer running)' : 'CHECK: ' + JSON.stringify(seaOk)));
  // get out of the water: teleport onto the deck
  await p.evaluate(() => { const g = window.__game; g.player.teleport({ x: -1920, y: 2.5, z: -2075 }, 0); });
  await p.waitForTimeout(2500);
  log('sea exit: ' + JSON.stringify(await rd()));

  // 2) LAKE swim: sewage loop must still bite after 6s
  await p.evaluate(() => { const g = window.__game; g.player.teleport({ x: -1920, y: 0.5, z: -1000 }, 0); });
  await p.waitForTimeout(9000);
  const lake = await rd();
  log('lake t+9s: ' + JSON.stringify(lake));
  log('lake verdict: ' + (lake.hp < 0.99 && lake.swimT > 6 ? 'PASS (sewage drain active)' : 'CHECK'));

  // 3) boat blip: spawn a boat via cheat, board it, read rideKind
  await p.evaluate(() => { const g = window.__game; g.player.teleport({ x: -1920, y: 2.5, z: -2075 }, 0); });
  await p.waitForTimeout(2000);
  await p.waitForFunction('window.__cheats !== undefined', null, { timeout: 60000 }).catch(() => {});
  await p.evaluate(() => { try { window.__game.cheats.run('KOLIBOAT'); } catch (e) {} });
  await p.waitForTimeout(2000);
  const board = await p.evaluate(() => {
    const g = window.__game;
    let boat = null;
    g.vehicles.forEach((v) => { try { if (v.model?.spec?.boat && (!boat || v.position.distanceTo(g.playerPos) < boat.position.distanceTo(g.playerPos))) boat = v; } catch { } });
    if (!boat) return { err: 'no boat' };
    g.player.teleport({ x: boat.position.x + 3, y: 0.5, z: boat.position.z }, 0);
    g.enterVehicle(boat);
    return { boarded: true, kind: boat.model?.kind };
  });
  await p.waitForTimeout(1500);
  const blip = await p.evaluate(() => { const g = window.__game; return { rideKind: g.hud?.minimap?.rideKind ?? 'MISSING', riding: !!g.ride, kind: g.ride?.model?.kind }; });
  log('board: ' + JSON.stringify(board) + ' blip: ' + JSON.stringify(blip));
  await p.evaluate(() => { const g = window.__game; g.ride && g.exitVehicle(); });
  await p.waitForTimeout(800);
  const blip2 = await p.evaluate(() => { const g = window.__game; return { rideKind: g.hud?.minimap?.rideKind ?? 'MISSING' }; });
  log('after exit rideKind: ' + JSON.stringify(blip2));
  log('errors: ' + (errs.slice(0, 5).join(' | ') || 'none'));
  await b.close();
})().catch(e => { console.error('FATAL', e); process.exit(1); });
