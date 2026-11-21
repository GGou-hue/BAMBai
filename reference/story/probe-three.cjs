// Probe 46: find a THREE/mesh-building handle for trains-lite
const { chromium } = require('playwright-core');
const URL = process.env.PROBE_URL || 'http://localhost:5173/?who=arjun';
(async () => {
  const b = await chromium.launchPersistentContext('reference/story/.edge-profile', { channel: 'msedge', headless: true, viewport: { width: 800, height: 450 } });
  const p = b.pages()[0] || await b.newPage();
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
  await sleep(1200);
  const info = await p.evaluate(() => {
    const g = window.__game, r = g.r;
    const out = { windowTHREE: typeof window.THREE, rKeys: Object.keys(r).filter((k) => /three|THREE|box|mesh|geo/i.test(k)) };
    // probe r for constructor-ish props
    out.rProto = Object.getOwnPropertyNames(Object.getPrototypeOf(r)).filter((k) => /box|mesh|geo|prop|deco|add/i.test(k)).slice(0, 20);
    // does any game system expose a mesh factory? check destruction/goodies
    out.gdKeys = g.goodies ? Object.keys(g.goodies).slice(0, 10) : null;
    // scene add test: can we build a mesh via constructor hijack?
    const someMesh = r.scene.children.find((c) => c.isMesh);
    out.hasMesh = !!someMesh;
    if (someMesh) {
      out.meshCtorName = someMesh.constructor.name;
      out.geoCtorName = someMesh.geometry?.constructor?.name;
      out.matCtorName = someMesh.material?.constructor?.name;
    }
    return out;
  });
  console.log(JSON.stringify(info, null, 1));
  await b.close();
})().catch(e => { console.error('FATAL', String(e).slice(0, 300)); process.exit(1); });
