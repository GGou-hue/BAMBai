// Probe 33: compare render at koli spot vs z=-2400, noon
const { chromium } = require('playwright-core');
const URL = process.env.PROBE_URL || 'http://localhost:5173/?who=arjun';
(async () => {
  const b = await chromium.launchPersistentContext('reference/story/.edge-profile', { channel: 'msedge', headless: true, viewport: { width: 1280, height: 720 } });
  const p = b.pages()[0] || await b.newPage();
  await p.goto(URL, { waitUntil: 'commit', timeout: 60000 });
  await p.waitForFunction('window.__game !== undefined', null, { timeout: 600000 });
  await p.waitForFunction(`!document.querySelector('.nu-screen.nu-loading')`, null, { timeout: 600000 }).catch(() => {});
  await p.waitForTimeout(2000);
  await p.evaluate(() => { (document.querySelector('[data-a=play]') || document.querySelector('.nu-play'))?.click(); });
  await p.waitForFunction('!!window.__game?.player', null, { timeout: 120000 }).catch(() => {});
  await p.waitForFunction('!window.__game.locked && !window.__game.paused', null, { timeout: 180000 }).catch(() => {});
  await p.waitForTimeout(1000);
  await p.evaluate(() => setInterval(() => { const g = window.__game; if (g) { g.locked = false; g.paused = false; } }, 400));
  await p.evaluate(() => document.querySelector('#nu-story-card')?.click());
  await p.waitForTimeout(1500);
  await p.evaluate(() => { window.__game.weather.fixedHour = 12; });
  await p.waitForTimeout(1500);
  const spots = [
    ['koli', -1905, -2075],
    ['prom2400', -1918, -2400],
    ['prom3000', -1918, -3000],
  ];
  for (const [name, x, z] of spots) {
    await p.evaluate((s) => { const g = window.__game; g.player.teleport({ x: s[1], y: 1.5, z: s[2] }, 0); g.cam.yaw = -Math.PI / 2; g.cam.snap(); }, [name, x, z]);
    await p.waitForTimeout(1800);
    const info = await p.evaluate(() => { const g = window.__game; return { gy: +g.phys.groundY(g.playerPos.x, g.playerPos.z).toFixed(2), py: +g.playerPos.y.toFixed(2), camY: +g.r.camera.position.y.toFixed(1), camPos: g.r.camera.position.x.toFixed(0) + ',' + g.r.camera.position.z.toFixed(0) }; });
    await p.screenshot({ path: 'reference/story/shot-spot-' + name + '.png' });
    console.log(name, JSON.stringify(info));
  }
  await b.close();
})().catch(e => { console.error('FATAL', e); process.exit(1); });
