// Minimal Node repro: does removing the first collider from a fresh Rapier
// world trap the same way the game's addGround does?
// Node can't fetch file:// URLs — serve the wasm bytes through a fake fetch.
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
console.log('rapier initialized');

const world = new E.World({ x: 0, y: -9.81, z: 0 });
world.timestep = 1 / 60;
world.mapNewSoftBodies = () => {};
world.colliders.unmapRemovedColliders = () => {};

const col = world.createCollider(E.ColliderDesc.cuboid(2000, 1, 2000).setTranslation(0, -1, 0).setFriction(1));
console.log('created collider, handle =', col.handle, 'set len =', world.colliders.len());

console.log('stepping once...');
world.step(new E.EventQueue(true));
console.log('stepped ok');

console.log('removing collider with wake=false ...');
try {
  world.removeCollider(col, false);
  console.log('removed OK');
} catch (e) {
  console.log('TRAP:', e.constructor.name, e.message);
  process.exit(2);
}
process.exit(0);
