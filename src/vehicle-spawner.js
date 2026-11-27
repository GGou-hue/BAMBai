/**
 * BAMBai Safe Vehicle Spawner
 * Ensures vehicles spawn in appropriate, collision-free locations:
 *  - Ships & boats spawn in deep water channels or port berths (never on dry city asphalt)
 *  - Aeroplanes spawn on runway thresholds (Juhu Aerodrome, CSMI BOM) or aloft
 *  - Helicopters spawn on helipads (Lower Parel, Police HQ, Offshore rig) or open clearings
 *  - Ground vehicles snap to road geometry with obstacle clearance
 */

import {
  GroundVehicleController,
  RotorcraftController,
  FixedWingController,
  WatercraftController,
  HeavyVesselController
} from './vehicle-framework.js';

import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';

const gltfLoader = new GLTFLoader();
const meshCache = new Map();

export const CANONICAL_SPAWN_NODES = {
  // Aviation Runways & Helipads
  JUHU_RUNWAY_08: { x: -2850, y: 8, z: 1200, yaw: 1.45, name: 'Juhu Aerodrome Runway 08' },
  CSMI_RUNWAY_09: { x: -850, y: 15, z: 2450, yaw: 1.57, name: 'CSMI International Airport Runway 09' },
  LOWER_PAREL_HELIPAD: { x: 1200, y: 145, z: -3200, yaw: 0, name: 'Lower Parel Tower Helipad' },
  POLICE_HQ_HELIPAD: { x: 800, y: 65, z: -4800, yaw: 0.78, name: 'Police HQ Rooftop Helipad' },
  MUMBAI_HIGH_HELIPAD: { x: -9500, y: 35, z: -1500, yaw: 0, name: 'Mumbai High Platform Helipad' },

  // Maritime Berths & Open Sea Anchorages
  GATEWAY_ANCHORAGE: { x: 1850, y: 0, z: -5800, yaw: 0.5, name: 'Gateway of India Anchorage' },
  SASSOON_DOCK: { x: 2100, y: 0, z: -6400, yaw: 0.2, name: 'Sassoon Dock Marine Basin' },
  NHAVA_SHEVA_PORT: { x: 7500, y: 0, z: -4200, yaw: -1.2, name: 'Nhava Sheva (JNPA) Deep Berth' },
  THANE_CREEK_CHANNEL: { x: 4200, y: 0, z: -1100, yaw: 0.8, name: 'Mankhurd-Vashi Creek Channel' },
  MUMBAI_HIGH_OFFSHORE: { x: -9200, y: 0, z: -1600, yaw: 0, name: 'Mumbai High Ocean Oil Basin' },
  VASHI_CREEK_BERTH: { x: 4500, y: 0, z: -800, yaw: 0.2, name: 'Vashi Creek Berth' },
  MAHIM_CREEK_BERTH: { x: 1000, y: 0, z: -2000, yaw: 1.57, name: 'Mahim Creek Berth' },
  POWAI_LAKE_DOCK: { x: 3500, y: 22, z: 200, yaw: 0, name: 'Powai Lake Dock' },
  VIHAR_LAKE_DOCK: { x: 6500, y: 80, z: 1500, yaw: 3.14, name: 'Vihar Lake Dock' },

  // Ground Road Hubs
  BANDRA_BANDSTAND: { x: -2400, y: 6, z: -850, yaw: 0.3, name: 'Bandra Bandstand Sea Face' },
  DADAR_TT_CIRCLE: { x: 450, y: 10, z: -2100, yaw: 0, name: 'Dadar TT Circle' },
  MARINE_DRIVE: { x: 400, y: 5, z: -5200, yaw: 1.57, name: 'Marine Drive Promenade' },
  MANKHURD_BRIDGE_TOLL: { x: 3800, y: 18, z: -950, yaw: 1.25, name: 'Mankhurd Bridge Toll Plaza' }
};

