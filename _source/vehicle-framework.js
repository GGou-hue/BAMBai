/**
 * BAMBai Unified Vehicle & Physics Framework
 * Provides base class VehicleController and specialized subclasses for:
 *  - GroundVehicleController (cars, bikes, rickshaws, trucks)
 *  - RotorcraftController (helicopters)
 *  - FixedWingController (propeller planes, jets)
 *  - WatercraftController (speedboats, fishing trawlers, patrol boats)
 *  - HeavyVesselController (cargo container ships, oil tankers)
 */

export class VehicleController {
  constructor(id, definition = {}) {
    this.id = id;
    this.name = definition.name || 'Generic Vehicle';
    this.category = definition.category || 'ground'; // ground | rotorcraft | fixed_wing | watercraft | heavy_vessel
    this.mesh = definition.mesh || null;
    this.body = definition.body || null; // Rapier rigid body reference

    // Physical state
    this.position = { x: 0, y: 0, z: 0 };
    this.rotation = { pitch: 0, yaw: 0, roll: 0 };
    this.velocity = { x: 0, y: 0, z: 0 };
    this.speedKmh = 0;
    this.speedKnots = 0;

    // Vehicle condition
    this.health = 100;
    this.maxHealth = 100;
    this.fuel = 100; // 0 - 100%
    this.fuelBurnRate = definition.fuelBurnRate || 0.05; // % per second at full throttle
    this.engineOn = false;
    this.lightsOn = false;
    this.driver = null;

    // Control inputs (-1 to 1)
    this.throttle = 0;
    this.steering = 0;
    this.brake = 0;

    // Camera config
    this.cameraMode = 'chase'; // chase | cockpit | cinematic
    this.cameraOffset = definition.cameraOffset || { x: 0, y: 2.5, z: -6.0 };
  }

  startEngine() {
    if (this.health > 0 && this.fuel > 0) {
      this.engineOn = true;
      return true;
    }
    return false;
  }

  stopEngine() {
    this.engineOn = false;
    this.throttle = 0;
  }

  enter(characterId) {
    this.driver = characterId;
    this.startEngine();
  }

  exit() {
    const prev = this.driver;
    this.driver = null;
    this.throttle = 0;
    this.brake = 1.0;
    return prev;
  }

  applyDamage(amount) {
    this.health = Math.max(0, this.health - amount);
    if (this.health <= 0) {
      this.stopEngine();
    }
    return this.health;
  }

  repair() {
    this.health = this.maxHealth;
    this.fuel = 100;
  }

  update(dt, inputs = {}) {
    if (this.driver && this.engineOn) {
      this.fuel = Math.max(0, this.fuel - (Math.abs(inputs.throttle || 0) * this.fuelBurnRate * dt));
      if (this.fuel <= 0) {
        this.stopEngine();
      }
    }
  }

  getTelemetry() {
    return {
      id: this.id,
      name: this.name,
      category: this.category,
      speedKmh: Math.round(this.speedKmh),
      speedKnots: Math.round(this.speedKnots),
      health: Math.round(this.health),
      fuel: Math.round(this.fuel),
      engineOn: this.engineOn,
      driver: this.driver,
      position: { ...this.position },
      rotation: { ...this.rotation }
    };
  }
}

/**
 * Ground Vehicle: Cars, Bikes, Autos, Trucks
 */
export class GroundVehicleController extends VehicleController {
  constructor(id, definition = {}) {
    super(id, { ...definition, category: 'ground' });
    this.maxSpeedKmh = definition.maxSpeedKmh || 140;
    this.acceleration = definition.acceleration || 25; // m/s^2 equivalent
    this.brakingPower = definition.brakingPower || 40;
    this.turnRate = definition.turnRate || 1.8;
    this.driftMultiplier = definition.driftMultiplier || 1.0;
    this.handbrake = false;
    this.gear = 1;
    this.rpm = 800;
  }

