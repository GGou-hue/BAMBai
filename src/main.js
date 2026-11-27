// Phase 3 boot: the full game — physics, player, camera rig, HUD,
// vehicles, traffic, missions — via the vendored engine's own start().
// My shell owns the page: splash, params, and the #ui root the HUD builds into.
// ?view=city still boots the Phase 2 city-only flythrough.

import { Renderer } from '../vendor/render-entry.js';
import { start as startGame, Game } from '../vendor/game-entry.js';
import { s as buildCity, l as preloadCityModels } from '../vendor/city.js';
import { d as preloadLibrary } from '../vendor/library.js';
import { FlyCamera } from './camera.js';
import { initTitleMenu } from './title-menu.js';
import { initBranding, hinglishify, speakify } from './branding.js';
import { defaultLoader } from './staged-loader.js';
import { initBootWatch, bootStage, bootFailed } from './boot-watch.js';
import { loadAllLandmarks } from './landmarks.js';
import { WeaponManager } from './weapon-manager.js';
import { WantedSystem } from './wanted-system.js';
import { MissionManager } from './mission-system.js';

initBootWatch(); // the loading screen must never sit on a silent stall
initTitleMenu();
initBranding();

const params = new URLSearchParams(location.search);
// S0 story-data hook: ?story=1 loads the campaign data layer and logs a summary.
if (params.get('story') === '1') {
  import('../vendor/story.js').then(({ default: story }) => {
    window.__story = story;
    console.log(`[story] v${story.version}: ${story.protagonists.length} protagonists, ${story.chapters.length} chapters, ${story.missions.length} missions, ${story.endings.length} endings, ${story.scenes.length} scenes`);
  });
}

// S2 protagonist framework: ?lead= or ?who=aarav|arjun|naina|meera picks the playable
// protagonist (model + spawn via vendor/game.js; prologue overlay here).
const WHO_IDS = ['arjun', 'aarav', 'naina', 'meera'];
const leadParam = params.get('lead') || params.get('who');
const who = (leadParam && WHO_IDS.includes(leadParam.toLowerCase()))
  ? leadParam.toLowerCase()
  : (typeof localStorage !== 'undefined' ? localStorage.getItem('bambai.activeWho') : null);
if (who && WHO_IDS.includes(who)) {
  window.__who = who;
  if (typeof localStorage !== 'undefined') localStorage.setItem('bambai.activeWho', who);
}

// prologue overlay fires after the game boots (not during the loading screen)
const showPrologue = async (charOverride) => {
  const { default: story } = await import('../vendor/story.js');
  const targetId = charOverride || window.__who || (typeof localStorage !== 'undefined' ? localStorage.getItem('bambai.activeWho') : null) || 'arjun';
  const p = story.protagonistById[targetId];
  if (!p?.prologue?.openingVO?.hi) return;
  const el = document.createElement('div');
  el.className = 'nu-prologue-overlay';
  el.style.cssText = 'position:fixed;left:50%;bottom:12%;transform:translateX(-50%);max-width:70%;background:rgba(12,10,8,.9);border:1px solid rgba(255,209,102,.3);box-shadow:0 8px 32px rgba(0,0,0,.65);color:#f3e9d2;font:15px/1.5 Georgia,serif;padding:16px 24px;border-radius:8px;text-align:center;z-index:999;transition:opacity 1.2s;backdrop-filter:blur(8px);-webkit-backdrop-filter:blur(8px);';
  el.innerHTML = `<div style="font-size:11px;letter-spacing:.2em;opacity:.75;color:#ffd166;text-transform:uppercase">${p.name} — ${p.role}</div><div style="margin-top:8px;font-size:16px">“${p.prologue.openingVO.hi}”</div>${p.prologue.openingVO.en ? `<div style="font-size:13px;opacity:.75;margin-top:6px;font-style:italic">“${p.prologue.openingVO.en}”</div>` : ''}`;
  document.body.appendChild(el);
  setTimeout(() => { el.style.opacity = '0'; setTimeout(() => el.remove(), 1400); }, 9000);
  console.log(`[story] playing as ${targetId} (${p.model} @ ${p.spawnPlace})`);
};

const fill = document.getElementById('boot-fill');
const label = document.getElementById('boot-label');
const progress = (p, text) => {
  if (fill) fill.style.width = `${Math.round(p * 100)}%`;
  if (text && label) label.textContent = text;
  if (text) bootStage(text);
};

