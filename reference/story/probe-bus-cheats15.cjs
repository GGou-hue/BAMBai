// Probe 15 (final regression): bus-vs-car via body reads + full cheat suite typed
const { chromium } = require('playwright-core');
const URL = process.env.PROBE_URL || 'http://localhost:5173/';
const PROFILE = 'reference/story/.edge-profile';
(async () => {
  const b = await chromium.launchPersistentContext(PROFILE, { channel: 'msedge', headless: true, viewport: { width: 1280, height: 720 } });
  const p = b.pages()[0] || await b.newPage();
  const errs = [];
  p.on('pageerror', (e) => errs.push('pageerror: ' + String(e).slice(0, 250)));
  const t0 = Date.now();
  const log = (s) => console.log('[' + Math.round((Date.now() - t0) / 1000) + 's] ' + s);
  await p.goto(URL, { waitUntil: 'commit', timeout: 60000 });
  await p.waitForFunction('window.__game !== undefined', null, { timeout: 600000 });
  await p.waitForFunction(`!document.querySelector('.nu-screen.nu-loading')`, null, { timeout: 600000 }).catch(() => log('loading still up'));
  await p.waitForTimeout(2500);
  await p.evaluate(() => { (document.querySelector('[data-a=play]') || document.querySelector('.nu-play'))?.click(); });
  await p.waitForFunction('!!window.__game?.player', null, { timeout: 120000 }).catch(() => log('NO PLAYER'));
  const unlocked = await p.waitForFunction('!window.__game.locked && !window.__game.paused', null, { timeout: 180000 }).then(() => true).catch(() => false);
  log('natural unlock: ' + unlocked);
  await p.waitForTimeout(1500);

  // ---- 1. bus vs parked car (body-level reads) ----
  const v = await p.evaluate(async () => {
    const g = window.__game;
    try { if (g.ride) g.exitVehicle(); } catch (e) {}
    const pp = { x: g.playerPos.x, z: g.playerPos.z };
    const car = g.spawnVehicle('hatchback', { x: pp.x + Math.sin(g.playerHeading) * 16, y: 0.6, z: pp.z + Math.cos(g.playerHeading) * 16 }, g.playerHeading + Math.PI / 2, 77);
    const bus = g.spawnVehicle('bus', { x: pp.x, y: 0.6, z: pp.z }, g.playerHeading, 4242);
    const aim = [Math.sin(g.playerHeading), Math.cos(g.playerHeading)];
    const series = []; let maxSigned = -1e9;
    for (let i = 0; i < 240; i++) {
      await new Promise((res) => requestAnimationFrame(res));
      const bp = bus.body.translation(), cp = car.body.translation();
      const s = (bp.x - cp.x) * aim[0] + (bp.z - cp.z) * aim[1];
      if (i % 20 === 0) series.push(+s.toFixed(1));
      if (s > maxSigned) maxSigned = s;
      if (s < -7) bus.body.setLinvel({ x: aim[0] * 14, y: 0, z: aim[1] * 14 }, true);
    }
    const carMoved = +Math.hypot(car.body.translation().x - (pp.x + aim[0] * 16), car.body.translation().z - (pp.z + aim[1] * 16)).toFixed(2);
    const res = { series, maxSigned: +maxSigned.toFixed(2), carMoved };
    try { g.removeVehicle(bus); g.removeVehicle(car); } catch (e) {}
    return res;
  });
  log('BUSvsCAR: ' + JSON.stringify(v));

  // ---- 2. cheat suite ----
  const c = await p.evaluate(() => {
    const g = window.__game;
    const before = [...g.vehicles].map((x) => x.model?.kind);
    let dialErr = '';
    try { g.cheats.run('TANKER'); } catch (e) { dialErr = String(e).slice(0, 80); }
    return { engine: g.cheats?.constructor?.name, overlay: window.__cheats?.constructor?.name, dialErr, money0: g.money, tankerBefore: before.includes('tanker') };
  });
  await p.waitForTimeout(1500);
  const tankerOk = await p.evaluate(() => [...window.__game.vehicles].some((x) => x.model?.kind === 'tanker'));
  await p.keyboard.type('PAISAPAISA', { delay: 70 });
  await p.waitForTimeout(800);
  const money1 = await p.evaluate(() => window.__game.money);
  await p.keyboard.type('COPTER', { delay: 70 });
  await p.waitForTimeout(700);
  const copterToast = await p.evaluate(() => document.querySelector('.nu-toasts')?.textContent?.trim().slice(0, 120) || '');
  await p.keyboard.type('SKYFALL', { delay: 70 });
  await p.waitForTimeout(1000);
  const sky = await p.evaluate(() => +window.__game.player.body.translation().y.toFixed(1));
  log('CHEATS: ' + JSON.stringify({ engine: c.engine, overlay: c.overlay, dialErr: c.dialErr, tankerSpawned: tankerOk && !c.tankerBefore, money0: c.money0, moneyAfterAlias: money1, copterToast, skyYAfter1s: sky }));
  log('errors: ' + (errs.length ? errs.slice(0, 6).join(' | ') : 'none'));
  await b.close();
})().catch((e) => { console.error('FATAL', e.message); process.exit(1); });
