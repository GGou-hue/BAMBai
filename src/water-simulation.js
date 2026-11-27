/**
 * BAMBai Maritime Physics & Ocean Surface Simulation
 * Gerstner wave simulation, 4-point hull buoyancy solver, wake emitter, and tidal currents.
 * Supports multiple water bodies: SEA (open ocean), CREEKS (tidal), LAKES (static)
 */

export class WaterSimulation {
  constructor(options = {}) {
    this.gravity = options.gravity || 9.81;
    this.waterDensity = options.waterDensity || 1025; // kg/m^3 (sea water)
    this.baseWaterLevel = options.baseWaterLevel || 0.0;
    this.tideOffset = 0.0; // Dynamic tide variance (-0.8m to +1.2m)

    // 4 Gerstner wave component parameters (wavelength, amplitude, speed, dirX, dirZ, steepness)
    this.waves = [
      { wavelength: 45.0, amplitude: 0.65, speed: 1.2, dir: [0.8, 0.6], steepness: 0.35 },
      { wavelength: 22.0, amplitude: 0.35, speed: 1.8, dir: [-0.6, 0.8], steepness: 0.40 },
      { wavelength: 12.0, amplitude: 0.18, speed: 2.4, dir: [0.9, -0.3], steepness: 0.45 },
      { wavelength: 6.0,  amplitude: 0.08, speed: 3.2, dir: [0.3, 0.95], steepness: 0.50 }
    ];

    // Creek-specific wave overrides (smaller, choppier)
    this.creekWaves = [
      { wavelength: 15.0, amplitude: 0.25, speed: 1.5, dir: [1.0, 0.0], steepness: 0.30 },
      { wavelength: 8.0, amplitude: 0.12, speed: 2.0, dir: [0.0, 1.0], steepness: 0.40 },
      { wavelength: 4.0, amplitude: 0.05, speed: 2.8, dir: [0.7, 0.7], steepness: 0.50 }
    ];

    // Lake waves (very small, wind-driven)
    this.lakeWaves = [
      { wavelength: 8.0, amplitude: 0.08, speed: 1.0, dir: [1.0, 0.0], steepness: 0.25 },
      { wavelength: 4.0, amplitude: 0.03, speed: 1.5, dir: [0.0, 1.0], steepness: 0.30 }
    ];

    this.wakeParticles = [];
    this.maxWakeParticles = 120;
  }

  setTide(hour) {
    // Semi-diurnal 12.4-hour tide cycle in Mumbai harbour
    const tidePhase = (hour % 12.4) / 12.4 * Math.PI * 2;
    this.tideOffset = Math.sin(tidePhase) * 1.1; // +/- 1.1m tidal amplitude
  }

  /**
   * Determine which water body a position falls into
   * Returns: { type: 'sea'|'creek'|'lake', body: object, waterBody: object }
   */
  getWaterBodyAt(x, z) {
    // Check creeks first (more specific polygons)
    const globalScope = typeof window !== 'undefined' ? window : (typeof global !== 'undefined' ? global : {});
    const $ = globalScope.$ || {};

    // Check creeks first (more specific polygons)
    if ($.CREEKS) {
      for (const creek of $.CREEKS) {
        if (this.pointInPoly(x, z, creek.poly)) {
          return { type: 'creek', body: creek, waterBody: creek };
        }
      }
    }

    // Check lakes
    if ($.LAKES) {
      for (const lake of $.LAKES) {
        if (this.pointInPoly(x, z, lake.poly)) {
          return { type: 'lake', body: lake, waterBody: lake };
        }
      }
    }

    // Check sea
    if ($.SEA && $.SEA.poly) {
      if (this.pointInPoly(x, z, $.SEA.poly)) {
        return { type: 'sea', body: $.SEA, waterBody: $.SEA };
      }
    }

    // Default to sea (open ocean beyond map bounds)
    return { type: 'sea', body: $.SEA || { waterY: 0.05, tideAmplitude: 1.1 }, waterBody: $.SEA || { waterY: 0.05, tideAmplitude: 1.1 } };
  }

