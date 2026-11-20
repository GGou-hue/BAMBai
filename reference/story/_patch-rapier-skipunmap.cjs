// Pairs with _patch-unmap-fix2.cjs: rapier.js colliders.unmap honors map.skipUnmap.
const fs = require('fs');
let s = fs.readFileSync('vendor/rapier.js', 'utf8');
const orig = s;
const target = 'remove(e,t,n,r,i){this.raw.remove(e,t.raw,n.raw,r.raw,i),this.unmap(e)}unmap(e){this.map.delete(e)}';
const repl = 'remove(e,t,n,r,i){this.raw.remove(e,t.raw,n.raw,r.raw,i),this.unmap(e)}unmap(e){this.map.skipUnmap||this.map.delete(e)}';
if (!s.includes(target)) { console.error('target not found'); process.exit(1); }
s = s.replace(target, repl);
fs.writeFileSync('vendor/rapier.js', s);
console.log('patched rapier.js: unmap honors skipUnmap');
