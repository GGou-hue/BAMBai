// Restore addGround to the original (drop the whole diagnostic matrix).
const fs = require('fs');
let s = fs.readFileSync('vendor/vehicle.js', 'utf8');
const start = s.indexOf('addGround(e){');
if (start < 0) { console.error('addGround not found'); process.exit(1); }
const origHead = 'addGround(e){this.groundCol&&=(this.world.removeCollider(this.groundCol,!1),null);';
s = s.slice(0, start) + origHead + s.slice(start + s.slice(start).indexOf('let t=e.LAKE.poly.length>2?e.LAKE.poly:null,'));
fs.writeFileSync('vendor/vehicle.js', s);
console.log('vehicle.js: addGround restored to original');
