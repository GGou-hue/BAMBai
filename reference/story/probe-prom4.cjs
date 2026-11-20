// Probe 4: full deck span walk + fleet relocation/sailing with player at coast + screenshot
const { chromium } = require('playwright-core');
const URL = process.env.PROBE_URL || 'http://localhost:5173/?who=arjun';
(async () => {
  const b = await chromium.launchPersistentContext('reference/story/.edge-profile', { channel: 'msedge', headless: true, viewport: { width: 1280, height: 720 } });
  const p = b.pages()[0] || await b.newPage();
  const errs = [];
  p.on('pageerror', (e) => errs.push('PAGEERR: ' + String(e).slice(0, 200)));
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
  log('prom debug: ' + JSON.stringify(await p.evaluate(() => window.__prom || null)));

  // walk the whole southern deck
  const walk = [];
  for (const z of [-2075, -2600, -3200, -3800, -4400, -5000, -5600]) {
    await p.evaluate((zz) => { const g = window.__game; g.player.teleport({ x: -1920, y: 2.5, z: zz }, 0); }, z);
    await p.waitForTimeout(1500);
    const st = await p.evaluate(() => { const g = window.__game, pp = g.playerPos; return { x: +pp.x.toFixed(0), y: +pp.y.toFixed(2), z: +pp.z.toFixed(0), swim: !!g.player?.swimming, dead: !!g.player?.dead }; });
    walk.push({ z, ...st });
    if (st.dead) { log('DIED at z=' + z); await p.waitForTimeout(2500); }
  }
  log('deck walk: ' + walk.map(r => `z${r.z}->(${r.x},${r.y}) ${r.swim ? 'SWIM' : r.dead ? 'DEAD' : 'stand'}`).join(' | '));

  // find the deck's north end: march north until swim
  let endZ = null;
  for (let z = -1700; z <= -1100; z += 100) {
    await p.evaluate((zz) => { const g = window.__game; g.player.teleport({ x: -1920, y: 2.5, z: zz }, 0); }, z);
    await p.waitForTimeout(1200);
    const st = await p.evaluate(() => { const g = window.__game; return { y: +g.playerPos.y.toFixed(2), swim: !!g.player?.swimming, dead: !!g.player?.dead }; });
    if (st.swim || st.dead) { endZ = z; log('deck ends before z=' + z + ' (' + JSON.stringify(st) + ')'); break; }
  }
  if (endZ === null) log('deck still solid at z=-1100?');

  // park at the coast and watch the fleet relocate + sail
  await p.evaluate(() => { const g = window.__game; g.player.teleport({ x: -1920, y: 2.5, z: -2075 }, 0); });
  await p.waitForTimeout(12000);
  const fleet = await p.evaluate(() => {
    const st = window.__seaTraffic;
    return st ? st.boats.map((r) => { try { const v = r.v; return { m: r.mode[0] + (r.fast ? 'F' : ''), x: +v.position.x.toFixed(0), y: +v.position.y.toFixed(2), z: +v.position.z.toFixed(0), sp: +Math.hypot(v.linvel?.().x || 0, v.linvel?.().z || 0).toFixed(1) }; } catch { return { err: 1 }; } }) : null;
  });
  log('fleet after 12s at coast: ' + JSON.stringify(fleet));
  await p.waitForTimeout(8000);
  const fleet2 = await p.evaluate(() => {
    const st = window.__seaTraffic;
    return st ? st.boats.map((r) => { try { const v = r.v; return { m: r.mode[0] + (r.fast ? 'F' : ''), z: +v.position.z.toFixed(0), sp: +Math.hypot(v.linvel?.().x || 0, v.linvel?.().z || 0).toFixed(1) }; } catch { return { err: 1 }; } }) : null;
  });
  log('fleet after 20s: ' + JSON.stringify(fleet2));

  // screenshot from the promenade looking west at the sea
  await p.evaluate(() => { const g = window.__game; g.player.teleport({ x: -1920, y: 2.5, z: -2075 }, Math.PI); });
  await p.waitForTimeout(2500);
  await p.screenshot({ path: 'reference/story/shot-promenade.png' });
  log('screenshot saved');
  log('errors: ' + (errs.slice(0, 6).join(' | ') || 'none'));
  await b.close();
})().catch(e => { console.error('FATAL', e); process.exit(1); });
