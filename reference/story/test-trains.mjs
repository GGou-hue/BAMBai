// Unit test for src/trains-lite.js with a mocked game (no browser).
// Run: node reference/story/test-trains.mjs
import { TrainsLite } from '../../src/trains-lite.js';

let pass = 0, fail = 0;
const ok = (cond, name) => { if (cond) { pass++; } else { fail++; console.log('FAIL:', name); } };

// --- mock three-ish objects -------------------------------------------------
class MockBoxGeo {
  constructor(w, h, d) { this.parameters = { width: w, height: h, depth: d }; }
}
class MockColor { constructor() { this._h = 0; } setHex(h) { this._h = h; } }
class MockMat {
  constructor() { this.color = new MockColor(); this.emissive = new MockColor(); }
  clone() { const m = new MockMat(); m.color._h = this.color._h; return m; }
}
class MockMesh {
  constructor(geo, mat) { this.geometry = geo; this.material = mat; this.isMesh = true; this.position = { set() { } }; this.rotation = {}; this.children = []; }
  add(c) { this.children.push(c); }
}
class MockScene {
  constructor() { this.children = []; }
  add(m) { this.children.push(m); }
  remove(m) { const i = this.children.indexOf(m); if (i >= 0) this.children.splice(i, 1); }
  traverse(fn) { const walk = (o) => { fn(o); for (const c of o.children ?? []) walk(c); }; for (const c of [...this.children]) walk(c); }
}
const srcMesh = new MockMesh(new MockBoxGeo(4, 4, 4), new MockMat());

// --- mock game ---------------------------------------------------------------
const teleports = [];
const toasts = [];
const prompts = [];
const mockScene = new MockScene();
mockScene.add(srcMesh);
const g = {
  r: { scene: mockScene },
  player: {
    teleport(p) { teleports.push({ ...p }); },
  },
  playerPos: { x: 794, z: -1250 },
  phys: { groundY: () => 0 },
  hud: {
    toast: (m) => toasts.push(m),
    prompt: (mode, text, key) => prompts.push({ mode, text, key }),
  },
};

const t = new TrainsLite(g);
ok(t !== null, 'constructs');

// first update builds the viaduct + train
t.update(0.016);
ok(t.built === true, 'builds on first update');
ok(mockScene.children.length > 100, 'viaduct meshes added (' + mockScene.children.length + ')');
ok(t.cars.length === 4, '4 cars');
ok(t.path.length > 10, 'path has waypoints (' + t.path.length + ')');

// path math: total length sanity (2 lanes x ~5200m + loops)
ok(t.total > 10200 && t.total < 11000, 'total length ~10.6km, got ' + Math.round(t.total));
// posAt endpoints
const p0 = t.posAt(0);
ok(Math.abs(p0.x - 789) < 1 && Math.abs(p0.z - (-900)) < 1, 'posAt(0) is the north terminus');
// posAt is continuous: no jump > segment length between close s values
let maxJump = 0;
for (let s = 0; s < 2000; s += 7) {
  const a = t.posAt(s), b = t.posAt(s + 7);
  maxJump = Math.max(maxJump, Math.hypot(b.x - a.x, b.z - a.z));
}
ok(maxJump < 14, 'path continuous (max jump ' + maxJump.toFixed(1) + 'm per 7m of arc)');
// station arcs land on the southbound lane
for (const a of t.stopArcs) {
  const p = t.posAt(a);
  ok(Math.abs(p.x - 789) < 0.5, 'stop arc on southbound lane (x=' + p.x.toFixed(2) + ')');
}

// motion: from v=0 it accelerates
const s0 = t.s;
t.dwell = 0; t.v = 0;
// make sure no stop is within 25m of s0 for a clean accel test
t.update(1);
ok(t.v > 0, 'accelerates when clear (v=' + t.v.toFixed(2) + ')');
ok(t.s > s0, 'advances along arc');

// braking: teleport the train near a stop
const st = t.stopArcs[0];
t.s = st - 10; t.v = 13; t.dwell = 0;
t.update(0.1);
ok(t.v < 13, 'brakes near stop (v=' + t.v.toFixed(2) + ')');
// crawl into it
t.s = st - 0.5; t.v = 0.6;
t.update(0.1);
ok(t.dwell > 0 && t.v === 0, 'dwell starts at the stop (dwell=' + t.dwell.toFixed(1) + ')');
ok(toasts.some((m) => m.includes('doors open')), 'doors-open toast');

// boarding prompt while dwelling near the platform
prompts.length = 0;
g.playerPos = { x: 794, z: -1250 };
t.update(0.1);
ok(t.promptKind === 'board', 'board prompt while dwelling nearby');
ok(prompts.some((p) => p.text.includes('Board')), 'prompt text shown');

// board -> riding pins player to a seat
teleports.length = 0;
t.board();
ok(t.riding === true, 'riding flag');
t.update(0.1);
ok(teleports.length >= 1, 'player pinned each frame');
const tp = teleports[teleports.length - 1];
ok(Math.abs(tp.y - (7 + 0.75)) < 0.01, 'seat y on the coach floor (y=' + tp.y + ')');
ok(prompts.some((p) => p.text.includes('Hop off')), 'exit prompt while riding');

// exit drops the player to the ground beside the track
teleports.length = 0;
t.exit();
ok(t.riding === false, 'not riding after exit');
ok(teleports.length === 1, 'exit teleports once');
ok(Math.abs(teleports[0].x - 795) < 1.5, 'exit lands beside the track (x=' + teleports[0].x + ')');

// prompt clears when the train leaves and the player stays
prompts.length = 0;
t.dwell = 0;
g.playerPos = { x: 100, z: 100 }; // far away
t.update(0.5);
t.update(0.5);
ok(t.promptKind === null, 'prompt cleared away from train');

// dispose removes meshes
const before = mockScene.children.length;
t.dispose();
ok(mockScene.children.length < before, 'dispose removes meshes');

console.log(`\n${pass} pass, ${fail} fail`);
process.exit(fail ? 1 : 0);
