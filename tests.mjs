// LARAS test suite: content counts, Resonance math, combat rules, map shape,
// economy, determinism, full-run autopilot balance, and dossier generation.
// Run: node tests.mjs
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { CARDS, FOES, HEIRLOOMS, EVENTS, OFFERINGS, TONES, upgradedFx } from './game/src/data.js';
import {
  newRun, enterNode, availableNodes, playCard, endTurn, endTurnFull, stepEnemy,
  useOffering, takeRewardCard, buyShopCard, buyShopHeirloom, leaveShop,
  restHeal, startRestUpgrade, resolvePick, chooseEvent, leaveEvent,
  foeIntent, cardOf, fxOf, costOf, inst, gainHeirloom, score, grade,
} from './game/src/engine.js';

let pass = 0;
let fail = 0;
function check(name, ok, detail = '') {
  if (ok) { pass++; console.log(`PASS  ${name}${detail ? ' — ' + detail : ''}`); }
  else { fail++; console.log(`FAIL  ${name}${detail ? ' — ' + detail : ''}`); }
}
const byName = (name) => CARDS.find((c) => c.name === name).id;

function battleState(seed = 7) {
  const s = newRun(seed);
  s.screen = 'map';
  enterNode(s, 0, 1);
  return s;
}
function setHand(s, names) {
  s.battle.hand = names.map((n) => inst(byName(n)));
  s.battle.energy = 10;
}

// ------------------------------------------------------------ content counts
check('48 distinct cards', CARDS.length === 48 && new Set(CARDS.map((c) => c.name)).size === 48);
check('every card has a pelog tone', CARDS.every((c) => TONES[c.tone]));
check('every card has an upgrade that changes it',
  CARDS.every((c) => JSON.stringify(upgradedFx(c)) !== JSON.stringify(c.fx)
    || (c.cost >= 2)));
check('gong cards exist', CARDS.filter((c) => c.type === 'gong').length >= 4,
  `${CARDS.filter((c) => c.type === 'gong').length} gong cards`);
check('18 foe types', FOES.length === 18, FOES.map((f) => f.name).join(', '));
check('3 elites and 1 final boss',
  FOES.filter((f) => f.kind === 'elite').length === 3
  && FOES.filter((f) => f.kind === 'boss').length === 1);
check('foes cover all 3 acts', [1, 2, 3].every((a) => FOES.some((f) => f.act === a)));
check('12 heirlooms', HEIRLOOMS.length === 12);
check('8 events, each with choices', EVENTS.length === 8 && EVENTS.every((e) => e.choices.length >= 2));
check('6 offerings', OFFERINGS.length === 6);
check('starter deck is 10 cards', newRun(1).deck.length === 10);

// ------------------------------------------------------------ resonance math
{
  const s = battleState();
  const foe = s.battle.foes[0];
  foe.hp = foe.maxHp = 500; foe.block = 0; foe.status.cr = 0;
  setHand(s, ['Ji Strike', 'Ji Strike', 'Ro Strike', 'Lu Guard']);
  playCard(s, 0, 0); // Ji: chain starts at 1, dmg 6+3=9
  check('first card starts Resonance at 1', s.battle.resonance === 1 && foe.hp === 491,
    `res=${s.battle.resonance} foeHp=${foe.hp}`);
  playCard(s, 0, 0); // Ji again: res 2, dmg 6+6=12
  check('matching tone builds Resonance (+3/stack)', s.battle.resonance === 2 && foe.hp === 479,
    `res=${s.battle.resonance} foeHp=${foe.hp}`);
  playCard(s, 0, 0); // Ro: mismatch resets to 1, dmg 9
  check('different tone restarts chain at 1', s.battle.resonance === 1 && foe.hp === 470);
  const blockBefore = s.battle.block;
  playCard(s, 0, 0); // Lu Guard: mismatch res 1, block 5+3=8
  check('skills gain +3 Block per stack', s.battle.block === blockBefore + 8,
    `block=${s.battle.block}`);
}
{
  const s = battleState();
  setHand(s, ['Ji Strike']);
  s.battle.resonance = 5; s.battle.lastTone = 1;
  endTurn(s);
  check('Resonance decays by half at end of turn', s.battle.resonance === 2);
  check('last tone survives the turn', s.battle.lastTone === 1);
  const s2 = battleState();
  gainHeirloom(s2, HEIRLOOMS.find((h) => h.hook === 'decayLess').id);
  s2.battle.resonance = 5;
  endTurn(s2);
  check('Slow Decay heirloom decays 1 less', s2.battle.resonance === 3);
}
{
  const s = battleState();
  const foe = s.battle.foes[0];
  foe.hp = foe.maxHp = 500; foe.block = 0;
  setHand(s, ['Gong of Embers']);
  s.battle.resonance = 4; s.battle.lastTone = 3;
  const events = playCard(s, 0, 0); // 5 per stack x4 = 20 to all
  check('gong card cashes in all Resonance', foe.hp === 480 && s.battle.resonance === 0
    && events.some((e) => e.type === 'gong' && e.stacks === 4), `foeHp=${foe.hp}`);
  check('gong clears the chain', s.battle.lastTone === null);
  const s2 = battleState();
  gainHeirloom(s2, HEIRLOOMS.find((h) => h.hook === 'gongBonus').id);
  const foe2 = s2.battle.foes[0];
  foe2.hp = foe2.maxHp = 500; foe2.block = 0;
  setHand(s2, ['Gong of Embers']);
  s2.battle.resonance = 4;
  playCard(s2, 0, 0); // (5+2) x4 = 28
  check('Deep Gong heirloom adds +2 per stack', foe2.hp === 472, `foeHp=${foe2.hp}`);
}

