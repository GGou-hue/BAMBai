/**
 * BAMBai Rotorcraft Simulation Subsystem
 * Helicopter aerodynamics: collective lift, cyclic pitch/roll, tail rotor anti-torque,
 * ground effect, vortex ring state (VRS), and emergency autorotation.
 */

import { RotorcraftController } from './vehicle-framework.js';

export const HELIPADS = [
  { id: 'helipad_lower_parel', name: 'Lower Parel Pinnacle Helipad', x: 1200, y: 145, z: -3200, radius: 14 },
  { id: 'helipad_backbay_tower', name: 'Backbay Heights Helipad', x: 450, y: 110, z: -5600, radius: 12 },
  { id: 'helipad_police_hq', name: 'Mumbai Police HQ Helipad', x: 800, y: 65, z: -4800, radius: 15 },
  { id: 'helipad_mumbai_high', name: 'Mumbai High Platform Rig 1 Helipad', x: -9500, y: 35, z: -1500, radius: 18 },
  { id: 'helipad_nhava_sheva', name: 'JNPA Port Authority Helipad', x: 7400, y: 28, z: -4100, radius: 16 }
];

export class HelicopterFlightModel {
  constructor(controller) {
    this.controller = controller;
    this.vortexRingState = false;
    this.inGroundEffect = true;
    this.autorotating = false;
    this.rotorBladeCount = 4;
    this.bladeChopFrequencyHz = 0;
  }

  update(dt, inputs = {}) {
    if (!this.controller) return;

    // Check autorotation status (unpowered descent)
    if (!this.controller.engineOn && this.controller.altitude > 5) {
      this.autorotating = true;
      // Airflow keeps rotor spinning during descent
      const descentSpeed = Math.abs(this.controller.verticalSpeedMps);
      this.controller.rotorRpm = Math.min(380, this.controller.rotorRpm + descentSpeed * 15 * dt);
    } else {
      this.autorotating = false;
    }

    // Call base rotorcraft updates
    this.controller.update(dt, inputs);

    // Calculate Blade Chop Frequency: (RPM * Blades) / 60
    this.bladeChopFrequencyHz = (this.controller.rotorRpm * this.rotorBladeCount) / 60;

    // Ground effect detection
    this.inGroundEffect = this.controller.altitude < 14;

    // Vortex Ring State (VRS) detection:
    // Occurs when descent rate > 8 m/s with low horizontal airspeed (< 25 km/h) and power applied
    const isHighSinkRate = this.controller.verticalSpeedMps < -8.0;
    const isLowForwardSpeed = this.controller.speedKmh < 25;
    if (isHighSinkRate && isLowForwardSpeed && this.controller.collective > 0.4) {
      this.vortexRingState = true;
      // In VRS, rotor loses lift, buffeting occurs
      this.controller.verticalSpeedMps -= 6.0 * dt; // Sink rate worsens!
      this.controller.rotation.roll += (Math.random() - 0.5) * 0.15; // Buffeting
    } else {
      this.vortexRingState = false;
    }

    // Check proximity to designated helipads
    this.detectHelipadProximity();
  }

  detectHelipadProximity() {
    let nearestPad = null;
    let minDistance = Infinity;

    for (const pad of HELIPADS) {
      const d = Math.hypot(this.controller.position.x - pad.x, this.controller.position.z - pad.z);
      if (d < minDistance) {
        minDistance = d;
        nearestPad = pad;
      }
    }

    const onPad = nearestPad && minDistance < nearestPad.radius && Math.abs(this.controller.altitude - nearestPad.y) < 2.5;
    return {
      nearestPad,
      distance: minDistance,
      onPad: !!onPad
    };
  }

  getTelemetry() {
    const padStatus = this.detectHelipadProximity();
    return {
      altitudeMeters: Math.round(this.controller.altitude),
      verticalSpeedMps: Number(this.controller.verticalSpeedMps.toFixed(1)),
      rotorRpm: Math.round(this.controller.rotorRpm),
      bladeChopHz: Math.round(this.bladeChopFrequencyHz),
      inGroundEffect: this.inGroundEffect,
      vortexRingState: this.vortexRingState,
      autorotating: this.autorotating,
      nearestHelipad: padStatus.nearestPad?.name || 'None',
      onHelipad: padStatus.onPad
    };
  }
}

