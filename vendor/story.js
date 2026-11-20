// S0 story-data layer: loads the four-protagonist campaign data (BAMBai-STORY-PHASES.md S0).
// Data-only: no gameplay behaviour. Consumed via ?story=1 debug hook until S2 wires it in.
import chars from '../story/characters.json';
import chapters from '../story/chapters.json';
import missions from '../story/missions.json';
import endings from '../story/endings.json';
import radio from '../story/radio.json';
// scenes are listed explicitly (vendor/ is served raw — no Vite glob transforms)
import sceneCh1File from '../story/dialogue/ch1-the-file.json';
import sceneCh2File from '../story/dialogue/ch2-paper-trails.json';
import sceneCh3File from '../story/dialogue/ch3-eleven-after-eleven.json';
import sceneCh4File from '../story/dialogue/ch4-the-harbour-doesnt-sleep.json';
import sceneCh5File from '../story/dialogue/ch5-the-match-fix.json';
import sceneCh6File from '../story/dialogue/ch6-the-harbour-war.json';
import sceneCh7File from '../story/dialogue/ch7-platform-six.json';
import sceneCh8File from '../story/dialogue/ch8-the-western-ledger.json';
import sceneCh9File from '../story/dialogue/ch9-the-burning-press.json';
import sceneCh10File from '../story/dialogue/ch10-the-other-side-of-the-city.json';
import sceneCh11File from '../story/dialogue/ch11-the-stay-order.json';
import sceneCh12File from '../story/dialogue/ch12-thane-the-invisible-border.json';
import sceneCh13File from '../story/dialogue/ch13-the-last-train-to-kalyan.json';
import sceneCh14File from '../story/dialogue/ch14-the-dombivli-files.json';
import sceneCh15File from '../story/dialogue/ch15-the-harbour-beyond.json';
import sceneCh16File from '../story/dialogue/ch16-internal-affairs.json';
import sceneCh17File from '../story/dialogue/ch17-the-family-man.json';
import sceneCh18File from '../story/dialogue/ch18-dead-drop.json';
import sceneCh19File from '../story/dialogue/ch19-the-city-on-record.json';
import sceneCh20File from '../story/dialogue/ch20-bambai.json';

const scenes = [
  sceneCh1File, sceneCh2File, sceneCh3File, sceneCh4File, sceneCh5File,
  sceneCh6File, sceneCh7File, sceneCh8File, sceneCh9File, sceneCh10File,
  sceneCh11File, sceneCh12File, sceneCh13File, sceneCh14File, sceneCh15File,
  sceneCh16File, sceneCh17File, sceneCh18File, sceneCh19File, sceneCh20File
];

const story = {
  version: 1,
  protagonists: chars.protagonists,
  npcs: chars.npcs,
  chapters: chapters.chapters,
  acts: chapters.acts,
  missions: missions.missions,
  endings: endings.endings,
  hiddenVariables: endings.hiddenVariables,
  radio: radio,
  scenes,
};

const byId = (arr) => Object.fromEntries(arr.map((x) => [x.id || x.sceneId, x]));
story.protagonistById = byId(story.protagonists);
story.npcById = byId(story.npcs);
story.missionById = byId(story.missions);
story.chapterByN = Object.fromEntries(story.chapters.map((c) => [c.n, c]));
story.missionsByChapter = (n) => story.missions.filter((m) => m.chapter === n);
story.missionsByProtagonist = (p) => story.missions.filter((m) => m.paths.includes(p));
story.sceneById = byId(scenes);
story.sceneByChapter = (n) => scenes.find((s) => s.chapter === n);

export default story;
export const loadStory = () => story;
