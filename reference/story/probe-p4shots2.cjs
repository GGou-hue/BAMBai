// Probe 29: Phase 4 visual audit v2 — dismiss story card first
const { chromium } = require('playwright-core');
const URL = process.env.PROBE_URL || 'http://localhost:5173/?who=arjun';
(async () => {
  const b = await chromium.launchPersistentContext('reference/story/.edge-profile', { channel: 'msedge', headless: true, viewport: { width: 1280, height: 720 } });
  const p = b.pages()[0] || await b.newPage();
  const errs = [];
  p.on('pageerror', (e) => errs.push(String(e).slice(0, 120)));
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
  // dismiss the story card (class nu-story-card; click or Escape)
  await p.evaluate(() => document.querySelector('#nu-story-card')?.click());
  await p.waitForTimeout(500);
  await p.evaluate(() => document.querySelector('#nu-story-card')?.click());
  await p.waitForFunction("!document.querySelector('#nu-story-card')", null, { timeout: 15000 }).catch(() => {});
  log('story card gone: ' + !(await p.evaluate(() => !!document.querySelector('#nu-story-card'))));

  await p.evaluate(async () => {
    const g = window.__game;
    const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
    for (let x = 0; x >= -1900; x -= 400) { g.player.teleport({ x: Math.max(x, -1900), y: 1.5, z: g.playerPos.z }, 0); await sleep(1200); }
    g.player.teleport({ x: -1918, y: 1.5, z: -2400 }, 0);
  });
  await p.waitForTimeout(2000);

  const shot = async (name, hour, rain) => {
    await p.evaluate((h) => { window.__game.weather.fixedHour = h; }, hour);
    await p.evaluate((r) => { window.__game.weather.rain = window.__game.weather.targetRain = r; }, rain ?? 0);
    await p.evaluate(() => { const g = window.__game; g.cam.yaw = -Math.PI / 2; g.cam.snap(); });
    await p.waitForTimeout(2500);
    await p.screenshot({ path: 'reference/story/shot-p4-' + name + '.png' });
    log('shot ' + name);
  };
  await shot('golden', 18.05, 0);
  await shot('night', 20.8, 0);
  await shot('monsoon', 14, 0.8);
  log('errors: ' + (errs.slice(0, 4).join(' | ') || 'none'));
  await b.close();
})().catch(e => { console.error('FATAL', e); process.exit(1); });
