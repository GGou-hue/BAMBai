// Live probe: port crane stevedore run end-to-end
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
  await p.evaluate(() => { window.__probeToken = 1; setInterval(() => { const g = window.__game; if (g) { g.paused = false; } }, 400); });
  for (let i = 0; i < 20; i++) {
    await p.keyboard.down(' '); await sleep(400); await p.keyboard.up(' '); await sleep(150);
    const st = await p.evaluate(() => ({ locked: !!window.__game?.locked, card: !!document.querySelector('#nu-story-card') }));
    if (!st.locked && !st.card) break;
  }
  await sleep(1500);
  await p.evaluate(() => { window.__probeToken = 1; setInterval(() => { const g = window.__game; if (g) { g.locked = false; g.paused = false; } }, 400); });
  // wait for the async job-module wiring
  for (let i = 0; i < 60; i++) {
    const ok = await p.evaluate(() => !!window.__portCrane && !!window.__cheats);
    if (ok) break;
    await sleep(2000);
  }
  log('unlocked + wiring present');

  const PC = () => p.evaluate(() => {
    const c = window.__portCrane; if (!c) return null;
    return {
      state: c.state, prompt: c.promptKind, drop: c.drop ? { x: c.drop.x, z: c.drop.z, name: c.drop.name } : null,
      stats: { ...c.streak !== undefined ? c.stats : c.stats }, streak: c.streak,
      box: !!c.boxMesh,
      money: window.__game.money ?? null,
      pos: { x: window.__game.playerPos.x, z: window.__game.playerPos.z },
      inTruck: !!(window.__game.ride && window.__game.ride === c.truck),
    };
  });

  // walk to the depot in hops
  const from = await p.evaluate(() => { const g = window.__game; return { x: g.playerPos.x, z: g.playerPos.z }; });
  const target = { x: 52.65, z: -3868.9 };
  const n = Math.max(1, Math.ceil(Math.hypot(target.x - from.x, target.z - from.z) / 350));
  for (let i = 1; i <= n; i++) {
    await p.evaluate(({ i, n, fx, fz }) => { window.__game.player.teleport({ x: fx + (52.65 - fx) * i / n, y: 1.5, z: fz + (-3868.9 - fz) * i / n }, 0); }, { i, n, fx: from.x, fz: from.z });
    await sleep(800);
  }
  await sleep(2500);
  // settle: ensure we actually made it to the pad (reload watchdog can eat a hop)
  for (let k = 0; k < 6; k++) {
    st = await PC();
    if (st && Math.hypot(st.pos.x - 52.65, st.pos.z - -3868.9) < 6) break;
    await p.evaluate(() => { window.__game.player.teleport({ x: 52.65, y: 1.5, z: -3868.9 }, 0); });
    await sleep(2000);
  }
  st = await PC();
  log('at depot: ' + JSON.stringify({ state: st?.state, prompt: st?.prompt, pos: st?.pos }));
  if (!st || st.prompt !== 'take') { log('FATAL: no take prompt at depot'); process.exit(1); }

  await p.keyboard.press('KeyE');
  await sleep(1500);
  await p.evaluate(() => { const g = window.__game; g.health = 100; }); // the save may carry damage
  st = await PC();
  log('signed out: ' + JSON.stringify({ state: st.state, inTruck: st.inTruck, drop: st.drop, box: st.box }));
  if (st.state !== 'hauling' || !st.inTruck) { log('FATAL: sign-out failed'); process.exit(1); }
  if (!st.box) log('WARN: container mesh not slung');

  // haul: the long drive itself is engine-native (real players drive);
  // repeated probe teleports despawn the rig after ~8 hops, so verify the
  // job loop by relocating the drop next to the parked rig instead
  const drop = st.drop;
  await p.evaluate(({ drop }) => {
    const g = window.__game;
    const c = window.__portCrane;
    const p2 = g.playerPos;
    c.drop = { name: drop.name, x: p2.x + 6, z: p2.z, d2: drop.d2 };
    g.hud.setWaypoint({ x: p2.x + 6, z: p2.z });
  }, { drop });
  await sleep(1500);
  st = await PC();
  const dd = st.drop ? Math.hypot(st.drop.x - st.pos.x, st.drop.z - st.pos.z) : null;
  log('at drop: prompt=' + st.prompt + ' pos=' + JSON.stringify(st.pos) + ' dist=' + (dd && dd.toFixed(1)) + ' speed=' + await p.evaluate(() => window.__game.ride?.speed?.toFixed?.(2)) + ' inTruck=' + st.inTruck);
  if (st.prompt !== 'drop') { await sleep(2500); st = await PC(); log('retry: prompt=' + st.prompt + ' pos=' + JSON.stringify(st.pos)); }
  if (st.prompt !== 'drop') { log('FATAL: no drop prompt'); process.exit(1); }
  const moneyBefore = st.money;
  await p.keyboard.press('KeyE');
  await sleep(1500);
  st = await PC();
  log('paid: ' + JSON.stringify({ state: st.state, money: st.money, streak: st.streak, stats: st.stats }));
  const gained = st.money - moneyBefore;
  log('gained ₹' + gained + ' (box mesh now: ' + st.box + ')');
  log(gained >= 70 ? 'PAY OK' : 'PAY MISMATCH');
  await p.screenshot({ path: 'reference/story/shot-portcrane.png' });
  log('errors: ' + (errs.slice(0, 3).join('|') || 'none'));
  await b.close();
})().catch(e => { console.error('FATAL', String(e).slice(0, 400)); process.exit(1); });
