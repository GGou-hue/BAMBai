/**
 * BAMBai — Protagonist Signature Mechanics System
 * 
 * Implements canonical unique gameplay mechanics for all 4 protagonists:
 * 1. Aarav Deshmukh: Evidence Lens / Forensic Investigation Mode ([V] or [I])
 * 2. Arjun Pawar: Courier Dash, Alley Agility & Quick Roll ([Shift] / [Space])
 * 3. Naina Jagtap: Investigative Viewfinder & Evidentiary Camera ([C])
 * 4. Meera Naik: Harbour Navigation, Tide Awareness & Cargo Manifest ([E] at Docks)
 * 
 * Integrates directly with Three.js game loop, audio manager, and storyState.
 */

export class EvidenceLens {
  constructor(game) {
    this.game = game;
    this.active = false;
    this.clues = [
      { id: 'clue_fingerprint_depot', title: 'Chemical Smudge on Tanker Valve', category: 'Forensic Residue', pos: [638.5, 0.4, -950.2], radius: 6, points: 5, inspected: false, desc: 'Unregistered solvent residue matching Mahim Creek samples.' },
      { id: 'clue_ledger_xerox', title: 'Shredded Manifest Fragments', category: 'Document Inconsistency', pos: [14.8, 0.2, 248.1], radius: 5, points: 5, inspected: false, desc: 'Dual-entry bill of lading routing municipal tankers to private docks.' },
      { id: 'clue_tire_tracks_outpost', title: 'Heavy Vehicle Skid Marks', category: 'Physical Evidence', pos: [231.2, 0.1, -441.5], radius: 7, points: 5, inspected: false, desc: 'Dual-rear axle tire impressions consistent with 12-wheeler water tankers.' },
      { id: 'clue_bribe_envelope', title: 'Water Board Stamp Seal', category: 'Corrupt Documentation', pos: [235.0, 0.2, -438.0], radius: 6, points: 5, inspected: false, desc: 'Official seal with tampered dispatch dates.' }
    ];
    this.nearbyClue = null;
    this.lensOverlay = null;
    this.createUI();
  }

  createUI() {
    if (typeof document === 'undefined') return;
    this.lensOverlay = document.createElement('div');
    this.lensOverlay.id = 'bambai-evidence-lens';
    this.lensOverlay.style.cssText = `
      position: absolute; inset: 0; pointer-events: none; display: none; z-index: 85;
      background: radial-gradient(circle at center, transparent 40%, rgba(13, 20, 35, 0.65) 90%),
                  repeating-linear-gradient(0deg, rgba(30, 80, 160, 0.04) 0px, rgba(30, 80, 160, 0.04) 2px, transparent 2px, transparent 4px);
      box-shadow: inset 0 0 80px rgba(45, 120, 240, 0.3);
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, monospace;
    `;
    this.lensOverlay.innerHTML = `
      <div style="position: absolute; top: 32px; left: 32px; color: #4da6ff; font-size: 13px; letter-spacing: 2px; text-transform: uppercase; font-weight: 700; text-shadow: 0 0 8px rgba(77, 166, 255, 0.8);">
        [CRIME BRANCH FORENSIC LENS · ACTIVE]
      </div>
      <div id="lens-target-reticle" style="position: absolute; left: 50%; top: 50%; transform: translate(-50%, -50%); width: 80px; height: 80px; border: 1.5px dashed rgba(77, 166, 255, 0.6); border-radius: 50%; pointer-events: none; transition: all 0.2s ease;">
        <div style="position: absolute; left: 50%; top: 50%; width: 6px; height: 6px; background: #4da6ff; border-radius: 50%; transform: translate(-50%, -50%);"></div>
      </div>
      <div id="lens-clue-card" style="position: absolute; bottom: 80px; left: 50%; transform: translateX(-50%); background: rgba(10, 16, 26, 0.92); border: 1px solid #3388ff; border-radius: 6px; padding: 12px 20px; color: #e6f0ff; min-width: 340px; text-align: center; display: none; box-shadow: 0 4px 20px rgba(0,0,0,0.6);">
        <div id="lens-clue-title" style="font-weight: 700; font-size: 14px; color: #80bfff; margin-bottom: 4px;">CLUE DETECTED</div>
        <div id="lens-clue-desc" style="font-size: 12px; opacity: 0.85; margin-bottom: 8px;">Analysis pending...</div>
        <div style="font-size: 11px; color: #ffb01f; font-weight: 600;">PRESS [E] TO RECORD EVIDENCE</div>
      </div>
    `;
    const ui = document.getElementById('ui') || document.body;
    ui.appendChild(this.lensOverlay);
  }

