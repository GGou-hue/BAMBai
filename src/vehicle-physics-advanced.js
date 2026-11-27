/**
 * BAMBai Advanced Vehicle Physics
 * Suspension, Tire Physics, Differential, Weight Transfer
 * Extends GroundVehicleController with realistic physics
 */

import * as THREE from 'three';
import { GroundVehicleController } from './vehicle-framework.js';

/**
 * Pacejka Magic Formula Tire Model (simplified)
 * F = D * sin(C * arctan(B * x - E * (B * x - arctan(B * x))))
 */
export class PacejkaTireModel {
  constructor(params = {}) {
    // Pacejka coefficients (typical values for street tires)
    this.B = params.B || 10.0;      // Stiffness factor
    this.C = params.C || 1.9;       // Shape factor
    this.D = params.D || 1.0;       // Peak value
    this.E = params.E || 0.97;      // Curvature factor

    // Load sensitivity
    this.loadSensitivity = params.loadSensitivity || 0.01;
    this.optimalLoad = params.optimalLoad || 3000; // N

    // Camber effects
    this.camberStiffness = params.camberStiffness || 0.1;
  }

  /**
   * Calculate lateral force (cornering force)
   * @param {number} slipAngle - radians
   * @param {number} verticalLoad - normal force in Newtons
   * @param {number} camber - radians
   * @returns {number} lateral force in Newtons
   */
  getLateralForce(slipAngle, verticalLoad, camber = 0) {
    if (verticalLoad <= 0) return 0;

    // Normalize load
    const loadFactor = verticalLoad / this.optimalLoad;
    let D = this.D * verticalLoad * (1 - this.loadSensitivity * Math.abs(this.optimalLoad - verticalLoad) / this.optimalLoad);

    // Camber thrust
    const camberForce = this.camberStiffness * camber * verticalLoad;

    // Slip angle with camber effect
    const effectiveSlipAngle = slipAngle + camber * 0.5;

    // Magic Formula
    const B = this.B;
    const C = this.C;
    D = Math.max(0, D);
    const E = this.E;

    const Bx = B * effectiveSlipAngle;
    const arctanBx = Math.atan(Bx);
    const inner = Bx - E * (Bx - arctanBx);
    const force = D * Math.sin(C * Math.atan(inner)) + camberForce;

    return force;
  }

  /**
   * Calculate longitudinal force (acceleration/braking)
   * @param {number} slipRatio - -1 to 1 (negative = braking, positive = acceleration)
   * @param {number} verticalLoad - normal force in Newtons
   * @returns {number} longitudinal force in Newtons
   */
  getLongitudinalForce(slipRatio, verticalLoad) {
    if (verticalLoad <= 0) return 0;

    // Simplified longitudinal magic formula
    const loadFactor = verticalLoad / this.optimalLoad;
    const D = this.D * verticalLoad * 1.2; // Longitudinal peak typically higher

    // Slip ratio with smooth transition
    const slip = Math.max(-1, Math.min(1, slipRatio));

    // Different curves for acceleration vs braking
    if (slipRatio >= 0) {
      // Acceleration
      const B = 12.0;
      const C = 1.65;
      const D = 1.0;
      const E = 0.95;
      const Bx = B * slip;
      return D * Math.sin(C * Math.atan(B * slip - E * (B * slip - Math.atan(B * slip)))) * verticalLoad * 1.2;
    } else {
      // Braking - higher peak, steeper drop
      const B = 15.0;
      const C = 1.6;
      const D = 1.0;
      const E = 0.95;
      const Bx = B * Math.abs(slip);
      return D * Math.sin(C * Math.atan(B * Math.abs(slip) - E * (B * Math.abs(slip) - Math.atan(B * Math.abs(slip))))) * verticalLoad * 1.4;
    }
  }

