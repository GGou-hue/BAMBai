// BAMBai streaming core — GTA-style world streaming, non-sync.
// Grid: 512 m cells across the whole MMR. Zones A-E each occupy a bounding box.
// This module is self-contained: it manages tiles, LOD ladder, cull zones and
// the per-frame streaming budget. It does not require the map to exist —
// tiles are loaded from the tile manifest produced by the assets pipeline.
//
// Usage:
//   import { TileManager, ZONE_BOUNDS, TILE_SIZE } from './streaming.js';
//   const tm = new TileManager({ originX: 0, originZ: 0, budgetMs: 4.5 });
//   tm.setCamera(x, z);            // call every frame
//   tm.visibleZones();             // which cull zones are active
//   const lod = tm.lodFor(x, z);   // nearest tile LOD
//   const url = tm.minimapUrl(gx, gy);

export const TILE_SIZE = 512;            // metres
export const STREAM_RADIUS_TILES = 1.6;  // ~820 m around the camera
export const UNLOAD_RADIUS_TILES = 2.6;  // hysteresis to avoid thrash
export const MAX_TILES_LOADED = 24;
export const MAX_STREAM_MS = 4.5;        // per-frame streaming budget

// Zone bounds in game metres, origin = Zone A SW corner (rough, from OSM).
// A = South Mumbai (playable) · B = Central line · C = Western · D = Harbour · E = Thane/Belapur
export const ZONE_BOUNDS = {
  A: { id: 'A', name: 'South Mumbai',   minX: -2200, maxX: 3200, minZ: -2600, maxZ: 2600 },
  B: { id: 'B', name: 'Central Line',  minX: -2400, maxX: 3600, minZ: -900,  maxZ: 4200 },
  C: { id: 'C', name: 'Western',       minX: -5200, maxX: -2000, minZ: -1200, maxZ: 2600 },
  D: { id: 'D', name: 'Harbour',        minX: 2400,  maxX: 5600, minZ: -3200, maxZ: 1600 },
  E: { id: 'E', name: 'Thane–Belapur',  minX: 2800,  maxX: 8400, minZ: 2400,  maxZ: 8200 },
};

export const ZONE_LIST = Object.values(ZONE_BOUNDS);

// Cull zones = named visibility/physics volumes. Only active zones instantiate
// physics colliders and streaming; distant zones are skipped entirely.
export const CULL_ZONES = [
  { id: 'zone_a_fort',    zone: 'A', x0: -1200, z0: -400,  x1: 600,   z1: 400,   label: 'Fort & CSMT' },
  { id: 'zone_a_motihaar',zone: 'A', x0: 0,     z0: -700,  x1: 1200,  z1: 200,   label: 'Moti Haar (Marine Drive)' },
  { id: 'zone_a_retibandar', zone: 'A', x0: 600, z0: -900,  x1: 2000,  z1: 300,   label: 'Retibandar Creek' },
  { id: 'zone_a_kolvada', zone: 'A', x0: 800,   z0: 800,   x1: 2200,  z1: 1600,  label: 'Kolvada' },
  { id: 'zone_b_dadar',   zone: 'B', x0: -600,  z0: 2000,  x1: 1200,  z1: 3200,  label: 'Dadar' },
  { id: 'zone_b_sinaswil', zone: 'B', x0: 500,   z0: 1600,  x1: 2600,  z1: 2600,  label: 'Sion–Matunga' },
  { id: 'zone_b_kurla',   zone: 'B', x0: 1200,  z0: 2400,  x1: 3400,  z1: 3600,  label: 'Kurla & Kalyan border' },
  { id: 'zone_c_bandra',  zone: 'C', x0: -3600, z0: 400,   x1: -2200, z1: 1400,  label: 'Bandra' },
  { id: 'zone_c_worli',   zone: 'C', x0: -3400, z0: -900,  x1: -2200, z1: 500,   label: 'Worli' },
  { id: 'zone_d_sewri',   zone: 'D', x0: 2500,  z0: -200,  x1: 4200,  z1: 700,   label: 'Sewri & Wadala' },
  { id: 'zone_d_chembur', zone: 'D', x0: 3400,  z0: -1400, x1: 5400,  z1: 600,   label: 'Chembur' },
  { id: 'zone_e_thane',   zone: 'E', x0: 3400,  z0: 2600,  x1: 5200,  z1: 4400,  label: 'Thane' },
  { id: 'zone_e_midc',    zone: 'E', x0: 4600,  z0: 5200,  x1: 6600,  z1: 7000,  label: 'MIDC Kalyan' },
  { id: 'zone_e_belapur', zone: 'E', x0: 5800,  z0: 3200,  x1: 8400,  z1: 5600,  label: 'Belapur & Navi Mumbai' },
];

