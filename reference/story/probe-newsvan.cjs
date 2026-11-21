// Live probe: news van "capture the story" photo job end-to-end
const { chromium } = require('playwright-core');
const URL = process.env.PROBE_URL || 'http://localhost:5173/?who=aarav';
(async () => {
  const b = await chromium.launchPersistentContext('reference/story/.edge-profile5', { channel: 'msedge', headless: true, viewport: { width: 800, height: 450 } });
  const p = b.pages()[0] || await b.newPage();
  const errs = [];
  p.on('pageerror', (e) => errs.push(String(e).slice(0, 160)));
  const t0 = Date.now();
  const log = (s) => console.log('[' + Math.round((Date.now() - t0) / 1000) + 's] ' + s);
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  await p.goto(URL, { waitUntil: 'commit', timeout: 60000 });
  let booted = false;
  for (let i = 0; i < 150; i++) {
    await sleep(2000);
    await p.evaluate(() => {
      const g = window.__game;
      if (g && g.player) (document.querySelector('[data-a=play]') || document.querySelector('.nu-play'))?.click();
      document.querySelector('#nu-story-card')?.click();
    });
    if (await p.evaluate(() => window.__ready === true)) { booted = true; log('ready'); break; }
  }
  if (!booted) throw new Error('no ready');
  await p.evaluate(() => {
    window.__probeToken = 1;
    setInterval(() => { const g = window.__game; if (g && !g.acts?.photo?.on) { g.paused = false; } }, 400);
  });
  for (let i = 0; i < 20; i++) {
    await p.keyboard.down(' '); await sleep(400); await p.keyboard.up(' '); await sleep(150);
    const st = await p.evaluate(() => ({ locked: !!window.__game?.locked, card: !!document.querySelector('#nu-story-card') }));
    if (!st.locked && !st.card) break;
  }
  await sleep(1500);
  await p.evaluate(() => {
    window.__probeToken = 1;
    setInterval(() => { const g = window.__game; if (g && !g.acts?.photo?.on) { g.locked = false; g.paused = false; } }, 400);
  });
  log('unlocked');
  // wait for the async job-module wiring (dynamic imports can lag the dev server)
  for (let i = 0; i < 60; i++) {
    const ok = await p.evaluate(() => !!window.__newsVan && !!window.__coastGuard && !!window.__cheats);
    if (ok) break;
    await sleep(2000);
  }
  log('wiring present');

  const NV = () => p.evaluate(() => {
    const n = window.__newsVan; if (!n) return null;
    return {
      state: n.state, prompt: n.promptKind, story: n.story ? { x: n.story.x, z: n.story.z, name: n.story.name } : null,
      stats: { ...n.stats }, streak: n.streak,
      money: window.__game.money ?? null,
      pos: { x: window.__game.playerPos.x, z: window.__game.playerPos.z },
      inVan: !!(window.__game.ride && window.__game.ride === n.van),
      photoOn: !!window.__game.acts?.photo?.on,
      lastPhoto: !!window.__lastPhoto,
    };
  });

  // walk to the press bay in hops
  const from = await p.evaluate(() => { const g = window.__game; return { x: g.playerPos.x, z: g.playerPos.z }; });
  const target = { x: 22, z: 258 };
  const n = Math.max(1, Math.ceil(Math.hypot(target.x - from.x, target.z - from.z) / 350));
  for (let i = 1; i <= n; i++) {
    await p.evaluate(({ i, n, fx, fz }) => { window.__game.player.teleport({ x: fx + (22 - fx) * i / n, y: 1.5, z: fz + (258 - fz) * i / n }, 0); }, { i, n, fx: from.x, fz: from.z });
    await sleep(800);
  }
  await sleep(2000);
  let st = await NV();
  log('at bay: ' + JSON.stringify({ state: st.state, prompt: st.prompt, pos: st.pos }));
  if (st.prompt !== 'take') { log('FATAL: no take prompt at bay'); process.exit(1); }

  await p.keyboard.press('KeyE');
  await sleep(1500);
  st = await NV();
  log('signed out: ' + JSON.stringify({ state: st.state, inVan: st.inVan, story: st.story }));
  if (st.state !== 'driving' || !st.inVan) { log('FATAL: sign-out failed'); process.exit(1); }

  // drive (teleport) the van near the story
  const story = st.story;
  await p.evaluate(({ story }) => {
    const g = window.__game;
    // stop ~35 m short so the vantage is inside the shot radius
    const d = Math.hypot(story.x - g.playerPos.x, story.z - g.playerPos.z);
    const t = Math.max(0, (d - 35) / d);
    const x = g.playerPos.x + (story.x - g.playerPos.x) * t;
    const z = g.playerPos.z + (story.z - g.playerPos.z) * t;
    g.ride.teleport({ x, y: 1, z }, Math.atan2(-(story.x - x), -(story.z - z)));
  }, { story });
  await sleep(2500);
  st = await NV();
  log('at story: ' + JSON.stringify({ pos: st.pos, story }));

  // open photo mode, then aim the free camera straight at the subject
  await sleep(800);
  await p.keyboard.press('KeyO');
  await sleep(2500);
  st = await NV();
  log('photo mode: ' + JSON.stringify({ photoOn: st.photoOn }));
  if (!st.photoOn) { log('FATAL: photo mode did not open'); process.exit(1); }
  await p.evaluate(({ story }) => {
    const g = window.__game;
    const c = g.acts.photo;
    const dx = story.x - c.pos.x, dz = story.z - c.pos.z;
    // free-cam forward = (-sin yaw, -cos yaw): solve yaw to face the subject
    c.yaw = Math.atan2(-dx, -dz);
    c.pitch = 0;
  }, { story });
  await sleep(800);
  await p.keyboard.press('Enter'); // save the photo
  await sleep(2000);
  await p.keyboard.press('KeyO'); // exit photo mode
  await sleep(2500);
  st = await NV();
  log('after save: ' + JSON.stringify({ state: st.state, money: st.money, streak: st.streak, lastPhoto: st.lastPhoto, stats: st.stats }));
  const filed = st.state === 'idle' && st.stats.runs >= 1;
  log(filed ? 'FILED OK' : 'NOT FILED');
  if (!filed) {
    const dbg = await p.evaluate(() => {
      const n = window.__newsVan, g = window.__game, c = g?.acts?.photo;
      const s2 = n.story;
      const px = c?.pos?.x, pz = c?.pos?.z;
      const d = s2 && Number.isFinite(px) ? Math.hypot(s2.x - px, s2.z - pz) : null;
      let dot = null;
      if (d != null && Number.isFinite(c.yaw)) {
        const fx = -Math.sin(c.yaw), fz = -Math.cos(c.yaw);
        dot = fx * (s2.x - px) / d + fz * (s2.z - pz) / d;
      }
      return { hasVan: !!n.van, rideIsVan: g.ride === n.van, rideKind: g.ride?.kind ?? null,
        camPos: px != null ? { x: px, y: c.pos.y, z: pz } : null, dist: d, yaw: c?.yaw, dot,
        lastPhotoLen: (window.__lastPhoto || '').length, photoOn: !!c?.on };
    });
    log('diag: ' + JSON.stringify(dbg));
  }
  await p.screenshot({ path: 'reference/story/shot-newsvan.png' });
  log('errors: ' + (errs.slice(0, 3).join('|') || 'none'));
  await b.close();
})().catch(e => { console.error('FATAL', String(e).slice(0, 400)); process.exit(1); });
