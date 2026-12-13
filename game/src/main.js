// Emberfall Sigils — a roguelike deckbuilder.
// Climb the burning tower: branch through the map, draft sigil cards,
// stack Burn, hoard relics, and bring down the Pyre Colossus.

import { Rng, clamp, formatSeed } from './random.js';
import { CARDS, CARD_BY_ID, starterDeck, resolveCard, rewardPool, cardPrice } from './cards.js';
import { ENEMY_BY_ID, spawnEnemy, encounterFor, nextIntent, intentLabel, intentIcon } from './enemies.js';
import { RELIC_BY_ID, randomRelic, relicPrice } from './relics.js';
import { NODE_META, FLOORS, generateMap, nodeById, reachableNodes, nodePosition } from './map.js';
import {
  resolveCardFx, enemyAct, tickBurn, decayStatuses, combatOutcome, goldReward,
} from './combat.js';
import {
  esc, cardHtml, statusChips, hpBar, relicRow, relicNameList, enemyArt, heroArt,
  emberField, towerBackdrop,
} from './render.js';

// Ascension: chosen on the title screen, it really bends the run —
// tougher foes and harder hits in exchange for richer gold.
const ASCENSIONS = [
  { name: 'Kindled', desc: 'The tower as written.', hpMul: 1, foeStr: 0, goldMul: 1 },
  { name: 'Ascension I', desc: 'Foes +15% HP, +1 STR · +25% gold.', hpMul: 1.15, foeStr: 1, goldMul: 1.25 },
  { name: 'Ascension II', desc: 'Foes +30% HP, +2 STR · +60% gold.', hpMul: 1.3, foeStr: 2, goldMul: 1.6 },
];
import { sfx, setMuted, isMuted } from './audio.js';

const params = new URLSearchParams(location.search);
const SHOT = params.get('shot');
let uidCounter = 1;
const nextUid = () => `c${uidCounter++}`;

const G = {
  seed: params.get('seed') || String(Math.floor(Math.random() * 900000) + 100000),
  rng: null,
  screen: 'title',
  player: null,
  map: null,
  currentNodeId: null,
  floor: 0,
  combat: null,
  reward: null,
  shop: null,
  event: null,
  selectedUid: null,
  overlay: null, // {kind:'deck'|'upgrade'|'remove', ...}
  log: '',
  stats: { battles: 0, elites: 0, cardsPlayed: 0, damageDealt: 0, goldEarned: 0, floorsClimbed: 0 },
  phoenixUsed: false,
  muted: false,
  ascension: 0,
};

function freshPlayer() {
  return {
    hp: 80, maxHp: 80, gold: 99,
    deck: starterDeck().map((c) => ({ ...c, uid: nextUid() })),
    relics: [],
    block: 0, burn: 0, weak: 0, vuln: 0, str: 0, regen: 0, thorns: 0,
  };
}

function newRun(seed) {
  G.seed = seed;
  G.rng = new Rng(seed);
  G.player = freshPlayer();
  G.map = generateMap(G.rng);
  G.currentNodeId = null;
  G.floor = 0;
  G.combat = null;
  G.reward = null;
  G.shop = null;
  G.event = null;
  G.selectedUid = null;
  G.overlay = null;
  G.log = '';
  G.stats = { battles: 0, elites: 0, cardsPlayed: 0, damageDealt: 0, goldEarned: 0, floorsClimbed: 0 };
  G.phoenixUsed = false;
}

function hasRelic(id) {
  return G.player.relics.includes(id);
}

function gainRelic(id) {
  if (!id || hasRelic(id)) return null;
  G.player.relics.push(id);
  if (id === 'kiln-heart') {
    G.player.maxHp += 12;
    G.player.hp = Math.min(G.player.maxHp, G.player.hp + 12);
  }
  return RELIC_BY_ID[id];
}

// ---------------------------------------------------------------- combat
function startCombat(kind) {
  const p = G.player;
  p.block = hasRelic('wardens-key') ? 8 : 0;
  p.burn = 0; p.weak = 0; p.vuln = 0; p.str = 0; p.regen = 0;
  p.thorns = hasRelic('briar-charm') ? 2 : 0;
  const ids = encounterFor(G.floor, G.rng, kind);
  const asc = ASCENSIONS[G.ascension];
  const enemies = ids.map((id) => spawnEnemy(id, G.rng, G.floor));
  for (const e of enemies) {
    e.maxHp = Math.round(e.maxHp * asc.hpMul);
    e.hp = e.maxHp;
    e.str += asc.foeStr;
    e.intent = nextIntent(e);
  }
  G.combat = {
    kind,
    enemies,
    drawPile: G.rng.shuffle(p.deck.map((c) => ({ ...c }))),
    hand: [],
    discardPile: [],
    exhaustPile: [],
    energy: 3,
    maxEnergy: 3,
    turn: 1,
    powers: [],
    attacksPlayed: 0,
    firstAttack: true,
    busy: false,
    relics: p.relics,
    chain: 0, // Sigil Chain: cards played this turn
    firstCardFree: hasRelic('ash-hourglass'),
  };
  G.screen = 'combat';
  G.selectedUid = null;
  const bonusEnergy = hasRelic('ember-locket') ? 1 : 0;
  G.combat.energy = G.combat.maxEnergy + bonusEnergy;
  drawCards(5 + (hasRelic('smoke-lens') ? 1 : 0));
  G.log = kind === 'boss'
    ? 'The Pyre Colossus rises from the furnace heart!'
    : kind === 'elite'
      ? 'An elite guardian blocks the stair!'
      : 'Enemies approach through the smoke…';
  render();
}

function drawCards(n) {
  const c = G.combat;
  for (let i = 0; i < n; i++) {
    if (c.hand.length >= 10) return;
    if (!c.drawPile.length) {
      if (!c.discardPile.length) return;
      c.drawPile = G.rng.shuffle(c.discardPile);
      c.discardPile = [];
    }
    c.hand.push(c.drawPile.pop());
  }
}

function discardRandom(n) {
  const c = G.combat;
  for (let i = 0; i < n && c.hand.length; i++) {
    const idx = Math.floor(G.rng.next() * c.hand.length);
    c.discardPile.push(c.hand.splice(idx, 1)[0]);
  }
}

// Exhausting feeds the Ash archetype: Pyre Ledger block, Grave Lantern heal.
function onExhausted(events) {
  const c = G.combat;
  if (c.powers.includes('ash-ward')) {
    G.player.block += 3;
    events.push({ kind: 'block', target: G.player, amount: 3 });
  }
  if (hasRelic('grave-lantern') && G.player.hp < G.player.maxHp) {
    G.player.hp += 1;
    events.push({ kind: 'heal', target: G.player, amount: 1 });
  }
}

function exhaustRandom(n, events) {
  const c = G.combat;
  for (let i = 0; i < n && c.hand.length; i++) {
    const idx = Math.floor(G.rng.next() * c.hand.length);
    c.exhaustPile.push(c.hand.splice(idx, 1)[0]);
    onExhausted(events);
  }
}

