// diag: towtruck teleport survival — short hop vs route hops toward Shivaji Park
const { chromium } = require('playwright-core');
const URL = process.env.PROBE_URL || 'http://localhost:5173/?who=aarav';
(async () => {
  const b = await chromium.launchPersistentContext('reference/story/.edge-profile5', { channel: 'msedge', headless: true, viewport: { width: 800, height: 450 } });
  const p = b.pages()[0] || await b.newPage();
  const errs = [];
  p.on('pageerror', (e) => errs.push(String(e).slice(0, 120)));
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
  for (let i = 0; i < 60; i++) {
    if (await p.evaluate(() => !!window.__portCrane && !!window.__cheats)) break;
    await sleep(2000);
  }
  // to the depot
  const from = await p.evaluate(() => { const g = window.__game; return { x: g.playerPos.x, z: g.playerPos.z }; });
  const n = Math.max(1, Math.ceil(Math.hypot(52.65 - from.x, -3868.9 - from.z) / 350));
  for (let i = 1; i <= n; i++) {
    await p.evaluate(({ i, n, fx, fz }) => { window.__game.player.teleport({ x: fx + (52.65 - fx) * i / n, y: 1.5, z: fz + (-3868.9 - fz) * i / n }, 0); }, { i, n, fx: from.x, fz: from.z });
    await sleep(800);
  }
  await sleep(2000);
  await p.evaluate(() => { localStorage.setItem('bambai.portCrane.v1', JSON.stringify({ runs: 0, earned: 0, best: 0, streak: 0 })); });
  // sign out
  await p.keyboard.press('KeyE');
  await sleep(1500);
  let s1 = await p.evaluate(() => ({ state: window.__portCrane.state, ride: !!window.__game.ride, hp: window.__game.health, pos: { x: +window.__game.playerPos.x.toFixed(0), z: +window.__game.playerPos.z.toFixed(0) } }));
  log('signed out: ' + JSON.stringify(s1));
  const chk = async (tag) => {
    const s = await p.evaluate(() => {
      const g = window.__game;
      return { ride: !!g.ride, hp: g.health, pos: { x: +g.playerPos.x.toFixed(0), z: +g.playerPos.z.toFixed(0) }, y: +g.playerPos.y.toFixed(1) };
    }).catch(() => ({ dead: true }));
    log(tag + ': ' + JSON.stringify(s));
    return s;
  };
  // 1. short 30 m hop
  await p.evaluate(() => { const g = window.__game; g.ride.teleport({ x: g.playerPos.x + 30, y: 1, z: g.playerPos.z }, 0); });
  await sleep(1500);
  const a = await chk('after 30m hop');
  if (!a.ride) { log('RIG LOST ON 30m HOP — towtruck teleport itself is broken'); await b.close(); return; }
  // 2. hops toward Shivaji Park (426,-5632), known-good ground
  for (let k = 0; k < 8; k++) {
    const cur = await p.evaluate(() => { const g = window.__game; return { x: g.playerPos.x, z: g.playerPos.z }; });
    const dx = 426 - cur.x, dz = -5632 - cur.z;
    const d = Math.hypot(dx, dz);
    if (d < 12) { log('arrived'); break; }
    const hop = Math.min(300, d - 10);
    await p.evaluate(({ cur, dx, dz, d, hop }) => { window.__game.ride.teleport({ x: cur.x + dx / d * hop, y: 1, z: cur.z + dz / d * hop }, Math.atan2(dx, dz)); }, { cur, dx, dz, d, hop });
    await sleep(1500);
    const s = await chk('hop ' + (k + 1));
    if (!s.ride || s.dead) { log('RIG LOST on route hop ' + (k + 1)); break; }
  }
  log('errors: ' + (errs.slice(0, 3).join('|') || 'none'));
  await b.close();
})().catch(e => { console.error('FATAL', String(e).slice(0, 300)); process.exit(1); });
