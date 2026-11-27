/**
 * BAMBai Targeting System
 * GTA-style targeting with lock-on, free-aim, aim assist, and targeting reticle
 */

import * as THREE from 'three';

/**
 * Targeting modes
 */
export const TargetingMode = {
  FREE_AIM: 'free_aim',
  LOCK_ON: 'lock_on',
  ASSISTED: 'assisted'
};

/**
 * Target priority weights for auto-selection
 */
export const TARGET_PRIORITY = {
  PLAYER: 100,
  ENEMY_VEHICLE: 80,
  ENEMY_PED: 70,
  HOSTILE: 90,
  NEUTRAL: 30,
  FRIENDLY: 10
};

/**
 * Aim assist configuration
 */
const AIM_ASSIST_CONFIG = {
  // Aim assist strength (0-1)
  strength: 0.6,
  // Maximum angle for aim assist to engage (degrees)
  maxAngle: 15,
  // Distance falloff start (meters)
  falloffStart: 10,
  // Distance falloff end (meters)
  falloffEnd: 50,
  // Minimum distance for aim assist
  minDistance: 2,
  // Snap speed (radians per second)
  snapSpeed: 5.0,
  // Predictive lead time (seconds)
  leadTime: 0.1,
  // Aim assist only when aiming down sights
  requireADS: false,
  // Sticky aim - how long to stay locked (seconds)
  stickyTime: 0.5
};

/**
 * Lock-on targeting system
 */
export class TargetingSystem {
  constructor(game) {
    this.game = game;
    this.mode = TargetingMode.ASSISTED;
    this.lockedTarget = null;
    this.targetHistory = [];
    this.maxHistory = 10;

    // Aim assist state
    this.aimAssistActive = false;
    this.assistTarget = null;
    this.assistStrength = AIM_ASSIST_CONFIG.strength;
    this.assistAngle = THREE.MathUtils.degToRad(AIM_ASSIST_CONFIG.maxAngle);
    this.snapSpeed = AIM_ASSIST_CONFIG.snapSpeed;
    this.stickyTimer = 0;
    this.stickyTime = 0.5;

    // Free aim
    this.freeAimMode = true;
    this.lastLockTime = 0;
    this.lockCooldown = 0.3;

    // Target tracking
    this.currentTarget = null;
    this.targetHistory = [];
    this.lockedTarget = null;
    this.targetCooldown = 0;
    this.lockCooldown = 0.3;

    // Reticle
    this.reticle = null;
    this.reticleScale = 1.0;
    this.reticleColor = '#ffaa22';
    this.lockedReticleScale = 1.2;
    this.lockedReticleColor = '#ff3333';

    // Aim assist
    this.aimAssistEnabled = true;
    this.assistStrength = 0.6;
    this.assistAngle = THREE.MathUtils.degToRad(15);
    this.snapSpeed = 5.0;
    this.assistTarget = null;
    this.assistActive = false;
    this.assistTimer = 0;
    this.stickyTime = 0.5;
    this.stickyTimer = 0;

    // Prediction
    this.predictionEnabled = true;
    this.predictionTime = 0.1;

    // Target history for prediction
    this.targetHistory = [];

    // Camera reference
    this.camera = null;
    this.player = null;

    // Input state
    this.aimPressed = false;
    this.lockPressed = false;
    this.lastLockPress = 0;
  }

  /**
   * Initialize targeting system
   */
  init(game) {
    this.game = game;
    this.player = game.player;
    this.camera = game.r?.camera;

    // Create reticle UI
    this.createReticle();

    // Setup input
    this.setupInput();
  }