  toggle() {
    this.active = !this.active;
    if (this.lensOverlay) {
      this.lensOverlay.style.display = this.active ? 'block' : 'none';
    }
    if (this.active) {
      this.game?.audio?.play?.('scanner', { vol: 0.6 }) || this.game?.hud?.toast?.('Crime Branch Forensic Lens: Active');
    } else {
      if (this.lensOverlay) {
        const card = this.lensOverlay.querySelector('#lens-clue-card');
        if (card) card.style.display = 'none';
      }
      this.nearbyClue = null;
    }
    return this.active;
  }

  update(playerPos) {
    if (!this.active || !playerPos) return;
    let closest = null;
    let minDist = Infinity;

    for (const clue of this.clues) {
      if (clue.inspected) continue;
      const dx = playerPos.x - clue.pos[0];
      const dz = playerPos.z - clue.pos[2];
      const dist = Math.hypot(dx, dz);
      if (dist < clue.radius && dist < minDist) {
        minDist = dist;
        closest = clue;
      }
    }

    this.nearbyClue = closest;
    if (this.lensOverlay) {
      const card = this.lensOverlay.querySelector('#lens-clue-card');
      const reticle = this.lensOverlay.querySelector('#lens-target-reticle');
      if (closest && card) {
        card.style.display = 'block';
        card.querySelector('#lens-clue-title').textContent = `${closest.category}: ${closest.title}`;
        card.querySelector('#lens-clue-desc').textContent = `${closest.desc} (${minDist.toFixed(1)}m)`;
        if (reticle) {
          reticle.style.borderColor = '#ffb01f';
          reticle.style.transform = 'translate(-50%, -50%) scale(1.15)';
        }
      } else if (card) {
        card.style.display = 'none';
        if (reticle) {
          reticle.style.borderColor = 'rgba(77, 166, 255, 0.6)';
          reticle.style.transform = 'translate(-50%, -50%) scale(1.0)';
        }
      }
    }
  }

  inspectCurrentClue() {
    if (!this.nearbyClue) return false;
    const clue = this.nearbyClue;
    clue.inspected = true;
    
    // Add evidence to storyState
    if (globalThis.storyState?.activeSlotState?.vars) {
      globalThis.storyState.activeSlotState.vars.evidence = (globalThis.storyState.activeSlotState.vars.evidence || 0) + clue.points;
      globalThis.storyState.activeSlotState.vars.loyalty = (globalThis.storyState.activeSlotState.vars.loyalty || 0) + 2;
      globalThis.storyState.save();
    }
    
    this.game?.hud?.toast?.(`[EVIDENCE SECURED] ${clue.title} (+${clue.points} Evidence)`);
    this.game?.audio?.play?.('cash', { vol: 0.6 });
    this.nearbyClue = null;
    if (this.lensOverlay) {
      const card = this.lensOverlay.querySelector('#lens-clue-card');
      if (card) card.style.display = 'none';
    }
    return true;
  }
}

export class CourierAgility {
  constructor(game) {
    this.game = game;
    this.dashTimer = 0;
    this.rollCooldown = 0;
    this.slideCooldown = 0;
  }

