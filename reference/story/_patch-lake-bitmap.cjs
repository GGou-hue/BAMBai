// Lake section rewrite: replace 11.4M per-cell PIP calls with two scanline-filled
// bitmaps (exact same even-odd crossing semantics as H), keeping the windowed
// distance loop for the shore ring. Restores from bak first.
const fs = require('fs');

const p = 'vendor/city.js';
const bak = 'reference/story/_bak/city.js.cd-instr.bak';
fs.writeFileSync(p, fs.readFileSync(bak, 'utf8')); // reset to post-perf-patch state
let s = fs.readFileSync(p, 'utf8');

// The original lake section (post perf-patch state):
const oldSection =
`if(n){b=new Int8Array(u*d);let e=Q,t=n.waterY+.32,r=xe(n.poly,4.6),i=xe(n.poly,2.1),a=r.map(e=>e[0]),o=r.map(e=>e[1]);for(let s=Math.floor(Math.min(...o));s<=Math.max(...o);s++)for(let o=Math.floor(Math.min(...a));o<=Math.max(...a);o++){let a=o+.5,p=s+.5,m=o-c,h=s-l;if(m<0||h<0||m>=u||h>=d||!H(a,p,r)||H(a,p,i))continue;let _g2=1/0,_LP=n.poly,_LK=_LP.length;for(let _j=0;_j<_LK;_j++){let _p=_LP[_j],_q=_LP[_j+1<_LK?_j+1:0],_dx=_q[0]-_p[0],_dy=_q[1]-_p[1],_f=_dx*_dx+_dy*_dy,_u=_f?((a-_p[0])*_dx+(p-_p[1])*_dy)/_f:0;_u=_u<0?0:_u>1?1:_u;let _ex=_p[0]+_dx*_u-a,_ey=_p[1]+_dy*_u-p,_dd=_ex*_ex+_ey*_ey;_dd<_g2&&(_g2=_dd)}let g=Math.sqrt(_g2),_=t+Math.max(0,Math.min(1,(g-1.8)/3.2))*(e-t);f[h*u+m]=1,b[h*u+m]=Math.round((_-.18)*100),v[4]++}`;
if (!s.includes(oldSection)) { console.error('lake section not found'); process.exit(1); }

const newSection =
`if(n){b=new Int8Array(u*d);let e=Q,t=n.waterY+.32,r=xe(n.poly,4.6),i=xe(n.poly,2.1);{let _bR=new Uint8Array(u*d),_bI=new Uint8Array(u*d);let _scan=(P,dst)=>{let K=P.length,rows=Array.from({length:d},()=>[]);for(let j=0;j<K;j++){let p0=P[j],q0=P[j+1<K?j+1:0],yA=p0[1],yB=q0[1];if(yA===yB)continue;let yMin=Math.min(yA,yB),yMax=Math.max(yA,yB),s0=Math.max(l,Math.ceil(yMin-.5)),s1=Math.min(l+d-1,Math.ceil(yMax-.5)-1);for(let s2=s0;s2<=s1;s2++)rows[s2-l].push(j)}for(let h=0;h<d;h++){let tt=l+h+.5,list=rows[h];if(!list.length)continue;let xs=[];for(let q2=0;q2<list.length;q2++){let j=list[q2],p0=P[j],q0=P[j+1<K?j+1:0],c0=p0[0],l0=p0[1],u0=q0[0],d0=q0[1];l0>tt!=d0>tt&&xs.push((u0-c0)*(tt-l0)/(d0-l0)+c0)}if(xs.length<2)continue;xs.sort((A,B)=>A-B);for(let k=0;k+1<xs.length;k+=2){let m0=Math.max(0,Math.ceil(xs[k]-.5-c)),m1=Math.min(u-1,Math.ceil(xs[k+1]-.5-c)-1);for(let m=m0;m<=m1;m++)dst[h*u+m]=1}}};_scan(r,_bR);_scan(i,_bI);for(let h=0;h<d;h++){let rowB=h*u;for(let m=0;m<u;m++){if(!_bR[rowB+m]||_bI[rowB+m])continue;let a=m+c+.5,p=l+h+.5,_g2=1/0,_LP=n.poly,_LK=_LP.length;for(let _j=0;_j<_LK;_j++){let _p=_LP[_j],_q=_LP[_j+1<_LK?_j+1:0],_dx=_q[0]-_p[0],_dy=_q[1]-_p[1],_f=_dx*_dx+_dy*_dy,_u=_f?((a-_p[0])*_dx+(p-_p[1])*_dy)/_f:0;_u=_u<0?0:_u>1?1:_u;let _ex=_p[0]+_dx*_u-a,_ey=_p[1]+_dy*_u-p,_dd=_ex*_ex+_ey*_ey;_dd<_g2&&(_g2=_dd)}let g=Math.sqrt(_g2),_=t+Math.max(0,Math.min(1,(g-1.8)/3.2))*(e-t);f[rowB+m]=1,b[rowB+m]=Math.round((_-.18)*100),v[4]++}}}`;
s = s.replace(oldSection, newSection);
fs.writeFileSync(p, s);
console.log('lake bitmap patch applied');
