// Lake distance loop: build y-buckets ONCE before the cell loop (function-scoped
// vars), then per cell query only a +/-5m window. The shore blend saturates at
// g>=5.0, so skipping far edges is output-identical.
const fs = require('fs');

const p = 'vendor/city.js';
const bak = 'reference/story/_bak/city.js.cd-instr.bak';
fs.writeFileSync(p, fs.readFileSync(bak, 'utf8')); // restore pre-instrumentation (has perf patches)
console.log('instrumentation reverted');

let s = fs.readFileSync(p, 'utf8');

// 1. hoist bucket construction before the lake cell loop
const hoistAnchor = `let e=Q,t=n.waterY+.32,r=xe(n.poly,4.6),i=xe(n.poly,2.1),a=r.map(e=>e[0]),o=r.map(e=>e[1]);for(let s=Math.floor(Math.min(...o));s<=Math.max(...o);s++)`;
if (!s.includes(hoistAnchor)) { console.error('hoist anchor not found'); process.exit(1); }
const hoistRep =
`let e=Q,t=n.waterY+.32,r=xe(n.poly,4.6),i=xe(n.poly,2.1),a=r.map(e=>e[0]),o=r.map(e=>e[1]);var _lpk=n.poly,_lk=_lpk.length,_ly0=1/0,_ly1=-1/0;for(let _j=0;_j<_lk;_j++){let _y=_lpk[_j][1];_y<_ly0&&(_ly0=_y),_y>_ly1&&(_ly1=_y)}var _lb=Math.max(16,Math.min(512,_lk>>1)),_lsp=(_ly1-_ly0)/_lb||1,_lbk=Array.from({length:_lb},()=>[]);for(let _j=0;_j<_lk;_j++){let _p=_lpk[_j],_q=_lpk[_j+1<_lk?_j+1:0],_a=Math.min(_p[1],_q[1]),_b2=Math.max(_p[1],_q[1]),_j0=Math.max(0,Math.floor((_a-_ly0)/_lsp)),_j1=Math.min(_lb-1,Math.floor((_b2-_ly0)/_lsp));for(let _k=_j0;_k<=_j1;_k++)_lbk[_k].push(_j)}for(let s=Math.floor(Math.min(...o));s<=Math.max(...o);s++)`;
s = s.replace(hoistAnchor, hoistRep);

// 2. per-cell: window query over the prebuilt buckets
const oldLoop =
`let _g2=1/0,_LP=n.poly,_LK=_LP.length;for(let _j=0;_j<_LK;_j++){let _p=_LP[_j],_q=_LP[_j+1<_LK?_j+1:0],_dx=_q[0]-_p[0],_dy=_q[1]-_p[1],_f=_dx*_dx+_dy*_dy,_u=_f?((a-_p[0])*_dx+(p-_p[1])*_dy)/_f:0;_u=_u<0?0:_u>1?1:_u;let _ex=_p[0]+_dx*_u-a,_ey=_p[1]+_dy*_u-p,_dd=_ex*_ex+_ey*_ey;_dd<_g2&&(_g2=_dd)}let g=Math.sqrt(_g2),_=t+`;
if (!s.includes(oldLoop)) { console.error('lake loop not found'); process.exit(1); }
const newLoop =
`let _g2=1/0,_j0=Math.max(0,Math.floor((p-5-_ly0)/_lsp)),_j1=Math.min(_lb-1,Math.floor((p+5-_ly0)/_lsp));for(let _jb=_j0;_jb<=_j1;_jb++){let _list=_lbk[_jb];for(let _q2=0;_q2<_list.length;_q2++){let _j=_list[_q2],_p=_lpk[_j],_q=_lpk[_j+1<_lk?_j+1:0],_dx=_q[0]-_p[0],_dy=_q[1]-_p[1],_f=_dx*_dx+_dy*_dy,_u=_f?((a-_p[0])*_dx+(p-_p[1])*_dy)/_f:0;_u=_u<0?0:_u>1?1:_u;let _ex=_p[0]+_dx*_u-a,_ey=_p[1]+_dy*_u-p,_dd=_ex*_ex+_ey*_ey;_dd<_g2&&(_g2=_dd)}}_g2>25&&(_g2=25);let g=Math.sqrt(_g2),_=t+`;
s = s.replace(oldLoop, newLoop);

fs.writeFileSync(p, s);
console.log('lake window patch applied');
