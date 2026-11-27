import * as THREE from 'three';
import { WEAPON_TYPES, AMMO_TYPES, WEAPON_SLOTS, getWeapon, getWeaponsBySlot, createWeaponInstance, getNextWeaponInSlot } from './weapons.js';

export class WeaponManager {
  constructor(game) {
    this.game = game;
    this.weapons = new Map();
    this.currentWeaponId = 'FISTS';
    this.currentSlot = 0;
    this.previousWeaponId = null;
    this.isReloading = false;
    this.reloadStartTime = 0;
    this.isFiring = false;
    this.lastFireTime = 0;

    this.wheelVisible = false;
    this.wheelElement = null;
    this.selectedSlot = 0;
    this.selectedWeaponIndex = 0;

    this.ammoReserves = new Map();

    this.fireMode = 'AUTO';
    this.burstCount = 0;
    this.burstShotsFired = 0;

    this.initAmmoReserves();

    this.giveWeapon('FISTS');
    this.giveWeapon('PISTOL');
    this.giveWeapon('RPG');
    this.giveWeapon('GRENADE');

    this.selectWeapon('FISTS');
  }

  initAmmoReserves() {
    for (const [type, def] of Object.entries(AMMO_TYPES)) {
      this.ammoReserves.set(type, def.maxReserve);
    }
  }

  giveWeapon(weaponId, overrides = {}) {
    const def = WEAPON_TYPES[weaponId];
    if (!def) return false;

    if (!this.weapons.has(weaponId)) {
      const instance = createWeaponInstance(weaponId, {
        currentAmmo: def.currentAmmo,
        reserveAmmo: def.reserveAmmo,
        ...overrides
      });
      this.weapons.set(weaponId, instance);
    }

    if (def.ammoType && this.ammoReserves.has(def.ammoType)) {
      const current = this.ammoReserves.get(def.ammoType);
      this.ammoReserves.set(def.ammoType, Math.min(
        AMMO_TYPES[def.ammoType].maxReserve,
        current + def.reserveAmmo
      ));
    }

    return true;
  }

  removeWeapon(weaponId) {
    if (this.currentWeaponId === weaponId) {
      this.selectWeapon('FISTS');
    }
    this.weapons.delete(weaponId);
  }

  selectWeapon(weaponId) {
    const weapon = this.weapons.get(weaponId);
    if (!weapon) return false;

    if (this.isReloading) {
      this.cancelReload();
    }

    this.previousWeaponId = this.currentWeaponId;
    this.currentWeaponId = weaponId;
    this.currentSlot = this.weapons.get(weaponId)?.slot ?? 0;

    this.updateWeaponHUD();

    this.game?.hud?.toast?.(`Weapon: ${this.getCurrentWeapon().name}`, 2000);

    return true;
  }

  cycleWeaponInSlot(direction = 1) {
    const currentWeapon = this.getCurrentWeapon();
    if (!currentWeapon) return false;

    const nextWeaponId = getNextWeaponInSlot(this.currentWeaponId, direction);
    if (nextWeaponId !== this.currentWeaponId && this.weapons.has(nextWeaponId)) {
      return this.selectWeapon(nextWeaponId);
    }
    return false;
  }

  selectSlot(slot) {
    const weapons = getWeaponsBySlot(slot);
    const owned = weapons.filter(w => this.weapons.has(w.id));
    if (owned.length > 0) {
      return this.selectWeapon(owned[0].id);
    }
    return false;
  }

  switchToPreviousWeapon() {
    if (this.previousWeaponId && this.weapons.has(this.previousWeaponId)) {
      return this.selectWeapon(this.previousWeaponId);
    }
    return false;
  }

  getCurrentWeapon() {
    return this.weapons.get(this.currentWeaponId);
  }

  getCurrentWeaponDef() {
    return WEAPON_TYPES[this.currentWeaponId];
  }

