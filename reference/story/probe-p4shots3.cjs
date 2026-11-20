// Probe 34: Phase 4 visual audit v3 — reload-resilient
const { chromium } = require('playwright-core');
const URL = process.env.PROBE_URL || 'http://localhost:5173/?who=arjun';
(async () => {
  const b = await chromium.launchPersistentContext('reference/story/.edge-profile', { channel: 'msedge', headless: true, viewport: { width: 1280, height: 720 } });
  const p = b.pages()[0] || await b.newPage();
  const errs = [];
  p.on('pageerror', (e) => errs.push(String(e).slice(0, 120)));
  const t0 = Date.now();
  const log = (s) => console.log('[' + Math.round((Date.now() - t0) / 1000) + 's] ' + s);

  const resumePause = async () => {
    const has = await p.evaluate(() => !!document.querySelector('.nu-pause')).catch(() => false);
    if (has) { await p.evaluate(() => document.querySelector('.nu-pause button[data-a=resume]')?.click()); await p.waitForFunction("!document.querySelector('.nu-pause')", null, { timeout: 8000 }).catch(() => {}); }
  };
  const dismissCard = async () => {
    await p.waitForFunction("!!document.querySelector('#nu-story-card')", null, { timeout: 60000 }).catch(() => {});
    await p.keyboard.press('Escape');
    await p.waitForFunction("!document.querySelector('#nu-story-card')", null, { timeout: 15000 }).catch(() => {});
    await p.waitForTimeout(600);
  };
  const ensureAlive = async () => {
    const alive = await p.evaluate(() => window.__probeToken === 1 && !!window.__game?.player).catch(() => false);
    if (alive) { await resumePause(); return true; }
    log('  [reload detected — re-booting]');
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
    await dismissCard();
    return false;
  };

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
  await dismissCard();
  log('booted');

  // hop west in ≤400 m steps with reload checks
  for (let x = 0; x >= -1900; x -= 400) {
    await ensureAlive();
    await p.evaluate((xx) => { window.__game.player.teleport({ x: Math.max(xx, -1900), y: 1.5, z: window.__game.playerPos.z }, 0); }, x);
    await p.waitForTimeout(1300);
  }
  await ensureAlive();
  await p.evaluate(() => { window.__game.player.teleport({ x: -1918, y: 1.5, z: -2400 }, 0); });
  await p.waitForTimeout(1800);
  await ensureAlive();

  const shot = async (name, hour, rain) => {
    await ensureAlive();
    await p.evaluate((a) => { const g = window.__game; g.weather.fixedHour = a[0]; g.weather.rain = g.weather.targetRain = a[1]; }, [hour, rain ?? 0]);
    await p.waitForTimeout(2200);
    await resumePause();
    const ok = await p.evaluate(() => { const g = window.__game; return !g.paused && !g.locked && Math.abs(g.weather.hour - g.weather.fixedHour) < 0.05 && !document.querySelector('#nu-story-card') && !document.querySelector('.nu-pause'); });
    if (!ok) { log('  state bad for ' + name + ', re-booting once'); await ensureAlive(); await p.evaluate((a) => { window.__game.weather.fixedHour = a[0]; }, [hour, rain ?? 0]); await p.waitForTimeout(2000); }
    await p.evaluate(() => { const g = window.__game; g.cam.yaw = -Math.PI / 2; g.cam.snap && g.cam.snap(); });
    await p.waitForTimeout(1200);
    await p.screenshot({ path: 'reference/story/shot-p4-' + name + '.png' });
    log('shot ' + name + ' hour=' + hour + ' rain=' + (rain ?? 0));
  };
  await shot('golden', 18.05, 0);
  await shot('night', 20.8, 0);
  await shot('monsoon', 14, 0.8);
  log('errors: ' + (errs.slice(0, 4).join(' | ') || 'none'));
  await b.close();
})().catch(e => { console.error('FATAL', e); process.exit(1); });
