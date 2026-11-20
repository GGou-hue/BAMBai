// Perf patch: speed up the polygon hot loops that dominate boot (~340s of the
// ~575s profile). All changes are behavior-identical:
//   1. map.js F (point-in-polygon): cached bbox early-out.
//   2. vehicle.js B (signed distance to polygon): hypot -> sqrt of squared min.
//   3. vehicle.js V (point-in-polygon): cached bbox early-out.
//   4. city.js Cd (grass rasterizer): hoist poly + replace the per-cell
//      Math.min(...poly.map(...)) closure with a tight no-alloc loop.
//   5. city.js Cd: lake distance closure -> tight loop.
//   6. city.js tree/edge check `w`: cheap segment-bbox reject before V+hypot.
// Backups: reference/story/_bak/<file>.<name>.bak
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
  if (!s.includes(oldText)) {
    console.error('PATCH FAIL [' + name + '] oldText not found in ' + file);
    process.exit(1);
  }
  fs.writeFileSync(p, s.replace(oldText, newText));
  console.log('patched [' + name + '] ' + file);
}

// ---------- 1. map.js F: PIP with cached bbox ----------
patch('map.js', 'pip-bbox',
`function F(e,t,n){let r=!1;for(let i=0,a=n.length-1;i<n.length;a=i++){let o=n[i],s=n[a],c=o[0],l=o[1],u=s[0],d=s[1];l>t!=d>t&&e<(u-c)*(t-l)/(d-l)+c&&(r=!r)}return r}`,
`function F(e,t,n){let b=n.__pipbb;if(b===void 0||b.len!==n.length){let x0=1/0,z0=1/0,x1=-1/0,z1=-1/0;for(let i=0;i<n.length;i++){let q=n[i],x=q[0],z=q[1];x<x0&&(x0=x),x>x1&&(x1=x),z<z0&&(z0=z),z>z1&&(z1=z)}b=[x0,z0,x1,z1],b.len=n.length;try{n.__pipbb=b}catch{}}if(e<b[0]||e>b[2]||t<b[1]||t>b[3])return!1;let r=!1;for(let i=0,a=n.length-1;i<n.length;a=i++){let o=n[i],s=n[a],c=o[0],l=o[1],u=s[0],d=s[1];l>t!=d>t&&e<(u-c)*(t-l)/(d-l)+c&&(r=!r)}return r}`);

// ---------- 2. vehicle.js B: signed distance, hypot -> squared-min ----------
patch('vehicle.js', 'dist-sqrt',
`function B(e,t,n){let r=1/0;for(let i=0,a=n.length-1;i<n.length;a=i++){let[o,s]=n[a],[c,l]=n[i],u=c-o,d=l-s,f=u*u+d*d,p=f?Math.max(0,Math.min(1,((e-o)*u+(t-s)*d)/f)):0;r=Math.min(r,Math.hypot(e-o-u*p,t-s-d*p))}return V(e,t,n)?-r:r}`,
`function B(e,t,n){let r=1/0;for(let i=0,a=n.length-1;i<n.length;a=i++){let[o,s]=n[a],[c,l]=n[i],u=c-o,d=l-s,f=u*u+d*d,p=f?Math.max(0,Math.min(1,((e-o)*u+(t-s)*d)/f)):0,q=e-o-u*p,w=t-s-d*p,q2=q*q+w*w;q2<r&&(r=q2)}return V(e,t,n)?-Math.sqrt(r):Math.sqrt(r)}`);

// ---------- 3. vehicle.js V: PIP with cached bbox ----------
patch('vehicle.js', 'pip-bbox',
`function V(e,t,n){let r=!1;for(let i=0,a=n.length-1;i<n.length;a=i++){let[o,s]=n[i],[c,l]=n[a];s>t!=l>t&&e<(c-o)*(t-s)/(l-s)+o&&(r=!r)}return r}`,
`function V(e,t,n){let b=n.__pipbb;if(b===void 0||b.len!==n.length){let x0=1/0,z0=1/0,x1=-1/0,z1=-1/0;for(let i=0;i<n.length;i++){let q=n[i],x=q[0],z=q[1];x<x0&&(x0=x),x>x1&&(x1=x),z<z0&&(z0=z),z>z1&&(z1=z)}b=[x0,z0,x1,z1],b.len=n.length;try{n.__pipbb=b}catch{}}if(e<b[0]||e>b[2]||t<b[1]||t>b[3])return!1;let r=!1;for(let i=0,a=n.length-1;i<n.length;a=i++){let[o,s]=n[i],[c,l]=n[a];s>t!=l>t&&e<(c-o)*(t-s)/(l-s)+o&&(r=!r)}return r}`);

