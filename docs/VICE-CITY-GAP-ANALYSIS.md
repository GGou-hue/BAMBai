# BAMBai vs. GTA Vice City — Gap Analysis & Implementation Plan
*Evidence refresh, 2026-11-18. Source: `download-GTA Vice City.zip` — 1,317,154,229 bytes, 1,520 entries, SHA-256 AF80B11EED... (as downloaded). Nothing from that archive is reused, extracted to disk, executed, or decompiled beyond reading a few text headers in memory. Architecture and publicly documented formats are fair reference; the game is not.*

## 0. What the archive actually is
- **A NoCD-cracked full bootleg** of a copyrighted commercial game — `.nfo` reads "Cracked By: gimpsRus, Released On: 9 May 2003."
- **Contents (verified)**: ~2,600 KB `gta-vc.exe` + `Mss32.dll` NoCD patch; **1,120** `.wav` (~361 MB) SFX/ambience; **90** `.mp3` (~160 MB) radio; **2** `.mpg` (~28 MB) movies; **1,552** `.col` collision archives; **33** `.ide` item definitions; **33** `.ipl` placements; **30** `.dat` configs; **1** `main.scm` (12.69 MB compiled missions); **2** `gta3.img/gta3.dir` (~330 MB model archive); **1** `cuts.img/dir` (~11.5 MB cutscenes); **66** TXD texture dictionaries; **.zon** cull/zones; **.gxt** ×5 language tables; **`.asi`** (a mod loader proxy); **.sc**, **.cfg**, **.m3d**, **.ifp**, **.raw**, **.sdt** misc; **.nfo** + crack `.dll`.
- **Security risk**: unaudited crack — we never executed it. Only in-memory headers of two text configs (`handling.cfg` field definitions) were read to verify the documented schema.
- **Legal/IP boundary (non-negotiable)**: no model, texture, audio, script, map, mission, or tuning number is copied into BAMBai. The *architecture* and the *publicly documented file formats* are reference. Everything shipping in BAMBai is original (Mumbai geography, our assets, our tuning).

## 1. Vice City's architecture (the reason it FELT huge)

### 1.1 World streaming — "the city is a database, not a scene"
`gta_vc.dat` declares load order: **IDE → IPL → COLFILE → IMG → zones**.
- **IDE** (`.ide`): item definitions — `id, model, txd, drawDistance, flags`; types `objs / tobj / car / weap / path / anim / hier / MLO`. Large objects stream in by draw distance, not by region.
- **IPL** (`.ipl`): instance placements — thousands of transforms for buildings, vegetation, debris, signs, wires.
- **COLFILE**: static collision archives.
- **ZON**: cull zones (`map.zon`, `cull.ipl`, `info.zon`) — box volumes culling/enabling neighbourhoods — a static "portal" system.
- **IMG/DIR**: RenderWare archive + directory (offset/size/name). Engine binary-searches the `.dir` and streams `.img` slices.
- Result: huge city, modest RAM, 2002 hardware.

### 1.2 Physics — `handling.cfg` (RenderWare parametric vehicle table)
Field schema verified directly from the archive (columns, not values): vehicle id (14 chars) · **fMass** (1–50000 kg) · **dimensions.x/y/z** · **centreOfMass.x/y/z** · **nPercentSubmerged** (10–120) · **fTractionMultiplier / fTractionLoss / fTractionBias** · **nNumberOfGears** (1–4) · **fMaxVelocity** (km/h) · **fEngineAcceleration** · **nDriveType (F/R/4)** · **nEngineType (P/D/E)** · brake decel · brake bias · ABS flag · steering lock · **suspension force/damping × (L/M/H)** · seat offset · **collision-damage multiplier** · monetary value · suspension travel · anti-dive · flags (bike/heli/plane/boat/bus/van) · light indices.
That table is why every VC car drove differently. It is *the* system VC still doesn't get credit for — and exactly what BAMBai lacks.

### 1.3 Ped & gang AI — data-driven
`pedgrp.dat` (groups/faction per district), `pedstats.dat` (aggression/fear/flee ranges), `ped.dat` (appearance), `weapon.dat`. Gangs keep gang memory.

### 1.4 Mission bytecode
`main.scm` — compiled script for ~50 missions + wanted/system hooks. The idiom that matters: **linear missions with branching choices + persistent world state**, trigger zones, timers, wanted-level wiring, interior/exterior swaps.

### 1.5 Audio & presentation
90 MP3s across stations with DJs/ads, 1,120 WAVs, 2 pre-rendered movies, `.gxt` language tables, `timecyc.dat` time-of-day tables, `surface.dat` surface friction, `water.dat` water planes.

## 2. Where BAMBai stands today (verified state — not aspiration)
*(Verified against the tree 2026-11-18; numbers from actual files, not the README.)*

