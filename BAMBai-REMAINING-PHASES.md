# BAMBai — Remaining Work (supersedes the old Phase 9–14 wishlist)

The old "Phase 9 Local Life → Phase 14 Polish" list was written **before** the four-protagonist branch existed. It knows nothing about the 20-chapter campaign, the story-state layer, the acts, the ending calculator, the radio-tower network, or the systems that actually shipped. This document replaces it. **Nothing here is coded yet** — it is the plan.

Every "done" claim below is evidence-backed (git commit, probe PASS, or a verified string in the shipped bundle). Everything else is marked not-started or blocked.

---

## 1. Verified build state (what actually ships today)

| System | State | Evidence |
|---|---|---|
| 20-chapter campaign, 48 core missions, 4 protagonists | **DONE** | `vg`+`jg` in vendor/game.js; probes s9f PASS for arjun/meera/aarav (48 missions → chapter 21, all chapter cards, ending calculator returns an ending, zero page errors) |
| 12 side missions S0–S11 to spec | **DONE** | probe-s10 PASS (12/12 offered+completed); Koli Myths 5-visit structure, Bog Ride 3-class trial, Match Fix forks, Rooftops two-ways |
| Acts I–IV + Act I cliffhanger + chapter cards + bulletins | **DONE** | commits 1c307cc…685688c; 30 bulletin mp3s (vo/index.json 31 ids) |
| Story-state layer (save.storyExt, evidence, bonds, vars, world flags, req gating, ending calc) | **DONE** | vendor/story-state.js; probe-s11 PASS (koli gate: hidden at bond 0, offered at 3) |
| HUD debt ticker | **DONE** | commit 2911e69 (.nu-debt + setDebt wired from save.debt) |
| Vehicle handling specs (mass/grip/accel/power/twoWheeler/drift/antiRoll…) | **DONE (spec level)** | vehicle.js: 26 `spec` occurrences; physics reads them |
| Photo mode (filters, frames, save-to-downloads) | **DONE** | `fb` class in game.js (verified) |
| Smartphone (messages/routes/FoodDash/CashPay/camera/collections/radio/settings/dialer) | **DONE** | `ph-home` + app ids verified in game.js |
| Big map screen | **DONE** | `nu-bigmap`/`bigMap()` in hud.js |
| Quality presets (low/med/high + "smoother play" toast) | **DONE** | quality.js + toast verified |
| Monsoon scheduler | **DONE** | S5 commit 25472f2 (targetRain) |
| Radio stations + Act I/II bulletins | **DONE** | audio.js/menus.js station names verified; bulletins ch1–10 |
| Challans counter | **PARTIAL** | `hb.challans` exists; no speed-trap/camera flow verified |
| Zone A map (real OSM South Mumbai) | **DONE** | 534 blocks/3,151 footprints, sea polygon, monsoon/flood |
| Zone B–E maps (Central/Western/Harbour/Thane-Kalyan) | **BLOCKED** | parallel session's OSM pipeline; no Dadar/Sion/Kurla in vendor/map.js (verified) |
| Aarav/Naina/Meera GLBs | **BLOCKED** | assets/chars/ has no aarav.glb/naina.glb/meera.glb (verified); Meera = saree placeholder |
| Human VO | **BLOCKED** | 37 WAVs are SAPI David (synthetic); human re-record is an external commission |
| UI-BADGE-17 "Bambai Bhairavi" art | **BLOCKED** | def wired, `art/ui/` has no badge art for it (verified); house fallback path only |

---

## 2. The old wishlist, honestly mapped

