// Probe 22: ambient koli peds on the west shore road + deck fishers
const { chromium } = require('playwright-core');
const URL = process.env.PROBE_URL || 'http://localhost:5173/?who=arjun';
(async () => {
  const b = await chromium.launchPersistentContext('reference/story/.edge-profile', { channel: 'msedge', headless: true, viewport: { width: 1280, height: 720 } });
  const p = b.pages()[0] || await b.newPage();
  const errs = [];
  p.on('pageerror', (e) => errs.push(String(e).slice(0, 120)));
  const t0 = Date.now();
  const log = (s) => console.log('[' + Math.round((Date.now() - t0) / 1000) + 's] ' + s);
  await p.goto(URL, { waitUntil: 'commit', timeout: 60000 });
  await p.waitForFunction('window.__game !== undefined', null, { timeout: 600000 });
  await p.waitForFunction(`!document.querySelector('.nu-screen.nu-loading')`, null, { timeout: 600000 }).catch(() => {});
  await p.waitForTimeout(2000);
  await p.evaluate(() => { (document.querySelector('[data-a=play]') || document.querySelector('.nu-play'))?.click(); });
  await p.waitForFunction('!!window.__game?.player', null, { timeout: 120000 }).catch(() => {});
  await p.waitForFunction('!window.__game.locked && !window.__game.paused', null, { timeout: 180000 }).catch(() => {});
  await p.waitForTimeout(1000);
  await p.evaluate(() => setInterval(() => { const g = window.__game; if (g) { g.locked = false; g.paused = false; } }, 400));
  await p.evaluate(() => { try { window.__game.weather.hour = 8.5; } catch (e) {} });

  // hop west to the shore road, then stroll along it
  await p.evaluate(async () => {
    const g = window.__game;
    const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
    for (let x = 0; x >= -1880; x -= 400) { g.player.teleport({ x: Math.max(x, -1880), y: 1.5, z: g.playerPos.z }, 0); await sleep(1200); }
    for (let z = g.playerPos.z; z >= -2500; z -= 150) { g.player.teleport({ x: -1880, y: 1.5, z }, 0); await sleep(2000); }
  });
  await p.waitForTimeout(10000);
  const census = await p.evaluate(() => {
    const g = window.__game;
    const fishers = [], koliAmb = [];
    for (const n of g.npcs) {
      const m = String(n.charSpec?.model || n.model || '');
      if (/koli/i.test(m)) {
        const rec = { m, x: +n.position.x.toFixed(0), z: +n.position.z.toFixed(0), mode: n.mode, rod: !!n.koliRod, amb: !!n.ambient };
        (n.ambient ? koliAmb : fishers).push(rec);
      }
    }
    return { fishers, koliAmb, total: g.npcs.size };
  });
  log('census: ' + JSON.stringify(census));
  log('errors: ' + (errs.slice(0, 5).join(' | ') || 'none'));
  await b.close();
})().catch(e => { console.error('FATAL', e); process.exit(1); });