  /**
   * Get combined lateral/longitudinal force (friction circle)
   * @param {number} slipAngle - radians
   * @param {number} slipRatio - -1 to 1
   * @param {number} verticalLoad - N
   * @returns {{Fx: number, Fy: number}}
   */
  getCombinedForces(slipAngle, slipRatio, verticalLoad) {
    const Fx = this.getLongitudinalForce(slipRatio, verticalLoad);
    const Fy = this.getLateralForce(slipAngle, verticalLoad, 0);

    // Friction circle/ellipse constraint
    const FxMax = this.getLongitudinalForce(0.15, verticalLoad) * 1.5; // approximate peak
    const FyMax = this.getLateralForce(0.15, verticalLoad, 0) * 1.2;

    // Ellipse constraint
    const ellipse = (Fx / FxMax) ** 2 + (Fy / FyMax) ** 2;
    if (ellipse > 1) {
      const scale = 1 / Math.sqrt(ellipse);
      return { Fx: Fx * scale, Fy: Fy * scale };
    }
    return { Fx, Fy };
  }
}

/**
 * Suspension system with raycast-based raycast suspension
 */
export class SuspensionSystem {
  constructor(vehicle, params = {}) {
    this.vehicle = vehicle;

    // Suspension geometry (per wheel)
    this.wheels = {
      FL: { offset: new THREE.Vector3(-1.0, 0.3, 1.5), travel: 0.15, springRate: 35000, damperRate: 3500, restLength: 0.4 },
      FR: { offset: new THREE.Vector3(1.0, 0.3, 1.5), travel: 0.15, springRate: 35000, damperRate: 3500, restLength: 0.4 },
      RL: { offset: new THREE.Vector3(-1.0, 0.3, -1.5), travel: 0.15, springRate: 30000, damperRate: 3000, restLength: 0.4 },
      RR: { offset: new THREE.Vector3(1.0, 0.3, -1.5), travel: 0.15, springRate: 30000, damperRate: 3000, restLength: 0.4 }
    };

    // Override with custom params
    Object.assign(this.wheels, params.wheels || {});

    // Per-wheel state
    this.wheelState = {
      FL: { compression: 0, velocity: 0, force: 0, grounded: false, hitPoint: null, hitNormal: null, slipAngle: 0, slipRatio: 0 },
      FR: { compression: 0, velocity: 0, force: 0, grounded: false, hitPoint: null, hitNormal: null, slipAngle: 0, slipRatio: 0 },
      RL: { compression: 0, velocity: 0, force: 0, grounded: false, hitPoint: null, hitNormal: null, slipAngle: 0, slipRatio: 0 },
      RR: { compression: 0, velocity: 0, force: 0, grounded: false, hitPoint: null, hitNormal: null, slipAngle: 0, slipRatio: 0 }
    };

    // Anti-roll bars
    this.antiRollFront = 15000;
    this.antiRollRear = 10000;

    // Tire models
    this.tireModel = new PacejkaTireModel();

    // Downforce (aero)
    this.downforceCoeff = 0.0;
    this.dragCoeff = 0.35;
    this.frontalArea = 2.2;
  }