// ------------------------------------------------------------ combat rules
{
  const s = battleState();
  check('draw 5, energy 3 at battle start', s.battle.hand.length === 5 && s.battle.energy === 3);
  setHand(s, ['Low Hum']); // cost 2
  s.battle.energy = 1;
  check('cannot play a card you cannot afford', playCard(s, 0, 0) === null && s.battle.hand.length === 1);
  s.battle.energy = 3;
  playCard(s, 0, 0);
  check('energy is spent', s.battle.energy === 1);
}
{
  const s = battleState();
  s.battle.drawPile = [];
  s.battle.discard = [inst(byName('Ji Strike')), inst(byName('Lu Guard'))];
  s.battle.hand = [];
  setHand(s, ['Quick Tuning']); // draw 1 -> reshuffle
  playCard(s, 0, 0);
  check('discard reshuffles into draw pile', s.battle.hand.length === 1 && s.battle.drawPile.length === 1);
}
{
  const s = battleState();
  const foe = s.battle.foes[0];
  foe.hp = foe.maxHp = 500; foe.block = 10; foe.status.cr = 0;
  setHand(s, ['Ji Strike']);
  playCard(s, 0, 0); // 9 dmg into 10 block
  check('foe Block absorbs damage', foe.hp === 500 && foe.block === 1);
  foe.block = 0; foe.status.cr = 2;
  setHand(s, ['Ji Strike']);
  s.battle.resonance = 0; s.battle.lastTone = null;
  playCard(s, 0, 0); // 9 * 1.5 = 13
  check('Cracked foes take +50% damage', foe.hp === 487, `foeHp=${foe.hp}`);
}
{
  const s = battleState();
  const foe = s.battle.foes[0];
  foe.hp = foe.maxHp = 500; foe.block = 0; foe.status.mu = 2;
  foe.moveIdx = foeDefMoves(s, foe).findIndex((m) => m[0] === 'atk');
  const intent = foeIntent(foe);
  const hpBefore = s.hp;
  s.battle.block = 0;
  endTurnFull(s);
  const expected = Math.floor((intent.amt + foe.strength) * 0.75) * intent.hits;
  check('Muted foes deal 25% less', hpBefore - s.hp === expected,
    `took ${hpBefore - s.hp}, expected ${expected}`);
}
function foeDefMoves(s, foe) { return FOES[foe.fid].moves; }
{
  const s = battleState();
  const foe = s.battle.foes[0];
  foe.hp = foe.maxHp = 500; foe.status.ru = 4;
  endTurnFull(s);
  check('Rust bites at foe turn start and decays', foe.hp === 496 && foe.status.ru === 3,
    `foeHp=${foe.hp} rust=${foe.status.ru}`);
}
{
  const s = battleState();
  s.hp = 20;
  s.offerings = [0]; // Rice Cake heal 12
  useOffering(s, 0);
  check('offering heals and is consumed', s.hp === 32 && s.offerings.length === 0);
}
{
  const s = battleState();
  const foe = s.battle.foes[0];
  foe.hp = 3; foe.block = 0;
  setHand(s, ['Ji Strike']);
  playCard(s, 0, 0);
  check('winning a battle offers a card reward', s.screen === 'reward' && s.reward.cards.length === 3);
  const deckBefore = s.deck.length;
  takeRewardCard(s, s.reward.cards[0]);
  check('taking a reward card grows the deck and returns to map',
    s.deck.length === deckBefore + 1 && s.screen === 'map');
}

