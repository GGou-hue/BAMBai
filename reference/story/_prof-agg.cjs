// Aggregate CDP CPU profile self-time by function.
const fs = require('fs');
const prof = JSON.parse(fs.readFileSync('reference/story/_city-profile.json', 'utf8'));

const byId = new Map();
for (const n of prof.nodes) byId.set(n.id, n);
// self time per node from samples/timeDeltas
const self = new Map();
for (let i = 0; i < prof.samples.length; i++) {
  const id = prof.samples[i];
  const dt = prof.timeDeltas[i] || 0;
  self.set(id, (self.get(id) || 0) + dt);
}
const total = [...self.values()].reduce((a, b) => a + b, 0);
console.log('total sampled:', (total / 1000).toFixed(0), 'ms over', prof.samples.length, 'samples\n');

const rows = [...self.entries()].map(([id, t]) => {
  const n = byId.get(id);
  const f = n.callFrame;
  return { t, url: (f.url || '').split('/').pop(), name: f.functionName || '(anon)', line: f.lineNumber, col: f.columnNumber };
}).filter(r => r.t > 0).sort((a, b) => b.t - a.t);

// group by (name,url,line) — same function across inlined copies
const agg = new Map();
for (const r of rows) {
  const k = r.name + '|' + r.url + '|' + r.line;
  const e = agg.get(k) || { name: r.name, url: r.url, line: r.line, t: 0 };
  e.t += r.t;
  agg.set(k, e);
}
const top = [...agg.values()].sort((a, b) => b.t - a.t).slice(0, 30);
for (const r of top) {
  console.log((r.t / 1000).toFixed(0).padStart(6) + 'ms ' + (100 * r.t / total).toFixed(1).padStart(5) + '%  ' + r.name.slice(0, 40) + '  ' + r.url + ':' + r.line + ':' + r.col);
}
