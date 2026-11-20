/**
 * BAMBai — City Systems Manager (R6)
 * Authoritative module for Mumbai Economy Ticks, Congestion Heatmaps,
 * AQI / Haze Simulation, Suburban Load-Shedding Power Cuts, Water Mafia, and Emergency Dispatch.
 */

export class CitySystemsManager {
  constructor(game) {
    this.game = game;
    this.economy = {
      petrolPrice: 108.5,       // ₹ / litre
      dieselPrice: 94.2,        // ₹ / litre
      tankerRate: 2400,         // ₹ / 10,000L tanker
      apmcIndex: 100,           // Base commodity index
      deliveryBasePay: 45,      // ₹ / standard gig
      tickCount: 0
    };
    this.aqi = {
      level: 165,               // Moderate / Unhealthy for Sensitive Groups
      status: 'Moderate',
      fogFactor: 1.0,           // Multiplier for scene fog
      skyHaze: 0.35
    };
    this.congestion = {
      'Sion-Panvel Highway (Vashi Toll)': 45,
      'Western Express Highway (Bandra-Andheri)': 55,
      'Dadar TT Circle': 60,
      'Eastern Freeway': 30,
      'SV Road': 50
    };
    this.powerGrid = {
      wagleMIDC: true,          // Power ON
      dombivliMIDC: true,
      sewriHarbour: true,
      southMumbai: true,
      activeCutDistrict: null
    };
    this.waterMafia = {
      scarcityIndex: 68,        // High scarcity
      activeTankers: 8,
      tankerDepotStock: 450000  // Litres
    };
    this.emergencies = [];
    this.timer = 0;
  }

  update(dt, hour = 12.0) {
    this.timer += dt;

    // 1. Congestion Rush Hour Curve
    const isMorningRush = hour >= 8.5 && hour <= 11.0;
    const isEveningRush = hour >= 17.5 && hour <= 20.5;
    const congestionFactor = isMorningRush ? 1.6 : isEveningRush ? 1.8 : 0.8;

    this.congestion['Sion-Panvel Highway (Vashi Toll)'] = Math.min(98, Math.round(45 * congestionFactor));
    this.congestion['Western Express Highway (Bandra-Andheri)'] = Math.min(95, Math.round(52 * congestionFactor));
    this.congestion['Dadar TT Circle'] = Math.min(99, Math.round(58 * congestionFactor));
    this.congestion['Eastern Freeway'] = Math.min(85, Math.round(28 * congestionFactor));
    this.congestion['SV Road'] = Math.min(92, Math.round(48 * congestionFactor));

    // 2. AQI Simulation
    const avgCongestion = Object.values(this.congestion).reduce((a, b) => a + b, 0) / 5;
    this.aqi.level = Math.round(110 + avgCongestion * 1.5 + (hour >= 6 && hour <= 10 ? 30 : 0));
    if (this.aqi.level < 100) this.aqi.status = 'Good';
    else if (this.aqi.level < 200) this.aqi.status = 'Moderate';
    else if (this.aqi.level < 300) this.aqi.status = 'Poor / Unhealthy';
    else this.aqi.status = 'Severe / Hazardous';
    this.aqi.fogFactor = +(1.0 + (this.aqi.level / 200) * 0.4).toFixed(2);

    // 3. 60-Second Economy Tick
    if (this.timer >= 60.0) {
      this.timer = 0;
      this.tickEconomy();
    }
  }

  tickEconomy() {
    this.economy.tickCount++;
    // Subtle commodity fluctuation
    this.economy.petrolPrice = +(108.0 + (Math.random() - 0.5) * 4.0).toFixed(2);
    this.economy.dieselPrice = +(94.0 + (Math.random() - 0.5) * 3.5).toFixed(2);
    this.economy.tankerRate = Math.round(2200 + (this.waterMafia.scarcityIndex / 100) * 2000 + (Math.random() - 0.5) * 400);
    this.economy.apmcIndex = Math.round(100 + (Math.random() - 0.5) * 15);

    // Dynamic Suburban Load-Shedding Power Cut (10% chance per tick in MIDC)
    if (Math.random() < 0.20) {
      const districts = ['wagleMIDC', 'dombivliMIDC', 'sewriHarbour'];
      const target = districts[Math.floor(Math.random() * districts.length)];
      this.powerGrid[target] = !this.powerGrid[target];
      this.powerGrid.activeCutDistrict = this.powerGrid[target] ? null : target;
      if (!this.powerGrid[target]) {
        this.game?.hud?.toast?.(`⚡ MSEDCL Notice: Load-shedding active in ${target.toUpperCase()}`, 4000);
      }
    }

    // Water Scarcity Tick
    this.waterMafia.scarcityIndex = Math.min(100, Math.max(30, this.waterMafia.scarcityIndex + Math.round((Math.random() - 0.48) * 4)));

    // Occasional Emergency Vehicle Event
    if (Math.random() < 0.25) {
      const isFire = Math.random() < 0.5;
      const event = {
        id: `em_${Date.now()}`,
        type: isFire ? 'fire_brigade' : 'ambulance_108',
        name: isFire ? 'Mumbai Fire Brigade Tender' : '108 Emergency Ambulance',
        zone: 'Western Corridor',
        active: true
      };
      this.emergencies.push(event);
      this.game?.hud?.toast?.(`🚨 ${event.name} dispatched through traffic`, 3500);
    }
  }

  getOverview() {
    return {
      economy: { ...this.economy },
      aqi: { ...this.aqi },
      congestion: { ...this.congestion },
      powerGrid: { ...this.powerGrid },
      waterMafia: { ...this.waterMafia },
      activeEmergencies: this.emergencies.filter(e => e.active).length
    };
  }
}

export default CitySystemsManager;

