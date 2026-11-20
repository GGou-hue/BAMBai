// Inspect WASM custom sections (target_features / name) of both rapier builds
// to determine which is the SIMD build.
const fs = require('fs');

function readSections(buf) {
  let o = 8; // magic + version
  const out = [];
  while (o < buf.length) {
    const id = buf[o++];
    let len = 0, shift = 0;
    for (;;) {
      const b = buf[o++];
      len |= (b & 0x7f) << shift;
      shift += 7;
      if (!(b & 0x80)) break;
    }
    out.push({ id, start: o, len });
    o += len;
  }
  return out;
}

function nameSection(buf) {
  const secs = readSections(buf);
  for (const s of secs) {
    if (s.id !== 0) continue;
    const nameLen = buf[s.start];
    const name = buf.slice(s.start + 1, s.start + 1 + nameLen).toString('utf8');
    if (name === 'target_features') {
      let o = s.start + 1 + nameLen;
      const count = buf[o++]; // vec of names
      const feats = [];
      for (let i = 0; i < count; i++) {
        const l = buf[o++];
        feats.push(buf.slice(o, o + l).toString('utf8'));
        o += l;
      }
      return feats;
    }
  }
  return null;
}

for (const f of ['rapier_wasm3d_bg-Z_KLso_L.wasm', 'rapier_wasm3d_bg-C6GCbKVJ.wasm']) {
  try {
    const buf = fs.readFileSync('vendor/' + f);
    console.log(f, (buf.length / 1048576).toFixed(2) + 'MB', 'features:', JSON.stringify(nameSection(buf)));
  } catch (e) { console.log(f, 'ERR', e.message.slice(0, 80)); }
}
