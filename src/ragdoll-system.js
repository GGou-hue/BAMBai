/**
 * BAMBai Ragdoll/Euphoria System
 * Physics-based character reactions with Euphoria-style blending
 * Death, knockdowns, stumbles, physics-based reactions
 */

import * as THREE from 'three';

/**
 * Ragdoll bone definitions matching typical humanoid skeleton
 */
export const RAGDOLL_BONES = {
  // Spine
  hips: { name: 'hips', mass: 15, radius: 0.15, parent: null },
  spine: { name: 'spine', mass: 8, radius: 0.12, parent: 'hips' },
  spine1: { name: 'spine1', mass: 8, radius: 0.12, parent: 'spine' },
  spine2: { name: 'spine2', mass: 8, radius: 0.12, parent: 'spine1' },
  neck: { name: 'neck', mass: 3, radius: 0.08, parent: 'spine2' },
  head: { name: 'head', mass: 5, radius: 0.1, parent: 'neck' },

  // Left arm
  leftShoulder: { name: 'leftShoulder', mass: 2.5, radius: 0.08, parent: 'spine2' },
  leftArm: { name: 'leftArm', mass: 2, radius: 0.07, parent: 'leftShoulder' },
  leftForearm: { name: 'leftForearm', mass: 1.5, radius: 0.06, parent: 'leftArm' },
  leftHand: { name: 'leftHand', mass: 0.5, radius: 0.05, parent: 'leftForearm' },

  // Right arm
  rightShoulder: { name: 'rightShoulder', mass: 2.5, radius: 0.08, parent: 'spine2' },
  rightArm: { name: 'rightArm', mass: 2, radius: 0.07, parent: 'rightShoulder' },
  rightForearm: { name: 'rightForearm', mass: 1.5, radius: 0.06, parent: 'rightArm' },
  rightHand: { name: 'rightHand', mass: 0.5, radius: 0.05, parent: 'rightForearm' },

  // Left leg
  leftThigh: { name: 'leftThigh', mass: 7, radius: 0.1, parent: 'hips' },
  leftShin: { name: 'leftShin', mass: 4, radius: 0.08, parent: 'leftThigh' },
  leftFoot: { name: 'leftFoot', mass: 1, radius: 0.08, parent: 'leftShin' },

  // Right leg
  rightThigh: { name: 'rightThigh', mass: 7, radius: 0.1, parent: 'hips' },
  rightShin: { name: 'rightShin', mass: 4, radius: 0.08, parent: 'rightThigh' },
  rightFoot: { name: 'rightFoot', mass: 1, radius: 0.08, parent: 'rightShin' }
};

/**
 * Joint constraints for ragdoll
 */
export const RAGDOLL_CONSTRAINTS = {
  // Spine
  'hips-spine': { type: 'coneTwist', twistAngle: Math.PI / 6, swingAngle: Math.PI / 4 },
  'spine-spine1': { type: 'coneTwist', twistAngle: Math.PI / 8, swingAngle: Math.PI / 6 },
  'spine1-spine2': { type: 'coneTwist', twistAngle: Math.PI / 8, swingAngle: Math.PI / 6 },
  'spine2-neck': { type: 'coneTwist', twistAngle: Math.PI / 4, swingAngle: Math.PI / 3 },
  'neck-head': { type: 'coneTwist', twistAngle: Math.PI / 6, swingAngle: Math.PI / 4 },

  // Arms
  'spine2-leftShoulder': { type: 'coneTwist', twistAngle: Math.PI / 2, swingAngle: Math.PI / 2 },
  'leftShoulder-leftArm': { type: 'hinge', axis: new THREE.Vector3(0, 0, 1), angle: Math.PI },
  'leftArm-leftForearm': { type: 'hinge', axis: new THREE.Vector3(0, 0, 1), angle: Math.PI },
  'leftForearm-leftHand': { type: 'coneTwist', twistAngle: Math.PI / 2, swingAngle: Math.PI / 3 },

  'spine2-rightShoulder': { type: 'coneTwist', twistAngle: Math.PI / 2, swingAngle: Math.PI / 2 },
  'rightShoulder-rightArm': { type: 'hinge', axis: new THREE.Vector3(0, 0, 1), angle: Math.PI },
  'rightArm-rightForearm': { type: 'hinge', axis: new THREE.Vector3(0, 0, 1), angle: Math.PI },
  'rightForearm-rightHand': { type: 'coneTwist', twistAngle: Math.PI / 2, swingAngle: Math.PI / 3 },

  // Legs
  'hips-leftThigh': { type: 'coneTwist', twistAngle: Math.PI / 4, swingAngle: Math.PI / 3 },
  'leftThigh-leftShin': { type: 'hinge', axis: new THREE.Vector3(1, 0, 0), angle: Math.PI * 0.9 },
  'leftShin-leftFoot': { type: 'hinge', axis: new THREE.Vector3(1, 0, 0), angle: Math.PI / 2 },

  'hips-rightThigh': { type: 'coneTwist', twistAngle: Math.PI / 4, swingAngle: Math.PI / 3 },
  'rightThigh-rightShin': { type: 'hinge', axis: new THREE.Vector3(1, 0, 0), angle: Math.PI * 0.9 },
  'rightShin-rightFoot': { type: 'hinge', axis: new THREE.Vector3(1, 0, 0), angle: Math.PI / 2 },
};

