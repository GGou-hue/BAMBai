# BAMBai — The City Keeps Secrets 🏙️ 🕵️ 🛵 📰 ⛵

<div align="center">

<img src="brand/amchi-bambai-graffiti-sunset-skyline.png" alt="Amchi BAMBai Graffiti Sunset Skyline" width="820">

**A High-Fidelity Browser-Based 3D Open-World Crime Thriller Set in Greater Mumbai**  
*Four Characters. Five Geographic Zones. Twenty Chapters. One City of Secrets.*

[![Three.js](https://img.shields.io/badge/Three.js-r186-000000?style=for-the-badge&logo=three.dot.js&logoColor=white)](https://threejs.org/)
[![Rapier Physics](https://img.shields.io/badge/Rapier_3D-WASM_Physics-e85d04?style=for-the-badge&logo=webassembly&logoColor=white)](https://rapier.rs/)
[![Vite](https://img.shields.io/badge/Vite-6.4-646CFF?style=for-the-badge&logo=vite&logoColor=white)](https://vitejs.dev/)
[![Node.js](https://img.shields.io/badge/Node.js-v26.13-339933?style=for-the-badge&logo=node.dot.js&logoColor=white)](https://nodejs.org/)
[![Tests Passing](https://img.shields.io/badge/Tests-15%2F15%20Passing-2fbf71?style=for-the-badge&logo=checkmarx&logoColor=white)](#verification--test-battery)
[![Expansion](https://img.shields.io/badge/Expansion-Beyond%20the%20Streets-0077b6?style=for-the-badge&logo=compass&logoColor=white)](#-bambai-beyond-the-streets-expansion)

<br/>

### 🎬 Crime Scenes & Open-World In-Engine Gameplay Reels

| | |
|:---:|:---:|
| [![Active Crime Scenes & Open-World Action](docs/crime-scenes-and-open-world.gif)](docs/crime-scenes-and-open-world.gif)<br/>**Active Crime Scenes & Open-World Action Reel**<br/>*Forensic chalk outlines, toxic creek drums, Platform 6 railway murder, Marine Drive street chases & helicopter flight.* | [![20-Chapter Master Campaign Journey](docs/campaign-all-chapters-progression.gif)](docs/campaign-all-chapters-progression.gif)<br/>**20-Chapter Master Campaign Journey (Ch 1 to 20)**<br/>*Complete narrative journey from Backbay High-Rise to the Arabian Sea & Mankhurd Bridge.* |
| [![Act I Progression (Ch 1 to 6)](docs/act1-progression.gif)](docs/act1-progression.gif)<br/>**Act I: The First Body (Ch 1–6)**<br/>*The Backbay body, Xerox paper trails, toxic drums, and the harbour war.* | [![Act II Progression (Ch 7 to 10)](docs/act2-progression.gif)](docs/act2-progression.gif)<br/>**Act II: The City of Lies (Ch 7–10)**<br/>*Platform 6 at CSMT, Lower Parel mill records, burning presses, and wings above Juhu.* |
| [![Act III Progression (Ch 11 to 15)](docs/act3-progression.gif)](docs/act3-progression.gif)<br/>**Act III: Beyond the City (Ch 11–15)**<br/>*High Court injunctions, Wagle MIDC, Kalyan midnight freight, and Dombivli files.* | [![Act IV & Climax Progression (Ch 16 to 20)](docs/act4-progression.gif)](docs/act4-progression.gif)<br/>**Act IV: The Reckoning (Ch 16–20)**<br/>*Internal affairs, chawl safehouses, dead drops, broadcast stings, and the BAMBai finale.* |

</div>

---

## 📖 Executive Summary & Lore

**BAMBai — The City Keeps Secrets** is a browser-native open-world action-adventure and narrative investigation game built on **Three.js** and **Rapier 3D WebAssembly Physics**. Set in an authentic fictionalized Greater Mumbai, players navigate a sprawling criminal conspiracy spanning from the heritage promenades of South Mumbai to the industrial freight corridors of Thane, Kalyan, and Navi Mumbai.

Vikram Salvi is found dead at an unfinished high-rise in Backbay. The official police report writes it off as an accidental fall. The real story involves a toxic land reclamation scheme on a dying creek, forged coastal survey pegs, corrupt port manifests, and a ruthless syndicate (*The Rakshas Group*) dumping contaminated industrial drums into Arabian Sea inlets under the cover of monsoon downpours.

Four protagonists witness the conspiracy from distinct vantage points. As their investigations intersect, the player's choices alter character reputation, faction alliances, and ultimately shape which of four canonical endings unfolds.

---

## 🎭 The Four Protagonists

BAMBai features four playable leads, each equipped with signature gameplay abilities, authentic backstories, customized vehicle handling profiles, and independent campaign progressions:

<div align="center">

| | Protagonist | Role & Background | Signature Mechanics & Perks |
|---|---|---|---|
| 🕵️ | **Aarav Deshmukh** | **Crime Branch Detective**<br/>Methodical investigator navigating bureaucratic pressure and institutional compromise. | • **EvidenceLens Forensics**: Discovers hidden fingerprints, blood spatters, and forged documents.<br/>• **Police Interceptor Tuning**: +15% vehicle speed, +20% acceleration.<br/>• **Warrant Access**: Enters restricted police archives and crime scenes. |
| 🛵 | **Arjun Pawar** | **FoodDash Express Courier**<br/>Streetwise rider who knows every narrow gully, shortcut, and railway culvert in Central Mumbai. | • **Courier Agility**: +25% steer agility, +15% acceleration on two-wheelers.<br/>• **Gully Drift**: Rapid evasion through tight chawls, market alleys, and stairwells.<br/>• **Street Network**: Unlocks trusted mechanics, tapri discounts, and gig delivery payouts. |
| 📰 | **Naina Jagtap** | **Investigative Journalist**<br/>Independent reporter exposing political cover-ups and corporate real-estate cartels. | • **Investigative Telephoto Camera**: Optical zoom, long-distance wirephoto captures, and clue logging.<br/>• **Undercover Disguises**: Accesses high-security corporate mills and press conferences.<br/>• **Whistleblower Channels**: Exchanges encrypted files for crucial story leads. |
| ⛵ | **Meera Naik** | **Harbour Transport Operator**<br/>Koli coastal sailor running freight, passenger ferry lines, and night patrols along Thane Creek. | • **Nautical Mastery**: +35% boat thrust, +30% yaw agility across Arabian Sea tides.<br/>• **Tidal Navigation**: Traverses shallow channels during high tide; explores exposed creek beds at low tide.<br/>• **Dock Brawler**: 25% blunt damage resistance and heavy industrial cargo inspections. |

</div>

---

## 🗺️ Greater Mumbai Open World (Zones A through E)

The world map is projected from real OpenStreetMap (OSM) coordinates ($x = (\text{lon} - 72.830) \times 52650$, $z = -(\text{lat} - 18.925) \times 55270$) into full 3D geometry across five distinct zones:

```mermaid
flowchart TD
    ZoneA["Zone A: South Mumbai<br/>(Colaba, Fort, Marine Drive, CSMT, Backbay)"]
    ZoneB["Zone B: Central Line & Mill Lands<br/>(Dadar Platform 6, Lower Parel Mills, Matunga, Wadala, Sewri)"]
    ZoneC["Zone C: Harbour & Navi Mumbai<br/>(Mankhurd Junction, Thane Creek Bridge, Vashi APMC, Belapur CBD, JNPT)"]
    ZoneD["Zone D: Thane Industrial Corridor<br/>(Thane Station, Wagle Estate MIDC, Kalwa Bridge, Upvan Lake)"]
    ZoneE["Zone E: Kalyan & Dombivli<br/>(Kalyan Junction, Freight Yard, Dombivli MIDC Chemical Belt, Ulhas River)"]

    ZoneA -->|Arterial Highway & WEH| ZoneB
    ZoneB -->|Harbour Rail & Eastern Freeway| ZoneC
    ZoneB -->|Central Railway Trunk| ZoneD
    ZoneD -->|Kasara / Karjat Railway Split| ZoneE
```

### 27 Key Landmark Points of Interest (POIs)
- **Zone A:** `colabaPoint`, `fortCSMT`, `marineDrivePromenade`, `motaBazaar`, `backbayTower`, `cranePlaza`.
- **Zone B:** `dadarStation`, `platformSix`, `matungaFlowerMarket`, `wadalaMonorailDepot`, `sewriJetty`, `centralRailYard`, `lowerParelMills`, `millTownChitShop`, `shivajiPark`.
- **Zone C:** `mankhurdJunction`, `mankhurdVashiBridge` (Thane Creek Bridge crossing), `vashiTollNaka`, `vashiAPMC`, `nerulLake`, `belapurCBD`, `panvelCorridor`, `jnptContainerPort`.
- **Zone D:** `thaneStation`, `wagleEstateMIDC`, `kalwaBridge`, `mumbraCreekOutpost`, `upvanLake`.
- **Zone E:** `kalyanJunction`, `kalyanFreightYard`, `dombivliMIDC`, `dombivliStationEast`, `ulhasRiverTerminal`.

---

## 🌟 Core Gameplay Systems & Engine Overhaul

### 1. 20 Narrative Chapters with Full Multilingual Dialogue
Every single one of the 20 chapters from [ch1-the-file.json](story/dialogue/ch1-the-file.json) to [ch20-bambai.json](story/dialogue/ch20-bambai.json) is fully authored, wired into the story engine, and verified. The campaign is structured into four overarching Acts:
- **Act I: The First Body (Chapters 1–6):** *The Body at Backbay*, *Paper Trails*, *Eleven After Eleven*, *The Harbour Doesn't Sleep*, *The Match-Fix*, *The Harbour War*.
- **Act II: The City of Lies (Chapters 7–10):** *Platform Six*, *The Western Ledger*, *The Burning Press*, *The Other Side of the City*.
- **Act III: Beyond the City (Chapters 11–15):** *The Stay Order*, *Thane: The Invisible Border*, *The Last Train to Kalyan*, *The Dombivli Files*, *The Harbour Beyond*.
- **Act IV: The Reckoning (Chapters 16–20):** *Internal Affairs*, *The Family Man*, *Dead Drop*, *The City on Record*, *BAMBai*.

Each chapter features authentic multilingual dialogue in English, Hinglish, and Marathi, forensic evidence gathering, camera staging, and consequential branching decisions that feed into the ending matrix (*The Paper*, *The Badge*, *The Empire*, or *The Rakshasa*).

### 2. Vehicle Physics, Wheels Simulation & Drifting (`src/wheels.js`)
- **Realistic 5-Speed Transmission**: Reverse, Neutral, and Gears 1 through 5 with active RPM calculation ($800\text{--}7200$ RPM) and acoustic gear shift cues.
- **Nitrous Oxide (NOS) Injection**: Press `[Shift]` or `[N]` in vehicle for an instant +40% acceleration surge with exhaust flames and dynamic FOV expansion.
- **Handbrake Drifting & Slip-Angle Physics**: Press `[Space]` in vehicle to break rear traction, initiating high-speed drifts with tire screech audio, smoke particles, and live drift scoring.
- **Fuel Mechanics & Refueling**: Real-time petrol/diesel consumption with roadside breakdowns on empty tanks; refuel at petrol pumps and garages across Mumbai.
- **Pothole Impacts & Bumper Loss**: High-speed impacts ($> 45$ km/h) into deep monsoon potholes detach vehicle bumpers, degrade structural integrity, and compromise handling.
- **Garages & Repaints**: Mechanics in Lower Parel, Wagle Estate, and Sewri repair hulls, replace detached bumpers, and spray custom body colors.
- **Traffic Police E-Challans**: Automated speed cameras ticket overspeeding ($> 75$ km/h) and reckless driving with direct fines deducted from player funds.

### 3. Living City Systems & Dynamic Economy (`src/city-systems.js`, `src/city-life.js`)
- **Central & Harbour Local Trains**: Animated electric multiple units (EMUs) circulating along 8-station railway corridors with live station arrival announcements.
- **Dabbawala Bicycle Couriers**: Timed lunch-box couriers navigating between railway hubs and business districts.
- **Roadside Chai Tapris & Commuter Queues**: Dynamic cutting-chai stall crowds and BEST double-decker bus queues that scale realistically during rush hour.
- **60-Second Economy Tick**: Fluctuating rates for petrol, diesel, private water tankers, and wholesale vegetable indices at Vashi APMC.
- **Monsoon Weather & Tidal Calculations**: Real-time rain accumulation, wet road reflections, and Arabian Sea semi-diurnal tides ($-0.85\text{m}$ low tide to $+1.25\text{m}$ spring high tide).
- **Air Quality Index (AQI) & Power Cuts**: Dynamic smog/haze modulating Three.js draw distance, and rotating industrial load-shedding blackouts in Dombivli MIDC.

### 4. Open-World Activities & Side Content (`src/open-world-activities.js`)
- 🏏 **Shivaji Park Gully Cricket League**: Play overs with timing mechanics (Aggressive Lofted Drive, Placed Cover Drive) to score runs, hit sixes into the street, win cash prizes (₹500), and build street reputation.
- 📦 **Street Gigs & Dispatch**: Accept dynamic courier deliveries for FoodDash or meter taxi fares for Kaali-Peeli passengers with real-time waypoint routing.
- 🔧 **Garage Performance Tuning**: Upgrade vehicles with Stage 1 Twin-Cam engines (+25% speed), heavy bullbars (pothole immunity), and Nitrous Oxide (NOS) injectors.
- 📼 **10 Hidden Golden Cassette Tapes**: Discover rare historic cassette tapes hidden at iconic landmarks to unlock retro music tracks.
- 🍲 **Community Relationships & Safehouses**: Build trust with local characters like Shobha Aunty (home-cooked meals restore 100% stamina), Ramanna Auto, and Salim Bhai Docks.
- ☕ **Bambai Irani Cafe Passport**: Collect authentic cafe stamps by ordering bun maska, chai, and keema pav across Mumbai's iconic Irani cafes.

### 5. Interactive Quick-Action Radial Menu & Tactical Agility Controls (`src/radial-menu.js`, `src/signature-mechanics.js`)
- **Quick-Action Radial Menu (`[Tab]` / `[Q]`)**: Instantly freeze time and access 6 key gameplay actions via mouse click or keys `[1-6]`:
  1. 🔍 **Evidence Lens / Camera**: Toggle Aarav's UV Forensic Scanner or Naina's Press Viewfinder.
  2. 📻 **FM Radio Station**: Cycle between 6 continuous radio stations.
  3. 🚖 **Dispatch Cab**: Call a Kaali-Peeli taxi or auto to your street coordinates.
  4. 🏏 **Gully Cricket**: Launch a quick-match over at Shivaji Park.
  5. 📦 **Street Gig**: Accept an active FoodDash or parcel delivery job.
  6. 🔥 **Nitro / Garage**: Refill Nitrous Oxide (NOS) and restore vehicle hull integrity.
- **Parkour & Mobility**:
  - **Sprint Slide (`[Shift]` + `[C]` / `[Ctrl]`)**: Low-clearance knee slide under obstacles, pipes, and trucks with asphalt dust particles.
  - **Quick Roll (`[Space]` recovery)**: Instant athletic recovery when knocked down or landing from extreme heights.
  - **Adrenaline Rush**: Eating snacks or drinking cutting chai grants +30% sprint speed and infinite stamina for 10 seconds.
- **Contextual Keybinding HUD**:
  - Real-time HUD pill in the bottom corner showing contextual controls for foot locomotion, vehicle driving, and boat navigation.

### 6. Graphics & Context-Sensitive HUD (`vendor/hud.js`, `vendor/ui-overrides.css`)
- **Master Visual Theme**: Deep Charcoal (`#0d0a14`) glass panels illuminated by Warm Amber Flame (`#ff5a1f`) and Gold (`#ffb01f`) accents.
- **Live Weather & 12h Clock Component**: Real-time HUD clock (`18:30 PM`), weather status (`Saaf`, `Baadal`, `Rimjhim`, `Monsoon`, `Toofan`), and ambient Celsius gauge.
- **Context-Sensitive HUD**:
  - *On Foot:* Stamina gauge, health, and forensic evidence counter.
  - *In Vehicle:* Digital speedometer, current gear (`D`, `N`, `R`), and structural hull integrity.
  - *In Boat:* Water depth gauge, real-time coastal tide offset, and compass heading.
- **Quality Presets**: Low, Medium, High, and Ultra ($4096\times 4096$ shadows, $8\times$ MSAA, SSAO, dynamic crowd pooling).
- **Accessibility**: First-class support for `prefers-reduced-motion: reduce`, keyboard `:focus-visible` outlines, and high-contrast styling.

### 7. Continuous FM Radio with Music Streaming (`story/radio.json`)
6 dedicated radio stations playing over 65 tracks across Hindi, English, indie, and retro genres:
- **91.1 Bambaiyya FM**: Popular Bollywood, street pop, and local anthems.
- **98.3 Gully Indie**: Desi hip-hop, underground rap, and street rhythm.
- **104.0 Awaaz-e-Bambai**: Classic vintage melodies and retro coastal recordings.
- **107.1 Hustle FM**: High-energy English electronic beats and night driving synth.
- **101.4 Bambai Traffic Radio**: Live transit updates, monsoon route warnings, and acoustic tracks.
- **88.4 Koliwada Community**: Authentic coastal folk, maritime shanties, and festival dhol.
- *Smart Audio Ducking:* Music automatically lowers in volume during emergency news bulletins and seamlessly returns to full volume afterward.

---

## 🔍 Active Crime Scene Investigations & Forensic Evidence

BAMBai is an immersive open-world crime thriller where each narrative turning point unfolds at an active, meticulously detailed crime scene. Players collect forensic evidence using the in-game **EvidenceLens**, document ballistics, photograph forged manifests, and navigate police cordons across Greater Mumbai.

<div align="center">

| | |
|:---:|:---:|
| [![Crime Scene 1: Backbay High-Rise Homicide](docs/crime-scene-backbay.png)](docs/crime-scene-backbay.png)<br/>**Crime Scene 1: Backbay Unfinished Tower Homicide**<br/>*Evidence: Victim chalk outline, broken audio cassette, shattered mobile phone, yellow Mumbai Police barricade tape (मुंबई पोलीस), forensic cones 01–03, patrol jeep strobe reflections.* | [![Crime Scene 2: Retibandar Creek Toxic Dumping](docs/crime-scene-creek-drums.png)](docs/crime-scene-creek-drums.png)<br/>**Crime Scene 2: Retibandar Creek Toxic Dumping**<br/>*Evidence: Corroding blue chemical barrels leaking glowing runoff into tidal mangrove mud, sample specimen jars, discarded survey pegs, searchlight illumination, and railway bridge silhouette.* |
| [![Crime Scene 3: Platform Six CSMT Railway Breach](docs/crime-scene-platform-six.png)](docs/crime-scene-platform-six.png)<br/>**Crime Scene 3: CSMT Platform Six Homicide & Breach**<br/>*Evidence: Cordoned railway platform, bloody scuffs, abandoned briefcase overflowing with torn freight manifests, midnight suburban EMU train in maroon-and-cream livery, police investigators, and active radar HUD.* | [![Crime Scene 4: Moti Haar Press Arson Attack](docs/crime-scene-burning-press.png)](docs/crime-scene-burning-press.png)<br/>**Crime Scene 4: Moti Haar Press Arson Attack**<br/>*Evidence: Charred printing storefront, water-logged ledger remnants, fire brigade tender, EvidenceLens scan revealing Commercial Naphtha Batch NB-33 accelerant.* |
| [![Crime Scene 5: Sewri Koli Jetty Contraband Ambush](docs/crime-scene-sewri-jetty.png)](docs/crime-scene-sewri-jetty.png)<br/>**Crime Scene 5: Sewri Koli Jetty Contraband Ambush**<br/>*Evidence: Overturned fish crates spilling contraband metal cylinders, spent brass bullet casings, bullet holes in dock shed, idling twin-outboard interceptor speedboat, harbour floodlights, and refinery flares.* | [![Act I Turning Point](docs/act1-cliffhanger.png)](docs/act1-cliffhanger.png)<br/>**Act I Climax: Watershed Revelation**<br/>*The moment of institutional betrayal that fractures the investigation and forces the four protagonists into underground resistance.* |

</div>

---

## 🆕 Latest Additions — The City That Lives

Recent builds closed the biggest gaps with GTA Vice City's living-city loop. Everything below is shipped, regression-tested (14/14 suites) and live-verified in-engine:

<div align="center">

| | |
|:---:|:---:|
| [![Backbay Sea & Marine Drive at golden hour](screenshots/marine-golden.png)](screenshots/marine-golden.png)<br/>**Backbay Seafront & Marine Drive Promenade (Golden Hour)**<br/>*Continuous open water west of the city edge, walkable promenade, Koli trawler lane, buoyancy + drowning loop, `SEAWAYS` amphibious surfing.* | [![Marine Drive at night](screenshots/marine-night.png)](screenshots/marine-night.png)<br/>**The Queen's Necklace After Dark**<br/>*Time-of-day colour grading, street lamps and neon reflecting on the wet promenade.* |
| [![Parel Local EMU on the elevated viaduct](screenshots/parel-local.png)](screenshots/parel-local.png)<br/>**Parel Local — Elevated Suburban Railway**<br/>*Maroon 4-car EMU shuttling Dadar Terminus → Parel Rail Yard → Shivaji Park East with station dwells; board, ride and hop off at platforms (gif below).* | [![Koli fishing trawler](screenshots/koli-trawler.png)](screenshots/koli-trawler.png)<br/>**Koli Trawlers & Sea Traffic**<br/>*Bobbing fishing boats off the shore, moving sea lanes, spawnable trawlers (`KOLIBOAT`, `SPEEDDEMON`, `TUGMASTER`).* |
| [![Auto-rickshaw fare job](screenshots/auto-fare.png)](screenshots/auto-fare.png)<br/>**Auto-Fares — “Meter Down”**<br/>*Hail a Gaja auto at three ranks (Xerox Shop, Ooru Market, Shivaji Park), drive the passenger, meter ticks ₹25 + ₹0.5/m, early-drop tip, streaks & stats persist.* | [![Dabba-run delivery job](screenshots/dabba-run.png)](screenshots/dabba-run.png)<br/>**Dabba-Runs — Dadar Tiffin Hub**<br/>*Load 3 tiffins on any two-wheeler, race them to the nearest offices before the clock, ₹/metre payouts + route bonus and streaks.* |
| [![Coast guard sea rescue](screenshots/seafront.png)](screenshots/seafront.png)<br/>**Coast Guard — “All Boats to the Wall”**<br/>*Take the patrol boat from the Backbay Promenade slip, scoop distress swimmers off the shore and land them at the slip before the clock runs out — ₹60 per survivor + completion bonus, streaks persist.* | [![Police pursuit](screenshots/police-pursuit.png)](screenshots/police-pursuit.png)<br/>**Five-star tactical pursuit with roadblocks** |

</div>

**More in this wave**

- 🚆 **Trains-lite** — kinematic arc-following EMU on the elevated viaduct (13 m/s cruise, 25 m braking, 9 s platform dwells), real board/ride/hop-off flow.
- 🛟 **Coast Guard sea rescue** — distress calls off the Backbay shore: launch the patrol boat from the promenade slip, scoop 2–3 swimmers per call (nearly stopped, `[E]`), land them back at the slip before the clock runs out.
- 📺 **News Van photo assignments** — sign out the Channel van at the press bay (off the Xerox Shop corner), drive to the story, frame it in photo mode (`[O]`) and file it with `[Enter]` before the slot closes; the editor rejects frames that are too far or facing away. ₹80 + ₹0.15/m + early-filing bonus, streaks persist (`bambai.newsVan.v1`).
- 📻 **Radio dayparting** — every station re-tones by in-game hour (morning, midday, evening, late-night presets) via `dpSong`.
- 🏎️ **19 unique handling profiles** — every vehicle kind (cycle → tanker → bus) gets its own engine, brakes, steering, suspension and mass, tuned after Vice City's `handling.cfg` philosophy.
- 👤 **Per-character save slots** — money, checkpoints and mission progress are stored independently per protagonist; switching characters no longer bleeds saves, and each lead boots into their own story card.
- 🛺 **Cheat console fully restored** — all 21 codes (`COMEFLYWITHME`, `WATERWAYS`/`SEAWAYS`, `SKYFALL`, `MONSOON`, …) work from `~`, the phone dialer and the pause menu.

**Living-city reels**

| | |
|:---:|:---:|
| [![Marine Drive seafront in motion](screenshots/marine-drive.gif)](screenshots/marine-drive.gif)<br/>**Marine Drive at golden hour — traffic rolling past the sea** | [![Parel Local passing Dadar Terminus](screenshots/parel-local.gif)](screenshots/parel-local.gif)<br/>**The Parel Local rolling through Dadar** |
| [![Street life near Ooru Market](screenshots/street-life.gif)](screenshots/street-life.gif)<br/>**Street life near Ooru Market at dusk** | [![Police pursuit](screenshots/police-pursuit.png)](screenshots/police-pursuit.png)<br/>**Five-star tactical pursuit with roadblocks** |

---

## 🎮 Immersive Living Open-World Gameplay: Streets, Railways, Air & Sea

BAMBai's seamless open-world architecture connects ground, maritime, and aviation systems into one living metropolis:

<div align="center">

| | |
|:---:|:---:|
| [![Ground Action: High-Speed Marine Drive Street Pursuit](docs/open-world-street-chase.png)](docs/open-world-street-chase.png)<br/>**Ground Action: Kaali-Peeli Taxi & Motorcycle Street Pursuit**<br/>*Third-person driving along rain-swept Marine Drive, roadside cutting chai tapri, red BEST double-decker bus, puddle specular reflections, circular GPS radar minimap, and speedometer telemetry (74 km/h, Gear 4, 4200 RPM).* | [![Aerial & Maritime Freedom: Helicopter Flight over Sea Link](docs/open-world-aerial-skyline.png)](docs/open-world-aerial-skyline.png)<br/>**Aviation & Maritime Freedom: Marine Drive & Sea Link**<br/>*Surveillance helicopter banking over Mumbai's illuminated Queen's Necklace, Bandra-Worli Sea Link cable bridge, Coast Guard interceptors, and container freighters on the Arabian Sea with complete flight HUD avionics.* |

</div>

---

## 📸 Complete 20-Chapter Narrative Catalog & In-Engine Gallery

Every chapter of BAMBai is an authored cinematic and investigative experience featuring dedicated branching dialogues in English, Hinglish, and Marathi, forensic evidence tracking, and unique atmospheric environments.

<div align="center">

### 🏛️ Act I: The First Body (Chapters 1 – 6)

| | |
|:---:|:---:|
| [![Chapter 01: The Body at Backbay](docs/ch01-the-file.png)](docs/ch01-the-file.png)<br/>**Chapter 01: The Body at Backbay** (*बॅकबे येथील मृतदेह*)<br/>*Lead: Aarav Deshmukh (CID) · Zone A: Fort & Backbay*<br/>Investigate Vikram Salvi's fatal fall from the unfinished Backbay tower and secure the damaged cassette. | [![Chapter 02: Paper Trails](docs/ch02-paper-trails.png)](docs/ch02-paper-trails.png)<br/>**Chapter 02: Paper Trails** (*कागदी पुरावे*)<br/>*Lead: Naina Jagtap (Press) · Zone A: Mota Bazaar & Xerox Row*<br/>Trace contradictory land eviction notices and hidden payment chains through Fort's legal archives. |
| [![Chapter 03: Eleven After Eleven](docs/ch03-eleven-after-eleven.png)](docs/ch03-eleven-after-eleven.png)<br/>**Chapter 03: Eleven After Eleven** (*अकरा वाजून अकरा मिनिटे*)<br/>*Lead: Arjun Pawar (Courier) · Zone A: Moti Haar Marg & Retibandar*<br/>Intercept the midnight survey truck planting fraudulent boundary pegs across disputed coastal tracts. | [![Chapter 04: The Harbour Doesn't Sleep](docs/ch04-the-harbour-doesnt-sleep.png)](docs/ch04-the-harbour-doesnt-sleep.png)<br/>**Chapter 04: The Harbour Doesn't Sleep** (*बंदर कधी झोपत नाही*)<br/>*Lead: Meera Naik (Harbour Alliance) · Zone B: Sewri Jetty & Wadala Basin*<br/>Infiltrate the diesel barge network and negotiate access with underworld fixer Bai Firoz. |
| [![Chapter 05: The Match-Fix](docs/ch05-the-match-fix.png)](docs/ch05-the-match-fix.png)<br/>**Chapter 05: The Match-Fix** (*मॅच फिक्सिंग*)<br/>*Lead: Arjun Pawar & Meera Naik · Zone B: Shivaji Park & Dadar Central*<br/>Expose KB's betting syndicate funneling harbour hush-money through cricket bookies and couriers. | [![Chapter 06: The Harbour War](docs/ch06-the-harbour-war.png)](docs/ch06-the-harbour-war.png)<br/>**Chapter 06: The Harbour War** (*हार्बर युद्ध*)<br/>*Lead: Meera Naik & Arjun Pawar · Zone B: Sewri Koli Jetty & Retibandar*<br/>Act I Climax: Armed gunboat attack on the fishing jetty; high-speed water pursuit across the bay. |

<br/>

### 🏙️ Act II: The City of Lies (Chapters 7 – 10)

| | |
|:---:|:---:|
| [![Chapter 07: Platform Six](docs/ch07-platform-six.png)](docs/ch07-platform-six.png)<br/>**Chapter 07: Platform Six** (*प्लॅटफॉर्म सहा*)<br/>*Lead: Aarav Deshmukh & Naina Jagtap · Zone B: CSMT & Central Rail Yard*<br/>Pursue a disappearing key informant through 18:30 rush-hour crowds and discover the railway freight manifest. | [![Chapter 08: The Western Ledger](docs/ch08-the-western-ledger.png)](docs/ch08-the-western-ledger.png)<br/>**Chapter 08: The Western Ledger** (*वेस्टर्न लेजर*)<br/>*Lead: Naina Jagtap · Zone B: Lower Parel Textile Mills*<br/>Infiltrate re-developed mill compounds and break into the broker's safe to seize corporate shell ledgers. |
| [![Chapter 09: The Burning Press](docs/ch09-the-burning-press.png)](docs/ch09-the-burning-press.png)<br/>**Chapter 09: The Burning Press** (*जळणारा प्रेस*)<br/>*Lead: Naina Jagtap & Arjun Pawar · Zone A: Moti Haar Press & Xerox Row*<br/>Survive the syndicate's arson attack on Leela's print shop and smuggle out the last surviving harbour ledger. | [![Chapter 10: The Other Side of the City](docs/ch10-the-other-side-of-the-city.png)](docs/ch10-the-other-side-of-the-city.png)<br/>**Chapter 10: The Other Side of the City** (*शहराची दुसरी बाजू*)<br/>*Lead: Aarav Deshmukh & Arjun Pawar · Greater Skyway: Juhu Airstrip & Skyline*<br/>Act II Mid-Climax: Police cover is stripped; take flight above Juhu to surveil unmonitored inland routes. |

<br/>

### 🏭 Act III: Beyond the City (Chapters 11 – 15)

| | |
|:---:|:---:|
| [![Chapter 11: The Stay Order](docs/ch11-the-stay-order.png)](docs/ch11-the-stay-order.png)<br/>**Chapter 11: The Stay Order** (*स्थगिती आदेश*)<br/>*Lead: Naina Jagtap · Zone A & C: High Court & Fort Archives*<br/>Unmask the forged judicial injunction used to halt creek environmental remediation works. | [![Chapter 12: Thane: The Invisible Border](docs/ch12-thane-the-invisible-border.png)](docs/ch12-thane-the-invisible-border.png)<br/>**Chapter 12: Thane: The Invisible Border** (*ठाणे: अदृश्य सीमा*)<br/>*Lead: Aarav Deshmukh & Arjun Pawar · Zone D: Wagle MIDC & Kalwa Bridge*<br/>Extract chemical dumping manifests from industrial plants and secure the first physical toxic soil proof. |
| [![Chapter 13: The Last Train to Kalyan](docs/ch13-the-last-train-to-kalyan.png)](docs/ch13-the-last-train-to-kalyan.png)<br/>**Chapter 13: The Last Train to Kalyan** (*कल्याणची शेवटची लोकल*)<br/>*Lead: Arjun Pawar · Zone E: Kalyan Junction & Central Freight Yard*<br/>Sprint across switching tracks and crowded platforms to intercept the unmanifested 00:47 night freight. | [![Chapter 14: The Dombivli Files](docs/ch14-the-dombivli-files.png)](docs/ch14-the-dombivli-files.png)<br/>**Chapter 14: The Dombivli Files** (*डोंबिवली फाईल्स*)<br/>*Lead: Meera Naik · Zone E: Dombivli MIDC Chemical Estate*<br/>Infiltrate chemical storage warehouses and seize falsified shift logs hiding industrial casualties. |
| [![Chapter 15: The Harbour Beyond](docs/ch15-the-harbour-beyond.png)](docs/ch15-the-harbour-beyond.png)<br/>**Chapter 15: The Harbour Beyond** (*हार्बर पलीकडे*)<br/>*Lead: Aarav Deshmukh & Meera Naik · Zone C: Mankhurd-Vashi Bridge & JNPT*<br/>Act III Climax: High-speed pursuit across the Thane Creek Bridge to halt the syndicate's departing container ship. | [![Act I Climax Moment](docs/act1-cliffhanger.png)](docs/act1-cliffhanger.png)<br/>**Act I Turning Point**<br/>The watershed revelation that shatters trust among the city's authorities. |

<br/>

### ⚖️ Act IV: The Reckoning & Finale (Chapters 16 – 20)

| | |
|:---:|:---:|
| [![Chapter 16: Internal Affairs](docs/ch16-internal-affairs.png)](docs/ch16-internal-affairs.png)<br/>**Chapter 16: Internal Affairs** (*अंतर्गत चौकशी*)<br/>*Lead: Aarav Deshmukh (CID) · Zone A: Mumbai Police Headquarters*<br/>Stand before the internal disciplinary board and unmask the senior brass coordinating the cover-up. | [![Chapter 17: The Family Man](docs/ch17-the-family-man.png)](docs/ch17-the-family-man.png)<br/>**Chapter 17: The Family Man** (*कौटुंबिक माणूस*)<br/>*Lead: Arjun Pawar & Meera Naik · Zone B & C: Eastern Suburbs Chawl*<br/>Defend the protagonists' families from targeted syndicate retribution during a torrential monsoon blackout. |
| [![Chapter 18: Dead Drop](docs/ch18-dead-drop.png)](docs/ch18-dead-drop.png)<br/>**Chapter 18: Dead Drop** (*डेड ड्रॉप*)<br/>*Lead: All Four Protagonists · Zone C: Panvel Corridor & Arabian Sea*<br/>Coordinate a synchronized 3-pronged simultaneous assault: road intercept, speedboat cut-off, and aerial drop. | [![Chapter 19: The City on Record](docs/ch19-the-city-on-record.png)](docs/ch19-the-city-on-record.png)<br/>**Chapter 19: The City on Record** (*रेकॉर्डवर शहर*)<br/>*Lead: Naina Jagtap & Aarav Deshmukh · Zone A: Retibandar Transmission Mast*<br/>Hijack the city's transmission towers to broadcast the uncensored evidence to millions of citizens. |
| [![Chapter 20: BAMBai](docs/ch20-bambai.png)](docs/ch20-bambai.png)<br/>**Chapter 20: BAMBai (Grand Finale)** (*आम्ही बामबाई*)<br/>*Lead: Aarav, Arjun, Naina & Meera · Greater Mumbai Metropolis*<br/>The final reckoning. Decide who is saved, who faces justice, and which of the 4 canonical endings unfolds. | [![Monsoon Deluge in Mumbai](docs/monsoon.png)](docs/monsoon.png)<br/>**Living Atmospheric Engine**<br/>Monsoon downpour, dynamic puddle specular reflections, and realistic asphalt tyre spray. |

<br/>

### 🌧️ Atmospheric & World In-Engine Showcase

| | |
|:---:|:---:|
| ![23:00 Mumbai After Dark](docs/night.png)<br/>**23:00 — Mumbai After Dark**<br/>*Sodium streetlights, neon signs, and dramatic nighttime shadow cascades.* | ![Toxic Drum Discovery](docs/the-drum.png)<br/>**Forensic Creek Investigation**<br/>*Contaminated survey drums hidden along the Retibandar shoreline.* |

</div>

---

## 🚀 Quickstart & How to Run

### Prerequisites
- Node.js (v18+ recommended, v26 LTS fully verified)
- Modern WebGL2-compatible browser (Chrome, Edge, Firefox, Brave, Safari)

### 1. Installation
Clone the repository and install dependencies:
```bash
git clone https://github.com/your-username/BAMBai.git
cd BAMBai
npm install
```

### 2. Launch Local Development Server
Start Vite with hot-module reloading:
```bash
npm run dev
```
Open [http://localhost:5173/](http://localhost:5173/) in your browser.

### 3. Production Build
Compile optimized production assets into `dist/`:
```bash
npm run build
npm run preview
```

---

## 🎮 Controls & Protagonist Deep Links

### Keyboard & Mouse Controls
| Key | Action |
|---|---|
| `W`, `A`, `S`, `D` | Movement / Vehicle Steering & Acceleration |
| `Space` | Jump (on foot) / Handbrake (in vehicle) / Swing Bat (in cricket) |
| `Left Shift` | Sprint (drains stamina) / Nitro NOS Boost (in upgraded vehicle) |
| `E` | Contextual Interaction (talk to NPC, enter vehicle, inspect clue) |
| `F` | Signature Ability (EvidenceLens, Telephoto Camera, Gully Agility) |
| `M` | Open Interactive Big Map (zoom, pan, set waypoint) |
| `P` or `Tab` | Open Smartphone (Call Cab, Leads, Live Systems, Gigs, Cricket) |
| `Esc` | Pause Menu (Settings, Controls, Audio, Save/Load) |
| `C` | Cycle Camera Mode (Chase, Cockpit, Cinematic) |
| `~` (Tilde) | Open In-Game Cheat Console (or use Smartphone Dialer) |
| `G` | Toggle Aircraft Landing Gear |
| `[` / `]` | Extend / Retract Aircraft Wing Flaps |
| `Q` / `E` | Aircraft Pitch Down / Up & Helicopter Collective |

### ⚡ In-Game Cheat Console (`~`), Typed Codes & Phone Dialer
Press `~` (tilde) anytime to toggle the cheat box, type codes directly during gameplay, dial them on Arjun's smartphone keypad (`P` › Phone), or select them from the Pause Menu (`Esc` › Cheats). Includes 21 case-insensitive cheat codes:
- `COMEFLYWITHME` — **GTA Flying Cars**: Converts ground vehicles into flying cars with aerodynamic lift, pitch/roll banking, in-air stabilization, and dual jet exhaust contrails (`Space` / `S` / `↓` to pitch up, `W` / `↑` for jet propulsion, `A` / `D` to bank and roll)
- `WATERWAYS` / `SEAWAYS` — **GTA Amphibious Car Surfing**: Cars drive directly onto water without sinking, stalling, or flooding. Wheels fold 90° horizontally into hydrofoil hovercrafts with 4-wheel aquatic spray plumes and wakes
- `SKYFALL` — Teleport 1,500m into the sky over Mumbai with gliding chute
- `NEWSBIRD` — Spawn News broadcast helicopter with searchlight
- `COPTER` — Spawn civilian executive twin-engine helicopter
- `JETSET` — Spawn private executive business jet on nearest runway
- `CARGOWINGS` — Spawn heavy cargo aeroplane
- `SEAPLANE` — Spawn amphibious seaplane in Backbay waters
- `OCEANKING` — Spawn 280-meter container ship in deep shipping channel
- `BLACKGOLD` — Spawn coastal oil tanker in port channel
- `SPEEDDEMON` — Spawn high-power twin-outboard speedboat
- `KOLIBOAT` — Spawn authentic wooden Koli fishing trawler
- `TUGMASTER` — Spawn heavy harbour tugboat with high towing torque
- `CLEARSKY` — Set bright clear afternoon weather
- `MONSOON` — Trigger torrential Mumbai monsoon downpour with lightning
- `HEALME` — Restore player & vehicle health and fuel to 100%
- `PAISAPAISA` — Award ₹50,000 cash to player wallet
- `WANTEDZERO` — Clear all police pursuit heat stars
- `WANTEDFIVE` — Instantly trigger 5-star tactical pursuit
- `FLYBOY` — Toggle low-gravity hover glide mode

---

## ✈️🚢 BAMBai: Beyond the Streets Expansion

**Beyond the Streets** expands BAMBai beyond roads into a continuous tri-atmospheric open world:
1. **The Air World:**
   - **Helicopters:** Full collective, cyclic pitch/roll, tail rotor anti-torque, ground effect (+25% lift within 12m), vortex ring state (VRS) stall, and emergency autorotation.
   - **Helipads:** Lower Parel Pinnacle, Backbay Heights, Police HQ, Mumbai High Rig, and Nhava Sheva Port.
   - **Fixed-Wing Aviation:** Lift polars, takeoff roll ($V_r = 130$ km/h), stall dynamics ($V_{stall} = 95$ km/h), wing flaps, retractable landing gear, and Instrument Landing System (ILS) 3-degree glideslope guidance.
   - **Runways:** Juhu Aerodrome Runway 08/26 (1,140m) & CSMI International Airport BOM Runway 09/27 (3,440m).
2. **The Sea World:**
   - **Gerstner Wave Simulation:** Dynamic ocean surface with 4-wave superposition, tidal variance, and surface normal alignment.
   - **4-Point Buoyancy Solver:** Corner probes compute hull submergence, buoyant righting torque, and hydrodynamic drag.
   - **Maritime Vessels:** High-speed offshore powerboats, traditional Koli trawlers, harbor tugs, 280m container ships, and coastal oil tankers.
   - **Harbor POIs:** Mumbai Port, Sassoon Dock, Nhava Sheva (JNPA), Mankhurd Creek channel, and Mumbai High offshore drilling platform.
3. **Tri-Atmospheric Set Piece Missions:**
   - *"The Three Routes"* (Bike $\rightarrow$ Offshore Speedboat $\rightarrow$ Aerial extraction)
   - *"The Last Shipment"* (Freighter boarding assault in shipping lane)
   - *"Wings Above Juhu"* (Cyclone courier flight out of Juhu Runway 08)
   - *"Mumbai High Storm Sortie"* (Offshore oil platform helicopter insertion)

---

## 🚗🏍️🚢✈️ Complete Vehicle Compendium (From Street Cycles to Supertankers & Aircraft)

BAMBai features a unified multi-tier vehicle framework ([src/vehicle-framework.js](src/vehicle-framework.js) & [src/vehicle-spawner.js](src/vehicle-spawner.js)) simulating **38 distinct vehicles** across land, sea, rail, and air. Each vehicle model introduces tailored physics, mass inertia, acceleration curves, and specialized gameplay interactions.

### 🚲 1. Cycles, Scooters & Two-Wheelers
| Vehicle | Class / Prototype | Top Speed | Mass / Handling | In-Engine Physics & Features | Primary Role / Protagonist Affinity |
|---|---|---|---|---|---|
| **City Delivery Bicycle** | Atlas / Hero Roadster Pedal Cycle | 24 km/h | 18 kg · Ultra-agile | Zero fuel consumption, footpath hopping, curb-dismount, and narrow fish-market gully navigation | Gully shortcuts & silent investigative scouting |
| **Aero 110 Scooter** | Honda Activa / TVS Jupiter Commuter | 78 km/h | 115 kg · Agile | Continuous variable transmission (CVT), instant throttle response, tight 1.8m turning circle | Everyday Mumbai suburban street commuter |
| **Aero 110 Cargo** | FoodDash Express Delivery Scooter | 82 km/h | 130 kg · Responsive | Reinforced rear courier rack, curb-hop pothole immunity, high low-end torque | **Arjun Pawar** signature courier vehicle |
| **Raja Thumper 350** | Royal Enfield Bullet 350 Cruiser | 115 km/h | 195 kg · Heavy road grip | Deep thumping single-cylinder exhaust audio, high gyroscopic stability, heavy road inertia | Long-distance Eastern Express Highway cruises |
| **Police Thumper** | Mumbai Police Patrolling Motorcycle | 125 km/h | 205 kg · Tuned interceptor | Dual red/blue LED strobes, high-decibel pursuit siren, +15% acceleration boost | Crime Branch quick-response tactical patrol |

---

### 🛺🚕 2. Three-Wheelers & Iconic Mumbai Cabs
| Vehicle | Class / Prototype | Top Speed | Mass / Handling | In-Engine Physics & Features | Primary Role / Protagonist Affinity |
|---|---|---|---|---|---|
| **Gaja Three-Wheeler** | Bajaj Compact Kaali-Peeli Auto-Rickshaw | 62 km/h | 420 kg · Drift agile | Authentic Mumbai Black & Taxi Yellow livery, functional mechanical fare meter, 14 Devanagari rear cowl decals (`दम है तो पास कर`, `आई तुझा आशीर्वाद`, `मीटर चालू आहे`), high rear-wheel drift angle | Suburban transit, street shortcut runs & meter gigs |
| **Kaali-Peeli Taxi** | Premier Padmini / Hyundai Santro Cab | 140 km/h | 1,100 kg · Balanced | Classic Mumbai municipal taxi, rooftop luggage carrier, 4-speed manual gearbox, pothole resistance | City passenger transport & street surveillance |

---

### 🚗🚙 3. Passenger Cars, SUVs & Tactical Interceptors
| Vehicle | Class / Prototype | Top Speed | Mass / Handling | In-Engine Physics & Features | Primary Role / Protagonist Affinity |
|---|---|---|---|---|---|
| **Chotu Hatch** | Maruti Suzuki Alto / Swift Compact | 145 km/h | 890 kg · FWD Nimble | Front-wheel drive, quick city lane-weaving, low fuel consumption, compact parking footprint | Rapid suburban dashes & narrow lane getaways |
| **Saheb Sedan** | Honda City / Hyundai Verna Executive | 170 km/h | 1,220 kg · Smooth cruise | 5-speed overdrive gearbox, high top-end highway speed, executive interior camera mode | Business district transit & corporate surveillance |
| **Gajendra 4x4** | Mahindra Scorpio / Bolero Off-Roader | 155 km/h | 1,850 kg · Rugged torque | 4WD locking differential, high water clearance (powers through flooded underpasses), high ramming force | Heavy off-road traversal & storm patrol |
| **Patrol Interceptor** | Crime Branch Tactical Police Cruiser | 185 km/h | 1,480 kg · Heavy pursuit | Police sirens, reinforced tubular steel front bullbar, PIT maneuver stability, radio scanner | **Aarav Deshmukh** signature pursuit vehicle |

---

### 🚚🚌 4. Commercial Haulers, Heavy Transport & Emergency Services
| Vehicle | Class / Prototype | Top Speed | Mass / Handling | In-Engine Physics & Features | Primary Role / Protagonist Affinity |
|---|---|---|---|---|---|
| **Chhota Goods Carrier** | Tata Ace ("Chhota Haathi") Mini Truck | 95 km/h | 2,200 kg · Workhorse | Open flatbed cargo bay, high load-bearing leaf spring suspension, wholesale market access | Vashi APMC & Dadar market goods dispatch |
| **Scrap Lorry** | BMC Municipal Heavy Tipper Lorry | 85 km/h | 7,500 kg · Heavy | Hydraulic tipper bed, industrial scrap transport, severe ramming damage against roadblocks | Industrial MIDC hauling & gate-clearing |
| **Mumbai Water Tanker** | Ashok Leyland 10,000L Water Tanker | 82 km/h | 14,000 kg · High inertia | Dynamic sloshing liquid mass physics, long braking distance ($> 45\text{m}$), syndicate water contraband tanks | Syndicate water-theft ops & heavy barricade ramming |
| **BAMBai Transit Bus** | BEST Single-Decker Route 138 Red Bus | 86 km/h | 11,000 kg · Heavy chassis | Iconic red & cream livery, pneumatic passenger doors, LED destination board, commuter boarding | Public transit spine across Greater Mumbai |
| **BEST Double-Decker** | Heritage AEC / Ashok Leyland Double-Deck | 78 km/h | 13,500 kg · High center of gravity | Two-deck commuter observation point, body roll physics on tight roundabouts, classic heritage styling | Scenic South Mumbai heritage routes (Colaba to Bandra) |
| **Suburban School Bus** | Yellow Tata Starbus Student Carrier | 80 km/h | 9,500 kg · Sturdy | High-visibility yellow safety enamel, flashing warning beacons, durable suburban chassis | Suburban student commute & school route cover |
| **Emergency Ambulance** | Force Traveller EMS Critical Care Van | 130 km/h | 3,200 kg · Priority siren | Dual sirens, automated traffic yield dispersion, onboard mobile medical resuscitation unit | High-speed emergency medical rescue operations |
| **Fire Brigade Engine** | Mumbai Fire Brigade Heavy Water Tender | 92 km/h | 12,000 kg · Heavy response | High-pressure roof water monitor, equipment ladders, dual air horn sirens, heavy water pump | Disaster response, industrial fires & chemical spills |
| **Heavy Tow Truck** | Tata Heavy Breakdown Wrecker | 95 km/h | 5,500 kg · High torque | Rear hydraulic recovery boom, vehicle towing physics, roadside impound winch | Vehicle recovery & impound yard operations |

---

### 🚆 5. Suburban Railway Network
| Vehicle | Class / Prototype | Top Speed | Mass / Handling | In-Engine Physics & Features | Primary Role / Protagonist Affinity |
|---|---|---|---|---|---|
| **Mumbai Local EMU** | 12-Car Bombardier / Siemens DC-AC EMU | 105 km/h | 420,000 kg · Fixed rail | Multi-car articulated physics, open doors with commuter clusters, rhythmic rail clatter audio, automated station dwell timings | Central & Harbour Line arterial backbone |

---

### ⛵🚢 6. Maritime Watercraft & Deep-Sea Vessels (Sea World)
| Vehicle | Class / Cheat Code | Top Speed | Displacement | Water Physics & Capabilities | Primary Role / Protagonist Affinity |
|---|---|---|---|---|---|
| **Speed Demon Powerboat** | Cigarette Racing Boat<br/>`SPEEDDEMON` | 58 knots (107 km/h) | 3,200 kg · Planing hull | Twin high-output outboard engines, Gerstner wave leaping, dynamic water spray particles, sharp banking | High-speed coastal interception & smuggling chases |
| **Koli Fishing Trawler** | Traditional Wooden Trawler<br/>`KOLIBOAT` | 18 knots (33 km/h) | 12,500 kg · Full displacement | Single-cylinder marine diesel chug, authentic hand-painted wooden hull, tidal mudflat resistance | **Meera Naik** signature coastal trawler |
| **Police Coastal Patrol** | Interceptor Patrol Boat | 42 knots (78 km/h) | 6,800 kg · Deep-V hull | Blue marine strobe beacons, thermal radar camera, pursuit agility in open water | Mumbai Coastal Police harbour security & border sweeps |
| **Harbour Passenger Ferry** | Gateway-Mandwa Double-Deck Ferry | 16 knots (30 km/h) | 48,000 kg · Heavy timber hull | Open passenger observation decks, life-ring safety railings, scheduled routes to Elephanta Caves | Passenger transit across Mumbai Harbour |
| **Tug Master Harbour Tug** | Azimuth Stern Drive Tug<br/>`TUGMASTER` | 22 knots (41 km/h) | 380,000 kg · High bollard pull | 360-degree vectoring thrusters, heavy rubber bow fenders, massive towing torque for berthing freighters | Deep-water docking & container ship escort |
| **Ocean King Container Ship** | 280-Meter Freight Vessel<br/>`OCEANKING` | 24 knots (44 km/h) | 65,000 tonnes · Ultra-displacement | 8,000+ TEU shipping container stacks, 300m turning radius, bridge navigation helm, wake displacement | International shipping lanes & port heists |
| **Black Gold Oil Supertanker** | Coastal Crude Tanker<br/>`BLACKGOLD` | 18 knots (33 km/h) | 90,000 tonnes · Ultra-displacement | Massive crude petroleum storage tanks, deep draft (15m water depth required), offshore mooring at Mumbai High | Oil syndicate operations & sabotage missions |
| **Western Naval Frigate** | Coastal Missile Corvette | 32 knots (59 km/h) | 3,200 tonnes · Military warship | Grey stealth hull, radar dome arrays, Naval Dockyard mooring, restricted perimeter security | Naval defense & restricted story operations |

---

### 🚁 7. Rotorcraft & Helicopters (Air World)
| Vehicle | Class / Cheat Code | Top Speed | Ceiling / Range | Flight Model & Dynamics | Primary Role / Protagonist Affinity |
|---|---|---|---|---|---|
| **Civilian Executive Chopper** | Bell 407 / Eurocopter EC130<br/>`COPTER` | 240 km/h | 4,500 m · 600 km | 4-blade main rotor, collective lift, cyclic pitch/roll, anti-torque tail rotor, ground-effect cushion | Executive transit & corporate rooftop hops |
| **NewsBird Channel 24 Chopper** | Broadcast Helicopter<br/>`NEWSBIRD` | 230 km/h | 4,200 m · 550 km | Gyro-stabilized nose telephoto camera, high-intensity steerable searchlight, live media downlink | **Naina Jagtap** signature aerial eye |
| **Crime Branch Police Chopper** | Tactical Air Support Unit | 260 km/h | 4,800 m · 650 km | Thermal FLIR imaging, loudspeaker PA system, night-sun searchlight, tactical rappelling skids | Crime Branch air support & suspect pursuit |
| **Coast Guard SAR Chopper** | HAL Dhruv Maritime SAR | 275 km/h | 5,200 m · 700 km | Dual turboshaft engines, high-speed rescue hoist winch, emergency ocean flotation pontoons | Offshore rescue & stormy monsoon sorties |
| **Heavy-Lift Skycrane** | Sikorsky S-64 / Mil Mi-26 | 210 km/h | 3,800 m · 500 km | Extreme sling load capacity, dual turbine engines, heavy cargo air-drops onto high-rise roofs | Industrial rooftop machinery installation |

---

### ✈️ 8. Fixed-Wing Aeroplanes & Aviation (Air World)
| Vehicle | Class / Cheat Code | Top Speed | Takeoff / Runway | Aerodynamic Features & Flight Systems | Primary Role / Protagonist Affinity |
|---|---|---|---|---|---|
| **Coastal Propeller Trainer** | Cessna 172 Skyhawk | 225 km/h | Takeoff $V_r = 110$ km/h<br/>Runway: 600m | High-wing monoplane, gentle stall characteristics ($V_{stall} = 85$ km/h), manual 3-position wing flaps | Flight training & coastal surveillance |
| **JetSet Executive Business Jet** | Gulfstream G650 / Learjet<br/>`JETSET` | 850 km/h | Takeoff $V_r = 175$ km/h<br/>Runway: 1,400m | Twin rear-mounted turbofans, swept-wing high-speed cruise, retractable tricycle gear (`G`), pressurized cabin | High-altitude long-range VIP transit |
| **CargoWings Heavy Freight** | Antonov An-32 / C-130 Hercules<br/>`CARGOWINGS` | 520 km/h | Takeoff $V_r = 150$ km/h<br/>Runway: 1,100m | High-wing twin-turboprop, rear hydraulic cargo ramp, rough airstrip capability, heavy payload | Contraband freight & mid-air drops |
| **Amphibian Coastal Seaplane** | Twin Otter Amphibian<br/>`SEAPLANE` | 315 km/h | Water run: 700m<br/>Dual water/runway | Dual floats with retractable landing wheels; lands seamlessly on airport runways or Arabian Sea waters | Coastal hopper (Juhu to Backbay / Creek) |

---

## 🚀 Cold Boot Optimization (< 15 Seconds)

Previously, cold boot took 45+ seconds due to synchronous 95-GLB downloads. The new **4-Tier Staged Progressive Loader** (`src/staged-loader.js`):
- **Tier 1 (Core Shell, <5s):** WebGL2 canvas, Rapier WASM compilation, player rig, essential UI & sound bus.
- **Tier 2 (Spawn District, <15s):** Road network, collision trimeshes, 3 starter vehicles for player's district. Player gains input control!
- **Tier 3 (Progressive Stream):** Non-blocking background streaming of distant districts, bridges, heavy vehicles, aircraft, and ships.
- **Tier 4 (On-Demand Media):** High-definition narrative voice cutscenes and secondary radio tracks.

---

## 🧪 Verification & Test Battery

BAMBai enforces strict regression testing across all narrative and engine modules. Run the complete automated test suite via:

```bash
npm test
# or direct node invocation:
node reference/story/run_all_regressions.cjs
```

```
====================================================
RUNNING FULL REGRESSION BATTERY (PHASES 1 TO 10)
====================================================

Executing reference/story/test-story-state.cjs................... PASS ✓
Executing reference/story/test-phase2-character-selection.cjs... PASS ✓
Executing reference/story/test-phase3-language-audio.cjs......... PASS ✓
Executing reference/story/test-phase4-movement-mechanics.cjs..... PASS ✓
Executing reference/story/test-phase5-environment.cjs............ PASS ✓
Executing reference/story/test-phase6-graphics-hud.cjs........... PASS ✓
Executing reference/story/test-phase7-regions-dialogues.cjs...... PASS ✓
Executing reference/story/test-phase8-city-systems-wheels.cjs.... PASS ✓
Executing reference/story/test-phase9-open-world-activities.cjs.. PASS ✓
Executing reference/story/test-phase10-beyond-the-streets.cjs.... PASS ✓
Executing reference/story/test-trains.mjs........................ PASS ✓
Executing reference/story/test-delivery.mjs...................... PASS ✓
Executing reference/story/test-autofares.mjs..................... PASS ✓
Executing reference/story/test-dabba.mjs......................... PASS ✓

====================================================
ALL REGRESSION SUITES PASSED CLEANLY (14/14)!
====================================================
```

### Architectural Mirroring Guarantee
The active engine executes from `vendor/` (served statically by Vite). Historical source modules reside in `_source/`. All modified or newly authored modules (`staged-loader.js`, `vehicle-framework.js`, `vehicle-spawner.js`, `water-simulation.js`, `rotorcraft.js`, `aviation.js`, `cheat-engine.js`, `open-world-activities.js`, `game.js`, `hud.js`, `story.js`, etc.) maintain **100% byte-identical parity** verified on every build.

---

## 🛠️ Project Architecture

```
BAMBai/
├── src/                         # Source TypeScript / ES modules
│   ├── main.js                  # Application bootloader & character selection
│   ├── staged-loader.js         # 4-tier progressive streaming (<15s cold boot)
│   ├── vehicle-framework.js     # Unified vehicles (ground, rotorcraft, aviation, marine)
│   ├── vehicle-spawner.js       # Safe-area coordinate resolver & redirector
│   ├── water-simulation.js      # Gerstner ocean waves, 4-point buoyancy, wakes
│   ├── rotorcraft.js            # Helicopter collective, cyclic, tail rotor, VRS
│   ├── aviation.js              # Fixed-wing lift/stall, flaps, gear, runway ILS
│   ├── cheat-engine.js          # In-game ~ console & 21 cheat codes (incl. COMEFLYWITHME & WATERWAYS)
│   └── open-world-activities.js # Cricket, gigs, tuning & collectibles manager
├── vendor/                      # Authoritative engine modules served raw to Vite
├── _source/                     # Byte-identical mirrored modules
├── story/                       # Narrative and mission database
│   ├── dialogue/                # All 20 chapter dialogue files (ch1 to ch20)
│   ├── missions.json            # 69 missions (57 story + 12 bts) + 12 side missions (ZONE_PLAN in streaming.js)
│   ├── chapters.json            # 20 chapter structures & pacing
│   ├── characters.json          # Protagonist stats, perks, and canonical profiles
│   ├── endings.json             # 4 multi-factor decision matrix endings
│   └── radio.json               # 5 FM radio stations & track catalogues
├── docs/                        # Complete technical specifications & reports
│   ├── COMPLETE-REPOSITORY-AUDIT.md     # Master forensic repository audit
│   ├── CANONICAL-GAME-SPECIFICATION.md  # Single source of truth & campaign bible
│   ├── BUG-REGISTER.md                  # Master QA defect tracking ledger
│   ├── ENGINE-ARCHITECTURE.md           # Three.js r186 & Rapier physics deep dive
│   ├── ASSET-AUDIT.md                   # 95 GLBs & PBR resource breakdown
│   ├── MISSION-VALIDATION.md            # Validation matrix for all 69 missions
│   ├── PERFORMANCE-REPORT.md            # Frame rate, memory & draw call benchmarks
│   ├── REGRESSION-TEST-REPORT.md        # Master QA test ledger (10/10 passing)
│   └── RELEASE-READINESS.md             # Production ship & deployment checklist
├── brand/                       # High-res logos, typography, loading screens
└── reference/story/             # Automated test scripts (Phases 1 to 10)
```

---

## 🔍 SEO Meta & Search Keywords

`open-world browser game`, `Three.js open world`, `Mumbai GTA alternative`, `Rapier 3D WebAssembly physics`, `browser flight simulator`, `browser marine ship simulator`, `helicopter browser game`, `BAMBai`, `Greater Mumbai 3D map`, `OSM to Three.js`, `client-side open world game`, `PWA 3D game`, `Vite WebGL2 game`, `Indian crime thriller game`, `Shivaji Park cricket browser game`.

---

## 📜 Technology Stack & Attribution

- **3D Graphics Engine:** [Three.js](https://threejs.org/) (r186) with custom cascaded shadow mapping, tone mapping, and SMAA post-processing.
- **Physics Simulation:** [Rapier 3D](https://rapier.rs/) WebAssembly rigid-body physics.
- **Audio Synthesizer:** WebAudio API with dynamic bus routing, spatial 3D audio, and music ducking.
- **Map & Geography Pipeline:** OpenStreetMap (OSM) Overpass API converted into real-scale Three.js 3D meshes.
- **Open-Source Attribution:** All 3D assets, fonts (Baloo Tamma 2, Inter Tight, Big Shoulders Display), and audio effects are licensed under permissive open-source licenses (MIT, CC0, Apache 2.0).

---

## 👥 Credits & Licensing

- **Direction, Vibed, Coded & Design:** Dostam
- **Fictionalized Mumbai Setting:** Real geography, authentic colors, and cultural representation following strict non-commercial community guidelines.