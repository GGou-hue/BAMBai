// Patch 4: sea drowning loop (game.js) + boat minimap blip (hud.js) — both copies each
const fs = require('fs');

function patch(file, edits) {
  let s = fs.readFileSync(file, 'utf8');
  for (const { old: o, neu } of edits) {
    if (!s.includes(o)) { console.error(file + ': ANCHOR NOT FOUND: ' + o.slice(0, 80)); process.exit(1); }
    if (s.split(o).length > 2) { console.error(file + ': ANCHOR NOT UNIQUE: ' + o.slice(0, 80)); process.exit(1); }
    s = s.replace(o, neu);
  }
  fs.writeFileSync(file, s, 'utf8');
  console.log(file + ' patched, len ' + s.length);
}

// ---------- game.js ----------
const SEA_WATER =
  'seaWater(e){' +
  'if(this.locked||this.camShot){this.hazardOn&&(this.hazardOn=!1,this.setHazard(`water`,null));return}' +
  // out of the water: recover the fatigue timer, clear the hazard
  'if(!this.player.swimming){' +
  'this.seaT=Math.max(0,this.seaT-e*2),this.seaT===0&&(this.seaWarned=!1),' +
  'this.hazardOn&&(this.hazardOn=!1,this.setHazard(`water`,null),this.health>0&&this.hud.toast(`Back on dry land. Catch your breath.`,2600));return}' +
  // swimming in the open sea: long grace (clean water), then cramps drain health slowly
  'this.seaT===0&&L.add(`seaDips`),this.seaT+=e;' +
  'let t=this.player.paceCap!==1/0,n=this.seaT>=40;' +
  'if(this.hazardOn=!0,' +
  'this.setHazard(`water`,{title:n?`Cramping!`:`Swimming`,' +
  'line:n?`Your arms are dead \u2014 swim to the shore!`:`Open sea \u2014 head back to the shore before you tire`,' +
  'left:n?1:1-this.seaT/40,hurting:n,murk:n?.55:.2}),' +
  'this.seaWarned||(this.seaWarned=!0,this.hud.toast(`The open sea is endless. Turn back before your arms give out!`,4200)),' +
  'n&&(this.health=Math.max(0,this.health-e*.006*(t?1.5:1)),this.hud.setHealth(this.health),' +
  '(this.coughT-=e)<=0&&(this.coughT=4+Math.random()*4,Zn(`hurt`,.3,.3))),' +
  'this.health<=0&&this.story.wasted(`sea`))}';

const gameEdits = [
  { // field init
    old: 'swam=!1;swimT=0;lakeWarned=!1;coughT=0;lakeLineAt=-99;hazardOn=!1;',
    neu: 'swam=!1;swimT=0;lakeWarned=!1;coughT=0;lakeLineAt=-99;seaT=0;seaWarned=!1;hazardOn=!1;',
  },
  { // checkWater branch: lake keeps sewage loop, everything else (sea, floods, drains) gets the sea loop
    old: 'this.swam=this.player.swimming,this.lakeWater(this.lastDt);else if(',
    neu: 'this.swam=this.player.swimming,this.phys.lake&&BC(e.x,e.z,this.phys.lake.poly)?this.lakeWater(this.lastDt):this.seaWater(this.lastDt);else if(',
  },
  { // insert seaWater before checkWater
    old: 'this.story.wasted(`lake`)}}checkWater(){',
    neu: 'this.story.wasted(`lake`)}}' + SEA_WATER + 'checkWater(){',
  },
  { // wasted() hospital line for the sea
    old: 'e===`lake`?`A fisherman hauled you out of Retibandar Creek. Rain Tree Hospital: \u20b9500, two injections and a lecture about sea water.`:`You wake up at Rain Tree Hospital. The bill: \u20b9500 and a lecture about helmets.`',
    neu: 'e===`lake`?`A fisherman hauled you out of Retibandar Creek. Rain Tree Hospital: \u20b9500, two injections and a lecture about sea water.`:e===`sea`?`A passing boat crew fished you out of the open sea. Rain Tree Hospital: \u20b9500 and a lecture about rip currents.`:`You wake up at Rain Tree Hospital. The bill: \u20b9500 and a lecture about helmets.`',
  },
  { // pass the ride kind to the minimap so the blip can become a hull
    old: 'this.hud.minimap.update(s.x,s.z,this.playerHeading,this.markers,this.route)',
    neu: 'this.hud.minimap.update(s.x,s.z,this.playerHeading,this.markers,this.route,this.ride?.model?.spec?.boat?`boat`:``)',
  },
];

// ---------- hud.js ----------
const hudEdits = [
  { // Je gains a kind param
    old: 'function Je(e,t,n,r,i,a){',
    neu: 'function Je(e,t,n,r,i,a,o){',
  },
  { // boat hull silhouette instead of the arrow
    old: 'e.beginPath(),e.moveTo(0,-10),e.lineTo(7.5,8),e.lineTo(0,4),e.lineTo(-7.5,8),e.closePath()',
    neu: 'e.beginPath(),o===`boat`?(e.moveTo(0,-11),e.quadraticCurveTo(7.5,-2,6.5,8),e.lineTo(-6.5,8),e.quadraticCurveTo(-7.5,-2,0,-11),e.closePath()):(e.moveTo(0,-10),e.lineTo(7.5,8),e.lineTo(0,4),e.lineTo(-7.5,8),e.closePath())',
  },
  { // update() accepts the ride kind
    old: 'paintT=0;update(t,n,i,a,o){this.last={px:t,pz:n,heading:i,markers:a,route:o}',
    neu: 'paintT=0;update(t,n,i,a,o,r){this.last={px:t,pz:n,heading:i,markers:a,route:o},this.rideKind=r||``',
  },
  { // minimap player blip
    old: 'Je(x,S,C,0,1,!0);',
    neu: 'Je(x,S,C,0,1,!0,this.rideKind);',
  },
  { // big-map player blip
    old: 'Je(c,S,C,Math.PI-d,1.4,!1);',
    neu: 'Je(c,S,C,Math.PI-d,1.4,!1,this.rideKind);',
  },
];

patch('_source/game.js', gameEdits);
patch('vendor/game.js', gameEdits);
patch('_source/hud.js', hudEdits);
patch('vendor/hud.js', hudEdits);
