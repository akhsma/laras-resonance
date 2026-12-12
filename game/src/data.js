// LARAS content tables: tones, cards, foes, heirlooms, events, offerings.
// Everything here is original: names, numbers and flavour were written for this game.

export const TONES = {
  1: { n: 1, name: 'Ji', color: '#f0a832', dark: '#8a5a10' },
  2: { n: 2, name: 'Ro', color: '#2fbfae', dark: '#14665c' },
  3: { n: 3, name: 'Lu', color: '#9a7bff', dark: '#4d3796' },
  5: { n: 5, name: 'Ma', color: '#7ac74f', dark: '#3d6b24' },
  6: { n: 6, name: 'Nem', color: '#ef5d8f', dark: '#8c2b4e' },
};
export const TONE_LIST = [1, 2, 3, 5, 6];

// Card effect vocabulary (all optional):
//  d damage per hit, h hits, aoe hit every foe, b block, dr draw, e energy,
//  cr Cracked (+50% damage taken), mu Muted (-25% damage dealt), ru Rust (damage each turn),
//  tp Tempo (+damage on your attacks), heal, gold, mem Memory mark, res +Resonance,
//  gong damage per Resonance stack cashed in, gongBlock / gongHeal likewise,
//  ex exhaust after play, weakBlock strip foe block, selfHp lose HP.
const C = (name, tone, cost, type, rarity, fx, art) => ({ name, tone, cost, type, rarity, fx, art });

export const CARDS = [
  // ---- starter five (the deck you climb with) ----
  C('Ji Strike', 1, 1, 'attack', 'starter', { d: 6 }, 'mallet'),
  C('Lu Guard', 3, 1, 'skill', 'starter', { b: 5 }, 'shield'),
  C('Ma Guard', 5, 1, 'skill', 'starter', { b: 5 }, 'shield'),
  C('Nem Jab', 6, 0, 'attack', 'starter', { d: 3 }, 'mallet'),
  C('Ro Strike', 2, 1, 'attack', 'starter', { d: 6 }, 'mallet'),
  // ---- commons ----
  C('Bamboo Rap', 2, 1, 'attack', 'common', { d: 4, h: 2 }, 'sticks'),
  C('Bronze Shoulder', 1, 1, 'skill', 'common', { b: 8 }, 'gong'),
  C('Quick Tuning', 6, 0, 'skill', 'common', { dr: 1 }, 'fork'),
  C('Stone Skip', 3, 1, 'attack', 'common', { d: 5, dr: 1 }, 'stone'),
  C('Woven Screen', 5, 1, 'skill', 'common', { b: 4, dr: 1 }, 'screen'),
  C('First Bell', 1, 1, 'attack', 'common', { d: 7, cr: 1 }, 'bell'),
  C('Hush the Drum', 2, 1, 'skill', 'common', { mu: 2, b: 3 }, 'drum'),
  C('Rusty Nail', 6, 1, 'attack', 'common', { d: 4, ru: 3 }, 'nail'),
  C('River Breath', 3, 1, 'skill', 'common', { e: 1, dr: 1 }, 'wave'),
  C('Double Knock', 5, 1, 'attack', 'common', { d: 3, h: 3 }, 'sticks'),
  C('Palm Mute', 2, 0, 'skill', 'common', { b: 3 }, 'hand'),
  C('Copper Rain', 6, 1, 'attack', 'common', { d: 4, aoe: 1 }, 'rain'),
  C('Steady Hands', 1, 1, 'skill', 'common', { b: 6, res: 1 }, 'hand'),
  C('Sparrow Peck', 3, 0, 'attack', 'common', { d: 2, h: 2 }, 'bird'),
  C('Warm-Up Scale', 5, 1, 'skill', 'common', { tp: 1, b: 2 }, 'scale'),
  C('Market Day', 2, 1, 'skill', 'common', { gold: 12, b: 3 }, 'coin'),
  C('Low Hum', 1, 2, 'attack', 'common', { d: 12 }, 'gong'),
  // ---- uncommons ----
  C('Cracked Bronze', 1, 1, 'attack', 'uncommon', { d: 8, cr: 2 }, 'bell'),
  C('Echo Chamber', 3, 1, 'skill', 'uncommon', { dr: 2, res: 1 }, 'echo'),
  C('Second Skin', 5, 2, 'power', 'uncommon', { b: 10, tp: 1 }, 'screen'),
  C('Silence, Then', 2, 1, 'skill', 'uncommon', { mu: 3, dr: 1 }, 'drum'),
  C('Iron Filings', 6, 1, 'attack', 'uncommon', { d: 6, ru: 5 }, 'nail'),
  C('Crossing Currents', 3, 2, 'attack', 'uncommon', { d: 9, aoe: 1 }, 'wave'),
  C('Keeper’s Patience', 5, 1, 'skill', 'uncommon', { b: 7, heal: 2 }, 'hand'),
  C('Name the Forgotten', 6, 1, 'skill', 'uncommon', { mem: 1, dr: 2, ex: 1 }, 'mask'),
  C('Tempo Rising', 2, 1, 'power', 'uncommon', { tp: 2 }, 'scale'),
  C('Gong of Embers', 1, 1, 'gong', 'uncommon', { gong: 5, aoe: 1 }, 'gong'),
  C('Gong of Shelter', 3, 1, 'gong', 'uncommon', { gongBlock: 5 }, 'gong'),
  C('Twin Mallets', 5, 2, 'attack', 'uncommon', { d: 7, h: 2 }, 'mallet'),
  C('Borrowed Breath', 6, 0, 'skill', 'uncommon', { e: 2, ex: 1 }, 'wave'),
  C('Unstring', 2, 1, 'attack', 'uncommon', { d: 6, weakBlock: 1, mu: 1 }, 'sticks'),
  C('Night Market', 3, 1, 'skill', 'uncommon', { gold: 20, dr: 1 }, 'coin'),
  C('Resonant Palm', 1, 1, 'attack', 'uncommon', { d: 5, res: 2 }, 'hand'),
  // ---- rares ----
  C('The Last Gong', 1, 2, 'gong', 'rare', { gong: 9, aoe: 1 }, 'gong'),
  C('Gong of Mending', 5, 1, 'gong', 'rare', { gongHeal: 4, gongBlock: 3 }, 'gong'),
  C('Mountain Answers', 3, 2, 'attack', 'rare', { d: 16, cr: 2 }, 'stone'),
  C('Five-Tone Cascade', 6, 2, 'attack', 'rare', { d: 4, h: 5 }, 'rain'),
  C('Tuner’s Trance', 2, 2, 'power', 'rare', { tp: 2, dr: 2, e: 1 }, 'echo'),
  C('Shadow Puppet Waltz', 6, 1, 'attack', 'rare', { d: 10, aoe: 1, mu: 1 }, 'mask'),
  C('Bronze Heart', 5, 2, 'skill', 'rare', { b: 16, heal: 4 }, 'gong'),
  C('Every Bell at Once', 3, 3, 'attack', 'rare', { d: 12, aoe: 1, cr: 1 }, 'bell'),
  C('Perfect Pitch', 2, 1, 'skill', 'rare', { res: 3, dr: 1 }, 'fork'),
  C('What the Mountain Keeps', 6, 2, 'gong', 'rare', { gong: 7, mem: 1 }, 'mask'),
];
CARDS.forEach((c, i) => { c.id = i; });

