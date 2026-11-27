/**
 * BAMBai Landmark System
 * Loads and places 11 Mumbai landmark GLB models at their geographic positions
 */

import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';

const gltfLoader = new GLTFLoader();
const landmarkCache = new Map();
const landmarkInstances = new Map();

/**
 * Mumbai landmark definitions with geographic positions and GLB paths
 * Positions in game coordinates (x, z) with y=0 at ground level
 */
export const LANDMARKS = [
  {
    id: 'gateway_of_india',
    name: 'Gateway of India',
    meshPath: 'models/landmarks/gateway_of_india.glb',
    position: { x: 2100, y: 0, z: -5800 },
    rotation: { y: 0 },
    scale: 1.0,
    collider: true,
    lodDistances: [200, 800],
    nightLights: true
  },
  {
    id: 'taj_mahal_palace',
    name: 'Taj Mahal Palace Hotel',
    meshPath: 'models/landmarks/taj_mahal_palace.glb',
    position: { x: 2050, y: 0, z: -5750 },
    rotation: { y: 0 },
    scale: 1.0,
    collider: true,
    lodDistances: [200, 800],
    nightLights: true
  },
  {
    id: 'csmt',
    name: 'Chhatrapati Shivaji Maharaj Terminus',
    meshPath: 'models/landmarks/csmt.glb',
    position: { x: 1800, y: 0, z: -5200 },
    rotation: { y: 0 },
    scale: 1.0,
    collider: true,
    lodDistances: [200, 800],
    nightLights: true
  },
  {
    id: 'marine_drive',
    name: 'Marine Drive / Queen\'s Necklace',
    meshPath: 'models/landmarks/marine_drive.glb',
    position: { x: 1200, y: 0, z: -5000 },
    rotation: { y: 0 },
    scale: 1.0,
    collider: true,
    lodDistances: [300, 1200],
    nightLights: true,
    isProcedural: true,
    buildingTemplate: 'models/landmarks/marine_drive_building.glb',
    buildingCount: 40,
    curveRadius: 1800,
    arcStart: -Math.PI * 0.3,
    arcEnd: Math.PI * 0.3
  },
  {
    id: 'bandra_worli_sealink',
    name: 'Bandra-Worli Sea Link',
    meshPath: 'models/landmarks/bandra_worli_sealink.glb',
    position: { x: -500, y: 18, z: -3500 },
    rotation: { y: 0 },
    scale: 1.0,
    collider: true,
    lodDistances: [500, 2000],
    nightLights: true
  },
  {
    id: 'bandra_fort',
    name: 'Bandra Fort (Castella de Aguada)',
    meshPath: 'models/landmarks/bandra_fort.glb',
    position: { x: -2200, y: 15, z: -3200 },
    rotation: { y: 0 },
    scale: 1.0,
    collider: true,
    lodDistances: [200, 800],
    nightLights: true
  },
  {
    id: 'haji_ali',
    name: 'Haji Ali Dargah',
    meshPath: 'models/landmarks/haji_ali.glb',
    position: { x: -500, y: 0, z: -4000 },
    rotation: { y: 0 },
    scale: 1.0,
    collider: true,
    lodDistances: [200, 800],
    nightLights: true
  },
  {
    id: 'juhu_beach',
    name: 'Juhu Beach',
    meshPath: 'models/landmarks/juhu_beach.glb',
    position: { x: -3250, y: 0, z: -1500 },
    rotation: { y: 0 },
    scale: 1.0,
    collider: true,
    lodDistances: [300, 1200],
    nightLights: true,
    isProcedural: true,
    foodStallTemplate: 'models/landmarks/juhu_beach_food_stall.glb',
    stallCount: 12,
    stallSpacing: 180
  },
  {
    id: 'sgnp',
    name: 'Sanjay Gandhi National Park',
    meshPath: 'models/landmarks/sgnp.glb',
    position: { x: 8000, y: 50, z: 2000 },
    rotation: { y: 0 },
    scale: 1.0,
    collider: true,
    lodDistances: [500, 2000],
    nightLights: true,
    isProcedural: true,
    terrainSize: { x: 10000, z: 10000 },
    treeTemplate: 'models/landmarks/sgnp.glb', // reuse for trees
    treeCount: 50000
  },
  {
    id: 'kanheri_caves',
    name: 'Kanheri Caves',
    meshPath: 'models/landmarks/kanheri_caves.glb',
    position: { x: 8500, y: 80, z: 2500 },
    rotation: { y: 0 },
    scale: 1.0,
    collider: true,
    lodDistances: [200, 800],
    nightLights: true
  },
  {
    id: 'powai_lake_iit',
    name: 'Powai Lake + IIT Campus',
    meshPath: 'models/landmarks/powai_lake_iit.glb',
    position: { x: 3000, y: 20, z: 500 },
    rotation: { y: 0 },
    scale: 1.0,
    collider: true,
    lodDistances: [300, 1200],
    nightLights: true,
    isProcedural: true,
    hostelTemplate: 'models/landmarks/powai_iit_hostel.glb',
    hostelCount: 18
  }
];

