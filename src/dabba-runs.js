// Dabba-Runs: the dabbawala lunchbox loop — collect tiffins at the Dadar
// hub, then deliver them office-to-office on the union bike before the
// lunch hour dies. VC's multi-stop taxi fares, Mumbai edition.
//
// Flow: [E] at the hub → a union `delivery` bike is spawned (or you keep
// riding your own two-wheeler) and 3 tiffins load up → ride stop to stop
// (waypoint flips per stop) → stop inside the radius and [E] to hand over
// each dabba (per-stop pay) → finishing the route pays a route bonus and
// grows the streak. Clock out and the tiffins go cold: streak reset.
//
// States: idle → loaded (route underway) → idle. Fail: timer out or the
// bike is wasted; stepping off is fine (dabbas stay on the rack) but the
// clock keeps running.

const STORE = 'bambai.dabba.v1';
const HUB = { name: 'Dadar Tiffin Hub', x: 770, z: -1290 };
const STOPS = 3;              // tiffins per run
const PICK_RADIUS = 8;
const DROP_RADIUS = 9;
const DROP_SPEED = 2.4;
const PER_STOP = 20;          // base pay per dabba
const PER_METRE = 0.3;        // from the hub, straight-line
const ROUTE_BONUS = 30;       // for completing all stops
const BIKE_KINDS = ['delivery', 'scooter', 'motorbike', 'policeBike'];

const LOAD_LINES = [
  '“Chhota bhai, aaj teen dabbe. Office log bhookhe hain!”',
  '“Sarkari office pehle — wahan checking hoti hai.”',
  '“Bhau, garam garam dabba. Thanda hua to bhav kam.”'
];

const DROP_LINES = [
  '“Aa gaya! Aaj phir se, bhai.”',
  '“Ekdum mast, tiffin tapke nahi. Shabash.”',
  '“Sign liya. Agla dabba kis ka hai?”'
];

const FAIL_LINES = [
  '“Dabbe thande ho gaye. Aaj ka bharosa khatam.”',
  '“Union note kar lega ye. Lunch hour nikal gaya!”',
  '“Bhau, dabbe kahan the? Client naraz ho gaya.”'
];

export class DabbaRuns {
  constructor(game) {
    this.g = game;
    this.state = 'idle';         // idle | loaded
    this.stops = [];             // remaining drop points
    this.stopIdx = 0;
    this.origin = null;          // hub pos for per-stop distance pay
    this.deadline = 0;
    this.bike = null;            // the union bike (if we spawned one)
    this.streak = 0;
    this.promptKind = null;
    this.coolUntil = 0;
    try {
      this.stats = JSON.parse(localStorage.getItem(STORE)) ||
        { runs: 0, dabbas: 0, earned: 0, best: 0, streak: 0 };
    } catch { this.stats = { runs: 0, dabbas: 0, earned: 0, best: 0, streak: 0 }; }
    this.streak = this.stats.streak || 0;
    this.onKey = (e) => {
      if (e.code !== 'KeyE' || !this.promptKind) return;
      if (this.promptKind === 'take') { e.preventDefault(); e.stopPropagation(); this.take(); }
      else if (this.promptKind === 'drop') { e.preventDefault(); e.stopPropagation(); this.deliver(); }
    };
    if (typeof addEventListener === 'function') addEventListener('keydown', this.onKey, true);
  }

  save() { try { localStorage.setItem(STORE, JSON.stringify(this.stats)); } catch { } }

  offices() {
    const shops = (window.__act?.shops ?? [])
      .filter((s) => Number.isFinite(s.x) && Number.isFinite(s.z))
      .map((s) => ({ name: s.name || s.id, x: s.x, z: s.z }));
    return shops.concat([
      { name: 'Parel Mill Office', x: 52.65, z: -3868.9 },
      { name: 'Shivaji Park Club', x: 426.46, z: -5632.01 }
    ]);
  }

  pickRoute() {
    const all = this.offices()
      .map((o) => ({ ...o, d: Math.hypot(o.x - HUB.x, o.z - HUB.z) }))
      .filter((o) => o.d > 150 && o.d < 1800)
      .sort((a, b) => a.d - b.d);
    if (all.length < STOPS) return null;
    // nearest-first chain, jittered a little so routes differ
    const route = [];
    const pool = all.slice(0, Math.max(STOPS + 2, 5));
    while (route.length < STOPS && pool.length) {
      const i = Math.floor(Math.random() * Math.min(2, pool.length));
      route.push(pool.splice(i, 1)[0]);
    }
    return route;
  }

  take() {
    if (this.state !== 'idle' || performance.now() < this.coolUntil) return;
    const g = this.g;
    const pos = g.playerPos;
    if (Math.hypot(pos.x - HUB.x, pos.z - HUB.z) > PICK_RADIUS) return;
    const route = this.pickRoute();
    if (!route) { g.hud.toast('No lunch routes today — the offices are closed.', 3200); return; }
    // union bike: spawn if the player is not already on a two-wheeler
    const kind = g.ride?.model?.kind ?? g.ride?.kind ?? null;
    if (!g.ride || !BIKE_KINDS.includes(kind)) {
      const gy = g.phys.groundY(HUB.x, pos.y + 3, HUB.z);
      const y = (Number.isFinite(gy) && gy > -1e5 ? gy : 0) + 0.5;
      try { this.bike = g.spawnVehicle('delivery', { x: HUB.x, y, z: HUB.z }, 0, 5); } catch { }
      if (!this.bike) { g.hud.toast('The union bike is out for repair. Try later.', 3000); return; }
      try { g.enterVehicle(this.bike); } catch { }
    }
    this.stops = route;
    this.stopIdx = 0;
    this.origin = { x: pos.x, z: pos.z };
    const total = route.reduce((a, o) => a + o.d, 0);
    const secs = 30 + total / 13;
    this.deadline = performance.now() + secs * 1000;
    this.state = 'loaded';
    this.savedWp = g.hud.waypoint ?? undefined;
    g.hud.setWaypoint({ x: route[0].x, z: route[0].z });
    g.hud.setObjective(`Dabba 1 of ${STOPS} → <b>${route[0].name}</b>`);
    g.hud.timer(secs);
    g.hud.toast(`${STOPS} tiffins on the rack. ${LOAD_LINES[Math.floor(Math.random() * LOAD_LINES.length)]}`, 4200);
    g.sfx?.('horn');
  }

