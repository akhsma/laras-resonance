// LARAS engine: pure game logic, no DOM. The browser UI and the Node tests
// both drive this same code, so what is tested is what is played.
import {
  CARDS, FOES, HEIRLOOMS, EVENTS, OFFERINGS, STARTER_DECK,
  upgradedFx, cardCost,
} from './data.js';

export function hashSeed(seed) {
  const s = String(seed ?? 'laras');
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
  return h >>> 0;
}

export class Rng {
  constructor(seed) { this.s = hashSeed(seed) || 1; }
  next() {
    this.s = (this.s + 0x6d2b79f5) >>> 0;
    let t = this.s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
  int(n) { return Math.floor(this.next() * n); }
  range(a, b) { return a + this.int(b - a + 1); }
  pick(arr) { return arr[this.int(arr.length)]; }
  shuffle(arr) {
    const a = [...arr];
    for (let i = a.length - 1; i > 0; i--) {
      const j = this.int(i + 1);
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }
  chance(p) { return this.next() < p; }
}

let uidCounter = 1;
export const inst = (id, up = false) => ({ id, up, uid: uidCounter++ });
export const cardOf = (ci) => CARDS[ci.id];
export const fxOf = (ci) => (ci.up ? upgradedFx(CARDS[ci.id]) : CARDS[ci.id].fx);
export const costOf = (ci) => cardCost(CARDS[ci.id], ci.up);

export function heirloomAmt(state, hook) {
  return state.heirlooms.reduce(
    (sum, id) => sum + (HEIRLOOMS[id].hook === hook ? HEIRLOOMS[id].amt : 0), 0);
}
export const hasMark = (state, mark) => state.memory.includes(mark);
export function addMark(state, mark) {
  if (mark && !state.memory.includes(mark)) state.memory.push(mark);
}

// ---------------------------------------------------------------- map
const FLOOR_TYPES = [
  ['battle', 'battle', 'battle'],
  ['battle', 'event', 'battle'],
  ['battle', 'elite', 'event'],
  ['shop', 'rest', 'treasure'],
  ['boss'],
];

export function genMap(rng) {
  const floors = [];
  for (let f = 0; f < 15; f++) {
    const types = rng.shuffle(FLOOR_TYPES[f % 5]);
    floors.push(types.map((type, col) => ({ floor: f, col, type, edges: [], done: false })));
  }
  for (let f = 0; f < 14; f++) {
    const cur = floors[f];
    const nxt = floors[f + 1];
    for (const node of cur) {
      const targets = new Set();
      if (nxt.length === 1) targets.add(0);
      else {
        targets.add(Math.min(node.col, nxt.length - 1));
        if (rng.chance(0.55)) {
          const c = node.col + (rng.chance(0.5) ? -1 : 1);
          if (c >= 0 && c < nxt.length) targets.add(c);
        }
      }
      node.edges = [...targets].sort((a, b) => a - b);
    }
    // every node on the next floor must be reachable from somewhere
    for (let c = 0; c < nxt.length; c++) {
      if (!cur.some((n) => n.edges.includes(c))) {
        const from = cur.reduce((best, n) =>
          (Math.abs(n.col - c) < Math.abs(best.col - c) ? n : best), cur[0]);
        from.edges = [...new Set([...from.edges, c])].sort((a, b) => a - b);
      }
    }
  }
  return floors;
}

export function newRun(seed) {
  const rng = new Rng(seed);
  return {
    seed: String(seed ?? 'laras'),
    rng,
    screen: 'title', // title | map | battle | reward | shop | rest | event | pick | victory | gameover
    map: genMap(rng),
    pos: null, // {floor, col} of last completed node
    hp: 72, maxHp: 72, gold: 60,
    deck: STARTER_DECK.map((id) => inst(id)),
    heirlooms: [], offerings: [0],
    memory: [],
    battle: null, reward: null, shop: null, event: null, pick: null,
    message: '',
    stats: { kills: 0, cardsPlayed: 0, maxResonance: 0, goldEarned: 0, floorsCleared: 0, battlesWon: 0 },
  };
}

export function availableNodes(state) {
  if (!state.pos) return state.map[0];
  const cur = state.map[state.pos.floor][state.pos.col];
  if (state.pos.floor >= 14) return [];
  return cur.edges.map((c) => state.map[state.pos.floor + 1][c]);
}
export const actOfFloor = (floor) => Math.floor(floor / 5) + 1;

// ---------------------------------------------------------------- rewards / shop / rest / events
function rollCardId(state, eliteBonus = 0) {
  const pool = CARDS.filter((c) => c.rarity !== 'starter');
  const roll = state.rng.next() + eliteBonus;
  const want = roll > 0.93 ? 'rare' : roll > 0.55 ? 'uncommon' : 'common';
  const ofRarity = pool.filter((c) => c.rarity === want);
  return state.rng.pick(ofRarity.length ? ofRarity : pool).id;
}
function rollHeirloom(state) {
  const left = HEIRLOOMS.filter((h) => !state.heirlooms.includes(h.id));
  return left.length ? state.rng.pick(left).id : null;
}
export function gainHeirloom(state, id) {
  if (id == null || state.heirlooms.includes(id)) return;
  state.heirlooms.push(id);
  const h = HEIRLOOMS[id];
  if (h.hook === 'maxHp') { state.maxHp += h.amt; state.hp += h.amt; }
}
function gainGold(state, n) {
  state.gold += n;
  if (n > 0) state.stats.goldEarned += n;
}
function heal(state, n) { state.hp = Math.min(state.maxHp, state.hp + n); }

function makeReward(state, nodeType) {
  const act = actOfFloor(state.pos.floor);
  const gold = nodeType === 'treasure' ? state.rng.range(50, 80)
    : state.rng.range(16, 26) + act * 6 + heirloomAmt(state, 'goldBonus')
      + (nodeType === 'elite' || nodeType === 'boss' ? 35 : 0);
  gainGold(state, gold);
  let heirloom = null;
  if (nodeType === 'elite' || nodeType === 'boss' || nodeType === 'treasure') {
    heirloom = rollHeirloom(state);
    gainHeirloom(state, heirloom);
  }
  let offering = null;
  if (state.rng.chance(0.35) && state.offerings.length < 3) {
    offering = state.rng.pick(OFFERINGS).id;
    state.offerings.push(offering);
  }
  const eliteBonus = nodeType === 'elite' || nodeType === 'boss' ? 0.12 : 0;
  const cards = [];
  while (cards.length < 3) {
    const id = rollCardId(state, eliteBonus);
    if (!cards.includes(id)) cards.push(id);
  }
  state.reward = { gold, cards, heirloom, offering, nodeType };
  state.screen = 'reward';
}

export function takeRewardCard(state, cardId) {
  if (cardId != null) state.deck.push(inst(cardId));
  state.reward = null;
  state.screen = 'map';
}

function makeShop(state) {
  const discount = 1 - heirloomAmt(state, 'shopDiscount') / 100
    - (hasMark(state, 'fed-fox') ? 0.1 : 0);
  const price = (base) => Math.max(5, Math.round(base * discount));
  const cards = [];
  while (cards.length < 4) {
    const id = rollCardId(state, 0.05);
    if (!cards.some((c) => c.id === id)) {
      const rarity = CARDS[id].rarity;
      cards.push({ id, price: price(rarity === 'rare' ? 110 : rarity === 'uncommon' ? 70 : 45), sold: false });
    }
  }
  const heirlooms = [];
  while (heirlooms.length < 2) {
    const id = rollHeirloom(state);
    if (id == null || heirlooms.some((h) => h.id === id)) break;
    heirlooms.push({ id, price: price(130), sold: false });
  }
  state.shop = {
    cards, heirlooms,
    offering: { id: state.rng.pick(OFFERINGS).id, price: price(35), sold: false },
    removePrice: price(60), removed: false,
  };
  state.screen = 'shop';
}
export function buyShopCard(state, i) {
  const item = state.shop.cards[i];
  if (!item || item.sold || state.gold < item.price) return false;
  state.gold -= item.price; item.sold = true;
  state.deck.push(inst(item.id));
  return true;
}
export function buyShopHeirloom(state, i) {
  const item = state.shop.heirlooms[i];
  if (!item || item.sold || state.gold < item.price) return false;
  state.gold -= item.price; item.sold = true;
  gainHeirloom(state, item.id);
  return true;
}
export function buyShopOffering(state) {
  const item = state.shop.offering;
  if (item.sold || state.gold < item.price || state.offerings.length >= 3) return false;
  state.gold -= item.price; item.sold = true;
  state.offerings.push(item.id);
  return true;
}
export function startShopRemove(state) {
  if (state.shop.removed || state.gold < state.shop.removePrice) return false;
  state.pick = { kind: 'remove', returnTo: 'shop' };
  state.screen = 'pick';
  return true;
}
export function leaveShop(state) { state.shop = null; state.screen = 'map'; }

export function restHeal(state) {
  heal(state, Math.round(state.maxHp * 0.3) + heirloomAmt(state, 'restHeal'));
  state.screen = 'map';
}
export function startRestUpgrade(state) {
  state.pick = { kind: 'upgrade', returnTo: 'map' };
  state.screen = 'pick';
}
export function resolvePick(state, deckIndex) {
  const pick = state.pick;
  if (!pick) return false;
  if (pick.kind === 'remove') {
    if (deckIndex < 0 || deckIndex >= state.deck.length) return false;
    state.deck.splice(deckIndex, 1);
    if (pick.returnTo === 'shop') {
      state.gold -= state.shop.removePrice;
      state.shop.removed = true;
    }
  } else if (pick.kind === 'upgrade') {
    const ci = state.deck[deckIndex];
    if (!ci || ci.up) return false;
    ci.up = true;
  }
  state.pick = null;
  state.screen = pick.returnTo;
  return true;
}
export function cancelPick(state) {
  if (!state.pick) return;
  state.screen = state.pick.returnTo === 'shop' ? 'shop' : 'map';
  state.pick = null;
}

function makeEvent(state) {
  const ev = state.rng.pick(EVENTS);
  state.event = { def: ev, resolved: null };
  state.screen = 'event';
}
export function eventChoices(state) {
  return state.event.def.choices.map((choice, i) => ({
    ...choice, index: i,
    available: !choice.needs || hasMark(state, choice.needs),
  }));
}
export function chooseEvent(state, index) {
  const choice = state.event.def.choices[index];
  if (!choice || (choice.needs && !hasMark(state, choice.needs))) return null;
  const fx = choice.fx;
  const notes = [];
  if (fx.mark) { addMark(state, fx.mark); notes.push('The mountain remembers.'); }
  if (fx.hp) { state.hp += fx.hp; notes.push(`HP ${fx.hp > 0 ? '+' : ''}${fx.hp}.`); }
  if (fx.heal) { heal(state, fx.heal); notes.push(`Healed ${fx.heal}.`); }
  if (fx.gold) { gainGold(state, fx.gold); notes.push(`${fx.gold > 0 ? '+' : ''}${fx.gold} gold.`); }
  if (fx.card) {
    const n = fx.card === 'rare' ? 1 : fx.card;
    for (let i = 0; i < n; i++) {
      const id = fx.card === 'rare'
        ? state.rng.pick(CARDS.filter((c) => c.rarity === 'rare')).id
        : rollCardId(state, 0.1);
      state.deck.push(inst(id));
      notes.push(`Gained ${CARDS[id].name}.`);
    }
  }
  if (fx.heirloom) {
    const id = rollHeirloom(state);
    if (id != null) { gainHeirloom(state, id); notes.push(`Gained heirloom: ${HEIRLOOMS[id].name}.`); }
  }
  if (fx.offering) {
    for (let i = 0; i < fx.offering && state.offerings.length < 3; i++) {
      const id = state.rng.pick(OFFERINGS).id;
      state.offerings.push(id);
      notes.push(`Gained offering: ${OFFERINGS[id].name}.`);
    }
  }
  if (fx.upgrade) {
    const candidates = state.deck.filter((ci) => !ci.up);
    if (candidates.length) {
      const ci = state.rng.pick(candidates);
      ci.up = true;
      notes.push(`Upgraded ${CARDS[ci.id].name}.`);
    }
  }
  if (fx.gamble) {
    if (state.rng.chance(0.5)) { gainGold(state, fx.gamble * 2 + 10); notes.push('Heads! The mountain pays.'); }
    else { state.gold = Math.max(0, state.gold - fx.gamble); notes.push('Tails. You pay.'); }
  }
  state.event.resolved = notes.join(' ') || 'You move on.';
  if (state.hp <= 0) { state.hp = 0; state.screen = 'gameover'; return notes; }
  if (fx.remove) {
    state.pick = { kind: 'remove', returnTo: 'map' };
    state.screen = 'pick';
  }
  return notes;
}
export function leaveEvent(state) { state.event = null; state.screen = 'map'; }

// ---------------------------------------------------------------- battle
function makeFoe(state, foeId, hpScale = 1) {
  const def = FOES[foeId];
  const hp = Math.round(def.hp * hpScale * state.rng.range(92, 108) / 100);
  return {
    fid: foeId, hp, maxHp: hp, block: 0, strength: 0,
    status: { cr: 0, mu: 0, ru: 0 },
    moveIdx: state.rng.int(def.moves.length),
  };
}
export const foeDef = (foe) => FOES[foe.fid];
export function foeIntent(foe) {
  const [kind, amt, hits] = foeDef(foe).moves[foe.moveIdx % foeDef(foe).moves.length];
  return { kind, amt, hits: hits || 1 };
}

function pickBattleFoes(state, nodeType) {
  const floor = state.pos.floor;
  const act = actOfFloor(floor);
  if (nodeType === 'boss') {
    if (floor === 14) return [makeFoe(state, FOES.find((f) => f.kind === 'boss').id)];
    const elite = FOES.find((f) => f.act === act && f.kind === 'elite');
    return [makeFoe(state, elite.id, 1.3)];
  }
  if (nodeType === 'elite') {
    const elite = FOES.find((f) => f.act === act && f.kind === 'elite');
    const foes = [makeFoe(state, elite.id)];
    if (act >= 2 && state.rng.chance(0.4)) {
      foes.push(makeFoe(state, state.rng.pick(FOES.filter((f) => f.act === 1 && f.kind === 'normal')).id));
    }
    return foes;
  }
  const normals = FOES.filter((f) => f.act === act && f.kind === 'normal');
  const foes = [makeFoe(state, state.rng.pick(normals).id)];
  if (floor % 5 >= 1 && state.rng.chance(0.38)) {
    foes.push(makeFoe(state, state.rng.pick(normals).id, 0.8));
  }
  return foes;
}

export function startBattle(state, nodeType) {
  const foes = pickBattleFoes(state, nodeType);
  const battle = {
    nodeType, foes,
    hand: [], drawPile: state.rng.shuffle(state.deck.map((ci) => ({ ...ci }))),
    discard: [], exhaust: [],
    energy: 3, maxEnergy: 3, block: heirloomAmt(state, 'blockStart'),
    resonance: heirloomAmt(state, 'startResonance'), lastTone: null,
    turn: 1, tempo: 0, muted: 0,
    enemyQueue: null, log: [], bossNotes: [], over: false,
  };
  state.battle = battle;
  state.screen = 'battle';
  if (nodeType === 'boss' && state.pos.floor === 14) {
    const boss = foes[0];
    if (hasMark(state, 'spared-puppeteer')) {
      boss.strength -= 2;
      battle.bossNotes.push('The puppeteer you freed has cut two of her strings: she hits softer.');
    }
    if (hasMark(state, 'broke-bell')) {
      boss.strength += 2;
      battle.bossNotes.push('She heard the bell break. She is furious (+2 strength).');
    }
    if (hasMark(state, 'chipped-choir')) {
      boss.strength += 1;
      battle.bossNotes.push('The chipped choir still grates on her (+1 strength).');
    }
    if (hasMark(state, 'took-name-tag')) {
      boss.block += 15;
      battle.bossNotes.push('You took your name-tag; she armours herself first (+15 Block).');
    }
    if (hasMark(state, 'fed-fox')) {
      boss.status.mu += 2;
      battle.bossNotes.push('The fox you fed bites her ankle and runs (she starts Muted).');
    }
    if (state.memory.length >= 3) {
      battle.bossNotes.push(`The mountain remembers ${state.memory.length} things about you. So does she.`);
    }
  }
  battle.energy += heirloomAmt(state, 'energyFirstTurn');
  drawCards(state, 5 + heirloomAmt(state, 'drawFirstTurn'));
  battle.log.push(
    foes.map((f) => foeDef(f).name).join(' and ') + ' bar the path.');
  return battle;
}

export function drawCards(state, n) {
  const b = state.battle;
  for (let i = 0; i < n; i++) {
    if (b.hand.length >= 10) break;
    if (!b.drawPile.length) {
      if (!b.discard.length) break;
      b.drawPile = state.rng.shuffle(b.discard);
      b.discard = [];
      b.log.push('Discard reshuffled into the deck.');
    }
    b.hand.push(b.drawPile.pop());
  }
}

function damageFoe(state, foe, raw, events, label) {
  let dmg = raw;
  if (foe.status.cr > 0) dmg = Math.floor(dmg * 1.5) + heirloomAmt(state, 'crackedBonus');
  const blocked = Math.min(foe.block, dmg);
  foe.block -= blocked;
  const dealt = dmg - blocked;
  foe.hp -= dealt;
  events.push({ type: 'damage', foe: state.battle.foes.indexOf(foe), amount: dealt, blocked, label });
  if (foe.hp <= 0 && !foe.counted) {
    foe.counted = true;
    state.stats.kills++;
    events.push({ type: 'kill', foe: state.battle.foes.indexOf(foe), label: foeDef(foe).name });
  }
  return dealt;
}
function damagePlayer(state, raw, events, label) {
  const b = state.battle;
  const blocked = Math.min(b.block, raw);
  b.block -= blocked;
  const dealt = raw - blocked;
  state.hp -= dealt;
  events.push({ type: 'playerDamage', amount: dealt, blocked, label });
  if (state.hp <= 0) {
    state.hp = 0;
    b.over = true;
    state.screen = 'gameover';
  }
  return dealt;
}

export function resonanceBonus(state) { return 3 * state.battle.resonance; }

// Play hand[handIndex] at foes[targetIndex]. Returns event list, or null if illegal.
export function playCard(state, handIndex, targetIndex = 0) {
  const b = state.battle;
  if (!b || b.over || b.enemyQueue) return null;
  const ci = b.hand[handIndex];
  if (!ci) return null;
  const card = cardOf(ci);
  const fx = fxOf(ci);
  const cost = costOf(ci);
  if (cost > b.energy) return null;
  const alive = b.foes.filter((f) => f.hp > 0);
  if (!alive.length) return null;
  let target = b.foes[targetIndex];
  if (!target || target.hp <= 0) target = alive[0];

  b.energy -= cost;
  b.hand.splice(handIndex, 1);
  state.stats.cardsPlayed++;
  const events = [{ type: 'play', card: card.name, tone: card.tone }];

  const isGong = card.type === 'gong';
  if (isGong) {
    const stacks = b.resonance;
    const per = heirloomAmt(state, 'gongBonus');
    if (fx.gong) {
      const total = (fx.gong + per) * stacks;
      const targets = fx.aoe ? alive : [target];
      for (const foe of targets) damageFoe(state, foe, total, events, card.name);
    }
    if (fx.gongBlock) b.block += (fx.gongBlock + per) * stacks;
    if (fx.gongHeal) heal(state, (fx.gongHeal) * stacks);
    events.push({ type: 'gong', stacks, card: card.name });
    b.resonance = 0;
    b.lastTone = null;
  } else {
    if (card.tone === b.lastTone) b.resonance += 1;
    else b.resonance = 1;
    b.lastTone = card.tone;
    if (fx.res) b.resonance += fx.res;
    state.stats.maxResonance = Math.max(state.stats.maxResonance, b.resonance);
    const bonus = resonanceBonus(state);
    if (fx.d) {
      const targets = fx.aoe ? alive : [target];
      for (const foe of targets) {
        if (fx.weakBlock) foe.block = 0;
        for (let h = 0; h < (fx.h || 1); h++) {
          if (foe.hp <= 0) break;
          let raw = fx.d + b.tempo + bonus;
          if (b.muted > 0) raw = Math.floor(raw * 0.75);
          damageFoe(state, foe, raw, events, card.name);
        }
      }
    } else if (fx.weakBlock) target.block = 0;
    if (fx.b) b.block += fx.b + bonus;
    if (fx.cr) target.status.cr += fx.cr;
    if (fx.mu) target.status.mu += fx.mu;
    if (fx.ru) target.status.ru += fx.ru;
    if (fx.tp) b.tempo += fx.tp;
    if (fx.heal) heal(state, fx.heal);
    if (fx.gold) gainGold(state, fx.gold);
    if (fx.e) b.energy += fx.e;
    if (fx.mem) addMark(state, 'rang-forgotten');
    if (fx.dr) drawCards(state, fx.dr);
  }
  if (card.type === 'gong' && fx.mem) addMark(state, 'rang-forgotten');

  if (fx.ex || card.type === 'power') b.exhaust.push(ci);
  else b.discard.push(ci);

  checkBattleEnd(state, events);
  return events;
}

export function useOffering(state, offeringIndex, targetIndex = 0) {
  const b = state.battle;
  if (!b || b.over || b.enemyQueue) return null;
  const id = state.offerings[offeringIndex];
  if (id == null) return null;
  state.offerings.splice(offeringIndex, 1);
  const fx = OFFERINGS[id].fx;
  const events = [{ type: 'offering', card: OFFERINGS[id].name }];
  if (fx.heal) heal(state, fx.heal);
  if (fx.energy) b.energy += fx.energy;
  if (fx.draw) drawCards(state, fx.draw);
  if (fx.block) b.block += fx.block;
  if (fx.resonance) {
    b.resonance += fx.resonance;
    state.stats.maxResonance = Math.max(state.stats.maxResonance, b.resonance);
  }
  if (fx.dmgAll) {
    for (const foe of b.foes.filter((f) => f.hp > 0)) damageFoe(state, foe, fx.dmgAll, events, OFFERINGS[id].name);
  }
  checkBattleEnd(state, events);
  return events;
}

function checkBattleEnd(state, events) {
  const b = state.battle;
  if (b.over) return;
  if (b.foes.every((f) => f.hp <= 0)) {
    b.over = true;
    state.stats.battlesWon++;
    const after = heirloomAmt(state, 'healAfterBattle');
    if (after) heal(state, after);
    events.push({ type: 'victory', nodeType: b.nodeType });
    if (b.nodeType === 'boss' && state.pos.floor === 14) {
      state.screen = 'victory';
    } else {
      makeReward(state, b.nodeType);
    }
  }
}

// End the player's turn: decay Resonance, discard hand, queue foe actions.
// Call stepEnemy repeatedly until it returns done, for stepped animation.
export function endTurn(state) {
  const b = state.battle;
  if (!b || b.over || b.enemyQueue) return null;
  let decayed = Math.floor(b.resonance / 2);
  if (heirloomAmt(state, 'decayLess') && b.resonance > 0) {
    decayed = Math.min(b.resonance, decayed + 1);
  }
  const events = [{ type: 'decay', from: b.resonance, to: decayed }];
  b.resonance = decayed;
  if (b.muted > 0) b.muted--;
  b.discard.push(...b.hand);
  b.hand = [];
  b.enemyQueue = b.foes.filter((f) => f.hp > 0);
  return events;
}

export function stepEnemy(state) {
  const b = state.battle;
  if (!b || !b.enemyQueue) return { done: true, events: [] };
  const foe = b.enemyQueue.shift();
  const events = [];
  if (foe.hp > 0 && state.hp > 0) {
    foe.block = 0;
    if (foe.status.ru > 0) {
      foe.hp -= foe.status.ru;
      events.push({ type: 'rust', foe: b.foes.indexOf(foe), amount: foe.status.ru, label: foeDef(foe).name });
      foe.status.ru = Math.max(0, foe.status.ru - 1);
      if (foe.hp <= 0 && !foe.counted) {
        foe.counted = true;
        state.stats.kills++;
        events.push({ type: 'kill', foe: b.foes.indexOf(foe), label: foeDef(foe).name });
      }
    }
    if (foe.hp > 0) {
      const intent = foeIntent(foe);
      const name = foeDef(foe).name;
      if (intent.kind === 'atk') {
        for (let h = 0; h < intent.hits; h++) {
          let raw = intent.amt + foe.strength;
          if (foe.status.mu > 0) raw = Math.floor(raw * 0.75);
          damagePlayer(state, Math.max(0, raw), events, name);
          if (state.hp <= 0) break;
        }
      } else if (intent.kind === 'block') {
        foe.block += intent.amt;
        events.push({ type: 'foeBlock', foe: b.foes.indexOf(foe), amount: intent.amt, label: name });
      } else if (intent.kind === 'buff') {
        foe.strength += intent.amt;
        events.push({ type: 'foeBuff', foe: b.foes.indexOf(foe), amount: intent.amt, label: name });
      } else if (intent.kind === 'debuff') {
        b.muted += intent.amt;
        events.push({ type: 'debuff', amount: intent.amt, label: name });
      } else if (intent.kind === 'summon') {
        const aliveCount = b.foes.filter((f) => f.hp > 0).length;
        if (aliveCount < 3) {
          const minionId = intent.amt === 1
            ? FOES.find((f) => f.name === 'Lantern Imp').id
            : FOES.find((f) => f.name === 'Paper Moth').id;
          b.foes.push(makeFoe(state, minionId, 0.9));
          events.push({ type: 'summon', label: name });
        } else {
          damagePlayer(state, 8 + foe.strength, events, name);
        }
      }
      foe.moveIdx++;
      if (foe.status.cr > 0) foe.status.cr--;
      if (foe.status.mu > 0) foe.status.mu--;
    }
  }
  if (state.hp <= 0) {
    b.enemyQueue = null;
    return { done: true, events };
  }
  checkBattleEnd(state, events);
  if (b.over) {
    b.enemyQueue = null;
    return { done: true, events };
  }
  if (!b.enemyQueue.length) {
    b.enemyQueue = null;
    startPlayerTurn(state);
    events.push({ type: 'newTurn', turn: b.turn });
    return { done: true, events };
  }
  return { done: false, events };
}

function startPlayerTurn(state) {
  const b = state.battle;
  b.turn++;
  b.block = 0;
  b.energy = b.maxEnergy;
  drawCards(state, 5);
}

export function endTurnFull(state) {
  const all = [...(endTurn(state) || [])];
  let guard = 0;
  while (state.battle && state.battle.enemyQueue && guard++ < 20) {
    all.push(...stepEnemy(state).events);
  }
  return all;
}

// ---------------------------------------------------------------- entering nodes
export function enterNode(state, floor, col) {
  const node = state.map[floor][col];
  const allowed = availableNodes(state).some((n) => n.floor === floor && n.col === col);
  if (!allowed) return false;
  state.pos = { floor, col };
  node.done = true;
  state.stats.floorsCleared = Math.max(state.stats.floorsCleared, floor + 1);
  if (node.type === 'battle' || node.type === 'elite' || node.type === 'boss') {
    startBattle(state, node.type);
  } else if (node.type === 'shop') makeShop(state);
  else if (node.type === 'rest') state.screen = 'rest';
  else if (node.type === 'event') makeEvent(state);
  else if (node.type === 'treasure') makeReward(state, 'treasure');
  return true;
}

export function score(state) {
  const won = state.screen === 'victory';
  return state.stats.floorsCleared * 100 + state.stats.kills * 25
    + state.stats.goldEarned + state.hp * 2 + state.memory.length * 50
    + state.stats.maxResonance * 10 + (won ? 1000 : 0);
}
export function grade(state) {
  const s = score(state);
  if (state.screen === 'victory' && s >= 3200) return 'S';
  if (s >= 2600) return 'A';
  if (s >= 1900) return 'B';
  if (s >= 1200) return 'C';
  return 'D';
}
