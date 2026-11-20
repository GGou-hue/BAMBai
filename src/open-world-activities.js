/**
 * BAMBai — Open-World Activities Manager (Phase 8)
 * Street Cricket, Taxi/Courier Gigs, Vehicle Garage Tuning,
 * Hidden Cassette Tapes Collectibles, and NPC Relationship Favors.
 */

export class OpenWorldActivitiesManager {
  constructor(game) {
    this.game = game;
    
    // --- 1. Street Cricket Simulation ---
    this.cricket = {
      active: false,
      ground: 'shivajiPark',
      over: 1,
      ball: 0,
      score: 0,
      wickets: 0,
      target: 18,
      history: []
    };

    // --- 2. Gigs & Jobs System (Taxi & Courier) ---
    this.activeJob = null;
    this.completedJobs = 0;
    this.totalEarnings = 0;

    // --- 3. Vehicle Garage Upgrades ---
    this.vehicleUpgrades = new Map();

    // --- 4. Hidden Collectibles: Bambai Golden Cassette Tapes ---
    this.cassettes = [
      { id: 'tape_marine', title: 'Marine Drive Sunset (1982)', zone: 'South Mumbai', pos: { x: -450, z: -820 } },
      { id: 'tape_mills', title: 'Mill Worker Anthem (1974)', zone: 'Central Mills', pos: { x: 380, z: -2850 } },
      { id: 'tape_sewri', title: 'Koli Coastal Melody', zone: 'Sewri Harbour', pos: { x: 1850, z: -3800 } },
      { id: 'tape_dadar', title: 'Platform 6 Evening Beats', zone: 'Dadar Junction', pos: { x: 550, z: -4320 } },
      { id: 'tape_bridge', title: 'Thane Creek Bridge Crossing', zone: 'Mankhurd-Vashi', pos: { x: 7100, z: -7320 } },
      { id: 'tape_vashi', title: 'APMC Market Rhythms', zone: 'Navi Mumbai', pos: { x: 8900, z: -7550 } },
      { id: 'tape_upvan', title: 'Upvan Lake Monsoon Raga', zone: 'Thane', pos: { x: 7600, z: -13800 } },
      { id: 'tape_midc', title: 'Chemical Shift Nights', zone: 'Dombivli MIDC', pos: { x: 12900, z: -15900 } },
      { id: 'tape_kalyan', title: 'Freight Line Whistle', zone: 'Kalyan Yard', pos: { x: 16900, z: -17100 } },
      { id: 'tape_colaba', title: 'Gateway Arabian Sea Waves', zone: 'Colaba Point', pos: { x: -120, z: -150 } }
    ];
    this.collectedTapes = new Set();

    // --- 5. NPC Relationships & Community Favours ---
    this.relationships = {
      'Shobha Aunty': { bond: 3, perk: 'Hot Chai & Poha: Restores 100% Stamina & Health' },
      'Ramanna': { bond: 2, perk: 'Meter Kaali-Peeli Taxi: Free Rides across Central Mumbai' },
      'Salim Bhai': { bond: 2, perk: 'Dock Diesel Supplier: Free Harbour Boat Refueling' },
      'Kavya': { bond: 1, perk: 'Press Archives Pass: Unlocks Confidential Police Folders' },
      'Nikhil': { bond: 4, perk: 'Gully Shortcut Radar: Marks Secret Alleyways on Map' }
    };
  }

  // ---------------------------------------------------------------------------
  // 1. Street Cricket System
  // ---------------------------------------------------------------------------
  startCricketMatch(ground = 'shivajiPark') {
    this.cricket = {
      active: true,
      ground,
      over: 1,
      ball: 0,
      score: 0,
      wickets: 0,
      target: 14 + Math.floor(Math.random() * 8), // 14 to 21 runs target in 1 over
      history: []
    };
    const groundName = ground === 'shivajiPark' ? 'Shivaji Park Ground' : 'Azad Maidan Pitch';
    this.game?.hud?.toast(`🏏 Gully Cricket match started at ${groundName}! Target: ${this.cricket.target} runs in 6 balls.`);
    return this.cricket;
  }

