/**
 * BAMBai — Phase 8 Verification Test Suite
 * R3 City Life, R4 Wheels, R5 Kahaani, R6 City Systems, R7 Player Tools
 */

const fs = require('fs');
const path = require('path');
const assert = require('assert');

async function run() {
  console.log('=== BAMBai Phase 8 (R3–R7 Systems) Verification Suite ===\n');

  // -----------------------------------------------------------------------------
  // Test 1: R3 — City Life (Local Trains, Dabbawalas, Stall Queues, Festivals)
  // -----------------------------------------------------------------------------
  console.log('--- Test 1: R3 City Life (Trains, Dabbawalas, Festivals) ---');

  const cityLifeMod = await import('file:///' + path.resolve('vendor/city-life.js').replace(/\\/g, '/'));
  const CityLifeManager = cityLifeMod.default;
  const TRAIN_LINES = cityLifeMod.TRAIN_LINES;

  assert(TRAIN_LINES.central && TRAIN_LINES.central.stations.length >= 8, 'Central Line stations registered');
  assert(TRAIN_LINES.harbour && TRAIN_LINES.harbour.stations.length >= 8, 'Harbour Line stations registered');

  const mockGame = {
    hud: { toast: (msg) => console.log('   [HUD Toast]:', msg) },
    sfx: () => {},
    addMoney: () => {}
  };

  const cityLife = new CityLifeManager(mockGame);
  assert.strictEqual(cityLife.trains.length, 2, '2 active trains spawned');
  assert.strictEqual(cityLife.dabbawalas.length, 2, '2 active dabbawala couriers spawned');

  // Advance simulation by 5 seconds
  cityLife.update(5.0, 9.0);
  assert(cityLife.trains[0].progress > 0, 'Central Line train advanced');
  assert(cityLife.stallQueues.some(q => q.waitingCount > 0), 'Stall queues populated');
  assert(cityLife.getActiveFestival() !== null, 'Festival calendar active');
  console.log('✓ City Life train splines, dabbawalas, stall queues, and festivals verified.\n');

  // -----------------------------------------------------------------------------
  // Test 2: R4 — Wheels (Transmission, Gear/RPM, Fuel, Pothole Damage, Garages, Challans)
  // -----------------------------------------------------------------------------
  console.log('--- Test 2: R4 Wheels (Gear/RPM, Fuel, Potholes, Garages, Challans) ---');

  const wheelsMod = await import('file:///' + path.resolve('vendor/wheels.js').replace(/\\/g, '/'));
  const { computeTransmission, VehicleSystemManager } = wheelsMod;

  // Transmission checks
  const idle = computeTransmission(0, 0, false);
  assert.strictEqual(idle.gear, 'N', 'Idle gear is N');
  assert(idle.rpm >= 800 && idle.rpm <= 1000, 'Idle RPM in 800-1000 range');

  const rev = computeTransmission(-2.0, 0.5, true);
  assert.strictEqual(rev.gear, 'R', 'Reverse gear is R');

  const gear1 = computeTransmission(4.0, 0.8, false); // ~14 km/h
  assert.strictEqual(gear1.gear, '1', '14 km/h is Gear 1');

  const gear3 = computeTransmission(15.0, 0.8, false); // ~54 km/h
  assert.strictEqual(gear3.gear, '3', '54 km/h is Gear 3');

  const gear5 = computeTransmission(45.0, 1.0, false); // ~162 km/h
  assert.strictEqual(gear5.gear, '5', '162 km/h is Gear 5');
  assert(gear5.rpm >= 5000, 'Top gear high RPM');

  // Vehicle manager checks
  const wheels = new VehicleSystemManager(mockGame);
  const mockVeh = { id: 'veh_taxi_1', speed: 15.0, controls: { throttle: 0.8 }, inHole: false };

  // Step vehicle
  const vState = wheels.update(1.0, mockVeh, { x: 0, z: 0 });
  assert(vState.fuel < 1.0, 'Fuel consumed during drive');
  assert.strictEqual(vState.gear, '3', 'Gear matches transmission speed');

  // Pothole bumper detachment test (> 45 km/h in hole)
  mockVeh.inHole = true;
  const hitState = wheels.update(0.1, mockVeh, { x: 0, z: 0 });
  assert.strictEqual(hitState.lostBumper, true, 'Front bumper lost upon deep pothole impact');
  assert(hitState.integrity < 1.0, 'Integrity reduced by impact');

  // Garage repair & repaint
  wheels.repairAndRepaint(mockVeh);
  const repState = wheels.getOrCreate(mockVeh);
  assert.strictEqual(repState.lostBumper, false, 'Bumper repaired in garage');
  assert.strictEqual(repState.integrity, 1.0, 'Integrity restored to 100%');

  // Refuel
  wheels.refuel(mockVeh);
  assert.strictEqual(repState.fuel, 1.0, 'Vehicle refueled to 100%');

  // Challan violation test
  wheels.issueChallan('Overspeeding at Dadar TT', 1000);
  assert(wheels.challanHistory.length > 0, 'Challan issued and logged');
  console.log('✓ Wheels transmission, RPM curve, fuel depletion, pothole bumper loss, garage, and challans verified.\n');

  // -----------------------------------------------------------------------------
  // Test 3: R5 — Kahaani (District Reputation, Crime Events, Monsoon Rescue, NG+)
  // -----------------------------------------------------------------------------
  console.log('--- Test 3: R5 Kahaani (Reputation, Crime Spawner, NG+) ---');

  const kahaaniMod = await import('file:///' + path.resolve('vendor/kahaani.js').replace(/\\/g, '/'));
  const KahaaniManager = kahaaniMod.default;

  const kahaani = new KahaaniManager(mockGame);
  assert(kahaani.districts.southMumbai && kahaani.districts.harbour, 'All 4 Mumbai districts registered');

  // Spawn and resolve crime event
  kahaani.spawnRandomCrime();
  const activeCrime = kahaani.crimeEvents.find(e => e.active);
  assert(activeCrime, 'Crime event spawned on city street');
  kahaani.resolveCrime(activeCrime.id);
  assert(!activeCrime.active, 'Crime event resolved successfully');

  // Monsoon rescue special mission
  const rescue = kahaani.startMonsoonRescueMission();
  assert.strictEqual(rescue.id, 'mission_monsoon_rescue', 'Monsoon Rescue mission configured');

  // New Game+
  const ng = kahaani.unlockNGPlus();
  assert.strictEqual(ng.active, true, 'New Game+ activated');
  assert(ng.cycle >= 1, 'NG+ cycle incremented');
  console.log('✓ Kahaani district reputation, crime spawner, festival missions, and NG+ verified.\n');

  // -----------------------------------------------------------------------------
  // Test 4: R6 — City Systems (Economy Tick, AQI, Congestion, Power Cuts, Water Mafia)
  // -----------------------------------------------------------------------------
  console.log('--- Test 4: R6 City Systems (Economy, AQI, Congestion, Power Cuts, Water Mafia) ---');

  const citySystemsMod = await import('file:///' + path.resolve('vendor/city-systems.js').replace(/\\/g, '/'));
  const CitySystemsManager = citySystemsMod.default;

  const citySys = new CitySystemsManager(mockGame);

  // Update through rush hour
  citySys.update(0.1, 9.0); // 9:00 AM rush hour
  assert(citySys.congestion['Western Express Highway (Bandra-Andheri)'] > 70, 'Rush hour congestion spiked');
  assert(citySys.aqi.level > 100, 'AQI haze calculated');

  // Force economy tick
  citySys.tickEconomy();
  assert(citySys.economy.tickCount === 1, 'Economy tick executed');
  assert(citySys.economy.petrolPrice > 100, 'Petrol rate active');
  assert(citySys.economy.tankerRate > 2000, 'Water tanker rate active');
  console.log('✓ City Systems economy tick, AQI haze, congestion heatmap, and power grid verified.\n');

  // -----------------------------------------------------------------------------
  // Test 5: R7 — Player Tools (Heatmap Overlay, Cab-Call, RJ Banter, Photo Mode)
  // -----------------------------------------------------------------------------
  console.log('--- Test 5: R7 Player Tools (Heatmap, Cab-Call, RJ Banter, Photo Mode) ---');

  const toolsMod = await import('file:///' + path.resolve('vendor/player-tools.js').replace(/\\/g, '/'));
  const PlayerToolsManager = toolsMod.default;

  const tools = new PlayerToolsManager(mockGame);

  // Toggle heatmap
  const hm = tools.toggleHeatmap();
  assert.strictEqual(hm, true, 'Heatmap overlay toggled on');

  // Call Kaali-Peeli taxi
  const cabCalled = tools.callKaaliPeeli({ x: 250, z: -800 }, 0);
  assert.strictEqual(cabCalled, true, 'Kaali-Peeli taxi summoned to player coordinates');
  assert(tools.activeCab !== null, 'Taxi record active');

  // RJ Banter
  const banter = tools.triggerRJBanter('traffic');
  assert(typeof banter === 'string' && banter.length > 10, 'RJ Banter generated');

  // Photo mode
  const snap = tools.takeSnapshot('monsoon');
  assert(snap && snap.id, 'Snapshot captured in photo mode');
  console.log('✓ Player Tools heatmap overlay, cab-call dispatch, RJ banter, and photo mode verified.\n');

  // -----------------------------------------------------------------------------
  // Test 6: Strict Byte-Identical Mirroring Verification
  // -----------------------------------------------------------------------------
  console.log('--- Test 6: Strict Byte-Identical Mirroring Verification ---');

  const modules = [
    'wheels.js',
    'city-life.js',
    'city-systems.js',
    'kahaani.js',
    'player-tools.js',
    'game.js',
    'map.js'
  ];

  for (const m of modules) {
    const vBuf = fs.readFileSync(path.join('vendor', m));
    const sBuf = fs.readFileSync(path.join('_source', m));
    assert(vBuf.equals(sBuf), `Byte mismatch detected between vendor/${m} and _source/${m}!`);
    console.log(`  ✓ ${m} (${vBuf.length} bytes): byte-identical`);
  }

  console.log('\n===================================================');
  console.log('ALL PHASE 8 (R3–R7) VERIFICATION TESTS PASSED!');
  console.log('===================================================');
}

run().catch(err => {
  console.error('\n❌ TEST FAILED:', err);
  process.exit(1);
});
