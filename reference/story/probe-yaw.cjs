// Probe 32: find which yaw faces the sea; measure sea pixels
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
  await p.evaluate(async () => {
    const g = window.__game;
    const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
    for (let x = 0; x >= -1900; x -= 400) { g.player.teleport({ x: Math.max(x, -1900), y: 1.5, z: g.playerPos.z }, 0); await sleep(1200); }
    g.player.teleport({ x: -1918, y: 1.5, z: -2400 }, 0);
  });
  await p.waitForTimeout(2000);
  await p.evaluate(() => { window.__game.weather.fixedHour = 12; });
  await p.waitForTimeout(1500);
  for (const yaw of ['0', 'Math.PI/2', 'Math.PI', '-Math.PI/2']) {
    await p.evaluate((y) => { const g = window.__game; g.cam.yaw = eval(y); g.cam.snap(); }, yaw);
    await p.waitForTimeout(1200);
    await p.screenshot({ path: 'reference/story/shot-yaw-' + yaw.replace(/[^-\d]/g, '') + '.png' });
    // measure blue-dominant pixels (sea) via canvas readback
    const sea = await p.evaluate(() => {
      const c = document.createElement('canvas'); c.width = 64; c.height = 36;
      const gl = document.querySelector('canvas').getContext('webgl');
      return 'gl-readback-unavailable';
    }).catch(() => 'x');
    console.log('yaw', yaw, 'shot taken', sea);
  }
  await b.close();
})().catch(e => { console.error('FATAL', e); process.exit(1); });
