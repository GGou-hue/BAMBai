// Probe: focused auto/taxi handling with reverse-recovery on obstacle
const { chromium } = require('playwright-core');
const URL = process.env.PROBE_URL || 'http://localhost:5173/?who=arjun';
(async () => {
  const b = await chromium.launchPersistentContext('reference/story/.edge-profile', { channel: 'msedge', headless: true, viewport: { width: 1280, height: 720 } });
  const p = b.pages()[0] || await b.newPage();
  const t0 = Date.now();
  const log = (s) => console.log('[' + Math.round((Date.now() - t0) / 1000) + 's] ' + s);
  await p.goto(URL, { waitUntil: 'commit', timeout: 60000 });
  await p.waitForFunction('window.__game !== undefined', null, { timeout: 600000 });
  await p.waitForFunction(`!document.querySelector('.nu-screen.nu-loading')`, null, { timeout: 600000 }).catch(() => log('loading still up'));
  await p.waitForTimeout(2500);
  await p.evaluate(() => { (document.querySelector('[data-a=play]') || document.querySelector('.nu-play'))?.click(); });
  await p.waitForFunction('!!window.__game?.player', null, { timeout: 120000 }).catch(() => log('NO PLAYER'));
  await p.waitForFunction('!window.__game.locked && !window.__game.paused', null, { timeout: 180000 }).then(() => log('unlocked')).catch(() => log('no natural unlock'));
  await p.waitForTimeout(1500);
  await p.evaluate(() => setInterval(() => { const g = window.__game; if (g) { g.locked = false; g.paused = false; } }, 400));

  const driveWithRecovery = async (maxSamples) => {
    const speeds = [];
    let stuck = 0;
    for (let i = 0; i < maxSamples; i++) {
      await p.waitForTimeout(250);
      const s = await p.evaluate(() => +(window.__game.ride?.speed ?? 0).toFixed(1));
      speeds.push(s);
      if (s < 0.6) { stuck++; if (stuck >= 4) { // reverse out
        await p.keyboard.up('KeyW'); await p.keyboard.down('KeyS');
        await p.waitForTimeout(900); await p.keyboard.up('KeyS'); await p.keyboard.down('KeyA');
        await p.waitForTimeout(500); await p.keyboard.up('KeyA'); await p.keyboard.down('KeyW');
        await p.waitForTimeout(300); stuck = 0; log('  (recovered at t=' + (i * .25).toFixed(1) + 's)');
      } } else stuck = 0;
    }
    return speeds;
  };

  for (const kind of ['auto', 'taxi']) {
    await p.evaluate(() => { try { if (window.__game.ride) window.__game.exitVehicle(); } catch {} });
    await p.waitForTimeout(500);
    await p.evaluate((k) => {
      const g = window.__game;
      const pp = g.playerPos, hd = g.playerHeading;
      const ax = pp.x + Math.sin(hd) * 4, az = pp.z + Math.cos(hd) * 4;
      const gy = g.phys.groundY(ax, pp.y + 3, az);
      const v = g.spawnVehicle(k, { x: ax, y: (Number.isFinite(gy) ? gy : pp.y) + 0.4, z: az }, hd, 7);
      g.enterVehicle(v);
    }, kind);
    await p.waitForTimeout(1500);
    await p.keyboard.down('KeyW');
    const speeds = await driveWithRecovery(48);
    await p.keyboard.up('KeyW');
    const top = Math.max(...speeds);
    const t90 = speeds.findIndex((s) => s >= top * .9) * 0.25;
    log(kind + ' accel: top=' + top + ' m/s, t90%=' + t90 + 's, curve=' + speeds.filter((_, i) => i % 4 === 0).join(','));
    // brake from top-ish speed
    await p.keyboard.down('KeyW'); await p.waitForTimeout(1500); await p.keyboard.up('KeyW');
    const v0 = await p.evaluate(() => +(window.__game.ride?.speed ?? 0).toFixed(1));
    await p.keyboard.down('KeyS');
    let tStop = 0;
    while (tStop < 6) { await p.waitForTimeout(250); tStop += 0.25; const s = await p.evaluate(() => +(window.__game.ride?.speed ?? 0).toFixed(1)); if (s < 0.5) break; }
    await p.keyboard.up('KeyS');
    log(kind + ' brake: ' + v0 + '->0 in ' + tStop.toFixed(2) + 's');
    // steer at speed
    await p.keyboard.down('KeyW'); await p.waitForTimeout(2500);
    const mid = await p.evaluate(() => +(window.__game.ride?.speed ?? 0).toFixed(1));
    await p.keyboard.down('KeyA');
    const h0 = await p.evaluate(() => +(window.__game.ride?.heading ?? 0).toFixed(3));
    let minUp = 1;
    for (let i = 0; i < 8; i++) { await p.waitForTimeout(250); const r = await p.evaluate(() => { const v = window.__game.ride; if (!v) return null; const q = v.body.rotation(); return { h: +v.heading.toFixed(3), up: +(1 - 2 * (q.x * q.x + q.z * q.z)).toFixed(3) }; }); if (r && r.up < minUp) minUp = r.up; }
    const h1 = await p.evaluate(() => +(window.__game.ride?.heading ?? 0).toFixed(3));
    await p.keyboard.up('KeyA'); await p.keyboard.up('KeyW');
    let dh = Math.abs(h1 - h0); if (dh > Math.PI) dh = 2 * Math.PI - dh;
    log(kind + ' steer: yawRate=' + (dh / 2).toFixed(2) + ' rad/s @' + mid + ' m/s, maxBank=' + ((1 - minUp) * 100).toFixed(1) + '%');
  }
  await b.close();
})().catch((e) => { console.error('FATAL', e.message); process.exit(1); });
