# BAMBai — `city.js` Per-Tile Conversion: Refactor Specification
*Phase 1.7 deliverable. Written from direct inspection of the shipped bundle. Executes the "GTA-style IDE/IPL streaming" design for Zone A without re-doing the build from scratch.*

## Why this exists
Phase 1 delivered the streaming engine (`vendor/streaming.js`), the tile manifest (`reference/osm/tiles/zone-a-manifest.json`), cull zones and real minimap tiles. Zone A still builds **synchronously** (~175 s boot). The missing 20% is the `city.js` conversion: split the monolithic build into per-tile batches the renderer consumes incrementally, so far tiles cost nothing until approached.

**Do not attempt** a blind rewrite. The file is a 400 KB minified, parallel-session codebase with uncommitted in-flight work adjacent to it. The split below is structural, staged and reversible.

## Observed build pipeline (from boot logs + code inspection)
| Phase | Log marker | Time | What runs |
|---|---|---|---|
| Preload | `[trace] phase models @22s` | ~22 s | GLB/KTX2 preload (library + city models) |
| City build | `[trace] phase city @133s` | ~111 s | `buildCity` — **the bottleneck** |
| People/crowds | `[trace] phase people @154s` | ~21 s | NPC bake (`farcrowd`, impostors) |
| Systems | `[trace] phase systems @161s` | ~7 s | city-life/economy/activities hooks |
| Warmup | `[trace] phase warmup @176s` | ~14 s | shader/program compile, reflection probe |

`buildCity` works in **1,316 chunks** (log: `1316 chunks, 10456k static tris, 31644 trees, 19353 dressing props, 5546 light pools, 34008 colliders`). It returns an object with `.update(dt, cameraPos)` and is parked on `window.__city`.

## Exactly what `buildCity` builds (observed, in order)
1. **Road network** — builds asphalt/carriageway geometry + curbs from `t.ROADS` (nodes/edges/widths)
2. **Building lots** — ~3,096 lots from `m.s` (positions + radius + depth), each becomes mesh + collider
3. **Trees** — ~31,644 placed via procedural clearance (`Tn(…)` seed hash), cleared off roads/buildings/poles (logs: "tree clearance: N moved off poles")
4. **Dressing props** — ~19,353 tables/chairs/stalls/lamps/bollards with ground-snap
5. **Light pools** — ~5,546 illuminated areas (additive instanced quads)
6. **Grass lawn** — 495,269 cells rasterized to a data texture (skipped cells logged)
7. **Minimap-like ground decals** — 26,503 decal instances in 34 atlases
8. **Signage / shop signs / interiors** — materials index (`material236` etc.) used by `city.js` placement pass
9. **Far chunks batching** — "W4: N far chunks batched into M draws" — an LOD batching step already exists

## The conversion (staged, reversible)

### Step 1 — Extract per-tile placement descriptors (no render change)
Add `const tileOf = (x,z) => ({ gx: Math.floor(x/TILE), gy: Math.floor(z/TILE) })` helper and run once after placement: bucket **blocks** (buildings `s`), **trees** (`B`), **props** (`B` dressing), **light pools** (`B` light), **decals** into `tiles: Map<tileKey → {chunks[], trees[], props[], pools[], colliders[]}>`. Emit as diagnostic (console + `window.__tileIndex`). Cost: one pass. **No rendering change.**

### Step 2 — Gate collider creation by tile (collision correctness first)
Move building collider creation into the per-tile bucket loop. Player spawn tile + neighbors must collide before spawn; far tiles get colliders on first approach (guard against missing-collider fall-through with a `?nocatch=1` console-warn fallback that logs an error instead of a crash).

### Step 3 — Split `buildCity` into `buildSpawnTile` + `buildTile` + `streamTiles`
- `buildSpawnTile(spawnDistrict)` — ground slab, roads within spawn AABB, spawn building + hot-post colliders only
- `buildTile(gx, gy)` — road/curb vertices for that tile, building meshes + colliders for lots whose foots intersect the tile, trees/props/light pools/decals assigned to it
- `streamTiles(camera)` — called per frame (or on teleport): build tiles inside radius (budget: 1 tile per frame or 4 ms, whichever first), unload beyond radius (dispose geometry + collider handles)

### Step 4 — Renderer
`r.renderer.setAnimationLoop` already runs `city.update(dt, camPos)`. Replace the monolithic build with: spawn tile now (player spawns ~5–10 s in), then flood remaining tiles over idle frames. `window.__tiles.pumpLoad` already loads near tiles from the manifest — wire it as the per-frame cost limiter (reuse `MAX_STREAM_MS`).

### Step 5 — Budgets & verification
- Target: `__ready` within ~40 s on the reference laptop (spawn tile + nearest LOD0 only)
- LOD: LOD0 near (r ≤ 180 m), LOD1 mid (r ≤ 480 m, simplified), LOD2 impostor (r ≤ 900 m)
- Probes: boot → `__ready`; walk Fort→Marine Drive; check colliders loaded per tile; check no missing-collider fall-through; check `?.q=lite` integrity
- Report per-tile build timings (console `[tile] gx,gy built in Xms`) — feed back into tile budget tuning

## What already exists that this reuses
| Needed | Exists today |
|---|---|
| 512 m grid + tile keys | `vendor/streaming.js` (`cellOf`, `tileOf`, `tileAABB`) |
| Placement manifest | `reference/osm/tiles/zone-a-manifest.json` (128 tiles; buildings 2,905, parked 1,454, markers 64, POIs 48) |
| Cull zones | `CULL_ZONES` in `streaming.js` (14 zones, A–E) |
| Minimap tiles | `/minimap/tile_{gx}_{gy}.png` (128 real PNGs) |
| Streaming budget | `TileManager.pumpLoad` + `MAX_STREAM_MS` |
| LOD ladder | `LOD_LADDER` in `streaming.js` |
| Chapter window concept | `staged-loader.js` Ch.1 active/Ch.2 ready/locked previous (already used for slides) |

## Risk register (and mitigation)
| Risk | Mitigation |
|---|---|
| Shared-lane collision with parallel session's city.js edits | **They must merge/rebase first** or hand the lane over. Do not power through. |
| Collider hole in player's path | Spawn tile always builds colliders first; warn on missing collider |
| Frame spikes from tile builds | 4 ms/frame cap in `TileManager.pumpLoad`; unload beyond radius |
| Trees/pools pop-in | Build whole tile atomically (trees+props+pools together), not per-object |
| Minimap stale | Re-render tile on demand (tiles are PNG files; or draw from placement data client-side — trivial) |
| Warmup/shader compile | Pre-compile materials for spawn tile during Tier 2 (loadTier2 already warms some) |

## Effort estimate (revised honestly)
- Step 1 (index pass, no render change): 1–2 h
- Step 2 (collider partition): 3–4 h + 2–3 boot cycles (~175 s each)
- Step 3 (build split): 6–8 h + 5–8 boot cycles
- Step 4 (renderer rewire): 2 h + 2–3 boot cycles
- Step 5 (probes/budgets): 2–3 h
**Total: ~2–3 engineer-days of focused work**, not a weekend. The trap is Step 3: it is localized but touches the heart of the city builder.

## Decision needed
1. **Parallel session merges/commits** current `city.js` work (their lane) — then Step 1–5 execute.
2. Or they **hand me the lane** for a 1-week sprint to execute this spec end to end.
Without (1) or (2), 1.7 is permanently blocked and must stay shadow-mode.