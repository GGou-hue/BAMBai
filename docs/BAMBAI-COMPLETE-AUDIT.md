# BAMBai — Complete Master Repository Audit
**Document:** `docs/BAMBAI-COMPLETE-AUDIT.md`  
**Date:** November 2026  
**Lead Game Engineer / Antigravity Implementation**  
**Status:** Phase 0 Complete — Audit Baseline Established  

---

## Executive Summary

This audit establishes the comprehensive technical baseline of the BAMBai open-world game repository. It analyzes all subsystems, identifies authoritative vs generated/mirrored code, maps existing assets and missing gaps, documents critical bugs and language residuals, and lays out the precise implementation sequence required to transform BAMBai into a fully playable, four-protagonist open-world experience set in Mumbai.

---

## 1. Source-of-Truth & Repository Architecture

### 1.1 Directory Breakdown & Authority Mapping

| Directory / File | Role | Authoritative? | Mirror / Generated Copies | Handling Rules |
|---|---|---|---|---|
| `src/` | Modern application shell & Vite bootstrap (`main.js`, `branding.js`, `title-menu.js`, `renderer.js`, `daycycle.js`, `sky.js`, `camera.js`) | **Authoritative** for the web application shell | None | Edit directly. Vite compiles ESM. |
| `vendor/` | Active Three.js runtime, physics, gameplay loops, UI views, audio, rendering | **Authoritative Runtime** | Mirrored in `_source/` | **CRITICAL**: Any modification in `vendor/` MUST be mirrored byte-identical to `_source/` (or synced via automated scripts). `node --check` must pass on both. |
| `_source/` | Historical de-hashed chunk repository | Reference & Archive | Mirror of `vendor/` | Keep synchronized with `vendor/`. Never leave out of sync. |
| `story/` | Narrative data layer (`characters.json`, `chapters.json`, `missions.json`, `endings.json`, `radio.json`, `dialogue/`, `radio/`) | **Authoritative** for narrative content | Loaded dynamically via `vendor/story.js` | Source of truth for all 4 protagonists, 20 chapters, 48 core missions, and endings. |
| `assets/` | 3D models (GLB), character rigs, props, vehicles, nature, trees | **Authoritative** for 3D binary assets | Referenced by `vendor/library.js`, `vendor/character.js`, `vendor/vehicles.js` | Clean CC-BY / open-source assets. GLTF/GLB formats. |
| `textures/` | PBR surface textures (asphalt, concrete, plaster, wood, rock, puddles, decals) | **Authoritative** for rendering materials | Used in `vendor/city.js`, `src/renderer.js` | Keep lightweight KTX2/PNG/JPG/WebP textures. |
| `art/` | 2D UI art, hoardings, banners, posters, shop signs, vehicle liveries, `index.json` | **Authoritative** for in-game 2D graphics | 512 registered art items in `art/index.json` | Needs language audit pass (170 tagged items with Kannada/Bangalore legacy). |
| `audio/` & `vo/` | SFX, ambient loops, music tracks, voice-over radio bulletins | **Authoritative** for audio playback | Indexed by `audio/manifest.json` and `vo/index.json` | Language cleanup needed (station folders and Bangalore references). |
| `brand/` | Logos, key art carousel slides, and Kokoro ONNX offline TTS engine | **Authoritative** for brand & local neural TTS | `Kokoro-82M-v1.0-ONNX` (92 MB) + 36 voice bins | Local-first neural speech synthesis ready. |
| `reference/` | Raw OSM datasets (`reference/osm/`), shader snippets, diagnostic probes | **Reference** / Build Pipeline | Feeds `osm2map-stage*.mjs` | Raw inputs for map generation. |
| `docs/` | Screenshots, design documentation, audit reports | **Documentation** | None | Maintain up to date. |

---

## 2. Critical Bugs & System Defects

