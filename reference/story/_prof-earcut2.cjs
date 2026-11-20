// Full ancestor chains for earcut hot samples (collapse consecutive three-core frames).
const fs = require('fs');
const prof = JSON.parse(fs.readFileSync('reference/story/_city-profile.json', 'utf8'));
const byId = new Map();
for (const n of prof.nodes) byId.set(n.id, n);
const parent = new Map();
for (const n of prof.nodes) for (const c of (n.children || [])) parent.set(c, n.id);
const self = new Map();
for (let i = 0; i < prof.samples.length; i++) {
  const id = prof.samples[i];
  self.set(id, (self.get(id) || 0) + (prof.timeDeltas[i] || 0));
}
const chains = new Map();
for (const [id, t] of self) {
  const f = byId.get(id).callFrame;
  if (!f.url.includes('three-core') || !['X', 'dc', 'uc', 'cc'].includes(f.functionName)) continue;
  let cur = parent.get(id), sig = [], tc = 0;
  while (cur != null && sig.length < 8) {
    const cf = byId.get(cur).callFrame;
    if (cf.url.includes('three-core') || cf.url.includes('three-module')) { tc++; }
    else sig.push((cf.functionName || '(anon)') + '@' + cf.url.split('/').pop() + ':' + cf.lineNumber + ':' + cf.columnNumber);
    cur = parent.get(cur);
  }
  const key = sig.join(' <- ') + ' [3c:' + tc + ']';
  chains.set(key, (chains.get(key) || 0) + t);
}
for (const [k, t] of [...chains.entries()].sort((a, b) => b[1] - a[1]).slice(0, 10)) console.log((t / 1000).toFixed(0) + 'ms  ' + k);
