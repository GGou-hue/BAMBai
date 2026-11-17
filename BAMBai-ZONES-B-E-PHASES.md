# BAMBai — Zone B–E Build & Streaming Architecture (Phase-Out Plan)
*Prereq to any code. The map is not a scene — it is a tile dataset streamed around the camera, like Vice City's IDE/IPL pipeline. This plan gets us there.*

## Phase 0 — STATUS: DONE
- Root cause: world.removeCollider(stale groundCol) trapped addGround; boot froze at 77%.
- Fix: defensive removeCollider + safe createCollider wrapper (vehicle.js), decoration collider filter (city.js me-filter, <1.6 m slabs).
- Verified: game reaches __game and live render frames (~175 s boot).
- Perf budget NOT met yet (needs Phase 1 streaming). Regression probes GREEN: s10 12/12 side missions PASS, s11 req:koli gate PASS — zero page errors (boat.glb 404 removed from preload). Chapter cascade bug fixed (out-of-order mission completion soft-locked chapter at 5; now cascades). Exit: probe-s10 & probe-s11 both exit 0.

---

## 0. Current state (verified, not aspirational)
- **Boot**: broken — `RuntimeError: unreachable` in `rapier_wasm3d_bg-Z_KLso_L.wasm` at "Building the city" stage 77% (the stuck-at-73% bug). Cause: freshly rewritten `vehicle.js` + regenerated `map.js`/`city.js` fed degenerate geometry into Rapier; flagged by `[city] stray fill triangles dropped: 1011`. Known to the parallel session (probe-stuck.cjs, `_rapier-repro*.mjs`, `_patch-rapier-skipunmap.cjs`). **Nothing else matters until this is green.**
- **Zone A** (South Mumbai): exists — `vendor/map.js` 1.36 MB, ~3,151 footprints, OSM + fictionalized. Loads **synchronously** — the whole scene is built at once on every boot. No streaming.
- **Zones B/C/D/E**: do not exist. No extracts, no art, no tiles, no missions, no interiors.
- **Map data**: `reference/osm/mumbai/` has Zone A extracts only (q1-q5), `stage1/23/4` pipeline outputs. No Zone B–E Overpass extracts.
- **Assets**: vehicles 17 GLBs; no Zone B–E buildings/landmarks; Meera still uses `saree.glb` placeholder.

---

## Phase 0 — Stabilize (blocking everything)
**Goal:** game boots to `#game`, reaches playable on 8485 / vite, zero page errors.
1. Fix the Rapier `unreachable` (owner: parallel session). Fixes include trimesh degenerate-triangle rejection (the `stray fill triangles dropped: 1011` path must reject, not just log), collider `skipUnmap`/`unmapRemovedColliders` fix landed, boat GLB 404 resolved or guarded.
2. Verify `probe-s10` (12/12 side missions) and `probe-s11` (koli-gate) still pass on the fixed build.
3. Commit the fixed `vehicle.js`/`rapier.js`/`city.js`/`map.js` as the new Zone-A baseline.
4. Establish performance budget: cold boot ≤ 90 s on reference laptop; ≥ 40 fps Zone A on medium; WebGL2 memory < 2 GB.

**Exit test:** headless probe reaches `__game`, `__ready === true`, no pageerrors.

---

## Phase 1 — GTA-style streaming (IDE/IPL analogue) — the architectural foundation
**Goal:** load only what the camera needs; cull everything else. Like Vice City: IDE = definitions, IPL = placements, ZON = cull volumes.

### 1.1 Tile grid
- Define a **512 m grid** over the whole MMR bounding box: cols × rows. Each cell = `tile_{gx}_{gy}`.
- Zone A becomes tiles T(0,0)…T(N,M). Zones B–E are more tiles on the same grid.
- **Never instantiate a tile outside the stream radius.** Cull zones (neighborhood AABBs, e.g. `zone_c_bandra`) decide visibility + physics too.

