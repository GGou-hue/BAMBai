// Show raw callFrames for the top profile nodes + locate them in source.
const fs = require('fs');
const prof = JSON.parse(fs.readFileSync('reference/story/_city-profile.json', 'utf8'));
const byId = new Map();
for (const n of prof.nodes) byId.set(n.id, n);

const self = new Map();
for (let i = 0; i < prof.samples.length; i++) {
  const id = prof.samples[i];
  self.set(id, (self.get(id) || 0) + (prof.timeDeltas[i] || 0));
}
const rows = [...self.entries()].map(([id, t]) => ({ t, n: byId.get(id) }))
  .filter(r => r.t > 3000).sort((a, b) => b.t - a.t).slice(0, 12);
for (const r of rows) {
  const f = r.n.callFrame;
  console.log((r.t / 1000).toFixed(0) + 'ms', f.functionName, JSON.stringify({ url: f.url.split('/').pop(), line: f.lineNumber, col: f.columnNumber }));
  // parents chain (sample of one path)
}
// For the top few, print their ancestor chain from the first sample hit
function chain(id) {
  const out = [];
  let n = byId.get(id);
  while (n) {
    out.push(n.callFrame.functionName + '@' + n.callFrame.url.split('/').pop() + ':' + n.callFrame.lineNumber);
    n = n.parent != null ? byId.get(n.parent) : (n.callFrame.parent != null ? byId.get(n.callFrame.parent) : null);
  }
  return out.join(' <- ');
}
const topIds = rows.map(r => r.n.id);
for (const id of topIds.slice(0, 6)) console.log('\nCHAIN:', chain(id));
