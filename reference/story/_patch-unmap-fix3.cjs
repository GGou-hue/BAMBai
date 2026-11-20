// Fix the missing semicolon from patch v2.
const fs = require('fs');
let s = fs.readFileSync('vendor/vehicle.js', 'utf8');
const broken = 'delete this.unmapRemovedColliders}{let e=this.world.colliders';
const fixed = 'delete this.unmapRemovedColliders};{let e=this.world.colliders';
if (!s.includes(broken)) { console.error('broken text not found (already fixed?)'); process.exit(1); }
s = s.replace(broken, fixed);
fs.writeFileSync('vendor/vehicle.js', s);
console.log('semicolon fixed');
