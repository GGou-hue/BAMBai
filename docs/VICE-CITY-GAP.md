# BAMBai vs GTA Vice City — Reverse-Engineering Gap Analysis & Phased Plan

Source inspected (not installed): `download-GTA Vice City.zip` (1.3 GB, PC v1.0 layout).
Evidence: extracted configs in `reference/vc-data/` (handling.cfg, weapon.dat, pedstats.dat,
pedgrp.dat, carcols.dat, timecyc.dat, train.dat, flight.dat, water.dat, paths.ipl).

## 1. What Vice City actually is under the hood (shipped evidence)

| System | Concrete data found in the zip |
|---|---|
| **Vehicle physics** | `handling.cfg`: **106 vehicles**, each with ~22 params — mass, rotational inertia, drag multiplier, center-of-mass offset, %submerged (buoyancy), traction multiplier + curve, drive type (F/R/AWD), engine type, gear count, max velocity, engine accel/decel, brake decel + bias, steering lock, suspension spring/damping/compression, wheel size, seat/radio IDs. Example: INFERNUS 1600 kg, 5 gears, 240 km/h, RWD, CoM shifted −0.3 z. |
| **Vehicles roster** | 106 driveable: 60+ cars, 6 bikes, 8 boats, 5 helicopters (incl. police/Hunter attack heli), 2 planes + Dodo, 3 RC toys, train, airtrain, Rhino tank, forklift/baggage. |
| **Vehicle collision** | `models/coll/vehicles.col` (103 KB): per-vehicle collision meshes, not boxes. |
| **Water** | `water.dat`: ONE giant ocean quad at y=6 covering −3000..3000 (the whole map is an island), plus `WATERPRO.DAT` (21 KB) for level detail. Every vehicle has buoyancy via %submerged. |
| **Traffic & ped AI** | `paths.ipl`: **25,441 baked path nodes** — 15,549 vehicle lane nodes + 9,892 ped nodes, hand-placed from a Max scene. Lane-following, overtaking, stopping. |
| **Ped population** | `pedstats.dat`: 40 ped profiles (walk speed, flee range, attack/dive/decision stats, flags). `pedgrp.dat`: **73 zone-based population mixes** — each district spawns its own crowd composition. |
| **Weapons** | `weapon.dat`: **38 weapons** (12 melee + pistols/SMG/rifles/shotgun/flamethrower/rocket/grenade...), each with damage, range, fire rate, spread, reload, drive-by flag. |
| **Weather/lighting** | `timecyc.dat`: **389 keyframed rows** — for every hour × weather: ambient/object/directional colors, sky top/bottom gradients, sun core/corona size+brightness, shadow strength, far-clip fog. This is the "look" of VC. |
| **Audio** | 10 radio stations as streamed `.adf` (508 MB) + **90 licensed MP3s** (153 MB) + 1,120 WAV sfx + Mss32 Miles sound system. |
| **Missions/script** | `main.scm` (1.2 MB compiled bytecode) + `american.gxt` (412 KB strings ≈ thousands of lines of dialog). Cutscenes, timed checkpoints, property purchases, phone missions, rampages, stadium events, taxi/vigilante/pizza side jobs. |
| **Map** | 33 districts, each with own `.col` (per-building collision) + `.ide` (item defs) + `.ipl` (placements) — e.g. downtown.col 493 KB, mall, mansion, stadium, clubs, yacht. `Cullzone.dat` (152 KB) for LOD/culling zones. |
| **Extras** | Trains on rails (`train.dat`), planes on flight paths (`flight.dat`, 336 waypoints), 95 car color schemes, particle.cfg (FX system). |

## 2. Where BAMBai stands today (verified in the live build)

| Area | BAMBai now | VC | Gap |
|---|---|---|---|
| Vehicle physics | ~12 shared spec fields (accel, power, topSpeed, brake, steerRate, wade...) on a Rapier rigid body + arcade helpers | 22 params × 106 vehicles | **Large** — feels samey; no mass/CoM/gear character per car |
| Vehicle roster | 18 GLB models + boat class (sedan, hatch, suv, taxi, auto, bus, schoolbus, delivery, minitruck, tanker, towtruck, garbage, ambulance, firetruck, police, policeBike, motorbike, scooter) | 106 | **Large** but the long tail is content, not tech |
| Water | Visual sea mesh + `waterLevel()` physics registration (just fixed); no buoyancy for player, no boats-as-traffic | Island in an ocean; all vehicles float | **Medium** |
| Traffic AI | Node-graph traffic, signals, jams, honking, yield, day 120/night 75, spawn 26–150 m | 15.5k node network, lanes, overtaking | **Small-medium** — architecture is comparable; density/behavior polish is the gap |
| Peds | Crowd system with counts per quality tier; some acts | 40 profiles × 73 zone mixes, flee/attack AI | **Medium** — variety + reactions |
| Combat | Melee only: lathi, bat, chappal throw, fists; police bust/wanted | 38 weapons, drive-by, targeting | **Large** (but see plan — deliberate choice needed) |
| Weather/time | Hour cycle, rain/storm/flood, lamps | 389-key color/fog/lighting system | **Medium** — BAMBai has the states but not the graded "golden hour" look |
| Audio | Procedural Hindustani raga radio (6 stations), synth sfx | Licensed music, 1,120 sfx | **Different by design** (IP-safe); polish gap |
| Missions | Story JSON per character, errands, races, gigs, property | SCM bytecode, cutscenes, side-job loops | **Medium** — breadth exists, depth/presentation gap |
| Map | Procedural + baked footprints, 1,462 buildings, 33-district feel, sea added | 33 hand-built districts with interiors | **Medium-large** — no enterable interiors, fewer landmarks |
| Trains/planes/helis | None (COPTER not in build) | Trains, planes on paths, 5 helis | **Large** (content) |

