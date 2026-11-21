// Probe 42: delivery-jobs live verification
const { chromium } = require('playwright-core');
const URL = process.env.PROBE_URL || 'http://localhost:5173/?who=arjun';
(async () => {
  console.log('probe start');
  const b = await chromium.launchPersistentContext('reference/story/.edge-profile', { channel: 'msedge', headless: true, viewport: { width: 800, height: 450 } });
  console.log('launched');
  const p = b.pages()[0] || await b.newPage();
  console.log('page ready');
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
  await p.waitForTimeout(800);
  await p.evaluate(() => {
    window.__probeToken = 1;
    setInterval(() => { const g = window.__game; if (g) { g.locked = false; g.paused = false; } }, 400);
  });
  await p.waitForFunction("!!document.querySelector('#nu-story-card')", null, { timeout: 60000 }).catch(() => {});
  await p.keyboard.press('Escape');
  await p.waitForFunction("!document.querySelector('#nu-story-card')", null, { timeout: 15000 }).catch(() => {});
  await p.waitForFunction('!!window.__deliveryJobs', null, { timeout: 30000 }).catch(() => {});
  log('booted, deliveryJobs wired: ' + !!(await p.evaluate(() => window.__deliveryJobs)));

  const resume = async () => {
    const has = await p.evaluate(() => !!document.querySelector('.nu-pause')).catch(() => false);
    if (has) await p.evaluate(() => document.querySelector('.nu-pause button[data-a=resume]')?.click());
    await p.waitForTimeout(300);
  };

  // 1. walk to the board and check the action appears
  await resume();
  await p.evaluate(() => { window.__game.player.teleport({ x: 14.3, y: 1.5, z: 247.3 }, 0); });
  await p.waitForTimeout(2500);
  const acts = await p.evaluate(() => window.__act.actions(window.__game.playerPos).map((a) => a.hint).filter((h) => /deliver|board/i.test(h)));
  log('board actions: ' + JSON.stringify(acts));

  // 2. start a run
  const money0 = await p.evaluate(() => window.__game.money);
  await p.evaluate(() => { const dj = window.__deliveryJobs; dj.startRun(); });
  await p.waitForTimeout(800);
  let st = await p.evaluate(() => { const dj = window.__deliveryJobs, g = window.__game; return { state: dj.state, pick: dj.pick?.name, wp: !!g.hud.waypoint, obj: document.querySelector('.nu-obj p')?.textContent?.slice(0, 60) }; });
  log('run started: ' + JSON.stringify(st));

  // 3. teleport to pickup
  await p.evaluate(() => { const dj = window.__deliveryJobs; window.__game.player.teleport({ x: dj.pick.x, y: 1.5, z: dj.pick.z }, 0); });
  await p.waitForTimeout(2000);
  st = await p.evaluate(() => { const dj = window.__deliveryJobs, g = window.__game; return { state: dj.state, drop: dj.drop?.name, timer: !document.querySelector('.nu-timer')?.hidden, toast: document.querySelector('.nu-toast')?.textContent?.slice(0, 50) }; });
  log('after pickup: ' + JSON.stringify(st));

  // 4. teleport to drop
  await p.evaluate(() => { const dj = window.__deliveryJobs; window.__game.player.teleport({ x: dj.drop.x, y: 1.5, z: dj.drop.z }, 0); });
  await p.waitForTimeout(2000);
  const money1 = await p.evaluate(() => window.__game.money);
  st = await p.evaluate(() => { const dj = window.__deliveryJobs; return { state: dj.state, streak: dj.streak, stats: dj.stats, toast: document.querySelector('.nu-toast')?.textContent?.slice(0, 60), rating: !document.querySelector('.nu-rating')?.hidden }; });
  log('after drop: ' + JSON.stringify(st) + ' money ' + money0 + '->' + money1);

  // 5. second run to confirm repeatability, then a timeout fail path
  await p.evaluate(() => { window.__deliveryJobs.startRun(); });
  await p.waitForTimeout(600);
  st = await p.evaluate(() => { const dj = window.__deliveryJobs; return { state: dj.state, pick: dj.pick?.name }; });
  log('run 2 started: ' + JSON.stringify(st));
  // force fail: shrink deadline
  await p.evaluate(() => { window.__deliveryJobs.deadline = performance.now() + 300; });
  await p.evaluate(() => { const dj = window.__deliveryJobs; window.__game.player.teleport({ x: dj.pick.x + 2, y: 1.5, z: dj.pick.z + 2 }, 0); });
  await p.waitForTimeout(2500);
  st = await p.evaluate(() => { const dj = window.__deliveryJobs, g = window.__game; return { state: dj.state, streak: dj.streak, stats: dj.stats, toast: document.querySelector('.nu-toast')?.textContent?.slice(0, 60) }; });
  log('after fail: ' + JSON.stringify(st));
  log('errors: ' + (errs.slice(0, 4).join(' | ') || 'none'));
  await b.close();
})().catch(e => { console.error('FATAL', e); process.exit(1); });
