// Delivery Jobs: the repeatable side-job loop (VC taxi-fare model, BAMBai flavor).
//
// Arjun is a delivery rider. This module adds an always-available job loop:
// walk to the delivery board at the xerox shop, press E, and a run starts:
//   1. ride/walk to a pickup business (one of the city shops),
//   2. collect the package (instant, with a line),
//   3. a destination shop is revealed with a countdown — deliver before the
//      food goes cold,
//   4. paid on arrival: base + distance + streak bonus; miss the timer and
//      the customer eats cold pav (no pay, streak reset).
//
// Reuses only existing HUD surfaces (waypoint, objective, timer, toast,
// rating) and the activities manager's [E] prompt system, so the loop feels
// native. Runs are infinite; stats persist in localStorage.

const STORE = 'bambai.delivery.v1';

const HUB = { x: 14.3, z: 247.32 }; // the xerox shop — Arjun's delivery hub

const PICKUP_LINES = [
  'Six tiffin boxes, still hot. Don\'t shake them.',
  'Parcel is sealed. If it ticks, it is a clock, okay?',
  'Two chicken thalis and one veg. The veg is on top.',
  'Mawa cake box. Ride smooth, it cracks easy.',
  'Hospital blood report — urgent, no breaks on the way.',
  'Faulty toaster, returning to the shop. It leaks a bit.'
];

const DELIVER_LINES = [
  'Keep the change, boss.',
  'Ten minutes late, my chai is cold. But the food made it.',
  'Aunty was watching from the window the whole time.',
  'Signature is just a scribble. Money is real.',
  'You took the gully shortcut! I saw you cut through.'
];

const FAIL_LINES = [
  'The tiffins went cold. No pay — the customer fed them to the cat.',
  'Too late. The office ordered samosas instead.',
  'The mawa cake cracked. Customer kept it anyway. No pay.'
];

export class DeliveryJobs {
  constructor(game) {
    this.g = game;
    this.state = 'idle'; // idle | toPickup | toDrop
    this.pick = null;
    this.drop = null;
    this.deadline = 0;
    this.streak = 0;
    this.stats = this.load();
    this.savedWp = undefined;
    this.boardReady = true;
    this.wrapAct();
  }

  load() {
    try { return JSON.parse(localStorage.getItem(STORE)) || { runs: 0, earned: 0, streak: 0, best: 0 }; }
    catch { return { runs: 0, earned: 0, streak: 0, best: 0 }; }
  }

  save() {
    try { localStorage.setItem(STORE, JSON.stringify(this.stats)); } catch { /* private mode */ }
  }

  /** Append a "delivery board" action to the activities manager's prompt list. */
  wrapAct() {
    const tryWrap = () => {
      try {
        const act = window.__act;
        if (!act || typeof act.actions !== 'function' || act.__deliveryWrapped) return !!act && typeof act.actions === 'function';
        const orig = act.actions.bind(act);
        act.actions = (t) => {
          const list = orig(t);
          if (this.state === 'idle') {
            const s = this.stats;
            list.push({
              x: HUB.x, z: HUB.z, r: 3.5,
              hint: `[E] Check the delivery board · ${s.runs} runs, ₹${s.earned} earned`,
              act: () => this.startRun()
            });
          }
          return list;
        };
        act.__deliveryWrapped = true;
        return true;
      } catch { return false; }
    };
    if (!tryWrap()) {
      let tries = 0;
      const iv = setInterval(() => { if (tryWrap() || ++tries > 60) clearInterval(iv); }, 1000);
    }
  }

  pickPair() {
    const shops = (window.__act?.shops ?? []).filter((s) => Number.isFinite(s.x) && Number.isFinite(s.z));
    if (shops.length < 2) return null;
    const a = shops[Math.floor(Math.random() * shops.length)];
    let b = shops[Math.floor(Math.random() * shops.length)];
    let guard = 0;
    while ((b.id === a.id) && ++guard < 8) b = shops[Math.floor(Math.random() * shops.length)];
    if (b.id === a.id) return null;
    return { a, b };
  }