/**
 * Euphoria-style behavior profiles
 */
export const EUPHORIA_PROFILES = {
  // Death reactions
  death: {
    stiffness: 0.1,
    damping: 0.8,
    muscleStrength: 0.1,
    balanceRecovery: 0.0,
    protectHead: true,
    protectVitals: true,
    flailIntensity: 1.0,
    deathPose: 'random' // 'random', 'faceDown', 'faceUp', 'side'
  },

  // Knockout/unconscious
  unconscious: {
    stiffness: 0.05,
    damping: 0.9,
    muscleStrength: 0.0,
    balanceRecovery: 0.0,
    protectHead: true,
    protectVitals: true,
    flailIntensity: 0.3,
    recoverTime: 10.0 // seconds before wake up
  },

  // Stunned/dazed
  dazed: {
    stiffness: 0.3,
    damping: 0.7,
    muscleStrength: 0.2,
    balanceRecovery: 0.3,
    protectHead: true,
    protectVitals: false,
    flailIntensity: 0.5,
    recoverTime: 5.0
  },

  // Stumble/trip
  stumble: {
    stiffness: 0.5,
    damping: 0.6,
    muscleStrength: 0.6,
    balanceRecovery: 0.8,
    protectHead: true,
    protectVitals: false,
    flailIntensity: 0.4,
    recoverTime: 2.0
  },

  // Shot impact
  shotImpact: {
    stiffness: 0.2,
    damping: 0.7,
    muscleStrength: 0.1,
    balanceRecovery: 0.2,
    protectHitArea: true,
    flailIntensity: 0.8,
    recoverTime: 3.0
  },

  // Explosion/blast
  explosion: {
    stiffness: 0.05,
    damping: 0.5,
    muscleStrength: 0.0,
    balanceRecovery: 0.0,
    protectHead: true,
    protectVitals: true,
    flailIntensity: 1.0,
    blastForce: 5000
  },

  // Vehicle impact
  vehicleHit: {
    stiffness: 0.1,
    damping: 0.6,
    muscleStrength: 0.05,
    balanceRecovery: 0.1,
    protectHead: true,
    protectVitals: true,
    flailIntensity: 0.9,
    recoverTime: 5.0
  },

  // Fall from height
  fall: {
    stiffness: 0.15,
    damping: 0.7,
    muscleStrength: 0.1,
    balanceRecovery: 0.0,
    protectHead: true,
    protectVitals: true,
    flailIntensity: 0.7,
    recoverTime: 4.0
  },

  // Melee hit
  meleeHit: {
    stiffness: 0.3,
    damping: 0.6,
    muscleStrength: 0.2,
    balanceRecovery: 0.4,
    protectHitArea: true,
    flailIntensity: 0.6,
    recoverTime: 1.5
  },

  // Tased/stunned
  tased: {
    stiffness: 0.8,
    damping: 0.9,
    muscleStrength: 0.0,
    balanceRecovery: 0.0,
    protectHead: false,
    protectVitals: false,
    flailIntensity: 0.8,
    recoverTime: 3.0,
    muscleSpasms: true
  }
};

