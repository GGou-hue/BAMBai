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
// Extended for multi-water-body support:
//  - SEA: open ocean (Arabian Sea) - offshore cruising lane
//  - CREEKS: Thane, Vashi, Mahim - tidal with current
//  - LAKES: Powai, Vihar, Tulsi - static water with local traffic
//
// The manager is deliberately dumb: no path graph, no traffic light logic —
// the sea has one lane each way and trawlers are slow.

const CRUISE_N = 4;
const MOORED_N = 4;
const LANE_OFF = 55;      // metres offshore for the cruising lane
const MOOR_OFF = 12;      // metres offshore for moored boats
const WRAP_MARGIN = 120;  // flip direction this far before the poly end
const STREAM_DIST = 700;  // re-spot boats farther than this from the player
const CREEK_CRUISE_N = 2; // boats per creek
const CREEK_MOORED_N = 2; // moored per creek
const LAKE_MOORED_N = 3;  // boats per lake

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

    // Get all water bodies
    const $ = game.phys || {};
    this.sea = $.SEA;
    this.creeks = $.CREEKS || [];
    this.lakes = $.LAKES || [];
    this.waterBodies = $.WATER_BODIES || { sea: this.sea, creeks: this.creeks, lakes: this.lakes };

    if (!this.sea || !Array.isArray(this.sea?.poly) || this.sea.poly.length < 3) {
      console.warn('[SeaTrafficManager] No valid sea poly found');
      return;
    }

    this.spawnAll();
    // NOTE: main.js's master gameplay tick loop calls update(dt) — do not
    // self-register here or boats would double-step.
  }

  /** Point-in-polygon test for any water body. */
  inWaterBody(x, z, body) {
    if (!body || !body.poly || body.poly.length < 3) return false;
    const poly = body.poly;
    // Bounding box quick reject
    if (x <= body.x0 || x >= body.x1 || z <= body.z0 || z >= body.z1) return false;

    let inside = false;
    for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
      const xi = poly[i][0], zi = poly[i][1], xj = poly[j][0], zj = poly[j][1];
      if ((zi > z) !== (zj > z) && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi) inside = !inside;
    }
    return inside;
  }

  /** Find which water body contains this point. */
  getWaterBodyAt(x, z) {
    // Check creeks first (more specific)
    for (const creek of this.creeks) {
      if (this.inWaterBody(x, z, creek)) return { type: 'creek', body: creek };
    }
    // Check lakes
    for (const lake of this.lakes) {
      if (this.inWaterBody(x, z, lake)) return { type: 'lake', body: lake };
    }
    // Check sea
    if (this.sea && this.inWaterBody(x, z, this.sea)) return { type: 'sea', body: this.sea };
    return null;
  }

  /** Exact point-in-sea-polygon test (ray cast). poly is [x,z] pairs.
   *  NOTE: phys.waterLevel alone is NOT a water test — on dry land it
   *  returns the ground height (positive), which false-positived and
   *  beached the first fleet. */
  inSea(x, z) {
    const s = this.sea;
    if (!s || x <= s.x0 || x >= s.x1 || z <= s.z0 || z >= s.z1) return false;
    return this.inWaterBody(x, z, s);
  }

  /** Find a seaward x at this z that is actually water (coast is jagged). */
  waterX(z, off, body = null) {
    const wb = body || this.sea;
    if (!wb) return null;

    if (wb.type === 'creek' || wb.type === 'lake') {
      // For creeks/lakes, find x near the center of the poly at this z
      const poly = wb.poly;
      const pts = poly.filter(([x, z]) => Math.abs(z - this.lastZ) < 10);
      if (pts.length >= 2) {
        const xs = pts.map(([x]) => x);
        return Math.min(...xs) + (Math.max(...xs) - Math.min(...xs)) * 0.5;
      }
      // Fallback: use bounding box center
      return (wb.x0 + wb.x1) * 0.5;
    }

    // Sea: search from shore outward
    const s = this.sea;
    for (let k = 0; k < 6; k++) {
      const x = s.x1 - off - k * 18;
      if (x < s.x0 + 30) break;
      if (this.inSea(x, z)) return x;
    }
    return null;
  }

  /** Spawn a boat in a specific water body. */
  spawnBoatInBody(mode, body, z, dir, guard = true) {
    const g = this.g;
    const x = this.waterX(z, mode === 'cruise' ? LANE_OFF : MOOR_OFF, body);
    if (x == null) return null;

    // streaming guard
    if (guard) {
      const px = g.playerPos?.x, pz2 = g.playerPos?.z;
      if (Number.isFinite(px) && Number.isFinite(pz2)) {
        const dx = x - px, dz = z - pz2;
        if (dx * dx + dz * dz > STREAM_DIST * STREAM_DIST) return null;
      }
    }

    const heading = mode === 'cruise' ? (dir > 0 ? 0 : Math.PI) : Math.PI * (0.6 + Math.random() * 0.8);
    if (mode === 'cruise') this.nCruise = (this.nCruise || 0) + 1;
    const fast = mode === 'cruise' && (this.nCruise % 2 === 0);
    const kind = fast ? 'speedboat' : 'boat';

    const y = (body?.waterY || 0) + 0.25;
    let v = null;
    try {
      v = g.spawnVehicle(kind, { x, y, z }, heading, 9100 + this.boats.length);
    } catch { return null; }
    if (!v) return null;

    try { v.controls.throttle = 0; v.controls.steer = 0; v.controls.brake = 0; } catch { /* parked */ }
    const rec = { v, mode, dir: dir || 1, phase: Math.random() * 6.28, z0: z, fast, waterBody: body };
    this.boats.push(rec);
    return rec;
  }

  spawnBoat(mode, z, dir, guard = true) {
    // Legacy sea-only spawn (backward compatible)
    return this.spawnBoatInBody(mode, this.sea, z, dir, guard);
  }

  spawnAll() {
    const g = this.g;

    // SEA: original spawning
    if (this.sea) {
      const pz = clamp(g.playerPos?.z ?? 0, this.sea.z0 + 200, this.sea.z1 - 200);
      for (let i = 0; i < MOORED_N; i++) this.spawnBoat('moored', pz + (i - (MOORED_N - 1) / 2) * 90, 1, false);
      for (let i = 0; i < CRUISE_N; i++) {
        const dir = i % 2 ? 1 : -1;
        const z = clamp(pz + dir * (120 + i * 260), this.sea.z0 + WRAP_MARGIN, this.sea.z1 - WRAP_MARGIN);
        this.spawnBoat('cruise', z, dir, false);
      }
    }

    // CREEKS: spawn in each creek
    for (const creek of this.creeks) {
      const zRange = creek.z1 - creek.z0;
      if (zRange < 200) continue;

      const cz = clamp(g.playerPos?.z ?? creek.z0, creek.z0 + 100, creek.z1 - 100);

      // Moored boats
      for (let i = 0; i < CREEK_MOORED_N; i++) {
        this.spawnBoatInBody('moored', creek, cz + (i - (CREEK_MOORED_N - 1) / 2) * 150, 1, false);
      }

      // Cruising boats (bidirectional in creek)
      for (let i = 0; i < CREEK_CRUISE_N; i++) {
        const dir = i % 2 ? 1 : -1;
        const z = clamp(cz + dir * (200 + i * 300), creek.z0 + WRAP_MARGIN, creek.z1 - WRAP_MARGIN);
        this.spawnBoatInBody('cruise', creek, z, dir, false);
      }
    }

    // LAKES: moored only (no cruise lanes)
    for (const lake of this.lakes) {
      if (lake.isStatic) {
        for (let i = 0; i < LAKE_MOORED_N; i++) {
          const z = lake.z0 + (i - (LAKE_MOORED_N - 1) / 2) * 200;
          this.spawnBoatInBody('moored', lake, z, 1, false);
        }
      }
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

  /** Respawn one boat near the player's latitude (relocation / recovery). */
  respot(rec) {
    if (!rec.waterBody) return;

    const g = this.g;
    const body = rec.waterBody;

    let z;
    if (body.type === 'sea') {
      const s = this.sea;
      const pz = clamp(g.playerPos?.z ?? 0, s.z0 + 200, s.z1 - 200);
      z = clamp(g.playerPos?.z ?? 0 + (Math.random() - 0.5) * 500, s.z0 + WRAP_MARGIN, s.z1 - WRAP_MARGIN);
    } else if (body.type === 'creek') {
      const pz = clamp(g.playerPos?.z ?? body.z0, body.z0 + 100, body.z1 - 100);
      z = clamp(g.playerPos?.z ?? body.z0 + (Math.random() - 0.5) * 300, body.z0 + WRAP_MARGIN, body.z1 - WRAP_MARGIN);
    } else if (body.type === 'lake') {
      z = (body.z0 + body.z1) * 0.5;
    }

    this.retire(rec);
    this.spawnBoatInBody(rec.mode, body, z, rec.dir, false);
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
    if (!this.sea && this.creeks.length === 0 && this.lakes.length === 0) return;
    this.t += dt;
    if (this.t < 0.25) return; // controls refresh at 4 Hz is plenty for trawlers
    const step = this.t;
    this.t = 0;

    const g = this.g;
    const px = g.playerPos?.x ?? 0, pz = g.playerPos?.z ?? 0;

    for (const rec of this.boats) {
      if (!this.alive(rec)) { this.respot(rec); continue; }

      const v = rec.v;
      const body = rec.waterBody;

      const dxp = v.position.x - px, dzp = v.position.z - pz;
      if (dxp * dxp + dzp * dzp > STREAM_DIST * STREAM_DIST) {
        // Far hull. Relocate it to the player's latitude only once the player
        // is actually near the sea front; an inland player leaves the fleet
        // where it is (off-screen and cheap).
        if (body.type === 'sea') {
          const s = this.sea;
          if (Math.abs(px - (s.x1 - LANE_OFF)) < STREAM_DIST) { this.respot(rec); continue; }
        } else if (body.type === 'creek') {
          if (Math.abs(pz - body.z0) < STREAM_DIST || Math.abs(pz - body.z1) < STREAM_DIST) {
            this.respot(rec); continue;
          }
        } else if (body.type === 'lake') {
          const cx = (body.x0 + body.x1) * 0.5;
          const cz = (body.z0 + body.z1) * 0.5;
          if (Math.hypot(px - cx, pz - cz) < STREAM_DIST) { this.respot(rec); continue; }
        }
      }

      if (rec.mode === 'moored') {
        try { v.controls.throttle = 0; v.controls.steer = 0; } catch { /* parked */ }
        continue;
      }

      // Cruise AI based on water body type
      if (body.type === 'sea') {
        this.updateSeaCruise(rec, step);
      } else if (body.type === 'creek') {
        this.updateCreekCruise(rec, step);
      } else if (body.type === 'lake') {
        this.updateLakeCruise(rec, step);
      }
    }
  }

  updateSeaCruise(rec, step) {
    const v = rec.v, s = this.sea;
    if (v.position.z > s.z1 - WRAP_MARGIN) rec.dir = -1;
    else if (v.position.z < s.z0 + WRAP_MARGIN) rec.dir = 1;
    rec.phase += step * (rec.fast ? 0.55 : 0.35);
    const laneX = this.waterX(v.position.z, LANE_OFF) ?? (s.x1 - LANE_OFF);
    const tx = laneX + Math.sin(rec.phase) * (rec.fast ? 20 : 14);
    const tz = v.position.z + rec.dir * 45;
    const desired = Math.atan2(tx - v.position.x, tz - v.position.z);
    const err = wrapAngle((v.heading ?? 0) - desired);
    try {
      v.controls.throttle = rec.fast ? 0.85 : 0.62;
      v.controls.steer = clamp(err * (rec.fast ? 1.7 : 1.4), -0.55, 0.55);
    } catch { /* hull may be wrecked */ }
  }

  updateCreekCruise(rec, step) {
    const v = rec.v, creek = rec.waterBody;

    // Apply tidal current
    const current = creek.currentVector || { x: 0, z: 0 };
    if (current.x !== 0 || current.z !== 0) {
      v.velocity.x += current.x * step * 0.5;
      v.velocity.z += current.z * step * 0.5;
    }

    // Flip at creek ends
    if (v.position.z > creek.z1 - WRAP_MARGIN) rec.dir = -1;
    else if (v.position.z < creek.z0 + WRAP_MARGIN) rec.dir = 1;

    rec.phase += step * (rec.fast ? 0.55 : 0.35);

    // Navigate along creek centerline (use poly centerline approximation)
    const cx = (creek.x0 + creek.x1) * 0.5;
    const tx = cx + Math.sin(rec.phase) * (rec.fast ? 15 : 10);
    const tz = v.position.z + rec.dir * 30;
    const desired = Math.atan2(tx - v.position.x, tz - v.position.z);
    const err = wrapAngle((v.heading ?? 0) - desired);

    try {
      v.controls.throttle = rec.fast ? 0.7 : 0.5;
      v.controls.steer = clamp(err * (rec.fast ? 1.5 : 1.2), -0.5, 0.5);
    } catch { /* hull may be wrecked */ }
  }

  updateLakeCruise(rec, step) {
    const v = rec.v, lake = rec.waterBody;

    // Lakes: leisurely circular patrol
    rec.phase += step * (rec.fast ? 0.3 : 0.15);
    const cx = (lake.x0 + lake.x1) * 0.5;
    const cz = (lake.z0 + lake.z1) * 0.5;
    const radius = Math.min(lake.x1 - lake.x0, lake.z1 - lake.z0) * 0.35;

    const tx = cx + Math.cos(rec.phase) * radius;
    const tz = cz + Math.sin(rec.phase) * radius;
    const desired = Math.atan2(tx - v.position.x, tz - v.position.z);
    const err = wrapAngle((v.heading ?? 0) - desired);

    try {
      v.controls.throttle = rec.fast ? 0.4 : 0.25;
      v.controls.steer = clamp(err * 1.0, -0.4, 0.4);
    } catch { /* hull may be wrecked */ }
  }
}