### 1.2 "IDE" analogue — tile manifests
Per tile: `assets.json` — list of models/LODs required by that tile (buildings, props, vehicles parked, signs, clutter), texture priority, collision set. Built offline from OSM + art list.

### 1.3 "IPL" analogue — placements
Per tile: `placements.json` — transforms for every object (like Vice City `.ipl`). The current synchronous `city.js` build is refactored to: read tile manifests → place only active tiles.

### 1.4 Cull zones
Named AABBs (e.g., `zone_a_fort`, `zone_b_matunga`, `zone_d_sewri`) used for:
- occlusion culling (don't render what's behind a wall),
- physics activation (only active tiles get Rapier bodies),
- audio (only active ambient sets).

### 1.5 Streaming manager
- `TILE_RADIUS = 1.5 tiles` (~800 m) around player loads; hysteresis prevents thrash.
- LOD swap: LOD0 (near) → LOD1 (mid, simplified) → LOD2/impostor (far, billboards/proxy).
- Unload beyond radius + 1 tile, release geometries/textures/colliders.
- Budget: streaming budget per frame ≤ 4 ms; texture upload queue; async GLTF+KTX2 decode (DRACO optional).

### 1.6 Minimap streaming
- Per-tile pre-rendered 512×512 minimap, composited client-side (cached).

### 1.7 Implementation checklist
1. `vendor/streaming.js` — TileManager (loads/unloads by distance; exposes `setCamera`, `onTeleport`).
2. `vendor/city.js` refactor — replace monolithic build with per-tile build; keep current placements but bucket by tile. **Execution spec: `docs/CITY-TILE-REFACTOR.md` — five staged steps (index pass → collider partition → build split → renderer rewire → budgets), based on traced evidence from the shipped bundle. Blocked on parallel session's `city.js` lane or their commit.**
3. `assets.json`/`placements.json` generators in `reference/osm/` (extend existing stage1→4 pipeline).
4. Cull-zone table in `vendor/zones.js`.
5. HUD/debug: show loaded tiles + colliders + frame cost.
6. Convert Zone A first (same data, now streamed) — prove boot < 30 s and 60 fps.
7. Regression probes: boot < 30 s, no missing-collider holes, mission POIs reachable.

**Exit test:** boot → interactive in < 30 s; walk Fort→Marine Drive: tiles load/unload; frame cost stable; no physics gaps.