function rekindleCard() {
  const c = G.combat;
  if (!c.exhaustPile.length || c.hand.length >= 10) return;
  const idx = Math.floor(G.rng.next() * c.exhaustPile.length);
  c.hand.push(c.exhaustPile.splice(idx, 1)[0]);
}

function effectiveCost(card) {
  return G.combat && G.combat.firstCardFree ? 0 : card.cost;
}

function showEvents(events) {
  for (const ev of events) {
    if (ev.kind === 'hit' || ev.kind === 'thorns') {
      G.stats.damageDealt += ev.amount;
      floater(ev.target, ev.amount > 0 ? `-${ev.amount}` : 'Blocked', ev.amount > 0 ? 'hurt' : 'block-f');
      if (ev.amount > 0) sfx.hit();
    } else if (ev.kind === 'burn') {
      floater(ev.target, `♨ -${ev.amount}`, 'burn-f');
      sfx.burn();
    } else if (ev.kind === 'player-hit') {
      floater(G.player, ev.amount > 0 ? `-${ev.amount}` : 'Blocked', ev.amount > 0 ? 'hurt' : 'block-f');
      if (ev.amount > 0) sfx.hit();
    } else if (ev.kind === 'heal' && ev.amount > 0) {
      floater(G.player, `+${ev.amount} HP`, 'heal');
      sfx.heal();
    } else if (ev.kind === 'block') {
      floater(ev.target, `⛨ +${ev.amount}`, 'block-f');
      sfx.block();
    } else if (ev.kind === 'status') {
      floater(ev.target, `${ev.status} ${ev.amount}`, '');
    } else if (ev.kind === 'power') {
      sfx.power();
    }
  }
}

function floater(target, text, cls) {
  if (SHOT) return;
  const stage = document.getElementById('stage');
  const layer = document.getElementById('floaters');
  let el = null;
  if (target === G.player) el = document.querySelector('.hero-side');
  else if (target && target.uid) el = document.querySelector(`[data-foe-uid="${target.uid}"]`);
  const rect = stage.getBoundingClientRect();
  const scale = 1280 / rect.width;
  let x = 640; let y = 190;
  if (el) {
    const r = el.getBoundingClientRect();
    x = (r.left + r.width / 2 - rect.left) * scale;
    y = (r.top - rect.top) * scale + 26;
  }
  const span = document.createElement('span');
  span.className = `floater ${cls}`;
  span.textContent = text;
  span.style.left = `${x + (Math.random() * 36 - 18)}px`;
  span.style.top = `${y}px`;
  layer.appendChild(span);
  setTimeout(() => span.remove(), 1100);
}

let toastTimer = null;
function toast(text) {
  const el = document.getElementById('toast');
  el.textContent = text;
  el.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove('show'), 1900);
}

function playCard(uid, targetUid) {
  const c = G.combat;
  if (!c || c.busy) return;
  const idx = c.hand.findIndex((card) => card.uid === uid);
  if (idx < 0) return;
  const instance = c.hand[idx];
  const card = resolveCard(instance);
  if (effectiveCost(card) > c.energy) {
    toast('Not enough Energy!');
    return;
  }
  let target = null;
  if (card.target === 'enemy') {
    target = c.enemies.find((e) => e.uid === targetUid && e.hp > 0)
      || c.enemies.find((e) => e.hp > 0);
    if (!target) return;
  }
  c.energy -= effectiveCost(card);
  c.firstCardFree = false;
  c.hand.splice(idx, 1);
  G.selectedUid = null;
  G.stats.cardsPlayed += 1;
  c.chain += 1; // Sigil Chain counts this card for Chain payoffs
  sfx.card();
  const events = [];
  resolveCardFx(c, G.player, card, target, G.rng, events, {
    draw: drawCards,
    discardRandom,
    discardHand: () => { c.discardPile.push(...c.hand.splice(0)); },
    exhaustRandom: (n) => exhaustRandom(n, events),
    rekindle: rekindleCard,
  });
  if (card.fx.exhaust || card.type === 'power') {
    c.exhaustPile.push(instance);
    onExhausted(events);
  } else c.discardPile.push(instance);
  // Sigil Chain bonus: every 3rd card this turn surges.
  if (c.chain % 3 === 0) {
    c.energy += 1;
    for (const foe of c.enemies) if (foe.hp > 0) foe.burn += 1;
    if (hasRelic('cinder-crown')) drawCards(1);
    events.push({ kind: 'chain', amount: c.chain });
    toast(`Sigil Chain ×${c.chain}! +1 Energy, 1 Burn to all foes`);
    sfx.power();
  }
  G.log = `You play ${card.name}${card.up ? '+' : ''}. Chain ×${c.chain}.`;
  render();
  showEvents(events);
  checkCombatEnd();
}

function checkCombatEnd() {
  const outcome = combatOutcome(G.combat, G.player);
  if (!outcome) return false;
  if (outcome === 'defeat') {
    if (hasRelic('phoenix-feather') && !G.phoenixUsed) {
      G.phoenixUsed = true;
      G.player.hp = Math.ceil(G.player.maxHp * 0.3);
      toast('The Phoenix Feather flares — you rise again!');
      sfx.heal();
      render();
      return false;
    }
    G.screen = 'defeat';
    sfx.death();
    render();
    return true;
  }
  // victory
  const kind = G.combat.kind;
  G.stats.battles += 1;
  if (kind === 'elite') G.stats.elites += 1;
  const gold = Math.round(goldReward(kind, G.rng, G.player.relics) * ASCENSIONS[G.ascension].goldMul);
  G.player.gold += gold;
  G.stats.goldEarned += gold;
  let relic = null;
  if (kind === 'elite' || kind === 'boss') {
    relic = gainRelic(randomRelic(G.rng, G.player.relics));
  }
  if (hasRelic('ashen-rosary')) {
    G.player.hp = Math.min(G.player.maxHp, G.player.hp + 6);
  }
  G.reward = {
    kind, gold, relic,
    cards: rewardPool(G.rng, 3, kind !== 'battle'),
  };
  G.combat = null;
  G.screen = 'reward';
  sfx.victory();
  if (gold) setTimeout(() => sfx.coin(), 250);
  render();
  return true;
}

