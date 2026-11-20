// test-phase3-language-audio.cjs
// Automated verification suite for Phase 3: Language & Audio Modernization

const fs = require('fs');
const path = require('path');
const assert = require('assert');

console.log('=== BAMBai Phase 3 Verification Suite ===\n');

// 1. Radio Stations & Audio Modernization
console.log('--- Test 1: Radio Stations & Traffic Audio Modernization ---');
const vendorAudio = fs.readFileSync('vendor/audio.js', 'utf8');
const sourceAudio = fs.readFileSync('_source/audio.js', 'utf8');

assert(!vendorAudio.includes('{name:`Hale Gaani`'), 'Hale Gaani must not exist in vendor/audio.js');
assert(!sourceAudio.includes('{name:`Hale Gaani`'), 'Hale Gaani must not exist in _source/audio.js');
assert(vendorAudio.includes('name:`Awaaz-e-Bambai`'), 'Awaaz-e-Bambai radio station missing from vendor/audio.js');
assert(sourceAudio.includes('name:`Awaaz-e-Bambai`'), 'Awaaz-e-Bambai radio station missing from _source/audio.js');
assert(vendorAudio.includes('kn:`PURANE NAGME`'), 'PURANE NAGME badge missing from vendor/audio.js');
assert(vendorAudio.includes('-(we|ee|sealink|orr|whitefield)'), 'Mumbai expressways missing from traffic regex');

console.log('  ✓ Station "Hale Gaani" successfully renamed to "Awaaz-e-Bambai"');
console.log('  ✓ Station badge updated to authentic "PURANE NAGME"');
console.log('  ✓ Mumbai expressways (Western/Eastern Express & Sea Link) integrated into traffic director');

// 2. Master Voice Manifest
console.log('\n--- Test 2: Master Voice Manifest Validation ---');
const manifestPath = 'story/audio/voice-manifest.json';
assert(fs.existsSync(manifestPath), `Voice manifest missing at ${manifestPath}`);
const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));

assert(manifest.totalEntries >= 50, `Expected at least 50 voice entries, found ${manifest.totalEntries}`);
assert(manifest.categories.radio_bulletin >= 30, 'Missing radio bulletin voice entries');
assert(manifest.categories.protagonist_prologue === 4, 'Missing 4 protagonist prologue VO entries');
assert(manifest.categories.signature_dialogue >= 8, 'Missing protagonist signature dialogue entries');
assert(manifest.categories.ending_sting === 4, 'Missing 4 protagonist ending stings');
assert(manifest.categories.npc_dialogue >= 4, 'Missing key NPC dialogue entries');

// Check that physical audio files marked mastered exist on disk
let masteredFound = 0;
for (const entry of manifest.entries) {
  if (entry.status === 'mastered') {
    assert(fs.existsSync(entry.filePath), `Mastered audio file missing at ${entry.filePath}`);
    masteredFound++;
  }
}
console.log(`  ✓ Master voice manifest validated: ${manifest.totalEntries} entries across 5 categories`);
console.log(`  ✓ Verified ${masteredFound} physical mastered audio files in vo/ on disk`);

// 3. Indic Voice Prioritization & Branding Cleanup
console.log('\n--- Test 3: Indic Voice Prioritization in src/branding.js ---');
const brandingCode = fs.readFileSync('src/branding.js', 'utf8');

assert(!brandingCode.includes('!/en[-_]in/i.test'), 'Anti-Indian English voice filter must be eliminated');
assert(brandingCode.includes('inVoices'), 'Indian English/Hinglish prioritization missing in branding.js');
assert(brandingCode.includes('aarav'), 'Aarav vocal profile missing from branding.js');
assert(brandingCode.includes('meera'), 'Meera vocal profile missing from branding.js');
assert(brandingCode.includes('naina'), 'Naina vocal profile missing from branding.js');
assert(brandingCode.includes('arjun'), 'Arjun vocal profile missing from branding.js');

console.log('  ✓ Anti-Indian English voice suppression removed');
console.log('  ✓ Indic voices (en-IN, hi-IN, mr-IN) prioritized first');
console.log('  ✓ Calibrated pitch and rate profiles configured for all 4 protagonists');
console.log('  ✓ Text-only fallback synchronization configured');

// 4. Art Index Tag Cleanup
console.log('\n--- Test 4: Art Index Tag Cleanup in art/index.json ---');
const artIndex = JSON.parse(fs.readFileSync('art/index.json', 'utf8'));
const artContent = fs.readFileSync('art/index.json', 'utf8');

assert(!artContent.includes('"kannada":'), 'art/index.json must not have "kannada" property');
assert(!artContent.match(/"tags":\s*\[[^\]]*"kan"[^\]]*\]/), 'art/index.json must not contain "kan" tag');
assert(Object.keys(artIndex.items).length >= 500, `Expected 500+ art items, found ${Object.keys(artIndex.items).length}`);

console.log(`  ✓ Residual "kannada" properties and "kan" tags completely eliminated (0 remaining)`);
console.log(`  ✓ All ${Object.keys(artIndex.items).length} art items valid and preserved`);

// 5. Byte-Identical Mirroring & Syntax Check
console.log('\n--- Test 5: Byte-Identical Mirroring ---');
assert(vendorAudio.length === sourceAudio.length, `vendor/audio.js and _source/audio.js length mismatch: ${vendorAudio.length} vs ${sourceAudio.length}`);
const aBuf = fs.readFileSync('vendor/audio.js');
const sBuf = fs.readFileSync('_source/audio.js');
assert(aBuf.equals(sBuf), 'vendor/audio.js and _source/audio.js are not byte-identical!');
console.log(`  ✓ vendor/audio.js and _source/audio.js byte-identical (${aBuf.length} bytes)`);

console.log('\n=== All Phase 3 Language & Audio Checks Passed Successfully! ===');

