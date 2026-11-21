// Probe 57: dabba-runs live check — take a route at the Dadar hub, deliver 3 tiffins
const { chromium } = require('playwright-core');
const URL = process.env.PROBE_URL || 'http://localhost:5173/?who=arjun';
(async () => {
  const b = await chromium.launchPersistentContext('reference/story/.edge-profile5', { channel: 'msedge', headless: true, viewport: { width: 800, height: 450 } });
  const p = b.pages()[0] || await b.newPage();
  const errs = [];
  p.on('pageerror', (e) => errs.push(String(e).slice(0, 140)));
  p.on('console', (m) => { const t = m.text(); if (t.includes('dabba') || m.type() === 'error') errs.push('console:' + t.slice(0, 140)); });
  const t0 = Date.now();
  const log = (s) => console.log('[' + Math.round((Date.now() - t0) / 1000) + 's] ' + s);
  const poll = async (fn, timeoutMs, everyMs = 2000) => {
    const end = Date.now() + timeoutMs;
    while (Date.now() < end) {
      try { const v = await p.evaluate(fn); if (v) return v; } catch { }
      await new Promise((r) => setTimeout(r, everyMs));
    }
    return null;
  };
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  await p.goto(URL, { waitUntil: 'commit', timeout: 60000 });
  const booted = await poll(() => {
    const g = window.__game;
    if (!g || !g.player) return false;
    (document.querySelector('[data-a=play]') || document.querySelector('.nu-play'))?.click();
    document.querySelector('#nu-story-card')?.click();
    return window.__ready === true;
  }, 600000);
  log('booted: ' + !!booted);
  await p.evaluate(() => { window.__probeToken = 1; setInterval(() => { const g = window.__game; if (g) { g.locked = false; g.paused = false; } }, 400); document.querySelector('#nu-story-card')?.click(); });
  for (let i = 0; i < 10; i++) {
    await p.keyboard.down('Space'); await p.waitForTimeout(400); await p.keyboard.up('Space');
    const lk = await p.evaluate(() => ({ l: window.__game.locked, c: !!document.querySelector('#nu-story-card') }));
    if (!lk.l && !lk.c) break;
    await p.evaluate(() => document.querySelector('#nu-story-card')?.click());
    await sleep(800);
  }
  await sleep(1500);

  // 1. module present
  const st1 = await poll(() => (window.__dabbaRuns ? { ready: true } : null), 30000, 1000);
  log('dabbaRuns: ' + JSON.stringify(st1));
  if (!st1) { log('FATAL: no module'); log('errs: ' + errs.slice(0, 6).join(' | ')); await b.close(); process.exit(1); }

  // 2. hop to the Dadar Tiffin Hub
  for (const [x, z] of [[400, -300], [770, -900], [770, -1290]]) {
    await p.evaluate(([xx, zz]) => { const g = window.__game; g.ride && g.exitVehicle(); g.player.teleport({ x: xx, y: 2, z: zz }, 0); }, [x, z]);
    await sleep(1500);
  }
  const at = await p.evaluate(() => {
    const t = window.__dabbaRuns, g = window.__game;
    t.update();
    return { pos: { x: +g.playerPos.x.toFixed(0), z: +g.playerPos.z.toFixed(0) }, prompt: t.promptKind };
  });
  log('at hub: ' + JSON.stringify(at));

  // 3. take the route via real KeyE
  const money0 = await p.evaluate(() => window.__game.money ?? 0);
  await p.evaluate(() => dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyE', bubbles: true })));
  await sleep(800);
  const st2 = await p.evaluate(() => {
    const t = window.__dabbaRuns, g = window.__game;
    return { state: t.state, stops: t.stops.length, bikeKind: g.ride?.model?.kind ?? g.ride?.kind ?? 'unknown', names: t.stops.map((s) => s.name) };
  });
  log('route loaded: ' + JSON.stringify(st2));
  if (st2.state !== 'loaded' || st2.stops !== 3) { log('FATAL: route did not load'); await b.close(); process.exit(1); }

  // 4. deliver each stop: hop the bike 6 m short, tap W, brake, press E
  for (let i = 0; i < 3; i++) {
    const hop = await p.evaluate(() => {
      const t = window.__dabbaRuns, g = window.__game;
      const stop = t.stops[t.stopIdx];
      const dx = stop.x - g.playerPos.x, dz = stop.z - g.playerPos.z;
      const d = Math.hypot(dx, dz) || 1;
      g.ride.teleport({ x: stop.x - dx / d * 6, y: 1, z: stop.z - dz / d * 6 }, 0);
      return { stop: t.stopIdx + 1, name: stop.name };
    });
    await sleep(1200);
    await p.keyboard.down('KeyW');
    await sleep(600);
    await p.keyboard.up('KeyW');
    await p.keyboard.down('KeyS');
    await sleep(500);
    await p.keyboard.up('KeyS');
    await sleep(600);
    const pr = await p.evaluate(() => window.__dabbaRuns.promptKind);
    if (pr !== 'drop') {
      // nudge once more
      await p.keyboard.down('KeyW'); await sleep(500); await p.keyboard.up('KeyW');
      await sleep(800);
    }
    await p.evaluate(() => dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyE', bubbles: true })));
    await sleep(700);
    const st = await p.evaluate(() => { const t = window.__dabbaRuns; return { idx: t.stopIdx, state: t.state, streak: t.streak, dabbas: t.stats.dabbas }; });
    log('stop ' + hop.stop + ' (' + hop.name + '): ' + JSON.stringify(st));
    if (st.state === 'idle') break;
  }

  // 5. outcome
  const fin = await p.evaluate(() => { const t = window.__dabbaRuns; return { state: t.state, streak: t.streak, stats: t.stats }; });
  const money1 = await p.evaluate(() => window.__game.money ?? 0);
  log('final: ' + JSON.stringify(fin) + ', money ' + money0 + ' -> ' + money1 + ' (delta ' + (money1 - money0) + ')');
  log('errors: ' + (errs.slice(0, 4).join(' | ') || 'none'));
  await p.screenshot({ path: 'shot-dabba.png' });
  await b.close();
})().catch(e => { console.error('FATAL', String(e).slice(0, 300)); process.exit(1); });
