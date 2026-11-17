// Zone A minimap tile renderer — rasterizes vendor/map.js into 128 PNGs under
// /minimap/tile_{gx}_{gy}.png (512 px tiles matching the 512 m streaming grid).
// No external image dependencies; PNG encoded with zlib + CRC32.
import { pathToFileURL } from 'url';
import path from 'path';
import fs from 'fs';
import zlib from 'zlib';

const root = 'C:/Users/User4/Downloads/BAMBai';
const m = await import(pathToFileURL(path.join(root, 'vendor/map.js')).href);

const TILE = 512;
const B = m.n ?? m.A;                       // BOUNDS {minX,maxX,minZ,maxZ}
const GX0 = Math.floor(B.minX / TILE), GX1 = Math.floor(B.maxX / TILE);
const GY0 = Math.floor(B.minZ / TILE), GY1 = Math.floor(B.maxZ / TILE);
const W = (GX1 - GX0 + 1) * TILE, H = (GY1 - GY0 + 1) * TILE;
const sx = W / (B.maxX - B.minX), sy = H / (B.maxZ - B.minZ);   // px per metre
const px = (x) => Math.round((x - B.minX) * sx);
const pz = (z) => Math.round((z - B.minZ) * sy);
const rgba = Buffer.alloc(W * H * 4);
const put = (x, y, c) => { if (x < 0 || y < 0 || x >= W || y >= H) return; const i = (y * W + x) * 4; rgba[i] = c[0]; rgba[i + 1] = c[1]; rgba[i + 2] = c[2]; rgba[i + 3] = 255; };
const fillRect = (x0, y0, x1, y1, c) => { for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) put(x, y, c); };
const fillCircle = (cx, cy, rx, ry, c) => { const x0 = Math.floor(cx - rx), x1 = Math.ceil(cx + rx), y0 = Math.floor(cy - ry), y1 = Math.ceil(cy + ry); const r2x = 1 / (rx * rx), r2y = 1 / (ry * ry); for (let y = y0; y <= y1; y++) { const dy = (y - cy) * (y - cy); const h = rx * Math.sqrt(Math.max(0, 1 - dy * r2y)); for (let x = Math.ceil(cx - h); x <= Math.floor(cx + h); x++) put(x, y, c); } };
const fillPolygon = (pts, c) => {
  if (pts.length < 3) return;
  let ymin = Infinity, ymax = -Infinity;
  for (const [, y] of pts) { if (y < ymin) ymin = y; if (y > ymax) ymax = y; }
  for (let y = Math.max(0, Math.floor(ymin)); y <= Math.min(H - 1, Math.ceil(ymax)); y++) {
    const xs = [];
    for (let i = 0; i < pts.length; i++) {
      const [x1, y1] = pts[i], [x2, y2] = pts[(i + 1) % pts.length];
      if ((y1 <= y && y2 > y) || (y2 <= y && y1 > y)) {
        const t = (y - y1) / (y2 - y1);
        xs.push(x1 + t * (x2 - x1));
      }
    }
    xs.sort((a, b) => a - b);
    for (let i = 0; i + 1 < xs.length; i += 2) for (let x = Math.ceil(xs[i]); x <= Math.floor(xs[i + 1]); x++) put(x, y, c);
  }
};
const strokeSegment = (x1, z1, x2, z2, w, c) => {
  const ax = px(x1), ay = pz(z1), bx = px(x2), by = pz(z2);
  const dx = bx - ax, dy = by - ay, len = Math.hypot(dx, dy);
  if (len < 1) return;
  const nx = -dy / len, ny = dx / len, r = Math.max(1, (w / 2) * sx);
  fillPolygon([[ax + nx * r, ay + ny * r], [bx + nx * r, by + ny * r], [bx - nx * r, by - ny * r], [ax - nx * r, ay - ny * r]], c);
};

