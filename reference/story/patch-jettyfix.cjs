const fs = require('fs');
const oldText = 'let a=n.phys.groundY(i,2,o);if(a>-.1&&a<4&&!kr(n,i,o,6))return{x:i,z:o}}return null}';
const newText = 'let a=n.phys.groundY(i,2,o);if(a>.15&&a<4&&!kr(n,i,o,6))return{x:i,z:o}}return null}';
for (const f of ['_source/game.js', 'vendor/game.js']) {
  const s = fs.readFileSync(f, 'utf8');
  const n = s.split(oldText).length - 1;
  if (n !== 1) { console.error('FAIL ' + f + ' x' + n); process.exit(1); }
  fs.writeFileSync(f, s.replace(oldText, newText), 'utf8');
  console.log('fixed ' + f);
}
