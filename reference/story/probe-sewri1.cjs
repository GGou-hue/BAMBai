// Probe 20: fishers at Sewri Koliwada jetty + ground survey
const { chromium } = require('playwright-core');
const URL = process.env.PROBE_URL || 'http://localhost:5173/?who=arjun';
(async () => {
  const b = await chromium.launchPersistentContext('reference/story/.edge-profile', { channel: 'msedge', headless: true, viewport: { width: 1280, height: 720 } });
  const p = b.pages()[0] || await b.newPage();
  const errs = [];
  p.on('pageerror', (e) => errs.push('PE: ' + String(e).slice(0, 150)));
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
  await p.evaluate(() => { try { window.__game.weather.hour = 6.5; } catch (e) {} });

  // ground survey around the jetty first
  const survey = await p.evaluate(() => {
    const g = window.__game;
    const out = [];
    for (let dx = -60; dx <= 60; dx += 30) for (let dz = -60; dz <= 60; dz += 30) {
      const x = 1658 + dx, z = -4211 + dz;
      out.push(+g.phys.groundY(x, 2, z).toFixed(2));
    }
    return out;
  });
  log('jetty ground survey (5x5): ' + JSON.stringify(survey));

  // hop to Sewri jetty: (52,131) -> (1658,-4211), steps <= 400m
  await p.evaluate(async () => {
    const g = window.__game;
    const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
    const tx = 1658, tz = -4211;
    let x = g.playerPos.x, z = g.playerPos.z;
    const steps = 14;
    for (let i = 1; i <= steps; i++) {
      const nx = x + (tx - x) * (i / steps), nz = z + (tz - z) * (i / steps);
      g.player.teleport({ x: nx, y: 1.5, z: nz }, 0);
      await sleep(1100);
    }
  });
  await p.waitForTimeout(1500);
  const here = await p.evaluate(() => { const g = window.__game; return { x: +g.playerPos.x.toFixed(0), z: +g.playerPos.z.toFixed(0), gy: +g.phys.groundY(g.playerPos.x, 2, g.playerPos.z).toFixed(2) }; });
  log('arrived: ' + JSON.stringify(here));

  // wait for fishers
  await p.waitForTimeout(14000);
  const census = await p.evaluate(() => {
    const g = window.__game;
    const fishers = [];
    for (const n of g.npcs) {
      const m = String(n.charSpec?.model || n.model || '');
      if (/koli/i.test(m)) fishers.push({ m, x: +n.position.x.toFixed(0), z: +n.position.z.toFixed(0), mode: n.mode, rod: !!n.koliRod });
    }
    return { fishers, total: g.npcs.size, hour: +(g.weather?.hour ?? -1).toFixed(1) };
  });
  log('census: ' + JSON.stringify(census));
  log('errors: ' + (errs.slice(0, 5).join(' | ') || 'none'));
  await b.close();
})().catch(e => { console.error('FATAL', e); process.exit(1); });
