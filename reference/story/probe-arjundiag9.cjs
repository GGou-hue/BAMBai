// diag9: deep instrumentation — wrap reach/missionStart/vehicle to find the stall point
const { chromium } = require('playwright-core');
(async () => {
  const b = await chromium.launchPersistentContext('reference/story/.edge-profile5', { channel: 'msedge', headless: true, viewport: { width: 800, height: 450 } });
  const p = b.pages()[0] || await b.newPage();
  const logs = [];
  p.on('console', (m) => logs.push(m.text().slice(0, 220)));
  p.on('pageerror', (e) => logs.push('PAGEERR: ' + String(e).slice(0, 300)));
  const t0 = Date.now();
  const log = (s) => console.log('[' + Math.round((Date.now() - t0) / 1000) + 's] ' + s);
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  await p.goto('http://localhost:5173/?who=arjun', { waitUntil: 'commit', timeout: 60000 });
  for (let i = 0; i < 90; i++) {
    await sleep(2000);
    await p.evaluate(() => {
      const s = window.__story;
      if (s && !s.__wrapped) {
        s.__wrapped = true;
        const orig = s.run.bind(s);
        s.run = async (...a) => {
          console.log('[probe] run enter', a[0]?.id);
          const g = s.g;
          const pr = g.story.reach.bind(g.story);
          g.story.reach = function (e, t, n) { console.log('[probe] reach: ' + String(t).replace(/<[^>]+>/g, '').slice(0, 50)); return pr(e, t, n); };
          const ms = g.hud.missionStart.bind(g.hud);
          g.hud.missionStart = function (...a2) { console.log('[probe] missionStart ' + a2[0]); return ms(...a2); };
          const veh = g.vehicle ? g.vehicle.bind(g) : null;
          if (veh) g.vehicle = function (...a2) { console.log('[probe] vehicle ' + a2[0]); const v = veh(...a2); console.log('[probe] vehicle ok'); return v; };
          try {
            const r = await orig(...a);
            console.log('[probe] run DONE');
            return r;
          } catch (e) {
            console.log('[probe] THREW: ' + String(e?.stack || e).slice(0, 400));
            throw e;
          }
        };
      }
      const g = window.__game;
      if (g && g.player) (document.querySelector('[data-a=play]') || document.querySelector('.nu-play'))?.click();
      document.querySelector('#nu-story-card')?.click();
    });
    if (await p.evaluate(() => window.__ready === true)) { log('ready @' + (i + 1) * 2 + 's'); break; }
  }
  await sleep(45000);
  const st = await p.evaluate(() => ({ cur: window.__game?.story?.current?.id ?? null, step: window.__game?.story?.step ?? null, opened: window.__game?.story?.save?.opened ?? null }));
  log(JSON.stringify(st));
  console.log('--- probe lines ---');
  for (const l of logs) { if (/probe|opening/i.test(l)) console.log(l); }
  await b.close();
})().catch(e => { console.error('FATAL', String(e).slice(0, 300)); process.exit(1); });