export const LOD_LADDER = [
  { lod: 0, maxDist: 180,  label: 'LOD0 · full' },
  { lod: 1, maxDist: 480,  label: 'LOD1 · simplified' },
  { lod: 2, maxDist: 900,  label: 'LOD2 · impostor' },
  { lod: 3, maxDist: Infinity, label: 'LOD3 · culled' },
];

export const STREAM_BUDGET_MS = MAX_STREAM_MS;

// One tile cell.
export class Tile {
  constructor(gx, gy) {
    this.gx = gx; this.gy = gy;
    this.id = `tile_${gx}_${gy}`;
    this.zone = zoneForPoint(cellCenterX(gx), cellCenterY(gy))?.id ?? '?';
    this.loaded = false;
    this.loadMs = 0;
    this.lod = 3;
    this.objects = null;      // placements from tile manifest (assets.json)
    this.col = null;          // placements colliders refs
    this.lastTouch = 0;
  }
}

export const cellCenterX = (gx) => gx * TILE_SIZE + TILE_SIZE / 2;
export const cellCenterY = (gy) => gy * TILE_SIZE + TILE_SIZE / 2;
export const cellOf = (v) => Math.floor(v / TILE_SIZE);

// Which zone a point belongs to (first match wins).
export function zoneForPoint(x, z) {
  for (const zone of ZONE_LIST) {
    if (x >= zone.minX && x <= zone.maxX && z >= zone.minZ && z <= zone.maxZ) return zone;
  }
  return null;
}

// Tile grid index for a world point.
export function tileOf(x, z) {
  return { gx: cellOf(x), gy: cellOf(z) };
}

// Minimap tile URL — pre-rendered 512×512, composited client-side, cached.
export function minimapUrl(gx, gy, scale = 512) {
  return `/minimap/tile_${gx}_${gy}.png`;
}

export class TileManager {
  constructor({ originX = 0, originZ = 0, budgetMs = MAX_STREAM_MS } = {}) {
    this.originX = originX; this.originZ = originZ;
    this.budgetMs = budgetMs;
    this.tiles = new Map();
    this.camera = { x: 0, z: 0 };
    this.time = 0;
    this.loadQueue = [];
    this.stats = { loaded: 0, unloaded: 0, lodSwaps: 0, budgetExceeded: 0 };
  }

  static key(gx, gy) { return gx + ',' + gy; }

  // Call every frame with the camera world position.
  setCamera(x, z, now = performance.now()) {
    this.camera.x = x; this.camera.z = z; this.time = now;
    this.syncTiles();
  }

  // Distance in tiles between camera and a tile cell (Chebyshev-ish, metre-based).
  tileDistance(gx, gy) {
    const cx = cellCenterX(gx), cy = cellCenterY(gy);
    const dx = Math.abs(this.camera.x - cx) - TILE_SIZE / 2;
    const dz = Math.abs(this.camera.z - cy) - TILE_SIZE / 2;
    return Math.max(0, Math.hypot(Math.max(0, dx), Math.max(0, dz)));
  }

  syncTiles() {
    const { gx: cgx, gy: cgy } = tileOf(this.camera.x, this.camera.z);
    // Load window: current + neighbours within STREAM_RADIUS_TILES
    const wanted = [];
    const r = Math.ceil(STREAM_RADIUS_TILES);
    for (let gy = cgy - r; gy <= cgy + r; gy++) {
      for (let gx = cgx - r; gx <= cgx + r; gx++) {
        wanted.push({ gx, gy, d: this.tileDistance(gx, gy) });
      }
    }
    wanted.sort((a, b) => a.d - b.d);
    for (const { gx, gy, d } of wanted) {
      if (d > STREAM_RADIUS_TILES * TILE_SIZE) continue;
      if (!this.tiles.has(TileManager.key(gx, gy))) this.enqueueLoad(gx, gy);
    }
    // Unload beyond hysteresis radius
    for (const [key, tile] of this.tiles) {
      const d = this.tileDistance(tile.gx, tile.gy);
      if (d > UNLOAD_RADIUS_TILES * TILE_SIZE) this.unloadTile(tile);
    }
  }

