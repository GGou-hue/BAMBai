// Unit test for src/coast-guard.js with a mocked game (no browser).
// Run: node reference/story/test-coastguard.mjs
import { CoastGuard } from '../../src/coast-guard.js';

let pass = 0, fail = 0;
const ok = (cond, name) => { if (cond) { pass++; } else { fail++; console.log('FAIL:', name); } };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// --- mock game ---------------------------------------------------------------
const state = {
  money: [], toasts: [], prompts: [], objectives: [], timers: [], ratings: [],
  waypoint: null, clearedWp: 0, spawned: [], entered: 0, removed: 0, sfx: [],
  sceneAdd: [], sceneRemove: [],
};
const sea = {
  y: 0.05,
  x0: -2600, x1: -1935, z0: -5850, z1: 1700,
  poly: [[-2600, -5850], [-2600, 1700], [-1935, 1700], [-1935, -5850]],
};
const mesh = () => ({ position: { x: 0, y: 0, z: 0 }, material: {} });
const scene = {
  add: (m) => state.sceneAdd.push(m),
  remove: (m) => { state.removed += 1; state.sceneRemove.push(m); },
  traverse: (fn) => { /* no meshes to hijack: visuals stay optional */ },
};
const g = {
  player: {},
  playerPos: { x: -1916.5, y: 0, z: -2400 }, // on the slip
  ride: null,
  health: 100,
  r: { scene },
  phys: { sea, groundY: () => 0 },
  spawnVehicle: (kind, pos, heading, seed) => {
    const v = { kind, pos: { ...pos }, heading, seed, speed: 0 };
    state.spawned.push(v);
    return v;
  },
  enterVehicle: (v) => { state.entered += 1; g.ride = v; },
  removeVehicle: (v) => { state.removed += 1; },
  addMoney: (n) => state.money.push(n),
  sfx: (s) => state.sfx.push(s),
  hud: {
    toast: (m) => state.toasts.push(m),
    prompt: (mode, text, key) => state.prompts.push({ text, key }),
    setObjective: (h) => state.objectives.push(h),
    timer: (s) => state.timers.push(s),
    rating: (r) => state.ratings.push(r),
    setWaypoint: (w) => { state.waypoint = w; },
    clearWaypoint: () => { state.clearedWp += 1; state.waypoint = null; },
  },
};
globalThis.window = globalThis;

const t = new CoastGuard(g);
ok(t !== null, 'constructs');
ok(t.stats.runs === 0, 'fresh stats');

// 1. idle at the slip → launch prompt
t.update();
ok(t.promptKind === 'hail', 'launch prompt at the slip');
ok(state.prompts.some((p) => p.text.includes('coast-guard boat')), 'prompt text shown');

// 2. far from the slip → no prompt
g.playerPos = { x: 100, y: 0, z: 200 };
t.update();
ok(t.promptKind === null, 'no prompt away from the slip');
g.playerPos = { x: -1916.5, y: 0, z: -2400 };
t.update();

// 3. launch spawns a boat in the water west of the seawall and boards you
t.launch();
ok(state.spawned.length === 1 && state.spawned[0].kind === 'boat', 'patrol boat spawned');
ok(state.spawned[0].pos.x < -1935, 'boat berthed in the water, not on the deck');
ok(state.entered === 1 && g.ride === state.spawned[0], 'player boarded the boat');
ok(t.state === 'onPatrol', 'state onPatrol');
ok(t.total >= 2 && t.total <= 3, 'swimmers assigned (' + t.total + ')');
ok(t.remaining === t.total, 'all swimmers still in the water');
ok(state.waypoint && Math.abs(state.waypoint.x - t.site.x) < 0.1, 'waypoint set to the distress ground');
ok(state.timers.some((s) => typeof s === 'number' && s > 60), 'rescue clock started');
ok(state.objectives.some((o) => String(o).includes('swimmers')), 'objective set');
ok(state.toasts.some((m) => /Mayday|Coast guard|going under/.test(m)), 'distress call line shown');
const site = t.site;
ok(t.inSea(site.x, site.z), 'distress ground is inside the sea poly');
ok(site.x < -1935 && site.x > -2600, 'distress ground is offshore');