  createReticle() {
    if (typeof document === 'undefined') return;

    this.reticleElement = document.createElement('div');
    this.reticleElement.id = 'bambai-targeting-reticle';
    this.reticleElement.style.cssText = `
      position: fixed;
      left: 50%;
      top: 50%;
      transform: translate(-50%, -50%);
      width: 40px;
      height: 40px;
      pointer-events: none;
      z-index: 1000;
      display: none;
    `;

    this.reticleElement.innerHTML = `
      <svg width="40" height="40" viewBox="0 0 40 40" style="width: 100%; height: 100%;">
        <!-- Outer circle -->
        <circle cx="20" cy="20" r="18" stroke="#ffaa22" stroke-width="2" fill="none" id="reticle-outer"/>
        <!-- Crosshair -->
        <line x1="20" y1="8" x2="20" y2="12" stroke="#ffaa22" stroke-width="2" stroke-linecap="round" id="reticle-top"/>
        <line x1="20" y1="28" x2="20" y2="32" stroke="#ffaa22" stroke-width="2" stroke-linecap="round" id="reticle-bottom"/>
        <line x1="8" y1="20" x2="12" y2="20" stroke="#ffaa22" stroke-width="2" stroke-linecap="round" id="reticle-left"/>
        <line x1="28" y1="20" x2="32" y2="20" stroke="#ffaa22" stroke-width="2" stroke-linecap="round" id="reticle-right"/>
        <!-- Center dot -->
        <circle cx="20" cy="20" r="2" fill="#ffaa22" id="reticle-center"/>
        <!-- Lock indicator -->
        <circle cx="20" cy="20" r="22" stroke="#ff3333" stroke-width="3" fill="none" stroke-dasharray="31.4" stroke-dashoffset="31.4" opacity="0" id="reticle-lock-ring"/>
        <!-- Lock indicator lines -->
        <line x1="20" y1="4" x2="20" y2="8" stroke="#ff3333" stroke-width="3" stroke-linecap="round" opacity="0" id="reticle-lock-top"/>
        <line x1="20" y1="32" y2="36" stroke="#ff3333" stroke-width="3" stroke-linecap="round" opacity="0" id="reticle-lock-bottom"/>
        <line x1="4" y1="20" x2="8" y2="20" stroke="#ff3333" stroke-width="3" stroke-linecap="round" opacity="0" id="reticle-lock-left"/>
        <line x1="32" y1="20" x2="36" y2="20" stroke="#ff3333" stroke-width="3" stroke-linecap="round" opacity="0" id="reticle-lock-right"/>
        <!-- Distance indicator -->
        <text x="20" y="48" font-family="monospace" font-size="10" fill="#ffaa22" text-anchor="middle" font-weight="bold" opacity="0" id="reticle-distance"></text>
      </svg>
    `;

    document.body.appendChild(this.reticleElement);
    this.reticleSVG = this.reticleElement.querySelector('svg');
    this.updateReticleVisibility(false);
  }

  update(dt) {
    if (!this.game?.player || !this.game?.r?.camera) return;

    const player = this.game.player;
    const camera = this.game.r?.camera;

    // Update target tracking
    this.updateTargets(dt);

    // Update lock-on
    if (this.lockedTarget) {
      this.updateLockOn(dt);
    } else {
      this.updateAimAssist(dt);
    }

    // Update reticle
    this.updateReticle(dt);

    // Update target history for prediction
    this.updateTargetHistory(dt);

    // Handle sticky lock
    if (this.lockedTarget) {
      this.stickyTimer += dt;
    } else {
      this.lockedTarget = null;
    }
  }

  /**
   * Find potential targets in view
   */
  findPotentialTargets() {
    if (!this.game?.r?.scene || !this.game.player) return [];

    const playerPos = this.game.player.position;
    const camera = this.game.r.camera;
    const forward = new THREE.Vector3();
    camera.getWorldDirection(forward);

    const targets = [];

    this.game.r.scene.traverse((object) => {
      if (!object.userData?.targetable) return;

      // Skip player
      if (object === this.game.player?.mesh) return;

      // Check if in view frustum (rough check)
      const toTarget = new THREE.Vector3().subVectors(object.position, this.game.player.position);
      const dist = toTarget.length();

      if (dist > 100) return; // Too far

      // Check if roughly in front of player
      const toTargetNorm = toTarget.clone().normalize();
      const dot = forward.dot(toTargetNorm);

      if (dist < 15 || dot > 0.3) { // Within 15m or within ~70 degree cone
        // Calculate priority
        let priority = 0;
        const userData = object.userData;

        if (userData.isVehicle) priority = 80;
        else if (userData.isPedestrian) priority = 70;
        else if (object.userData?.hostile) priority = 90;
        else priority = 30;

        // Distance bonus
        priority += Math.max(0, 50 - dist * 0.5);

        // Angle bonus
        priority += dot * 30;

        // Check if target is hostile
        if (object.userData?.hostile) priority += 20;

        targets.push({
          object,
          distance: dist,
          priority,
          direction: toTargetNorm,
          position: object.position.clone()
        });
      }
    });

    // Sort by priority
    targets.sort((a, b) => b.priority - a.priority);

    return targets;
  }

