// Find callers of B ( and V ( inside vehicle.js — the trimesh builders.
const fs = require('fs');
const s = fs.readFileSync('vendor/vehicle.js', 'utf8');
// B is defined at 'function B(e,t,n)'; find call sites 'B(' with word boundary
let idx = 0, hits = [];
while ((idx = s.indexOf('B(', idx + 1)) !== -1) {
  const prev = s[idx - 1];
  if (/[A-Za-z0-9_$]/.test(prev)) continue; // part of another identifier
  hits.push(idx);
}
console.log('B( call sites:', hits.length);
for (const h of hits.slice(0, 20)) {
  console.log('@' + h + ':', JSON.stringify(s.slice(Math.max(0, h - 130), h + 40)).slice(0, 220));
}