export const STARTER_DECK = [
  'Ji Strike', 'Ji Strike', 'Ji Strike', 'Ji Strike',
  'Lu Guard', 'Lu Guard', 'Lu Guard',
  'Ma Guard', 'Ma Guard', 'Nem Jab',
].map((name) => CARDS.find((c) => c.name === name).id);

// Upgraded numbers: damage/block/heal/gong values grow, 2+ cost cards get cheaper.
export function upgradedFx(card) {
  const fx = { ...card.fx };
  if (fx.d) fx.d += 3;
  if (fx.b) fx.b += 3;
  if (fx.heal) fx.heal += 2;
  if (fx.gong) fx.gong += 3;
  if (fx.gongBlock) fx.gongBlock += 2;
  if (fx.gongHeal) fx.gongHeal += 2;
  if (fx.dr && !fx.d && !fx.b) fx.dr += 1;
  if (fx.e && !fx.d && !fx.b && !fx.dr) fx.e += 1;
  if (fx.ru) fx.ru += 2;
  if (fx.cr) fx.cr += 1;
  if (fx.mu) fx.mu += 1;
  if (fx.tp) fx.tp += 1;
  if (fx.gold) fx.gold += 8;
  return fx;
}
export function cardCost(card, upgraded) {
  return upgraded && card.cost >= 2 ? card.cost - 1 : card.cost;
}