  update(dt, player) {
    if (this.rollCooldown > 0) this.rollCooldown = Math.max(0, this.rollCooldown - dt);
    if (this.slideCooldown > 0) this.slideCooldown = Math.max(0, this.slideCooldown - dt);
    if (!player) return;

    // Alley agility sprint boost
    if (player.pace > 6 && player.grounded) {
      player.pace = Math.min(player.pace, 9.6); // Enhanced top sprint
    }
  }

  quickRoll(player) {
    if (this.rollCooldown > 0 || !player) return false;
    if (player.downT > 0 || !player.grounded) {
      player.downT = 0;
      player.busy = 0.2;
      player.rig?.action?.('roll') || player.rig?.action?.('jump');
      this.rollCooldown = 1.0;
      this.game?.hud?.toast?.('[COURIER ROLL] Instant Athletic Recovery');
      this.game?.audio?.play?.('whoosh', { vol: 0.65 });
      return true;
    }
    return false;
  }

  sprintSlide(player) {
    if (this.slideCooldown > 0 || !player) return false;
    if (player.grounded && (player.pace > 4.2 || (player.vel && Math.hypot(player.vel.x, player.vel.z) > 2.5))) {
      player.stance = 'sneak';
      player.busy = 0.55;
      if (player.vel) {
        player.vel.x *= 1.35;
        player.vel.z *= 1.35;
      }
      this.slideCooldown = 1.0;
      this.game?.hud?.toast?.('⚡ [SPRINT SLIDE] Low Clearance Pass', 2000);
      this.game?.audio?.play?.('whoosh', { vol: 0.7 });
      setTimeout(() => { if (player.stance === 'sneak') player.stance = 'idle'; }, 550);
      return true;
    }
    return false;
  }

  applyTwoWheelerBonus(vehicle) {
    if (!vehicle || !vehicle.tune) return;
    // Enhanced steering and slipstream for two-wheelers
    vehicle.tune.steerRate = Math.max(vehicle.tune.steerRate, 5.2);
    vehicle.tune.latG = Math.max(vehicle.tune.latG, 0.95);
  }
}

export class InvestigativeCamera {
  constructor(game) {
    this.game = game;
    this.active = false;
    this.zoomLevels = [1, 2, 4, 8];
    this.zoomIdx = 0;
    this.cameraOverlay = null;
    this.cooldown = 0;
    this.createUI();
  }

  createUI() {
    if (typeof document === 'undefined') return;
    this.cameraOverlay = document.createElement('div');
    this.cameraOverlay.id = 'bambai-camera-viewfinder';
    this.cameraOverlay.style.cssText = `
      position: absolute; inset: 0; pointer-events: none; display: none; z-index: 85;
      border: 24px solid rgba(0, 0, 0, 0.7); box-sizing: border-box;
      font-family: monospace; color: #fff;
    `;
    this.cameraOverlay.innerHTML = `
      <!-- Viewfinder Grid -->
      <div style="position: absolute; inset: 0; display: grid; grid-template-columns: 1fr 1fr 1fr; grid-template-rows: 1fr 1fr 1fr; pointer-events: none;">
        <div style="border-right: 1px dashed rgba(255,255,255,0.25); border-bottom: 1px dashed rgba(255,255,255,0.25);"></div>
        <div style="border-right: 1px dashed rgba(255,255,255,0.25); border-bottom: 1px dashed rgba(255,255,255,0.25);"></div>
        <div style="border-bottom: 1px dashed rgba(255,255,255,0.25);"></div>
        <div style="border-right: 1px dashed rgba(255,255,255,0.25); border-bottom: 1px dashed rgba(255,255,255,0.25);"></div>
        <div style="border-right: 1px dashed rgba(255,255,255,0.25); border-bottom: 1px dashed rgba(255,255,255,0.25);"></div>
        <div style="border-bottom: 1px dashed rgba(255,255,255,0.25);"></div>
      </div>
      <!-- Center AF Bracket -->
      <div style="position: absolute; left: 50%; top: 50%; transform: translate(-50%, -50%); width: 44px; height: 44px; border: 2px solid rgba(255,255,255,0.85);">
        <div style="position: absolute; left: 50%; top: 50%; transform: translate(-50%, -50%); width: 4px; height: 4px; background: #ff3333;"></div>
      </div>
      <!-- HUD info -->
      <div style="position: absolute; top: 12px; left: 16px; font-size: 13px; font-weight: 700; color: #ffb01f; letter-spacing: 1px;">
        MERIDIAN TIMES · PRESS PHOTO 24mm
      </div>
      <div id="cam-zoom-badge" style="position: absolute; top: 12px; right: 16px; font-size: 13px; background: rgba(0,0,0,0.6); padding: 2px 8px; border-radius: 4px; border: 1px solid #444;">
        ZOOM: 1x
      </div>
      <div style="position: absolute; bottom: 12px; left: 16px; font-size: 12px; opacity: 0.85;">
        ISO 400 · 1/250s · f/2.8 · RAW
      </div>
      <div style="position: absolute; bottom: 12px; right: 16px; font-size: 12px; color: #4da6ff; font-weight: 600;">
        [LEFT CLICK] SNAP PHOTO · [SCROLL] ZOOM
      </div>
    `;
    const ui = document.getElementById('ui') || document.body;
    ui.appendChild(this.cameraOverlay);
  }

