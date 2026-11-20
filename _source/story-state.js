// S3 story-state layer: mission graph progress, hidden variables, evidence,
// chapter->bulletin hook. Persists inside the game's own save (save.storyExt)
// — menus.js Mt() spreads the whole save object, so extra fields round-trip.
// Engine-facing: window.__storyState (the engine's own manager stays __story).
import story from './story.js';
import act1Bulletins from '../story/radio/bulletins-act1.json';
import act2Bulletins from '../story/radio/bulletins-act2.json';

const VARS = ['evidence', 'trust', 'loyalty', 'compromise'];
const VAR_LIMIT = 100;

// engine vg mission id -> story mission id (all 48 core missions + 9 parallel variants)
const ENGINE_MAP = {
  // Act I
  'body-at-backbay': 'body-at-backbay',
  'last-entry': 'last-entry',
  'dead-phone': 'dead-phone',
  'last-delivery': 'last-delivery',
  'the-white-shirt': 'the-white-shirt',
  'no-receipt': 'no-receipt',
  'chain-of-custody': 'chain-of-custody',
  'camera-zero': 'camera-zero',
  'authorised-access': 'authorised-access',
  'low-tide': 'low-tide',
  'the-drum': 'the-drum',
  'wrong-manifest': 'wrong-manifest',
  'the-copy': 'the-copy',
  'notice-period': 'notice-period',
  'eleven-tonight': 'eleven-tonight',
  'press-matter': 'press-matter',
  'peg-man': 'peg-man',
  'harbour-freight': 'harbour-freight',
  'bai-firoz': 'bai-firoz',
  'is-baar-night': 'is-baar-night',
  'three-strangers': 'three-strangers',

  // Act II
  'peg-truck': 'peg-truck',
  'night-net': 'night-net',
  'platform-six': 'platform-six',
  'rail-yard': 'rail-yard',
  'dock-ledger': 'dock-ledger',
  'western-ledger': 'western-ledger',
  'mill-town': 'mill-town',
  'the-burn': 'the-burn',
  'one-copy': 'one-copy',
  'freeze': 'freeze',
  'the-other-side': 'the-other-side',
  'no-case-number': 'no-case-number',

  // Act III
  'stay-order': 'stay-order',
  'the-leak': 'the-leak',
  'wagle-contract': 'wagle-contract',
  'mumbra-passage': 'mumbra-passage',
  'the-sample': 'the-sample',
  'platform-beyond': 'platform-beyond',
  'the-last-train': 'the-last-train',
  'midc-night-shift': 'midc-night-shift',
  'accident-report': 'accident-report',
  'the-witness-room': 'the-witness-room',
  'vashi-grid': 'vashi-grid',
  'belapur-papers': 'belapur-papers',

  // Act IV
  'internal-affairs': 'internal-affairs',
  'the-insider': 'the-insider',
  'the-empty-room': 'the-empty-room',
  'three-calls': 'three-calls',
  'panvel-manifest': 'panvel-manifest',
  'three-routes': 'three-routes',
  'the-container': 'the-container',
  'the-sting': 'the-sting',
  'puttas-crossing': 'puttas-crossing',
  'the-final-copy': 'the-final-copy',
  'vinyl-night': 'vinyl-night',
  'the-city-keeps-secrets': 'the-city-keeps-secrets',
};

class StoryState {
  constructor() {
    this.root = null;  // v2 save container: { v: 2, activeSlot: who, slots: { aarav, arjun, naina, meera } }
    this.state = null; // currently active slot (for backwards compatibility with state.chapter, etc.)
    this.game = null;
  }

  freshSlot(who) {
    return {
      who: who || 'arjun',
      chapter: 1,
      done: [], // story mission ids
      engineDone: [], // engine vg ids completed
      active: null,
      vars: { evidence: 0, trust: 0, loyalty: 0, compromise: 0 },
      evidence: [], // {id, label, missionId}
      bulletins: [], // bulletin ids already played
      world: {
        pressBurnt: false,
        accountFrozen: false,
        caseReassigned: false,
        cricketSeason2: false,
        stayOrderForged: false,
      },
    };
  }

