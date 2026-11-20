// Probe 7: post-fix cruiser tracking + camera direction diagnosis + proper screenshots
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

  // to the coast
  await p.evaluate(() => { const g = window.__game; g.player.teleport({ x: -1920, y: 2.5, z: -2075 }, 0); });
  await p.waitForTimeout(10000);

  // camera direction + sea mesh centre
  const camInfo = await p.evaluate(() => {
    const g = window.__game;
    const out = {};
    try {
      const c = g.cam.cam || g.cam.camera || g.cam;
      const m = (c.matrixWorld || c.matrix).elements;
      out.dir = { x: +(-m[8]).toFixed(2), y: +(-m[9]).toFixed(2), z: +(-m[10]).toFixed(2) };
      out.pos = { x: +((c.position || {}).x ?? -1).toFixed(1), y: +((c.position || {}).y ?? -1).toFixed(1), z: +((c.position || {}).z ?? -1).toFixed(1) };
      out.yaw = c.yaw !== undefined ? +c.yaw.toFixed(2) : 'n/a';
    } catch (e) { out.err = String(e).slice(0, 100); }
    try {
      g.r.scene.traverse((o) => { if (o.name === 'sea water' && o.geometry?.boundingSphere && !out.sea) { o.geometry.computeBoundingSphere(); const bs = o.geometry.boundingSphere; const c2 = bs.center.clone().applyMatrix4(o.matrixWorld); out.sea = { centre: { x: +c2.x.toFixed(0), z: +c2.z.toFixed(0) }, r: +bs.radius.toFixed(0) }; } });
    } catch (e) { out.err2 = String(e).slice(0, 100); }
    return out;
  });
  log('cam: ' + JSON.stringify(camInfo));

  // track a southbound cruiser post-fix
  const track = await p.evaluate(() => {
    const st = window.__seaTraffic;
    const rec = st.boats.find(r => r.mode === 'cruise' && r.dir === -1) || st.boats.find(r => r.mode === 'cruise');
    if (!rec) return { err: 'no cruiser' };
    const v = rec.v;
    window.__tr = { rec, snaps: [] };
    const snap = () => { try { return { x: +v.position.x.toFixed(0), z: +v.position.z.toFixed(0), hdg: +v.heading.toFixed(2), str: +v.controls.steer.toFixed(2), dir: rec.dir }; } catch (e) { return { err: 1 }; } };
    window.__tr.snaps.push(snap());
    window.__tiv = setInterval(() => { if (window.__tr.snaps.length < 8) window.__tr.snaps.push(snap()); else clearInterval(window.__tiv); }, 1500);
    return { dir: rec.dir, first: window.__tr.snaps[0] };
  });
  log('track: ' + JSON.stringify(track));
  await p.waitForTimeout(13000);
  for (const s of await p.evaluate(() => window.__tr?.snaps || [])) log('  snap: ' + JSON.stringify(s));

  // south deck end retest (longer waits)
  for (const z of [-4400, -5000, -5600]) {
    await p.evaluate((zz) => { const g = window.__game; g.player.teleport({ x: -1920, y: 2.5, z: zz }, 0); }, z);
    await p.waitForTimeout(3500);
    const st = await p.evaluate(() => { const g = window.__game, pp = g.playerPos; return { x: +pp.x.toFixed(0), y: +pp.y.toFixed(2), z: +pp.z.toFixed(0), swim: !!g.player?.swimming, dead: !!g.player?.dead }; });
    log('south z=' + z + ' -> ' + JSON.stringify(st));
  }

  // screenshot: face the sea using measured direction — try yaw=-PI/2 and yaw=PI/2
  await p.evaluate(() => { const g = window.__game; g.player.teleport({ x: -1918, y: 2.5, z: -2075 }, 0); if (g.cam) { g.cam.yaw = -Math.PI / 2; g.cam.snap && g.cam.snap(); } });
  await p.waitForTimeout(2200);
  await p.screenshot({ path: 'reference/story/shot-prom-westA.png' });
  await p.evaluate(() => { const g = window.__game; if (g.cam) { g.cam.yaw = Math.PI / 2; g.cam.snap && g.cam.snap(); } });
  await p.waitForTimeout(1800);
  await p.screenshot({ path: 'reference/story/shot-prom-westB.png' });
  log('screenshots saved');
  log('errors: ' + (errs.slice(0, 5).join(' | ') || 'none'));
  await b.close();
})().catch(e => { console.error('FATAL', e); process.exit(1); });