/**
 * Euphoria behavior controller
 */
export class EuphoriaController {
  constructor(game, character) {
    this.game = game;
    this.character = character;
    this.ragdoll = null;
    this.activeProfile = null;
    this.active = false;
    this.blendWeight = 0;
    this.blendSpeed = 5.0; // blend speed
    this.profile = null;
    this.profileStartTime = 0;
    this.recoveryTimer = 0;

    // Body parts references
    this.bones = new Map();
    this.constraints = new Map();
    this.ragdollBodies = new Map();

    // Muscle controllers
    this.muscles = new Map();
    this.muscleTargets = new Map();

    // Balance/balance recovery
    this.balanceTarget = null;
    this.balanceStrength = 0;

    // Protective behaviors
    this.protectAreas = {
      head: 1.0,
      chest: 0.8,
      abdomen: 0.6,
      limbs: 0.4
    };
  }

  /**
   * Initialize ragdoll physics bodies
   */
  initializeRagdoll(characterModel, physicsWorld) {
    if (this.ragdoll) return;

    const boneMap = new Map();
    this.ragdollBodies = new Map();

    // Create physics bodies for each bone
    for (const [boneName, boneDef] of Object.entries(RAGDOLL_BONES)) {
      const bone = this.findBone(characterModel, boneName);
      if (!bone) continue;

      // Create physics body
      const shape = this.createCollisionShape(boneDef);
      const body = this.createPhysicsBody(boneDef, bone);

      this.ragdollBodies.set(boneName, {
        body,
        bone,
        definition: boneDef,
        originalTransform: {
          position: bone.position.clone(),
          quaternion: bone.quaternion.clone()
        }
      });
    }

    // Create constraints
    this.createConstraints();

    // Initially disable ragdoll (kinematic)
    this.setRagdollActive(false);
  }

  findBone(model, boneName) {
    // Traverse model to find bone by name
    let found = null;
    model.traverse(node => {
      if (node.name === boneName || node.name.endsWith(boneName)) {
        found = node;
      }
    });
    return found;
  }

  createCollisionShape(boneDef) {
    // Create capsule or sphere shape based on bone
    if (boneDef.radius) {
      return new CANNON.Sphere(boneDef.radius);
    }
    return new CANNON.Box(new CANNON.Vec3(0.1, 0.1, 0.1));
  }

  createPhysicsBody(boneDef, threeBone) {
    const shape = this.createCollisionShape(boneDef);
    const body = new CANNON.Body({
      mass: boneDef.mass,
      shape: shape,
      material: new CANNON.Material('ragdoll')
    });

    // Position at bone location
    const pos = new THREE.Vector3();
    boneDef.getWorldPosition(pos);
    body.position.set(pos.x, pos.y, pos.z);

    return body;
  }

  createConstraints() {
    for (const [constraintName, constraintDef] of Object.entries(RAGDOLL_CONSTRAINTS)) {
      const [boneA, boneB] = constraintName.split('-');
      const bodyA = this.ragdollBodies.get(boneA)?.body;
      const bodyB = this.ragdollBodies.get(boneB)?.body;

      if (!bodyA || !bodyB) continue;

      let constraint;
      if (constraintDef.type === 'hinge') {
        const axis = constraintDef.axis.clone();
        const constraint = new CANNON.HingeConstraint(bodyA, bodyB, {
          pivotA: new CANNON.Vec3(0, 0, 0),
          pivotB: new CANNON.Vec3(0, 0, 0),
          axisA: new CANNON.Vec3(axis.x, axis.y, axis.z),
          axisB: new CANNON.Vec3(axis.x, axis.y, axis.z),
          angle: constraintDef.angle
        });
        this.constraints.set(constraintName, constraint);
      } else if (constraintDef.type === 'coneTwist') {
        const constraint = new CANNON.ConeTwistConstraint(bodyA, bodyB, {
          pivotA: new CANNON.Vec3(0, 0, 0),
          pivotB: new CANNON.Vec3(0, 0, 0),
          axisA: new CANNON.Vec3(0, 1, 0),
          axisB: new CANNON.Vec3(0, 1, 0),
          maxTwistAngle: constraintDef.twistAngle,
          maxSwingAngle: constraintDef.swingAngle
        });
        this.constraints.set(constraintName, constraint);
      }
    }
  }

