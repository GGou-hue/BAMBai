// Probe 25: buy chai, navigation-resilient
const { chromium } = require('playwright-core');
const URL = process.env.PROBE_URL || 'http://localhost:5173/?who=arjun';
(async () => {
  const b = await chromium.launchPersistentContext('reference/story/.edge-profile', { channel: 'msedge', headless: true, viewport: { width: 1280, height: 720 } });
  let p = b.pages()[0] || await b.newPage();
  const errs = [];
  const navs = [];
  p.on('pageerror', (e) => errs.push(String(e).slice(0, 120)));
  p.on('framenavigated', (f) => { if (f === p.mainFrame()) navs.push(Date.now()); });
  const t0 = Date.now();
  const log = (s) => console.log('[' + Math.round((Date.now() - t0) / 1000) + 's] ' + s);

  const boot = async () => {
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
  };
  await boot();

  const shop = await p.evaluate(() => { const s = window.__act.shops.find((s) => s.id === 'ooru'); return { x: s.x, z: s.z, name: s.name, menu: s.menu }; });
  log('shop: ' + JSON.stringify(shop));

  // teleport right at the cafe and list ALL nearby actions
  await p.evaluate((c) => { const g = window.__game; g.player.teleport({ x: c.x, y: 1.5, z: c.z }, 0); g.money = 500; }, shop);
  await p.waitForTimeout(2500);
  const acts = await p.evaluate(() => {
    const a = window.__act, g = window.__game, t = g.playerPos;
    return a.actions(t).map((x) => ({ hint: x.hint, d: +Math.hypot(x.x - t.x, x.z - t.z).toFixed(1) })).slice(0, 8);
  });
  log('nearby actions: ' + JSON.stringify(acts));

  // start the buy (multi-item menu opens choice UI), then click Irani chai
  const buyP = p.evaluate(() => window.__act.buyAt('ooru')).catch((e) => 'buyerr:' + String(e).slice(0, 60));
  await p.waitForTimeout(1800);
  const clicked = await p.evaluate(() => {
    const btn = [...document.querySelectorAll('button')].find((b) => /Irani chai/i.test(b.textContent));
    if (btn) { btn.click(); return true; }
    return [...document.querySelectorAll('button')].map((x) => x.textContent.trim()).slice(0, 6);
  });
  log('choice click: ' + JSON.stringify(clicked));
  const res = await buyP;
  log('buy resolved: ' + JSON.stringify(res).slice(0, 60));
  await p.waitForTimeout(1500);
  const fin = await p.evaluate(() => { const g = window.__game; return { money: g.money, stamps: (JSON.parse(localStorage.getItem('nu.passport.v1')) || []).length, toast: document.querySelector('.nu-toast')?.textContent?.slice(0, 60) || null }; }).catch(() => 'ctx lost');
  log('after buy: ' + JSON.stringify(fin));
  log('navs: ' + navs.length + ' errors: ' + (errs.slice(0, 4).join(' | ') || 'none'));
  await b.close();
})().catch(e => { console.error('FATAL', e); process.exit(1); });
