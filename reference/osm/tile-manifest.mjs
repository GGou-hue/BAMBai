// Zone A tile manifest generator — GTA-style IDE/IPL analogue.
// Reads the game's own map.js (which imports only geo.js) and buckets all
// static placements into 512 m tiles across the BOUNDS.
// Output: reference/osm/tiles/zone-a-manifest.json  (assets.json + placements
// are merged into one file for simplicity; schema documented in
// BAMBai-ZONES-B-E-PHASES.md §Phase 1.2/1.3)
//
//   node reference/osm/tile-manifest.mjs
import { pathToFileURL } from 'url';
import { fileURLToPath } from 'url';
import path from 'path';
import fs from 'fs';

const root = 'C:/Users/User4/Downloads/BAMBai';
const mapUrl = pathToFileURL(path.join(root, 'vendor/map.js')).href;
const m = await import(mapUrl);

const B = m.n ?? m.A;
if (!B) { console.error('BOUNDS export not found'); process.exit(1); }
const { TILE_SIZE } = await import(pathToFileURL(path.join(root, 'vendor/streaming.js')).href);
const cellOf = (v) => Math.floor(v / TILE_SIZE);
const cellCenter = (g) => g * TILE_SIZE + TILE_SIZE / 2;

const gx0 = cellOf(B.minX), gx1 = cellOf(B.maxX), gy0 = cellOf(B.minZ), gy1 = cellOf(B.maxZ);
const tiles = new Map();
const tileKey = (gx, gy) => gx + ',' + gy;
const tileOf = {};
for (let gy = gy0; gy <= gy1; gy++) for (let gx = gx0; gx <= gx1; gx++) {
  tileOf[tileKey(gx, gy)] = { gx, gy, x0: gx * TILE_SIZE, z0: gy * TILE_SIZE, x1: (gx + 1) * TILE_SIZE, z1: (gy + 1) * TILE_SIZE, buildings: [], parked: [], markers: [], props: [], pois: [], counts: {} };
  tiles.set(tileKey(gx, gy), tileOf[tileKey(gx, gy)]);
}

const push = (fn, x, z) => {
  const gx = cellOf(x), gy = cellOf(z);
  const t = tiles.get(tileKey(gx, gy));
  if (t) fn(t, { x: +x.toFixed(2), z: +z.toFixed(2) });
};

// Buildings (lots)
const buildings = m.s ?? [];
for (const b of buildings) push((t, p) => { t.buildings.push(+p.x.toFixed(2), +p.z.toFixed(2), +b.r.toFixed(3), +b.depth.toFixed(3)); }, b.x, b.z);
// Parked vehicles (PARKING)
const parked = m.a ?? [];
for (const p of parked) push((t, pos) => { t.parked.push(+pos.x.toFixed(2), +pos.z.toFixed(2), +p.ry.toFixed(4), p.kind); }, p.x, p.z);
// Street/intersection markers
const markers = m.r ?? [];
for (const p of markers) push((t, pos) => { t.markers.push(+pos.x.toFixed(2), +pos.z.toFixed(2), +p.ry.toFixed(4), +p.w.toFixed(2)); }, p.x, p.z);
// POIs (major + minor)
const pois = m.o ?? m.p ?? {};
for (const [id, p] of Object.entries(pois)) push((t, pos) => { t.pois.push(id, Math.round(pos.x * 100) / 100, Math.round(pos.z * 100) / 100); }, p.x, p.z);

const manifest = {
  version: 1,
  tileSize: TILE_SIZE,
  zone: 'A',
  bounds: B,
  grid: { gx0, gx1, gy0, gy1 },
  generated: new Date().toISOString(),
  counts: {},
  tiles: Object.fromEntries([...tiles.entries()]),
};
for (const t of tiles.values()) {
  t.counts = {
    buildings: t.buildings.length / 4,
    parked: t.parked.length / 4,
    markers: t.markers.length / 4,
    pois: t.pois.length / 3,
  };
  manifest.counts.buildings = (manifest.counts.buildings ?? 0) + t.counts.buildings;
  manifest.counts.parked = (manifest.counts.parked ?? 0) + t.counts.parked;
  manifest.counts.markers = (manifest.counts.markers ?? 0) + t.counts.markers;
  manifest.counts.pois = (manifest.counts.pois ?? 0) + t.counts.pois;
}

fs.mkdirSync(path.join(root, 'reference/osm/tiles'), { recursive: true });
const outPath = path.join(root, 'reference/osm/tiles/zone-a-manifest.json');
const stats = fs.statSync ? null : null;
fs.writeFileSync(outPath, JSON.stringify(manifest));
const kb = (fs.statSync(outPath).size / 1024).toFixed(0);

// Summary for stdout
const sizes = [...tiles.values()].map(t => t.counts.buildings).sort((a, b) => b - a);
console.log('grid:', gx0, '..', gx1, 'x', gy0, '..', gy1, '->', tiles.size, 'tiles');
console.log('counts:', JSON.stringify(manifest.counts));
console.log('densest tiles (buildings):', sizes.slice(0, 5).join(', '));
console.log('empty tiles:', [...tiles.values()].filter(t => t.counts.buildings + t.counts.parked + t.counts.pois + t.counts.markers === 0).length, '/', tiles.size);
console.log('written', outPath, kb + ' KB');
