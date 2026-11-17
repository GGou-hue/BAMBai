# BAMBai — Air & Water Vehicle Asset Spec (missing GLBs)
Status: **commission/procure required — none of these exist in the repo.**
Searched 2026-11-18: Poly Haven (no aircraft/helicopters/speedboats — only age-of-sail ships), Kenney (no 3D aircraft/ships/helicopters), Quaternius (no vehicle packs), Khronos glTF-Sample-Models (no vehicles), GitHub repository search (only unlicensed `yellow-digital/airplanes` — rejected), OpenGameArt (search broken: HTTP 500), three.js example GLTF library (no aircraft/watercraft), web search (provider 401 — unavailable).

Do **not** synthesize these. Art/image renders (Sketchfab CC-BY webp turnarounds in `art/vehicles/`) also do not exist for any of them.

## What the engine expects (all wired in code — only the GLBs are missing)
Vehicle framework: `vendor/vehicle-framework.js`
Spawner: `vendor/vehicle-spawner.js` / `vendor/cheat-engine.js` (cheats: NEWSBIRD, COPTER, JETSET, CARGOWINGS, SEAPLANE, OCEANKING, SPEEDDEMON, KOLIBOAT)
Preloaded land vehicles only: `vendor/vehicles.js` (`cn` list of 18 land GLBs). Air/water craft are spawn-on-demand, never preloaded.

| Suggested GLB | Type key referenced in code | Notes | Suggested budget |
|---|---|---|---|
| `helicopter_civilian.glb` | helicopter_civilian | royal/civilian Bell-style light heli | ≤ 180 KB |
| `helicopter_news.glb` | helicopter_news | news heli with searchlight | ≤ 180 KB |
| `helicopter_police.glb` | helicopter_police | police markings | ≤ 180 KB |
| `helicopter_coastguard.glb` | helicopter_coastguard | orange/white | ≤ 180 KB |
| `plane_propeller.glb` | plane_propeller | light propeller | ≤ 180 KB |
| `plane_private_jet.glb` | plane_private_jet | business jet | ≤ 200 KB |
| `plane_cargo.glb` | plane_cargo | heavier twin-prop airlighter | ≤ 250 KB |
| `plane_seaplane.glb` | plane_seaplane | amphibious (floats), harbour runs | ≤ 200 KB |
| `boat_speedboat.glb` | boat_speedboat | patrol-grade speedboat | ≤ 150 KB |
| `boat_fishing_trawler.glb` | boat_fishing_trawler | Koli trawler, rusted | ≤ 220 KB |
| `boat_police_patrol.glb` | boat_police_patrol | coastal authority boat | ≤ 200 KB |
| `boat_ferry.glb` | boat_ferry | backbay/mandwa ferry | ≤ 220 KB |
| `boat_koli.glb` | boat_koli | Koli fishing boat (cheat KOLIBOAT) | ≤ 180 KB |
| `ship_container.glb` | ship_container | container vessel (~280 m LOA) | ≤ 350 KB |
| `ship_oil_tanker.glb` | ship_oil_tanker | tanker (cheat OCEANKING) | ≤ 350 KB |
| `ship_navy_frigate.glb` | ship_navy_frigate | phantom naval frigate — fictional Indian Navy design, **no real-navy insignia** | ≤ 300 KB |

## Rules for whoever procures these
- Licence must be CC0 / CC-BY / custom commercial licence that permits redistribution with the game. No Sketchfab "standard download" without attribution; add the author + URL to the credits list in `vendor/menus.js` the same way the car entries are credited.
- All ship/navy/aircraft designs must be **fictional** (Cockpit-like bevel edges fine; real insignia forbidden). Bureau-like fictional liveries only.
- GLB (binary glTF), ≤ ~350 KB each, Draco-compressed, embedded textures ≤ 1 K where possible, scale set at metres — the framework and spawner both assume real-world metres.
- Rigging/animation is not required; rotors may be static (framework has flight controllers but no rotor blendshape system yet).
- On drop-in: add each file to `vendor/vehicles.js` preload `cn` list (optional — only if we want them preloaded; aircraft are **not** preloaded today by design), extend the spawn-safe logic if needed, re-run boot probe + s10/s11 regressions.

## Why this is not done
The previous art/commission work (cars: 18 GLBs) is on disk with attribution — that was commissioned via Sketchfab CC-BY with attribution in credits. Air/water craft were never catalogued, commissioned, or downloaded. No engine change is needed to integrate them; this is purely a procurement/licensing task and no legitimate procurement source was reachable from this environment at the time of writing.