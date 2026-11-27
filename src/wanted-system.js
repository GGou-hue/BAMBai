/**
 * BAMBai Wanted System - 5-Star Police AI
 * GTA-style wanted level system with escalating police response
 */

export class WantedSystem {
  constructor(game) {
    this.game = game;
    this.wantedLevel = 0; // 0-5 stars
    this.maxStars = 5;
    this.wantedTimer = 0;
    this.wantedDecayRate = 0.02; // stars per second decay
    this.wantedCooldown = 0;
    this.wantedCooldownRate = 0.5; // seconds before wanted can increase again

    this.crimeTypes = {
      hit_and_run: { stars: 1, cooldown: 30 },
      speeding: { stars: 1, cooldown: 10 },
      reckless_driving: { stars: 2, cooldown: 20 },
      hit_pedestrian: { stars: 2, cooldown: 30 },
      vehicle_theft: { stars: 2, cooldown: 60 },
      assault: { stars: 3, cooldown: 60 },
      shooting: { stars: 3, cooldown: 45 },
      killing_pedestrian: { stars: 3, cooldown: 60 },
      killing_cop: { stars: 4, cooldown: 120 },
      vehicle_theft_cop: { stars: 3, cooldown: 60 },
      destruction_property: { stars: 2, cooldown: 30 },
      explosives: { stars: 4, cooldown: 60 },
      terrorism: { stars: 5, cooldown: 300 },
      bank_robbery: { stars: 4, cooldown: 180 },
      gang_territory: { stars: 2, cooldown: 60 }
    };

    this.policeResponse = {
      1: { patrolCars: 1, helicopter: false, roadblocks: false, accuracy: 0.3, aggression: 0.3 },
      2: { patrolCars: 2, helicopter: false, roadblocks: true, accuracy: 0.45, aggression: 0.5 },
      3: { patrolCars: 3, helicopter: true, roadblocks: true, accuracy: 0.6, aggression: 0.7 },
      4: { patrolCars: 4, helicopter: true, roadblocks: true, accuracy: 0.75, aggression: 0.85 },
      5: { patrolCars: 6, helicopter: 2, roadblocks: true, accuracy: 0.9, aggression: 1.0 }
    };

    this.crimes = [];
    this.maxCrimes = 10;

    this.activePolice = new Map();
    this.policeVehicles = [];
    this.roadblocks = [];
    this.helicopters = [];

    this.policeSpawns = [
      { x: 800, y: 65, z: -4800, name: 'Police HQ' },
      { x: 800, y: 65, z: -4800, name: 'Police HQ Helipad' },
      { x: 1850, y: 0, z: -5800, name: 'Gateway Anchorage' },
      { x: 2100, y: 0, z: -6400, name: 'Sassoon Dock' },
      { x: 4200, y: 0, z: -1100, name: 'Mankhurd-Vashi Creek Channel' },
      { x: -9200, y: 0, z: -1600, name: 'Mumbai High Offshore' }
    ];

    this.onWantedLevelChange = null;
    this.onCrimeCommitted = null;
  }

  reportCrime(type, details = {}) {
    const crime = this.crimeTypes[type];
    if (!crime) return false;

    const now = typeof performance !== 'undefined' ? performance.now() : Date.now();
    this.crimes.push({ type, stars: crime.stars, time: now, ...details });
    if (this.crimes.length > this.maxCrimes) {
      this.crimes.shift();
    }

    if (this.wantedCooldown <= 0) {
      const target = Math.min(this.maxStars, Math.max(this.wantedLevel, crime.stars));
      this.setWantedLevel(target);
      this.wantedCooldown = this.wantedCooldownRate;
      this.wantedTimer = crime.cooldown;
    }

    if (this.game?.police?.addHeat) {
      try {
        this.game.police.addHeat(crime.stars, details.reason || type);
      } catch {}
    }

    this.onCrimeCommitted?.({ type, ...crime, ...details });
    return true;
  }

  setWantedLevel(stars) {
    const clamped = Math.max(0, Math.min(this.maxStars, Math.round(stars)));
    if (clamped === this.wantedLevel) return;
    const prev = this.wantedLevel;
    this.wantedLevel = clamped;
    if (clamped === 0) {
      this.wantedTimer = 0;
      this.game?.police?.clear?.();
    }
    this.onWantedLevelChange?.(clamped, prev);
  }

  clearWanted() {
    this.setWantedLevel(0);
    this.wantedCooldown = 0;
    this.crimes = [];
  }

  getResponseProfile() {
    if (this.wantedLevel <= 0) {
      return { patrolCars: 0, helicopter: false, roadblocks: false, accuracy: 0, aggression: 0 };
    }
    return this.policeResponse[this.wantedLevel] || this.policeResponse[1];
  }

  update(dt = 0) {
    if (this.wantedCooldown > 0) {
      this.wantedCooldown = Math.max(0, this.wantedCooldown - dt);
    }
    if (this.wantedLevel > 0 && this.wantedTimer > 0) {
      this.wantedTimer = Math.max(0, this.wantedTimer - dt);
      if (this.wantedTimer <= 0) {
        this.setWantedLevel(this.wantedLevel - 1);
        if (this.wantedLevel > 0) {
          this.wantedTimer = 15;
        }
      }
    }
  }
}

export default WantedSystem;
