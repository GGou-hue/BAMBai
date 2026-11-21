// Probe 47: trains-lite live check — viaduct builds, train dwells at Dadar
// Terminus, board via real KeyE, ride pins the player, hop off drops to ground.
const { chromium } = require('playwright-core');
const URL = process.env.PROBE_URL || 'http://localhost:5173/?who=arjun';
(async () => {
  const b = await chromium.launchPersistentContext('reference/story/.edge-profile', { channel: 'msedge', headless: true, viewport: { width: 800, height: 450 } });
  const p = b.pages()[0] || await b.newPage();
  const errs = [];
  p.on('pageerror', (e) => errs.push(String(e).slice(0, 140)));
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
    return window.__ready === true && !g.locked && !g.paused;
  }, 420000, 2000);
  log('booted: ' + !!booted);
  await p.evaluate(() => { window.__probeToken = 1; setInterval(() => { const g = window.__game; if (g) { g.locked = false; g.paused = false; } }, 400); document.querySelector('#nu-story-card')?.click(); });
  await sleep(1200);

  // 1. module exists + built
  const st1 = await poll(() => {
    const t = window.__trainsLite;
    if (!t) return null;
    return t.built ? { built: true, meshes: t.group.children.length, cars: t.cars.length, total: Math.round(t.total) } : null;
  }, 20000, 800);
  log('trainsLite: ' + JSON.stringify(st1));
  if (!st1) { log('FATAL: not built'); await b.close(); process.exit(1); }

  // 2. hop to Dadar Terminus (<=400m steps)
  for (const [x, z] of [[400, -300], [789, -700], [794, -1250]]) {
    await p.evaluate(([xx, zz]) => { window.__game.player.teleport({ x: xx, y: 2, z: zz }, 0); }, [x, z]);
    await sleep(1500);
  }
  log('at Dadar Terminus');

  // 3. force the train to dwell at stop 0 deterministically
  await p.evaluate(() => {
    const t = window.__trainsLite;
    t.s = t.stopArcs[0]; t.v = 0; t.dwell = 999;
  });
  await sleep(700);
  const st2 = await p.evaluate(() => {
    const t = window.__trainsLite, g = window.__game;
    const head = t.posAt(t.s);
    const pp = g.playerPos;
    return { head: { x: +head.x.toFixed(1), z: +head.z.toFixed(1) }, player: { x: +pp.x.toFixed(1), z: +pp.z.toFixed(1) }, prompt: t.promptKind, dwell: +t.dwell.toFixed(0) };
  });
  log('dwell state: ' + JSON.stringify(st2));

  // 4. board via real keydown
  await p.evaluate(() => dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyE', bubbles: true })));
  await sleep(500);
  const st3 = await p.evaluate(() => {
    const t = window.__trainsLite, g = window.__game;
    return { riding: t.riding, py: +g.playerPos.y.toFixed(2), pz: +g.playerPos.z.toFixed(1) };
  });
  log('after board: ' + JSON.stringify(st3));
  const boarded = st3.riding === true && Math.abs(st3.py - 7.75) < 0.6;
  log('boarded ok: ' + boarded);

  // 5. ride: release dwell, verify the train moves and the player follows
  await p.evaluate(() => { const t = window.__trainsLite; t.dwell = 0; t.s = (t.stopArcs[0] + 30) % t.total; });
  const sA = await p.evaluate(() => window.__trainsLite.s);
  await sleep(4000);
  const st4 = await p.evaluate(() => {
    const t = window.__trainsLite, g = window.__game;
    return { moved: +(t.s - (t.s % t.total)).toFixed(0), sNow: +t.s.toFixed(0), px: +g.playerPos.x.toFixed(1), py: +g.playerPos.y.toFixed(2) };
  });
  log('ride 4s: s ' + sA.toFixed(0) + ' -> ' + st4.sNow + ', player at ' + st4.px + ',' + st4.py);

  // 6. hop off
  await p.evaluate(() => dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyE', bubbles: true })));
  await sleep(600);
  const st5 = await p.evaluate(() => {
    const t = window.__trainsLite, g = window.__game;
    return { riding: t.riding, py: +g.playerPos.y.toFixed(2) };
  });
  log('after hop off: ' + JSON.stringify(st5));
  await p.screenshot({ path: 'shot-train1.png' });
  log('errors: ' + (errs.slice(0, 4).join(' | ') || 'none'));
  await b.close();
})().catch(e => { console.error('FATAL', String(e).slice(0, 300)); process.exit(1); });
