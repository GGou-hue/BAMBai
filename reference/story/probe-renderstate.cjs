// Probe 30: renderer state at golden hour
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
  await p.evaluate(() => document.querySelector('.nu-story-card')?.click());
  await p.waitForTimeout(1500);
  await p.evaluate(() => { window.__game.weather.hour = 18.05; window.__game.weather.rain = 0; });
  await p.waitForTimeout(3000);
  const st = await p.evaluate(() => {
    const g = window.__game, r = g.r;
    return {
      weatherHour: +g.weather.hour.toFixed(2),
      rHour: +r.hour.toFixed(2),
      exposure: r.exposure, lamps: r.lamps, wet: r.wet, overcast: r.overcast,
      indoorK: r.indoorK, tier: r.quality ?? r.tier,
      sunI: r.sun?.intensity, hemiI: r.hemi?.intensity,
      fogD: r.scene?.fog?.density ?? r.scene?.fog?.near,
      storyCard: !!document.querySelector('.nu-story-card'),
      scrims: [...document.querySelectorAll('.nu-scrim,.nu-murk,.nu-siren,.nu-fire,.nu-blast')].map((e) => ({ c: e.className, o: getComputedStyle(e).opacity }))
    };
  });
  console.log(JSON.stringify(st, null, 1));
  await b.close();
})().catch(e => { console.error('FATAL', e); process.exit(1); });