function endTurn() {
  const c = G.combat;
  if (!c || c.busy) return;
  c.busy = true;
  G.selectedUid = null;
  c.discardPile.push(...c.hand.splice(0));
  decayStatuses(G.player);
  render();
  const foes = c.enemies.filter((e) => e.hp > 0);
  let i = 0;
  const step = () => {
    if (G.screen !== 'combat' || !G.combat) return;
    if (i < foes.length) {
      const enemy = foes[i++];
      if (enemy.hp > 0) {
        const events = [];
        enemyAct(c, G.player, enemy, enemy.intent, G.rng, events, (summonId) => {
          const summoned = spawnEnemy(summonId, G.rng, G.floor);
          summoned.maxHp = Math.round(summoned.maxHp * ASCENSIONS[G.ascension].hpMul);
          summoned.hp = summoned.maxHp;
          summoned.str += ASCENSIONS[G.ascension].foeStr;
          summoned.intent = nextIntent(summoned);
          c.enemies.push(summoned);
          toast(`${enemy.name} summons a ${summoned.name}!`);
        });
        enemy.block = enemy.intent && enemy.intent.kind === 'defend' ? enemy.block : enemy.block;
        render();
        showEvents(events);
        if (checkCombatEnd()) return;
      }
      setTimeout(step, SHOT ? 0 : 520);
      return;
    }
    startPlayerTurn();
  };
  setTimeout(step, SHOT ? 0 : 380);
}

function startPlayerTurn() {
  const c = G.combat;
  const p = G.player;
  c.turn += 1;
  // Burn ticks on enemies, regen ticks on the hero.
  const events = [];
  tickBurn(c, events);
  if (p.regen > 0) {
    const healed = Math.min(p.maxHp - p.hp, p.regen);
    p.hp += healed;
    if (healed > 0) events.push({ kind: 'heal', target: p, amount: healed });
  }
  for (const e of c.enemies) {
    decayStatuses(e);
    e.block = 0;
    e.intent = nextIntent(e);
  }
  if (!c.powers.includes('retain-block')) p.block = 0;
  if (c.powers.includes('ash-heart') && c.exhaustPile.length) {
    p.block += c.exhaustPile.length * 2;
    events.push({ kind: 'block', target: p, amount: c.exhaustPile.length * 2 });
  }
  c.chain = 0;
  c.energy = c.maxEnergy;
  if (c.powers.includes('phoenix')) c.energy += 1;
  if (hasRelic('storm-bell') && c.turn % 3 === 0) c.energy += 1;
  drawCards(5 + (c.powers.includes('phoenix') ? 1 : 0));
  c.busy = false;
  G.log = `Turn ${c.turn} — the tower burns on.`;
  sfx.turn();
  render();
  showEvents(events);
  checkCombatEnd();
}

// ---------------------------------------------------------------- map flow
function enterNode(nodeId) {
  const node = nodeById(G.map, nodeId);
  if (!node) return;
  if (!reachableNodes(G.map, G.currentNodeId).includes(nodeId)) return;
  node.visited = true;
  G.currentNodeId = nodeId;
  G.floor = node.floor + 1;
  G.stats.floorsClimbed = Math.max(G.stats.floorsClimbed, G.floor);
  sfx.click();
  if (node.kind === 'battle' || node.kind === 'elite' || node.kind === 'boss') {
    startCombat(node.kind);
  } else if (node.kind === 'shop') {
    openShop();
  } else if (node.kind === 'rest') {
    G.screen = 'rest';
    render();
  } else {
    openEvent();
  }
}

function goMap() {
  G.screen = 'map';
  G.reward = null;
  G.shop = null;
  G.event = null;
  render();
}

function chooseReward(index) {
  if (index !== null && G.reward) {
    const card = G.reward.cards[index];
    G.player.deck.push({ ...card, uid: nextUid() });
    toast(`${CARD_BY_ID[card.id].name} added to your deck`);
    sfx.card();
  }
  const wasBoss = G.reward && G.reward.kind === 'boss';
  G.reward = null;
  if (wasBoss) {
    G.screen = 'victory';
    sfx.victory();
    render();
  } else {
    goMap();
  }
}

// ---------------------------------------------------------------- shop
function openShop() {
  const discount = hasRelic('merchants-seal') ? 0.75 : 1;
  const cards = rewardPool(G.rng, 3, true).map((card) => ({
    card, price: Math.round(cardPrice(card) * discount), sold: false,
  }));
  const relicId = randomRelic(G.rng, G.player.relics);
  G.shop = {
    cards,
    relic: relicId ? { id: relicId, price: Math.round(relicPrice() * discount), sold: false } : null,
    healPrice: Math.round(60 * discount), healed: false,
    removePrice: Math.round(75 * discount), removed: false,
  };
  G.screen = 'shop';
  render();
}

function buyShopCard(i) {
  const item = G.shop.cards[i];
  if (!item || item.sold) return;
  if (G.player.gold < item.price) { toast('Not enough gold!'); return; }
  G.player.gold -= item.price;
  item.sold = true;
  G.player.deck.push({ ...item.card, uid: nextUid() });
  sfx.coin();
  toast(`${CARD_BY_ID[item.card.id].name} added to your deck`);
  render();
}

function buyShopRelic() {
  const item = G.shop.relic;
  if (!item || item.sold) return;
  if (G.player.gold < item.price) { toast('Not enough gold!'); return; }
  G.player.gold -= item.price;
  item.sold = true;
  const relic = gainRelic(item.id);
  sfx.coin();
  toast(`Relic gained: ${relic.name}`);
  render();
}

// ---------------------------------------------------------------- events
const EVENTS = [
  {
    id: 'shrine', title: 'Shrine of Cinders',
    body: 'A blackened shrine hums with stored heat. Offerings of ash cover its steps, and something inside the brazier is watching you back.',
    options: [
      { label: 'Offer 8 HP', text: 'The flame accepts. Gain a random relic.',
        apply() { G.player.hp = Math.max(1, G.player.hp - 8); const r = gainRelic(randomRelic(G.rng, G.player.relics)); return r ? `The brazier yields the ${r.name}.` : 'The flame gutters, satisfied.'; } },
      { label: 'Warm your hands', text: 'Heal 18 HP and move on.',
        apply() { G.player.hp = Math.min(G.player.maxHp, G.player.hp + 18); return 'Warmth seeps into your bones. +18 HP.'; } },
    ],
  },
  {
    id: 'scribe', title: 'The Ash Scribe',
    body: 'A hunched scribe copies burning pages into a ledger that never fills. "One sigil, rewritten brighter — for a price in gold."',
    options: [
      { label: 'Pay 50 gold', text: 'Upgrade a random card in your deck.',
        apply() {
          if (G.player.gold < 50) return 'You cannot afford the scribe\'s price.';
          G.player.gold -= 50;
          const options = G.player.deck.filter((c) => !c.up);
          if (!options.length) return 'Every sigil already burns bright.';
          const card = G.rng.pick(options);
          card.up = true;
          return `${CARD_BY_ID[card.id].name} is rewritten as ${CARD_BY_ID[card.id].name}+.`;
        } },
      { label: 'Read over his shoulder', text: 'Gain a random uncommon or rare card.',
        apply() { const [card] = rewardPool(G.rng, 1, true); G.player.deck.push({ ...card, uid: nextUid() }); return `You memorise ${CARD_BY_ID[card.id].name}.`; } },
    ],
  },
  {
    id: 'vault', title: 'Flooded Vault',
    body: 'Meltwater pools around a cracked strongbox. Something glints below the surface — and something else moves in the dark water.',
    options: [
      { label: 'Dive for the gold', text: 'Gain 90 gold, but take 10 damage from the guardian eel.',
        apply() { G.player.gold += 90; G.stats.goldEarned += 90; G.player.hp = Math.max(1, G.player.hp - 10); return '+90 gold. The eel keeps a souvenir.'; } },
      { label: 'Drain it slowly', text: 'Gain 40 gold, safely.',
        apply() { G.player.gold += 40; G.stats.goldEarned += 40; return '+40 gold, dry boots.'; } },
    ],
  },
];

