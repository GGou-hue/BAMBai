/**
 * BAMBai — Player Tools, Heatmap Overlay, Cab-Call, RJ Banter & Photo Mode (R7)
 * Authoritative module for interactive city tools, taxi dispatch,
 * radio banter generation, accessibility, and high-fidelity photo capture.
 */

export const RJ_BANTER = {
  traffic: [
    "Bambaiya FM 91.1: Sion-Panvel Expressway pe Vashi Toll Naka pe jam hai doston! 20 minute ka delay, safe chalo.",
    "Bambai Traffic Radio 106.2: Western Express Highway slow moving near Bandra flyover. Take SV Road if you know the gullies.",
    "Gully Indie 98.3: Local train crowd at Dadar Platform 6 is packed to the roof. Eyes on your wallet, public!"
  ],
  monsoon: [
    "Awaaz-e-Bambai: Barish shuru ho gayi hai Bambai! Marine Drive romantic lag raha hai, par underpass mein paani bhar gaya hai.",
    "Bambaiya FM 91.1: Retibandar sluice gates monitored tonight. If your scooter has less than 20% tread, mat niklo!"
  ],
  banter: [
    "Red FM style: Yeh hai BAMBAI meri jaan! Chai garma-garam, samosa kadak, aur sapne infinite.",
    "Gully Indie: Next track is dedicated to all the night delivery riders dodging potholes across Dharavi and Kurla."
  ]
};

export class PlayerToolsManager {
  constructor(game) {
    this.game = game;
    this.heatmapActive = false;
    this.activeCab = null;
    this.photoMode = {
      active: false,
      fov: 55,
      filter: 'none',
      snaps: []
    };
    this.a11y = {
      highContrast: true,
      subtitles: true,
      fontSize: 'medium',
      motionBlur: false
    };
  }

  toggleHeatmap() {
    this.heatmapActive = !this.heatmapActive;
    this.game?.hud?.toast?.(`🗺️ City Heatmap Overlay: ${this.heatmapActive ? 'ENABLED' : 'DISABLED'}`, 3000);
    return this.heatmapActive;
  }

  callKaaliPeeli(playerPos, heading = 0) {
    if (this.activeCab) {
      this.game?.hud?.toast?.('🚖 Kaali-Peeli taxi already en route to your location!', 3500);
      return false;
    }

    const spawnDist = 18.0;
    const spawnX = playerPos.x + Math.sin(heading + Math.PI / 2) * spawnDist;
    const spawnZ = playerPos.z + Math.cos(heading + Math.PI / 2) * spawnDist;

    this.activeCab = {
      id: `cab_${Date.now()}`,
      model: 'taxi',
      pos: { x: spawnX, z: spawnZ },
      target: { ...playerPos },
      status: 'arriving'
    };

    this.game?.hud?.toast?.('🚖 Kaali-Peeli Taxi summoned! Arriving in 10 seconds. Meter on.', 5000);
    this.game?.sfx?.('horn');

    setTimeout(() => {
      if (this.activeCab) {
        this.activeCab.status = 'waiting';
        this.game?.hud?.toast?.('🚖 Taxi arrived! Press [E] to board.', 4000);
      }
    }, 5000);

    return true;
  }

  getRandomRJBanter(category = 'traffic') {
    const list = RJ_BANTER[category] || RJ_BANTER.traffic;
    return list[Math.floor(Math.random() * list.length)];
  }

  triggerRJBanter(category = 'traffic') {
    const line = this.getRandomRJBanter(category);
    this.game?.hud?.toast?.(`📻 ${line}`, 6000);
    return line;
  }

  takeSnapshot(filter = 'monsoon') {
    const snap = {
      id: `snap_${Date.now()}`,
      timestamp: new Date().toISOString(),
      filter,
      coords: { ...this.game?.player?.position }
    };
    this.photoMode.snaps.push(snap);
    this.game?.hud?.toast?.('📸 Photo captured to Bambai Gallery!', 3000);
    return snap;
  }

  setAccessibility(key, value) {
    if (this.a11y[key] !== undefined) {
      this.a11y[key] = value;
      this.game?.hud?.toast?.(`⚙️ Accessibility: ${key} = ${value}`, 2500);
    }
  }
}

export default PlayerToolsManager;

