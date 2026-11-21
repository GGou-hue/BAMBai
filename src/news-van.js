// News Van: "Capture the Story" — the timed photo-assignment job.
//
// Naina's world, open to every lead: a Channel van parks at the press bay
// off the Xerox Shop corner. Take it, drive to the story before the slot
// closes, frame the subject in photo mode ([O], the game's own free camera)
// and save the shot with [Enter]. The van's uplink pays on the byte count:
// distance to the story plus a bonus for filing before half the slot is
// gone. The game's own photo save (window.__lastPhoto) is the proof — no
// engine patching, the job just watches for a fresh frame.
//
// States: idle → (E at the bay, on foot) driving → (fresh photo saved while
// in the van near the subject) filed → idle.
// Fail: slot timer out, van wasted, or the reporter abandons the van >12 s.

const STORE = 'bambai.newsVan.v1';
const PICK_RADIUS = 8;       // stand-at-bay radius (on foot)
const SHOT_RADIUS = 110;     // camera-to-subject radius for a usable frame
const AIM_DOT = 0.35;        // camera roughly facing the subject
const ABANDON_S = 12;        // seconds on foot before the slot is given away
const BASE_PAY = 80;         // kill fee
const PER_METRE = 0.15;      // distance rate
const FILE_EARLY = 50;       // bonus for filing before 50% of the slot is left

// Press bay: kerbside off the Xerox Shop corner (press district).
const BAY = { x: 22, z: 258 };

// Assignable stories — POIs with something actually worth filming.
const STORIES = [
  { name: 'the Dadar Terminus works', x: 790, z: -1250 },
  { name: 'the Sewri Koliwada jetty', x: 1658, z: -4212 },
  { name: 'the Backbay sea wall', x: -1916, z: -2400 },
  { name: 'the Ooru Market crush', x: 162, z: 132 },
  { name: 'the Phoenix Mill gates', x: 53, z: -3869 },
  { name: 'the Shivaji Park maidan', x: 426, z: -5632 }
];

const BRIEF_LINES = [
  '“Slot is live — get the van there and file before it closes.”',
  '“Editor wants frames, not adjectives. Drive.”',
  '“Van’s fueled, uplink’s hot. Make the picture.”'
];

const FILE_LINES = [
  '“Filed. The page leads with it.”',
  '“That is the front page. Clean work.”',
  '“Uplink took it. Good frame.”'
];

const FAIL_LINES = [
  '“Slot’s closed. Someone else got the picture.”',
  '“The van’s gone and so is the story.”',
  '“You walked away from the van? The story walked too.”'
];

export class NewsVan {
  constructor(game) {
    this.g = game;
    this.state = 'idle';        // idle | driving
    this.van = null;
    this.story = null;
    this.deadline = 0;
    this.outAt = 0;
    this.lastPhoto = null;      // last window.__lastPhoto we saw
    this.streak = 0;
    this.promptKind = null;
    this.coolUntil = 0;
    try {
      this.stats = JSON.parse(localStorage.getItem(STORE)) ||
        { runs: 0, earned: 0, best: 0, streak: 0 };
    } catch { this.stats = { runs: 0, earned: 0, best: 0, streak: 0 }; }
    this.streak = this.stats.streak || 0;
    this.lastPhoto = (typeof window !== 'undefined' && window.__lastPhoto) || null;
    this.onKey = (e) => {
      if (e.code !== 'KeyE' || !this.promptKind) return;
      if (this.promptKind === 'take') { e.preventDefault(); e.stopPropagation(); this.take(); }
    };
    if (typeof addEventListener === 'function') addEventListener('keydown', this.onKey, true);
  }

  save() { try { localStorage.setItem(STORE, JSON.stringify(this.stats)); } catch { } }

  take() {
    if (this.state !== 'idle' || performance.now() < this.coolUntil) return;
    const g = this.g;
    if (g.ride) { g.hud.toast('Come to the bay on foot to sign out the van.', 3200); return; }
    // pick the story: nearest to the bay, with a deterministic jitter by run count
    const runN = this.stats.runs || 0;
    let best = null;
    for (const s of STORIES) {
      const d2 = Math.hypot(s.x - BAY.x, s.z - BAY.z) * (1 + ((runN + STORIES.indexOf(s)) % 3) * 0.15);
      if (!best || d2 < best.d2) best = { ...s, d2 };
    }
    if (!best) { g.hud.toast('No assignments on the board right now.', 3000); return; }
    const gy = g.phys.groundY(BAY.x, g.playerPos.y + 3, BAY.z);
    const y = (Number.isFinite(gy) && gy > -1e5 ? gy : 0) + 0.5;
    const heading = Math.atan2(g.playerPos.x - BAY.x, g.playerPos.z - BAY.z);
    let v = null;
    try { v = g.spawnVehicle('minitruck', { x: BAY.x, y, z: BAY.z }, heading, 6100); } catch { }
    if (!v) { g.hud.toast('The van is out on another run right now.', 3000); return; }
    this.van = v;
    try { g.enterVehicle(v); } catch { }
    this.story = best;
    const d = Math.hypot(best.x - BAY.x, best.z - BAY.z);
    const secs = 30 + d / 9;
    this.deadline = performance.now() + secs * 1000;
    this.state = 'driving';
    this.promptKind = null;
    this.lastPhoto = (typeof window !== 'undefined' && window.__lastPhoto) || null;
    this.savedWp = g.hud.waypoint ?? undefined;
    g.hud.prompt(null, '', 'newsVan');
    g.hud.setWaypoint({ x: best.x, z: best.z });
    g.hud.setObjective(`File <b>${best.name}</b> · drive the van, frame it in photo mode [O], save [Enter]`);
    g.hud.timer(secs);
    g.hud.toast(BRIEF_LINES[Math.floor(Math.random() * BRIEF_LINES.length)], 4200);
    g.sfx?.('horn');
  }

