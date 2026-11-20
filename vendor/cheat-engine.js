/**
 * BAMBai Cheat Engine & Console Subsystem
 * Triggered via tilde (~) key or in-game smartphone dialer.
 * Provides case-insensitive cheat codes for vehicle spawning, weather overrides,
 * wanted level manipulation, wallet funds, and player state restoration.
 */

import { defaultSpawner, CANONICAL_SPAWN_NODES } from './vehicle-spawner.js';

export class CheatEngine {
  constructor(gameInstance = null) {
    this.game = gameInstance;
    this.history = [];
    this.isOpen = false;
    this.cheatList = {
      SKYFALL: { desc: 'Teleport player high into the sky over Mumbai', handler: () => this.handleSkyfall() },
      NEWSBIRD: { desc: 'Spawn news broadcast helicopter with searchlight', handler: () => this.spawnVehicle('helicopter_news') },
      COPTER: { desc: 'Spawn civilian helicopter', handler: () => this.spawnVehicle('helicopter_civilian') },
      JETSET: { desc: 'Spawn private executive business jet at runway', handler: () => this.spawnVehicle('plane_private_jet') },
      CARGOWINGS: { desc: 'Spawn heavy cargo aeroplane', handler: () => this.spawnVehicle('plane_cargo') },
      SEAPLANE: { desc: 'Spawn amphibious seaplane in Backbay', handler: () => this.spawnVehicle('plane_seaplane') },
      OCEANKING: { desc: 'Spawn 280m container ship in shipping channel', handler: () => this.spawnVehicle('ship_container') },
      BLACKGOLD: { desc: 'Spawn coastal oil tanker in port channel', handler: () => this.spawnVehicle('ship_oil_tanker') },
      SPEEDDEMON: { desc: 'Spawn high-speed offshore powerboat', handler: () => this.spawnVehicle('boat_speedboat') },
      KOLIBOAT: { desc: 'Spawn traditional Koli fishing boat', handler: () => this.spawnVehicle('boat_fishing_trawler') },
      TUGMASTER: { desc: 'Spawn heavy harbour tugboat', handler: () => this.spawnVehicle('boat_tug') },
      CLEARSKY: { desc: 'Clear weather and bright sunshine', handler: () => this.setWeather('sunny') },
      MONSOON: { desc: 'Heavy Mumbai torrential monsoon downpour', handler: () => this.setWeather('monsoon') },
      HEALME: { desc: 'Restore player & vehicle health and fuel to 100%', handler: () => this.heal() },
      PAISAPAISA: { desc: 'Add ₹50,000 cash to player wallet', handler: () => this.addCash(50000) },
      WANTEDZERO: { desc: 'Clear all police pursuit stars', handler: () => this.setWanted(0) },
      WANTEDFIVE: { desc: 'Trigger 5-star maximum police pursuit', handler: () => this.setWanted(5) },
      FLYBOY: { desc: 'Toggle low-gravity hover glide mode', handler: () => this.toggleFlight() },
      COMEFLYWITHME: { desc: 'Convert ground cars into flying cars with aerodynamic lift and jet contrails', handler: () => this.toggleFlyingCars() },
      WATERWAYS: { desc: 'Amphibious car surfing on water with folding hydrofoil wheels', handler: () => this.toggleWaterways() },
      SEAWAYS: { desc: 'Amphibious car surfing on water (Vice City classic)', handler: () => this.toggleWaterways() }
    };
  }

  toggleConsole() {
    this.isOpen = !this.isOpen;
    return this.isOpen;
  }

  execute(rawCommand) {
    if (!rawCommand || typeof rawCommand !== 'string') return { success: false, msg: 'Invalid command' };
    const cleanCmd = rawCommand.trim().toUpperCase();
    this.history.push(cleanCmd);

    const cheat = this.cheatList[cleanCmd];
    if (cheat) {
      const res = cheat.handler();
      const msg = `Cheat Activated: ${cleanCmd} — ${cheat.desc}`;
      this.notify(msg, 'success');
      return { success: true, command: cleanCmd, message: msg, result: res };
    } else {
      const msg = `Unknown cheat: ${cleanCmd}`;
      this.notify(msg, 'error');
      return { success: false, command: cleanCmd, message: msg };
    }
  }

  notify(text, type = 'info') {
    if (typeof window !== 'undefined' && window.__game?.hud?.toast) {
      window.__game.hud.toast(text);
    } else {
      console.log(`[CheatEngine] [${type.toUpperCase()}] ${text}`);
    }
  }

  handleSkyfall() {
    const p = this.getPlayerPosition();
    const skyPos = { x: p.x, y: 1500, z: p.z };
    if (this.game?.player) {
      this.game.player.position.set(skyPos.x, skyPos.y, skyPos.z);
    }
    return skyPos;
  }

  spawnVehicle(typeId) {
    const playerPos = this.getPlayerPosition();
    const vehicle = defaultSpawner.spawn(typeId, playerPos);
    return vehicle;
  }

  setWeather(type) {
    if (this.game?.weather) {
      if (type === 'monsoon') {
        this.game.weather.setRain?.(1.0);
        this.game.weather.setStorm?.(true);
      } else {
        this.game.weather.setRain?.(0.0);
        this.game.weather.setStorm?.(false);
      }
    }
    return { weather: type };
  }

  heal() {
    if (this.game?.player) {
      this.game.player.health = 100;
      this.game.player.stamina = 100;
    }
    if (this.game?.activeVehicle) {
      this.game.activeVehicle.repair?.();
    }
    return { healed: true };
  }

  addCash(amount) {
    if (this.game?.storyState) {
      const current = this.game.storyState.getWallet?.() || 0;
      this.game.storyState.setWallet?.(current + amount);
    }
    return { cashAdded: amount };
  }

  setWanted(stars) {
    if (this.game?.policeSystem) {
      this.game.policeSystem.wantedLevel = stars;
    }
    return { wantedLevel: stars };
  }

  toggleFlight() {
    return { flightModeToggled: true };
  }

  toggleFlyingCars() {
    globalThis.__flyingCars = !globalThis.__flyingCars;
    const active = globalThis.__flyingCars;
    if (this.game?.hud?.toast) {
      this.game.hud.toast(active ? '✈️ CHEAT: COMEFLYWITHME — Flying cars active! Pull back to fly' : '✈️ Flying cars disabled', 3500);
    }
    return {
      flyingCars: active,
      message: active ? 'Flying cars enabled! Accelerate and pull back (Space/S/Down) to take off.' : 'Flying cars disabled.'
    };
  }

  toggleWaterways() {
    globalThis.__waterways = !globalThis.__waterways;
    const active = globalThis.__waterways;
    if (this.game?.hud?.toast) {
      this.game.hud.toast(active ? '🌊 CHEAT: WATERWAYS — Cars drive on water! Hydrofoils deployed' : '🌊 Cars on water disabled', 3500);
    }
    return {
      waterways: active,
      message: active ? 'Water surfing enabled! Wheels fold horizontally into hydrofoils on water.' : 'Water surfing disabled.'
    };
  }

  getPlayerPosition() {
    if (this.game?.player?.position) {
      return {
        x: this.game.player.position.x || 0,
        y: this.game.player.position.y || 0,
        z: this.game.player.position.z || 0
      };
    }
    return { ...CANONICAL_SPAWN_NODES.BANDRA_BANDSTAND };
  }

  getRegisteredCheats() {
    return Object.entries(this.cheatList).map(([code, info]) => ({
      code,
      description: info.desc
    }));
  }
}

export const defaultCheatEngine = new CheatEngine();

