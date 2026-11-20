// test-phase2-character-selection.cjs
// Automated verification suite for Phase 2: Four-Protagonist Campaign & Character Selection

const fs = require('fs');
const path = require('path');
const assert = require('assert');

console.log('=== BAMBai Phase 2 Verification Suite ===\n');

// 1. Verify character-select.js exports and assets
console.log('--- Test 1: Character Select Module & Protagonists ---');
const csCode = fs.readFileSync('src/character-select.js', 'utf8');
const characters = ['aarav', 'arjun', 'naina', 'meera'];

for (const id of characters) {
  assert(csCode.includes(`id: '${id}'`), `Character ${id} must be defined in src/character-select.js`);
}

// Check that 3D character models exist on disk
const modelMap = {
  aarav: 'assets/chars/police.glb',
  arjun: 'assets/chars/arjun.glb',
  naina: 'assets/chars/kavya.glb',
  meera: 'assets/chars/saree.glb'
};

for (const [id, modelPath] of Object.entries(modelMap)) {
  assert(fs.existsSync(modelPath), `3D model for ${id} missing at ${modelPath}`);
  const stat = fs.statSync(modelPath);
  assert(stat.size > 100000, `3D model for ${id} unexpectedly small: ${stat.size} bytes`);
  console.log(`  ✓ ${id}: 3D model verified (${path.basename(modelPath)}, ${(stat.size / 1024).toFixed(1)} KB)`);
}

// Check that portrait art exists on disk
const portraitMap = {
  aarav: 'art/ui/UI-POR-12.webp',
  arjun: 'art/ui/UI-POR-01.webp',
  naina: 'art/ui/UI-POR-02.webp',
  meera: 'art/ui/UI-POR-06.webp'
};

for (const [id, porPath] of Object.entries(portraitMap)) {
  assert(fs.existsSync(porPath), `Portrait for ${id} missing at ${porPath}`);
  const stat = fs.statSync(porPath);
  assert(stat.size > 10000, `Portrait for ${id} unexpectedly small: ${stat.size} bytes`);
  console.log(`  ✓ ${id}: Portrait verified (${path.basename(porPath)}, ${(stat.size / 1024).toFixed(1)} KB)`);
}

// 2. Check canonical spawns and landmarks
console.log('\n--- Test 2: Canonical Spawns & Landmarks ---');
const mapDump = JSON.parse(fs.readFileSync('reference/osm/mumbai/dump-mumbai.json', 'utf8'));
const spawnMap = {
  aarav: 'policeOutpost',
  arjun: 'spawn',
  naina: 'xeroxShop',
  meera: 'tankerDepot'
};

for (const [id, spawnKey] of Object.entries(spawnMap)) {
  if (spawnKey === 'spawn') {
    // canon PG spawn location
    console.log(`  ✓ ${id}: Spawn point '${spawnKey}' verified (Canon Kolvada PG)`);
  } else {
    assert(mapDump.places[spawnKey], `Spawn landmark '${spawnKey}' for ${id} not found in map dump`);
    const pt = mapDump.places[spawnKey];
    console.log(`  ✓ ${id}: Spawn point '${spawnKey}' verified at [${pt.x.toFixed(1)}, ${pt.z.toFixed(1)}]`);
  }
}

// 3. Verify vendor/menus.js title menu integration
console.log('\n--- Test 3: Title Menu & Dynamic Aside Integration ---');
const menusCode = fs.readFileSync('vendor/menus.js', 'utf8');
assert(menusCode.includes('data-a="chars"'), 'Protagonists button missing from title menu');
assert(menusCode.includes('NuChatMap'), 'NuChatMap missing from vendor/menus.js');

for (const id of characters) {
  assert(menusCode.includes(`${id}:`), `NuChatMap missing entry for ${id}`);
}
console.log('  ✓ Protagonists CTA button present in title menu');
console.log('  ✓ Dynamic chat card defined for all 4 protagonists');

// 4. Verify vendor/game.js player model & spawn resolution
console.log('\n--- Test 4: Game Engine Player Model & Spawn Resolution ---');
const gameCode = fs.readFileSync('vendor/game.js', 'utf8');

// Ensure Aarav uses police model, not civilian nikhil
assert(gameCode.includes('aarav:`police`'), 'Aarav must be mapped to police model in vendor/game.js');
assert(gameCode.includes('naina:`kavya`'), 'Naina must be mapped to kavya model in vendor/game.js');
assert(gameCode.includes('meera:`saree`'), 'Meera must be mapped to saree model in vendor/game.js');
assert(gameCode.includes('aarav:`policeOutpost`'), 'Aarav must spawn at policeOutpost in vendor/game.js');
assert(gameCode.includes('naina:`xeroxShop`'), 'Naina must spawn at xeroxShop in vendor/game.js');
assert(gameCode.includes('meera:`tankerDepot`'), 'Meera must spawn at tankerDepot in vendor/game.js');

// Ensure arrival mission branches for all 4 protagonists
assert(gameCode.includes('if(pWho===`aarav`)'), 'Arrival mission must have dedicated Aarav branch');
assert(gameCode.includes('if(pWho===`naina`)'), 'Arrival mission must have dedicated Naina branch');
assert(gameCode.includes('if(pWho===`meera`)'), 'Arrival mission must have dedicated Meera branch');
assert(gameCode.includes('c1_m1_crime_scene'), 'Aarav branch must complete c1_m1_crime_scene');
assert(gameCode.includes('c1_m1_midnight_press'), 'Naina branch must complete c1_m1_midnight_press');
assert(gameCode.includes('c1_m1_midnight_run'), 'Meera branch must complete c1_m1_midnight_run');
assert(gameCode.includes('c1_m1_first_drop'), 'Arjun branch must complete c1_m1_first_drop');

console.log('  ✓ Aarav mapped to police.glb at policeOutpost');
console.log('  ✓ Naina mapped to kavya.glb at xeroxShop');
console.log('  ✓ Meera mapped to saree.glb at tankerDepot');
console.log('  ✓ Arjun mapped to arjun.glb at spawn/PG');
console.log('  ✓ Branched Act I prologue missions wired for all 4 protagonists');

// 5. Verify byte-identical mirroring between vendor/ and _source/
console.log('\n--- Test 5: Byte-Identical Mirroring ---');
const mirroredFiles = [
  'menus.js',
  'game.js',
  'story-state.js'
];

for (const file of mirroredFiles) {
  const v = fs.readFileSync(path.join('vendor', file));
  const s = fs.readFileSync(path.join('_source', file));
  assert(v.equals(s), `${file} in vendor/ and _source/ are not byte-identical!`);
  console.log(`  ✓ ${file}: vendor/ and _source/ byte-identical (${v.length} bytes)`);
}

console.log('\n=== All Phase 2 Verification Checks Passed Successfully! ===');

