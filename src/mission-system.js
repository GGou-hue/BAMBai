/**
 * BAMBai Mission System
 * GTA-style mission system with strand-based progression, checkpoints, Gold/Silver/Bronze medals, replay
 */

import * as THREE from 'three';

/**
 * Medal tiers
 */
export const MedalTier = {
  NONE: 'none',
  BRONZE: 'bronze',
  SILVER: 'silver',
  GOLD: 'gold'
};

/**
 * Mission strand types
 */
export const StrandType = {
  MAIN: 'main',           // Main story
  SIDE: 'side',           // Side missions
  STRANDS: 'strands',     // Character-specific strands
  ACTIVITY: 'activity',   // Open world activities
  HEIST: 'heist',         // Multi-part heists
  RACE: 'race',           // Races
  COLLECTIBLE: 'collectible' // Collectibles
};

/**
 * Mission status
 */
export const MissionStatus = {
  LOCKED: 'locked',
  AVAILABLE: 'available',
  ACTIVE: 'active',
  COMPLETED: 'completed',
  FAILED: 'failed',
  REPLAYABLE: 'replayable'
};

/**
 * Checkpoint types
 */
export const CheckpointType = {
  START: 'start',
  OBJECTIVE: 'objective',
  MIDPOINT: 'midpoint',
  FINAL: 'final',
  OPTIONAL: 'optional'
};

/**
 * Medal criteria
 */
export const MedalCriteria = {
  TIME: 'time',              // Complete under time limit
  ACCURACY: 'accuracy',      // Shooting accuracy %
  DAMAGE_TAKEN: 'damage_taken', // Damage taken
  HEADSHOTS: 'headshots',    // Headshot count/kills ratio
  STEALTH: 'stealth',        // Not detected
  VEHICLE_DAMAGE: 'vehicle_damage', // Vehicle health remaining
  STYLE_POINTS: 'style_points', // Driving/combat style
  COLLECTIBLES: 'collectibles', // Items found
  NO_DEATHS: 'no_deaths',    // No deaths
  NO_RETRIES: 'no_retries'   // No checkpoints used
};

/**
 * Medal thresholds (example for a mission)
 */
export const DEFAULT_MEDAL_THRESHOLDS = {
  [MedalTier.GOLD]: {
    [MedalCriteria.TIME]: 300,        // seconds
    [MedalCriteria.ACCURACY]: 70,     // percent
    [MedalCriteria.DAMAGE_TAKEN]: 10, // percent
    [MedalCriteria.HEADSHOTS]: 0.5,   // ratio
    [MedalCriteria.STEALTH]: true,
    [MedalCriteria.VEHICLE_DAMAGE]: 80, // percent
    [MedalCriteria.STYLE_POINTS]: 10000,
    [MedalCriteria.COLLECTIBLES]: 1.0, // ratio
    [MedalCriteria.NO_DEATHS]: true,
    [MedalCriteria.NO_RETRIES]: true
  },
  [MedalTier.SILVER]: {
    [MedalCriteria.TIME]: 450,
    [MedalCriteria.ACCURACY]: 50,
    [MedalCriteria.DAMAGE_TAKEN]: 25,
    [MedalCriteria.HEADSHOTS]: 0.3,
    [MedalCriteria.STEALTH]: false,
    [MedalCriteria.VEHICLE_DAMAGE]: 50,
    [MedalCriteria.STYLE_POINTS]: 5000,
    [MedalCriteria.COLLECTIBLES]: 0.7,
    [MedalCriteria.NO_DEATHS]: false,
    [MedalCriteria.NO_RETRIES]: false
  },
  [MedalTier.BRONZE]: {
    [MedalCriteria.TIME]: 600,
    [MedalCriteria.ACCURACY]: 30,
    [MedalCriteria.DAMAGE_TAKEN]: 50,
    [MedalCriteria.HEADSHOTS]: 0.1,
    [MedalCriteria.STEALTH]: false,
    [MedalCriteria.VEHICLE_DAMAGE]: 20,
    [MedalCriteria.STYLE_POINTS]: 1000,
    [MedalCriteria.COLLECTIBLES]: 0.3,
    [MedalCriteria.NO_DEATHS]: false,
    [MedalCriteria.NO_RETRIES]: false
  }
};

