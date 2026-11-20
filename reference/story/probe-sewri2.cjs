// Probe 21: is Sewri jetty solid? Track player y/health after direct teleport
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
  await p.waitForTimeout(1000);
  await p.evaluate(() => setInterval(() => { const g = window.__game; if (g) { g.locked = false; g.paused = false; } }, 400));

  // direct teleport to the jetty
  await p.evaluate(() => { const g = window.__game; g.player.teleport({ x: 1658, y: 1.5, z: -4211 }, 0); });
  for (let i = 0; i < 6; i++) {
    await p.waitForTimeout(1200);
    const st = await p.evaluate(() => { const g = window.__game; return { x: +g.playerPos.x.toFixed(0), y: +g.playerPos.y.toFixed(2), z: +g.playerPos.z.toFixed(0), hp: +g.health.toFixed(2), gy: +g.phys.groundY(g.playerPos.x, 2, g.playerPos.z).toFixed(2) }; });
    console.log('t+' + ((i + 1) * 1.2).toFixed(1) + 's: ' + JSON.stringify(st));
  }
  // wider survey: 400m box around the jetty at 100m spacing
  const survey = await p.evaluate(() => {
    const g = window.__game;
    const out = [];
    for (let dx = -400; dx <= 400; dx += 100) {
      const row = [];
      for (let dz = -400; dz <= 400; dz += 100) row.push(+g.phys.groundY(1658 + dx, 2, -4211 + dz).toFixed(1));
      out.push(row.join(','));
    }
    return out;
  });
  console.log('wide survey (rows z-4611..-3811, cols x1258..2058):');
  survey.forEach((r, i) => console.log('  x=' + (1258 + i * 100) + ': ' + r));
  console.log('errors:', errs.slice(0, 3).join('|') || 'none');
  await b.close();
})().catch(e => { console.error('FATAL', e); process.exit(1); });