/**
 * Load a landmark GLB and return a configured Three.js Group
 */
async function loadLandmarkMesh(landmarkDef) {
  const cacheKey = landmarkDef.meshPath;

  if (landmarkCache.has(cacheKey)) {
    return landmarkCache.get(cacheKey).clone(true);
  }

  try {
    const gltf = await gltfLoader.loadAsync(landmarkDef.meshPath);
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

    landmarkCache.set(cacheKey, scene);
    return scene.clone(true);
  } catch (error) {
    console.error(`[Landmarks] Failed to load ${cacheKey}:`, error);
    return null;
  }
}

/**
 * Create a landmark instance with proper positioning and LOD
 */
async function createLandmarkInstance(landmarkDef, scene, physicsWorld = null) {
  const mesh = await loadLandmarkMesh(landmarkDef);
  if (!mesh) {
    console.warn(`[Landmarks] Failed to create instance for ${landmarkDef.id}`);
    return null;
  }

  const landmark = new THREE.Group();
  landmark.name = `landmark_${landmarkDef.id}`;
  landmark.userData.landmarkId = landmarkDef.id;

  // Add the mesh
  landmark.add(mesh);
  mesh.position.set(0, 0, 0);

  // Position and rotate
  landmark.position.set(
    landmarkDef.position.x,
    landmarkDef.position.y,
    landmarkDef.position.z
  );
  if (landmarkDef.rotation.y) {
    landmark.rotation.y = landmarkDef.rotation.y;
  }
  if (landmarkDef.scale !== 1.0) {
    landmark.scale.setScalar(landmarkDef.scale);
  }

  // Add to scene
  scene.add(landmark);

  // Add static collider if physics world provided
  if (physicsWorld && landmarkDef.collider) {
    // Create simplified collision shape for physics
    const collider = createLandmarkCollider(mesh, landmarkDef);
    if (collider) {
      physicsWorld.addCollider(collider);
    }
  }

  // Store instance for LOD management
  landmarkInstances.set(landmarkDef.id, {
    group: landmark,
    mesh,
    lodDistances: landmarkDef.lodDistances || [200, 800],
    isProcedural: landmarkDef.isProcedural || false
  });

  return landmark;
}

/**
 * Create simplified collision shape for landmark
 */
function createLandmarkCollider(mesh, landmarkDef) {
  // For now, return null - collision can be added later with proper trimesh
  // This would require Rapier's TrimeshCollider or ConvexDecomposition
  return null;
}

/**
 * Load all landmarks into the scene
 */
export async function loadAllLandmarks(scene, physicsWorld = null) {
  console.log('[Landmarks] Loading all Mumbai landmarks...');

  const results = [];
  for (const landmarkDef of LANDMARKS) {
    try {
      const instance = await createLandmarkInstance(landmarkDef, scene, physicsWorld);
      if (instance) {
        results.push({ id: landmarkDef.id, instance });
        console.log(`[Landmarks] Loaded: ${landmarkDef.name}`);
      }
    } catch (error) {
      console.error(`[Landmarks] Failed to load ${landmarkDef.id}:`, error);
    }
  }

  // Handle procedural landmarks
  await loadProceduralLandmarks(scene);

  console.log(`[Landmarks] Loaded ${results.length} landmarks`);
  return results;
}

/**
 * Handle procedural landmarks (Marine Drive buildings, Juhu stalls, SGNP trees, Powai hostels)
 */
async function loadProceduralLandmarks(scene) {
  // Marine Drive buildings
  const marineDriveDef = LANDMARKS.find(l => l.id === 'marine_drive');
  if (marineDriveDef && marineDriveDef.isProcedural) {
    await createMarineDriveBuildings(scene, marineDriveDef);
  }

  // Juhu Beach food stalls
  const juhuDef = LANDMARKS.find(l => l.id === 'juhu_beach');
  if (juhuDef && juhuDef.isProcedural) {
    await createJuhuStalls(scene, juhuDef);
  }

  // SGNP trees (already handled by city.js terrain system)

  // Powai IIT hostels
  const powaiDef = LANDMARKS.find(l => l.id === 'powai_lake_iit');
  if (powaiDef && powaiDef.isProcedural) {
    await createPowaiHostels(scene, powaiDef);
  }
}