/**
 * Mission checkpoint
 */
export class MissionCheckpoint {
  constructor(data) {
    this.id = data.id;
    this.missionId = data.missionId;
    this.type = data.type || 'objective';
    this.name = data.name;
    this.description = data.description;
    this.position = data.position ? new THREE.Vector3().fromArray(data.position) : null;
    this.radius = data.radius || 5.0;
    this.objectives = data.objectives || [];
    this.optional = data.optional || false;
    this.onComplete = data.onComplete;
    this.onFail = data.onFail;
    this.medalCriteria = data.medalCriteria || {};
  }
}

/**
 * Mission definition
 */
export class Mission {
  constructor(data) {
    this.id = data.id;
    this.strandId = data.strandId;
    this.name = data.name;
    this.description = data.description;
    this.briefing = data.briefing || '';
    this.type = data.type || 'side';
    this.protagonist = data.protagonist;
    this.region = data.region;
    this.difficulty = data.difficulty || 1; // 1-5
    this.estimatedTime = data.estimatedTime || 600; // seconds

    // Prerequisites
    this.prerequisites = data.prerequisites || [];

    // Checkpoints
    this.checkpoints = (data.checkpoints || []).map(cp => new MissionCheckpoint({
      ...cp,
      missionId: this.id
    }));

    // Medal thresholds
    this.medalThresholds = data.medalThresholds || {
      [MedalTier.GOLD]: { ...DEFAULT_MEDAL_THRESHOLDS[MedalTier.GOLD] },
      [MedalTier.SILVER]: { ...DEFAULT_MEDAL_THRESHOLDS[MedalTier.SILVER] },
      [MedalTier.BRONZE]: { ...DEFAULT_MEDAL_THRESHOLDS[MedalTier.BRONZE] }
    };

    // Rewards
    this.rewards = {
      money: data.money || 0,
      reputation: data.reputation || 0,
      unlocks: data.unlocks || [],
      items: data.items || []
    };

    // Replay
    this.replayable = data.replayable !== false;
    this.bestMedal = MedalTier.NONE;
    this.bestTime = Infinity;
    this.completionCount = 0;

    // Fail conditions
    this.failConditions = data.failConditions || {
      playerDeath: true,
      vehicleDestroyed: true,
      timeLimit: 0, // 0 = no limit
      targetEscaped: false,
      targetDied: false,
      vehicleDestroyed: false,
      detection: false // for stealth missions
    };

    // Optional objectives
    this.optionalObjectives = data.optionalObjectives || [];

    // Metadata
    this.id = this.id || this.generateId();
    this.version = 1;
  }

  generateId() {
    return 'mission_' + Math.random().toString(36).substr(2, 9);
  }

  /**
   * Get next checkpoint in sequence
   */
  getNextCheckpoint(currentCheckpointId) {
    const currentIndex = this.checkpoints.findIndex(cp => cp.id === currentCheckpointId);
    if (currentIndex === -1) return this.checkpoints[0];
    return this.checkpoints[currentIndex + 1] || null;
  }

  /**
   * Get checkpoint by ID
   */
  getCheckpoint(id) {
    return this.checkpoints.find(cp => cp.id === id);
  }

  /**
   * Calculate medal earned based on mission stats
   */
  calculateMedal(stats) {
    const thresholds = this.medalThresholds;

    // Check Gold
    if (this.meetsThresholds(stats, this.medalThresholds[MedalTier.GOLD])) {
      return MedalTier.GOLD;
    }
    if (this.meetsThresholds(stats, this.medalThresholds[MedalTier.SILVER])) {
      return MedalTier.SILVER;
    }
    if (this.meetsThresholds(stats, this.medalThresholds[MedalTier.BRONZE])) {
      return MedalTier.BRONZE;
    }
    return MedalTier.NONE;
  }

  meetsThresholds(stats, thresholds) {
    for (const [criterion, threshold] of Object.entries(thresholds)) {
      const statValue = stats[criterion];
      if (statValue === undefined) continue;

      if (typeof threshold === 'boolean') {
        if (statValue !== threshold) return false;
      } else if (typeof threshold === 'number') {
        if (criterion === MedalCriteria.TIME || criterion === MedalCriteria.DAMAGE_TAKEN) {
          // Lower is better
          if (statValue > threshold) return false;
        } else {
          // Higher is better
          if (statValue < threshold) return false;
        }
      }
    }
    return true;
  }