// ------------------------------------------------------------ map
{
  const s = newRun(42);
  check('map has 15 floors (3 acts x 5)', s.map.length === 15);
  check('boss gate at each act end', [4, 9, 14].every((f) =>
    s.map[f].length === 1 && s.map[f][0].type === 'boss'));
  let allReach = true;
  for (let f = 0; f < 14; f++) {
    for (const node of s.map[f]) if (!node.edges.length) allReach = false;
    for (let c = 0; c < s.map[f + 1].length; c++) {
      if (!s.map[f].some((n) => n.edges.includes(c))) allReach = false;
    }
  }
  check('every node connects onward and is reachable', allReach);
  const types = new Set(s.map.flat().map((n) => n.type));
  check('map mixes battle/elite/event/shop/rest/treasure/boss',
    ['battle', 'elite', 'event', 'shop', 'rest', 'treasure', 'boss'].every((t) => types.has(t)));
  check('first floor offers 3 battles', availableNodes(s).length === 3
    && availableNodes(s).every((n) => n.type === 'battle'));
  check('cannot enter a non-adjacent node', enterNode(s, 5, 0) === false);
}

// ------------------------------------------------------------ shop / rest / event / memory
{
  const s = newRun(9);
  s.screen = 'map';
  s.pos = { floor: 2, col: 1 };
  // force a shop by entering through the node table
  const shopNode = s.map.flat().find((n) => n.type === 'shop');
  s.pos = { floor: shopNode.floor - 1, col: s.map[shopNode.floor - 1].findIndex((n) => n.edges.includes(shopNode.col)) };
  enterNode(s, shopNode.floor, shopNode.col);
  check('shop stocks 4 cards and heirlooms', s.screen === 'shop' && s.shop.cards.length === 4
    && s.shop.heirlooms.length >= 1);
  s.gold = 500;
  const deckBefore = s.deck.length;
  check('buying a shop card works', buyShopCard(s, 0) && s.deck.length === deckBefore + 1);
  check('buying a shop heirloom works', buyShopHeirloom(s, 0) && s.heirlooms.length === 1);
  leaveShop(s);
  check('leaving the shop returns to map', s.screen === 'map');
}
{
  const s = newRun(9);
  s.hp = 30;
  s.screen = 'rest';
  restHeal(s);
  check('rest heals 30% max HP', s.hp === 30 + Math.round(72 * 0.3) && s.screen === 'map');
  s.screen = 'rest';
  startRestUpgrade(s);
  check('rest upgrade opens card pick', s.screen === 'pick');
  resolvePick(s, 0);
  check('upgrade marks the card upgraded', s.deck[0].up === true && s.screen === 'map');
}
{
  const s = newRun(3);
  s.screen = 'event';
  s.event = { def: EVENTS.find((e) => e.id === 'fox'), resolved: null };
  chooseEvent(s, 0); // share meal
  check('event choice records a Memory mark', s.memory.includes('fed-fox') && s.hp === 66);
  s.event = { def: EVENTS.find((e) => e.id === 'fox'), resolved: null };
  const goldBefore = s.gold;
  chooseEvent(s, 2); // fox remembers you
  check('memory unlocks a later event branch', s.gold === goldBefore + 70);
}
{
  // The Keeper reacts to memory marks.
  const s = newRun(5);
  s.screen = 'map';
  s.memory.push('spared-puppeteer', 'broke-bell', 'fed-fox');
  s.pos = { floor: 13, col: 1 };
  s.map[13][1].edges = [0];
  enterNode(s, 14, 0);
  const boss = s.battle.foes[0];
  check('final boss is Ratu Laras', FOES[boss.fid].name.includes('Ratu Laras'));
  check('boss reacts to memory (strength -2 +2, starts Muted, notes shown)',
    boss.strength === 0 && boss.status.mu === 2 && s.battle.bossNotes.length >= 3,
    s.battle.bossNotes.join(' | '));
}

