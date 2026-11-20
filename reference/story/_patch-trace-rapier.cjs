// One-off diagnostics patch: trace removeCollider calls in vendor/rapier.js.
const fs = require('fs');
let s = fs.readFileSync('vendor/rapier.js', 'utf8');
const orig = s;
const target = 'removeCollider(e,t){this.colliders&&this.colliders.remove(e.handle,this.islands,this.bodies,this.softBodies,t)}';
const repl = 'removeCollider(e,t){try{console.info("[trace] removeCollider handle="+(e&&e.handle)+" wake="+t)}catch(_){}this.colliders&&this.colliders.remove(e.handle,this.islands,this.bodies,this.softBodies,t)}';
if (!s.includes(target)) { console.error('target not found'); process.exit(1); }
s = s.replace(target, repl);
fs.writeFileSync('vendor/rapier.js', s);
console.log('patched rapier.js OK');