  /**
   * Get mission progress (0-1)
   */
  getProgress(completedCheckpointIds) {
    if (this.checkpoints.length === 0) return 1;
    const completed = this.checkpoints.filter(cp => completedCheckpointIds.includes(cp.id)).length;
    return completed / this.checkpoints.length;
  }

  /**
   * Check if mission can be started
   */
  canStart(completedMissionIds) {
    return this.prerequisites.every(prereq => completedMissionIds.includes(prereq));
  }

  /**
   * Get next checkpoint
   */
  getNextCheckpoint(completedCheckpointIds) {
    return this.checkpoints.find(cp => !completedCheckpointIds.includes(cp.id));
  }

  /**
   * Export for save
   */
  toJSON() {
    return {
      id: this.id,
      strandId: this.strandId,
      name: this.name,
      bestMedal: this.bestMedal,
      bestTime: this.bestTime,
      completionCount: this.completionCount,
      completedCheckpoints: this.checkpoints.filter(cp => cp.completed).map(cp => cp.id)
    };
  }
}

/**
 * Mission Strand - collection of missions with progression
 */
export class MissionStrand {
  constructor(data) {
    this.id = data.id;
    this.name = data.name;
    this.description = data.description;
    this.type = data.type || 'side';
    this.protagonist = data.protagonist;
    this.prerequisites = data.prerequisites || [];
    this.missions = data.missions || [];
    this.rewards = data.rewards || { money: 0, reputation: 0, unlocks: [] };
    this.unlocks = data.unlocks || [];
    this.isMainStory = data.isMainStory || false;
    this.region = data.region;
    this.icon = data.icon || '📋';
    this.color = data.color || '#ffaa22';
    this.order = data.order || 0;
  }

  getAvailableMissions(completedMissionIds) {
    return this.missions.filter(m => m.canStart(completedMissionIds));
  }

  getNextMission(completedMissionIds) {
    return this.missions.find(m => !completedMissionIds.includes(m.id) && m.canStart(completedMissionIds));
  }

  getProgress(completedMissionIds) {
    const completed = this.missions.filter(m => completedMissionIds.includes(m.id)).length;
    return this.missions.length > 0 ? completed / this.missions.length : 1;
  }
}

/**
 * Mission Manager - handles all mission logic
 */
export class MissionManager {
  constructor(game) {
    this.game = game;
    this.strands = new Map();
    this.missions = new Map();
    this.activeMission = null;
    this.activeCheckpoint = null;
    this.completedMissions = new Set();
    this.completedCheckpoints = new Set();
    this.missionStats = {
      shotsFired: 0,
      shotsHit: 0,
      headshots: 0,
      kills: 0,
      damageTaken: 0,
      maxHealth: 100,
      startTime: 0,
      checkpointsUsed: 0,
      deaths: 0,
      retries: 0,
      vehicleDamage: 0,
      maxVehicleHealth: 100,
      headshots: 0,
      kills: 0,
      stealthKills: 0,
      detected: false,
      stylePoints: 0,
      collectiblesFound: 0,
      totalCollectibles: 0,
      vehicleDamageTaken: 0,
      maxVehicleHealth: 100,
      collectiblesFound: 0,
      totalCollectibles: 0
    };
    this.missionStartTime = 0;
    this.activeCheckpoint = null;
    this.activeMission = null;
    this.currentCheckpointIndex = 0;
    this.checkpointRetries = 0;
    this.missionStartTime = 0;
    this.checkpointRetries = 0;

    // Strand tracking
    this.activeStrand = null;
    this.completedStrands = new Set();

    // Replay
    this.replayData = null;
    this.isReplaying = false;
    this.replayData = null;

    // Gold medal notifications
    this.goldMedalToastShown = false;

    // Callbacks
    this.onMissionStart = null;
    this.onMissionComplete = null;
    this.onMissionFailed = null;
    this.onCheckpointReached = null;
    this.onMedalEarned = null;
  }