function openEvent() {
  G.event = { def: G.rng.pick(EVENTS), result: null };
  G.screen = 'event';
  render();
}

function chooseEvent(i) {
  const result = G.event.def.options[i].apply();
  G.event.result = result;
  sfx.power();
  render();
}

// ---------------------------------------------------------------- rendering
const screenEl = () => document.getElementById('screen');
const hudEl = () => document.getElementById('hud');
const overlayEl = () => document.getElementById('overlay');

function renderHud() {
  const p = G.player;
  hudEl().innerHTML = `
    <span class="hud-title">♨ EMBERFALL SIGILS</span>
    <span class="hud-item hud-hp"><span class="hud-label">HP</span>${hpBar(p.hp, p.maxHp)}</span>
    <span class="hud-item hud-gold" title="Gold">⬢ ${p.gold}</span>
    <span class="hud-item"><span class="hud-label">Floor</span> ${Math.max(1, G.floor)} / ${FLOORS}</span>
    <span class="hud-item"><span class="hud-label">Deck</span> ${p.deck.length}</span>
    ${G.ascension > 0 ? `<span class="hud-item hud-asc" title="${esc(ASCENSIONS[G.ascension].desc)}">♛ ${ASCENSIONS[G.ascension].name}</span>` : ''}
    <span class="hud-item">${relicRow(p.relics)}</span>
    <span class="hud-spacer"></span>
    <span class="hud-item seed-note">seed ${esc(formatSeed(G.seed))}</span>
    <button class="hud-btn" data-action="deck">Deck (D)</button>
    <button class="hud-btn" data-action="map-view">Map (M)</button>
    <button class="hud-btn" data-action="mute">${G.muted ? 'Unmute' : 'Mute'}</button>`;
}

function renderTitle() {
  const fan = ['inferno', 'heart-of-ashes', 'detonate', 'emberstorm-sigil', 'starfall-sigil']
    .map((id, i) => {
      const rot = (i - 2) * 7;
      const lift = Math.abs(i - 2) * 10;
      return `<div style="transform:rotate(${rot}deg) translateY(${lift}px)">${cardHtml({ id, up: i === 2, uid: `fan${i}` }, { small: true })}</div>`;
    }).join('');
  const foes = [
    { art: 'sprite', hue: 160, size: 100 }, { art: 'witch', hue: 275, size: 128 }, { art: 'warden', hue: 230, size: 112 },
  ].map((f) => `<div class="foe-mini">${enemyArt(f, f.size)}</div>`).join('');
  const ascChips = ASCENSIONS.map((a, i) => `
    <button class="asc-chip${G.ascension === i ? ' chosen' : ''}" data-action="ascension" data-index="${i}"
      title="${esc(a.desc)}">${i === 0 ? '♨' : '♛'} ${a.name}</button>`).join('');
  screenEl().innerHTML = `
  <div class="title-wrap">
    <div class="title-left">
      <div class="game-kicker">A roguelike deckbuilder</div>
      <h1 class="game-title">EMBERFALL<br>SIGILS</h1>
      <p class="game-sub">Climb the burning tower. Draft sigil cards, stack <b>Burn</b>,
        hoard relics — and bring down the Pyre Colossus.</p>
      <div class="title-features">
        <span class="feature-pill">⚔ 46 sigil cards · 4 archetypes</span>
        <span class="feature-pill">♨ Burn · Block · Cycle · Ash</span>
        <span class="feature-pill">✦ Sigil Chain combos</span>
        <span class="feature-pill">♛ 15 foes · 16 relics</span>
        <span class="feature-pill">⬢ Branching map · elites · boss</span>
      </div>
      <div class="asc-row"><span class="asc-label">Difficulty</span>${ascChips}
        <span class="asc-desc">${esc(ASCENSIONS[G.ascension].desc)}</span></div>
      <div class="title-actions">
        <button class="btn" data-action="start">▶ Begin the Climb</button>
        <span class="seed-note">seed ${esc(formatSeed(G.seed))} · keyboard + mouse</span>
      </div>
    </div>
    <div class="title-right">
      <div class="title-hero">${heroArt(138)}</div>
      <div class="title-foes">${foes}</div>
      <div class="title-fan">${fan}</div>
      <div class="title-deckline"><span>Starter deck ×10</span>${relicNameList(['ember-locket', 'cinder-crown'])}
        <span>+ 14 more relics above</span></div>
    </div>
  </div>`;
}

