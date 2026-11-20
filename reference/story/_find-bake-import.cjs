// Find who imports vendor/bake.js and how its default export is used.
const fs = require('fs');
for (const f of fs.readdirSync('vendor')) {
  if (!f.endsWith('.js')) continue;
  const s = fs.readFileSync('vendor/' + f, 'utf8');
  for (const pat of ['bake.js']) {
    let i = s.indexOf(pat);
    while (i !== -1) {
      if (s.slice(i - 6, i).includes('from') || s.slice(i - 8, i).includes('import')) {
        console.log(f + ' @' + i + ': ' + JSON.stringify(s.slice(Math.max(0, i - 260), i + 60)));
      }
      i = s.indexOf(pat, i + 1);
    }
  }
}
