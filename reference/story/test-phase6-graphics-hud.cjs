/**
 * BAMBai — Phase 6 Verification Test Suite
 * Graphics & UI/UX Master Overhaul
 */

const fs = require('fs');
const path = require('path');
const assert = require('assert');

async function run() {
  console.log('=== BAMBai Phase 6 Verification Suite ===\n');

  // -----------------------------------------------------------------------------
  // Test 1: Master Visual Theme & Palette Calibration
  // -----------------------------------------------------------------------------
  console.log('--- Test 1: Master Visual Theme & Palette Calibration ---');

  const indexHtml = fs.readFileSync('index.html', 'utf8');
  assert(indexHtml.includes('#0d0a14'), 'index.html must set background/root to Dark Charcoal #0d0a14');
  assert(indexHtml.includes('#ff5a1f'), 'index.html must include Warm Amber Flame #ff5a1f');
  assert(indexHtml.includes('#ffb01f'), 'index.html must include Warm Amber Gold #ffb01f');
  assert(!indexHtml.includes('#1b1033'), 'index.html must not contain legacy purple #1b1033');
  console.log('  ✓ index.html root CSS variables verified (Dark Charcoal #0d0a14 & Warm Amber #ff5a1f/#ffb01f)');

  const uiOverrides = fs.readFileSync('vendor/ui-overrides.css', 'utf8');
  assert(uiOverrides.includes('--night: #0d0a14'), 'ui-overrides.css must override --night with #0d0a14');
  assert(uiOverrides.includes('--marigold: #ffb01f'), 'ui-overrides.css must set --marigold to Warm Amber #ffb01f');
  assert(uiOverrides.includes('.nu-stamina'), 'ui-overrides.css must style .nu-stamina');
  assert(uiOverrides.includes('.nu-veh-integrity'), 'ui-overrides.css must style .nu-veh-integrity');
  assert(uiOverrides.includes('.nu-boat-telemetry'), 'ui-overrides.css must style .nu-boat-telemetry');
  console.log('  ✓ vendor/ui-overrides.css: Dark Charcoal & Warm Amber palette and telemetry styling verified');

  // -----------------------------------------------------------------------------
  // Test 2: Context-Sensitive HUD Elements & Methods (vendor/hud.js)
  // -----------------------------------------------------------------------------
  console.log('\n--- Test 2: Context-Sensitive HUD Elements & Telemetry Methods ---');

  const hudCode = fs.readFileSync('vendor/hud.js', 'utf8');

  // HTML elements in template
  assert(hudCode.includes('class="nu-stamina"'), 'HUD template must include .nu-stamina');
  assert(hudCode.includes('class="nu-evidence-badge"'), 'HUD template must include .nu-evidence-badge');
  assert(hudCode.includes('class="nu-veh-gear"'), 'HUD template must include .nu-veh-gear');
  assert(hudCode.includes('class="nu-veh-integrity"'), 'HUD template must include .nu-veh-integrity');
  assert(hudCode.includes('class="nu-boat-telemetry"'), 'HUD template must include .nu-boat-telemetry');
  assert(hudCode.includes('class="nu-boat-depth"'), 'HUD template must include .nu-boat-depth');
  assert(hudCode.includes('class="nu-boat-tide"'), 'HUD template must include .nu-boat-tide');
  assert(hudCode.includes('class="nu-boat-hdg"'), 'HUD template must include .nu-boat-hdg');
  console.log('  ✓ HUD template contains on-foot stamina, evidence badge, vehicle gear/hull, and boat depth/tide/heading');

  // Methods on HUD
  assert(hudCode.includes('setStamina(e)'), 'HUD must implement setStamina(e)');
  assert(hudCode.includes('setEvidence(e)'), 'HUD must implement setEvidence(e)');
  assert(hudCode.includes('setVehicleTelemetry(e)'), 'HUD must implement setVehicleTelemetry(e)');
  assert(hudCode.includes('setInvestigationTelemetry(e,t,n)'), 'HUD must implement setInvestigationTelemetry(e,t,n)');
  console.log('  ✓ HUD class implements setStamina, setEvidence, setVehicleTelemetry, and setInvestigationTelemetry');

  // Linguistic authentic replacements
  assert(hudCode.includes('Kadak!'), 'HUD missionPassed must say Kadak! (Bambai slang)');
  assert(!hudCode.includes('Sakkath!'), 'HUD missionPassed must not say Sakkath! (Kannada)');
  assert(hudCode.includes('class="nu-mr" lang="mr"'), 'HUD chapterCard must support Marathi lang="mr"');
  console.log('  ✓ Authentic Bambaiyya / Marathi linguistic fidelity verified (Kadak! / lang="mr")');

  // -----------------------------------------------------------------------------
  // Test 3: Graphics Quality Presets (vendor/quality.js)
  // -----------------------------------------------------------------------------
  console.log('\n--- Test 3: Graphics Quality Presets (Low, Medium, High, Ultra) ---');

  const qualityCode = fs.readFileSync('vendor/quality.js', 'utf8');
  assert(qualityCode.includes('ultra:{pixelRatio:2'), 'quality.js must define ultra preset');
  assert(qualityCode.includes('shadowMap:4096'), 'ultra preset must have 4096 shadowMap');
  assert(qualityCode.includes('`lowest`,`low`,`medium`,`high`,`ultra`'), 'tier list must include ultra');
  assert(qualityCode.includes('function setQualityPreset'), 'quality.js must define setQualityPreset');
  assert(qualityCode.includes('setQualityPreset'), 'quality.js must export setQualityPreset');

  // Dynamic import of ES module quality.js
  const qualityPath = path.resolve('vendor/quality.js');
  const qualityModule = await import('file:///' + qualityPath.replace(/\\/g, '/'));
  // t is exported as n (tier array)
  assert(qualityModule.n.includes('ultra'), 'Exported tier list (n) must contain ultra');
  assert.strictEqual(qualityModule.n[0], 'lowest');
  assert.strictEqual(qualityModule.n[1], 'low');
  assert.strictEqual(qualityModule.n[2], 'medium');
  assert.strictEqual(qualityModule.n[3], 'high');
  assert.strictEqual(qualityModule.n[4], 'ultra');

  // e is exported as t (spec dictionary)
  assert(qualityModule.t.ultra !== undefined, 'ultra specs must be present in spec dict');
  assert.strictEqual(qualityModule.t.ultra.shadowMap, 4096);
  assert.strictEqual(qualityModule.t.ultra.msaa, 8);

  const switched = qualityModule.setQualityPreset('ultra');
  assert.strictEqual(switched, true, 'setQualityPreset("ultra") must return true');
  assert.strictEqual(qualityModule.c.tier, 'ultra');
  assert.strictEqual(qualityModule.c.spec.shadowMap, 4096);
  assert.strictEqual(qualityModule.s.value, 8); // msaa

  const switchedMed = qualityModule.setQualityPreset('medium');
  assert.strictEqual(switchedMed, true);
  assert.strictEqual(qualityModule.c.tier, 'medium');
  console.log('  ✓ Graphics quality presets verified: lowest, low, medium, high, ultra, with functional setQualityPreset()');

  // -----------------------------------------------------------------------------
  // Test 4: Game Loop Telemetry & Stamina Plumbing (vendor/game.js)
  // -----------------------------------------------------------------------------
  console.log('\n--- Test 4: Game Loop Telemetry & Stamina Plumbing ---');

  const gameCode = fs.readFileSync('vendor/game.js', 'utf8');
  assert(gameCode.includes('this.hud.setStamina?.(this.player.stamina)'), 'game.js step loop must feed stamina to HUD');
  assert(gameCode.includes('this.hud.setEvidence?.(ev??0)'), 'game.js step loop must feed evidence to HUD');
  assert(gameCode.includes('isBoat:!!this.ride.isBoat'), 'game.js step loop must detect boat watercraft');
  assert(gameCode.includes('tide:tL'), 'game.js step loop must supply coastal tide to HUD');
  assert(gameCode.includes('depth:Math.max(0.2'), 'game.js step loop must supply depth to HUD');
  console.log('  ✓ game.js step loop actively feeds stamina, evidence, boat water depth, and coastal tide to HUD');

  // -----------------------------------------------------------------------------
  // Test 5: Byte-Identical Mirroring Verification
  // -----------------------------------------------------------------------------
  console.log('\n--- Test 5: Byte-Identical Mirroring Verification ---');

  const pairs = [
    ['vendor/quality.js', '_source/quality.js'],
    ['vendor/hud.js', '_source/hud.js'],
    ['vendor/menus.js', '_source/menus.js'],
    ['vendor/ui-overrides.css', '_source/ui-overrides.css'],
    ['vendor/game.js', '_source/game.js']
  ];

  for (const [vPath, sPath] of pairs) {
    const vBuf = fs.readFileSync(vPath);
    const sBuf = fs.readFileSync(sPath);
    assert.strictEqual(vBuf.length, sBuf.length, `${vPath} and ${sPath} must have identical lengths`);
    assert(vBuf.equals(sBuf), `${vPath} and ${sPath} must be byte-identical`);
    console.log(`  ✓ ${path.basename(vPath)}: vendor/ and _source/ byte-identical (${vBuf.length} bytes)`);
  }

  // -----------------------------------------------------------------------------
  // Test 6: Phase 7 Graphics, Settings Dropdown, Weather & Time UI, and Accessibility
  // -----------------------------------------------------------------------------
  console.log('\n--- Test 6: Phase 7 Graphics, Settings Dropdown, Weather/Time UI & Accessibility ---');
  
  assert(hudCode.includes('nu-time-weather'), 'HUD template must include .nu-time-weather widget');
  assert(hudCode.includes('nu-clock-time'), 'HUD template must include .nu-clock-time');
  assert(hudCode.includes('nu-weather-badge'), 'HUD template must include .nu-weather-badge');
  assert(hudCode.includes('setWeatherTime('), 'HUD must implement setWeatherTime() method');
  console.log('  ✓ HUD template contains .nu-time-weather and setWeatherTime() method');

  const menusCode = fs.readFileSync('vendor/menus.js', 'utf8');
  assert(menusCode.includes('[`ultra`,`Ultra`]'), 'menus.js settings dropdown must include Ultra preset');
  console.log('  ✓ Settings dropdown in menus.js provides manual Ultra quality preset selection');

  assert(uiOverrides.includes('.nu-time-weather'), 'ui-overrides.css must style .nu-time-weather');
  assert(uiOverrides.includes('prefers-reduced-motion: reduce'), 'ui-overrides.css must support prefers-reduced-motion');
  assert(uiOverrides.includes(':focus-visible'), 'ui-overrides.css must provide visible keyboard focus outline');
  assert(uiOverrides.includes('[data-high-contrast="true"]'), 'ui-overrides.css must provide high contrast palette mode');
  console.log('  ✓ Accessibility styles verified: reduced-motion, focus-visible, and high contrast');

  assert(gameCode.includes('this.hud.setWeatherTime'), 'game.js step loop must feed live time and weather to HUD');
  console.log('  ✓ game.js step loop actively feeds live time and weather to HUD');

  console.log('\n=== All Phase 6 & Phase 7 Verification Checks Passed Successfully! ===');
}

run().catch(err => {
  console.error(err);
  process.exit(1);
});