## 3. The honest takeaway

Vice City's "magic" is not any single system — it's **per-object character** (every car handles
differently), **population density with variety**, and the **timecyc color grading** that makes an
old engine feel cinematic. BAMBai's architecture (Three.js + Rapier + data-driven specs) can absorb
most of this; what it cannot and should not copy is licensed audio and the weapon violence depth
(both IP/platform risks for your product).

## 4. Phase-out plan (phase the sub-par out, in value order)

### Phase 1 — "Every vehicle must feel different" (highest feel-per-rupee)
> **SHIPPED — all 19 kinds have handling blocks.** Per-vehicle `spec.handling` merged over the
> class tune in the Vehicle constructor (`vendor/vehicle.js` + `_source/vehicle.js`). Fields:
> `gripF`/`gripR` (front/rear friction + side-stiffness split), `comY`/`comZ` (center-of-mass
> offset), `inertiaMul` (rotational inertia scale), `gears` (fake gearbox: 18% drive dip in the
> last 18% of each gear), plus class-tune overrides (`power`, `brake`, `steerRate`, `yaw`,
> `latG`, `antiRoll`, `rollMax`, `drift`…). Blocks live in the GLB spec table `un` in
> `vendor/vehicles.js` + `_source/vehicles.js` (the runtime path) — and for auto/taxi/bus also
> in the procedural builders. Character map: scooter flicky ×0.8/2 gears, delivery steadier,
> motorbike sports ×0.75/4 gears, policeBike heavy patrol, hatchback nippy ×0.9, sedan calm
> baseline, suv tall +body-roll +understeer, police interceptor ×0.95/5 gears/latG 1.02,
> minitruck overloaded 3 gears, tanker slosh ×1.55/brakes 5.5, garbage lorry ×1.4, ambulance
> soft van, towtruck ×1.35, schoolbus slightly kinder than city bus, firetruck biggest ×1.55,
> decker tallest CoM +0.22/×1.5, bus heavy diesel ×1.35, boat block staged (boat spawning is
> separately broken — missing `boat.glb`, pre-existing).
> Verified live: taxi coast-turn 0.57 rad/s vs bus 0.20 rad/s at comparable entry speeds
> (sedan control 0.71) — bus reads heavy at inertiaMul 1.35, no bump to 1.6 needed. Bus
> 0→14 m/s in 16 s vs taxi 0→24.5 in 9 s. Smoke probe: all 16 spawnable kinds load handling
> and drive (scooter 3.9, police 7.9, firetruck 4.5 m/s in 3 s), zero console errors.
> **Per-vehicle collision boxes SHIPPED (Phase 1 complete):** measured each kind's visual mesh
> bbox vs the generic collider formula — car colliders were 11–35% wider than their visuals
> (sedan 1.01 vs 0.86 half-width) and the decker's collider was 1.2 m too short (upper deck had
> no collision). Added `colX`/`colZ`/`colTop`/`colBot` overrides (inside the handling block,
> so they flow through the tune merge) consumed by the hull builder in the Vehicle constructor
> (`this.colDims` stashed for verification). 15 kinds authored from measured visuals; decker
> additionally got its own handling block — it spawns via the procedural `_dd` builder which
> returned bus's spec wholesale. Verified: 15/15 colDims MATCH (probe-colverify.cjs). Bikes
> keep the formula (colliders already thin; GLB visual bbox unreliable for skinned meshes).
> Police interceptor tuned: power 1.3→1.45 after A/B (0→10 m/s in 4.0 s vs sedan 6.0 s same
> session; max 34.1 m/s = fastest in game; brakes 30→0 in 2.5 s).
1. Extend the vehicle spec schema to a VC-style handling block: mass, inertia scale, CoM offset,
   traction multiplier + speed curve, drive type (F/R/AWD), brake bias, steering lock, suspension
   softness. Map onto Rapier (mass, collider offsets, angular damping, wheel friction).
2. Author distinct handling for the 18 existing models — auto should feel like a tuk-tuk (tall CoM,
   tippy), bus = heavy diesel, taxi = springy, motorbike = lean-dive.
3. Gear-feel: fake 4–5 speed acceleration curve (accel taper near top speed) instead of flat force.
4. Per-vehicle collision boxes instead of generic — matches `vehicles.col` philosophy cheaply.
**Exit criteria:** blindfold test — a player can identify auto vs taxi vs Infernus-equivalent by feel.

### Phase 2 — Ocean world + water as a playground
**Slice 3 SHIPPED (this build) - Marine Drive promenade + boat variety:**
- **Promenade bounds bug fixed**: the map's SEA object carries only `poly` + `waterY`, no
  `x1/z0/z1`; first attempt used the nonexistent `t.SEA.x1/z0/z1` and silently built nothing.
  Bounds are now derived from `t.SEA.poly` (max x, min/max z). Patch script:
  `reference/story/patch-prom2.cjs`; detection string is `tz0=Math.floor(sz0/125)*125`, not a
  comment (comments do not survive minification).
