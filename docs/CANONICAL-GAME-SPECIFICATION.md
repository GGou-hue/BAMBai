# BAMBai — Canonical Game Specification (Single Source of Truth)
**Document:** `docs/CANONICAL-GAME-SPECIFICATION.md`  
**Version:** 2.0.0-PROD  
**Status:** Authoritative Specification  

---

## 1. Vision & Core Identity

BAMBai is an open-world action-adventure set across the entire Mumbai metropolitan region, including South Mumbai, Central Line, Western Suburbs, Navi Mumbai, Mankhurd Bridge, Thane, Kalyan, and Dombivli. The game blends high-octane vehicular combat, deep narrative choices, investigative crime journalism, police espionage, aviation, and maritime operations into a single continuous browser runtime.

---

## 2. The Four Protagonists

| Parameter | Aarav Patel | Arjun Rao | Naina Sen | Meera Deshmukh |
|---|---|---|---|---|
| **Role / Archetype** | The Street Racer & Courier | The Suspended Crime Branch Inspector | The Investigative Tech Journalist & Hacker | The Port Smuggler & Docks Syndicate Boss |
| **Origin District** | Bandra West / Dharavi | Dadar / Naigaon Police Colony | Chembur / BKC Cyber Hub | Mazgaon Docks / Sassoon Dock |
| **Personal Vehicle** | Modded Yamaha RX100 ("Bijli") | Black Tata Safari Storme | Custom Electric Ather 450X | High-Power Yamaha Outboard Speedboat |
| **Signature Ability** | **Gully Drift**: Slows time during acute drifts, +50% acceleration out of corners. | **Authority Stance**: Intimidates low-level gangsters; police pursuit heat cools 2x faster. | **Signal Hijack**: Remotely switches traffic lights, hacks CCTV, overrides drone cams. | **Deep Channel**: Sea navigation precision; +30% watercraft speed; contraband immunity. |
| **Primary Motivation** | Clearing family debt owed to the coastal tanker mafia. | Uncovering police department corruption tied to builder mafias. | Exposing the land-grab conspiracy behind the Creek reclamation project. | Retaining sovereign control over Mumbai's historical maritime trade channels. |

---

## 3. World Topology & Regional Zones

The map spans 10 distinct, fully interconnected metropolitan and maritime regions:

1. **South Mumbai (SoBo):** Gateway of India, Colaba Causeway, Marine Drive, Nariman Point corporate high-rises, heritage Victorian architecture.
2. **Central Line:** Dadar flower market, Lower Parel mill compounds turned luxury malls, Kurla railway junction, Ghatkopar food streets.
3. **Western Suburbs:** Bandra Bandstand, Carter Road, Juhu Beach & Aerodrome, Andheri industrial estates, Lokhandwala.
4. **Navi Mumbai:** Palm Beach Road high-speed corridor, Vashi tech parks, Belapur CBD, Kharghar hills.
5. **Mankhurd Bridge & Creek:** Iconic multi-kilometer bridge crossing connecting Mankhurd to Vashi over Thane Creek, tidal flats, mangrove labyrinths.
6. **Thane:** Ghodbunder Road transit artery, Talao Pali lakefront, Yeoor Hills fringes, bustling old city bazaars.
7. **Kalyan & Dombivli:** Heavy industrial freight corridors, congested station approach roads, historic Durgadi Fort riverfront.
8. **Arabian Sea & Coastal Waters:** Deep water shipping lanes, Backbay anchorage, oil tanker waiting areas, fishing koliwadas.
9. **Offshore Mumbai High:** Oil drilling rigs, deep-sea platforms, gas flaring stacks, helicopter helipads 160 km offshore.
10. **Aviation Corridors:** Chhatrapati Shivaji Maharaj International Airport (CSMI BOM Runway 09/27) and Juhu Aerodrome (Runway 08/26).

---

## 4. Canonical 20-Chapter Campaign Structure