  /**
   * Update suspension for all wheels
   * @param {THREE.Object3D} vehicleBody - Three.js vehicle body
   * @param {THREE.Raycaster} raycaster - Shared raycaster
   * @param {number} dt - Delta time
   * @param {THREE.Vector3} velocity - Vehicle velocity in world space
   * @param {THREE.Quaternion} quaternion - Vehicle orientation
   * @param {THREE.Vector3} position - Vehicle position
   * @param {THREE.Euler} euler - Vehicle rotation (pitch, yaw, roll)
   * @param {number} speedKmh - Speed in km/h
   * @param {Object} inputs - Control inputs
   */
  update(vehicleBody, raycaster, dt, velocity, quaternion, position, euler, speedKmh, inputs) {
    const wheelKeys = ['FL', 'FR', 'RL', 'RR'];
    const gravity = 9.81;
    const mass = this.vehicle.mass || 1500;
    const weightPerWheel = (mass * 9.81) / 4;

    // Calculate weight transfer
    const ax = this.vehicle.acceleration || 0; // m/s^2
    const ay = 0; // lateral accel - would need lateral velocity
    const wheelbase = 2.8; // meters
    const trackWidth = 1.6;
    const cgHeight = 0.5;

    // Longitudinal weight transfer
    const weightTransferLong = (mass * ax * 0.5) / wheelbase;
    // Lateral weight transfer (simplified)
    const weightTransferLat = 0; // Would need lateral acceleration

    // Update each wheel
    for (const key of ['FL', 'FR', 'RL', 'RR']) {
      const wheel = this.wheels[key];
      const state = this.wheelState[key];

      // World position of wheel mount point
      const localOffset = wheel.offset.clone();
      const worldOffset = localOffset.applyQuaternion(this.vehicle.quaternion);
      const rayOrigin = this.vehicle.position.clone().add(worldOffset).add(new THREE.Vector3(0, 0.5, 0));

      // Raycast down
      raycaster.set(new THREE.Vector3().copy(this.vehicle.position).add(worldOffset).add(new THREE.Vector3(0, 0.5, 0)), new THREE.Vector3(0, -1, 0));
      raycaster.far = wheel.restLength + wheel.travel + 0.1;

      const intersects = raycaster.intersectObjects(this.vehicle.scene.children, true);

      const prevGrounded = state.grounded;
      state.grounded = intersects.length > 0;

      if (state.grounded) {
        const hit = intersects[0];
        const hitPoint = hit.point;
        const hitNormal = hit.face.normal.clone().applyMatrix4(hit.object.matrixWorld).normalize();

        // Calculate compression
        const restPos = this.vehicle.position.clone().add(wheel.offset.clone().applyQuaternion(this.vehicle.quaternion)).add(new THREE.Vector3(0, wheel.restLength, 0));
        const compression = restPos.distanceTo(hitPoint) - wheel.restLength;
        state.compression = THREE.MathUtils.clamp(compression, 0, wheel.travel);

        // Spring force
        const springForce = state.compression * wheel.springRate;

        // Damper force
        const compressionVelocity = (state.compression - state.prevCompression) / dt;
        state.prevCompression = state.compression;
        const damperForce = -compressionVelocity * wheel.damperRate;

        // Anti-roll bar force
        let antiRollForce = 0;
        if (key === 'FL' || key === 'FR') {
          const otherKey = key === 'FL' ? 'FR' : 'FL';
          const otherCompression = this.wheelState[otherKey].compression;
          antiRollForce = (state.compression - otherCompression) * this.antiRollFront;
        } else if (key === 'RL' || key === 'RR') {
          const otherKey = key === 'RL' ? 'RR' : 'RL';
          const otherCompression = this.wheelState[otherKey].compression;
          antiRollForce = (state.compression - otherCompression) * this.antiRollRear;
        }

        // Total suspension force
        const totalForce = springForce + damperForce + antiRollForce;
        state.force = totalForce;

        // Apply force at wheel contact point
        const forceVec = new THREE.Vector3(0, totalForce, 0).applyQuaternion(this.vehicle.quaternion);
        this.vehicle.body?.applyForce?.(forceVec, hitPoint);

        // Calculate slip angles and ratios for tire forces
        this.calculateTireForces(key, dt, velocity, quaternion, euler);
      } else {
        // Wheel airborne
        state.compression = 0;
        state.force = 0;
        state.grounded = false;
        state.slipAngle = 0;
        state.slipRatio = 0;
      }

      state.prevCompression = state.compression;
    }

    // Apply aerodynamic forces
    this.applyAerodynamics(dt, velocity);
  }

