// Photo tour for README: Marine Drive golden/night, train, street traffic, sea/boat + 3 GIFs
const { chromium } = require('playwright-core');
const URL = process.env.PROBE_URL || 'http://localhost:5173/?who=aarav';
const fs = require('fs');
(async () => {
  const b = await chromium.launchPersistentContext('reference/story/.edge-profile5', { channel: 'msedge', headless: true, viewport: { width: 1280, height: 720 } });
  const p = b.pages()[0] || await b.newPage();
  const errs = [];
  p.on('pageerror', (e) => errs.push(String(e).slice(0, 140)));
  const t0 = Date.now();
  const log = (s) => console.log('[' + Math.round((Date.now() - t0) / 1000) + 's] ' + s);
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  await p.goto(URL, { waitUntil: 'commit', timeout: 60000 });
  let booted = false;
  for (let i = 0; i < 150; i++) {
    await sleep(2000);
    await p.evaluate(() => {
      const s = window.__story;
      if (s && !s.__wrapped) { s.__wrapped = true; const orig = s.run.bind(s); s.run = async (...a) => { const r = await orig(...a); return r; }; }
      const g = window.__game;
      if (g && g.player) (document.querySelector('[data-a=play]') || document.querySelector('.nu-play'))?.click();
      document.querySelector('#nu-story-card')?.click();
    });
    if (await p.evaluate(() => window.__ready === true)) { booted = true; log('ready'); break; }
  }
  if (!booted) throw new Error('no ready');
  // unlock pointer (skip Hold-Space if not needed)
  await p.evaluate(() => { window.__probeToken = 1; setInterval(() => { const g = window.__game; if (g) { g.paused = false; } }, 400); });
  for (let i = 0; i < 20; i++) {
    await p.keyboard.down(' '); await sleep(400); await p.keyboard.up(' '); await sleep(150);
    const st = await p.evaluate(() => ({ locked: !!window.__game?.locked, card: !!document.querySelector('#nu-story-card') }));
    if (!st.locked && !st.card) break;
  }
  await sleep(1500);
  await p.evaluate(() => { window.__probeToken = 1; setInterval(() => { const g = window.__game; if (g) { g.locked = false; g.paused = false; } }, 400); });
  log('unlocked');
  const tp = async (x, z, ry) => {
    // hop in <=380 m steps from current pos
    const from = await p.evaluate(() => { const g = window.__game; return { x: g.playerPos.x, z: g.playerPos.z }; });
    const dx = x - from.x, dz = z - from.z;
    const n = Math.max(1, Math.ceil(Math.hypot(dx, dz) / 380));
    for (let i = 1; i <= n; i++) {
      await p.evaluate(({ x, z, ry, i, n, fx, fz }) => {
        const g = window.__game;
        g.player.teleport({ x: fx + (x - fx) * i / n, y: 1.5, z: fz + (z - fz) * i / n }, ry ?? 0);
      }, { x, z, ry, i, n, fx: from.x, fz: from.z });
      await sleep(700);
    }
    await sleep(1600);
  };
  const resume = async () => {
    await p.evaluate(() => {
      document.querySelector('#nu-story-card')?.click();
      document.querySelector('.nu-pause button[data-a=resume]')?.click();
      document.querySelector('.nu-modal button[data-a=close]')?.click();
      document.querySelector('.nu-card button[data-a=close]')?.click();
    }).catch(() => {});
    const has = await p.evaluate(() => !!document.querySelector('.nu-pause')).catch(() => false);
    if (has) await p.evaluate(() => document.querySelector('.nu-pause button[data-a=resume]')?.click());
    await sleep(300);
  };
  const setHour = async (h) => { await resume(); await p.evaluate((hh) => { window.__game.weather.fixedHour = hh; }, h); await sleep(1500); };
  const setCam = async (yaw) => { await resume(); await p.evaluate((y) => { const g = window.__game; g.cam.yaw = y; if (g.cam.snap) g.cam.snap(); if (g.player) g.player.ry = y; }, yaw); await sleep(600); };
  const shot = async (name) => { await resume(); await p.screenshot({ path: 'reference/story/' + name }); log('shot ' + name); };
  const burst = async (name, frames, gap) => {
    for (let i = 0; i < frames; i++) {
      await resume();
      await p.screenshot({ path: `reference/story/frames/${name}-${String(i).padStart(3, '0')}.png` });
      await sleep(gap);
    }
    log('burst ' + name + ' x' + frames);
  };
  fs.mkdirSync('reference/story/frames', { recursive: true });

  // A) Marine Drive shoreline — golden hour, camera facing WEST (yaw = -PI/2 maps to +x east, so west = +PI/2?)
  await tp(-1918, -2400, 0);
  await setCam(Math.PI / 2); // try facing west; verify visually
  await setHour(18.05);
  await sleep(1200);
  await shot('shot-tour-marine-golden.png');
  await burst('marine', 36, 260);
  // night
  await setHour(20.8);
  await sleep(1200);
  await shot('shot-tour-marine-night.png');

  // B) Parel Local viaduct at Dadar Terminus — time the shot to the train's arrival
  await tp(760, -1250, 0);
  await setCam(Math.PI / 2);
  await setHour(17.4);
  // wait until the train is within ~150 m of Dadar (z≈-1250) on the southbound lane
  for (let i = 0; i < 60; i++) {
    const near = await p.evaluate(() => {
      const T = window.__trainsLite; if (!T) return false;
      const pos = T.posAt(T.s);
      return Math.abs(pos.z - -1250) < 160;
    });
    if (near) break;
    await sleep(2000);
  }
  log('train near Dadar');
  await shot('shot-tour-train.png');
  await burst('train', 40, 320);

  // C) Busy street traffic — stand ON the road, camera along the street
  await tp(300, 200, 0);
  await setCam(0);
  await setHour(18.3);
  await sleep(4000);
  await shot('shot-tour-street.png');
  await burst('street', 36, 260);

  // D) Sea + Koli trawler lane — camera west over the water
  await tp(-1900, -1000, 0);
  await setCam(Math.PI / 2);
  await setHour(18.6);
  await sleep(1500);
  await shot('shot-tour-boat.png');

  log('errors: ' + (errs.slice(0, 3).join('|') || 'none'));
  await b.close();
})().catch(e => { console.error('FATAL', String(e).slice(0, 300)); process.exit(1); });