export function describeFx(fx) {
  const parts = [];
  if (fx.gong) parts.push(`Cash in Resonance: ${fx.gong} dmg per stack${fx.aoe ? ', ALL foes' : ''}.`);
  if (fx.gongBlock) parts.push(`Cash in Resonance: ${fx.gongBlock} Block per stack.`);
  if (fx.gongHeal) parts.push(`Cash in Resonance: heal ${fx.gongHeal} per stack.`);
  if (fx.d) parts.push(`Deal ${fx.d}${fx.h > 1 ? ` × ${fx.h}` : ''} damage${fx.aoe ? ' to ALL foes' : ''}.`);
  if (fx.weakBlock) parts.push('Strip the foe’s Block.');
  if (fx.b) parts.push(`Gain ${fx.b} Block.`);
  if (fx.cr) parts.push(`Apply ${fx.cr} Cracked.`);
  if (fx.mu) parts.push(`Apply ${fx.mu} Muted.`);
  if (fx.ru) parts.push(`Apply ${fx.ru} Rust.`);
  if (fx.tp) parts.push(`Gain ${fx.tp} Tempo.`);
  if (fx.dr) parts.push(`Draw ${fx.dr}.`);
  if (fx.e) parts.push(`Gain ${fx.e} Energy.`);
  if (fx.res) parts.push(`+${fx.res} Resonance.`);
  if (fx.heal) parts.push(`Heal ${fx.heal}.`);
  if (fx.gold) parts.push(`Gain ${fx.gold} gold.`);
  if (fx.mem) parts.push('The mountain remembers this (+1 Memory).');
  if (fx.ex) parts.push('Exhaust.');
  return parts.join(' ');
}

// Foe moves: [kind, amount, hits?]  kind: atk | block | buff | debuff | summon
const F = (name, act, kind, hp, family, hue, moves, line) =>
  ({ name, act, kind, hp, family, hue, moves, line });

export const FOES = [
  // Act 1 — The Bamboo Stair
  F('Paper Moth', 1, 'normal', 26, 'moth', '#e8d9a8', [['atk', 6], ['atk', 4, 2], ['buff', 2]], 'It eats the light off your lamp.'),
  F('Bamboo Rat', 1, 'normal', 32, 'rat', '#9db87a', [['atk', 7], ['block', 6], ['atk', 9]], 'It has chewed through better strings.'),
  F('Clay Dog', 1, 'normal', 38, 'dog', '#c98a5a', [['atk', 8], ['atk', 5, 2], ['block', 8]], 'Fired in a kiln, loyal to the dark.'),
  F('Lantern Imp', 1, 'normal', 28, 'imp', '#f0a832', [['debuff', 1], ['atk', 7], ['summon', 0], ['atk', 6]], 'It grins from inside the flame.'),
  F('River Serpent', 1, 'normal', 44, 'serpent', '#2fbfae', [['atk', 9], ['block', 10], ['atk', 6, 2]], 'The river remembers every crossing.'),
  F('The Gilded Boar', 1, 'elite', 78, 'boar', '#e5b83b', [['atk', 12], ['buff', 2], ['atk', 7, 2], ['block', 12]], 'Gold leaf over old anger.'),
  // Act 2 — The Ash Terraces
  F('Ash Monkey', 2, 'normal', 48, 'monkey', '#b8a89a', [['atk', 6, 3], ['atk', 11], ['debuff', 1]], 'It steals notes mid-phrase.'),
  F('Thorn Widow', 2, 'normal', 52, 'spider', '#9a7bff', [['atk', 10], ['debuff', 2], ['atk', 13]], 'Her web is strung like an instrument.'),
  F('Brass Crane', 2, 'normal', 56, 'crane', '#d9b45b', [['atk', 12], ['block', 14], ['atk', 8, 2]], 'It stands in ash, listening.'),
  F('Drowned Drummer', 2, 'normal', 62, 'drummer', '#5a7fa6', [['buff', 2], ['atk', 12], ['summon', 1], ['atk', 15]], 'His beat comes from under the water.'),
  F('Mirror Fox', 2, 'normal', 50, 'fox', '#ef8f5d', [['atk', 11], ['debuff', 1], ['atk', 7, 2]], 'It wears your face, slightly wrong.'),
  F('Nine-Bell Ogre', 2, 'elite', 118, 'ogre', '#c65d3b', [['atk', 16], ['block', 16], ['atk', 9, 2], ['buff', 3]], 'Every bell on his back is a debt.'),
  // Act 3 — The Puppet Summit
  F('Hollow Puppeteer', 3, 'normal', 66, 'puppet', '#8f7bd8', [['summon', 1], ['atk', 13], ['debuff', 2]], 'The strings go up into nothing.'),
  F('Storm Roc', 3, 'normal', 72, 'roc', '#7fb2d9', [['atk', 15], ['atk', 8, 2], ['buff', 2]], 'Thunder, wearing feathers.'),
  F('Iron Buffalo', 3, 'normal', 96, 'buffalo', '#7a7f8a', [['block', 18], ['atk', 17], ['atk', 20]], 'It does not hurry. It does not stop.'),
  F('Widow of Cinders', 3, 'normal', 68, 'widow', '#e05d4f', [['debuff', 2], ['atk', 14], ['atk', 9, 2]], 'She mourns a fire that is still burning.'),
  F('The Unstrung Giant', 3, 'elite', 152, 'giant', '#6b8f71', [['atk', 19], ['block', 20], ['atk', 11, 2], ['buff', 3]], 'A gamelan frame that learned to walk.'),
  F('Ratu Laras, Keeper of the Last Gong', 3, 'boss', 215, 'ratu', '#f0c94f',
    [['atk', 16], ['debuff', 2], ['atk', 9, 2], ['block', 22], ['atk', 21], ['buff', 2]],
    'She tuned this mountain. She can untune you.'),
];
FOES.forEach((f, i) => { f.id = i; });

