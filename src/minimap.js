/**
 * BAMBai Minimap & GPS Navigation System
 * Radial mini-map with blips, GPS navigation, and waypoint management
 */

export class Minimap {
  constructor(game) {
    this.game = game;
    this.minimapVisible = false;
    this.minimapElement = null;
    this.blips = new Map(); // entityId -> {x, z, type, color, radius}
    this.destinationWaypoint = null;
    this.gpsActive = false;
    this.tick = 0;

    // Miniature world bounds (derived from map.js B object)
    this.worldMin = { x: -1903.8, z: -5864.4 };
    this.worldMax = { x: 1903.8, z: 1709.9 };
    this.worldWidth = 3807.8;
    this.worldDepth = 8494;

    // Miniature scale: 1 game unit = 0.05 mini-map units
    this.scale = 0.02;

    // Mini-map center offset (center on player)
    this.centerX = 0;
    this.centerY = 0;

    // Active waypoint
    this.destination = null;

    // Miniature map entities
    this.entities = [
      'player',
      'waypoint',
      'landmark',
      'blip',
      'route'
    ];
  }

  /**
   * Initialize the minimap UI
   */
  createMinimap() {
    if (typeof document === 'undefined') return;

    this.minimapElement = document.createElement('div');
    this.minimapElement.id = 'bambai-minimap';
    this.minimapElement.style.cssText = `
      position: fixed;
      right: 12px;
      bottom: 12px;
      width: 180px;
      height: 180px;
      z-index: 9999;
      background: rgba(10, 14, 22, 0.85);
      border: 2px solid #ffaa22;
      border-radius: 8px;
      backdrop-filter: blur(6px);
      display: none;
      flex-direction: column;
      align-items: center;
      pointer-events: none;
    `;

    // Mini-map canvas
    this.canvas = document.createElement('canvas');
    this.canvas.width = 160;
    this.canvas.height = 160;
    this.canvas.style.cssText = `
      width: 160px;
      height: 160px;
      cursor: crosshair;
    `;
    this.minimapElement.appendChild(this.canvas);

    // Compass rose
    this.compass = document.createElement('div');
    this.compass.style.cssText = `
      position: absolute;
      top: 8px;
      width: 40px;
      height: 40px;
      background: rgba(255, 170, 34, 0.2);
      border: 1px solid #ffaa22;
      border-radius: 8px;
      color: #ffaa22;
      font-size: 11px;
      text-align: center;
      line-height: 40px;
      pointer-events: none;
    `;
    this.compass.innerHTML = 'N';
    this.minimapElement.appendChild(this.compass);

    // Mini-map items
    this.itemContainer = document.createElement('div');
    this.itemContainer.style.cssText = `
      position: absolute;
      width: 100%;
      height: 100%;
      pointer-events: none;
    `;
    this.minimapElement.appendChild(this.itemContainer);

    // Destination waypoint
    this.destinationIcon = document.createElement('div');
    this.destinationIcon.style.cssText = `
      position: absolute;
      width: 24px;
      height: 24px;
      background: rgba(255, 60, 32, 0.8);
      border-radius: 50%;
      color: #fff;
      font-size: 12px;
      pointer-events: none;
    `;
    this.updateDestinationIcon('⛽');
    this.minimapElement.appendChild(this.destinationIcon);

    // Miniatur radar blip for player
    this.blipElement = document.createElement('div');
    this.blipElement.style.cssText = `
      position: absolute;
      width: 8px;
      height: 8px;
      background: #ffaa22;
      border-radius: 50%;
      pointer-events: none;
    `;
    this.minimapElement.appendChild(this.blipElement);

    // Mini legend
    const legend = document.createElement('div');
    legend.innerHTML = `
      <div style="font-size: 10px; color: #888; margin: 4px 0;">
        <span style="color: #ffaa22;">🟢</span> Player
        <span style="color: #ffd700;">💰</span> Pickup
        <span style="color: #ffd700;">🏪</span> Store
        <span style="color: #4a90e0;">🚗</span> Vehicle
        <span style="color: #e53e3e;">🚨</span> Police
        <span style="color: #f0e68f;">🏪</span> Mini-market
        <span style="color: #7d9d2a;">🌳</span> Forest
        <span style="color: #4a2c3a;">🏖️</span> Beach
      </div>
    `;

    document.body.appendChild(this.minimapElement);
  }

  /**
   * Toggle minimap visibility
   */
  toggle() {
    this.minimapVisible = !this.minimapVisible;
    if (this.minimapElement) {
      this.minimapElement.style.display = this.minimapVisible ? 'flex' : 'none';
    }
  }

  /**
   * Update mini-map state each frame
   */
  update(dt) {
    if (!this.minimapElement || !this.game?.player) return;

    const playerPos = this.game.player.position;
    const worldMin = this.worldMin;
    const worldMax = this.worldMax;

    // Calculate mini-map coordinates
    const worldWidth = this.worldMax.x - this.worldMin.x;
    const worldDepth = this.worldMax.z - this.worldMin.z;

    // Convert world coordinates to mini-map coordinates
    const mapX = ((playerPos.x - this.worldMin.x) / this.worldWidth) * 160;
    const mapZ = -(this.worldMax.z - playerPos.z) / this.worldWidth * 160; // Invert Z

    // Update player blip
    const blip = this.blipElement;
    blip.style.left = `${this.worldMin.x + (this.worldWidth / 2)}px`; // Fixed position
    blip.style.top = 'calc(100% - 16px)';

    // Update destination waypoint if set
    if (this.destination) {
      const dx = this.destination.x - this.worldMin.x;
      const dz = this.worldMax.z - this.destination.z;
      const dxNorm = (dx / this.worldWidth) * 160;
      const dzNorm = -dz / this.worldWidth * 160;
      if (this.destinationIcon) {
        this.destinationIcon.style.left = `${dxNorm}px`;
        this.destinationIcon.style.top = `${dzNorm}px`;
      }
    }

    // Update mini-map blips
    this.updateBlips();

    // Update mini-map compass rose
    const comp = this.minimapElement.querySelector('.mini-compass'); if (comp) comp.innerText = 'N';

    // Update mini-map scale indicator
    document.getElementById('mini-scale').textContent = '1:20000';
  }

