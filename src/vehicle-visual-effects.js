/**
 * BAMBai Vehicle Visual Effects
 * Suspension compression particles, tire smoke, differential lock indicators, weight transfer UI
 */

import * as THREE from 'three';

/**
 * Vehicle Visual Effects Manager
 * Handles all visual feedback for vehicle physics
 */
export class VehicleVisualEffects {
  constructor(game, vehicle) {
    this.game = game;
    this.vehicle = vehicle;
    this.scene = game.r?.scene;
    this.particles = [];
    this.maxParticles = 200;
    this.particlePool = [];

    // Tire smoke
    this.tireSmokeEnabled = true;
    this.smokeParticles = [];
    this.maxSmokeParticles = 50;

    // Suspension particles
    this.suspensionParticlesEnabled = true;
    this.suspensionParticles = [];
    this.maxSuspensionParticles = 20;

    // Differential lock indicator
    this.diffLockIndicator = null;
    this.diffLockUI = null;

    // Weight transfer UI
    this.weightTransferUI = null;
    this.weightTransferVisible = false;

    // Tire smoke
    this.tireSmokeThreshold = 0.15; // slip ratio threshold
    this.burnoutThreshold = 0.5;
    this.driftThreshold = 0.3;

    // Particle pool for performance
    this.initParticlePool();

    // References
    this.vehicle = null;
    this.vehicleBody = null;
    this.scene = null;
    this.camera = null;
    this.renderer = null;
  }

  init(game, vehicle) {
    this.game = game;
    this.vehicle = vehicle;
    this.scene = game.r?.scene;
    this.camera = game.r?.camera;
    this.renderer = game.r?.renderer;
    this.vehicle = vehicle;

    this.createWeightTransferUI();
    this.createDiffLockIndicator();
    this.initParticlePool();
  }

  /**
   * Initialize particle pool for performance
   */
  initParticlePool() {
    for (let i = 0; i < this.maxParticles; i++) {
      const geometry = new THREE.SphereGeometry(0.05, 4, 4);
      const material = new THREE.MeshBasicMaterial({
        color: 0xffffff,
        transparent: true,
        opacity: 0.6,
        depthWrite: false
      });
      const particle = new THREE.Mesh(geometry, material);
      particle.visible = false;
      this.particlePool.push(particle);
      this.particles.push(particle);
    }
  }

  /**
   * Create weight transfer UI indicator
   */
  createWeightTransferUI() {
    if (typeof document === 'undefined') return;

    this.weightTransferUI = document.createElement('div');
    this.weightTransferUI.id = 'bambai-weight-transfer-ui';
    this.weightTransferUI.style.cssText = `
      position: fixed;
      bottom: 120px;
      right: 20px;
      width: 120px;
      height: 80px;
      background: rgba(10, 14, 22, 0.9);
      border: 1px solid #ffaa22;
      border-radius: 8px;
      padding: 8px;
      font-family: monospace;
      font-size: 10px;
      color: #fff;
      z-index: 100;
      display: none;
      pointer-events: none;
    `;

    this.weightTransferUI.innerHTML = `
      <div style="font-size: 11px; font-weight: 700; color: #ffaa22; margin-bottom: 6px; text-transform: uppercase; letter-spacing: 1px;">
        WEIGHT TRANSFER
      </div>
      <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 4px; font-size: 10px;">
        <div style="color: #888;">FL</div>
        <div style="color: #ffaa22; text-align: right;" id="wt-fl">0%</div>
        <div style="color: #888;">FR</div>
        <div style="color: #ffaa22; text-align: right;" id="wt-fr">0%</div>
        <div style="color: #888;">RL</div>
        <div style="color: #ffaa22; text-align: right;" id="wt-rl">0%</div>
        <div style="color: #888;">RR</div>
        <div style="color: #ffaa22; text-align: right;" id="wt-rr">0%</div>
      </div>
      <div style="margin-top: 6px; height: 4px; background: rgba(255,170,34,0.2); border-radius: 2px; overflow: hidden;">
        <div id="wt-bar-front" style="width: 50%; height: 100%; background: #ffaa22; transition: width 0.1s;"></div>
      </div>
      <div style="margin-top: 2px; height: 4px; background: rgba(255,170,34,0.2); border-radius: 2px; overflow: hidden;">
        <div id="wt-bar-rear" style="width: 50%; height: 100%; background: #ffaa22; transition: width 0.1s;"></div>
      </div>
    `;

    document.body.appendChild(this.weightTransferUI);
  }