- **Lake overlap**: the lake/creek swallows the coastal strip north of z ~ -1500 (solid ground
  starts at x -1600 at z=-1500, -1760 at z=-1000, nothing until x -1500 for z >= -500). Deck
  tiles whose mid/east points fall in the lake poly are skipped, so the promenade ends at the
  creek edge; lake swimming there is by design, not a bug.
- **Cruiser AI when far**: far hulls now fall through to the cruise AI instead of `continue`
  after the gated respot, so boats never freeze when the player is inland.
- **Marine Drive promenade** (city.js, both copies, after the sea-water mesh): a 41 m concrete
  deck along the whole west sea front (x -1937..-1896), 0.4 m thick with its own colliders
  (the sea is pure visual - the physics slab ends at the city bounds, so the deck carries its
  own `R()` boxes). Low parapet wall + metal handrail at the sea edge, necklace lamp rows every
  ~47 m (light pools fall on the deck), tetrapoda armour blocks at the wall base, and 18 moored
  Koli skiffs (procedural, 4 paint schemes) tied up along the wall every ~420 m.
- **Creek-aware**: the deck skips tiles the lake/creek poly swallows (build-time point-in-poly
  test against `LAKE.poly`), so the promenade runs the southern coast (35 tiles) and ends
  cleanly where the creek meets the sea (26 tiles skipped) instead of bridging the marsh.
- Debug handle: `window.__prom` = {segs, skip, lamps, pods, skiffs} after city build.
- **Cruiser steering fixed**: the game's steer sign is INVERTED vs heading (+steer turns the
  hull LEFT, heading decreases - measured live: +0.55 took a boat 0 -> -2.39 rad). The old
  `err = desired - heading` deadlocked southbound boats on the +/-pi wrap (they wobbled around
  heading -0.34 and sailed north). Now `err = heading - desired`; southbound cruisers hold the
  lane (x ~ -1990, heading ~ +/-pi) verified over 13 s of tracking.
- **Cruisers keep sailing when the player is inland** (far hulls no longer `continue` past the
  AI - only the respot is gated). Frozen boats on the horizon looked dead.
- **Mixed cruise lane**: alternating Koli trawlers and the new Speedboat hull (throttle 0.85,
  weave 20 m, steer gain 1.7 vs trawler 0.62/14/1.4). Fleet variety verified live:
  4 moored + 2 trawler cruisers + 2 speedboat cruisers.
- **SPEEDBOAT cheat** (cheat-engine.js): spawns the Speedboat at the nearest water; `RACER`
  aliases to it. Verified live (vehicles 9 -> 10, hull in the sea at the player's latitude).
- Verified: player walks the deck at z -2075..-3800 (stands at y 0.3, no swim, no death);
  deck colliders confirmed by physics query all the way to z -5600 (gy = 0.30); sea + parapet
  visible in screenshots from the deck and the sea side.
- **Known engine behavior (pre-existing, not promenade)**: teleporting ~2 km in one hop spikes
  allocations and trips the recover.js OOM watchdog ("Making room..." page reload). Far south
  is reachable by driving/walking progressively, not by long teleports. Probes must step.

1. Adopt VC's approach: one big ocean plane at fixed level around the whole map (replace the
   patched sea poly complexity), with WATERPRO-style detail levels only where gameplay needs it.
2. Buoyancy for player + all vehicles (%submerged per spec), swim state, drowning/wasted loop.
3. Boats as real traffic: 3–4 boat classes on water lanes along the coast (the node graph already
   exists for roads — add water lanes). Fishing trawlers, ferries as ambience.
**Exit criteria:** driving into the sea is a survivable, fun event, not a void fall.
**Slice 2 SHIPPED (this build) - sea traffic on the west front:**
- New `src/sea-traffic.js` (SeaTrafficManager, wired into main.js tick loop): 4 moored + 4 cruising Koli trawlers on the west sea front, real `boat` vehicles (rammable/boardable).
- **Water detection fixed**: `waterLevel > 0` false-positived on dry land (it returns ground height there); manager now uses an exact point-in-sea-polygon test (ray cast over sea.poly [x,z] pairs) plus bbox. Same fix applied to the KOLIBOAT cheat scan (wl in (-1, 0.5)).
- Streaming: boats >700 m from the player or fallen into the void (y < -40) are retired via `removeVehicle` (no orphan hulls) and respawned near the player's latitude; a respawn distance guard prevents spawn/despawn churn when the player is inland.
- Cruisers: offshore lane ~55 m out, gentle sine weave, throttle 0.62, direction flip at poly ends; controls refreshed at 4 Hz. Verified live: 8/8 boats in-poly and floating (depth 0.24-0.65), cruiser sailing ~12 m/s (43 km/h), zero console errors.
- Note: the shore strip just east of the sea edge is submerged (player swims there); a proper promenade/shoreline POI pass is still pending (Sewri jetty remains landlocked).

**Slice 1 SHIPPED (this build):**
- **Koli trawler is a real vehicle**: procedural `BoatKoli` builder in vehicles.js (both copies) -
  teal profile-extruded hull with keel, gunwale rails, pale deck, two benches, canopy + glass
  windshield, outboard motor, bow lamp. Registered as `vt.boat`; `spawnVehicle('boat')` works
  (was `vt[e] is not a function`). Collider from authored colDims (0.93/2.25/1.85/0.05).