const C_LAND = [21, 20, 28], C_GROUND = [26, 25, 34], C_WATER = [22, 50, 74], C_ROAD = [45, 45, 56], C_BUILD = [52, 52, 64], C_POI = [255, 90, 31];
fillRect(0, 0, W - 1, H - 1, C_LAND);

// West of the city edge is sea/void (matches "no colliders, nothing drives there").
const SEA_X = px(-1900);
fillRect(0, 0, Math.max(0, SEA_X), H - 1, C_WATER);

// Lake polygon (Retibandar)
if (m.i?.poly?.length > 2) fillPolygon(m.i.poly.map(([x, z]) => [px(x), pz(z)]), C_WATER);

// Parks / gardens (rupee-raw "parks" mentioned in t object)
const PARKS = m.t?.parks;
if (Array.isArray(PARKS)) for (const p of PARKS) { if (p?.x != null) fillCircle(px(p.x), pz(p.z), (p.r ?? 8) * sx, (p.r ?? 8) * sy, [30, 44, 34]); }

// Roads (ROADS nodes + edges)
const ROADS = m.c ?? m.t?.ROADS;
if (ROADS?.nodes?.length && ROADS?.edges?.length) {
  const nodes = ROADS.nodes;
  for (const e of ROADS.edges) {
    const a = nodes[e.a], b = nodes[e.b];
    if (!a || !b) continue;
    strokeSegment(a.x, a.z, b.x, b.z, e.width ?? 6, C_ROAD);
  }
}

// Buildings (lots in `s`)
const buildings = m.s ?? [];
for (const b of buildings) fillCircle(px(b.x), pz(b.z), Math.max(1.5, b.r * sx), Math.max(1.5, b.r * sy), C_BUILD);

// POIs (major + minor)
const pois = m.o ?? m.p ?? {};
for (const [id, p] of Object.entries(pois)) fillCircle(px(p.x), pz(p.z), 3, 3, C_POI);

// --- PNG encoder ---
const crcTable = (() => { const t = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
const crc32 = (buf) => { let c = ~0; for (let i = 0; i < buf.length; i++) c = crcTable[(c ^ buf[i]) & 0xff] ^ (c >>> 8); return (~c) >>> 0; };
const chunk = (type, data) => { const len = Buffer.alloc(4); len.writeUInt32BE(data.length); const td = Buffer.concat([Buffer.from(type, 'ascii'), data]); const crc = Buffer.alloc(4); crc.writeUInt32BE(crc32(td)); return Buffer.concat([len, td, crc]); };
const encodePNG = (w, h, rgbaBuf) => {
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(w, 0); ihdr.writeUInt32BE(h, 4); ihdr[8] = 8; ihdr[9] = 6; ihdr[10] = 0; ihdr[11] = 0; ihdr[12] = 0;
  const raw = Buffer.alloc((w * 4 + 1) * h);
  for (let y = 0; y < h; y++) { raw[y * (w * 4 + 1)] = 0; rgbaBuf.copy(raw, y * (w * 4 + 1) + 1, y * w * 4, (y + 1) * w * 4); }
  const idat = zlib.deflateSync(raw, { level: 6 });
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ihdr), chunk('IDAT', idat), chunk('IEND', Buffer.alloc(0))]);
};

fs.mkdirSync(path.join(root, 'minimap'), { recursive: true });
let written = 0;
for (let gy = GY0; gy <= GY1; gy++) for (let gx = GX0; gx <= GX1; gx++) {
  const tile = Buffer.alloc(TILE * TILE * 4);
  for (let y = 0; y < TILE; y++) {
    const srcY = ((gy - GY0) * TILE + y) * W * 4;
    const srcX = (gx - GX0) * TILE * 4;
    rgba.copy(tile, y * TILE * 4, srcY + srcX, srcY + srcX + TILE * 4);
  }
  const png = encodePNG(TILE, TILE, tile);
  fs.writeFileSync(path.join(root, 'minimap', `tile_${gx}_${gy}.png`), png);
  written++;
}
console.log(`minimap tiles written: ${written} (${W}x${H} -> ${(W / TILE) * (H / TILE)})`);
