// Locate the top anon hot functions precisely (line:col) and dump surrounding source.
const fs = require('fs');
const prof = JSON.parse(fs.readFileSync('reference/story/_city-profile.json', 'utf8'));
const byId = new Map();
for (const n of prof.nodes) byId.set(n.id, n);
const self = new Map();
for (let i = 0; i < prof.samples.length; i++) {
  const id = prof.samples[i];
  self.set(id, (self.get(id) || 0) + (prof.timeDeltas[i] || 0));
}
const agg = new Map();
for (const [id, t] of self) {
  const f = byId.get(id).callFrame;
  if (t < 4000) continue;
  const k = f.functionName + '|' + f.url + '|' + f.lineNumber + ':' + f.columnNumber;
  agg.set(k, (agg.get(k) || 0) + t);
}
const top = [...agg.entries()].sort((a, b) => b[1] - a[1]).slice(0, 8);
for (const [k, t] of top) {
  const [name, url, pos] = k.split('|');
  const file = 'vendor/' + url.split('/').pop();
  const [line, col] = pos.split(':').map(Number);
  console.log('==== ' + (t / 1000).toFixed(0) + 'ms  ' + (name || '(anon)') + '  ' + file + ':' + line + ':' + col);
  const lines = fs.readFileSync(file, 'utf8').split('\n');
  console.log(lines[line].slice(Math.max(0, col - 100), col + 300), '\n');
}
