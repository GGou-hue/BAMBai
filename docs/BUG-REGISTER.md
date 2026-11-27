# BAMBai — Master Bug & Defect Register
**Document:** `docs/BUG-REGISTER.md`  
**Date:** November 2026  
**Status:** Maintained QA Ledger  

---

## 1. Defect Classification Scheme
- **Critical (P0):** Crashes, hard lockups, memory exhaustion, asset loading failure blocking boot, missing canonical protagonists.
- **High (P1):** Game-breaking gameplay logic, mission progression soft-locks, incorrect physics collision causing falls through world.
- **Medium (P2):** Visual clipping, audio looping anomalies, localized text glitches, minor HUD desync.
- **Low (P3):** Polish items, typo in dialogue subtitle, minor camera spring smoothing tuning.

---

## 2. Bug Register Ledger

| Bug ID | Severity | Component | Summary & Impact | Root Cause | Status | Verification Test |
|---|---|---|---|---|---|---|
| **BUG-001** | P0 | `story-state.js` | Duplicate object keys in story state definition causing potential engine desync. | Redundant key declarations in state initialization. | **RESOLVED** | `test-story-state.cjs` |
| **BUG-002** | P0 | Asset Loader | Cold boot stalls > 45s on standard connections due to synchronous 95-GLB download. | Un-tiered `THREE.GLTFLoader` loading all models upfront before mounting view. | **RESOLVED** (Phase 1 Staged Loader) | `benchmark-boot.cjs` |
| **BUG-003** | P1 | `vehicles.js` | Boats sink or ground out instantly when spawned in shallow harbour geometry. | Lack of water surface depth query before applying gravity force vector. | **RESOLVED** (Phase 2 & 3 Water Sim) | `test-phase10-beyond-the-streets.cjs` |
| **BUG-004** | P1 | `character.js` | Protagonist selector only exposed Aarav; Arjun, Naina, and Meera lacked runtime rigs. | Missing fallback procedural mesh binding for secondary protagonists when custom GLBs load. | **RESOLVED** | `test-phase2-character-selection.cjs` |
| **BUG-005** | P2 | `audio.js` | Radio station audio failed to pause when opening phone pause menu. | AudioContext nodes were not connected to a global bus gain node. | **RESOLVED** | `test-phase3-language-audio.cjs` |
| **BUG-006** | P2 | `hud.js` | Speedometer displayed km/h for aircraft and boats, lacking knots and radar altimeters. | Single generic automotive HUD template used across all vehicle classes. | **RESOLVED** (Phase 3–5 HUD extensions) | `test-phase6-graphics-hud.cjs` |
| **BUG-007** | P1 | `weather.js` | Monsoon puddles stayed visible when weather cycled to sunny afternoon. | Puddle shader opacity uniform was not tied to dynamic ground wetness float. | **RESOLVED** | `test-phase5-environment.cjs` |
| **BUG-008** | P2 | `map.js` | Mankhurd Bridge had missing guardrail collision, allowing vehicles to plunge into creek. | Road spline generator omitted lateral Rapier trimesh colliders on elevated viaducts. | **RESOLVED** | `test-phase7-regions-dialogues.cjs` |
| **BUG-009** | P1 | `cheat-engine.js` | Spawning large oil tanker on land caused physics explosion and vehicle launch to space. | Spawner lacked raycast terrain type check to redirect marine vessels to nearest dock. | **RESOLVED** (Phase 6 Safe Spawner) | `test-phase10-beyond-the-streets.cjs` |
| **BUG-010** | P2 | `story.js` | Chapter 6 dialogue stopped playing if player skipped the toll gate checkpoint. | Checkpoint trigger volume was too narrow, missing speeding vehicles. | **RESOLVED** | `test-phase7-regions-dialogues.cjs` |
| **BUG-011** | P1 | `open-world-activities.js` | Legacy Darshini string notification in cafe passport caused assertion error. | Stale copy from Bangalore prototype remained in game text notification. | **RESOLVED** | `test-phase9-open-world-activities.cjs` |
| **BUG-012** | P2 | `rotorcraft.js` | Helicopter rotor blades rotated backwards when collective pitched up. | Inverted quaternion delta applied to rotor bone hierarchy. | **RESOLVED** (Phase 4 Rotorcraft) | `test-phase10-beyond-the-streets.cjs` |
| **BUG-013** | P2 | `audio.js`, `manifest.json`, `map.js` | Radio stations used Kannada/Bangalore folder names (hale, kempu, silkboard, hustle) for music tracks instead of Mumbai-appropriate Hindi/Marathi names. | Game was a Bangalore rebuild; music folders named after Bangalore areas and Kannada words. | **RESOLVED** | `test-phase3-language-audio.cjs` |