  toggle() {
    this.active = !this.active;
    if (this.cameraOverlay) {
      this.cameraOverlay.style.display = this.active ? 'block' : 'none';
    }
    if (this.active) {
      this.game?.hud?.toast?.('Investigative Camera: Viewfinder Ready');
      this.game?.audio?.play?.('click', { vol: 0.5 });
    }
    return this.active;
  }

  cycleZoom(delta = 1) {
    if (!this.active) return;
    if (delta > 0) {
      this.zoomIdx = (this.zoomIdx + 1) % this.zoomLevels.length;
    } else {
      this.zoomIdx = (this.zoomIdx - 1 + this.zoomLevels.length) % this.zoomLevels.length;
    }
    const zoom = this.zoomLevels[this.zoomIdx];
    if (this.cameraOverlay) {
      const badge = this.cameraOverlay.querySelector('#cam-zoom-badge');
      if (badge) badge.textContent = `ZOOM: ${zoom}x`;
    }
    if (this.game?.r?.camera) {
      this.game.r.camera.zoom = zoom;
      this.game.r.camera.updateProjectionMatrix();
    }
  }

  takePhoto(playerPos, camDirection) {
    if (!this.active || this.cooldown > 0) return false;
    this.cooldown = 0.8;

    // Flash screen
    if (typeof document !== 'undefined') {
      const flash = document.createElement('div');
      flash.style.cssText = 'position: absolute; inset: 0; background: #fff; z-index: 99; pointer-events: none; transition: opacity 0.3s ease-out; opacity: 0.85;';
      document.body.appendChild(flash);
      setTimeout(() => { flash.style.opacity = '0'; setTimeout(() => flash.remove(), 300); }, 50);
    }

    // Audio shutter
    this.game?.audio?.play?.('camera-shutter', { vol: 0.85 }) || this.game?.audio?.play?.('click', { vol: 0.85 });

    // Check target subjects
    let subject = 'City Scene / Street Activity';
    let points = 2;
    if (playerPos) {
      const distToOutpost = Math.hypot(playerPos.x - 232.8, playerPos.z - (-442.9));
      const distToDepot = Math.hypot(playerPos.x - 637.8, playerPos.z - (-949.6));
      const distToXerox = Math.hypot(playerPos.x - 14.3, playerPos.z - 247.3);

      if (distToDepot < 45) {
        subject = 'Tanker Syndicate Depot Loading Gate';
        points = 6;
      } else if (distToOutpost < 40) {
        subject = 'Crime Branch Evidence Annex Outpost';
        points = 5;
      } else if (distToXerox < 35) {
        subject = 'Meridian Times Press Corridor';
        points = 4;
      }
    }

    // Record in storyState
    if (globalThis.storyState?.activeSlotState?.vars) {
      globalThis.storyState.activeSlotState.vars.evidence = (globalThis.storyState.activeSlotState.vars.evidence || 0) + points;
      globalThis.storyState.activeSlotState.vars.credibility = (globalThis.storyState.activeSlotState.vars.credibility || 0) + 3;
      globalThis.storyState.save();
    }

    this.game?.hud?.toast?.(`[PHOTO CAPTURED] ${subject} (+${points} Evidence, +3 Credibility)`);
    return true;
  }

