// Coast Guard: "All Boats to the Wall" — the sea-rescue loop for Backbay.
//
// VC gave its water a reason to exist; Bambai's sea already has buoyancy,
// Koli trawlers and a drowning loop, but no gameplay. This adds the loop:
// distress calls put swimmers in the water off the Backbay shore with a
// beacon and a waypoint. Take the coast-guard boat from the slip on the
// Backbay Promenade, ease up to each swimmer (nearly stopped) and pull them
// aboard with [E], then land the survivors at the slip before the clock
// runs out. Pay per swimmer plus a completion bonus; streaks compound.
//
// States: idle → (E at the slip, on foot) onPatrol → (E near swimmers,
// nearly stopped, per swimmer) … → toJetty → (E at the slip, nearly
// stopped) paid → idle.
// Fail: timer out, boat wasted, or the coxswain abandons the boat >15 s.

const STORE = 'bambai.coastGuard.v1';
const PICK_RADIUS = 9;       // stand-at-slip radius (on foot)
const SCOOP_RADIUS = 11;     // boat-to-swimmer scoop radius
const DROP_RADIUS = 12;      // landing radius at the slip
const DROP_SPEED = 3.0;      // boats plane; must nearly stop to scoop/land
const PER_SWIMMER = 60;      // pay per survivor landed
const RUN_BONUS = 90;        // bonus for landing every survivor
const ABANDON_S = 15;        // seconds on foot before the job fails
const CLOCK_BASE = 40;       // seconds pad
const CLOCK_PER_METRE = 1 / 7;

// Coast Guard slip on the Backbay Promenade deck (deck centreline x=-1916.5).
const SLIP = { x: -1916.5, z: -2400 };
// Water berth just west of the seawall (wall at x≈-1936.6, sea east bound -1935).
const BERTH = { x: -1952, z: -2400 };

// Distress grounds off the Backbay shore — all verified inside the sea poly
// (sea spans roughly x -2600…-1935, z -5850…1700).
const SITES = [
  { name: 'off Marine Lines', x: -2150, z: -1500 },
  { name: 'off Girgaon', x: -2200, z: -400 },
  { name: 'off Backbay', x: -2150, z: -2400 },
  { name: 'off Worli sea face', x: -2250, z: -3600 },
  { name: 'off Mahim bay', x: -2200, z: -4800 }
];

const CALL_LINES = [
  '“Mayday, mayday — swimmers in the water off the wall!”',
  '“Coast guard: persons in the water, bearing west of the promenade!”',
  '“They are going under — get the boat out, quick!”'
];

const SCOOP_LINES = [
  '“Got you — aboard, hold on!”',
  '“Up you come. Breathe. You are safe.”',
  '“One aboard. Who else is out here?”'
];

const LAND_LINES = [
  '“All landed. Chai is on the wall.”',
  '“Paramedics are here. Good run, coxswain.”',
  '“That is why the boat exists. Well pulled.”'
];

const FAIL_LINES = [
  '“The clock beat you — the call is stood down.”',
  '“The boat is lost. Stand the watch down.”',
  '“You left the boat? The sea does not wait.”'
];

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

export class CoastGuard {
  constructor(game) {
    this.g = game;
    this.state = 'idle';        // idle | onPatrol | toJetty
    this.boat = null;
    this.site = null;
    this.swimmers = [];         // { dx, dz, mesh(s), phase }
    this.remaining = 0;
    this.total = 0;
    this.deadline = 0;
    this.outAt = 0;
    this.t = 0;
    this.streak = 0;
    this.promptKind = null;     // hail | scoop | land
    this.coolUntil = 0;
    this.built = false;
    try {
      this.stats = JSON.parse(localStorage.getItem(STORE)) ||
        { runs: 0, rescued: 0, earned: 0, best: 0, streak: 0 };
    } catch { this.stats = { runs: 0, rescued: 0, earned: 0, best: 0, streak: 0 }; }
    this.streak = this.stats.streak || 0;
    this.onKey = (e) => {
      if (e.code !== 'KeyE' || !this.promptKind) return;
      if (this.promptKind === 'hail') { e.preventDefault(); e.stopPropagation(); this.launch(); }
      else if (this.promptKind === 'scoop') { e.preventDefault(); e.stopPropagation(); this.scoop(); }
      else if (this.promptKind === 'land') { e.preventDefault(); e.stopPropagation(); this.land(); }
    };
    if (typeof addEventListener === 'function') addEventListener('keydown', this.onKey, true);
  }