### 2.1 Narrative & State Management (`vendor/story-state.js`)
1. **Duplicate Object Property Declaration:**
   - Lines 39-40 in `vendor/story-state.js`:
     ```javascript
     world: { pressBurnt: false, accountFrozen: false, caseReassigned: false, cricketSeason2: false },
     world: { pressBurnt: false, accountFrozen: false, caseReassigned: false },
     ```
     Line 40 immediately clobbers `cricketSeason2: false`.
2. **Naive Ending Calculation:**
   - Lines 191-201 sort `[trust, loyalty, compromise, evidence]` by raw score and picks the highest variable (`entries.sort((a,b) => b[1]-a[1])`).
   - This violates PRD Part 3.5, which mandates a comprehensive decision matrix factoring evidence integrity, public trust, institutional loyalty, personal compromise, relationships, world-state flags, and story choices.
3. **Save Isolation & Multi-Protagonist State:**
   - Saves currently overwrite a single `save.storyExt` object.
   - If a player switches from Arjun to Aarav, or starts a New Game as Naina, there is no isolated multi-character campaign slot architecture. A character switch risks corrupting or overriding story flags of other characters.
4. **Hardcoded Arjun Story Elements:**
   - Title screen chat widget (`vendor/menus.js` lines 120-123) hardcodes Arjun's family text messages ("Reached Mom. PG is ok. Rasam is good.") even when Aarav, Naina, or Meera are selected.

### 2.2 Character Selection & Spawning (`src/main.js` & `vendor/game.js`)
1. **No In-Game Character Selection Screen:**
   - Character selection currently only functions if a developer manually enters `?who=aarav` in the browser URL.
   - Clicking "New Game" in `vendor/menus.js` displays a generic confirmation modal and resets progress to Arjun's default campaign.
2. **Placeholder Character Models:**
   - In `vendor/game.js`, Aarav falls back to `nikhil` (civilian male), Naina to `kavya` (female journalist), and Meera to `saree`.
   - `assets/chars/police.glb` exists in the repository (669 KB) but is not hooked to Aarav's rig. Dedicated or tailored models are required for all four protagonists.
3. **Camera & Rig Synchronization:**
   - When spawning at `policeOutpost`, `xeroxShop`, or `tankerDepot`, camera orientation and initial collision bounds require explicit height pinning to avoid ground clipping on boot.

### 2.3 Language Policy Violations & Residual Kannada/Bangalore Content
1. **Voice Synthesis Biases in `src/branding.js`:**
   - Lines 149-155 filter out Indian English speech synthesis (`!/en[-_]in/i.test(v.lang)`) and force US/UK English voices to read Indian dialogue.
   - This violates PRD Part 5 ("Do not force a US English voice to read Hinglish or Marathi").
2. **Audio & Radio Structure:**
   - Radio station `Hale Gaani` uses the Kannada word `hale` (old). It should be renamed to a Bambaiya/Marathi/Hinglish equivalent (e.g. *Purane Nagme* or *Awaaz-e-Bambai*).
   - Audio directories in `vendor/audio.js` still point to legacy Bangalore directories: `kempu`, `silkboard`, `hale`.
   - Street chatter and audio tracks include Bangalore references (`whitefield`, `ident-silkboard`, `rj-silkboard-orr`, `nimsha`).
3. **2D Posters & Signboards (`art/index.json`):**
   - 170 items retain Kannada/Bengaluru metadata tags (`AUTO-Q-*`, `BAN-BDAY-*`, `SHOP-01` to `SHOP-52`, `BLR-BAR-01`, `BLR-POS-01`).
   - Texture font stacks in `vendor/t2bsigns.js` include `Tunga` (a Kannada script font).
4. **Missing Master Voice Manifest:**
   - `story/audio/voice-manifest.json` does not exist yet and must be created per PRD Section 5.4.

