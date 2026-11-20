// Repair the broken object literal in the addGround diagnostic.
const fs = require('fs');
let s = fs.readFileSync('vendor/vehicle.js', 'utf8');
const broken = 'performance.memory?{used:performance.memory.usedJSHeapSize,limit:performance.memory.jsHeapSizeLimit}:{" n/a:1}';
const fixed = 'performance.memory?{used:performance.memory.usedJSHeapSize,limit:performance.memory.jsHeapSizeLimit}:{}';
if (!s.includes(broken)) { console.error('broken literal not found'); process.exit(1); }
s = s.replace(broken, fixed);
fs.writeFileSync('vendor/vehicle.js', s);
console.log('diagnostic literal repaired');