  swingBat(timingQuality = 'good') {
    if (!this.cricket.active) {
      this.startCricketMatch();
    }

    this.cricket.ball += 1;
    let outcome = '0';
    let runs = 0;

    // Timing quality: perfect, good, early, late, miss
    const rand = Math.random();
    if (timingQuality === 'perfect') {
      if (rand < 0.6) { runs = 6; outcome = 'SIX!'; }
      else if (rand < 0.9) { runs = 4; outcome = 'FOUR!'; }
      else { runs = 2; outcome = '2 runs'; }
    } else if (timingQuality === 'good') {
      if (rand < 0.25) { runs = 4; outcome = 'FOUR!'; }
      else if (rand < 0.65) { runs = 2; outcome = '2 runs'; }
      else if (rand < 0.9) { runs = 1; outcome = '1 run'; }
      else { runs = 0; outcome = 'Dot ball'; }
    } else if (timingQuality === 'early' || timingQuality === 'late') {
      if (rand < 0.35) { runs = 1; outcome = '1 run'; }
      else if (rand < 0.7) { runs = 0; outcome = 'Dot ball'; }
      else { this.cricket.wickets += 1; outcome = 'WICKET (Caught!)'; }
    } else {
      if (rand < 0.5) { this.cricket.wickets += 1; outcome = 'WICKET (Bowled!)'; }
      else { outcome = 'Beaten outside off-stump'; }
    }

    this.cricket.score += runs;
    this.cricket.history.push(outcome);

    const matchOver = this.cricket.ball >= 6 || this.cricket.wickets >= 2 || this.cricket.score >= this.cricket.target;
    
    if (matchOver) {
      this.cricket.active = false;
      const won = this.cricket.score >= this.cricket.target;
      if (won) {
        const reward = 500;
        this.game?.addMoney?.(reward);
        this.game?.hud?.toast(`🏆 Match Won! ${this.cricket.score}/${this.cricket.wickets} (Target: ${this.cricket.target}). +₹${reward} & Street Rep!`);
        globalThis.__kahaani?.shiftReputation?.('Central Mills (Lower Parel / Dadar)', 10);
      } else {
        this.game?.hud?.toast(`🏏 Match Over! Scored ${this.cricket.score}/${this.cricket.wickets} (Needed: ${this.cricket.target}). Better luck next over!`);
      }
    } else {
      this.game?.hud?.toast(`🏏 Ball ${this.cricket.ball}: ${outcome}! Score: ${this.cricket.score}/${this.cricket.wickets} (Need ${Math.max(0, this.cricket.target - this.cricket.score)} in ${6 - this.cricket.ball})`);
    }

    return {
      ball: this.cricket.ball,
      runs,
      outcome,
      totalScore: this.cricket.score,
      wickets: this.cricket.wickets,
      matchOver,
      won: this.cricket.score >= this.cricket.target
    };
  }

  // ---------------------------------------------------------------------------
  // 2. Dynamic Gigs & Jobs (Taxi & Courier Delivery)
  // ---------------------------------------------------------------------------
  generateJob(type = 'courier') {
    const landmarks = [
      { name: 'Matunga Flower Market', x: 800, z: -3800 },
      { name: 'Lower Parel Mills', x: 380, z: -2850 },
      { name: 'Wadala Monorail Depot', x: 1950, z: -4250 },
      { name: 'Sewri Jetty', x: 1850, z: -3800 },
      { name: 'Dadar Station West', x: 550, z: -4320 },
      { name: 'Vashi APMC Market', x: 8900, z: -7550 },
      { name: 'Belapur CBD', x: 11000, z: -9800 }
    ];

    const pIdx = Math.floor(Math.random() * landmarks.length);
    let dIdx = (pIdx + 1 + Math.floor(Math.random() * (landmarks.length - 1))) % landmarks.length;

    const pickup = landmarks[pIdx];
    const dropoff = landmarks[dIdx];

    const dx = dropoff.x - pickup.x;
    const dz = dropoff.z - pickup.z;
    const distanceMeters = Math.hypot(dx, dz);
    const fare = Math.max(150, Math.round(distanceMeters * 0.12 + 60));
    const timeLimitSec = Math.max(45, Math.round(distanceMeters / 15) + 30);

    this.activeJob = {
      id: `job_${Date.now()}`,
      type,
      title: type === 'courier' ? `Express Food Delivery to ${dropoff.name}` : `Passenger Meter Fare to ${dropoff.name}`,
      pickup,
      dropoff,
      fare,
      distance: Math.round(distanceMeters),
      timeLimit: timeLimitSec,
      timeRemaining: timeLimitSec,
      pickedUp: false,
      status: 'assigned'
    };

    this.game?.hud?.toast(`📦 GIG ASSIGNED: ${this.activeJob.title} · ₹${fare} · ${timeLimitSec}s`);
    return this.activeJob;
  }

  pickupJobCargo() {
    if (!this.activeJob || this.activeJob.pickedUp) return false;
    this.activeJob.pickedUp = true;
    this.activeJob.status = 'in_transit';
    this.game?.hud?.toast(`✓ Cargo/Passenger aboard! Head to destination: ${this.activeJob.dropoff.name}`);
    return true;
  }