  update(dt, inputs = {}) {
    super.update(dt, inputs);
    this.throttle = inputs.throttle || 0;
    this.steering = inputs.steering || 0;
    this.brake = inputs.brake || 0;
    this.handbrake = !!inputs.handbrake;

    if (!this.engineOn) {
      this.speedKmh = Math.max(0, this.speedKmh - 15 * dt);
      this.rpm = 0;
      return;
    }

    // Acceleration & braking integration
    if (this.throttle > 0) {
      const accelFactor = (1 - (this.speedKmh / this.maxSpeedKmh));
      this.speedKmh += this.throttle * this.acceleration * accelFactor * dt * 3.6;
    } else if (this.throttle < 0) {
      // Reverse
      this.speedKmh = Math.max(-30, this.speedKmh + this.throttle * (this.acceleration * 0.4) * dt * 3.6);
    } else {
      // Coasting friction
      this.speedKmh *= Math.pow(0.96, dt * 60);
    }

    if (this.brake > 0) {
      const sign = Math.sign(this.speedKmh);
      this.speedKmh -= sign * this.brake * this.brakingPower * dt * 3.6;
      if (Math.sign(this.speedKmh) !== sign) this.speedKmh = 0;
    }

    if (this.handbrake) {
      this.speedKmh *= Math.pow(0.85, dt * 60);
      this.rotation.yaw += this.steering * this.turnRate * 1.5 * dt;
    } else {
      this.rotation.yaw += this.steering * (this.speedKmh / this.maxSpeedKmh) * this.turnRate * dt;
    }

    // GTA Cheat COMEFLYWITHME: Flight aerodynamics & altitude
    if (globalThis.__flyingCars) {
      if (this.speedKmh > 15 && (this.handbrake || inputs.pitch > 0.1 || this.brake > 0.2)) {
        this.isFlying = true;
      }
      if (this.isFlying) {
        const pitchCmd = inputs.pitch !== undefined ? inputs.pitch : (this.handbrake ? 0.6 : (this.brake > 0 ? 0.4 : 0));
        this.rotation.pitch += (pitchCmd * 1.5 - (this.throttle > 0.8 ? 0.25 : 0)) * dt;
        this.rotation.roll += -this.steering * 1.2 * dt;
        this.rotation.yaw += this.steering * 1.4 * dt;
        const climbRate = (this.rotation.pitch * (this.speedKmh / 3.6) * 0.9) + (this.throttle > 0 ? 4.0 : -2.0);
        this.position.y = Math.max(0, (this.position.y || 0) + climbRate * dt);
        this.altitude = this.position.y;
      }
    } else {
      this.isFlying = false;
    }

    // GTA Cheat WATERWAYS / SEAWAYS: Amphibious water surfing
    if (globalThis.__waterways) {
      this.isSurfing = ((this.position.y || 0) <= 0.6);
      if (this.isSurfing) {
        this.hydrofoilAngle = Math.PI * 0.45; // 4 wheels folded horizontal
        this.position.y = Math.max(0.15, this.position.y || 0.15);
      } else {
        this.hydrofoilAngle = 0;
      }
    } else {
      this.isSurfing = false;
      this.hydrofoilAngle = 0;
    }

    this.speedKnots = this.speedKmh * 0.539957;
    this.rpm = 800 + Math.min(6500, Math.abs(this.speedKmh) * 55);
  }
}

/**
 * Rotorcraft: Civilian, News, Police, Cargo & Navy Helicopters
 */
export class RotorcraftController extends VehicleController {
  constructor(id, definition = {}) {
    super(id, { ...definition, category: 'rotorcraft' });
    this.maxSpeedKmh = definition.maxSpeedKmh || 260;
    this.collective = 0; // 0 to 1 (vertical thrust)
    this.cyclicPitch = 0; // -1 to 1 (forward / backward tilt)
    this.cyclicRoll = 0; // -1 to 1 (left / right bank)
    this.tailRotorYaw = 0; // -1 to 1 (rudder pedals)

    this.rotorRpm = 0;
    this.targetRotorRpm = 450;
    this.altitude = 0; // meters above ground/water
    this.radarAltitude = 0;
    this.verticalSpeedMps = 0;
    this.groundEffectFactor = 1.0;
  }

