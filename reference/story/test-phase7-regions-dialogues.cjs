/**
 * BAMBai — Phase 7 Verification Test Suite
 * Regions (Zone A-E Greater Mumbai), Dialogues (All 20 Chapters), Characters (Lead Switch), FM Radio
 */

const fs = require('fs');
const path = require('path');
const assert = require('assert');

async function run() {
  console.log('=== BAMBai Phase 7 Verification Suite ===\n');

  // -----------------------------------------------------------------------------
  // Test 1: All 20 Chapter Dialogue Files
  // -----------------------------------------------------------------------------
  console.log('--- Test 1: All 20 Chapter Dialogue Files ---');

  const dialogueDir = path.join(__dirname, '../../story/dialogue');
  const dialogueFiles = fs.readdirSync(dialogueDir).filter(f => f.startsWith('ch') && f.endsWith('.json'));
  assert.strictEqual(dialogueFiles.length, 20, `Expected 20 chapter dialogue files, found ${dialogueFiles.length}`);

  for (let ch = 1; ch <= 20; ch++) {
    const file = dialogueFiles.find(f => f.startsWith(`ch${ch}-`));
    assert(file, `Dialogue file for Chapter ${ch} must exist`);

    const fullPath = path.join(dialogueDir, file);
    const data = JSON.parse(fs.readFileSync(fullPath, 'utf8'));

    assert.strictEqual(data.chapter, ch, `Chapter ${ch} file has wrong chapter number ${data.chapter}`);
    assert(typeof data.title === 'string' && data.title.length > 0, `Chapter ${ch} must have a title`);
    assert(data.sceneId, `Chapter ${ch} must have a sceneId`);
    assert(data.location, `Chapter ${ch} must have a location`);
    assert(Array.isArray(data.lines) && data.lines.length > 0, `Chapter ${ch} must have lines array`);
    assert(data.handoff && data.handoff.missionId, `Chapter ${ch} must have handoff mission`);

    // Check at least one dialogue line has textOriginal
    const hasDialogue = data.lines.some(l => l.textOriginal && l.textOriginal.length > 0);
    assert(hasDialogue, `Chapter ${ch} must have dialogue line with textOriginal`);
  }
  console.log(`✓ All 20 chapter dialogue files verified schema-compliant and complete.\n`);

  // -----------------------------------------------------------------------------
  // Test 2: Greater Mumbai Region Map & Places (Zones A through E)
  // -----------------------------------------------------------------------------
  console.log('--- Test 2: Greater Mumbai Region Map & Places (Zones A through E) ---');

  const mapSrc = fs.readFileSync('vendor/map.js', 'utf8');
  const sourceMapSrc = fs.readFileSync('_source/map.js', 'utf8');
  assert(Buffer.from(mapSrc).equals(Buffer.from(sourceMapSrc)), 'vendor/map.js and _source/map.js must be byte-identical');

  const expectedRegionalPlaces = [
    // Zone B - Central Line
    'dadarStation',
    'platformSix',
    'matungaFlowerMarket',
    'wadalaMonorailDepot',
    'sewriJetty',
    'centralRailYard',
    'lowerParelMills',
    'millTownChitShop',
    'shivajiPark',
    // Zone C - Mankhurd & Navi Mumbai
    'mankhurdJunction',
    'mankhurdVashiBridge',
    'vashiTollNaka',
    'vashiAPMC',
    'nerulLake',
    'belapurCBD',
    'panvelCorridor',
    'jnptContainerPort',
    // Zone D - Thane
    'thaneStation',
    'wagleEstateMIDC',
    'kalwaBridge',
    'mumbraCreekOutpost',
    'upvanLake',
    // Zone E - Kalyan & Dombivli
    'kalyanJunction',
    'kalyanFreightYard',
    'dombivliMIDC',
    'dombivliStationEast',
    'ulhasRiverTerminal'
  ];

  for (const place of expectedRegionalPlaces) {
    assert(mapSrc.includes(`${place}:`), `vendor/map.js PLACES must define ${place}`);
    assert(mapSrc.includes(`"${place}":`), `vendor/map.js landmarks (U) must define ${place}`);
  }
  console.log(`✓ All ${expectedRegionalPlaces.length} Greater Mumbai regional places verified in map.js (Mankhurd Bridge, Thane, Kalyan, Dombivli, Vashi).\n`);

  // -----------------------------------------------------------------------------
  // Test 3: Re-pointed Mission Starts in game.js
  // -----------------------------------------------------------------------------
  console.log('--- Test 3: Re-pointed Mission Starts in game.js ---');

  const gameSrc = fs.readFileSync('vendor/game.js', 'utf8');
  const sourceGameSrc = fs.readFileSync('_source/game.js', 'utf8');
  assert(Buffer.from(gameSrc).equals(Buffer.from(sourceGameSrc)), 'vendor/game.js and _source/game.js must be byte-identical');

  const missionChecks = [
    // Ch 5-8 Zone B
    { id: 'is-baar-night', start: 'platformSix' },
    { id: 'three-strangers', start: 'matungaFlowerMarket' },
    { id: 'peg-truck', start: 'wadalaMonorailDepot' },
    { id: 'night-net', start: 'sewriJetty' },
    { id: 'platform-six', start: 'platformSix' },
    { id: 'rail-yard', start: 'centralRailYard' },
    { id: 'dock-ledger', start: 'sewriJetty' },
    { id: 'western-ledger', start: 'lowerParelMills' },
    { id: 'mill-town', start: 'millTownChitShop' },
    // Ch 12-18 Zones C-E
    { id: 'wagle-contract', start: 'wagleEstateMIDC' },
    { id: 'mumbra-passage', start: 'mumbraCreekOutpost' },
    { id: 'the-sample', start: 'kalwaBridge' },
    { id: 'platform-beyond', start: 'thaneStation' },
    { id: 'the-last-train', start: 'kalyanJunction' },
    { id: 'midc-night-shift', start: 'dombivliMIDC' },
    { id: 'accident-report', start: 'dombivliStationEast' },
    { id: 'the-witness-room', start: 'dombivliMIDC' },
    { id: 'vashi-grid', start: 'vashiTollNaka' },
    { id: 'belapur-papers', start: 'belapurCBD' },
    { id: 'panvel-manifest', start: 'panvelCorridor' },
    { id: 'three-routes', start: 'mankhurdVashiBridge' },
    { id: 'the-container', start: 'jnptContainerPort' },
  ];

  for (const mc of missionChecks) {
    const pattern = new RegExp(`\\{id:\`${mc.id}\`,[^}]*start:\`${mc.start}\``);
    assert(pattern.test(gameSrc), `Mission ${mc.id} must have start: ${mc.start}`);
  }
  console.log(`✓ All ${missionChecks.length} missions confirmed re-pointed to authentic Zone B-E geometry.\n`);

  // -----------------------------------------------------------------------------
  // Test 4: Character Selection & Lead Switch Phone App
  // -----------------------------------------------------------------------------
  console.log('--- Test 4: Character Selection & Lead Switch Phone App ---');

  const mainSrc = fs.readFileSync('src/main.js', 'utf8');
  assert(mainSrc.includes("params.get('lead')"), 'src/main.js must support ?lead= query parameter');
  assert(mainSrc.includes("params.get('who')"), 'src/main.js must support ?who= query parameter');

  assert(gameSrc.includes('id:`leads`'), 'vendor/game.js must include Switch Lead app in Ub');
  assert(gameSrc.includes('function kxLeads('), 'vendor/game.js must define kxLeads renderer');
  assert(gameSrc.includes('case`leads`:return kxLeads'), 'vendor/game.js must route leads screen in xx');
  assert(gameSrc.includes('n===`switchlead`'), 'vendor/game.js must handle switchlead action in onClick');
  console.log('✓ ?lead= boot parameter and in-game Lead Switch phone app verified.\n');

  // -----------------------------------------------------------------------------
  // Test 5: FM Radio English & Hindi Music
  // -----------------------------------------------------------------------------
  console.log('--- Test 5: FM Radio English & Hindi Music ---');

  const radioConfig = JSON.parse(fs.readFileSync('story/radio.json', 'utf8'));
  assert(Array.isArray(radioConfig.stations), 'story/radio.json must have stations array');
  const hindiStation = radioConfig.stations.find(s => s.language && s.language.toLowerCase().includes('hindi'));
  const englishStation = radioConfig.stations.find(s => s.language && s.language.toLowerCase().includes('english'));
  assert(hindiStation, 'FM Radio must include Hindi music station');
  assert(englishStation, 'FM Radio must include English music station');

  // Verify audio music directories exist on disk (new Mumbai-appropriate names)
  const musicDirs = ['laal-batti', 'gully', 'purane-nagme', 'mehnat', 'bandra-kurla', 'event'];
  for (const dir of musicDirs) {
    const p = path.join(__dirname, '../../audio/music', dir);
    assert(fs.existsSync(p), `audio/music/${dir} directory must exist`);
    const files = fs.readdirSync(p);
    assert(files.length > 0, `audio/music/${dir} must contain audio files`);
  }
  console.log(`✓ FM Radio configured with authentic English and Hindi stations backed by verified audio files.\n`);

  console.log('===================================================');
  console.log('ALL PHASE 7 VERIFICATION TESTS PASSED SUCCESSFULLY!');
  console.log('===================================================');
}

run().catch(err => {
  console.error('\n❌ TEST FAILED:', err);
  process.exit(1);
});
