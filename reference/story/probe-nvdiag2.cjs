// diag2: full console capture + handle inventory
const { chromium } = require('playwright-core');
const URL = process.env.PROBE_URL || 'http://localhost:5173/?who=aarav';
(async () => {
  const b = await chromium.launchPersistentContext('reference/story/.edge-profile5', { channel: 'msedge', headless: true, viewport: { width: 800, height: 450 } });
  const p = b.pages()[0] || await b.newPage();
  const logs = [];
  p.on('console', (m) => logs.push(m.type() + '|' + m.text().slice(0, 250)));
  p.on('pageerror', (e) => logs.push('PAGEERR|' + String(e).slice(0, 400)));
  const t0 = Date.now();
  const log = (s) => console.log('[' + Math.round((Date.now() - t0) / 1000) + 's] ' + s);
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  await p.goto(URL, { waitUntil: 'commit', timeout: 60000 });
  for (let i = 0; i < 150; i++) {
    await sleep(2000);
    await p.evaluate(() => {
      const g = window.__game;
      if (g && g.player) (document.querySelector('[data-a=play]') || document.querySelector('.nu-play'))?.click();
      document.querySelector('#nu-story-card')?.click();
    });
    if (await p.evaluate(() => window.__ready === true)) { log('ready'); break; }
  }
  await sleep(3000);
  const res = await p.evaluate(() => {
    const h = (k) => !!window[k];
    return {
      game: h('__game'), ready: window.__ready, who: window.__who,
      sig: h('__signatureMechanics'), wheels: !!window.__game?.wheels,
      city: !!window.__game?.citySystems, life: !!window.__game?.cityLife,
      sea: !!window.__game?.seaTraffic, del: !!window.__game?.deliveryJobs,
      trains: h('__trainsLite'), af: h('__autoFares'), dr: h('__dabbaRuns'),
      cg: h('__coastGuard'), nv: h('__newsVan'), ow: h('__openWorld'), cheats: h('__cheats'),
      story: h('__storyState'),
    };
  });
  log(JSON.stringify(res));
  console.log('--- logs (last 25) ---');
  for (const l of logs.slice(-25)) console.log(l);
  await b.close();
})().catch(e => { console.error('FATAL', String(e).slice(0, 300)); process.exit(1); });
