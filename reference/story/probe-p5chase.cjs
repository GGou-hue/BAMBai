// Probe 40: Phase 5 live chase-loop audit — heat -> pursuit -> roadblock -> busted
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
  await p.waitForTimeout(800);
  await p.evaluate(() => {
    window.__probeToken = 1;
    setInterval(() => { const g = window.__game; if (g) { g.locked = false; g.paused = false; } }, 400);
  });
  await p.waitForFunction("!!document.querySelector('#nu-story-card')", null, { timeout: 60000 }).catch(() => {});
  await p.keyboard.press('Escape');
  await p.waitForFunction("!document.querySelector('#nu-story-card')", null, { timeout: 15000 }).catch(() => {});
  log('booted');
  const resume = async () => {
    const has = await p.evaluate(() => !!document.querySelector('.nu-pause')).catch(() => false);
    if (has) await p.evaluate(() => document.querySelector('.nu-pause button[data-a=resume]')?.click());
    await p.waitForTimeout(300);
  };

  const pol = await p.evaluate(() => { const g = window.__game, P = g.police; return { has: !!P, level: P.level, heat: P.heat, units: P.units?.length, cap: P.cap, keys: Object.keys(P).slice(0, 24) }; });
  log('police: ' + JSON.stringify(pol));

  // 1. provoke heat
  await p.evaluate(() => { window.__game.police.addHeat(1, 'assaulting police'); });
  await p.waitForTimeout(3000);
  let st = await p.evaluate(() => { const P = window.__game.police; return { level: P.level, heat: +P.heat.toFixed(2), units: P.units?.length, why: P.why }; });
  log('after +1 heat: ' + JSON.stringify(st));
  await p.evaluate(() => { window.__game.police.addHeat(2, 'ramming police'); });
  await p.waitForTimeout(6000);
  st = await p.evaluate(() => { const P = window.__game.police; return { level: P.level, heat: +P.heat.toFixed(2), units: P.units?.length, kinds: P.units?.map((u) => u.kind).slice(0, 8) }; });
  log('after +2 more: ' + JSON.stringify(st));

  // 2. drive fast to trigger roadblock logic (level>=3)
  await p.evaluate(() => { window.__game.police.addHeat(3, 'rash driving'); });
  await p.waitForTimeout(4000);
  st = await p.evaluate(() => { const P = window.__game.police; return { level: P.level, units: P.units?.length, blocks: P.blocks?.length, blockT: P.blockT }; });
  log('level3 state: ' + JSON.stringify(st));
  await resume();
  await p.screenshot({ path: 'reference/story/shot-p5-pursuit.png' });
  log('pursuit screenshot taken');

  // 3. let them catch us — stand still, wait for busted
  await p.evaluate(() => { const g = window.__game; g.ride?.exit?.(); });
  await p.waitForTimeout(12000);
  st = await p.evaluate(() => { const g = window.__game, P = g.police; return { level: P.level, caught: P.caught, boxed: P.boxed, bustedScreen: !!document.querySelector('.nu-busted,.nu-wasted,[class*=busted]'), money: g.money, pos: g.playerPos.x.toFixed(0) + ',' + g.playerPos.z.toFixed(0) }; }).catch((e) => ({ err: String(e).slice(0, 80) }));
  log('after 12s standing: ' + JSON.stringify(st));
  await resume();
  await p.screenshot({ path: 'reference/story/shot-p5-busted.png' });
  log('errors: ' + (errs.slice(0, 4).join(' | ') || 'none'));
  await b.close();
})().catch(e => { console.error('FATAL', e); process.exit(1); });
