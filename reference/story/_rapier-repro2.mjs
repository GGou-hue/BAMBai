// Reproduce the game's double phys.init() race in Node.
import { readFileSync } from 'node:fs';
const wasmBytes = readFileSync('vendor/rapier_wasm3d_bg-Z_KLso_L.wasm');
const realFetch = globalThis.fetch;
globalThis.fetch = (url) => {
  if (String(url).endsWith('.wasm')) {
    return Promise.resolve(new Response(wasmBytes, { headers: { 'Content-Type': 'application/wasm' } }));
  }
  return realFetch(url);
};
const E = (await import('../../vendor/rapier.js')).default;
await E.init();

// --- Test A: remove a handle from an EMPTY world set ---
{
  const w1 = new E.World({ x: 0, y: -9.81, z: 0 });
  const w2 = new E.World({ x: 0, y: -9.81, z: 0 });
  const c1 = w1.createCollider(E.ColliderDesc.cuboid(2000, 1, 2000).setTranslation(0, -1, 0));
  console.log('A: w1 len', w1.colliders.len(), 'w2 len', w2.colliders.len());
  try {
    w2.removeCollider(c1, false); // wrong world!
    console.log('A: cross-world remove OK (?)');
  } catch (e) { console.log('A: TRAP cross-world remove:', e.message); }
}

// --- Test B: double-init race like game.js does ---
{
  let world = null, groundCol = null;
  const init = async () => {
    await Promise.resolve();           // mimic `await E.init()` boundary
    await new Promise(r => setTimeout(r, 1));
    world = new E.World({ x: 0, y: -9.81, z: 0 });
    world.timestep = 1 / 60;
    groundCol = world.createCollider(E.ColliderDesc.cuboid(2000, 1, 2000).setTranslation(0, -1, 0).setFriction(1));
    return world;
  };
  init().catch(() => {});              // fire-and-forget (game.js does this)
  await Promise.all([init()]);         // awaited second call
  console.log('B: world len', world.colliders.len(), 'groundCol handle', groundCol && groundCol.handle,
    'groundCol belongs to this world?', (() => { try { world.colliders.get(groundCol.handle); return true; } catch { return false; } })());
  try {
    world.removeCollider(groundCol, false);
    console.log('B: remove OK');
  } catch (e) { console.log('B: TRAP:', e.message); }
}
process.exit(0);