export const ACT_NAMES = ['The Bamboo Stair', 'The Ash Terraces', 'The Puppet Summit'];

// Heirlooms: passive treasures. `hook` names the engine rule that reads them.
const H = (name, hook, amt, text, art) => ({ name, hook, amt, text, art });
export const HEIRLOOMS = [
  H('First Mallet', 'startResonance', 2, 'Begin every battle with 2 Resonance.', 'mallet'),
  H('Bronze Lung', 'maxHp', 12, '+12 max HP, and heal 12 now.', 'gong'),
  H('Ember Kettle', 'healAfterBattle', 4, 'Heal 4 after every battle you win.', 'kettle'),
  H('Dawn String', 'energyFirstTurn', 1, '+1 Energy on the first turn of each battle.', 'string'),
  H('Wide Sleeve', 'drawFirstTurn', 2, 'Draw 2 extra cards on turn 1.', 'sleeve'),
  H('Toll Collector’s Ring', 'goldBonus', 8, '+8 gold from every battle.', 'ring'),
  H('Batik Aegis', 'blockStart', 8, 'Begin every battle with 8 Block.', 'screen'),
  H('Deep Gong', 'gongBonus', 2, 'Gong cards cash in for +2 more per stack.', 'gong'),
  H('Fox’s Favour', 'shopDiscount', 25, 'Shop prices are 25% lower.', 'fox'),
  H('Resting Stone', 'restHeal', 15, 'Resting heals 15 more HP.', 'stone'),
  H('Slow Decay', 'decayLess', 1, 'Resonance decays 1 less at end of turn.', 'echo'),
  H('Crack Finder', 'crackedBonus', 2, 'Your attacks deal +2 damage to Cracked foes.', 'bell'),
];
HEIRLOOMS.forEach((h, i) => { h.id = i; });

