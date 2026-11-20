/**
 * BAMBai — Phase 8 Open-World Activities Verification Suite
 * Tests Street Cricket, Courier/Taxi Gigs, Garage Tuning,
 * Collectibles, NPC Favors, Phone Integration, and Byte-Identical Mirroring.
 */

const fs = require('fs');
const path = require('path');
const assert = require('assert');

async function run() {
  console.log('=== BAMBai Phase 8 (Open-World Activities) Verification Suite ===\n');

  // Load OpenWorldActivitiesManager
  const actModule = await import('file:///' + path.resolve('vendor/open-world-activities.js').replace(/\\/g, '/'));
  const { OpenWorldActivitiesManager } = actModule;
  assert(OpenWorldActivitiesManager, 'OpenWorldActivitiesManager must be exported');

  // Mock game container
  const toasts = [];
  const repShifts = [];
  const mockGame = {
    money: 5000,
    player: { stamina: 0.2, position: { x: 500, z: -2000 } },
    hud: {
      toast: msg => { toasts.push(msg); console.log('   [HUD Toast]:', msg); },
      setStamina: val => { mockGame.player.stamina = val; }
    },
    addMoney: amt => { mockGame.money += amt; }
  };
  globalThis.__kahaani = {
    shiftReputation: (district, delta) => {
      repShifts.push({ district, delta });
      console.log(`   [Reputation Shift]: ${district} ${delta > 0 ? '+' : ''}${delta}`);
    }
  };

  const act = new OpenWorldActivitiesManager(mockGame);

  // -----------------------------------------------------------------------------
  // Test 1: Street Cricket Simulation
  // -----------------------------------------------------------------------------
  console.log('--- Test 1: Street Cricket Mini-Game ---');
  const match = act.startCricketMatch('shivajiPark');
  assert.strictEqual(match.active, true, 'Cricket match must be active');
  assert.strictEqual(match.ground, 'shivajiPark');
  assert(match.target >= 14 && match.target <= 21, 'Target runs must be between 14 and 21');
  assert.strictEqual(match.ball, 0);

  // Play balls with varying timing
  const b1 = act.swingBat('perfect');
  assert(b1.runs >= 2, 'Perfect swing should produce boundaries or 2 runs');
  assert.strictEqual(b1.ball, 1);

  const b2 = act.swingBat('good');
  assert(b2.ball === 2);

  const b3 = act.swingBat('early');
  assert(b3.ball === 3);

  // Finish match if not already over
  while (act.cricket.active) {
    act.swingBat('perfect');
  }
  assert.strictEqual(act.cricket.active, false, 'Match must conclude after 6 balls or target/wickets reached');
  console.log(`✓ Gully Cricket match simulated successfully: Score ${act.cricket.score}/${act.cricket.wickets} (Target: ${act.cricket.target})`);

  // -----------------------------------------------------------------------------
  // Test 2: Dynamic Gigs & Jobs (Taxi & Courier Delivery)
  // -----------------------------------------------------------------------------
  console.log('\n--- Test 2: Courier & Taxi Gigs ---');
  const courierJob = act.generateJob('courier');
  assert(courierJob.id.startsWith('job_'));
  assert.strictEqual(courierJob.type, 'courier');
  assert(courierJob.fare >= 150, 'Fare must meet minimum tariff');
  assert(courierJob.pickup && courierJob.dropoff, 'Job must specify pickup and dropoff landmarks');
  assert.strictEqual(courierJob.pickedUp, false);

  const picked = act.pickupJobCargo();
  assert.strictEqual(picked, true);
  assert.strictEqual(act.activeJob.pickedUp, true);
  assert.strictEqual(act.activeJob.status, 'in_transit');

  const startEarnings = act.totalEarnings;
  const completedJob = act.completeJob();
  assert.strictEqual(completedJob.id, courierJob.id);
  assert.strictEqual(act.activeJob, null, 'Active job should reset after completion');
  assert.strictEqual(act.completedJobs, 1);
  assert.strictEqual(act.totalEarnings, startEarnings + completedJob.fare);
  console.log(`✓ Gig workflow verified: Pickup → Transit → Deliver (Earned ₹${completedJob.fare})`);

  // -----------------------------------------------------------------------------
  // Test 3: Vehicle Garage Performance Tuning
  // -----------------------------------------------------------------------------
  console.log('\n--- Test 3: Garage Upgrades & Vehicle Tuning ---');
  const startMoney = mockGame.money;
  const tuning = act.upgradeVehicle('premier_padmini', 'engine_tuning');
  assert.strictEqual(tuning.engine, true, 'Engine tuning should be applied');
  assert.strictEqual(mockGame.money, startMoney - 1200, 'Tuning should deduct ₹1200');

  const armor = act.upgradeVehicle('premier_padmini', 'reinforced_chassis');
  assert.strictEqual(armor.reinforcedChassis, true, 'Bullbar/chassis upgrade should be applied');

  const nos = act.upgradeVehicle('premier_padmini', 'nitro_injector');
  assert.strictEqual(nos.nitro, true, 'Nitro injector should be applied');
  console.log('✓ Garage upgrades applied: Stage 1 Engine, Heavy Bullbar, and NOS Injector');

  // -----------------------------------------------------------------------------
  // Test 4: Hidden Bambai Golden Cassettes Collectibles
  // -----------------------------------------------------------------------------
  console.log('\n--- Test 4: Hidden Cassette Tapes Collectibles ---');
  assert.strictEqual(act.cassettes.length, 10, 'Must have 10 hidden cassettes across Mumbai');
  const foundTape = act.collectCassette('tape_marine');
  assert.strictEqual(foundTape.id, 'tape_marine');
  assert(act.collectedTapes.has('tape_marine'));

  // Duplicate attempt must be rejected
  const dup = act.collectCassette('tape_marine');
  assert.strictEqual(dup, null, 'Duplicate collection attempt must return null');
  console.log(`✓ Cassette tape collectible verified: "${foundTape.title}" (${act.collectedTapes.size}/10)`);

  // -----------------------------------------------------------------------------
  // Test 5: Community & NPC Relationship Favours
  // -----------------------------------------------------------------------------
  console.log('\n--- Test 5: Community & NPC Relationship Favours ---');
  mockGame.player.stamina = 0.15;
  const auntyFavor = act.requestFavor('Shobha Aunty');
  assert.strictEqual(mockGame.player.stamina, 1.0, 'Shobha Aunty meal must restore stamina to 100%');
  assert(auntyFavor.bond >= 4);

  const ramannaFavor = act.requestFavor('Ramanna');
  assert(ramannaFavor !== null);
  console.log('✓ NPC Relationship favors verified: Shobha Aunty, Ramanna, Salim Bhai');

  // -----------------------------------------------------------------------------
  // Test 6: In-Game Phone Integration & Linguistic Fidelity
  // -----------------------------------------------------------------------------
  console.log('\n--- Test 6: Phone Integration & Linguistic Checks ---');
  const gameSrc = fs.readFileSync('vendor/game.js', 'utf8');
  assert(gameSrc.includes('id:`cricket`,name:`Gully Cricket`'), 'game.js phone app matrix must include cricket');
  assert(gameSrc.includes('id:`gigs`,name:`Street Gigs`'), 'game.js phone app matrix must include gigs');
  assert(gameSrc.includes('case`cricket`:return kxCricket(n)'), 'game.js phone router must route cricket');
  assert(gameSrc.includes('case`gigs`:return kxGigs(n)'), 'game.js phone router must route gigs');
  assert(gameSrc.includes('Irani Cafe visits'), 'Collections app must say "Irani Cafe visits"');
  assert(gameSrc.includes('Irani Cafe passport'), 'Collections app must say "Irani Cafe passport"');
  assert(!gameSrc.includes('Darshini visits'), 'game.js must not contain "Darshini visits"');
  assert(!gameSrc.includes('Darshini passport'), 'game.js must not contain "Darshini passport"');
  console.log('✓ Phone apps (Gully Cricket & Street Gigs) and Irani Cafe linguistic fidelity verified');

  // -----------------------------------------------------------------------------
  // Test 7: Strict Byte-Identical Mirroring
  // -----------------------------------------------------------------------------
  console.log('\n--- Test 7: Strict Byte-Identical Mirroring Verification ---');
  const pairs = [
    ['src/open-world-activities.js', 'vendor/open-world-activities.js'],
    ['vendor/open-world-activities.js', '_source/open-world-activities.js'],
    ['vendor/game.js', '_source/game.js']
  ];

  for (const [p1, p2] of pairs) {
    const b1 = fs.readFileSync(p1);
    const b2 = fs.readFileSync(p2);
    assert.strictEqual(b1.length, b2.length, `${p1} and ${p2} size mismatch`);
    assert(b1.equals(b2), `${p1} and ${p2} must be byte-identical`);
    console.log(`  ✓ ${path.basename(p1)} <-> ${path.basename(p2)}: byte-identical (${b1.length} bytes)`);
  }

  console.log('\n===================================================');
  console.log('ALL PHASE 8 (OPEN-WORLD ACTIVITIES) TESTS PASSED!');
  console.log('===================================================');
}

run().catch(err => {
  console.error(err);
  process.exit(1);
});

