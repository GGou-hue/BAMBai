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

    // 9. generated Zone-A manifest roundtrip
    const man = await fetch('/reference/osm/tiles/zone-a-manifest.json').then((r) => { assert(r.ok, 'manifest fetch ' + r.status); return r.json(); });
    assert(man.version === 1 && man.zone === 'A' && man.tileSize === 512, 'manifest header');
    assert(man.counts.buildings > 2000, 'manifest buildings total ' + man.counts.buildings);
    assert(Object.keys(man.tiles).length === (man.grid.gx1 - man.grid.gx0 + 1) * (man.grid.gy1 - man.grid.gy0 + 1), 'manifest tile count vs grid');
    // every placement must land inside its tile AABB
    const inBounds = (t) => {
      const b = t;
      const inRange = (v, lo, hi) => v >= lo - 1e-6 && v < hi + 1e-6;
      for (let i = 0; i < b.buildings.length; i += 4) { if (!inRange(b.buildings[i], b.x0, b.x1) || !inRange(b.buildings[i + 1], b.z0, b.z1)) return false; }
      for (let i = 0; i < b.parked.length; i += 4) { if (!inRange(b.parked[i], b.x0, b.x1) || !inRange(b.parked[i + 1], b.z0, b.z1)) return false; }
      return true;
    };
    let checked = 0;
    for (const [k, t] of Object.entries(man.tiles)) { if (!inBounds(t)) throw new Error('placements out of bounds in tile ' + k); checked++; }
    // pumpLoad against the real manifest loads only camera-near tiles with real counts
    const tm2 = new S.TileManager({ budgetMs: 100 });
    tm2.setCamera(0, 0, 3000);
    tm2.pumpLoad((gx, gy) => man.tiles[gx + ',' + gy] ?? { buildings: [], parked: [], markers: [], pois: [], counts: { buildings: 0, parked: 0, markers: 0, pois: 0 } });
    const loadedBuildings = [...tm2.tiles.values()].reduce((n, t) => n + (t.objects?.counts?.buildings ?? 0), 0);
    assert(loadedBuildings > 0, 'no buildings loaded around camera');

    return { ok: true, stats: tm.statsSnapshot(), planTotal, zonesA: zones, manifest: { tiles: checked, buildings: man.counts.buildings, parked: man.counts.parked, pois: man.counts.pois, cameraBuildings: loadedBuildings } };
  });
  console.log('streaming verification:', JSON.stringify(result, null, 1));
  await b.close();
  process.exit(result.ok ? 0 : 1);
})().catch((e) => { console.error('FAIL', e.message); process.exit(1); });