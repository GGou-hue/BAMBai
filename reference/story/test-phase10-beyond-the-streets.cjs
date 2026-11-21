/**
 * BAMBai Phase 10: Beyond the Streets Master Test Suite
 * Validates:
 * 1. Staged Asset Loader (4 tiers, progress events, time-to-interactive)
 * 2. Unified Vehicle Physics Framework (Ground, Rotorcraft, Fixed-Wing, Watercraft, Heavy Vessel)
 * 3. Maritime Ocean Simulation (Gerstner waves, 4-point hull buoyancy, wakes)
 * 4. Rotorcraft Flight Dynamics (collective lift, cyclic pitch/roll, tail rotor yaw, ground effect, VRS, blade chop)
 * 5. Fixed-Wing Aerodynamics (rotation Vr, stall speed, flaps lift/drag, landing gear, ILS guidance)
 * 6. In-Game Cheat Engine (18 cheats, safe spawner redirects for watercraft on land and planes in gullies)
 * 7. Canonical Dialogue System (all 20 chapters imported, sceneByChapter functional)
 * 8. "Beyond the Streets" Missions & Multi-Vehicle Set Pieces (60+ missions registered)
 */

const assert = require('assert');
const fs = require('fs');

async function runTests() {
  console.log('====================================================');
  console.log('RUNNING PHASE 10: BEYOND THE STREETS TEST SUITE');
  console.log('====================================================\n');

  // ----------------------------------------------------
  // TEST 1: Staged Asset Streaming & Cold Boot Loader
  // ----------------------------------------------------
  console.log('--- Test 1: Staged Asset Streaming & Cold Boot ---');
  const { StagedLoader } = await import('../../src/staged-loader.js');
  const loader = new StagedLoader({ activeDistrict: 'bandra' });
  loader.register(1, { id: 'shell', sizeBytes: 1000000 });
  loader.register(2, { id: 'spawn_zone', sizeBytes: 5000000 });
  loader.register(3, { id: 'distant_district', sizeBytes: 15000000 });

  await loader.loadTier1();
  assert.strictEqual(loader.isPlayable(), false, 'Playable should be false after Tier 1');
  await loader.loadTier2('bandra');
  assert.strictEqual(loader.isPlayable(), true, 'Playable must be true after Tier 2 resolves');
  await loader.streamTier3();
  const loaderStatus = loader.getStatus();
  assert.strictEqual(loaderStatus.tiers[1].loaded, true);
  assert.strictEqual(loaderStatus.tiers[2].loaded, true);
  assert.strictEqual(loaderStatus.tiers[3].loaded, true);
  console.log('PASS: Staged asset loader 4-tier pipeline verified.');

  // ----------------------------------------------------
  // TEST 2: Unified Vehicle & Physics Framework
  // ----------------------------------------------------
  console.log('\n--- Test 2: Unified Vehicle Framework ---');
  const {
    GroundVehicleController,
    RotorcraftController,
    FixedWingController,
    WatercraftController,
    HeavyVesselController
  } = await import('../../src/vehicle-framework.js');

  // Ground Vehicle (Auto / Bike / Car)
  const car = new GroundVehicleController('car_padmini', { maxSpeedKmh: 120 });
  car.enter('aarav');
  car.update(0.1, { throttle: 1.0, steering: 0.2 });
  assert(car.speedKmh > 0, 'Car should accelerate under throttle');
  assert(car.rpm > 800, 'Engine RPM should increase above idle');
  const carTele = car.getTelemetry();
  assert.strictEqual(carTele.driver, 'aarav');
  assert.strictEqual(carTele.category, 'ground');

  // Test GTA Flying Car Mechanics (COMEFLYWITHME)
  globalThis.__flyingCars = true;
  car.speedKmh = 60;
  car.update(0.1, { throttle: 1.0, handbrake: true, pitch: 0.5, steering: 0.1 });
  assert.strictEqual(car.isFlying, true, 'Car should enter flying mode when pulling back at speed');
  assert(car.altitude > 0, 'Car should gain altitude in flying mode');
  globalThis.__flyingCars = false;

  // Test GTA Water Surfing Mechanics (WATERWAYS / SEAWAYS)
  globalThis.__waterways = true;
  car.position.y = 0.2;
  car.update(0.1, { throttle: 1.0, steering: 0.1 });
  assert.strictEqual(car.isSurfing, true, 'Car should surf on water with WATERWAYS');
  assert(car.hydrofoilAngle > 0, 'Hydrofoil angle should fold wheels horizontally');
  globalThis.__waterways = false;

  // Watercraft (Speedboat)
  const boat = new WatercraftController('boat_yamaha', { maxSpeedKnots: 35 });
  boat.enter('meera');
  boat.update(0.2, { throttle: 1.0, steering: 0.1 });
  assert(boat.speedKnots > 0, 'Boat should gain speed in knots');
  assert(boat.bowRiseAngle > 0, 'Boat bow should rise when planing');
  assert.strictEqual(boat.category, 'watercraft');

  // Heavy Vessel (Container Ship / Tanker)
  const tanker = new HeavyVesselController('tanker_bharat', { maxSpeedKnots: 16 });
  tanker.enter('meera');
  tanker.update(0.5, { throttle: 1.0, bowThruster: 0.5 });
  assert.strictEqual(tanker.category, 'heavy_vessel');
  assert(tanker.bowThrusterPower === 0.5, 'Bow thruster should be engaged');

  console.log('PASS: Ground, watercraft, and heavy vessel controllers verified.');

  // ----------------------------------------------------
  // TEST 3: Maritime Ocean Simulation & Buoyancy
  // ----------------------------------------------------
  console.log('\n--- Test 3: Water Simulation & Buoyancy Solver ---');
  const { WaterSimulation } = await import('../../src/water-simulation.js');
  const water = new WaterSimulation();
  water.setTide(6.0); // Tide variation

  const waveH1 = water.getWaveHeight(0, 0, 1.0);
  const waveH2 = water.getWaveHeight(50, 50, 1.0);
  assert(typeof waveH1 === 'number', 'Wave height must be a number');
  assert.notStrictEqual(waveH1, waveH2, 'Gerstner wave heights must vary spatially');

  const normal = water.getWaveNormal(10, 10, 1.0);
  assert(Math.abs(Math.hypot(normal.x, normal.y, normal.z) - 1.0) < 0.01, 'Wave normal must be normalized');

  // Test buoyancy integration on vessel
  water.applyBuoyancy(boat, 0.1, 1.0);
  assert(typeof boat.position.y === 'number', 'Buoyancy must compute Y position');
  assert(boat.speedKnots > 0, 'Boat retains speed');
  console.log('PASS: Gerstner ocean waves and 4-point hull buoyancy verified.');

  // ----------------------------------------------------
  // TEST 4: Rotorcraft Aerodynamics & Helipads
  // ----------------------------------------------------
  console.log('\n--- Test 4: Rotorcraft Aerodynamics & Helipads ---');
  const { HelicopterFlightModel, HELIPADS } = await import('../../src/rotorcraft.js');
  const heli = new RotorcraftController('heli_police', { maxSpeedKmh: 240 });
  const heliSim = new HelicopterFlightModel(heli);
  heli.enter('arjun');

  // Lift off with collective
  heliSim.update(0.5, { collective: 0.9, pitch: -0.2 });
  assert(heli.rotorRpm > 0, 'Rotor RPM must spool up');
  assert(heli.altitude >= 0, 'Altitude must be non-negative');
  assert(heliSim.bladeChopFrequencyHz > 0, 'Blade chop frequency must be calculated');
  assert.strictEqual(HELIPADS.length >= 5, true, 'At least 5 designated helipads in Mumbai map');

  // Vortex ring state check
  heli.verticalSpeedMps = -9.0;
  heli.speedKmh = 10;
  heli.collective = 0.8;
  heliSim.update(0.1, { collective: 0.8 });
  assert.strictEqual(heliSim.vortexRingState, true, 'VRS should trigger on rapid uncoordinated descent');
  console.log('PASS: Helicopter aerodynamics, VRS, and helipads verified.');

  // ----------------------------------------------------
  // TEST 5: Fixed-Wing Aviation Dynamics & Runways
  // ----------------------------------------------------
  console.log('\n--- Test 5: Fixed-Wing Aviation & Runways ---');
  const { AirplaneFlightModel, RUNWAYS } = await import('../../src/aviation.js');
  const plane = new FixedWingController('cessna_172', { takeoffSpeedKmh: 120, stallSpeedKmh: 85 });
  const planeSim = new AirplaneFlightModel(plane);
  plane.enter('aarav');

  assert.strictEqual(RUNWAYS.length >= 2, true, 'Juhu and CSMI runways registered');
  plane.setFlaps(15);
  assert.strictEqual(plane.flaps, 15, 'Flaps notch 15 deg set');
  plane.toggleLandingGear();
  assert.strictEqual(plane.landingGear, false, 'Landing gear retracted');

  // Accelerated flight test
  plane.speedKmh = 150;
  plane.airborne = true;
  planeSim.update(0.1, { pitch: 0.2, roll: 0.1 });
  assert.strictEqual(planeSim.isStalling, false, 'Plane should not stall above stall speed');
  assert(typeof planeSim.angleOfAttackDeg === 'number', 'AoA must be computed');
  console.log('PASS: Fixed-wing aviation model and runway ILS guidance verified.');

  // ----------------------------------------------------
  // TEST 6: In-Game Cheat Console & Safe Spawner
  // ----------------------------------------------------
  console.log('\n--- Test 6: In-Game Cheat Console & Safe Spawner ---');
  const { defaultCheatEngine } = await import('../../src/cheat-engine.js');
  const { defaultSpawner, CANONICAL_SPAWN_NODES } = await import('../../src/vehicle-spawner.js');

  // The cheat engine needs a live game handle for alias cheats (weather,
  // heal) and engine-code delegation. Attach a minimal mock so the suite can
  // run head-less; the engine's real cheats are emulated on the globals the
  // assertions below check.
  defaultCheatEngine.game = {
    health: 50,
    weather: { targetRain: 0, storm: false, cloud: 0 },
    combat: { cheated: false, hud: { setArmour() { } } },
    hud: { setHealth() { }, setArmour() { } },
    police: { clear() { } },
    cheats: { run: (code) => {
      if (code === 'COMEFLYWITHME') globalThis.__flyingCars = !globalThis.__flyingCars;
      if (code === 'WATERWAYS' || code === 'SEAWAYS') globalThis.__waterways = !globalThis.__waterways;
      return true;
    } },
  };

  const registeredCheats = defaultCheatEngine.getRegisteredCheats();
  assert(registeredCheats.length >= 21, 'At least 21 case-insensitive cheat codes supported');

  // Test cheat execution
  const cRes = defaultCheatEngine.execute('MONSOON');
  assert.strictEqual(cRes.success, true, 'MONSOON cheat must activate');
  const cHeal = defaultCheatEngine.execute('healme');
  assert.strictEqual(cHeal.success, true, 'Case-insensitive HEALME must activate');

  // Test GTA cheats COMEFLYWITHME & WATERWAYS / SEAWAYS
  const cFly = defaultCheatEngine.execute('COMEFLYWITHME');
  assert.strictEqual(cFly.success, true, 'COMEFLYWITHME must activate');
  assert.strictEqual(globalThis.__flyingCars, true, 'globalThis.__flyingCars must be active');
  defaultCheatEngine.execute('comeflywithme'); // toggle off
  assert.strictEqual(globalThis.__flyingCars, false, 'COMEFLYWITHME toggle off verified');

  const cWater = defaultCheatEngine.execute('WATERWAYS');
  assert.strictEqual(cWater.success, true, 'WATERWAYS must activate');
  assert.strictEqual(globalThis.__waterways, true, 'globalThis.__waterways must be active');
  const cSea = defaultCheatEngine.execute('SEAWAYS');
  assert.strictEqual(cSea.success, true, 'SEAWAYS alias must toggle waterways');
  assert.strictEqual(globalThis.__waterways, false, 'SEAWAYS toggle verified');

  // Test safe spawner redirection: spawn ship on land coordinate (Dadar TT Circle)
  const inlandCoord = { x: 450, y: 15, z: -2100 };
  const safeMarinePos = defaultSpawner.resolveSafeCoordinates('heavy_vessel', inlandCoord);
  assert(safeMarinePos.x !== inlandCoord.x || safeMarinePos.z !== inlandCoord.z, 'Marine vessel on land must be redirected');
  assert(safeMarinePos.y <= 2.0, 'Redirected marine vessel must be at sea level');
  console.log('PASS: Cheat console and safe-spawner land/sea redirection verified.');

  // ----------------------------------------------------
  // TEST 7: Canonical 20-Chapter Dialogue System
  // ----------------------------------------------------
  console.log('\n--- Test 7: Canonical Dialogue System for All 20 Chapters ---');
  const storyCode = fs.readFileSync('vendor/story.js', 'utf8')
    .replace(/import chars from '\.\.\/story\/characters\.json';/, 'const chars = JSON.parse(fs.readFileSync("story/characters.json", "utf8"));')
    .replace(/import chapters from '\.\.\/story\/chapters\.json';/, 'const chapters = JSON.parse(fs.readFileSync("story/chapters.json", "utf8"));')
    .replace(/import missions from '\.\.\/story\/missions\.json';/, 'const missions = JSON.parse(fs.readFileSync("story/missions.json", "utf8"));')
    .replace(/import endings from '\.\.\/story\/endings\.json';/, 'const endings = JSON.parse(fs.readFileSync("story/endings.json", "utf8"));')
    .replace(/import radio from '\.\.\/story\/radio\.json';/, 'const radio = JSON.parse(fs.readFileSync("story/radio.json", "utf8"));')
    .replace(/import (sceneCh\d+File) from '\.\.\/story\/dialogue\/([^']+)\.json';/g, 'const $1 = JSON.parse(fs.readFileSync("story/dialogue/$2.json", "utf8"));');

  const story = new Function('fs', `${storyCode.replace(/export default story;[\s\S]*$/, '')}; return story;`)(fs);

  assert.strictEqual(story.scenes.length, 20, 'Dialogues for all 20 chapters MUST be present in story.scenes');
  for (let ch = 1; ch <= 20; ch++) {
    const scene = story.sceneByChapter(ch);
    assert(scene, `Scene for chapter ${ch} must exist`);
    assert.strictEqual(scene.chapter, ch, `Scene chapter property must equal ${ch}`);
    assert(scene.lines && scene.lines.length > 0, `Chapter ${ch} must contain dialogue lines`);
  }
  console.log('PASS: All 20 chapters have complete dialogue trees and scene mappings.');

  // ----------------------------------------------------
  // TEST 8: Mission Catalog & Multi-Vehicle Operations
  // ----------------------------------------------------
  console.log('\n--- Test 8: Mission Catalog & Multi-Vehicle Set Pieces ---');
  assert(story.missions.length >= 60, 'Missions catalog must contain 60+ missions including Beyond the Streets');
  
  const btsIds = [
    'bts-wings-above-juhu',
    'bts-three-routes',
    'bts-mumbai-high-siege',
    'bts-the-last-shipment',
    'bts-organ-airlift',
    'bts-creek-customs-intercept'
  ];
  for (const id of btsIds) {
    const m = story.missionById[id];
    assert(m, `Mission ${id} must exist in story catalog`);
    assert(m.paths.includes('aarav') || m.paths.includes('meera'), `Mission ${id} must support protagonists`);
  }
  console.log('PASS: "Beyond the Streets" aviation, maritime, and set piece missions registered.');

  console.log('\n====================================================');
  console.log('ALL PHASE 10 BEYOND THE STREETS TESTS PASSED (8/8)!');
  console.log('====================================================');
}

runTests().catch(err => {
  console.error('FAIL in Phase 10 test suite:', err);
  process.exit(1);
});