| Old phase item | Actual state |
|---|---|
| P9-1 local trains rumble past + commuter bursts | **NOT STARTED** (needs Zone B rail geometry first) |
| P9-2 dabbawala cycles | **NOT STARTED** (agent type + schedule) |
| P9-3 monsoon puddles/wet shader/friction drop | **PARTIAL** (monsoon scheduler + flood exist; wet shader/SSR/friction-tag unverified) |
| P9-4 auto meter-vs-haggle | **DONE** (side-meter mission + haggle dialogue; `meter` fare system in old missions) |
| P9-5 street-food stalls with timed queues | **PARTIAL** (foodStreet place + stalls exist; timed queue agents not built) |
| P9-6 Ganpati/Dahi Handi/Diwali events | **PARTIAL** (signage/festival names exist; calendar events not built) |
| P9-7 BEST bus stops/timetables/boarding | **PARTIAL** (buses/deckers + route LEDs exist; fixed-stop sim not built) |
| P10-1 handling profiles | **DONE** (spec table) |
| P10-2 gear/RPM sim | **NOT STARTED** |
| P10-3 damage/deformation | **NOT STARTED** (holeHits/bump exist; no damage LODs) |
| P10-4 fuel/breakdowns | **NOT STARTED** |
| P10-5 parking/valet minigame | **NOT STARTED** |
| P10-6 police chase + challan flow | **PARTIAL** (wanted music window + challans counter; no camera flow) |
| P10-7 customization garage | **NOT STARTED** |
| P11-1 mission DSL + VM | **NOT STARTED** (missions are hand-authored JS in the shipped idiom — deliberate, keeps engine keys stable) |
| P11-2 reputation/district-control map | **NOT STARTED** (bonds/trust/compromise/evidence vars exist; no district map) |
| P11-3 voiced cutscenes + lip-sync | **PARTIAL** (cutscenes + e.say + TTS; no morph lip-sync) |
| P11-4 side-quest templates | **DONE** (12 side missions hand-authored; journal UI not built) |
| P11-5 dynamic crime spawner | **NOT STARTED** |
| P11-6 festival missions | **NOT STARTED** |
| P11-7 New Game+ / chapter select | **PARTIAL** (`?mission=` deep link exists; no NG+ inventory) |
| P12 city systems (economy, heatmap, AQI, power, water, noise, emergencies) | **NOT STARTED** |
| P13-1 map screen | **DONE** (big map; traffic heatmap overlay not built) |
| P13-2 smartphone | **DONE** (apps; Ola/Uber cab-call flow not built) |
| P13-3 photo mode | **DONE** |
| P13-4 radio RJ banter | **PARTIAL** (stations + bulletins; RJ segments + song requests not built) |
| P13-5 clip recorder (B key) | **NOT STARTED** |
| P13-6 credits/CC-BY viewer | **PARTIAL** (Tg credits roll exists; searchable viewer not built) |
| P13-7 accessibility options | **NOT STARTED** |
| P14-1 quality presets | **DONE** |
| P14-2 tile streaming | **NOT STARTED** |
| P14-3 context-lost recovery | **NOT STARTED** |
| P14-4 CI screenshot matrix | **PARTIAL** (probe screenshots exist; no CI) |
| P14-5 memory-leak audit | **NOT STARTED** |
| P14-6 build pipeline parity | **PARTIAL** (vite dev + static preview; no dist build) |
| P14-7 i18n scaffold | **NOT STARTED** |

---

## 3. The real remaining phases

**R1 — Regions (blocked on the parallel map session).** When Zone B lands: re-point Ch5–8 mission POIs from Zone A stand-ins to real Central Line geometry; then Zones C–E OSM extracts (pipeline exists). *Acceptance: Ch5–8 missions play on Zone B places; probe re-run per protagonist.*

**R2 — Characters (blocked on art).** Commission aarav.glb / naina.glb / meera.glb; wire `?lead=` chargen + lead-switch phone app (Ch 6+); save-v2 migration for v1 Creek Files saves. *Acceptance: four leads selectable at boot; v1 save loads without loss.*

**R3 — City life (P9 remainder).** Trains (needs R1), dabbawala agents, stall queues, festival calendar, BEST stop sim, wet-shader monsoon. *Acceptance: the old P9 exit test — Andheri 18:30 walk — in one frame at 60 fps.*

**R4 — Wheels (P10 remainder).** Gear/RPM, damage LODs, fuel/breakdowns, parking, challan flow, garage. *Acceptance: the old P10 exit test — 02:00 tanker, pothole bumper loss, garage repaint, 3-star escape.*

**R5 — Kahaani (P11 remainder).** Reputation/district map, voiced cutscenes + lip-sync, crime spawner, festival missions, NG+. *Acceptance: "Monsoon Rescue" end-to-end with reputation shift changing the next mission.*

**R6 — City systems (P12).** Economy tick, congestion heatmap, AQI, power cuts, water mafia, noise, emergencies. *Acceptance: 30-min unattended run shows rush hour, AQI rise, power cut, tanker mission, fire brigade.*

**R7 — Player tools (P13 remainder).** Heatmap overlay, cab-call flow, RJ banter + requests, clip recorder, credits viewer, a11y. *Acceptance: the old P13 exit test — map jam → Ola → photo → Red FM joke.*

**R8 — Ship (P14 remainder).** Streaming, context-lost recovery, CI screenshots, memory audit, dist build parity, i18n. *Acceptance: `npm run build` → dist on 8 GB laptop, 60 fps Medium, zero console errors.*

---

## 4. VO pipeline (actual state)

SAPI David re-record of 37 stale WAVs **done** (gen-vo.ps1; backups in reference/osm/vo-backup/); 30 bulletin mp3s **done** (gen-bulletins.mjs, pirate filter). Human re-record, 48 kHz/24-bit WAVs, Opus manifest, RMS lip-sync — **external commission**, not started.

## 5. Cadence (honest)

R1–R2 are externally blocked. R3–R8 are each 1–3 weeks solo. The campaign spine (S0–S10) is complete and probe-verified; everything left is systems depth, art, and the map.
