// Probe 19: reproduce + read crash details
const { chromium } = require('playwright-core');
const URL = process.env.PROBE_URL || 'http://localhost:5173/?who=arjun';
(async () => {
  const b = await chromium.launchPersistentContext('reference/story/.edge-profile', { channel: 'msedge', headless: true, viewport: { width: 1280, height: 720 } });
  const p = b.pages()[0] || await b.newPage();
  const errs = [];
  p.on('pageerror', (e) => errs.push('PE: ' + String(e).slice(0, 300)));
  p.on('console', (m) => { const t = m.text(); if (/error|throw|crash|pothole/i.test(t)) errs.push('CO: ' + t.slice(0, 300)); });
  await p.goto(URL, { waitUntil: 'commit', timeout: 60000 });
  await p.waitForFunction('window.__game !== undefined', null, { timeout: 600000 });
  await p.waitForFunction(`!document.querySelector('.nu-screen.nu-loading')`, null, { timeout: 600000 }).catch(() => {});
  await p.waitForTimeout(2000);
  await p.evaluate(() => { (document.querySelector('[data-a=play]') || document.querySelector('.nu-play'))?.click(); });
  await p.waitForFunction('!!window.__game?.player', null, { timeout: 120000 }).catch(() => {});
  await p.waitForFunction('!window.__game.locked && !window.__game.paused', null, { timeout: 180000 }).catch(() => {});
  await p.waitForTimeout(1000);
  await p.evaluate(() => setInterval(() => { const g = window.__game; if (g) { g.locked = false; g.paused = false; } }, 400));
  await p.evaluate(() => { try { window.__game.weather.hour = 7.2; } catch (e) {} });
  await p.evaluate(async () => {
    const g = window.__game;
    const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
    for (let x = 0; x >= -1900; x -= 400) { g.player.teleport({ x: Math.max(x, -1900), y: 1.5, z: g.playerPos.z }, 0); await sleep(1200); }
    for (let z = g.playerPos.z; z >= -2300; z -= 120) { g.player.teleport({ x: -1918, y: 1.5, z }, 0); await sleep(1200); }
  });
  await p.waitForTimeout(8000);
  // read the crash dialog details from the DOM
  const det = await p.evaluate(() => {
    const out = [];
    for (const el of document.querySelectorAll('details, pre, code, [class*=detail], [class*=stack], [class*=report]')) {
      const t = (el.textContent || '').trim();
      if (t.length > 20) out.push({ cls: String(el.className).slice(0, 40), txt: t.slice(0, 600) });
    }
    return out;
  });
  console.log('DETAILS:', JSON.stringify(det, null, 1).slice(0, 1800));
  console.log('errs:', errs.slice(0, 6).join(' || ') || 'none');
  await b.close();
})().catch(e => { console.error('FATAL', e); process.exit(1); });