  startRun() {
    if (this.state !== 'idle') return;
    const pair = this.pickPair();
    if (!pair) { this.g.hud.toast('The board is bare. No runs right now.', 3000); return; }
    this.pick = pair.a;
    this.drop = pair.b;
    this.state = 'toPickup';
    this.savedWp = this.g.hud.waypoint ?? undefined;
    this.g.hud.setWaypoint({ x: this.pick.x, z: this.pick.z });
    this.g.hud.setObjective(`Pick up the parcel at <b>${this.pick.name}</b>`);
    this.g.hud.toast('Run accepted. The board says: don\'t be late.', 3500);
  }

  collect() {
    this.state = 'toDrop';
    const d = Math.hypot(this.drop.x - this.pick.x, this.drop.z - this.pick.z);
    this.deadline = performance.now() + (75 + d / 18) * 1000; // generous: ~1.5-3 min
    this.g.hud.setWaypoint({ x: this.drop.x, z: this.drop.z });
    this.g.hud.setObjective(`Deliver to <b>${this.drop.name}</b> before it goes cold`);
    this.g.hud.timer((75 + d / 18));
    this.g.hud.toast(`“${PICKUP_LINES[Math.floor(Math.random() * PICKUP_LINES.length)]}”`, 4200);
  }

  finish(ok) {
    const g = this.g;
    g.hud.timer(null);
    if (this.savedWp) { g.hud.setWaypoint(this.savedWp); this.savedWp = undefined; }
    else g.hud.clearWaypoint();
    if (ok) {
      const d = Math.hypot(this.drop.x - this.pick.x, this.drop.z - this.pick.z);
      this.streak += 1;
      const pay = Math.round(35 + d * 0.4 + (this.streak - 1) * 10);
      g.addMoney(pay);
      this.stats.runs += 1;
      this.stats.earned += pay;
      this.stats.streak = this.streak;
      this.stats.best = Math.max(this.stats.best, this.streak);
      this.save();
      g.hud.rating(Math.min(5, 3 + this.streak));
      g.hud.toast(`Delivered · ₹${pay} · streak ×${this.streak}`, 4200);
      setTimeout(() => {
        g.hud.toast(`“${DELIVER_LINES[Math.floor(Math.random() * DELIVER_LINES.length)]}”`, 4000);
        g.hud.rating(null);
      }, 2600);
    } else {
      this.streak = 0;
      this.stats.streak = 0;
      this.save();
      g.hud.rating(2);
      g.hud.toast(FAIL_LINES[Math.floor(Math.random() * FAIL_LINES.length)], 4500);
      setTimeout(() => g.hud.rating(null), 2600);
    }
    this.pick = this.drop = null;
    this.state = 'idle';
    g.hud.setObjective(null);
  }

  cancel(quiet) {
    if (this.state === 'idle') return;
    if (!quiet) this.finish(false);
    else {
      this.g.hud.timer(null);
      if (this.savedWp) { this.g.hud.setWaypoint(this.savedWp); this.savedWp = undefined; }
      else this.g.hud.clearWaypoint();
      this.g.hud.setObjective(null);
      this.pick = this.drop = null;
      this.state = 'idle';
    }
  }

  update() {
    if (this.state === 'idle') return;
    const g = this.g;
    const pos = g.playerPos;
    if (!pos) return;
    if (g.health <= 0) { this.cancel(true); return; } // wasted flow owns the screen
    if (this.state === 'toPickup') {
      if (Math.hypot(pos.x - this.pick.x, pos.z - this.pick.z) < 5) this.collect();
    } else if (this.state === 'toDrop') {
      if (performance.now() > this.deadline) { this.finish(false); return; }
      if (Math.hypot(pos.x - this.drop.x, pos.z - this.drop.z) < 5.5) this.finish(true);
    }
  }
}

export default DeliveryJobs;