const canvas = document.getElementById('game');
const quality = params.get('q') || 'high';
let r;
try {
  r = new Renderer(canvas, quality);
} catch (e) {
  label.textContent = 'This needs WebGL2 — try a current Chrome, Edge or Firefox.';
  throw e;
}
r.setHour(Number(params.get('hour') ?? 9));

// Any throw in the boot chain ends up on the loading screen instead of a
// frozen percentage the player cannot explain.
const guarded = (fn) => fn().catch((e) => { bootFailed('boot chain', e); });

const bootCity = async () => {
  // --- Phase 2 path: city only, free camera ---
  const { n: initTextureLoaders } = await import('../vendor/gltf.js');
  initTextureLoaders(r.renderer);
  progress(0.05, 'materials…');
  await preloadLibrary((d, t) => progress(0.05 + (d / t) * 0.35, 'materials…'));
  progress(0.4, 'city models…');
  await preloadCityModels(r);
  progress(0.55, 'building BAMBai…');
  const city = await buildCity(r);
  window.__city = city; // debug handle for the test harness
  progress(1, '');
  const fly = new FlyCamera(r.camera, params);
  let last = performance.now();
  r.renderer.setAnimationLoop(() => {
    const now = performance.now();
    const dt = Math.min(0.1, (now - last) / 1000);
    last = now;
    fly.tick(dt);
    city.update(dt, r.camera.position);
    r.render();
  });
  document.getElementById('boot')?.classList.add('done');
};

