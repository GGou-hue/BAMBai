// Probe 44: route survey for trains-lite — ground solidity along candidate lines
const { chromium } = require('playwright-core');
const URL = process.env.PROBE_URL || 'http://localhost:5173/?who=arjun';
(async () => {
  const b = await chromium.launchPersistentContext('reference/story/.edge-profile', { channel: 'msedge', headless: true, viewport: { width: 800, height: 450 } });
  const p = b.pages()[0] || await b.newPage();
  const t0 = Date.now();
  const log = (s) => console.log('[' + Math.round((Date.now() - t0) / 1000) + 's] ' + s);
  const poll = async (fn, timeoutMs, everyMs = 1500) => {
    const end = Date.now() + timeoutMs;
    while (Date.now() < end) {
      try { const v = await p.evaluate(fn); if (v) return v; } catch { }
      await new Promise((r) => setTimeout(r, everyMs));
    }
    return null;
  };
  await p.goto(URL, { waitUntil: 'commit', timeout: 60000 });
  const booted = await poll(() => {
    const g = window.__game;
    if (!g || !g.player) return false;
    (document.querySelector('[data-a=play]') || document.querySelector('.nu-play'))?.click();
    return !g.locked && !g.paused;
  }, 420000, 2000);
  log('booted: ' + !!booted);
  await p.evaluate(() => { window.__probeToken = 1; setInterval(() => { const g = window.__game; if (g) { g.locked = false; g.paused = false; } }, 400); document.querySelector('#nu-story-card')?.click(); });
  await new Promise((r) => setTimeout(r, 1200));

  // POI coords of rail-adjacent landmarks
  const pois = await p.evaluate(() => {
    const out = {};
    for (const k of ['dadarStation', 'platformSix', 'centralRailYard', 'shivajiPark', 'wadalaMonorailDepot', 'matungaFlowerMarket']) {
      const v = window.__game?.story?.poi?.[k] ?? window.__poi?.[k];
      out[k] = v ? { x: +v.x?.toFixed?.(0) ?? v.x, z: +v.z?.toFixed?.(0) ?? v.z } : null;
    }
    return out;
  });
  log('pois: ' + JSON.stringify(pois));

  // survey: sample groundY along N-S lines at several x values
  const survey = await p.evaluate(() => {
    const g = window.__game, res = [];
    for (const x of [700, 789, 900, 1050, 1263]) {
      const row = [];
      for (let z = -3600; z >= -6400; z -= 400) {
        const gy = g.phys.groundY(x, z);
        row.push(gy > 0.05 ? Math.round(gy) : (gy === 0 ? '0' : 'void'));
      }
      res.push('x=' + x + ': ' + row.join(','));
    }
    return res;
  });
  for (const r of survey) log(r);
  log('(z from -3600 to -6400 step -400; number=ground height, 0=no-collider, void=−inf)');
  await b.close();
})().catch(e => { console.error('FATAL', String(e).slice(0, 300)); process.exit(1); });
