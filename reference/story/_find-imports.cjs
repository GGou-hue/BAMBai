// Locate city.js imports and the definitions of its geometry helpers (H, V, xe aliases).
const fs = require('fs');
const s = fs.readFileSync('vendor/city.js', 'utf8');
for (const mod of ['vehicle.js', 'map.js', 'geo.js']) {
  let i = s.indexOf('from"./' + mod + '"');
  if (i >= 0) {
    // walk back to the start of this import statement
    let st = s.lastIndexOf('import', i);
    console.log('--- ' + mod + ' ---');
    console.log(s.slice(st, i + 2 + mod.length + 1).slice(0, 900));
  }
}
