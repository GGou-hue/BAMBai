const fs = require('fs');
const oldSig = 'update(t,n,i,a,o,r){this.last={px:t,pz:n,heading:i,markers:a,route:o},this.rideKind=r||``,';
const newSig = 'update(t,n,i,a,o,hK){this.last={px:t,pz:n,heading:i,markers:a,route:o},this.rideKind=hK||``,';
for (const f of ['_source/hud.js', 'vendor/hud.js']) {
  const s = fs.readFileSync(f, 'utf8');
  const n = s.split(oldSig).length - 1;
  if (n !== 1) { console.error('FAIL ' + f + ' x' + n); process.exit(1); }
  fs.writeFileSync(f, s.replace(oldSig, newSig), 'utf8');
  console.log('fixed ' + f);
}
