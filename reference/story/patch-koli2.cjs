// Phase 3 Slice 2: fishers at Sewri Koliwada jetty + ambient Koli presence near waterfronts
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

const gameEdits = [
  // fishers case: two zones — west sea front + Sewri Koliwada jetty (1658,-4211)
  [
    'case`fishers`:{let a=this.life.g.playerPos;if(a.x>-1500)break;let o=this.shoreSpot(a.x,a.z);if(!o)break;',
    'case`fishers`:{let a=this.life.g.playerPos,b=Math.hypot(a.x-1658,a.z+4211)<230,' +
      'W=a.x<-1500&&(!b||Math.random()<.6);if(!W&&!b)break;' +
      'let o=W?this.shoreSpot(a.x,a.z):this.jettySpot(a.x,a.z);if(!o)break;',
  ],
  // the stand-at-parapet stance only makes sense on the sea front
  [
    'd.koliRod=u,r.npcs.push(d),u&&l===0&&Math.random()<.65?(d.mode=`idle`',
    'd.koliRod=u,r.npcs.push(d),W&&u&&l===0&&Math.random()<.65?(d.mode=`idle`',
  ],
  // jettySpot: sample around the Sewri jetty, reject water polys, accept mudflat-level ground
  [
    'nodeNear(e,t,n=!0){',
    'jettySpot(e,t){let n=this.life.g;for(let r=0;r<14;r++){' +
      'let i=1658+(Math.random()-.5)*90,o=-4211+(Math.random()-.5)*90;' +
      'if(BC(i,o,this.lake)||n.phys.sea&&BC(i,o,n.phys.sea.poly))continue;' +
      'let a=n.phys.groundY(i,2,o);if(a>-.1&&a<4&&!kr(n,i,o,6))return{x:i,z:o}}return null}' +
      'nodeNear(e,t,n=!0){',
  ],
];

const npcEdits = [
  // koli ambient pool
  [
    'di=[`ped_saree`,`ped_aunty`,`ped_salwar`,`ped_office_f`],',
    'di=[`ped_saree`,`ped_aunty`,`ped_salwar`,`ped_office_f`],wk=[`ped_koli`,`ped_koli_f`],',
  ],
  // ambient far spawner: koli branch when near either waterfront
  [
    'let p=Math.random(),m;return p<(o?.4:.08)?m=d(u(0,0,li,void 0,`office`),P*(1+Math.random()*.4)):p<.55?',
    'let p=Math.random(),m,w=n<-1500||Math.hypot(n-1658,r+4211)<200;' +
      'return p<(o?.4:.08)?m=d(u(0,0,li,void 0,`office`),P*(1+Math.random()*.4)):' +
      'w&&p<.25?m=d(u(0,0,wk),P*(.8+Math.random()*.3)):p<.55?',
  ],
];

patch('_source/game.js', gameEdits);
patch('vendor/game.js', gameEdits);
patch('_source/npc.js', npcEdits);
patch('vendor/npc.js', npcEdits);
console.log('done');
