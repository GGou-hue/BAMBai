// deep boot diagnostic: where does boot hang? fresh profile + full console
const { chromium } = require('playwright-core');
const URL = process.env.PROBE_URL || 'http://localhost:5173/?who=arjun';
(async () => {
  const b = await chromium.launchPersistentContext('reference/story/.edge-profile5', { channel: 'msedge', headless: true, viewport: { width: 800, height: 450 } });
  const p = b.pages()[0] || await b.newPage();
  const logs = [];
  p.on('pageerror', (e) => logs.push('PAGEERR: ' + String(e).slice(0, 200)));
  p.on('console', (m) => logs.push(m.type() + ': ' + m.text().slice(0, 180)));
  await p.goto(URL, { waitUntil: 'commit', timeout: 60000 });
  for (let i = 0; i < 12; i++) {
    await new Promise((r) => setTimeout(r, 10000));
    const st = await p.evaluate(() => ({
      ready: window.__ready === true,
      player: !!window.__game?.player,
      af: !!window.__autoFares,
      txt: document.body.innerText.replace(/\s+/g, ' ').slice(0, 100),
    }));
    console.log('t+' + (i + 1) * 10 + 's ' + JSON.stringify(st));
    if (st.ready) break;
  }
  console.log('--- console tail ---');
  for (const l of logs.slice(-12)) console.log(l);
  await b.close();
})().catch(e => { console.error('FATAL', String(e).slice(0, 300)); process.exit(1); });
