// Unit test for src/dabba-runs.js with a mocked game (no browser).
// Run: node reference/story/test-dabba.mjs
import { DabbaRuns } from '../../src/dabba-runs.js';

let pass = 0, fail = 0;
const ok = (cond, name) => { if (cond) { pass++; } else { fail++; console.log('FAIL:', name); } };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const state = { money: [], toasts: [], prompts: [], objectives: [], timers: [], ratings: [], sfx: [], spawned: [], entered: 0, clearedWp: 0, waypoint: null };
const g = {
  player: {},
  playerPos: { x: 770, y: 0, z: -1290 }, // at the Dadar Tiffin Hub
  ride: null,
  health: 100,
  phys: { groundY: () => 0 },
  spawnVehicle: (kind, pos, heading, seed) => { const v = { kind, pos: { ...pos }, heading, seed, speed: 0 }; state.spawned.push(v); return v; },
  enterVehicle: (v) => { state.entered += 1; g.ride = v; },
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
globalThis.__act = { shops: [
  { id: 'ooru', name: 'Ooru Market', x: 150, z: 144 },
  { id: 'chai', name: 'Chai Tapri', x: 82, z: 173 },
  { id: 'benne', name: 'Benne Corner', x: -1, z: 82 },
  { id: 'khau', name: 'Khau Galli', x: -64.59, z: 132.55 },
  { id: 'food', name: 'Food Street', x: -65, z: 133 },
] };

const t = new DabbaRuns(g);
ok(t !== null, 'constructs');

// 1. idle at the hub → take prompt
t.update();
ok(t.promptKind === 'take', 'take prompt at the hub');
ok(state.prompts.some((p) => p.text.includes('dabba run')), 'prompt text shown');

// 2. take → union bike spawned, player mounted, route loaded
t.take();
ok(state.spawned.length === 1 && state.spawned[0].kind === 'delivery', 'union delivery bike spawned');
ok(state.entered === 1 && g.ride === state.spawned[0], 'player mounted the bike');
ok(t.state === 'loaded' && t.stops.length === 3, '3-stop route loaded');
ok(state.timers.some((s) => typeof s === 'number' && s > 30), 'route clock started');
ok(state.objectives.some((o) => String(o).includes('Dabba 1 of 3')), 'first-stop objective set');
// every stop is a real distance from the hub
ok(t.stops.every((s) => Math.hypot(s.x - 770, s.z + 1290) > 150), 'stops are real trips');
// waypoint points at the first stop
ok(state.waypoint && Math.abs(state.waypoint.x - t.stops[0].x) < 0.1, 'waypoint on stop 1');

// 3. ride to stop 1: small steps (no teleports), then drop
let cur = { ...g.playerPos };
const rideTo = async (target, steps = 30) => {
  for (let i = 1; i <= steps; i++) {
    cur = { x: cur.x + (target.x - cur.x) / (steps - i + 1), y: 0, z: cur.z + (target.z - cur.z) / (steps - i + 1) };
    g.playerPos = { ...cur };
    g.ride.speed = 3;
    t.update();
    await sleep(5);
  }
  g.ride.speed = 0;
  t.update();
};
await rideTo(t.stops[0]);
ok(t.promptKind === 'drop', 'drop prompt at stop 1');
const money0 = state.money.length;
t.deliver();
ok(state.money.length === money0 + 1, 'stop 1 paid');
const pay1 = state.money[state.money.length - 1];
ok(pay1 >= 20 + Math.round(Math.hypot(t.stops[0].x - 770, t.stops[0].z + 1290) * 0.3) - 1, 'per-stop pay formula (' + pay1 + ')');
ok(t.stopIdx === 1, 'advance to stop 2');
ok(state.objectives.some((o) => String(o).includes('Dabba 2 of 3')), 'stop-2 objective set');

// 4. stops 2 and 3 → route bonus + streak
await rideTo(t.stops[1]);
t.deliver();
ok(t.stopIdx === 2, 'advance to stop 3');
await rideTo(t.stops[2]);
t.deliver();
ok(t.state === 'idle', 'route complete → idle');
ok(t.streak === 1 && t.stats.runs === 1, 'streak + run recorded');
const pays = state.money.slice(money0);
ok(pays.length === 4, '3 stop pays + 1 route bonus');
ok(pays[3] === 30, 'route bonus is 30');
ok(t.stats.dabbas === 3, '3 dabbas recorded');

// 5. cooldown blocks instant re-take
t.update();
ok(t.promptKind === null, 'no prompt during cooldown');

// 6. timeout fails a route
await sleep(8300);
g.playerPos = { x: 770, y: 0, z: -1290 };
t.update();
t.take();
ok(t.state === 'loaded' && t.stops.length === 3, 'second route loaded');
t.deadline = performance.now() - 1000;
t.update();
ok(t.state === 'idle' && t.streak === 0, 'timeout fails the route and resets streak');
ok(state.toasts.some((m) => /thande|Union|naraz/.test(m)), 'fail line shown');

// 7. wasted bike fails the route
await sleep(8300);
g.playerPos = { x: 770, y: 0, z: -1290 };
g.ride = null;
t.update();
t.take();
ok(t.state === 'loaded', 'third route loaded');
g.health = 0;
t.update();
ok(t.state === 'idle', 'wasted bike cancels the route');
g.health = 100;

// 8. taking while already riding a two-wheeler does NOT spawn another bike
await sleep(8300);
g.playerPos = { x: 770, y: 0, z: -1290 };
g.ride = { model: { kind: 'scooter' }, speed: 0 };
const spawnedBefore = state.spawned.length;
t.update();
t.take();
ok(state.spawned.length === spawnedBefore, 'no extra bike when already riding one');
ok(t.state === 'loaded', 'route starts on the player own two-wheeler');
g.ride = null;

// 9. dispose clears the prompt
t.dispose();
ok(state.prompts[state.prompts.length - 1]?.key === 'dabba', 'dispose clears the prompt');

console.log(`\n${pass} pass, ${fail} fail`);
process.exit(fail ? 1 : 0);
