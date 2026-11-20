/**
 * BAMBai — City Life System (R3)
 * Authoritative module for Mumbai Local Trains, Dabbawala bicycle couriers,
 * Cutting Chai tapri queues, BEST bus stop boarding simulation, and Festival Calendar.
 */

export const TRAIN_LINES = {
  central: {
    name: 'Central Line (Fast/Slow)',
    color: '#ff9800',
    stations: [
      { name: 'CSMT', x: 257.2, z: -803.7 },
      { name: 'Byculla', x: 420.0, z: -2500.0 },
      { name: 'Parel Rail Yard', x: 789.75, z: -4780.86 },
      { name: 'Dadar Central', x: 937.17, z: -5129.06 },
      { name: 'Matunga', x: 1263.6, z: -5792.3 },
      { name: 'Thane', x: 7660.57, z: -14425.47 },
      { name: 'Dombivli', x: 13531.05, z: -16221.74 },
      { name: 'Kalyan Junction', x: 15821.32, z: -17188.97 }
    ]
  },
  harbour: {
    name: 'Harbour Line',
    color: '#00bcd4',
    stations: [
      { name: 'CSMT Harbour', x: 257.2, z: -803.7 },
      { name: 'Sewri Jetty', x: 1658.48, z: -4211.57 },
      { name: 'Wadala Depot', x: 1737.45, z: -5278.28 },
      { name: 'Mankhurd Junction', x: 5370.3, z: -6881.11 },
      { name: 'Thane Creek Bridge (Mankhurd-Vashi)', x: 7107.75, z: -7295.64 },
      { name: 'Vashi Station', x: 8213.4, z: -7627.26 },
      { name: 'Nerul', x: 9898.2, z: -5913.89 },
      { name: 'CBD Belapur', x: 11003.85, z: -5140.11 },
      { name: 'Panvel Terminus', x: 15110.55, z: -3537.28 }
    ]
  }
};

export class CityLifeManager {
  constructor(game) {
    this.game = game;
    this.trains = [
      { line: 'central', dir: 1, stationIdx: 0, progress: 0, speed: 22.0, pos: { x: 257.2, z: -803.7 } },
      { line: 'harbour', dir: 1, stationIdx: 2, progress: 0.5, speed: 20.0, pos: { x: 5370.3, z: -6881.11 } }
    ];
    this.dabbawalas = [
      { id: 'dab_dadar', name: 'Raghunath Dabbawala', x: 937.17, z: -5129.06, targetX: 52.65, targetZ: -3868.9, tiffins: 24, speed: 4.2 },
      { id: 'dab_fort', name: 'Tukaram Dabbawala', x: 257.2, z: -803.7, targetX: 108.25, targetZ: -356.66, tiffins: 18, speed: 3.8 }
    ];
    this.festivals = [
      { id: 'ganesh_utsav', name: 'Ganesh Chaturthi', month: 8, active: true, banner: '🚩 Ganpati Bappa Morya! Visarjan processions active across city.' },
      { id: 'dahi_handi', name: 'Gokulashtami Dahi Handi', month: 7, active: false, banner: '🏺 Govinda Aala Re! Human pyramids at Dadar & Thane.' },
      { id: 'monsoon_alert', name: 'High Tide Monsoon Warning', month: 6, active: true, banner: '🌊 Arabian Sea High Tide Alert (4.87m). Sluice gates monitored.' }
    ];
    this.stallQueues = [
      { name: 'Merwani Irani Cafe Queue', x: 124.12, z: -347.39, waitingCount: 4 },
      { name: 'Moti Haar Tapri Chai Queue', x: -369, z: -28, waitingCount: 6 },
      { name: 'Dadar Flower Market Crowd', x: 1263.6, z: -5792.3, waitingCount: 12 }
    ];
  }

  update(dt, hour = 9.0) {
    // 1. Advance Trains along Mumbai Railway Corridors
    for (const tr of this.trains) {
      const line = TRAIN_LINES[tr.line];
      const fromSt = line.stations[tr.stationIdx];
      const nextIdx = tr.stationIdx + tr.dir;

      if (nextIdx < 0 || nextIdx >= line.stations.length) {
        tr.dir *= -1; // Reverse direction at terminal
        continue;
      }

      const toSt = line.stations[nextIdx];
      const dist = Math.hypot(toSt.x - fromSt.x, toSt.z - fromSt.z) || 1;
      tr.progress += (tr.speed * dt) / dist;

      if (tr.progress >= 1.0) {
        tr.progress = 0;
        tr.stationIdx = nextIdx;
        tr.pos.x = toSt.x;
        tr.pos.z = toSt.z;
        // Periodic train announcement
        if (Math.random() < 0.25) {
          this.game?.hud?.toast?.(`🚆 Central Railway: Local train arriving at ${toSt.name}`, 3000);
        }
      } else {
        tr.pos.x = fromSt.x + (toSt.x - fromSt.x) * tr.progress;
        tr.pos.z = fromSt.z + (toSt.z - fromSt.z) * tr.progress;
      }
    }

    // 2. Dabbawala Courier Movement
    for (const dab of this.dabbawalas) {
      const dx = dab.targetX - dab.x;
      const dz = dab.targetZ - dab.z;
      const d = Math.hypot(dx, dz);
      if (d > 2.0) {
        dab.x += (dx / d) * dab.speed * dt;
        dab.z += (dz / d) * dab.speed * dt;
      } else {
        // Swap target
        const tempX = dab.x;
        const tempZ = dab.z;
        dab.targetX = tempX + (Math.random() - 0.5) * 400;
        dab.targetZ = tempZ + (Math.random() - 0.5) * 400;
      }
    }

    // 3. Dynamic Rush Hour Queues
    const isTeatime = (hour >= 8 && hour <= 10.5) || (hour >= 16.5 && hour <= 19);
    for (const sq of this.stallQueues) {
      sq.waitingCount = isTeatime ? Math.floor(6 + Math.random() * 8) : Math.floor(1 + Math.random() * 3);
    }
  }

  getActiveFestival() {
    return this.festivals.find(f => f.active) || null;
  }
}

export default CityLifeManager;

