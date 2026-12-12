// Deterministic screenshot scenes (?shot=cover|battle|map|reward&seed=N).
// Each stages a real run state through the engine, then the normal UI renders it,
// so every frame is the game itself, never a mock-up.
import { CARDS, HEIRLOOMS } from './data.js';
import { enterNode, gainHeirloom, inst, startBattle } from './engine.js';

const byName = (name) => CARDS.find((c) => c.name === name).id;

function enrichDeck(state) {
  for (const name of ['Bamboo Rap', 'First Bell', 'Echo Chamber', 'Copper Rain',
    'Gong of Embers', 'Tempo Rising', 'Twin Mallets', 'Perfect Pitch']) {
    state.deck.push(inst(byName(name)));
  }
  state.deck[0].up = true;
  state.deck[4].up = true;
}

export function stageShot(state, name) {
  if (name === 'battle') {
    enrichDeck(state);
    gainHeirloom(state, HEIRLOOMS.find((h) => h.name === 'First Mallet').id);
    gainHeirloom(state, HEIRLOOMS.find((h) => h.name === 'Deep Gong').id);
    state.memory.push('fed-fox', 'spared-puppeteer');
    state.hp = 54; state.gold = 132;
    state.pos = { floor: 7, col: 1 };
    state.map[7][1].done = true;
    startBattle(state, 'elite');
    const b = state.battle;
    // A mid-battle moment: a Ji chain is ringing and the gong is loaded.
    b.resonance = 4;
    b.lastTone = 1;
    b.block = 9;
    b.energy = 3;
    b.hand = [
      inst(byName('Ji Strike'), true),
      inst(byName('Resonant Palm')),
      inst(byName('Gong of Embers')),
      inst(byName('Lu Guard')),
      inst(byName('Perfect Pitch')),
      inst(byName('Twin Mallets')),
    ];
    b.discard = [inst(byName('Ma Guard')), inst(byName('Nem Jab'))];
    const foe = b.foes[0];
    foe.hp = Math.round(foe.maxHp * 0.62);
    foe.status.cr = 2;
    foe.moveIdx = 0; // intent: attack
    b.log = ['Resonance ×4 — every Ji card now hits +12 harder. Cash it in, or keep the chain ringing?'];
    state.screen = 'battle';
  } else if (name === 'map') {
    enrichDeck(state);
    gainHeirloom(state, HEIRLOOMS.find((h) => h.name === 'Bronze Lung').id);
    gainHeirloom(state, HEIRLOOMS.find((h) => h.name === 'Fox’s Favour').id);
    state.memory.push('fed-fox', 'broke-bell');
    state.hp = 61; state.gold = 148;
    // walk a plausible path to the middle of act 2
    let col = 1;
    for (let floor = 0; floor <= 6; floor++) {
      state.map[floor][col].done = true;
      const edges = state.map[floor][col].edges;
      col = edges[Math.min(1, edges.length - 1)];
    }
    state.pos = { floor: 6, col: state.map[6].findIndex((n) => n.done) };
    state.screen = 'map';
  } else if (name === 'reward') {
    enrichDeck(state);
    state.memory.push('spared-puppeteer');
    state.hp = 58; state.gold = 196;
    state.pos = { floor: 7, col: 1 };
    const heirloom = HEIRLOOMS.find((h) => h.name === 'Deep Gong').id;
    gainHeirloom(state, heirloom);
    state.reward = {
      gold: 64,
      cards: [byName('The Last Gong'), byName('Five-Tone Cascade'), byName('Gong of Mending')],
      heirloom, offering: 4, nodeType: 'elite',
    };
    if (!state.offerings.includes(4)) state.offerings.push(4);
    state.screen = 'reward';
  } else {
    state.screen = 'title';
  }
  return state;
}

// Used by the headless play-test: enter the first room through the real rules.
export function debugEnterFirst(state) {
  return enterNode(state, 0, 1);
}