  update(dt) {
    if (!this.game?.player || !this.game?.r?.camera) return;

    const player = this.game.player;
    const camera = this.game.r.camera;

    // Handle input
    this.handleInput();

    // Find targets
    const targets = this.findPotentialTargets();

    // Update lock-on
    if (this.lockedTarget) {
      this.updateLockOn(dt);
    } else {
      this.updateAimAssist();
    }

    // Update reticle
    this.updateReticle();

    // Update target history for prediction
    if (this.lockedTarget) {
      this.targetHistory.push({
        position: this.lockedTarget.position.clone(),
        velocity: this.lockedTarget.velocity?.clone() || new THREE.Vector3(),
        time: performance.now()
      });

      // Keep history limited
      if (this.targetHistory.length > 30) {
        this.targetHistory.shift();
      }
    }
  }

  findTargets() {
    // This is called by update()
  }

  updateLockedTarget(dt) {
    if (!this.lockedTarget || !this.lockedTarget.object) {
      this.lockedTarget = null;
      this.updateReticleVisibility(false);
      return;
    }

    const target = this.lockedTarget.object;

    // Check if target still valid
    if (!target.position || target.userData?.dead) {
      this.lockedTarget = null;
      return;
    }

    // Check distance
    const dist = this.game.player.position.distanceTo(this.lockedTarget.object.position);
    if (dist > 100) {
      this.lockedTarget = null;
      return;
    }

    // Update sticky timer
    this.stickyTimer += 1/60; // assuming 60fps
  }

  updateAimAssist(dt) {
    if (!this.aimAssistEnabled) return;

    const targets = this.findPotentialTargets();
    if (targets.length === 0) {
      this.assistTarget = null;
      this.assistActive = false;
      return;
    }

    // Find best target for aim assist
    const camera = this.game.r.camera;
    const forward = new THREE.Vector3();
    this.camera.getWorldDirection(forward);

    let bestTarget = null;
    let bestScore = 0;

    for (const target of targets) {
      const dot = forward.dot(target.direction);
      const angle = Math.acos(Math.max(-1, Math.min(1, dot)));

      if (angle > this.assistAngle) continue; // Outside assist cone

      // Score based on angle, distance, priority
      const angleScore = 1 - angle / this.assistAngle;
      const distScore = Math.max(0, 1 - target.distance / 50);
      const priorityScore = target.priority / 100;

      const score = angleScore * 0.5 + distScore * 0.3 + priorityScore * 0.2;

      if (score > bestScore) {
        bestScore = score;
        this.assistTarget = target;
      }
    }

    if (this.assistTarget) {
      this.assistActive = true;
      this.assistTimer += 1/60;

      // Apply sticky aim
      if (this.stickyTimer > 0) {
        this.stickyTimer = Math.max(0, this.stickyTimer - 1/60);
      }
    } else {
      this.assistActive = false;
      this.assistTimer = 0;
      this.stickyTimer = 0;
    }
  }

  /**
   * Handle input for targeting
   */
  handleInput() {
    // This is called from signature-mechanics.js keybindings
    // We just track state here
  }

  /**
   * Called when player presses aim (left trigger / right mouse)
   */
  onAimPressed() {
    this.aimPressed = true;

    // Try to lock on
    const targets = this.findPotentialTargets();
    if (targets.length > 0) {
      this.lockedTarget = {
        object: targets[0].object,
        distance: targets[0].distance,
        direction: targets[0].direction,
        lockTime: performance.now()
      };
      this.stickyTimer = 0;
      this.lastLockTime = performance.now();
    }
  }

  /**
   * Called when player releases aim
   */
  onAimReleased() {
    this.aimPressed = false;

    // Keep sticky lock for a short time
    this.stickyTimer = this.stickyTime;
  }

