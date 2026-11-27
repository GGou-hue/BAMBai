// train (yaw east) + market street redo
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
  const resume = async () => {
    await p.evaluate(() => {
      document.querySelector('#nu-story-card')?.click();
      document.querySelector('.nu-pause button[data-a=resume]')?.click();
    }).catch(() => {});
    await sleep(300);
  };
  const tp = async (x, z) => {
    const from = await p.evaluate(() => { const g = window.__game; return { x: g.playerPos.x, z: g.playerPos.z }; });
    const n = Math.max(1, Math.ceil(Math.hypot(x - from.x, z - from.z) / 350));
    for (let i = 1; i <= n; i++) {
      await p.evaluate(({ i, n, fx, fz, x, z }) => { window.__game.player.teleport({ x: fx + (x - fx) * i / n, y: 1.5, z: fz + (z - fz) * i / n }, 0); }, { i, n, fx: from.x, fz: from.z, x, z });
      await sleep(800);
    }
    await sleep(1800);
  };
  const cam = async (yaw) => { await resume(); await p.evaluate((y) => { const g = window.__game; g.cam.yaw = y; if (g.cam.snap) g.cam.snap(); if (g.player) g.player.ry = y; }, yaw); await sleep(700); };
  // B) train, camera EAST (yaw=-PI/2) at viaduct lanes x=789/829
  await tp(745, -1250);
  await cam(-Math.PI / 2);
  await p.evaluate(() => { window.__game.weather.fixedHour = 17.4; });
  await sleep(1500);
  for (let i = 0; i < 60; i++) {
    const near = await p.evaluate(() => { const T = window.__trainsLite; if (!T) return false; const pos = T.posAt(T.s); return Math.abs(pos.z - -1250) < 130; });
    if (near) break;
    await sleep(2000);
  }
  log('train near');
  await resume();
  await p.screenshot({ path: 'reference/story/shot-tour-train.png' });
  for (let i = 0; i < 40; i++) { await resume(); await p.screenshot({ path: `reference/story/frames/train-${String(i).padStart(3, '0')}.png` }); await sleep(300); }
  log('train burst done');
  // C) market street near Ooru Market
  await tp(190, 120);
  await cam(Math.PI);
  await p.evaluate(() => { window.__game.weather.fixedHour = 18.3; });
  await sleep(4000);
  await resume();
  await p.screenshot({ path: 'reference/story/shot-tour-street.png' });
  for (let i = 0; i < 36; i++) { await resume(); await p.screenshot({ path: `reference/story/frames/street-${String(i).padStart(3, '0')}.png` }); await sleep(260); }
  log('street burst done');
  await b.close();
})().catch(e => { console.error('FATAL', String(e).slice(0, 300)); process.exit(1); });