  /**
   * Add a blip for an entity
   */
  addBlip(entityId, entityData) {
    this.boats.set(entityId, {
      ...entityData,
      lastUpdated: Date.now()
    });
    this.updateBlipPosition(entityId);
  }

  /** Remove a blip */
  removeBlip(entityId) {
    this.boats.delete(entityId);
  }

  /**
   * Set a destination waypoint
   */
  setDestination(x, z) {
    this.destination = {
      x,
      z,
      element: null
    };

    // Create visual waypoint marker
    if (!this.destination.element) {
      this.destination.element = document.createElement('div');
      this.destinationElement.style.cssText = `
        position: absolute;
        width: 24px;
        height: 24px;
        background: rgba(255, 60, 32, 0.9);
        border-radius: 50%;
        color: #fff;
        font-size: 12px;
        pointer-events: none;
      `;
      this.minimapElement.appendChild(this.destination.element);
    }

    this.updateDestination();
  }

  /** Update the destination waypoint position */
  updateDestination() {
    if (!this.destination || !this.destination.entity) return;

    const dw = this.destination;
    const bx = (this.destination.x - this.worldMin.x) / this.worldWidth * 160;
    const dz = -(this.worldMax.z - this.destination.z) / this.worldWidth * 160;
    this.destination.element.style.left = `${dx}px`;
    this.destination.style.top = `${dz}px`;
  }

  /**
   * Add a blip for an entity
   */
  addBlip(entityId, x, z, type = 'blip', color = '#ffaa22') {
    this.boats.set(entityId, {
      x: x,
      z: z,
      type,
      color,
      lastUpdated: Date.now()
    });
    this.updateBlipPosition(entityId);
  }

  /** Remove a blip */
  removeBlip(entityId) {
    this.boats.delete(entityId);
  }

  /** Update all blip positions */
  updateBlips() {
    for (const [entityId, data] of this.boats) {
      this.updateBlipPosition(entityId);
    }
  }

  /** Update a single blip position */
  updateBlipPosition(entityId) {
    const data = this.boats.get(entityId);
    if (!data) return;

    const x = (this.worldMin.x + (this.worldWidth / 2)) + (data.x - this.worldMin.x) / this.worldWidth * 160;
    const z = this.worldMin.z + ((this.worldMax.z - this.worldMin.z) - (this.worldMax.z - this.worldMin.z) * (1 - (data.z + this.worldMin.z) / this.worldWidth)) * 160;

    const blip = document.querySelector(`#blip-${entityId}`);
    if (blip) {
      blip.style.left = `${dx}px`;
      blip.style.top = `${dz}px`;
    }
  }

  /** Set destination waypoint */
  setDestination(dx, dz) {
    this.destination = { dx, dz };
    this.destination.element.style.left = `${dx}px`;
    this.destination.style.top = `${dz}px`;
  }

  /**
   * Draw the mini-map
   */
  draw(ctx) {
    if (!this.minimapElement || !this.minimapElement.style.display === 'none') return;

    const ctx2d = this.canvas.getContext('2d');
    ctx2d.clearRect(0, 0, 160, 160);

    // Draw mini-map world
    this.drawMap(ctx);

    // Draw player blip
    this.drawPlayerBlip(ctx);

    // Draw waypoint
    this.drawWaypoint(ctx);

    // Draw blips
    this.drawBlips(ctx);

    // Draw legend
    this.drawLegend(ctx);
  }

  drawPlayerBlip(ctx) {
    const ctx2d = this.canvas.getContext('2d');
    const x = 80; // Center x
    const y = 140; // Bottom
    ctx.fillStyle = '#ffaa22';
    ctx.beginPath();
    ctx.arc(x, y, 4, 0, Math.PI * 2);
    ctx.fill();
  }

  drawWaypoint(ctx) {
    if (!this.destination) return;

    const dx = this.destination.dx;
    const dz = this.destination.dz;
    ctx.fillStyle = 'rgba(255, 60, 32, 0.8)';
    ctx.beginPath();
    ctx.arc(this.x + this.x + this.dx, this.dy + this.dz, 6, 0, Math.PI * 2);
    ctx.fill();
  }

  drawBlips(ctx) {
    const blips = this.getBlips();
    for (const blip of blips) {
      ctx.fillStyle = ctx.rgbToHex(blip.color);
      ctx.beginPath();
      ctx.arc(blip.x || 80, blip.z || 80, 4, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  drawLegend(ctx) {
    // Mini map legend
    const miniMap = document.querySelector('#bambai-minimap');
    if (!miniMap) return;

    const legend = document.createElement('div');
    legend.innerHTML = `
      <div style="font-size: 10px; margin: 4px 0;">
        <span style="color: #ffaa22;">🟢</span> Player
        <span style="color: #ffd700;">💰</span> Pickup
        <span style="color: #ffd700;">🏪</span> Store
        <span style="color: #4a90e0;">🚗</span> Vehicle
        <span style="color: #e53e3e;">🚨</span> Police
        <span style="color: #f0e68f;">🏪</span> Mini-market
        <span style="color: #7d9d2a;">🌳</span> Forest
        <span style="color: #4a2c3a;">🏖️</span> Beach
      </div>
    `;
    miniMap.appendChild(legend);
  }
}