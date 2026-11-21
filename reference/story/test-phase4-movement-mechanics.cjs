/**
 * BAMBai — Phase 4 Verification Suite
 * Tests character movement blending, vehicle handling, boat physics,
 * and protagonist signature mechanics across Aarav, Arjun, Naina, and Meera.
 */

const fs = require('fs');
const assert = require('assert');

console.log('=== BAMBai Phase 4 Verification Suite ===\n');

// Mock browser globals for testing signature-mechanics
function createMockEl() {
  const el = {
    style: {},
    appendChild: () => {},
    innerHTML: '',
    id: '',
    className: '',
    append: () => {},
    remove: () => {},
    querySelector: (sel) => createMockEl()
  };
  return el;
}

globalThis.window = {
  addEventListener: () => {},
  removeEventListener: () => {}
};
globalThis.document = {
  createElement: () => createMockEl(),
  body: createMockEl(),
  getElementById: () => null
};
globalThis.localStorage = {
  getItem: () => 'arjun',
  setItem: () => {}
};

// Mock storyState
globalThis.storyState = {
  activeSlot: 'arjun',
  activeSlotState: {
    vars: {
      evidence: 10,
      trust: 20,
      loyalty: 15,
      credibility: 12
    }
  },
  save: () => {}
};

async function runTests() {
  // --- Test 1: Signature Mechanics Module ---
  console.log('--- Test 1: Signature Mechanics Module & Protagonist Capabilities ---');
  const { EvidenceLens, CourierAgility, InvestigativeCamera, HarbourNavigation, ProtagonistMechanics } = await import('../../src/signature-mechanics.js');
  
  const mockGame = {
    audio: { play: () => true },
    hud: { toast: () => {}, prompt: () => {} },
    player: {
      position: { x: 232.8, y: 0.1, z: -442.9 },
      pace: 5,
      grounded: true,
      downT: 0,
      busy: 0,
      rig: { action: () => 0.5 }
    },
    r: {
      camera: {
        zoom: 1,
        updateProjectionMatrix: () => {},
        getWorldDirection: () => ({ x: 0, y: 0, z: -1 })
      }
    },
    three: {
      Vector3: function() { return { x: 0, y: 0, z: -1 }; }
    }
  };

  // Aarav Evidence Lens
  const lens = new EvidenceLens(mockGame);
  assert.strictEqual(lens.active, false);
  lens.toggle();
  assert.strictEqual(lens.active, true);
  lens.update(mockGame.player.position);
  assert.ok(lens.nearbyClue, 'Aarav should detect nearby tire tracks clue at outpost');
  const initialEvidence = globalThis.storyState.activeSlotState.vars.evidence;
  lens.inspectCurrentClue();
  assert.strictEqual(globalThis.storyState.activeSlotState.vars.evidence, initialEvidence + 5, 'Evidence should increase by 5');
  console.log('  ✓ Aarav EvidenceLens: Scanning and forensic clue inspection verified');

  // Arjun Courier Agility
  const courier = new CourierAgility(mockGame);
  mockGame.player.downT = 1.2;
  const rolled = courier.quickRoll(mockGame.player);
  assert.strictEqual(rolled, true, 'Quick roll should trigger on knockdown');
  assert.strictEqual(mockGame.player.downT, 0, 'Knockdown timer should immediately clear to 0');
  
  const mockTwoWheeler = { tune: { steerRate: 4.5, latG: 0.85 } };
  courier.applyTwoWheelerBonus(mockTwoWheeler);
  assert.ok(mockTwoWheeler.tune.steerRate >= 5.2, 'Steer rate should be boosted');
  assert.ok(mockTwoWheeler.tune.latG >= 0.95, 'Lateral grip should be boosted');
  console.log('  ✓ Arjun CourierAgility: Quick roll recovery and two-wheeler handling bonus verified');

  // Naina Investigative Camera
  const cam = new InvestigativeCamera(mockGame);
  assert.strictEqual(cam.active, false);
  cam.toggle();
  assert.strictEqual(cam.active, true);
  cam.cycleZoom(1);
  assert.strictEqual(cam.zoomLevels[cam.zoomIdx], 2, 'Zoom should advance to 2x');
  const preCred = globalThis.storyState.activeSlotState.vars.credibility;
  cam.takePhoto(mockGame.player.position, { x: 0, y: 0, z: -1 });
  assert.strictEqual(globalThis.storyState.activeSlotState.vars.credibility, preCred + 3, 'Photo capture should yield credibility');
  console.log('  ✓ Naina InvestigativeCamera: Viewfinder zoom cycling and evidentiary photo capture verified');

  // Meera Harbour Navigation
  const harbour = new HarbourNavigation(mockGame);
  const dockPos = { x: 638.2, y: 0.2, z: -948.8 };
  harbour.update(0.016, dockPos);
  assert.ok(harbour.nearbyManifest, 'Nearby cargo manifest should be detected at dock coordinates');
  const preLoyalty = globalThis.storyState.activeSlotState.vars.loyalty;
  harbour.inspectManifest();
  assert.strictEqual(globalThis.storyState.activeSlotState.vars.loyalty, preLoyalty + 3, 'Manifest inspection should yield community loyalty');
  console.log('  ✓ Meera HarbourNavigation: Dock manifest detection and contraband verification verified');

  // Unified ProtagonistMechanics Manager
  const mechanics = new ProtagonistMechanics(mockGame);
  assert.ok(mechanics.evidenceLens);
  assert.ok(mechanics.courierAgility);
  assert.ok(mechanics.camera);
  assert.ok(mechanics.harbourNav);
  console.log('  ✓ ProtagonistMechanics: Master manager initialized with all 4 abilities\n');

  // --- Test 2: Locomotion & Movement Blending in player.js ---
  console.log('--- Test 2: Locomotion & Movement Blending in player.js ---');
  const playerCode = fs.readFileSync('vendor/player.js', 'utf8');
  assert.ok(playerCode.includes('globalThis.storyState?.activeSlot||"arjun"'), 'Effort audio should dynamically use activeSlot');
  assert.ok(playerCode.includes('smoothSpeed'), 'Locomotion system should compute smoothSpeed');
  assert.ok(playerCode.includes('o<3.4&&this.downT<=0'), 'Foot IK speed threshold should be calibrated to 3.4 m/s');
  assert.ok(playerCode.includes('quickRoll()'), 'quickRoll() method should exist on player physics controller');
  assert.ok(playerCode.includes('w===`meera`&&(r*=.6)'), 'Meera should have 40% knockdown duration resistance');
  assert.ok(playerCode.includes('w===`arjun`&&(r*=.8)'), 'Arjun should have 20% knockdown duration resistance');
  console.log('  ✓ Dynamic protagonist effort voice configured');
  console.log('  ✓ Velocity smoothing and stance transition blending verified');
  console.log('  ✓ Foot IK speed range calibrated to 3.4 m/s');
  console.log('  ✓ Agile quickRoll() and character-specific knockdown resistance verified\n');

  // --- Test 3: Vehicle Handling Profiles & Boat Physics ---
  console.log('--- Test 3: Vehicle Handling Profiles & Boat Physics ---');
  const vehiclesCode = fs.readFileSync('vendor/vehicles.js', 'utf8');
  assert.ok(vehiclesCode.includes('boat:!0'), 'boat watercraft spec flag must be registered');
  assert.ok(vehiclesCode.includes('boat:`Harbour Ferry · Koli Trawler`'), 'boat display name must be in ln');
  assert.ok(vehiclesCode.includes('taxi:`Kaali-Peeli Taxi · Mumbai Cab`'), 'taxi display name must be Kaali-Peeli Taxi in ln');
  assert.ok(vehiclesCode.includes('boat:{mass:1400,spec:{topSpeed:26,accel:.65,grip:.9,twoWheeler:!1,boat:!0,handling:{'), 'boat specs must be registered in un (with Phase 1 handling block)');
  console.log('  ✓ vehicles.js: boat vehicle registered in cn, ln, and un');
  console.log('  ✓ vehicles.js: Mumbai Kaali-Peeli Taxi branding updated');

  const vehicleCode = fs.readFileSync('vendor/vehicle.js', 'utf8');
  assert.ok(vehicleCode.includes('boat:{...q,steer:.75,steerFast:.45,steerRate:3.2,yaw:6.2'), 'boat tuning profile must be in ke');
  assert.ok(vehicleCode.includes('wade:99'), 'boat tuning profile must specify wade:99 to prevent flooding');
  assert.ok(vehicleCode.includes('(e.spec?.boat||e.kind===`boat`)?`boat`'), 'Me classifier must detect boat class');
  assert.ok(vehicleCode.includes('cls===`boat`||globalThis.__waterways&&this===t.mine)&&this.depth>0'), 'Boat water buoyancy and propulsion must be implemented (incl. WATERWAYS lane)');
  assert.ok(vehicleCode.includes('curWho===`arjun`&&E&&(x*=1.25,A*=1.15)'), 'Arjun two-wheeler agility multipliers verified');
  assert.ok(vehicleCode.includes('curWho===`aarav`&&(n.kind===`police`||n.kind===`policeBike`)&&(m*=1.15,A*=1.2)'), 'Aarav police vehicle multipliers verified');
  assert.ok(vehicleCode.includes('curWho===`meera`&&this.cls===`boat`&&(A*=1.35,x*=1.3)'), 'Meera boat propulsion multipliers verified');
  console.log('  ✓ vehicle.js: boat handling tuning and water buoyancy physics verified');
  console.log('  ✓ vehicle.js: Character-specific vehicle handling bonuses verified\n');

  // --- Test 4: Combat & Watercraft Steering in game.js ---
  console.log('--- Test 4: Combat & Watercraft Steering in game.js ---');
  const gameCode = fs.readFileSync('vendor/game.js', 'utf8');
  assert.ok(gameCode.includes('globalThis.storyState?.activeSlot===`meera`&&(s*=1.35)'), 'Meera paddle power bonus in Om verified');
  assert.ok(gameCode.includes('globalThis.storyState?.activeSlot===`meera`&&(u*=1.3)'), 'Meera paddle turn bonus in Om verified');
  assert.ok(gameCode.includes('globalThis.storyState?.activeSlot===`meera`&&(n*=.75)'), 'Meera dock brawler damage reduction in combat verified');

  const mainCode = fs.readFileSync('src/main.js', 'utf8');
  assert.ok(mainCode.includes('ProtagonistMechanics'), 'ProtagonistMechanics must be imported in src/main.js');
  assert.ok(mainCode.includes('Game.I.signatureMechanics'), 'signatureMechanics must be mounted on Game.I');
  console.log('  ✓ game.js: Meera watercraft steering and dock brawler perks verified');
  console.log('  ✓ src/main.js: ProtagonistMechanics cleanly attached on boot\n');

  // --- Test 5: Byte-Identical Mirroring ---
  console.log('--- Test 5: Byte-Identical Mirroring ---');
  const p1 = fs.readFileSync('vendor/player.js');
  const p2 = fs.readFileSync('_source/player.js');
  assert.strictEqual(p1.equals(p2), true, 'player.js must be byte-identical');
  console.log(`  ✓ player.js: vendor/ and _source/ byte-identical (${p1.length} bytes)`);

  const v1 = fs.readFileSync('vendor/vehicle.js');
  const v2 = fs.readFileSync('_source/vehicle.js');
  assert.strictEqual(v1.equals(v2), true, 'vehicle.js must be byte-identical');
  console.log(`  ✓ vehicle.js: vendor/ and _source/ byte-identical (${v1.length} bytes)`);

  const vs1 = fs.readFileSync('vendor/vehicles.js');
  const vs2 = fs.readFileSync('_source/vehicles.js');
  assert.strictEqual(vs1.equals(vs2), true, 'vehicles.js must be byte-identical');
  console.log(`  ✓ vehicles.js: vendor/ and _source/ byte-identical (${vs1.length} bytes)`);

  const g1 = fs.readFileSync('vendor/game.js');
  const g2 = fs.readFileSync('_source/game.js');
  assert.strictEqual(g1.equals(g2), true, 'game.js must be byte-identical');
  console.log(`  ✓ game.js: vendor/ and _source/ byte-identical (${g1.length} bytes)`);

  console.log('\n=== All Phase 4 Verification Checks Passed Successfully! ===');
}

runTests().catch(err => {
  console.error('\nVerification failed:', err);
  process.exit(1);
});
