// Probe: measure visual mesh bbox vs collider formula inputs per kind
const { chromium } = require('playwright-core');
const URL = process.env.PROBE_URL || 'http://localhost:5173/?who=arjun';
(async () => {
  const b = await chromium.launchPersistentContext('reference/story/.edge-profile', { channel: 'msedge', headless: true, viewport: { width: 1280, height: 720 } });
  const p = b.pages()[0] || await b.newPage();
  const t0 = Date.now();
  const log = (s) => console.log('[' + Math.round((Date.now() - t0) / 1000) + 's] ' + s);
  await p.goto(URL, { waitUntil: 'commit', timeout: 60000 });
  await p.waitForFunction('window.__game !== undefined', null, { timeout: 600000 });
  await p.waitForFunction(`!document.querySelector('.nu-screen.nu-loading')`, null, { timeout: 600000 }).catch(() => {});
  await p.waitForTimeout(2500);
  await p.evaluate(() => { (document.querySelector('[data-a=play]') || document.querySelector('.nu-play'))?.click(); });
  await p.waitForFunction('!!window.__game?.player', null, { timeout: 120000 }).catch(() => {});
  await p.waitForFunction('!window.__game.locked && !window.__game.paused', null, { timeout: 180000 }).catch(() => {});
  await p.waitForTimeout(1500);
  await p.evaluate(() => setInterval(() => { const g = window.__game; if (g) { g.locked = false; g.paused = false; } }, 400));

  const kinds = ['auto', 'scooter', 'delivery', 'motorbike', 'policeBike', 'hatchback', 'sedan', 'taxi', 'suv', 'police', 'bus', 'decker', 'tanker', 'minitruck', 'garbage', 'ambulance', 'towtruck', 'schoolbus', 'firetruck'];
  const out = await p.evaluate((kinds) => {
    const g = window.__game, res = [];
    const pp = g.playerPos, hd = g.playerHeading;
    for (const k of kinds) {
      try {
        const ax = pp.x + Math.sin(hd) * 4, az = pp.z + Math.cos(hd) * 4;
        const gy = g.phys.groundY(ax, pp.y + 3, az);
        const v = g.spawnVehicle(k, { x: ax, y: (Number.isFinite(gy) ? gy : pp.y) + 0.4, z: az }, hd, 7);
        const m = v.model;
        // visual bbox via geometry traversal in world space
        const root = m.body || m.root;
        root.updateWorldMatrix(true, true);
        let minX = 1e9, maxX = -1e9, minY = 1e9, maxY = -1e9, minZ = 1e9, maxZ = -1e9;
        root.traverse((o) => {
          const geo = o.geometry;
          if (!geo || !geo.attributes || !geo.attributes.position) return;
          if (!geo.boundingBox) geo.computeBoundingBox();
          const bb = geo.boundingBox;
          const pos = geo.attributes.position;
          const v3 = new (o.getWorldDirection(new (Object.getPrototypeOf(root.position).constructor)())).constructor; // Vector3 ctor hack
          for (let i = 0; i < pos.count; i += Math.max(1, Math.floor(pos.count / 200))) {
            const px = pos.getX(i), py = pos.getY(i), pz = pos.getZ(i);
            const e = o.matrixWorld.elements;
            const wx = e[0] * px + e[4] * py + e[8] * pz + e[12];
            const wy = e[1] * px + e[5] * py + e[9] * pz + e[13];
            const wz = e[2] * px + e[6] * py + e[10] * pz + e[14];
            if (wx < minX) minX = wx; if (wx > maxX) maxX = wx;
            if (wy < minY) minY = wy; if (wy > maxY) maxY = wy;
            if (wz < minZ) minZ = wz; if (wz > maxZ) maxZ = wz;
          }
        });
        const wr = Math.min(...m.wheels.map((w) => w.radius));
        const h = m.half;
        const col = { u: +(wr * .9).toFixed(2), d: +(2 * h.y).toFixed(2), hx: +h.x.toFixed(2), hz: +h.z.toFixed(2) };
        const vis = { w: +((maxX - minX) / 2).toFixed(2), l: +((maxZ - minZ) / 2).toFixed(2), top: +maxY.toFixed(2), bot: +minY.toFixed(2) };
        res.push(k + ' | collider(u,d,hx,hz)=' + JSON.stringify(col) + ' | visual(halfW,halfL,top,bot)=' + JSON.stringify(vis) + ' | rideY=' + v.position.y.toFixed(2));
        g.removeVehicle(v);
      } catch (e) { res.push(k + ': ERROR ' + String(e).slice(0, 90)); }
    }
    return res;
  }, kinds);
  out.forEach((r) => log(r));
  await b.close();
})().catch((e) => { console.error('FATAL', e.message); process.exit(1); });
