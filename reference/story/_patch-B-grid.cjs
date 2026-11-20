// vehicle.js B: exact nearest-distance-to-polygon via a cached uniform grid over
// the polygon's edges. Spiral from the query cell with a sound early-termination
// bound (only when the query cell lies inside the grid); otherwise the whole grid
// is scanned (never slower than the old full loop). Output identical.
const fs = require('fs');

const p = 'vendor/vehicle.js';
const bak = 'reference/story/_bak/vehicle.js.preBgrid.bak';
if (!fs.existsSync(bak)) fs.writeFileSync(bak, fs.readFileSync(p, 'utf8'));
let s = fs.readFileSync(p, 'utf8');

const oldB = `function B(e,t,n){let r=1/0;for(let i=0,a=n.length-1;i<n.length;a=i++){let[o,s]=n[a],[c,l]=n[i],u=c-o,d=l-s,f=u*u+d*d,p=f?Math.max(0,Math.min(1,((e-o)*u+(t-s)*d)/f)):0,q=e-o-u*p,w=t-s-d*p,q2=q*q+w*w;q2<r&&(r=q2)}return V(e,t,n)?-Math.sqrt(r):Math.sqrt(r)}`;
if (s.includes(newBSeen())) { console.log('skip: B grid already applied'); process.exit(0); }
function newBSeen() { return 'n.__bg'; }
if (!s.includes(oldB)) { console.error('B not found (current form)'); process.exit(1); }

const newB = `function B(e,t,n){let g=n.__bg;if(g===void 0||g.len!==n.length){let x0=1/0,z0=1/0,x1=-1/0,z1=-1/0;for(let i=0;i<n.length;i++){let q=n[i],x=q[0],z=q[1];x<x0&&(x0=x),x>x1&&(x1=x),z<z0&&(z0=z),z>z1&&(z1=z)}let cs=Math.max(.5,Math.sqrt((x1-x0)*(z1-z0)/Math.max(1,n.length))),gw=Math.ceil((x1-x0)/cs)+1,gh=Math.ceil((z1-z0)/cs)+1,cells=Array.from({length:gw*gh},()=>[]);for(let i=0,a=n.length-1;i<n.length;a=i++){let p0=n[i],q0=n[a],cx0=Math.max(0,Math.floor((Math.min(p0[0],q0[0])-x0)/cs)),cx1=Math.min(gw-1,Math.floor((Math.max(p0[0],q0[0])-x0)/cs)),cz0=Math.max(0,Math.floor((Math.min(p0[1],q0[1])-z0)/cs)),cz1=Math.min(gh-1,Math.floor((Math.max(p0[1],q0[1])-z0)/cs));for(let z2=cz0;z2<=cz1;z2++)for(let x2=cx0;x2<=cx1;x2++)cells[z2*gw+x2].push(i)}g={len:n.length,x0,z0,cs,gw,gh,cells};try{n.__bg=g}catch{}}let{x0,z0,cs,gw,gh,cells}=g,csw=cs*cs,fx=Math.floor((e-x0)/cs),fz=Math.floor((t-z0)/cs),inside=fx>=0&&fx<gw&&fz>=0&&fz<gh,best2=1/0,edge=(X,Z)=>{if(X<0||X>=gw||Z<0||Z>=gh)return;let list=cells[Z*gw+X];for(let q2=0;q2<list.length;q2++){let _j=list[q2],A=_j===0?n[n.length-1]:n[_j-1],B2=n[_j],ax=A[0],az=A[1],bx=B2[0],bz=B2[1],dx=bx-ax,dz=bz-az,f2=dx*dx+dz*dz,u=f2?((e-ax)*dx+(t-az)*dz)/f2:0;u=u<0?0:u>1?1:u;let ex=ax+dx*u-e,ey=az+dz*u-t,dd=ex*ex+ey*ey;dd<best2&&(best2=dd)}};let cx=fx<0?0:fx>=gw?gw-1:fx,cz=fz<0?0:fz>=gh?gh-1:fz;for(let ring=0;;ring++){if(ring>0&&inside&&(ring-1)*(ring-1)*csw>=best2)break;let X0=Math.max(0,cx-ring),X1=Math.min(gw-1,cx+ring),Z0=Math.max(0,cz-ring),Z1=Math.min(gh-1,cz+ring);if(ring>0&&X0===0&&X1===gw-1&&Z0===0&&Z1===gh-1&&ring>Math.max(cx,gw-1-cx,cz,gh-1-cz))break;for(let X=X0;X<=X1;X++)edge(X,Z0),edge(X,Z1);for(let Z=Z0+1;Z<Z1;Z++)edge(X0,Z),edge(X1,Z);if(X0===0&&X1===gw-1&&Z0===0&&Z1===gh-1)break}let r=Math.sqrt(best2);return V(e,t,n)?-r:r}`;
s = s.replace(oldB, newB);
fs.writeFileSync(p, s);
console.log('B grid patch applied');
