# BAMBai GLB Vehicle Model Specification

**Version:** 1.0  
**Project:** BAMBai (Mumbai GTA-style open world)  
**Engine:** Three.js / GLTFLoader  
**Physics:** Rapier (rigid bodies)  
**Target Platform:** Desktop Web (WebGL2)

---

## Overview

15 production-ready GLB vehicle models for Mumbai-themed open world gameplay. All models optimized for real-time web rendering with physics integration, LODs, and night lighting.

---

## Global Requirements

| Requirement | Specification |
|-------------|---------------|
| **Format** | GLB (binary glTF 2.0) |
| **Coordinate System** | Right-handed, Y-up, meters |
| **Pivot Point** | Center of mass at ground level (Y=0 at tire contact patch) |
| **Forward Direction** | +Z (nose points to +Z) |
| **Scale** | 1.0 = 1 meter |
| **Texture Format** | KTX2 (Basis Universal) preferred; fallback PNG/WebP |
| **Texture Resolution** | 1024×1024 base color; 512×512 for ORM/normal/emissive |
| **Shader** | three.js MeshStandardMaterial (PBR) |
| **Animation** | None (static meshes); rotating parts via code |
| **Naming Convention** | `models/vehicles/<type>_<variant>.glb` |
| **File Size Target** | < 2 MB per GLB (compressed) |
| **LODs** | 3 levels (LOD0: full, LOD1: 50%, LOD2: 15%) |
| **Night Lighting** | Emissive maps for headlights, taillights, cabin, panel lights |

---

## Category: Ground Vehicles (9 models)