## Phase 1 — STATUS (verified live 2026-11-18)
1. `vendor/streaming.js` — **DONE** (512 m tile grid, hysteresis 1.6/2.6 tiles, LOD0–3 by distance, 14 cull zones, 4.5 ms/frame budget, stats, ZONE_PLAN mission distribution)
2. `vendor/city.js` per-tile refactor — **PENDING** (parallel session's lane; renderer still builds synchronously ~175 s)
3. Manifest generators — **DONE** (`reference/osm/tile-manifest.mjs` → `reference/osm/tiles/zone-a-manifest.json`: 128 tiles, 2,905 buildings, 1,454 parked, 64 markers, 48 POIs; all placements verified in-bounds; camera-tile loads 862 buildings)
4. Cull-zone table — **DONE** (14 zones A/B/C/D/E in `streaming.js`, logged in-game)
5. HUD/debug — **PARTIAL** (`[stream]` stats logged in dev console; no on-screen widget yet)
6. Zone A streamed conversion — **PARTIAL / SHADOW MODE** (TileManager live in runtime: manifest fetched, camera-tracked, `[stream]` logs tile loads)
7. Regression — **PASS** (probe-streaming extended with manifest roundtrip + AABB in-bounds validation; s10/s11 still exit 0 with instrumentation)

**1.6 minimap streaming:** **DONE** — `reference/osm/render-minimap.mjs` rasterizes vendor/map.js (land/sea/lake/roads/buildings/POIs) into 128 real 512px PNG tiles under `/minimap/` (0.9 MB total), matching the streaming grid exactly; `minimapUrl()` points at them; tiles verified served over HTTP 8485 (HTTP 200, valid PNG signature) and `probe-streaming` passes.

---

## Phase 2 — Zone B (Central Line: Dadar → Sion → Kurla)
**STATUS 2026-11-18: raw extract DONE — corridor acquired from Geofabrik Western Zone pbf (212 MB) via osmium two-pass:
- reference/osm/zoneb/corridor-highways.json — 410,901 nodes, 24,137 ways (highway+building+green)
- reference/osm/zoneb/corridor-buildings.json — 71,034 building ways (out geom format)
- reference/osm/zoneb/corridor-green.json — 3,845 green/water ways
- stage-1 dry-run on extended bbox (N 19.10, E 72.89): 21,364 highway ways classified (1,708 arterial, 3,064 main, 11,571 local, 5,021 service); Sion Flyover lands at game coords ≈(1923, −6750), north of current map edge — exactly the gap Zone B needs.
- Existing Zone A files untouched (parallel session's in-flight map regen stays intact); integration into map.js pending their commit/hand-off — merge zoneb/ inputs into stage1/23/4 as a new generated file, do NOT overwrite committed zone A artifacts.
Route: Dadar Chowpatty → Dadar Market → Matunga tenements → Sion flyover → Kurla slums → Kurla station.
Art: Dadar Chowpatty beachfront, Dada Market, Matunga timber market, Sion flyover, Kurla rail yard, Mashak soap factory.
Interiors: Dadar station, Matunga market shed, Kurla MLC yard.
OSM: Overpass extract (extend `reference/osm/` stage2/3/4 for the Central Line corridor).
Missions re-assigned to Zone B (see §5 distribution table).

## Phase 3 — Zone C (Western: Bandra → Worli → Sea Link)
**STATUS 2026-11-18: raw extract DONE — Western Zone pbf already contains the full corridor (it's the same source used for Phase 2):
- corridor-highways.json: Bandra 134, Worli 70, Sea Link 72, Linking Road 46, Bandstand 14, Bandra Station 7, Mahim 35, Khar 32
- corridor-buildings.json: Bandra 1,328, Worli 48, Linking Road 10, Bandstand 12, Phoenix Mall 16, Mahim 158
- Integration blocked identically to Phase 2 (needs parallel session's map.js regen to merge + rebuild before Zone C is playable); art still uncommissioned (Bandra Bandstand, taxi stand, Sea Link approach, Phoenix Mall ext)
Route: Bandra Bandstand → Worli Sea Face → Sea Link → Bandra skyscrapers (Linking Road) → Phoenix Mall.
Art: Bandra Taxi stand, Bandra Bandstand, Worli Sea Face, Sea Link approach, Phoenix Mall.
Interiors: Bandra police station, mall, Sea Link maintenance shed.
Missions re-assigned to Zone C (see §5).

## Phase 4 — Zone D (Harbour: Chembur → Wadala → Sewri)
**STATUS 2026-11-18: raw extract DONE — reference/osm/zoned/ (committed):
- corridor-highways.json: 303,798 nodes, 18,039 highway ways (Chembur 138, Deonar 27, Govandi 22, Mankhurd 40, Trombay 58, Sewri 34, Wadala 10, Mahul 63, Chembur Station 5, Chunabhatti 7)
- corridor-buildings.json: 43,160 building ways (Chembur 110, Wadala 74, Mahul 14, Deonar 12, Sewri 2, Chunabhatti 2, Anik 20)
- corridor-green.json: 2,629 green/water ways
- Overpass unreachable — Geofabrik Western Zone pbf (212 MB) + Python osmium two-pass used instead
- Earlier Zone B corridor extract (reference/osm/zoneb/) already covers Chembur/Sewri/Wadala partially (74/31/10 highways); zoned/ covers the full Harbour corridor including Deonar/Govandi/Mankhurd/Trombay which the Zone B extract missed
- Integration unchanged: blocked on the same parallel-session map regen as Phases 2/3 (ref/osm/zoneb+zoned merge into stage1/23/4 then rebuild map.js); art uncommissioned
Route: Sewri jetty → Wadala East → Chembur refinery → Deonar dumping yard → Chembur village.
Art: Chembur refinery, Wadala wholesale market, Sewri jetty, Deonar dumping yard, Chembur masjid.
Interiors: Sewri police outpost, refinery canteen, market godown.
Missions re-assigned to Zone D (see §5).

## Phase 5 — Zone E (Thane → Belapur → MIDC/Kalyan)
**STATUS 2026-11-18: raw extract DONE — reference/osm/zonee/ (committed; corrected bbox covers Navi Mumbai rail corridor):
- corridor-highways.json: 642,757 nodes, 31,256 highway ways (Thane 203, Vashi 81, Belapur 127, MIDC 73, Ghodbunder 77, Airoli 64, Kalwa 49, Mumbra 37, Kharghar 24, Turbhe 58, Sanpada 36)
- corridor-buildings.json: 66,230 building ways (Thane 3,060, Ghodbunder 52, Airoli 49, Belapur 44, Kharghar 37, Mumbra 19, Kalwa 12, Vashi 18, Sanpada 10, Turbhe 10)
- corridor-green.json: 5,756 green/water ways
- Overpass unreachable — same Geofabrik Western Zone pbf + Python osmium two-pass as Phases 2/3/4
- Integration identical: blocked on parallel-session map regen (zoneb+zoned+zonee merge into stage1/23/4 -> map.js), art uncommissioned
Route: Thane station → Ghodbunder road → MIDC Kalyan → Belapur CBD → Navi Mumbai SEZ.
Art: Thane station, Ghodbunder flyover, MIDC Kalyan, Belapur CBD, Belapur nodes.
Interiors: Thane civil hospital, MIDC factory office, Belapur SEZ lobby.
Missions re-assigned to Zone E (see §5).

---

## §5. Mission & content distribution (48 core + 12 side, evenly)
*Current missions are all authored against Zone A stand-ins; after each zone lands, its missions are re-pointed to real zone POIs.*

| Zone | Core missions | Side missions | Landmarks | Interiors |
|---|---|---|---|---|
| **A — South Mumbai** | 12 | 4 | Backbay, Retibandar creek, Fort, CSMT, Mori Galli, Backbay, Moti Haar, Dadhni Monastery | police HQ, hospital, PG, lift-house, press |
| **B — Central Line** | 9 | 2 | Dadar Chowpatty, Currey Road, Matunga tenements, Sion flyover, Kurla slums | Dadar station, Matunga market shed, Kurla yard |
| **C — Western** | 9 | 2 | Bandra Bandstand, Worli Sea Face, Sea Link, Bandra Taxi stand, Phoenix Mall | Bandra police station, mall, Sea Link shed |
| **D — Harbour** | 9 | 2 | Sewri jetty, Wadala East, Chembur refinery, Deonar dumping yard, Chembur | Sewri outpost, refinery canteen, market godown |
| **E — Thane/Belapur** | 9 | 2 | Thane station, Ghodbunder, MIDC Kalyan, Belapur CBD, Navi Mumbai SEZ | Thane civil hospital, MIDC office, SEZ lobby |

### Assignment by story geography (proposed — to be ratified)
- **Zone A (12)**: Ch1 (Body at Backbay + The Drum + Eleven After Eleven), Ch2 (Paper Trails), Ch3 (Eleven After Eleven), Ch4 (The Harbour Doesn't Sleep), Ch9 (The Burning Press), Ch10 (The Other Side of the City), Ch16 (Internal Affairs), Ch17 (The Family Man), Ch19 (The City on Record), Ch20 (The City Keeps Secrets).
- **Zone B (9)**: Ch5 (The Match Fix), Ch6 (The Harbour War → truck-yard switch), Ch7 (Platform Six), Ch8 (The Western Ledger), Ch12 (Thane: The Invisible Border), Ch13 (The Last Train), Ch14 (The MIDC Night Shift), Ch17 (warehouse district re-point), Ch18 (Dead Drop).
- **Zone C (9)**: Ch2 (western flank variant), Ch4 (Bandra variant), Ch6 (Bandra link-road delivery), Ch8 (Bandra branch), Ch9 (press burn re-point), Ch10 (Bandra re-point), Ch16 (Bandra police station), Ch17 (sea-facing mansion), Ch20 (Sea Link finale set-piece).
- **Zone D (9)**: Ch1 (harbour variant), Ch4 (Sewri jetty body), Ch5 (harbour fix), Ch6 (Peg Truck → harbour), Ch7 (rail yard re-point), Ch10 (Sewri re-point), Ch13 (Sewri departure), Ch17 (harbour mansion), Ch18 (Wadala drop).
- **Zone E (9)**: Ch11 (The Stay Order → Thane), Ch12 (Thane border), Ch14 (MIDC Kalyan), Ch15 (The Harbour Beyond → Belapur), Ch16 (procedural re-point), Ch17 (Belapur mansion), Ch18 (SEZ dead drop), Ch19 (Belapur papers), Ch20 (MIDC finale set-piece).

**Side missions** (12) distribute 4/2/2/2/2 across A/B/C/D/E. **Koli Myths** (Grandma Bai) stays on the Moti Haar promenade (Zone A) — it gates the harbour access for all zones.

---

## §6. Distribution of everything else
- **Vehicles** (17): A: 8 owned GLBs (sedan/auto/scooter/tanker/bus/…); B: bus (Matunga), tanker; C: taxi/sports; D: tanker/garbage; E: schoolbus/ambulance/towtruck.
- **Audio**: Zone A = full 7 stations + bulletins; Zones B–E = zone-specific ambient + bulletin channels (Mombra Passage for E, Central Line for B…).
- **Characters/NPCs**: Zone A full cast; B–E = new zone NPCs (Raju (Bench), Chaitanya (Shopkeeper)…) + reused mob across zones.
- **Minimap/satellite**: per-tile pre-render; full MMR overview for the routes map; cull zones per neighborhood.

---

## §7. Implementation order (with effort & dependencies)
| Step | Work | Est. | Depends on | Owner |
|---|---|---|---|---|
| P0 | Fix boot crash (Rapier unreachable) | 1–3 d | parallel session | parallel session |
| P1.1 | Tile grid + manifests + streaming manager | 1–2 w | P0 | engine |
| P1.2 | Refactor `city.js` monolith → per-tile builds | 1–2 w | P0 | engine |
| P1.3 | Zone A converted to streamed tiles; LOD + cull zones | 1 w | P1.1 | engine |
| P1.4 | Regression probes + perf budget enforcement | 3 d | P1.3 | QA |
| P2 | Zone B extract + art + tiles + mission re-points | 3–4 w | P1.4 | engine/maps |
| P3 | Zone C extract + art + tiles + missions | 3–4 w | P2 | engine/maps |
| P4 | Zone D extract + art + tiles + missions | 3–4 w | P3 | engine/maps |
| P5 | Zone E extract + art + tiles + missions | 3–4 w | P4 | engine/maps |
| P6 | Interiors per zone (3–4 each) | 2 w | P2–P5 | art/engine |
| P7 | Distribution of side missions + NPC ecosystem | 1 w | P2–P5 | story |

**Do not run Zone B–E builds on the current synchronous loader.** That path already produces 90+ s boots and crashes. Streaming is the prerequisite, not a nice-to-have.

---

## §8. Explicit non-goals (this plan)
- No Vice City content copy (assets, code, map data, tuning numbers).
- No Zone B–E code before P0 is green.
- No "load everything then hide it" approach — that defeats the streaming point.
- No changes to parallel session's `reference/osm/*` without their sign-off.
