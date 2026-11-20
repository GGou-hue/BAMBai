const fs = require('fs');
const oldTail = 'n&&(this.health=Math.max(0,this.health-e*.006*(t?1.5:1)),this.hud.setHealth(this.health),(this.coughT-=e)<=0&&(this.coughT=4+Math.random()*4,Zn(`hurt`,.3,.3))),this.health<=0&&this.story.wasted(`sea`))}';
const newTail = 'n){this.health=Math.max(0,this.health-e*.006*(t?1.5:1)),this.hud.setHealth(this.health),(this.coughT-=e)<=0&&(this.coughT=4+Math.random()*4,Zn(`hurt`,.3,.3)),this.health<=0&&this.story.wasted(`sea`)}}';
for (const f of ['vendor/game.js', '_source/game.js']) {
  const s = fs.readFileSync(f, 'utf8');
  const n = s.split(oldTail).length - 1;
  if (n !== 1) { console.error(f + ': anchor count ' + n); process.exit(1); }
  fs.writeFileSync(f, s.replace(oldTail, newTail), 'utf8');
  console.log(f + ' fixed');
}