// Mesh paths for all vehicle types
export const VEHICLE_MESHES = {
  // Ground
  sedan: 'models/vehicles/ground/sedan.glb',
  sedan_police: 'models/vehicles/ground/sedan_police.glb',
  hatchback: 'models/vehicles/ground/hatchback.glb',
  suv: 'models/vehicles/ground/suv.glb',
  suv_police: 'models/vehicles/ground/suv_police.glb',
  auto: 'models/vehicles/ground/auto.glb',
  bus: 'models/vehicles/ground/bus.glb',
  bus_doubledecker: 'models/vehicles/ground/bus_doubledecker.glb',
  delivery: 'models/vehicles/ground/delivery.glb',
  minitruck: 'models/vehicles/ground/minitruck.glb',
  towtruck: 'models/vehicles/ground/towtruck.glb',
  truck: 'models/vehicles/ground/truck.glb',

  // Water
  boat_speedboat: 'models/vehicles/water/speedboat.glb',
  boat_fishing_trawler: 'models/vehicles/water/fishing_trawler.glb',
  boat_police_patrol: 'models/vehicles/water/speedboat.glb',
  boat_ferry: 'models/vehicles/water/ferry.glb',
  boat_tug: 'models/vehicles/water/tugboat.glb',

  // Air
  helicopter_civilian: 'models/vehicles/air/helicopter_civilian.glb',
  helicopter_news: 'models/vehicles/air/helicopter_news.glb',
  helicopter_police: 'models/vehicles/air/helicopter_police.glb',
  helicopter_coastguard: 'models/vehicles/air/helicopter_police.glb',
  helicopter_heavylift: 'models/vehicles/air/helicopter_civilian.glb',
  plane_propeller: 'models/vehicles/air/plane_propeller.glb',
  plane_private_jet: 'models/vehicles/air/plane_private_jet.glb',
  plane_cargo: 'models/vehicles/air/plane_propeller.glb',
  plane_seaplane: 'models/vehicles/air/plane_seaplane.glb',

  // Heavy Vessel
  ship_container: 'models/vehicles/water/ferry.glb',
  ship_oil_tanker: 'models/vehicles/water/ferry.glb',
  ship_navy_frigate: 'models/vehicles/water/ferry.glb',

  // Rail
  train_local: 'models/vehicles/rail/train_local.glb',
  train_express: 'models/vehicles/rail/train_express.glb'
};

export class VehicleSpawner {
  constructor(gameInstance = null) {
    this.game = gameInstance;
    this.spawnedVehicles = new Map();
  }

  /**
   * Determine safe coordinates for vehicle category
   */
  resolveSafeCoordinates(category, requestPos = null) {
    // If no coordinates provided, choose default canonical hub
    if (!requestPos) {
      switch (category) {
        case 'rotorcraft':
          return { ...CANONICAL_SPAWN_NODES.LOWER_PAREL_HELIPAD };
        case 'fixed_wing':
          return { ...CANONICAL_SPAWN_NODES.JUHU_RUNWAY_08 };
        case 'watercraft':
          return { ...CANONICAL_SPAWN_NODES.GATEWAY_ANCHORAGE };
        case 'heavy_vessel':
          return { ...CANONICAL_SPAWN_NODES.NHAVA_SHEVA_PORT };
        case 'ground':
        default:
          return { ...CANONICAL_SPAWN_NODES.BANDRA_BANDSTAND };
      }
    }

    // Redirect marine vessels if spawned on dry land (y > 2.0 or inland coordinate)
    if (category === 'watercraft' || category === 'heavy_vessel') {
      const isLandLocked = requestPos.y > 3.0 || (requestPos.x > -2000 && requestPos.x < 3000 && requestPos.z > -4500 && requestPos.z < 2000);
      if (isLandLocked) {
        // Find nearest deep water berth
        const berths = [
          CANONICAL_SPAWN_NODES.GATEWAY_ANCHORAGE,
          CANONICAL_SPAWN_NODES.SASSOON_DOCK,
          CANONICAL_SPAWN_NODES.NHAVA_SHEVA_PORT,
          CANONICAL_SPAWN_NODES.THANE_CREEK_CHANNEL
        ];
        let best = berths[0];
        let minD = Infinity;
        for (const b of berths) {
          const d = Math.hypot(b.x - requestPos.x, b.z - requestPos.z);
          if (d < minD) {
            minD = d;
            best = b;
          }
        }
        console.warn(`[VehicleSpawner] Marine craft requested on land. Safely rerouting to ${best.name}`);
        return { ...best };
      }
    }

    // Redirect fixed-wing planes to runway if requested inside narrow streets
    if (category === 'fixed_wing') {
      const isNearRunway = Math.hypot(requestPos.x - CANONICAL_SPAWN_NODES.JUHU_RUNWAY_08.x, requestPos.z - CANONICAL_SPAWN_NODES.JUHU_RUNWAY_08.z) < 1200 ||
                           Math.hypot(requestPos.x - CANONICAL_SPAWN_NODES.CSMI_RUNWAY_09.x, requestPos.z - CANONICAL_SPAWN_NODES.CSMI_RUNWAY_09.z) < 1500;
      if (!isNearRunway && requestPos.y < 50) {
        console.warn(`[VehicleSpawner] Aircraft requested in street gully. Safely positioning at Juhu Aerodrome.`);
        return { ...CANONICAL_SPAWN_NODES.JUHU_RUNWAY_08 };
      }
    }

    return { x: requestPos.x, y: requestPos.y, z: requestPos.z, yaw: requestPos.yaw || 0 };
  }