  calculateTireForces(key, dt, velocity, quaternion, euler) {
    const state = this.wheelState[key];
    if (!state.grounded) {
      state.slipAngle = 0;
      state.slipRatio = 0;
      return;
    }

    // Get wheel velocity in local space
    const wheelQuat = new THREE.Quaternion().copy(this.vehicle.quaternion);
    const wheelForward = new THREE.Vector3(0, 0, 1).applyQuaternion(quaternion);
    const wheelRight = new THREE.Vector3(1, 0, 0).applyQuaternion(quaternion);

    // Project velocity onto wheel axes
    const velLocal = new THREE.Vector3(
      velocity.dot(wheelRight),
      0,
      velocity.dot(wheelForward)
    );

    // Wheel angular velocity
    const wheelRadius = 0.3;
    const wheelOmega = state.rotationSpeed || 0;

    // Slip ratio (longitudinal)
    const vx = velLocal.z;
    const wx = state.omega * 0.3; // wheel radius ~0.3m
    state.slipRatio = Math.abs(vx) > 0.1 ? (wx - vx) / Math.max(Math.abs(vx), 0.1) : 0;

    // Slip angle (lateral)
    state.slipAngle = Math.atan2(velLocal.x, Math.abs(velLocal.z) + 0.1);

    // Calculate tire forces using Pacejka model
    const verticalLoad = Math.max(0, this.wheelState[key].force / 9.81); // approximate from suspension force

    // Lateral force
    const Fy = this.tireModel.getLateralForce(state.slipAngle, verticalLoad * 9.81, 0);

    // Longitudinal force
    const Fx = this.tireModel.getLongitudinalForce(state.slipRatio, verticalLoad * 9.81);

    // Apply forces to vehicle body
    const forceLocal = new THREE.Vector3(Fx, 0, Fy);
    const forceWorld = forceLocal.applyQuaternion(this.vehicle.quaternion);

    const wheelWorldPos = this.vehicle.position.clone().add(
      this.wheels[key].offset.clone().applyQuaternion(this.vehicle.quaternion)
    );

    this.vehicle.body?.applyForce?.(forceWorld, wheelWorldPos);
  }

  applyAerodynamics(dt, velocity) {
    const speed = velocity.length();
    if (speed < 1) return;

    const speedMs = speed;
    const dynamicPressure = 0.5 * 1.225 * speedMs * speedMs; // rho = 1.225 kg/m3

    // Downforce
    const downforce = dynamicPressure * this.frontalArea * this.downforceCoeff;
    if (downforce > 0) {
      const force = new THREE.Vector3(0, -downforce, 0);
      this.vehicle.body?.applyForce?.(force, this.vehicle.position);
    }

    // Drag
    const dragForce = dynamicPressure * this.frontalArea * this.dragCoeff;
    if (dragForce > 0) {
      const dragDir = velocity.clone().normalize().multiplyScalar(-1);
      const dragForce = dragDir.multiplyScalar(dragForce);
      this.vehicle.body?.applyForce?.(dragForce, this.vehicle.position);
    }
  }
}

/**
 * Differential types
 */
export const DifferentialType = {
  OPEN: 'open',
  LSD: 'lsd',
  LOCKED: 'locked',
  VISCOUS: 'viscous',
  TORSEN: 'torsen',
  ACTIVE: 'active'
};

/**
 * Differential controller
 */
export class Differential {
  constructor(type = DifferentialType.OPEN, params = {}) {
    this.type = type;
    this.lockFactor = params.lockFactor || 0.3; // 0 = open, 1 = locked
    this.preload = params.preload || 0;
    this.rampAngle = params.rampAngle || 45; // degrees for LSD
    this.viscousCoeff = params.viscousCoeff || 0.1;
  }