  /**
   * Register a mission
   */
  registerMission(mission) {
    this.missions.set(mission.id, mission);
    if (mission.strandId) {
      if (!this.strands.has(mission.strandId)) {
        console.warn(`Strand ${mission.strandId} not registered for mission ${mission.id}`);
      }
    }
  }

  /**
   * Register a strand
   */
  registerStrand(strand) {
    this.strands.set(strand.id, strand);
  }

  /**
   * Start a mission
   */
  startMission(missionId, isReplay = false) {
    const mission = this.missions.get(missionId);
    if (!mission) {
      console.error(`Mission ${missionId} not found`);
      return false;
    }

    if (!mission.canStart(this.getCompletedMissionIds())) {
      this.game?.hud?.toast?.('Prerequisites not met', 3000);
      return false;
    }

    // Reset stats
    this.resetMissionStats();
    this.activeMission = this.missions.get(missionId);
    this.activeMission = mission;
    this.activeCheckpoint = null;
    this.currentCheckpointIndex = 0;
    this.checkpointRetries = 0;
    this.missionStartTime = performance.now();
    this.missionStartTime = performance.now();
    this.checkpointRetries = 0;
    this.isReplaying = false;
    this.goldMedalToastShown = false;

    // Reset stats
    this.resetMissionStats();

    // Set active strand
    if (mission.strandId) {
      this.activeStrand = this.strands.get(mission.strandId);
    }

    // Activate first checkpoint
    if (mission.checkpoints.length > 0) {
      this.activateCheckpoint(mission.checkpoints[0]);
    }

    // Setup replay recording if not replay
    if (!isReplay) {
      this.replayData = {
        missionId: missionId,
        startTime: Date.now(),
        events: [],
        checkpoints: []
      };
    }

    this.activeMission = mission;
    this.missionStartTime = performance.now();
    this.checkpointRetries = 0;

    // Notify
    this.game?.hud?.toast?.(`Mission: ${mission.name}`, 4000);
    if (this.onMissionStart) this.onMissionStart(mission);

    return true;
  }

  /**
   * End current mission (completion or failure)
   */
  endMission(success, reason = '') {
    if (!this.activeMission) return false;

    const mission = this.activeMission;
    const timeElapsed = (performance.now() - this.missionStartTime) / 1000;

    if (success) {
      // Calculate medal
      const stats = this.getMissionStats();
      const medal = this.activeMission.calculateMedal(this.getMissionStats());

      // Update best medal/time
      if (this.bestMedal === MedalTier.NONE || this.getMedalTier(this.bestMedal) < this.getMedalTier(medal)) {
        this.bestMedal = medal;
      }
      if (this.missionStats.time < this.bestTime) {
        this.bestTime = this.missionStats.time;
      }
      this.bestMedal = medal;
      this.bestTime = Math.min(this.bestTime || Infinity, this.missionStats.time);
      this.completionCount++;
      this.completedMissions.add(this.activeMission.id);
      this.completedCheckpoints.clear();

      // Award rewards
      this.awardRewards(this.activeMission.rewards);

      // Unlock strand progress
      this.checkStrandProgress();

      // Gold medal toast
      if (medal === MedalTier.GOLD && !this.goldMedalToastShown) {
        this.game?.hud?.toast?.(`🥇 GOLD MEDAL! ${this.activeMission.name}`, 5000);
        this.goldMedalToastShown = true;
      } else if (medal === MedalTier.SILVER) {
        this.game?.hud?.toast?.(`🥈 SILVER MEDAL`, 3000);
      } else if (medal === MedalTier.BRONZE) {
        this.game?.hud?.toast?.(`🥉 BRONZE MEDAL`, 3000);
      } else {
        this.game?.hud?.toast?.(`Mission Complete: ${this.activeMission.name}`, 4000);
      }

      // Record completion
      this.completedMissions.add(this.activeMission.id);
      this.completedMissions.add(this.activeMission.id);
      this.completionCount++;
      this.activeMission.bestMedal = this.bestMedal;
      this.activeMission.bestTime = this.bestTime;
      this.activeMission.completionCount = this.activeMission.completionCount + 1;

      // Strand progress
      this.checkStrandProgress();

      // Replay data
      if (this.replayData) {
        this.replayData.endTime = Date.now();
        this.replayData.success = true;
        this.replayData.medal = medal;
        this.replayData.time = this.missionStats.time;
      }

      if (this.onMissionComplete) this.onMissionComplete(this.activeMission, medal, this.missionStats);
    } else {
      // Mission failed
      this.game?.hud?.toast?.(`Mission Failed: ${reason}`, 4000);
      if (this.onMissionFailed) this.onMissionFailed(this.activeMission, reason);
    }

    // Cleanup
    this.activeMission = null;
    this.activeCheckpoint = null;
    this.currentCheckpointIndex = 0;
    this.checkpointRetries = 0;

    if (this.onMissionComplete) this.onMissionComplete(this.activeMission, success, reason);
    if (!success && this.onMissionFailed) this.onMissionFailed(this.activeMission, reason);

    this.activeMission = null;
    this.activeCheckpoint = null;
    this.currentCheckpointIndex = 0;
    this.checkpointRetries = 0;
    this.missionStats = {};
    this.goldMedalToastShown = false;
    this.isReplaying = false;
    this.replayData = null;

    return true;
  }

