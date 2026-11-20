// BAMBai — 4-Protagonist Character Selection Module
// Provides a cinematic, data-driven protagonist selection interface for:
// - Inspector Aarav Deshmukh (Crime Branch Detective)
// - Arjun Pawar (Food Delivery Rider & Underground Courier)
// - SI Naina Jagtap (Investigative Journalist & Digital Forensics)
// - Meera "Meenu" Naik (Harbour Logistics & Koli Community Voice)

export const PROTAGONISTS = [
  {
    id: 'aarav',
    name: 'Inspector Aarav Deshmukh',
    subtitle: 'Senior Police Inspector · Crime Branch',
    badge: 'Organised Crime & Special Investigations Unit',
    portrait: '/art/ui/UI-POR-12.webp',
    model: 'police',
    spawnPlace: 'policeOutpost',
    spawnName: "P D'Mello Road Outpost",
    vehicle: 'Police Bolero',
    themeColor: '#2b4c7e',
    accentColor: '#c8963e',
    gradient: 'linear-gradient(135deg, rgba(43,76,126,0.95) 0%, rgba(15,23,42,0.98) 100%)',
    stats: {
      integrity: 85,
      investigation: 92,
      authority: 88,
      streetStealth: 42
    },
    statLabels: {
      integrity: 'Integrity',
      investigation: 'Investigation',
      authority: 'Authority',
      streetStealth: 'Street Stealth'
    },
    mechanics: [
      'Crime scene examination & forensic evidence handling',
      'Interviews, witness interrogation & warrant execution',
      'Police case database access & official dispatch',
      'Tactical raids with Crime Branch backup'
    ],
    quote: {
      hi: 'Mujhe kahaani nahi chahiye. Mujhe woh hissa chahiye jo tum chhupa rahe ho.',
      en: 'I don\'t need the story. I need the part you\'re hiding.'
    },
    backstory: 'Lower-middle-class Maharashtrian household. An early witness-protection leak got his informant Sameer Koli killed; Aarav signed a softened report — his first compromise. Now leading Crime Branch Unit 9, he discovers the corruption points directly into the department\'s highest offices.',
    openingMission: 'Call Time · Fort Crime Scene'
  },
  {
    id: 'arjun',
    name: 'Arjun Pawar',
    subtitle: 'Delivery Partner · Street Courier',
    badge: 'Underground Courier & Alley Navigator',
    portrait: '/art/ui/UI-POR-01.webp',
    model: 'arjun',
    spawnPlace: 'spawn',
    spawnName: 'Kolvada PG / Central Line',
    vehicle: 'FoodDash Scooter',
    themeColor: '#e65100',
    accentColor: '#fca311',
    gradient: 'linear-gradient(135deg, rgba(230,81,0,0.95) 0%, rgba(30,15,5,0.98) 100%)',
    stats: {
      ridingSkill: 96,
      streetSmarts: 90,
      agility: 88,
      legalAccess: 28
    },
    statLabels: {
      ridingSkill: 'Riding Skill',
      streetSmarts: 'Street Smarts',
      agility: 'Agility',
      legalAccess: 'Legal Access'
    },
    mechanics: [
      'High-speed motorcycle navigation & alleyway shortcuts',
      'Street relationships: local garages, fixers & chai stalls',
      'Package delivery under intense timer & traffic pressure',
      'Service corridor stealth & improvised escape routes'
    ],
    quote: {
      hi: 'Police ko route chahiye. Mujhe bas yeh pata hai ki kaunsa raasta band hone se pehle nikalna hai.',
      en: 'The police need a route. I just know which road to take before it gets blocked.'
    },
    backstory: 'Moved to Bambai after his father Veer Pawar\'s medical debt ruined the family. Veer was a small-town reporter whose expose on illegal creek reclamation vanished. Arjun knows every lane in the city; one night he delivered a sealed envelope to a contractor who was dead by dawn.',
    openingMission: 'Last Delivery · PG Arrival'
  },
  {
    id: 'naina',
    name: 'SI Naina Jagtap',
    subtitle: 'Sub-Inspector & Investigative Journalist',
    badge: 'Digital Forensics & Evidence Custody',
    portrait: '/art/ui/UI-POR-02.webp',
    model: 'kavya',
    spawnPlace: 'xeroxShop',
    spawnName: 'Meridian Times Press Room',
    vehicle: 'City Commuter / Foot',
    themeColor: '#00838f',
    accentColor: '#02c39a',
    gradient: 'linear-gradient(135deg, rgba(0,131,143,0.95) 0%, rgba(5,25,30,0.98) 100%)',
    stats: {
      forensics: 95,
      sourceTrust: 88,
      surveillance: 86,
      streetDriving: 52
    },
    statLabels: {
      forensics: 'Forensics',
      sourceTrust: 'Source Trust',
      surveillance: 'Surveillance',
      streetDriving: 'Street Driving'
    },
    mechanics: [
      'Investigative photography & surveillance tracking',
      'Digital forensics: CCTV timestamps, access logs & phone metadata',
      'Document leak verification & chain-of-custody audit',
      'Source protection & press room publication dilemmas'
    ],
    quote: {
      hi: 'System ko hack karna aasaan hai. System ko yeh samjhana mushkil hai ki usne galat kiya.',
      en: 'Hacking the system is easy. Convincing it that it was wrong is harder.'
    },
    backstory: 'First in her family to join the force. During a cyber-fraud case she discovered a seized device accessed from an internal terminal before logging; her complaint was buried as an administrative error. Now working the press angle to bring unvarnished truth to light.',
    openingMission: 'Evidence Room · Press Leak'
  },
  {
    id: 'meera',
    name: 'Meera “Meenu” Naik',
    subtitle: 'Harbour Logistics · Koli Community Voice',
    badge: 'Waterfront Operations & Maritime Transit',
    portrait: '/art/ui/UI-POR-06.webp',
    model: 'saree',
    spawnPlace: 'tankerDepot',
    spawnName: 'Retibandar Tanker Depot / Harbour',
    vehicle: 'Harbour Trawler / Boat',
    themeColor: '#00695c',
    accentColor: '#e07a5f',
    gradient: 'linear-gradient(135deg, rgba(0,105,92,0.95) 0%, rgba(10,25,20,0.98) 100%)',
    stats: {
      maritimeNav: 96,
      harbourTrust: 92,
      streetToughness: 86,
      policeClout: 32
    },
    statLabels: {
      maritimeNav: 'Maritime Navigation',
      harbourTrust: 'Harbour Trust',
      streetToughness: 'Toughness',
      policeClout: 'Police Clout'
    },
    mechanics: [
      'Harbour boat piloting & coastal waterway pursuits',
      'Cargo manifest verification & illegal slurry inspection',
      'Koli fishing community trust & hidden shoreline access',
      'Tide-dependent navigation & waterfront negotiation'
    ],
    quote: {
      hi: 'Samundar sab kuch rakhta hai. Bas har cheez wapas nahi karta.',
      en: 'The sea keeps everything. It just doesn\'t return everything.'
    },
    backstory: 'Generations of Koli fishing ancestry. Former BEST ticket inspector who coordinates coastal cargo. Spotted toxic chemical dumping killing Retibandar creek fish during late-night tanker movements. Fiercely loyal to her shoreline community.',
    openingMission: 'Low Tide · Retibandar Sluice Gate'
  }
];