  /**
   * Activate ragdoll with specific profile
   */
  activate(profileName, options = {}) {
    if (this.active && this.activeProfile === profileName) return;

    const profile = EUPHORIA_PROFILES[profileName];
    if (!profile) {
      console.warn(`Euphoria profile "${profileName}" not found`);
      return;
    }

    this.active = true;
    this.activeProfile = profileName;
    this.profile = { ...profile, ...options };
    this.profileStartTime = performance.now();
    this.recoveryTimer = profile.recoverTime || 0;

    // Enable ragdoll physics
    this.setRagdollActive(true);

    // Apply profile settings
    this.applyProfile(profile);

    // Store original animation state
    this.wasAnimated = this.character.mixer?.timeScale !== undefined;
    if (this.character.mixer) {
      this.character.mixer.timeScale = 0; // Stop animations
    }

    console.log(`[Euphoria] Activated profile: ${profileName}`);
  }

  applyProfile(profile) {
    // Set physics parameters
    if (this.ragdollBodies) {
      for (const [, data] of this.ragdollBodies) {
        data.body.material.friction = 0.5;
        data.body.linearDamping = profile.damping;
        data.body.angularDamping = profile.damping * 0.5;
      }
    }

    // Configure muscles
    this.muscleStrength = profile.muscleStrength;
    this.balanceRecovery = profile.balanceRecovery;
    this.protectHead = profile.protectHead;
    this.protectVitals = profile.protectVitals;
    this.flailIntensity = profile.flailIntensity;

    // Set death pose if specified
    if (profile.deathPose) {
      this.deathPose = profile.deathPose;
    }

    // Configure protective behaviors
    if (profile.protectHead) {
      this.protectAreas.head = 1.0;
    }
    if (profile.protectVitals) {
      this.protectAreas.chest = 0.8;
      this.protectAreas.abdomen = 0.6;
    }

    // Muscle spasms for tased
    if (profile.muscleSpasms) {
      this.muscleSpasms = true;
      this.spasmTimer = 0;
      this.spasmInterval = 0.1;
    }
  }

  /**
   * Deactivate euphoria, blend back to animation
   */
  deactivate(blendTime = 1.0) {
    if (!this.active) return;

    this.active = false;
    this.activeProfile = null;
    this.profile = null;

    // Blend back to animation
    this.blendWeight = 1.0;
    this.targetBlendWeight = 0;
    this.blendDuration = blendTime;
    this.blendStartTime = performance.now();

    // Restore animation
    if (this.character.mixer) {
      this.character.mixer.timeScale = 1;
    }

    // Disable ragdoll physics gradually
    this.setRagdollActive(false);
  }

  /**
   * Update euphoria simulation
   */
  update(dt) {
    if (!this.active && this.blendWeight <= 0) return;

    const timeSinceActivation = (performance.now() - this.profileStartTime) / 1000;

    // Handle blend out
    if (!this.active && this.blendWeight > 0) {
      const elapsed = (performance.now() - this.blendStartTime) / 1000;
      this.blendWeight = Math.max(0, 1 - elapsed / this.blendDuration);
      if (this.blendWeight <= 0) {
        this.setRagdollActive(false);
      }
    }

    if (!this.active) return;

    const profile = this.activeProfile ? EUPHORIA_PROFILES[this.activeProfile] : null;

    // Check for auto-recovery
    if (this.profile.recoverTime && timeSinceActivation > this.profile.recoverTime) {
      this.deactivate(2.0);
      return;
    }

    // Update muscle controllers
    this.updateMuscles(dt);

    // Update balance recovery
    this.updateBalance(dt);

    // Update protective behaviors
    this.updateProtectiveBehaviors(dt);

    // Handle specific profile behaviors
    this.updateProfileBehavior(dt);

    // Blend with animation
    this.updateBlend(dt);

    // Check recovery conditions
    this.checkRecovery();
  }

