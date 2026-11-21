// Auto-Fares: "Meter Down" — the repeatable auto-rickshaw passenger job.
//
// VC gave taxis a fare loop; Bambai's autos deserve the same. Stand at an
// auto rank, take a fare, drive the passenger (in a real Gaja Three-Wheeler
// from the game's own vehicle system) to their destination before the meter
// patience runs out. Pay scales with distance hauled + a tip for arriving
// early; streaks compound like the courier board next door.
//
// States: idle → (E at a rank) hailed → (passenger in, 4 s) toDrop →
// (E inside the drop radius, nearly stopped) paid → idle.
// Fail: timer out, vehicle wasted, or the driver abandons the auto >12 s.

const STORE = 'bambai.autoFares.v1';
const PICK_RADIUS = 7;      // stand hail radius
const DROP_RADIUS = 8;      // drop-off radius
const DROP_SPEED = 2.2;     // must nearly stop to drop
const BASE_FARE = 25;       // meter-down minimum
const PER_METRE = 0.5;      // meter rate
const TIP_EARLY = 40;       // bonus if >25% time left
const ABANDON_S = 12;       // seconds on foot before the passenger bails
const HAILED_S = 4;         // passenger walks to the auto

// Auto ranks (ground-verified roadside spots near landmarks).
const STANDS = [
  { name: 'Xerox Shop Rank', x: 26, z: 236 },
  { name: 'Ooru Market Rank', x: 162, z: 132 },
  { name: 'Shivaji Park Rank', x: 440, z: -5620 }
];

// Extra destinations beyond the shop list (verified solid ground).
const EXTRA_DROPS = [
  { name: 'Shivaji Park', x: 426.46, z: -5632.01 },
  { name: 'Phoenix Mill Compound', x: 52.65, z: -3868.9 }
];

const HAIL_LINES = [
  '“Sakhi Bhavan, aur jaldi chalo — meter down rakho!”',
  '“Ganesh Murti ke paas drop karo, bhaiya.”',
  '“Traffic mein mat phansao, mere paas time nahi hai.”',
  '“Tumhala mahit ahe na, tikde chal!”'
];

const PAY_LINES = [
  '“Lo, exact change. Ajun bhetu!”',
  '“Good driving. Udi marta ka driving school?”',
  '“Bhaiya, aapka number dikha do — roz chahiye.”'
];

const FAIL_LINES = [
  '“Itne late? Auto se utar raha hoon. Bhag yahan se!”',
  '“Meter ka tamasha hai kya? I am walking.”',
  '“Bhau, rickshaw chi condition pahila asta tar…”'
];

export class AutoFares {
  constructor(game) {
    this.g = game;
    this.state = 'idle';          // idle | hailed | toDrop
    this.stand = null;
    this.drop = null;
    this.auto = null;             // the spawned vehicle
    this.deadline = 0;
    this.hailAt = 0;
    this.outAt = 0;               // when the driver left the auto
    this.lastOdo = null;          // last playerPos sample for the meter
    this.hauled = 0;              // metres hauled this fare
    this.streak = 0;
    this.promptKind = null;
    this.coolUntil = 0;
    try {
      this.stats = JSON.parse(localStorage.getItem(STORE)) ||
        { runs: 0, earned: 0, best: 0, streak: 0 };
    } catch { this.stats = { runs: 0, earned: 0, best: 0, streak: 0 }; }
    this.streak = this.stats.streak || 0;
    this.onKey = (e) => {
      if (e.code !== 'KeyE' || !this.promptKind) return;
      if (this.promptKind === 'hail') { e.preventDefault(); e.stopPropagation(); this.hail(); }
      else if (this.promptKind === 'drop') { e.preventDefault(); e.stopPropagation(); this.dropOff(); }
    };
    if (typeof addEventListener === 'function') addEventListener('keydown', this.onKey, true);
  }

  save() { try { localStorage.setItem(STORE, JSON.stringify(this.stats)); } catch { } }

  drops() {
    const shops = (window.__act?.shops ?? [])
      .filter((s) => Number.isFinite(s.x) && Number.isFinite(s.z))
      .map((s) => ({ name: s.name || s.id, x: s.x, z: s.z }));
    return shops.concat(EXTRA_DROPS);
  }

  pickDrop(from) {
    const all = this.drops();
    let best = null;
    for (const d of all) {
      const d2 = Math.hypot(d.x - from.x, d.z - from.z);
      if (d2 < 120 || d2 > 1600) continue;
      if (!best || d2 < best.d2) best = { ...d, d2 };
    }
    if (!best) {
      // fall back to whatever is farthest-but-reachable
      for (const d of all) {
        const d2 = Math.hypot(d.x - from.x, d.z - from.z);
        if (d2 > 120 && (!best || d2 < best.d2)) best = { ...d, d2 };
      }
    }
    return best;
  }

  hail() {
    if (this.state !== 'idle' || performance.now() < this.coolUntil) return;
    const g = this.g;
    if (g.ride) { g.hud.toast('Come to the rank on foot to take a fare.', 3200); return; }
    const pp = g.playerPos;
    // spawn the auto right at the rank, player-facing
    const gy = g.phys.groundY(this.stand.x, pp.y + 3, this.stand.z);
    const y = (Number.isFinite(gy) && gy > -1e5 ? gy : 0) + 0.5;
    const heading = Math.atan2(pp.x - this.stand.x, pp.z - this.stand.z);
    let v = null;
    try { v = g.spawnVehicle('auto', { x: this.stand.x, y, z: this.stand.z }, heading, 3); } catch { }
    if (!v) { g.hud.toast('No autos free at the rank right now.', 3000); return; }
    this.auto = v;
    try { g.enterVehicle(v); } catch { }
    this.state = 'hailed';
    this.hailAt = performance.now();
    this.promptKind = null;
    g.hud.prompt(null, '', 'autoFare');
    g.hud.toast('Passenger coming… meter down!', 3200);
    g.sfx?.('horn');
  }

