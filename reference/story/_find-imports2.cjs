// List city.js imports and map.js export map.
const fs = require('fs');
const s = fs.readFileSync('vendor/city.js', 'utf8');
const seen = new Set();
let i = 0;
while ((i = s.indexOf('from"./', i + 1)) >= 0) {
  const st = s.lastIndexOf('import', i);
  const seg = s.slice(st, i + 12).split('from')[1];
  seen.add(seg);
}
console.log('city.js imports from:', [...seen].join(' | '));

const m = fs.readFileSync('vendor/map.js', 'utf8');
const e = m.lastIndexOf('export{');
console.log('\nmap.js exports:', m.slice(e, e + 800));
