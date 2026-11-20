// Robust trace: each stat in its own try, so we always get output.
const fs = require('fs');
let s = fs.readFileSync('vendor/rapier.js', 'utf8');
const orig = s;
const target = 'removeCollider(e,t){try{console.info("[trace] removeCollider handle="+(e&&e.handle)+" wake="+t+" setLen="+this.colliders.len()+" mapLen="+(this.colliders.map?this.colliders.map.len():-1)+" valid="+this.colliders.isHandleValid(e&&e.handle)+" bodies="+(this.bodies?this.bodies.len():-1)+" soft="+(this.softBodies?this.softBodies.len():-1)+" joints="+(this.impulseJoints?this.impulseJoints.len():-1))}catch(_){}this.colliders&&this.colliders.remove(e.handle,this.islands,this.bodies,this.softBodies,t)}';
const repl = `removeCollider(e,t){let P=(n,f)=>{try{return String(f())}catch(_){return '?'}};try{console.info("[trace] removeCollider handle="+P(1,()=>e&&e.handle)+" wake="+t+" setLen="+P(2,()=>this.colliders.len())+" mapLen="+P(3,()=>this.colliders.map.len())+" valid="+P(4,()=>this.colliders.isHandleValid(e&&e.handle))+" bodies="+P(5,()=>this.bodies.len())+" soft="+P(6,()=>this.softBodies.len())+" joints="+P(7,()=>this.impulseJoints.len()))}catch(_){try{console.info("[trace] removeCollider (outer log failed)")}catch(_){}}this.colliders&&this.colliders.remove(e.handle,this.islands,this.bodies,this.softBodies,t)}`;
if (!s.includes(target)) { console.error('target not found'); process.exit(1); }
s = s.replace(target, repl);
fs.writeFileSync('vendor/rapier.js', s);
console.log('rapier.js trace made robust');