  /** Evaluate a freshly saved photo: vantage + aim against the story. */
  photoWorks() {
    const g = this.g;
    const acts = g.acts;
    const cam = acts?.photo;
    if (!cam || !this.story) return false;
    if (g.ride !== this.van) return false; // must file from the van's uplink
    const px = cam.pos?.x, py = cam.pos?.y, pz = cam.pos?.z;
    if (!Number.isFinite(px) || !Number.isFinite(pz)) return false;
    const d = Math.hypot(this.story.x - px, this.story.z - pz);
    if (d > SHOT_RADIUS) return false;
    // aim: free-cam yaw (YXZ) — forward is (-sin yaw, -cos yaw) on the ground plane
    if (Number.isFinite(cam.yaw)) {
      const fx = -Math.sin(cam.yaw), fz = -Math.cos(cam.yaw);
      const tx = (this.story.x - px) / (d || 1), tz = (this.story.z - pz) / (d || 1);
      if (fx * tx + fz * tz < AIM_DOT) return false;
    }
    return true;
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
      g.hud.toast(`Photo filed · ₹${pay} · streak ×${this.streak}`, 4200);
      setTimeout(() => {
        g.hud.toast(FILE_LINES[Math.floor(Math.random() * FILE_LINES.length)], 4000);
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
    this.story = null;
    this.van = null;
    this.promptKind = null;
    g.hud.prompt(null, '', 'newsVan');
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
      if (now < this.coolUntil) { this.promptKind = null; g.hud.prompt(null, '', 'newsVan'); return; }
      if (g.ride) { this.promptKind = null; return; }
      if (Math.hypot(pos.x - BAY.x, pos.z - BAY.z) < PICK_RADIUS) {
        this.promptKind = 'take';
        const done = this.stats.runs ? ` · ${this.stats.runs} filed, ₹${this.stats.earned}` : '';
        g.hud.prompt(null, `[E] Sign out the news van${done}`, 'newsVan');
      } else if (this.promptKind) { this.promptKind = null; g.hud.prompt(null, '', 'newsVan'); }
      return;
    }

    // reporter left the van — grace, then the slot is given away
    if (g.ride && g.ride === this.van) this.outAt = 0;
    else {
      if (!this.outAt) this.outAt = now;
      else if ((now - this.outAt) / 1000 > ABANDON_S) { this.finish(false); return; }
    }

    if (now > this.deadline) { this.finish(false); return; }
    if (g.health <= 0) { this.finish(false); return; }

    // proximity coaching
    const d = Math.hypot(this.story.x - pos.x, this.story.z - pos.z);
    const secsLeft = Math.max(0, (this.deadline - now) / 1000);
    if (d < 220) {
      g.hud.setObjective(`File <b>${this.story.name}</b> · ${Math.round(d)} m · photo mode [O], save [Enter] · ${Math.ceil(secsLeft)}s`);
    }

    // a fresh saved photo is the proof
    const photo = (typeof window !== 'undefined' && window.__lastPhoto) || null;
    if (photo && photo !== this.lastPhoto) {
      this.lastPhoto = photo;
      if (this.photoWorks()) {
        const total = 30 + Math.hypot(this.story.x - BAY.x, this.story.z - BAY.z) / 9;
        const pay = Math.round(BASE_PAY + Math.hypot(this.story.x - BAY.x, this.story.z - BAY.z) * PER_METRE
          + (secsLeft > total * 0.5 ? FILE_EARLY : 0));
        this.finish(true, pay);
      } else {
        g.hud.toast('The editor rejects the frame — get closer to the story and shoot again.', 3600);
      }
    }
  }

  dispose() {
    if (typeof removeEventListener === 'function') removeEventListener('keydown', this.onKey, true);
    this.g.hud.prompt(null, '', 'newsVan');
  }
}

export default NewsVan;