  update(dt, inputs = {}) {
    super.update(dt, inputs);
    this.collective = inputs.collective !== undefined ? inputs.collective : (inputs.throttle || 0);
    this.cyclicPitch = inputs.pitch || 0;
    this.cyclicRoll = inputs.roll || 0;
    this.tailRotorYaw = inputs.yaw || (inputs.steering || 0);

    // Spool rotor RPM
    if (this.engineOn) {
      this.rotorRpm = Math.min(this.targetRotorRpm, this.rotorRpm + 120 * dt);
    } else {
      this.rotorRpm = Math.max(0, this.rotorRpm - 60 * dt);
    }

    const rpmRatio = this.rotorRpm / this.targetRotorRpm;

    // Ground effect boost when within 1 rotor diameter (~12m)
    this.groundEffectFactor = this.altitude < 12 ? (1.0 + (12 - this.altitude) * 0.035) : 1.0;

    // Vertical lift calculation
    const liftForce = (this.collective - 0.5) * 18.0 * rpmRatio * this.groundEffectFactor;
    this.verticalSpeedMps = (this.verticalSpeedMps * 0.92) + (liftForce * dt);
    this.altitude = Math.max(0, this.altitude + this.verticalSpeedMps * dt);
    this.position.y = this.altitude;

    // Pitch & forward flight
    this.rotation.pitch = this.cyclicPitch * 0.35 * rpmRatio;
    this.rotation.roll = -this.cyclicRoll * 0.40 * rpmRatio;
    this.rotation.yaw += this.tailRotorYaw * 1.6 * rpmRatio * dt;

    const forwardThrust = -this.rotation.pitch * 65.0 * rpmRatio;
    this.speedKmh = Math.max(0, Math.min(this.maxSpeedKmh, this.speedKmh + forwardThrust * dt * 3.6));
    if (Math.abs(this.rotation.pitch) < 0.05) {
      this.speedKmh *= Math.pow(0.95, dt * 60); // aerodynamic drag in hover
    }
    this.speedKnots = this.speedKmh * 0.539957;
  }
}

/**
 * Fixed-Wing Aircraft: Propeller planes, business jets, cargo planes
 */
export class FixedWingController extends VehicleController {
  constructor(id, definition = {}) {
    super(id, { ...definition, category: 'fixed_wing' });
    this.maxSpeedKmh = definition.maxSpeedKmh || 450;
    this.stallSpeedKmh = definition.stallSpeedKmh || 95;
    this.takeoffSpeedKmh = definition.takeoffSpeedKmh || 130;

    this.flaps = 0; // 0, 15, 30 deg
    this.landingGear = true;
    this.pitchLadder = 0; // degrees
    this.rollAngle = 0;
    this.altitude = 0;
    this.climbRateMps = 0;
    this.airborne = false;
  }

  toggleLandingGear() {
    this.landingGear = !this.landingGear;
    return this.landingGear;
  }

  setFlaps(notch) {
    this.flaps = Math.max(0, Math.min(30, notch));
  }

  update(dt, inputs = {}) {
    super.update(dt, inputs);
    this.throttle = Math.max(0, inputs.throttle || 0);
    const elevator = inputs.pitch || 0;
    const aileron = inputs.roll || 0;
    const rudder = inputs.yaw || (inputs.steering || 0);

    // Engine thrust & forward acceleration
    if (this.engineOn) {
      const thrustAccel = this.throttle * 14.0 * (1 - (this.speedKmh / this.maxSpeedKmh));
      const dragFactor = this.landingGear ? 1.25 : 1.0;
      this.speedKmh = Math.max(0, this.speedKmh + (thrustAccel - (0.02 * this.speedKmh * dragFactor)) * dt * 3.6);
    } else {
      this.speedKmh = Math.max(0, this.speedKmh - 12 * dt);
    }

    this.speedKnots = this.speedKmh * 0.539957;

    // Aerodynamic control authority requires airspeed
    const dynamicPressure = Math.min(1.0, this.speedKmh / this.takeoffSpeedKmh);

    if (this.speedKmh > this.takeoffSpeedKmh && elevator > 0.15) {
      this.airborne = true;
    }

    if (this.airborne) {
      // Stall check
      if (this.speedKmh < this.stallSpeedKmh) {
        this.climbRateMps = -18.0; // Stall dive
        this.rotation.pitch = -0.4;
      } else {
        this.rotation.pitch += elevator * 1.2 * dynamicPressure * dt;
        this.rotation.roll += -aileron * 2.0 * dynamicPressure * dt;
        this.rotation.yaw += rudder * 0.8 * dynamicPressure * dt;

        // Coordinated turn from banking
        this.rotation.yaw += -this.rotation.roll * 0.5 * dt;

        this.climbRateMps = this.rotation.pitch * (this.speedKmh / 3.6) * 0.8;
      }

      this.altitude = Math.max(0, this.altitude + this.climbRateMps * dt);
      if (this.altitude <= 0) {
        this.altitude = 0;
        this.airborne = false;
        this.landingGear = true;
      }
    } else {
      // Ground roll on runway
      this.rotation.pitch = 0;
      this.rotation.roll = 0;
      this.rotation.yaw += rudder * 0.9 * dt;
      this.altitude = 0;
    }

    this.position.y = this.altitude;
  }
}

