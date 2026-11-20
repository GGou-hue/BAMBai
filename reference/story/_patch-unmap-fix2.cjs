// Experiment v2: self-disabling skip. While the JS collider map is empty
// (engine boot swap), skip the JS-side cleanup entirely; the first removal
// that happens once colliders exist re-arms the real cleanup.
const fs = require('fs');
let s = fs.readFileSync('vendor/vehicle.js', 'utf8');
const orig = s;
const target = 'this.world.colliders.unmapRemovedColliders=this.colliders.map.len()?()=>{}:In.prototype.unmapRemovedColliders;';
const repl = 'this.world.colliders.map.skipUnmap=!0,this.world.colliders.unmapRemovedColliders=function(){delete this.map.skipUnmap,delete this.unmapRemovedColliders}';
if (!s.includes(target)) { console.error('target not found'); process.exit(1); }
s = s.replace(target, repl);
fs.writeFileSync('vehicle.js'.padStart(0, '') === '' ? 'vendor/vehicle.js' : 'vendor/vehicle.js', s);
console.log('patched vehicle.js: self-disabling unmap skip');
