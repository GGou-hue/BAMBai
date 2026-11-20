// THE FIX: addGround's placeholder-ground removal traps in the browser
// (Rapier wasm "unreachable" during rawcolliderset_remove). Catch it, fall
// back to disabling the collider, and continue boot.
const fs = require('fs');
let s = fs.readFileSync('vendor/vehicle.js', 'utf8');

// 1. restore the experimental skipUnmap edits -> original no-op stub
const exp1 = 'this.world.colliders.map.skipUnmap=!0,this.world.colliders.unmapRemovedColliders=function(){delete this.map.skipUnmap,delete this.unmapRemovedColliders};';
const orig1 = 'this.world.colliders.unmapRemovedColliders=()=>{};';
if (s.includes(exp1)) { s = s.replace(exp1, orig1); console.log('vehicle.js: restored original unmapRemovedColliders stub'); }
else if (s.includes(orig1)) { console.log('vehicle.js: stub already original'); }
else { console.error('vehicle.js: neither experimental nor original stub found'); process.exit(1); }

// 2. the fix: guard the placeholder-ground removal
const orig2 = 'addGround(e){this.groundCol&&=(this.world.removeCollider(this.groundCol,!1),null);';
const fix2 = 'addGround(e){if(this.groundCol){try{this.world.removeCollider(this.groundCol,!1)}catch(r){try{this.groundCol.setEnabled(!1)}catch(r){}}this.groundCol=null}';
if (!s.includes(orig2)) { console.error('addGround pattern not found'); process.exit(1); }
s = s.replace(orig2, fix2);

fs.writeFileSync('vendor/vehicle.js', s);
console.log('vehicle.js: addGround removal guarded (fix applied)');
