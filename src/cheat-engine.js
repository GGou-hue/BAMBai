/**
 * BAMBai Cheat Alias Layer
 * ------------------------
 * The engine (vendor/game.js) ships its own complete cheat system on
 * Game.I.cheats: typed codes, the backquote cheat box and the phone-dialer
 * all go through it. This module must NEVER replace Game.I.cheats — doing so
 * broke the phone dialer (it calls Game.I.cheats.run(name)).
 *
 * What this layer does:
 *  - restores EVERY cheat code the game has ever advertised, mapping each one
 *    onto the closest real engine effect (no fake spawns that do nothing),
 *  - answers codes this build cannot honour with an honest toast,
 *  - accepts codes from all three entry points: typed keys, the backquote
 *    cheat box, and the phone dialer (main.js patches Game.I.cheats.run),
 *  - exposes window.__cheats with run() and execute().
 *
 * Real engine codes: BRO CASH CLEAR SILKBOARD CALM RAIN FLOOD SUN MIDNIGHT
 * DAWN TANKER AUTO BULLET ARSENAL CHAPPAL MOON DOSA COWS UNCLE COMEFLYWITHME
 * WATERWAYS SEAWAYS
 */

const ENGINE_CODES = new Set([
  'BRO', 'CASH', 'CLEAR', 'SILKBOARD', 'CALM', 'RAIN', 'FLOOD', 'SUN',
  'MIDNIGHT', 'DAWN', 'TANKER', 'AUTO', 'BULLET', 'ARSENAL', 'CHAPPAL',
  'MOON', 'DOSA', 'COWS', 'UNCLE', 'COMEFLYWITHME', 'WATERWAYS', 'SEAWAYS'
]);

const FLY_MSG = 'Closest thing to flight in this build: FLYING CARS — accelerate and pull back to take off';

// Codes promised for a future aviation/marine phase — no such models or
// physics exist in this build. Kept as an empty map: every advertised code
// now maps onto a real effect above instead of a silent dead end.
const NOT_IN_BUILD = {};

