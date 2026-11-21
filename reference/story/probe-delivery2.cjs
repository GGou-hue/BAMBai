// Probe 42b: delivery-jobs live verification (evaluate-polling, no waitForFunction)
const { chromium } = require('playwright-core');
const URL = process.env.PROBE_URL || 'http://localhost:5173/?who=arjun';
(async () => {
  const b = await chromium.launchPersistentContext('reference/story/.edge-profile', { channel: 'msedge', headless: true, viewport: { width: 800, height: 450 } });
  const p = b.pages()[0] || await b.newPage();
  const errs = [];
  p.on('pageerror', (e) => errs.push(String(e).slice(0, 120)));
  const t0 = Date.now();
  const log = (s) => console.log('[' + Math.round((Date.now() - t0) / 1000) + 's] ' + s);

  // evaluate-based poll (rAF-independent)
  const poll = async (fn, timeoutMs, everyMs = 800) => {
    const end = Date.now() + timeoutMs;
    while (Date.now() < end) {
      try { const v = await p.evaluate(fn); if (v) return v; } catch { /* page busy */ }
      await new Promise((r) => setTimeout(r, everyMs));
    }
    return null;
  };
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

  await p.goto(URL, { waitUntil: 'commit', timeout: 60000 });
  log('committed');
  const booted = await poll(() => {
    const g = window.__game;
    if (!g || !g.player) return false;
    (document.querySelector('[data-a=play]') || document.querySelector('.nu-play'))?.click();
    return !g.locked && !g.paused && !!window.__deliveryJobs;
  }, 420000, 2000);
  log('booted: ' + !!booted);
  if (!booted) { log('boot failed'); await b.close(); process.exit(1); }
  await p.evaluate(() => { window.__probeToken = 1; setInterval(() => { const g = window.__game; if (g) { g.locked = false; g.paused = false; } }, 400); });
  // dismiss story card if present
  await p.evaluate(() => document.querySelector('#nu-story-card')?.click());
  await sleep(1200);
  await p.evaluate(() => document.querySelector('#nu-story-card')?.click());

  const resume = async () => {
    await p.evaluate(() => document.querySelector('.nu-pause button[data-a=resume]')?.click()).catch(() => {});
    await sleep(300);
  };

  // 1. board action visible at the hub
  await resume();
  await p.evaluate(() => { window.__game.player.teleport({ x: 14.3, y: 1.5, z: 247.3 }, 0); });
  await sleep(2500);
  const acts = await p.evaluate(() => window.__act.actions(window.__game.playerPos).map((a) => a.hint).filter((h) => /board/i.test(h)));
  log('board action: ' + JSON.stringify(acts));

  // 2. start run
  const money0 = await p.evaluate(() => window.__game.money);
  await p.evaluate(() => window.__deliveryJobs.startRun());
  await sleep(900);
  let st = await p.evaluate(() => { const dj = window.__deliveryJobs; return { state: dj.state, pick: dj.pick?.name, wp: !!window.__game.hud.waypoint }; });
  log('run started: ' + JSON.stringify(st));

  // 3. to pickup
  await p.evaluate(() => { const dj = window.__deliveryJobs; window.__game.player.teleport({ x: dj.pick.x, y: 1.5, z: dj.pick.z }, 0); });
  await sleep(2200);
  st = await p.evaluate(() => { const dj = window.__deliveryJobs; return { state: dj.state, drop: dj.drop?.name, timerShown: !document.querySelector('.nu-timer')?.hidden }; });
  log('after pickup: ' + JSON.stringify(st));

  // 4. to drop -> paid
  await p.evaluate(() => { const dj = window.__deliveryJobs; window.__game.player.teleport({ x: dj.drop.x, y: 1.5, z: dj.drop.z }, 0); });
  await sleep(2200);
  const money1 = await p.evaluate(() => window.__game.money);
  st = await p.evaluate(() => { const dj = window.__deliveryJobs; return { state: dj.state, streak: dj.streak, stats: dj.stats }; });
  log('after drop: ' + JSON.stringify(st) + ' money ' + money0 + '->' + money1 + ' (paid ' + (money1 - money0) + ')');

  // 5. run 2 + forced timeout fail
  await p.evaluate(() => window.__deliveryJobs.startRun());
  await sleep(700);
  await p.evaluate(() => { const dj = window.__deliveryJobs; dj.deadline = performance.now() + 250; window.__game.player.teleport({ x: dj.pick.x + 2, y: 1.5, z: dj.pick.z + 2 }, 0); });
  await sleep(2600);
  st = await p.evaluate(() => { const dj = window.__deliveryJobs; return { state: dj.state, streak: dj.streak, stats: dj.stats }; });
  log('after fail: ' + JSON.stringify(st));
  log('page errors: ' + (errs.slice(0, 4).join(' | ') || 'none'));
  await b.close();
})().catch(e => { console.error('FATAL', String(e).slice(0, 300)); process.exit(1); });
