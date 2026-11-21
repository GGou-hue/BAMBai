// Patch: radio dayparting — station synth songs vary by hour
// (morning mohanam, day as-authored, evening kalyani, night shubhapantuvarali + lofi + slower)
const fs = require('fs');
for (const f of ['_source/audio.js', 'vendor/audio.js']) {
  let s = fs.readFileSync(f, 'utf8');
  if (s.includes('dpSong')) { console.log(f, 'already patched'); continue; }

  // 1. insert dpSong after the $n array definition
  const k = s.indexOf('$n=[{bpm:124');
  if (k === -1) { console.error(f, '$n anchor missing'); process.exit(1); }
  const end = s.indexOf('];', k);
  const insertAt = end + 2;
  const dp = `function dpSong(e,h){let t=((h%24)+24)%24,n=1,r=e.scale,a=e.fx;if(t>=22||t<5){n=.82,r=Yn.shubhapantuvarali,a=a??\`lofi\`}else if(t<9){n=.92,r=Yn.mohanam}else if(t>=17){n=1.04,r=Yn.kalyani}else return e;return Object.assign({},e,{bpm:Math.round(e.bpm*n),scale:r,fx:a,dp:t>=22||t<5?\`night\`:t<9?\`morning\`:\`evening\`})}try{window.__radioDaypart=(i,h)=>dpSong($n[i],h)}catch(e){}`;
  s = s.slice(0, insertAt) + dp + s.slice(insertAt);

  // 2. station-switch call site
  const c1 = 'rr(e,$n[t],e.radio,t)';
  if (!s.includes(c1)) { console.error(f, 'call site 1 missing'); process.exit(1); }
  s = s.split(c1).join('rr(e,dpSong($n[t],C.scene.hour),e.radio,t)');

  // 3. resume-after-interrupt call site
  const c2 = 'rr(e,$n[e.station],e.radio,e.station)';
  if (!s.includes(c2)) { console.error(f, 'call site 2 missing'); process.exit(1); }
  s = s.split(c2).join('rr(e,dpSong($n[e.station],C.scene.hour),e.radio,e.station)');

  fs.writeFileSync(f, s);
  console.log(f, 'patched (' + s.length + ' bytes)');
}
