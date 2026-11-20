// Break down self+child time inside Cd (city.js) using the profile tree.
const fs = require('fs');
const prof = JSON.parse(fs.readFileSync('reference/story/_city-profile.json', 'utf8'));
const byId = new Map();
for (const n of prof.nodes) byId.set(n.id, n);

// total (self+children) per node from samples
const tot = new Map();
for (let i = 0; i < prof.samples.length; i++) {
  const id = prof.samples[i];
  tot.set(id, (tot.get(id) || 0) + (prof.timeDeltas[i] || 0));
}
// propagate to parents: need parent links — build from children arrays
const parent = new Map();
for (const n of prof.nodes) for (const c of (n.children || [])) parent.set(c, n.id);

const self = new Map();
for (const [id, t] of tot) self.set(id, t);
const totalOf = new Map();
function acc(id) {
  if (totalOf.has(id)) return totalOf.get(id);
  let t = self.get(id) || 0;
  const n = byId.get(id);
  for (const c of (n.children || [])) t += acc(c);
  totalOf.set(id, t);
  return t;
}
// careful: recursion in tree is fine (tree, not graph)
const roots = prof.nodes.filter(n => !parent.has(n.id));
for (const r of roots) acc(r.id);

// find Cd nodes
const cdNodes = prof.nodes.filter(n => n.callFrame.functionName === 'Cd' && n.callFrame.url.includes('city.js'));
console.log('Cd nodes:', cdNodes.length);
for (const n of cdNodes) {
  const t = totalOf.get(n.id) || 0;
  if (t < 5000) continue;
  console.log('\nCd total', (t / 1000).toFixed(0) + 'ms, self', ((self.get(n.id) || 0) / 1000).toFixed(0) + 'ms');
  const kids = (n.children || []).map(c => ({ n: byId.get(c), t: totalOf.get(c) || 0 })).sort((a, b) => b.t - a.t).slice(0, 8);
  for (const k of kids) {
    const f = k.n.callFrame;
    console.log('  ', (k.t / 1000).toFixed(0) + 'ms', (f.functionName || '(anon)') + ' ' + f.url.split('/').pop() + ':' + f.lineNumber + ':' + f.columnNumber);
  }
}
