// Port Crane: "Stevedore Runs" — the heavy-haul container job.
//
// The port actually moves freight now. A crane truck (the tow rig, in crane
// trim) parks at the Phoenix Mill freight pad. Sign out the rig with [E], a
// container is slung on the bed (a real mesh that rides the truck), and the
// board sends you to a siding across the city — the Parel rail yard, the
// Shivaji Park depot, the Dadar Tiffin Hub — before the slot closes. Drop
// the box with [E] under the crane, nearly stopped. Heavy rig, long hauls,
// real pay: distance rate plus a bonus for beating the half-slot.
//
// States: idle → (E at the depot, on foot) hauling → (E at the drop, nearly
// stopped) paid → idle.
// Fail: slot timer out, rig wasted, or the driver abandons the truck >12 s.

const STORE = 'bambai.portCrane.v1';
const PICK_RADIUS = 9;       // stand-at-depot radius (on foot)
const DROP_RADIUS = 10;      // container drop radius
const DROP_SPEED = 2.5;      // heavy rig: must nearly stop to drop
const BASE_PAY = 70;         // loading fee
const PER_METRE = 0.12;      // haul rate
const DROP_EARLY = 60;       // bonus for beating half the slot
const ABANDON_S = 12;        // seconds on foot before the box is off-hired

// Depot: the crane pad at the Phoenix Mill Compound freight yard (verified
// solid ground; the Sewri jetty POI itself sits on hazardous creek ground —
// teleports there get snapped back wounded, so the pad stays millside).
const DEPOT = { x: 52.65, z: -3868.9 };

// Drops — sidings and yards that actually take containers.
const DROPS = [
  { name: 'the Parel Rail Yard siding', x: 790, z: -4780 },
  { name: 'the Shivaji Park depot', x: 426, z: -5632 },
  { name: 'the Dadar Tiffin Hub siding', x: 770, z: -1290 },
  { name: 'the Lower Parel Chit Office extension', x: 184, z: -4007 }
];

const LOAD_LINES = [
  '“Container’s slung. Mind the corners — she rides heavy.”',
  '“Board says the siding is waiting. Don’t rush the turns.”',
  '“One box, one trip. The crane did the hard part.”'
];

const DROP_LINES = [
  '“Box down, paperwork signed. Clean run.”',
  '“That’s the last one for the morning shift.”',
  '“Crane clears it from here. Good steering.”'
];

const FAIL_LINES = [
  '“The slot closed — the box goes back on the stack.”',
  '“The rig is dead. So is the shift bonus.”',
  '“You walked off the rig? Off-hired, mate.”'
];

export class PortCrane {
  constructor(game) {
    this.g = game;
    this.state = 'idle';        // idle | hauling
    this.truck = null;
    this.drop = null;
    this.deadline = 0;
    this.outAt = 0;
    this.streak = 0;
    this.promptKind = null;     // take | drop
    this.coolUntil = 0;
    this.boxMesh = null;
    try {
      this.stats = JSON.parse(localStorage.getItem(STORE)) ||
        { runs: 0, earned: 0, best: 0, streak: 0 };
    } catch { this.stats = { runs: 0, earned: 0, best: 0, streak: 0 }; }
    this.streak = this.stats.streak || 0;
    this.onKey = (e) => {
      if (e.code !== 'KeyE' || !this.promptKind) return;
      if (this.promptKind === 'take') { e.preventDefault(); e.stopPropagation(); this.take(); }
      else if (this.promptKind === 'drop') { e.preventDefault(); e.stopPropagation(); this.dropBox(); }
    };
    if (typeof addEventListener === 'function') addEventListener('keydown', this.onKey, true);
  }

  save() { try { localStorage.setItem(STORE, JSON.stringify(this.stats)); } catch { } }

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

  /** Sling a container mesh on the truck bed (visual only, rides each update). */
  slingBox() {
    this.boxMesh = null;
    const f = this.factory();
    if (!f || !this.truck) return;
    try {
      const p = this.truck.position;
      const m = f.mk(2.6, 2.6, 6.2, 0xb0622a, p.x, p.y + 2.2, p.z);
      f.scene.add(m);
      this.boxMesh = m;
    } catch { /* visuals optional */ }
  }

  removeBox() {
    if (!this.boxMesh) return;
    const scene = (() => { try { return this.g.r.scene; } catch { return null; } })();
    if (scene) { try { scene.remove(this.boxMesh); } catch { } }
    this.boxMesh = null;
  }