export const PROTAGONIST_BY_ID = Object.fromEntries(PROTAGONISTS.map(p => [p.id, p]));

let stylesInjected = false;
function ensureStyles() {
  if (stylesInjected) return;
  stylesInjected = true;
  const style = document.createElement('style');
  style.id = 'bambai-charselect-styles';
  style.textContent = `
    .nu-charselect-modal {
      position: fixed;
      inset: 0;
      z-index: 3000;
      pointer-events: auto;
      display: flex;
      flex-direction: column;
      background: radial-gradient(ellipse at 50% 20%, rgba(20, 16, 28, 0.94) 0%, rgba(6, 4, 10, 0.98) 100%);
      color: #f3e9d2;
      font-family: var(--f-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif);
      padding: clamp(16px, 3vw, 36px);
      box-sizing: border-box;
      backdrop-filter: blur(14px);
      -webkit-backdrop-filter: blur(14px);
      overflow-y: auto;
      animation: nu-cs-fadein 0.35s ease-out;
    }
    @keyframes nu-cs-fadein {
      from { opacity: 0; transform: scale(0.985); }
      to { opacity: 1; transform: scale(1); }
    }
    .nu-cs-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-bottom: clamp(14px, 2.5vw, 24px);
      border-bottom: 1px solid rgba(255, 255, 255, 0.12);
      padding-bottom: 14px;
    }
    .nu-cs-title-wrap h2 {
      margin: 0;
      font-size: clamp(20px, 2.6vw, 32px);
      font-weight: 800;
      letter-spacing: 0.04em;
      color: #fff;
      text-transform: uppercase;
    }
    .nu-cs-title-wrap p {
      margin: 4px 0 0 0;
      font-size: clamp(12px, 1.2vw, 15px);
      color: #ffd166;
      opacity: 0.88;
    }
    .nu-cs-close-btn {
      background: rgba(255, 255, 255, 0.08);
      border: 1px solid rgba(255, 255, 255, 0.2);
      color: #f3e9d2;
      border-radius: 6px;
      padding: 8px 16px;
      font-size: 13px;
      font-weight: 600;
      cursor: pointer;
      transition: all 0.2s ease;
    }
    .nu-cs-close-btn:hover {
      background: rgba(255, 255, 255, 0.18);
      color: #fff;
      border-color: #ffd166;
    }
    .nu-cs-body {
      display: grid;
      grid-template-columns: minmax(280px, 420px) 1fr;
      gap: clamp(16px, 2.5vw, 32px);
      flex: 1;
      min-height: 0;
    }
    @media (max-width: 900px) {
      .nu-cs-body {
        grid-template-columns: 1fr;
      }
    }
    .nu-cs-cards {
      display: flex;
      flex-direction: column;
      gap: 10px;
      overflow-y: auto;
      max-height: 70vh;
      padding-right: 6px;
    }
    .nu-cs-card {
      display: flex;
      align-items: center;
      gap: 14px;
      padding: 12px 14px;
      border-radius: 10px;
      background: rgba(255, 255, 255, 0.04);
      border: 1px solid rgba(255, 255, 255, 0.1);
      cursor: pointer;
      transition: all 0.22s ease;
      position: relative;
      overflow: hidden;
    }
    .nu-cs-card:hover {
      background: rgba(255, 255, 255, 0.09);
      border-color: rgba(255, 255, 255, 0.3);
      transform: translateX(4px);
    }
    .nu-cs-card.active {
      border-color: var(--accent, #ffd166);
      background: var(--bg-gradient, rgba(255, 255, 255, 0.12));
      box-shadow: 0 4px 20px rgba(0, 0, 0, 0.45), inset 0 0 0 1px var(--accent, #ffd166);
    }
    .nu-cs-card-thumb {
      width: 58px;
      height: 58px;
      border-radius: 8px;
      object-fit: cover;
      border: 1px solid rgba(255, 255, 255, 0.25);
      background: #111;
      flex-shrink: 0;
    }
    .nu-cs-card-info {
      flex: 1;
      min-width: 0;
    }
    .nu-cs-card-name {
      font-size: 15px;
      font-weight: 700;
      color: #fff;
      margin-bottom: 2px;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }
    .nu-cs-card-sub {
      font-size: 11px;
      color: rgba(255, 255, 255, 0.68);
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }
    .nu-cs-card-badge {
      display: inline-block;
      margin-top: 4px;
      font-size: 9px;
      text-transform: uppercase;
      letter-spacing: 0.06em;
      padding: 2px 6px;
      border-radius: 4px;
      background: rgba(0, 0, 0, 0.4);
      color: var(--accent, #ffd166);
      border: 1px solid rgba(255, 255, 255, 0.15);
    }
    .nu-cs-detail {
      background: rgba(10, 8, 16, 0.85);
      border: 1px solid rgba(255, 255, 255, 0.14);
      border-radius: 12px;
      padding: clamp(16px, 2.5vw, 28px);
      display: flex;
      flex-direction: column;
      gap: 18px;
      box-shadow: 0 8px 32px rgba(0, 0, 0, 0.5);
      overflow-y: auto;
      max-height: 70vh;
    }
    .nu-cs-detail-hero {
      display: flex;
      gap: 20px;
      align-items: center;
      border-bottom: 1px solid rgba(255, 255, 255, 0.1);
      padding-bottom: 16px;
    }
    .nu-cs-detail-por {
      width: 96px;
      height: 96px;
      border-radius: 12px;
      object-fit: cover;
      border: 2px solid var(--accent, #ffd166);
      box-shadow: 0 4px 16px rgba(0, 0, 0, 0.6);
      flex-shrink: 0;
    }
    .nu-cs-detail-hgroup h3 {
      margin: 0;
      font-size: clamp(20px, 2vw, 26px);
      font-weight: 800;
      color: #fff;
    }
    .nu-cs-detail-hgroup .sub {
      margin: 4px 0 0 0;
      font-size: 13px;
      color: var(--accent, #ffd166);
      font-weight: 600;
    }
    .nu-cs-detail-hgroup .spawn-tag {
      margin-top: 8px;
      font-size: 11px;
      color: rgba(255, 255, 255, 0.7);
      display: flex;
      gap: 12px;
    }
    .nu-cs-quote {
      font-style: italic;
      background: rgba(255, 255, 255, 0.04);
      border-left: 3px solid var(--accent, #ffd166);
      padding: 10px 14px;
      border-radius: 0 6px 6px 0;
    }
    .nu-cs-quote .hi {
      font-size: 14px;
      color: #fff;
      margin-bottom: 4px;
    }
    .nu-cs-quote .en {
      font-size: 12px;
      color: rgba(255, 255, 255, 0.72);
    }
    .nu-cs-backstory {
      font-size: 13px;
      line-height: 1.6;
      color: rgba(255, 255, 255, 0.85);
    }
    .nu-cs-stats-grid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(140px, 1fr));
      gap: 12px;
    }
    .nu-cs-stat-item {
      background: rgba(0, 0, 0, 0.35);
      border: 1px solid rgba(255, 255, 255, 0.08);
      border-radius: 6px;
      padding: 8px 12px;
    }
    .nu-cs-stat-label {
      font-size: 11px;
      color: rgba(255, 255, 255, 0.65);
      display: flex;
      justify-content: space-between;
      margin-bottom: 5px;
    }
    .nu-cs-stat-bar {
      height: 6px;
      background: rgba(255, 255, 255, 0.12);
      border-radius: 3px;
      overflow: hidden;
    }
    .nu-cs-stat-bar-fill {
      height: 100%;
      background: var(--accent, #ffd166);
      border-radius: 3px;
      transition: width 0.4s ease-out;
    }
    .nu-cs-mechanics h4 {
      margin: 0 0 8px 0;
      font-size: 12px;
      text-transform: uppercase;
      letter-spacing: 0.08em;
      color: var(--accent, #ffd166);
    }
    .nu-cs-mechanics ul {
      margin: 0;
      padding-left: 18px;
      font-size: 12px;
      line-height: 1.55;
      color: rgba(255, 255, 255, 0.8);
    }
    .nu-cs-slot-status {
      display: flex;
      align-items: center;
      gap: 8px;
      font-size: 12px;
      padding: 8px 12px;
      border-radius: 6px;
      background: rgba(255, 255, 255, 0.05);
      border: 1px dashed rgba(255, 255, 255, 0.2);
    }
    .nu-cs-slot-status.in-progress {
      border-color: #2ec4b6;
      color: #2ec4b6;
    }
    .nu-cs-actions {
      display: flex;
      gap: 12px;
      margin-top: auto;
      padding-top: 14px;
      border-top: 1px solid rgba(255, 255, 255, 0.1);
    }
    .nu-cs-btn-primary {
      flex: 1;
      background: var(--accent, #ffd166);
      color: #0c0a12;
      border: none;
      border-radius: 8px;
      padding: 12px 20px;
      font-size: 14px;
      font-weight: 800;
      letter-spacing: 0.04em;
      text-transform: uppercase;
      cursor: pointer;
      box-shadow: 0 4px 16px rgba(0, 0, 0, 0.35);
      transition: all 0.2s ease;
    }
    .nu-cs-btn-primary:hover {
      filter: brightness(1.12);
      transform: translateY(-2px);
      box-shadow: 0 6px 20px rgba(0, 0, 0, 0.5);
    }
    .nu-cs-btn-secondary {
      background: rgba(255, 255, 255, 0.1);
      color: #fff;
      border: 1px solid rgba(255, 255, 255, 0.2);
      border-radius: 8px;
      padding: 12px 18px;
      font-size: 13px;
      font-weight: 600;
      cursor: pointer;
      transition: all 0.2s ease;
    }
    .nu-cs-btn-secondary:hover {
      background: rgba(255, 255, 255, 0.2);
    }
  `;
  document.head.appendChild(style);
}

