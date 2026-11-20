# BAMBai — Complete Master Repository Audit & Forensic Analysis
**Document:** `docs/COMPLETE-REPOSITORY-AUDIT.md`  
**Date:** November 2026  
**Status:** Active Canonical Audit Baseline  
**Scope:** Complete Codebase, Runtime Pipelines, 3D Assets, Shaders, Physics, Story State, Audio, and Performance Budgets  

---

## 1. Executive Summary

BAMBai is an ambitious, browser-based, open-world 3D action-adventure game set in the sprawling metropolis of Mumbai (including South Mumbai, Central Line, Western Suburbs, Navi Mumbai, Mankhurd Bridge, Thane, Kalyan, and Dombivli). Powered by Three.js (r186) and Rapier 3D WASM physics, the engine runs completely client-side with zero external cloud dependencies.

This document establishes the exhaustive technical audit and structural inventory of the BAMBai codebase. It details file counts, lines of code, dependency graphs, the runtime boot sequence, rendering pipeline, Rapier physics integration, four-protagonist character system, and audio architecture.

---

## 2. File Inventory, LOC & Directory Breakdown

```
c:\Users\User4\Downloads\BAMBai\
├── src/                  (Vite application shell, modules, entry point: 11 files, ~3,400 LOC)
├── vendor/               (Authoritative client-side game engine & systems: 20 files, ~28,500 LOC)
├── _source/              (Strict byte-identical mirrors of vendor/: 20 files, ~28,500 LOC)
├── story/                (Narrative JSON schemas, missions, chapters, characters, dialogues: 26 files, ~8,200 LOC)
├── assets/               (Binary 3D models, GLB meshes, rigs, vehicles, props: 95 GLB files, ~240 MB)
├── textures/             (PBR surface textures, asphalt, concrete, decals, skyboxes: ~65 MB)
├── art/                  (2D posters, hoardings, UI icons, shop banners, index.json: 512 registered items)
├── audio/ & vo/          (SFX, ambient soundscapes, radio station bulletins, music tracks: ~180 MB)
├── brand/                (Key art, logos, Kokoro ONNX offline neural TTS: 92 MB model + 36 voices)
├── reference/            (OSM raw GeoJSON/XML, map generation scripts, diagnostic test suites)
└── docs/                 (Screenshots, technical specifications, bug registers, release checklists)
```

### 2.1 Detailed Module Role Matrix

| Directory | Subsystem / File | Lines of Code | Runtime Role & Authoritative Status |
|---|---|---|---|
| `src/main.js` | App Bootstrapper | ~450 LOC | Initializes UI shell, canvas attachment, splash sequence, cold boot loader |
| `src/branding.js` | Branding & Splash | ~220 LOC | Renders BAMBai splash screen, logo reveal, legal disclaimers |
| `src/title-menu.js` | Title & Main Menu | ~380 LOC | Game start, protagonist select, settings, chapter jump menu |
| `src/renderer.js` | Post & WebGL2 | ~310 LOC | Tone-mapping, bloom, SSR, fog, shadow cascade setup |
| `src/daycycle.js` | Day/Night System | ~190 LOC | 24-minute diurnal cycle, sun azimuth, atmospheric Rayleigh/Mie scattering |
| `src/sky.js` | Dynamic Skybox | ~160 LOC | Procedural sky dome, dynamic cloud layers, starfield generator |
| `src/camera.js` | Orbit & Chase Cam | ~240 LOC | 3rd person chase, cockpit, orbital flycam, collision spring-arm |
| `src/staged-loader.js` | Staged Streamer | ~420 LOC | 4-tier progressive asset loader (Core <5s, Spawn District <15s, Surrounding, Media) |
| `src/vehicle-framework.js`| Unified Vehicles | ~680 LOC | Base `VehicleController`, ground, rotorcraft, fixed-wing, marine, heavy vessels |
| `src/vehicle-spawner.js` | Safe Spawner | ~340 LOC | Collision clearance, terrain surface snapping, deep-water channel validator |
| `src/water-simulation.js`| Ocean & Water | ~480 LOC | Gerstner waves, buoyancy raycasts, foam shaders, boat wake particles |
| `src/rotorcraft.js` | Helicopter Aerodynamics | ~520 LOC | Collective, cyclic pitch/roll, tail rotor anti-torque, ground effect, vortex ring |
| `src/aviation.js` | Fixed-Wing Aerodynamics | ~560 LOC | Lift/drag polar, takeoff roll, stall regime, flaps, rudder trim, landing gear |
| `src/cheat-engine.js` | Cheat Console | ~390 LOC | In-game `~` console, 18 case-insensitive codes, safe-position redirection |
| `vendor/game.js` | Engine Orchestrator | ~24,500 LOC | Core engine loop, player update, world tick, phone router, activity manager |
| `vendor/map.js` | World Geometry | ~1,850 LOC | OSM procedural road meshes, building extrusions, bridges, waterways, POIs |
| `vendor/character.js` | Character Controller| ~850 LOC | Skeletal animation playback, locomotion state machine, IK foot placement |
| `vendor/vehicles.js` | Ground Vehicles | ~1,200 LOC | Raycast vehicle physics, suspension spring-damper, tire slip, engine RPM |
| `vendor/story.js` | Story Engine | ~750 LOC | Mission runner, objective tracker, checkpoint manager, dialogue trigger |
| `vendor/story-state.js` | Save & State Store | ~620 LOC | Save-v2 store, 3 save slots, auto-save, protagonist unlocked roster |
| `vendor/hud.js` | Heads-Up Display | ~1,100 LOC | Minimap, speedometer, health/stamina, flight ladder, nautical compass |
| `vendor/audio.js` | Sound Subsystem | ~780 LOC | Web Audio spatial nodes, radio stream manager, engine pitch synthesizers |
| `vendor/weather.js` | Weather Engine | ~420 LOC | Rain particles, storm lighting, puddle reflections, wet-surface shaders |
| `vendor/open-world-activities.js`| Side Activities | ~450 LOC | Shivaji Park Gully Cricket, FoodDash courier gigs, Kaali-Peeli fares, tuning |

