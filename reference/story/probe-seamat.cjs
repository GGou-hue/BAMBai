// Probe 39: inspect sea material + lamp state live
const { chromium } = require('playwright-core');
const URL = process.env.PROBE_URL || 'http://localhost:5173/?who=arjun';
(async () => {
  const b = await chromium.launchPersistentContext('reference/story/.edge-profile', { channel: 'msedge', headless: true, viewport: { width: 1280, height: 720 } });
  const p = b.pages()[0] || await b.newPage();
  await p.goto(URL, { waitUntil: 'commit', timeout: 60000 });
  await p.waitForFunction('window.__game !== undefined', null, { timeout: 600000 });
  await p.waitForFunction(`!document.querySelector('.nu-screen.nu-loading')`, null, { timeout: 600000 }).catch(() => {});
  await p.waitForTimeout(2000);
  await p.evaluate(() => { (document.querySelector('[data-a=play]') || document.querySelector('.nu-play'))?.click(); });
  await p.waitForFunction('!!window.__game?.player', null, { timeout: 120000 }).catch(() => {});
  await p.waitForFunction('!window.__game.locked && !window.__game.paused', null, { timeout: 180000 }).catch(() => {});
  await p.waitForTimeout(800);
  await p.evaluate(() => {
    window.__probeToken = 1;
    setInterval(() => { const g = window.__game; if (g) { g.locked = false; g.paused = false; } }, 400);
  });
  await p.waitForFunction("!!document.querySelector('#nu-story-card')", null, { timeout: 60000 }).catch(() => {});
  await p.keyboard.press('Escape');
  await p.waitForFunction("!document.querySelector('#nu-story-card')", null, { timeout: 15000 }).catch(() => {});
  const info = await p.evaluate(() => {
    const g = window.__game, r = g.r;
    const sea = r.scene.getObjectByName('sea water');
    const lake = r.scene.getObjectByName('lake water');
    const dump = (m) => m ? { type: m.material.type, color: '#' + m.material.color?.getHexString(), roughness: m.material.roughness, metalness: m.material.metalness, emissive: m.material.emissive ? '#' + m.material.emissive.getHexString() : null, opacity: m.material.opacity, transparent: m.material.transparent, hasOnBeforeCompile: !!m.material.onBeforeCompile && String(m.material.onBeforeCompile).length > 5 } : null;
    const lamps = [];
    for (const o of r.scene.children) { if (o.isPointLight && o.color) lamps.push({ color: '#' + o.color.getHexString(), dist: o.distance, vis: o.visible, i: o.intensity }); if (lamps.length > 8) break; }
    return { sea: dump(sea), lake: dump(lake), tier: r.tier ?? r.quality, lampLights: r.lampLights?.map((l) => ({ vis: l.visible, i: l.intensity, dist: l.distance })), pointLightsInScene: lamps };
  });
  console.log(JSON.stringify(info, null, 1));
  await b.close();
})().catch(e => { console.error('FATAL', e); process.exit(1); });
