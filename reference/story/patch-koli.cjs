// Phase 3 Slice 1: Koli fisherfolk — ped specs, rod prop, fishers group, time curve
const fs = require('fs');

function patch(f, edits) {
  let s = fs.readFileSync(f, 'utf8');
  for (const [oldText, newText] of edits) {
    const n = s.split(oldText).length - 1;
    if (n !== 1) { console.error('FAIL ' + f + ' x' + n + ': ' + oldText.slice(0, 70)); process.exit(1); }
    s = s.replace(oldText, newText);
  }
  fs.writeFileSync(f, s, 'utf8');
  console.log('patched ' + f);
}

// 1) character.js — Koli ped specs (white baniyan + checked lungi / bright fisher saree)
const charEdits = [[
  'ped_labourer:{base:`lungi_c`,top:8093574},',
  'ped_labourer:{base:`lungi_c`,top:8093574},' +
    'ped_koli:{base:`lungi_b`,top:15246234,bottom:[9054778,3033687,4090506]},' +
    'ped_koli_f:{base:`saree`,top:14164783,bottom:[3052466,6957466,26972]},',
]];

// 2) audio.js — fishers time curve (dawn + evening, the Koli fishing hours)
const audioEdits = [[
  'cows:e=>y(e.hour,[6,20,.9])*(e.rain>.6?.4:1),',
  'cows:e=>y(e.hour,[6,20,.9])*(e.rain>.6?.4:1),' +
    'fishers:e=>y(e.hour,[4.5,9.5,1],[16,19,.7])*(e.rain>.5?.3:1),',
]];

// 3) game.js — rod prop, fishers group, shore-spot finder, spawnTick entry
const gameEdits = [
  // rod prop (thin tapered bamboo stick) in the life-prop registry
  [
    'broom:()=>{Mf(.014,.014,-.45,.45,8018478,6),Mf(.025,.07,.4,.72,13215834,7),Mf(.032,.032,.42,.46,11811370,7)},',
    'broom:()=>{Mf(.014,.014,-.45,.45,8018478,6),Mf(.025,.07,.4,.72,13215834,7),Mf(.032,.032,.42,.46,11811370,7)},' +
      'rod:()=>{Mf(.005,.009,-.55,.6,11906114,6),Mf(.012,.012,.6,.66,5911072,6)},',
  ],
  // rod hand rotation
  ['broom:[0,0,-Wf],', 'broom:[0,0,-Wf],rod:[0,0,-Wf],'],
  // fishers group: spawn on the west sea front only, off-screen spots on the deck/shore
  [
    'case`dogs`:{let e=this.nodeNear(25,70);',
    'case`fishers`:{let a=this.life.g.playerPos;if(a.x>-1500)break;' +
      'let o=this.shoreSpot(a.x,a.z);if(!o)break;' +
      'let s=1+(Math.random()*3|0);' +
      'for(let l=0;l<s;l++){' +
      'let u=Math.random()<.72,' +
      'c=u?this.person(`ped_koli`,1.66+Math.random()*.08):this.person(`ped_koli_f`,1.52+Math.random()*.06),' +
      'd=this.mk(c,o.x+(Math.random()-.5)*10,o.z+(Math.random()-.5)*16,Math.random()*6);' +
      'd.koliRod=u,r.npcs.push(d),' +
      'u&&l===0&&Math.random()<.65?(d.mode=`idle`,d.linger=90+Math.random()*150,d.face(o.x-14,o.z),d.jay=0):(d.wander(),d.pace=.85+Math.random()*.35)}' +
      'r.life=200+Math.random()*200;break}' +
      'case`dogs`:{let e=this.nodeNear(25,70);',
  ],
  // shore-spot finder: sample the strip just east of the sea waterline near the player
  [
    'nodeNear(e,t,n=!0){',
    'shoreSpot(e,t){let n=this.life.g,r=n.phys.sea;if(!r)return null;' +
      'let i=-1e9;for(let a of r.poly)i=Math.max(i,a[0]);' +
      'for(let a=0;a<14;a++){' +
      'let o=t+(Math.random()-.5)*140,s=i+3+Math.random()*30,l=n.phys.groundY(s,2,o);' +
      'if(l>.15&&l<3&&!kr(n,s,o,6))return{x:s,z:o}}return null}' +
      'nodeNear(e,t,n=!0){',
  ],
  // equip: rod for men, fish basket for women
  [
    'switch(e){case`sweepers`:t.carry(Kf(t.rig,`r`,`broom`));break;',
    'switch(e){case`fishers`:t.carry(Kf(t.rig,t.koliRod?`r`:`l`,t.koliRod?`rod`:`basket`));break;' +
      'case`sweepers`:t.carry(Kf(t.rig,`r`,`broom`));break;',
  ],
  // spawnTick: register the fishers group kind
  [
    'let n={joggers:2,walkers:2,sweepers:2,garbage:1,soppu:1,gas:1,paper:1,milk:1,school:2,dogs:1};',
    'let n={joggers:2,walkers:2,sweepers:2,garbage:1,soppu:1,gas:1,paper:1,milk:1,school:2,dogs:1,fishers:2};',
  ],
];

patch('_source/character.js', charEdits);
patch('vendor/character.js', charEdits);
patch('_source/audio.js', audioEdits);
patch('vendor/audio.js', audioEdits);
patch('_source/game.js', gameEdits);
patch('vendor/game.js', gameEdits);
console.log('done');
