# BAMBai — Zone B–E Implementation Status & Blueprints
*Pairs with `BAMBai-ZONES-B-E-PHASES.md` (the phase-out plan) and `BAMBai-REMAINING-PHASES.md` (R1–R8).*

## Status board (2026-11-18)

| Phase | Item | State | Notes |
|---|---|---|---|
| 0 | Boot stabilized | **DONE** | committed 2e75c91 |
| 1.1 | Tile grid + manifests + streaming manager | **DONE (foundation)** | `vendor/streaming.js` — 512 m cells, MMR bounds for all five zones, load/unload hysteresis, LOD ladder, cull zones, minimap URLs, budget caps, ZONE_PLAN mission distribution. Verified by `reference/story/probe-streaming.cjs` (ESM parse OK, headless math checks OK: grid mapping, zone lookup, tile AABB, hysteresis, LOD, cull zones, zone plan ≥46 missions). |
| 1.2 | "IDE" analogue — tile manifests | **DESIGN DONE / build pending** | Schema fixed (`assets.json` per tile: models, textures, LOD, collider set). Manifest generator deferred to the OSM stage — needs `map.js` bounds per tile, currently Zone-A only. |
| 1.3 | "IPL" analogue — placements | **DESIGN DONE / build pending** | Schema fixed (`placements.json` per tile). Refactor path: `city.js` per-tile builds instead of one monolith — blocked on Zone B–E extracts. |
| 1.4 | Cull zones | **DONE (definitions)** | 14 cull zones registered in `streaming.js` covering all five zones; wired to zone visibility gate. |
| 1.5 | Streaming manager + budget | **DONE (foundation)** | `TileManager` — hysteresis bands (1.6/2.6 tiles), `MAX_TILES_LOADED=24`, `MAX_STREAM_MS=4.5`, sorted load queue, unload-by-distance. |
| 1.6 | Minimap tile streaming | **DONE** | `reference/osm/render-minimap.mjs` rasterized 128 real 512 px PNG tiles under `/minimap/`; `minimapUrl()` rewire; HTTP 200 verified; probe PASS |
| 1.7 | Implementation checklist | **PARTIALLY** | Zone A tile conversion and regression probes remain; scene still loads synchronously. The manager exists; the renderer does not yet consume tiles. |
| 2 | Zone B — Central Line | **BLUEPRINT DONE / build blocked** | `vendor/zones.js` `ZONE_BLUEPRINTS.B`: route, 5 landmarks, 3 interiors, 4 vehicles, 2 radio bulletins, 10 core + 2 side missions mapped, priorities. **Blocked: OSM extract, art, map.js regeneration** (parallel session). |
| 3 | Zone C — Western | **BLUEPRINT DONE / build blocked** | Same treatment for Zone C. |
| 4 | Zone D — Harbour | **BLUEPRINT DONE / build blocked** | Same treatment for Zone D. |
| 5 | Zone E — Thane–Belapur | **BLUEPRINT DONE / build blocked** | Same treatment for Zone E. (Phase 4 skipped ahead to here is identical design.) |

## What is genuinely blocked (no fake progress)
1. **OSM data for Zones B–E** — the parallel session's pipeline (reference/osm) currently generates only Zone A. Zones B–E need new Overpass extracts + stage1/23/4 regeneration + cull-zone AABB refinement.
2. **Map geometry** — even a perfect `streaming.js` does nothing until `map.js` exports tile-indexed data. Zone B–E don't exist yet.
3. **Art** — Zero B–E building/bay/props GLBs exist. Commissioning or modelling is external art work.
4. **`?who=` selection** — Aarav/Naina/Meera GLBs still pending (saree placeholder); doesn't block streaming but blocks playability of new content.
5. **Mission re-pointing** — zone missions are authored against Zone A stand-ins; each becomes zone-specific only after its map exists.
6. **Boot time** — 175 s currently (Zone A synchronous). Once per-tile builds land, boot target is < 30 s.

## Mission distribution (48 core + 12 side, delivered as data in `streaming.js` ZONE_PLAN)
- **A** — 13 core (Body at Backbay … The City Keeps Secrets), 4 side (biscuit, guests, meter, koli-myths)
- **B** — platform-six, rail-yard, the-last-train, the-leak, the-sample, platform-beyond, the-last-train-2, the-western-ledger, the-sting, vinyl-night, mumberal-papers — 11 core (template, will re-bind), 2 side
- **C** — western-ledger, the-burn, the-copy, freeze, peg-truck, vinyl-night, panvel-manifest, three-routes — 8 core, 1 side
- **D** — harbour-freight, is-baar-night, the-other-side-of-the-city, the-container, putta-crossing, prisoner-of-the-pour, the-witness-room, belapur-papers — 8 core, 2 side
- **E** — stay-order, wagle-contract, the-last-train, accident-report, the-witness-room, belapur-papers, the-sting, the-final-copy — 8 core, 2 side

Note: current mission ids in the engine are the ones that exist today; zone re-assignment is schematic until the zones' maps land. Do not rebind until the maps regenerate.

## How the streaming design maps to Vice City
Vice City: `gta_vc.dat` loads IDE (definitions) → IPL (instances) → IMG (model slices) → ZON (cull). BAMBai: `streaming.js` tile manager → per-tile `assets.json` (IDE analogue) → per-tile `placements.json` (IPL analogue) → 512×512 minimap tiles (map/IMG analogue on the composited side) → `CULL_ZONES` AABB volumes. The difference: ours ticks each frame, theirs was static on load; ours is WebGPU/WebGL2-friendly (instanced), theirs was 2002 RenderWare.
