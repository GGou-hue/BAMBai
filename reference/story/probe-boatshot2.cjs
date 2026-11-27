// D-only: sea + trawler shot
const { chromium } = require('playwright-core');
const URL = process.env.PROBE_URL || 'http://localhost:5173/?who=aarav';
(async () => {
  const b = await chromium.launchPersistentContext('reference/story/.edge-profile5', { channel: 'msedge', headless: true, viewport: { width: 1280, height: 720 } });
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
  // west in small hops
  const from = await p.evaluate(() => { const g = window.__game; return { x: g.playerPos.x, z: g.playerPos.z }; });
  const n = Math.max(1, Math.ceil(Math.abs(from.x - -1900) / 350));
  for (let i = 1; i <= n; i++) {
    await p.evaluate(({ i, n, fx, fz }) => { window.__game.player.teleport({ x: fx + (-1900 - fx) * i / n, y: 1.5, z: fz + (-1000 - fz) * i / n }, 0); }, { i, n, fx: from.x, fz: from.z });
    await sleep(800);
  }
  await sleep(2000);
  await p.evaluate(() => { const g = window.__game; g.weather.fixedHour = 18.6; g.cam.yaw = Math.PI / 2; if (g.cam.snap) g.cam.snap(); });
  await sleep(2500);
  await p.screenshot({ path: 'reference/story/shot-tour-boat.png' });
  log('shot boat');
  await b.close();
})().catch(e => { console.error('FATAL', String(e).slice(0, 300)); process.exit(1); });
