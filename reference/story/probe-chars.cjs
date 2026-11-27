// Probe 58: per-character boot + intro mission verification (WHO env: aarav|arjun|naina|meera)
const { chromium } = require('playwright-core');
const WHO = process.env.WHO || 'arjun';
const URL = `http://localhost:5173/?who=${WHO}`;
const EXPECT = {
  aarav: { spawn: [232.8, -442.9], money: 500, vehicle: 'police', card: 'Aarav' },
  arjun: { spawn: [52.1, 131.5], money: 0, vehicle: 'scooter', card: 'Arjun' },
  naina: { spawn: [14.3, 247.3], money: 400, vehicle: 'scooter', card: 'Naina' },
  meera: { spawn: [637.8, -949.6], money: 450, vehicle: 'minitruck', card: 'Meera' }
};
(async () => {
  const b = await chromium.launchPersistentContext('reference/story/.edge-profile5', { channel: 'msedge', headless: true, viewport: { width: 800, height: 450 } });
  const p = b.pages()[0] || await b.newPage();
  const errs = [];
  p.on('pageerror', (e) => errs.push(String(e).slice(0, 140)));
  p.on('console', (m) => { if (m.type() === 'error') errs.push('console:' + m.text().slice(0, 140)); });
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
  // capture the story card text when it appears (before dismissing)
  let cardText = null;
  const cardPoll = (async () => {
    for (let i = 0; i < 200; i++) {
      try {
        const t = await p.evaluate(() => {
          const c = document.querySelector('#nu-story-card');
          return c ? c.innerText.replace(/\s+/g, ' ').slice(0, 220) : null;
        });
        if (t) { cardText = t; return; }
      } catch { }
      await new Promise((r) => setTimeout(r, 1500));
    }
  })();
  const booted = await poll(() => {
    const g = window.__game;
    if (!g || !g.player) return false;
    (document.querySelector('[data-a=play]') || document.querySelector('.nu-play'))?.click();
    return window.__ready === true;
  }, 600000);
  log('booted: ' + !!booted);
  if (!booted) { log('FATAL boot'); log('errs: ' + errs.slice(0, 5).join(' | ')); await b.close(); process.exit(1); }
  await p.evaluate(() => { window.__probeToken = 1; setInterval(() => { const g = window.__game; if (g) { g.locked = false; g.paused = false; } }, 400); });
  await cardPoll;
  log('story card: ' + JSON.stringify(cardText));

  // let the intro mission/cutscene run: hold Space to skip, wait for settle
  for (let i = 0; i < 14; i++) {
    await p.keyboard.down('Space'); await p.waitForTimeout(400); await p.keyboard.up('Space');
    await p.evaluate(() => document.querySelector('#nu-story-card')?.click());
    await sleep(1000);
  }
  await sleep(2500);
  const st = await p.evaluate(() => {
    const g = window.__game, s = window.__storyState;
    return {
      pos: { x: +g.playerPos.x.toFixed(1), z: +g.playerPos.z.toFixed(1) },
      money: g.money ?? null,
      locked: g.locked, paused: g.paused,
      objective: g.hud?.objectiveEl?.innerText?.slice(0, 80) ?? null,
      evidence: s?.evidence ? [...s.evidence].slice(0, 4) : (s?.save?.evidence ? Object.keys(s.save.evidence).slice(0, 4) : null),
      missions: s?.save?.missions ? Object.keys(s.save.missions).slice(0, 6) : null,
      who: window.__who,
    };
  });
  log('state: ' + JSON.stringify(st));
  const e = EXPECT[WHO];
  const dSpawn = Math.hypot(st.pos.x - e.spawn[0], st.pos.z - e.spawn[1]);
  log('spawn delta: ' + Math.round(dSpawn) + ' m (expected ' + e.spawn + ')');
  log('money: ' + st.money + ' (expected >= ' + e.money + ')');
  log('card mentions ' + e.card + ': ' + (cardText ? cardText.includes(e.card) : 'no-card'));
  log('evidence: ' + JSON.stringify(st.evidence) + ' missions: ' + JSON.stringify(st.missions));
  log('errors: ' + (errs.slice(0, 4).join(' | ') || 'none'));
  // screenshot the spawn area
  await p.evaluate(() => { const g = window.__game; g.locked = false; });
  await sleep(800);
  await p.screenshot({ path: `shot-char-${WHO}.png` });
  await b.close();
})().catch(e => { console.error('FATAL', String(e).slice(0, 300)); process.exit(1); });
