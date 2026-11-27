// Probe 60: arjun intro full completion — scooter -> PG -> Shobha cutscene -> choice
const { chromium } = require('playwright-core');
(async () => {
  const b = await chromium.launchPersistentContext('reference/story/.edge-profile5', { channel: 'msedge', headless: true, viewport: { width: 800, height: 450 } });
  const p = b.pages()[0] || await b.newPage();
  const errs = [];
  p.on('pageerror', (e) => errs.push(String(e).slice(0, 140)));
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
  await p.goto('http://localhost:5173/?who=arjun', { waitUntil: 'commit', timeout: 60000 });
  const booted = await poll(() => {
    const g = window.__game;
    if (!g || !g.player) return false;
    (document.querySelector('[data-a=play]') || document.querySelector('.nu-play'))?.click();
    document.querySelector('#nu-story-card')?.click();
    return window.__ready === true;
  }, 600000);
  log('booted: ' + !!booted);
  await p.evaluate(() => { window.__probeToken = 1; setInterval(() => { const g = window.__game; if (g) { g.paused = false; } }, 400); document.querySelector('#nu-story-card')?.click(); });
  // NO Space skipping — let the intro play out (skip appears to break the run)
  for (let i = 0; i < 40; i++) {
    await p.evaluate(() => document.querySelector('#nu-story-card')?.click());
    await sleep(1000);
    const lk = await p.evaluate(() => ({ locked: window.__game.locked, cur: window.__game.story?.current?.id ?? null }));
    if (!lk.locked && i > 12) break;
  }
  await sleep(1500);
  const st1 = await p.evaluate(() => {
    const g = window.__game;
    return { pos: { x: +g.playerPos.x.toFixed(0), z: +g.playerPos.z.toFixed(0) }, money: g.money, current: g.story?.current?.id ?? null };
  });
  log('pre: ' + JSON.stringify(st1));
  // board the mission scooter (spawned near the bus stop)
  const boarded = await p.evaluate(() => {
    const g = window.__game;
    const pp = g.playerPos;
    let best = null, bd = 1e9;
    for (const v of g.vehicles ?? []) {
      const d = Math.hypot(v.position.x - pp.x, v.position.z - pp.z);
      const k = v.model?.kind ?? v.kind;
      if (k === 'scooter' && d < bd) { bd = d; best = v; }
    }
    if (!best) return { ok: false, reason: 'no scooter' };
    g.player.teleport({ x: best.position.x + 1, y: 1, z: best.position.z }, 0);
    return { ok: true, dist: Math.round(bd) };
  });
  log('scooter: ' + JSON.stringify(boarded));
  await sleep(1200);
  await p.evaluate(() => {
    const g = window.__game;
    const pp = g.playerPos;
    let best = null, bd = 1e9;
    for (const v of g.vehicles ?? []) {
      const d = Math.hypot(v.position.x - pp.x, v.position.z - pp.z);
      const k = v.model?.kind ?? v.kind;
      if (k === 'scooter' && d < bd) { bd = d; best = v; }
    }
    if (best) { try { g.enterVehicle(best); } catch (e) { return String(e).slice(0, 80); } }
    return 'entered';
  });
  await sleep(1200);
  const onBoard = await p.evaluate(() => ({ riding: !!window.__game.ride, kind: window.__game.ride?.model?.kind ?? null }));
  log('board: ' + JSON.stringify(onBoard));
  // ride to the PG
  await p.evaluate(() => {
    const g = window.__game;
    g.ride.teleport({ x: 54.5, y: 1, z: 129 }, 0);
  });
  await sleep(1200);
  await p.keyboard.down('KeyW'); await sleep(700); await p.keyboard.up('KeyW');
  await p.keyboard.down('KeyS'); await sleep(400); await p.keyboard.up('KeyS');
  await sleep(1500);
  const atPg = await p.evaluate(() => {
    const g = window.__game;
    return { pos: { x: +g.playerPos.x.toFixed(0), z: +g.playerPos.z.toFixed(0) }, distPg: Math.round(Math.hypot(g.playerPos.x - 52.05, g.playerPos.z - 131.49)), locked: g.locked };
  });
  log('at PG: ' + JSON.stringify(atPg));
  // wait for the cutscene to fire (reach radius 5), then handle choice + says
  const cs = await poll(() => (window.__game.locked ? { locked: true } : null), 20000, 1000);
  log('cutscene fired: ' + !!cs);
  for (let i = 0; i < 70; i++) {
    const st = await p.evaluate(() => {
      const btn = document.querySelector('.nu-choice:not(.picked) button[role=option]');
      if (btn) { btn.click(); return 'clicked:' + btn.textContent.slice(0, 30); }
      return null;
    });
    if (st) log('choice @' + i + ': ' + st);
    if (!st && i % 4 === 0) {
      await p.keyboard.press('Digit1');
      await p.keyboard.down('Space'); await p.waitForTimeout(250); await p.keyboard.up('Space');
    }
    if (i % 10 === 0) {
      const mid = await p.evaluate(() => ({ locked: window.__game.locked, money: window.__game.money, ch: document.querySelectorAll('.nu-choice').length, subs: document.querySelectorAll('.nu-sub').length }));
      log('t' + i + ': ' + JSON.stringify(mid));
    }
    await sleep(900);
    const done = await p.evaluate(() => ({ locked: window.__game.locked, current: window.__game.story?.current?.id ?? null, money: window.__game.money }));
    if (!done.locked && i > 10 && (done.current !== 'arrival' || done.money > 0)) { log('mission advanced @' + i); break; }
    if (!done.locked && i > 40) { log('released @' + i); break; }
  }
  await sleep(2500);
  const st2 = await p.evaluate(() => {
    const g = window.__game, s = window.__storyState;
    return {
      pos: { x: +g.playerPos.x.toFixed(0), z: +g.playerPos.z.toFixed(0) },
      money: g.money, current: g.story?.current?.id ?? null,
      missions: s?.state?.missions ? Object.keys(s.state.missions) : null,
      evidence: s?.state?.evidence ? Object.keys(s.state.evidence) : null,
      chapter: s?.state?.chapter ?? null,
    };
  });
  log('post: ' + JSON.stringify(st2));
  log('errors: ' + (errs.slice(0, 4).join(' | ') || 'none'));
  await p.screenshot({ path: 'shot-arjun-pg.png' });
  await b.close();
})().catch(e => { console.error('FATAL', String(e).slice(0, 300)); process.exit(1); });
