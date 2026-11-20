// Parse the WASM name custom section and map function indices to names,
// then resolve the trap stack frames from the crash report.
const fs = require('fs');
const b = fs.readFileSync('vendor/rapier_wasm3d_bg-Z_KLso_L.wasm');

let p = 8; // skip magic+version
function u32() { let r = 0, s = 0; for (;;) { const x = b[p++]; r |= (x & 0x7f) << s; if (!(x & 0x80)) return r >>> 0; s += 7; } }
function name() { const l = u32(); const s = b.toString('utf8', p, p + l); p += l; return s; }

const funcNames = new Map();
while (p < b.length) {
  const id = b[p++]; const size = u32(); const end = p + size;
  if (id === 0) {
    const nm = name(); // custom section name
    if (nm === 'name') {
      while (p < end) {
        const sub = b[p++]; const ssize = u32(); const send = p + ssize;
        if (sub === 1) { // function names
          const count = u32();
          for (let i = 0; i < count; i++) { const idx = u32(); funcNames.set(idx, name()); }
        }
        p = send;
      }
      break;
    }
  }
  p = end;
}
console.log('named functions:', funcNames.size);

const frames = [
  [1489, 0x275cd8], [2489, 0x2abac0], [2692, 0x308117], [2794, 0x30a0b6],
  [1619, 0x27e21a], [2540, 0x2acdac], [663, 0x1e0cf8],
];
for (const [idx, off] of frames) {
  console.log(`func[${idx}] @0x${off.toString(16)}: ${funcNames.get(idx) || '(unnamed)'}`);
}