  fresh(who) {
    const active = who || 'arjun';
    return {
      v: 2,
      activeSlot: active,
      slots: {
        aarav: this.freshSlot('aarav'),
        arjun: this.freshSlot('arjun'),
        naina: this.freshSlot('naina'),
        meera: this.freshSlot('meera'),
      },
    };
  }

  // attach to the game: load from save.storyExt, with seamless v1 -> v2 migration
  attach(game, who) {
    this.game = game;
    const save = game?.story?.save;
    const targetWho = who || 'arjun';

    if (save?.storyExt?.v === 2 && save.storyExt.slots) {
      // Modern v2 multi-slot format
      this.root = save.storyExt;
      if (who && this.root.slots[who]) {
        this.root.activeSlot = who;
      } else if (!this.root.activeSlot || !this.root.slots[this.root.activeSlot]) {
        this.root.activeSlot = targetWho;
      }
      // Ensure all 4 slots exist
      for (const p of ['aarav', 'arjun', 'naina', 'meera']) {
        if (!this.root.slots[p]) this.root.slots[p] = this.freshSlot(p);
      }
      this.state = this.root.slots[this.root.activeSlot];
    } else if (save?.storyExt?.v === 1 || (save?.storyExt && !save.storyExt.v)) {
      // Legacy v1 single-slot migration: preserve player's existing progress into their slot
      const old = save.storyExt;
      const oldWho = old.who || targetWho;
      this.root = this.fresh(targetWho);
      if (this.root.slots[oldWho]) {
        this.root.slots[oldWho] = {
          ...this.freshSlot(oldWho),
          ...old,
          who: oldWho,
          world: {
            pressBurnt: !!old.world?.pressBurnt,
            accountFrozen: !!old.world?.accountFrozen,
            caseReassigned: !!old.world?.caseReassigned,
            cricketSeason2: !!old.world?.cricketSeason2,
            stayOrderForged: !!old.world?.stayOrderForged,
          },
        };
      }
      this.root.activeSlot = who || oldWho;
      this.state = this.root.slots[this.root.activeSlot];
      this.persist();
      console.log(`[storyState] Migrated save v1 -> v2 for ${this.root.activeSlot}`);
    } else {
      // Fresh new game state
      this.root = this.fresh(targetWho);
      this.state = this.root.slots[this.root.activeSlot];
      this.persist();
    }

    console.log(`[storyState] attached activeSlot=${this.root.activeSlot} chapter=${this.state.chapter} done=${this.state.done.length} vars=${JSON.stringify(this.state.vars)}`);
    return this;
  }

  // Switch protagonist slot (e.g. from character select)
  switchSlot(who) {
    if (!who || !['aarav', 'arjun', 'naina', 'meera'].includes(who)) return;
    if (!this.root) this.root = this.fresh(who);
    if (!this.root.slots[who]) this.root.slots[who] = this.freshSlot(who);
    this.root.activeSlot = who;
    this.state = this.root.slots[who];
    this.persist();
    console.log(`[storyState] Switched active slot to ${who} (chapter ${this.state.chapter})`);
    return this.state;
  }

  persist() {
    if (!this.game?.story?.save) return;
    this.game.story.save.storyExt = this.root;
    try { this.game.story.persist(); } catch { /* save may be mid-write */ }
  }

  prot() {
    return story.protagonistById[this.state?.who || this.root?.activeSlot || 'arjun'];
  }

  missionsFor(who = (this.state?.who || 'arjun')) {
    return story.missions.filter((m) => m.paths.includes(who));
  }

  // first not-done story mission for this protagonist, in chapter order
  next() {
    const done = new Set(this.state.done);
    return this.missionsFor().find((m) => !done.has(m.id)) || null;
  }

  chapterMissions(n = this.state.chapter) {
    return this.missionsFor().filter((m) => m.chapter === n);
  }

  chapterComplete(n = this.state.chapter) {
    const ms = this.chapterMissions(n);
    return ms.length > 0 && ms.every((m) => this.state.done.includes(m.id));
  }

  startMission(id) {
    this.state.active = id;
    this.persist();
  }