function renderCombat() {
  const c = G.combat;
  const p = G.player;
  const selected = c.hand.find((card) => card.uid === G.selectedUid);
  const targeting = selected && resolveCard(selected).target === 'enemy';
  const foes = c.enemies.map((e) => {
    const dead = e.hp <= 0;
    const enraged = e.boss && e.hp <= e.maxHp / 2;
    return `<div class="foe${e.boss ? ' boss' : ''}${enraged ? ' enraged' : ''}${dead ? ' dead' : ''}${targeting && !dead ? ' targetable' : ''}"
        data-foe-uid="${e.uid}" data-action="foe">
      <div class="intent ${e.intent ? e.intent.kind : ''}${e.intent && e.intent.enraged ? ' enraged' : ''}" title="Enemy intent">
        <span>${intentIcon(e.intent)}</span><span>${esc(intentLabel(e.intent, e))}${e.intent && e.intent.enraged ? ' ENRAGED' : ''}</span></div>
      ${enemyArt(e, e.boss ? 156 : 122)}
      <div class="foe-name">${esc(e.name)}${e.elite ? ' ♛' : ''}${e.boss ? ' ♨' : ''}${e.boss ? `<span class="boss-phase${enraged ? ' hot' : ''}">${enraged ? '♨ PHASE II' : 'Phase I'}</span>` : ''}</div>
      ${hpBar(e.hp, e.maxHp)}
      ${statusChips(e)}
    </div>`;
  }).join('');
  const chainPips = Array.from({ length: 6 }, (_, i) =>
    `<span class="chain-pip${i < Math.min(c.chain, 6) ? ' lit' : ''}${(i + 1) % 3 === 0 ? ' surge' : ''}">✦</span>`).join('');
  const orbs = Array.from({ length: Math.max(c.maxEnergy, c.energy) }, (_, i) =>
    `<span class="orb${i < c.energy ? '' : ' spent'}">${i < c.energy ? '✦' : ''}</span>`).join('');
  const hand = c.hand.map((instance, i) => {
    const card = resolveCard(instance);
    const rot = (i - (c.hand.length - 1) / 2) * 1.3;
    const lift = Math.abs(i - (c.hand.length - 1) / 2) * 4;
    return `<div style="transform:rotate(${rot}deg) translateY(${lift}px)">
      ${cardHtml(instance, {
        playable: effectiveCost(card) <= c.energy && !c.busy,
        selected: instance.uid === G.selectedUid,
        keyHint: i + 1,
      })}</div>`;
  }).join('');
  screenEl().innerHTML = `
  <div class="combat-wrap">
    <div class="battlefield">
      <div class="hero-side">
        ${heroArt(118)}
        <div class="hero-name">Sigil-Keeper</div>
        ${hpBar(p.hp, p.maxHp)}
        ${statusChips(p)}
      </div>
      <div class="versus">
        <span class="turn-banner">${c.kind === 'boss' ? '♨ BOSS · ' : c.kind === 'elite' ? '♛ ELITE · ' : ''}TURN ${c.turn}</span>
        <div class="chain-meter" title="Sigil Chain: every 3rd card this turn grants +1 Energy and 1 Burn to all foes">
          <span class="chain-label">Sigil Chain ×${c.chain}</span>${chainPips}
          <span class="chain-note">every 3rd card surges</span>
        </div>
        <div class="combat-log">${esc(G.log)}</div>
        <div class="combat-relics">${relicNameList(p.relics)}</div>
      </div>
      <div class="foes">${foes}</div>
    </div>
    <div class="hand-zone">
      <div class="pile" data-action="draw-pile" title="Draw pile">
        <div class="pile-stack">♨</div>Draw · ${c.drawPile.length}
      </div>
      <div class="energy-box">
        <div class="energy-orbs">${orbs}</div>
        <div class="energy-label">Energy ${c.energy}/${c.maxEnergy}</div>
      </div>
      <div class="hand">${hand || '<div class="hand-hint">Hand empty — end your turn.</div>'}</div>
      <div class="pile discard" data-action="discard-pile" title="Discard pile">
        <div class="pile-stack">✦</div>Discard · ${c.discardPile.length}
        <div class="exhaust-note" title="Exhausted cards fuel Ash cards">♨ Exhaust · ${c.exhaustPile.length}</div>
      </div>
      <div class="end-turn-box">
        <button class="end-turn" data-action="end-turn" ${c.busy ? 'disabled' : ''}>End Turn ▸</button>
        <div class="hand-hint">${targeting ? 'Choose a target…' : 'Click a card, then a foe.<br>Keys 1–9 · E end turn'}</div>
      </div>
    </div>
  </div>`;
}

function renderMap() {
  const W = 894; const H = 414;
  const reachable = reachableNodes(G.map, G.currentNodeId);
  let edges = '';
  let nodes = '';
  for (const row of G.map) {
    for (const node of row) {
      const a = nodePosition(node, G.map, W, H);
      for (const nextId of node.next) {
        const b = nodePosition(nodeById(G.map, nextId), G.map, W, H);
        const live = node.id === G.currentNodeId && reachable.includes(nextId);
        edges += `<line class="map-edge${live ? ' live' : ''}" x1="${a.x}" y1="${a.y}" x2="${b.x}" y2="${b.y}"/>`;
      }
    }
  }
  for (const row of G.map) {
    for (const node of row) {
      const pos = nodePosition(node, G.map, W, H);
      const meta = NODE_META[node.kind];
      const cls = [
        'map-node',
        reachable.includes(node.id) ? 'reachable' : '',
        node.visited && node.id !== G.currentNodeId ? 'visited' : '',
        node.id === G.currentNodeId ? 'current' : '',
      ].join(' ');
      const r = node.kind === 'boss' ? 24 : 17;
      const showLabel = node.kind === 'boss' || reachable.includes(node.id) || node.id === G.currentNodeId;
      nodes += `<g class="${cls}" data-action="node" data-node="${node.id}">
        <circle cx="${pos.x}" cy="${pos.y}" r="${r}" stroke="${meta.color}"/>
        <text x="${pos.x}" y="${pos.y - 1}">${meta.icon}</text>
        ${showLabel ? `<text class="node-label" x="${pos.x + r + 7}" y="${pos.y}" style="text-anchor:start">${meta.label.toUpperCase()}</text>` : ''}
      </g>`;
    }
  }
  const legend = Object.values(NODE_META).map((m) =>
    `<div class="legend-row"><span class="legend-dot" style="border-color:${m.color};color:${m.color}">${m.icon}</span>${m.label}</div>`).join('');
  const floorLabels = G.map.map((row, f) => {
    const pos = nodePosition(row[0], G.map, W, H);
    return `<text class="floor-label" x="${W - 36}" y="${pos.y + 4}">F${f + 1}</text>`;
  }).join('');
  const deckChips = G.player.deck.slice(0, 11).map((card) =>
    `<span class="deck-chip">${esc(CARD_BY_ID[card.id].name)}${card.up ? '+' : ''}</span>`).join('')
    + (G.player.deck.length > 11 ? `<span class="deck-chip">+${G.player.deck.length - 11} more</span>` : '');
  screenEl().innerHTML = `
  <div class="map-wrap">
    <div class="map-panel">
      <div class="map-title">The Burning Tower</div>
      <div class="map-sub">Choose your next room — the Pyre Colossus waits at the top.</div>
      <svg class="map-svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}">${floorLabels}${edges}${nodes}</svg>
    </div>
    <div class="map-side">
      <div class="side-card"><h3>Rooms</h3><div class="legend-grid">${legend}</div></div>
      <div class="side-card"><h3>Your Deck · ${G.player.deck.length}</h3>
        <div class="deck-mini">${deckChips}</div></div>
      <div class="side-card"><h3>Relics · ${G.player.relics.length}</h3>
        <div class="relic-names">${relicNameList(G.player.relics)}</div></div>
    </div>
  </div>`;
}