  createDiffLockIndicator() {
    if (typeof document === 'undefined') return;

    this.diffLockIndicator = document.createElement('div');
    this.diffLockIndicator.id = 'bambai-diff-lock-indicator';
    this.diffLockIndicator.style.cssText = `
      position: fixed;
      bottom: 210px;
      right: 20px;
      width: 80px;
      height: 40px;
      background: rgba(10, 14, 22, 0.9);
      border: 1px solid #ffaa22;
      border-radius: 6px;
      padding: 6px;
      font-family: monospace;
      font-size: 10px;
      color: #fff;
      z-index: 100;
      display: none;
      pointer-events: none;
    `;

    this.diffLockIndicator.innerHTML = `
      <div style="font-size: 9px; font-weight: 700; color: #ffaa22; text-transform: uppercase; margin-bottom: 4px;">
        DIFFERENTIAL
      </div>
      <div style="display: flex; justify-content: space-between; align-items: center;">
        <span id="diff-type" style="color: #aaa; font-size: 9px;">OPEN</span>
        <div id="diff-lock-bar" style="width: 60px; height: 6px; background: rgba(255,170,34,0.2); border-radius: 3px; overflow: hidden;">
          <div id="diff-lock-fill" style="width: 30%; height: 100%; background: #ffaa22; transition: width 0.2s;"></div>
        </div>
      </div>
    `;

    document.body.appendChild(this.diffLockIndicator);
  }

  /**
   * Get or create a particle from the pool
   */
  getParticle() {
    for (const particle of this.particlePool) {
      if (!particle.visible) {
        particle.visible = true;
        return particle;
      }
    }
    // Create new if pool exhausted
    if (this.particles.length < this.maxParticles) {
      const geometry = new THREE.SphereGeometry(0.05, 4, 4);
      const material = new THREE.MeshBasicMaterial({
        color: 0xffffff,
        transparent: true,
        opacity: 0.6,
        depthWrite: false
      });
      const particle = new THREE.Mesh(geometry, material);
      this.particlePool.push(particle);
      this.particles.push(particle);
      return particle;
    }
    // Reuse oldest
    const particle = this.particlePool.shift();
    this.particlePool.push(particle);
    particle.visible = true;
    return particle;
  }

  /**
   * Emit suspension compression particles
   */
  emitSuspensionParticles(wheelPos, compression, intensity = 1.0) {
    if (!this.suspensionParticlesEnabled) return;
    if (!this.scene) return;

    const particleCount = Math.min(3, Math.ceil(compression * 10 * intensity));

    for (let i = 0; i < particleCount; i++) {
      const particle = this.getParticle();
      if (!particle) break;

      const offset = new THREE.Vector3(
        (Math.random() - 0.5) * 0.3,
        0,
        (Math.random() - 0.5) * 0.3
      );

      particle.position.copy(this.vehicle.position).add(offset);
      particle.material.color.setHSL(0.1, 1.0, 0.5 + Math.random() * 0.3);
      particle.material.opacity = 0.7;
      particle.scale.setScalar(0.3 + Math.random() * 0.5);
      particle.userData = {
        velocity: new THREE.Vector3(
          (Math.random() - 0.5) * 2,
          2 + Math.random() * 3,
          (Math.random() - 0.5) * 2
        ),
        life: 0,
        maxLife: 0.5 + Math.random() * 0.3
      };

      this.suspensionParticles.push(particle);
    }
  }

  /**
   * Emit tire smoke particles
   */
  emitTireSmoke(wheelPos, intensity = 1.0, color = null) {
    if (!this.tireSmokeEnabled) return;
    if (!this.scene) return;

    const particleCount = Math.min(5, Math.ceil(intensity * 3));

    for (let i = 0; i < particleCount; i++) {
      const particle = this.getParticle();
      if (!particle) break;

      const offset = new THREE.Vector3(
        (Math.random() - 0.5) * 0.4,
        0.05,
        (Math.random() - 0.5) * 0.4
      );

      particle.position.copy(this.vehicle.position).add(offset);

      // Color based on surface/type
      if (color) {
        particle.material.color.set(color);
      } else {
        particle.material.color.setHSL(0, 0, 0.3 + Math.random() * 0.4);
      }
      particle.material.opacity = 0.4 + Math.random() * 0.3;
      particle.scale.setScalar(0.15 + Math.random() * 0.15);
      particle.userData = {
        velocity: new THREE.Vector3(
          (Math.random() - 0.5) * 1.5,
          0.5 + Math.random() * 1.5,
          (Math.random() - 0.5) * 1.5
        ),
        life: 0,
        maxLife: 1.5 + Math.random() * 1.0,
        expansion: 1.0 + Math.random() * 0.5
      };

      this.smokeParticles.push(particle);
    }
  }