  save() { try { localStorage.setItem(STORE, JSON.stringify(this.stats)); } catch { } }

  /** Point-in-sea-polygon test (same ray cast as sea-traffic). */
  inSea(x, z) {
    const s = this.g.phys?.sea;
    if (!s || !Array.isArray(s.poly) || s.poly.length < 3) return false;
    if (x <= s.x0 || x >= s.x1 || z <= s.z0 || z >= s.z1) return false;
    const poly = s.poly;
    let inside = false;
    for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
      const xi = poly[i][0], zi = poly[i][1], xj = poly[j][0], zj = poly[j][1];
      if ((zi > z) !== (zj > z) && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi) inside = !inside;
    }
    return inside;
  }

  /** Grab box-mesh constructors from an existing scene mesh (names minified). */
  factory() {
    let scene = null;
    try { scene = this.g.r.scene; } catch { return null; }
    if (!scene) return null;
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

  /** Build the distress-scene meshes: beacon + bobbing swimmers. */
  buildSite(site, n) {
    const f = this.factory();
    const rec = { site, beacon: null, swimmers: [] };
    const wy = (this.g.phys?.sea?.y ?? 0);
    if (f) {
      // beacon: tall orange post, visible from the promenade
      try {
        const b = f.mk(0.5, 14, 0.5, 0xff5a1f, site.x, wy + 7, site.z);
        if (b.material.emissive) b.material.emissive.setHex(0xb32d00);
        f.scene.add(b);
        rec.beacon = b;
      } catch { /* visuals optional */ }
    }
    // swimmers: orange vest + head, bobbing at the site (records exist even
    // if the mesh factory is unavailable — the job logic never depends on
    // visuals)
    const offs = n >= 3 ? [[-5, 3], [4, 4], [1, -5]] : [[-4, 2], [4, -3]];
    for (let i = 0; i < n; i++) {
      const [dx, dz] = offs[i % offs.length];
      const x = site.x + dx, z = site.z + dz;
      const parts = [];
      if (f) {
        try {
          const vest = f.mk(1.1, 0.7, 0.6, 0xff7f27, x, wy + 0.25, z);
          const head = f.mk(0.5, 0.5, 0.5, 0xc98d5a, x, wy + 0.75, z);
          f.scene.add(vest); f.scene.add(head);
          parts.push(vest, head);
        } catch { /* visuals optional */ }
      }
      rec.swimmers.push({ dx, dz, parts, phase: i * 1.7 + Math.random() });
    }
    return rec;
  }

  clearSite() {
    const scene = (() => { try { return this.g.r.scene; } catch { return null; } })();
    for (const s of [this.beacon, ...(this.swimmers || []).flatMap((w) => w.parts)]) {
      if (s && scene) { try { scene.remove(s); } catch { } }
    }
    this.beacon = null;
    this.swimmers = [];
  }

  launch() {
    if (this.state !== 'idle' || performance.now() < this.coolUntil) return;
    const g = this.g;
    if (g.ride) { g.hud.toast('Come to the slip on foot to take the boat out.', 3200); return; }
    // pick the distress ground nearest the slip (deterministic, testable)
    let best = null;
    for (const s of SITES) {
      if (!this.inSea(s.x, s.z)) continue;
      const d2 = Math.hypot(s.x - SLIP.x, s.z - SLIP.z);
      if (!best || d2 < best.d2) best = { ...s, d2 };
    }
    if (!best) { g.hud.toast('No water off the wall today — no calls to answer.', 3200); return; }
    const sea = this.g.phys.sea;
    let v = null;
    try { v = g.spawnVehicle('boat', { x: BERTH.x, y: sea.y + 0.25, z: BERTH.z }, Math.PI / 2, 4700); } catch { }
    if (!v) { g.hud.toast('The patrol boat is off the water right now.', 3000); return; }
    try { v.controls.throttle = 0; v.controls.steer = 0; v.controls.brake = 0; } catch { /* parked */ }
    this.boat = v;
    try { g.enterVehicle(v); } catch { }
    // crew the distress ground
    const n = 2 + ((this.stats.runs || 0) % 2); // alternate 2 and 3 swimmers
    const rec = this.buildSite(best, n);
    this.site = best;
    this.beacon = rec.beacon;
    this.swimmers = rec.swimmers;
    this.total = n;
    this.remaining = n;
    const d = Math.hypot(best.x - SLIP.x, best.z - SLIP.z);
    const secs = CLOCK_BASE + (d * 2 + d * 0.4) / 7 + n * 8;
    this.deadline = performance.now() + secs * 1000;
    this.state = 'onPatrol';
    this.promptKind = null;
    this.savedWp = g.hud.waypoint ?? undefined;
    g.hud.prompt(null, '', 'coastGuard');
    g.hud.setWaypoint({ x: best.x, z: best.z });
    g.hud.setObjective(`Coast guard: pull <b>${n} swimmers</b> from the water ${best.name}`);
    g.hud.timer(secs);
    g.hud.toast(CALL_LINES[Math.floor(Math.random() * CALL_LINES.length)], 4200);
    g.sfx?.('horn');
  }

  scoop() {
    const g = this.g;
    if (this.state !== 'onPatrol') return;
    const pos = g.playerPos;
    if (Math.hypot(this.site.x - pos.x, this.site.z - pos.z) > SCOOP_RADIUS) return;
    // remove one swimmer
    const w = this.swimmers.pop();
    if (w) {
      const scene = (() => { try { return this.g.r.scene; } catch { return null; } })();
      for (const m of w.parts) if (m && scene) { try { scene.remove(m); } catch { } }
    }
    this.remaining = this.swimmers.length;
    g.hud.toast(SCOOP_LINES[Math.floor(Math.random() * SCOOP_LINES.length)], 3200);
    if (this.remaining > 0) {
      g.hud.setObjective(`Coast guard: ${this.remaining} still in the water ${this.site.name}`);
    } else {
      this.state = 'toJetty';
      g.hud.setWaypoint({ x: BERTH.x, z: BERTH.z });
      g.hud.setObjective('Land the survivors at the <b>Coast Guard slip</b>');
    }
  }

  land() {
    const g = this.g;
    if (this.state !== 'toJetty') return;
    const pos = g.playerPos;
    if (Math.hypot(BERTH.x - pos.x, BERTH.z - pos.z) > DROP_RADIUS) return;
    const secsLeft = (this.deadline - performance.now()) / 1000;
    const total = CLOCK_BASE + 100; // matching launch() scale for the tip test
    const pay = Math.round(PER_SWIMMER * this.total + (secsLeft > total * 0.25 ? RUN_BONUS : 0));
    this.finish(true, pay);
  }

  finish(ok, payOrMsg) {
    const g = this.g;
    g.hud.timer(null);
    if (this.savedWp) { g.hud.setWaypoint(this.savedWp); this.savedWp = undefined; }
    else g.hud.clearWaypoint();
    this.clearSite();
    if (ok) {
      const pay = payOrMsg;
      this.streak += 1;
      this.stats.runs += 1;
      this.stats.rescued += this.total;
      this.stats.earned += pay;
      this.stats.streak = this.streak;
      this.stats.best = Math.max(this.stats.best, this.streak);
      this.save();
      g.addMoney(pay);
      g.hud.rating(Math.min(5, 3 + this.streak));
      g.hud.toast(`${this.total} landed · ₹${pay} · streak ×${this.streak}`, 4200);
      setTimeout(() => {
        g.hud.toast(LAND_LINES[Math.floor(Math.random() * LAND_LINES.length)], 4000);
        g.hud.rating(null);
      }, 2600);
    } else {
      this.streak = 0;
      this.stats.streak = 0;
      this.save();
      g.hud.rating(2);
      g.hud.toast(typeof payOrMsg === 'string' ? payOrMsg
        : FAIL_LINES[Math.floor(Math.random() * FAIL_LINES.length)], 4500);
      setTimeout(() => g.hud.rating(null), 2600);
    }
    this.site = null;
    this.boat = null;
    this.total = 0;
    this.remaining = 0;
    this.promptKind = null;
    g.hud.prompt(null, '', 'coastGuard');
    g.hud.setObjective(null);
    this.state = 'idle';
    this.coolUntil = performance.now() + 8000;
  }

  update() {
    if (!this.g.player) return;
    const g = this.g;
    const pos = g.playerPos;
    const now = performance.now();

    // bob the swimmers (cheap, 4 Hz alongside the prompts)
    this.t += 0.25;
    const wy = (g.phys?.sea?.y ?? 0);
    for (const w of this.swimmers) {
      for (const m of w.parts) {
        try { m.position.y = wy + 0.25 + Math.sin(this.t * 2 + w.phase) * 0.12; } catch { }
      }
    }

    if (this.state === 'idle') {
      if (now < this.coolUntil) { this.promptKind = null; g.hud.prompt(null, '', 'coastGuard'); return; }
      if (g.ride) { this.promptKind = null; return; }
      if (Math.hypot(pos.x - SLIP.x, pos.z - SLIP.z) < PICK_RADIUS) {
        this.promptKind = 'hail';
        const done = this.stats.runs ? ` · ${this.stats.runs} calls, ${this.stats.rescued} landed` : '';
        g.hud.prompt(null, `[E] Take the coast-guard boat out${done}`, 'coastGuard');
      } else if (this.promptKind) { this.promptKind = null; g.hud.prompt(null, '', 'coastGuard'); }
      return;
    }

    // coxswain left the boat — grace, then the call is stood down
    if (g.ride && g.ride === this.boat) this.outAt = 0;
    else {
      if (!this.outAt) this.outAt = now;
      else if ((now - this.outAt) / 1000 > ABANDON_S) { this.finish(false); return; }
    }

    if (now > this.deadline) { this.finish(false); return; }
    if (g.health <= 0) { this.finish(false); return; }

    const speed = Math.abs(g.ride?.speed ?? 0);
    const secsLeft = Math.max(0, (this.deadline - now) / 1000);

    if (this.state === 'onPatrol') {
      const d = Math.hypot(this.site.x - pos.x, this.site.z - pos.z);
      if (d < SCOOP_RADIUS * 3) {
        g.hud.setObjective(`Coast guard: ${this.remaining} in the water · ${Math.round(d)} m · ${Math.ceil(secsLeft)}s`);
      }
      if (d < SCOOP_RADIUS && speed < DROP_SPEED && g.ride === this.boat) {
        this.promptKind = 'scoop';
        g.hud.prompt(null, '[E] Pull a swimmer aboard', 'coastGuard');
      } else if (this.promptKind === 'scoop') { this.promptKind = null; g.hud.prompt(null, '', 'coastGuard'); }
      return;
    }

    // toJetty
    const d = Math.hypot(BERTH.x - pos.x, BERTH.z - pos.z);
    if (d < DROP_RADIUS * 3) {
      g.hud.setObjective(`Land at the slip · ${Math.round(d)} m · ${Math.ceil(secsLeft)}s`);
    }
    if (d < DROP_RADIUS && speed < DROP_SPEED && g.ride === this.boat) {
      this.promptKind = 'land';
      g.hud.prompt(null, '[E] Land the survivors at the slip', 'coastGuard');
    } else if (this.promptKind === 'land') { this.promptKind = null; g.hud.prompt(null, '', 'coastGuard'); }
  }

  dispose() {
    if (typeof removeEventListener === 'function') removeEventListener('keydown', this.onKey, true);
    this.clearSite();
    this.g.hud.prompt(null, '', 'coastGuard');
  }
}

export default CoastGuard;
