# BAMBai GLB Landmark Model Specification

**Version:** 1.0  
**Project:** BAMBai (Mumbai GTA-style open world)  
**Engine:** Three.js / GLTFLoader  
**Physics:** Rapier (static colliders)  
**Target Platform:** Desktop Web (WebGL2)

---

## Overview

11 production-ready GLB landmark models for Mumbai. All models are static (no animation), optimized for long-distance visibility with LODs, night lighting, and proper collision for navigation.

---

## Global Requirements

| Requirement | Specification |
|-------------|---------------|
| **Format** | GLB (binary glTF 2.0) |
| **Coordinate System** | Right-handed, Y-up, meters |
| **Pivot Point** | Base center at ground level (Y=0 at grade) |
| **Scale** | 1.0 = 1 meter |
| **Texture Format** | KTX2 (Basis Universal) preferred; fallback PNG/WebP |
| **Texture Resolution** | 2048×2048 base color; 1024×1024 for ORM/normal/emissive |
| **Shader** | three.js MeshStandardMaterial (PBR) |
| **Animation** | None (static) |
| **Naming Convention** | `models/landmarks/<name>.glb` |
| **File Size Target** | < 5 MB per GLB (compressed) — landmarks are larger |
| **LODs** | 3 levels (LOD0: full, LOD1: 30%, LOD2: 5%) |
| **Night Lighting** | Emissive maps for architectural lighting, window glows, signage |
| **Collision** | Static Rapier collider per LOD (convex decomposition) |

---

## Landmark: Gateway of India — `gateway_of_india.glb`

**Zone:** A (Colaba)  
**Coordinates:** x: 2100, y: 0, z: -5800 (approximate)  
**Real-world:** 26m high basalt arch, Indo-Saracenic style, built 1924  
**Poly Budget:** LOD0: 25k | LOD1: 7.5k | LOD2: 1.2k  
**Dimensions:** W 15m × D 15m × H 26m  
**Pivot:** Base center at grade (x=0, y=0, z=0)  

**Components (separate meshes):**
- Main arch (4 columns + archway + central dome)
- Four turrets (corner minarets with onion domes)
- Steps & plaza (3 tiers, 3m wide each)
- Sea wall & jetty (extends into water)
- Decorative lattice screens (jali) — alpha-tested mesh

