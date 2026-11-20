// Probe 35: debug why state check fails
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
  await p.waitForTimeout(800);
  await p.evaluate(() => {
    window.__probeToken = 1;
    setInterval(() => { const g = window.__game; if (g) { g.locked = false; g.paused = false; } }, 400);
    document.querySelector('#nu-story-card')?.click();
  });
  await p.waitForTimeout(1500);
  await p.evaluate(() => { window.__game.weather.fixedHour = 18.05; });
  for (let i = 0; i < 4; i++) {
    await p.waitForTimeout(1500);
    const st = await p.evaluate(() => { const g = window.__game; return { hour: +g.weather.hour.toFixed(3), fixed: g.weather.fixedHour, clock: +g.weather.clock.toFixed(3), paused: g.paused, locked: g.locked, card: !!document.querySelector('#nu-story-card') }; });
    console.log(i, JSON.stringify(st));
  }
  await b.close();
})().catch(e => { console.error('FATAL', e); process.exit(1); });