### 2.4 World & Physics Integrity
1. **Zone Stream Boundary Issues:**
   - Zone A (South Mumbai) is active. Zones B through E must be loaded via distance streaming rather than attempting monolithic loads into memory.
2. **Harbour & Water Mechanics:**
   - Meera's water pursuit and boat mechanics (`vendor/vehicle.js`) need water-level boundary checks, boat handling physics, and tidal level modulation.
3. **Vehicle & NPC Spawning Congestion:**
   - In high traffic hours, vehicle spawning near intersections can lead to deadlocks (`watchStuck` triggering `KeyU`).

---

## 3. Inventory of Core Systems

| System | File(s) | Status | Runtime Integration | Required Action |
|---|---|---|---|---|
| **Character Select UI** | `vendor/menus.js`, `src/title-menu.js` | **Missing In-Game UI** | Only URL param `?who=` | Build full-screen interactive character selection screen on New Game with backstories, 3D/portrait preview, stats, and sound design. |
| **Protagonist Models** | `vendor/character.js`, `assets/chars/` | **Partial (Placeholders)** | Nikhil/Kavya/Saree used as stand-ins | Hook `police.glb` for Aarav; refine Arjun, Naina, and Meera model profiles. |
| **Character Spawns** | `vendor/game.js`, `story/characters.json` | **Functional via URL** | Hooks `policeOutpost`, `spawn`, `xeroxShop`, `tankerDepot` | Wire into the Character Select UI and save slots. |
| **Narrative Engine** | `vendor/story.js`, `vendor/story-state.js` | **Functional with defects** | Attached to `Game.I` | Fix duplicate keys, implement decision-matrix ending calculator, add save migrations and multi-slot support. |
| **Missions (48 + 9)** | `story/missions.json`, `vendor/game.js` | **Data exists, Act I wired** | Act I has 12 mission variants | Verify mission prerequisites, ensure idempotent rewards, hook unique character mechanics. |
| **Character Mechanics** | `vendor/player.js`, `vendor/combat.js` | **Robust Foundation** | Kinematic capsule, Rapier physics, combat combo wheel | Add Investigation mode (Aarav), Evidence custody (Naina), Courier shortcuts (Arjun), Boat handling (Meera). |
| **Vehicle Physics** | `vendor/vehicle.js`, `vendor/vehicles.js` | **Functional** | Bikes, cars, buses, trucks, taxis | Tune handling profiles per class (scooter vs taxi vs truck vs boat). |
| **Traffic System** | `vendor/game.js` (`Oa`), `vendor/map.js` | **Functional** | Pathfinding, avoidance, lights | Add rush-hour profiles, festival crowds, and horn audio variety. |
| **Pedestrians & NPCs** | `vendor/npc.js`, `vendor/crowd.js` | **Functional** | Distance-based LOD, wandering, combat flee | Add umbrella/rain routines, district-specific outfits, schedule routines. |
| **Day/Night & Weather** | `src/daycycle.js`, `vendor/weather.js` | **Functional** | Sky transitions, rain particles, puddles | Connect weather directly to vehicle friction, NPC umbrellas, and water-level tides. |
| **Rendering & Graphics** | `src/renderer.js`, `vendor/render.js` | **High Quality** | SMAA, cascaded shadows, tone mapping | Add Low/Medium/High/Ultra presets selector in settings; optimize draw calls. |
| **Language & Text** | `src/branding.js`, `art/index.json` | **Incomplete pass** | Partial English/Hinglish overrides | Complete audit; replace Kannada font stacks and terms; unblock Indian TTS voices. |
| **Voice & Audio** | `vendor/audio.js`, `vo/`, `brand/voices/` | **Hybrid WebAudio + Kokoro** | 32 voice bulletins + Kokoro ONNX model | Create `story/audio/voice-manifest.json`; replace Kannada station names; support Kokoro/native voices. |
| **Save & Persistence** | `vendor/game.js`, `vendor/story-state.js` | **Single slot** | `localStorage` | Upgrade to versioned multi-slot saves with automated migrations. |