  /**
   * Activate a checkpoint
   */
  activateCheckpoint(checkpoint) {
    this.activeCheckpoint = checkpoint;
    this.completedCheckpoints.add(checkpoint.id);
    this.checkpointRetries = 0;
    this.checkpointRetries = 0;

    if (this.onCheckpointReached) this.onCheckpointReached(checkpoint);
    this.game?.hud?.toast?.(`Checkpoint: ${checkpoint.name}`, 3000);

    // Record for replay
    if (this.replayData) {
      this.replayData.checkpoints.push({
        id: checkpoint.id,
        time: Date.now() - this.replayData.startTime,
        position: this.game.player?.position?.toArray()
      });
    }
  }

  /**
   * Advance to next checkpoint
   */
  advanceCheckpoint() {
    if (!this.activeMission || !this.activeCheckpoint) return false;

    const mission = this.activeMission;
    const currentIndex = mission.checkpoints.findIndex(cp => cp.id === this.activeCheckpoint.id);
    const nextCheckpoint = mission.checkpoints[this.currentCheckpointIndex + 1];

    if (nextCheckpoint) {
      this.currentCheckpointIndex++;
      this.activateCheckpoint(nextCheckpoint);
      return true;
    } else {
      // Mission complete
      this.endMission(true, 'All objectives completed');
      return true;
    }
  }

  /**
   * Handle checkpoint failure (death, failure)
   */
  failCheckpoint(reason = '') {
    this.checkpointRetries++;
    this.missionStats.retries++;
    this.checkpointRetries++;

    if (this.checkpointRetries >= 3) {
      this.endMission(false, 'Too many retries');
      return;
    }

    this.game?.hud?.toast?.(`Checkpoint Failed: ${reason}. Retry ${this.checkpointRetries}/3`, 3000);

    // Respawn at checkpoint
    this.respawnAtCheckpoint();
  }

  respawnAtCheckpoint() {
    if (!this.activeCheckpoint || !this.game?.player) return;

    const cp = this.activeCheckpoint;
    this.game.player.position.set(cp.position.x, cp.position.y + 1, cp.position.z);
    this.game.player.rotation.y = cp.rotation || 0;
    this.game.player.health = this.game.player.maxHealth;
    this.game.player.velocity.set(0, 0, 0);

    // Reset vehicle if in one
    if (this.game.ride) {
      this.game.ride.position.set(cp.position.x, cp.position.y + 1, cp.position.z);
      this.game.ride.rotation.y = cp.rotation || 0;
      this.game.ride.velocity.set(0, 0, 0);
    }

    this.game?.hud?.toast?.(`Respawning at ${this.activeCheckpoint.name}`, 2000);
  }