**Texture Sets:**
- `gateway_baseColor.ktx2` — Basalt stone (weathered yellow-grey #B8A890)
- `gateway_normal.ktx2` — Carved details, column fluting, jali patterns
- `gateway_ORM.ktx2` — Weathering in occlusion, stone roughness
- `gateway_emissive.ktx2` — **Arch uplights (warm #FFB000), dome floodlights, step path lights, jetty bollards**

**LOD Structure:**
- LOD0: Full geometry, individual column drums, carved capitals, jali screens
- LOD1: Columns as single meshes, simplified jali (alpha plane), no individual steps
- LOD2: Single arch block + 4 turret capsules + step wedge

**Collision:** Static compound — arch columns (capsules), turrets (cylinders), steps (boxes), sea wall (boxes)

---

## Landmark: Taj Mahal Palace Hotel — `taj_mahal_palace.glb`

**Zone:** A (Colaba)  
**Coordinates:** x: 2050, y: 0, z: -5750 (adjacent to Gateway)  
**Real-world:** 560 rooms, 7 floors + dome, Indo-Saracenic + Victorian Gothic, 1903  
**Poly Budget:** LOD0: 35k | LOD1: 10.5k | LOD2: 1.7k  
**Dimensions:** W 60m × D 40m × H 45m (dome top)  
**Pivot:** Base center at grade (x=0, y=0, z=0)  

**Components:**
- Main dome (central, ribbed, copper patina)
- Two flanking towers (domed, 7 stories each)
- Central wing (arched windows, balconies)
- Two side wings (courtyard enclosure)
- Porte-cochère (grand entrance canopy)
- Sea-facing terrace (5th floor)
- Heritage wing (original 1903 structure) vs Tower wing (1973)

**Texture Sets:**
- `taj_baseColor.ktx2` — Sandstone (#D4C4A8) + white trim + teal dome (#4A8FA0)
- `taj_normal.ktx2` — Carved brackets, window surrounds, balustrades
- `taj_ORM.ktx2` — Weathering streaks, dome metalness
- `taj_emissive.ktx2` — **Window grid warm glow (#FFC080), dome floodlights, entrance canopy lights, "TAJ" signage, terrace lanterns**

**LOD Structure:**
- LOD0: Full facade articulation, individual windows, balcony railings, dome ribs
- LOD1: Window bands as textured planes, simplified dome, no balconies
- LOD2: 3 massing blocks (central + 2 towers) + dome capsule

**Collision:** Compound — main mass (boxes), towers (cylinders), dome (capsule), porte-cochère (box)

---

## Landmark: CSMT (Chhatrapati Shivaji Maharaj Terminus) — `csmt.glb`

**Zone:** A (Fort)  
**Coordinates:** x: 1800, y: 0, z: -5200  
**Real-world:** UNESCO Victorian Gothic Revival, 1887, 18 platforms  
**Poly Budget:** LOD0: 40k | LOD1: 12k | LOD2: 2k  
**Dimensions:** W 120m × D 80m × H 60m (central dome)  
**Pivot:** Main entrance center at grade (x=0, y=0, z=0)  

**Components:**
- Central dome (stone ribbed, 60m high, octagonal drum)
- Clock tower (4 faces, 4m diameter each)
- Main concourse (vaulted roof, stained glass)
- Two symmetrical wings (platforms 1-18 behind)
- Forecourt (statue of Progress, fountain, heritage fence)
- Heritage railway offices (flanking the forecourt)

**Texture Sets:**
- `csmt_baseColor.ktx2` — Buff sandstone (#C8B8A0) + blue-grey basalt accents + terracotta roof tiles
- `csmt_normal.ktx2` — Gothic tracery, gargoyles, floral capitals, clock faces
- `csmt_ORM.ktx2` — 130-year weathering, soot stains on clock tower
- `csmt_emissive.ktx2` — **Clock faces (cool white #E0F0FF), dome uplights, concourse interior warm glow, platform canopy lights, "CSMT" signage, forecourt fountain**

**LOD Structure:**
- LOD0: Full Gothic articulation, individual tracery, clock faces, statues
- LOD1: Window bands, simplified dome ribs, clock as textured plane
- LOD2: 3 massing blocks (dome + 2 wings) + forecourt box

**Collision:** Compound — main blocks, dome capsule, clock tower cylinder, platform canopy boxes

---

## Landmark: Marine Drive / Queen's Necklace — `marine_drive.glb`

**Zone:** A (Churchgate to Nariman Point)  
**Coordinates:** x: 1200 to -800, y: 0, z: -5000 (curved promenade)  
**Real-world:** 3.6km C-shaped promenade, Art Deco buildings, 1920s reclaimed land  
**Poly Budget:** LOD0: 50k (instanced buildings) | LOD1: 15k | LOD2: 2.5k  
**Dimensions:** Arc radius ~1.8km, chord 3.6km, promenade width 20m  
**Pivot:** Curve center at grade (x=0, y=0, z=0)  

**Approach:** **Procedural instancing** — single building GLBs placed along curve

**Building Template (Art Deco):** `marine_drive_building.glb`
- Poly: 8k | LOD1: 2.4k | LOD2: 400
- Dimensions: W 15m × D 30m × H 25-35m (varied)
- Features: Curved balconies, geometric ornament, sunburst motifs, eyebrows
- Texture: `md_building_baseColor.ktx2` — Pastel Art Deco palette (peach, mint, cream, coral)

**Marine Drive Components:**
- Promenade slab (3.6km × 20m, tiled texture)
- Sea wall (curved, 1.5m high, wave breakers)
- Streetlights (instanced, 20m spacing, dual-arm)
- Palm trees (instanced, 15m spacing)
- "Queen's Necklace" LED string (emissive line along curve)

**Texture Sets:**
- `marine_drive_emissive.ktx2` — **Streetlight pools (warm #FFB800), building window grids (varied warm/cool), necklace LED curve (cool white pulsing)**

**Collision:** Promenade (box), sea wall (thin box), building footprints (boxes)

---

## Landmark: Bandra-Worli Sea Link — `bandra_worli_sealink.glb`

**Zone:** B (Bandra to Worli)  
**Coordinates:** x: -1500 to 500, y: 18, z: -3500 (cable-stayed bridge)  
**Real-world:** 5.6km cable-stayed, 8 lanes, 2009, iconic Mumbai skyline  
**Poly Budget:** LOD0: 30k | LOD1: 9k | LOD2: 1.5k  
**Dimensions:** Span 5600m, towers 128m, deck width 20m, clearance 18m  
**Pivot:** South abutment at grade (x=0, y=0, z=0)  

**Components:**
- Two pylons (inverted Y, 128m, concrete, cable anchors)
- Deck (8-lane box girder, 20m wide, 5.6km)
- Stay cables (128 per side, fanned, 4 planes per pylon)
- Approach viaducts (north + south, 1.5km each)
- Toll plaza (north end, 16 lanes, canopy)
- Navigation lights (tower tops, deck edges)

**Texture Sets:**
- `sealink_baseColor.ktx2` — Light grey concrete (#B0B0B0), dark grey deck
- `sealink_normal.ktx2` — Cable grooves, deck texture, pylon fluting
- `sealink_emissive.ktx2` — **Tower aviation red beacons, deck edge white/red/green nav lights, toll plaza canopy, cable aircraft warning lights (red pulsing)**

**LOD Structure:**
- LOD0: Individual cable strands (128×2), pylon cross-arms, deck expansion joints
- LOD1: Cable bundles (8 per plane), simplified pylon, no expansion joints
- LOD2: Two tower capsules + deck box + cable plane quads (alpha)

**Collision:** Pylon capsules, deck box, toll plaza boxes. Cables = no collision (visual only).

---

## Landmark: Bandra Fort (Castella de Aguada) — `bandra_fort.glb`

**Zone:** B (Bandra)  
**Coordinates:** x: -2200, y: 15, z: -3200 (hilltop overlooking sea link)  
**Real-world:** 1640 Portuguese watchtower, later Maratha, sea-facing cliffs  
**Poly Budget:** LOD0: 12k | LOD1: 3.6k | LOD2: 600  
**Dimensions:** W 40m × D 30m × H 12m (on 15m cliff)  
**Pivot:** Courtyard center at grade (x=0, y=0, z=0)  

**Components:**
- Curtain walls (laterite stone, 3m thick, crenellated)
- Three bastions (circular, cannon embrasures)
- Central watchtower (square, 12m, roof terrace)
- Gatehouse (arched entrance, guard rooms)
- Underground magazine (implied, not accessible)
- Cliff face (procedural, extends to sea level)

**Texture Sets:**
- `fort_baseColor.ktx2` — Laterite red-brown (#8B5A3C), weathered mortar
- `fort_normal.ktx2` — Stone coursing, cannon embrasures, crenellation caps
- `fort_emissive.ktx2` — **Watchtower floodlight, courtyard path lights, cannon glow (subtle)**

**Collision:** Wall boxes, bastion cylinders, tower box, cliff mesh (static)

---

## Landmark: Haji Ali Dargah — `haji_ali.glb`

**Zone:** B (Worli Bay)  
**Coordinates:** x: -500, y: 0, z: -4000 (offshore islet, 500m causeway)  
**Real-world:** 1431 Indo-Islamic shrine, white marble, tidal access  
**Poly Budget:** LOD0: 18k | LOD1: 5.4k | LOD2: 900  
**Dimensions:** W 25m × D 25m × H 25m (dome) + causeway 500m × 4m  
**Pivot:** Tomb center at plinth level (x=0, y=0, z=0)  

**Components:**
- Main tomb (square, central dome 25m, 4 corner minarets)
- Courtyard (marble, ablution tank center)
- Causeway (500m × 4m, tidal, disappears at high tide)
- Entrance gate (arched, green glass chandeliers)
- Minarets (4, octagonal, onion domes, chhatris)
- Interior (not modeled — implied)

**Texture Sets:**
- `haji_ali_baseColor.ktx2` — White Makrana marble (#F5F5F0), green accents
- `haji_ali_normal.ktx2` — Marble joints, jaali screens, dome ribs
- `haji_ali_emissive.ktx2` — **Dome floodlights (gold #FFD700), minaret tips, causeway bollards (tidal — fade at high tide), chandelier glow through arches**

**LOD Structure:**
- LOD0: Full marble articulation, jaali screens (alpha), causeway planks
- LOD1: Causeway as single strip, minarets simplified, no interior
- LOD2: Tomb mass + dome capsule + causeway box

**Collision:** Tomb box, minaret cylinders, causeway thin box (tidal — disable at high tide via script)

---

## Landmark: Juhu Beach — `juhu_beach.glb`

**Zone:** C (Juhu)  
**Coordinates:** x: -4000 to -2500, y: 0, z: -1500 (2km beach)  
**Real-world:** 6km arc, iconic Mumbai sunset, street food, plane spotting  
**Poly Budget:** LOD0: 25k (instanced) | LOD1: 7.5k | LOD2: 1.2k  
**Dimensions:** 6km arc × 200m wide (low tide)  

**Approach:** **Terrain + instanced props**

**Components:**
- Beach terrain (displaced plane, 6km arc, wet/dry sand blend)
- Shoreline (procedural wave break foam line)
- Props (instanced): Food stalls (bhel puri, pav bhaji), umbrellas, lifeguard towers, plane spotter benches
- Iconic: "JUHU BEACH" sand sculpture (emissive at night)
- Horizon: Arabian Sea water plane (extends to infinity)

**Texture Sets:**
- `juhu_sand.ktx2` — Wet/dry sand blend mask, footprint displacement
- `juhu_emissive.ktx2` — **Stall lanterns (warm), lifeguard tower beacon, sand sculpture outline**

**Collision:** Terrain mesh (static), stall boxes, tower cylinders

---

## Landmark: Sanjay Gandhi National Park — `sgnp.glb`

**Zone:** D (Borivali East)  
**Coordinates:** x: 8000, y: 50, z: 2000 (104 km², partial boundary)  
**Real-world:** 104 km² protected forest, Kanheri Caves, lions, leopards  
**Poly Budget:** LOD0: 100k (terrain + instanced trees) | LOD1: 30k | LOD2: 5k  
**Dimensions:** ~10km × 10km (game boundary subset)  

**Approach:** **Heightmap terrain + instanced vegetation**

**Components:**
- Heightmap terrain (10km × 10km, 2m resolution)
- Forest cover (instanced trees: teak, bamboo, mango, fig — 50k instances)
- Main gate (stone arch, ticket booth)
- Kanheri Caves entrance (rock-cut stairs, 109 caves implied)
- Tulsi/Vihar lake shores (water bodies)
- Viewpoints (Highest Point, Yeoor Hills)

**Texture Sets:**
- `sgnp_terrain.ktx2` — Grass/forest floor blend, dirt paths, rock outcrops
- `sgnp_trees.ktx2` — Atlas for 4 tree species (billboard LOD2)
- `sgnp_emissive.ktx2` — **Gate lanterns, cave entrance path lights, viewpoint railings**

**Collision:** Terrain mesh (static), tree trunk cylinders (instanced), boundary fence line

---

## Landmark: Kanheri Caves — `kanheri_caves.glb`

**Zone:** D (inside SGNP)  
**Coordinates:** x: 8500, y: 80, z: 2500 (basalt hillside)  
**Real-world:** 109 rock-cut Buddhist caves, 1st century BCE–10th century CE  
**Poly Budget:** LOD0: 20k | LOD1: 6k | LOD2: 1k  
**Dimensions:** Hillside 500m wide × 100m high, caves at multiple levels  
**Pivot:** Cave 1 (main chaitya) entrance at grade (x=0, y=0, z=0)  

**Components:**
- Basalt cliff face (procedural displacement, 109 cave mouths)
- Cave 3 (Great Chaitya) — 28m × 12m × 15m, stupa, colonnade
- Cave 11 (Assembly hall) — stone benches, podium
- Stairways (rock-cut, 100+ steps connecting levels)
- Water cisterns (rock-cut tanks)
- Stupas (freestanding, 3-5m)

**Texture Sets:**
- `kanheri_basalt.ktx2` — Dark grey vesicular basalt (#3D3D3D), weathering streaks
- `kanheri_emissive.ktx2` — **Cave interior glow (warm #FF8000 from oil lamps), stupa floodlights, stair path lights**

**Collision:** Cliff mesh (static), cave interior boxes, stair ramps

---

## Landmark: Powai Lake + IIT Campus — `powai_lake_iit.glb`

**Zone:** C (Powai)  
**Coordinates:** x: 3000, y: 20, z: 500 (lake) + campus north  
**Real-world:** 2.1 km² artificial lake, IIT Bombay 550 acres, Hiranandani gardens  
**Poly Budget:** LOD0: 60k (terrain + instanced buildings) | LOD1: 18k | LOD2: 3k  
**Dimensions:** Lake 2km × 1.5km; campus 2.2 km²  

**Components:**
- Lake water body (procedural shore, 2.1 km²)
- IIT Main Building (stone, clock tower, 1958)
- Academic blocks (instanced modernist grid)
- Hostels (18 towers, 10 stories each — instanced)
- Hiranandani township (premium high-rises, instanced)
- Powai Plaza / Galleria mall (glass atrium)
- Jogging track (3km lake perimeter)

**Texture Sets:**
- `powai_lake.ktx2` — Water normal + shore blend
- `powai_iit_baseColor.ktx2` — Stone academic (#B8B0A0), concrete modernist
- `powai_emissive.ktx2` — **Lake perimeter jogging lights, IIT clock tower, hostel window grids, Hiranandani crown lights**

**Collision:** Lake shore mesh, building footprints, track path

---

## Naming Conventions

| Asset Type | Pattern | Example |
|------------|---------|---------|
| Model | `<name>.glb` | `gateway_of_india.glb` |
| Texture (base) | `<name>_<map>.ktx2` | `gateway_of_india_baseColor.ktx2` |
| Emissive | `<name>_<feature>_emissive.ktx2` | `gateway_of_india_arch_emissive.ktx2` |
| Instanced prop | `<name>_prop_<type>.glb` | `marine_drive_building.glb` |

---

## LOD Pipeline (Same as Vehicles)

```bash
# Landmarks need higher texture resolution
# 1. Model in Blender with hierarchy: Landmark_Root > LOD0 > LOD1 > LOD2
# 2. gltf-transform weld --tolerance 0.001
# 3. gltf-transform draco --level 10
# 4. gltf-transform ktx2 --encode basisu --quality 128
# 5. gltf-transform resize --width 2048 --height 2048
# 6. gltf-transform center --rootNode Landmark
# 7. gltf-transform rename --pattern "{name}_lod{level}"
```

---

## Night Lighting Emissive Channels (Landmarks)

| Channel | Usage | Intensity |
|---------|-------|-----------|
| R | Floodlights / Uplights / Beacons | 1.0 (pulse for aviation) |
| G | Window glow / Interior / Signage | 0.6 (steady/flicker) |
| B | Path lights / Bollards / Subtle | 0.3 |
| A | Reserved | — |

---

## Quality Checklist (Per Landmark)

- [ ] GLB loads without errors in Three.js GLTFLoader
- [ ] Pivot at base center, ground level
- [ ] All meshes UV'd (0-1, non-overlapping)
- [ ] Normals correct (no flipped faces)
- [ ] LODs switch at appropriate distances (LOD0: <200m, LOD1: 200-800m, LOD2: >800m)
- [ ] Draco compression (level 10)
- [ ] Textures KTX2/BasisU (2048 base, 1024 ORM/normal/emissive)
- [ ] Emissive maps work in night scene (window glow visible from 1km+)
- [ ] File size < 5 MB (compressed)
- [ ] Static collision mesh per LOD (Rapier Trimesh or ConvexDecomposition)
- [ ] Instanced props (buildings, trees, cables) have correct transform matrices

---

## Delivery Structure

```
models/landmarks/
├── gateway_of_india.glb
├── taj_mahal_palace.glb
├── csmt.glb
├── marine_drive.glb
├── marine_drive_building.glb (instanced template)
├── bandra_worli_sealink.glb
├── bandra_fort.glb
├── haji_ali.glb
├── juhu_beach.glb
├── juhu_beach_food_stall.glb (instanced)
├── sgnp.glb
├── kanheri_caves.glb
├── powai_lake_iit.glb
└── powai_iit_hostel.glb (instanced template)
```

---

## Integration Notes

```javascript
// Landmark registry in map.js or city.js
const LANDMARKS = {
  gateway_of_india: { 
    mesh: 'models/landmarks/gateway_of_india.glb', 
    position: { x: 2100, y: 0, z: -5800 },
    rotation: { y: 0 },
    collider: 'static',
    lodDistances: [200, 800]
  },
  // ... all 11 landmarks
};

// In city.js build step:
for (const [name, def] of Object.entries(LANDMARKS)) {
  const gltf = await loader.loadAsync(def.mesh);
  const landmark = gltf.scene.clone(true);
  landmark.position.set(def.position.x, def.position.y, def.position.z);
  landmark.rotation.y = def.rotation.y;
  landmark.traverse(child => {
    if (child.isMesh) {
      child.castShadow = true;
      child.receiveShadow = true;
    }
  });
  scene.add(landmark);
  
  // Add static collider
  if (def.collider === 'static') {
    const collider = createTrimeshCollider(landmark, def.lodDistances);
    physicsWorld.addCollider(collider);
  }
}
```

---

*End of Specification*