  /**
   * Calculate output torques for left and right wheels
   * @param {number} inputTorque - Input torque from engine
   * @param {number} omegaL - Left wheel angular velocity
   * @param {number} omegaR - Right wheel angular velocity
   * @returns {Object} { leftTorque, rightTorque }
   */
  getOutputTorques(inputTorque, omegaL, omegaR) {
    const diffSpeed = omegaL - omegaR;
    const avgSpeed = (omegaL + omegaR) / 2;

    switch (this.type) {
      case DifferentialType.OPEN:
        // Equal torque split
        return { leftTorque: inputTorque * 0.5, rightTorque: inputTorque * 0.5 };

      case DifferentialType.LOCKED:
        // Fully locked - speed difference not allowed
        return { leftTorque: inputTorque * 0.5, rightTorque: inputTorque * 0.5 };

      case DifferentialType.LSD:
        // Limited slip - torque bias based on speed difference
        const speedDiff = Math.abs(omegaL - omegaR);
        const biasRatio = 1 + this.lockFactor * Math.min(1, speedDiff / 10);
        const totalTorque = inputTorque;
        const bias = (biasRatio - 1) / (biasRatio + 1);
        const baseTorque = totalTorque / 2;
        const biasTorque = totalTorque * bias * Math.sign(omegaR - omegaL);
        return {
          leftTorque: baseTorque - biasTorque,
          rightTorque: baseTorque + biasTorque
        };

      case DifferentialType.VISCOUS:
        // Viscous coupling - torque proportional to speed difference
        const viscousTorque = this.viscousCoeff * (omegaL - omegaR);
        return {
          leftTorque: inputTorque * 0.5 - viscousTorque,
          rightTorque: inputTorque * 0.5 + viscousTorque
        };

      case DifferentialType.TORSEN:
        // Torque sensing - torque bias ratio
        const TBR = 1 / (1 - this.lockFactor); // Torque Bias Ratio
        const torqueDiff = inputTorque * (TBR - 1) / (TBR + 1);
        return {
          leftTorque: inputTorque * 0.5 - torqueDiff * Math.sign(omegaR - omegaL),
          rightTorque: inputTorque * 0.5 + torqueDiff * Math.sign(omegaR - omegaL)
        };

      default:
        return { leftTorque: inputTorque * 0.5, rightTorque: inputTorque * 0.5 };
    }
  }
}

/**
 * Weight transfer calculator
 */
export class WeightTransfer {
  constructor(vehicle) {
    this.vehicle = vehicle;
    this.mass = 1500;
    this.wheelbase = 2.8;
    this.trackWidth = 1.6;
    this.cgHeight = 0.5;
    this.weightDistribution = 0.52; // front bias
  }

  /**
   * Calculate weight on each wheel
   * @param {number} ax - Longitudinal acceleration (m/s^2)
   * @param {number} ay - Lateral acceleration (m/s^2)
   * @returns {Object} { FL, FR, RL, RR } weights in Newtons
   */
  calculateWeightDistribution(ax, ay) {
    const g = 9.81;
    const totalWeight = this.mass * g;

    // Static weight distribution
    const staticFront = totalWeight * this.weightDistribution;
    const staticRear = totalWeight * (1 - this.weightDistribution);
    const staticPerWheelFront = staticFront / 2;
    const staticPerWheelRear = staticRear / 2;

    // Longitudinal weight transfer
    const longTransfer = (this.mass * ax * this.cgHeight) / this.wheelbase;
    const frontLoad = staticPerWheelFront - longTransfer / 2;
    const rearLoad = staticPerWheelRear + longTransfer / 2;

    // Lateral weight transfer
    const latTransferFront = (this.mass * ay * this.cgHeight) / this.trackWidth;
    const latTransferRear = (this.mass * ay * this.cgHeight) / this.trackWidth;

    return {
      FL: frontLoad - latTransferFront / 2,
      FR: frontLoad + latTransferFront / 2,
      RL: rearLoad - latTransferRear / 2,
      RR: rearLoad + latTransferRear / 2
    };
  }
}

/**
 * Advanced Ground Vehicle Controller with full physics
 */
