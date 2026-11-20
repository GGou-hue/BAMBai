// Who imports vehicle.js's B/V exports? And what are map.js's v/F definitions?
const fs = require('fs');

const v = fs.readFileSync('vendor/vehicle.js', 'utf8');
const e = v.lastIndexOf('export{');
console.log('vehicle.js exports:', v.slice(e, e + 500), '\n');

const files = fs.readdirSync('vendor').filter(f => f.endsWith('.js'));
for (const f of files) {
  const s = fs.readFileSync('vendor/' + f, 'utf8');
  let i = s.indexOf('from"./vehicle.js"');
  if (i >= 0) {
    const st = s.lastIndexOf('import', i);
    console.log(f, '->', s.slice(st, i + 2).slice(0, 400));
  }
}

const m = fs.readFileSync('vendor/map.js', 'utf8');
for (const name of ['function v(', 'function F(', 'function H(']) {
  let i = m.indexOf(name);
  console.log('\n--- map.js ' + name + ' @' + i + ' ---');
  if (i >= 0) console.log(m.slice(i, i + 500));
}