  /**
   * Called when player presses lock-on button (Tab/Q)
   */
  onLockPressed() {
    const now = performance.now();
    if (now - this.lastLockPress < this.lockCooldown * 1000) return;
    this.lastLockPress = performance.now();

    // Cycle through targets
    const targets = this.findPotentialTargets();
    if (targets.length === 0) return;

    if (!this.lockedTarget) {
      // Lock onto first target
      this.lockedTarget = {
        object: targets[0].object,
        distance: targets[0].distance,
        direction: targets[0].direction,
        lockTime: performance.now()
      };
    } else {
      // Cycle to next target
      const currentIndex = targets.findIndex(t => t.object === this.lockedTarget.object);
      const nextIndex = (currentIndex + 1) % targets.length;
      this.lockedTarget = {
        object: targets[nextIndex].object,
        distance: targets[nextIndex].distance,
        direction: targets[nextIndex].direction,
        lockTime: performance.now()
      };
    }
  }

  updateTargetHistory(dt) {
    if (!this.lockedTarget) {
      this.targetHistory = [];
      return;
    }

    const target = this.lockedTarget.object;
    if (!target || !target.position) return;

    this.targetHistory.push({
      position: target.position.clone(),
      velocity: target.velocity?.clone() || new THREE.Vector3(),
      time: performance.now()
    });

    // Keep last 30 frames
    if (this.targetHistory.length > 30) {
      this.targetHistory.shift();
    }
  }

  /**
   * Predict target position for leading shots
   */
  predictTargetPosition(timeAhead = 0.1) {
    if (!this.lockedTarget || this.targetHistory.length < 2) return null;

    const history = this.targetHistory;
    const latest = history[history.length - 1];
    const previous = history[history.length - 2];

    const dt = (latest.time - previous.time) / 1000;
    if (dt <= 0) return this.lockedTarget.object.position.clone();

    // Calculate velocity
    const velocity = new THREE.Vector3().subVectors(latest.position, previous.position).divideScalar(dt);

    // Predict position
    const predicted = this.lockedTarget.object.position.clone().add(
      latest.velocity.clone().multiplyScalar(timeAhead)
    );

    return predicted;
  }

  /**
   * Get aim direction with aim assist
   */
  getAimDirection(cameraDirection) {
    if (!this.aimAssistEnabled || !this.assistActive || !this.assistTarget) {
      return cameraDirection.clone();
    }

    // Calculate direction to assist target
    const targetPos = this.assistTarget.object.position.clone();
    if (this.predictionEnabled) {
      const predicted = this.predictTargetPosition(AIM_ASSIST_CONFIG.leadTime);
      if (predicted) targetPos.copy(predicted);
    }

    const assistDir = new THREE.Vector3().subVectors(targetPos, this.camera.position).normalize();

    // Blend with camera direction based on assist strength
    const assistStrength = this.getAssistStrength();
    const blendedDir = new THREE.Vector3().lerpVectors(cameraDirection, assistDir, assistStrength);

    return blendedDir.normalize();
  }

  getAssistStrength() {
    if (!this.assistTarget) return 0;

    const camera = this.camera;
    const forward = new THREE.Vector3();
    this.camera.getWorldDirection(forward);

    const toTarget = new THREE.Vector3().subVectors(
      this.assistTarget.object.position,
      this.camera.position
    ).normalize();

    const dot = forward.dot(this.assistTarget.direction);
    const angle = Math.acos(Math.max(-1, Math.min(1, dot)));

    if (angle > this.assistAngle) return 0;

    // Strength falls off with angle
    const angleFactor = 1 - angle / this.assistAngle;
    const distFactor = Math.max(0, 1 - this.assistTarget.distance / AIM_ASSIST_CONFIG.falloffEnd);

    return this.assistStrength * angleFactor * distFactor;
  }