  /**
   * Update mission timer and check fail conditions
   */
  updateMission(dt) {
    if (!this.activeMission) return;

    // Update mission timer
    this.missionStats.time = (performance.now() - this.missionStartTime) / 1000;

    // Check fail conditions
    const mission = this.activeMission;
    const failConditions = mission.failConditions;

    // Time limit
    if (failConditions.timeLimit > 0 && this.missionStats.time > failConditions.timeLimit) {
      this.endMission(false, 'Time limit exceeded');
      return;
    }

    // Death
    if (failConditions.playerDeath && this.game.player.health <= 0) {
      this.failCheckpoint('Wasted');
      return;
    }

    // Vehicle destroyed
    if (failConditions.vehicleDestroyed && this.game.ride && this.game.ride.health <= 0) {
      this.failCheckpoint('Vehicle Destroyed');
      return;
    }

    // Detection (stealth)
    if (failConditions.detection && this.missionStats.detected) {
      this.endMission(false, 'Detected');
      return;
    }

    // Target escaped
    if (failConditions.targetEscaped && this.activeCheckpoint?.objectives?.some(o => o.type === 'follow' && !o.completed)) {
      // Check if target too far
    }
  }

  /**
   * Record stats during mission
   */
  recordShot(hit, isHeadshot) {
    this.missionStats.shotsFired++;
    if (hit) {
      this.missionStats.shotsHit++;
      if (isHeadshot) this.missionStats.headshots++;
    }
  }

  recordKill(isHeadshot = false, stealth = false) {
    this.missionStats.kills++;
    if (isHeadshot) this.missionStats.headshots++;
    if (stealth) this.missionStats.stealthKills++;
  }

  recordDamageTaken(amount) {
    this.missionStats.damageTaken += amount;
  }

  recordVehicleDamage(amount) {
    this.missionStats.vehicleDamageTaken += amount;
  }

  recordStylePoints(points) {
    this.missionStats.stylePoints += points;
  }

  recordCollectible() {
    this.missionStats.collectiblesFound++;
  }

  setDetected(detected) {
    this.missionStats.detected = detected;
  }

  recordVehicleDamageTaken(amount) {
    this.missionStats.vehicleDamageTaken += amount;
  }

  recordCollectibleFound() {
    this.missionStats.collectiblesFound++;
  }

  setTotalCollectibles(count) {
    this.missionStats.totalCollectibles = count;
  }

  getMissionStats() {
    return {
      time: this.missionStats.time,
      shotsFired: this.missionStats.shotsFired,
      shotsHit: this.missionStats.shotsHit,
      accuracy: this.missionStats.shotsFired > 0 ? this.missionStats.shotsHit / this.missionStats.shotsFired : 0,
      headshots: this.missionStats.headshots,
      kills: this.missionStats.kills,
      damageTaken: this.missionStats.damageTaken,
      maxHealth: this.missionStats.maxHealth,
      checkpointsUsed: this.checkpointRetries,
      deaths: this.missionStats.deaths,
      retries: this.missionStats.retries,
      vehicleDamage: this.missionStats.vehicleDamageTaken,
      maxVehicleHealth: this.missionStats.maxVehicleHealth,
      headshots: this.missionStats.headshots,
      kills: this.missionStats.kills,
      stealthKills: this.missionStats.stealthKills,
      detected: this.missionStats.detected,
      stylePoints: this.missionStats.stylePoints,
      collectiblesFound: this.missionStats.collectiblesFound,
      totalCollectibles: this.missionStats.totalCollectibles,
      time: this.missionStats.time
    };
  }

  resetMissionStats() {
    this.missionStats = {
      shotsFired: 0,
      shotsHit: 0,
      headshots: 0,
      kills: 0,
      damageTaken: 0,
      maxHealth: 100,
      startTime: performance.now(),
      checkpointsUsed: 0,
      deaths: 0,
      retries: 0,
      vehicleDamageTaken: 0,
      maxVehicleHealth: 100,
      headshots: 0,
      kills: 0,
      stealthKills: 0,
      detected: false,
      stylePoints: 0,
      collectiblesFound: 0,
      totalCollectibles: 0,
      vehicleDamageTaken: 0,
      maxVehicleHealth: 100,
      time: 0
    };
    this.missionStartTime = performance.now();
    this.goldMedalToastShown = false;
  }

