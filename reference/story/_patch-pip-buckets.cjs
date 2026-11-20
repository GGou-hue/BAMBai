// Add a y-bucket crossing index to the PIP functions (map.js F, vehicle.js V).
// Exact same parity result: every edge whose y-range contains the query y is
// indexed into all buckets its y-range covers, so the bucket scan counts
// exactly the same crossings as the full loop. Built once per polygon (cached
// on the array alongside __pipbb), only for polys with >= 64 edges.
const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

const BAK = path.join('reference', 'story', '_bak');
fs.mkdirSync(BAK, { recursive: true });

function patch(file, name, oldText, newText) {
  const p = path.join('vendor', file);
  const s = fs.readFileSync(p, 'utf8');
  const bak = path.join(BAK, file + '.' + name + '.bak');
  if (!fs.existsSync(bak)) fs.writeFileSync(bak, s);
  if (s.includes(newText)) { console.log('skip [' + name + '] already applied'); return; }
  if (!s.includes(oldText)) { console.error('PATCH FAIL [' + name + '] in ' + file); process.exit(1); }
  fs.writeFileSync(p, s.replace(oldText, newText));
  console.log('patched [' + name + '] ' + file);
}

const BUCKET_SNIPPET =
`if(!b.bk&&n.length>=64){let B=Math.max(16,Math.min(512,n.length>>1)),sp=(b[3]-b[1])/B||1,bk=Array.from({length:B},()=>[]);for(let i=0,a=n.length-1;i<n.length;a=i++){let o=n[i],s2=o[1],l2=n[a][1],y0=Math.min(s2,l2),y1=Math.max(s2,l2),j0=Math.max(0,Math.floor((y0-b[1])/sp)),j1=Math.min(B-1,Math.floor((y1-b[1])/sp));for(let j=j0;j<=j1;j++)bk[j].push(i)}b.B=B,b.sp=sp,b.bk=bk}`;

// ---------- map.js F ----------
patch('map.js', 'pip-buckets',
// extend the cache block of F (added by the previous patch) to also build buckets
`function F(e,t,n){let b=n.__pipbb;if(b===void 0||b.len!==n.length){let x0=1/0,z0=1/0,x1=-1/0,z1=-1/0;for(let i=0;i<n.length;i++){let q=n[i],x=q[0],z=q[1];x<x0&&(x0=x),x>x1&&(x1=x),z<z0&&(z0=z),z>z1&&(z1=z)}b=[x0,z0,x1,z1],b.len=n.length;try{n.__pipbb=b}catch{}}if(e<b[0]||e>b[2]||t<b[1]||t>b[3])return!1;let r=!1;for(let i=0,a=n.length-1;i<n.length;a=i++){let o=n[i],s=n[a],c=o[0],l=o[1],u=s[0],d=s[1];l>t!=d>t&&e<(u-c)*(t-l)/(d-l)+c&&(r=!r)}return r}`,
`function F(e,t,n){let b=n.__pipbb;if(b===void 0||b.len!==n.length){let x0=1/0,z0=1/0,x1=-1/0,z1=-1/0;for(let i=0;i<n.length;i++){let q=n[i],x=q[0],z=q[1];x<x0&&(x0=x),x>x1&&(x1=x),z<z0&&(z0=z),z>z1&&(z1=z)}b=[x0,z0,x1,z1],b.len=n.length,b.bk=null;try{n.__pipbb=b}catch{}}` + BUCKET_SNIPPET + `if(e<b[0]||e>b[2]||t<b[1]||t>b[3])return!1;if(b.bk){let j=Math.max(0,Math.min(b.B-1,Math.floor((t-b[1])/b.sp))),list=b.bk[j],r=!1;for(let q=0;q<list.length;q++){let i=list[q],a=i-1<0?n.length-1:i-1,o=n[i],s=n[a],c=o[0],l=o[1],u=s[0],d=s[1];l>t!=d>t&&e<(u-c)*(t-l)/(d-l)+c&&(r=!r)}return r}let r=!1;for(let i=0,a=n.length-1;i<n.length;a=i++){let o=n[i],s=n[a],c=o[0],l=o[1],u=s[0],d=s[1];l>t!=d>t&&e<(u-c)*(t-l)/(d-l)+c&&(r=!r)}return r}`);

// ---------- vehicle.js V ----------
patch('vehicle.js', 'pip-buckets',
`function V(e,t,n){let b=n.__pipbb;if(b===void 0||b.len!==n.length){let x0=1/0,z0=1/0,x1=-1/0,z1=-1/0;for(let i=0;i<n.length;i++){let q=n[i],x=q[0],z=q[1];x<x0&&(x0=x),x>x1&&(x1=x),z<z0&&(z0=z),z>z1&&(z1=z)}b=[x0,z0,x1,z1],b.len=n.length;try{n.__pipbb=b}catch{}}if(e<b[0]||e>b[2]||t<b[1]||t>b[3])return!1;let r=!1;for(let i=0,a=n.length-1;i<n.length;a=i++){let[o,s]=n[i],[c,l]=n[a];s>t!=l>t&&e<(c-o)*(t-s)/(l-s)+o&&(r=!r)}return r}`,
`function V(e,t,n){let b=n.__pipbb;if(b===void 0||b.len!==n.length){let x0=1/0,z0=1/0,x1=-1/0,z1=-1/0;for(let i=0;i<n.length;i++){let q=n[i],x=q[0],z=q[1];x<x0&&(x0=x),x>x1&&(x1=x),z<z0&&(z0=z),z>z1&&(z1=z)}b=[x0,z0,x1,z1],b.len=n.length,b.bk=null;try{n.__pipbb=b}catch{}}` + BUCKET_SNIPPET + `if(e<b[0]||e>b[2]||t<b[1]||t>b[3])return!1;if(b.bk){let j=Math.max(0,Math.min(b.B-1,Math.floor((t-b[1])/b.sp))),list=b.bk[j],r=!1;for(let q=0;q<list.length;q++){let i=list[q],a=i-1<0?n.length-1:i-1,o=n[i],s=n[a],c=o[0],l=o[1],u=s[0],d=s[1];l>t!=d>t&&e<(u-c)*(t-l)/(d-l)+c&&(r=!r)}return r}let r=!1;for(let i=0,a=n.length-1;i<n.length;a=i++){let[o,s]=n[i],[c,l]=n[a];s>t!=l>t&&e<(c-o)*(t-s)/(l-s)+o&&(r=!r)}return r}`);

for (const f of ['map.js', 'vehicle.js']) {
  try { execSync('node --check vendor/' + f, { stdio: 'pipe' }); console.log('syntax OK:', f); }
  catch (e) { console.error('SYNTAX FAIL:', f, String(e.stderr).slice(0, 400)); process.exit(1); }
}
console.log('bucket patches applied');
