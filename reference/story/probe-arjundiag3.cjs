// diag3: capture ALL console output through the arjun intro (play clicked, hands off)
const { chromium } = require('playwright-core');
(async () => {
  const b = await chromium.launchPersistentContext('reference/story/.edge-profile5', { channel: 'msedge', headless: true, viewport: { width: 800, height: 450 } });
  const p = b.pages()[0] || await b.newPage();
  const logs = [];
  p.on('pageerror', (e) => logs.push('PAGEERR: ' + String(e).slice(0, 250)));
  p.on('console', (m) => logs.push(m.type() + ': ' + m.text().slice(0, 190)));
  const t0 = Date.now();
  const log = (s) => console.log('[' + Math.round((Date.now() - t0) / 1000) + 's] ' + s);
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  await p.goto('http://localhost:5173/?who=arjun', { waitUntil: 'commit', timeout: 60000 });
  for (let i = 0; i < 80; i++) {
    await sleep(2500);
    await p.evaluate(() => {
      const g = window.__game;
      if (g && g.player) (document.querySelector('[data-a=play]') || document.querySelector('.nu-play'))?.click();
      document.querySelector('#nu-story-card')?.click();
    });
    if (await p.evaluate(() => window.__ready === true)) { log('ready @' + (i + 1) * 2.5 + 's'); break; }
  }
  // hands off for 150s, sampling story state
  for (let i = 0; i < 15; i++) {
    await sleep(10000);
    const st = await p.evaluate(() => {
      const g = window.__game, s = g?.story;
      return { locked: g?.locked, cur: s?.current?.id ?? null, step: s?.step ?? null, goal: s?.goal ? 'set' : null, pos: g?.playerPos ? { x: +g.playerPos.x.toFixed(0), z: +g.playerPos.z.toFixed(0) } : null };
    });
    log(JSON.stringify(st));
    if (st.step !== null && st.step > 0) break;
  }
  console.log('--- console (opening + story + errors) ---');
  for (const l of logs) { if (/opening|story|mission|PAGEERR|error|cut|choice|scoot/i.test(l)) console.log(l); }
  await b.close();
})().catch(e => { console.error('FATAL', String(e).slice(0, 300)); process.exit(1); });