  updateMuscles(dt) {
    if (!this.ragdollBodies) return;

    for (const [boneName, data] of this.ragdollBodies) {
      const body = data.body;
      const bone = data.bone;

      if (!body || !bone) continue;

      // Get target orientation from animation (if blending)
      let targetQuat = new THREE.Quaternion();
      if (this.blendWeight > 0 && this.wasAnimated) {
        bone.getWorldQuaternion(targetQuat);
      } else {
        // Euphoria muscle target - try to maintain upright posture
        if (this.muscleStrength > 0) {
          // Calculate upright orientation
          const up = new THREE.Vector3(0, 1, 0);
          const boneUp = new THREE.Vector3(0, 1, 0).applyQuaternion(bone.quaternion);
          const targetUp = new THREE.Vector3(0, 1, 0);

          // Slerp towards upright
          const targetQuat = new THREE.Quaternion().setFromUnitVectors(boneUp, targetUp);
          targetQuat.multiply(bone.quaternion);

          // Apply muscle force
          const currentQuat = body.quaternion;
          const deltaQuat = new THREE.Quaternion().multiplyQuaternions(targetQuat, currentQuat.clone().invert());

          // Convert to angular velocity
          const angle = 2 * Math.acos(Math.min(1, Math.max(-1, deltaQuat.w)));
          const axis = new THREE.Vector3(deltaQuat.x, deltaQuat.y, deltaQuat.z).normalize();

          if (angle > 0.01) {
            const torque = axis.multiplyScalar(angle * this.muscleStrength * 500);
            body.applyTorque(new CANNON.Vec3(torque.x, torque.y, torque.z));
          }
        }
      }
    }
  }

  updateBalance(dt) {
    if (this.balanceRecovery <= 0) return;

    // Find center of mass
    let com = new THREE.Vector3();
    let totalMass = 0;
    for (const [, data] of this.ragdollBodies) {
      if (data.body) {
        com.add(data.body.position.clone().multiplyScalar(data.definition.mass));
        totalMass += data.definition.mass;
      }
    }
    if (totalMass > 0) com.divideScalar(totalMass);

    // Calculate balance error
    const feet = ['leftFoot', 'rightFoot'];
    let footContact = 0;
    let footCenter = new THREE.Vector3();

    for (const footName of feet) {
      const footData = this.ragdollBodies.get(footName);
      if (footData?.body && footData.body.velocity.length() < 0.1) {
        footContact++;
        footCenter.add(footData.body.position);
      }
    }

    if (footContact > 0) {
      footCenter.divideScalar(footContact);

      // Calculate balance error
      const balanceError = new THREE.Vector3().subVectors(com, footCenter);
      balanceError.y = 0;

      if (balanceError.length() > 0.1) {
        // Apply corrective forces
        const correctionForce = balanceError.multiplyScalar(this.balanceRecovery * 500);
        for (const [, data] of this.ragdollBodies) {
          if (data.body) {
            data.body.applyForce(
              new CANNON.Vec3(correctionForce.x, 0, correctionForce.z),
              data.body.position
            );
          }
        }
      }
    }
  }