| VC system | BAMBai status |
|---|---|
| World scale | Zone A complete (Colaba/Marine Drive/Fort/Retibandar); zones B–E data extracted & committed (`reference/osm/zoneb|zoned|zonee`), not built |
| Streaming vs monolith | **Foundation landed**: `vendor/streaming.js` (512 m MMR grid, hysteresis, LOD 0–3, 14 cull zones, 4.5 ms/frame cap, `TileManager`, `ZONE_PLAN`); zone-a tile manifest (128 tiles) + 128 real minimap PNGs (`/minimap/`) committed; boot is **~175 s synchronous** — per-tile refactor specified (`docs/CITY-TILE-REFACTOR.md`) not applied (parallel session lane; blocked) |
| Vehicle handling | Rapier SIMD rewrite landed (was crashing); **no gear/RPM, no F/R/4 split, no buoyancy, no ABS, no handling table** — tuning stubs only |
| Vehicle damage | None (no visual damage states, no repair loop) |
| Boats/aircraft | **16 GLBs missing** entirely (4 heli, 4 planes, 5 boats, 3 ships) — spawn keys wired, zero assets, spec in `docs/VEHICLE-ASSET-SPEC.md`; boat GLB 404 removed from preload |
| Pedestrians/gangs | Crowd exists; **no stats/groups/flee/aggression data**; no gang memory |
| Police/wanted | Wanted toast + challan/ad screens exist; **no pursuit or enforcement loop** (no chase AI) |
| Mission library | **69 story mission entries (12 behind-the-scenes / 57 narrative), 20 chapters, 4 protagonists, endings calculator, 12 side missions — verified end-to-end** (probes s10/s11 exit 0, zero page errors). Mission *grammar* still the same chase/avoid idiom |
| Economy | FoodDash/Ola/CashPay apps + debt ticker; **no garages, repairs, shops, lawyers, weapons chain** |
| Interiors | None (VP model: none) — no interior plugins yet |
| Audio/VO | SAPI synthetic voices (David/Zira), 30 bulletins, no music, no DJs, no human VO |
| Engine | WebGL2/WebGPU above r185; Rapier physics; **boot crash fixed** (Phase 0: stale collider `removeCollider` → `unreachable` → 73–77 % freeze; now boots, title menu, `[render]` frames, probe exit 0) |
| Narrative | **Better than VC** — branching endings, 4 leads, 20 chapters, monsoon schedule, AQI/city economy |

## 3. What BAMBai can (and should) implement — in priority order
*(No VC content is being imported. This is the "build the equivalent yourself" list.)*

**P0 — Boot stability** — ✅ DONE (crash fixed; regression probes green; boat 404 removed). Perf budget still unmet (boot ~175 s — needs Phase 1.7 per-tile refactor).

**P1 — Vehicle depth (the single highest-leverage VC trait)**
1. **Original handling-profile table** for our vehicle framework — our own numbers per class (auto-rickshaw, taxi, scooter, tanker, bus, minitruck…). Concept mirrors VC: mass, dims, CoM offset, traction split F/R/4, gears, brake bias + ABS flag, suspension travel/force, collision-damage multiplier, drive type. *Original to BAMBai; nothing derived from VC values.*
2. **Gearbox + RPM** with engine-pitch from transmission state (we already drive the engine hum through WebAudio — swap a table).
3. **Damage model** — 3 visual states + repair-shop service in CashPay loop (delamination multiplier analogue).
4. **Air/water craft** — models are the blocker (commission/procure; spec ready in `docs/VEHICLE-ASSET-SPEC.md`); engine wiring done.

**P2 — Street life**
5. **Ped stats file** — one original JSON per NPC archetype (aggression/fear/flee/wander); NPC AI reads it (mirrors `pedstats.dat` concept, original data).
6. **Gang groups** — 4–5 factions (Koli Harbour, mill-watchers, taxi co-op, Sailors & Sons, rival cops); gang memory of provocations.
7. **Police escalation** — toast exists → make it functional: wanted level builds from offences, chase AI spawns pursuit cars, challan/bribe faces via CashPay.

**P3 — Economy loop**
8. **Wallet services** — garage (repair), clinic (heal), tailor (clothes), lawyer (lawyer route), food — via phone/CashPay; debt ticker already exists as HUD.

**P4 — Streaming & scale**
9. **Zone A per-tile build in `city.js`** (Phase 1.7) — spec exists (`docs/CITY-TILE-REFACTOR.md`), blocked on parallel-session lane; this is the only path from ~175 s → <30 s boot and from one-zone → any-size city.
10. **Zones B → C → D → E** — raw OSM extracted & committed; merge into stage1/23/4 pipeline (blocked on map-regen lane + art commissions).
11. **CID: interiors** for hospital/police/bank/mansion via **portal IPLs** — direct equivalent of VC's island interiors (our own spaces, not theirs).

**P5 — Presentation**
12. **Human VO replace SAPI** (commission or better synth prompt); **2 music-licensed radio themes + DJ** (fictional station — not VC's); **lip-sync** (RMS-driven jaw morph — trivial once VO exists).
13. **Mission grammar variety** — stealth (tail/switch), heist, courier, race — reuse the existing 20-chapter arc, don't just copy chase-only.
14. **Atmosphere** — `timecyc`-analogue time-of-day lighting table (original to us); `surface.dat`-analogue grip table per material (tarmac/sand/water/wet) — small file, huge feel.

## 4. What BAMBai must NOT do
- Do **not** import VC models/textures/audio/scripts/map data — pirated.
- Do **not** run the cracked exe — unaudited binary.
- Do **not** claim "reverse-engineered from decompile" — we build original from documented concepts.
- Do **not** synthesize aircraft/ship GLBs as a placeholder (they would read as finished vehicles where they are not) — procure or commission them; keep them out until licensed.

## 5. Reality check
Vice City **feels** big because of **density + streaming + audio + 40 tuned vehicle profiles** — not polygon count. BAMBai already beats it on narrative, UI breadth (phone ecosystem, CashPay, food/Ola, monsoon economy AQI effects), zone-extracted maps, and modern engine tech. We lose on: vehicle handling depth, pedestrian life, streaming (blocks boot time), police loop, interiors, audio/VO, and the missing air/water fleet. Fastest route to "Vice City feel" is **P1 → P2** on top of the already-landed streaming foundation — not more missions.