  pointInPoly(x, z, poly) {
    if (!poly || poly.length < 3) return false;
    let inside = false;
    for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
      const xi = poly[i][0], zi = poly[i][1];
      const xj = poly[j][0], zj = poly[j][1];
      const intersect = ((zi > z) !== (zj > z)) && (x < (xj - xi) * (z - zi) / (zj - zi) + xi);
      if (intersect) inside = !inside;
    }
    return inside;
  }

  /**
   * Get tide offset for a specific water body at a given hour
   */
  getTideOffset(hour, waterBody) {
    const baseAmplitude = waterBody.tideAmplitude || 1.1;
    const periodHours = waterBody.tidePeriodHours || 12.4;
    const phaseOffset = waterBody.tidePhaseOffset || 0;

    const tidePhase = ((hour % periodHours) / periodHours) * Math.PI * 2 + phaseOffset * Math.PI * 2;
    return Math.sin(tidePhase) * baseAmplitude;
  }

  /**
   * Get current vector for a water body (tidal currents, river flow)
   */
  getCurrentVector(waterBody) {
    return waterBody.currentVector || { x: 0, z: 0 };
  }

  /**
   * Calculate wave height (Y elevation) at world coordinate (x, z) and time t
   * Selects appropriate wave set based on water body type
   */
  getWaveHeight(x, z, timeSeconds = 0, waterBody = null) {
    const wb = waterBody || this.getWaterBodyAt(x, z);
    const tideOffset = this.getTideOffset(wb.body?.tidePhaseOffset ? (Date.now() / 3600000) : 0, wb.body);

    let y = (wb.body?.waterY || this.baseWaterLevel) + tideOffset;

    // Select appropriate wave set
    let waveSet = this.waves;
    if (wb.type === 'creek') waveSet = this.creekWaves;
    else if (wb.type === 'lake') waveSet = this.lakeWaves;

    for (const w of waveSet) {
      const k = (2 * Math.PI) / w.wavelength;
      const c = Math.sqrt(this.gravity / k) * w.speed;
      const dX = w.dir[0];
      const dZ = w.dir[1];
      const f = k * (dX * x + dZ * z) - c * timeSeconds;
      y += w.amplitude * Math.sin(f);
    }

    return y;
  }

  /**
   * Surface normal vector for hull alignment
   */
  getWaveNormal(x, z, timeSeconds = 0, waterBody = null) {
    const wb = waterBody || this.getWaterBodyAt(x, z);
    let waveSet = this.waves;
    if (wb.type === 'creek') waveSet = this.creekWaves;
    else if (wb.type === 'lake') waveSet = this.lakeWaves;

    let nx = 0;
    let ny = 1;
    let nz = 0;

    for (const w of waveSet) {
      const k = (2 * Math.PI) / w.wavelength;
      const c = Math.sqrt(this.gravity / k) * w.speed;
      const dX = w.dir[0];
      const dZ = w.dir[1];
      const f = k * (dX * x + dZ * z) - c * timeSeconds;
      const wa = w.amplitude * w.steepness;

      nx -= dX * wa * Math.cos(f);
      nz -= dZ * wa * Math.cos(f);
    }

    const len = Math.hypot(nx, ny, nz) || 1.0;
    return { x: nx / len, y: ny / len, z: nz / len };
  }

  /**
   * 4-point corner probe buoyancy solver
   * Updates position Y, pitch, and roll of the vessel
   */
  applyBuoyancy(vessel, dt, timeSeconds = 0) {
    const wb = this.getWaterBodyAt(vessel.position.x, vessel.position.z);
    const halfLen = (vessel.length || 8.0) * 0.5;
    const halfWid = (vessel.width || 3.0) * 0.5;
    const yaw = vessel.rotation.yaw || 0;

    const cosY = Math.cos(yaw);
    const sinY = Math.sin(yaw);

    // 4 Corner probe relative offsets (Bow-Left, Bow-Right, Stern-Left, Stern-Right)
    const probes = [
      { rx: -halfWid * cosY + halfLen * sinY, rz: -halfWid * sinY - halfLen * cosY, name: 'BL' },
      { rx:  halfWid * cosY + halfLen * sinY, rz:  halfWid * sinY - halfLen * cosY, name: 'BR' },
      { rx: -halfWid * cosY - halfLen * sinY, rz: -halfWid * sinY + halfLen * cosY, name: 'SL' },
      { rx:  halfWid * cosY - halfLen * sinY, rz:  halfWid * sinY + halfLen * cosY, name: 'SR' }
    ];

    let avgWaterHeight = 0;
    const heights = [];

    for (const p of probes) {
      const wx = vessel.position.x + p.rx;
      const wz = vessel.position.z + p.rz;
      const wh = this.getWaveHeight(wx, wz, timeSeconds, wb);
      heights.push(wh);
      avgWaterHeight += wh;
    }
    avgWaterHeight /= 4;

    // Apply tidal current if vessel is in a creek/sea with current
    const currentVec = this.getCurrentVector(wb.body);
    if (currentVec.x !== 0 || currentVec.z !== 0) {
      const currentSpeed = Math.hypot(currentVec.x, currentVec.z);
      if (currentSpeed > 0.05 && vessel.speedKnots < 15) {
        // Apply current drift to slow-moving vessels
        const currentForce = currentSpeed * 0.5 * dt;
        vessel.velocity.x += currentVec.x * currentForce;
        vessel.velocity.z += currentVec.z * currentForce;
      }
    }

    // Pitch: bow elevation vs stern elevation
    const bowHeight = (heights[0] + heights[1]) * 0.5;
    const sternHeight = (heights[2] + heights[3]) * 0.5;
    const targetPitch = Math.atan2(bowHeight - sternHeight, halfLen * 2) + (vessel.bowRiseAngle || 0);

    // Roll: port (left) vs starboard (right) elevation
    const leftHeight = (heights[0] + heights[2]) * 0.5;
    const rightHeight = (heights[1] + heights[3]) * 0.5;
    const targetRoll = Math.atan2(leftHeight - rightHeight, halfWid * 2);

    // Smooth spring integration for hull pitch/roll
    vessel.rotation.pitch += (targetPitch - vessel.rotation.pitch) * Math.min(1.0, 5.0 * dt);
    vessel.rotation.roll += (targetRoll - vessel.rotation.roll) * Math.min(1.0, 5.0 * dt);

    // Buoyant draft positioning (use water body's base level + tide)
    const waterBaseY = (wb.body?.waterY || this.baseWaterLevel) + this.getTideOffset(Date.now() / 3600000, wb.body);
    const targetY = waterBaseY - (vessel.waterDraft ? vessel.waterDraft * 0.6 : 0.4);
    vessel.position.y += (targetY - vessel.position.y) * Math.min(1.0, 8.0 * dt);

    // Emit wake if speeding
    if (vessel.speedKnots > 6.0) {
      this.emitWake(vessel, dt);
    }
  }

  emitWake(vessel, dt) {
    const sternX = vessel.position.x - Math.sin(vessel.rotation.yaw) * 4.0;
    const sternZ = vessel.position.z - Math.cos(vessel.rotation.yaw) * 4.0;
    this.wakeParticles.push({
      x: sternX,
      y: vessel.position.y + 0.1,
      z: sternZ,
      age: 0,
      maxAge: 2.5,
      size: 0.8 + (vessel.speedKnots / 30) * 1.5,
      opacity: 0.75
    });

    if (this.wakeParticles.length > this.maxWakeParticles) {
      this.wakeParticles.shift();
    }
  }

  updateWakes(dt) {
    for (let i = this.wakeParticles.length - 1; i >= 0; i--) {
      const p = this.wakeParticles[i];
      p.age += dt;
      p.size += 1.2 * dt;
      p.opacity = Math.max(0, 0.75 * (1 - (p.age / p.maxAge)));
      if (p.age >= p.maxAge) {
        this.wakeParticles.splice(i, 1);
      }
    }
  }

  getMetrics() {
    return {
      tideOffset: this.tideOffset.toFixed(2),
      activeWakes: this.wakeParticles.length,
      waveCount: this.waves.length
    };
  }
}

export const defaultWaterSim = new WaterSimulation();