// Probe 24: buy at Mumbai-ized shops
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
  await p.waitForFunction('window.__act !== undefined', null, { timeout: 60000 }).catch(() => {});

  // shop catalog
  const shops = await p.evaluate(() => window.__act.shops.map((s) => ({ id: s.id, name: s.name, kind: s.kind, x: +s.x.toFixed(0), z: +s.z.toFixed(0), menu: s.menu })));
  log('shops: ' + JSON.stringify(shops));

  // go to the tea stall and check the hint
  const chai = shops.find((s) => s.id === 'chai');
  if (chai) {
    await p.evaluate((c) => { const g = window.__game; g.player.teleport({ x: c.x, y: 1.5, z: c.z }, 0); }, chai);
    await p.waitForTimeout(2500);
    const near = await p.evaluate(() => { const a = window.__act; const n = a.nearest(); return n ? { hint: n.hint } : null; });
    log('hint at chai stall: ' + JSON.stringify(near));
    // buy via the menu path (single-item menu -> direct buy)
    const before = await p.evaluate(() => { const g = window.__game; return { money: g.money, stamps: (JSON.parse(localStorage.getItem('nu.passport.v1')) || []).length }; });
    await p.evaluate(() => window.__act.buyAt('chai'));
    await p.waitForTimeout(2000);
    const after = await p.evaluate(() => { const g = window.__game; return { money: g.money, locked: g.locked }; });
    log('buy chai: before=' + JSON.stringify(before) + ' after=' + JSON.stringify(after));
  }

  // Irani cafe: multi-item menu -> choice UI; buy via direct act call with first item
  const ooru = shops.find((s) => s.id === 'ooru');
  if (ooru) {
    await p.evaluate((c) => { const g = window.__game; g.player.teleport({ x: c.x, y: 1.5, z: c.z }, 0); }, ooru);
    await p.waitForTimeout(2500);
    const near = await p.evaluate(() => { const a = window.__act; const n = a.nearest(); return n ? { hint: n.hint } : null; });
    log('hint at Irani cafe: ' + JSON.stringify(near));
    const st = await p.evaluate(() => { const g = window.__game; g.money = 500; return g.money; });
    // multi-menu buy opens hud.choice; answer by clicking the first option
    const buyP = p.evaluate(() => window.__act.buyAt('ooru'));
    await p.waitForTimeout(1500);
    const choiceTxt = await p.evaluate(() => { const g = window.__game; const btns = [...document.querySelectorAll('button')].map((b) => b.textContent.trim()).filter((t) => /₹|Nothing/i.test(t)); return btns.slice(0, 5); });
    log('choice options: ' + JSON.stringify(choiceTxt));
    await p.evaluate(() => { const btn = [...document.querySelectorAll('button')].find((b) => /Irani chai/i.test(b.textContent)); btn?.click(); });
    await buyP.catch(() => {});
    await p.waitForTimeout(1500);
    const after = await p.evaluate(() => { const g = window.__game; return { money: g.money, stamps: (JSON.parse(localStorage.getItem('nu.passport.v1')) || []).length }; });
    log('buy irani chai: ' + JSON.stringify(after));
  }
  log('errors: ' + (errs.slice(0, 4).join(' | ') || 'none'));
  await b.close();
})().catch(e => { console.error('FATAL', e); process.exit(1); });
