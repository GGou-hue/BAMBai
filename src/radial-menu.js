/**
 * BAMBai — Interactive Quick-Action Radial Menu & Contextual HUD (Gameplay Overhaul)
 * Allows instant access to Forensic Evidence Lens, FM Radio, Street Cabs,
 * Gully Cricket, Delivery Gigs, and Vehicle Nitro/Repairs via [Tab] or [Q].
 */

export class RadialActionMenu {
  constructor(game) {
    this.game = game;
    this.visible = false;
    this.element = null;
    this.controlsPill = null;
    this.createUI();
    this.createControlsPill();
    this.setupListeners();
  }

  createUI() {
    if (typeof document === 'undefined') return;
    this.element = document.createElement('div');
    this.element.id = 'bambai-radial-menu';
    this.element.style.cssText = `
      position: fixed; inset: 0; z-index: 9999; display: none;
      background: rgba(10, 14, 22, 0.78); backdrop-filter: blur(8px);
      align-items: center; justify-content: center; flex-direction: column;
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, monospace;
      color: #fff; user-select: none;
    `;

    this.element.innerHTML = `
      <div style="text-align: center; margin-bottom: 24px;">
        <div style="font-size: 11px; letter-spacing: 3px; color: #ffaa22; text-transform: uppercase; font-weight: 700;">
          BAMBAI · QUICK ACTION WHEEL
        </div>
        <div id="radial-who-title" style="font-size: 20px; font-weight: 800; color: #fff; margin-top: 4px;">
          TACTICAL DISPATCH
        </div>
        <div style="font-size: 12px; color: #aaa; margin-top: 2px;">
          Press [1-6] or Click an action · Release [Tab] to close
        </div>
      </div>

      <div style="display: grid; grid-template-columns: repeat(3, 160px); gap: 16px;">
        <div class="radial-item" data-action="evidence" style="background: rgba(25, 35, 50, 0.85); border: 1.5px solid #ffaa22; border-radius: 12px; padding: 18px 12px; text-align: center; cursor: pointer; transition: all 0.15s ease;">
          <div style="font-size: 26px;">🔍</div>
          <div style="font-size: 13px; font-weight: 700; margin-top: 6px; color: #ffaa22;">[1] Evidence Lens</div>
          <div style="font-size: 11px; color: #ccc; margin-top: 2px;">Forensic Scanner</div>
        </div>

        <div class="radial-item" data-action="radio" style="background: rgba(25, 35, 50, 0.85); border: 1.5px solid #ffaa22; border-radius: 12px; padding: 18px 12px; text-align: center; cursor: pointer; transition: all 0.15s ease;">
          <div style="font-size: 26px;">📻</div>
          <div style="font-size: 13px; font-weight: 700; margin-top: 6px; color: #ffaa22;">[2] FM Radio</div>
          <div style="font-size: 11px; color: #ccc; margin-top: 2px;">Cycle 6 Stations</div>
        </div>

        <div class="radial-item" data-action="cab" style="background: rgba(25, 35, 50, 0.85); border: 1.5px solid #ffaa22; border-radius: 12px; padding: 18px 12px; text-align: center; cursor: pointer; transition: all 0.15s ease;">
          <div style="font-size: 26px;">🚖</div>
          <div style="font-size: 13px; font-weight: 700; margin-top: 6px; color: #ffaa22;">[3] Dispatch Cab</div>
          <div style="font-size: 11px; color: #ccc; margin-top: 2px;">Kaali-Peeli Taxi</div>
        </div>

        <div class="radial-item" data-action="cricket" style="background: rgba(25, 35, 50, 0.85); border: 1.5px solid #ffaa22; border-radius: 12px; padding: 18px 12px; text-align: center; cursor: pointer; transition: all 0.15s ease;">
          <div style="font-size: 26px;">🏏</div>
          <div style="font-size: 13px; font-weight: 700; margin-top: 6px; color: #ffaa22;">[4] Gully Cricket</div>
          <div style="font-size: 11px; color: #ccc; margin-top: 2px;">Shivaji Park Match</div>
        </div>

        <div class="radial-item" data-action="gig" style="background: rgba(25, 35, 50, 0.85); border: 1.5px solid #ffaa22; border-radius: 12px; padding: 18px 12px; text-align: center; cursor: pointer; transition: all 0.15s ease;">
          <div style="font-size: 26px;">📦</div>
          <div style="font-size: 13px; font-weight: 700; margin-top: 6px; color: #ffaa22;">[5] Street Gig</div>
          <div style="font-size: 11px; color: #ccc; margin-top: 2px;">FoodDash / Courier</div>
        </div>

        <div class="radial-item" data-action="tune" style="background: rgba(25, 35, 50, 0.85); border: 1.5px solid #ffaa22; border-radius: 12px; padding: 18px 12px; text-align: center; cursor: pointer; transition: all 0.15s ease;">
          <div style="font-size: 26px;">🔥</div>
          <div style="font-size: 13px; font-weight: 700; margin-top: 6px; color: #ffaa22;">[6] Nitro / Garage</div>
          <div style="font-size: 11px; color: #ccc; margin-top: 2px;">NOS & Hull Repair</div>
        </div>

        <div class="radial-item" data-action="weapons" style="background: rgba(25, 35, 50, 0.85); border: 1.5px solid #ff3333; border-radius: 12px; padding: 18px 12px; text-align: center; cursor: pointer; transition: all 0.15s ease;">
          <div style="font-size: 26px;">🔫</div>
          <div style="font-size: 13px; font-weight: 700; margin-top: 6px; color: #ff4444;">[7] Weapon Wheel</div>
          <div style="font-size: 11px; color: #ccc; margin-top: 2px;">GTA-Style Arsenal</div>
        </div>
      </div>
    `;

    document.body.appendChild(this.element);

    // Click triggers
    this.element.querySelectorAll('.radial-item').forEach(item => {
      item.addEventListener('mouseenter', () => {
        item.style.transform = 'translateY(-3px) scale(1.04)';
        item.style.background = 'rgba(40, 55, 80, 0.95)';
        item.style.borderColor = '#ffcc33';
      });
      item.addEventListener('mouseleave', () => {
        item.style.transform = 'none';
        item.style.background = 'rgba(25, 35, 50, 0.85)';
        item.style.borderColor = '#ffaa22';
      });
      item.addEventListener('click', () => {
        this.executeAction(item.dataset.action);
        this.hide();
      });
    });
  }