---

## 3. Dependency Graph & Mirroring Rules

```mermaid
graph TD
    A[index.html] --> B[src/main.js]
    B --> C[src/staged-loader.js]
    B --> D[vendor/game.js]
    D --> E[vendor/map.js]
    D --> F[vendor/character.js]
    D --> G[vendor/vehicles.js]
    D --> H[src/vehicle-framework.js]
    H --> I[src/rotorcraft.js]
    H --> J[src/aviation.js]
    H --> K[src/water-simulation.js]
    D --> L[vendor/story.js]
    L --> M[vendor/story-state.js]
    D --> N[vendor/hud.js]
    D --> O[vendor/audio.js]
    D --> P[vendor/open-world-activities.js]
    D --> Q[src/cheat-engine.js]
    
    subgraph "Strict Mirroring Rule"
        R[vendor/*] <-->|Byte-Identical Sync| S[_source/*]
    end
```

### 3.1 Strict Mirroring Enforcement
Every module located in `vendor/` has an exact twin in `_source/`. Any modification to either directory MUST maintain 100% byte-for-byte equality:
```javascript
assert(fs.readFileSync('vendor/module.js').equals(fs.readFileSync('_source/module.js')));
```
Both files must pass strict V8 syntax validation:
```bash
node --check vendor/module.js
node --check _source/module.js
```

---

## 4. Runtime Boot Sequence & Staged Loading Pipeline

### 4.1 Historical Bottleneck
Previously, the engine attempted to load all 95 GLB meshes (~240 MB) synchronously during initialization, resulting in cold boot times exceeding 45–60 seconds on standard broadband and stalling lower-end hardware.

### 4.2 Optimized 4-Tier Staged Loading Architecture

| Tier | Name | Target Duration | Content Loaded |
|---|---|---|---|
| **Tier 1** | Core Shell & Pre-Render | **< 5 seconds** | WebGL2 canvas initialization, Rapier 3D WASM compilation, UI DOM tree, primary protagonist model, basic collision grid. |
| **Tier 2** | Playable Spawn District | **< 15 seconds** | Roads, buildings, terrain, and traffic nodes for the player's immediate spawn zone (e.g. Bandra or Colaba), 3 baseline civilian vehicles. Player gains input control. |
| **Tier 3** | Background Sector Streaming | Progressive | Surrounding sectors, distant landmarks (BWSL, Gateway of India, Mankhurd Bridge), heavy vehicle models, dynamic aircraft and vessel meshes. |
| **Tier 4** | On-Demand Media & Cutscenes | Lazy-Loaded | High-res cutscene voice audio, non-critical radio tracks, specialized mission set-piece props. |

---

## 5. Rendering Pipeline Architecture

1. **Geometry Pass:**
   - Three.js `WebGLRenderer` with `colorSpace = THREE.SRGBColorSpace` and `toneMapping = THREE.ACESFilmicToneMapping`.
   - Dynamic frustum culling with hierarchical bounding volume checks.
   - PBR `MeshStandardMaterial` with roughness/metalness maps and vertex-color blending for asphalt variations.
2. **Shadow Cascades:**
   - Directional sun light with 3-tier Orthographic shadow cascades ($1024 \times 1024$ per cascade) optimized for street, mid-range, and aerial perspectives.