export function showCharacterSelect(options = {}) {
  ensureStyles();
  const {
    onSelect = () => {},
    onCancel = () => {},
    activeCharacter = 'arjun',
    storyState = window.__storyState
  } = options;

  let selectedId = activeCharacter;
  if (!PROTAGONISTS.some(p => p.id === selectedId)) selectedId = 'arjun';

  const modal = document.createElement('div');
  modal.className = 'nu-charselect-modal';
  modal.setAttribute('role', 'dialog');
  modal.setAttribute('aria-modal', 'true');
  modal.setAttribute('aria-label', 'Select BAMBai Protagonist');

  const close = () => {
    modal.style.opacity = '0';
    modal.style.transition = 'opacity 0.2s ease';
    setTimeout(() => modal.remove(), 220);
    onCancel();
  };

  const getSlotInfo = (charId) => {
    const slots = storyState?.root?.slots;
    if (slots && slots[charId]) {
      const s = slots[charId];
      if (s.missionsCompleted && s.missionsCompleted.length > 0) {
        return {
          hasProgress: true,
          label: `Saved Progress: Chapter ${s.chapter || 1} · ${s.missionsCompleted.length} Missions Completed`,
          nextMission: s.currentMission || PROTAGONIST_BY_ID[charId].openingMission
        };
      }
    }
    return {
      hasProgress: false,
      label: charId === activeCharacter && activeCharacter !== 'arjun'
        ? 'Last Played · Ready to continue'
        : 'New Campaign Slot · Ready to start',
      nextMission: PROTAGONIST_BY_ID[charId].openingMission
    };
  };

  const render = () => {
    const p = PROTAGONIST_BY_ID[selectedId];
    const slotInfo = getSlotInfo(selectedId);

    modal.style.setProperty('--accent', p.accentColor);
    modal.style.setProperty('--bg-gradient', p.gradient);

    modal.innerHTML = `
      <div class="nu-cs-header">
        <div class="nu-cs-title-wrap">
          <h2>Select Protagonist</h2>
          <p>Four perspectives across one overarching conspiracy in the heart of Mumbai.</p>
        </div>
        <button type="button" class="nu-cs-close-btn" data-action="close">✕ Back to Title</button>
      </div>
      <div class="nu-cs-body">
        <div class="nu-cs-cards">
          ${PROTAGONISTS.map(char => {
            const isActive = char.id === selectedId;
            const info = getSlotInfo(char.id);
            return `
              <div class="nu-cs-card ${isActive ? 'active' : ''}" data-char="${char.id}" style="--accent:${char.accentColor}; --bg-gradient:${char.gradient};">
                <img class="nu-cs-card-thumb" src="${char.portrait}" alt="${char.name}" onerror="this.src='/art/ui/UI-POR-01.webp'">
                <div class="nu-cs-card-info">
                  <div class="nu-cs-card-name">${char.name}</div>
                  <div class="nu-cs-card-sub">${char.subtitle}</div>
                  <div class="nu-cs-card-badge">${info.hasProgress ? 'In Progress' : 'New Game'}</div>
                </div>
              </div>
            `;
          }).join('')}
        </div>
        <div class="nu-cs-detail">
          <div class="nu-cs-detail-hero">
            <img class="nu-cs-detail-por" src="${p.portrait}" alt="${p.name}" onerror="this.src='/art/ui/UI-POR-01.webp'">
            <div class="nu-cs-detail-hgroup">
              <h3>${p.name}</h3>
              <div class="sub">${p.badge}</div>
              <div class="spawn-tag">
                <span>📍 <b>Spawn:</b> ${p.spawnName}</span>
                <span>🚗 <b>Ride:</b> ${p.vehicle}</span>
              </div>
            </div>
          </div>

          <div class="nu-cs-quote">
            <div class="hi">“${p.quote.hi}”</div>
            <div class="en">“${p.quote.en}”</div>
          </div>

          <div class="nu-cs-backstory">
            ${p.backstory}
          </div>

          <div class="nu-cs-stats-grid">
            ${Object.entries(p.stats).map(([key, val]) => `
              <div class="nu-cs-stat-item">
                <div class="nu-cs-stat-label">
                  <span>${p.statLabels[key] || key}</span>
                  <b>${val}%</b>
                </div>
                <div class="nu-cs-stat-bar">
                  <div class="nu-cs-stat-bar-fill" style="width:${val}%"></div>
                </div>
              </div>
            `).join('')}
          </div>

          <div class="nu-cs-mechanics">
            <h4>Signature Mechanics</h4>
            <ul>
              ${p.mechanics.map(m => `<li>${m}</li>`).join('')}
            </ul>
          </div>

          <div class="nu-cs-slot-status ${slotInfo.hasProgress ? 'in-progress' : ''}">
            <span>💾 <b>Campaign Slot:</b> ${slotInfo.label}</span>
          </div>

          <div class="nu-cs-actions">
            <button type="button" class="nu-cs-btn-primary" data-action="confirm">
              ${slotInfo.hasProgress ? `Resume Campaign as ${p.name.split(' ')[0]}` : `Start Campaign as ${p.name.split(' ')[0]}`}
            </button>
            ${slotInfo.hasProgress ? `
              <button type="button" class="nu-cs-btn-secondary" data-action="restart-slot">
                Restart Slot
              </button>
            ` : ''}
          </div>
        </div>
      </div>
    `;

    // Bind event listeners
    modal.querySelector('[data-action="close"]')?.addEventListener('click', close);

    modal.querySelectorAll('.nu-cs-card').forEach(card => {
      card.addEventListener('click', () => {
        const id = card.getAttribute('data-char');
        if (id && id !== selectedId) {
          selectedId = id;
          render();
        }
      });
    });

    modal.querySelector('[data-action="confirm"]')?.addEventListener('click', () => {
      modal.remove();
      onSelect(selectedId, { restart: false });
    });

    modal.querySelector('[data-action="restart-slot"]')?.addEventListener('click', () => {
      if (confirm(`Are you sure you want to restart ${p.name}'s campaign? Other protagonist slots will remain untouched.`)) {
        modal.remove();
        onSelect(selectedId, { restart: true });
      }
    });
  };

  // Keyboard navigation
  const onKey = (e) => {
    if (e.key === 'Escape') {
      removeEventListener('keydown', onKey);
      close();
    } else if (e.key === 'ArrowDown' || e.key === 'ArrowRight') {
      const idx = PROTAGONISTS.findIndex(p => p.id === selectedId);
      selectedId = PROTAGONISTS[(idx + 1) % PROTAGONISTS.length].id;
      render();
    } else if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') {
      const idx = PROTAGONISTS.findIndex(p => p.id === selectedId);
      selectedId = PROTAGONISTS[(idx - 1 + PROTAGONISTS.length) % PROTAGONISTS.length].id;
      render();
    } else if (e.key === 'Enter') {
      removeEventListener('keydown', onKey);
      modal.remove();
      onSelect(selectedId, { restart: false });
    }
  };
  addEventListener('keydown', onKey);

  render();
  // body, not #ui: the boot/loading overlay (#boot, z-index 10) sits after #ui
  // in the DOM and would otherwise intercept clicks meant for the modal.
  document.body.appendChild(modal);

  return modal;
}

