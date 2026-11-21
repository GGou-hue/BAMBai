// Unit test for src/news-van.js with a mocked game (no browser).
// Run: node reference/story/test-newsvan.mjs
import { NewsVan } from '../../src/news-van.js';

let pass = 0, fail = 0;
const ok = (cond, name) => { if (cond) { pass++; } else { fail++; console.log('FAIL:', name); } };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// --- mock game ---------------------------------------------------------------
const state = {
  money: [], toasts: [], prompts: [], objectives: [], timers: [], ratings: [],
  waypoint: null, clearedWp: 0, spawned: [], entered: 0, sfx: [],
};
const g = {
  player: {},
  playerPos: { x: 22, y: 0, z: 258 }, // at the press bay
  ride: null,
  health: 100,
  phys: { groundY: () => 0 },
  acts: { photo: { pos: { x: 0, y: 0, z: 0 }, yaw: 0 } },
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
globalThis.window = globalThis;
globalThis.__lastPhoto = null;

const t = new NewsVan(g);
ok(t !== null, 'constructs');
ok(t.stats.runs === 0, 'fresh stats');

// 1. idle at the bay → take prompt
t.update();
ok(t.promptKind === 'take', 'take prompt at the bay');
ok(state.prompts.some((p) => p.text.includes('news van')), 'prompt text shown');

// 2. away from the bay → no prompt
g.playerPos = { x: 200, y: 0, z: 400 };
t.update();
ok(t.promptKind === null, 'no prompt away from the bay');
g.playerPos = { x: 22, y: 0, z: 258 };
t.update();

// 3. take spawns the van and assigns a story
t.take();
ok(state.spawned.length === 1 && state.spawned[0].kind === 'minitruck', 'van spawned');
ok(state.entered === 1 && g.ride === state.spawned[0], 'player signed out the van');
ok(t.state === 'driving', 'state driving');
ok(t.story && Number.isFinite(t.story.x), 'story assigned');
ok(state.waypoint && Math.abs(state.waypoint.x - t.story.x) < 0.1, 'waypoint set to the story');
ok(state.timers.some((s) => typeof s === 'number' && s > 30), 'slot timer started');
ok(state.objectives.some((o) => String(o).includes('File')), 'objective set');
const story = t.story;

// 4. a saved photo far from the story is rejected
g.playerPos = { x: story.x - 60, y: 0, z: story.z };
g.acts.photo.pos = { x: story.x - 500, y: 1, z: story.z }; // vantage far away
globalThis.__lastPhoto = 'data:image/png;base64,AAAA';
t.update();
ok(t.state === 'driving', 'far photo rejected, job still running');
ok(state.toasts.some((m) => /rejects the frame/.test(m)), 'rejection toast shown');

// 5. a good frame files the story: near the subject, facing it
g.acts.photo.pos = { x: story.x - 40, y: 1, z: story.z };
g.acts.photo.yaw = -Math.PI / 2; // forward=(-sin yaw,-cos yaw): -PI/2 faces +x, toward the subject
globalThis.__lastPhoto = 'data:image/png;base64,BBBB';
const moneyBefore = state.money.length;
t.update();
ok(t.state === 'idle', 'photo filed, job completed');
ok(state.money.length === moneyBefore + 1, 'payment made');
const pay = state.money[state.money.length - 1];
ok(pay >= 80, 'pay covers the kill fee (' + pay + ')');
ok(t.streak === 1, 'streak started');
ok(t.stats.runs === 1 && t.stats.earned === pay, 'stats recorded');
g.ride = null; // reporter steps out (signing out again requires on-foot)

// 6. aim check: vantage near but facing away is rejected
await sleep(8300);
g.playerPos = { x: 22, y: 0, z: 258 };
t.update();
ok(t.promptKind === 'take', 'prompt again after cooldown');
t.take();
ok(state.spawned.length === 2, 'second van spawned');
const story2 = t.story;
g.playerPos = { x: story2.x - 40, y: 0, z: story2.z };
g.acts.photo.pos = { x: story2.x - 40, y: 1, z: story2.z };
g.acts.photo.yaw = Math.PI / 2; // facing -x → away from the subject
globalThis.__lastPhoto = 'data:image/png;base64,CCCC';
t.update();
ok(t.state === 'driving', 'photo facing away rejected');
// now face it
g.acts.photo.yaw = -Math.PI / 2;
globalThis.__lastPhoto = 'data:image/png;base64,DDDD';
t.update();
ok(t.state === 'idle', 'second story filed');
g.ride = null;

// 7. abandonment fails the slot
await sleep(8300);
g.playerPos = { x: 22, y: 0, z: 258 };
t.update();
t.take();
g.ride = null; // step away from the van
for (let i = 0; i < 13; i++) { t.update(); await sleep(1000); }
ok(t.state === 'idle' && t.streak === 0, 'abandonment fails the slot');
ok(state.toasts.some((m) => /closed|gone|walked/.test(m)), 'fail line shown');
ok(state.timers[state.timers.length - 1] === null, 'timer cleared on fail');
ok(t.stats.streak === 0, 'streak reset persisted');

// 8. timeout fails the slot
await sleep(8300);
g.playerPos = { x: 22, y: 0, z: 258 };
t.update();
t.take();
t.deadline = performance.now() + 1000;
await sleep(1400);
t.update();
ok(t.state === 'idle' && t.streak === 0, 'timeout stands the slot down');

// 9. dispose clears prompt
t.dispose();
ok(state.prompts[state.prompts.length - 1].key === 'newsVan', 'prompt cleared on dispose');

console.log(`\nnews-van unit test: ${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