### 1. Sedan — `sedan.glb`
**Real-world ref:** Maruti Suzuki Ciaz / Honda City (Mumbai taxi staple)  
**Poly Budget:** LOD0: 12k | LOD1: 6k | LOD2: 1.8k  
**Dimensions:** L 4.5m × W 1.75m × H 1.45m  
**Pivot:** Center of rear axle at ground level (x=0, y=0, z=-1.1)  
**Texture Sets:**
- `sedan_baseColor.ktx2` — Body paint (white taxi yellow #FFD700, black/white private variants via material swap)
- `sedan_ORM.ktx2` — Occlusion (R), Roughness (G), Metalness (B)
- `sedan_normal.ktx2` — Panel gaps, door handles, badge details
- `sedan_emissive.ktx2` — Headlights (cool white #E0F0FF), taillights (red #FF2020), dashboard (warm #FFB000)
**LOD Structure:**
- LOD0: Full body, interior (seats, dashboard, steering), wheels (16-seg), mirrors, wipers, badges
- LOD1: Body + interior blockout, wheels (8-seg), no mirrors/wipers
- LOD2: Single convex hull per major volume (body, 4 wheels, greenhouse)

### 2. Hatchback — `hatchback.glb`
**Real-world ref:** Maruti Swift / Hyundai i10 (ubiquitous Mumbai hatch)  
**Poly Budget:** LOD0: 10k | LOD1: 5k | LOD2: 1.5k  
**Dimensions:** L 3.8m × W 1.7m × H 1.5m  
**Pivot:** Center of rear axle at ground level (x=0, y=0, z=-0.95)  
**Texture Sets:** Same structure as sedan, distinct UV layout
**LOD Structure:** Similar to sedan, simplified rear hatch geometry

### 3. SUV — `suv.glb`
**Real-world ref:** Mahindra Scorpio / Toyota Fortuner (police, government, premium)  
**Poly Budget:** LOD0: 15k | LOD1: 7.5k | LOD2: 2.2k  
**Dimensions:** L 4.6m × W 1.85m × H 1.85m  
**Pivot:** Center of rear axle at ground level (x=0, y=0, z=-1.15)  
**Variants:** Police (red/blue lightbar, siren mesh), Civilian (roof rails, bullbar)
**Texture Sets:** Add `suv_lightbar_emissive.ktx2` for police variant
**LOD Structure:** Include roof rack, side steps, spare tire (rear door)

### 4. Auto Rickshaw — `auto.glb`
**Real-world ref:** Bajaj RE / Piaggio Ape (iconic Mumbai auto)  
**Poly Budget:** LOD0: 8k | LOD1: 4k | LOD2: 1.2k  
**Dimensions:** L 2.8m × W 1.45m × H 1.75m  
**Pivot:** Center of rear axle at ground level (x=0, y=0, z=-0.7)  
**Unique Features:** Canvas roof (separate mesh for animation), passenger bench, driver seat exposed
**Texture Sets:** `auto_canvas.ktx2` (fabric normal + base), two-tone paint (green/yellow or black/yellow)
**LOD Structure:** Canvas as single quad with alpha cutoff at LOD1+

### 5. Bus — `bus.glb`
**Real-world ref:** BEST double-decker / Tata Starbus (Mumbai lifeline)  
**Poly Budget:** LOD0: 15k | LOD1: 7.5k | LOD2: 2.2k  
**Dimensions:** L 10.5m × W 2.5m × H 3.8m (double-decker: 4.4m)  
**Pivot:** Center of rear axle at ground level (x=0, y=0, z=-2.6)  
**Variants:** Single-deck (BEST red), Double-deck (BEST red + white)
**Texture Sets:** `bus_destination_emissive.ktx2` (route number display), interior cabin lights
**LOD Structure:** Separate meshes per deck, removable upper deck at LOD1

### 6. Delivery Van — `delivery.glb`
**Real-world ref:** Tata Ace / Mahindra Supro (last-mile delivery)  
**Poly Budget:** LOD0: 10k | LOD1: 5k | LOD2: 1.5k  
**Dimensions:** L 3.8m × W 1.6m × H 2.0m  
**Pivot:** Center of rear axle at ground level (x=0, y=0, z=-0.95)  
**Features:** Sliding side door, rear barn doors (separate meshes), roof rack
**Texture Sets:** Company livery variants (Swiggy, Zomato, Amazon, generic white)

### 7. Mintruck — `minitruck.glb`
**Real-world ref:** Tata 407 / Eicher 1110 (goods transport)  
**Poly Budget:** LOD0: 12k | LOD1: 6k | LOD2: 1.8k  
**Dimensions:** L 5.5m × W 2.1m × H 2.5m  
**Pivot:** Center of rear axle at ground level (x=0, y=0, z=-1.3)  
**Features:** Open load bed with tie-down points, cab separate from chassis

### 8. Towtruck — `towtruck.glb`
**Real-world ref:** Flatbed recovery / Wheel-lift (Mumbai traffic police)  
**Poly Budget:** LOD0: 13k | LOD1: 6.5k | LOD2: 2k  
**Dimensions:** L 6.0m × W 2.2m × H 2.6m  
**Pivot:** Center of rear axle at ground level (x=0, y=0, z=-1.5)  
**Features:** Hydraulic boom (3-part articulated mesh), wheel-lift cradle, amber lightbar
**Texture Sets:** `towtruck_boom_emissive.ktx2` (hydraulic cylinder glow)

### 9. Truck — `truck.glb`
**Real-world ref:** Tata LPT 1618 / Ashok Leyland 16-wheeler (highway freight)  
**Poly Budget:** LOD0: 15k | LOD1: 7.5k | LOD2: 2.2k  
**Dimensions:** L 12.0m × W 2.5m × H 3.8m (tractor + trailer)  
**Pivot:** Center of drive axle at ground level (x=0, y=0, z=-3.0)  
**Structure:** Separate tractor + trailer meshes (articulated joint at 5th wheel)
**Texture Sets:** Container side variants (plain, branded, refrigerated)

---

## Category: Water Vehicles (4 models)

### 10. Speedboat — `speedboat.glb`
**Real-world ref:** Koli fishing speedboat / Police interceptor  
**Poly Budget:** LOD0: 8k | LOD1: 4k | LOD2: 1.2k  
**Dimensions:** L 6.5m × W 2.2m × H 1.5m  
**Pivot:** Center of gravity at waterline (x=0, y=0.2, z=0)  
**Features:** Outboard engine (separate rotating prop mesh), windscreen, bolster seats
**Texture Sets:** `speedboat_prop_emissive.ktx2` (cavitation glow), wake foam texture atlas

### 11. Ferry — `ferry.glb`
**Real-world ref:** Ro-Ro ferry (Mandwa-Alibag) / Mumbai Port Trust launch  
**Poly Budget:** LOD0: 12k | LOD1: 6k | LOD2: 1.8k  
**Dimensions:** L 25m × W 8m × H 6m (2 decks + bridge)  
**Pivot:** Center of gravity at waterline (x=0, y=0.5, z=0)  
**Features:** Vehicle ramp (articulated), passenger cabin windows, lifeboats
**Texture Sets:** `ferry_deck_emissive.ktx2` (navigation lights: port red, starboard green, stern white)

### 12. Fishing Trawler — `fishing_trawler.glb`
**Real-world ref:** Koli dol net trawler (Sassoon Dock, Versova)  
**Poly Budget:** LOD0: 10k | LOD1: 5k | LOD2: 1.5k  
**Dimensions:** L 14m × W 4m × H 3.5m  
**Pivot:** Center of gravity at waterline (x=0, y=0.3, z=0)  
**Features:** A-frame gantry, winch, net drum, fish hold hatches, ice boxes on deck
**Texture Sets:** Rust/weathering masks in ORM blue channel, deck floodlights emissive

### 12. Tugboat — `tugboat.glb`
**Real-world ref:** Mumbai Port Trust harbour tug (MbPT livery)  
**Poly Budget:** LOD0: 9k | LOD1: 4.5k | LOD2: 1.4k  
**Dimensions:** L 18m × W 6m × H 5.5m  
**Pivot:** Center of gravity at waterline (x=0, y=0.4, z=0)  
**Features:** Towing winch (articulated), rubber fenders (separate mesh), monitor nozzle
**Texture Sets:** Red/white stack bands, floodlights, towline attachment point markers

---

## Category: Air Vehicles (6 models)

### 13. Civilian Helicopter — `helicopter_civilian.glb`
**Real-world ref:** Bell 407 / Airbus H130 (charter, tourism)  
**Poly Budget:** LOD0: 12k | LOD1: 6k | LOD2: 1.8k  
**Dimensions:** L 10.5m (rotor 10.7m) × W 2.5m × H 3.2m  
**Pivot:** Rotor hub center (x=0, y=2.8, z=0) — critical for rotorcraft physics  
**Components (separate meshes):**
- Main rotor (4-blade, animated rotation)
- Tail rotor (2-blade)
- Fuselage (cabin + tail boom)
- Skids (fixed)
- Engine cowling
**Texture Sets:** `heli_rotor_blur.ktx2` (motion-blurred rotor disc), `heli_nav_emissive.ktx2` (red/green/white nav lights, anti-collision beacon)
**LOD Structure:** LOD2 = single capsule + rotor disc

### 14. News Helicopter — `helicopter_news.glb`
**Real-world ref:** Bell 206L / AS350 with camera pod (TV9, ABP Majha, etc.)  
**Poly Budget:** LOD0: 13k | LOD1: 6.5k | LOD2: 2k  
**Added:** FLIR camera ball (articulated), microwave mast, station logo decals

### 15. Police Helicopter — `helicopter_police.glb`
**Real-world ref:** HAL Dhruv / Bell 412EP (Mumbai Police Air Wing)  
**Poly Budget:** LOD0: 14k | LOD1: 7k | LOD2: 2.1k  
**Added:** Searchlight (articulated, separate emissive), FLIR, loudspeaker pod, rescue hoist, police livery (white/blue)

### 16. Propeller Plane — `plane_propeller.glb`
**Real-world ref:** Cessna 208 Caravan / Pilatus PC-12 (Juhu, utility)  
**Poly Budget:** LOD0: 11k | LOD1: 5.5k | LOD2: 1.7k  
**Dimensions:** L 11.5m × W 15.9m (wingspan) × H 3.8m  
**Pivot:** Center of gravity (x=0, y=0.5, z=0) — critical for fixed-wing physics  
**Components:** Main wing (single mesh), horizontal stabilizer, vertical fin, propeller disc (animated), landing gear (fixed)
**Texture Sets:** `plane_prop_blur.ktx2`, nav lights, landing light emissive

### 17. Private Jet — `plane_private_jet.glb`
**Real-world ref:** Cessna Citation / Embraer Phenom (CSMI, Juhu bizav)  
**Poly Budget:** LOD0: 13k | LOD1: 6.5k | LOD2: 2k  
**Dimensions:** L 14m × W 13.5m × H 4.5m  
**Features:** T-tail, rear-mounted engines (2), retractable gear (3 struts), airstair

### 18. Seaplane — `plane_seaplane.glb`
**Real-world ref:** Dornier Do 228 / Quest Kodiak amphibian (coastal routes)  
**Poly Budget:** LOD0: 12k | LOD1: 6k | LOD2: 1.8k  
**Features:** Boat hull fuselage, sponsons, retractable gear, high wing, turboprop engines

---

## Category: Rail Vehicles (2 models)

### 19. Local Train (EMU) — `train_local.glb`
**Real-world ref:** Siemens/MEDHA rake (Western/Central/Harbour lines)  
**Poly Budget:** LOD0: 15k per car | LOD1: 7.5k | LOD2: 2.2k  
**Formation:** 12-car rake (3-unit × 4: TC+MC+TC)  
**Dimensions per car:** L 21.3m × W 2.7m × H 3.9m  
**Pivot:** Bolster center at rail head (x=0, y=0.05, z=0)  
**Components (per car):** Body shell, bogies (2, powered/trailer), pantograph (MC cars), doors (4 per side, animated), couplers (articulated)
**Texture Sets:** `train_doors_emissive.ktx2` (door edge lights), `train_destination_emissive.ktx2` (route display), interior fluorescent tubes
**LOD Structure:** LOD2 = single box per car + simplified bogies

### 20. Express Train (Loco-Hauled) — `train_express.glb`
**Real-world ref:** WAP-7 loco + LHB coaches (Rajdhani, Shatabdi, Duronto)  
**Poly Budget:** Loco: 18k | Coach: 12k | LOD1: 50% | LOD2: 15%  
**Formation:** 1 loco + 18-22 coaches  
**Loco Dimensions:** L 18.5m × W 3.0m × H 4.2m  
**Coach Dimensions:** L 23.5m × W 2.8m × H 4.0m  
**Loco Features:** Dual cab, pantographs (2), dynamic brakes, headlight clusters (3-beam)
**Texture Sets:** `loco_headlight_emissive.ktx2` (triple beam), `coach_door_emissive.ktx2`, `coach_berth_emissive.ktx2` (reading lights)

---

## Naming Conventions

| Asset Type | Pattern | Example |
|------------|---------|---------|
| Model | `<type>_<variant>.glb` | `sedan_police.glb`, `bus_doubledecker.glb` |
| Texture (base) | `<type>_<map>.ktx2` | `sedan_baseColor.ktx2`, `sedan_normal.ktx2` |
| Texture (variant) | `<type>_<variant>_<map>.ktx2` | `sedan_police_baseColor.ktx2` |
| Emissive | `<type>_<feature>_emissive.ktx2` | `sedan_headlight_emissive.ktx2` |
| LOD | `<type>_lod<level>.glb` (internal) | `sedan_lod1.glb` |

---

## Pivot Point Standards

| Category | Pivot Location | Rationale |
|----------|----------------|-----------|
| Ground | Center of rear axle, ground level | Matches Rapier chassis origin |
| Water | Center of gravity at waterline | Matches buoyancy solver |
| Air (heli) | Main rotor hub center | Rotorcraft physics expectation |
| Air (plane) | Center of gravity | Fixed-wing physics expectation |
| Rail | Bolster center at rail head | Track following logic |

---

## LOD Generation Pipeline

```bash
# Recommended: Blender + glTF Transform
# 1. Model in Blender with proper hierarchy
# 2. Export GLB with all LODs as separate meshes (LOD0, LOD1, LOD2)
# 2. gltf-transform weld --tolerance 0.001
# 3. gltf-transform draco --level 10
# 4. gltf-transform ktx2 --encode basisu --quality 128
# 5. gltf-transform resize --width 1024 --height 1024 (textures)
# 6. gltf-transform center --rootNode Vehicle
# 7. gltf-transform rename --pattern "{name}_lod{level}"
```

---

## Night Lighting Emissive Map Channels

| Channel | Usage | Intensity (0-1) |
|---------|-------|-----------------|
| R | Headlights / Landing lights | 1.0 (pulse) |
| G | Taillights / Nav lights (port/starboard) | 0.8 |
| B | Cabin / Interior / Panel | 0.4 (steady) |
| A | Unused (reserved for brake light pulse) | — |

**Shader snippet:**
```glsl
vec3 emissive = emissiveMap.rgb * vec3(1.0, 0.8, 0.4) * emissiveIntensity;
if (isBraking) emissive.r += 0.5; // brake light pulse
```

---

## Mumbai-Specific Texture Details

| Element | Reference |
|---------|-----------|
| Taxi livery | Black + Yellow (#FFD700) stripes, "MUMBAI TAXI" Devanagari |
| Auto livery | Green + Yellow or Black + Yellow, meter box |
| BEST bus | Red (#C8102E) + White, route number front/side/rear |
| Police | White + Blue stripe, "MUMBAI POLICE" bilingual |
| Koli boat | Bright primary hull (red/blue/yellow), eye motif on bow |
| Local train | Western Railway (light blue), Central (red), Harbour (green) stripe |
| Express train | Rajdhani (red/gold), Shatabdi (white/blue), Duronto (yellow/red) |

---

## Quality Checklist (Per Model)

- [ ] GLB loads without errors in Three.js GLTFLoader
- [ ] Pivot at correct location (verify in Blender: 3D cursor at pivot, apply transforms)
- [ ] All meshes have UVs (0-1 space, no overlapping unless intentional)
- [ ] Normals correct (no flipped faces)
- [ ] Vertex colors baked for AO where needed
- [ ] LODs switch smoothly (no popping)
- [ ] Draco compression applied (level 10)
- [ ] Textures KTX2/BasisU (fallback PNG < 512px)
- [ ] Emissive maps work in night scene
- [ ] File size < 2 MB (compressed)
- [ ] No missing texture references
- [ ] Physics collider matches visual (convex hull per LOD)

---

## Delivery Structure

```
models/vehicles/
├── ground/
│   ├── sedan.glb
│   ├── sedan_police.glb
│   ├── hatchback.glb
│   ├── suv.glb
│   ├── suv_police.glb
│   ├── auto.glb
│   ├── bus.glb
│   ├── bus_doubledecker.glb
│   ├── delivery.glb
│   ├── minitruck.glb
│   ├── towtruck.glb
│   └── truck.glb
├── water/
│   ├── speedboat.glb
│   ├── ferry.glb
│   ├── fishing_trawler.glb
│   └── tugboat.glb
├── air/
│   ├── helicopter_civilian.glb
│   ├── helicopter_news.glb
│   ├── helicopter_police.glb
│   ├── plane_propeller.glb
│   ├── plane_private_jet.glb
│   └── plane_seaplane.glb
└── rail/
    ├── train_local.glb
    └── train_express.glb
```

---

## Integration Notes for Developers

```javascript
// VehicleSpawner.js - add mesh paths to definitions
const VEHICLE_DEFINITIONS = {
  sedan: { mesh: 'models/vehicles/ground/sedan.glb', ... },
  sedan_police: { mesh: 'models/vehicles/ground/sedan_police.glb', ... },
  // ... all 15 types
};

// In spawn() method:
const gltf = await loader.loadAsync(definition.mesh);
const vehicleMesh = gltf.scene.clone(true);
vehicleMesh.traverse(child => {
  if (child.isMesh) {
    child.castShadow = true;
    child.receiveShadow = true;
    // Apply emissive intensity from definition
    if (child.material.emissiveMap) {
      child.material.emissiveIntensity = definition.emissiveIntensity || 1.0;
    }
  }
});
```

---

*End of Specification*