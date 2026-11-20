// Extend the rapier.js trace: dump full world state on every removeCollider.
const fs = require('fs');
let s = fs.readFileSync('vendor/rapier.js', 'utf8');
const orig = s;
const target = 'removeCollider(e,t){try{console.info("[trace] removeCollider handle="+(e&&e.handle)+" wake="+t)}catch(_){}this.colliders&&this.colliders.remove(e.handle,this.islands,this.bodies,this.softBodies,t)}';
const repl = 'removeCollider(e,t){try{console.info("[trace] removeCollider handle="+(e&&e.handle)+" wake="+t+" setLen="+this.colliders.len()+" mapLen="+(this.colliders.map?this.colliders.map.len():-1)+" valid="+this.colliders.isHandleValid(e&&e.handle)+" bodies="+(this.bodies?this.bodies.len():-1)+" soft="+(this.softBodies?this.softBodies.len():-1)+" joints="+(this.impulseJoints?this.impulseJoints.len():-1))}catch(_){}this.colliders&&this.colliders.remove(e.handle,this.islands,this.bodies,this.softBodies,t)}';
if (!s.includes(target)) { console.error('target not found'); process.exit(1); }
s = s.replace(target, repl);
fs.writeFileSync('vendor/rapier.js', s);
console.log('rapier.js trace extended');