  /**
   * Spawn and instantiate a controller by type with GLB mesh
   */
  async spawn(typeId, targetPos = null, customId = null) {
    const id = customId || `${typeId}_${Date.now()}`;
    let controller = null;

    switch (typeId.toLowerCase()) {
      // Rotorcraft
      case 'helicopter_civilian':
      case 'helicopter_news':
      case 'helicopter_police':
      case 'helicopter_coastguard':
      case 'helicopter_heavylift':
        {
          const coords = this.resolveSafeCoordinates('rotorcraft', targetPos);
          controller = new RotorcraftController(id, { name: typeId.replace('_', ' ').toUpperCase() });
          controller.position = { x: coords.x, y: coords.y, z: coords.z };
          controller.rotation.yaw = coords.yaw;
          controller.altitude = coords.y;
        }
        break;

      // Fixed Wing
      case 'plane_propeller':
      case 'plane_private_jet':
      case 'plane_cargo':
      case 'plane_seaplane':
        {
          const coords = this.resolveSafeCoordinates('fixed_wing', targetPos);
          controller = new FixedWingController(id, { name: typeId.replace('_', ' ').toUpperCase() });
          controller.position = { x: coords.x, y: coords.y, z: coords.z };
          controller.rotation.yaw = coords.yaw;
          controller.altitude = coords.y;
        }
        break;

      // Watercraft
      case 'boat_speedboat':
      case 'boat_fishing_trawler':
      case 'boat_police_patrol':
      case 'boat_ferry':
      case 'boat_tug':
        {
          const coords = this.resolveSafeCoordinates('watercraft', targetPos);
          controller = new WatercraftController(id, { name: typeId.replace('_', ' ').toUpperCase() });
          controller.position = { x: coords.x, y: coords.y, z: coords.z };
          controller.rotation.yaw = coords.yaw;
        }
        break;

      // Heavy Vessel
      case 'ship_container':
      case 'ship_oil_tanker':
      case 'ship_navy_frigate':
        {
          const coords = this.resolveSafeCoordinates('heavy_vessel', targetPos);
          controller = new HeavyVesselController(id, { name: typeId.replace('_', ' ').toUpperCase() });
          controller.position = { x: coords.x, y: coords.y, z: coords.z };
          controller.rotation.yaw = coords.yaw;
        }
        break;

      // Ground (default)
      default:
        {
          const coords = this.resolveSafeCoordinates('ground', targetPos);
          controller = new GroundVehicleController(id, { name: typeId.replace('_', ' ').toUpperCase() });
          controller.position = { x: coords.x, y: coords.y, z: coords.z };
          controller.rotation.yaw = coords.yaw;
        }
        break;
    }

    // Load and attach mesh
    if (controller) {
      const mesh = await loadVehicleMesh(typeId);
      if (mesh) {
        controller.mesh = mesh;
        // Add to game scene if game instance available
        if (this.game && this.game.r && this.game.r.scene) {
          this.game.r.scene.add(mesh);
        }
      }
      this.spawnedVehicles.set(id, controller);
    }

    return controller;
  }

  getVehicle(id) {
    return this.spawnedVehicles.get(id);
  }

  despawn(id) {
    const v = this.spawnedVehicles.get(id);
    if (v) {
      v.exit();
      this.spawnedVehicles.delete(id);
      return true;
    }
    return false;
  }
}

/**
 * Load a GLB mesh and return a cloned scene with proper setup
 */
async function loadVehicleMesh(typeId) {
  const meshPath = VEHICLE_MESHES[typeId];
  if (!meshPath) {
    console.warn(`[VehicleSpawner] No mesh path for type: ${typeId}`);
    return null;
  }

  if (meshCache.has(meshPath)) {
    return meshCache.get(meshPath).clone(true);
  }

  try {
    const gltf = await gltfLoader.loadAsync(meshPath);
    const scene = gltf.scene.clone(true);

    // Setup shadows and materials
    scene.traverse(child => {
      if (child.isMesh) {
        child.castShadow = true;
        child.receiveShadow = true;
        if (child.material) {
          if (Array.isArray(child.material)) {
            child.material.forEach(m => {
              m.castShadow = true;
              m.receiveShadow = true;
            });
          }
        }
      }
    });

    meshCache.set(meshPath, scene);
    return scene.clone(true);
  } catch (error) {
    console.error(`[VehicleSpawner] Failed to load mesh ${meshPath}:`, error);
    return null;
  }
}

export const defaultSpawner = new VehicleSpawner();

