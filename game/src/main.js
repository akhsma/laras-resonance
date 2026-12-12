// LARAS browser UI: renders engine state as DOM, forwards clicks/keys to the engine.
import { CARDS, FOES, HEIRLOOMS, OFFERINGS, TONES, ACT_NAMES, MEMORY_LABELS, describeFx } from './data.js';
import {
  newRun, enterNode, availableNodes, actOfFloor, playCard, endTurn, stepEnemy,
  useOffering, takeRewardCard, buyShopCard, buyShopHeirloom, buyShopOffering,
  startShopRemove, leaveShop, restHeal, startRestUpgrade, resolvePick, cancelPick,
  eventChoices, chooseEvent, leaveEvent, foeDef, foeIntent, cardOf, fxOf, costOf,
  score, grade, inst,
} from './engine.js';
import { foeSvg, tunerSvg, glyphSvg } from './art.js';
import { playTone, playGong, playThud, playCoin, playSwish, setMuted, isMuted } from './audio.js';
import { stageShot } from './shots.js';

const stage = document.getElementById('stage');
const params = new URLSearchParams(location.search);
let seed = params.get('seed') || String(Math.floor(Math.random() * 90000) + 10000);
let state = newRun(seed);
let overlay = null; // 'deck' | 'help' | 'map'
let targetIdx = 0;
let logLine = '';
let enemyTimer = null;

if (params.get('shot')) stageShot(state, params.get('shot'));
if (state.battle?.log?.length) logLine = state.battle.log[state.battle.log.length - 1];

