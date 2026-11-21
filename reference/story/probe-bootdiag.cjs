// Boot diagnostic: evaluate-polling through the full boot, capturing console
const { chromium } = require('playwright-core');
(async () => {
  const b = await chromium.launchPersistentContext('reference/story/.edge-profile', { channel: 'msedge', headless: true, viewport: { width: 800, height: 450 } });
  const p = b.pages()[0] || await b.newPage();
  const logs = [];
  p.on('console', (m) => { const t = m.text(); if (!/404|favicon/i.test(t)) logs.push(t.slice(0, 130)); });
  p.on('pageerror', (e) => logs.push('PAGEERROR: ' + String(e).slice(0, 130)));
  await p.goto(process.env.PROBE_URL || 'http://localhost:5173/?who=arjun', { waitUntil: 'commit', timeout: 60000 });
  console.log('committed');
  const t0 = Date.now();
  let clicked = false;
  for (let i = 0; i < 30; i++) {
    await new Promise((r) => setTimeout(r, 15000));
    const st = await p.evaluate(() => {
      const load = document.querySelector('.nu-screen.nu-loading');
      return {
        game: typeof window.__game,
        load: !!load,
        loadText: load ? (load.textContent || '').replace(/\s+/g, ' ').slice(0, 70) : null,
        playBtn: !!(document.querySelector('[data-a=play]') || document.querySelector('.nu-play')),
        player: !!window.__game?.player,
        dj: !!window.__deliveryJobs
      };
    }).catch((e) => ({ evalerr: String(e).slice(0, 90) }));
    console.log(Math.round((Date.now() - t0) / 1000) + 's', JSON.stringify(st));
    if (st.evalerr) break;
    if (st.game === 'object' && !st.load && !clicked && st.playBtn) {
      clicked = true;
      await p.evaluate(() => { (document.querySelector('[data-a=play]') || document.querySelector('.nu-play'))?.click(); }).catch((e) => console.log('click err', String(e).slice(0, 80)));
      console.log('clicked play');
    }
    if (st.player && st.dj) { console.log('FULLY BOOTED with deliveryJobs'); break; }
  }
  console.log('--- console log tail:');
  for (const l of logs.slice(-12)) console.log('  ', l);
  await b.close();
})().catch((e) => { console.error('FATAL', String(e).slice(0, 200)); process.exit(1); });
