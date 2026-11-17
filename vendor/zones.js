// Zone blueprints B–E — content, audio, vehicles, missions, interiors per zone.
// This is the design data the map/asset pipeline builds from. Not art, not maps —
// the specification of what each zone contains and which story beats live there.
export const ZONE_BLUEPRINTS = {
  B: {
    id: 'B', name: 'Central Line', status: 'planned',
    bounds: { minX: -2400, maxX: 3600, minZ: -900, maxZ: 4200 },
    route: ['Dadar Chowpatty', 'Dadar Market', 'Matunga', 'Sion', 'Kurla', 'Kalyan border'],
    landmarks: [
      { id: 'dadar-chowpatty', name: 'Dadar Chowpatty', kind: 'beachfront', note: 'Ganesh immersion crowd, chai stalls, evening rush' },
      { id: 'dadar-market', name: 'Dadar Market (Dads Mahall)', kind: 'market', note: 'wholesale vegetable/flower/spice market; harbours, bribe culture' },
      { id: 'matunga-timber', name: 'Matunga timber market', kind: 'industrial', note: 'sawmills, labor tents, chainsaws at night' },
      { id: 'sion-flyover', name: 'Sion flyover', kind: 'infrastructure', note: 'congestion hotspot; monsoon waterlogging for monsoon weather gate' },
      { id: 'kurla-yard', name: 'Kurla rail yard', kind: 'rail', note: 'coal/brake yard; container siding; after-dark illegal movement' },
    ],
    interiors: [
      { id: 'dadar-station', name: 'Dadar station (east–west interchange)', function: 'checkpoint/hub' },
      { id: 'matunga-shed', name: 'Matunga market shed', function: 'side-mission set, night scene' },
      { id: 'kurla-yard-office', name: 'Kurla MLC yard office', function: 'Ch7 meeting, manifest review' },
    ],
    vehicles: ['bus', 'tanker', 'towtruck', 'autorickshaw'],
    events: ['dadar-immersion', 'matunga-morning-market'],
    audio: { station: 'central-line-radio', voice: 'voice-station-central', bulletins: ['ch5','ch7','ch13','ch14'] },
    missions: {
      core: [`is-baar-night`, `three-strangers`, `platform-six`, `rail-yard`, `dock-ledger`, `the-burn`, `one-copy`, `bts-organ-airlift`, `bts-skycam-surveillance`, `bts-backbay-night-dive`],
      side: [],
      note: 'Ch5 Match Fix — Dadar Chowpatty setting; Ch6 Harbour War — truck-yard now at Kurla; Ch7 Platform Six — Kurla rail yard; Ch12–14 Thane/MIDC arc re-points to Central Line once Zone E is merged.',
    },
    priorities: ['dadar-chowpatty-exterior', 'dadar-market-exterior', 'kurla-yard', 'matunga-shed'],
  },
  C: {
    id: 'C', name: 'Western', status: 'planned',
    bounds: { minX: -5200, maxX: -2000, minZ: -1200, maxZ: 2600 },
    route: ['Bandra Bandstand', 'Bandra Linking Road', 'Worli Sea Face', 'Sea Link approach', 'Phoenix Mall'],
    landmarks: [
      { id: 'bandra-bandstand', name: 'Bandra Bandstand', kind: 'coastal', note: 'shoreline promenade; the "good side" expanse' },
      { id: 'bandra-taxi', name: 'Bandra Taxi Stand', kind: 'transit', note: 'yellow-black autos; hustler traffic' },
      { id: 'worli-seaface', name: 'Worli Sea Face', kind: 'coastal', note: 'Sea Link approach; sunset shot landmark' },
      { id: 'sea-link', name: 'Bandra–Worli Sea Link approach', kind: 'infrastructure', note: 'finale-eligible chase location' },
      { id: 'phoenix-mall', name: 'Phoenix Mall (Lower Parel)', kind: 'retail', note: 'air-conditioned refuge; bribe/money laundering cover' },
    ],
    interiors: [
      { id: 'bandra-police-station', name: 'Bandra police station', function: 'Ch16 Internal Affairs set' },
      { id: 'mall-concourse', name: 'Phoenix Mall concourse', function: 'heist/confrontation set' },
      { id: 'sea-link-shed', name: 'Sea Link maintenance shed', function: 'Ch18 container/lift scene' },
    ],
    vehicles: ['taxi', 'sports', 'scooter'],
    events: ['bandra-feast-of-st-anthony', 'worli-seaface-weekend'],
    audio: { station: 'west-coast-radio', voice: 'voice-station-west', bulletins: ['ch6','ch8','ch16'] },
    missions: {
      core: [`western-ledger`, `mill-town`, `freeze`],
      side: [],
      note: 'Ch8 Western Ledger → Bandra corporate route; Ch6 Peg Truck → Bandra godown; Ch16 Internal Affairs → Bandra police station; Ch20 finale set-piece at the Sea Link.',
    },
    priorities: ['worli-seaface', 'bandra-bandstand', 'sea-link-approach', 'phoenix-mall'],
  },
  D: {
    id: 'D', name: 'Harbour', status: 'planned',
    bounds: { minX: 2400, maxX: 5600, minZ: -3200, maxZ: 1600 },
    route: ['Sewri jetty', 'Wadala East', 'Chembur refinery', 'Deonar', ' Chembur village'],
    landmarks: [
      { id: 'sewri-jetty', name: 'Sewri jetty', kind: 'port', note: 'shallow-water jetty; the unload/transfer point' },
      { id: 'chembur-refinery', name: 'Chembur refinery', kind: 'industrial', note: 'bharat petroleum-style refinery; workers\' canteen' },
      { id: 'deonar-dump', name: 'Deonar dumping yard', kind: 'industrial', note: 'toxic-soil exchange; social-commentary set' },
      { id: 'wadala-market', name: 'Wadala wholesale market', kind: 'market', note: 'agri-wholesale; cash economy' },
      { id: 'sewri-foreshore', name: 'Sewri foreshore road', kind: 'coastal', note: 'sunrise shots; fishing community' },
    ],
    interiors: [
      { id: 'sewri-outpost', name: 'Sewri police outpost', function: 'Ch1 stakeout, Ch18 chase end' },
      { id: 'refinery-canteen', name: 'Refinery canteen', function: 'Ch9 The Burning Press break scene' },
      { id: 'wadala-godown', name: 'Wadala godown', function: 'Ch6 Peg Truck handoff, Ch18 drop' },
    ],
    vehicles: ['tanker', 'garbage', 'towtruck'],
    events: ['chembur-holi', 'deonar-night-raid'],
    audio: { station: 'harbour-radio', voice: 'voice-station-harbour', bulletins: ['ch4','ch6','ch10'] },
    missions: {
      core: [`harbour-freight`, `bai-firoz`, `peg-truck`, `night-net`, `bts-creek-customs-intercept`, `bts-barge-salvage`],
      side: [],
      note: 'Ch1 Body at Backbay stays Zone A; Ch4 The Harbour Doesn\'t Sleep → Sewri; Ch6 Peg Truck → Wadala godown; Ch10 The Other Side → Chembur; Ch17 The Family Man → Sewri mansion; Ch18 Dead Drop → Wadala.',
    },
    priorities: ['sewri-jetty', 'chembur-refinery', 'deonar-dump', 'wadala-godown'],
  },
  E: {
    id: 'E', name: 'Thane–Belapur', status: 'planned',
    bounds: { minX: 2800, maxX: 8400, minZ: 2400, maxZ: 8200 },
    route: ['Thane station', 'Ghodbunder Road', 'MIDC Kalyan', 'Belapur CBD', 'SEZ'],
    landmarks: [
      { id: 'thane-station', name: 'Thane station', kind: 'transit', note: 'the "edge of the city" — Thane Creek mangroves' },
      { id: 'ghodbunder-road', name: 'Ghodbunder Road', kind: 'infrastructure', note: 'highway spine; congestion + truck routes' },
      { id: 'midc-kalyan', name: 'MIDC Kalyan', kind: 'industrial', note: 'manufacturing estate; the NB-33 source terminal' },
      { id: 'belapur-cbd', name: 'Belapur CBD', kind: 'business', note: 'Navi Mumbai CBD; slick lobby, laundry trucks' },
      { id: 'belapur-sez', name: 'SEZ', kind: 'business', note: 'logistics campus; final containers' },
    ],
    interiors: [
      { id: 'thane-civil-hospital', name: 'Thane civil hospital', function: 'Ch11 Stay Order aftermath' },
      { id: 'midc-office', name: 'MIDC factory office', function: 'Ch14 MIDC Night Shift confrontation' },
      { id: 'belapur-sez-lobby', name: 'SEZ lobby', function: 'Ch19 Belapur Papers final meeting' },
    ],
    vehicles: ['schoolbus', 'towtruck', 'tanker', 'minitruck'],
    events: ['thane-station-festival', 'belapur-monsoon-flood'],
    audio: { station: 'thane-radio', voice: 'voice-station-thane', bulletins: ['ch11','ch12','ch13','ch14','ch15','ch16'] },
    missions: {
      core: [`the-other-side`, `no-case-number`, `wagle-contract`, `mumbra-passage`, `the-sample`, `platform-beyond`, `the-last-train`, `midc-night-shift`, `accident-report`, `the-witness-room`, `vashi-grid`, `belapur-papers`, `the-empty-room`, `three-calls`, `panvel-manifest`, `three-routes`, `the-container`, `bts-wings-above-juhu`, `bts-mumbai-high-siege`, `bts-seaplane-smuggle-run`, `bts-three-routes`, `bts-citadel-rooftop-drop`],
      side: [],
      note: 'Ch11 Stay Order → Thane civil hospital; Ch12 The Invisible Border → Ghodbunder; Ch14 MIDC Night Shift → MIDC Kalyan; Ch15 Harbour Beyond → Ghodbunder approach; Ch17 Family Man → Belapur mansion; Ch18–19 Dead Drop / Belapur Papers → SEZ.',
    },
    priorities: ['thane-station', 'midc-kalyan', 'belapur-cbd', 'belapur-sez'],
  },
};

export const ZONE_SUMMARY = Object.entries(ZONE_BLUEPRINTS).map(([id, z]) => ({
  id, name: z.name, status: z.status, routeStops: z.route.length,
  core: z.missions.core.length, side: z.missions.side.length, interiors: z.interiors.length,
}));
