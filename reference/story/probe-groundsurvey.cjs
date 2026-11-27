// survey: ground stability at candidate port-crane depot/drop spots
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
    const r = await p.evaluate(({ x, z }) => {
      const g = window.__game;
      const gy = g.phys.groundY(x, 20, z);
      g.player.teleport({ x, y: 2, z }, 0);
      return { gy };
    }, { x, z });
    await sleep(2200);
    const after = await p.evaluate(() => {
      const g = window.__game;
      const pp = g.playerPos;
      return { x: +pp.x.toFixed(1), y: +pp.y.toFixed(1), z: +pp.z.toFixed(1), health: g.health };
    });
    const drift = Math.hypot(after.x - x, after.z - z);
    log(`${name} (${x},${z}): groundY=${r.gy?.toFixed?.(2)} -> pos=(${after.x},${after.y},${after.z}) drift=${drift.toFixed(1)}m hp=${after.health}`);
  }
  await b.close();
})().catch(e => { console.error('FATAL', String(e).slice(0, 300)); process.exit(1); });