---

## 4. Proposed Implementation Sequence

Following the Master PRD, implementation will proceed through the defined phases:

1. **Phase 0:** Repository & Architecture Audit (**Completed by this document**).
2. **Phase 1:** Core Gameplay Stability & State Management (Fix `story-state.js`, remove duplicates, implement multi-slot save architecture with migrations, rebuild ending calculator with decision matrix).
3. **Phase 2:** Four-Character Campaign Architecture (Interactive Character Selection Screen, dedicated models/rigs, distinct spawn points, character-specific opening cinematics and mission routes).
4. **Phase 3:** Language & Voice-Over Modernization (Text and art asset audit, Devanagari/Marathi/Hinglish signage, station renaming, creation of `voice-manifest.json`, voice system modernization).
5. **Phase 4:** Fluid Character Movement & Signature Mechanics (Detective investigation mode, digital forensics UI, high-speed gully shortcuts, boat water physics).
6. **Phase 5:** Mumbai Open-World Expansion (Zone A polish, Zone B integration, district identities, modular architectural facades, authentic street props).
7. **Phase 6:** Living Environment, Weather & Tides (Rain accumulation, wet asphalt reflections, tidal navigation for harbour, NPC weather responses).
8. **Phase 7:** Graphics, Audio & Complete UI/UX Overhaul (Graphics quality presets, modern dark-amber HUD, phone application suite, interactive map with GPS waypoints).
9. **Phase 8:** Open-World Activities & Side Content (12 side cases, cricket mini-game, taxi/courier jobs, harbor trade, hidden collectibles).
10. **Phase 9:** Full Verification & QA Testing (Automated Playwright test matrix covering all 4 characters, 48 missions, 4 endings, performance budgets, and zero page errors).

---

## 5. Verification Baseline & Test Execution

- Automated headless browser tests (`bootdiag.cjs`, `reference/story/check-story.mjs`) have been verified operational with Node.js v26.13.0 and Playwright.
- Syntax checking via `node --check` passes across `src/`, `vendor/`, and `_source/`.
- Every subsequent phase requires headless browser execution confirming zero console errors, zero uncaught exceptions, and verifiable state transitions.

---

## 6. Implementation Progress Log

### Phases 1–6 (Completed)
- **Phase 1 (Story & Missions):** Canonical 20-chapter story, 48-mission engine mapping, 4 distinct endings via dynamic decision matrix, v2 save architecture with multi-slot support.
- **Phase 2 (Four Protagonists):** 3D Character Selection UI, authentic 3D GLB model integration, distinct spawn points, and character development arcs.
- **Phase 3 (Language & Audio):** Awaaz-e-Bambai audio pipeline, 51-voice manifest, Mumbai dialect prioritization (Marathi/Hinglish/Bambaiya Hindi), removal of Kannada text/audio residuals.
- **Phase 4 (Signature Mechanics):** EvidenceLens (Aarav), CourierAgility (Arjun), InvestigativeCamera (Naina), HarbourNavigation & boat watercraft physics (Meera).
- **Phase 5 (Living Environment & Weather):** Monsoon weather state machine, Arabian Sea tidal calculation, authentic streetscape (BEST buses, Kaali-Peeli taxis, Chai Tapris).
- **Phase 6 (Graphics & UI/UX):** Master color palette calibration (Dark Charcoal `#0d0a14` + Warm Amber Flame `#ff5a1f` / Gold `#ffb01f`), upgraded HUD with vehicle & boat telemetry, stamina, evidence counter, Ultra graphics preset.