  fire(direction, origin) {
    const weapon = this.getCurrentWeapon();
    const def = this.getCurrentWeaponDef();

    if (!weapon || !def) return false;
    if (this.isReloading) return false;
    if (weapon.currentAmmo <= 0) {
      this.startReload();
      return false;
    }

    const now = performance.now();
    if (now - weapon.lastFireTime < def.fireRate) return false;

    if (!def.autoFire && this.isFiring) return false;
    if (this.fireMode === 'BURST' && this.burstShotsFired >= 3) return false;

    weapon.lastFireTime = performance.now();
    weapon.currentAmmo--;
    this.isFiring = true;
    this.burstShotsFired++;

    this.game?.audio?.play?.(def.sound, { vol: 0.7 });

    if (def.muzzleFlash) {
      this.createMuzzleFlash();
    }

    this.applyRecoil(def.recoil);

    this.createProjectile(def, direction, origin);

    this.createEjectionEffect();

    this.updateWeaponHUD();

    this.game?.camera?.shake?.(def.recoil * 0.5);

    return true;
  }

  stopFire() {
    this.isFiring = false;
    this.burstShotsFired = 0;
  }

  startReload() {
    const weapon = this.getCurrentWeapon();
    const def = this.getCurrentWeaponDef();

    if (!weapon || !def || this.isReloading) return false;
    if (weapon.currentAmmo >= def.maxAmmo) return false;
    if (def.ammoType && this.getAmmoReserve(def.ammoType) <= 0) return false;
    if (weapon.isReloading) return false;

    this.isReloading = true;
    weapon.isReloading = true;
    this.reloadStartTime = performance.now();

    this.game?.audio?.play?.('reload', { vol: 0.7 });
    this.game?.hud?.toast?.('Reloading...', def.reloadTime);

    this.updateWeaponHUD();

    return true;
  }

  cancelReload() {
    const weapon = this.getCurrentWeapon();
    if (weapon) {
      weapon.isReloading = false;
    }
    this.isReloading = false;
    this.updateWeaponHUD();
  }

  updateReload(dt) {
    if (!this.isReloading) return;

    const weapon = this.getCurrentWeapon();
    const def = this.getCurrentWeaponDef();

    if (!weapon || !def) {
      this.cancelReload();
      return;
    }

    const elapsed = performance.now() - this.reloadStartTime;

    if (elapsed >= def.reloadTime) {
      this.finishReload();
    }
  }

  finishReload() {
    const weapon = this.getCurrentWeapon();
    const def = this.getCurrentWeaponDef();

    if (!weapon || !def) {
      this.cancelReload();
      return;
    }

    const needed = def.maxAmmo - weapon.currentAmmo;
    const available = def.ammoType ? this.getAmmoReserve(def.ammoType) : Infinity;
    const toLoad = Math.min(needed, available);

    weapon.currentAmmo += toLoad;
    if (def.ammoType) {
      this.ammoReserves.set(def.ammoType, this.getAmmoReserve(def.ammoType) - toLoad);
    }

    this.isReloading = false;
    if (weapon) weapon.isReloading = false;
    this.updateWeaponHUD();

    this.game?.audio?.play?.('reload_done', { vol: 0.5 });
  }

  getAmmoReserve(ammoType) {
    return this.ammoReserves.get(ammoType) || 0;
  }

  addAmmo(ammoType, amount) {
    const max = AMMO_TYPES[ammoType]?.maxReserve || 999;
    const current = this.ammoReserves.get(ammoType) || 0;
    this.ammoReserves.set(ammoType, Math.min(max, current + amount));
    this.updateWeaponHUD();
  }

  applyRecoil(amount) {
    if (!this.game?.r?.camera) return;

    const pitch = -(amount * 0.5 + Math.random() * amount * 0.3);
    const yaw = (Math.random() - 0.5) * amount * 0.5;

    this.game.r.camera.rotation.x += pitch;
    this.game.r.camera.rotation.y += yaw;

    this.game.r.camera.rotation.x = Math.max(-Math.PI / 2, Math.min(Math.PI / 2, this.game.r.camera.rotation.x));
  }

  createMuzzleFlash() {
    this.game?.renderer?.createMuzzleFlash?.();
  }

  createEjectionEffect() {
    this.game?.renderer?.createEjectionEffect?.();
  }

  createProjectile(def, direction, origin) {
    if (def.isExplosive) {
      this.createProjectileExplosive(def, direction, origin);
    } else {
      this.createHitscan(def, direction, origin);
    }
  }

  createProjectileExplosive(def, direction, origin) {
    const geometry = new THREE.SphereGeometry(0.15, 8, 8);
    const material = new THREE.MeshBasicMaterial({ color: 0xff4444 });
    const projectile = new THREE.Mesh(geometry, material);
    projectile.position.copy(origin);
    projectile.userData = {
      velocity: direction.clone().multiplyScalar(80),
      damage: def.damage,
      splashRadius: def.splashRadius,
      splashDamage: def.splashDamage,
      isExplosive: true,
      owner: 'player',
      createdAt: performance.now()
    };

    this.game.r.scene.add(projectile);
    this.game.physics?.projectiles?.push?.(projectile);
  }