function renderReward() {
  const r = G.reward;
  const cards = r.cards.map((card, i) =>
    `<div data-action="reward-card" data-index="${i}">${cardHtml(card)}</div>`).join('');
  const relicHtml = r.relic
    ? `<div class="reward-relic">${relicRow([r.relic.id], true)}
         <span>Relic gained: <b>${esc(r.relic.name)}</b> — ${esc(r.relic.text)}</span></div>`
    : '';
  const titles = {
    battle: ['Victory!', 'The smoke clears. Choose a sigil for your deck.'],
    elite: ['Elite Felled!', 'A guardian falls. Its treasure is yours — choose a sigil.'],
    boss: ['The Pyre Falls!', 'The Colossus crumbles into embers. Claim a final sigil.'],
  };
  const [title, sub] = titles[r.kind];
  const foeArt = r.kind === 'boss'
    ? `<div class="choice-foe left">${enemyArt({ art: 'colossus', hue: 14 }, 190)}</div>
       <div class="choice-foe right">${heroArt(150)}</div>`
    : r.kind === 'elite'
      ? `<div class="choice-foe left">${enemyArt({ art: 'kiln', hue: 24 }, 160)}</div>`
      : '';
  screenEl().innerHTML = `
  <div class="choice-wrap">${foeArt}
    <div class="choice-kicker">${r.kind === 'boss' ? '♨ Boss defeated' : r.kind === 'elite' ? '♛ Elite defeated' : '⚔ Battle won'} · Floor ${G.floor} · +${r.gold} gold</div>
    <h2 class="choice-title">${title}</h2>
    <p class="choice-sub">${sub}</p>
    <div class="choice-cards">${cards}</div>
    ${relicHtml}
    <div class="choice-foot">
      <button class="btn ghost" data-action="reward-skip">Skip card</button>
      <span class="seed-note">Deck ${G.player.deck.length} cards · ⬢ ${G.player.gold} gold</span>
    </div>
  </div>`;
}

function renderShop() {
  const s = G.shop;
  const cards = s.cards.map((item, i) => `
    <div class="shop-item${item.sold ? ' sold' : ''}">
      <div data-action="shop-card" data-index="${i}">${cardHtml(item.card)}</div>
      <span class="price-tag${G.player.gold < item.price ? ' cant' : ''}">⬢ ${item.price}</span>
    </div>`).join('');
  const relicHtml = s.relic ? `
    <div class="shop-item${s.relic.sold ? ' sold' : ''}">
      <div class="shop-service" data-action="shop-relic">
        ${relicRow([s.relic.id], true)}
        <b>${esc(RELIC_BY_ID[s.relic.id].name)}</b>
        <span>${esc(RELIC_BY_ID[s.relic.id].text)}</span>
      </div>
      <span class="price-tag${G.player.gold < s.relic.price ? ' cant' : ''}">⬢ ${s.relic.price}</span>
    </div>` : '';
  screenEl().innerHTML = `
  <div class="choice-wrap">
    <div class="choice-kicker">⬢ Floor ${G.floor} · You have ⬢ ${G.player.gold} gold</div>
    <h2 class="choice-title">The Ember Merchant</h2>
    <p class="choice-sub">"Sigils, relics, second chances — everything burns, everything sells."</p>
    <div class="shop-grid">${cards}${relicHtml}
      <div class="shop-item${s.healed ? ' sold' : ''}">
        <div class="shop-service" data-action="shop-heal"><span class="svc-icon">✿</span><b>Warm Broth</b><span>Heal 25 HP</span></div>
        <span class="price-tag${G.player.gold < s.healPrice ? ' cant' : ''}">⬢ ${s.healPrice}</span>
      </div>
      <div class="shop-item${s.removed ? ' sold' : ''}">
        <div class="shop-service" data-action="shop-remove"><span class="svc-icon">✂</span><b>Burn a Card</b><span>Remove a card from your deck</span></div>
        <span class="price-tag${G.player.gold < s.removePrice ? ' cant' : ''}">⬢ ${s.removePrice}</span>
      </div>
    </div>
    <div class="choice-foot"><button class="btn teal" data-action="leave">Leave Shop ▸</button></div>
  </div>`;
}

function renderRest() {
  const heal = Math.round(G.player.maxHp * 0.35);
  screenEl().innerHTML = `
  <div class="choice-wrap">
    <div class="choice-kicker">☾ Floor ${G.floor} · A quiet landing</div>
    <h2 class="choice-title">Rest by the Embers</h2>
    <p class="choice-sub">The tower breathes around you. Choose how to spend this calm.</p>
    <div class="event-options">
      <button class="event-option" data-action="rest-heal">
        <h4>✿ Rest</h4><p>Heal ${heal} HP (35% of max). Currently ${G.player.hp} / ${G.player.maxHp} HP.</p>
      </button>
      <button class="event-option" data-action="rest-upgrade">
        <h4>♨ Stoke a Sigil</h4><p>Upgrade a card in your deck — it gains stronger numbers forever.</p>
      </button>
    </div>
  </div>`;
}

function renderEvent() {
  const ev = G.event;
  const options = ev.result
    ? `<p class="choice-sub" style="margin-top:26px;font-size:19px">${esc(ev.result)}</p>
       <div class="choice-foot"><button class="btn teal" data-action="leave">Continue ▸</button></div>`
    : `<div class="event-options">${ev.def.options.map((o, i) => `
        <button class="event-option" data-action="event-option" data-index="${i}">
          <h4>${esc(o.label)}</h4><p>${esc(o.text)}</p>
        </button>`).join('')}</div>`;
  screenEl().innerHTML = `
  <div class="choice-wrap">
    <div class="choice-kicker">? Floor ${G.floor} · Event</div>
    <h2 class="choice-title">${esc(ev.def.title)}</h2>
    <p class="choice-sub" style="max-width:760px">${esc(ev.def.body)}</p>
    ${options}
  </div>`;
}

function renderEnd(victory) {
  const s = G.stats;
  screenEl().innerHTML = `
  <div class="choice-wrap">
    <div class="choice-kicker">${victory ? '♨ The tower is yours' : '☾ The tower claims another'}</div>
    <h2 class="choice-title">${victory ? 'VICTORY!' : 'You Have Fallen'}</h2>
    <p class="choice-sub">${victory
      ? 'Dawn breaks over a tower that no longer burns. Your sigils cool into legend.'
      : `Your embers scatter on floor ${G.floor}. The tower waits for the next keeper.`}</p>
    <div class="stats-row">
      <div class="stat-box"><div class="stat-num">${s.floorsClimbed}</div><div class="stat-label">Floors</div></div>
      <div class="stat-box"><div class="stat-num">${s.battles}</div><div class="stat-label">Battles won</div></div>
      <div class="stat-box"><div class="stat-num">${s.elites}</div><div class="stat-label">Elites felled</div></div>
      <div class="stat-box"><div class="stat-num">${s.cardsPlayed}</div><div class="stat-label">Cards played</div></div>
      <div class="stat-box"><div class="stat-num">${G.player.deck.length}</div><div class="stat-label">Deck size</div></div>
      <div class="stat-box"><div class="stat-num">${G.player.relics.length}</div><div class="stat-label">Relics</div></div>
    </div>
    <div style="margin-top:16px">${relicRow(G.player.relics, true)}</div>
    <div class="choice-foot">
      <button class="btn" data-action="restart">↻ New Run (new seed)</button>
      <button class="btn ghost" data-action="restart-same">Retry seed ${esc(formatSeed(G.seed))}</button>
    </div>
  </div>`;
}

