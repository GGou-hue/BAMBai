// Probe 13: step south with full position reads and double snaps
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

  const rd = () => p.evaluate(() => { const g = window.__game; if (!g) return { gone: true }; const pp = g.playerPos; return { x: +pp.x.toFixed(0), y: +pp.y.toFixed(2), z: +pp.z.toFixed(0), swim: !!g.player?.swimming, dead: !!g.player?.dead }; });

  for (let z = -3800; z >= -5000; z -= 200) {
    await p.evaluate((zz) => { const g = window.__game; g.player.teleport({ x: -1920, y: 2.5, z: zz }, 0); }, z);
    await p.waitForTimeout(700);
    const s1 = await rd();
    await p.waitForTimeout(3300);
    const s2 = await rd();
    log('z=' + z + ': snap1=' + JSON.stringify(s1) + ' snap2=' + JSON.stringify(s2));
    if (s1.gone || s2.gone) { log('game gone — stopping'); break; }
    if (s2.dead) await p.waitForTimeout(3000);
  }
  log('errors: ' + (errs.slice(0, 5).join(' | ') || 'none'));
  await b.close();
})().catch(e => { console.error('FATAL', e); process.exit(1); });
