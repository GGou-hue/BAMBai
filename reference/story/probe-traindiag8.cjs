// Probe 55: definitive — fresh profile, capture main.js response + ALL console + handles
const { chromium } = require('playwright-core');
const URL = process.env.PROBE_URL || 'http://localhost:5173/?who=arjun';
(async () => {
  const b = await chromium.launchPersistentContext('reference/story/.edge-profile4', { channel: 'msedge', headless: true, viewport: { width: 800, height: 450 } });
  const p = b.pages()[0] || await b.newPage();
  const logs = [];
  p.on('console', (m) => logs.push(m.text().slice(0, 150)));
  p.on('pageerror', (e) => logs.push('PAGEERROR: ' + String(e).slice(0, 250)));
  p.on('response', async (r) => {
    if (/src\/main\.js/.test(r.url())) {
      try { const t = await r.text(); logs.push('MAINJS-RESP ' + r.status() + ' len=' + t.length + ' debug=' + t.includes('wire-debug')); } catch { logs.push('MAINJS-RESP ' + r.status() + ' no-body'); }
    }
  });
  const poll = async (fn, timeoutMs, everyMs = 1500) => {
    const end = Date.now() + timeoutMs;
    while (Date.now() < end) {
      try { const v = await p.evaluate(fn); if (v) return v; } catch { }
      await new Promise((r) => setTimeout(r, everyMs));
    }
    return null;
  };
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  await p.goto(URL, { waitUntil: 'commit', timeout: 60000 });
  const booted = await poll(() => {
    const g = window.__game;
    if (!g || !g.player) return false;
    (document.querySelector('[data-a=play]') || document.querySelector('.nu-play'))?.click();
    return !g.locked && !g.paused;
  }, 420000, 2000);
  console.log('booted: ' + !!booted);
  await p.evaluate(() => { window.__probeToken = 1; setInterval(() => { const g = window.__game; if (g) { g.locked = false; g.paused = false; } }, 400); document.querySelector('#nu-story-card')?.click(); });
  await sleep(2000);
  const chk = await p.evaluate(() => ({ staged: typeof window.__stagedLoader, tl: typeof window.__trainsLite, ss: typeof window.__storyState, marks: JSON.stringify(window.__wireMarks), who: window.__who, ready: window.__ready, paused: window.__game?.paused, locked: window.__game?.locked, attract: window.__game?.attract }));
  console.log('handles: ' + JSON.stringify(chk));
  await p.screenshot({ path: 'shot-hangstate.png' });
  const dom = await p.evaluate(() => ({
    loading: !!document.querySelector('.nu-loading'),
    title: !!document.querySelector('.nu-title, [data-a=play]'),
    storyCard: !!document.querySelector('#nu-story-card'),
    pause: !!document.querySelector('.nu-pause'),
    bootLabel: document.getElementById('boot-label')?.textContent,
    bootDone: document.getElementById('boot')?.classList.contains('done'),
  }));
  console.log('dom: ' + JSON.stringify(dom));
  const hits = logs.filter((l) => /wire-debug|MAINJS|storyState|stagedLoader|attach|PAGEERROR|failed/i.test(l));
  console.log('--- filtered console (' + hits.length + '/' + logs.length + '):');
  for (const h of hits.slice(0, 20)) console.log(h);
  await b.close();
})().catch(e => { console.error('FATAL', String(e).slice(0, 300)); process.exit(1); });
