// Encode the re-baked city + lmsign atlases as uncompressed KTX2
// (vkFormat 43 = R8G8B8A8_SRGB, full mip chain, rows bottom-up per KTX2 spec)
// and refresh textures/atlas/manifest.json with the new layout hashes.
const fs = require('fs');
const path = require('path');
const sharp = require(path.resolve('node_modules/.pnpm/sharp@0.34.5/node_modules/sharp'));

const DIR = 'textures/atlas';
const SRC = path.join(DIR, '_rebake');

const MAGIC = Buffer.from([0xAB, 0x4B, 0x54, 0x58, 0x20, 0x32, 0x30, 0xBB, 0x0D, 0x0A, 0x1A, 0x0A]);

function flipY(raw, w, h) {
  const rowLen = w * 4;
  const out = Buffer.alloc(raw.length);
  for (let y = 0; y < h; y++) {
    raw.copy(out, y * rowLen, (h - 1 - y) * rowLen, (h - y) * rowLen);
  }
  return out;
}

async function mipChain(rgba, w, h) {
  // level 0 is the (flipped) full image; each next level is half (floor, min 1)
  const levels = [{ data: rgba, w, h }];
  for (let i = 1; ; i++) {
    const mw = Math.max(1, w >> i), mh = Math.max(1, h >> i);
    if (mw === 1 && mh === 1 && levels[levels.length - 1].w === 1 && levels[levels.length - 1].h === 1) break;
    if (levels[levels.length - 1].w === 1 && levels[levels.length - 1].h === 1) break;
    const prev = levels[levels.length - 1];
    const data = await sharp(prev.data, { raw: { width: prev.w, height: prev.h, channels: 4 } })
      .resize(mw, mh, { kernel: 'lanczos3' })
      .raw().toBuffer();
    levels.push({ data, w: mw, h: mh });
    if (mw === 1 && mh === 1) break;
  }
  return levels;
}

function dfdRgba8Srgb() {
  // dfdTotalSize(u32) + descriptorBlock(88 bytes) = 92
  const b = Buffer.alloc(92);
  b.writeUInt32LE(92, 0);
  b.writeUInt16LE(0, 4);      // vendorId
  b.writeUInt16LE(0, 6);      // descriptorType
  b.writeUInt16LE(2, 8);      // versionNumber
  b.writeUInt16LE(88, 10);    // descriptorBlockSize (24 basic + 4*16 samples)
  b.writeUInt8(1, 12);        // colorModel: RGBSDA
  b.writeUInt8(1, 13);        // colorPrimaries: sRGB
  b.writeUInt8(2, 14);        // transferFunction: sRGB
  b.writeUInt8(0, 15);        // flags
  b.writeUInt8(0, 16); b.writeUInt8(0, 17); b.writeUInt8(0, 18); b.writeUInt8(0, 19); // texelBlockDimension
  b.writeUInt8(4, 20);        // bytesPlane[0] = 4
  for (let i = 1; i < 8; i++) b.writeUInt8(0, 20 + i);
  const chans = [0, 1, 2, 15]; // R, G, B, A
  for (let s = 0; s < 4; s++) {
    const o = 24 + s * 16;
    b.writeUInt16LE(s * 8, o);      // bitOffset
    b.writeUInt8(7, o + 2);         // bitLength (8 bits - 1)
    b.writeUInt8(chans[s], o + 3);  // channelType
    // samplePosition 4 bytes = 0
    b.writeUInt32LE(0, o + 8);      // sampleLower
    b.writeUInt32LE(255, o + 12);   // sampleUpper
  }
  return b;
}

function writeKtx2(file, w, h, levels) {
  const headerSize = 12 + 68;              // identifier + 17 u32-equivalents
  const levelIndexSize = levels.length * 24; // 3 x u64 per level
  const dfd = dfdRgba8Srgb();
  const dfdOffset = headerSize + levelIndexSize;
  // align level data to 16
  let dataOffset = dfdOffset + dfd.length;
  dataOffset = Math.ceil(dataOffset / 16) * 16;
  const total = dataOffset + levels.reduce((a, l) => a + l.data.length, 0);

  const buf = Buffer.alloc(total);
  MAGIC.copy(buf, 0);
  let o = 12;
  const u32 = (v) => { buf.writeUInt32LE(v, o); o += 4; };
  const u64 = (v) => { buf.writeBigUInt64LE(BigInt(v), o); o += 8; };
  u32(43);        // vkFormat R8G8B8A8_SRGB
  u32(1);         // typeSize
  u32(w); u32(h); u32(0);   // pixelWidth/Height/Depth
  u32(0);         // layerCount
  u32(1);         // faceCount
  u32(levels.length); // levelCount
  u32(0);         // supercompressionScheme
  u32(dfdOffset); u32(dfd.length); // dfd
  u32(0); u32(0);                  // keyValueData (empty)
  u64(0); u64(0);                  // supercompressionGlobalData (none)
  // level index
  let off = dataOffset;
  for (const l of levels) {
    u64(off); u64(l.data.length); u64(l.data.length);
    off += l.data.length;
  }
  if (o !== headerSize + levelIndexSize) throw new Error('header size mismatch: ' + o);
  dfd.copy(buf, dfdOffset);
  off = dataOffset;
  for (const l of levels) { l.data.copy(buf, off); off += l.data.length; }
  fs.writeFileSync(file, buf);
  console.log('wrote', file, (buf.length / 1048576).toFixed(1) + 'MB', levels.length + ' levels');
}

(async () => {
  const hashes = JSON.parse(fs.readFileSync(path.join(SRC, 'hashes.json'), 'utf8'));
  for (const name of ['city', 'lmsign']) {
    const { w, h } = hashes[name];
    const raw = fs.readFileSync(path.join(SRC, name + '.rgba'));
    if (raw.length !== w * h * 4) throw new Error(name + ' raw size mismatch');
    const flipped = flipY(raw, w, h);
    const levels = await mipChain(flipped, w, h);
    // sanity: loader expects max(1, w>>i) x max(1, h>>i)
    levels.forEach((l, i) => {
      if (l.w !== Math.max(1, w >> i) || l.h !== Math.max(1, h >> i)) throw new Error(name + ' mip ' + i + ' dims wrong');
    });
    writeKtx2(path.join(DIR, name + '.ktx2'), w, h, levels);
  }

  // refresh the manifest with the new layout hashes
  const manifest = JSON.parse(fs.readFileSync(path.join(DIR, 'manifest.json'), 'utf8'));
  manifest.city = hashes.city.hash;
  manifest.lmsign = hashes.lmsign.hash;
  delete manifest.city_px;   // dead metadata from the lost original bake script
  delete manifest.lmsign_px;
  fs.writeFileSync(path.join(DIR, 'manifest.json'), JSON.stringify(manifest, null, 1));
  console.log('manifest updated:', JSON.stringify(manifest));
})().catch((e) => { console.error('FATAL', e); process.exit(1); });
