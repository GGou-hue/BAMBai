// One-off: restore the SIMD/non-SIMD conditional import in vendor/vehicle.js.
const fs = require('fs');
let s = fs.readFileSync('vendor/vehicle.js', 'utf8');
const orig = s;
const patched = 'var E=await t(()=>import(`./rapier-okAblUls.js`),[],import.meta.url).default';
const restored = 'var E=(T?await t(()=>import(`./rapier.js`),[],import.meta.url):await t(()=>import(`./rapier-okAblUls.js`),[],import.meta.url)).default';
if (!s.includes(patched)) { console.error('patched line not found'); process.exit(1); }
s = s.replace(patched, restored);
fs.writeFileSync('vendor/vehicle.js', s);
console.log('vehicle.js restored to original conditional import');
