// Probe 16: Koli fisherfolk spawn on the west sea front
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

  // force dawn (fisher hours) if the weather hour is writable
  const hourInfo = await p.evaluate(() => { const g = window.__game; const before = g.weather?.hour; try { g.weather.hour = 6.5; } catch (e) {} return { before, after: g.weather?.hour }; });
  log('hour: ' + JSON.stringify(hourInfo));

  // hop west to the promenade deck in <=400 m steps
  await p.evaluate(async () => {
    const g = window.__game;
    const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
    let z = g.playerPos.z;
    for (let x = 0; x >= -1900; x -= 400) {
      g.player.teleport({ x: Math.max(x, -1900), y: 1.5, z }, 0);
      await sleep(1200);
    }
  });
  await p.waitForTimeout(1500);
  const spot = await p.evaluate(() => { const g = window.__game; return { x: +g.playerPos.x.toFixed(0), z: +g.playerPos.z.toFixed(0), gy: +g.phys.groundY(g.playerPos.x, 2, g.playerPos.z).toFixed(2) }; });
  log('arrived: ' + JSON.stringify(spot));
  // walk along the deck a bit to give spawnTick chances on the right stretch
  await p.evaluate(async () => {
    const g = window.__game;
    const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
    for (let z = -2075; z >= -2400; z -= 110) { g.player.teleport({ x: -1918, y: 1.5, z }, 0); await sleep(1500); }
  });

  // wait for fishers
  await p.waitForTimeout(12000);
  const census = await p.evaluate(() => {
    const g = window.__game;
    const fishers = [];
    for (const n of g.npcs) {
      const m = n.charSpec?.model || n.model || '';
      if (/koli/i.test(String(m))) fishers.push({ m: String(m), x: +n.position.x.toFixed(0), z: +n.position.z.toFixed(0), mode: n.mode, rod: !!n.koliRod, carry: !!(n.towed || n.carried?.length) });
    }
    const kinds = {};
    for (const gr of (window.__life ? window.__life.groups ?? [] : [])) kinds[gr.kind] = (kinds[gr.kind] || 0) + 1;
    return { fishers, total: g.npcs.size, kinds, hour: g.weather?.hour };
  });
  log('census: ' + JSON.stringify(census));
  log('errors: ' + (errs.slice(0, 5).join(' | ') || 'none'));
  await b.close();
})().catch(e => { console.error('FATAL', e); process.exit(1); });
