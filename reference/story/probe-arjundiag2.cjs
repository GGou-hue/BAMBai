// diag2: arjun WITH play click + card dismissal, full console capture
const { chromium } = require('playwright-core');
(async () => {
  const b = await chromium.launchPersistentContext('reference/story/.edge-profile5', { channel: 'msedge', headless: true, viewport: { width: 800, height: 450 } });
  const p = b.pages()[0] || await b.newPage();
  const errs = [];
  p.on('pageerror', (e) => errs.push('PAGEERR: ' + String(e).slice(0, 220)));
  p.on('console', (m) => { const t = m.text(); if (m.type() === 'error' || t.includes('story') || t.includes('mission') || t.includes('cut') || t.includes('choice')) errs.push(m.type() + ': ' + t.slice(0, 180)); });
  const t0 = Date.now();
  const log = (s) => console.log('[' + Math.round((Date.now() - t0) / 1000) + 's] ' + s);
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  await p.goto('http://localhost:5173/?who=arjun', { waitUntil: 'commit', timeout: 60000 });
  // click play as soon as player exists; dismiss card when it appears; NO space
  for (let i = 0; i < 80; i++) {
    await sleep(2500);
    await p.evaluate(() => {
      const g = window.__game;
      if (g && g.player) (document.querySelector('[data-a=play]') || document.querySelector('.nu-play'))?.click();
      document.querySelector('#nu-story-card')?.click();
    });
    const rdy = await p.evaluate(() => window.__ready === true);
    if (rdy) { log('ready @' + (i + 1) * 2.5 + 's'); break; }
  }
  await sleep(1000);
  await p.evaluate(() => { window.__probeToken = 1; setInterval(() => { const g = window.__game; if (g) g.paused = false; }, 400); });
  // watch the mission state for 45s
  for (let i = 0; i < 9; i++) {
    await sleep(5000);
    const st = await p.evaluate(() => {
      const g = window.__game, s = g?.story;
      return {
        locked: g?.locked, cur: s?.current?.id ?? null, step: s?.step ?? null, stepWhat: (s?.stepWhat ?? '').slice(0, 24),
        goal: s?.goal ? { x: +s.goal.x.toFixed(0), z: +s.goal.z.toFixed(0) } : null,
        pos: g?.playerPos ? { x: +g.playerPos.x.toFixed(0), z: +g.playerPos.z.toFixed(0) } : null,
      };
    });
    log(JSON.stringify(st));
  }
  console.log('--- console ---');
  for (const e of errs.slice(0, 16)) console.log(e);
  await b.close();
})().catch(e => { console.error('FATAL', String(e).slice(0, 300)); process.exit(1); });
