// Live probe: coast-guard sea-rescue loop end-to-end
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
  log('unlocked');

  const CG = () => p.evaluate(() => {
    const c = window.__coastGuard; if (!c) return null;
    return {
      state: c.state, prompt: c.promptKind, remaining: c.remaining, total: c.total,
      site: c.site ? { x: c.site.x, z: c.site.z } : null,
      stats: { ...c.stats }, streak: c.streak,
      meshes: (c.swimmers || []).reduce((a, w) => a + w.parts.length, 0) + (c.beacon ? 1 : 0),
      money: window.__game.money ?? null,
      pos: { x: window.__game.playerPos.x, z: window.__game.playerPos.z },
      inBoat: !!(window.__game.ride && window.__game.ride === c.boat),
    };
  });

  // walk to the slip in hops
  const from = await p.evaluate(() => { const g = window.__game; return { x: g.playerPos.x, z: g.playerPos.z }; });
  const target = { x: -1916.5, z: -2400 };
  const n = Math.max(1, Math.ceil(Math.hypot(target.x - from.x, target.z - from.z) / 350));
  for (let i = 1; i <= n; i++) {
    await p.evaluate(({ i, n, fx, fz }) => { window.__game.player.teleport({ x: fx + (-1916.5 - fx) * i / n, y: 1.5, z: fz + (-2400 - fz) * i / n }, 0); }, { i, n, fx: from.x, fz: from.z });
    await sleep(800);
  }
  await sleep(2000);
  let st = await CG();
  log('at slip: ' + JSON.stringify({ state: st.state, prompt: st.prompt, pos: st.pos }));
  if (st.prompt !== 'hail') { log('FATAL: no hail prompt at slip'); process.exit(1); }

  // launch with real KeyE
  await p.keyboard.press('KeyE');
  await sleep(1500);
  st = await CG();
  log('launched: ' + JSON.stringify({ state: st.state, inBoat: st.inBoat, total: st.total, meshes: st.meshes, site: st.site }));
  if (st.state !== 'onPatrol' || !st.inBoat) { log('FATAL: launch failed'); process.exit(1); }
  if (st.meshes < st.total * 2) log('WARN: swimmer meshes missing (' + st.meshes + ')');

  // scooter to the site and scoop each swimmer
  for (let k = 0; k < st.total; k++) {
    const cur = await CG();
    await p.evaluate(({ site }) => {
      const g = window.__game;
      g.ride.teleport({ x: site.x + 5, y: 0.4, z: site.z }, 0);
    }, { site: cur.site });
    await sleep(2500);
    let s2 = await CG();
    if (s2.prompt !== 'scoop') {
      // nudge speed down / wait once more
      await sleep(2500); s2 = await CG();
    }
    log('scoop ' + (k + 1) + ': prompt=' + s2.prompt + ' remaining=' + s2.remaining);
    if (s2.prompt !== 'scoop') { log('FATAL: no scoop prompt'); process.exit(1); }
    await p.keyboard.press('KeyE');
    await sleep(1200);
  }
  st = await CG();
  log('after scoops: ' + JSON.stringify({ state: st.state, remaining: st.remaining }));
  if (st.state !== 'toJetty') { log('FATAL: not routed to the slip'); process.exit(1); }

  // land at the slip
  await p.evaluate(() => { window.__game.ride.teleport({ x: -1952, y: 0.4, z: -2400 }, Math.PI / 2); });
  await sleep(2500);
  st = await CG();
  log('at berth: prompt=' + st.prompt);
  if (st.prompt !== 'land') { await sleep(2500); st = await CG(); log('retry: prompt=' + st.prompt); }
  if (st.prompt !== 'land') { log('FATAL: no landing prompt'); process.exit(1); }
  const moneyBefore = st.money;
  await p.keyboard.press('KeyE');
  await sleep(1500);
  st = await CG();
  log('paid: ' + JSON.stringify({ state: st.state, money: st.money, streak: st.streak, stats: st.stats }));
  const expected = 60 * (st.stats.rescued) + 90;
  log('expected pay >= ' + expected + ' (money ' + moneyBefore + ' -> ' + st.money + ')');
  const okPay = st.money !== null && moneyBefore !== null && st.money - moneyBefore === 60 * 2 + 90 || st.money - moneyBefore === 60 * 3 + 90;
  log(okPay ? 'PAY OK' : 'PAY MISMATCH');
  await p.screenshot({ path: 'reference/story/shot-coastguard.png' });
  log('errors: ' + (errs.slice(0, 3).join('|') || 'none'));
  await b.close();
})().catch(e => { console.error('FATAL', String(e).slice(0, 400)); process.exit(1); });