  completeMission(id) {
    if (!id) return { advanced: null };
    const alreadyDone = this.state.done.includes(id);
    if (!alreadyDone) {
      this.state.done.push(id);
    }
    if (this.state.active === id) {
      this.state.active = null;
    }

    let advanced = null;
    if (!alreadyDone) {
      while (this.chapterComplete()) {
        this.state.chapter += 1;
        advanced = this.state.chapter;
        this.onChapterAdvance(advanced);
        if (typeof window !== 'undefined' && window.__stagedLoader?.chapterManager) {
          window.__stagedLoader.chapterManager.advanceToNextChapter(advanced);
        }
      }
    }
    this.persist();
    return { advanced, alreadyDone };
  }

  // engine hook: called by game.js when a vg/jg mission completes
  onEngineMission(engineId) {
    if (!this.state || !engineId) return;
    if (!this.state.engineDone.includes(engineId)) {
      this.state.engineDone.push(engineId);
    }
    // explicit map first, then auto-map: engine id === story id available to this protagonist
    const storyId = ENGINE_MAP[engineId] ?? (story.missionById[engineId]?.paths.includes(this.state.who) ? engineId : null);
    let res = { mapped: !!storyId, advanced: null };
    if (storyId) res = { ...res, ...this.completeMission(storyId) };
    else this.persist();
    return res;
  }

  // chapter advanced -> radio bulletin toast (S1 data, S3 wiring)
  onChapterAdvance(n) {
    try {
      const file = n <= 5 ? act1Bulletins : n <= 10 ? act2Bulletins : null;
      // chapter reveal card (game's own HUD component)
      const ch = (story.chapters?.chapters ?? story.chapters ?? []).find?.((x) => (x.n ?? x.chapter) === n) ?? (Array.isArray(story.chapters) ? story.chapters[n - 1] : null);
      if (ch && this.game?.hud?.chapterCard) {
        const a = (story.acts ?? []).find((x) => x.chapters?.includes(n));
        const actLabel = a ? a.id.replace('act', 'ACT ').toUpperCase() : 'ACT 1';
        // Act I cliffhanger: play the act-end card before the next act's Chapter 6 card
        const closingAct = n === 6 ? ((story.acts ?? []).find((x) => x.chapters?.includes(n - 1)) ?? (story.acts ?? [])[0]) : null;
        if (closingAct) {
          try { this.game.hud.chapterCard('End of Act I', closingAct.title ?? 'The First Body', closingAct.cliffhanger ?? 'four files, one creek'); } catch { }
          setTimeout(() => { try { this.game.hud.chapterCard(`Chapter ${n}`, ch.title, actLabel); } catch { } }, 4700);
        } else {
          try { this.game.hud.chapterCard(`Chapter ${n}`, ch.title, actLabel); } catch { }
        }
      }
      if (n === 6) try { this.game?.hud?.toast?.('Act I complete — the creek was only the beginning.', 6000); } catch { }
      if (!file) return;
      const b = file.bulletins.find((x) => x.chapter === n);
      if (!b || this.state.bulletins.includes(b.id)) return;
      this.state.bulletins.push(b.id);
      this.persist();
      const text = `${b.headline} — ${b.lines[0]?.textOriginal ?? ''}`;
      this.game?.hud?.toast?.(`📻 ${b.headline}`, 6000);
      console.log(`[storyState] bulletin: ${text}`);
      // broadcast the bulletin as real VO through the ./vo/ system (missing files skip silently)
      this.playBulletin(b);
    } catch (e) {
      console.log('[storyState] bulletin error', e?.message);
    }
  }

  // queue the bulletin's VO lines sequentially through the engine's audio.say
  playBulletin(b) {
    (async () => {
      let A = null;
      try { A = (await import('./audio.js')).t; } catch { return; }
      for (const line of b.lines) {
        try {
          const dur = await A.say(line.lineId, line.textOriginal);
          await new Promise((r) => setTimeout(r, ((dur || 3) + 0.5) * 1000));
        } catch { }
      }
    })();
  }

  bump(varName, delta) {
    if (!VARS.includes(varName) || !this.state) return;
    const v = this.state.vars;
    v[varName] = Math.max(0, Math.min(VAR_LIMIT, (v[varName] ?? 0) + delta));
    this.persist();
  }

