/**
 * BAMBai — Vehicle Wheels, Transmission, Damage, Fuel & Challan System (R4)
 * Authoritative module for vehicle dynamics, multi-speed transmission,
 * RPM physics, pothole bumper loss, refueling, garage repaints, and traffic challans.
 */

export const GEAR_RATIOS = [
  { gear: '1', minSpeed: 0, maxSpeed: 6.94, minRpm: 1000, maxRpm: 3800 },   // 0-25 km/h
  { gear: '2', minSpeed: 6.94, maxSpeed: 12.5, minRpm: 2200, maxRpm: 4000 }, // 25-45 km/h
  { gear: '3', minSpeed: 12.5, maxSpeed: 19.44, minRpm: 2400, maxRpm: 4200 },// 45-70 km/h
  { gear: '4', minSpeed: 19.44, maxSpeed: 29.17, minRpm: 2500, maxRpm: 4500 },// 70-105 km/h
  { gear: '5', minSpeed: 29.17, maxSpeed: 55.0, minRpm: 2600, maxRpm: 6800 }  // 105+ km/h
];

export function computeTransmission(speedMs, throttle = 0, isReverse = false) {
  const absSpeed = Math.abs(speedMs);

  if (isReverse || speedMs < -0.3) {
    const rpm = Math.min(5000, 1000 + (absSpeed / 8.0) * 3500);
    return { gear: 'R', rpm: Math.round(rpm), ratio: -1.2 };
  }

  if (absSpeed < 0.25) {
    const idleRpm = throttle > 0.1 ? 1200 + throttle * 4000 : 850;
    return { gear: 'N', rpm: Math.round(idleRpm), ratio: 0 };
  }

  for (const g of GEAR_RATIOS) {
    if (absSpeed <= g.maxSpeed) {
      const frac = Math.max(0, Math.min(1, (absSpeed - g.minSpeed) / (g.maxSpeed - g.minSpeed || 1)));
      const throttleBoost = throttle * 400;
      const rpm = g.minRpm + frac * (g.maxRpm - g.minRpm) + throttleBoost;
      return { gear: g.gear, rpm: Math.min(7200, Math.round(rpm)), ratio: +(g.maxRpm / 3000).toFixed(2) };
    }
  }

  // Overdrive / Top gear redline
  return { gear: '5', rpm: Math.min(7200, Math.round(5200 + (absSpeed - 29.17) * 80)), ratio: 2.2 };
}

export class VehicleSystemManager {
  constructor(game) {
    this.game = game;
    this.vehicles = new Map(); // vehicleId -> state
    this.garages = [
      { id: 'wagleGarage', name: 'Wagle MIDC Motor Works', x: 6107.4, z: -14922.9, r: 15 },
      { id: 'lowerParelGarage', name: 'Mathuradas Mill Workshop', x: 52.65, z: -3868.9, r: 12 },
      { id: 'sewriWorkshop', name: 'Sewri Koliwada Boat & Auto Works', x: 1658.48, z: -4211.57, r: 14 }
    ];
    this.colors = ['#ff5a1f', '#ffb01f', '#e53935', '#1e88e5', '#43a047', '#f5f5f5', '#212121'];
    this.challanHistory = [];
    this.lastSpeedCheck = 0;
  }

  getOrCreate(vehicle) {
    if (!vehicle) return null;
    const id = vehicle.id ?? vehicle.handle ?? Math.random();
    if (!this.vehicles.has(id)) {
      this.vehicles.set(id, {
        id,
        fuel: 1.0,               // 0.0 to 1.0 (100%)
        integrity: 1.0,          // structural integrity
        lostBumper: false,       // lost bumper from pothole impact
        nos: 1.0,                // 0.0 to 1.0 (100% Nitrous)
        nosActive: false,
        isDrifting: false,
        driftScore: 0,
        aquaplaning: false,
        color: this.colors[0],
        totalKm: 0,
        lastPotholeCheck: 0,
        isParked: false,
        stalled: false
      });
    }
    return this.vehicles.get(id);
  }