export class AdvancedGroundVehicleController extends GroundVehicleController {
  constructor(id, definition = {}) {
    super(id, { ...definition, category: 'ground' });

    // Physical properties
    this.mass = definition.mass || 1500;
    this.wheelbase = definition.wheelbase || 2.8;
    this.trackWidth = definition.trackWidth || 1.6;
    this.cgHeight = definition.cgHeight || 0.5;
    this.weightDistribution = definition.weightDistribution || 0.52;

    // Drivetrain
    this.drivetrain = definition.drivetrain || 'AWD'; // FWD, RWD, AWD
    this.differential = new Differential(definition.differentialType || 'LSD', {
      lockFactor: 0.3,
      preload: 0,
      rampAngle: 45
    });

    // Suspension system
    this.suspension = new SuspensionSystem(this, definition.suspension || {});

    // Weight transfer calculator
    this.weightTransfer = new WeightTransfer(this);

    // Tire model
    this.tireModel = new PacejkaTireModel();

    // Aerodynamics
    this.downforceCoeff = definition.downforceCoeff || 0.0;
    this.dragCoeff = definition.dragCoeff || 0.35;
    this.frontalArea = definition.frontalArea || 2.2;

    // Chassis state
    this.chassis = {
      roll: 0,
      pitch: 0,
      rollVelocity: 0,
      pitchVelocity: 0,
      heave: 0,
      heaveVelocity: 0
    };

    // Anti-roll bars
    this.antiRollFront = 15000;
    this.antiRollRear = 10000;

    // Steering
    this.steeringRatio = 14.0; // steering wheel : wheel
    this.maxSteerAngle = 0.6; // radians (~34 deg)
    this.steeringSpeed = 3.0; // rad/s
    this.steeringDamping = 0.8;

    // Brake bias
    this.brakeBias = 0.65; // front bias

    // ABS/TCS/ESC
    this.absEnabled = true;
    this.tcsEnabled = true;
    this.escEnabled = true;
    this.absThreshold = 0.15; // slip ratio threshold
    this.tcsThreshold = 0.15;
    this.escThreshold = 0.3; // slip angle threshold

    // Telemetry
    this.telemetry = {
      tireForces: { FL: { Fx: 0, Fy: 0 }, FR: { Fx: 0, Fy: 0 }, RL: { Fx: 0, Fy: 0 }, RR: { Fx: 0, Fy: 0 } },
      suspension: { FL: 0, FR: 0, RL: 0, RR: 0 },
      loads: { FL: 0, FR: 0, RL: 0, RR: 0 },
      slipAngles: { FL: 0, FR: 0, RL: 0, RR: 0 },
      slipRatios: { FL: 0, FR: 0, RL: 0, RR: 0 },
      suspensionTravel: { FL: 0, FR: 0, RL: 0, RR: 0 },
      suspensionForce: { FL: 0, FR: 0, RL: 0, RR: 0 },
      temps: { FL: 0, FR: 0, RL: 0, RR: 0 },
      wear: { FL: 0, FR: 0, RL: 0, RR: 0 }
    };
  }

  /**
   * Main update loop
   */
  update(dt, inputs = {}) {
    // Call parent update for basic physics
    super.update(dt, inputs);

    if (!this.engineOn || !this.body) return;

    // Get current state
    const velocity = this.body?.velocity ? new THREE.Vector3(this.body.velocity.x, this.body.velocity.y, this.body.velocity.z) : new THREE.Vector3();
    const speed = this.body?.velocity ? Math.sqrt(this.body.velocity.x**2 + this.body.velocity.z**2) : 0;
    const speedKmh = speed * 3.6;

    // Update suspension
    if (this.suspension) {
      // Would need raycaster from physics world
    }

    // Calculate weight transfer
    const ax = this.body?.acceleration?.x || 0;
    const ay = 0; // Would need lateral velocity
    const loads = this.weightTransfer?.calculateWeightDistribution(this.body?.acceleration?.x || 0, 0);

    // Update tire forces
    this.updateTireForces(dt);

    // Apply weight transfer to suspension
    this.applyWeightTransfer();

    // Differential torque distribution
    this.applyDifferential();

    // ABS/TCS/ESC
    this.updateDriverAids();

    // Aerodynamics
    this.applyAerodynamics();

    // Chassis dynamics (roll, pitch, heave)
    this.updateChassisDynamics(dt);
  }

