/**
 * BAMBai Maritime Physics & Ocean Surface Simulation
 * Gerstner wave simulation, 4-point hull buoyancy solver, wake emitter, and tidal currents.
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

    this.wakeParticles = [];
    this.maxWakeParticles = 120;
  }

  setTide(hour) {
    // Semi-diurnal 12.4-hour tide cycle in Mumbai harbour
    const tidePhase = (hour % 12.4) / 12.4 * Math.PI * 2;
    this.tideOffset = Math.sin(tidePhase) * 1.1; // +/- 1.1m tidal amplitude
  }

  /**
   * Calculate wave height (Y elevation) at world coordinate (x, z) and time t
   */
  getWaveHeight(x, z, timeSeconds = 0) {
    let y = this.baseWaterLevel + this.tideOffset;

    for (const w of this.waves) {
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
  getWaveNormal(x, z, timeSeconds = 0) {
    let nx = 0;
    let ny = 1;
    let nz = 0;

    for (const w of this.waves) {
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
      const wh = this.getWaveHeight(wx, wz, timeSeconds);
      heights.push(wh);
      avgWaterHeight += wh;
    }
    avgWaterHeight /= 4;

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

    // Buoyant draft positioning
    const targetY = avgWaterHeight - (vessel.waterDraft ? vessel.waterDraft * 0.6 : 0.4);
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

