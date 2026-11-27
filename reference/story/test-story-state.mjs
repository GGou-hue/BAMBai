// test-story-state.mjs: verify story-state v2 migration, multi-slot isolation,
// idempotence, and the decision matrix ending calculator.
import fs from 'fs';

// Helper to evaluate story-state in an isolated module environment
const storyCode = fs.readFileSync('vendor/story.js', 'utf8')
  .replace(/import chars from '\.\.\/story\/characters\.json';/, 'const chars = JSON.parse(fs.readFileSync("story/characters.json", "utf8"));')
  .replace(/import chapters from '\.\.\/story\/chapters\.json';/, 'const chapters = JSON.parse(fs.readFileSync("story/chapters.json", "utf8"));')
  .replace(/import missions from '\.\.\/story\/missions\.json';/, 'const missions = JSON.parse(fs.readFileSync("story/missions.json", "utf8"));')
  .replace(/import endings from '\.\.\/story\/endings\.json';/, 'const endings = JSON.parse(fs.readFileSync("story/endings.json", "utf8"));')
  .replace(/import radio from '\.\.\/story\/radio\.json';/, 'const radio = JSON.parse(fs.readFileSync("story/radio.json", "utf8"));')
  .replace(/import sceneCh1File from '\.\.\/story\/dialogue\/ch1-the-file\.json';/, 'const sceneCh1File = JSON.parse(fs.readFileSync("story/dialogue/ch1-the-file.json", "utf8"));');

const stateCode = fs.readFileSync('vendor/story-state.js', 'utf8')
  .replace(/import story from '\.\/story\.js';/, '// mock story')
  .replace(/import act1Bulletins from '\.\.\/story\/radio\/bulletins-act1\.json';/, 'const act1Bulletins = JSON.parse(fs.readFileSync("story/radio/bulletins-act1.json", "utf8"));')
  .replace(/import act2Bulletins from '\.\.\/story\/radio\/bulletins-act2\.json';/, 'const act2Bulletins = JSON.parse(fs.readFileSync("story/radio/bulletins-act2.json", "utf8"));');

// Build combined sandbox
const wrapped = `
const fs = require('fs');
${storyCode.replace(/export default story;[\s\S]*$/, '')}
${stateCode.replace(/export default storyState;[\s\S]*$/, '')}

const assert = (cond, msg) => { if (!cond) throw new Error('FAIL: ' + msg); };

console.log('--- Test 1: Fresh v2 state & 4 slots ---');
const fresh = storyState.fresh('aarav');
assert(fresh.v === 2, 'fresh.v is 2');
assert(fresh.activeSlot === 'aarav', 'activeSlot is aarav');
assert(fresh.slots.aarav && fresh.slots.arjun && fresh.slots.naina && fresh.slots.meera, 'all 4 slots exist');
assert(fresh.slots.aarav.world.cricketSeason2 === false, 'cricketSeason2 preserved');

console.log('--- Test 2: v1 -> v2 migration ---');
const mockGame = {
  story: {
    save: {
      storyExt: {
        v: 1,
        who: 'arjun',
        chapter: 4,
        done: ['last-delivery', 'the-copy'],
        vars: { evidence: 20, trust: 30, loyalty: 10, compromise: 5 },
        world: { pressBurnt: true }
      }
    },
    persist: () => {}
  }
};
storyState.attach(mockGame, 'arjun');
assert(storyState.root.v === 2, 'migrated to v2');
assert(storyState.state.chapter === 4, 'chapter preserved');
assert(storyState.state.done.length === 2, 'done missions preserved');
assert(storyState.state.vars.evidence === 20, 'vars preserved');
assert(storyState.state.world.pressBurnt === true, 'world flags preserved');
assert(storyState.root.slots.aarav.chapter === 1, 'other slots initialized clean');

console.log('--- Test 3: Multi-slot isolation ---');
storyState.switchSlot('naina');
assert(storyState.root.activeSlot === 'naina', 'active slot switched to naina');
assert(storyState.state.who === 'naina', 'state points to naina');
assert(storyState.state.chapter === 1, 'naina chapter is 1');
storyState.completeMission('chain-of-custody');
assert(storyState.state.done.includes('chain-of-custody'), 'naina has mission done');
// Switch back to arjun
storyState.switchSlot('arjun');
assert(storyState.state.chapter === 4, 'arjun chapter is still 4');
assert(!storyState.state.done.includes('chain-of-custody'), 'arjun did not get naina mission');

console.log('--- Test 4: Idempotent mission completion ---');
const r1 = storyState.completeMission('peg-truck');
assert(!r1.alreadyDone, 'first completion is not alreadyDone');
const r2 = storyState.completeMission('peg-truck');
assert(r2.alreadyDone, 'second completion is marked alreadyDone');

console.log('--- Test 5: Decision Matrix Endings ---');
// 5.1 Profile A: High trust & journalism -> The Paper
storyState.state.who = 'naina';
storyState.state.vars = { evidence: 40, trust: 65, loyalty: 10, compromise: 10 };
mockGame.story.save.bonds = { Kavya: 3, Leela: 2 };
let end = storyState.ending();
console.log('5.1 The Paper ending:', end.id, end.scores.map(s => s.id + ':' + s.score).join(', '));
assert(end.id === 'the-paper', 'Profile A wins The Paper');

// 5.2 Profile B: High loyalty & official Crime Branch procedure -> The Badge
storyState.state.who = 'aarav';
storyState.state.vars = { evidence: 55, trust: 20, loyalty: 65, compromise: 10 };
mockGame.story.save.bonds = { Pradhan: 3 };
end = storyState.ending();
console.log('5.2 The Badge ending:', end.id, end.scores.map(s => s.id + ':' + s.score).join(', '));
assert(end.id === 'the-badge', 'Profile B wins The Badge');

// 5.3 Profile C: High compromise & deals with Putta -> The Empire
storyState.state.who = 'arjun';
storyState.state.vars = { evidence: 15, trust: 10, loyalty: 5, compromise: 70 };
mockGame.story.save.bonds = { Putta: 4, Firoz: 2 };
end = storyState.ending();
console.log('5.3 The Empire ending:', end.id, end.scores.map(s => s.id + ':' + s.score).join(', '));
assert(end.id === 'the-empire', 'Profile C wins The Empire');

// 5.4 Profile D: Total scorched earth corruption collapse -> The Rakshasa
storyState.state.who = 'meera';
storyState.state.vars = { evidence: 70, trust: 10, loyalty: 5, compromise: 65 };
storyState.state.world = { pressBurnt: true, accountFrozen: true, caseReassigned: true };
end = storyState.ending();
console.log('5.4 The Rakshasa ending:', end.id, end.scores.map(s => s.id + ':' + s.score).join(', '));
assert(end.id === 'the-rakshasa', 'Profile D wins The Rakshasa');

console.log('>>> ALL STORY-STATE V2 TESTS PASSED! <<<');
`;

const runnerPath = 'reference/story/_test-runner.cjs';
fs.writeFileSync(runnerPath, wrapped);
try {
  import('./_test-runner.cjs');
} finally {
  if (fs.existsSync(runnerPath)) fs.unlinkSync(runnerPath);
}