  createHitscan(def, direction, origin) {
    const maxDist = def.range;
    const ray = new THREE.Raycaster(origin, direction, 0, maxDist);

    const targets = this.game?.r?.scene?.children?.filter(obj => obj.userData?.collidable) || [];
    const intersects = ray.intersectObjects(targets, true);

    if (intersects.length > 0) {
      const hit = intersects[0];
      this.applyDamage(hit, def);
      this.createImpactEffect(hit.point, def);
    } else {
      const endPoint = new THREE.Vector3().copy(origin).add(direction.clone().multiplyScalar(def.range));
      this.createImpactEffect(endPoint, def);
    }
  }

  applyDamage(hit, def) {
    const target = hit.object;
    const damage = def.damage;

    if (target.userData?.takeDamage) {
      target.userData.takeDamage(damage, 'player');
    } else if (target.userData?.vehicle) {
      target.userData.vehicle.health -= damage;
    } else if (target.userData?.pedestrian) {
      target.userData.pedestrian.health -= damage;
    }
  }

  createImpactEffect(point, def) {
    this.game?.renderer?.createImpactEffect?.(point, def);
  }

  update(dt) {
    if (this.isReloading) {
      this.updateReload(dt);
    }

    const weapon = this.getCurrentWeapon();
    if (weapon && weapon.lastFireTime > 0) {
      const def = this.getCurrentWeaponDef();
      if (def && !def.autoFire && this.isFiring) {
        this.stopFire();
      }
    }

    if (this.burstShotsFired >= 3) {
      this.stopFire();
    }
  }

  createWeaponWheel() {
    if (typeof document === 'undefined') return;

    if (this.wheelElement) return;

    this.wheelElement = document.createElement('div');
    this.wheelElement.id = 'bambai-weapon-wheel';
    this.wheelElement.style.cssText = 'position: fixed; inset: 0; z-index: 9999; display: none; background: rgba(10, 14, 22, 0.92); backdrop-filter: blur(12px); align-items: center; justify-content: center; font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, monospace; color: #fff; user-select: none;';

    this.wheelElement.innerHTML = '  <div style="text-align: center; margin-bottom: 24px;">\n    <div style="font-size: 11px; letter-spacing: 3px; color: #ffaa22; text-transform: uppercase; font-weight: 700;">\n      BAMBAI - WEAPON WHEEL\n    </div>\n    <div style="font-size: 20px; font-weight: 800; color: #fff; margin-top: 4px;">\n      WEAPON WHEEL\n    </div>\n    <div style="font-size: 12px; color: #aaa; margin-top: 2px;">\n      Use [Wheel] or [1-8] to select slot · [Tab] to close · [G] Previous weapon\n    </div>\n  </div>\n\n  <div style="position: relative; width: 420px; height: 420px;">\n    <div id="weapon-wheel-center" style="position: absolute; left: 50%; top: 50%; transform: translate(-50%, -50%); width: 180px; height: 180px; background: rgba(10, 14, 22, 0.95); border: 2px solid #ffaa22; border-radius: 50%; display: flex; flex-direction: column; align-items: center; justify-content: center; z-index: 10;">\n      <div id="wheel-weapon-icon" style="font-size: 48px; margin-top: 20px;">FIST</div>\n      <div id="wheel-weapon-name" style="font-size: 14px; font-weight: 700; color: #ffaa22; margin-top: 8px;">FISTS</div>\n      <div id="wheel-ammo" style="font-size: 24px; font-weight: 700; color: #fff; margin-top: 4px;">INF</div>\n      <div id="wheel-reserve" style="font-size: 11px; color: #aaa; margin-top: 2px;">Reserve: INF</div>\n    </div>\n\n    <div id="weapon-wheel-slots" style="position: absolute; left: 50%; top: 50%; transform: translate(-50%, -50%); width: 420px; height: 420px; pointer-events: none;"></div>\n  </div>\n\n  <div style="text-align: center; margin-top: 16px; font-size: 11px; color: #888;">\n    [1-8] Select Slot · [G] Previous Weapon · [R] Reload · [Scroll] Cycle Weapon\n  </div>\n';

    document.body.appendChild(this.wheelElement);

    this.buildWheelSlots();

    this.wheelElement.addEventListener('click', (e) => {
      const slotBtn = e.target.closest('.wheel-slot');
      if (slotBtn) {
        const slot = parseInt(slotBtn.dataset.slot);
        this.selectSlot(slot);
        this.hideWheel();
      }
    });
  }

