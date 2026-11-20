// Probe 10: diagnose far-south — ground/water reads, teleport tracking, collider scan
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

  // 1) physics reads along the far south
  const reads = await p.evaluate(() => {
    const g = window.__game, out = [];
    for (const z of [-3800, -4200, -4400, -4800, -5000, -5400, -5600]) {
      for (const x of [-1920, -1900, -1880, -1850]) {
        const gy = g.phys.groundY(x, 3, z);
        const wl = g.phys.waterLevel(x, z, 3);
        out.push(`x${x},z${z}: gy=${Number.isFinite(gy) ? gy.toFixed(2) : gy} wl=${Number.isFinite(wl) ? wl.toFixed(2) : wl}`);
      }
    }
    return out;
  });
  for (const r of reads) log('  ' + r);

  // 2) teleport to -4400 and track position for 3s
  const track = await p.evaluate(async () => {
    const g = window.__game;
    g.player.teleport({ x: -1920, y: 2.5, z: -4400 }, 0);
    const snaps = [];
    for (let i = 0; i < 10; i++) {
      await new Promise(r => setTimeout(r, 300));
      const bt = g.player?.body?.translation?.();
      snaps.push(bt ? { x: +bt.x.toFixed(0), y: +bt.y.toFixed(2), z: +bt.z.toFixed(0), dead: !!g.player?.dead } : null);
    }
    return snaps;
  });
  log('teleport -4400 track: ' + track.map(s => s ? `(${s.x},${s.y},${s.z})${s.dead ? '!' : ''}` : 'null').join(' -> '));

  // 3) proper collider scan near the deck at -4400 and -2075
  const cols = await p.evaluate(() => {
    const g = window.__game, w = g.phys.world;
    const out = { n2075: 0, n4400: 0, total: 0 };
    const N = w.numColliders ? w.numColliders() : 0;
    out.total = N;
    for (let i = 0; i < N; i++) {
      const c = w.getCollider(i);
      const t = c.translation();
      if (Math.abs(t.z + 2075) < 60 && t.x < -1880 && t.x > -1960) out.n2075++;
      if (Math.abs(t.z + 4400) < 60 && t.x < -1880 && t.x > -1960) out.n4400++;
    }
    return out;
  });
  log('colliders: ' + JSON.stringify(cols));
  log('errors: ' + (errs.slice(0, 5).join(' | ') || 'none'));
  await b.close();
})().catch(e => { console.error('FATAL', e); process.exit(1); });
