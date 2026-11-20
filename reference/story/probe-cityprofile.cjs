// Profile the city build with the CDP JS profiler to find where the ~415s goes.
const { chromium } = require('playwright-core');
const fs = require('fs');

(async () => {
  const b = await chromium.launch({ channel: 'msedge', headless: true });
  const p = await b.newPage({ viewport: { width: 1280, height: 720 } });
  const t0 = Date.now();
  const at = () => '[' + Math.round((Date.now() - t0) / 1000) + 's]';
  p.on('pageerror', (e) => console.log(at(), 'PAGEERROR:', String(e).slice(0, 300)));
  p.on('console', (m) => { if (/city|atlas|physics|trace/.test(m.text())) console.log(at(), 'console:', m.text().slice(0, 180)); });

  const cdp = await p.context().newCDPSession(p);
  await cdp.send('Profiler.enable');
  await cdp.send('Profiler.setSamplingInterval', { interval: 1000 }); // 1ms
  await cdp.send('Profiler.start');

  await p.goto('http://localhost:5173/', { waitUntil: 'commit', timeout: 60000 });

  // wait until the city phase time is recorded (Kr done) — poll __boot.city
  let city = 0;
  for (let i = 0; i < 400; i++) { // up to 20 min
    await p.waitForTimeout(3000);
    try { city = await p.evaluate(() => (window.__boot && window.__boot.city) || 0); } catch {}
    if (city > 0) break;
    if (i % 20 === 19) console.log(at(), 'city still building...');
  }
  console.log(at(), 'city phase recorded:', city, 'ms');

  const { profile } = await cdp.send('Profiler.stop');
  fs.writeFileSync('reference/story/_city-profile.json', JSON.stringify(profile));
  console.log(at(), 'profile saved,', profile.nodes.length, 'nodes,', profile.samples.length, 'samples');
  await b.close();
})().catch((e) => { console.error('FATAL', e); process.exit(1); });