  deliver() {
    const g = this.g;
    const stop = this.stops[this.stopIdx];
    if (!stop) return;
    const d = Math.hypot(stop.x - g.playerPos.x, stop.z - g.playerPos.z);
    if (d > DROP_RADIUS) return;
    const pay = Math.round(PER_STOP + Math.hypot(stop.x - this.origin.x, stop.z - this.origin.z) * PER_METRE);
    this.origin = { x: stop.x, z: stop.z };
    g.addMoney(pay);
    this.stats.dabbas += 1;
    this.stats.earned += pay;
    this.stopIdx += 1;
    g.hud.toast(`Dabba delivered · ₹${pay} · “${DROP_LINES[Math.floor(Math.random() * DROP_LINES.length)]}”`, 4000);
    if (this.stopIdx >= this.stops.length) {
      // route complete
      this.streak += 1;
      this.stats.runs += 1;
      this.stats.streak = this.streak;
      this.stats.best = Math.max(this.stats.best, this.streak);
      this.save();
      g.addMoney(ROUTE_BONUS);
      this.stats.earned += ROUTE_BONUS;
      g.hud.rating(Math.min(5, 3 + this.streak));
      g.hud.toast(`Route done · +₹${ROUTE_BONUS} bonus · streak ×${this.streak}`, 4200);
      setTimeout(() => g.hud.rating(null), 2600);
      this.end(true);
    } else {
      const next = this.stops[this.stopIdx];
      g.hud.setWaypoint({ x: next.x, z: next.z });
      g.hud.setObjective(`Dabba ${this.stopIdx + 1} of ${STOPS} → <b>${next.name}</b>`);
      this.save();
    }
  }

  end(ok, msg) {
    const g = this.g;
    g.hud.timer(null);
    if (this.savedWp) { g.hud.setWaypoint(this.savedWp); this.savedWp = undefined; }
    else g.hud.clearWaypoint();
    if (!ok) {
      this.streak = 0;
      this.stats.streak = 0;
      this.save();
      g.hud.rating(2);
      g.hud.toast(msg || FAIL_LINES[Math.floor(Math.random() * FAIL_LINES.length)], 4500);
      setTimeout(() => g.hud.rating(null), 2600);
    }
    this.stops = [];
    this.stopIdx = 0;
    this.bike = null;
    this.promptKind = null;
    g.hud.prompt(null, '', 'dabba');
    g.hud.setObjective(null);
    this.state = 'idle';
    this.coolUntil = performance.now() + 8000;
  }

  update() {
    if (!this.g.player) return;
    const g = this.g;
    const pos = g.playerPos;
    const now = performance.now();

    if (this.state === 'idle') {
      if (now < this.coolUntil) { this.promptKind = null; g.hud.prompt(null, '', 'dabba'); return; }
      const near = Math.hypot(pos.x - HUB.x, pos.z - HUB.z) < PICK_RADIUS;
      if (near) {
        this.promptKind = 'take';
        const done = this.stats.runs ? ` · ${this.stats.runs} routes, ₹${this.stats.earned}` : '';
        g.hud.prompt(null, `[E] Take a dabba run at the ${HUB.name}${done}`, 'dabba');
      } else if (this.promptKind) { this.promptKind = null; g.hud.prompt(null, '', 'dabba'); }
      return;
    }

    // ---------- loaded ----------
    if (now > this.deadline) { this.end(false); return; }
    if (g.health <= 0) { this.end(false); return; }

    const stop = this.stops[this.stopIdx];
    const d = Math.hypot(stop.x - pos.x, stop.z - pos.z);
    const speed = Math.abs(g.ride?.speed ?? 0);
    const secsLeft = Math.max(0, (this.deadline - now) / 1000);
    if (d < DROP_RADIUS * 3) {
      g.hud.setObjective(`Dabba ${this.stopIdx + 1} of ${STOPS} → <b>${stop.name}</b> · ${Math.round(d)} m · ${Math.ceil(secsLeft)}s`);
    }
    if (d < DROP_RADIUS && speed < DROP_SPEED) {
      this.promptKind = 'drop';
      g.hud.prompt(null, `[E] Hand over dabba ${this.stopIdx + 1} of ${STOPS}`, 'dabba');
    } else if (this.promptKind === 'drop') {
      this.promptKind = null;
      g.hud.prompt(null, '', 'dabba');
    }
  }

  dispose() {
    if (typeof removeEventListener === 'function') removeEventListener('keydown', this.onKey, true);
    this.g.hud.prompt(null, '', 'dabba');
  }
}

export default DabbaRuns;