  completeJob() {
    if (!this.activeJob) return false;
    const reward = this.activeJob.fare;
    this.game?.addMoney?.(reward);
    this.completedJobs += 1;
    this.totalEarnings += reward;

    this.game?.hud?.toast(`✅ Gig Completed! Earned ₹${reward}. Total jobs: ${this.completedJobs}`);
    globalThis.__kahaani?.shiftReputation?.('South Mumbai (Fort / Marine Drive)', 5);

    const finished = this.activeJob;
    this.activeJob = null;
    return finished;
  }

  // ---------------------------------------------------------------------------
  // 3. Vehicle Garage Upgrades & Performance Tuning
  // ---------------------------------------------------------------------------
  upgradeVehicle(vehId = 'player_vehicle', upgradeType = 'engine_tuning') {
    const upgrades = this.vehicleUpgrades.get(vehId) || {
      engine: false,
      reinforcedChassis: false,
      nitro: false,
      color: '#ffb01f'
    };

    let cost = 500;
    let label = 'Tuning Service';

    if (upgradeType === 'engine_tuning') {
      cost = 1200;
      upgrades.engine = true;
      label = 'Twin-Cam Stage 1 Engine (+25% Accel & Top Speed)';
    } else if (upgradeType === 'reinforced_chassis') {
      cost = 800;
      upgrades.reinforcedChassis = true;
      label = 'Heavy-Duty Bullbar & Skid Plate (Pothole Immunity)';
    } else if (upgradeType === 'nitro_injector') {
      cost = 1500;
      upgrades.nitro = true;
      label = 'Nitrous Oxide NOS Injector (Shift/W Boost)';
    } else if (upgradeType === 'custom_paint') {
      cost = 350;
      upgrades.color = '#ff5a1f';
      label = 'Marine Drive Amber Flame Repaint';
    }

    const currentMoney = this.game?.money ?? 10000;
    if (currentMoney < cost) {
      this.game?.hud?.toast(`❌ Cannot afford ${label} (Costs ₹${cost})`);
      return false;
    }

    this.game?.addMoney?.(-cost);
    this.vehicleUpgrades.set(vehId, upgrades);
    this.game?.hud?.toast(`🔧 Garage Installed: ${label}! Paid ₹${cost}.`);
    return upgrades;
  }

  // ---------------------------------------------------------------------------
  // 4. Hidden Collectibles (Bambai Golden Cassette Tapes)
  // ---------------------------------------------------------------------------
  collectCassette(tapeId) {
    const tape = this.cassettes.find(c => c.id === tapeId);
    if (!tape) return null;
    if (this.collectedTapes.has(tapeId)) {
      this.game?.hud?.toast(`📻 You already found "${tape.title}".`);
      return null;
    }

    this.collectedTapes.add(tapeId);
    const reward = 250;
    this.game?.addMoney?.(reward);

    this.game?.hud?.toast(`📼 FOUND CASSETTE TAPE: "${tape.title}" (${tape.zone})! +₹${reward} · [${this.collectedTapes.size}/10 Found]`);
    return tape;
  }

  // ---------------------------------------------------------------------------
  // 5. NPC Relationship Favours & Community Safehouse Perks
  // ---------------------------------------------------------------------------
  requestFavor(npcName) {
    const rel = this.relationships[npcName];
    if (!rel) return null;

    if (npcName === 'Shobha Aunty') {
      this.game?.player && (this.game.player.stamina = 1.0);
      this.game?.hud?.setStamina?.(1.0);
      this.game?.hud?.toast(`🍲 Shobha Aunty: "Eat, beta! Don't run on an empty stomach." Stamina 100% restored!`);
    } else if (npcName === 'Ramanna') {
      this.game?.hud?.toast(`🚖 Ramanna Auto: "Anytime for you, boss. Meter is zero today!"`);
    } else if (npcName === 'Salim Bhai') {
      this.game?.hud?.toast(`⚓ Salim Bhai: "Docks are open. Take all the fuel and rope you need."`);
    } else if (npcName === 'Kavya') {
      this.game?.hud?.toast(`📰 Kavya: "Leaked police blotter reports uploaded to your phone."`);
    } else if (npcName === 'Nikhil') {
      this.game?.hud?.toast(`🗺️ Nikhil: "Gully bypass through Dharavi railway culvert unlocked!"`);
    }

    rel.bond += 1;
    return rel;
  }

  // ---------------------------------------------------------------------------
  // Step Loop Updates
  // ---------------------------------------------------------------------------
  update(deltaSec) {
    if (this.activeJob && this.activeJob.status === 'in_transit') {
      this.activeJob.timeRemaining = Math.max(0, this.activeJob.timeRemaining - deltaSec);
      if (this.activeJob.timeRemaining <= 0) {
        this.game?.hud?.toast(`⏰ GIG EXPIRED: Delivery missed deadline for ${this.activeJob.dropoff.name}.`);
        this.activeJob = null;
      }
    }
  }
}

