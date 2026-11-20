// Diagnose the "stuck at 73%" boot: track %, console, page errors, stalled requests.
const { chromium } = require('playwright-core');
(async () => {
  const b = await chromium.launch({ channel: 'msedge', headless: true });
  const p = await b.newPage({ viewport: { width: 1280, height: 720 } });
  const t0 = Date.now();
  const at = () => '[' + Math.round((Date.now() - t0) / 1000) + 's]';
  const seen = new Set();
  const pending = new Map();

  p.on('console', (m) => {
    const t = m.text().slice(0, 220);
    const key = m.type() + '|' + t.slice(0, 80);
    const dup = seen.has(key); seen.add(key);
    console.log(at(), 'console.' + m.type() + (dup ? '(rep)' : '') + ':', t);
  });
  p.on('pageerror', (e) => console.log(at(), 'PAGEERROR:', String(e).slice(0, 300)));
  p.on('crash', () => console.log(at(), 'TAB CRASHED'));
  p.on('requestfailed', (r) => { pending.delete(r.url()); console.log(at(), 'REQFAIL:', r.failure()?.errorText, r.url().slice(-110)); });
  p.on('requestfinished', (r) => pending.delete(r.url()));
  p.on('response', (r) => { if (r.status() >= 400) console.log(at(), 'HTTP', r.status(), r.url().slice(-110)); });
  p.on('request', (r) => pending.set(r.url(), Date.now()));

  await p.goto('http://localhost:5173/', { waitUntil: 'commit', timeout: 60000 });

  let lastPct = '';
  let lastChange = Date.now();
  let booted = false;
  for (let i = 0; i < 560; i++) { // up to ~28 min
    await p.waitForTimeout(3000);
    let st = null;
    try {
      st = await p.evaluate(() => {
        const out = document.querySelector('.nu-loading output');
        const label = document.querySelector('.nu-load-row span');
        const status = document.querySelector('.bambai-boot-status .bs-msg');
        return {
          pct: out ? out.textContent.trim() : null,
          label: label ? label.textContent.trim() : null,
          status: status ? status.textContent.trim().slice(0, 120) : null,
          ready: !!window.__ready,
          game: !!window.__game,
          bootNote: (document.getElementById('boot-label') || {}).textContent || null,
          bootT: window.__boot ? JSON.stringify(window.__boot) : null,
          title: !!document.querySelector('.nu-title, .op-card'),
        };
      });
    } catch { /* page busy in sync build */ }
    if (st) {
      if (st.pct !== lastPct) { lastPct = st.pct; lastChange = Date.now(); }
      console.log(at(), 'STATE', JSON.stringify(st));
    } else if (!booted) {
      const idle = Math.round((Date.now() - lastChange) / 1000);
      if (i % 10 === 9) console.log(at(), 'page busy (main thread blocked), % unchanged for ' + idle + 's');
    }
    if (st && st.ready) { booted = true; break; }
  }
  console.log(at(), booted ? 'BOOTED OK' : 'NEVER BOOTED');
  // what is still pending?
  const now = Date.now();
  for (const [url, ts] of pending) {
    if (now - ts > 5000) console.log('PENDING>', (now - ts) / 1000 + 's', url.slice(-120));
  }
  await b.close();
  process.exit(booted ? 0 : 2);
})().catch((e) => { console.error('FATAL', e); process.exit(1); });