function renderOverlay() {
  const el = overlayEl();
  if (!G.overlay) {
    el.className = '';
    el.innerHTML = '';
    return;
  }
  const kind = G.overlay.kind;
  const titles = {
    deck: ['Your Deck', `${G.player.deck.length} sigils · click outside or press Esc to close`],
    upgrade: ['Stoke a Sigil', 'Choose a card to upgrade (+)'],
    remove: ['Burn a Card', 'Choose a card to remove from your deck forever'],
    draw: ['Draw Pile', 'Cards you will draw next (order hidden)'],
    discard: ['Discard Pile', 'Cards already played or discarded this combat'],
    map: ['The Burning Tower', 'Your route so far · press Esc to close'],
  };
  let body = '';
  if (kind === 'map') {
    const W = 1020; const H = 300;
    let edges = ''; let nodes = '';
    for (const row of G.map) for (const node of row) {
      const a = nodePosition(node, G.map, W, H);
      for (const nextId of node.next) {
        const b = nodePosition(nodeById(G.map, nextId), G.map, W, H);
        edges += `<line class="map-edge" x1="${a.x}" y1="${a.y}" x2="${b.x}" y2="${b.y}"/>`;
      }
    }
    for (const row of G.map) for (const node of row) {
      const pos = nodePosition(node, G.map, W, H);
      const meta = NODE_META[node.kind];
      nodes += `<g class="map-node${node.id === G.currentNodeId ? ' current' : ''}${node.visited ? ' visited' : ''}">
        <circle cx="${pos.x}" cy="${pos.y}" r="13" stroke="${meta.color}"/>
        <text x="${pos.x}" y="${pos.y}">${meta.icon}</text></g>`;
    }
    body = `<svg viewBox="0 0 ${W} ${H}" width="100%" height="${H}">${edges}${nodes}</svg>`;
  } else {
    let cards = G.player.deck;
    if (kind === 'draw') cards = G.combat ? G.combat.drawPile : [];
    if (kind === 'discard') cards = G.combat ? G.combat.discardPile : [];
    const sorted = cards.slice().sort((a, b) =>
      CARD_BY_ID[a.id].name.localeCompare(CARD_BY_ID[b.id].name));
    body = `<div class="deck-grid">${sorted.map((card) =>
      `<div data-action="overlay-card" data-uid="${card.uid}">${cardHtml(card, { small: true })}</div>`).join('')
      || '<p class="overlay-sub">No cards here.</p>'}</div>`;
  }
  el.className = 'open';
  el.innerHTML = `<div class="overlay-panel">
    <h2>${titles[kind][0]}</h2><p class="overlay-sub">${titles[kind][1]}</p>${body}
  </div>`;
}

function render() {
  renderHud();
  const screens = {
    title: renderTitle, combat: renderCombat, map: renderMap,
    reward: renderReward, shop: renderShop, rest: renderRest,
    event: renderEvent, victory: () => renderEnd(true), defeat: () => renderEnd(false),
  };
  (screens[G.screen] || renderTitle)();
  renderOverlay();
}

// ---------------------------------------------------------------- input
function onCardClick(uid) {
  const c = G.combat;
  if (!c || G.screen !== 'combat' || c.busy) return;
  const instance = c.hand.find((card) => card.uid === uid);
  if (!instance) return;
  const card = resolveCard(instance);
  if (effectiveCost(card) > c.energy) { toast('Not enough Energy!'); return; }
  if (card.target === 'enemy') {
    if (G.selectedUid === uid) {
      // Second click auto-targets the first living foe.
      const foe = c.enemies.find((e) => e.hp > 0);
      if (foe) playCard(uid, foe.uid);
    } else {
      G.selectedUid = uid;
      sfx.click();
      render();
    }
  } else {
    playCard(uid, null);
  }
}

document.addEventListener('click', (ev) => {
  const cardEl = ev.target.closest('.hand .card');
  if (cardEl && G.screen === 'combat') {
    onCardClick(cardEl.dataset.cardUid);
    return;
  }
  const el = ev.target.closest('[data-action]');
  if (!el) {
    if (G.overlay && ev.target.id === 'overlay') { G.overlay = null; render(); }
    return;
  }
  const action = el.dataset.action;
  switch (action) {
    case 'ascension':
      G.ascension = Number(el.dataset.index) || 0;
      sfx.click();
      render();
      break;
    case 'start': sfx.click(); goMap(); break;
    case 'restart': newRun(String(Math.floor(Math.random() * 900000) + 100000)); goMap(); break;
    case 'restart-same': newRun(G.seed); goMap(); break;
    case 'mute':
      G.muted = !G.muted;
      setMuted(G.muted);
      render();
      break;
    case 'deck': G.overlay = { kind: 'deck' }; render(); break;
    case 'map-view': if (G.screen !== 'map') { G.overlay = { kind: 'map' }; render(); } break;
    case 'draw-pile': G.overlay = { kind: 'draw' }; render(); break;
    case 'discard-pile': G.overlay = { kind: 'discard' }; render(); break;
    case 'node': enterNode(el.dataset.node); break;
    case 'end-turn': endTurn(); break;
    case 'foe': {
      if (G.selectedUid) playCard(G.selectedUid, el.dataset.foeUid);
      break;
    }
    case 'reward-card': chooseReward(Number(el.dataset.index)); break;
    case 'reward-skip': chooseReward(null); break;
    case 'shop-card': buyShopCard(Number(el.dataset.index)); break;
    case 'shop-relic': buyShopRelic(); break;
    case 'shop-heal': {
      const s = G.shop;
      if (!s.healed && G.player.gold >= s.healPrice) {
        G.player.gold -= s.healPrice;
        s.healed = true;
        G.player.hp = Math.min(G.player.maxHp, G.player.hp + 25);
        sfx.heal();
        render();
      } else if (!s.healed) toast('Not enough gold!');
      break;
    }
    case 'shop-remove': {
      const s = G.shop;
      if (!s.removed && G.player.gold >= s.removePrice) G.overlay = { kind: 'remove' };
      else if (!s.removed) toast('Not enough gold!');
      render();
      break;
    }
    case 'rest-heal':
      G.player.hp = Math.min(G.player.maxHp, G.player.hp + Math.round(G.player.maxHp * 0.35));
      sfx.heal();
      goMap();
      break;
    case 'rest-upgrade': G.overlay = { kind: 'upgrade' }; render(); break;
    case 'event-option': chooseEvent(Number(el.dataset.index)); break;
    case 'leave': goMap(); break;
    case 'overlay-card': {
      const uid = el.dataset.uid;
      if (G.overlay && G.overlay.kind === 'upgrade') {
        const card = G.player.deck.find((c) => c.uid === uid);
        if (card && !card.up) {
          card.up = true;
          toast(`${CARD_BY_ID[card.id].name}+ — sigil stoked!`);
          sfx.power();
          G.overlay = null;
          goMap();
        } else toast('That sigil is already upgraded.');
      } else if (G.overlay && G.overlay.kind === 'remove') {
        const idx = G.player.deck.findIndex((c) => c.uid === uid);
        if (idx >= 0) {
          const [gone] = G.player.deck.splice(idx, 1);
          G.player.gold -= G.shop.removePrice;
          G.shop.removed = true;
          toast(`${CARD_BY_ID[gone.id].name} burned away.`);
          sfx.burn();
          G.overlay = null;
          render();
        }
      }
      break;
    }
  }
});

