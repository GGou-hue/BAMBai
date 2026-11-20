// Probe 17: screenshot the fishers on the deck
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
  await p.evaluate(() => { try { window.__game.weather.hour = 6.8; } catch (e) {} });
  // hop west then south along the deck
  await p.evaluate(async () => {
    const g = window.__game;
    const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
    for (let x = 0; x >= -1900; x -= 400) { g.player.teleport({ x: Math.max(x, -1900), y: 1.5, z: g.playerPos.z }, 0); await sleep(1200); }
    for (let z = g.playerPos.z; z >= -2320; z -= 120) { g.player.teleport({ x: -1918, y: 1.5, z }, 0); await sleep(1200); }
  });
  // find a fisher and stand near it
  const near = await p.evaluate(() => {
    const g = window.__game;
    let best = null, bd = 1e9;
    for (const n of g.npcs) {
      const m = String(n.charSpec?.model || n.model || '');
      if (/koli/i.test(m)) { const d = Math.hypot(n.position.x - g.playerPos.x, n.position.z - g.playerPos.z); if (d < bd) { bd = d; best = { x: n.position.x, z: n.position.z, m }; } }
    }
    return best;
  });
  if (!near) { console.log('NO FISHER FOUND'); await b.close(); return; }
  await p.evaluate((n) => { const g = window.__game; g.player.teleport({ x: n.x + 4, y: 1.5, z: n.z + 2 }, 0); }, near);
  await p.waitForTimeout(2500);
  // aim the camera at the fisher
  await p.evaluate((n) => { const g = window.__game; const dx = n.x - g.playerPos.x, dz = n.z - g.playerPos.z; g.cam.yaw = Math.atan2(dx, dz) + Math.PI; g.cam.snap(); }, near);
  await p.waitForTimeout(1500);
  await p.screenshot({ path: 'reference/story/shot-koli.png' });
  console.log('shot saved; fisher at', JSON.stringify(near), 'errors:', errs.slice(0, 3).join('|') || 'none');
  await b.close();
})().catch(e => { console.error('FATAL', e); process.exit(1); });