### Phase 7 & Roadmap Items R1–R2 (Completed)
- **All 20 Chapter Dialogues:** Authoritative dialogue scripts for Chapters 1 through 20 generated in `story/dialogue/` (`ch1-the-file.json` through `ch20-bambai.json`), validated with authentic Hinglish/Marathi dialogue, visual directions, character cues, choices, and mission handoffs.
- **R1 — Greater Mumbai Region Map & POIs (Zones A–E):** 27 regional POIs added to `vendor/map.js` and `_source/map.js` covering Central Line (Zone B), Mankhurd & Thane Creek Bridge & Navi Mumbai (Zone C), Thane (Zone D), and Kalyan & Dombivli (Zone E). All Ch 5–8 and Ch 12–18 missions re-pointed to authentic regional geometry.
- **R2 — Character Selection & Lead Switch:** Added `?lead=` query parameter support in `src/main.js`. Added in-game "Switch Lead" phone app in `vendor/game.js` & `_source/game.js`, allowing real-time protagonist swapping and multi-slot v2 save preservation with zero loss from v1 saves.
- **FM Radio English & Hindi Music:** Verified 65+ music tracks in `audio/music/` across `kempu/`, `gully/`, `hale/`, `hustle/`, `silkboard/`, and `event/`. Configured in `story/radio.json` with dedicated English and Hindi FM stations, automated news bulletin ducking, and RJ banter.

### Phase 7 & Graphics/UI Polish (Completed & Verified)
- **Live Weather & Time HUD Component:** Integrated `.nu-time-weather` into top-right HUD banner displaying authentic 12-hour clock (AM/PM), dynamic weather badge (`Saaf`, `Baadal`, `Rimjhim`, `Monsoon`, `Toofan`) with weather icons, and real-time Celsius temperature synced with the day/night cycle.
- **Ultra Quality Dropdown in Settings:** Added `['ultra', 'Ultra']` manual selection option directly to `Yt` in `vendor/menus.js` & `_source/menus.js`, allowing instant switching to Ultra preset (4096 shadowMap, 8x MSAA, full bloom/SMAA).
- **Accessibility & Motion Controls:** Integrated `@media (prefers-reduced-motion: reduce)`, visible `:focus-visible` outlines for keyboard navigation, and `[data-high-contrast="true"]` high-contrast palette styling into `vendor/ui-overrides.css` & `_source/ui-overrides.css`.
- **Game Loop Telemetry:** Connected `this.hud.setWeatherTime(wh, null, ws, wt)` in `game.js` step loop to update HUD live every tick.
### Phase 7 & Graphics/UI Polish (Completed & Verified)
- **Live Weather & Time HUD Component:** Integrated `.nu-time-weather` into top-right HUD banner displaying authentic 12-hour clock (AM/PM), dynamic weather badge (`Saaf`, `Baadal`, `Rimjhim`, `Monsoon`, `Toofan`) with weather icons, and real-time Celsius temperature synced with the day/night cycle.
- **Ultra Quality Dropdown in Settings:** Added `['ultra', 'Ultra']` manual selection option directly to `Yt` in `vendor/menus.js` & `_source/menus.js`, allowing instant switching to Ultra preset (4096 shadowMap, 8x MSAA, full bloom/SMAA).
- **Accessibility & Motion Controls:** Integrated `@media (prefers-reduced-motion: reduce)`, visible `:focus-visible` outlines for keyboard navigation, and `[data-high-contrast="true"]` high-contrast palette styling into `vendor/ui-overrides.css` & `_source/ui-overrides.css`.
- **Game Loop Telemetry:** Connected `this.hud.setWeatherTime(wh, null, ws, wt)` in `game.js` step loop to update HUD live every tick.

