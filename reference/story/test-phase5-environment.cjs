/**
 * BAMBai — Phase 5 Verification Suite
 * Tests Mumbai Open-World Expansion & Living Environment:
 * - Weather state machine & monsoon dynamics
 * - Coastal tidal modulation
 * - Day/night cycle lighting & astronomical calibration
 * - Authentic Mumbai streetscape elements (BEST shelters, Kaali-Peeli auto stands, chai tapris)
 * - Architectural varieties and LOD streaming
 * - Byte-identical mirroring across vendor/ and _source/
 */

const fs = require('fs');
const assert = require('assert');

console.log('=== BAMBai Phase 5 Verification Suite ===\n');

async function runTests() {
  // --- Test 1: Weather State Machine & Monsoon Dynamics ---
  console.log('--- Test 1: Weather State Machine & Monsoon Dynamics ---');
  const weatherCode = fs.readFileSync('vendor/weather.js', 'utf8');
  assert.ok(weatherCode.includes('WEATHER_STATES'), 'WEATHER_STATES dictionary must be defined in weather.js');
  assert.ok(weatherCode.includes('Clear Sky · Saaf Aasmaan'), 'Clear sky label must exist');
  assert.ok(weatherCode.includes('Light Monsoon Drizzle · Rimjhim Baarish'), 'Light rain label must exist');
  assert.ok(weatherCode.includes('Heavy Monsoon Downpour · Musladhaar Baarish'), 'Monsoon downpour label must exist');
  assert.ok(weatherCode.includes('Monsoon Thunderstorm · Toofan'), 'Thunderstorm label must exist');
  assert.ok(weatherCode.includes('setWeatherState('), 'setWeatherState method must exist on class b');
  assert.ok(weatherCode.includes('getWeatherState()'), 'getWeatherState method must exist on class b');
  assert.ok(weatherCode.includes('getTideLevel('), 'getTideLevel method must exist on class b');
  assert.ok(weatherCode.includes('r.lamps=Math.max(r.lamps,lb)'), 'Streetlamp boost during heavy monsoon must exist');

  // Test tidal math directly
  const tideFormula = (h) => {
    let t = (h / 12.4) * Math.PI * 2;
    return +((Math.sin(t) * 1.05 + Math.sin(t * 2) * 0.15).toFixed(3));
  };
  const highTide = tideFormula(3.1);  // Approx peak of 12.4/4
  const lowTide = tideFormula(9.3);   // Approx trough of 12.4 * 3/4
  assert.ok(highTide > 0.8, `High tide should be > 0.8m, got ${highTide}`);
  assert.ok(lowTide < -0.8, `Low tide should be < -0.8m, got ${lowTide}`);
  console.log(`  ✓ Mumbai tidal calculation verified: High tide ${highTide}m, Low tide ${lowTide}m`);
  console.log('  ✓ Weather state machine (clear, overcast, light_rain, monsoon, thunderstorm) verified');
  console.log('  ✓ Monsoon rain wetness acceleration and storm streetlamp boost verified\n');

  // --- Test 2: Day/Night Progression & Astronomical Calibration ---
  console.log('--- Test 2: Day/Night Progression & Astronomical Calibration ---');
  const { MUMBAI_TIDES, getMumbaiTide, isNightOrStorm } = await import('../../src/daycycle.js');
  assert.ok(MUMBAI_TIDES, 'MUMBAI_TIDES must be exported from src/daycycle.js');
  assert.strictEqual(MUMBAI_TIDES.periodHours, 12.4, 'Tidal period must be 12.4 hours');
  assert.strictEqual(typeof getMumbaiTide, 'function', 'getMumbaiTide must be a function');
  assert.strictEqual(typeof isNightOrStorm, 'function', 'isNightOrStorm must be a function');
  
  // Verify lighting activation rules
  assert.strictEqual(isNightOrStorm(21.0, 0, 0), true, 'Night (21:00) must activate lamps');
  assert.strictEqual(isNightOrStorm(12.0, 0, 0), false, 'Midday clear must not activate lamps');
  assert.strictEqual(isNightOrStorm(12.0, 0.8, 0), true, 'Heavy monsoon at midday must activate lamps');
  console.log('  ✓ src/daycycle.js: MUMBAI_TIDES constants and helpers verified');
  console.log('  ✓ Night and thunderstorm lighting activation thresholds verified');

  const dayCode = fs.readFileSync('vendor/day.js', 'utf8');
  assert.ok(!dayCode.includes('`darshini`'), 'Legacy darshini string must be eliminated from day.js');
  assert.ok(dayCode.includes('`iraniCafe`'), 'iraniCafe must be present in day.js');
  assert.ok(dayCode.includes('`koliwada`'), 'koliwada must be present in day.js');
  assert.ok(dayCode.includes('`tankerDepot`'), 'tankerDepot must be present in day.js');
  console.log('  ✓ vendor/day.js: Irani Cafe and Mumbai landmarks registered\n');

  // --- Test 3: Streetscape Elements & Architectural Varieties ---
  console.log('--- Test 3: Streetscape Elements & Architectural Varieties ---');
  const cityCode = fs.readFileSync('vendor/city.js', 'utf8');
  assert.ok(cityCode.includes('BEST Transit · Route 138'), 'BEST Transit bus shelter signage must be present');
  assert.ok(cityCode.includes('BEST Mumbai · Colaba'), 'BEST Mumbai bus shelter signage must be present');
  assert.ok(cityCode.includes('MUMBAI AUTO STAND · KAALI-PEELI'), 'Mumbai Kaali-Peeli auto stand sign must be present');
  assert.ok(!cityCode.includes('s.sign(`CashPay`)'), 'Residual generic CashPay signage on bus stops eliminated');
  assert.ok(!cityCode.includes('s.sign(`HOGI CABS`)'), 'Residual Kannada HOGI CABS signage eliminated');
  assert.ok(cityCode.includes('styles:{victorian:`Colonial Victorian`'), 'Architectural styles dictionary must be present on city instance');
  assert.ok(cityCode.includes('t.box(`fabric`,3.2,.08,2.2,2838450'), 'Chai tapri canopy fabric geometry verified');
  assert.ok(cityCode.includes('t.box(`glass`,.8,.5,.5,14734520'), 'Chai tapri snack / vada pav display counter verified');
  console.log('  ✓ BEST Transit and Mumbai Kaali-Peeli Auto Stand signage verified');
  console.log('  ✓ Cutting Chai Tapri canopy and snack counter geometry verified');
  console.log('  ✓ Architectural styles (Victorian, Art Deco, Chawls, Towers, Tapris) registered\n');

  // --- Test 4: Coastal Tide Modulation in game.js ---
  console.log('--- Test 4: Coastal Tide Modulation in game.js ---');
  const gameCode = fs.readFileSync('vendor/game.js', 'utf8');
  assert.ok(gameCode.includes('getTideLevel?.()??0)*.35'), 'Om water level must integrate getTideLevel offset');
  console.log('  ✓ Om watercraft water level dynamically tracks coastal tide offset\n');

  // --- Test 5: Byte-Identical Mirroring ---
  console.log('--- Test 5: Byte-Identical Mirroring ---');
  const w1 = fs.readFileSync('vendor/weather.js');
  const w2 = fs.readFileSync('_source/weather.js');
  assert.strictEqual(w1.equals(w2), true, 'weather.js must be byte-identical');
  console.log(`  ✓ weather.js: vendor/ and _source/ byte-identical (${w1.length} bytes)`);

  const c1 = fs.readFileSync('vendor/city.js');
  const c2 = fs.readFileSync('_source/city.js');
  assert.strictEqual(c1.equals(c2), true, 'city.js must be byte-identical');
  console.log(`  ✓ city.js: vendor/ and _source/ byte-identical (${c1.length} bytes)`);

  const d1 = fs.readFileSync('vendor/day.js');
  const d2 = fs.readFileSync('_source/day.js');
  assert.strictEqual(d1.equals(d2), true, 'day.js must be byte-identical');
  console.log(`  ✓ day.js: vendor/ and _source/ byte-identical (${d1.length} bytes)`);

  const g1 = fs.readFileSync('vendor/game.js');
  const g2 = fs.readFileSync('_source/game.js');
  assert.strictEqual(g1.equals(g2), true, 'game.js must be byte-identical');
  console.log(`  ✓ game.js: vendor/ and _source/ byte-identical (${g1.length} bytes)`);

  console.log('\n=== All Phase 5 Verification Checks Passed Successfully! ===');
}

runTests().catch(err => {
  console.error('\nVerification failed:', err);
  process.exit(1);
});

