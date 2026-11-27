// survey2: ground stability at candidate spots, reload-safe (hop + liveness checks)
const { chromium } = require('playwright-core');
const URL = process.env.PROBE_URL || 'http://localhost:5173/?who=aarav';
(async () => {
  const b = await chromium.launchPersistentContext('reference/story/.edge-profile5', { channel: 'msedge', headless: true, viewport: { width: 800, height: 450 } });
  const p = b.pages()[0] || await b.newPage();
  const t0 = Date.now();
  const log = (s) => console.log('[' + Math.round((Date.now() - t0) / 1000) + 's] ' + s);
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  await p.goto(URL, { waitUntil: 'commit', timeout: 60000 });
  for (let i = 0; i < 150; i++) {
    await sleep(2000);
    await p.evaluate(() => {
      const g = window.__game;
      if (g && g.player) (document.querySelector('[data-a=play]') || document.querySelector('.nu-play'))?.click();
      document.querySelector('#nu-story-card')?.click();
    });
    if (await p.evaluate(() => window.__ready === true)) { log('ready'); break; }
  }
  await p.evaluate(() => { window.__probeToken = 1; setInterval(() => { const g = window.__game; if (g) { g.locked = false; g.paused = false; } }, 400); });
  for (let i = 0; i < 20; i++) {
    await p.keyboard.down(' '); await sleep(400); await p.keyboard.up(' '); await sleep(150);
    const st = await p.evaluate(() => ({ locked: !!window.__game?.locked, card: !!document.querySelector('#nu-story-card') }));
    if (!st.locked && !st.card) break;
  }
  await sleep(1500);

  const alive = () => p.evaluate(() => !!(window.__game && window.__game.player && window.__game.playerPos)).catch(() => false);
  const safeTp = async (x, z) => {
    for (let k = 0; k < 8; k++) {
      if (!(await alive())) {
        // page reloaded: wait for boot again
        for (let i = 0; i < 150; i++) {
          await sleep(2000);
          await p.evaluate(() => {
            const g = window.__game;
            if (g && g.player) (document.querySelector('[data-a=play]') || document.querySelector('.nu-play'))?.click();
            document.querySelector('#nu-story-card')?.click();
          });
          if (await p.evaluate(() => window.__ready === true).catch(() => false)) break;
        }
        await sleep(2000);
      }
      const cur = await p.evaluate(() => { const g = window.__game; return { x: g.playerPos.x, z: g.playerPos.z }; }).catch(() => null);
      if (!cur) continue;
      const d = Math.hypot(x - cur.x, z - cur.z);
      if (d < 6) return true;
      const hop = Math.min(300, d);
      const nx = cur.x + (x - cur.x) / d * hop, nz = cur.z + (z - cur.z) / d * hop;
      await p.evaluate(({ nx, nz }) => { window.__game.player.teleport({ x: nx, y: 1.5, z: nz }, 0); }, { nx, nz }).catch(() => {});
      await sleep(1500);
    }
    return false;
  };

  const cands = [
    ['sewriJetty POI', 1658, -4212],
    ['sewri inland a', 1620, -4180],
    ['sewri inland b', 1700, -4260],
    ['sewri inland c', 1560, -4140],
    ['railYard POI', 789.75, -4780.86],
    ['railYard east', 830, -4760],
    ['wadala depot', 1737, -5278],
  ];
  for (const [name, x, z] of cands) {
    const gy = await p.evaluate(({ x, z }) => window.__game.phys.groundY(x, 20, z), { x, z }).catch(() => null);
    const reached = await safeTp(x, z);
    await sleep(1500);
    const after = await p.evaluate(() => {
      const g = window.__game; const pp = g.playerPos;
      return { x: +pp.x.toFixed(1), y: +pp.y.toFixed(1), z: +pp.z.toFixed(1), health: g.health };
    }).catch(() => null);
    if (!after) { log(`${name}: PAGE DIED`); continue; }
    const drift = Math.hypot(after.x - x, after.z - z);
    log(`${name} (${x},${z}): groundY=${gy == null ? 'n/a' : gy.toFixed(2)} reached=${reached} pos=(${after.x},${after.y},${after.z}) drift=${drift.toFixed(1)}m hp=${after.health}`);
  }
  await b.close();
})().catch(e => { console.error('FATAL', String(e).slice(0, 300)); process.exit(1); });
