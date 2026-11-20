// city.js round 2:
//   1. park anon m/g edge checks: segment-bbox reject (same as w)
//   2. park anon v distance closure: tight no-alloc loop (exact)
//   3. signal placement: prefilter nodes by squared distance before map/alloc
const fs = require('fs');
const { execSync } = require('child_process');

const p = 'vendor/city.js';
const bak = 'reference/story/_bak/city.js.preR2.bak';
if (!fs.existsSync(bak)) fs.writeFileSync(bak, fs.readFileSync(p, 'utf8'));
let s = fs.readFileSync(p, 'utf8');

function rep(name, oldText, newText) {
  if (s.includes(newText)) { console.log('skip ' + name); return; }
  if (!s.includes(oldText)) { console.error('FAIL ' + name); process.exit(1); }
  s = s.replace(oldText, newText);
  console.log('patched ' + name);
}

// 1+2. park anon m/g/v
rep('park-m-g-v',
`m=(e,t)=>p.some(n=>{let[r,i]=V(e,t,[C[n.a].x,C[n.a].z],[C[n.b].x,C[n.b].z]);return Math.hypot(r-e,i-t)<n.width/2}),g=(e,t)=>p.some(n=>{let[r,i]=V(e,t,[C[n.a].x,C[n.a].z],[C[n.b].x,C[n.b].z]);return Math.hypot(r-e,i-t)<n.width/2+5})&&fn(e,t)<.05;rr(r,a?[$n]:[],i?\`vacant\`:\`grass\`,16777215,.18,.08,(e,t)=>!a&&!!o?.(e,t)||m(e,t)||g(e,t));let v=(e,t)=>Math.min(...r.map((n,i)=>{let[a,o]=V(e,t,n,r[(i+1)%r.length]);return Math.hypot(a-e,o-t)})),`,
`m=(e,t)=>p.some(n=>{let _a=C[n.a],_b=C[n.b],_h=n.width/2;if(e<Math.min(_a.x,_b.x)-_h||e>Math.max(_a.x,_b.x)+_h||t<Math.min(_a.z,_b.z)-_h||t>Math.max(_a.z,_b.z)+_h)return!1;let[r,i]=V(e,t,[_a.x,_a.z],[_b.x,_b.z]);return Math.hypot(r-e,i-t)<_h}),g=(e,t)=>p.some(n=>{let _a=C[n.a],_b=C[n.b],_h=n.width/2+5;if(e<Math.min(_a.x,_b.x)-_h||e>Math.max(_a.x,_b.x)+_h||t<Math.min(_a.z,_b.z)-_h||t>Math.max(_a.z,_b.z)+_h)return!1;let[r,i]=V(e,t,[_a.x,_a.z],[_b.x,_b.z]);return Math.hypot(r-e,i-t)<_h})&&fn(e,t)<.05;rr(r,a?[$n]:[],i?\`vacant\`:\`grass\`,16777215,.18,.08,(e,t)=>!a&&!!o?.(e,t)||m(e,t)||g(e,t));let v=(e,t)=>{let _d2=1/0,_K=r.length;for(let _j=0;_j<_K;_j++){let _p=r[_j],_q=r[_j+1<_K?_j+1:0],_dx=_q[0]-_p[0],_dy=_q[1]-_p[1],_f=_dx*_dx+_dy*_dy,_u=_f?((e-_p[0])*_dx+(t-_p[1])*_dy)/_f:0;_u=_u<0?0:_u>1?1:_u;let _ex=_p[0]+_dx*_u-e,_ey=_p[1]+_dy*_u-t,_dd=_ex*_ex+_ey*_ey;_dd<_d2&&(_d2=_dd)}return Math.sqrt(_d2)},`);

// 3. signal placement prefilter
rep('signal-prefilter',
`let n=e.map((e,n)=>({k:e,i:n,d:Math.hypot(e.x-t.x,e.z-t.z)})).filter(e=>e.k.rank<=1&&e.d>9&&e.d<42&&e.i%30>=22&&e.i%30<=27&&s(e.k.x,e.k.z));n.sort((e,t)=>yl(e.i,9)-yl(t.i,9));`,
`let n=[];for(let _i=0;_i<e.length;_i++){let _k=e[_i],_dd=(_k.x-t.x)*(_k.x-t.x)+(_k.z-t.z)*(_k.z-t.z);if(_dd<=81||_dd>=1764||!(_k.rank<=1)||_i%30<22||_i%30>27||!s(_k.x,_k.z))continue;n.push({k:_k,i:_i,d:Math.sqrt(_dd)})}n.sort((e,t)=>yl(e.i,9)-yl(t.i,9));`);

fs.writeFileSync(p, s);
execSync('node --check vendor/city.js', { stdio: 'pipe' });
console.log('syntax OK');
