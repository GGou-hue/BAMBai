/**
 * BAMBai Fixed-Wing Aviation Simulation Subsystem
 * Aerodynamics model: lift/drag polar, takeoff roll, rotation (Vr), stall regime,
 * flaps deflection, landing gear aerodynamics, and Instrument Landing System (ILS).
 */

import { FixedWingController } from './vehicle-framework.js';

export const RUNWAYS = [
  {
    id: 'runway_juhu_08_26',
    name: 'Juhu Aerodrome Runway 08/26',
    headingDeg: 80,
    lengthMeters: 1140,
    threshold: { x: -2850, y: 8, z: 1200 },
    touchdownZone: { x: -2600, y: 8, z: 1250 },
    elevationMeters: 8,
    ilsFrequency: 109.5
  },
  {
    id: 'runway_csmi_09_27',
    name: 'CSMI Airport Runway 09/27',
    headingDeg: 90,
    lengthMeters: 3440,
    threshold: { x: -850, y: 15, z: 2450 },
    touchdownZone: { x: -450, y: 15, z: 2450 },
    elevationMeters: 15,
    ilsFrequency: 110.3
  }
];

export class AirplaneFlightModel {
  constructor(controller) {
    this.controller = controller;
    this.isStalling = false;
    this.angleOfAttackDeg = 0;
    this.ilsAligned = false;
    this.glideslopeDeviation = 0; // -1 to 1 (below to above 3-deg slope)
    this.localizerDeviation = 0;  // -1 to 1 (left to right of centerline)
  }

  update(dt, inputs = {}) {
    if (!this.controller) return;

    // Run base controller physics update
    this.controller.update(dt, inputs);

    // Calculate approximate angle of attack (alpha)
    const pitchDeg = (this.controller.rotation.pitch * 180) / Math.PI;
    const flightPathAngleDeg = this.controller.speedKmh > 10 ?
      (Math.atan2(this.controller.climbRateMps, this.controller.speedKmh / 3.6) * 180) / Math.PI : 0;
    this.angleOfAttackDeg = pitchDeg - flightPathAngleDeg;

    // Stall condition: speed below stall speed OR alpha > 16 degrees
    const flapStallReduction = (this.controller.flaps / 30) * 12; // Flaps lower stall speed
    const effectiveStallSpeed = this.controller.stallSpeedKmh - flapStallReduction;

    if (this.controller.airborne && (this.controller.speedKmh < effectiveStallSpeed || this.angleOfAttackDeg > 18)) {
      this.isStalling = true;
      // Nose drops automatically during stall
      this.controller.rotation.pitch -= 0.6 * dt;
      this.controller.climbRateMps = -15.0;
    } else {
      this.isStalling = false;
    }

    // Evaluate ILS approach guidance
    this.updateILSGuidance();
  }

  updateILSGuidance() {
    let nearestRunway = null;
    let minDistance = Infinity;

    for (const rwy of RUNWAYS) {
      const d = Math.hypot(this.controller.position.x - rwy.touchdownZone.x, this.controller.position.z - rwy.touchdownZone.z);
      if (d < minDistance) {
        minDistance = d;
        nearestRunway = rwy;
      }
    }

    if (!nearestRunway || minDistance > 8000) {
      this.ilsAligned = false;
      this.glideslopeDeviation = 0;
      this.localizerDeviation = 0;
      return null;
    }

    // Standard 3-degree glide slope: Altitude = Distance * tan(3 deg)
    const idealAltitude = nearestRunway.elevationMeters + (minDistance * Math.tan((3.0 * Math.PI) / 180));
    const altDiff = this.controller.altitude - idealAltitude;
    this.glideslopeDeviation = Math.max(-1, Math.min(1, altDiff / 80));

    // Localizer (heading deviation from runway centerline)
    const rwyHeadingRad = (nearestRunway.headingDeg * Math.PI) / 180;
    const dx = this.controller.position.x - nearestRunway.touchdownZone.x;
    const dz = this.controller.position.z - nearestRunway.touchdownZone.z;
    const lateralDist = -Math.sin(rwyHeadingRad) * dz + Math.cos(rwyHeadingRad) * dx;
    this.localizerDeviation = Math.max(-1, Math.min(1, lateralDist / 200));

    this.ilsAligned = Math.abs(this.glideslopeDeviation) < 0.25 && Math.abs(this.localizerDeviation) < 0.25;

    return {
      runway: nearestRunway.name,
      distanceMeters: Math.round(minDistance),
      glideslope: Number(this.glideslopeDeviation.toFixed(2)),
      localizer: Number(this.localizerDeviation.toFixed(2)),
      aligned: this.ilsAligned
    };
  }

  getTelemetry() {
    const ils = this.updateILSGuidance();
    return {
      airspeedKnots: Math.round(this.controller.speedKnots),
      airspeedKmh: Math.round(this.controller.speedKmh),
      altitudeFeet: Math.round(this.controller.altitude * 3.28084),
      altitudeMeters: Math.round(this.controller.altitude),
      climbRateMps: Number(this.controller.climbRateMps.toFixed(1)),
      flapsDegrees: this.controller.flaps,
      gearDown: this.controller.landingGear,
      airborne: this.controller.airborne,
      stalling: this.isStalling,
      aoaDegrees: Number(this.angleOfAttackDeg.toFixed(1)),
      ils
    };
  }
}