  addEvidence(id, label, missionId) {
    if (!this.state || this.state.evidence.some((e) => e.id === id)) return false;
    this.state.evidence.push({ id, label, missionId: missionId ?? null });
    this.bump('evidence', 5);
    this.persist();
    return true;
  }

  addWorldFlag(key, value) {
    if (!this.state) return;
    if (!this.state.world) {
      this.state.world = {
        pressBurnt: false,
        accountFrozen: false,
        caseReassigned: false,
        cricketSeason2: false,
        stayOrderForged: false,
      };
    }
    this.state.world[key] = value !== false;
    this.persist();
  }

  // Comprehensive decision-matrix ending calculator (PRD Part 3.5):
  // Evaluates evidence integrity, public trust, institutional loyalty, personal compromise,
  // NPC relationships (bonds), and key world-state consequences.
  ending() {
    const s = this.state;
    const v = s ? s.vars : { evidence: 0, trust: 0, loyalty: 0, compromise: 0 };
    const w = s ? s.world : {};
    const bonds = this.game?.story?.save?.bonds || {};
    const who = s?.who || 'arjun';

    // 1. The Paper: Public truth, journalistic integrity, community whistleblowing
    const kavyaBond = bonds.Kavya || 0;
    const leelaBond = bonds.Leela || 0;
    let paperScore = (v.trust * 1.5) + (v.evidence * 0.8) + (kavyaBond * 8) + (leelaBond * 4);
    if (w.pressBurnt && s?.done?.includes('one-copy')) paperScore += 25; // Saved the final copy
    if (w.accountFrozen) paperScore += 10; // Persecution reinforced commitment
    if (who === 'naina') paperScore += 15; // Journalist / truth-seeker resonance

    // 2. The Badge: Law, internal police procedure, official accountability
    const pradhanBond = bonds.Pradhan || bonds.ACP || 0;
    let badgeScore = (v.loyalty * 1.6) + (v.evidence * 1.1) + (pradhanBond * 8) - (v.compromise * 0.7);
    if (w.caseReassigned) badgeScore -= 20; // Institution betrayed the officer
    if (w.stayOrderForged) badgeScore -= 15; // Procedural compromise
    if (who === 'aarav') badgeScore += 20; // Senior Crime Branch inspector
    if (who === 'naina') badgeScore += 10;

    // 3. The Empire: Pragmatic corporate settlement, survival, syndicate deals
    const puttaBond = bonds.Putta || 0;
    const firozBond = bonds.Firoz || 0;
    let empireScore = (v.compromise * 1.8) + (puttaBond * 10) + (firozBond * 8) - (v.trust * 0.6) - (v.loyalty * 0.5);
    if (who === 'arjun') empireScore += 10; // Street survival imperative
    if (who === 'meera') empireScore += 15; // Harbour syndicate trade pragmatism
    if (w.caseReassigned) empireScore += 15; // No institutional recourse left

    // 4. The Rakshasa: Total scorched-earth reckoning from outside the system
    let rakshasaScore = (v.evidence * 1.3) + (v.compromise * 1.2) - (v.loyalty * 0.8);
    if (w.pressBurnt && w.accountFrozen) rakshasaScore += 30; // Both civil and legal channels crushed
    if (w.caseReassigned) rakshasaScore += 20;
    if (who === 'meera') rakshasaScore += 10; // Harbour fury

    const scores = [
      { id: 'the-paper', title: 'The Paper', score: Math.round(paperScore) },
      { id: 'the-badge', title: 'The Badge', score: Math.round(badgeScore) },
      { id: 'the-empire', title: 'The Empire', score: Math.round(empireScore) },
      { id: 'the-rakshasa', title: 'The Rakshasa', score: Math.round(rakshasaScore) },
    ];

    scores.sort((a, b) => b.score - a.score);
    const winner = scores[0];

    return {
      id: winner.id,
      title: winner.title,
      scores,
      vars: { ...v },
      world: { ...w },
      who,
    };
  }
}

const storyState = new StoryState();
export default storyState;
export const loadStoryState = () => storyState;
