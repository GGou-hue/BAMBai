// Restore rapier.js unmap to original (drop the skipUnmap experiment), keep trace.
const fs = require('fs');
let s = fs.readFileSync('vendor/rapier.js', 'utf8');
const exp = 'unmap(e){this.map.skipUnmap||this.map.delete(e)}';
const orig = 'unmap(e){this.map.delete(e)}';
if (s.includes(exp)) { s = s.replace(exp, orig); console.log('rapier.js: unmap restored'); }
else if (s.includes(orig)) { console.log('rapier.js: unmap already original'); }
else { console.error('unmap pattern not found'); process.exit(1); }
fs.writeFileSync('vendor/rapier.js', s);
