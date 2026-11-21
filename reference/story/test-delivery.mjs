// Unit test DeliveryJobs with a mocked game — verifies the state machine end to end.
import { DeliveryJobs } from '../../src/delivery-jobs.js';

const calls = { toasts: [], objectives: [], money: [], timers: [], waypoints: [], ratings: [] };
const mkShop = (id, name, x, z) => ({ id, name, x, z });

const g = {
  money: 500,
  health: 100,
  playerPos: { x: 0, y: 1, z: 0 },
  hud: {
    waypoint: undefined,
    setWaypoint: (w) => calls.waypoints.push(['set', w]),
    clearWaypoint: () => calls.waypoints.push(['clear']),
    setObjective: (t) => calls.objectives.push(t),
    toast: (m) => calls.toasts.push(m),
    timer: (s) => calls.timers.push(s),
    rating: (r) => calls.ratings.push(r)
  },
  addMoney: (n) => { g.money += n; calls.money.push(n); }
};

global.window = { __act: { shops: [mkShop('a', 'Merwani Irani Cafe', 150, 144), mkShop('b', 'Moti Haar Tapri', 58, 199), mkShop('c', 'Misal Corner', -1, 82)], actions: () => [] } };
global.localStorage = { _m: {}, getItem(k) { return this._m[k] ?? null; }, setItem(k, v) { this._m[k] = v; } };

const dj = new DeliveryJobs(g);
let pass = 0, fail = 0;
const ok = (cond, name) => { if (cond) { pass++; console.log('  PASS', name); } else { fail++; console.log('  FAIL', name); } };

// 1. board action registered
const acts = window.__act.actions(g.playerPos);
ok(acts.some((a) => /delivery board/.test(a.hint)), 'board action appears in actions()');

// 2. start a run
dj.startRun();
ok(dj.state === 'toPickup', 'state toPickup');
ok(dj.pick && dj.drop && dj.pick.id !== dj.drop.id, 'distinct pickup/drop');
ok(calls.waypoints.some((w) => w[0] === 'set' && w[1].x === dj.pick.x), 'waypoint set to pickup');
ok(calls.objectives.some((o) => o.includes(dj.pick.name)), 'objective names the pickup');

// 3. walking to the pickup collects
g.playerPos = { x: dj.pick.x, y: 1, z: dj.pick.z };
dj.update();
ok(dj.state === 'toDrop', 'state toDrop after arrival');
ok(calls.timers.length === 1 && typeof calls.timers[0] === 'number' && calls.timers[0] > 60, 'countdown timer started');

// 4. arriving at drop pays
const m0 = g.money;
g.playerPos = { x: dj.drop.x, y: 1, z: dj.drop.z };
dj.update();
ok(dj.state === 'idle', 'back to idle');
ok(calls.money.length === 1 && calls.money[0] > 35, 'paid > base');
ok(g.money === m0 + calls.money[0], 'money credited exactly');
ok(dj.streak === 1 && dj.stats.runs === 1, 'streak + stats incremented');
ok(calls.timers.includes(null), 'timer cleared');

// 5. second run + timeout fail path
dj.startRun();
g.playerPos = { x: dj.pick.x, y: 1, z: dj.pick.z };
dj.update();
const m1 = g.money;
dj.deadline = performance.now() - 1; // expired
dj.update();
ok(dj.state === 'idle', 'fail returns to idle');
ok(g.money === m1, 'no pay on fail');
ok(dj.streak === 0 && dj.stats.streak === 0, 'streak reset');
ok(dj.stats.runs === 1, 'run count not incremented on fail');

// 6. persistence
const saved = JSON.parse(global.localStorage.getItem('bambai.delivery.v1'));
ok(saved.runs === 1 && saved.best === 1, 'stats persisted to localStorage');

// 7. cancel-on-death
dj.startRun();
g.health = 0;
dj.update();
ok(dj.state === 'idle', 'run cancelled on wasted');
g.health = 100;

// 8. no duplicate wrap
const dj2 = new DeliveryJobs(g);
const acts2 = window.__act.actions(g.playerPos);
const boardCount = acts2.filter((a) => /delivery board/.test(a.hint)).length;
ok(boardCount === 1, 'no duplicate board action after re-init');

console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
