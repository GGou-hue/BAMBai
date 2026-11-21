// Probe 43: radio dayparting live check
const { chromium } = require('playwright-core');
const URL = process.env.PROBE_URL || 'http://localhost:5173/?who=arjun';
(async () => {
  const b = await chromium.launchPersistentContext('reference/story/.edge-profile', { channel: 'msedge', headless: true, viewport: { width: 800, height: 450 } });
  const p = b.pages()[0] || await b.newPage();
  const errs = [];
  p.on('pageerror', (e) => errs.push(String(e).slice(0, 120)));
  const t0 = Date.now();
  const log = (s) => console.log('[' + Math.round((Date.now() - t0) / 1000) + 's] ' + s);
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
  log('booted: ' + !!booted);
  await p.evaluate(() => { window.__probeToken = 1; setInterval(() => { const g = window.__game; if (g) { g.locked = false; g.paused = false; } }, 400); document.querySelector('#nu-story-card')?.click(); });
  await sleep(1200);

  // 1. daypart transform differs by hour
  const dp = await p.evaluate(() => ({
    morning: ((h) => { const s = window.__radioDaypart(0, h); return { bpm: s.bpm, scale: s.scale[1], fx: s.fx, dp: s.dp }; })(8),
    day: ((h) => { const s = window.__radioDaypart(0, h); return { bpm: s.bpm, dp: s.dp ?? 'day(as-authored)' }; })(14),
    evening: ((h) => { const s = window.__radioDaypart(0, h); return { bpm: s.bpm, scale: s.scale[1], dp: s.dp }; })(18.5),
    night: ((h) => { const s = window.__radioDaypart(0, h); return { bpm: s.bpm, scale: s.scale[1], fx: s.fx, dp: s.dp }; })(23)
  }));
  log('dayparts: ' + JSON.stringify(dp));

  // 2. radio API shape + force a synth station at night
  await p.evaluate(() => { window.__game.weather.fixedHour = 23; });
  await sleep(1200);
  const api = await p.evaluate(() => { const g = window.__game; return { radioKeys: g.radio ? Object.keys(g.radio).slice(0, 14) : null, station: g.radio?.station, mode: g.radio?.radioMode ?? g.radioMode }; });
  log('radio api: ' + JSON.stringify(api));
  // force station 1 (Gully Indie) via the director state if reachable
  const forced = await p.evaluate(() => {
    const g = window.__game;
    const r = g.radio;
    if (r && typeof r.station !== 'undefined') { r.station = 1; return 'set g.radio.station=1'; }
    return 'no handle';
  });
  log('force: ' + forced);
  await sleep(3000);
  const st = await p.evaluate(() => { const g = window.__game; return { mode: g.radio?.radioMode ?? g.radioMode, station: g.radio?.station }; });
  log('after force: ' + JSON.stringify(st));
  log('page errors: ' + (errs.slice(0, 4).join(' | ') || 'none'));
  await b.close();
})().catch(e => { console.error('FATAL', String(e).slice(0, 300)); process.exit(1); });