// ---------- 4. city.js Cd: hoist poly + tight block distance loop (merged) ----------
patch('city.js', 'cd-block',
`{let n=e.poly.map(e=>e[0]),r=e.poly.map(e=>e[1]),i=(t,n)=>Math.min(...e.poly.map((r,i)=>{let[a,o]=V(t,n,r,e.poly[(i+1)%e.poly.length]);return Math.hypot(a-t,o-n)}));for(let a=Math.floor(Math.min(...r));a<=Math.max(...r);a++)for(let r=Math.floor(Math.min(...n));r<=Math.max(...n);r++){let n=r+.5,o=a+.5;if(!H(n,o,e.poly))continue;if(t&&H(n,o,t)){v[0]++;continue}let s=i(n,o);if(s<1.2||e.track&&Math.abs(s-4.9)<1.5)v[1]++;else{`,
`{let n=e.poly.map(e=>e[0]),r=e.poly.map(e=>e[1]),_P=e.poly,_K=_P.length;for(let a=Math.floor(Math.min(...r));a<=Math.max(...r);a++)for(let r=Math.floor(Math.min(...n));r<=Math.max(...n);r++){let n=r+.5,o=a+.5;if(!H(n,o,e.poly))continue;if(t&&H(n,o,t)){v[0]++;continue}let _d2=1/0;for(let _j=0;_j<_K;_j++){let _p=_P[_j],_q=_P[_j+1<_K?_j+1:0],_dx=_q[0]-_p[0],_dy=_q[1]-_p[1],_f=_dx*_dx+_dy*_dy,_u=_f?((n-_p[0])*_dx+(o-_p[1])*_dy)/_f:0;_u=_u<0?0:_u>1?1:_u;let _ex=_p[0]+_dx*_u-n,_ey=_p[1]+_dy*_u-o,_dd=_ex*_ex+_ey*_ey;_dd<_d2&&(_d2=_dd)}let s=Math.sqrt(_d2);if(s<1.2||e.track&&Math.abs(s-4.9)<1.5)v[1]++;else{`);

// ---------- 5. city.js Cd: lake distance closure -> tight loop ----------
patch('city.js', 'cd-lake-dist',
`let g=Math.min(...n.poly.map((e,t)=>{let[r,i]=V(a,p,e,n.poly[(t+1)%n.poly.length]);return Math.hypot(r-a,i-p)})),_=t+`,
`let _g2=1/0,_LP=n.poly,_LK=_LP.length;for(let _j=0;_j<_LK;_j++){let _p=_LP[_j],_q=_LP[_j+1<_LK?_j+1:0],_dx=_q[0]-_p[0],_dy=_q[1]-_p[1],_f=_dx*_dx+_dy*_dy,_u=_f?((a-_p[0])*_dx+(p-_p[1])*_dy)/_f:0;_u=_u<0?0:_u>1?1:_u;let _ex=_p[0]+_dx*_u-a,_ey=_p[1]+_dy*_u-p,_dd=_ex*_ex+_ey*_ey;_dd<_g2&&(_g2=_dd)}let g=Math.sqrt(_g2),_=t+`);

// ---------- 6. city.js tree/edge check w: bbox reject ----------
patch('city.js', 'edge-bbox',
`w=(e,t)=>_.edges.some(n=>{let[r,i]=V(e,t,[C[n.a].x,C[n.a].z],[C[n.b].x,C[n.b].z]);return Math.hypot(r-e,i-t)<n.width/2+.5})`,
`w=(e,t)=>_.edges.some(n=>{let _a=C[n.a],_b=C[n.b],_h=n.width/2+.5;if(e<Math.min(_a.x,_b.x)-_h||e>Math.max(_a.x,_b.x)+_h||t<Math.min(_a.z,_b.z)-_h||t>Math.max(_a.z,_b.z)+_h)return!1;let[r,i]=V(e,t,[_a.x,_a.z],[_b.x,_b.z]);return Math.hypot(r-e,i-t)<_h})`);

for (const f of ['map.js', 'vehicle.js', 'city.js']) {
  try { execSync('node --check vendor/' + f, { stdio: 'pipe' }); console.log('syntax OK:', f); }
  catch (e) { console.error('SYNTAX FAIL:', f, String(e.stderr).slice(0, 400)); process.exit(1); }
}
console.log('all patches applied');