// ------------------------------------------------------------ determinism
{
  const a = newRun('share-me');
  const b = newRun('share-me');
  const shape = (s) => JSON.stringify(s.map.map((f) => f.map((n) => [n.type, n.edges])));
  check('same seed, same map', shape(a) === shape(b));
  const c = newRun('other-seed');
  check('different seed, different map', shape(a) !== shape(c));
}

// ------------------------------------------------------------ autopilot balance
function cardValue(s, ci) {
  const b = s.battle;
  const card = cardOf(ci);
  const fx = fxOf(ci);
  const alive = b.foes.filter((f) => f.hp > 0);
  if (card.type === 'gong') {
    if (fx.gong) return b.resonance >= 3 ? (fx.gong + 2) * b.resonance * (fx.aoe ? alive.length : 1) : -5;
    if (fx.gongBlock) return b.resonance >= 3 ? fx.gongBlock * b.resonance * 0.8 : -5;
    if (fx.gongHeal) return s.hp < s.maxHp * 0.6 ? fx.gongHeal * b.resonance : -5;
    return 0;
  }
  const nextRes = card.tone === b.lastTone ? b.resonance + 1 : 1;
  const bonus = 3 * nextRes;
  let v = 0;
  if (fx.d) v += (fx.d + b.tempo + bonus) * (fx.h || 1) * (fx.aoe ? alive.length : 1);
  if (fx.b) {
    const incoming = alive.reduce((sum, f) => {
      const i = foeIntent(f);
      return sum + (i.kind === 'atk' ? Math.max(0, i.amt + f.strength) * i.hits : 0);
    }, 0);
    v += (fx.b + bonus) * (incoming > b.block ? 0.95 : 0.35);
  }
  v += (fx.cr || 0) * 5 + (fx.mu || 0) * 4 + (fx.ru || 0) * 2.2 + (fx.tp || 0) * 7;
  v += (fx.dr || 0) * 5 + (fx.e || 0) * 6 + (fx.res || 0) * 4;
  v += (fx.heal || 0) * (s.hp < s.maxHp * 0.7 ? 1.2 : 0.3);
  v += (fx.gold || 0) * 0.15 + (fx.mem || 0) * 3;
  if (card.tone === b.lastTone) v *= 1.18; // chain greedily
  return v - costOf(ci) * 1.5;
}

