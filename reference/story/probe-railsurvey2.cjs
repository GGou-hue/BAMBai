// Probe 45: route survey v2 — hop south along candidate rail lines, sample ground locally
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
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  await p.goto(URL, { waitUntil: 'commit', timeout: 60000 });
  const booted = await poll(() => {
    const g = window.__game;
    if (!g || !g.player) return false;
    (document.querySelector('[data-a=play]') || document.querySelector('.nu-play'))?.click();
    return !g.locked && !g.paused;
  }, 420000, 2000);
  log('booted: ' + !!booted);
  await p.evaluate(() => { window.__probeToken = 1; setInterval(() => { const g = window.__game; if (g) { g.locked = false; g.paused = false; } }, 400); document.querySelector('#nu-story-card')?.click(); });
  await sleep(1200);

  // hop south along x=789 (centralRailYard line), sampling a 3-wide swath at each stop
  for (let z = -400; z >= -6400; z -= 400) {
    await p.evaluate((zz) => { window.__game.player.teleport({ x: 789, y: 2, z: zz }, 0); }, z);
    await sleep(1600);
    const s = await p.evaluate((zz) => {
      const g = window.__game;
      const row = [];
      for (const dx of [-40, 0, 40]) {
        const vals = [];
        for (const dz of [-60, 0, 60]) {
          const gy = g.phys.groundY(789 + dx, zz + dz);
          vals.push(gy < -1e5 ? 'VOID' : Math.round(gy));
        }
        row.push(vals.join('/'));
      }
      return 'z=' + zz + '  [' + row.join('  ') + ']';
    }, z);
    log(s);
  }
  await b.close();
})().catch(e => { console.error('FATAL', String(e).slice(0, 300)); process.exit(1); });
