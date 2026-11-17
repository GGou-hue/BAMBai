// Streaming core verification — unit-checks the TileManager math via page import.
const { chromium } = require('playwright-core');
const URL = process.env.PROBE_URL || 'http://127.0.0.1:8485/';
(async () => {
  const b = await chromium.launch({ channel: 'msedge', headless: true });
  const p = await b.newPage();
  await p.goto(URL, { waitUntil: 'domcontentloaded', timeout: 60000 });
  const result = await p.evaluate(async () => {
    const S = await import('/vendor/streaming.js');
    const assert = (cond, msg) => { if (!cond) throw new Error(msg); };

    // 1. grid mapping
    const { gx, gy } = S.tileOf(100, -700);
    assert(gx === Math.floor(100 / 512) && gy === Math.floor(-700 / 512), 'tileOf mapping');

    // 2. zone lookup
    assert(S.zoneForPoint(0, 0)?.id === 'A', 'centre is Zone A');
    assert(S.zoneForPoint(4000, 3000)?.id === 'E', 'Thane is Zone E');

    // 3. tile manager: camera at Zone A origin loads neighbours
    const tm = new S.TileManager({ budgetMs: 4.5 });
    tm.setCamera(0, 0, 1000);
    tm.pumpLoad(() => [{ mesh: 'test' }]);
    const stats1 = tm.statsSnapshot();
    assert(stats1.loaded > 0, 'should have loaded tiles at origin');

    // 4. hysteresis: moving far unloads
    tm.setCamera(4000, 3000, 2000);
    tm.pumpLoad(() => [{ mesh: 'test' }]);
    const tilesAtOrigin = [...tm.tiles.values()].filter(t => t.gx === 0 && t.gy === 0).length;
    assert(tilesAtOrigin === 0, 'Zone A origin tile should be unloaded after big move');

    // 5. LOD ladder
    const lod0 = tm.lodFor(tm.camera.x, tm.camera.z);
    assert(lod0 === 0, 'LOD0 at camera');

    // 6. cull zones visible at Zone A origin
    const zones = S.CULL_ZONES.filter(z => z.zone === 'A').length;
    assert(zones >= 4, 'Zone A cull zones defined');

    // 7. minimap URL + AABB
    assert(S.minimapUrl(3, -2) === '/minimap/tile_3_-2@512.webp', 'minimap url');
    const aabb = tm.tileAABB(3, -2);
    assert(aabb.x1 - aabb.x0 === 512 && aabb.z1 - aabb.z0 === 512, 'tile AABB size');

    // 8. zone plan coverage
    const planTotal = Object.values(S.ZONE_PLAN).flatMap(z => z.core).length;
    assert(planTotal >= 40, 'zone plan distributes core missions');

    return { ok: true, stats: tm.statsSnapshot(), planTotal, zonesA: zones };
  });
  console.log('streaming verification:', JSON.stringify(result, null, 1));
  await b.close();
  process.exit(result.ok ? 0 : 1);
})().catch((e) => { console.error('FAIL', e.message); process.exit(1); });