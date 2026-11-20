// Final verification: boot+selector, typed cheat, flying descent, waterways float, skyfall parachute, traffic, west wings
const { chromium } = require('playwright-core');
const URL = process.env.PROBE_URL || 'http://localhost:5173/';
const PROFILE = 'reference/story/.edge-profile';
(async () => {
  const b = await chromium.launchPersistentContext(PROFILE, { channel: 'msedge', headless: true, viewport: { width: 1280, height: 720 } });
  const p = b.pages()[0] || await b.newPage();
  const errs = [];
  p.on('pageerror', (e) => errs.push('pageerror: ' + String(e).slice(0, 200)));
  const t0 = Date.now();
  const log = (s) => console.log('[' + Math.round((Date.now() - t0) / 1000) + 's] ' + s);
  await p.goto(URL, { waitUntil: 'commit', timeout: 60000 });
  await p.waitForFunction('window.__game !== undefined', null, { timeout: 600000 });
  await p.waitForFunction(`!document.querySelector('.nu-screen.nu-loading')`, null, { timeout: 600000 }).catch(() => log('loading still up'));
  await p.waitForTimeout(2500);
  // character selector should appear
  const sel = await p.waitForSelector('.nu-charselect-modal', { timeout: 30000 }).then(() => true).catch(() => false);
  log('selector visible: ' + sel);
  if (sel) {
    const cards = await p.evaluate(() => [...document.querySelectorAll('.nu-cs-card')].map((c) => c.dataset.char));
    log('cards: ' + cards.join(','));
    await p.click('.nu-cs-card[data-char=meera]').catch(() => {});
    await p.click('[data-action=confirm]').catch(() => {});
  }
  await p.evaluate(() => { (document.querySelector('[data-a=play]') || document.querySelector('.nu-play'))?.click(); });
  await p.waitForFunction('!!window.__game?.player', null, { timeout: 120000 }).catch(() => log('NO PLAYER'));
  await p.waitForFunction('!!window.__cheats', null, { timeout: 60000 }).then(() => log('cheat layer wired')).catch(() => log('CHEAT LAYER NOT WIRED'));
  await p.waitForFunction('!window.__game.locked && !window.__game.paused', null, { timeout: 180000 }).then(() => log('natural unlock')).catch(() => log('no natural unlock'));
  await p.waitForTimeout(1500);
  await p.evaluate(() => setInterval(() => { const g = window.__game; if (g) { g.locked = false; g.paused = false; } }, 400));

  const who = await p.evaluate(() => ({ who: window.__who, spawn: window.__game.PLACES ? null : null, pos: (() => { const q = window.__game.playerPos; return [+q.x.toFixed(0), +q.z.toFixed(0)]; })() }));
  log('who/spawn: ' + JSON.stringify(who));

  // typed cheat
  await p.keyboard.type('PAISAPAISA', { delay: 80 });
  await p.waitForTimeout(800);
  log('money after PAISAPAISA: ' + await p.evaluate(() => window.__game.money));

  // traffic count
  const tr = await p.evaluate(() => ({ cars: window.__game.traffic.cars.length, day: window.__game.traffic.day }));
  log('traffic: ' + JSON.stringify(tr));

  // west wings
  const w = await p.evaluate(() => { const a = window.__cityWings || []; let west = 0; for (const g of a) if (g[0] < -1300) west++; return { total: a.length, west }; });
  log('wings: ' + JSON.stringify(w));

  // flying descent
  await p.evaluate(() => {
    const g = window.__game;
    window.__cheats.run('COMEFLYWITHME');
    const v = g.spawnVehicle('sedan', g.playerPos, g.playerHeading, 7);
    g.enterVehicle(v);
    g.input = g.input || {}; g.input.throttle = 1; g.input.handbrake = 1;
  });
  await p.waitForTimeout(4000);
  await p.evaluate(() => { const g = window.__game; g.input.throttle = 0; g.input.handbrake = 0; });
  const ys = [];
  for (let i = 0; i < 7; i++) { await p.waitForTimeout(1500); ys.push(await p.evaluate(() => +(window.__game.ride || window.__game.player.vehicle)?.position.y.toFixed(1))); }
  log('fly descent: ' + ys.join(' -> '));
  await p.evaluate(() => { const g = window.__game; try { g.exitVehicle?.(); } catch {} window.__cheats.run('COMEFLYWITHME'); });

  // waterways float
  await p.evaluate(() => {
    const g = window.__game;
    window.__cheats.run('WATERWAYS');
    g.player.teleport({ x: -2100, y: 1, z: -800 }, Math.PI, true);
  });
  await p.waitForTimeout(1200);
  await p.evaluate(() => {
    const g = window.__game;
    const v = g.spawnVehicle('sedan', { x: -2100, y: 0, z: -800 }, Math.PI, 7);
    g.enterVehicle(v);
  });
  await p.keyboard.down('KeyW');
  await p.waitForTimeout(6000);
  const sea = await p.evaluate(() => {
    const g = window.__game, v = g.ride || g.player.vehicle;
    return v ? { x: +v.position.x.toFixed(0), z: +v.position.z.toFixed(0), y: +v.position.y.toFixed(2), d: +v.depth.toFixed(2) } : null;
  });
  await p.keyboard.up('KeyW');
  log('sea cruise: ' + JSON.stringify(sea));

  // skyfall
  await p.evaluate(() => { const g = window.__game; try { g.exitVehicle?.(); } catch {} });
  await p.waitForTimeout(800);
  await p.evaluate(() => { window.__cheats.run('SKYFALL'); });
  const fall = [];
  for (let i = 0; i < 8; i++) { await p.waitForTimeout(1200); fall.push(await p.evaluate(() => { const pl = window.__game.player; return +pl.body.translation().y.toFixed(0) + '/' + pl.vel.y.toFixed(1); })); }
  log('skyfall y/vy: ' + fall.join(' '));
  log('hp after: ' + await p.evaluate(() => +window.__game.health.toFixed(2)));
  log('errors: ' + (errs.length ? errs.slice(0, 6).join(' | ') : 'none'));
  await b.close();
})().catch((e) => { console.error('FATAL', e.message); process.exit(1); });
