// Temporarily instrument Cd's block loop with counters (city.js), to be reverted.
const fs = require('fs');

const p = 'vendor/city.js';
let s = fs.readFileSync(p, 'utf8');
const bak = 'reference/story/_bak/city.js.cd-instr.bak';
if (!fs.existsSync(bak)) fs.writeFileSync(bak, s);

// wrap the block loop: add counters
const anchor = `{let n=e.poly.map(e=>e[0]),r=e.poly.map(e=>e[1]),_P=e.poly,_K=_P.length;for(let a=Math.floor(Math.min(...r));a<=Math.max(...r);a++)for(let r=Math.floor(Math.min(...n));r<=Math.max(...n);r++){let n=r+.5,o=a+.5;if(!H(n,o,e.poly))continue;`;
if (!s.includes(anchor)) { console.error('anchor not found'); process.exit(1); }
const rep = `{let n=e.poly.map(e=>e[0]),r=e.poly.map(e=>e[1]),_P=e.poly,_K=_P.length;globalThis.__cdK=(globalThis.__cdK||0)+_K;globalThis.__cdB=(globalThis.__cdB||0)+1;globalThis.__cdKmax=Math.max(globalThis.__cdKmax||0,_K);for(let a=Math.floor(Math.min(...r));a<=Math.max(...r);a++)for(let r=Math.floor(Math.min(...n));r<=Math.max(...n);r++){globalThis.__cdCells=(globalThis.__cdCells||0)+1;let n=r+.5,o=a+.5;if(!H(n,o,e.poly)){globalThis.__cdOut=(globalThis.__cdOut||0)+1;continue}globalThis.__cdIn=(globalThis.__cdIn||0)+1;`;
s = s.replace(anchor, rep);

// log after the block loop, before the lake section: find the lake marker
const lakeAnchor = `let b=null;if(n){b=new Int8Array(u*d);`;
if (!s.includes(lakeAnchor)) { console.error('lake anchor not found'); process.exit(1); }
s = s.replace(lakeAnchor,
`console.log('[cd-instr] blocks='+globalThis.__cdB+' avgK='+Math.round(globalThis.__cdK/globalThis.__cdB)+' maxK='+globalThis.__cdKmax+' cells='+globalThis.__cdCells+' outside='+globalThis.__cdOut+' inside='+globalThis.__cdIn);let b=null;if(n){b=new Int8Array(u*d);globalThis.__cdLakeT=performance.now();`);

// log after lake section, before the final console.log
const endAnchor = `return console.log(\`[city] grass lawn: `;
if (!s.includes(endAnchor)) { console.error('end anchor not found'); process.exit(1); }
s = s.replace(endAnchor,
`console.log('[cd-instr] lake ms='+Math.round(performance.now()-(globalThis.__cdLakeT||0)));return console.log(\`[city] grass lawn: `);

fs.writeFileSync(p, s);
console.log('instrumented');