if (params.get('view') === 'audio') {
  // engine's audio bench: ?view=audio&test=1 runs the offline test of every clip
  const bench = (await import('../vendor/audio-entry.js')).default;
  bench(params, params);
} else if (params.has('view') && params.get('view') === 'city') {
  await guarded(bootCity);
} else {
  // --- full game: Staged Loader (Tiers 1 & 2 before interactivity, Tier 3 in background) ---
  progress(0.1, 'Tier 1: Loading Core Shell…');
  await defaultLoader.loadTier1({ renderer: r });
  for (const id of ['controls', 'hud', 'hour-wrap']) document.getElementById(id)?.remove(); // debug overlay is city-view only
  
  // Character selection: the engine supports 4 protagonists (each with its own
  // spawn place, player model, starting vehicle, stats and opening mission).
  // Unless the URL pins one (?who=/?lead=), show the selector here — BEFORE the
  // spawn district loads and the engine boots — so the pick actually applies.
  let bootWho = window.__who || (typeof localStorage !== 'undefined' ? localStorage.getItem('bambai.activeWho') : null) || 'arjun';
  if (!leadParam) {
    try {
      const { showCharacterSelect } = await import('./character-select.js');
      const chosen = await new Promise((resolve) => {
        let settled = false;
        const done = (v) => { if (!settled) { settled = true; resolve(v); } };
        showCharacterSelect({
          activeCharacter: bootWho,
          onSelect: (id, opts) => {
            if (opts?.restart) window.__restartSlot = id; // wiped after storyState attaches
            done(id);
          },
          onCancel: () => done(null), // Back to Title / Escape → keep last pick
        });
      });
      if (chosen) {
        bootWho = chosen;
        window.__who = chosen;
        try { localStorage.setItem('bambai.activeWho', chosen); } catch { }
      }
    } catch (e) {
      console.log('[charSelect] skipped:', e?.message || e);
    }
  }
  const activeWho = bootWho;
  const spawnDistrict = defaultLoader.getDistrictForProtagonist(activeWho);
  progress(0.35, `Tier 2: Loading Spawn District (${spawnDistrict})…`);
  await defaultLoader.loadTier2(spawnDistrict, { renderer: r });
  progress(0.4, 'Building the city…');
  // the engine paints its own loading screen from here; this stage is the long
  // synchronous build, so tell the watchdog about it before it starts.
  bootStage('Building the city (slow stretch)');
  try {
    await startGame(r, params);
  } catch (e) {
    bootFailed('engine start', e);
    throw e;
  }
  bootStage('Game ready');
  window.__game = Game.I; // debug handle for the test harness
  window.__stagedLoader = defaultLoader;

  // Stream surrounding sectors in background
  defaultLoader.streamTier3().catch(e => console.log('[stagedLoader] Tier 3 stream:', e));

  // Phase 1 / Phase 2: attach story-state layer on full game boot (v2 multi-slot)
  try {
    const { default: storyState } = await import('../vendor/story-state.js');
    window.__storyState = storyState.attach(Game.I, window.__who);
    if (!window.__who) {
      window.__who = storyState.getCharacter?.() || 'arjun';
    }
    const currentChapter = window.__storyState?.state?.chapter || 1;
    await defaultLoader.chapterManager.loadWindow(currentChapter);
    console.log(`[stagedLoader] Sliding chapter window activated: Ch.${defaultLoader.chapterManager.activeChapter} active, Ch.${defaultLoader.chapterManager.nextChapter} ready, previous locked`);
    // "Restart Slot" from the character selector: wipe that protagonist's
    // campaign progress now that the multi-slot save is attached.
    if (window.__restartSlot && window.__storyState?.root?.slots) {
      try {
        const rid = window.__restartSlot;
        delete window.__restartSlot;
        if (window.__storyState.root.slots[rid]) {
          window.__storyState.root.slots[rid] = window.__storyState.freshSlot(rid);
          if (window.__storyState.root.activeSlot === rid) window.__storyState.state = window.__storyState.root.slots[rid];
          window.__storyState.persist?.();
          console.log(`[storyState] restart slot: ${rid} wiped`);
        }
      } catch (e) {
        console.log('[storyState] restart slot failed:', e?.message || e);
      }
    }
  } catch (e) {
    console.log('[storyState] attach error:', e?.message || e);
  }

  // --- Master Gameplay Mechanics & Open-World Architecture Wiring ---
  try {
    // 1. Signature Protagonist Mechanics
    const { ProtagonistMechanics } = await import('./signature-mechanics.js');
    Game.I.signatureMechanics = new ProtagonistMechanics(Game.I);
    Game.I.tickers.add((dt) => Game.I.signatureMechanics.update(dt));
    window.__mechanics = Game.I.signatureMechanics;

    // 2. Wheels: Realistic Transmission, RPM, Potholes, NOS & Garages
    const { VehicleSystemManager } = await import('./wheels.js');
    Game.I.wheels = new VehicleSystemManager(Game.I);
    window.__wheels = Game.I.wheels;

    // 3. Living City Systems: Economy Ticks, AQI Haze, Power Cuts
    const { CitySystemsManager } = await import('./city-systems.js');
    Game.I.citySystems = new CitySystemsManager(Game.I);
    window.__citySystems = Game.I.citySystems;

    // 4. City Life: Central/Harbour Local Trains, Dabbawalas, Tapris, Bus Queues
    const { CityLifeManager } = await import('./city-life.js');
    Game.I.cityLife = new CityLifeManager(Game.I);
    window.__cityLife = Game.I.cityLife;

    // 4b. Sea traffic: moored + cruising Koli trawlers on the west sea front
    try {
      const { SeaTrafficManager } = await import('./sea-traffic.js');
      Game.I.seaTraffic = new SeaTrafficManager(Game.I);
      window.__seaTraffic = Game.I.seaTraffic;
    } catch (e) {
      console.log('[seaTraffic] init failed:', e?.message || e);
    }

    // 4j. Landmarks: Mumbai's iconic landmarks
    try {
      const { loadAllLandmarks } = await import('./landmarks.js');
      await loadAllLandmarks(Game.I.r?.scene, Game.I.phys);
      console.log('[Landmarks] All Mumbai landmarks loaded');
    } catch (e) {
      console.log('[Landmarks] init failed:', e?.message || e);
    }

    // 4k. Weapon System: GTA-style arsenal
    try {
      Game.I.weaponManager = new WeaponManager(Game.I);
      window.__weaponManager = Game.I.weaponManager;
      console.log('[WeaponManager] GTA-style weapon system initialized');
    } catch (e) {
      console.log('[WeaponManager] init failed:', e?.message || e);
    }

    // 4l. Wanted System: 5-star police AI
    try {
      Game.I.wantedSystem = new WantedSystem(Game.I);
      window.__wantedSystem = Game.I.wantedSystem;
      console.log('[WantedSystem] 5-star police AI initialized');
    } catch (e) {
      console.log('[WantedSystem] init failed:', e?.message || e);
    }

    // 4c. Delivery jobs: the repeatable courier loop at the xerox-shop board
    try {
      const { DeliveryJobs } = await import('./delivery-jobs.js');
      Game.I.deliveryJobs = new DeliveryJobs(Game.I);
      window.__deliveryJobs = Game.I.deliveryJobs;
    } catch (e) {
      console.log('[deliveryJobs] init failed:', e?.message || e);
    }

    // 4d. Trains-lite: the rideable Parel Local on the elevated viaduct
    try {
      const { TrainsLite } = await import(`./trains-lite.js`);
      Game.I.trainsLite = new TrainsLite(Game.I);
      window.__trainsLite = Game.I.trainsLite;
    } catch (e) {
      console.log(`[trainsLite] init failed:`, e?.message || e);
    }

    // 4e. Auto-fares: the Meter Down rickshaw passenger loop at the ranks
    try {
      const { AutoFares } = await import('./auto-fares.js');
      Game.I.autoFares = new AutoFares(Game.I);
      window.__autoFares = Game.I.autoFares;
    } catch (e) {
      console.log('[autoFares] init failed:', e?.message || e);
    }

    // 4f. Dabba-runs: the dabbawala lunchbox loop from the Dadar hub
    try {
      const { DabbaRuns } = await import('./dabba-runs.js');
      Game.I.dabbaRuns = new DabbaRuns(Game.I);
      window.__dabbaRuns = Game.I.dabbaRuns;
    } catch (e) {
      console.log('[dabba] init failed:', e?.message || e);
    }

    // 4g. Coast guard: the Backbay sea-rescue loop from the promenade slip
    try {
      const { CoastGuard } = await import('./coast-guard.js');
      Game.I.coastGuard = new CoastGuard(Game.I);
      window.__coastGuard = Game.I.coastGuard;
    } catch (e) {
      console.log('[coastGuard] init failed:', e?.message || e);
    }

    // 4h. News van: the timed "capture the story" photo assignment
    try {
      const { NewsVan } = await import('./news-van.js');
      Game.I.newsVan = new NewsVan(Game.I);
      window.__newsVan = Game.I.newsVan;
    } catch (e) {
      console.log('[newsVan] init failed:', e?.message || e);
    }

    // 4i. Port crane: the stevedore container-haul loop from the Sewri jetty
    try {
      const { PortCrane } = await import('./port-crane.js');
      Game.I.portCrane = new PortCrane(Game.I);
      window.__portCrane = Game.I.portCrane;
    } catch (e) {
      console.log('[portCrane] init failed:', e?.message || e);
    }

    // 5. Open-World Activities: Shivaji Park Cricket, Gigs, Golden Cassettes
    const { OpenWorldActivitiesManager } = await import('./open-world-activities.js');
    Game.I.openWorld = new OpenWorldActivitiesManager(Game.I);
    window.__openWorld = Game.I.openWorld;

    // 6. Cheat alias layer: fun code names bridged onto the ENGINE's real cheat
    //    system (Game.I.cheats — typed codes, backquote box, phone dialer).
    //    Must NOT overwrite Game.I.cheats: the engine's phone dialer calls
    //    Game.I.cheats.run(name), so replacing it broke every dialer cheat.
    const { CheatEngine } = await import('./cheat-engine.js');
    Game.I.cheatAliases = new CheatEngine(Game.I);
    window.__cheats = Game.I.cheatAliases;
    // Phone dialer patch: the engine's dialer calls Game.I.cheats.run(name),
    // which only knows the engine's own codes. Fall back to the alias layer
    // so dialer cheats like COPTER / PAISAPAISA also fire.
    const realCheats = Game.I.cheats;
    if (realCheats?.run && !realCheats.__aliasPatched) {
      const origRun = realCheats.run.bind(realCheats);
      const aliasEngine = Game.I.cheatAliases;
      realCheats.run = (name) => origRun(name) || aliasEngine.run(name);
      realCheats.__aliasPatched = true;
    }

    // 7. Interactive Quick-Action Radial Menu & Contextual HUD
    const { RadialActionMenu } = await import('./radial-menu.js');
    Game.I.radialMenu = new RadialActionMenu(Game.I);
    window.__radialMenu = Game.I.radialMenu;

    // Master Gameplay Tick Loop
    Game.I.tickers.add((dt) => {
      const hour = Game.I.hour?.() ?? 12.0;
      Game.I.citySystems?.update(dt, hour);
      Game.I.cityLife?.update(dt, hour);
      Game.I.seaTraffic?.update(dt);
      Game.I.deliveryJobs?.update();
      Game.I.trainsLite?.update(dt);
      Game.I.autoFares?.update();
      Game.I.dabbaRuns?.update();
      Game.I.coastGuard?.update();
      Game.I.newsVan?.update();
      Game.I.portCrane?.update();

      const activeVeh = Game.I.ride || Game.I.player?.vehicle;
      if (activeVeh && Game.I.wheels) {
        Game.I.wheels.update(dt, activeVeh, Game.I.player?.position);
      }
      const isBoat = activeVeh?.type === 'boat' || activeVeh?.type === 'ship' || activeVeh?.hull !== undefined;
      Game.I.radialMenu?.updateControlsPill(!!activeVeh, isBoat);
    });

    console.log(`[gameplay] All open-world gameplay systems active for ${window.__who}`);
  } catch (e) {
    console.log('[gameplay] Systems init error:', e?.message || e);
  }

  // Phase 1.7 — streaming engine live in the runtime: TileManager tracks tiles
  // the camera occupies, loads the Zone-A manifest, and exposes per-tile stats.
  // Shadow mode only — the renderer still builds the city synchronously.
  try {
    const { TileManager } = await import('../vendor/streaming.js');
    const tm = new TileManager({ budgetMs: 4.5 });
    window.__tiles = tm;
    let manifest = null;
    fetch('/reference/osm/tiles/zone-a-manifest.json').then((r) => (r.ok ? r.json() : null)).then((m) => {
      if (!m) { console.log('[stream] manifest unavailable — shadow mode without manifest'); return; }
      window.__tilesManifest = m;
      manifest = m;
      const worst = Object.entries(m.tiles).map(([k, t]) => [k, t.counts.buildings]).sort((a, b) => b[1] - a[1]).slice(0, 3);
      console.log(`[stream] manifest loaded: ${m.grid.gx1 - m.grid.gx0 + 1}x${m.grid.gy1 - m.grid.gy0 + 1} grid, ${m.counts.buildings} buildings in ${Object.keys(m.tiles).length} tiles; densest: ${worst.map(([k, n]) => k + ':' + n).join(', ')}`);
    }).catch(() => console.log('[stream] manifest fetch failed — shadow mode without manifest'));
    let polls = 0;
    const poll = () => {
      try {
        const p = Game.I?.player?.position || Game.I?.cam?.position || Game.I?.cam?.getWorldPosition?.();
        if (p && typeof p.x === 'number') {
          tm.setCamera(p.x, p.z ?? p.position?.z ?? 0, performance.now());
          tm.pumpLoad(manifest ? (gx, gy) => manifest.tiles[`${gx},${gy}`] ?? { buildings: [], parked: [], markers: [], pois: [], counts: { buildings: 0, parked: 0, markers: 0, pois: 0 } } : null);
          if (++polls % 30 === 0) {
            const cur = manifest?.tiles[`${Math.floor(p.x / 512)},${Math.floor((p.z ?? 0) / 512)}`];
            console.log('[stream]', JSON.stringify(tm.statsSnapshot()), 'zones:', tm.visibleZones().map((z) => z.id).join(',') || '—', 'tileBuildings:', cur?.counts?.buildings ?? '?');
          }
        }
      } catch (e) { /* instrumentation must never break boot */ }
      setTimeout(poll, 2000);
    };
    setTimeout(poll, 3000);
    console.log('[stream] TileManager attached (shadow mode)');
  } catch (e) {
    console.log('[stream] attach skipped:', e?.message || e);
  }

  // full story card for the selected protagonist + the short opening quote overlay
  showPrologue(window.__who).catch((e) => console.log('[story] prologue error:', e?.message || e));
  import('./story-card.js').then(({ showStoryCard }) => showStoryCard(window.__who))
    .catch((e) => console.log('[story] card error:', e?.message || e));

  hinglishify(Game.I); // dialogue speaks Hinglish now
  speakify(Game.I); // and the characters actually speak it
  // the hud may mount after start() resolves — retry until the wraps stick
  const wrapHud = () => {
    hinglishify(Game.I);
    speakify(Game.I);
    if (!Game.I?.hud?.__spk) setTimeout(wrapHud, 1000);
  };
  wrapHud();
  progress(1, '');
  document.getElementById('boot')?.classList.add('done'); // the game may have removed it already
}