// Events. Choice effects are interpreted by the engine; `needs`/`unless` gate on Memory marks,
// `mark` records one. This is how the mountain remembers.
export const EVENTS = [
  {
    id: 'fox', title: 'The Hungry Fox', art: 'fox',
    body: 'A fox with ash on its muzzle watches your rice cake. Its eyes are almost kind.',
    choices: [
      { label: 'Share your meal', hint: 'Lose 6 HP. The mountain remembers kindness.', fx: { hp: -6, mark: 'fed-fox' } },
      { label: 'Shoo it away', hint: 'Nothing happens. Probably.', fx: {} },
      { label: 'It remembers you — accept its gift', hint: 'Gain 70 gold and a card.', needs: 'fed-fox', fx: { gold: 70, card: 1 } },
    ],
  },
  {
    id: 'bell', title: 'The Cracked Bell', art: 'bell',
    body: 'A shrine bell, split down one side. It still wants to ring. One good strike would finish it — or free it.',
    choices: [
      { label: 'Strike it apart', hint: 'Gain 60 gold. The mountain remembers violence.', fx: { gold: 60, mark: 'broke-bell' } },
      { label: 'Tune around the crack', hint: 'Upgrade a random card.', fx: { upgrade: 1 } },
      { label: 'Leave it singing', hint: 'Heal 10 HP.', fx: { heal: 10 } },
    ],
  },
  {
    id: 'puppeteer', title: 'The Fallen Puppeteer', art: 'mask',
    body: 'An old puppeteer lies tangled in his own strings, cursing the summit. His puppets watch you, waiting.',
    choices: [
      { label: 'Cut him free', hint: 'Gain an heirloom. The mountain remembers mercy.', fx: { heirloom: 1, mark: 'spared-puppeteer' } },
      { label: 'Take his purse', hint: 'Gain 80 gold.', fx: { gold: 80 } },
      { label: 'Walk past', hint: 'Nothing happens.', fx: {} },
    ],
  },
  {
    id: 'spring', title: 'The Listening Spring', art: 'wave',
    body: 'Water rises in five slow notes. Drink, and something in you retunes.',
    choices: [
      { label: 'Drink deep', hint: 'Heal 18 HP.', fx: { heal: 18 } },
      { label: 'Fill your kettle', hint: 'Gain 2 offerings.', fx: { offering: 2 } },
      { label: 'Sing back to it', hint: 'Remove a card from your deck. +1 Memory.', fx: { remove: 1, mark: 'sang-to-spring' } },
    ],
  },
  {
    id: 'shrine', title: 'Shrine of Loose Strings', art: 'string',
    body: 'Hundreds of broken strings tied to a dead tree, each one a song somebody gave up on.',
    choices: [
      { label: 'Tie your own string', hint: 'Lose 8 HP, gain a rare card.', fx: { hp: -8, card: 'rare' } },
      { label: 'Gather the bronze', hint: 'Gain 45 gold.', fx: { gold: 45 } },
      { label: 'Retune a card', hint: 'Upgrade a random card.', fx: { upgrade: 1 } },
    ],
  },
  {
    id: 'gambler', title: 'The Coin Gambler', art: 'coin',
    body: '“One flip, tuner. Heads, the mountain pays. Tails, you do.” His coin has two different faces. Probably.',
    choices: [
      { label: 'Flip for 50 gold', hint: 'Win 110 or lose 50.', fx: { gamble: 50 } },
      { label: 'Buy his lucky offering', hint: 'Pay 30 gold, gain 2 offerings.', fx: { gold: -30, offering: 2 } },
      { label: 'Refuse', hint: 'Nothing happens.', fx: {} },
    ],
  },
  {
    id: 'choir', title: 'The Stone Choir', art: 'stone',
    body: 'Five statues, mouths open, each holding one pelog tone forever. The chord is almost right. Almost.',
    choices: [
      { label: 'Correct the chord', hint: 'Gain a card and +1 Memory.', fx: { card: 1, mark: 'tuned-choir' } },
      { label: 'Rest in the chord', hint: 'Heal 14 HP.', fx: { heal: 14 } },
      { label: 'Chip off a finger', hint: 'Gain 55 gold. The mountain remembers.', fx: { gold: 55, mark: 'chipped-choir' } },
    ],
  },
  {
    id: 'gate', title: 'The Gate of Names', art: 'mask',
    body: 'A gate hung with wooden name-tags of everyone who climbed. Yours is already there. The ink is fresh.',
    choices: [
      { label: 'Read the other names', hint: 'Gain 2 cards, lose 6 HP.', fx: { card: 2, hp: -6 } },
      { label: 'Take your tag down', hint: '+1 Memory. The Keeper will know.', fx: { mark: 'took-name-tag', heal: 8 } },
      { label: 'Bow and pass', hint: 'Heal 6 HP.', fx: { heal: 6 } },
    ],
  },
];

// Offerings: one-use consumables, carry at most 3.
export const OFFERINGS = [
  { name: 'Rice Cake', fx: { heal: 12 }, text: 'Heal 12 HP.', art: 'kettle' },
  { name: 'Betel Spark', fx: { energy: 2 }, text: 'Gain 2 Energy.', art: 'flame' },
  { name: 'Palm Fan', fx: { draw: 3 }, text: 'Draw 3 cards.', art: 'sleeve' },
  { name: 'Bronze Disc', fx: { block: 14 }, text: 'Gain 14 Block.', art: 'gong' },
  { name: 'Chilli Bomb', fx: { dmgAll: 12 }, text: 'Deal 12 damage to ALL foes.', art: 'flame' },
  { name: 'Tuning Oil', fx: { resonance: 3 }, text: '+3 Resonance now.', art: 'fork' },
];
OFFERINGS.forEach((o, i) => { o.id = i; });

export const MEMORY_LABELS = {
  'fed-fox': 'You fed the fox',
  'broke-bell': 'You broke the bell',
  'spared-puppeteer': 'You freed the puppeteer',
  'sang-to-spring': 'You sang to the spring',
  'tuned-choir': 'You tuned the choir',
  'chipped-choir': 'You chipped the choir',
  'took-name-tag': 'You took your name-tag',
  'rang-forgotten': 'You named the forgotten',
};
