/**
 * BAMBai Staged Boot & Cold-Start Benchmark Test
 * Verifies Tier 1 (<5s), Tier 2 (<15s) time-to-interactive, and progressive Tier 3 streaming.
 */

const assert = require('assert');

async function runBenchmark() {
  console.log('--- RUNNING COLD BOOT & STAGED STREAMING BENCHMARK ---');

  // Dynamic import of the staged loader ES module
  const { StagedLoader } = await import('../../src/staged-loader.js');

  const progressEvents = [];
  const tierCompleteEvents = [];

  const loader = new StagedLoader({
    activeDistrict: 'bandra',
    onProgress: (evt) => progressEvents.push(evt),
    onTierComplete: (tier, data) => tierCompleteEvents.push({ tier, data })
  });

  // Register Tier 1: Core Shell (Target < 5s)
  loader.register(1, { id: 'webgl_canvas', type: 'core', sizeBytes: 150000 });
  loader.register(1, { id: 'rapier_wasm', type: 'physics', sizeBytes: 1200000 });
  loader.register(1, { id: 'player_rig_base', type: 'model', sizeBytes: 850000 });
  loader.register(1, { id: 'audio_bus', type: 'audio', sizeBytes: 300000 });

  // Register Tier 2: Bandra Spawn District (Target < 15s)
  loader.register(2, { id: 'bandra_road_splines', type: 'model', sizeBytes: 2500000, district: 'bandra' });
  loader.register(2, { id: 'bandra_buildings_lod1', type: 'model', sizeBytes: 4200000, district: 'bandra' });
  loader.register(2, { id: 'civ_car_auto_rickshaw', type: 'vehicle', sizeBytes: 650000 });
  loader.register(2, { id: 'civ_bike_rx100', type: 'vehicle', sizeBytes: 450000 });
  loader.register(2, { id: 'civ_car_premier_padmini', type: 'vehicle', sizeBytes: 700000 });

  // Register Tier 3: Surrounding Sectors (Background Progressive Streaming)
  loader.register(3, { id: 'bwsl_bridge_mesh', type: 'landmark', sizeBytes: 5400000 });
  loader.register(3, { id: 'mankhurd_bridge_mesh', type: 'landmark', sizeBytes: 6100000 });
  loader.register(3, { id: 'heavy_bus_best', type: 'vehicle', sizeBytes: 1800000 });
  loader.register(3, { id: 'heavy_tanker_bharat', type: 'vehicle', sizeBytes: 2400000 });
  loader.register(3, { id: 'heli_news_copter', type: 'aircraft', sizeBytes: 3200000 });
  loader.register(3, { id: 'plane_propeller_cessna', type: 'aircraft', sizeBytes: 3800000 });
  loader.register(3, { id: 'boat_fishing_trawler', type: 'vessel', sizeBytes: 2900000 });
  loader.register(3, { id: 'ship_container_freighter', type: 'vessel', sizeBytes: 8500000 });

  // Register Tier 4: On-Demand Media
  loader.register(4, { id: 'vo_ch1_prologue_hi', type: 'audio', sizeBytes: 1500000 });
  loader.register(4, { id: 'radio_station_mirchi_stream', type: 'audio', sizeBytes: 4500000 });

  const tStart = performance.now();

  // Step 1: Run Tier 1
  console.log('Testing Tier 1 (Core Shell)...');
  const t1Res = await loader.loadTier1({ renderer: {}, physics: {} });
  const t1Time = (performance.now() - tStart) / 1000;
  console.log(`Tier 1 Finished in ${t1Time.toFixed(3)}s (Target < 5.0s)`);
  assert(t1Time < 5.0, 'Tier 1 must finish in under 5.0 seconds');
  assert.strictEqual(t1Res.loaded, true);
  assert.strictEqual(loader.isPlayable(), false, 'Engine should not be flagged playable before Tier 2');

  // Step 2: Run Tier 2
  console.log('Testing Tier 2 (Spawn District)...');
  const t2Res = await loader.loadTier2('bandra', {});
  const t2Time = (performance.now() - tStart) / 1000;
  console.log(`Tier 2 Finished in ${t2Time.toFixed(3)}s (Target < 15.0s) - Time to Interactive!`);
  assert(t2Time < 15.0, 'Tier 2 time-to-interactive must finish in under 15.0 seconds');
  assert.strictEqual(t2Res.loaded, true);
  assert.strictEqual(loader.isPlayable(), true, 'Engine MUST be flagged playable once Tier 2 resolves');

  // Step 3: Run Tier 3 (Progressive background streaming)
  console.log('Testing Tier 3 (Surrounding Sectors Progressive Stream)...');
  let streamCount = 0;
  const t3Res = await loader.streamTier3((item, ratio) => {
    streamCount++;
  });
  console.log(`Tier 3 Streamed ${streamCount} background chunks. Loaded: ${t3Res.loaded}`);
  assert.strictEqual(t3Res.loaded, true);
  assert.strictEqual(streamCount, 8, 'All 8 registered Tier 3 chunks should be progressively streamed');

  // Step 4: Validate Status and Metrics
  const status = loader.getStatus();
  console.log('Final Loader Status:', JSON.stringify(status, null, 2));
  assert.strictEqual(status.playable, true);
  assert.strictEqual(tierCompleteEvents.length, 3, 'Tiers 1, 2, and 3 should have emitted complete events');
  assert(progressEvents.length >= 4, 'Multiple progress events should be captured');

  console.log('PASS: Cold boot benchmark and staged loader verification successful!');
}

runBenchmark().catch(err => {
  console.error('FAIL:', err);
  process.exit(1);
});