```mermaid
graph TD
    subgraph "Act I: Fractured Tides (Ch 1 - 6)"
        C1[Ch 1: Midnight on Marine Drive] --> C2[Ch 2: The Kurla Handover]
        C2 --> C3[Ch 3: Black Gold at Sassoon]
        C3 --> C4[Ch 4: Bandra Drift]
        C4 --> C5[Ch 5: The Chembur Server Farm]
        C5 --> C6[Ch 6: Crossing the Mankhurd Bridge]
    end

    subgraph "Act II: Convergence & Chaos (Ch 7 - 14)"
        C6 --> C7[Ch 7: Palm Beach Midnight Run]
        C7 --> C8[Ch 8: The Yeoor Hill Ambush]
        C8 --> C9[Ch 9: Storm Over Backbay]
        C9 --> C10[Ch 10: Wings Above Juhu]
        C10 --> C11[Ch 11: The Tanker Siege]
        C11 --> C12[Ch 12: Skyfall on Lower Parel]
        C12 --> C13[Ch 13: Kalyan Freight Heist]
        C13 --> C14[Ch 14: The Offshore Gambit]
    end

    subgraph "Act III: The Reckoning (Ch 15 - 19)"
        C14 --> C15[Ch 15: Blackout Over Mumbai]
        C15 --> C16[Ch 16: The Sea Wall Collapse]
        C16 --> C17[Ch 17: Triple Pursuit]
        C17 --> C18[Ch 18: Citadel of Glass]
        C18 --> C19[Ch 19: The Last Shipment]
    end

    subgraph "Epilogue & Multi-Endings (Ch 20)"
        C19 --> C20A[Ending A: The Clean Slate]
        C19 --> C20B[Ending B: Shadow Syndicate]
        C19 --> C20C[Ending C: The Whistleblower]
        C19 --> C20D[Ending D: City of Ghosts]
    end
```

### 4.1 Campaign Summary Breakdown
- **Act I (Chapters 1–6):** Focuses on individual protagonist arcs culminating in Chapter 6 where the four storylines converge at the Mankhurd Bridge during a massive monsoon traffic jam.
- **Act II (Chapters 7–14):** Protagonists operate as an uneasy coalition. Introduces aerial operations out of Juhu and deep-sea maritime missions at Mumbai High.
- **Act III (Chapters 15–19):** High-stakes citywide crisis involving syndicate power grid blackouts, coastal storms, and coordinated multi-vehicle operations.
- **Chapter 20 (Four Distinct Endings):** Player choices in Chapters 18–19 determine final outcome:
  - *Ending A (The Clean Slate):* Police corruption dismantled; Arjun reinstated; Aarav expunged of charges.
  - *Ending B (Shadow Syndicate):* Meera consolidates port control, establishing a regulated underground balance.
  - *Ending C (The Whistleblower):* Naina broadcasts unredacted documents globally; city power elites resign.
  - *Ending D (City of Ghosts):* The coalition splinters; each protagonist disappears into Mumbai's sprawling underbelly.

---

## 5. Mission Architecture (48 Core + 12 Side Missions)

### 5.1 Mission Types
1. **Vehicular Infiltration & Pursuit:** High-speed street, highway, and gully chases.
2. **Maritime Smuggling & Interception:** Speedboat interception, cargo ship boarding, offshore platform rescue.
3. **Aviation Sorties:** Medical emergency organ transport via helicopter, private jet evasion, aerial cargo drops.
4. **Stealth & Tactical Breach:** Server room hacking, dock warehouse raids, surveillance tailing.
5. **Combined Tri-Atmospheric Missions:** Seamless transition across motorcycle $\rightarrow$ helicopter $\rightarrow$ marine vessel within a single continuous objective.

---

## 6. Dialogue System & Regional Accents

Dialogues are structured in modular JSON trees across 10 regions:
- **Languages:** Bambaiya Hindi, Marathi vernacular, Mumbai English, and Gujarati commercial dialect.
- **Dynamic Context:** Dialogues reflect current weather (monsoon vs clear), protagonist reputation, police heat, and active chapter events.