  buildWheelSlots() {
    const slotsContainer = this.wheelElement?.querySelector('#weapon-wheel-slots');
    if (!slotsContainer) return;

    const radius = 160;
    const centerX = 210;
    const centerY = 210;

    slotsContainer.innerHTML = WEAPON_SLOTS.map((slot, idx) => {
      const angle = (idx / WEAPON_SLOTS.length) * Math.PI * 2 - Math.PI / 2;
      const x = centerX + Math.cos(angle) * radius;
      const y = centerY + Math.sin(angle) * radius;

      const slotWeapons = getWeaponsBySlot(slot.id);
      const ownedInSlot = slotWeapons.filter(w => this.weapons.has(w.id));
      const isCurrent = this.currentSlot === slot.id;

      return '<button class="wheel-slot" data-slot="' + slot.id + '"\n        style="' +
        'position: absolute;' +
        'left: ' + x + 'px; top: ' + y + 'px;' +
        'transform: translate(-50%, -50%);' +
        'width: 90px; height: 90px;' +
        'border-radius: 50%;' +
        'background: ' + (isCurrent ? 'rgba(255, 170, 34, 0.2)' : 'rgba(20, 28, 40, 0.9)') + ';' +
        'border: 2px solid ' + (isCurrent ? '#ffaa22' : '#334455') + ';' +
        'color: ' + (ownedInSlot.length > 0 ? '#fff' : '#666') + ';' +
        'font-size: 10px; font-weight: 700;' +
        'display: flex; flex-direction: column; align-items: center; justify-content: center;' +
        'cursor: pointer; transition: all 0.15s ease;' +
        'border-radius: 50%;' +
        'box-shadow: ' + (isCurrent ? '0 0 20px rgba(255,170,34,0.4)' : '0 2px 8px rgba(0,0,0,0.5)') + ';' +
        'z-index: ' + (isCurrent ? 5 : 1) + ';' +
        '"' +
        'onmouseenter="this.style.transform=\'translate(-50%,-50%) scale(1.1)\'; this.style.borderColor=\'#ffcc33\'"' +
        'onmouseleave="this.style.transform=\'translate(-50%,-50%) scale(1)\'; this.style.borderColor=\'' + (isCurrent ? '#ffaa22' : '#334455') + '\'"' +
        '>\n' +
        '          <div style="font-size: 22px; margin-top: 8px;">' + (slot.id + 1) + '</div>\n' +
        '          <div style="font-size: 11px; font-weight: 700; margin-top: 2px; text-transform: uppercase;">' + slot.name + '</div>\n' +
        '          <div style="font-size: 9px; color: #ffaa22; margin-top: 2px;">' + (ownedInSlot.length > 0 ? 'YES' : 'NO') + '</div>\n' +
        '        </button>';
    }).join('');

    this.wheelElement.querySelectorAll('.wheel-slot').forEach(btn => {
      btn.addEventListener('click', () => {
        const slot = parseInt(btn.dataset.slot);
        this.selectSlot(slot);
        this.hideWheel();
      });
    });
  }

  updateWheelUI() {
    if (!this.wheelElement) return;

    const weapon = this.getCurrentWeapon();
    const def = this.getCurrentWeaponDef();

    const center = this.wheelElement.querySelector('#weapon-wheel-center');
    if (center) {
      const icon = center.querySelector('#wheel-weapon-icon');
      const name = center.querySelector('#wheel-weapon-name');
      const ammo = center.querySelector('#wheel-ammo');
      const reserve = center.querySelector('#wheel-reserve');

      if (icon) icon.textContent = def?.icon || 'FIST';
      if (name) name.textContent = def?.name || 'FISTS';
      if (ammo) {
        if (def?.maxAmmo === Infinity) {
          ammo.textContent = 'INF';
        } else {
          ammo.textContent = weapon.currentAmmo + '/' + def.maxAmmo;
        }
      }
      if (reserve) {
        if (def?.ammoType) {
          reserve.textContent = 'Reserve: ' + this.getAmmoReserve(def.ammoType);
        } else {
          reserve.textContent = 'Reserve: INF';
        }
      }
    }

    this.wheelElement.querySelectorAll('.wheel-slot').forEach(btn => {
      const slot = parseInt(btn.dataset.slot);
      const isCurrent = this.currentSlot === slot;

      btn.style.background = isCurrent ? 'rgba(255, 170, 34, 0.2)' : 'rgba(20, 28, 40, 0.9)';
      btn.style.borderColor = isCurrent ? '#ffaa22' : '#334455';
      btn.style.boxShadow = isCurrent ? '0 0 20px rgba(255,170,34,0.4)' : '0 2px 8px rgba(0,0,0,0.5)';
      btn.style.zIndex = isCurrent ? 5 : 1;
    });
  }