/**
 * Create Marine Drive Art Deco buildings along the curve
 */
async function createMarineDriveBuildings(scene, def) {
  if (!def.buildingTemplate) return;

  const buildingMesh = await loadLandmarkMesh({ meshPath: def.buildingTemplate });
  if (!buildingMesh) return;

  const count = def.buildingCount || 40;
  const radius = def.curveRadius || 1800;
  const startAngle = def.arcStart || -Math.PI * 0.3;
  const endAngle = def.arcEnd || Math.PI * 0.3;

  for (let i = 0; i < count; i++) {
    const t = i / Math.max(1, count - 1);
    const angle = startAngle + (endAngle - startAngle) * t;

    const x = radius * Math.cos(angle);
    const z = radius * Math.sin(angle);

    const building = buildingMesh.clone(true);
    building.position.set(
      x + (Math.random() - 0.5) * 20,  // slight offset from curve
      0,
      z + (Math.random() - 0.5) * 20
    );
    building.rotation.y = angle + Math.PI / 2 + (Math.random() - 0.5) * 0.2;

    // Scale variation
    const scale = 0.8 + Math.random() * 0.4;
    building.scale.setScalar(scale);

    building.castShadow = true;
    building.receiveShadow = true;
    scene.add(building);
  }
}

/**
 * Create Juhu Beach food stalls
 */
async function createJuhuStalls(scene, def) {
  if (!def.foodStallTemplate) return;

  const stallMesh = await loadLandmarkMesh({ meshPath: def.foodStallTemplate });
  if (!stallMesh) return;

  const count = def.stallCount || 12;
  const spacing = def.stallSpacing || 180;

  for (let i = 0; i < count; i++) {
    const t = i / Math.max(1, count - 1);
    const x = -4000 + t * 1500; // along beach
    const z = -1400 + (Math.random() - 0.5) * 100; // beach variation

    const stall = stallMesh.clone(true);
    stall.position.set(x, 0, z);
    stall.rotation.y = Math.random() * Math.PI * 0.4 - Math.PI * 0.2;
    stall.scale.setScalar(0.8 + Math.random() * 0.3);

    stall.castShadow = true;
    stall.receiveShadow = true;
    scene.add(stall);
  }
}

/**
 * Create Powai IIT hostels
 */
async function createPowaiHostels(scene, def) {
  if (!def.hostelTemplate) return;

  const hostelMesh = await loadLandmarkMesh({ meshPath: def.hostelTemplate });
  if (!hostelMesh) return;

  const count = def.hostelCount || 18;
  const centerX = 3000;
  const centerZ = 500;

  for (let i = 0; i < count; i++) {
    const angle = (i / count) * Math.PI * 2;
    const radius = 400 + (i % 3) * 150;

    const x = centerX + Math.cos(angle) * radius;
    const z = centerZ + Math.sin(angle) * radius;

    const hostel = hostelMesh.clone(true);
    hostel.position.set(x, 0, z);
    hostel.rotation.y = angle + Math.PI / 2;
    hostel.scale.setScalar(1.0);

    hostel.castShadow = true;
    hostel.receiveShadow = true;
    scene.add(hostel);
  }
}

/**
 * Update LOD for all landmarks based on camera distance
 */
export function updateLandmarkLOD(camera) {
  for (const [id, instance] of landmarkInstances) {
    if (!instance.group) continue;

    const distance = camera.position.distanceTo(instance.group.position);
    const [lod0, lod1] = instance.lodDistances || [200, 800];

    let targetVisible = true;
    if (distance > lod1 * 2) targetVisible = false;
    else if (distance > lod1) {
      // LOD2 - minimal
    } else if (distance > lod0) {
      // LOD1
    }
    // LOD0 is default (full detail)

    instance.group.visible = targetVisible;
  }
}

/**
 * Get landmark by ID
 */
export function getLandmark(id) {
  return LANDMARKS.find(l => l.id === id);
}

/**
 * Get landmark instance
 */
export function getLandmarkInstance(id) {
  return landmarkInstances.get(id);
}

/**
 * Toggle landmark night lighting
 */
export function setLandmarkNightLighting(enabled) {
  for (const [id, instance] of landmarkInstances) {
    if (instance.mesh) {
      instance.mesh.traverse(child => {
        if (child.isMesh && child.material) {
          if (child.material.emissiveMap || child.material.emissive) {
            child.material.emissiveIntensity = enabled ? 1.0 : 0.0;
          }
        }
      });
    }
  }
}

export { landmarkInstances };