// diag7: is the opening cinematic alive? sample __opening.st + screenshots
const { chromium } = require('playwright-core');
(async () => {
  const b = await chromium.launchPersistentContext('reference/story/.edge-profile5', { channel: 'msedge', headless: true, viewport: { width: 800, height: 450 } });
  const p = b.pages()[0] || await b.newPage();
  const logs = [];
  p.on('console', (m) => logs.push(m.text().slice(0, 160)));
  const t0 = Date.now();
  const log = (s) => console.log('[' + Math.round((Date.now() - t0) / 1000) + 's] ' + s);
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  await p.goto('http://localhost:5173/?who=arjun', { waitUntil: 'commit', timeout: 60000 });
  for (let i = 0; i < 90; i++) {
    await sleep(2000);
    await p.evaluate(() => {
      const s = window.__story;
      if (s && !s.__wrapped) { s.__wrapped = true; const orig = s.run.bind(s); s.run = async (...a) => { console.log('[probe] run enter', a[0]?.id); try { const r = await orig(...a); console.log('[probe] run DONE'); return r; } catch (e) { console.log('[probe] THREW: ' + String(e?.stack || e).slice(0, 300)); throw e; } }; }
      const g = window.__game;
      if (g && g.player) (document.querySelector('[data-a=play]') || document.querySelector('.nu-play'))?.click();
      document.querySelector('#nu-story-card')?.click();
    });
    if (await p.evaluate(() => window.__ready === true)) { log('ready @' + (i + 1) * 2 + 's'); break; }
  }
  for (let i = 0; i < 12; i++) {
    await sleep(8000);
    const st = await p.evaluate(() => {
      const o = window.__opening, g = window.__game;
      return { opSt: o ? +o.st.toFixed(1) : null, shot: o?.shot ?? null, locked: g?.locked, cur: g?.story?.current?.id ?? null, pos: g?.playerPos ? { x: +g.playerPos.x.toFixed(0), z: +g.playerPos.z.toFixed(0) } : null };
    });
    log(JSON.stringify(st));
    if (i === 2 || i === 6) await p.screenshot({ path: 'shot-arjundiag7-' + i + '.png' });
  }
  console.log('--- console ---');
  for (const l of logs.slice(-8)) console.log(l);
  await b.close();
})().catch(e => { console.error('FATAL', String(e).slice(0, 300)); process.exit(1); });