  update(dt, vehicle, playerPos) {
    if (!vehicle) return null;
    const state = this.getOrCreate(vehicle);
    const speedMs = vehicle.speed ?? 0;
    const absSpeed = Math.abs(speedMs);

    // 1. Transmission & RPM
    const trans = computeTransmission(speedMs, vehicle.controls?.throttle ?? 0, speedMs < -0.5);

    // 2. Fuel Consumption
    if (state.fuel > 0) {
      const consumption = (0.00008 + (vehicle.controls?.throttle ?? 0) * 0.00025 + (absSpeed / 40) * 0.00015) * dt;
      state.fuel = Math.max(0, state.fuel - consumption);
      state.totalKm += (absSpeed * dt) / 1000;
      if (state.fuel <= 0 && !state.stalled) {
        state.stalled = true;
        this.game?.hud?.toast?.('⚠️ Fuel empty! Vehicle sputtering to a halt.', 4000);
      }
    }

    // 3. Pothole Impact & Bumper Loss (Bypassed if airborne or surfing on water)
    const isAirborne = globalThis.__flyingCars && (vehicle.isFlying || vehicle.contacts === 0 || (vehicle.position?.y ?? 0) > 3.0);
    const isSurfing = globalThis.__waterways && ((vehicle.depth ?? 0) > 0.04 || vehicle.isSurfing);
    if (!isAirborne && !isSurfing && vehicle.inHole && absSpeed > 12.5 && !state.lostBumper) { // > 45 km/h
      state.lostBumper = true;
      state.integrity = Math.max(0.1, state.integrity - 0.22);
      this.game?.hud?.toast?.('💥 Deep pothole hit! Front bumper detached.', 3500);
      this.game?.sfx?.('crash');
    }

    // 4. Challan Law Enforcement Check (Not in international water / airspace)
    if (!isAirborne && !isSurfing) {
      this.checkChallan(absSpeed, vehicle, dt);
    }

    return {
      ...state,
      gear: trans.gear,
      rpm: trans.rpm,
      fuelPct: Math.round(state.fuel * 100),
      integrityPct: Math.round(state.integrity * 100)
    };
  }

  checkChallan(speedMs, vehicle, dt) {
    this.lastSpeedCheck += dt;
    if (this.lastSpeedCheck < 2.0) return;
    this.lastSpeedCheck = 0;

    const kmh = speedMs * 3.6;
    // Speeding in high-density urban areas (> 75 km/h in South Mumbai / market zones)
    if (kmh > 75.0 && Math.random() < 0.35) {
      this.issueChallan('Overspeeding (Speed Camera · Sion-Panvel / Dadar)', 1000);
    } else if (vehicle.integrity < 0.25 && kmh > 50.0 && Math.random() < 0.2) {
      this.issueChallan('Driving a Dangerously Damaged Vehicle', 500);
    }
  }

  issueChallan(reason, fineAmount) {
    const challan = {
      id: `ch_${Date.now()}_${Math.floor(Math.random() * 1000)}`,
      time: new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }),
      reason,
      fine: fineAmount
    };
    this.challanHistory.push(challan);

    // Notify player through HUD & Phone
    this.game?.hud?.toast?.(`🚨 Traffic Police E-Challan: ₹${fineAmount} (${reason})`, 5000);
    this.game?.addMoney?.(-fineAmount);
    console.log(`[Challan] Issued: ${reason} - ₹${fineAmount}`);
  }

  refuel(vehicle, amount = 1.0) {
    const state = this.getOrCreate(vehicle);
    if (!state) return false;
    const cost = Math.round((1.0 - state.fuel) * 110 * 35); // ₹110/L for 35L tank
    state.fuel = Math.min(1.0, state.fuel + amount);
    state.stalled = false;
    this.game?.hud?.toast?.(`⛽ Refueled 100% · ₹${cost} paid`, 3500);
    return true;
  }

  triggerNos(vehicle) {
    const state = this.getOrCreate(vehicle);
    if (!state) return false;
    if ((state.nos ?? 1.0) <= 0.1) {
      this.game?.hud?.toast?.('⚠️ Nitrous Oxide (NOS) depleted! Visit a garage to refill.', 2500);
      return false;
    }
    state.nos = Math.max(0, (state.nos ?? 1.0) - 0.25);
    state.nosActive = true;
    if (vehicle.speed) vehicle.speed = Math.min(65.0, vehicle.speed * 1.35 + 4.5);
    this.game?.hud?.toast?.(`🔥 [NITROUS BOOST] +40% Acceleration (NOS: ${Math.round(state.nos * 100)}%)`, 2000);
    this.game?.sfx?.('boost') || this.game?.audio?.play?.('boost', { vol: 0.8 });
    setTimeout(() => { state.nosActive = false; }, 2000);
    return true;
  }

  triggerDrift(vehicle) {
    const state = this.getOrCreate(vehicle);
    if (!state) return false;
    state.isDrifting = true;
    state.driftScore = (state.driftScore || 0) + 75;
    if (vehicle.tune) {
      vehicle.tune.latG = Math.max(0.55, vehicle.tune.latG * 0.72); // Break rear grip
    }
    this.game?.hud?.toast?.(`💨 [DRIFT] Handbrake slide (+75 pts) · Total: ${state.driftScore}`, 1500);
    this.game?.sfx?.('skid') || this.game?.audio?.play?.('skid', { vol: 0.65 });
    setTimeout(() => {
      state.isDrifting = false;
      if (vehicle.tune) vehicle.tune.latG = 0.95;
    }, 1200);
    return true;
  }

  repairAndRepaint(vehicle) {
    const state = this.getOrCreate(vehicle);
    if (!state) return false;
    state.integrity = 1.0;
    state.lostBumper = false;
    // Cycle color
    const nextIdx = (this.colors.indexOf(state.color) + 1) % this.colors.length;
    state.color = this.colors[nextIdx];
    this.game?.hud?.toast?.(`🔧 Garage Service: Repaired & repainted ${state.color}`, 4000);
    return true;
  }
}

export default VehicleSystemManager;