function fitStage() {
  const scale = Math.min(innerWidth / 1280, innerHeight / 720);
  stage.style.transform = `translate(-50%, -50%) scale(${scale})`;
}
addEventListener('resize', fitStage);
fitStage();

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => (
  { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

// ------------------------------------------------------------ card rendering
function previewText(ci) {
  const b = state.battle;
  if (!b || state.screen !== 'battle') return '';
  const card = cardOf(ci);
  const fx = fxOf(ci);
  if (card.type === 'gong') {
    const per = state.heirlooms.some((id) => HEIRLOOMS[id].hook === 'gongBonus') ? 2 : 0;
    if (fx.gong) return `▶ cash: ${(fx.gong + per) * b.resonance} dmg${fx.aoe ? ' ALL' : ''}`;
    if (fx.gongBlock) return `▶ cash: ${(fx.gongBlock + per) * b.resonance} Block`;
    if (fx.gongHeal) return `▶ cash: heal ${fx.gongHeal * b.resonance}`;
    return '';
  }
  const nextRes = card.tone === b.lastTone ? b.resonance + 1 : 1;
  const bonus = 3 * nextRes;
  if (fx.d) return `▶ ${fx.d + b.tempo + bonus}${fx.h > 1 ? ` × ${fx.h}` : ''} dmg · Res ×${nextRes}`;
  if (fx.b) return `▶ ${fx.b + bonus} Block · Res ×${nextRes}`;
  return '';
}

function cardHtml(ci, opts = {}) {
  const card = cardOf(ci);
  const fx = fxOf(ci);
  const tone = TONES[card.tone];
  const classes = ['card', opts.size || '', opts.classes || ''].join(' ');
  const match = state.battle && state.screen === 'battle' && card.tone === state.battle.lastTone;
  return `<button class="${classes}${match && opts.inHand ? ' match' : ''}" ${opts.attrs || ''}
      style="border-color:#2a1c05" title="${esc(card.name)} — tone ${tone.n} ${tone.name}">
    <span class="tone-band" style="background:${tone.color}"></span>
    <span class="cost">${costOf(ci)}</span>
    <span class="tone-badge" style="background:${tone.dark}">${tone.n} ${tone.name}</span>
    <span class="cname">${esc(card.name)}${ci.up ? '+' : ''}</span>
    <span class="cart">${glyphSvg(card.art, tone.dark)}</span>
    <span class="ctype">${card.type} · ${card.rarity}</span>
    <span class="ctext">${esc(describeFx(fx))}</span>
    ${opts.inHand ? `<span class="preview">${esc(previewText(ci))}</span>`
      : opts.size === 'big' ? `<span class="preview">tone ${tone.n} ${tone.name} — match it to build Resonance</span>` : ''}
  </button>`;
}

// ------------------------------------------------------------ chrome
function topbarHtml() {
  const floor = state.pos ? state.pos.floor + 1 : 1;
  const heirlooms = state.heirlooms.map((id) =>
    `<span title="${esc(HEIRLOOMS[id].name)}: ${esc(HEIRLOOMS[id].text)}">${glyphSvg(HEIRLOOMS[id].art, '#8a5a10')}</span>`).join('');
  const memory = state.memory.length
    ? `<span class="stat" title="${esc(state.memory.map((m) => MEMORY_LABELS[m] || m).join(' · '))}">◉ Memory ×${state.memory.length}</span>` : '';
  return `<div class="topbar">
    <span class="brand">LARAS</span>
    <span class="stat">♥ ${state.hp}/${state.maxHp}
      <span class="hpbar"><div style="width:${Math.max(0, state.hp / state.maxHp * 100)}%"></div></span></span>
    <span class="stat">◍ ${state.gold} gold</span>
    <span class="stat">Act ${actOfFloor(floor - 1)} · Floor ${floor}/15</span>
    ${memory}
    <span class="heirloom-row">${heirlooms}</span>
    <span class="spacer"></span>
    <button class="icon-btn" data-action="deck">Deck (${state.deck.length}) [D]</button>
    <button class="icon-btn" data-action="mapview">Map [M]</button>
    <button class="icon-btn" data-action="help">How to play [H]</button>
    <button class="icon-btn" data-action="mute">${isMuted() ? '♪ off' : '♪ on'} [U]</button>
  </div>`;
}

// ------------------------------------------------------------ screens
function coverHtml() {
  const fan = ['Ji Strike', 'Gong of Embers', 'Perfect Pitch'].map((name, i) => {
    const ci = inst(CARDS.find((c) => c.name === name).id, i === 1);
    return `<div style="transform:rotate(${(i - 1) * 11}deg) translateY(${Math.abs(i - 1) * 16}px)">${cardHtml(ci)}</div>`;
  }).join('');
  return `<div class="screen">
    <div style="display:flex;gap:30px;flex:1;min-height:0">
      <div style="width:660px;flex:none;padding-top:18px">
        <div style="font-size:19px;letter-spacing:5px;color:#b9aede;font-weight:800">A ROGUELIKE DECKBUILDER IN FIVE TONES</div>
        <h1 class="logo">LARAS</h1>
        <p class="hook">Tune your deck like a gamelan. Every card rings a pelog tone —
          <b>match the previous tone to build Resonance</b> (+3 damage &amp; Block per stack),
          then <b>cash it all in with a gong card</b>. Climb the shadow-puppet mountain:
          it remembers everything you do.</p>
        <div class="chips">
          <span class="chip">48 cards</span><span class="chip">18 foes · 3 elites · 1 Keeper</span>
          <span class="chip">3 acts · 15-floor branching map</span><span class="chip">12 heirlooms</span>
          <span class="chip">8 events</span><span class="chip">6 offerings</span>
          <span class="chip">a mountain that remembers</span>
        </div>
        <button class="big-btn" data-action="start">▶ &nbsp;BEGIN THE CLIMB</button>
        <div style="margin-top:20px;font-size:17px;color:#d8cdf5;font-weight:700">The five pelog tones:&nbsp;
          ${Object.values(TONES).map((t) => `<span class="tone-dot" style="background:${t.dark}">${t.n}</span> ${t.name}`).join('&nbsp;&nbsp;')}
        </div>
        <div class="controls-line">Mouse or keys: <b>1–9</b> play card · <b>E</b> end turn · <b>D</b> deck ·
          <b>M</b> map · <b>H</b> help · <b>U</b> mute &nbsp;·&nbsp; seed <b>${esc(state.seed)}</b> (?seed= to share a run)</div>
      </div>
      <div style="flex:1;position:relative">
        <div style="position:absolute;right:6px;top:-8px;width:330px;height:330px;border-radius:50%;
          background:radial-gradient(circle,#f6d98a 0 24%,#c9973f 25% 42%,#8a5a10 43% 56%,#e8bd5a 57% 76%,#6e4d0e 77% 100%);
          border:5px solid #2a1c05;box-shadow:0 18px 44px rgba(0,0,0,.6)"></div>
        <div style="position:absolute;right:118px;top:52px;width:210px">${tunerSvg()}</div>
        <div style="position:absolute;left:-6px;bottom:36px;display:flex">${fan}</div>
      </div>
    </div>
  </div>`;
}

const NODE_STYLE = {
  battle: { icon: '⚔', color: '#ef7d5d', label: 'Battle' },
  elite: { icon: '★', color: '#f0c94f', label: 'Elite' },
  event: { icon: '?', color: '#9a7bff', label: 'Event' },
  shop: { icon: '$', color: '#7ac74f', label: 'Shop' },
  rest: { icon: '☾', color: '#7fb2d9', label: 'Rest / Tune' },
  treasure: { icon: '◆', color: '#ef5d8f', label: 'Treasure' },
  boss: { icon: '♛', color: '#e05d4f', label: 'Gatekeeper / Keeper' },
};
const nodeXY = (node) => ({
  x: 62 + node.floor * 76,
  y: node.type === 'boss' ? 232 : 92 + node.col * 140,
});

function mapHtml(readOnly = false) {
  const avail = readOnly ? [] : availableNodes(state);
  const bands = [0, 1, 2].map((act) => {
    const x = 62 + act * 5 * 76 - 38;
    const colors = ['rgba(47,191,174,.10)', 'rgba(224,93,79,.10)', 'rgba(154,123,255,.13)'];
    return `<div class="act-band" style="left:${x}px;width:${5 * 76}px;background:${colors[act]}">
      <div class="act-label">ACT ${act + 1} — ${ACT_NAMES[act].toUpperCase()}</div></div>`;
  }).join('');
  let edges = '';
  for (const floor of state.map) {
    for (const node of floor) {
      const a = nodeXY(node);
      for (const c of node.edges) {
        const b = nodeXY(state.map[node.floor + 1][c]);
        const live = avail.some((n) => n.floor === node.floor + 1 && n.col === c)
          && state.pos && state.pos.floor === node.floor && state.pos.col === node.col;
        edges += `<line x1="${a.x}" y1="${a.y}" x2="${b.x}" y2="${b.y}"
          stroke="${live ? '#ffd76a' : 'rgba(201,151,63,.45)'}" stroke-width="${live ? 4.5 : 2.5}"
          stroke-dasharray="${live ? '0' : '6 6'}"/>`;
      }
    }
  }
  const nodes = state.map.flat().map((node) => {
    const { x, y } = nodeXY(node);
    const st = NODE_STYLE[node.type];
    const isAvail = avail.some((n) => n.floor === node.floor && n.col === node.col);
    const isCurrent = state.pos && state.pos.floor === node.floor && state.pos.col === node.col;
    return `<button class="map-node${node.done ? ' done' : ''}${isCurrent ? ' current' : ''}${isAvail ? ' avail' : ''}"
      style="left:${x}px;top:${y}px;background:${st.color}"
      ${isAvail ? `data-action="node" data-floor="${node.floor}" data-col="${node.col}"` : 'disabled'}
      title="Floor ${node.floor + 1}: ${st.label}">${st.icon}</button>`;
  }).join('');
  const legend = Object.values(NODE_STYLE).map((st) =>
    `<span><span class="dot" style="background:${st.color}">${st.icon}</span>${st.label}</span>`).join('');
  const prompt = readOnly ? 'The road so far — and the road that ends the run.'
    : state.pos ? 'Choose your next room. The summit gate ends the run, one way or another.'
      : 'Three roads up the Bamboo Stair. Choose your first room.';
  return `<div class="screen">${topbarHtml()}
    <div class="map-title"><h2>THE MOUNTAIN</h2><span class="sub">${prompt}</span></div>
    <div class="map-board">${bands}
      <svg style="position:absolute;inset:0;width:100%;height:100%" viewBox="0 0 1204 500" preserveAspectRatio="none">${edges}</svg>
      ${nodes}
    </div>
    <div class="map-legend">${legend}</div>
  </div>`;
}

function intentHtml(foe) {
  const intent = foeIntent(foe);
  const labels = {
    atk: `⚔ ${Math.max(0, intent.amt + foe.strength)}${intent.hits > 1 ? ` × ${intent.hits}` : ''}`,
    block: `⛨ Block ${intent.amt}`,
    buff: `▲ Strength +${intent.amt}`,
    debuff: `♪ Mutes you`,
    summon: `✦ Summons help`,
  };
  return `<span class="intent ${intent.kind}" title="Intent: what this foe does next">${labels[intent.kind]}</span>`;
}

function statusChips(foe) {
  const chips = [];
  if (foe.block > 0) chips.push(`<span class="status-chip" style="background:#7fb2d9">⛨ ${foe.block} Block</span>`);
  if (foe.strength !== 0) chips.push(`<span class="status-chip" style="background:#f0c94f">▲ ${foe.strength > 0 ? '+' : ''}${foe.strength} Strength</span>`);
  if (foe.status.cr > 0) chips.push(`<span class="status-chip" style="background:#ef7d5d">Cracked ${foe.status.cr} (+50% taken)</span>`);
  if (foe.status.mu > 0) chips.push(`<span class="status-chip" style="background:#9a7bff;color:#fff">Muted ${foe.status.mu} (−25% dealt)</span>`);
  if (foe.status.ru > 0) chips.push(`<span class="status-chip" style="background:#b87333;color:#fff">Rust ${foe.status.ru}/turn</span>`);
  return chips.length ? `<div class="status-chips">${chips.join('')}</div>` : '<div class="status-chips"></div>';
}

function battleHtml() {
  const b = state.battle;
  const foes = b.foes.map((foe, i) => {
    const def = foeDef(foe);
    const dead = foe.hp <= 0;
    return `<div class="foe${dead ? ' dead' : ''}${i === targetIdx && !dead ? ' targeted' : ''}" data-foe="${i}">
      ${dead ? '<span class="intent block">silenced</span>' : intentHtml(foe)}
      <div data-action="target" data-index="${i}" style="cursor:pointer" title="Click to target">${foeSvg(foe, def)}</div>
      <div class="foe-name">${esc(def.name)}</div>
      <div class="foe-line">${esc(def.line)}</div>
      <div class="foe-hp"><div style="width:${Math.max(0, foe.hp / foe.maxHp * 100)}%"></div>
        <span>♥ ${Math.max(0, foe.hp)} / ${foe.maxHp}</span></div>
      ${statusChips(foe)}
    </div>`;
  }).join('');
  const lastTone = b.lastTone ? TONES[b.lastTone] : null;
  const playerChips = [
    b.block > 0 ? `<span class="status-chip" style="background:#7fb2d9">⛨ ${b.block} Block</span>` : '',
    b.tempo > 0 ? `<span class="status-chip" style="background:#7ac74f">Tempo +${b.tempo}</span>` : '',
    b.muted > 0 ? `<span class="status-chip" style="background:#9a7bff;color:#fff">Muted (−25% dmg)</span>` : '',
  ].join('');
  const handWidth = Math.min(150, Math.max(104, Math.floor(848 / Math.max(1, b.hand.length)) - 6));
  const hand = b.hand.map((ci, i) => {
    const playable = costOf(ci) <= b.energy && !b.enemyQueue;
    return cardHtml(ci, {
      inHand: true,
      classes: playable ? 'playable' : 'unplayable',
      attrs: `data-action="card" data-index="${i}" style="width:${handWidth}px"`,
    });
  }).join('');
  const offerings = state.offerings.map((id, i) =>
    `<button class="offering" data-action="offering" data-index="${i}"
       title="${esc(OFFERINGS[id].name)}: ${esc(OFFERINGS[id].text)}">${glyphSvg(OFFERINGS[id].art, '#8a5a10')}</button>`).join('');
  return `<div class="screen">${topbarHtml()}
    ${b.bossNotes.length ? `<div class="boss-notes">${esc(b.bossNotes.join(' '))}</div>` : ''}
    <div class="battle-main">
      <div class="player-panel" data-player="1">
        ${tunerSvg()}
        <div class="resonance">
          <div class="gong-ring" id="gong-ring"><span class="res-num">${b.resonance}</span></div>
          <div>
            <div class="res-label">RESONANCE</div>
            <div class="res-bonus">+${3 * b.resonance} dmg &amp; Block</div>
            <div class="res-last">${lastTone
              ? `last tone <span class="tone-dot" style="background:${lastTone.dark}">${lastTone.n}</span> ${lastTone.name} — match it to grow`
              : 'play a card to start the chain'}</div>
          </div>
        </div>
        <div class="status-chips">${playerChips}</div>
      </div>
      <div class="foes">${foes}</div>
    </div>
    <div class="log-line">${esc(logLine)}</div>
    <div class="battle-bottom">
      <div class="energy-wrap">
        <div class="energy-orb"><span class="e-num">${b.energy}</span><span class="e-label">ENERGY</span></div>
        <div class="piles">
          <span class="pile"><b>${b.drawPile.length}</b>deck</span>
          <span class="pile"><b>${b.discard.length}</b>discard</span>
          <span class="pile"><b>${b.exhaust.length}</b>exhaust</span>
        </div>
      </div>
      <div class="hand">${hand || '<div style="font-size:20px;color:#b9aede;padding-bottom:70px">No cards in hand — end the turn.</div>'}</div>
      <div class="end-wrap">
        <div class="offerings">${offerings}</div>
        <div style="font-size:14px;color:#b9aede;font-weight:700">${state.offerings.length ? 'offerings (click to use)' : ''}</div>
        <button class="big-btn end-btn" data-action="endturn" ${b.enemyQueue ? 'disabled' : ''}>
          ${b.enemyQueue ? 'FOES ACT…' : 'END TURN [E]'}</button>
        <div style="font-size:14.5px;color:#b9aede">turn ${b.turn} · Resonance halves</div>
      </div>
    </div>
  </div>`;
}

function rewardHtml() {
  const r = state.reward;
  const gained = [
    `<span class="chip">+${r.gold} gold</span>`,
    r.heirloom != null ? `<span class="chip">Heirloom: ${esc(HEIRLOOMS[r.heirloom].name)} — ${esc(HEIRLOOMS[r.heirloom].text)}</span>` : '',
    r.offering != null ? `<span class="chip">Offering: ${esc(OFFERINGS[r.offering].name)}</span>` : '',
  ].join('');
  const titles = { elite: 'ELITE SILENCED', boss: 'GATE OPEN', treasure: 'TREASURE FOUND', battle: 'ROOM CLEARED' };
  return `<div class="screen">${topbarHtml()}
    <div class="center-col">
      <h2 class="screen-title">${titles[r.nodeType] || 'ROOM CLEARED'}</h2>
      <div class="chips" style="justify-content:center;max-width:1000px">${gained}</div>
      <div class="screen-sub">Choose <b>one card</b> for your deck — mind its tone. A deck that chains is a deck that rings.</div>
      <div class="card-row">${r.cards.map((id) =>
        cardHtml(inst(id), { size: 'big', classes: 'playable', attrs: `data-action="reward-card" data-id="${id}"` })).join('')}</div>
      <button class="btn" data-action="reward-skip" style="font-size:19px;padding:11px 30px">Skip — keep the deck lean</button>
    </div>
  </div>`;
}

function shopHtml() {
  const s = state.shop;
  const cardItems = s.cards.map((item, i) => `<div>
      ${cardHtml(inst(item.id), { classes: item.sold ? 'unplayable' : '' })}
      <div class="price-tag">${item.sold ? 'SOLD' : `◍ ${item.price}`}</div>
      <div style="text-align:center"><button class="btn" data-action="shop-card" data-index="${i}"
        ${item.sold || state.gold < item.price ? 'disabled' : ''}>Buy</button></div></div>`).join('');
  const heirloomItems = s.heirlooms.map((item, i) => `<div class="panel" style="width:250px;text-align:center;padding:16px">
      <div style="width:64px;height:64px;margin:0 auto">${glyphSvg(HEIRLOOMS[item.id].art, '#c9973f')}</div>
      <div style="font-size:20px;font-weight:900;color:#ffd76a">${esc(HEIRLOOMS[item.id].name)}</div>
      <div style="font-size:15.5px;color:#efe3c2;min-height:42px">${esc(HEIRLOOMS[item.id].text)}</div>
      <div class="price-tag">${item.sold ? 'SOLD' : `◍ ${item.price}`}</div>
      <button class="btn" data-action="shop-heirloom" data-index="${i}"
        ${item.sold || state.gold < item.price ? 'disabled' : ''}>Buy heirloom</button></div>`).join('');
  return `<div class="screen">${topbarHtml()}
    <h2 class="screen-title" style="font-size:38px">THE NIGHT MARKET</h2>
    <div class="screen-sub" style="margin:4px auto 12px">“Tones, tuner, tones. I sell only the true ones.” &nbsp;·&nbsp; You have <b>◍ ${state.gold}</b></div>
    <div class="card-row" style="gap:20px">${cardItems}</div>
    <div style="display:flex;gap:20px;justify-content:center;margin-top:16px;align-items:stretch">
      ${heirloomItems}
      <div class="panel" style="width:250px;text-align:center;padding:16px">
        <div style="width:64px;height:64px;margin:0 auto">${glyphSvg(OFFERINGS[s.offering.id].art, '#c9973f')}</div>
        <div style="font-size:20px;font-weight:900;color:#ffd76a">${esc(OFFERINGS[s.offering.id].name)}</div>
        <div style="font-size:15.5px;color:#efe3c2;min-height:42px">${esc(OFFERINGS[s.offering.id].text)} (offering)</div>
        <div class="price-tag">${s.offering.sold ? 'SOLD' : `◍ ${s.offering.price}`}</div>
        <button class="btn" data-action="shop-offering"
          ${s.offering.sold || state.gold < s.offering.price || state.offerings.length >= 3 ? 'disabled' : ''}>Buy offering</button>
      </div>
      <div class="panel" style="width:250px;text-align:center;padding:16px">
        <div style="font-size:44px;color:#ffd76a">✂</div>
        <div style="font-size:20px;font-weight:900;color:#ffd76a">Unstring a Card</div>
        <div style="font-size:15.5px;color:#efe3c2;min-height:42px">Remove one card from your deck, forever.</div>
        <div class="price-tag">${s.removed ? 'DONE' : `◍ ${s.removePrice}`}</div>
        <button class="btn" data-action="shop-remove"
          ${s.removed || state.gold < s.removePrice ? 'disabled' : ''}>Remove a card</button>
      </div>
    </div>
    <div style="text-align:center;margin-top:16px">
      <button class="big-btn" data-action="shop-leave" style="font-size:21px;padding:11px 36px">LEAVE THE MARKET</button></div>
  </div>`;
}

function restHtml() {
  const healAmt = Math.round(state.maxHp * 0.3)
    + state.heirlooms.reduce((n, id) => n + (HEIRLOOMS[id].hook === 'restHeal' ? HEIRLOOMS[id].amt : 0), 0);
  return `<div class="screen">${topbarHtml()}
    <div class="center-col">
      <div style="font-size:74px;color:#7fb2d9">☾</div>
      <h2 class="screen-title">A QUIET LEDGE</h2>
      <div class="screen-sub">Bronze cools. Strings settle. The mountain waits — politely, this once.</div>
      <div style="display:flex;gap:26px">
        <button class="choice-btn" style="width:400px;text-align:center" data-action="rest-heal">
          <span class="cl">Rest</span><div class="ch">Heal ${healAmt} HP (now ${state.hp}/${state.maxHp}).</div></button>
        <button class="choice-btn" style="width:400px;text-align:center" data-action="rest-upgrade">
          <span class="cl">Tune a Card</span><div class="ch">Upgrade one card forever: bigger numbers, cheaper heavy cards.</div></button>
      </div>
    </div>
  </div>`;
}

function eventHtml() {
  const ev = state.event;
  const choices = eventChoices(state).map((choice) => `
    <button class="choice-btn" data-action="event-choice" data-index="${choice.index}"
      ${choice.available || ev.resolved ? '' : 'disabled'} ${ev.resolved ? 'disabled' : ''}>
      <span class="cl">${esc(choice.label)}${choice.needs && !choice.available ? ' 🔒' : ''}</span>
      <div class="ch">${esc(choice.hint)}${choice.needs ? ' (the mountain remembers)' : ''}</div>
    </button>`).join('');
  return `<div class="screen">${topbarHtml()}
    <div class="center-col">
      <div style="width:104px;height:104px">${glyphSvg(ev.def.art, '#c9973f')}</div>
      <h2 class="screen-title">${esc(ev.def.title)}</h2>
      <div class="screen-sub">${esc(ev.def.body)}</div>
      <div>${choices}</div>
      ${ev.resolved ? `<div class="screen-sub" style="color:#ffd76a;font-weight:700">${esc(ev.resolved)}</div>
        <button class="big-btn" data-action="event-leave" style="font-size:21px;padding:11px 36px">CLIMB ON</button>` : ''}
    </div>
  </div>`;
}

function pickHtml() {
  const pick = state.pick;
  const cards = state.deck.map((ci, i) => {
    const disabled = pick.kind === 'upgrade' && ci.up;
    return cardHtml(ci, {
      size: 'small',
      classes: disabled ? 'unplayable' : 'playable',
      attrs: disabled ? 'disabled' : `data-action="pick-card" data-index="${i}"`,
    });
  }).join('');
  return `<div class="screen">${topbarHtml()}
    <h2 class="screen-title" style="font-size:38px">${pick.kind === 'upgrade' ? 'TUNE WHICH CARD?' : 'UNSTRING WHICH CARD?'}</h2>
    <div class="screen-sub" style="margin:4px auto 14px">${pick.kind === 'upgrade'
      ? 'Upgraded cards hit and guard harder; heavy cards cost 1 less.'
      : 'It leaves your deck for the rest of the run.'}</div>
    <div class="deck-grid" style="overflow:auto;flex:1;align-content:flex-start">${cards}</div>
    <div style="text-align:center;margin-top:12px"><button class="btn" data-action="pick-cancel">Never mind</button></div>
  </div>`;
}

function endHtml() {
  const won = state.screen === 'victory';
  const s = state.stats;
  const memory = state.memory.length
    ? state.memory.map((m) => MEMORY_LABELS[m] || m).join(' · ')
    : 'Nothing. The mountain forgets you already.';
  return `<div class="screen">${topbarHtml()}
    <div class="center-col">
      <h2 class="screen-title" style="font-size:58px">${won ? 'THE LAST GONG RINGS TRUE' : 'THE MOUNTAIN KEEPS YOUR SONG'}</h2>
      <div class="screen-sub">${won
        ? 'Ratu Laras lowers her mallets. “Again, tuner. From the top — together this time.”'
        : `You fell on floor ${state.pos ? state.pos.floor + 1 : 1} of 15. The puppets fold your shadow into theirs.`}</div>
      <div style="display:flex;gap:34px;align-items:center">
        <div style="text-align:center"><div class="grade">${grade(state)}</div>
          <div style="font-size:18px;color:#d8cdf5;font-weight:800">SCORE ${score(state)}</div></div>
        <div class="stats-grid">
          <div class="stat-box"><b>${s.floorsCleared}/15</b><span>floors climbed</span></div>
          <div class="stat-box"><b>${s.kills}</b><span>foes silenced</span></div>
          <div class="stat-box"><b>×${s.maxResonance}</b><span>peak Resonance</span></div>
          <div class="stat-box"><b>${s.cardsPlayed}</b><span>cards played</span></div>
          <div class="stat-box"><b>${state.deck.length}</b><span>cards in deck</span></div>
          <div class="stat-box"><b>${state.heirlooms.length}</b><span>heirlooms held</span></div>
          <div class="stat-box"><b>${s.goldEarned}</b><span>gold earned</span></div>
          <div class="stat-box"><b>${state.hp}</b><span>HP remaining</span></div>
        </div>
      </div>
      <div class="screen-sub" style="font-size:17px">◉ The mountain remembers: ${esc(memory)}</div>
      <div style="display:flex;gap:18px">
        <button class="big-btn" data-action="restart-new" style="font-size:21px;padding:12px 34px">NEW CLIMB (new seed)</button>
        <button class="btn" data-action="restart-same" style="font-size:19px">Retry seed ${esc(state.seed)}</button>
      </div>
    </div>
  </div>`;
}

// ------------------------------------------------------------ overlays
function overlayHtml() {
  if (!overlay) return '';
  if (overlay === 'deck') {
    const byTone = {};
    for (const ci of state.deck) byTone[cardOf(ci).tone] = (byTone[cardOf(ci).tone] || 0) + 1;
    const toneLine = Object.values(TONES).map((t) =>
      `<span class="chip"><span class="tone-dot" style="background:${t.dark}">${t.n}</span> ${t.name} × ${byTone[t.n] || 0}</span>`).join('');
    const sorted = [...state.deck].sort((a, b) => cardOf(a).tone - cardOf(b).tone || costOf(a) - costOf(b));
    return `<div class="overlay"><div class="panel" style="width:1080px">
      <h2 class="screen-title" style="font-size:34px">YOUR DECK (${state.deck.length})</h2>
      <div class="chips" style="justify-content:center;max-width:none">${toneLine}</div>
      <div class="deck-grid">${sorted.map((ci) => cardHtml(ci, { size: 'small' })).join('')}</div>
      <div style="text-align:center;margin-top:14px"><button class="btn" data-action="close-overlay">Close [D]</button></div>
    </div></div>`;
  }
  if (overlay === 'map') {
    return `<div class="overlay"><div style="position:relative;width:1240px;height:680px">
      ${mapHtml(true)}
      <button class="btn" data-action="close-overlay" style="position:absolute;right:26px;bottom:16px;z-index:9">Close [M]</button>
    </div></div>`;
  }
  // help
  const toneDots = Object.values(TONES).map((t) =>
    `<span class="tone-dot" style="background:${t.dark}">${t.n}</span> ${t.name}`).join(' &nbsp; ');
  return `<div class="overlay"><div class="panel" style="width:1020px">
    <h2 class="screen-title" style="font-size:36px">HOW TO PLAY LARAS</h2>
    <div class="help-cols" style="margin-top:16px">
      <div style="flex:1.25">
        <h3>Resonance — the whole game</h3>
        <p>Every card rings one pelog tone: ${toneDots}.<br>
        Play a card whose tone <b>matches the previous card</b> and Resonance grows by 1.
        A different tone restarts the chain at 1. Each stack adds <b>+3 damage</b> to attacks
        and <b>+3 Block</b> to skills — so order your hand like a melody.</p>
        <p style="margin-top:9px"><b>Gong cards</b> cash in <b>all</b> Resonance at once for a huge
        effect, then the chain falls silent. Ending your turn <b>halves</b> Resonance (rounded down),
        but the last tone stays — plan across turns.</p>
        <p style="margin-top:9px">Cards that would match glow gold; the green line on each card
        previews exactly what it does <i>right now</i>.</p>
      </div>
      <div style="flex:1">
        <h3>Combat &amp; the climb</h3>
        <p><b>3 Energy</b> a turn, draw 5. Foe badges show <b>intent</b>: ⚔ attack, ⛨ block,
        ▲ buff, ♪ mute, ✦ summon. Click a foe to target it.</p>
        <p style="margin-top:9px"><b>Cracked</b> foes take +50% damage. <b>Muted</b> deals −25%.
        <b>Rust</b> bites every turn. <b>Tempo</b> strengthens your attacks.</p>
        <p style="margin-top:9px">Climb <b>15 floors in 3 acts</b>: battles, elites, events, shops,
        rests, treasure, gatekeepers — and Ratu Laras at the summit. Events leave
        <b>Memory marks</b>; the mountain, and the Keeper, react to them.</p>
        <p style="margin-top:9px"><b>Keys:</b> 1–9 play card · E/Space end turn · D deck ·
        M map · H help · U mute · Esc close</p>
      </div>
    </div>
    <div style="text-align:center;margin-top:18px"><button class="big-btn" data-action="close-overlay"
      style="font-size:20px;padding:10px 34px">BACK TO THE CLIMB</button></div>
  </div></div>`;
}

function render() {
  const screens = {
    title: coverHtml, map: () => mapHtml(false), battle: battleHtml,
    reward: rewardHtml, shop: shopHtml, rest: restHtml, event: eventHtml,
    pick: pickHtml, victory: endHtml, gameover: endHtml,
  };
  stage.innerHTML = (screens[state.screen] || coverHtml)() + overlayHtml();
}

// ------------------------------------------------------------ floaters & events
function floaters(events) {
  for (const ev of events) {
    let el = null;
    let text = '';
    let color = '#ffd76a';
    if (ev.type === 'damage' || ev.type === 'rust') {
      el = stage.querySelector(`[data-foe="${ev.foe}"]`);
      text = ev.amount > 0 ? `−${ev.amount}` : 'blocked';
      color = ev.type === 'rust' ? '#e8a06a' : '#ff8a70';
    } else if (ev.type === 'playerDamage') {
      el = stage.querySelector('[data-player]');
      text = ev.amount > 0 ? `−${ev.amount}` : 'blocked';
      color = '#ff5d7a';
    } else if (ev.type === 'gong') {
      el = stage.querySelector('[data-player]');
      text = `GONG ×${ev.stacks}!`;
    } else if (ev.type === 'kill') {
      el = stage.querySelector(`[data-foe="${ev.foe}"]`);
      text = 'silenced';
      color = '#b8f2e8';
    }
    if (!el || !text) continue;
    const r = el.getBoundingClientRect();
    const sr = stage.getBoundingClientRect();
    const scale = sr.width / 1280;
    const div = document.createElement('div');
    div.className = 'floater';
    div.textContent = text;
    div.style.color = color;
    div.style.left = `${(r.left - sr.left) / scale + r.width / scale / 2 - 30 + Math.random() * 36}px`;
    div.style.top = `${(r.top - sr.top) / scale + 30}px`;
    stage.appendChild(div);
    setTimeout(() => div.remove(), 1200);
  }
}

function describeEvents(events) {
  const lines = [];
  for (const ev of events) {
    if (ev.type === 'play') lines.push(`${ev.card} rings ${TONES[ev.tone].name}.`);
    if (ev.type === 'gong') lines.push(`The gong cashes in ${ev.stacks} Resonance!`);
    if (ev.type === 'damage' && ev.amount > 0) lines.push(`${ev.amount} damage${ev.blocked ? ` (${ev.blocked} blocked)` : ''}.`);
    if (ev.type === 'kill') lines.push(`${ev.label} is silenced.`);
    if (ev.type === 'playerDamage') lines.push(ev.amount > 0 ? `You take ${ev.amount}.` : 'Your Block holds.');
    if (ev.type === 'foeBlock') lines.push(`${ev.label} gains ${ev.amount} Block.`);
    if (ev.type === 'foeBuff') lines.push(`${ev.label} grows stronger.`);
    if (ev.type === 'debuff') lines.push(`${ev.label} mutes your strings.`);
    if (ev.type === 'summon') lines.push(`${ev.label} calls for help!`);
    if (ev.type === 'rust') lines.push(`Rust bites ${ev.label} for ${ev.amount}.`);
    if (ev.type === 'decay') lines.push(`Resonance settles ${ev.from} → ${ev.to}.`);
    if (ev.type === 'newTurn') lines.push(`Turn ${ev.turn} — your move, tuner.`);
  }
  return lines.slice(-3).join(' ');
}

function afterAction(events, { pulse = false } = {}) {
  if (events?.length) logLine = describeEvents(events) || logLine;
  if (state.battle) {
    const alive = state.battle.foes.findIndex((f) => f.hp > 0);
    if (alive >= 0 && (state.battle.foes[targetIdx]?.hp <= 0)) targetIdx = alive;
  }
  render();
  if (events?.length) floaters(events);
  if (pulse) {
    const ring = document.getElementById('gong-ring');
    if (ring) ring.classList.add('pulse');
  }
}

// ------------------------------------------------------------ actions
function doPlayCard(index) {
  if (state.screen !== 'battle' || overlay) return;
  const ci = state.battle.hand[index];
  if (!ci) return;
  const card = cardOf(ci);
  const events = playCard(state, index, targetIdx);
  if (!events) { logLine = 'Not enough Energy for that card.'; render(); return; }
  if (card.type === 'gong') playGong(state.battle.resonance + 3);
  else playTone(card.tone, state.battle.resonance);
  playSwish();
  afterAction(events, { pulse: true });
}

function doEndTurn() {
  if (state.screen !== 'battle' || overlay || state.battle.enemyQueue) return;
  const events = endTurn(state);
  afterAction(events);
  const step = () => {
    if (!state.battle?.enemyQueue) { enemyTimer = null; return; }
    const { done, events: evs } = stepEnemy(state);
    if (evs.some((e) => e.type === 'playerDamage' && e.amount > 0)) playThud();
    afterAction(evs);
    if (!done) enemyTimer = setTimeout(step, 620);
    else enemyTimer = null;
  };
  enemyTimer = setTimeout(step, 520);
}

function restart(newSeed) {
  if (enemyTimer) clearTimeout(enemyTimer);
  enemyTimer = null;
  seed = newSeed;
  state = newRun(seed);
  state.screen = 'map';
  overlay = null;
  targetIdx = 0;
  logLine = '';
  render();
}

const ACTIONS = {
  start: () => { state.screen = 'map'; playGong(2); render(); },
  node: (el) => {
    enterNode(state, Number(el.dataset.floor), Number(el.dataset.col));
    targetIdx = 0;
    logLine = state.battle?.log?.[state.battle.log.length - 1] || '';
    playSwish();
    render();
  },
  card: (el) => doPlayCard(Number(el.dataset.index)),
  target: (el) => { targetIdx = Number(el.dataset.index); render(); },
  endturn: () => doEndTurn(),
  offering: (el) => {
    const events = useOffering(state, Number(el.dataset.index), targetIdx);
    if (events) { playCoin(); afterAction(events, { pulse: true }); }
  },
  'reward-card': (el) => { takeRewardCard(state, Number(el.dataset.id)); playCoin(); render(); },
  'reward-skip': () => { takeRewardCard(state, null); render(); },
  'shop-card': (el) => { if (buyShopCard(state, Number(el.dataset.index))) playCoin(); render(); },
  'shop-heirloom': (el) => { if (buyShopHeirloom(state, Number(el.dataset.index))) playCoin(); render(); },
  'shop-offering': () => { if (buyShopOffering(state)) playCoin(); render(); },
  'shop-remove': () => { startShopRemove(state); render(); },
  'shop-leave': () => { leaveShop(state); render(); },
  'rest-heal': () => { restHeal(state); playTone(5, 1); render(); },
  'rest-upgrade': () => { startRestUpgrade(state); render(); },
  'pick-card': (el) => { resolvePick(state, Number(el.dataset.index)); playTone(3, 2); render(); },
  'pick-cancel': () => { cancelPick(state); render(); },
  'event-choice': (el) => { chooseEvent(state, Number(el.dataset.index)); playTone(2, 1); render(); },
  'event-leave': () => { leaveEvent(state); render(); },
  deck: () => { overlay = overlay === 'deck' ? null : 'deck'; render(); },
  mapview: () => { overlay = overlay === 'map' ? null : 'map'; render(); },
  help: () => { overlay = overlay === 'help' ? null : 'help'; render(); },
  mute: () => { setMuted(!isMuted()); render(); },
  'close-overlay': () => { overlay = null; render(); },
  'restart-new': () => restart(String(Math.floor(Math.random() * 90000) + 10000)),
  'restart-same': () => restart(state.seed),
};

stage.addEventListener('click', (event) => {
  const el = event.target.closest('[data-action]');
  if (!el || el.disabled) return;
  const fn = ACTIONS[el.dataset.action];
  if (fn) fn(el);
});

addEventListener('keydown', (event) => {
  const key = event.key.toLowerCase();
  if (key === 'escape') { overlay = null; render(); return; }
  if (key === 'd') return ACTIONS.deck();
  if (key === 'm') return ACTIONS.mapview();
  if (key === 'h') return ACTIONS.help();
  if (key === 'u') return ACTIONS.mute();
  if (overlay) return;
  if (state.screen === 'title' && (key === 'enter' || key === ' ')) return ACTIONS.start();
  if (state.screen === 'battle') {
    if (key >= '1' && key <= '9') doPlayCard(Number(key) - 1);
    else if (key === 'e' || key === ' ') { event.preventDefault(); doEndTurn(); }
  }
});

render();
window.__laras = { get state() { return state; }, doPlayCard, doEndTurn, FOES };