export class CheatEngine {
  constructor(gameInstance = null) {
    this.game = gameInstance;
    this.history = [];
    this.isOpen = false;

    // Every code the game has ever advertised, mapped onto real engine effects.
    this.aliases = {
      // money / health / wanted
      PAISAPAISA: { msg: 'Paisa paisa! ₹50,000 in your pocket', run: (g) => g.addMoney(50000) },
      HEALME: {
        msg: 'Healed! Full health and armour',
        run: (g, c) => { g.health = 1; g.hud.setHealth(1); c.armour = 1; c.hud.setArmour(1); }
      },
      WANTEDZERO: { msg: 'Scene cleared', run: (g) => g.police.clear() },
      // weather / time
      MONSOON: {
        msg: 'Monsoon! The sky opens up',
        run: (g) => { const w = g.weather; w.targetRain = 1; w.storm = true; w.cloud = Math.max(w.cloud, 0.8); }
      },
      CLEARSKY: { msg: 'Sun! Clear sun', run: (g) => g.cheats.run('SUN') },
      // flight-themed codes → the engine's flying-cars mode (real flight!)
      COPTER: { msg: `COPTER → ${FLY_MSG}`, run: (g) => g.cheats.run('COMEFLYWITHME') },
      NEWSBIRD: { msg: `NEWSBIRD → ${FLY_MSG}`, run: (g) => g.cheats.run('COMEFLYWITHME') },
      JETSET: { msg: `JETSET → ${FLY_MSG}`, run: (g) => g.cheats.run('COMEFLYWITHME') },
      CARGOWINGS: { msg: `CARGOWINGS → ${FLY_MSG}`, run: (g) => g.cheats.run('COMEFLYWITHME') },
      BAMBAISKY: { msg: `BAMBAISKY → ${FLY_MSG}`, run: (g) => g.cheats.run('COMEFLYWITHME') },
      // marine-themed codes → the engine's cars-on-water mode
      SEAPLANE: { msg: 'SEAPLANE → WATERWAYS! Cars surf on water with folding hydrofoils', run: (g) => g.cheats.run('WATERWAYS') },
      OCEANKING: { msg: 'OCEANKING → WATERWAYS! The harbour route is open', run: (g) => g.cheats.run('WATERWAYS') },
      KOLIBOAT: {
        msg: "KOLIBOAT! A Koli trawler bobs in at the water's edge",
        run: (g) => {
          const p = g.playerPos;
          let best = null;
          for (let r = 10; r <= 90 && !best; r += 16) {
            for (let a = 0; a < 12; a++) {
              const ang = (a / 12) * Math.PI * 2;
              const x = p.x + Math.sin(ang) * r, z = p.z + Math.cos(ang) * r;
              const wl = g.phys.waterLevel(x, z, p.y + 2);
              // waterLevel returns GROUND HEIGHT on dry land — a bare
              // `> 0` test false-positives and beaches the boat. Real water
              // returns the surface: sea .05 / lake -.55; drains -1; land
              // -Infinity or terrain >= query height.
              if (wl > -1 && wl < 0.5) { best = { x, z, y: wl }; break; }
            }
          }
          const at = best || { x: p.x, z: p.z, y: p.y };
          return g.spawnVehicle('boat', { x: at.x, y: at.y + 0.3, z: at.z }, g.playerHeading, 7);
        }
      },
      TRAWLER: { msg: 'TRAWLER → KOLIBOAT! A Koli trawler bobs in at the water\'s edge', run: (g) => g.cheats.run('KOLIBOAT') },
      SPEEDBOAT: {
        msg: 'SPEEDBOAT! A racing hull screams in at the water\'s edge',
        run: (g) => {
          const p = g.playerPos;
          let best = null;
          for (let r = 10; r <= 90 && !best; r += 16) {
            for (let a = 0; a < 12; a++) {
              const ang = (a / 12) * Math.PI * 2;
              const x = p.x + Math.sin(ang) * r, z = p.z + Math.cos(ang) * r;
              const wl = g.phys.waterLevel(x, z, p.y + 2);
              // same water test as KOLIBOAT: real water reads sea .05 /
              // lake -.55 / drain -1; dry land reads terrain height.
              if (wl > -1 && wl < 0.5) { best = { x, z, y: wl }; break; }
            }
          }
          const at = best || { x: p.x, z: p.z, y: p.y };
          return g.spawnVehicle('speedboat', { x: at.x, y: at.y + 0.3, z: at.z }, g.playerHeading, 7);
        }
      },
      RACER: { msg: 'RACER → SPEEDBOAT! A racing hull screams in at the water\'s edge', run: (g) => g.cheats.run('SPEEDBOAT') },
      TUGMASTER: { msg: 'TUGMASTER → WATERWAYS! Harbour tugs salute you', run: (g) => g.cheats.run('WATERWAYS') },
      SEALINK: { msg: 'SEALINK → WATERWAYS! Cars drive on water — your sea link, Bambai style', run: (g) => g.cheats.run('WATERWAYS') },
      // rides
      BLACKGOLD: { msg: 'BLACKGOLD! Oil tanker rolling in', run: (g) => g.cheats.run('TANKER') },
      SPEEDDEMON: { msg: 'SPEEDDEMON! Bullet thump thump — fastest ride on two wheels', run: (g) => g.cheats.run('BULLET') },
      WHEELS: { msg: 'WHEELS! A sedan keys-in near you', run: (g) => g.spawnVehicle('sedan', g.playerPos, g.playerHeading, 7) },
      NOS: {
        msg: 'NOS bottle strapped on — hold SHIFT in any vehicle for the surge',
        run: (g) => { try { g.wheels?.triggerNos?.(g.ride || g.player?.vehicle); } catch { /* wheels may not be ready */ } }
      },
      // gravity / fun
      FLYBOY: { msg: 'Moon! Moon gravity', run: (g) => g.cheats.run('MOON') },
      SKYFALL: {
        msg: 'Skyfall! 150 m up — parachute deployed, land like a pro',
        run: (g) => {
          try { g.exitVehicle?.(); } catch { /* not in a vehicle */ }
          const pl = g.player;
          if (!pl?.vel) return;
          const p = g.playerPos;
          pl.teleport({ x: p.x, y: 150, z: p.z }, g.playerHeading, true);
          pl.grounded = false; pl.air = 0.5; pl.vel.y = -2; // force airborne state
          g.tickers.add((dt) => {
            if (!pl.active || pl.grounded || pl.vehicle) return true; // auto-remove on landing
            if (pl.vel.y < -10) pl.vel.y = -10;
            const hs = Math.hypot(pl.vel.x, pl.vel.z);
            if (hs > 4) { pl.vel.x *= 0.94; pl.vel.z *= 0.94; }
            return false;
          });
        }
      }
    };
    this.keyBuffer = '';
    this.lastKeyAt = 0;
    this.#bindKeys();
    this.#hookCheatBox();
  }