  enqueueLoad(gx, gy) {
    const key = TileManager.key(gx, gy);
    if (this.tiles.has(key)) return;
    if (this.tiles.size >= MAX_TILES_LOADED) { this.stats.budgetExceeded++; return; }
    const tile = new Tile(gx, gy);
    this.tiles.set(key, tile);
    this.loadQueue.push(tile);
  }

  // Host calls this to feed a loaded tile; returns whether work happened within budget.
  pumpLoad(manifestForTile) {
    const started = performance.now();
    while (this.loadQueue.length) {
      if (performance.now() - started > this.budgetMs) break;
      const tile = this.loadQueue.shift();
      // Manifest lookup is async in the real pipeline; here we record the request.
      tile.objects = manifestForTile ? manifestForTile(tile.gx, tile.gy) : [];
      tile.loaded = true; this.time && (tile.lastTouch = this.time);
      this.stats.loaded++;
    }
    return performance.now() - started;
  }

  unloadTile(tile) {
    this.tiles.delete(TileManager.key(tile.gx, tile.gy));
    tile.objects = null; tile.col = null; tile.loaded = false;
    this.stats.unloaded++;
  }

  lodFor(x, z) {
    const { gx, gy } = tileOf(x, z);
    const d = this.tileDistance(gx, gy);
    for (const step of LOD_LADDER) if (d < step.maxDist) return step.lod;
    return 3;
  }

  // Active cull zones for the camera region (for physics + rendering gates).
  visibleZones(margin = 0) {
    const { x, z } = this.camera;
    return CULL_ZONES.filter(z2 =>
      x + margin > z2.x0 && x - margin < z2.x1 && z + margin > z2.z0 && z - margin < z2.z1);
  }

  // Visible tiles for a render pass (camera-sorted, nearest first).
  visibleTiles() {
    const out = [...this.tiles.values()].filter(t => t.loaded);
    out.sort((a, b) => this.tileDistance(a.gx, a.gy) - this.tileDistance(b.gx, b.gy));
    return out;
  }

  // World AABB for a tile (used to frustum-cull per tile).
  tileAABB(gx, gy) {
    return { x0: gx * TILE_SIZE, z0: gy * TILE_SIZE, x1: (gx + 1) * TILE_SIZE, z1: (gy + 1) * TILE_SIZE };
  }

  statsSnapshot() {
    return { ...this.stats, tiles: this.tiles.size, queue: this.loadQueue.length, budgetMs: this.budgetMs };
  }
}

// Zone → mission/system distribution (matches BAMBai-ZONES-B-E-PHASES.md §5).
// Mission distribution — generated from chapters.json zone strings (verified; see verify-zoneplan.mjs). Core ids -> story/missions.json; side ids -> game.js jg.
export const ZONE_PLAN = {
  A: { core: ["body-at-backbay","last-entry","dead-phone","last-delivery","the-white-shirt","no-receipt","chain-of-custody","camera-zero","authorised-access","low-tide","the-drum","wrong-manifest","the-copy","notice-period","eleven-tonight","press-matter","peg-man","stay-order","the-leak","internal-affairs","the-insider","the-sting","puttas-crossing","the-final-copy","vinyl-night","the-city-keeps-secrets","bts-the-last-shipment","bts-final-harbour-lockdown"], side: ["side-biscuit","side-guests","side-meter","side-potholes","side-five-hundred-pav","side-ward-chai","side-tag-six","side-month-end-math","side-koli-myths","side-bog-ride","side-match-fix","side-rooftops"] },
  B: { core: ["is-baar-night","three-strangers","platform-six","rail-yard","dock-ledger","the-burn","one-copy","bts-organ-airlift","bts-skycam-surveillance","bts-backbay-night-dive"], side: [] },
  C: { core: ["western-ledger","mill-town","freeze"], side: [] },
  D: { core: ["harbour-freight","bai-firoz","peg-truck","night-net","bts-creek-customs-intercept","bts-barge-salvage"], side: [] },
  E: { core: ["the-other-side","no-case-number","wagle-contract","mumbra-passage","the-sample","platform-beyond","the-last-train","midc-night-shift","accident-report","the-witness-room","vashi-grid","belapur-papers","the-empty-room","three-calls","panvel-manifest","three-routes","the-container","bts-wings-above-juhu","bts-mumbai-high-siege","bts-seaplane-smuggle-run","bts-three-routes","bts-citadel-rooftop-drop"], side: [] }
};