// 4. scoop needs the boat nearly stopped near the site
g.playerPos = { x: site.x + 30, y: 0, z: site.z };
g.ride.speed = 8;
t.update();
ok(t.promptKind !== 'scoop', 'no scoop prompt while fast/far');
g.ride.speed = 0;
g.playerPos = { x: site.x + 5, y: 0, z: site.z };
t.update();
ok(t.promptKind === 'scoop', 'scoop prompt near the site, nearly stopped');

// 5. scooping removes swimmers one at a time, then routes to the slip
const before = t.remaining;
t.scoop();
ok(t.remaining === before - 1, 'one swimmer scooped');
ok(state.toasts.some((m) => /aboard|Up you come|One aboard/.test(m)), 'scoop line shown');
if (t.remaining > 0) {
  ok(t.state === 'onPatrol', 'still on patrol with swimmers left');
  t.scoop();
  ok(t.remaining === before - 2, 'second swimmer scooped');
}
ok(t.state === 'toJetty', 'routed to the slip once all swimmers are aboard');
ok(state.waypoint && Math.abs(state.waypoint.x - (-1952)) < 0.1, 'waypoint now the slip berth');
ok(state.objectives.some((o) => String(o).includes('Land the survivors')), 'landing objective set');

// 6. landing pays per swimmer plus the bonus, streak starts
g.playerPos = { x: -1952, y: 0, z: -2400 };
g.ride.speed = 0;
t.update();
ok(t.promptKind === 'land', 'landing prompt at the slip');
const totalBefore = t.total;
const moneyBefore = state.money.length;
t.land();
ok(t.state === 'idle', 'call completed');
ok(state.money.length === moneyBefore + 1, 'payment made');
const pay = state.money[state.money.length - 1];
ok(pay === 60 * totalBefore + 90, 'pay is per-swimmer + bonus (' + pay + ')');
ok(t.streak === 1, 'streak started');
ok(t.stats.runs === 1 && t.stats.rescued === totalBefore, 'stats recorded');
ok(t.stats.earned === pay, 'earnings recorded');
g.ride = null; // the coxswain steps out after landing (relaunching requires on-foot)

// 7. cooldown blocks instant relaunch
t.update();
ok(t.promptKind === null, 'no prompt during cooldown');

// 8. second call: cooldown expiry, alternate crew count, no early tip path
await sleep(8300);
g.playerPos = { x: -1916.5, y: 0, z: -2400 };
t.update();
ok(t.promptKind === 'hail', 'prompt again after cooldown');
t.launch();
ok(state.spawned.length === 2, 'second boat spawned');
const total2 = t.total;
ok(t.total >= 2 && t.total <= 3, 'second crew sized 2-3');
// let the clock run out mid-patrol → fail, streak reset
g.ride = null; // simulate stepping off the boat
for (let i = 0; i < 16; i++) { t.update(); await sleep(1000); }
ok(t.state === 'idle' && t.streak === 0, 'abandonment fails the call');
ok(state.toasts.some((m) => /clock|lost|sea does not wait/.test(m)), 'fail line shown');
ok(state.timers[state.timers.length - 1] === null, 'timer cleared on fail');
ok(t.stats.streak === 0, 'streak reset persisted');

// 9. timeout fail path: launch then outwait the clock while staying aboard
await sleep(8300);
g.playerPos = { x: -1916.5, y: 0, z: -2400 };
t.update();
t.launch();
ok(t.state === 'onPatrol', 'third call underway');
const dl = t.deadline;
t.deadline = performance.now() + 1200; // compress the clock for the test
await sleep(1600);
t.update();
ok(t.state === 'idle' && t.streak === 0, 'timeout stands the call down');
ok(state.toasts.some((m) => /clock|lost|sea does not wait/.test(m)), 'timeout fail line shown');

// 10. wasted-boat fail path: health to zero mid-call
await sleep(8300);
g.playerPos = { x: -1916.5, y: 0, z: -2400 };
t.update();
t.launch();
g.health = 0;
t.update();
ok(t.state === 'idle', 'wasted coxswain fails the call');
g.health = 100;

// 11. dispose clears prompt and listeners do not throw
t.dispose();
ok(state.prompts[state.prompts.length - 1].key === 'coastGuard', 'prompt cleared on dispose');

console.log(`\ncoast-guard unit test: ${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
