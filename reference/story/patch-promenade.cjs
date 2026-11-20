const fs = require('fs');
const ANCHOR = 'seaMesh.name=`sea water`,seaMesh.receiveShadow=!0,seaMesh.matrixAutoUpdate=!1}let y=xe(e,8.5);';
const PROM = 'seaMesh.name=`sea water`,seaMesh.receiveShadow=!0,seaMesh.matrixAutoUpdate=!1}'
  + /* Marine Drive promenade (17 Nov) */ 'if(t.SEA&&t.BOUNDS){'
  // deck + parapet + rail, one 125 m tile at a time so geometry stays inside its chunk
  + 'let px=t.SEA.x1,sz0=t.SEA.z0,sz1=t.SEA.z1,deckC=12894390,wallC=11841702,railC=1842463,podC=11250603,'
  + 'ph=a=>{let s2=Math.imul(a^2654435761,2246822507);s2^=s2>>>13,s2=Math.imul(s2,3266489909),s2^=s2>>>16;return(s2>>>0)%1e3/1e3},bi=0,tz0=Math.floor(sz0/125)*125;'
  + 'for(let zz=tz0;zz<sz1;zz+=125){'
  + 'let a2=Math.max(zz,sz0),b2=Math.min(zz+125,sz1),len=b2-a2;if(len<8)continue;let ym=a2+len/2;'
  + 'A(px+18.5,ym).box(`concrete`,41,.4,len,deckC,{x:px+18.5,y:.1,z:ym},.015),R(px+18.5,ym,41,len,.4,0,-.1),'
  + 'A(px-1.6,ym).box(`concrete`,.7,.9,len,wallC,{x:px-1.6,y:.75,z:ym},.02),R(px-1.6,ym,.7,len,.9,0,.3),'
  + 'A(px-1.6,ym).box(`metal`,.95,.07,len,railC,{x:px-1.6,y:1.24,z:ym},.01)'
  + '}'
  // necklace lamp row on the promenade, arm facing the sea
  + 'for(let zz=sz0+18;zz<sz1;zz+=47){bi++;let lz=zz+ph(bi)*12-6,lx=px+4;'
  + 'z.hits($.make(lx,lz,.6,.6,0))||st(`streetLamp`,lx,lz,-Math.PI/2,{h:8.5},.3)||R(lx,lz,.35,.35,9,0,.3)}'
  // tetrapoda armour at the wall base
  + 'for(let zz=sz0+8;zz<sz1;zz+=36){bi++;let tz=zz+ph(bi)*22-11,tx=px-5.5+(ph(bi+7777)-.5)*3;'
  + 'for(let k2=0;k2<3;k2++)A(tx,tz).box(`concrete`,1.05,1.4,1.05,podC,{x:tx+(ph(bi*3+k2)-.5)*1.6,y:.4,z:tz+(ph(bi*5+k2)-.5)*1.6,ry:ph(bi*7+k2)*3.14},.04)}'
  // moored Koli skiffs tied up along the wall
  + 'for(let zz=sz0+140;zz<sz1;zz+=420){bi++;let bz=zz+ph(bi)*160-80,bx=px-13+(ph(bi+333)-.5)*3,'
  + 'br=[2252384,15328732,11777720,15254256][bi%4],bry=ph(bi+555)*6.28;'
  + 'fe(bx,bz,bry,a=>{a.box(`concrete`,1.3,.5,3.1,br,{y:.22},.03),a.box(`concrete`,.16,.44,3.25,br,{x:.64,y:.52},.03),'
  + 'a.box(`concrete`,.16,.44,3.25,br,{x:-.64,y:.52},.03),a.box(`concrete`,1.3,.07,3.1,14201978,{y:.53},.03),'
  + 'a.box(`concrete`,1.15,.08,.4,14201978,{y:.6,z:.8},.03),a.box(`concrete`,1.15,.08,.4,14201978,{y:.6,z:-.7},.03),'
  + 'a.box(`metal`,.06,1.7,.06,railC,{y:1.3,z:-1.15},.02)},.02)}}'
  + 'let y=xe(e,8.5);';

for (const f of ['vendor/city.js', '_source/city.js']) {
  let s = fs.readFileSync(f, 'utf8');
  if (!s.includes(ANCHOR)) { console.error(f, 'ANCHOR MISSING'); process.exit(1); }
  if (s.includes('Marine Drive promenade')) { console.log(f, 'already patched'); continue; }
  s = s.replace(ANCHOR, PROM);
  fs.writeFileSync(f, s, 'utf8');
  console.log(f, 'patched, new len', s.length);
}
