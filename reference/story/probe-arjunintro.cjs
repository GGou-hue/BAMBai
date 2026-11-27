// Probe 59: arjun intro mission completion — bus stop -> PG arrival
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
  await p.evaluate(() => { window.__probeToken = 1; setInterval(() => { const g = window.__game; if (g) { g.locked = false; g.paused = false; } }, 400); });
  for (let i = 0; i < 14; i++) {
    await p.keyboard.down('Space'); await p.waitForTimeout(400); await p.keyboard.up('Space');
    await p.evaluate(() => document.querySelector('#nu-story-card')?.click());
    await sleep(1000);
  }
  await sleep(2000);
  const st1 = await p.evaluate(() => {
    const g = window.__game, s = window.__storyState;
    return {
      pos: { x: +g.playerPos.x.toFixed(1), z: +g.playerPos.z.toFixed(1) },
      money: g.money,
      goal: g.story?.goal ? { x: +g.story.goal.x.toFixed(1), z: +g.story.goal.z.toFixed(1) } : null,
      current: g.story?.current?.id ?? null,
      slotWho: s?.state?.who ?? s?.root?.activeSlot ?? null,
      chapter: s?.state?.chapter ?? null,
      missions: s?.state?.missions ? Object.keys(s.state.missions) : null,
      evidence: s?.state?.evidence ? Object.keys(s.state.evidence) : null,
    };
  });
  log('pre: ' + JSON.stringify(st1));
  // complete the intro: teleport to the goal (or the PG) and let the reach fire
  const target = st1.goal || { x: 52.05, z: 131.49 };
  await p.evaluate(([x, z]) => { const g = window.__game; g.ride && g.exitVehicle(); g.player.teleport({ x, y: 2, z }, 0); }, [target.x, target.z]);
  await sleep(6000);
  // tap through any cutscene
  for (let i = 0; i < 8; i++) {
    await p.keyboard.down('Space'); await p.waitForTimeout(350); await p.keyboard.up('Space');
    await sleep(700);
  }
  await sleep(2500);
  const st2 = await p.evaluate(() => {
    const g = window.__game, s = window.__storyState;
    return {
      pos: { x: +g.playerPos.x.toFixed(1), z: +g.playerPos.z.toFixed(1) },
      money: g.money,
      current: g.story?.current?.id ?? null,
      missions: s?.state?.missions ? Object.keys(s.state.missions) : null,
      evidence: s?.state?.evidence ? Object.keys(s.state.evidence) : null,
    };
  });
  log('post: ' + JSON.stringify(st2));
  log('errors: ' + (errs.slice(0, 4).join(' | ') || 'none'));
  await b.close();
})().catch(e => { console.error('FATAL', String(e).slice(0, 300)); process.exit(1); });
