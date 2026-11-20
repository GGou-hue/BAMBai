// Experiment: keep the perf stub but make it self-disabling after boot.
// Only skip cleanup while the collider map is empty (true during the engine's
// boot swap, when the JS map has not been populated yet); afterwards it runs
// the real cleanup so gameplay removals stay consistent.
const fs = require('fs');
let s = fs.readFileSync('vendor/vehicle.js', 'utf8');
const orig = s;
const target = 'this.world.colliders.unmapRemovedColliders=()=>{};';
const repl = 'this.world.colliders.unmapRemovedColliders=this.colliders.map.len()?()=>{}:In.prototype.unmapRemovedColliders;';
if (!s.includes(target)) { console.error('target not found'); process.exit(1); }
s = s.replace(target, repl);
fs.writeFileSync('vendor/vehicle.js', s);
console.log('patched vehicle.js: conditional unmapRemovedColliders');
