// Trains-lite: the Parel Local — an elevated suburban rail line with a
// rideable train, VC's train.dat way (a waypoint list, nothing more).
//
// Route: a there-and-back loop on an elevated viaduct at y=7 along the
// Parel corridor (x≈789, verified solid for 6 km by ground survey), with
// three stations. The train is a kinematic mover — no rail physics, just
// arc-length following of the waypoint list, dwell at stations, and a
// maroon 4-car EMU built from plain boxes so it costs nothing.
//
// Ride model: board at a station (E near the platform or under the track),
// the player is pinned to a coach seat each frame, E hops off to the
// ground below. Deliberately dumb: no signals, no other trains.

const Y_DECK = 7;          // viaduct deck height
const LINE_X = [789, 829]; // southbound / northbound lanes
const Z_N = -900, Z_S = -6100;
const CRUISE = 13;         // m/s
const DWELL = 9;           // seconds at each station

const STATIONS = [
  { z: -1250, name: 'Dadar Terminus' },
  { z: -4780, name: 'Parel Rail Yard' },
  { z: -5850, name: 'Shivaji Park East' }
];

export class TrainsLite {
  constructor(game) {
    this.g = game;
    this.riding = false;
    this.promptKind = null;
    this.built = false;
    this.onKey = (e) => {
      if (e.code !== 'KeyE' || !this.promptKind) return;
      if (this.promptKind === 'board') { e.preventDefault(); e.stopPropagation(); this.board(); }
      else if (this.promptKind === 'exit') { e.preventDefault(); e.stopPropagation(); this.exit(); }
    };
    if (typeof addEventListener === 'function') addEventListener('keydown', this.onKey, true);
    // build on the first update (scene is ready by then)
  }

  /** Grab mesh/geometry constructors from an existing scene box (names are minified). */
  factory() {
    const scene = this.g.r.scene;
    let src = null;
    scene.traverse((o) => {
      if (src || !o.isMesh || !o.geometry) return;
      const p = o.geometry.parameters;
      if (p && p.width !== undefined && p.depth !== undefined && o.material && !Array.isArray(o.material) && typeof o.material.clone === 'function') src = o;
    });
    if (!src) return null;
    const BoxGeo = src.geometry.constructor;
    const MeshC = src.constructor;
    const baseMat = src.material;
    const mk = (w, h, d, color, x, y, z) => {
      const m = new MeshC(new BoxGeo(w, h, d), baseMat.clone());
      m.material.color.setHex(color);
      if (m.material.emissive) m.material.emissive.setHex(0x000000);
      m.position.set(x, y, z);
      m.matrixAutoUpdate = true;
      return m;
    };
    return { mk, scene };
  }

