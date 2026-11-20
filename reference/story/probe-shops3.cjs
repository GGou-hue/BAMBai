// Probe 26: verify money deduction + stamp after buying Irani chai
const { chromium } = require('playwright-core');
const URL = process.env.PROBE_URL || 'http://localhost:5173/?who=arjun';
(async () => {
  const b = await chromium.launchPersistentContext('reference/story/.edge-profile', { channel: 'msedge', headless: true, viewport: { width: 1280, height: 720 } });
  const p = b.pages()[0] || await b.newPage();
  const errs = [];
  p.on('pageerror', (e) => errs.push(String(e).slice(0, 120)));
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

  const shop = await p.evaluate(() => { const s = window.__act.shops.find((s) => s.id === 'ooru'); return { x: s.x, z: s.z }; });
  await p.evaluate((c) => { const g = window.__game; g.player.teleport({ x: c.x, y: 1.5, z: c.z }, 0); g.money = 500; }, shop);
  await p.waitForTimeout(2500);
  const buyP = p.evaluate(() => window.__act.buyAt('ooru')).catch(() => 'err');
  await p.waitForTimeout(1800);
  await p.evaluate(() => { const btn = [...document.querySelectorAll('button')].find((b) => /Irani chai/i.test(b.textContent)); btn?.click(); });
  const res = await buyP.catch(() => 'err');
  await p.waitForTimeout(1500);
  const fin = await p.evaluate(() => { const g = window.__game; return { money: g.money, stamps: (JSON.parse(localStorage.getItem('nu.passport.v1')) || []).length }; }).catch(() => null);
  console.log('buy result:', JSON.stringify(res)?.slice(0, 40), 'final:', JSON.stringify(fin), 'errors:', errs.slice(0, 3).join('|') || 'none');
  await b.close();
})().catch(e => { console.error('FATAL', e); process.exit(1); });