  take() {
    if (this.state !== 'idle' || performance.now() < this.coolUntil) return;
    const g = this.g;
    if (g.ride) { g.hud.toast('Come to the crane pad on foot to sign out the rig.', 3200); return; }
    // pick the drop: farthest-first with a deterministic jitter by run count
    const runN = this.stats.runs || 0;
    let best = null;
    for (const d of DROPS) {
      const d2 = Math.hypot(d.x - DEPOT.x, d.z - DEPOT.z) * (1 - ((runN + DROPS.indexOf(d)) % 3) * 0.12);
      if (!best || d2 > best.d2) best = { ...d, d2 };
    }
    if (!best) { g.hud.toast('No bookings on the board right now.', 3000); return; }
    const gy = g.phys.groundY(DEPOT.x, g.playerPos.y + 3, DEPOT.z);
    const y = (Number.isFinite(gy) && gy > -1e5 ? gy : 0) + 0.5;
    const heading = Math.atan2(g.playerPos.x - DEPOT.x, g.playerPos.z - DEPOT.z);
    let v = null;
    try { v = g.spawnVehicle('towtruck', { x: DEPOT.x, y, z: DEPOT.z }, heading, 8100); } catch { }
    if (!v) { g.hud.toast('The rig is out on another shift right now.', 3000); return; }
    this.truck = v;
    try { g.enterVehicle(v); } catch { }
    this.drop = best;
    const d = Math.hypot(best.x - DEPOT.x, best.z - DEPOT.z);
    const secs = 45 + d / 8;
    this.deadline = performance.now() + secs * 1000;
    this.state = 'hauling';
    this.promptKind = null;
    this.savedWp = g.hud.waypoint ?? undefined;
    this.slingBox();
    g.hud.prompt(null, '', 'portCrane');
    g.hud.setWaypoint({ x: best.x, z: best.z });
    g.hud.setObjective(`Haul the container to <b>${best.name}</b> · ${Math.round(d)} m`);
    g.hud.timer(secs);
    g.hud.toast(LOAD_LINES[Math.floor(Math.random() * LOAD_LINES.length)], 4200);
    g.sfx?.('horn');
  }

  dropBox() {
    const g = this.g;
    if (this.state !== 'hauling') return;
    const pos = g.playerPos;
    if (Math.hypot(this.drop.x - pos.x, this.drop.z - pos.z) > DROP_RADIUS) return;
    const secsLeft = (this.deadline - performance.now()) / 1000;
    const total = 45 + Math.hypot(this.drop.x - DEPOT.x, this.drop.z - DEPOT.z) / 8;
    const pay = Math.round(BASE_PAY + Math.hypot(this.drop.x - DEPOT.x, this.drop.z - DEPOT.z) * PER_METRE
      + (secsLeft > total * 0.5 ? DROP_EARLY : 0));
    this.finish(true, pay);
  }

  finish(ok, payOrMsg) {
    const g = this.g;
    g.hud.timer(null);
    if (this.savedWp) { g.hud.setWaypoint(this.savedWp); this.savedWp = undefined; }
    else g.hud.clearWaypoint();
    this.removeBox();
    if (ok) {
      const pay = payOrMsg;
      this.streak += 1;
      this.stats.runs += 1;
      this.stats.earned += pay;
      this.stats.streak = this.streak;
      this.stats.best = Math.max(this.stats.best, this.streak);
      this.save();
      g.addMoney(pay);
      g.hud.rating(Math.min(5, 3 + this.streak));
      g.hud.toast(`Container dropped · ₹${pay} · streak ×${this.streak}`, 4200);
      setTimeout(() => {
        g.hud.toast(DROP_LINES[Math.floor(Math.random() * DROP_LINES.length)], 4000);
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
    this.drop = null;
    this.truck = null;
    this.promptKind = null;
    g.hud.prompt(null, '', 'portCrane');
    g.hud.setObjective(null);
    this.state = 'idle';
    this.coolUntil = performance.now() + 8000;
  }

  update() {
    if (!this.g.player) return;
    const g = this.g;
    const pos = g.playerPos;
    const now = performance.now();

    // ride the container mesh on the truck bed
    if (this.boxMesh && this.truck) {
      try {
        const p = this.truck.position;
        this.boxMesh.position.set(p.x, p.y + 2.2, p.z);
      } catch { /* hull may be gone */ }
    }

    if (this.state === 'idle') {
      if (now < this.coolUntil) { this.promptKind = null; g.hud.prompt(null, '', 'portCrane'); return; }
      if (g.ride) { this.promptKind = null; return; }
      if (Math.hypot(pos.x - DEPOT.x, pos.z - DEPOT.z) < PICK_RADIUS) {
        this.promptKind = 'take';
        const done = this.stats.runs ? ` · ${this.stats.runs} runs, ₹${this.stats.earned}` : '';
        g.hud.prompt(null, `[E] Sign out the crane truck${done}`, 'portCrane');
      } else if (this.promptKind) { this.promptKind = null; g.hud.prompt(null, '', 'portCrane'); }
      return;
    }

    // driver left the rig — grace, then the box is off-hired
    if (g.ride && g.ride === this.truck) this.outAt = 0;
    else {
      if (!this.outAt) this.outAt = now;
      else if ((now - this.outAt) / 1000 > ABANDON_S) { this.finish(false); return; }
    }

    if (now > this.deadline) { this.finish(false); return; }
    if (g.health <= 0) { this.finish(false); return; }

    const d = Math.hypot(this.drop.x - pos.x, this.drop.z - pos.z);
    const speed = Math.abs(g.ride?.speed ?? 0);
    const secsLeft = Math.max(0, (this.deadline - now) / 1000);
    if (d < DROP_RADIUS * 3) {
      g.hud.setObjective(`Drop at <b>${this.drop.name}</b> · ${Math.round(d)} m · ${Math.ceil(secsLeft)}s`);
    }
    if (d < DROP_RADIUS && speed < DROP_SPEED && g.ride === this.truck) {
      this.promptKind = 'drop';
      g.hud.prompt(null, '[E] Drop the container — crane clears it', 'portCrane');
    } else if (this.promptKind === 'drop') {
      this.promptKind = null;
      g.hud.prompt(null, '', 'portCrane');
    }
  }

  dispose() {
    if (typeof removeEventListener === 'function') removeEventListener('keydown', this.onKey, true);
    this.removeBox();
    this.g.hud.prompt(null, '', 'portCrane');
  }
}

export default PortCrane;
