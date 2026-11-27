export const WEAPON_TYPES = {
  FISTS: {
    id: 'FISTS',
    name: 'Fists',
    category: 'MELEE',
    slot: 0,
    damage: 15,
    range: 2.0,
    fireRate: 500,
    ammoType: null,
    maxAmmo: Infinity,
    currentAmmo: Infinity,
    reloadTime: 0,
    icon: 'fist',
    spread: 0,
    recoil: 0,
    muzzleFlash: false,
    sound: 'punch'
  },

  PISTOL: {
    id: 'PISTOL',
    name: 'Pistol (1911)',
    category: 'HANDGUN',
    slot: 1,
    damage: 28,
    range: 35,
    fireRate: 200,
    ammoType: '9MM',
    maxAmmo: 7,
    currentAmmo: 7,
    reserveAmmo: 35,
    maxReserveAmmo: 140,
    reloadTime: 1800,
    icon: 'pistol',
    spread: 0.02,
    recoil: 0.15,
    muzzleFlash: true,
    sound: 'pistol',
    autoFire: false
  },

  ASSAULT_RIFLE: {
    id: 'ASSAULT_RIFLE',
    name: 'Assault Rifle (AK-47)',
    category: 'ASSAULT_RIFLE',
    slot: 3,
    damage: 32,
    range: 75,
    fireRate: 100,
    ammoType: '7_62MM',
    maxAmmo: 30,
    currentAmmo: 30,
    reserveAmmo: 120,
    maxReserveAmmo: 480,
    reloadTime: 2500,
    icon: 'rifle',
    spread: 0.025,
    recoil: 0.22,
    muzzleFlash: true,
    sound: 'rifle',
    autoFire: true
  },

  RPG: {
    id: 'RPG',
    name: 'RPG-7',
    category: 'HEAVY',
    slot: 6,
    damage: 500,
    range: 300,
    fireRate: 3000,
    ammoType: 'ROCKET',
    maxAmmo: 1,
    currentAmmo: 1,
    reserveAmmo: 3,
    maxReserveAmmo: 10,
    reloadTime: 5000,
    icon: 'rocket',
    spread: 0.02,
    recoil: 2.0,
    muzzleFlash: true,
    sound: 'rpg',
    autoFire: false,
    isExplosive: true,
    splashRadius: 10,
    splashDamage: 300
  },

  GRENADE: {
    id: 'GRENADE',
    name: 'Grenade (M67)',
    category: 'THROWN',
    slot: 7,
    damage: 250,
    range: 25,
    fireRate: 1000,
    ammoType: 'GRENADE',
    maxAmmo: 1,
    currentAmmo: 1,
    reserveAmmo: 5,
    maxReserveAmmo: 25,
    reloadTime: 800,
    icon: 'grenade',
    spread: 0.1,
    recoil: 0,
    muzzleFlash: false,
    sound: 'throw',
    autoFire: false,
    isExplosive: true,
    splashRadius: 7,
    splashDamage: 180,
    fuseTime: 3000
  }
};

export const AMMO_TYPES = {
  '9MM': { name: '9mm Parabellum', maxReserve: 1000, pickupAmount: 45, color: '#ffd700' },
  '7_62MM': { name: '7.62x39mm', maxReserve: 800, pickupAmount: 30, color: '#c0c0c0' },
  '5_56MM': { name: '5.56x45mm NATO', maxReserve: 800, pickupAmount: 30, color: '#b8b8b8' },
  '12GAUGE': { name: '12 Gauge Shells', maxReserve: 200, pickupAmount: 8, color: '#ff8c00' },
  '50CAL': { name: '.50 BMG', maxReserve: 100, pickupAmount: 5, color: '#8b4513' },
  'ROCKET': { name: 'RPG Rockets', maxReserve: 20, pickupAmount: 1, color: '#ff4444' },
  'GRENADE': { name: 'Frag Grenades', maxReserve: 50, pickupAmount: 1, color: '#228b22' }
};

export const WEAPON_SLOTS = [
  { id: 0, name: 'MELEE', weapons: ['FISTS'] },
  { id: 1, name: 'HANDGUN', weapons: ['PISTOL'] },
  { id: 3, name: 'RIFLE', weapons: ['ASSAULT_RIFLE'] },
  { id: 6, name: 'HEAVY', weapons: ['RPG'] },
  { id: 7, name: 'THROWN', weapons: ['GRENADE'] }
];

export function getWeapon(id) {
  return WEAPON_TYPES[id];
}

export function getWeaponsBySlot(slot) {
  const slotDef = WEAPON_SLOTS.find(s => s.id === slot);
  return slotDef ? slotDef.weapons.map(id => WEAPON_TYPES[id]).filter(Boolean) : [];
}

export function createWeaponInstance(weaponId, overrides = {}) {
  const def = WEAPON_TYPES[weaponId];
  if (!def) return null;
  return {
    id: weaponId,
    ...def,
    currentAmmo: overrides.currentAmmo ?? def.currentAmmo,
    reserveAmmo: overrides.reserveAmmo ?? def.reserveAmmo,
    isReloading: false,
    reloadStartTime: 0,
    lastFireTime: 0,
    isFiring: false,
    ...overrides
  };
}

export function getNextWeaponInSlot(currentWeaponId, direction = 1) {
  const weapon = WEAPON_TYPES[currentWeaponId];
  if (!weapon) return currentWeaponId;
  const slotDef = WEAPON_SLOTS.find(s => s.id === weapon.slot);
  if (!slotDef) return currentWeaponId;
  const idx = slotDef.weapons.indexOf(currentWeaponId);
  if (idx === -1) return currentWeaponId;
  const nextIdx = (idx + direction + slotDef.weapons.length) % slotDef.weapons.length;
  return slotDef.weapons[nextIdx];
}

export default {
  WEAPON_TYPES,
  AMMO_TYPES: {
    '9MM': { name: '9mm Parabellum', maxReserve: 1000, pickupAmount: 45, color: '#ffd700' },
    '7_62MM': { name: '7.62x39mm', maxReserve: 800, pickupAmount: 30, color: '#c0c0c0' },
    '5_56MM': { name: '5.56x45mm NATO', maxReserve: 800, pickupAmount: 30, color: '#b8b8b8' },
    '12GAUGE': { name: '12 Gauge Shells', maxReserve: 200, pickupAmount: 8, color: '#ff8c00' },
    '50CAL': { name: '.50 BMG', maxReserve: 100, pickupAmount: 5, color: '#8b4513' },
    'ROCKET': { name: 'RPG Rockets', maxReserve: 20, pickupAmount: 1, color: '#ff4444' },
    'GRENADE': { name: 'Frag Grenades', maxReserve: 50, pickupAmount: 1, color: '#228b22' }
  },
  WEAPON_SLOTS,
  getWeapon,
  getWeaponsBySlot,
  createWeaponInstance,
  getNextWeaponInSlot
};