// Sea traffic: the west sea front gets living boats.
//
// Two kinds of hulls, all real vehicles so the player can ram them, board
// them, or ignore them:
//  - MOORED: Koli trawlers parked at the shoreline, throttle 0, bobbing on
//    the buoyancy spring. Placed only where inSea confirms water.
//  - CRUISE: a mixed lane — half slow Koli trawlers, half speedboats that
//    run the same offshore lane noticeably faster and weave harder — sailing
//    toward a moving waypoint, flipping direction at the sea poly ends. They
//    stream: boats far from the player or despawned are re-spawned near the
//    player's latitude so the coast never looks empty when you visit it.
//
// The manager is deliberately dumb: no path graph, no traffic light logic —
// the sea has one lane each way and trawlers are slow.

const CRUISE_N = 4;
const MOORED_N = 4;
const LANE_OFF = 55;      // metres offshore for the cruising lane
const MOOR_OFF = 12;      // metres offshore for moored boats
const WRAP_MARGIN = 120;  // flip direction this far before the poly end
const STREAM_DIST = 700;  // re-spot boats farther than this from the player

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const wrapAngle = (a) => {
  while (a > Math.PI) a -= 2 * Math.PI;
  while (a < -Math.PI) a += 2 * Math.PI;
  return a;
};

export class SeaTrafficManager {
  constructor(game) {
    this.g = game;
    this.boats = [];
    this.t = 0;
    this.dead = [];
    const sea = game.phys?.sea;
    if (!sea || !Array.isArray(sea.poly) || sea.poly.length < 3) return;
    this.sea = sea;
    this.spawnAll();
    // NOTE: main.js's master gameplay tick loop calls update(dt) — do not
    // self-register here or boats would double-step.
  }

