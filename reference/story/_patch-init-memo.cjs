// THE REAL FIX: memoize the in-flight Rapier wasm init promise.
//
// game.js calls phys.init() twice (fire-and-forget + awaited). The glue's ht()
// only memoizes COMPLETED init ("if(W!==void 0)return W"), so two concurrent
// calls instantiate the wasm module twice. The losing instance's objects are
// later freed by FinalizationRegistry callbacks that call the SURVIVING
// instance's exports — cross-instance frees corrupt the wasm heap, and the
// first mutating call after the long city build panics ("unreachable"), then
// everything fails with "recursive use of an object detected".
// Memoizing the in-flight promise guarantees a single instance.
const fs = require('fs');
let s = fs.readFileSync('vendor/rapier.js', 'utf8');

// 1. drop the diagnostic trace on removeCollider (restore original)
const traced = s.match(/removeCollider\(e,t\)\{let P=\(n,f\)=>[\s\S]*?this\.colliders&&this\.colliders\.remove\(e\.handle,this\.islands,this\.bodies,this\.softBodies,t\)\}/);
if (traced) {
  s = s.replace(traced[0], 'removeCollider(e,t){this.colliders&&this.colliders.remove(e.handle,this.islands,this.bodies,this.softBodies,t)}');
  console.log('rapier.js: removeCollider trace removed');
} else {
  console.log('rapier.js: no removeCollider trace found (already clean?)');
}

// 2. rename ht -> ht0 and add a memoizing ht wrapper right after its body.
const head = 'async function ht(e){if(W!==void 0)return W;';
if (!s.includes(head)) { console.error('ht head not found'); process.exit(1); }
s = s.replace(head, 'async function ht0(e){if(W!==void 0)return W;');

const bodyEnd = 'return function(e,t){return W=e.exports,et=null,tt=null,rt=null,it=null,ot=null,ct=null,W}(n)}';
if (!s.includes(bodyEnd)) { console.error('ht body end not found'); process.exit(1); }
s = s.replace(bodyEnd, bodyEnd
  + 'async function ht(e){if(W!==void 0)return W;if(!ht._p){ht._p=ht0(e),ht._p.catch(()=>{ht._p=void 0})}return ht._p}');

// 3. memoize gr (the exported init) as well — it is what the game calls.
const gr = 'function gr(){return ur(this,void 0,void 0,(function*(){yield ht({module_or_path:e})}))}';
const grFixed = 'function gr(){return gr._p||(gr._p=ur(this,void 0,void 0,(function*(){yield ht({module_or_path:e})})),gr._p.catch(()=>{gr._p=void 0}),gr._p),gr._p}';
if (!s.includes(gr)) { console.error('gr not found'); process.exit(1); }
s = s.replace(gr, grFixed);

fs.writeFileSync('vendor/rapier.js', s);
console.log('rapier.js: init memoized (single wasm instance guaranteed)');