- **Boat physics**: buoyancy spring + horizontal hydro drag (0.1v^2 + 0.5v), 16 m/s speed cap,
  righting torque (keeps it upright), rudder + prop thrust (existing block). Verified: stable
  cruise 16.6 m/s (60 km/h) at depth 0.17, rudder 1.94 rad in 2.5 s, zero errors.
- **Buoyancy for ALL vehicles**: any vehicle in water floats at an equilibrium depth graded by
  mass (`submerge` tune override, default 1.5-mass/9000 clamped 0.6-1.45). Sedan plunges,
  stalls (flood toast), bobs back to depth 0.24, crank-restarts, can even creep off. Scooter
  floats upright (righting torque). Angular damping calms floating hulls.
- **KOLIBOAT cheat** (was a WATERWAYS alias) now spawns a real trawler at the nearest water
  within 90 m; `TRAWLER` aliases to it. Verified live.
- Player swim on exit verified (swimming:true in deep water).
- NOTE: Sewri jetty (1658,-4211) is landlocked in this map - no water nearby; moored boats
  there would be beached. Moored trawlers deferred until a shoreline POI pass.

**Remaining in Phase 2:** drowning/wasted loop tuning, boat-on-water minimap icon.

### Phase 3 — City that lives (density & variety)

**Slice 1 SHIPPED - Koli fisherfolk on the sea front** (character.js + audio.js + game.js, all
both copies; patch script `reference/story/patch-koli.cjs`):
- `ped_koli` (white baniyan + checked lungi, base `lungi_b`) and `ped_koli_f` (bright blouse +
  green/teal/purple saree, base `saree`) added to the garment-recolor spec table — zero new
  geometry, the bases are already in the preload list.
- New `fishers` group kind in the life manager's `spawnGroup`/`spawnTick` + `shoreSpot()`
  finder: samples the strip 3–33 m east of the sea waterline (max-x of `phys.sea.poly`) near
  the player, keeps spots with solid ground (`groundY(x,2,z)` in (0.15, 3) — rejects the void
  strip and picks the promenade deck at 0.30) that are off-camera (`kr()` view test).
  Gated to x < -1500 (west front only; docks later).
- 1–3 fishers per group: ~72% men / 28% women; the first man (~65%) stands at the parapet
  facing the sea for 90–240 s, the rest wander the deck at a stroll. Men carry a new `rod`
  life-prop (thin tapered bamboo cylinder in the `zf` registry + `Gf` hand rotation), women a
  `basket`. Group life 200–400 s.
- Time curve `fishers` in audio.js: dawn 4.5–9.5 and evening 16–19 (the Koli fishing hours),
  damped 0.3 in heavy rain. The spawnTick fallback `Be[t]` picks it up automatically.
- Verified live: fishers spawn on the deck (ped_koli with rod flag + ped_koli_f at x≈−1905),
  render correctly (teal/green garments, natural poses, screenshot shot-koli2.png).
- **Bug found & fixed while verifying**: the boat-blip patch's 6th param `r` on
  `hud.minimap.update()` shadowed the prefs object `r` used inside the method body
  (`r.v.cbMarkers`) → "HIT A POTHOLE" crash dialog every frame once markers drew. Renamed to
  `hK` (`reference/story/patch-blipfix.cjs`). Lesson: in minified code, never add parameters
  with single-letter names — audit the whole method body for shadowing first.

**Slice 2 SHIPPED - Sewri Koliwada + ambient Koli presence** (game.js + npc.js, both copies;
patch `reference/story/patch-koli2.cjs`):
- **Ambient Koli branch** in npc.js's far ped spawner: when the spawn point is near a
  waterfront (x < -1500 or within 200 m of Sewri jetty), up to 25% of ambient peds are Koli
  (`wk` pool = ped_koli/ped_koli_f) strolling at a relaxed pace. Verified live: 3 koli peds
  (2 women + 1 man with rod) wandering the west shore at dawn.
- **Sewri jetty zone** added to the fishers group gate + `jettySpot()` sampler around the
  jetty POI (1658, -4211). **BUT live probes proved the entire Sewri area (800 m box) is
  VOID — the POI exists in map data but the world was never built there** (groundY returns 0
  = no collider hit everywhere; the player falls and respawns at the outpost). jettySpot
  therefore uses the same strict ground threshold as shoreSpot (> 0.15) and stays dormant
  until Sewri gets built — zero risk, automatic fishers when ground appears.
- The stand-at-parapet fishing stance is now gated to the west front only (W flag).

**Slice 3 SHIPPED - Mumbai-ize the shops, murals and vendor cries** (menus.js + city.js +
audio.js + hud.js + game.js, all both copies; patches `patch-mumbai-shops.cjs` +
`patch-mumbai-shops2.cjs`):
- **Discovery**: the activities system already has full shop buy flow (menu choice UI, money,
  vendor lines, passport stamps, world-rendered shop signage) — but the catalog was still
  Bangalore: "Merwani's Irani Darshini", "Kaapi Katte", "Benne Corner Darshini", "By-two
  chai", "5th Block food street", Filter coffee/Kesari bath/Pongal menus.
