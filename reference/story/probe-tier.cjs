// Probe 38: night/golden at forced medium tier (lampLights on)
const { chromium } = require('playwright-core');
const URL = process.env.PROBE_URL || 'http://localhost:5173/?who=arjun';
(async () => {
  const b = await chromium.launchPersistentContext('reference/story/.edge-profile', { channel: 'msedge', headless: true, viewport: { width: 1280, height: 720 } });
  const p = b.pages()[0] || await b.newPage();
  const errs = [];
  p.on('pageerror', (e) => errs.push(String(e).slice(0, 120)));
  await p.goto(URL, { waitUntil: 'commit', timeout: 60000 });
  await p.waitForFunction('window.__game !== undefined', null, { timeout: 600000 });
  await p.waitForFunction(`!document.querySelector('.nu-screen.nu-loading')`, null, { timeout: 600000 }).catch(() => {});
  await p.waitForTimeout(2000);
  await p.evaluate(() => { (document.querySelector('[data-a=play]') || document.querySelector('.nu-play'))?.click(); });
  await p.waitForFunction('!!window.__game?.player', null, { timeout: 120000 }).catch(() => {});
  await p.waitForFunction('!window.__game.locked && !window.__game.paused', null, { timeout: 180000 }).catch(() => {});
  await p.waitForTimeout(800);
  await p.evaluate(() => {
    window.__probeToken = 1;
    setInterval(() => { const g = window.__game; if (g) { g.locked = false; g.paused = false; } }, 400);
  });
  await p.waitForFunction("!!document.querySelector('#nu-story-card')", null, { timeout: 60000 }).catch(() => {});
  await p.keyboard.press('Escape');
  await p.waitForFunction("!document.querySelector('#nu-story-card')", null, { timeout: 15000 }).catch(() => {});
  // force medium tier
  await p.evaluate(() => { window.__game.r.applyTier('medium'); });
  await p.waitForTimeout(1500);
  for (let x = 0; x >= -1900; x -= 400) {
    await p.evaluate((xx) => { window.__game.player.teleport({ x: Math.max(xx, -1900), y: 1.5, z: window.__game.playerPos.z }, 0); }, x);
    await p.waitForTimeout(1300);
  }
  await p.evaluate(() => { window.__game.player.teleport({ x: -1918, y: 1.5, z: -2400 }, 0); });
  await p.waitForTimeout(1800);
  const resume = async () => {
    const has = await p.evaluate(() => !!document.querySelector('.nu-pause')).catch(() => false);
    if (has) await p.evaluate(() => document.querySelector('.nu-pause button[data-a=resume]')?.click());
    await p.waitForTimeout(400);
  };
  const shot = async (name, hour, yaw) => {
    await resume();
    await p.evaluate((h) => { window.__game.weather.fixedHour = h; }, hour);
    await p.waitForTimeout(1800);
    await resume();
    await p.evaluate((y) => { const g = window.__game; g.cam.yaw = y; if (g.cam.snap) g.cam.snap(); }, yaw);
    await p.waitForTimeout(1300);
    await resume();
    await p.screenshot({ path: 'reference/story/shot-p4m-' + name + '.png' });
    console.log('shot', name);
  };
  await shot('golden-sea', 18.05, -Math.PI / 2);
  await shot('night-city', 20.8, 0);
  await shot('night-sea', 20.8, -Math.PI / 2);
  console.log('errors:', errs.slice(0, 3).join('|') || 'none');
  await b.close();
})().catch(e => { console.error('FATAL', e); process.exit(1); });