  beginFare() {
    const g = this.g;
    const from = { x: g.playerPos.x, z: g.playerPos.z };
    const drop = this.pickDrop(from);
    if (!drop) { this.finish(false, 'No fares in this part of town right now.'); return; }
    this.drop = drop;
    const d = drop.d2 ?? Math.hypot(drop.x - from.x, drop.z - from.z);
    // autos are slow: generous clock (~9 s per 100 m + 40 s pad)
    const secs = 40 + d / 11;
    this.deadline = performance.now() + secs * 1000;
    this.state = 'toDrop';
    this.savedWp = g.hud.waypoint ?? undefined;
    g.hud.setWaypoint({ x: drop.x, z: drop.z });
    g.hud.setObjective(`Drop the passenger at <b>${drop.name}</b> · meter running`);
    g.hud.timer(secs);
    g.hud.toast(HAIL_LINES[Math.floor(Math.random() * HAIL_LINES.length)], 4200);
  }

  dropOff() {
    const g = this.g;
    const d = Math.hypot(this.drop.x - g.playerPos.x, this.drop.z - g.playerPos.z);
    if (d > DROP_RADIUS) return;
    const secsLeft = (this.deadline - performance.now()) / 1000;
    const total = 40 + d / 11; // not exact original budget; tip by remaining share
    const pay = Math.round(BASE_FARE + this.hauled * PER_METRE + (secsLeft > total * 0.25 ? TIP_EARLY : 0));
    this.finish(true, pay);
  }

  finish(ok, payOrMsg) {
    const g = this.g;
    g.hud.timer(null);
    if (this.savedWp) { g.hud.setWaypoint(this.savedWp); this.savedWp = undefined; }
    else g.hud.clearWaypoint();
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
      g.hud.toast(`Fare paid · ₹${pay} · streak ×${this.streak}`, 4200);
      setTimeout(() => {
        g.hud.toast(PAY_LINES[Math.floor(Math.random() * PAY_LINES.length)], 4000);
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
    this.auto = null;
    this.hauled = 0;
    this.lastOdo = null;
    this.promptKind = null;
    g.hud.prompt(null, '', 'autoFare');
    g.hud.setObjective(null);
    this.state = 'idle';
    this.coolUntil = performance.now() + 8000;
  }

  update() {
    if (!this.g.player) return;
    const g = this.g;
    const pos = g.playerPos;
    const now = performance.now();

    // ---------- prompt + state machine ----------
    if (this.state === 'idle') {
      if (now < this.coolUntil) { this.promptKind = null; g.hud.prompt(null, '', 'autoFare'); return; }
      if (g.ride) { this.promptKind = null; return; }
      let near = null;
      for (const st of STANDS) {
        if (Math.hypot(pos.x - st.x, pos.z - st.z) < PICK_RADIUS) { near = st; break; }
      }
      if (near) {
        this.stand = near;
        this.promptKind = 'hail';
        const done = this.stats.runs ? ` · ${this.stats.runs} fares, ₹${this.stats.earned}` : '';
        g.hud.prompt(null, `[E] Wait for a fare at the ${near.name}${done}`, 'autoFare');
      } else if (this.promptKind) { this.promptKind = null; g.hud.prompt(null, '', 'autoFare'); }
      return;
    }

    if (this.state === 'hailed') {
      if (now - this.hailAt > HAILED_S * 1000) this.beginFare();
      return;
    }

    // ---------- toDrop ----------
    // meter: accumulate hauled metres while actually driving the auto
    if (g.ride && g.ride === this.auto) {
      if (this.lastOdo) {
        const step = Math.hypot(pos.x - this.lastOdo.x, pos.z - this.lastOdo.z);
        if (step < 3) this.hauled += step; // ignore teleports
      }
      this.lastOdo = { x: pos.x, z: pos.z };
      this.outAt = 0;
    } else {
      // driver left the auto — grace, then the passenger bails
      if (!this.outAt) this.outAt = now;
      else if ((now - this.outAt) / 1000 > ABANDON_S) { this.finish(false); return; }
    }

    if (now > this.deadline) { this.finish(false); return; }
    if (g.health <= 0) { this.finish(false); return; }

    const d = Math.hypot(this.drop.x - pos.x, this.drop.z - pos.z);
    const speed = Math.abs(g.ride?.speed ?? 0);
    const secsLeft = Math.max(0, (this.deadline - now) / 1000);
    if (d < DROP_RADIUS * 3) {
      g.hud.setObjective(`Drop at <b>${this.drop.name}</b> · ${Math.round(d)} m · meter ₹${Math.round(BASE_FARE + this.hauled * PER_METRE)} · ${Math.ceil(secsLeft)}s`);
    }
    if (d < DROP_RADIUS && speed < DROP_SPEED && g.ride === this.auto) {
      this.promptKind = 'drop';
      g.hud.prompt(null, '[E] Drop the passenger — collect the meter', 'autoFare');
    } else if (this.promptKind === 'drop') {
      this.promptKind = null;
      g.hud.prompt(null, '', 'autoFare');
    }
  }

  dispose() {
    if (typeof removeEventListener === 'function') removeEventListener('keydown', this.onKey, true);
    this.g.hud.prompt(null, '', 'autoFare');
  }
}

export default AutoFares;