  updateProtectiveBehaviors(dt) {
    // Protect head - try to keep head up
    if (this.protectAreas.head > 0.5) {
      const headData = this.ragdollBodies.get('head');
      const neckData = this.ragdollBodies.get('neck');

      if (headData?.body && neckData?.body) {
        // Apply torque to keep head up
        const headUp = new THREE.Vector3(0, 1, 0).applyQuaternion(headData.body.quaternion);
        const targetUp = new THREE.Vector3(0, 1, 0);
        const dot = headUp.dot(targetUp);

        if (dot < 0.5) { // Head tilted too far
          const torque = new THREE.Vector3().crossVectors(headUp, targetUp).multiplyScalar(200 * this.protectAreas.head);
          headData.body.applyTorque(new CANNON.Vec3(torque.x, torque.y, torque.z));
        }
      }

      // Protect vitals - curl up
      if (this.protectAreas.chest > 0.5) {
        const spineData = this.ragdollBodies.get('spine');
        const hipsData = this.ragdollBodies.get('hips');

        if (spineData?.body && hipsData?.body) {
          // Curl forward slightly
          const torque = new CANNON.Vec3(0, 50 * this.protectAreas.chest, 0);
          spineData.body.applyTorque(torque);
        }
      }
    }

    // Muscle spasms for tased
    if (this.muscleSpasms) {
      this.spasmTimer += dt;
      if (this.spasmTimer > this.spasmInterval) {
        this.spasmTimer = 0;
        // Apply random muscle contractions
        for (const [, data] of this.ragdollBodies) {
          if (data.body && Math.random() < 0.3) {
            const torque = new CANNON.Vec3(
              (Math.random() - 0.5) * 100,
              (Math.random() - 0.5) * 100,
              (Math.random() - 0.5) * 100
            );
            data.body.applyTorque(torque);
          }
        }
      }
    }
  }

  updateProfileBehavior(dt) {
    const profile = this.activeProfile ? EUPHORIA_PROFILES[this.activeProfile] : null;
    if (!profile) return;

    switch (this.activeProfile) {
      case 'death':
        // Gradual relaxation
        break;
      case 'unconscious':
        // Complete limpness
        break;
      case 'tased':
        // Muscle spasms handled in protective behaviors
        break;
      case 'shotImpact':
      case 'vehicleHit':
        // Apply impact forces already applied at activation
        break;
    }
  }

  updateBlend(dt) {
    if (!this.active && this.blendWeight > 0) {
      const elapsed = (performance.now() - this.blendStartTime) / 1000;
      this.blendWeight = Math.max(0, 1 - elapsed / this.blendDuration);

      if (this.blendWeight <= 0) {
        this.setRagdollActive(false);
      }
    }

    // Apply blend to bone transforms
    if (this.blendWeight < 1.0) {
      for (const [boneName, data] of this.ragdollBodies) {
        if (!data.bone || !data.body) continue;

        const animQuat = data.bone.quaternion;
        const physQuat = new THREE.Quaternion(
          data.body.quaternion.x,
          data.body.quaternion.y,
          data.body.quaternion.z,
          data.body.quaternion.w
        );

        // Slerp between animation and physics
        THREE.Quaternion.slerp(data.bone.quaternion, physQuat, animQuat, 1 - this.blendWeight);
      }
    }
  }

  checkRecovery() {
    if (!this.active) return;

    // Check if character has stabilized
    let maxVelocity = 0;
    for (const [, data] of this.ragdollBodies) {
      if (data.body) {
        maxVelocity = Math.max(maxVelocity, data.body.velocity.length());
      }
    }

    // Check if settled
    if (maxVelocity < 0.1) {
      this.recoveryTimer += 1/60; // assuming 60fps
      if (this.recoveryTimer > (this.profile.recoverTime || 5)) {
        this.deactivate(2.0);
      }
    } else {
      this.recoveryTimer = 0;
    }
  }

