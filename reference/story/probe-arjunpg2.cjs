// Probe 61: arjun intro FULL completion (robust): wait out the opening bus
// cinematic, board the mission scooter, ride to the PG, play the cutscene,
// answer the choice, verify mission complete + money + evidence.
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
    return window.__ready === true;
  }, 600000);
  log('booted: ' + !!booted);
  await p.evaluate(() => { window.__probeToken = 1; setInterval(() => { const g = window.__game; if (g) g.paused = false; }, 400); });
  // dismiss the story card when it appears (late card)
  await p.evaluate(() => document.querySelector('#nu-story-card')?.click());

  // 1. wait for the opening cinematic to finish AND the scooter reach to register
  const ready1 = await poll(() => {
    const g = window.__game, s = g?.story;
    document.querySelector('#nu-story-card')?.click();
    if (!s || s.current?.id !== 'arrival') return null;
    if (g.locked) return null;                 // cinematic still playing
    if (!(s.kit?.step >= 1) || !s.goal) return null; // first reach not registered yet
    return { step: s.kit?.step, what: s.kit?.stepWhat, pos: { x: +g.playerPos.x.toFixed(0), z: +g.playerPos.z.toFixed(0) } };
  }, 600000, 3000);
  log('mission reach ready: ' + JSON.stringify(ready1));
  if (!ready1) {
    log('FATAL: mission run never registered reaches');
    const res = await p.evaluate(() => performance.getEntriesByType('resource').filter((r) => !r.responseEnd || r.responseEnd - r.startTime > 8000).map((r) => r.name.split('/').pop().slice(0, 60) + ' ' + Math.round(r.responseEnd ? r.responseEnd - r.startTime : -1) + 'ms').slice(0, 12));
    log('slow/pending resources: ' + JSON.stringify(res));
    log('errs: ' + errs.slice(0, 4).join(' | '));
    await b.close(); process.exit(1);
  }

  // 2. board the mission scooter (spawned ~7 m from the bus stop)
  const board = await p.evaluate(() => {
    const g = window.__game;
    let best = null, bd = 1e9;
    for (const v of g.vehicles ?? []) {
      const k = v.model?.kind ?? v.kind;
      if (k !== 'scooter') continue;
      const d = Math.hypot(v.position.x - g.playerPos.x, v.position.z - g.playerPos.z);
      if (d < bd) { bd = d; best = v; }
    }
    if (!best || bd > 25) return { ok: false, dist: Math.round(bd) };
    g.player.teleport({ x: best.position.x + 1, y: 1, z: best.position.z }, 0);
    setTimeout(() => { try { g.enterVehicle(best); } catch { } }, 400);
    return { ok: true, dist: Math.round(bd) };
  });
  await sleep(1600);
  const on = await p.evaluate(() => ({ riding: !!window.__game.ride, kind: window.__game.ride?.model?.kind ?? null }));
  log('board: ' + JSON.stringify(board) + ' -> ' + JSON.stringify(on));
  if (!on.riding) { log('FATAL: not riding'); await b.close(); process.exit(1); }

  // 3. wait for the PG reach (the ride there is 800 m — hop the ride near it)
  const hop = await poll(() => {
    const g = window.__game, s = g?.story;
    if (!s || s.kit?.step < 2 || !s.goal) return null;
    // once the PG reach is the goal, hop close
    if (Math.hypot(s.goal.x - 52.05, s.goal.z - 131.49) < 30) {
      g.ride?.teleport({ x: 54.5, y: 1, z: 129 }, 0);
      return { step: s.kit?.step, what: s.kit?.stepWhat };
    }
    return null;
  }, 60000, 1500);
  log('pg reach: ' + JSON.stringify(hop));
  await sleep(2500);
  // creep the last metres
  await p.keyboard.down('KeyW'); await sleep(600); await p.keyboard.up('KeyW');
  await p.keyboard.down('KeyS'); await sleep(350); await p.keyboard.up('KeyS');

  // 4. cutscene + choice: click option buttons, tap 1, wait for completion
  const cs = await poll(() => (window.__game.locked ? { fired: true } : null), 25000, 1000);
  log('cutscene: ' + JSON.stringify(cs));
  let done = null;
  for (let i = 0; i < 90; i++) {
    const st = await p.evaluate(() => {
      const btn = document.querySelector('.nu-choice:not(.picked) button[role=option]');
      if (btn) { btn.click(); return 'picked:' + btn.textContent.slice(0, 26); }
      return null;
    });
    if (st) log('choice @' + i + ': ' + st);
    if (!st && i % 5 === 0) await p.keyboard.press('Digit1');
    await sleep(1000);
    done = await p.evaluate(() => {
      const g = window.__game, s = window.__storyState;
      return {
        locked: g.locked, current: g.story?.current?.id ?? null, money: g.money,
        evidence: s?.state?.evidence ? Object.keys(s.state.evidence) : [],
        missions: s?.state?.missions ? Object.keys(s.state.missions) : null,
      };
    });
    if (!done.locked && i > 8 && (done.money > 0 || done.current !== 'arrival')) break;
    if (!done.locked && i > 50) break;
  }
  log('final: ' + JSON.stringify(done));
  log('errors: ' + (errs.slice(0, 4).join(' | ') || 'none'));
  await p.screenshot({ path: 'shot-arjun-pg.png' });
  await b.close();
})().catch(e => { console.error('FATAL', String(e).slice(0, 300)); process.exit(1); });