  /**
   * Update tire smoke based on vehicle physics
   */
  updateTireSmoke(vehicle, dt) {
    if (!this.tireSmokeEnabled) return;

    // Check each wheel for slip
    const wheels = ['FL', 'FR', 'RL', 'RR'];

    for (const wheelKey of ['FL', 'FR', 'RL', 'RR']) {
      const wheelState = this.vehicle.wheelState?.[wheelKey];
      if (!wheelState || !wheelState.grounded) continue;

      const slipRatio = Math.abs(wheelState.slipRatio || 0);
      const slipAngle = Math.abs(wheelState.slipAngle || 0);

      // Burnout detection (high longitudinal slip)
      if (wheelState.slipRatio > this.burnoutThreshold) {
        const wheelPos = this.getWheelWorldPosition(wheelKey);
        this.emitTireSmoke(
          this.vehicle.position.clone(),
          (wheelState.slipRatio - this.burnoutThreshold) * 2,
          0x444444 // dark gray for burnout
        );
      }

      // Drift smoke (high lateral slip)
      if (Math.abs(wheelState.slipAngle) > this.driftThreshold) {
        const wheelPos = this.getWheelWorldPosition(wheelKey);
        this.emitTireSmoke(
          this.vehicle.position.clone(),
          Math.abs(wheelState.slipAngle) * 2,
          0xaaaaaa // lighter gray for drift
        );
      }

      // Tire squeal smoke (moderate slip)
      if (slipRatio > this.tireSmokeThreshold && wheelState.slipRatio < this.burnoutThreshold) {
        const wheelPos = this.getWheelWorldPosition(wheelKey);
        this.emitTireSmoke(
          this.vehicle.position.clone(),
          slipRatio * 1.5,
          0xcccccc
        );
      }
    }
  }

  getWheelWorldPosition(wheelKey) {
    // This would need to be implemented based on vehicle's wheel positions
    // For now return vehicle position
    return this.vehicle.position.clone();
  }

  /**
   * Update suspension particles
   */
  updateSuspensionParticles(dt) {
    for (let i = this.suspensionParticles.length - 1; i >= 0; i--) {
      const particle = this.suspensionParticles[i];
      particle.userData.life += 1/60; // assuming 60fps

      if (particle.userData.life >= particle.userData.maxLife) {
        this.returnParticle(particle);
        this.suspensionParticles.splice(i, 1);
        continue;
      }

      // Update position
      particle.position.add(particle.userData.velocity.clone().multiplyScalar(1/60));
      particle.userData.velocity.y -= 9.81 * (1/60); // gravity

      // Fade out
      const lifeRatio = particle.userData.life / particle.userData.maxLife;
      particle.material.opacity = 0.6 * (1 - lifeRatio);
      particle.scale.multiplyScalar(0.98);
    }
  }

  /**
   * Update tire smoke particles
   */
  updateTireSmokeParticles(dt) {
    for (let i = this.smokeParticles.length - 1; i >= 0; i--) {
      const particle = this.smokeParticles[i];
      particle.userData.life += dt;

      if (particle.userData.life >= particle.userData.maxLife) {
        this.returnParticle(particle);
        this.smokeParticles.splice(i, 1);
        continue;
      }

      // Update position
      particle.position.add(particle.userData.velocity.clone().multiplyScalar(dt));
      particle.userData.velocity.y -= 2.0 * dt; // gravity

      // Expand
      particle.scale.multiplyScalar(1 + particle.userData.expansion * dt);

      // Fade out
      const lifeRatio = particle.userData.life / particle.userData.maxLife;
      particle.material.opacity = particle.material.opacity * (1 - lifeRatio) * 0.8;
      particle.material.opacity = Math.max(0, particle.material.opacity);
    }
  }

  /**
   * Update weight transfer UI
   */
  updateWeightTransferUI(vehicle) {
    if (!this.weightTransferUI || !this.weightTransferVisible) return;

    // Get weight distribution from vehicle physics
    const loads = this.getWheelLoads();
    if (!loads) return;

    const total = loads.FL + loads.FR + loads.RL + loads.RR;
    if (total === 0) return;

    const flPct = Math.round((loads.FL / total) * 100);
    const frPct = Math.round((loads.FR / total) * 100);
    const rlPct = Math.round((loads.RL / total) * 100);
    const rrPct = Math.round((loads.RR / total) * 100);

    const elFL = document.getElementById('wt-fl');
    if (elFL) elFL.textContent = flPct + '%';
    const elFR = document.getElementById('wt-fr');
    if (elFR) elFR.textContent = frPct + '%';
    const elRL = document.getElementById('wt-rl');
    if (elRL) elRL.textContent = rlPct + '%';
    const elRR = document.getElementById('wt-rr');
    if (elRR) elRR.textContent = rrPct + '%';

    const frontWeight = loads.FL + loads.FR;
    const rearWeight = loads.RL + loads.RR;
    const totalWeight = frontWeight + rearWeight;

    const elBarF = document.getElementById('wt-bar-front');
    if (elBarF && totalWeight > 0) elBarF.style.width = (frontWeight / totalWeight * 100) + '%';
    const elBarR = document.getElementById('wt-bar-rear');
    if (elBarR && totalWeight > 0) elBarR.style.width = (rearWeight / totalWeight * 100) + '%';
  }