  showWeaponWheel() {
    if (this.wheelVisible) return;

    if (!this.wheelElement) {
      this.createWeaponWheel();
    }

    this.wheelVisible = true;
    this.updateWheelUI();
    this.wheelElement.style.display = 'flex';
    this.game?.audio?.play?.('click', { vol: 0.5 });
  }

  hideWheel() {
    if (!this.wheelVisible) return;
    this.wheelVisible = false;
    if (this.wheelElement) {
      this.wheelElement.style.display = 'none';
    }
  }

  toggleWheel() {
    this.wheelVisible ? this.hideWheel() : this.showWeaponWheel();
  }

  updateWeaponHUD() {
    const weapon = this.getCurrentWeapon();
    const def = this.getCurrentWeaponDef();

    if (this.game?.hud?.setWeapon) {
      this.game.hud.setWeapon({
        name: def?.name || 'FISTS',
        icon: def?.icon || 'FIST',
        currentAmmo: weapon?.currentAmmo,
        maxAmmo: def?.maxAmmo,
        reserveAmmo: def?.ammoType ? this.getAmmoReserve(def.ammoType) : Infinity,
        slot: this.currentSlot
      });
    }
  }

  setupInput() {
    if (typeof window === 'undefined') return;

    window.addEventListener('keydown', (e) => {
      if (e.target && /input|textarea/i.test(e.target.tagName)) return;

      if (e.code === 'Tab' || e.code === 'KeyQ') {
        if (this.wheelVisible) {
          this.hideWheel();
        } else {
          this.showWeaponWheel();
        }
        e.preventDefault();
        return;
      }

      if (this.wheelVisible) {
        if (e.code === 'Escape') {
          this.hideWheel();
        } else if (e.key >= '1' && e.key <= '8') {
          this.selectSlot(parseInt(e.key) - 1);
          this.hideWheel();
        }
        return;
      }

      if (e.code === 'KeyR') {
        this.startReload();
        return;
      }

      if (e.code === 'KeyG') {
        this.switchToPreviousWeapon();
        return;
      }

      if (e.code === 'BracketRight' || e.code === 'BracketLeft') {
        this.cycleWeaponInSlot(e.code === 'BracketRight' ? 1 : -1);
        return;
      }

      if (e.key >= '1' && e.key <= '8') {
        this.selectSlot(parseInt(e.key) - 1);
        return;
      }

      if (e.code === 'KeyF') {
        this.cycleFireMode();
      }
    });

    window.addEventListener('mousedown', (e) => {
      if (e.button === 0) {
        this.isFiring = true;
      }
    });

    window.addEventListener('mouseup', (e) => {
      if (e.button === 0) {
        this.stopFire();
      }
    });

    window.addEventListener('wheel', (e) => {
      if (e.deltaY > 0) {
        this.cycleWeaponInSlot(1);
      } else if (e.deltaY < 0) {
        this.cycleWeaponInSlot(-1);
      }
    }, { passive: true });
  }

  cycleFireMode() {
    const modes = ['AUTO', 'SEMI', 'BURST'];
    const currentIdx = modes.indexOf(this.fireMode);
    this.fireMode = modes[(currentIdx + 1) % modes.length];
    this.burstShotsFired = 0;
    this.game?.hud?.toast?.('Fire Mode: ' + this.fireMode, 2000);
  }

  getWeaponInSlot(slot) {
    const weapons = getWeaponsBySlot(slot);
    for (const w of weapons) {
      if (this.weapons.has(w.id)) {
        return this.weapons.get(w.id);
      }
    }
    return null;
  }
}

export default WeaponManager;