3. **Atmospheric & Weather Shaders:**
   - Rayleigh and Mie atmospheric scattering for Mumbai's golden hour, intense midday glare, and smog-tinted evening twilight.
   - Monsoon precipitation shader with screen-space raindrop streaks, puddles with normal-map ripples, and dynamic ground wetness roughness modulation.
4. **Post-Processing Pipeline:**
   - UnrealBloomPass (threshold: 0.85, strength: 0.35, radius: 0.4) for neon signage and vehicle headlights.
   - Fast Approximate Anti-Aliasing (FXAA) ensuring high frame rates on integrated GPUs.

---

## 6. Physics Architecture (Rapier 3D WASM)

1. **Rapier World:**
   - Continuous collision detection (CCD) enabled on high-speed dynamic rigid bodies (motorcycles, sports cars, aircraft).
   - Collision groups configured with bitmasks:
     - Group 0 (0x0001): Static terrain, roads, buildings.
     - Group 1 (0x0002): Player character kinematic capsule.
     - Group 2 (0x0004): Ground vehicles & suspension raycasts.
     - Group 3 (0x0008): Rotorcraft & fixed-wing aircraft hulls.
     - Group 4 (0x0010): Watercraft & ocean buoyancy probes.
     - Group 5 (0x0020): Dynamic props & street furniture.
2. **Kinematic Character Controller:**
   - Up-vector $[0, 1, 0]$, maximum slope climbing angle $45^\circ$, auto-stepping height $0.35$m.
   - Ground projection raycasts preventing stair jitter and floating artifacts.
3. **Vehicle Raycast Physics:**
   - 4-wheel and 2-wheel suspension raycasts calculating spring displacement, damping forces, and lateral tire friction ellipses.

---

## 7. Character Systems & Four Protagonists

BAMBai features four canonically distinct protagonists, selectable at boot and swappable via the in-game smartphone menu after Chapter 5:

1. **Aarav Patel (The Hustler):**
   - *Specialization:* High-speed vehicle handling, gully motorcycle evasion, illegal street races.
   - *Signature Trait:* Adrenaline Surge (brief time dilation when drifting).
2. **Arjun Rao (The Ex-Cop):**
   - *Specialization:* Firearm precision, tactical defense, law enforcement disguise.
   - *Signature Trait:* De-escalation / Authority Presence.
3. **Naina Sen (The Tech Hacker):**
   - *Specialization:* Drone piloting, traffic light signal manipulation, electronic locks.
   - *Signature Trait:* Network Scan & Surveillance bypass.
4. **Meera Deshmukh (The Syndicate Insider):**
   - *Specialization:* High-stakes negotiation, port smuggling routes, maritime operations.
   - *Signature Trait:* Black Market Access & Maritime clearance.

---

## 8. Audio Pipeline Architecture

1. **Spatial Audio Engine:**
   - Web Audio API `AudioListener` attached to active camera with exponential distance attenuation.
   - Procedural Doppler effect on sirens, passing local trains, and aircraft flybys.
2. **Radio System:**
   - 5 distinct Mumbai radio stations:
     - *Radio Mirchi 98.3* (Bollywood hits & lively RJ banter).
     - *Red FM 93.5* (Bajaate Raho! Hindi rap, indie pop, and satire).
     - *Radio City 91.1* (Classic retro Hindi cinema).
     - *AIR Rainbow 107.1* (Multilingual civic announcements, English & Marathi).
     - *Bambai Pirate Radio 108.0* (Underground electronic, city conspiracy bulletins, syndicate intercepts).
3. **Procedural Vehicle Audio:**
   - Multi-oscillator synthesis for engine RPM, turbo whine, tire squeal, and rotor blade chop ($f = \text{RPM} \times \text{blades} / 60$).

---

## 9. Performance & Memory Budgets

| Metric | Target (Standard Laptop - 8 GB RAM / Intel Iris) | Target (High-End PC) | Hard Ceilings |
|---|---|---|---|
| Frame Rate | 60 FPS (Medium Settings) | 120 FPS (Ultra Settings) | $\ge 45$ FPS in heavy monsoon |
| Cold Boot (Time-to-Interactive) | **< 15 seconds** | **< 6 seconds** | Must not block main thread |
| JS Heap Usage | < 380 MB | < 650 MB | < 800 MB (avoid OOM) |
| WebGL Draw Calls | 350–550 per frame | 800–1200 per frame | < 1,500 per frame |
| Texture Memory VRAM | < 250 MB | < 600 MB | < 800 MB |
| Active Audio Nodes | $\le 32$ concurrent | $\le 64$ concurrent | Automatic voice culling |