document.addEventListener('keydown', (ev) => {
  const key = ev.key.toLowerCase();
  if (key === 'escape') {
    if (G.overlay) { G.overlay = null; render(); }
    else if (G.selectedUid) { G.selectedUid = null; render(); }
    return;
  }
  if (key === 'd') { G.overlay = G.overlay ? null : { kind: 'deck' }; render(); return; }
  if (key === 'm' && G.screen !== 'map') {
    G.overlay = G.overlay ? null : { kind: 'map' };
    render();
    return;
  }
  if (G.screen === 'title' && (key === 'enter' || key === ' ')) { goMap(); return; }
  if (G.screen !== 'combat' || !G.combat) return;
  if (key === 'e' || key === ' ') { ev.preventDefault(); endTurn(); return; }
  const n = Number(key);
  if (n >= 1 && n <= 9 && G.combat.hand[n - 1]) onCardClick(G.combat.hand[n - 1].uid);
});

// ---------------------------------------------------------------- stage fit
function fitStage() {
  const scale = Math.min(window.innerWidth / 1280, window.innerHeight / 480);
  document.getElementById('stage').style.transform = `scale(${scale})`;
}
window.addEventListener('resize', fitStage);

// ---------------------------------------------------------------- shot mode
function shotSetup(kind) {
  newRun(params.get('seed') || '7');
  const p = G.player;
  if (kind === 'start') {
    G.screen = 'title';
    return;
  }
  // A mid-run keeper for the remaining shots.
  p.hp = 54; p.maxHp = 80; p.gold = 137;
  p.relics = ['ember-locket', 'briar-charm', 'gilded-tongs', 'cinder-crown'];
  p.deck = [
    'ember-jab', 'ember-jab', 'ember-jab', 'aegis-sigil', 'aegis-sigil', 'aegis-sigil',
    'spark-brand', 'spark-brand', 'kindling-strike', 'detonate', 'stone-ward',
    'stoke', 'inferno', 'sigil-cascade', 'grave-ember',
  ].map((id, i) => ({ id, up: i === 8 || i === 10, uid: nextUid() }));
  G.floor = 5;
  if (kind === 'combat') {
    startCombat('battle');
    const c = G.combat;
    const witch = spawnEnemy('cinder-witch', G.rng, 4);
    const golem = spawnEnemy('ash-golem', G.rng, 4);
    const imp = spawnEnemy('ember-imp', G.rng, 4);
    // Three different intents on show: debuff, defend, attack.
    witch.hp = 31; witch.maxHp = 44; witch.burn = 6; witch.moveIndex = 0;
    golem.hp = 47; golem.maxHp = 58; golem.block = 10; golem.burn = 3; golem.moveIndex = 1;
    imp.hp = 18; imp.maxHp = 27; imp.vuln = 2; imp.moveIndex = 1;
    c.enemies = [witch, golem, imp];
    for (const e of c.enemies) e.intent = nextIntent(e);
    p.block = 9; p.str = 2; p.thorns = 2;
    c.turn = 3; c.energy = 3; c.maxEnergy = 3; c.chain = 2;
    c.hand = ['inferno', 'sigil-cascade', 'ashfall-ward', 'detonate', 'grave-ember']
      .map((id, i) => ({ id, up: i === 1, uid: nextUid() }));
    c.drawPile = p.deck.slice(0, 8).map((card) => ({ ...card, uid: nextUid() }));
    c.discardPile = p.deck.slice(8, 13).map((card) => ({ ...card, uid: nextUid() }));
    c.exhaustPile = p.deck.slice(13, 15).map((card) => ({ ...card, uid: nextUid() }));
    G.log = 'Chain ×2 — one more card surges. Burn stacks climb.';
    G.screen = 'combat';
  } else if (kind === 'map') {
    // Walk a plausible path to floor 5 so visited/reachable read clearly.
    let current = G.map[0][1] || G.map[0][0];
    current.visited = true;
    for (let f = 0; f < 4; f++) {
      const nextId = current.next[Math.min(1, current.next.length - 1)];
      current = nodeById(G.map, nextId);
      current.visited = true;
    }
    G.currentNodeId = current.id;
    G.floor = current.floor + 1;
    G.screen = 'map';
  } else if (kind === 'boss') {
    // The boss shot is the fight itself: Phase II, enraged, mid-chain.
    G.floor = 9;
    p.hp = 46; p.gold = 212;
    p.relics = ['ember-locket', 'briar-charm', 'cinder-crown', 'phoenix-feather', 'molten-core'];
    p.deck = [...p.deck,
      { id: 'heart-of-ashes', up: false, uid: nextUid() },
      { id: 'emberstorm-sigil', up: true, uid: nextUid() },
      { id: 'aegis-dome', up: false, uid: nextUid() },
    ];
    startCombat('boss');
    const c = G.combat;
    const boss = c.enemies[0];
    boss.hp = 70; boss.maxHp = 158; boss.burn = 9; boss.vuln = 1; boss.str = 3;
    boss.moveIndex = 2; // below half HP this is the enraged swing
    const acolyte = spawnEnemy('pyre-acolyte', G.rng, 8);
    acolyte.hp = 29; acolyte.maxHp = 40; acolyte.burn = 4; acolyte.moveIndex = 0;
    c.enemies = [acolyte, boss];
    for (const e of c.enemies) e.intent = nextIntent(e);
    p.block = 12; p.str = 3; p.thorns = 2; p.regen = 2;
    c.turn = 6; c.energy = 3; c.maxEnergy = 3; c.chain = 2;
    c.hand = ['grave-ember', 'detonate', 'heart-of-ashes', 'sigil-cascade', 'aegis-dome']
      .map((id, i) => ({ id, up: i === 0 || i === 3, uid: nextUid() }));
    c.drawPile = p.deck.slice(0, 7).map((card) => ({ ...card, uid: nextUid() }));
    c.discardPile = p.deck.slice(7, 12).map((card) => ({ ...card, uid: nextUid() }));
    c.exhaustPile = p.deck.slice(12, 16).map((card) => ({ ...card, uid: nextUid() }));
    G.log = 'Phase II — the Colossus enrages! Chain ×2: one more card surges.';
    G.screen = 'combat';
  }
}

// ---------------------------------------------------------------- boot
document.getElementById('backdrop').innerHTML = towerBackdrop() + emberField(34);
if (SHOT) {
  setMuted(true);
  shotSetup(SHOT);
} else {
  newRun(G.seed);
  G.screen = 'title';
}
fitStage();
render();

// Exposed for debugging and automated play checks.
window.EmberfallSigils = { G, CARDS, startCombat, playCard, endTurn, enterNode, newRun };
