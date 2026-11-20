// Probe 5: cruiser steering diagnosis + proper west-facing screenshot
const { chromium } = require('playwright-core');
const URL = process.env.PROBE_URL || 'http://localhost:5173/?who=arjun';
(async () => {
  const b = await chromium.launchPersistentContext('reference/story/.edge-profile', { channel: 'msedge', headless: true, viewport: { width: 1280, height: 720 } });
  const p = b.pages()[0] || await b.newPage();
  const errs = [];
  p.on('pageerror', (e) => errs.push('PAGEERR: ' + String(e).slice(0, 150)));
  const t0 = Date.now();
  const log = (s) => console.log('[' + Math.round((Date.now() - t0) / 1000) + 's] ' + s);
  await p.goto(URL, { waitUntil: 'commit', timeout: 60000 });
  await p.waitForFunction('window.__game !== undefined', null, { timeout: 600000 });
  await p.waitForFunction(`!document.querySelector('.nu-screen.nu-loading')`, null, { timeout: 600000 }).catch(() => {});
  await p.waitForTimeout(2000);
  await p.evaluate(() => { (document.querySelector('[data-a=play]') || document.querySelector('.nu-play'))?.click(); });
  await p.waitForFunction('!!window.__game?.player', null, { timeout: 120000 }).catch(() => {});
  await p.waitForFunction('!window.__game.locked && !window.__game.paused', null, { timeout: 180000 }).catch(() => {});
  await p.waitForTimeout(1000);
  await p.evaluate(() => setInterval(() => { const g = window.__game; if (g) { g.locked = false; g.paused = false; } }, 400));
  await p.waitForFunction('window.__seaTraffic !== undefined', null, { timeout: 60000 }).catch(() => {});

  // go to the coast and wait for relocation
  await p.evaluate(() => { const g = window.__game; g.player.teleport({ x: -1920, y: 2.5, z: -2075 }, 0); });
  await p.waitForTimeout(10000);

  // track one cruiser: heading, controls, position over 12s
  const track = await p.evaluate(() => {
    const st = window.__seaTraffic;
    const rec = st.boats.find(r => r.mode === 'cruise');
    if (!rec) return { err: 'no cruiser' };
    const v = rec.v;
    window.__trackRec = rec;
    const snap = () => {
      try {
        return { x: +v.position.x.toFixed(1), z: +v.position.z.toFixed(1), hdg: v.heading !== undefined ? +v.heading.toFixed(2) : 'undef', rot: v.rotation ? +(v.rotation.y ?? v.rotation).toFixed?.(2) : 'n/a', thr: v.controls?.throttle, str: v.controls?.steer, dir: rec.dir, ph: +rec.phase.toFixed(2) };
      } catch (e) { return { err: String(e).slice(0, 60) }; }
    };
    window.__trackSnaps = [snap()];
    window.__trackIv = setInterval(() => { if (window.__trackSnaps.length < 8) window.__trackSnaps.push(snap()); else clearInterval(window.__trackIv); }, 1500);
    return { started: true, first: window.__trackSnaps[0] };
  });
  log('track start: ' + JSON.stringify(track));
  await p.waitForTimeout(13000);
  const snaps = await p.evaluate(() => window.__trackSnaps || []);
  for (const s of snaps) log('  snap: ' + JSON.stringify(s));

  // west-facing screenshot
  await p.evaluate(() => {
    const g = window.__game;
    g.player.teleport({ x: -1918, y: 2.5, z: -2075 }, 0);
    if (g.cam) { g.cam.yaw = -Math.PI / 2; g.cam.snap && g.cam.snap(); }
  });
  await p.waitForTimeout(2500);
  await p.screenshot({ path: 'reference/story/shot-promenade2.png' });
  log('screenshot2 saved');
  log('errors: ' + (errs.slice(0, 5).join(' | ') || 'none'));
  await b.close();
})().catch(e => { console.error('FATAL', e); process.exit(1); });
