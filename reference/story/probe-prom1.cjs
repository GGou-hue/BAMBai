// Probe: Marine Drive promenade verification + mixed fleet check
const { chromium } = require('playwright-core');
const URL = process.env.PROBE_URL || 'http://localhost:5173/?who=arjun';
(async () => {
  const b = await chromium.launchPersistentContext('reference/story/.edge-profile', { channel: 'msedge', headless: true, viewport: { width: 1280, height: 720 } });
  const p = b.pages()[0] || await b.newPage();
  const errs = [];
  p.on('pageerror', (e) => errs.push('PAGEERR: ' + String(e).slice(0, 200)));
  p.on('console', (m) => { const t = m.text(); if (/rror|fail/i.test(t) && !/404/.test(t)) errs.push('CON: ' + t.slice(0, 200)); });
  const t0 = Date.now();
  const log = (s) => console.log('[' + Math.round((Date.now() - t0) / 1000) + 's] ' + s);
  await p.goto(URL, { waitUntil: 'commit', timeout: 60000 });
  await p.waitForFunction('window.__game !== undefined', null, { timeout: 600000 });
  await p.waitForFunction(`!document.querySelector('.nu-screen.nu-loading')`, null, { timeout: 600000 }).catch(() => {});
  await p.waitForTimeout(2500);
  await p.evaluate(() => { (document.querySelector('[data-a=play]') || document.querySelector('.nu-play'))?.click(); });
  await p.waitForFunction('!!window.__game?.player', null, { timeout: 120000 }).catch(() => {});
  await p.waitForFunction('!window.__game.locked && !window.__game.paused', null, { timeout: 180000 }).catch(() => {});
  await p.waitForTimeout(1500);
  await p.evaluate(() => setInterval(() => { const g = window.__game; if (g) { g.locked = false; g.paused = false; } }, 400));
  await p.waitForFunction('window.__seaTraffic !== undefined', null, { timeout: 120000 }).then(() => log('seaTraffic attached')).catch(() => log('no seaTraffic'));

  // walk the promenade: teleport to deck centre at several latitudes
  const spots = [-2075, -3000, -1000, 0, 800, 1500];
  const walk = [];
  for (const z of spots) {
    await p.evaluate((zz) => { const g = window.__game; g.player.teleport({ x: -1920, y: 2.5, z: zz }, 0); }, z);
    await p.waitForTimeout(1600);
    const st = await p.evaluate(() => {
      const g = window.__game, pp = g.playerPos;
      return { x: +pp.x.toFixed(0), y: +pp.y.toFixed(2), z: +pp.z.toFixed(0), swimming: !!g.player?.swimming, dead: !!g.player?.dead };
    });
    walk.push({ z, ...st });
    if (st.dead) { log('DIED at z=' + z); break; }
  }
  log('deck walk: ' + walk.map(r => `z${r.z}->y${r.y} ${r.swimming ? 'SWIM' : r.dead ? 'DEAD' : 'stand'}`).join(' | '));

  // also stand at the landward edge and try the ground just east
  await p.evaluate(() => { const g = window.__game; g.player.teleport({ x: -1890, y: 2.5, z: -2075 }, 0); });
  await p.waitForTimeout(1500);
  const east = await p.evaluate(() => { const g = window.__game, pp = g.playerPos; return { x: +pp.x.toFixed(0), y: +pp.y.toFixed(2), swimming: !!g.player?.swimming, dead: !!g.player?.dead }; });
  log('ground east of deck: ' + JSON.stringify(east));

  // fleet check
  const fleet = await p.evaluate(() => {
    const st = window.__seaTraffic;
    if (!st) return null;
    return st.boats.map((r) => {
      try {
        const v = r.v, pos = v.position;
        return { m: r.mode[0] + (r.fast ? 'F' : ''), k: r.fast ? 'spd' : 'trw', x: +pos.x.toFixed(0), y: +pos.y.toFixed(2), z: +pos.z.toFixed(0), sp: +Math.hypot(v.linvel?.().x || 0, v.linvel?.().z || 0).toFixed(1) };
      } catch (e) { return { err: String(e).slice(0, 50) }; }
    });
  });
  log('fleet: ' + JSON.stringify(fleet));

  // screenshot from the promenade looking west at the sea
  await p.evaluate(() => { const g = window.__game; g.player.teleport({ x: -1920, y: 2.5, z: -2075 }, Math.PI); });
  await p.waitForTimeout(2500);
  await p.screenshot({ path: 'reference/story/shot-promenade.png' });
  log('screenshot saved');
  log('errors: ' + (errs.slice(0, 8).join(' | ') || 'none'));
  await b.close();
})().catch(e => { console.error('FATAL', e); process.exit(1); });