/**
 * Watercraft: Speedboats, Fishing Trawlers, Police Patrol Crafts
 */
export class WatercraftController extends VehicleController {
  constructor(id, definition = {}) {
    super(id, { ...definition, category: 'watercraft' });
    this.maxSpeedKnots = definition.maxSpeedKnots || 38;
    this.acceleration = definition.acceleration || 4.5;
    this.rudderAngle = 0;
    this.turnRate = definition.turnRate || 0.9;
    this.bowRiseAngle = 0; // Pitch up as boat planes
    this.waterDraft = definition.waterDraft || 1.2; // meters below waterline
  }

  update(dt, inputs = {}) {
    super.update(dt, inputs);
    this.throttle = inputs.throttle || 0;
    this.rudderAngle = inputs.steering || 0;

    if (!this.engineOn) {
      this.speedKnots = Math.max(0, this.speedKnots - 3.5 * dt);
      this.bowRiseAngle *= 0.9;
      return;
    }

    if (this.throttle > 0) {
      this.speedKnots = Math.min(this.maxSpeedKnots, this.speedKnots + this.throttle * this.acceleration * dt);
    } else if (this.throttle < 0) {
      this.speedKnots = Math.max(-8, this.speedKnots + this.throttle * (this.acceleration * 0.5) * dt);
    } else {
      this.speedKnots *= Math.pow(0.92, dt * 60);
    }

    // Planing hydrodynamic lift raises bow at mid-high throttle
    this.bowRiseAngle = (this.speedKnots / this.maxSpeedKnots) * 0.15;
    this.rotation.pitch = this.bowRiseAngle;

    // Rudder turn with slight banking into turn
    this.rotation.yaw += this.rudderAngle * this.turnRate * (this.speedKnots / this.maxSpeedKnots) * dt;
    this.rotation.roll = -this.rudderAngle * 0.08 * (this.speedKnots / this.maxSpeedKnots);

    this.speedKmh = this.speedKnots * 1.852;
  }
}

/**
 * Heavy Marine Vessel: Container Ships, Coastal Oil Tankers, Passenger Ferries
 */
export class HeavyVesselController extends VehicleController {
  constructor(id, definition = {}) {
    super(id, { ...definition, category: 'heavy_vessel' });
    this.maxSpeedKnots = definition.maxSpeedKnots || 18;
    this.tonnage = definition.tonnage || 45000; // metric tons
    this.stoppingDistanceMeters = definition.stoppingDistanceMeters || 350;
    this.rudderAngle = 0;
    this.bowThrusterPower = 0; // -1 to 1 for tight dock maneuvering
  }

  setBowThruster(val) {
    this.bowThrusterPower = Math.max(-1, Math.min(1, val));
  }

  update(dt, inputs = {}) {
    super.update(dt, inputs);
    this.throttle = inputs.throttle || 0;
    this.rudderAngle = inputs.steering || 0;
    if (inputs.bowThruster !== undefined) {
      this.setBowThruster(inputs.bowThruster);
    }

    if (!this.engineOn) {
      this.speedKnots = Math.max(0, this.speedKnots - 0.25 * dt); // High hydrodynamic inertia
      return;
    }

    // High inertia slow acceleration and deceleration
    const enginePower = (this.throttle * 0.65) * (1 - (this.speedKnots / this.maxSpeedKnots));
    this.speedKnots = Math.max(-4, Math.min(this.maxSpeedKnots, this.speedKnots + enginePower * dt));

    // Slow rudder response with bow thruster assist
    const turnEff = (this.speedKnots / this.maxSpeedKnots) * 0.18 + (this.bowThrusterPower * 0.25);
    this.rotation.yaw += (this.rudderAngle * 0.15 + this.bowThrusterPower * 0.2) * dt;

    this.speedKmh = this.speedKnots * 1.852;
  }
}