  /**
   * Update reticle UI
   */
  updateReticle() {
    if (!this.reticleElement) return;

    const locked = this.lockedTarget !== null;
    const assist = this.assistActive && !this.lockedTarget;

    // Update colors
    const outerRing = document.getElementById('reticle-outer');
    const lockRing = document.getElementById('reticle-lock-ring');
    const lockTop = document.getElementById('reticle-lock-top');
    const lockBottom = document.getElementById('reticle-lock-bottom');
    const lockLeft = document.getElementById('reticle-lock-left');
    const lockRight = document.getElementById('reticle-lock-right');
    const distanceText = document.getElementById('reticle-distance');

    if (this.lockedTarget) {
      // Locked on
      this.reticleElement.style.display = 'block';
      this.reticleElement.style.borderColor = '#ff3333';
      if (lockRing) {
        lockRing.style.opacity = '1';
        lockRing.style.animation = 'lock-pulse 1s infinite';
      }
      if (lockTop) lockTop.style.opacity = '1';
      if (lockBottom) lockBottom.style.opacity = '1';
      if (lockLeft) lockLeft.style.opacity = '1';
      if (lockRight) lockRight.style.opacity = '1';

      // Show distance
      if (distanceText) {
        distanceText.textContent = `${Math.round(this.lockedTarget.distance)}m`;
        distanceText.style.opacity = '1';
      }
    } else if (this.assistActive && this.assistTarget) {
      // Aim assist active
      this.reticleElement.style.display = 'block';
      this.reticleElement.style.borderColor = '#ffaa22';
      if (lockRing) lockRing.style.opacity = '0';
      if (lockTop) lockTop.style.opacity = '0';
      if (lockBottom) lockBottom.style.opacity = '0';
      if (lockLeft) lockLeft.style.opacity = '0';
      if (lockRight) lockRight.style.opacity = '0';
      if (distanceText) distanceText.style.opacity = '0';
    } else {
      // Free aim
      this.reticleElement.style.display = 'block';
      this.reticleElement.style.borderColor = '#ffaa22';
      if (lockRing) lockRing.style.opacity = '0';
      if (lockTop) lockTop.style.opacity = '0';
      if (lockBottom) lockBottom.style.opacity = '0';
      if (lockLeft) lockLeft.style.opacity = '0';
      if (lockRight) lockRight.style.opacity = '0';
      if (distanceText) distanceText.style.opacity = '0';
    }
  }

  updateReticleVisibility(visible) {
    if (this.reticleElement) {
      this.reticleElement.style.display = visible ? 'block' : 'none';
    }
  }

  /**
   * Get aim direction with assist applied
   */
  getAimDirection(cameraDirection) {
    if (this.lockedTarget) {
      // Hard lock - aim directly at target
      const targetPos = this.lockedTarget.object.position.clone();
      const dir = new THREE.Vector3().subVectors(
        this.lockedTarget.object.position,
        this.camera.position
      ).normalize();
      return dir;
    }

    if (this.assistActive && this.assistTarget) {
      return this.getAimDirection(this.camera.getWorldDirection(new THREE.Vector3()));
    }

    return this.camera.getWorldDirection(new THREE.Vector3());
  }

  /**
   * Get current lock-on target
   */
  getLockedTarget() {
    return this.lockedTarget;
  }

  /**
   * Clear current lock
   */
  clearLock() {
    this.lockedTarget = null;
    this.stickyTimer = 0;
  }

  /**
   * Set targeting mode
   */
  setMode(mode) {
    this.mode = mode;
    this.game?.hud?.toast?.(`Targeting: ${mode.replace('_', ' ').toUpperCase()}`, 2000);
  }

  /**
   * Toggle aim assist
   */
  toggleAimAssist() {
    this.aimAssistEnabled = !this.aimAssistEnabled;
    this.game?.hud?.toast?.(`Aim Assist: ${this.aimAssistEnabled ? 'ON' : 'OFF'}`, 2000);
  }

  /**
   * Get current target for HUD
   */
  getCurrentTarget() {
    if (this.lockedTarget) return this.lockedTarget;
    if (this.assistActive) return this.assistTarget;
    return null;
  }

  /**
   * Handle target death/removal
   */
  onTargetRemoved(object) {
    if (this.lockedTarget && this.lockedTarget.object === object) {
      this.lockedTarget = null;
    }
    if (this.assistTarget && this.assistTarget.object === object) {
      this.assistTarget = null;
      this.assistActive = false;
    }
  }

  /**
   * Set prediction enabled
   */
  setPredictionEnabled(enabled) {
    this.predictionEnabled = enabled;
  }

  /**
   * Set aim assist strength
   */
  setAssistStrength(strength) {
    this.assistStrength = Math.max(0, Math.min(1, strength));
  }

  /**
   * Get current targeting state for HUD
   */
  getTargetingState() {
    return {
      mode: this.mode,
      locked: !!this.lockedTarget,
      assistActive: this.assistActive,
      assistStrength: this.assistStrength,
      lockedTarget: this.lockedTarget?.object?.userData?.name || null,
      assistTarget: this.assistTarget?.object?.userData?.name || null,
      distance: this.lockedTarget?.distance || null
    };
  }
}

export default TargetingSystem;