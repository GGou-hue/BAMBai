// diag4: dump the story save + begin() branch state for arjun
const { chromium } = require('playwright-core');
(async () => {
  const b = await chromium.launchPersistentContext('reference/story/.edge-profile5', { channel: 'msedge', headless: true, viewport: { width: 800, height: 450 } });
  const p = b.pages()[0] || await b.newPage();
  const t0 = Date.now();
  const log = (s) => console.log('[' + Math.round((Date.now() - t0) / 1000) + 's] ' + s);
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  await p.goto('http://localhost:5173/?who=arjun', { waitUntil: 'commit', timeout: 60000 });
  for (let i = 0; i < 80; i++) {
    await sleep(2500);
    await p.evaluate(() => {
      const g = window.__game;
      if (g && g.player) (document.querySelector('[data-a=play]') || document.querySelector('.nu-play'))?.click();
      document.querySelector('#nu-story-card')?.click();
    });
    if (await p.evaluate(() => window.__ready === true)) { log('ready @' + (i + 1) * 2.5 + 's'); break; }
  }
  await sleep(8000);
  const st = await p.evaluate(() => {
    const g = window.__game, s = g?.story;
    const save = s?.save ?? {};
    return {
      save: {
        next: save.next, money: save.money, opened: save.opened,
        cp: save.cp ? { id: save.cp.id, n: save.cp.n, pos: save.cp.pos } : null,
        pos: save.pos || null,
        slot: save.storyExt?.activeSlot ?? null,
      },
      cur: s?.current?.id ?? null, step: s?.step ?? null,
      pos: g?.playerPos ? { x: +g.playerPos.x.toFixed(0), z: +g.playerPos.z.toFixed(0) } : null,
      hour: g?.weather?.hour ?? null,
      opening: !!window.__opening,
    };
  });
  log(JSON.stringify(st));
  await b.close();
})().catch(e => { console.error('FATAL', String(e).slice(0, 300)); process.exit(1); });
