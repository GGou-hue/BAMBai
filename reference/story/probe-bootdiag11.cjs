// boot diagnostic WITH play-click + story-card dismissal, verbose logging
const { chromium } = require('playwright-core');
const URL = process.env.PROBE_URL || 'http://localhost:5173/?who=arjun';
(async () => {
  const b = await chromium.launchPersistentContext('reference/story/.edge-profile5', { channel: 'msedge', headless: true, viewport: { width: 800, height: 450 } });
  const p = b.pages()[0] || await b.newPage();
  const logs = [];
  p.on('pageerror', (e) => logs.push('PAGEERR: ' + String(e).slice(0, 200)));
  p.on('console', (m) => { const t = m.text(); if (t.includes('[boot]') || t.includes('failed') || m.type() === 'error') logs.push(m.type() + ': ' + t.slice(0, 160)); });
  await p.goto(URL, { waitUntil: 'commit', timeout: 60000 });
  const t0 = Date.now();
  for (let i = 0; i < 100; i++) {
    await new Promise((r) => setTimeout(r, 5000));
    const st = await p.evaluate(() => {
      const g = window.__game;
      if (g && g.player) {
        (document.querySelector('[data-a=play]') || document.querySelector('.nu-play'))?.click();
        document.querySelector('#nu-story-card')?.click();
      }
      return {
        ready: window.__ready === true,
        player: !!g?.player,
        locked: g?.locked, paused: g?.paused,
        title: !!document.querySelector('.nu-title, [data-a=play], .nu-play'),
        card: !!document.querySelector('#nu-story-card'),
        af: !!window.__autoFares,
        txt: document.body.innerText.replace(/\s+/g, ' ').slice(0, 60),
      };
    });
    if (i % 4 === 0 || st.ready) console.log('t+' + Math.round((Date.now() - t0) / 1000) + 's ' + JSON.stringify(st));
    if (st.ready && st.af) { console.log('READY with autoFares'); break; }
    if (st.ready && i > 90) { console.log('ready but no af'); break; }
  }
  console.log('--- console tail ---');
  for (const l of logs.slice(-10)) console.log(l);
  await b.close();
})().catch(e => { console.error('FATAL', String(e).slice(0, 300)); process.exit(1); });