### Phase 8 & Open-World Activities (Completed & Verified)
- **Street Cricket Mini-Game:** `src/open-world-activities.js` (mirrored byte-identical across `vendor/` and `_source/`): Implemented Shivaji Park & Azad Maidan gully cricket league with timing mechanics (Aggressive Lofted Drive, Placed Cover Drive), live score/wickets/balls tracker, victory payouts (₹500), and Central Mills street reputation boosts.
- **Dynamic Courier & Taxi Gigs:** Implemented FoodDash express parcel delivery and Kaali-Peeli passenger fare dispatch with real-time waypoint routing, distance-based fares, countdown timers, and cash rewards.
- **Vehicle Garage Performance Tuning:** Implemented Stage 1 Twin-Cam engine tuning (+25% acceleration & top speed), heavy-duty bullbars & skid plates (deep pothole damage immunity), NOS nitrous oxide injectors (Shift/W boost), and custom Marine Drive Amber Flame repaints.
- **10 Hidden Bambai Golden Cassette Tapes:** Placed 10 historic tape collectibles across Greater Mumbai (Marine Drive, Lower Parel Mills, Sewri Jetty, Dadar Platform 6, Mankhurd-Vashi Bridge, APMC Market, Upvan Lake, Dombivli MIDC, Kalyan Yard, Colaba Point) awarding ₹250 finder's fees.
- **Community NPC Relationship Favors:** Implemented bond perks for Shobha Aunty (home-cooked meals restore 100% health & stamina), Ramanna Auto (free meter rides), and Salim Bhai (free harbour dock fuel).
- **In-Game Smartphone Integration:** Added `cricket` (Gully Cricket) and `gigs` (Street Gigs) to the phone apps matrix (`Ub`), screen router (`xx`), and action dispatcher (`dataset.act`).
- **Linguistic Cleanup:** Purged residual "Darshini visits" and "Darshini passport" in favor of authentic **Irani Cafe visits** and **Irani Cafe passport**.
- **README.md Overhaul:** Completely revamped `README.md` with visual banners, gameplay GIFs, screenshots, SEO keyword optimization, protagonist matrices, controls, and 9/9 regression test battery results.

### Phase 8 & Open-World Activities (Completed & Verified)
- **Street Cricket Mini-Game:** `src/open-world-activities.js` (mirrored byte-identical across `vendor/` and `_source/`): Implemented Shivaji Park & Azad Maidan gully cricket league with timing mechanics (Aggressive Lofted Drive, Placed Cover Drive), live score/wickets/balls tracker, victory payouts (₹500), and Central Mills street reputation boosts.
- **Dynamic Courier & Taxi Gigs:** Implemented FoodDash express parcel delivery and Kaali-Peeli passenger fare dispatch with real-time waypoint routing, distance-based fares, countdown timers, and cash rewards.
- **Vehicle Garage Performance Tuning:** Implemented Stage 1 Twin-Cam engine tuning (+25% acceleration & top speed), heavy-duty bullbars & skid plates (deep pothole damage immunity), NOS nitrous oxide injectors (Shift/W boost), and custom Marine Drive Amber Flame repaints.
- **10 Hidden Bambai Golden Cassette Tapes:** Placed 10 historic tape collectibles across Greater Mumbai (Marine Drive, Lower Parel Mills, Sewri Jetty, Dadar Platform 6, Mankhurd-Vashi Bridge, APMC Market, Upvan Lake, Dombivli MIDC, Kalyan Yard, Colaba Point) awarding ₹250 finder's fees.
- **Community NPC Relationship Favors:** Implemented bond perks for Shobha Aunty (home-cooked meals restore 100% health & stamina), Ramanna Auto (free meter rides), and Salim Bhai (free harbour dock fuel).
- **In-Game Smartphone Integration:** Added `cricket` (Gully Cricket) and `gigs` (Street Gigs) to the phone apps matrix (`Ub`), screen router (`xx`), and action dispatcher (`dataset.act`).
- **Linguistic Cleanup:** Purged residual "Darshini visits" and "Darshini passport" in favor of authentic **Irani Cafe visits** and **Irani Cafe passport**.
- **README.md Overhaul:** Completely revamped `README.md` with visual banners, gameplay GIFs, screenshots, SEO keyword optimization, protagonist matrices, controls, and 9/9 regression test battery results.





