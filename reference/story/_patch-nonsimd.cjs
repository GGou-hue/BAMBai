// One-off: force the non-SIMD Rapier build in vendor/vehicle.js (A/B test for the wasm trap).
const fs = require('fs');
let s = fs.readFileSync('vendor/vehicle.js', 'utf8');
const orig = s;
const target = 'var E=(T?await t(()=>import(`./rapier.js`),[],import.meta.url):await t(()=>import(`./rapier-okAblUls.js`),[],import.meta.url)).default';
const repl = 'var E=await t(()=>import(`./rapier-okAblUls.js`),[],import.meta.url).default';
if (!s.includes(target)) { console.error('target not found'); process.exit(1); }
s = s.replace(target, repl);
fs.writeFileSync('vendor/vehicle.js', s);
console.log('vehicle.js patched: forced non-SIMD rapier build');