  build() {
    const f = this.factory();
    if (!f) return false;
    const { mk, scene } = f;
    this.group = { children: [] };
    const add = (m) => { scene.add(m); this.group.children.push(m); };

    // viaduct: deck + rails + pillars along both lanes
    const z0 = Math.min(Z_N, Z_S), z1 = Math.max(Z_N, Z_S);
    for (const lx of LINE_X) {
      for (let z = z0; z < z1; z += 48) {
        const len = Math.min(48, z1 - z);
        add(mk(5.6, 0.7, len, 0x6b6560, lx, Y_DECK, z + len / 2));           // deck
        add(mk(0.35, 0.9, len, 0x8a2f2f, lx - 2.3, Y_DECK + 0.8, z + len / 2)); // rail girder W
        add(mk(0.35, 0.9, len, 0x8a2f2f, lx + 2.3, Y_DECK + 0.8, z + len / 2)); // rail girder E
      }
      for (let z = z0 + 24; z < z1; z += 48) add(mk(1.8, Y_DECK, 1.8, 0x5a5550, lx, Y_DECK / 2, z)); // pillar
    }
    // end loops (connect the two lanes at north and south)
    for (const [ze, dirn] of [[z0 - 24, -1], [z1 + 24, 1]]) {
      add(mk(44, 0.7, 5.6, 0x6b6560, (LINE_X[0] + LINE_X[1]) / 2, Y_DECK, ze));
      for (const lx of LINE_X) add(mk(1.8, Y_DECK, 1.8, 0x5a5550, lx, Y_DECK / 2, ze));
    }

    // stations: platform + stairs + name board
    for (const st of STATIONS) {
      const px = LINE_X[0] + 5.2;
      add(mk(4.4, 0.5, 34, 0x9a948c, px, Y_DECK + 0.55, st.z));               // platform slab
      add(mk(0.4, 1.1, 34, 0x8a847c, px + 2.2, Y_DECK + 1.1, st.z));          // platform edge wall
      add(mk(3.2, 0.4, 5.6, 0x7a746c, px + 3.4, Y_DECK + 0.2, st.z + 20));    // stair landing
      for (let i = 0; i < 7; i++) add(mk(2.6, 0.28, 1.1, 0x6f6963, px + 3.4 + i * 1.1, Y_DECK - 0.3 - i * 0.95, st.z + 20 + i * 0.55)); // stair steps
      add(mk(0.25, 2.2, 6.5, 0x274a7a, px - 2.2, Y_DECK + 1.6, st.z));        // name board (blue)
      st.platform = { x: px, z: st.z };
    }

    // the train: maroon EMU, engine + 3 coaches (positioned along the path)
    this.cars = [];
    const carLen = 11, gap = 0.7;
    for (let i = 0; i < 4; i++) {
      const car = mk(i === 0 ? 3.1 : 3.0, 3.1, carLen, i === 0 ? 0x6e2b2b : 0x7d3a3a, 0, Y_DECK + 2.2, 0);
      // window strip (emissive at night is handled by material tweak on the fly)
      const win = mk(i === 0 ? 3.14 : 3.04, 0.9, carLen - 2.2, 0x1c2b3a, 0, 0.55, 0);
      car.add(win);
      this.winMats = this.winMats || [];
      this.winMats.push(win.material);
      scene.add(car);
      this.cars.push(car);
    }
    this.carLen = carLen; this.gap = gap;

    // waypoint path: southbound on lane 0, loop at south, northbound on lane 1, loop at north
    const pts = [];
    pts.push([LINE_X[0], Z_N]);
    for (let z = Z_N; z >= Z_S; z -= 200) pts.push([LINE_X[0], Math.max(z, Z_S)]);
    pts.push([LINE_X[0], Z_S]);
    pts.push([(LINE_X[0] + LINE_X[1]) / 2, Z_S - 24]);
    pts.push([LINE_X[1], Z_S]);
    for (let z = Z_S; z <= Z_N; z += 200) pts.push([LINE_X[1], Math.min(z, Z_N)]);
    pts.push([LINE_X[1], Z_N]);
    pts.push([(LINE_X[0] + LINE_X[1]) / 2, Z_N + 24]);
    this.path = pts;
    // arc lengths
    this.segLen = [];
    this.total = 0;
    for (let i = 0; i < pts.length; i++) {
      const a = pts[i], b = pts[(i + 1) % pts.length];
      const l = Math.hypot(b[0] - a[0], b[1] - a[1]);
      this.segLen.push(l);
      this.total += l;
    }
    this.s = 0;           // arc position of the train HEAD
    this.v = 0;           // current speed
    this.dwell = 0;
    this.nextStopIdx = 0; // index into STATIONS by arc position
    // precompute station arc positions (on the southbound lane)
    this.stopArcs = STATIONS.map((st) => this.arcOf(LINE_X[0], st.z));
    this.stopArcs.sort((a, b) => a - b);
    this.built = true;
    return true;
  }