  /**
   * Update differential lock indicator
   */
  updateDiffLockIndicator(vehicle) {
    if (!this.diffLockIndicator) return;

    const diff = vehicle.differential;
    if (!diff) {
      this.diffLockIndicator.style.display = 'none';
      return;
    }

    this.diffLockIndicator.style.display = 'block';

    const typeEl = document.getElementById('diff-type');
    const fillEl = document.getElementById('diff-lock-fill');

    const typeNames = {
      'open': 'OPEN',
      'lsd': 'LSD',
      'locked': 'LOCKED',
      'viscous': 'VISCOUS',
      'torsen': 'TORSEN'
    };

    if (typeEl) typeEl.textContent = typeNames[vehicle.differential?.type] || 'OPEN';
    if (fillEl) {
      const lockPct = Math.round((vehicle.differential?.lockFactor || 0) * 100);
      fillEl.style.width = lockPct + '%';
    }
  }

  /**
   * Show/hide weight transfer UI
   */
  setWeightTransferVisible(visible) {
    this.weightTransferVisible = visible;
    if (this.weightTransferUI) {
      this.weightTransferUI.style.display = visible ? 'block' : 'none';
    }
  }

  /**
   * Update differential lock indicator visibility
   */
  setDiffLockVisible(visible) {
    if (this.diffLockIndicator) {
      this.diffLockIndicator.style.display = visible ? 'block' : 'none';
    }
  }

  /**
   * Update all visual effects
   */
  update(dt, vehicle) {
    this.vehicle = vehicle;

    // Update tire smoke
    this.updateTireSmoke(vehicle, 1/60);

    // Update suspension particles
    this.updateSuspensionParticles(1/60);

    // Update tire smoke particles
    this.updateTireSmokeParticles(1/60);

    // Update weight transfer UI
    this.updateWeightTransferUI(vehicle);

    // Update diff lock indicator
    this.updateDiffLockIndicator(vehicle);

    // Update suspension particles
    this.updateSuspensionParticles(1/60);
  }

  /**
   * Get wheel loads (to be implemented with vehicle physics)
   */
  getWheelLoads() {
    // This would integrate with the vehicle's weight transfer system
    return {
      FL: 3500,
      FR: 3500,
      RL: 3000,
      RR: 3000
    };
  }

  /**
   * Return particle to pool
   */
  returnParticle(particle) {
    particle.visible = false;
    particle.userData = {};
    this.particlePool.push(particle);
  }

  /**
   * Clean up all effects
   */
  dispose() {
    // Remove UI elements
    if (this.weightTransferUI) {
      this.weightTransferUI.remove();
      this.weightTransferUI = null;
    }
    if (this.diffLockIndicator) {
      this.diffLockIndicator.remove();
      this.diffLockIndicator = null;
    }
    if (this.reticleElement) {
      this.reticleElement.remove();
      this.reticleElement = null;
    }

    // Dispose particles
    this.particles.forEach(p => {
      if (p.geometry) p.geometry.dispose();
      if (p.material) p.material.dispose();
    });
    this.particles = [];
    this.particlePool = [];
    this.suspensionParticles = [];
    this.smokeParticles = [];
  }
}

/**
 * Tire smoke shader material (for more realistic smoke)
 */
export function createTireSmokeMaterial() {
  return new THREE.ShaderMaterial({
    uniforms: {
      time: { value: 0 },
      color: { value: new THREE.Color(0x888888) },
      opacity: { value: 0.4 }
    },
    vertexShader: `
      attribute float size;
      attribute float life;
      varying float vLife;
      void main() {
        vLife = life;
        vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
        gl_PointSize = size * (300.0 / -mvPosition.z);
        gl_Position = projectionMatrix * mvPosition;
      }
    `,
    fragmentShader: `
      uniform vec3 color;
      uniform float opacity;
      varying float vLife;
      void main() {
        float alpha = opacity * (1.0 - vLife) * smoothstep(0.0, 1.0, gl_PointCoord.x) * smoothstep(1.0, 0.0, gl_PointCoord.y);
        gl_FragColor = vec4(color, alpha);
      }
    `,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending
  });
}

export default VehicleVisualEffects;