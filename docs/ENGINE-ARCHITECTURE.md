# BAMBai — Technical Engine Architecture & Subsystems
**Document:** `docs/ENGINE-ARCHITECTURE.md`  
**Version:** 2.0.0-PROD  
**Engine Stack:** Three.js (r186), Rapier 3D WASM, WebGL2, Web Audio API  

---

## 1. High-Level Architecture Overview

BAMBai's client-side runtime is organized into five discrete layers:

```mermaid
graph TD
    UI[HTML5 / CSS3 DOM UI Layer & Phone Router] --> APP[Application Shell - src/main.js]
    APP --> SL[Staged Asset Streamer - src/staged-loader.js]
    APP --> G[Game Orchestrator - vendor/game.js]
    
    subgraph "Core Simulation & Physics"
        G --> PHYS[Rapier 3D WASM Physics World]
        G --> VF[Vehicle Framework - src/vehicle-framework.js]
        VF --> ROTOR[Rotorcraft Dynamics - src/rotorcraft.js]
        VF --> AV[Fixed-Wing Aviation - src/aviation.js]
        VF --> SEA[Maritime Ocean & Gerstner - src/water-simulation.js]
        G --> SP[Safe Spawner - src/vehicle-spawner.js]
        G --> CE[Cheat Engine - src/cheat-engine.js]
    end

    subgraph "Graphics & Environment"
        G --> R[WebGL2 Forward+ Renderer - src/renderer.js]
        G --> MAP[Procedural OSM Map Geometry - vendor/map.js]
        G --> SKY[Procedural Rayleigh/Mie Atmospheric Dome - src/sky.js]
        G --> WTH[Dynamic Monsoon & Wet Surface Shaders - vendor/weather.js]
    end

    subgraph "Narrative & Audio"
        G --> ST[Story Engine & 20-Chapter Scenes - vendor/story.js]
        G --> SS[Save-v2 Multi-Slot State - vendor/story-state.js]
        G --> AUD[Web Audio Spatial Nodes & 5 FM Stations - vendor/audio.js]
        G --> ACT[Gully Cricket & Courier Gigs - vendor/open-world-activities.js]
    end
```

---

## 2. Staged Progressive Streaming Pipeline (`src/staged-loader.js`)

To guarantee cold boots under 15 seconds without stalling the main thread, the engine uses a 4-tier loading strategy:

- **Tier 1 (Core Shell, <5s):** Initializes the WebGL2 context, compiles the Rapier WASM module, creates basic collision primitives, loads the UI DOM tree, and binds audio master buses.
- **Tier 2 (Playable Spawn District, <15s):** Loads high-resolution road splines, intersection collision meshes, and 3 starter civilian vehicles for the player's active spawn district (e.g. Bandra or Colaba). Upon completion, `isPlayable() === true` and the player takes immediate control.
- **Tier 3 (Progressive Background Stream):** Non-blocking idle-callback queue streaming surrounding districts, distant landmarks (BWSL, Mankhurd Bridge, Gateway of India), heavy commercial vehicles, and dynamic aircraft/vessel meshes.
- **Tier 4 (On-Demand Media):** Asynchronously fetches high-definition voice cutscenes, narrative dialogue trees, and secondary radio broadcasts on demand.

---

## 3. Physics Simulation Layer (Rapier 3D WASM)

1. **Collision Filtering:**
   Rapier 3D operates with bitwise collision groups:
   - Terrain/Roads: `0x0001`
   - Character Kinematic Capsule: `0x0002`
   - Ground Vehicles: `0x0004`
   - Aircraft (Helicopters/Planes): `0x0008`
   - Marine Vessels (Boats/Ships): `0x0010`
   - Dynamic Props / Street Furniture: `0x0020`

2. **Kinematic Character Controller:**
   - Height: 1.8m, Radius: 0.35m.
   - Max slope climb: 45 degrees.
   - Dynamic stair stepping with auto-snap to prevent floating artifacts.

3. **Ground Vehicle Suspension Raycasts:**
   - 4-wheel and 2-wheel raycast suspension models.
   - Hooke's Law spring force with velocity-dependent damper:
     $$F_{suspension} = k \cdot (L_{rest} - L_{current}) - c \cdot v_{compression}$$
   - Pacejka-derived lateral tire friction curves for realistic drifting.

---

## 4. Aerial & Maritime Simulation Systems

### 4.1 Rotorcraft Aerodynamics (`src/rotorcraft.js`)
- **Collective Lift:** Upward thrust generated as a function of rotor blade RPM and collective pitch angle.
- **Ground Effect:** Within 1 rotor diameter ($h < 12$m), air cushion compression yields up to 25% additional lift.
- **Vortex Ring State (VRS):** Rapid vertical descent ($v_z < -8$ m/s) with low forward speed causes the rotor to ingest its own turbulent downwash, triggering sudden loss of lift and airframe buffeting.
- **Autorotation:** Unpowered descent airflow keeps the rotor spinning, allowing emergency autorotative landings.

### 4.2 Fixed-Wing Aerodynamics (`src/aviation.js`)
- **Lift & Drag Polars:**
  $$L = \frac{1}{2} \rho v^2 S C_L(\alpha), \quad D = \frac{1}{2} \rho v^2 S (C_{D,0} + k C_L^2)$$
- **Stall Regime ($V_{stall} = 95$ km/h):** At angles of attack exceeding $18^\circ$, airflow separates, causing immediate nose pitch-down.
- **Instrument Landing System (ILS):** Provides 3-degree glideslope and localizer deviation tracking toward Juhu Runway 08 and CSMI Runway 09.

### 4.3 Maritime Ocean Simulation (`src/water-simulation.js`)
- **Gerstner Waves:** Four directional wave trains compute exact surface elevation:
  $$y(x, z, t) = \sum_{i=1}^4 A_i \sin(k_i (\mathbf{d}_i \cdot \mathbf{x}) - \omega_i t)$$
- **4-Point Buoyancy Solver:** Corner probes on boat hulls evaluate localized submergence, driving dynamic pitch, roll, and buoyant water line displacement.
- **Wake Emission:** Particle trails emit behind vessels at speeds exceeding 6 knots.

---

## 5. Memory Management & Draw Call Optimization
- Instanced rendering for streetlights, traffic signals, trees, and road barriers.
- Geometry merging on static district building blocks into hierarchical chunk meshes.
- Automatic texture mipmap generation with KTX2 / WebP compression.
- Audio voice virtualization limiting active Web Audio spatial nodes to 32 concurrent voices.