  update(dt) {
    if (this.cooldown > 0) {
      this.cooldown = Math.max(0, this.cooldown - dt);
    }
  }
}

export class HarbourNavigation {
  constructor(game) {
    this.game = game;
    this.manifests = [
      { id: 'dock_manifest_tanker_04', title: 'Tanker Barge 04 Bill of Lading', pos: [638.0, 0.2, -948.5], radius: 8, inspected: false, desc: 'Falsified delivery vouchers signed by Municipal Executive K.R. Rao.' },
      { id: 'dock_manifest_koli_cargo', title: 'Mahim Bay Koli Cargo Register', pos: [650.0, 0.1, -935.0], radius: 10, inspected: false, desc: 'Secret transit logs detailing clandestine night shipments of industrial brine.' }
    ];
    this.nearbyManifest = null;
  }

  update(dt, playerPos) {
    if (!playerPos) return;
    let closest = null;
    let minDist = Infinity;
    for (const m of this.manifests) {
      if (m.inspected) continue;
      const dist = Math.hypot(playerPos.x - m.pos[0], playerPos.z - m.pos[2]);
      if (dist < m.radius && dist < minDist) {
        minDist = dist;
        closest = m;
      }
    }
    this.nearbyManifest = closest;
    if (closest) {
      this.game?.hud?.prompt?.('[E]', `Inspect ${closest.title}`);
    }
  }

  inspectManifest() {
    if (!this.nearbyManifest) return false;
    const m = this.nearbyManifest;
    m.inspected = true;
    if (globalThis.storyState?.activeSlotState?.vars) {
      globalThis.storyState.activeSlotState.vars.evidence = (globalThis.storyState.activeSlotState.vars.evidence || 0) + 5;
      globalThis.storyState.activeSlotState.vars.loyalty = (globalThis.storyState.activeSlotState.vars.loyalty || 0) + 3;
      globalThis.storyState.save();
    }
    this.game?.hud?.toast?.(`[MANIFEST VERIFIED] ${m.title}: ${m.desc}`);
    this.game?.audio?.play?.('paper', { vol: 0.65 });
    this.nearbyManifest = null;
    this.game?.hud?.prompt?.(null);
    return true;
  }
}

export class ProtagonistMechanics {
  constructor(game) {
    this.game = game;
    this.evidenceLens = new EvidenceLens(game);
    this.courierAgility = new CourierAgility(game);
    this.camera = new InvestigativeCamera(game);
    this.harbourNav = new HarbourNavigation(game);
    this.setupKeybindings();
  }

  get activeProtagonist() {
    return globalThis.storyState?.activeSlot || 'arjun';
  }

