// Who calls earcut (X in three-core.js)? Aggregate total time by ancestor chains.
const fs = require('fs');
const prof = JSON.parse(fs.readFileSync('reference/story/_city-profile.json', 'utf8'));
const byId = new Map();
for (const n of prof.nodes) byId.set(n.id, n);
// build parent map from children arrays
const parent = new Map();
for (const n of prof.nodes) for (const c of (n.children || [])) parent.set(c, n.id);

const self = new Map();
for (let i = 0; i < prof.samples.length; i++) {
  const id = prof.samples[i];
  self.set(id, (self.get(id) || 0) + (prof.timeDeltas[i] || 0));
}

// find earcut hot nodes (X, dc, uc in three-core.js) and aggregate their ancestor chains
const chains = new Map();
for (const [id, t] of self) {
  const n = byId.get(id);
  const f = n.callFrame;
  if (!f.url.includes('three-core') || !['X', 'dc', 'uc', 'cc', 'fc', 'pc'].includes(f.functionName)) continue;
  // walk up parents, build a chain signature of file+line for non-three-core frames
  let cur = id, sig = [], depth = 0;
  while (cur != null && depth < 40) {
    const nn = byId.get(cur);
    const cf = nn.callFrame;
    if (!cf.url.includes('three-core') && !cf.url.includes('three-module')) {
      sig.push((cf.functionName || '(anon)') + '@' + cf.url.split('/').pop() + ':' + cf.lineNumber);
    }
    cur = parent.get(cur);
    depth++;
  }
  const key = sig.slice(0, 3).join(' <- ') || '(root)';
  chains.set(key, (chains.get(key) || 0) + t);
}
const rows = [...chains.entries()].sort((a, b) => b[1] - a[1]).slice(0, 12);
for (const [k, t] of rows) console.log((t / 1000).toFixed(0) + 'ms  ' + k);
