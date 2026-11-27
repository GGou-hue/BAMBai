const { execSync } = require('child_process');
const path = require('path');

const node = process.execPath;
const rootDir = path.resolve(__dirname, '../..');

const suites = [
  'reference/story/test-story-state.cjs',
  'reference/story/test-phase2-character-selection.cjs',
  'reference/story/test-phase3-language-audio.cjs',
  'reference/story/test-phase4-movement-mechanics.cjs',
  'reference/story/test-phase5-environment.cjs',
  'reference/story/test-phase6-graphics-hud.cjs',
  'reference/story/test-phase7-regions-dialogues.cjs',
  'reference/story/test-phase8-city-systems-wheels.cjs',
  'reference/story/test-phase9-open-world-activities.cjs',
  'reference/story/test-phase10-beyond-the-streets.cjs',
  'reference/story/test-trains.mjs',
  'reference/story/test-delivery.mjs',
  'reference/story/test-autofares.mjs',
  'reference/story/test-dabba.mjs',
  'reference/story/test-coastguard.mjs',
  'reference/story/test-newsvan.mjs',
  'reference/story/test-portcrane.mjs',
];

console.log('====================================================');
console.log('RUNNING FULL REGRESSION BATTERY (PHASES 1 TO 10)');
console.log('====================================================\n');

let failed = 0;
for (const s of suites) {
  process.stdout.write(`Executing ${s}... `);
  try {
    const fullPath = path.resolve(rootDir, s);
    execSync(`"${node}" "${fullPath}"`, { cwd: rootDir, stdio: 'pipe' });
    console.log('PASS ✓');
  } catch (e) {
    console.log('FAIL ✗');
    console.error(e.stdout ? e.stdout.toString() : e.message);
    failed++;
  }
}

console.log('\n====================================================');
if (failed === 0) {
  console.log(`ALL REGRESSION SUITES PASSED CLEANLY (${suites.length}/${suites.length})!`);
} else {
  console.log(`FAILURES DETECTED: ${failed} suite(s) failed.`);
  process.exit(1);
}
console.log('====================================================');