  /**
   * Check strand progress
   */
  checkStrandProgress() {
    if (!this.activeStrand) return;

    const strand = this.activeStrand;
    const completedInStrand = this.getCompletedMissionIds().filter(id => {
      const m = this.missions.get(id);
      return m && m.strandId === this.activeStrand.id;
    });

    const total = this.activeStrand.missions.length;
    const completed = completedInStrand.length;

    if (completed === total) {
      this.completedStrands.add(this.activeStrand.id);
      this.game?.hud?.toast?.(`Strand Complete: ${this.activeStrand.name}!`, 5000);

      // Award strand rewards
      if (this.activeStrand.rewards) {
        this.awardRewards(this.activeStrand.rewards);
      }
    }
  }

  /**
   * Award mission rewards
   */
  awardRewards(rewards) {
    if (!rewards) return;

    if (rewards.money) this.game?.addMoney?.(rewards.money);
    if (rewards.reputation) this.game?.addReputation?.(rewards.reputation);
    if (rewards.unlocks) rewards.unlocks.forEach(u => this.unlock(u));
    if (rewards.items) rewards.items.forEach(item => this.game?.giveItem?.(item));

    this.game?.hud?.toast?.(`Rewards: ${rewards.money ? `₹${rewards.money}` : ''} ${rewards.reputation ? `Rep: ${rewards.reputation}` : ''}`, 4000);
  }

  getCompletedMissionIds() {
    return Array.from(this.completedMissions);
  }

  checkStrandProgress() {
    // Implemented above
  }

  /**
   * Get available missions for current protagonist
   */
  getAvailableMissions(protagonist) {
    const available = [];
    for (const mission of this.missions.values()) {
      if (mission.protagonist && mission.protagonist !== this.activeProtagonist) continue;
      if (this.completedMissions.has(mission.id)) continue;
      if (!mission.canStart(this.getCompletedMissionIds())) continue;
      available.push(mission);
    }
    return available;
  }

  /**
   * Get missions in strand
   */
  getStrandMissions(strandId) {
    const strand = this.strands.get(strandId);
    if (!strand) return [];
    return strand.missions.map(id => this.missions.get(id)).filter(Boolean);
  }

  /**
   * Start mission replay
   */
  startReplay(missionId) {
    const mission = this.missions.get(missionId);
    if (!mission || !mission.replayable) return false;
    if (!this.completedMissions.has(missionId)) return false;

    this.isReplaying = true;
    return this.startMission(missionId, true);
  }

  /**
   * Get mission statistics for UI
   */
  getMissionStats(missionId) {
    const mission = this.missions.get(missionId);
    if (!mission) return null;

    return {
      id: mission.id,
      name: mission.name,
      bestMedal: mission.bestMedal,
      bestTime: mission.bestTime,
      completionCount: mission.completionCount,
      replayable: mission.replayable
    };
  }

  /**
   * Get all missions for UI
   */
  getAllMissions() {
    return Array.from(this.missions.values()).map(m => ({
      id: m.id,
      name: m.name,
      strandId: m.strandId,
      type: m.type,
      protagonist: m.protagonist,
      bestMedal: m.bestMedal,
      bestTime: m.bestTime,
      completionCount: m.completionCount,
      replayable: m.replayable,
      completed: this.completedMissions.has(m.id),
      available: m.canStart(this.getCompletedMissionIds())
    }));
  }

  /**
   * Get strand progress
   */
  getStrandProgress(strandId) {
    const strand = this.strands.get(strandId);
    if (!strand) return null;

    const completed = strand.missions.filter(m => this.completedMissions.has(m.id)).length;
    return {
      strandId: strand.id,
      name: strand.name,
      completed,
      total: strand.missions.length,
      progress: strand.getProgress(this.getCompletedMissionIds()),
      nextMission: strand.getNextMission(this.getCompletedMissionIds())
    };
  }

  /**
   * Get all strands
   */
  getAllStrands() {
    return Array.from(this.strands.values()).map(s => ({
      id: s.id,
      name: s.name,
      type: s.type,
      progress: s.getProgress(this.getCompletedMissionIds()),
      completed: this.completedStrands.has(s.id),
      color: s.color,
      icon: s.icon
    }));
  }
}

export default {
  MissionManager,
  Mission,
  MissionStrand,
  MissionCheckpoint,
  MedalTier,
  MedalCriteria,
  CheckpointType,
  StrandType,
  DEFAULT_MEDAL_THRESHOLDS,
  MissionStatus
};