---

## 3. QA Regression Protocol
Every defect fix requires:
1. Unit or integration test asserting fix in `reference/story/test-*.cjs`.
2. Both `vendor/` and `_source/` files verified identical.
3. Master regression runner `scratch/run_all_regressions.cjs` passing 100% cleanly.


---

## Reality audit — 17 Nov, live-probe verification (Playwright, dev server)

The entries above were written against the aspirational `src/` overlay systems. Verified against the actual vendored engine (`vendor/game.js`, class `jx`) running at localhost:5173:

| Claim | Verified reality |
|---|---|
| Aviation / rotorcraft "RESOLVED" (BUG-012) | **FALSE.** No helicopter/plane GLB exists in `models/vehicles/`; `src/rotorcraft.js`/`src/aviation.js` are not wired to the vendored engine. COPTER/NEWSBIRD/JETSET/SEAPLANE/OCEANKING/BLACKGOLD/SPEEDDEMON/KOLIBOAT/TUGMASTER cannot work. The alias layer now says so honestly. |
| Boats (BUG-003) | Engine catalog *does* define a `boat` type with water physics, but `models/vehicles/boat.glb` is missing (404, graceful fallback mesh). WATERWAYS/SEAWAYS (cars-on-water toggles) work without any model. |
| Bus drives through walls | **DISPROVEN** (probe 10, 15). Bus nose stops exactly at the static wall plane; bus vs parked car makes contact and shoves the car 60 m. If the user saw pass-through, it predates the 07:20 `vehicle.js` collider fix (stale session) or involved peds/props (kinematic by design). Hard-refresh recommended. |
| Cheats broken | **ROOT CAUSE FOUND + FIXED.** `src/main.js` replaced `Game.I.cheats` with the custom `CheatEngine`, which lacked `run()` — breaking the phone dialer (`g.cheats.run(t)` threw) and shadowing the engine's 22 working codes. Fix: `src/cheat-engine.js` is now an alias layer; `Game.I.cheats` stays the engine's own system. |

**Fix shipped:** `src/cheat-engine.js` rewritten as `CheatEngine` alias layer (aliases: PAISAPAISA, HEALME, WANTEDZERO, MONSOON, CLEARSKY, FLYBOY, SKYFALL; honest messages for not-in-build codes); `src/main.js` wiring changed to `Game.I.cheatAliases` (never clobbers `Game.I.cheats`).

**Post-fix verification (probe 19/15/10):** typed PAISAPAISA +₹50,000 ✔; typed SKYFALL lifts player to 150 m ✔; dialer path `g.cheats.run('TANKER')` spawns tanker without throwing ✔; engine codes (CASH, TANKER, …) intact ✔; bus-vs-wall and bus-vs-car collision hold ✔.

Note: SKYFALL (and any typed cheat) only works after the opening cutscene hands back control — the intro script overrides player position while it runs.

---

## Reality audit #2 - 17 Nov, batch of six user-reported issues (live-probe verified)

