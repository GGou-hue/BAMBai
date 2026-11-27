// diag: who decides the spawn? log __who + localStorage at each stage
const { chromium } = require('playwright-core');
const WHO = process.env.WHO || 'naina';
(async () => {
  const b = await chromium.launchPersistentContext('reference/story/.edge-profile5', { channel: 'msedge', headless: true, viewport: { width: 800, height: 450 } });
  const p = b.pages()[0] || await b.newPage();
  const logs = [];
  p.on('console', (m) => { const t = m.text(); if (t.includes('[') && t.length < 160) logs.push(t.slice(0, 150)); });
  // inject an early recorder via addInitScript: log __who writes
  await p.goto(`http://localhost:5173/?who=${WHO}`, { waitUntil: 'commit', timeout: 60000 });
  for (let i = 0; i < 40; i++) {
    await new Promise((r) => setTimeout(r, 5000));
    const st = await p.evaluate(() => ({
      t: Date.now() % 100000,
      urlWho: new URLSearchParams(location.search).get('who'),
      winWho: window.__who ?? null,
      lsWho: localStorage.getItem('bambai.activeWho'),
      ready: window.__ready === true,
      pos: window.__game?.playerPos ? { x: +window.__game.playerPos.x.toFixed(0), z: +window.__game.playerPos.z.toFixed(0) } : null,
      money: window.__game?.money ?? null,
    }));
    console.log('t+' + (i + 1) * 5 + 's ' + JSON.stringify(st));
    if (st.ready && st.pos) break;
  }
  console.log('--- console tail ---');
  for (const l of logs.slice(-14)) console.log(l);
  await b.close();
})().catch(e => { console.error('FATAL', String(e).slice(0, 300)); process.exit(1); });