  /** Exact point-in-sea-polygon test (ray cast). poly is [x,z] pairs.
   *  NOTE: phys.waterLevel alone is NOT a water test — on dry land it
   *  returns the ground height (positive), which false-positived and
   *  beached the first fleet. */
  inSea(x, z) {
    const s = this.sea;
    if (x <= s.x0 || x >= s.x1 || z <= s.z0 || z >= s.z1) return false;
    const poly = s.poly;
    let inside = false;
    for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
      const xi = poly[i][0], zi = poly[i][1], xj = poly[j][0], zj = poly[j][1];
      if ((zi > z) !== (zj > z) && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi) inside = !inside;
    }
    return inside;
  }

  /** Find a seaward x at this z that is actually water (coast is jagged). */
  waterX(z, off) {
    const s = this.sea;
    for (let k = 0; k < 6; k++) {
      const x = s.x1 - off - k * 18;
      if (x < s.x0 + 30) break;
      if (this.inSea(x, z)) return x;
    }
    return null;
  }

  spawnBoat(mode, z, dir, guard = true) {
    const g = this.g;
    const x = this.waterX(z, mode === 'cruise' ? LANE_OFF : MOOR_OFF);
    if (x == null) return null;
    // streaming guard: never spawn a REPLACEMENT farther from the player than
    // the stream radius — an inland player would otherwise cause endless
    // spawn/despawn churn. Initial fleet placement (spawnAll) skips this.
    if (guard) {
      const px = g.playerPos?.x, pz2 = g.playerPos?.z;
      if (Number.isFinite(px) && Number.isFinite(pz2)) {
        const dx = x - px, dz = z - pz2;
        if (dx * dx + dz * dz > STREAM_DIST * STREAM_DIST) return null;
      }
    }
    const heading = mode === 'cruise' ? (dir > 0 ? 0 : Math.PI) : Math.PI * (0.6 + Math.random() * 0.8);
    // mixed cruise lane: every other cruiser is a speedboat (fast hull)
    if (mode === 'cruise') this.nCruise = (this.nCruise || 0) + 1;
    const fast = mode === 'cruise' && (this.nCruise % 2 === 0);
    const kind = fast ? 'speedboat' : 'boat';
    let v = null;
    try {
      v = g.spawnVehicle(kind, { x, y: this.sea.y + 0.25, z }, heading, 9100 + this.boats.length);
    } catch { return null; }
    if (!v) return null;
    try { v.controls.throttle = 0; v.controls.steer = 0; v.controls.brake = 0; } catch { /* parked */ }
    const rec = { v, mode, dir: dir || 1, phase: Math.random() * 6.28, z0: z, fast };
    this.boats.push(rec);
    return rec;
  }

  spawnAll() {
    const g = this.g, s = this.sea;
    const pz = clamp(g.playerPos?.z ?? 0, s.z0 + 200, s.z1 - 200);
    for (let i = 0; i < MOORED_N; i++) this.spawnBoat('moored', pz + (i - (MOORED_N - 1) / 2) * 90, 1, false);
    for (let i = 0; i < CRUISE_N; i++) {
      const dir = i % 2 ? 1 : -1;
      const z = clamp(pz + dir * (120 + i * 260), s.z0 + WRAP_MARGIN, s.z1 - WRAP_MARGIN);
      this.spawnBoat('cruise', z, dir, false);
    }
  }

  /** Retire a boat: remove the old hull so it cannot leak/orphan. */
  retire(rec) {
    try {
      const g = this.g;
      if (g.ride !== rec.v) g.removeVehicle(rec.v);
    } catch { /* already gone */ }
    const idx = this.boats.indexOf(rec);
    if (idx >= 0) this.boats.splice(idx, 1);
  }

  /** Respawn one boat near the player's latitude (relocation / recovery).
   *  Never guarded: the caller decides when relocation is appropriate — the
   *  old guard=true here silently DELETED boats (spawn refused → record
  *  gone) until the whole fleet had evaporated while the player was
   *  inland. */
  respot(rec) {
    const g = this.g, s = this.sea;
    const pz = clamp(g.playerPos?.z ?? 0, s.z0 + 200, s.z1 - 200);
    const z = clamp(pz + (Math.random() - 0.5) * 500, s.z0 + WRAP_MARGIN, s.z1 - WRAP_MARGIN);
    this.retire(rec);
    this.spawnBoat(rec.mode, z, rec.dir, false);
  }

  alive(rec) {
    try {
      const g = this.g;
      if (g.vehicles && !g.vehicles.has(rec.v)) return false;
      const p = rec.v.position;
      // y < -40 = fell through the sea-floor hole into the void
      return Number.isFinite(p.x) && Number.isFinite(p.z) && p.y > -40;
    } catch { return false; }
  }

  update(dt) {
    if (!this.sea) return;
    this.t += dt;
    if (this.t < 0.25) return; // controls refresh at 4 Hz is plenty for trawlers
    const step = this.t;
    this.t = 0;
    const g = this.g, s = this.sea;
    const px = g.playerPos?.x ?? 0, pz = g.playerPos?.z ?? 0;
    for (const rec of this.boats) {
      if (!this.alive(rec)) { this.respot(rec); continue; }
      const v = rec.v;
      const dxp = v.position.x - px, dzp = v.position.z - pz;
      if (dxp * dxp + dzp * dzp > STREAM_DIST * STREAM_DIST) {
        // Far hull. Relocate it to the player's latitude only once the player
        // is actually near the sea front; an inland player leaves the fleet
        // where it is (off-screen and cheap). Either way the cruise AI below
        // keeps running — frozen boats looked dead on the horizon.
        if (Math.abs(px - (s.x1 - LANE_OFF)) < STREAM_DIST) { this.respot(rec); continue; }
      }
      if (rec.mode === 'moored') {
        try { v.controls.throttle = 0; v.controls.steer = 0; } catch { /* parked */ }
        continue;
      }
      // cruise: flip at the poly ends, weave gently, steer toward the lane
      if (v.position.z > s.z1 - WRAP_MARGIN) rec.dir = -1;
      else if (v.position.z < s.z0 + WRAP_MARGIN) rec.dir = 1;
      rec.phase += step * (rec.fast ? 0.55 : 0.35);
      const laneX = this.waterX(v.position.z, LANE_OFF) ?? (s.x1 - LANE_OFF);
      const tx = laneX + Math.sin(rec.phase) * (rec.fast ? 20 : 14);
      const tz = v.position.z + rec.dir * 45;
      const desired = Math.atan2(tx - v.position.x, tz - v.position.z);
      // NOTE: +steer turns the hull LEFT, i.e. heading DECREASES (measured
      // live: +0.55 steer took a boat from heading 0 to -2.39). So the error
      // is (heading - desired), not (desired - heading) — the old sign made
      // southbound boats deadlock on the ±π wrap and sail in circles.
      const err = wrapAngle((v.heading ?? 0) - desired);
      try {
        v.controls.throttle = rec.fast ? 0.85 : 0.62;
        v.controls.steer = clamp(err * (rec.fast ? 1.7 : 1.4), -0.55, 0.55);
      } catch { /* hull may be wrecked */ }
    }
  }
}
