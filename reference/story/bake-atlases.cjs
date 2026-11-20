// Capture the freshly painted atlas canvases + hashes from _bake.html?atlases=1.
// Saves PNGs (decoded to raw RGBA via sharp) + hashes.json into textures/atlas/_rebake/.
const { chromium } = require('playwright-core');
const fs = require('fs');
const path = require('path');
const sharp = require(path.resolve('node_modules/.pnpm/sharp@0.34.5/node_modules/sharp'));

(async () => {
  const outDir = path.join('textures', 'atlas', '_rebake');
  fs.mkdirSync(outDir, { recursive: true });

  const b = await chromium.launch({ channel: 'msedge', headless: true });
  const p = await b.newPage({ viewport: { width: 1280, height: 720 } });
  const errs = [];
  p.on('pageerror', (e) => errs.push(String(e).slice(0, 200)));
  p.on('console', (m) => { if (m.type() === 'error' || /atlas|bake/.test(m.text())) console.log('[page]', m.type(), m.text().slice(0, 200)); });

  await p.goto('http://localhost:5173/_bake.html?atlases=1', { waitUntil: 'commit', timeout: 60000 });
  await p.waitForFunction('document.title === "bake-ready" || document.title === "bake-failed"', null, { timeout: 300000 });
  if ((await p.title()) === 'bake-failed') {
    console.log('BAKE FAILED:', await p.evaluate(() => window.__bakeError));
    await b.close(); process.exit(2);
  }

  const atlas = await p.evaluate(() => window.__atlas);
  console.log('hashes:', JSON.stringify(atlas));

  for (const name of ['city', 'lmsign', 't2sign', 'decal', 'foliage']) {
    const png = await p.evaluate((n) => window.__atlasPng(n), name);
    const pngBuf = Buffer.from(png.split(',')[1], 'base64');
    fs.writeFileSync(path.join(outDir, name + '.png'), pngBuf);
    const raw = await sharp(pngBuf).ensureAlpha().raw().toBuffer();
    fs.writeFileSync(path.join(outDir, name + '.rgba'), raw);
    console.log('saved', name, raw.length, 'bytes rgba,', atlas[name].w + 'x' + atlas[name].h, 'hash', atlas[name].hash);
  }

  try {
    const lf = await p.evaluate(() => window.__atlasRaw('leavesfar'));
    fs.writeFileSync(path.join(outDir, 'leavesfar.rgba'), Buffer.from(lf, 'base64'));
    console.log('saved leavesfar.rgba,', atlas.leavesfar.w + 'x' + atlas.leavesfar.h, 'hash', atlas.leavesfar.hash);
  } catch (e) { console.log('leavesfar raw failed:', String(e).slice(0, 140)); }

  fs.writeFileSync(path.join(outDir, 'hashes.json'), JSON.stringify(atlas, null, 2));
  console.log('pageerrors:', errs.length ? errs.join(' | ') : 'none');
  await b.close();
  process.exit(errs.length ? 3 : 0);
})().catch((e) => { console.error('FATAL', e); process.exit(1); });