  setupKeybindings() {
    if (typeof window === 'undefined') return;
    window.addEventListener('keydown', (e) => {
      if (e.target && /input|textarea/i.test(e.target.tagName)) return;
      const who = this.activeProtagonist;

      // KeyV: Aarav Evidence Lens
      if (e.code === 'KeyV' && who === 'aarav') {
        this.evidenceLens.toggle();
      }

      // KeyC: Slide while moving, or Naina Camera when stationary
      if (e.code === 'KeyC') {
        const p = this.game?.player;
        const speed = p?.vel ? Math.hypot(p.vel.x, p.vel.z) : 0;
        if (p && speed > 2.2 && !this.game?.ride) {
          this.courierAgility.sprintSlide(p);
        } else if (who === 'naina' && !this.game?.ride) {
          this.camera.toggle();
        }
      }

      // KeyN: Nitro Boost in vehicle
      if (e.code === 'KeyN' || (e.code === 'ShiftLeft' && this.game?.ride)) {
        const veh = this.game?.ride || this.game?.player?.vehicle;
        if (veh && this.game?.wheels) {
          this.game.wheels.triggerNos(veh);
        }
      }

      // KeyR: Cycle FM Radio
      if (e.code === 'KeyR') {
        this.game?.audio?.cycleStation?.() || this.game?.hud?.toast?.('📻 Radio: Switched Station', 2000);
      }

      // KeyE: Inspecting Clues or Cargo Manifests
      if (e.code === 'KeyE') {
        if (who === 'aarav' && this.evidenceLens.active) {
          this.evidenceLens.inspectCurrentClue();
        } else if (who === 'meera') {
          this.harbourNav.inspectManifest();
        }
      }

      // Space: Vehicle Handbrake Drift OR On-Foot Athletic Roll
      if (e.code === 'Space') {
        const veh = this.game?.ride || this.game?.player?.vehicle;
        if (veh && this.game?.wheels) {
          this.game.wheels.triggerDrift(veh);
        } else if (this.game?.player?.downT > 0) {
          this.courierAgility.quickRoll(this.game.player);
        }
      }

      // Weapon System Keybindings
      // Tab/Q: Weapon Wheel
      if (e.code === 'Tab' || e.code === 'KeyQ') {
        if (this.game?.weaponManager) {
          this.game.weaponManager.toggleWheel();
        }
        e.preventDefault();
        return;
      }

      // R: Reload
      if (e.code === 'KeyR') {
        if (this.game?.weaponManager) {
          this.game.weaponManager.startReload();
        }
        return;
      }

      // G: Previous Weapon
      if (e.code === 'KeyG') {
        if (this.game?.weaponManager) {
          this.game.weaponManager.switchToPreviousWeapon();
        }
        return;
      }

      // [ / ]: Cycle Weapon in Slot
      if (e.code === 'BracketRight' || e.code === 'BracketLeft') {
        if (this.game?.weaponManager) {
          this.game.weaponManager.cycleWeaponInSlot(e.code === 'BracketRight' ? 1 : -1);
        }
        return;
      }

      // Number keys 1-8 for weapon slots
      if (e.key >= '1' && e.key <= '8') {
        if (this.game?.weaponManager) {
          this.game.weaponManager.selectSlot(parseInt(e.key) - 1);
        }
        return;
      }

      // F: Cycle Fire Mode
      if (e.code === 'KeyF') {
        if (this.game?.weaponManager) {
          this.game.weaponManager.cycleFireMode();
        }
        return;
      }
    });

    window.addEventListener('mousedown', (e) => {
      if (e.button === 0 && this.activeProtagonist === 'naina' && this.camera.active) {
        const p = this.game?.player?.position;
        const dir = this.game?.r?.camera?.getWorldDirection(new this.game.three.Vector3());
        this.camera.takePhoto(p, dir);
      }
    });

    window.addEventListener('wheel', (e) => {
      if (this.activeProtagonist === 'naina' && this.camera.active) {
        this.camera.cycleZoom(e.deltaY > 0 ? 1 : -1);
      }
    }, { passive: true });
  }

  update(dt) {
    const who = this.activeProtagonist;
    const pos = this.game?.player?.position;

    if (who === 'aarav') {
      this.evidenceLens.update(pos);
    } else if (who === 'arjun') {
      this.courierAgility.update(dt, this.game?.player);
    } else if (who === 'naina') {
      this.camera.update(dt);
    } else if (who === 'meera') {
      this.harbourNav.update(dt, pos);
    }
  }
}

