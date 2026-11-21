// Unit test for src/auto-fares.js with a mocked game (no browser).
// Run: node reference/story/test-autofares.mjs
import { AutoFares } from '../../src/auto-fares.js';

let pass = 0, fail = 0;
const ok = (cond, name) => { if (cond) { pass++; } else { fail++; console.log('FAIL:', name); } };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// --- mock game ---------------------------------------------------------------
const state = {
  teleports: [], money: [], toasts: [], prompts: [], objectives: [], timers: [], ratings: [],
  waypoint: null, clearedWp: 0, spawned: [], entered: 0, sfx: [],
};
const g = {
  player: {},
  playerPos: { x: 26, y: 0, z: 236 }, // at the Xerox Shop Rank
  ride: null,
  health: 100,
  phys: { groundY: () => 0 },
  spawnVehicle: (kind, pos, heading, seed) => {
    const v = { kind, pos: { ...pos }, heading, seed, speed: 0 };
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
globalThis.window = globalThis; // the module reads window.__act for shop drops
globalThis.__act = { shops: [
  { id: 'ooru', name: 'Ooru Market', x: 150, z: 144 },
  { id: 'chai', name: 'Chai Tapri', x: 82, z: 173 },
  { id: 'benne', name: 'Benne Corner', x: -1, z: 82 },
] };

const t = new AutoFares(g);
ok(t !== null, 'constructs');
ok(t.stats.runs === 0, 'fresh stats');

// 1. idle near a stand → hail prompt
t.update();
ok(t.promptKind === 'hail', 'hail prompt near the rank');
ok(state.prompts.some((p) => p.text.includes('Wait for a fare')), 'prompt text shown');

// 2. hail spawns an auto and puts the player in it
t.hail();
ok(state.spawned.length === 1 && state.spawned[0].kind === 'auto', 'auto spawned at the rank');
ok(state.entered === 1 && g.ride === state.spawned[0], 'player entered the auto');
ok(t.state === 'hailed', 'state hailed');

// 3. hailed → toDrop after 4 s
await sleep(4200);
t.update();
ok(t.state === 'toDrop', 'fare begins after the passenger boards');
ok(t.drop !== null, 'drop assigned');
ok(state.waypoint && Math.abs(state.waypoint.x - t.drop.x) < 0.1, 'waypoint set to the drop');
ok(state.timers.some((s) => typeof s === 'number' && s > 30), 'countdown timer started');
ok(state.objectives.some((o) => String(o).includes('Drop the passenger')), 'objective set');
// drop must be a real distance away (not the stand itself)
const dd = Math.hypot(t.drop.x - 26, t.drop.z - 236);
ok(dd > 120, 'drop is a real trip (' + Math.round(dd) + ' m)');

// 4. meter accrues with driven distance (small steps — the meter ignores teleports)
for (let i = 0; i < 10; i++) { g.playerPos = { x: 46 + i * 2, y: 0, z: 236 }; t.update(); }
ok(t.hauled > 15, 'meter accrued hauled metres (' + Math.round(t.hauled) + ')');

// 5. abandoning the auto for >12 s fails the fare
g.ride = null;
for (let i = 0; i < 14; i++) { t.update(); await sleep(1000); }
ok(t.state === 'idle' && t.streak === 0, 'abandonment fails the fare');
ok(state.toasts.some((m) => /utar|walking|condition/.test(m)), 'fail line shown');
ok(state.timers[state.timers.length - 1] === null, 'timer cleared on fail');

// 6. cooldown blocks instant re-hail
t.update();
ok(t.promptKind === null, 'no prompt during cooldown');

// 7. a successful fare: force past cooldown, hail, ride to the drop
await sleep(8300);
g.playerPos = { x: 26, y: 0, z: 236 };
t.update();
ok(t.promptKind === 'hail', 'hail prompt again after cooldown');
t.hail();
ok(state.spawned.length === 2, 'second auto spawned');
await sleep(4200);
t.update();
ok(t.state === 'toDrop' && t.drop, 'second fare underway');
// drive to the drop in steps (meter samples)
const steps = 12;
for (let i = 1; i <= steps; i++) {
  g.playerPos = {
    x: 26 + (t.drop.x - 26) * i / steps,
    z: 236 + (t.drop.z - 236) * i / steps,
  };
  t.update();
  await sleep(30);
}
ok(Math.hypot(g.playerPos.x - t.drop.x, g.playerPos.z - t.drop.z) < 8, 'arrived at the drop');
g.ride.speed = 0;
t.update();
ok(t.promptKind === 'drop', 'drop prompt at the destination');
const moneyBefore = state.money.length;
t.dropOff();
ok(t.state === 'idle', 'fare completed');
ok(state.money.length === moneyBefore + 1, 'payment made');
const pay = state.money[state.money.length - 1];
ok(pay >= 25 + Math.round(t.hauled * 0.5) - 1, 'pay covers meter (' + pay + ')');
ok(t.streak === 1, 'streak started');
ok(t.stats.runs === 1 && t.stats.earned === pay, 'stats recorded');
g.ride = null; // the driver steps out after the drop (hailing requires on-foot)

// 8. timeout fails a fare
await sleep(8300);
g.playerPos = { x: 26, y: 0, z: 236 };
t.update();
t.hail();
await sleep(4200);
t.update();
ok(t.state === 'toDrop', 'third fare underway');
t.deadline = performance.now() - 1000; // force timeout
t.update();
ok(t.state === 'idle' && t.streak === 0, 'timeout fails the fare and resets streak');

// 9. vehicle wasted fails the fare
await sleep(8300);
g.playerPos = { x: 26, y: 0, z: 236 };
g.ride = null; // step out of the timeout-fail auto first
t.update();
t.hail();
g.ride = state.spawned[state.spawned.length - 1]; // hail() needs on-foot; restore the ride
await sleep(4200);
t.update();
ok(t.state === 'toDrop', 'fourth fare underway');
g.health = 0;
t.update();
ok(t.state === 'idle', 'wasted vehicle cancels the fare');
g.health = 100;

// 10. dispose clears the prompt
t.dispose();
ok(state.prompts[state.prompts.length - 1]?.key === 'autoFare', 'dispose clears the prompt');

console.log(`\n${pass} pass, ${fail} fail`);
process.exit(fail ? 1 : 0);