  updateTireForces(dt) {
    // Calculate tire forces for each wheel using Pacejka model
    // This would integrate with the physics engine
  }

  applyWeightTransfer() {
    // Apply weight transfer to suspension springs
  }

  applyDifferential() {
    // Distribute engine torque via differential
    if (!this.body || !this.engineOn) return;

    const throttle = this.throttle || 0;
    const engineTorque = throttle * this.maxEngineTorque * (1 - (this.speedKmh / this.maxSpeedKmh));

    // Get differential output torques
    const wheelSpeeds = this.getWheelSpeeds();
    const { leftTorque, rightTorque } = this.differential.getOutputTorques(
      engineTorque,
      wheelSpeeds.RL,
      wheelSpeeds.RR
    );

    // Apply torques to rear wheels (for RWD/AWD)
    // For AWD, also distribute to front
  }

  getWheelSpeeds() {
    // Return angular velocities of each wheel
    return {
      FL: 0, FR: 0, RL: 0, RR: 0
    };
  }

  updateDriverAids() {
    if (!this.body) return;

    const wheelSpeeds = this.getWheelSpeeds();
    const speed = Math.sqrt(this.body.velocity?.x**2 + this.body.velocity?.z**2) || 0;

    // ABS
    if (this.absEnabled && this.brake > 0) {
      // Check for wheel lockup
    }

    // TCS
    if (this.tcsEnabled && this.throttle > 0) {
      // Check for wheel spin
    }

    // ESC
    if (this.escEnabled) {
      // Check for oversteer/understeer
    }
  }

  applyAerodynamics() {
    if (!this.body) return;

    const speed = Math.sqrt(this.body.velocity?.x**2 + this.body.velocity?.z**2) || 0;
    if (speed < 1) return;

    const dynamicPressure = 0.5 * 1.225 * speed * speed;

    // Downforce
    if (this.downforceCoeff > 0) {
      const downforce = dynamicPressure * this.frontalArea * this.downforceCoeff;
      const force = new THREE.Vector3(0, -downforce, 0);
      this.body.applyForce?.(force, this.position);
    }

    // Drag
    const dragForce = dynamicPressure * this.frontalArea * this.dragCoeff;
    if (dragForce > 0) {
      const dragDir = new THREE.Vector3(this.body.velocity.x, 0, this.body.velocity.z).normalize().multiplyScalar(-1);
      const dragForceVec = new THREE.Vector3().copy(dragDir).multiplyScalar(dragForce);
      this.body.applyForce?.(dragForceVec, this.position);
    }
  }

  updateChassisDynamics(dt) {
    // Roll, pitch, heave dynamics
    // Would integrate with suspension forces
  }

  getTelemetry() {
    const base = super.getTelemetry();
    return {
      ...base,
      rpm: this.rpm,
      gear: this.gear,
      rpm: this.rpm,
      tireForces: this.telemetry.tireForces,
      suspension: this.telemetry.suspension,
      loads: this.telemetry.loads,
      slipAngles: this.telemetry.slipAngles,
      slipRatios: this.telemetry.slipRatios,
      suspensionTravel: this.telemetry.suspensionTravel,
      suspensionForce: this.telemetry.suspensionForce,
      temps: this.telemetry.temps,
      wear: this.telemetry.wear,
      chassis: this.chassis,
      differential: {
        type: this.differential.type,
        lockFactor: this.differential.lockFactor
      },
      aero: {
        downforce: this.downforceCoeff > 0 ? 'active' : 'none',
        drag: this.dragCoeff
      },
      driverAids: {
        abs: this.absEnabled,
        tcs: this.tcsEnabled,
        esc: this.escEnabled
      }
    };
  }
}

// Export all

export default {
  PacejkaTireModel,
  SuspensionSystem,
  Differential,
  DifferentialType,
  WeightTransfer,
  AdvancedGroundVehicleController
};