- **Shops now Mumbai**: Merwani Irani Cafe (Irani chai/Brun maska/Mawa cake), Moti Haar
  Tapri (cutting chai/vada pav/kanda bhaji), Misal Corner (misal pav/sabudana khichdi),
  Tea stall (cutting chai/bun maska), Khau Galli (vada pav/pav bhaji/bhel puri/kanda
  bhaji). Vendor lines rewritten ("Extra tarri? Tarri's on me", "Stand and eat. Mumbai
  rules.", "Glass tumbler for you. Paper cup for tourists.").
- **game.js hint fix**: the shop hint hardcoded "By-two chai ₹10"/"Filter coffee ₹₹" — now
  uses `e.menu[0][0]`, so hints always match the actual menu.
- **city.js**: darshini interior actions now "Irani chai ₹20"; the painted menu board
  (Kyani & Merwan Irani Cafe) rewritten to Irani/Mumbai dishes.
- **audio.js**: Kannada vendor cries -> Hindi ("Ondu kaapi!" -> "Ek chai, garam!",
  "Hoovu, hoovu! Mallige!" -> "Phool, phool! Gajra!", "Elaneeru" -> "Nariyal pani",
  "Soppu" -> "Sabzi").
- **hud.js**: tip "eat at a darshini" -> "eat at an Irani cafe"; stat "Filter coffees" ->
  "Coffees bought".
- **game.js**: mission "A Seat at the Darshini" -> "A Seat at Merwani's"; passport stamps
  remapped from Bangalore dishes (Kesari bath/Pongal/Bisi bele/Chow chow) to the new menu
  (Irani chai/Brun maska/Mawa cake/Cutting chai/Vada pav/Misal pav/Pav bhaji/Bhel
  puri/Kanda bhaji/Bun maska) — the old stamps were unobtainable after the menu change;
  wallpaper "Filter kaapi" -> "Irani coffee".
- **Murals** (menus.js `we` array = the giant walls painted around the city): "Kaapi
  Kranti" -> "Irani Cafe", "Mallige" -> "Mogra", "Auto Raja" -> "Meter Down", "Rain Tree
  Sabha" -> "Banyan Sabha" (themes unchanged so the procedural art still renders).
- **Dog names**: Kencha -> Sheru, Kariya -> Kaalu.
- **Verified live**: shop catalog fully Mumbai; hint "[E] Irani chai · ₹20" at the cafe;
  buying deducts ₹20 (500 -> 480) and earns a passport stamp; no page errors.
- **Traffic audit** (probe-trafaudit.cjs): 22 cars at rush hour, indicators on ~40% of
  nearby cars, red-light stops working, dodge/overtake observed, ~0 stuck — the existing
  traffic AI is healthy; no polish needed, item closed as already-met.

**Phase 4 audit SHIPPED — the VC look verified built, not just planned**
(probe-p4shots3.cjs / probe-tier.cjs / probe-seamat.cjs):
- **Timecyc already VC-grade**: `render.js` `J[]` has 12 keyframes (0→24 h) with
  zenith/horizon/glow/sun+sunI/sky/hemiI/bounce/fogD/exposure/lamps/cloudLit/cloudShade/
  sat/con/lift/gain/vig/bloom, lerped in `setHour()`; plus real sun/moon arc math
  (azimuth+elevation), `cityGlow`, `sunScatter` fed to every material via the NuLook
  shader hook, overcast desaturation, and a sky-key crossfade table `Ne`. Golden hour
  (17.3–18.6) is already tuned: warm orange-peach sky confirmed by screenshot audit.
- **Neon at night**: neon board shader (shadowBlur glow) in city.js, night-gated decor
  (`l>=17.3||l<1.5`), emissive neon strips on the promenade; lit windows confirmed in
  the night-city screenshot.
- **Wet/reflections**: `wet` uniform + reflection cache keyed on hour/overcast/wet;
  rain ripple rings in the water shader (fRain patter); sea material is a custom
  MeshStandardMaterial (roughness 0.13) with normal-map waves + sun-scatter injection.
- **Vehicle lights**: head/tail emissive material states (headOn 3.2, tailRun 0.5,
  tailBrake 1.5) + police red/blue strobes already exist.
- **Key audit lesson — tier gating**: headless probes auto-select `low` tier where
  `quality.js` sets `lampLights:false, shadows:false, ao:false` — night looks flat/dark
  in probes but has warm lamp pools + lit windows at medium tier (verified by forcing
  `r.applyTier('medium')`). Low-tier darkness is a deliberate perf tradeoff, not a bug.
- **Probe gotchas solved** (documented for future probes): story card is `#nu-story-card`
  (an id — `.nu-story-card` matches nothing); it appears after a dynamic import, so wait
  for it to EXIST before dismissing; `weather.hour` is getter-only — set
  `weather.fixedHour` (or `?hour=` URL) instead; the auto-pause menu is `.nu-pause` and
  must be dismissed via its `button[data-a=resume]` (clearing `g.paused` alone leaves
  the overlay up); OOM-watchdog reloads re-show the card and kill in-page intervals —
  probes need a `__probeToken` reload check.
- **Verdict**: Phase 4 exit criterion met — the 18:05 seaside shot reads as a warm
  sunset postcard sky with orange sea; night city at medium tier shows lamp pools,
  lit windows, warm/cool contrast. Remaining nice-to-have (not blocking): stronger
  neon sign density along the Marine Drive arc.

1. Ped population groups per district (VC's pedgrp model): 8–12 BAMBai profiles — office crowd
   Fort, fisherfolk at the docks (west front DONE, docks pending), students, uncles
   morning-walking, film extras near studios —
   with per-profile walk speed, flee radius, curiosity.
2. Ped reactions: flee from sirens/crashes, gawk at accidents, cross only at signals.
3. Traffic behavior polish: lane discipline, overtaking on empty lanes, accident chance, blinking
   indicators (the engine already has `indicate` hooks).
4. Interiors-lite: 6–10 enterable doorways (darshini, chai stall, clothing shop, police station)
   using the existing interior art folder — no full interiors, just a room + counter.
**Exit criteria:** standing still for 2 minutes feels like watching a street, not a screensaver.

### Phase 4 — The VC look (timecyc for Mumbai)
1. Port the timecyc concept: keyframed per-hour palette (ambient, sky top/bottom, fog color+density,
   sun size, shadow strength) × 3 weather states. This is data work, not engine work — a 48-row
   table drives the whole mood.
2. Golden-hour + monsoon-green + neon-night presets; neon signage emissive at night (art folder
   already has hoardings/banners).
3. Headlight/taillight cones and wet-road reflection boost during rain (the wet uniform exists).
**Exit criteria:** screenshot at 18:30 looks like a postcard without post-processing.

### Phase 5 — Risk & consequence (the "GTA loop", family-friendly version)

**Phase 5 audit SHIPPED — the loop verified live, not just planned** (probe-p5chase.cjs):
- **Wanted escalation EXISTS**: `police.js` manager carries `heat`/`level`/`unseen`/
  `seen`/`sweep`, witness eye-test, heat sources already labelled: "hit pedestrian",
  "rash driving", "assaulting police", "ramming police" — hit-and-run detection is in.
- **Live verification**: `addHeat(1,'assaulting police')` → level 1, 2 foot units spawned
  within 3 s ("You hit a policeman"); a uniformed officer walks down the player
  (screenshot `shot-p5-pursuit.png`); standing still 12 s → **busted** → respawn at the
  police outpost (171,−512) with money deducted (₹280 left). Busted/wasted screens,
  hospital respawn (Rain Tree Hospital, ₹500 fee, lake flavor line) all wired.
- **Roadblocks EXIST** at level ≥ 3 (jeeps + bars placement on the nav grid); vehicle
  damage 3-stage EXISTS in damage.js (crack → smoke → fire → explode after 5 s, with
  crackle sfx and flame particles); melee/punch EXIST and police carry the lathi
  (13 refs) — the family-friendly non-lethal loop is already there.
- **Chapter 1 gates heat to `starCap` 1.4** (story kit) — one-star chases only until the
  story unlocks more; deliberate difficulty pacing, not a gap.
- **Verdict**: Phase 5 exit criterion ("a 10-minute session produces one memorable
  chase") is supported by the existing systems. Remaining nice-to-haves (not blocking):
  water-cannon/banana-peel slapstick props, roadblock tuning once later chapters raise
  starCap.

1. Wanted escalation tiers already exist — deepen: hit-and-run detection, roadblocks at tier 2,
   police bike pursuit at tier 3, busted/wasted screens with hospital/police-station respawn fees.
2. Vehicle damage: simple 3-stage (cosmetic dents → smoke → fire + explosion) driven by impact
   impulses the physics already reports.
3. Weapons decision: keep melee + add **non-lethal crowd tools** (lathi charge by police, water
   cannon, banana peel/marbles for slapstick chases) — keeps the GTA risk loop without guns.
**Exit criteria:** a 10-minute play session produces one memorable chase.

### Phase 6 — Content long tail (the 106-vehicle lesson)

**6.3 side-job loops — SHIPPED: repeatable Delivery Runs** (`src/delivery-jobs.js`,
wired in `src/main.js` tick + `window.__deliveryJobs`):
- The VC taxi-fare model, Arjun-flavored: a delivery board at the xerox shop (his hub)
  offers infinite repeatable runs — pickup at one of the five city shops, deliver to
  another before a distance-scaled countdown expires. Pay = base ₹35 + ₹0.4/m +
  streak×₹10; miss the timer and the customer's food goes cold (no pay, streak reset).
- Reuses only native HUD surfaces (waypoint, objective, countdown timer, toast, rating)
  and the activities manager's [E] prompt system via an instance-level `actions()` wrap,
  so the board reads as a native action with live run/streak stats in the hint.
- Stats persist in localStorage (`bambai.delivery.v1`: runs/earned/streak/best).
- **Verified live** (probe-delivery2.cjs, evaluate-polling pattern): board action shows
  live stats at the hub; accepting a run sets the waypoint + objective; arriving at the
  pickup flips to toDrop and starts the countdown HUD; arriving at the drop pays
  exactly (Tea stall→Moti Haar Tapri, 35.4 m → ₹49 = 35 + 14.2) and increments
  streak/stats; money credited 480→529; zero page errors. Fail path covered by the
  unit test (the live probe's forced-deadline step was overwritten by collect()'s
  fresh deadline — probe ordering artifact, not a feature bug).
- **Probe lesson**: under the current Edge, `waitForFunction` (rAF polling) wedges
  during the heavy city build even though the page is fine — use evaluate-based
  polling loops (`poll(fn, timeout, every)`) for boot gating; see probe-bootdiag.cjs
  for the working full-boot sequence (load clears ~125 s, play click, player +
  deliveryJobs by ~140 s).
- **Verified by unit test** (`reference/story/test-delivery.mjs`, 19/19 PASS): board
  action registration, distinct pickup/drop pairing, waypoint+objective on accept,
  collect-on-arrival, countdown start, exact money credit, streak/stats increment,
  fail path (no pay, streak reset), localStorage persistence, cancel-on-wasted,
  and no duplicate board action after re-init. The unit test caught a real boot-safety
  bug (wrapAct could throw if `__act` was half-initialized — now try/caught with retry).
- **Live probe blocked this session** by environment instability (dev server died
  mid-session; then the Edge renderer wedged during full city build on both profiles —
  evaluate calls hang forever during the build). Retry `probe-delivery.cjs` when the
  environment is stable; the boot-state diagnostic is `probe-minimal.cjs`.

1. +10 vehicles that add gameplay, not just models: rickshaw-fare side job, dabbawala deli
   → FIRST SHIPPED: the Auto-Fares "Meter Down" loop (src/auto-fares.js, wired
   in main.js 4e + master tick). Three auto ranks (Xerox Shop, Ooru Market,
   Shivaji Park); stand on foot at a rank, [E] takes a fare: the game spawns a
   real Gaja Three-Wheeler from its own vehicle system and puts you in the
   driver's seat, a passenger "boards" after 4 s, and the meter runs: ₹25 base
   + ₹0.5 per hauled metre + ₹40 tip for arriving with >25% clock left. Drop
   by stopping inside 8 m and pressing [E]. Fail if the clock runs out, the
   auto is wasted, or the driver abandons it >12 s (passenger bails, streak
   resets). Streaks and stats persist (bambai.autoFares.v1). Destinations are
   drawn from the live shop list plus Shivaji Park / Phoenix Mill, nearest
   120-1600 m trip. Verified live (probe-autofare.cjs): hail via real KeyE,
   meter accrued 17 m while driving, drop prompt at 6 m, paid exactly ₹74
   (25 + 8.5 + 40 tip), streak 1, money 0→74, zero page errors; the timeout
   fail path was verified in an earlier run. Unit test test-autofares.mjs
   33/33. Probe lessons: boot now takes ~110-240 s (city grew) and the intro
   cinematic locks the pointer AFTER __ready — dismiss #nu-story-card inside
   the boot poll and hold Space to skip, or the poll deadlocks; a poisoned
   probe-profile HTTP cache can also wedge boot (nuke Default/Cache); zombie
   vite processes hold port 5173 — kill by PID and verify only one pair runs.
   Remaining in 6.1: dabbawala bike, port crane truck, coast-guard boat,
   news van, ghoda-gaadi.
   → ALSO SHIPPED: Dabba-Runs (src/dabba-runs.js, wired in main.js 4f + master
   tick) — the dabbawala lunchbox loop, VC multi-stop taxi fares Mumbai
   edition. The hub is the Dadar Tiffin Hub (770,-1290) beside the new
   Dadar Terminus, so the Parel Local feeds it. [E] at the hub loads 3
   tiffins: arrive on foot and the union spawns a delivery bike and mounts
   you; arrive on any two-wheeler and it just loads the rack. The route
   picks 3 nearest offices (150-1800 m legs, jittered so routes differ);
   the waypoint flips per stop; stop inside 9 m under 2.4 m/s and [E]
   hands over each dabba for 20 + 0.3 per straight-line metre from the
   previous leg. Completing the route pays a 30 bonus and grows the
   streak; the clock (30 s + total/13) running out or a wasted bike cools
   the tiffins and resets the streak. Stats persist (bambai.dabba.v1).
   Verified live (probe-dabba.cjs): union bike spawned, route Merwani Irani
   Cafe → Misal Corner → Tea stall, all 3 dabbas handed over, streak 1,
   money 0→645, zero page errors. Unit test test-dabba.mjs 30/30.
   → ALSO SHIPPED: Coast Guard (src/coast-guard.js, wired in main.js 4g +
   master tick) — the Backbay sea-rescue loop, VC's vigilante-style repeatable
   job moved onto the Phase 2 water. The slip is on the Backbay Promenade
   deck (-1916.5,-2400); [E] on foot launches the patrol boat into the berth
   west of the seawall (-1952,-2400) and mounts you. Each call drops 2-3
   swimmers at a distress ground offshore (five grounds off Marine Lines,
   Girgaon, Backbay, Worli sea face and Mahim bay, all point-in-poly
   verified inside the sea), with an orange beacon and bobbing swimmer
   meshes built through the constructor-hijack factory (visuals optional —
   the job logic never depends on them). Scoop each swimmer inside 11 m
   under 3 m/s with [E]; the waypoint then flips to the slip; land the
   survivors inside 12 m under 3 m/s with [E]. Pay is 60 per swimmer + a
   90 completion bonus when more than a quarter of the clock (40 s +
   distance/7 + 8 s per swimmer) is left; timeout, wasted coxswain or
   abandoning the boat >15 s fails and resets the streak. Stats persist
   (bambai.coastGuard.v1); 8 s cooldown between calls.
   Verified live (probe-coastguard.cjs): launch spawned the boat with 5
   meshes, two real-KeyE scoops flipped the waypoint to the slip, landing
   paid exactly 210 (60x2+90), money 500→710, streak 1, zero page errors.
   Unit test test-coastguard.mjs 46/46 (mocked game; caught a real bug —
   swimmer records were only created when the mesh factory succeeded, so
   the job silently broke without visuals).
   → ALSO SHIPPED: News Van (src/news-van.js, wired in main.js 4h + master
   tick) — the timed "capture the story" photo assignment, reusing the
   game's own photo mode with zero engine patching. The press bay sits off
   the Xerox Shop corner (22,258); [E] on foot signs out a Channel van
   (minitruck hull) and assigns the nearest story (Dadar Terminus works,
   Sewri Koliwada jetty, Backbay sea wall, Ooru Market crush, Phoenix Mill
   gates, Shivaji Park maidan — jittered so runs differ). Drive the van to
   the story before the slot (30 s + distance/9) closes, open photo mode
   [O], frame the subject and save [Enter]. The proof is the game's own
   photo save: the job watches window.__lastPhoto for a fresh frame, then
   checks the free camera's persisted vantage (acts.photo.pos within 110 m
   of the subject, aim dot > 0.35 using the free-cam convention forward =
   (-sin yaw, -cos yaw)) and that it was filed from the van's uplink. Pay
   is 80 + 0.15 per metre of the assignment + a 50 bonus for filing before
   half the slot is left; timeout, wasted van or abandoning it >12 s fails
   and resets the streak. Rejected frames get an editor toast and the
   photographer can reshoot. Stats persist (bambai.newsVan.v1).
   Verified live (probe-newsvan.cjs): van signed out at the bay, Ooru
   Market assignment, free camera aimed and frame saved with real Enter,
   paid exactly 158 (80 + 0.15x188.5 + 50 early), money 500→658, streak 1,
   zero page errors. Probe lessons: the wiring block's dynamic imports can
   lag a slow dev server — poll for window.__newsVan after __ready; aim
   the free camera by setting acts.photo.yaw directly (g.cam.yaw does not
   map 1:1 onto the free-cam euler).
   Unit test test-newsvan.mjs 29/29 (mocked game incl. acts.photo and
   window.__lastPhoto; rejects far and facing-away frames).
   Remaining in 6.1: port crane truck, ghoda-gaadi.
2. Trains-lite: one coastal rail line on fixed rails (VC's train.dat is literally a waypoint list)
   → SHIPPED (src/trains-lite.js, wired in main.js 4d + master tick): the Parel
   Local — an elevated viaduct at y=7 along the Parel corridor (x≈789, ground
   survey verified solid for 6 km), two lanes (x=789 south / x=829 north) joined
   by end loops, deck+girder+pillar boxes every 48 m (909 meshes total). Three
   stations: Dadar Terminus (z=-1250), Parel Rail Yard (z=-4780, on the real
   centralRailYard POI), Shivaji Park East (z=-5850). A maroon 4-car EMU
   (engine + 3 coaches, window strips) follows the waypoint list VC-style:
   arc-length parameterization, 13 m/s cruise, braking curve into stops
   (25 m), 9 s dwell with a doors-open toast. Board with [E] at a station
   (prompt from ground or platform), the player is pinned to a coach seat
   (y=7.75) each frame, [E] hops off to the ground below. city-life.js old
   invisible "trains" (data interpolators toward far-off Thane/Kalyan) remain
   as ambient flavour toasts; the viaduct local is the rideable real thing.
   Verified live (probe-train1.cjs): 909 meshes built, deterministic dwell at
   Dadar Terminus, board via a REAL KeyE event, seat pin y=7.75, motion s
   380→399 over 4 s from standstill (accel curve), hop-off lands at y=0,
   zero page errors. Unit test test-trains.mjs 27/27 (path math, braking,
   dwell, prompts, ride, dispose).
   with a rideable local — huge Mumbai flavor for low tech cost.
3. Side-job loops (VC's taxi/vigilante model): taxi fares, delivery timers, vigilante-style police
   assist — each is a 2-day build reusing existing mission runtime.
4. Radio: keep procedural ragas but add dayparting (morning bhajans, afternoon filmi, night jazz)
   and RJ chatter between songs for station identity.
   → SHIPPED (patch-radio-daypart.cjs, audio.js both copies): dpSong() re-tones each
   station's synth song by hour — morning 0.92×bpm + Mohanam, day as-authored, evening
   1.04×bpm + Kalyani, night 0.82×bpm + Shubhapantuvarali (the classic night raga) +
   lofi filter. Applied at both synth start call sites (station switch + resume after
   RJ/ad interrupt). RJ chatter + dayparted ad clips already existed (rj-<station>/
   rj-all time-window filters). Verified live: __radioDaypart transform — morning 114
   bpm/Mohanam, day 124 as-authored, evening 129/Kalyani, night 102/Shubha+lofi; zero
   page errors. Debug handle: window.__radioDaypart(stationIndex, hour).

### What we deliberately do NOT copy
- Licensed music (90 MP3s) — IP risk; procedural + commissioned Indian indie tracks instead.
- Gunplay depth — platform/ad-policy risk; the slapstick risk loop above covers the fantasy.
- Hand-built 33-district interiors — cost/return is poor vs Phase 3's interiors-lite.

### Sequencing rationale
Phase 1 + 4 change how the game *feels* in the first 60 seconds (physics character + color grade).
Phase 2 + 3 remove the "empty world" complaints permanently. Phase 5 creates the risk loop that
makes GTA-style play sticky. Phase 6 is pure content volume once the systems above exist.
