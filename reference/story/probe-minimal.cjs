// Minimal: boot state diagnostic
const { chromium } = require('playwright-core');
(async () => {
  console.log('launch...');
  const b = await chromium.launchPersistentContext('reference/story/.edge-profile2', { channel: 'msedge', headless: true, viewport: { width: 1280, height: 720 } });
  const p = b.pages()[0] || await b.newPage();
  console.log('goto...');
  await p.goto(process.env.PROBE_URL || 'http://localhost:5173/?who=arjun', { waitUntil: 'commit', timeout: 60000 });
  console.log('committed');
  for (let i = 0; i < 12; i++) {
    await new Promise((r) => setTimeout(r, 20000));
    const st = await p.evaluate(() => ({
      game: typeof window.__game,
      loadScreen: !!document.querySelector('.nu-screen.nu-loading'),
      ready: document.readyState,
      bootText: document.querySelector('.nu-screen.nu-loading')?.textContent?.slice(0, 80) ?? null,
      title: document.title
    })).catch((e) => 'evalerr: ' + String(e).slice(0, 80));
    console.log((i * 20 + 20) + 's', JSON.stringify(st));
    if (st && st.game === 'object') break;
  }
  await b.close();
})().catch((e) => { console.error('FATAL', String(e).slice(0, 300)); process.exit(1); });