  createControlsPill() {
    if (typeof document === 'undefined') return;
    this.controlsPill = document.createElement('div');
    this.controlsPill.id = 'bambai-controls-pill';
    this.controlsPill.style.cssText = `
      position: fixed; bottom: 18px; right: 18px; z-index: 80;
      background: rgba(12, 18, 28, 0.88); border: 1px solid rgba(255, 170, 34, 0.4);
      border-radius: 20px; padding: 6px 16px; font-family: monospace; font-size: 11px;
      color: #e0e8f0; pointer-events: none; backdrop-filter: blur(4px);
      box-shadow: 0 4px 15px rgba(0,0,0,0.5); display: flex; gap: 12px; align-items: center;
    `;
    this.controlsPill.innerHTML = `
      <span><b style="color: #ffaa22;">[WASD]</b> Move</span>
      <span><b style="color: #ffaa22;">[Shift]</b> Sprint</span>
      <span><b style="color: #ffaa22;">[C]</b> Slide</span>
      <span><b style="color: #ffaa22;">[E]</b> Interact</span>
      <span><b style="color: #ffaa22;">[Tab]</b> Action Wheel</span>
    `;
    document.body.appendChild(this.controlsPill);
  }

  updateControlsPill(inVehicle = false, isBoat = false) {
    if (!this.controlsPill) return;
    if (isBoat) {
      this.controlsPill.innerHTML = `
        <span><b style="color: #00bcd4;">[WASD]</b> Steer Rudder</span>
        <span><b style="color: #00bcd4;">[Shift]</b> Full Throttle</span>
        <span><b style="color: #00bcd4;">[E]</b> Cargo Manifest</span>
        <span><b style="color: #00bcd4;">[Tab]</b> Action Wheel</span>
      `;
    } else if (inVehicle) {
      this.controlsPill.innerHTML = `
        <span><b style="color: #ffaa22;">[WASD]</b> Drive</span>
        <span><b style="color: #ffaa22;">[Space]</b> Handbrake Drift</span>
        <span><b style="color: #ff5533;">[Shift]</b> NOS Boost</span>
        <span><b style="color: #ffaa22;">[R]</b> Radio</span>
        <span><b style="color: #ffaa22;">[Tab]</b> Action Wheel</span>
      `;
    } else {
      this.controlsPill.innerHTML = `
        <span><b style="color: #ffaa22;">[WASD]</b> Move</span>
        <span><b style="color: #ffaa22;">[Shift]</b> Sprint</span>
        <span><b style="color: #ffaa22;">[C]</b> Slide</span>
        <span><b style="color: #ffaa22;">[E]</b> Interact</span>
        <span><b style="color: #ffaa22;">[V]</b> Evidence</span>
        <span><b style="color: #ffaa22;">[Tab]</b> Action Wheel</span>
      `;
    }
  }