  arcOf(x, z) {
    // walk the path accumulating length until the closest point to (x,z)
    let acc = 0, best = 0, bestD = 1e9;
    for (let i = 0; i < this.path.length; i++) {
      const a = this.path[i], b = this.path[(i + 1) % this.path.length];
      const dx = b[0] - a[0], dz = b[1] - a[1];
      const l = Math.hypot(dx, dz) || 1e-6;
      const t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / (l * l)));
      const px = a[0] + dx * t, pz = a[1] + dz * t;
      const d = Math.hypot(x - px, z - pz);
      if (d < bestD) { bestD = d; best = acc + l * t; }
      acc += l;
    }
    return best;
  }

  posAt(s) {
    s = ((s % this.total) + this.total) % this.total;
    let i = 0;
    while (s > this.segLen[i] && i < this.segLen.length - 1) { s -= this.segLen[i]; i++; }
    const a = this.path[i], b = this.path[(i + 1) % this.path.length];
    const l = this.segLen[i] || 1e-6;
    const t = Math.min(1, s / l);
    return { x: a[0] + (b[0] - a[0]) * t, z: a[1] + (b[1] - a[1]) * t, ry: Math.atan2(b[0] - a[0], b[1] - a[1]) };
  }

  board() {
    this.riding = true;
    this.promptKind = 'exit';
    this.g.hud.toast('Boarded the Parel Local. Next stop announced sometime, maybe.', 3600);
  }

  exit() {
    this.riding = false;
    this.promptKind = null;
    this.g.hud.prompt(null, '', 'train');
    const g = this.g;
    const head = this.posAt(this.s);
    const gy = g.phys.groundY(head.x, head.z);
    const y = (gy > -1e5 ? gy : 0) + 1.2;
    g.player.teleport({ x: head.x + 6, y, z: head.z }, 0);
    g.hud.toast('Hopped off. Mind the gap — and the fall.', 3000);
  }

  update(dt) {
    if (!this.built) { if (!this.build()) return; }
    const g = this.g;
    if (!g.player) return;
    // motion: accelerate, brake into the next stop ahead, dwell
    let dStop = Infinity;
    for (const a of this.stopArcs) {
      const d = ((a - this.s) % this.total + this.total) % this.total;
      if (d < dStop) dStop = d;
    }
    if (this.dwell > 0) {
      this.dwell -= dt;
      this.v = 0;
    } else if (dStop < 25) {
      this.v = Math.max(0.6, CRUISE * dStop / 25);
      if (dStop < 1.4) { this.v = 0; this.dwell = DWELL; this.g.hud?.toast?.('Parel Local — doors open', 2500); }
    } else {
      this.v = Math.min(CRUISE, this.v + 2.2 * dt);
    }
    this.s = (this.s + this.v * dt) % this.total;

    // place cars behind the head
    for (let i = 0; i < this.cars.length; i++) {
      const p = this.posAt(this.s - i * (this.carLen + this.gap));
      this.cars[i].position.set(p.x, Y_DECK + 2.2, p.z);
      this.cars[i].rotation.y = p.ry;
    }

    // prompts + ride
    const pos = g.playerPos;
    if (this.riding) {
      const seat = this.posAt(this.s - 1.5 * (this.carLen + this.gap));
      g.player.teleport({ x: seat.x, y: Y_DECK + 0.75, z: seat.z }, seat.ry);
      this.promptKind = 'exit';
      g.hud.prompt(null, '[E] Hop off the local', 'train');
    } else if (this.v === 0 && this.dwell > 1) {
      const head = this.posAt(this.s);
      const near = Math.hypot(pos.x - head.x, pos.z - head.z) < 14;
      const st = STATIONS.find((s2) => Math.hypot(pos.x - (LINE_X[0] + 5), pos.z - s2.z) < 16 || Math.hypot(pos.x - head.x, pos.z - head.z) < 14);
      if (st && near) {
        this.promptKind = 'board';
        g.hud.prompt(null, `[E] Board the Parel Local`, 'train');
      } else if (this.promptKind === 'board') { this.promptKind = null; g.hud.prompt(null, '', 'train'); }
    } else if (this.promptKind === 'board') { this.promptKind = null; g.hud.prompt(null, '', 'train'); }
  }

  dispose() {
    if (typeof removeEventListener === 'function') removeEventListener('keydown', this.onKey, true);
    if (this.group) for (const c of this.group.children) this.g.r.scene.remove(c);
    for (const c of this.cars ?? []) this.g.r.scene.remove(c);
    this.g.hud.prompt(null, '', 'train');
  }
}

export default TrainsLite;
