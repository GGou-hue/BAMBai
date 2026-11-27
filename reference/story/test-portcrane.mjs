// Unit test for src/port-crane.js with a mocked game (no browser).
// Run: node reference/story/test-portcrane.mjs
import { PortCrane } from '../../src/port-crane.js';

let pass = 0, fail = 0;
const ok = (cond, name) => { if (cond) { pass++; } else { fail++; console.log('FAIL:', name); } };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// --- mock game ---------------------------------------------------------------
const state = {
  money: [], toasts: [], prompts: [], objectives: [], timers: [], ratings: [],
  waypoint: null, clearedWp: 0, spawned: [], entered: 0, sfx: [], sceneAdd: [], sceneRemove: [],
};
const mesh = () => ({ position: { x: 0, y: 0, z: 0 }, material: {} });
const scene = {
  add: (m) => state.sceneAdd.push(m),
  remove: (m) => { state.sceneRemove.push(m); },
  traverse: (fn) => {
    // offer one box mesh so the factory path is exercised
    const mkPos = () => ({ x: 0, y: 0, z: 0, set(x, y, z) { this.x = x; this.y = y; this.z = z; } });
    fn({ isMesh: true, geometry: { parameters: { width: 1, depth: 1 }, constructor: function (w, h, d) { this.parameters = { width: w, height: h, depth: d }; } }, material: { clone() { return { color: { setHex() { } }, emissive: { setHex() { } } }; } }, constructor: function (geo, mat) { this.geometry = geo; this.material = mat; this.position = mkPos(); } });
  },
};
const g = {
  player: {},
  playerPos: { x: 52.65, y: 0, z: -3868.9 }, // at the crane pad
  ride: null,
  health: 100,
  r: { scene },
  phys: { groundY: () => 0 },
  spawnVehicle: (kind, pos, heading, seed) => {
    const v = { kind, pos: { ...pos }, heading, seed, speed: 0, position: { x: pos.x, y: pos.y, z: pos.z } };
    state.spawned.push(v);
    return v;
  },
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

const t = new PortCrane(g);
ok(t !== null, 'constructs');
ok(t.stats.runs === 0, 'fresh stats');

// 1. idle at the depot → take prompt
t.update();
ok(t.promptKind === 'take', 'take prompt at the depot');
ok(state.prompts.some((p) => p.text.includes('crane truck')), 'prompt text shown');

// 2. away from the depot → no prompt
g.playerPos = { x: 100, y: 0, z: 100 };
t.update();
ok(t.promptKind === null, 'no prompt away from the depot');
g.playerPos = { x: 52.65, y: 0, z: -3868.9 };
t.update();

// 3. take spawns the tow rig, slings a container mesh, assigns a drop
t.take();
ok(state.spawned.length === 1 && state.spawned[0].kind === 'towtruck', 'crane truck spawned');
ok(state.entered === 1 && g.ride === state.spawned[0], 'player signed out the rig');
ok(t.state === 'hauling', 'state hauling');
ok(t.drop && Number.isFinite(t.drop.x), 'drop assigned');
ok(state.waypoint && Math.abs(state.waypoint.x - t.drop.x) < 0.1, 'waypoint set to the drop');
ok(state.timers.some((s) => typeof s === 'number' && s > 45), 'slot timer started');
ok(state.objectives.some((o) => String(o).includes('Haul the container')), 'objective set');
ok(state.toasts.some((m) => /slung|Board says|One box/.test(m)), 'load line shown');
ok(t.boxMesh !== null, 'container mesh slung');
const drop = t.drop;
const haul = Math.hypot(drop.x - 52.65, drop.z - -3868.9);
ok(haul > 500, 'drop is a real haul (' + Math.round(haul) + ' m)');

// 4. the container rides the truck bed
const truck = state.spawned[0];
truck.position.x += 30; truck.position.z += 10;
t.update();
ok(Math.abs(t.boxMesh.position.x - truck.position.x) < 0.01, 'container follows the truck (x)');

// 5. drop needs the rig nearly stopped near the drop
g.playerPos = { x: drop.x + 40, y: 0, z: drop.z };
g.ride.speed = 9;
t.update();
ok(t.promptKind !== 'drop', 'no drop prompt while fast/far');
g.ride.speed = 0;
g.playerPos = { x: drop.x + 5, y: 0, z: drop.z };
t.update();
ok(t.promptKind === 'drop', 'drop prompt at the siding, nearly stopped');

// 6. dropping pays base + distance (+ early bonus), streak starts
const moneyBefore = state.money.length;
t.dropBox();
ok(t.state === 'idle', 'run completed');
ok(state.money.length === moneyBefore + 1, 'payment made');
const pay = state.money[state.money.length - 1];
ok(pay >= 70 + Math.round(haul * 0.12), 'pay covers base + haul (' + pay + ')');
ok(t.streak === 1, 'streak started');
ok(t.stats.runs === 1 && t.stats.earned === pay, 'stats recorded');
ok(state.sceneRemove.length >= 1, 'container mesh removed after the drop');
ok(t.boxMesh === null, 'box reference cleared');
g.ride = null; // driver steps out

// 7. cooldown blocks instant re-take
t.update();
ok(t.promptKind === null, 'no prompt during cooldown');

// 8. abandonment fails the run
await sleep(8300);
g.playerPos = { x: 52.65, y: 0, z: -3868.9 };
t.update();
ok(t.promptKind === 'take', 'prompt again after cooldown');
t.take();
ok(state.spawned.length === 2, 'second rig spawned');
g.ride = null;
for (let i = 0; i < 13; i++) { t.update(); await sleep(1000); }
ok(t.state === 'idle' && t.streak === 0, 'abandonment fails the run');
ok(state.toasts.some((m) => /slot closed|rig is dead|Off-hired/.test(m)), 'fail line shown');
ok(state.timers[state.timers.length - 1] === null, 'timer cleared on fail');
ok(t.stats.streak === 0, 'streak reset persisted');

// 9. timeout fails the run
await sleep(8300);
g.playerPos = { x: 52.65, y: 0, z: -3868.9 };
t.update();
t.take();
t.deadline = performance.now() + 1000;
await sleep(1400);
t.update();
ok(t.state === 'idle' && t.streak === 0, 'timeout stands the shift down');

// 10. wasted rig fails the run
await sleep(8300);
g.playerPos = { x: 52.65, y: 0, z: -3868.9 };
t.update();
t.take();
g.health = 0;
t.update();
ok(t.state === 'idle', 'wasted driver fails the run');
g.health = 100;

// 11. dispose clears prompt and box
t.take();
t.dispose();
ok(state.prompts[state.prompts.length - 1].key === 'portCrane', 'prompt cleared on dispose');
ok(t.boxMesh === null, 'box removed on dispose');

console.log(`\nport-crane unit test: ${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