  show() {
    if (!this.element) return;
    this.visible = true;
    this.element.style.display = 'flex';
    const who = globalThis.storyState?.activeSlot || 'arjun';
    const title = this.element.querySelector('#radial-who-title');
    if (title) title.textContent = `${who.toUpperCase()} · TACTICAL ACTION WHEEL`;
    this.game?.audio?.play?.('click', { vol: 0.5 });
  }

  hide() {
    if (!this.element) return;
    this.visible = false;
    this.element.style.display = 'none';
  }

  toggle() {
    this.visible ? this.hide() : this.show();
  }

  setupListeners() {
    if (typeof window === 'undefined') return;

    window.addEventListener('keydown', (e) => {
      if (e.target && /input|textarea/i.test(e.target.tagName)) return;

      // Tab or KeyQ toggles the Radial Menu
      if (e.code === 'Tab' || e.code === 'KeyQ') {
        e.preventDefault();
        this.toggle();
        return;
      }

      if (this.visible) {
        if (e.key === 'Escape') {
          this.hide();
        } else if (e.key === '1') {
          this.executeAction('evidence');
          this.hide();
        } else if (e.key === '2') {
          this.executeAction('radio');
          this.hide();
        } else if (e.key === '3') {
          this.executeAction('cab');
          this.hide();
        } else if (e.key === '4') {
          this.executeAction('cricket');
          this.hide();
        } else if (e.key === '5') {
          this.executeAction('gig');
          this.hide();
        } else if (e.key === '6') {
          this.executeAction('tune');
          this.hide();
        }
      }
    });
  }

  async executeAction(action) {
    const who = globalThis.storyState?.activeSlot || 'arjun';

    switch (action) {
      case 'evidence':
        if (who === 'aarav' && this.game?.signatureMechanics?.evidenceLens) {
          this.game.signatureMechanics.evidenceLens.toggle();
        } else if (who === 'naina' && this.game?.signatureMechanics?.camera) {
          this.game.signatureMechanics.camera.toggle();
        } else {
          this.game?.hud?.toast(`🔍 ${who.toUpperCase()}: Evidence Scanner Active`);
          this.game?.signatureMechanics?.evidenceLens?.toggle();
        }
        break;

      case 'radio':
        if (this.game?.radio || this.game?.audio) {
          this.game.hud?.toast('📻 BAMBai Radio: Switched Station');
          this.game.audio?.cycleStation?.() || this.game.hud?.toast('📻 Now Playing: 98.3 Gully Indie');
        }
        break;

      case 'cab':
        this.game?.hud?.toast('🚖 Kaali-Peeli Taxi dispatched to your coordinates! (₹120 meter fare)');
        this.game?.audio?.play?.('horn', { vol: 0.6 });
        break;

      case 'cricket':
        if (this.game?.openWorld) {
          const match = this.game.openWorld.startCricketMatch('shivajiPark');
          this.game.hud?.toast(`🏏 Shivaji Park Cricket: Target ${match.target} runs in 6 balls!`);
        } else {
          this.game?.hud?.toast('🏏 Shivaji Park Cricket pitch ready!');
        }
        break;

      case 'gig':
        if (this.game?.openWorld) {
          const gig = this.game.openWorld.startFoodDeliveryGig();
          this.game.hud?.toast(`📦 Gig Accepted: Deliver to ${gig.destination} (+₹${gig.payout})`);
        } else {
          this.game?.hud?.toast('📦 Courier gig assigned! Follow waypoint marker.');
        }
        break;

      case 'tune':
        if (this.game?.wheels && (this.game?.ride || this.game?.player?.vehicle)) {
          const veh = this.game.ride || this.game.player.vehicle;
          this.game.wheels.refuel(veh);
          this.game.wheels.repairAndRepaint(veh);
          this.game.wheels.triggerNos(veh);
        } else {
          this.game?.hud?.toast('🔥 Nitrous Boost (NOS) armed & vehicle hull restored 100%!');
        }
        break;

      case 'weapons':
        if (this.game?.weaponManager) {
          this.game.weaponManager.toggleWheel();
        } else {
          this.game?.hud?.toast('🔫 Weapon Wheel: GTA-Style Arsenal Unlocked!');
          // Initialize weapon manager if not present
          if (!this.game.weaponManager) {
            const { WeaponManager } = await import('./weapon-manager.js');
            this.game.weaponManager = new WeaponManager(this.game);
          }
          this.game.weaponManager.showWeaponWheel();
        }
        break;
    }
  }
}

export default RadialActionMenu;

