/**
 * BAMBai — Kahaani & Narrative Systems (R5)
 * Authoritative module for District Reputation, Emergent Crime Events,
 * Festival Missions (Monsoon Rescue), and New Game+ (NG+).
 */

export class KahaaniManager {
  constructor(game) {
    this.game = game;
    this.districts = {
      southMumbai: { name: 'South Mumbai (Fort / Colaba)', rep: 10, standing: 'Neutral Citizen' },
      centralMills: { name: 'Central Mills (Lower Parel / Dadar)', rep: 25, standing: 'Respected' },
      harbour: { name: 'Harbour (Sewri / Mankhurd / Vashi)', rep: 30, standing: 'Trusted Ally' },
      suburbs: { name: 'Suburbs (Thane / Kalyan / Dombivli)', rep: 15, standing: 'Known' }
    };
    this.crimeEvents = [
      { id: 'ev_chain_snatch', type: 'theft', title: 'Chain Snatching on Phool Galli', x: 1263.6, z: -5792.3, active: false, reward: 500, repGain: { centralMills: 15 } },
      { id: 'ev_tanker_theft', type: 'water_theft', title: 'Unlawful Pipe Tapping at Retibandar', x: 211, z: -1050, active: false, reward: 800, repGain: { harbour: 20 } },
      { id: 'ev_chit_extortion', type: 'extortion', title: 'Hawker Extortion at Mota Bazaar', x: 257.2, z: -803.7, active: false, reward: 600, repGain: { southMumbai: 12 } }
    ];
    this.ngPlus = {
      active: false,
      cycle: 0,
      perksUnlocked: []
    };
    this.timer = 0;
  }

  update(dt) {
    this.timer += dt;
    // Periodic random crime event trigger (every 45s)
    if (this.timer >= 45.0) {
      this.timer = 0;
      this.spawnRandomCrime();
    }
  }

  spawnRandomCrime() {
    const inactive = this.crimeEvents.filter(e => !e.active);
    if (!inactive.length) return;
    const target = inactive[Math.floor(Math.random() * inactive.length)];
    target.active = true;
    this.game?.hud?.toast?.(`⚠️ City Alert: ${target.title}`, 5000);
    console.log(`[Kahaani] Crime event spawned: ${target.id}`);
  }

  resolveCrime(eventId) {
    const event = this.crimeEvents.find(e => e.id === eventId);
    if (!event || !event.active) return false;
    event.active = false;
    this.game?.addMoney?.(event.reward);

    // Apply District Reputation shifts
    for (const [dist, gain] of Object.entries(event.repGain)) {
      this.adjustReputation(dist, gain);
    }
    this.game?.hud?.toast?.(`✅ Incident Resolved! +₹${event.reward}`, 4000);
    return true;
  }

  adjustReputation(districtKey, delta) {
    const d = this.districts[districtKey];
    if (!d) return;
    d.rep = Math.max(-100, Math.min(100, d.rep + delta));
    if (d.rep >= 60) d.standing = 'Folk Hero';
    else if (d.rep >= 20) d.standing = 'Trusted Ally';
    else if (d.rep >= -20) d.standing = 'Neutral Citizen';
    else if (d.rep >= -60) d.standing = 'Suspect';
    else d.standing = 'Hunted Outlaw';

    this.game?.hud?.toast?.(`⭐ Reputation shifted in ${d.name}: ${d.rep > 0 ? '+' : ''}${delta} (${d.standing})`, 3500);
  }

  startMonsoonRescueMission() {
    this.game?.hud?.toast?.('🌧️ SPECIAL MISSION: Monsoon Rescue! Sluice gate flooding.', 6000);
    return {
      id: 'mission_monsoon_rescue',
      title: 'Monsoon Rescue',
      zone: 'Retibandar / Sluice Gate',
      objective: 'Navigate flooded coastal road and evacuate stranded citizens before tidal peak.',
      reward: 2000,
      repShift: { harbour: 35, southMumbai: 20 }
    };
  }

  unlockNGPlus() {
    this.ngPlus.active = true;
    this.ngPlus.cycle++;
    this.ngPlus.perksUnlocked.push('Master City Radar', 'Double Fuel Economy', 'Max Forensics Speed');
    this.game?.hud?.toast?.(`🏆 New Game+ Unlocked! Cycle ${this.ngPlus.cycle} active.`, 5000);
    return this.ngPlus;
  }
}

export default KahaaniManager;