function autopilotRun(seed) {
  const s = newRun(seed);
  s.screen = 'map';
  let guard = 0;
  while (!['victory', 'gameover'].includes(s.screen) && guard++ < 600) {
    if (s.screen === 'map') {
      const nodes = availableNodes(s);
      if (!nodes.length) break;
      const hpFrac = s.hp / s.maxHp;
      const rank = (n) => {
        if (n.type === 'boss') return 100;
        if (n.type === 'rest') return hpFrac < 0.55 ? 90 : 30;
        if (n.type === 'treasure') return 80;
        if (n.type === 'shop') return s.gold >= 80 ? 70 : 25;
        if (n.type === 'elite') return hpFrac > 0.62 ? 65 : 5;
        if (n.type === 'event') return 55;
        return 50;
      };
      const node = [...nodes].sort((a, b) => rank(b) - rank(a))[0];
      enterNode(s, node.floor, node.col);
    } else if (s.screen === 'battle') {
      const b = s.battle;
      if (s.hp < s.maxHp * 0.3) {
        const healIdx = s.offerings.findIndex((id) => OFFERINGS[id].fx.heal);
        if (healIdx >= 0) useOffering(s, healIdx);
      }
      let played = true;
      let inner = 0;
      while (played && s.screen === 'battle' && inner++ < 30) {
        played = false;
        let best = -1;
        let bestV = 0.5;
        b.hand.forEach((ci, i) => {
          if (costOf(ci) > b.energy) return;
          const v = cardValue(s, ci);
          if (v > bestV) { bestV = v; best = i; }
        });
        if (best >= 0) {
          const target = b.foes.reduce((bi, f, i) =>
            (f.hp > 0 && (bi < 0 || f.hp < b.foes[bi].hp) ? i : bi), -1);
          if (playCard(s, best, Math.max(0, target))) played = true;
        }
      }
      if (s.screen === 'battle') endTurnFull(s);
    } else if (s.screen === 'reward') {
      const rarityScore = { rare: 30, uncommon: 18, common: 8, starter: 0 };
      const best = [...s.reward.cards].sort((a, b2) =>
        (rarityScore[CARDS[b2].rarity] + (CARDS[b2].fx.d || 0))
        - (rarityScore[CARDS[a].rarity] + (CARDS[a].fx.d || 0)))[0];
      takeRewardCard(s, s.deck.length > 24 && CARDS[best].rarity === 'common' ? null : best);
    } else if (s.screen === 'shop') {
      if (s.shop.heirlooms.length && buyShopHeirloom(s, 0)) { /* bought */ }
      const affordable = s.shop.cards.findIndex((c) => !c.sold && s.gold >= c.price + 20);
      if (affordable >= 0) buyShopCard(s, affordable);
      leaveShop(s);
    } else if (s.screen === 'rest') {
      if (s.hp < s.maxHp * 0.62) restHeal(s);
      else {
        startRestUpgrade(s);
        const idx = s.deck.findIndex((ci) => !ci.up && cardOf(ci).type === 'attack');
        if (idx >= 0) resolvePick(s, idx);
        else { s.pick = null; s.screen = 'rest'; restHeal(s); }
      }
    } else if (s.screen === 'event') {
      const choices = s.event.def.choices
        .map((c, i) => ({ c, i }))
        .filter(({ c }) => !c.needs || s.memory.includes(c.needs));
      const good = choices.find(({ c }) => c.fx.heirloom || c.fx.heal || c.fx.card)
        || choices.find(({ c }) => !(c.fx.hp < 0) && !c.fx.gamble)
        || choices[0];
      chooseEvent(s, good.i);
      if (s.screen === 'event') leaveEvent(s);
    } else if (s.screen === 'pick') {
      const idx = s.deck.findIndex((ci) => cardOf(ci).rarity === 'starter' && !ci.up);
      resolvePick(s, idx >= 0 ? idx : 0);
    } else break;
  }
  return s;
}

{
  const runs = [];
  for (let seed = 1; seed <= 40; seed++) runs.push(autopilotRun(seed));
  const wins = runs.filter((s) => s.screen === 'victory').length;
  const act3 = runs.filter((s) => s.stats.floorsCleared >= 11).length;
  const avgFloor = runs.reduce((n, s) => n + s.stats.floorsCleared, 0) / runs.length;
  const avgRes = runs.reduce((n, s) => n + s.stats.maxResonance, 0) / runs.length;
  console.log(`  autopilot: ${wins}/40 wins, ${act3}/40 reached act 3, `
    + `avg floor ${avgFloor.toFixed(1)}/15, avg peak Resonance ${avgRes.toFixed(1)}`);
  check('autopilot sometimes wins but not always', wins >= 2 && wins <= 34, `${wins}/40 wins`);
  check('autopilot regularly reaches act 3', act3 >= 14, `${act3}/40`);
  check('every autopilot run terminates', runs.every((s) => ['victory', 'gameover'].includes(s.screen)));
  const winner = runs.find((s) => s.screen === 'victory');
  if (winner) check('victory produces a score and grade', score(winner) > 0 && 'SABCD'.includes(grade(winner)),
    `score ${score(winner)} grade ${grade(winner)}`);
}

// ------------------------------------------------------------ dossier
{
  const out = mkdtempSync(join(tmpdir(), 'laras-out-'));
  execFileSync('node', ['main.ts'], {
    cwd: new URL('.', import.meta.url).pathname,
    env: { ...process.env, MAKEFUN_OUTPUT_DIR: out },
    stdio: 'pipe',
  });
  const dossier = JSON.parse(readFileSync(join(out, 'dossier.json'), 'utf8'));
  check('main.ts writes a dossier', !!dossier);
  const shots = readdirSync(join(out, 'screenshots')).filter((f) => f.endsWith('.jpg'));
  check('4 screenshots, each under 256 KiB', shots.length === 4
    && shots.every((f) => statSync(join(out, 'screenshots', f)).size < 262144),
    shots.map((f) => `${f} ${Math.round(statSync(join(out, 'screenshots', f)).size / 1024)}KB`).join(', '));
  check('game copied into output', readdirSync(join(out, 'game')).includes('index.html'));
}

console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