  /**
   * Apply external force (bullet hit, explosion, vehicle hit)
   */
  applyImpact(force, point, direction, profileName = 'shotImpact') {
    // Activate appropriate profile if not active
    if (!this.active) {
      this.activate(profileName, { impactForce: force, impactPoint: point, impactDirection: direction });
    } else if (this.activeProfile !== profileName) {
      // Escalate profile if needed
      const currentProfile = EUPHORIA_PROFILES[this.activeProfile];
      const newProfile = EUPHORIA_PROFILES[profileName];
      if (newProfile.flailIntensity > this.profile.flailIntensity) {
        this.activate(profileName);
      }
    }

    // Apply force to relevant body parts
    const forceVec = new CANNON.Vec3(force.x, force.y, force.z);

    // Find closest body part
    let closestBody = null;
    let closestDist = Infinity;

    for (const [, data] of this.ragdollBodies) {
      if (data.body) {
        const dist = data.body.position.distanceTo(force);
        if (dist < closestDist) {
          closestDist = dist;
          closestBody = data.body;
        }
      }
    }

    if (closestBody) {
      // Apply force at impact point
      closestBody.applyForce(new CANNON.Vec3(force.x, force.y, force.z), new CANNON.Vec3(point.x, point.y, point.z));

      // Apply torque for rotational effect
      const torque = new CANNON.Vec3().cross(
        new CANNON.Vec3(point.x - closestBody.position.x, point.y - closestBody.position.y, point.z - closestBody.position.z),
        new CANNON.Vec3(force.x, force.y, force.z)
      );
      closestBody.applyTorque(torque);
    }
  }

  /**
   * Handle specific hit reactions
   */
  handleHit(hitInfo) {
    const { type, damage, point, direction, force } = hitInfo;

    // Activate appropriate profile
    let profile = 'shotImpact';
    if (type === 'explosion') profile = 'explosion';
    else if (type === 'vehicle') profile = 'vehicleHit';
    else if (type === 'melee') profile = 'meleeHit';
    else if (type === 'taser') profile = 'tased';
    else if (type === 'fall') profile = 'fall';

    this.activate(profile, { impactForce: hitInfo.force, impactPoint: hitInfo.point, impactDirection: hitInfo.direction });

    // Apply damage forces
    this.applyImpact(hitInfo.force, hitInfo.point, hitInfo.direction);
  }

  /**
   * Set ragdoll active/inactive
   */
  setRagdollActive(active) {
    if (this.ragdollBodies) {
      for (const [, data] of this.ragdollBodies) {
        if (data.body) {
          data.body.type = active ? CANNON.Body.DYNAMIC : CANNON.Body.KINEMATIC;
          data.body.collisionResponse = active;
        }
      }
    }

    // Enable/disable constraints
    for (const [, constraint] of this.constraints) {
      constraint.enabled = active;
    }
  }

  /**
   * Get current state for save/serialize
   */
  getState() {
    const state = {
      active: this.active,
      activeProfile: this.activeProfile,
      blendWeight: this.blendWeight,
      profileStartTime: this.profileStartTime,
      ragdollBodies: []
    };

    for (const [boneName, data] of this.ragdollBodies) {
      if (data.body) {
        state.ragdollBodies.push({
          boneName,
          position: { x: data.body.position.x, y: data.body.position.y, z: data.body.position.z },
          rotation: { x: data.body.quaternion.x, y: data.body.quaternion.y, z: data.body.quaternion.z, w: data.body.quaternion.w },
          velocity: { x: data.body.velocity.x, y: data.body.velocity.y, z: data.body.velocity.z },
          angularVelocity: { x: data.body.angularVelocity.x, y: data.body.angularVelocity.y, z: data.body.angularVelocity.z }
        });
      }
    }

    return state;
  }

  /**
   * Restore from state
   */
  restoreState(state) {
    this.active = state.active;
    this.activeProfile = state.activeProfile;
    this.blendWeight = state.blendWeight;
    this.profileStartTime = state.profileStartTime;

    for (const bodyState of state.ragdollBodies) {
      const data = this.ragdollBodies.get(bodyState.boneName);
      if (data?.body) {
        data.body.position.set(bodyState.position.x, bodyState.position.y, bodyState.position.z);
        data.body.quaternion.set(bodyState.rotation.x, bodyState.rotation.y, bodyState.rotation.z, bodyState.rotation.w);
        data.body.velocity.set(bodyState.velocity.x, bodyState.velocity.y, bodyState.velocity.z);
        data.body.angularVelocity.set(bodyState.angularVelocity.x, bodyState.angularVelocity.y, bodyState.angularVelocity.z);
      }
    }
  }
}

export default {
  RAGDOLL_BONES,
  RAGDOLL_CONSTRAINTS,
  EUPHORIA_PROFILES,
  EuphoriaController
};