  /** Typed codes, mirroring the engine's own guards (and skipping its cheat box). */
  #bindKeys() {
    if (typeof addEventListener !== 'function') return;
    addEventListener('keydown', (t) => {
      const g = this.game;
      if (t.repeat || !/^Key[A-Z]$/.test(t.code) || this.isOpen) return;
      if (t.target?.closest?.('.nu-cheatbox')) return; // the engine box handles its own input
      if (!g || g.paused || g.locked || t.ctrlKey || t.metaKey || t.altKey) return;
      const a = t.target;
      if (a && (a.tagName === 'INPUT' || a.tagName === 'TEXTAREA' || a.isContentEditable)) return;
      const now = performance.now();
      if (now - this.lastKeyAt > 2000) this.keyBuffer = '';
      this.lastKeyAt = now;
      this.keyBuffer = (this.keyBuffer + t.code.slice(3)).slice(-16);
      const aliasHit = Object.keys(this.aliases).find((code) => code.length >= 4 && this.keyBuffer.endsWith(code));
      const ghostHit = !aliasHit && Object.keys(NOT_IN_BUILD).find((code) => code.length >= 4 && this.keyBuffer.endsWith(code));
      if (aliasHit || ghostHit) {
        this.keyBuffer = '';
        const code = aliasHit || ghostHit;
        setTimeout(() => (aliasHit ? this.fire(code) : this.execute(code)), 60);
      }
    }, true);
  }

  /** Backquote cheat box: engine only knows its own Tx codes — accept ours too. */
  #hookCheatBox() {
    if (typeof addEventListener !== 'function') return;
    addEventListener('keydown', (e) => {
      if ((e.code !== 'Enter' && e.code !== 'NumpadEnter') || !e.target?.closest?.('.nu-cheatbox')) return;
      const code = String(e.target.value ?? '').toUpperCase().replace(/[^A-Z]/g, '');
      if (!this.aliases[code] && !NOT_IN_BUILD[code]) return;
      setTimeout(() => {
        this.execute(code);
        const box = document.querySelector('.nu-cheatbox');
        if (box) box.dispatchEvent(new KeyboardEvent('keydown', { code: 'Escape', bubbles: true }));
      }, 0);
    }, true);
  }

  /** Fire an alias cheat with the same toast + cheated-flag treatment as the engine. */
  fire(code) {
    const g = this.game;
    const alias = this.aliases[code];
    if (!alias || !g) return false;
    try {
      alias.run(g, g.combat);
    } catch (err) {
      console.log('[CheatEngine] alias failed:', err?.message || err);
      return false;
    }
    if (g.combat) g.combat.cheated = true;
    const save = g.story?.save;
    if (save) { save.cheated = true; g.story.persist?.(); }
    g.hud?.beat?.('Cheat activated', alias.msg, 'info');
    return true;
  }

  /**
   * Run a cheat by name: real engine codes first, then aliases, then an
   * honest "not in this build" answer. Never throws.
   */
  run(rawCommand) {
    const res = this.execute(rawCommand);
    return res.success;
  }

  execute(rawCommand) {
    const g = this.game;
    if (!rawCommand || typeof rawCommand !== 'string') return { success: false, msg: 'Invalid command' };
    const code = rawCommand.trim().toUpperCase().replace(/[^A-Z]/g, '');
    this.history.push(code);

    // 1. the engine's own cheats — delegate so toast/save handling stays canonical
    if (ENGINE_CODES.has(code)) {
      if (g?.cheats?.run) {
        const ok = g.cheats.run(code);
        return { success: ok, command: code, message: ok ? `Cheat Activated: ${code}` : 'Cheat failed' };
      }
      return { success: false, command: code, message: 'Engine cheat system not ready yet' };
    }

    // 2. alias codes with real effects
    if (this.aliases[code]) {
      const ok = this.fire(code);
      return { success: ok, command: code, message: ok ? `Cheat Activated: ${code} — ${this.aliases[code].msg}` : 'Cheat failed' };
    }

    // 3. codes this build honestly cannot honour
    if (NOT_IN_BUILD[code]) {
      const msg = `${code}: this build of Bambai has no ${NOT_IN_BUILD[code]} yet — no aircraft or marine models exist. Try COMEFLYWITHME (flying cars), AUTO, BULLET or TANKER for a ride.`;
      this.notify(msg, 'error');
      return { success: false, command: code, message: msg };
    }

    const msg = `Unknown cheat: ${code}`;
    this.notify(msg, 'error');
    return { success: false, command: code, message: msg };
  }

  notify(text, type = 'info') {
    const g = this.game;
    if (g?.hud?.toast) g.hud.toast(text);
    else if (typeof window !== 'undefined' && window.__game?.hud?.toast) window.__game.hud.toast(text);
    else console.log(`[CheatEngine] [${type.toUpperCase()}] ${text}`);
  }

  toggleConsole() {
    this.isOpen = !this.isOpen;
    return this.isOpen;
  }

  getRegisteredCheats() {
    const list = [...ENGINE_CODES].map((code) => ({ code, description: 'Engine cheat (typed, cheat box or phone dialer)' }));
    for (const [code, info] of Object.entries(this.aliases)) list.push({ code, description: info.msg });
    for (const [code, what] of Object.entries(NOT_IN_BUILD)) list.push({ code, description: `Not in this build — no ${what} in the game` });
    return list;
  }
}

export const defaultCheatEngine = new CheatEngine();
