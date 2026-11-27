// diag: arjun mission run state right after boot, no interaction at all
const { chromium } = require('playwright-core');
(async () => {
  const b = await chromium.launchPersistentContext('reference/story/.edge-profile5', { channel: 'msedge', headless: true, viewport: { width: 800, height: 450 } });
  const p = b.pages()[0] || await b.newPage();
  const errs = [];
  p.on('pageerror', (e) => errs.push(String(e).slice(0, 200)));
  p.on('console', (m) => { const t = m.text(); if (t.includes('story') || t.includes('mission') || m.type() === 'error') errs.push(t.slice(0, 160)); });
  const t0 = Date.now();
  const log = (s) => console.log('[' + Math.round((Date.now() - t0) / 1000) + 's] ' + s);
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  await p.goto('http://localhost:5173/?who=arjun', { waitUntil: 'commit', timeout: 60000 });
  // wait for ready with NO clicks at all
  for (let i = 0; i < 60; i++) {
    await sleep(5000);
    const rdy = await p.evaluate(() => window.__ready === true);
    if (rdy) { log('ready @' + (i + 1) * 5 + 's'); break; }
  }
  // now just watch for 60s: story run state
  for (let i = 0; i < 12; i++) {
    await sleep(5000);
    const st = await p.evaluate(() => {
      const g = window.__game, s = g?.story;
      return {
        locked: g?.locked, cur: s?.current?.id ?? null, step: s?.step ?? null, stepWhat: s?.stepWhat ?? null,
        goal: s?.goal ? { x: +s.goal.x.toFixed(0), z: +s.goal.z.toFixed(0) } : null,
        pos: g?.playerPos ? { x: +g.playerPos.x.toFixed(0), z: +g.playerPos.z.toFixed(0) } : null,
        money: g?.money, ride: !!(g?.ride),
        markers: (g?.markers ?? []).length,
        card: !!document.querySelector('#nu-story-card'),
      };
    });
    log(JSON.stringify(st));
  }
  console.log('--- errors/console ---');
  for (const e of errs.slice(0, 10)) console.log(e);
  await b.close();
})().catch(e => { console.error('FATAL', String(e).slice(0, 300)); process.exit(1); });