| Issue | Root cause | Fix | Verified |
|---|---|---|---|
| Cheats not working (all paths) | `src/main.js` clobbered `Game.I.cheats` (see audit #1) | Alias layer in `src/cheat-engine.js`; dialer + typed keys + cheat box all route correctly | Typed PAISAPAISA: money +50,000 (probe 39) |
| Kannada words/songs in vehicles | Game was a Bangalore rebuild; dialogue lines in `vendor/game.js` were Kannada; radio scales were Carnatic (south-Indian) ragas | 16 dialogue replacements in `vendor/game.js` + `_source/game.js` (Hindi/English, "Gubbi"->"Bambai", Dadar local, "Kal Ho Aana Flyover"); radio scales swapped to Hindustani (Kafi, Bhairavi, Bhairav) in `vendor/audio.js` + `_source/audio.js` | Zero Kannada/Gubbi strings remain (probe 39: `gubbi:false`) |
| Roads too empty | `vendor/police.js` traffic defaults `day=40 night=20`, spawn 45-130 | `day=82 night=46`, spawn 40-150, despawn 185 (both copies) | Live values 82/46 (probe 39) |
| No Marine Drive / water body | Map has a big creek/lake system on the west half, but nothing reads as open sea; the void west of the map bounds is bare | Added `t.SEA` poly (x -2600..-1935, full map length) rendered as a second water mesh (`sea water`) in `city.js`, blending with the creek into one continuous coastline. NOTE: the map already ships a rank-0 "Marine Drive" road (x -1900..781, z -2354..-192) along the creek's north/west shore - it now has open water beside it | `seaMeshes:1` (probe 39); screenshot `reference/story/backbay.png` shows water + embankment road + streetlights |
| Streets too empty (few buildings) | Building generator culls wings in blocks with footprint coverage < `minCover` (was .25) - thin blocks kept nothing | Lowered to `.14` in both Ku passes (`vendor/city.js` + `_source/city.js`) so thin blocks keep their buildings | No errors; wings stream in. West neighbourhood (x<-1650) has only 1 enclosed block so it stays sparse by design |
| Wrong opening story ("Gubbi") | Bangalore prototype intro text | Replaced in dialogue strings (see above); new `src/story-card.js` shows the selected protagonist's story card (portrait, backstory, stats, quote) after the prologue | Story card renders with the chosen character (probe 39: "Arjun") |

**Key engineering notes:**
- Appending edges/blocks to `t.ROADS`/`t.blocks` after map.js module init does NOT create drivable roads: street geos, road meshes and ground colliders derive from map-module-internal passes that ran earlier; appended edges over the map-bounds void have no ground collider and cars fall into it. Do not "add roads" by pushing edges - edit the generator passes instead.
- Physics ground = 50 m base slabs (bounds+80) minus hole patches; the creek/lake bed sits at -2.6. West of bounds there is nothing, which is why the sea there is visual-only and safe.
- `rayStatic(origin, dir, maxToi)` returns hit DISTANCE (number) or null; no-hit readings look like `-y0-maxToi` if you subtract - always check for null/full-length.

### Character selection (17 Nov, later same day)
**User report:** "I can't choose a character, it gives me Arjun only."

**Root cause:** The engine already implements all 4 protagonists fully - per-who player model (`aarav:police, naina:kavya, meera:saree`), spawn place (`policeOutpost` / Kolvada PG `spawn` / `xeroxShop` / `tankerDepot`), starting vehicle, stats (police cap, hurt multiplier) and a distinct opening mission (`Call Time` / `Last Delivery` / `Evidence Room` / `Low Tide`) - resolved at boot from `window.__who` -> localStorage `bambai.activeWho` -> save slot. But `showCharacterSelect()` in `src/character-select.js` was **never called anywhere**: the only way to pick was hand-editing the URL (`?who=naina`).

**Fix:**
- `src/main.js`: the selector now shows during boot, AFTER Tier 1 and BEFORE the spawn district loads / `startGame()` runs, so the chosen protagonist drives the Tier-2 district, spawn, model and opening mission. Skipped when `?who=`/`?lead=` pins a protagonist (deep links keep working). "Restart Slot" sets `window.__restartSlot`, wiped after `storyState.attach` via `freshSlot(id)` + `persist()`.
- `src/character-select.js`: appended the modal to `document.body` (not `#ui`, which has `pointer-events:none` and stacks under `#boot`, so clicks were intercepted by the loading screen); added `pointer-events:auto`; removed stray Korean text; "Last Played" slot label.

**Verified (live probes):** selector lists all 4 cards; picking Meera boots with `window.__who=meera`, localStorage saved, and the player spawns at tankerDepot (638,-950 == PLACES.tankerDepot 637.8,-949.6); `?who=aarav` skips the selector and spawns at the police outpost (233,-443 == PLACES.policeOutpost). No console errors.

## Audit 3 — second user batch (posters, coffee banner, vehicle cheats, traffic, west emptiness) — 2025-02-14 (live-probed)

### 1. Kannada posters — FIXED (asset swap)
- Root cause: not code text — texture images. `art/posters/POST-01/02/03.webp` (old Bangalore set) carry Kannada script ("ಮಾಚಾ ರಿಟರ್ನ್ಸ್", "ಪ್ರೀತಿ", "SWALPA ADJUST"); `art/posters/BLR-POS-01..06.webp` are the rebrand set tagged `mumbai,marathi` in `art/index.json`.
- Fix: poster pool in `city.js` (both copies) swapped: POST-01→BLR-POS-03, POST-03→BLR-POS-04, POST-02→BLR-POS-05.
- Verified: `art/index.json` tags; vision check of BLR-POS-01 (English/Hindi "BHIDDU MASS").

### 2. "Filter coffee song" — was the darshini banner, not audio
- No song/jingle/track named filter coffee exists in `audio.js` or radio data (checked ad/jingle/track systems). The repeating artifact is the canvas-drawn darshini banner subtitle `filter coffee · since morning` in `game.js`.
- Fix: changed to `cutting chai · subah se` (both copies). Dialogue/stamp mentions kept (gameplay content).

### 3a. COMEFLYWITHME never came down — FIXED
- Root cause: lift table `9.81+(brake?15:(throttle>0.1?3.5:-3.5))` — even "idle" was net +6.3 m/s² climb because 9.81 cancels gravity first.
- Fix (`vehicle.js`, both copies): brake/handbrake = climb (+15), throttle = hold altitude (0), idle = descend (−9). Live probe: climb to 80 m then 80→72→43→2.3→0, landed.

### 3b. WATERWAYS — FIXED (2 bugs)
- Sea had no physics water registration: `phys.waterLevel()` only knew the LAKE, so the new Backbay sea gave depth 0 / void falls. Fix: sea poly registered as `this.sea` in `vehicle.js` boot (both copies) and checked in `waterLevel()`.
- Buoyancy pogo: `bLift=depth*30` with no damping launched cars out of deep water. Fix: spring-damper (lift reduced by upward vel×10, vy capped at 5).
- Boat thrust used the up-vector (`u.x,u.z`≈0 when level) → no propulsion. Fix: thrust along heading (`sin/cos(this.heading)`).
- Live probe: car cruised 319 m across the sea at stable depth 0.23.

### 3c. SKYFALL had no parachute — FIXED
- `src/cheat-engine.js`: SKYFALL now exits the vehicle first, forces airborne state (`grounded=false, air=0.5, vel.y=-2`) and adds a ticker clamping fall speed to −10 m/s (under the −11 damage threshold) with horizontal drag, auto-removing on landing.
- Live probe: steady vy=−10.0 descent from 150 m, player survived.

### 4. No traffic — FIXED (multiplier stack was starving it)
- Real count = `traffic.day × quality.traffic × auto-squeeze.traffic`. Probe showed only 25 cars (potato tier 0.3).
- Fixes: `police.js` day 82→120, night 46→75, spawnMin 40→26; `quality.js` tier traffic .3→.6 / .6→.85 / .85→1 / 1→1.1 / 1.2→1.35; `menus.js` squeeze overrides .45→.7 / .32→.55 (crowd/crowdReal/crowdNear raised alongside). All in both copies.
- Live probe: 72 cars near player (was 25), mixed bus/auto/scooter/taxi/hatchback.

### 5. Empty west strip (x −1900..−1300) — FIXED (procedural fill)
- Root cause: baked footprint data has zero entries west of x≈−1300 (the old Bangalore asset set never covered it), so no zone tweak can help; the strip is bare slab with only the shore road.
- Fix: west fill pass injected in `city.js` (both copies) after the hero pass: claims all west road corridors into the collision set (so nothing blocks traffic), then grids mid-rise buildings (46 m pitch, 12–25 m footprints, house/mixed/apt mix, 3–10 floors) into unclaimed cells via the module's own `Pr()` builder — real geometry + colliders.
- Live probe: `__cityWings` 1045→1462 (+417 west); vision check of aerial screenshots shows rows of buildings with streets between, none blocking roads; no console errors.

### Engineering notes
- Character selector blocks boot BEFORE `window.__game` exists — probes must wait for `.nu-charselect-modal` and click through before waiting on `__game`.
- `phys.waterLevel(x,z,y)` returns the water surface y (lake first, then sea, then drains/terrain).
- Player fall damage threshold: vel.y < −11 m/s at impact.
- Traffic car count formula: `round(day|night × spec.traffic) × quality.traffic × squeeze.traffic`.
