// Probe 56: auto-fares live check — hail at the rank, drive, meter, drop/pay
const { chromium } = require('playwright-core');
const URL = process.env.PROBE_URL || 'http://localhost:5173/?who=arjun';
(async () => {
  const b = await chromium.launchPersistentContext('reference/story/.edge-profile5', { channel: 'msedge', headless: true, viewport: { width: 800, height: 450 } });
  const p = b.pages()[0] || await b.newPage();
  const errs = [];
  p.on('pageerror', (e) => errs.push(String(e).slice(0, 140)));
  p.on('console', (m) => { const t = m.text(); if (t.includes('autoFares') || m.type() === 'error') errs.push('console:' + t.slice(0, 140)); });
  const t0 = Date.now();
  const log = (s) => console.log('[' + Math.round((Date.now() - t0) / 1000) + 's] ' + s);
  const poll = async (fn, timeoutMs, everyMs = 1500) => {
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
  }, 500000, 2000);
  log('booted: ' + !!booted);
  await p.evaluate(() => { window.__probeToken = 1; setInterval(() => { const g = window.__game; if (g) { g.locked = false; g.paused = false; } }, 400); document.querySelector('#nu-story-card')?.click(); });
  // skip the intro cinematic (Hold Space) and wait until it is really over
  for (let i = 0; i < 10; i++) {
    await p.keyboard.down('Space'); await p.waitForTimeout(400); await p.keyboard.up('Space');
    const lk = await p.evaluate(() => ({ l: window.__game.locked, c: !!document.querySelector('#nu-story-card') }));
    if (!lk.l && !lk.c) break;
    await p.evaluate(() => document.querySelector('#nu-story-card')?.click());
    await new Promise((r) => setTimeout(r, 800));
  }
  await sleep(1500);

  // 1. module present (poll — the dynamic import may lag boot)
  const st1 = await poll(() => {
    const t = window.__autoFares;
    if (!t) return null;
    return { ready: true, stands: t.standGround ?? null, money: window.__game.money ?? null };
  }, 30000, 1000);
  log('autoFares: ' + JSON.stringify(st1));
  if (!st1) { log('FATAL: no module'); log('console/errors: ' + errs.slice(0, 6).join(' | ')); await b.close(); process.exit(1); }

  // 2. hop to the Xerox Shop Rank
  for (const [x, z] of [[26, 130], [26, 236]]) {
    await p.evaluate(([xx, zz]) => { const g = window.__game; g.ride && g.exitVehicle(); g.player.teleport({ x: xx, y: 2, z: zz }, 0); }, [x, z]);
    await sleep(1500);
  }
  const at = await p.evaluate(() => {
    const t = window.__autoFares, g = window.__game;
    t.update();
    return { pos: { x: +g.playerPos.x.toFixed(0), z: +g.playerPos.z.toFixed(0) }, prompt: t.promptKind, ride: !!g.ride };
  });
  log('at rank: ' + JSON.stringify(at));

  // 3. hail via real KeyE (capture toasts to see why a hail may bounce)
  const money0 = await p.evaluate(() => {
    const g = window.__game;
    if (!g.__toastLog) { g.__toastLog = []; const orig = g.hud.toast.bind(g.hud); g.hud.toast = (m, d) => { g.__toastLog.push(String(m).slice(0, 80)); return orig(m, d); }; }
    return g.money ?? 0;
  });
  const promptNow = await p.evaluate(() => window.__autoFares.promptKind);
  await p.evaluate(() => dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyE', bubbles: true })));
  await sleep(800);
  const st2 = await p.evaluate(() => {
    const t = window.__autoFares, g = window.__game;
    return { promptWas: t.__lastPrompt ?? 'n/a', state: t.state, rideKind: g.ride?.model?.kind ?? g.ride?.kind ?? 'unknown', spawned: !!t.auto, toasts: g.__toastLog ?? [] };
  });
  log('prompt before E: ' + promptNow);
  log('after hail: ' + JSON.stringify(st2));

  // 4. passenger boards → toDrop
  await sleep(4600);
  const st3 = await p.evaluate(() => {
    const t = window.__autoFares;
    return { state: t.state, drop: t.drop ? { name: t.drop.name, x: t.drop.x, z: t.drop.z } : null };
  });
  log('fare underway: ' + JSON.stringify(st3));
  if (st3.state !== 'toDrop') { log('FATAL: fare did not start'); await b.close(); process.exit(1); }

  // 5. drive: hold W, sample meter + speed for 6 s (meter accrual proof)
  await p.keyboard.down('KeyW');
  const samples = [];
  for (let i = 0; i < 3; i++) {
    await sleep(2000);
    samples.push(await p.evaluate(() => {
      const t = window.__autoFares, g = window.__game;
      return { hauled: Math.round(t.hauled), speed: +(g.ride?.speed ?? 0).toFixed(1), dist: Math.round(Math.hypot(t.drop.x - g.playerPos.x, t.drop.z - g.playerPos.z)) };
    }));
  }
  await p.keyboard.up('KeyW');
  log('drive samples: ' + JSON.stringify(samples));

  // 5b. hop the auto 7 m short of the drop, tap W, brake, wait for the prompt
  await p.evaluate(() => {
    const t = window.__autoFares, g = window.__game;
    const dx = t.drop.x - g.playerPos.x, dz = t.drop.z - g.playerPos.z;
    const d = Math.hypot(dx, dz) || 1;
    g.ride.teleport({ x: t.drop.x - dx / d * 5, y: 1, z: t.drop.z - dz / d * 5 }, 0);
  });
  await sleep(1200);
  await p.keyboard.down('KeyW');
  await sleep(600);
  await p.keyboard.up('KeyW');
  await p.keyboard.down('KeyS');
  await sleep(600);
  await p.keyboard.up('KeyS');
  await sleep(800);

  // 6. keep driving toward the drop until the drop prompt, timeout, or 60 s
  let outcome = 'unknown';
  const drop = st3.drop;
  for (let i = 0; i < 30; i++) {
    await sleep(2000);
    const s = await p.evaluate(() => {
      const t = window.__autoFares, g = window.__game;
      return { state: t.state, prompt: t.promptKind, dist: t.drop ? Math.round(Math.hypot(t.drop.x - g.playerPos.x, t.drop.z - g.playerPos.z)) : -1, hauled: Math.round(t.hauled) };
    });
    if (i % 5 === 0) log('t+' + i * 2 + 's: ' + JSON.stringify(s));
    if (s.state === 'idle') { outcome = (s.hauled > 0 ? 'completed-or-failed' : 'failed'); break; }
    if (s.prompt === 'drop') {
      log('drop prompt at ' + s.dist + ' m — pressing E');
      await p.evaluate(() => dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyE', bubbles: true })));
      await sleep(600);
      const fin = await p.evaluate(() => { const t = window.__autoFares; return { state: t.state, streak: t.streak, stats: t.stats }; });
      log('after drop: ' + JSON.stringify(fin));
      outcome = 'paid';
      break;
    }
  }
  const money1 = await p.evaluate(() => window.__game.money ?? 0);
  log('outcome: ' + outcome + ', money ' + money0 + ' -> ' + money1 + ' (delta ' + (money1 - money0) + ')');
  log('errors: ' + (errs.slice(0, 4).join(' | ') || 'none'));
  await p.screenshot({ path: 'shot-autofare.png' });
  await b.close();
})().catch(e => { console.error('FATAL', String(e).slice(0, 300)); process.exit(1); });
