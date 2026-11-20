# BAMBai — Master Asset & Resource Audit
**Document:** `docs/ASSET-AUDIT.md`  
**Date:** November 2026  
**Status:** Canonical Asset Inventory  

---

## 1. Asset Overview & Distribution

| Category | File Count | Disk Footprint | Format | Runtime Memory Strategy |
|---|---|---|---|---|
| **3D Models & Rigs** | 95 files | ~240 MB | GLTF / Binary GLB | Staged streaming across Tiers 1–3 |
| **PBR Surface Textures** | 142 files | ~65 MB | WebP / PNG / JPG | Mipmapped, lazy-uploaded to GPU VRAM |
| **2D UI & Art Assets** | 512 entries | ~18 MB | WebP / SVG / PNG | Indexed in `art/index.json` |
| **Audio SFX & Ambient** | 84 files | ~48 MB | MP3 / WAV / OGG | Virtualized Web Audio buffers |
| **Radio Bulletins & Tracks** | 30 files | ~132 MB | MP3 (128 kbps) | Streamed via HTML5 Audio elements |
| **Neural TTS Model** | 1 model + 36 voices | ~92 MB | ONNX Runtime Web | Lazy-loaded on narrative cutscene trigger |

---

## 2. 3D Model Categorization (95 GLBs)

### 2.1 Characters & Pedestrians
- `assets/characters/aarav.glb` (Aarav Patel - Street Racer mesh & rig)
- `assets/characters/arjun.glb` (Arjun Rao - Ex-Cop mesh & rig)
- `assets/characters/naina.glb` (Naina Sen - Tech Journalist mesh & rig)
- `assets/characters/meera.glb` (Meera Deshmukh - Syndicate Boss mesh & rig)
- `assets/characters/ped_civilian_*.glb` (12 civilian pedestrian variations: dabbawalas, street vendors, office workers)
- `assets/characters/police_*.glb` (Mumbai Police constable and sub-inspector uniforms)

### 2.2 Vehicles & Transport
- **Ground Vehicles:**
  - Auto-rickshaw (Bajaj RE green/yellow CNG)
  - Kaali-Peeli taxi (Premier Padmini)
  - Mumbai motorcycle ("Bijli" RX100)
  - BEST double-decker and single-decker electric buses
  - BharatBenz commercial water/fuel tanker
  - Tata Safari Storme SUV
- **Aviation Aircraft:**
  - News broadcast helicopter with searchlight rig
  - Civilian executive twin-engine helicopter
  - Mumbai Police search and pursuit helicopter
  - Cessna-style light propeller plane
  - Executive private business jet
  - Amphibious twin-float seaplane
- **Maritime Vessels:**
  - Traditional wooden Koli fishing trawler
  - Twin-outboard offshore speedboat
  - Mumbai Port Authority harbour tugboat
  - 280-meter commercial container cargo ship
  - Coastal oil tanker

### 2.3 Landmarks & Architecture
- Bandra-Worli Sea Link (BWSL) cable-stayed pylon and span segments
- Mankhurd-Vashi Creek Bridge viaduct with railway track and road lanes
- Gateway of India Victorian basalt arch
- Chhatrapati Shivaji Maharaj Terminus (CSMT) heritage facade
- Mumbai High offshore oil drilling platform and flaring tower

---

## 3. Audio & Voice-Over Inventory

- **Radio Stations:**
  - `audio/radio/mirchi_*.mp3` (Bollywood top hits & cheerful morning banter)
  - `audio/radio/redfm_*.mp3` (High-energy Hindi rap & satirical RJ sketches)
  - `audio/radio/radiocity_*.mp3` (Classic retro golden era Hindi cinema tracks)
  - `audio/radio/rainbow_*.mp3` (Public service announcements, traffic, civic news)
  - `audio/radio/pirate_*.mp3` (Underground pirate radio bulletins & syndicate leaks)
- **Vehicle Audio SFX:**
  - Procedural RPM pitch synthesizer for 2-stroke motorcycle and V6 engines
  - Helicopter rotor blade aerodynamic downwash and blade chop
  - Marine engine underwater propeller hum and wake wash
  - Airplane turbine spool-up and jet exhaust roar

---

## 4. Asset Optimization Guidelines
1. Maximum triangle budget per civilian vehicle: $\le 15,000$ triangles.
2. Maximum triangle budget per character LOD0: $\le 22,000$ triangles.
3. Texture atlas size: $1024 \times 1024$ or $2048 \times 2048$ with BC7 / ASTC / Basis Universal compression.
4. Audio compression: Vorbis/Opus at 96–128 kbps for music, mono 48 kHz for directional SFX.

