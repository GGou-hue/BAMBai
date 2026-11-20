// Full verification: boot to title, click Play/Continue, wait for __ready, screenshot.
const { chromium } = require('playwright-core');

(async () => {
  const b = await chromium.launch({ channel: 'msedge', headless: true });
  const p = await b.newPage({ viewport: { width: 1366, height: 640 } });
  const t0 = Date.now();
  const at = () => '[' + Math.round((Date.now() - t0) / 1000) + 's]';
  let errs = 0;
  p.on('pageerror', (e) => { errs++; console.log(at(), 'PAGEERROR:', String(e).slice(0, 300)); });
  p.on('console', (m) => { if (/atlas|stale|Re-bake/.test(m.text())) console.log(at(), 'console:', m.text().slice(0, 200)); });

  await p.goto('http://localhost:5173/', { waitUntil: 'commit', timeout: 60000 });

  // wait for title
  let total = 0;
  for (let i = 0; i < 300; i++) {
    await p.waitForTimeout(2000);
    try { total = await p.evaluate(() => (window.__boot && window.__boot.total) || 0); } catch { }
    if (total > 0) break;
  }
  console.log(at(), 'title reached, boot total:', total);
  await p.waitForTimeout(3000);
  await p.screenshot({ path: 'shots/verify-title.png' });

  // click Play / Continue
  const clicked = await p.evaluate(() => {
    const btns = [...document.querySelectorAll('button')];
    const pick = btns.find(b => /continue|play|start/i.test(b.textContent || '')) || btns[0];
    if (pick) { pick.click(); return (pick.textContent || '').trim().slice(0, 40); }
    return null;
  });
  console.log(at(), 'clicked:', JSON.stringify(clicked));

  // wait for __ready (game entered)
  let ready = false;
  for (let i = 0; i < 120; i++) {
    await p.waitForTimeout(2000);
    try { ready = await p.evaluate(() => !!window.__ready); } catch { }
    if (ready) break;
  }
  console.log(at(), 'ready:', ready);
  await p.waitForTimeout(8000); // let the world settle/render
  await p.screenshot({ path: 'shots/verify-ingame.png' });
  const state = await p.evaluate(() => ({
    ready: !!window.__ready,
    mission: window.__game && window.__game.story ? String(window.__game.story.id || window.__game.story.cur || '') : null,
  })).catch(() => null);
  console.log(at(), 'state:', JSON.stringify(state), 'pageerrors:', errs);
  await b.close();
  process.exit(ready && errs === 0 ? 0 : 2);
})().catch((e) => { console.error('FATAL', e); process.exit(1); });
