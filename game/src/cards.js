// The sigil pool of Emberfall Sigils: 46 collectible cards in four
// archetypes (Burn, Block, Discard/Energy, Ash/Exhaust) plus Strength
// scaling and Sigil Chain payoffs (Chain = cards played this turn).
// Effects are data; combat.js interprets them. `up` overrides fields when
// the card has been upgraded (+) at a rest site.

export const RARITY_COLORS = {
  starter: '#9aa3ad',
  common: '#c8cfd6',
  uncommon: '#3fd0c9',
  rare: '#ffb02e',
};

export const CARDS = [
  // ---- starter deck ----
  { id: 'ember-jab', name: 'Ember Jab', cost: 1, type: 'attack', rarity: 'starter', target: 'enemy', icon: 'flame', hue: 18,
    text: 'Deal 6 damage.', fx: { dmg: 6 }, up: { text: 'Deal 9 damage.', fx: { dmg: 9 } } },
  { id: 'aegis-sigil', name: 'Aegis Sigil', cost: 1, type: 'skill', rarity: 'starter', target: 'self', icon: 'shield', hue: 190,
    text: 'Gain 5 Block.', fx: { block: 5 }, up: { text: 'Gain 8 Block.', fx: { block: 8 } } },
  { id: 'spark-brand', name: 'Spark Brand', cost: 1, type: 'attack', rarity: 'starter', target: 'enemy', icon: 'brand', hue: 32,
    text: 'Deal 4 damage. Apply 2 Burn.', fx: { dmg: 4, burn: 2 },
    up: { text: 'Deal 6 damage. Apply 3 Burn.', fx: { dmg: 6, burn: 3 } } },

  // ---- common attacks ----
  { id: 'cinder-slash', name: 'Cinder Slash', cost: 1, type: 'attack', rarity: 'common', target: 'enemy', icon: 'sword', hue: 12,
    text: 'Deal 9 damage.', fx: { dmg: 9 }, up: { text: 'Deal 12 damage.', fx: { dmg: 12 } } },
  { id: 'twin-sparks', name: 'Twin Sparks', cost: 1, type: 'attack', rarity: 'common', target: 'enemy', icon: 'sparks', hue: 42,
    text: 'Deal 4 damage twice.', fx: { dmg: 4, hits: 2 }, up: { text: 'Deal 5 damage twice.', fx: { dmg: 5, hits: 2 } } },
  { id: 'kindling-strike', name: 'Kindling Strike', cost: 1, type: 'attack', rarity: 'common', target: 'enemy', icon: 'flame', hue: 24,
    text: 'Deal 7 damage. Apply 2 Burn.', fx: { dmg: 7, burn: 2 },
    up: { text: 'Deal 9 damage. Apply 3 Burn.', fx: { dmg: 9, burn: 3 } } },
  { id: 'ashen-dart', name: 'Ashen Dart', cost: 0, type: 'attack', rarity: 'common', target: 'enemy', icon: 'dart', hue: 210,
    text: 'Deal 4 damage. Draw 1 card.', fx: { dmg: 4, draw: 1 },
    up: { text: 'Deal 6 damage. Draw 1 card.', fx: { dmg: 6, draw: 1 } } },
  { id: 'shield-bash', name: 'Shield Bash', cost: 1, type: 'attack', rarity: 'common', target: 'enemy', icon: 'shield', hue: 200,
    text: 'Deal damage equal to your Block.', fx: { dmgFromBlock: 1 },
    up: { text: 'Deal damage equal to your Block +4.', fx: { dmgFromBlock: 1, dmg: 4 } } },
  { id: 'sweeping-arc', name: 'Sweeping Arc', cost: 1, type: 'attack', rarity: 'common', target: 'all', icon: 'arc', hue: 8,
    text: 'Deal 5 damage to ALL enemies.', fx: { dmg: 5 },
    up: { text: 'Deal 8 damage to ALL enemies.', fx: { dmg: 8 } } },
  { id: 'searing-lunge', name: 'Searing Lunge', cost: 2, type: 'attack', rarity: 'common', target: 'enemy', icon: 'lunge', hue: 16,
    text: 'Deal 14 damage.', fx: { dmg: 14 }, up: { text: 'Deal 18 damage.', fx: { dmg: 18 } } },

  // ---- common skills ----
  { id: 'stone-ward', name: 'Stone Ward', cost: 1, type: 'skill', rarity: 'common', target: 'self', icon: 'ward', hue: 220,
    text: 'Gain 8 Block.', fx: { block: 8 }, up: { text: 'Gain 11 Block.', fx: { block: 11 } } },
  { id: 'stoke', name: 'Stoke the Coals', cost: 1, type: 'skill', rarity: 'common', target: 'self', icon: 'coals', hue: 28,
    text: 'Draw 2 cards.', fx: { draw: 2 }, up: { text: 'Draw 3 cards.', fx: { draw: 3 } } },
  { id: 'ember-veil', name: 'Ember Veil', cost: 1, type: 'skill', rarity: 'common', target: 'enemy', icon: 'veil', hue: 265,
    text: 'Apply 2 Weak. Gain 4 Block.', fx: { weak: 2, block: 4 },
    up: { text: 'Apply 3 Weak. Gain 6 Block.', fx: { weak: 3, block: 6 } } },
  { id: 'crack-armor', name: 'Crack Armor', cost: 1, type: 'skill', rarity: 'common', target: 'enemy', icon: 'crack', hue: 45,
    text: 'Apply 2 Vulnerable.', fx: { vuln: 2 }, up: { text: 'Apply 3 Vulnerable.', fx: { vuln: 3 } } },
  { id: 'second-wind', name: 'Second Wind', cost: 1, type: 'skill', rarity: 'common', target: 'self', icon: 'wind', hue: 150,
    text: 'Heal 4 HP. Exhaust.', fx: { heal: 4, exhaust: true },
    up: { text: 'Heal 7 HP. Exhaust.', fx: { heal: 7, exhaust: true } } },
  { id: 'toss-kindling', name: 'Toss Kindling', cost: 0, type: 'skill', rarity: 'common', target: 'self', icon: 'kindling', hue: 36,
    text: 'Discard 1 card. Gain 1 Energy.', fx: { discard: 1, energy: 1 },
    up: { text: 'Discard 1 card. Gain 1 Energy. Draw 1.', fx: { discard: 1, energy: 1, draw: 1 } } },

  // ---- uncommon ----
  { id: 'detonate', name: 'Detonate', cost: 1, type: 'attack', rarity: 'uncommon', target: 'enemy', icon: 'burst', hue: 20,
    text: 'Deal damage equal to 3× the target\'s Burn.', fx: { dmgFromBurn: 3 },
    up: { text: 'Deal damage equal to 4× the target\'s Burn.', fx: { dmgFromBurn: 4 } } },
  { id: 'fan-the-flames', name: 'Fan the Flames', cost: 1, type: 'skill', rarity: 'uncommon', target: 'all', icon: 'fan', hue: 26,
    text: 'Apply 3 Burn to ALL enemies.', fx: { burn: 3 },
    up: { text: 'Apply 4 Burn to ALL enemies.', fx: { burn: 4 } } },
  { id: 'double-brand', name: 'Double Brand', cost: 1, type: 'skill', rarity: 'uncommon', target: 'enemy', icon: 'brand', hue: 350,
    text: 'Double the target\'s Burn.', fx: { doubleBurn: true },
    up: { cost: 0, text: 'Double the target\'s Burn.', fx: { doubleBurn: true } } },
  { id: 'bulwark', name: 'Bulwark', cost: 2, type: 'skill', rarity: 'uncommon', target: 'self', icon: 'bulwark', hue: 205,
    text: 'Gain 14 Block.', fx: { block: 14 }, up: { text: 'Gain 18 Block.', fx: { block: 18 } } },
  { id: 'iron-stance', name: 'Iron Stance', cost: 1, type: 'power', rarity: 'uncommon', target: 'self', icon: 'stance', hue: 195,
    text: 'Your Block no longer expires at turn start.', fx: { power: 'retain-block' },
    up: { cost: 0, text: 'Your Block no longer expires at turn start.', fx: { power: 'retain-block' } } },
  { id: 'furnace-heart', name: 'Furnace Heart', cost: 1, type: 'power', rarity: 'uncommon', target: 'self', icon: 'heart', hue: 0,
    text: 'Gain 2 Strength.', fx: { str: 2 }, up: { text: 'Gain 3 Strength.', fx: { str: 3 } } },
  { id: 'rampage', name: 'Rampage', cost: 2, type: 'attack', rarity: 'uncommon', target: 'enemy', icon: 'rampage', hue: 355,
    text: 'Deal 10 damage. +3 more for each Attack played this combat.', fx: { dmg: 10, rampage: 3 },
    up: { text: 'Deal 12 damage. +4 more for each Attack played this combat.', fx: { dmg: 12, rampage: 4 } } },
  { id: 'recycle-ash', name: 'Recycle Ash', cost: 0, type: 'skill', rarity: 'uncommon', target: 'self', icon: 'recycle', hue: 170,
    text: 'Discard 2 cards. Draw 2 cards.', fx: { discard: 2, draw: 2 },
    up: { text: 'Discard 2 cards. Draw 3 cards.', fx: { discard: 2, draw: 3 } } },
  { id: 'surge', name: 'Surge', cost: 0, type: 'skill', rarity: 'uncommon', target: 'self', icon: 'surge', hue: 55,
    text: 'Gain 2 Energy. Exhaust.', fx: { energy: 2, exhaust: true },
    up: { text: 'Gain 2 Energy. Draw 1. Exhaust.', fx: { energy: 2, draw: 1, exhaust: true } } },
  { id: 'mirror-guard', name: 'Mirror Guard', cost: 1, type: 'skill', rarity: 'uncommon', target: 'self', icon: 'mirror', hue: 185,
    text: 'Gain Block equal to your hand size ×2.', fx: { blockFromHand: 2 },
    up: { text: 'Gain Block equal to your hand size ×3.', fx: { blockFromHand: 3 } } },
  { id: 'ember-mantle', name: 'Ember Mantle', cost: 1, type: 'power', rarity: 'uncommon', target: 'self', icon: 'mantle', hue: 22,
    text: 'Whenever you play an Attack, apply 1 Burn.', fx: { power: 'burn-on-attack' },
    up: { cost: 0, text: 'Whenever you play an Attack, apply 1 Burn.', fx: { power: 'burn-on-attack' } } },
  { id: 'thorn-mail', name: 'Thorn Mail', cost: 1, type: 'power', rarity: 'uncommon', target: 'self', icon: 'thorns', hue: 120,
    text: 'Gain 3 Thorns.', fx: { thorns: 3 }, up: { text: 'Gain 5 Thorns.', fx: { thorns: 5 } } },
  { id: 'executioner', name: 'Executioner', cost: 2, type: 'attack', rarity: 'uncommon', target: 'enemy', icon: 'axe', hue: 340,
    text: 'Deal 12 damage. Double if the target is below half HP.', fx: { dmg: 12, execute: true },
    up: { text: 'Deal 16 damage. Double if the target is below half HP.', fx: { dmg: 16, execute: true } } },
  { id: 'regen-sigil', name: 'Regen Sigil', cost: 1, type: 'power', rarity: 'uncommon', target: 'self', icon: 'regen', hue: 140,
    text: 'Gain 3 Regen.', fx: { regen: 3 }, up: { text: 'Gain 4 Regen.', fx: { regen: 4 } } },

  // ---- rare ----
  { id: 'inferno', name: 'Inferno', cost: 2, type: 'attack', rarity: 'rare', target: 'all', icon: 'inferno', hue: 14,
    text: 'Deal 12 damage and apply 4 Burn to ALL enemies.', fx: { dmg: 12, burn: 4 },
    up: { text: 'Deal 16 damage and apply 5 Burn to ALL enemies.', fx: { dmg: 16, burn: 5 } } },
  { id: 'phoenix-heart', name: 'Phoenix Heart', cost: 2, type: 'power', rarity: 'rare', target: 'self', icon: 'phoenix', hue: 38,
    text: 'At the start of your turn, gain 1 Energy and draw 1.', fx: { power: 'phoenix' },
    up: { cost: 1, text: 'At the start of your turn, gain 1 Energy and draw 1.', fx: { power: 'phoenix' } } },
  { id: 'colossus-blow', name: 'Colossus Blow', cost: 3, type: 'attack', rarity: 'rare', target: 'enemy', icon: 'colossus', hue: 6,
    text: 'Deal 28 damage.', fx: { dmg: 28 }, up: { text: 'Deal 36 damage.', fx: { dmg: 36 } } },
  { id: 'aegis-dome', name: 'Aegis Dome', cost: 2, type: 'skill', rarity: 'rare', target: 'self', icon: 'dome', hue: 175,
    text: 'Gain 20 Block. Draw 1 card.', fx: { block: 20, draw: 1 },
    up: { text: 'Gain 26 Block. Draw 1 card.', fx: { block: 26, draw: 1 } } },
  { id: 'wildfire', name: 'Wildfire', cost: 1, type: 'power', rarity: 'rare', target: 'self', icon: 'wildfire', hue: 30,
    text: 'Burn on enemies no longer decreases.', fx: { power: 'wildfire' },
    up: { cost: 0, text: 'Burn on enemies no longer decreases.', fx: { power: 'wildfire' } } },
  { id: 'grand-recycle', name: 'Grand Recycle', cost: 1, type: 'skill', rarity: 'rare', target: 'self', icon: 'recycle', hue: 160,
    text: 'Discard your hand. Draw that many cards +2.', fx: { discardAllDraw: 2 },
    up: { cost: 0, text: 'Discard your hand. Draw that many cards +2.', fx: { discardAllDraw: 2 } } },
  { id: 'starfall-sigil', name: 'Starfall Sigil', cost: 2, type: 'attack', rarity: 'rare', target: 'all', icon: 'star', hue: 250,
    text: 'Deal 7 damage to ALL enemies 3 times.', fx: { dmg: 7, hits: 3 },
    up: { text: 'Deal 9 damage to ALL enemies 3 times.', fx: { dmg: 9, hits: 3 } } },
  { id: 'undying-flame', name: 'Undying Flame', cost: 1, type: 'skill', rarity: 'rare', target: 'self', icon: 'undying', hue: 48,
    text: 'Heal 10 HP. Gain 2 Strength. Exhaust.', fx: { heal: 10, str: 2, exhaust: true },
    up: { text: 'Heal 14 HP. Gain 3 Strength. Exhaust.', fx: { heal: 14, str: 3, exhaust: true } } },
  { id: 'crown-of-ash', name: 'Crown of Ash', cost: 2, type: 'power', rarity: 'rare', target: 'self', icon: 'star', hue: 45,
    text: 'Gain 3 Strength and 3 Regen.', fx: { str: 3, regen: 3 },
    up: { cost: 1, text: 'Gain 3 Strength and 3 Regen.', fx: { str: 3, regen: 3 } } },

  // ---- Ash / Exhaust + Sigil Chain thread ----
  { id: 'ashen-offering', name: 'Ashen Offering', cost: 0, type: 'skill', rarity: 'common', target: 'self', icon: 'offering', hue: 30,
    text: 'Exhaust 1 card in hand. Gain 1 Energy.', fx: { exhaustHand: 1, energy: 1 },
    up: { text: 'Exhaust 1 card in hand. Gain 1 Energy. Draw 1.', fx: { exhaustHand: 1, energy: 1, draw: 1 } } },
  { id: 'cinder-tithe', name: 'Cinder Tithe', cost: 1, type: 'attack', rarity: 'common', target: 'enemy', icon: 'tithe', hue: 10,
    text: 'Deal 5 damage. Exhaust 1 card in hand.', fx: { dmg: 5, exhaustHand: 1 },
    up: { text: 'Deal 8 damage. Exhaust 1 card in hand.', fx: { dmg: 8, exhaustHand: 1 } } },
  { id: 'ashfall-ward', name: 'Ashfall Ward', cost: 1, type: 'skill', rarity: 'common', target: 'self', icon: 'ashfall', hue: 215,
    text: 'Gain 4 Block, +2 per Exhausted card.', fx: { block: 4, blockFromExhaust: 2 },
    up: { text: 'Gain 6 Block, +3 per Exhausted card.', fx: { block: 6, blockFromExhaust: 3 } } },
  { id: 'pyre-ledger', name: 'Pyre Ledger', cost: 1, type: 'power', rarity: 'uncommon', target: 'self', icon: 'ledger', hue: 40,
    text: 'Whenever you Exhaust a card, gain 3 Block.', fx: { power: 'ash-ward' },
    up: { cost: 0, text: 'Whenever you Exhaust a card, gain 3 Block.', fx: { power: 'ash-ward' } } },
  { id: 'grave-ember', name: 'Grave Ember', cost: 1, type: 'attack', rarity: 'uncommon', target: 'enemy', icon: 'grave', hue: 345,
    text: 'Deal 6 damage, +2 per Exhausted card.', fx: { dmg: 6, dmgFromExhaust: 2 },
    up: { text: 'Deal 8 damage, +3 per Exhausted card.', fx: { dmg: 8, dmgFromExhaust: 3 } } },
  { id: 'smoldering-pact', name: 'Smoldering Pact', cost: 0, type: 'skill', rarity: 'uncommon', target: 'self', icon: 'pact', hue: 280,
    text: 'Lose 3 HP. Gain 2 Energy. Exhaust.', fx: { hpLoss: 3, energy: 2, exhaust: true },
    up: { text: 'Lose 2 HP. Gain 2 Energy. Draw 1. Exhaust.', fx: { hpLoss: 2, energy: 2, draw: 1, exhaust: true } } },
  { id: 'rekindle', name: 'Rekindle', cost: 1, type: 'skill', rarity: 'uncommon', target: 'self', icon: 'rekindle', hue: 52,
    text: 'Return a random Exhausted card to hand. Exhaust.', fx: { rekindle: true, exhaust: true },
    up: { cost: 0, text: 'Return a random Exhausted card to hand. Exhaust.', fx: { rekindle: true, exhaust: true } } },
  { id: 'sigil-cascade', name: 'Sigil Cascade', cost: 1, type: 'attack', rarity: 'uncommon', target: 'enemy', icon: 'cascade', hue: 190,
    text: 'Deal 4 damage. Chain 3+: deal 8 more.', fx: { dmg: 4, chainBonus: { at: 3, dmg: 8 } },
    up: { text: 'Deal 6 damage. Chain 3+: deal 10 more.', fx: { dmg: 6, chainBonus: { at: 3, dmg: 10 } } } },
  { id: 'emberstorm-sigil', name: 'Emberstorm Sigil', cost: 2, type: 'attack', rarity: 'rare', target: 'all', icon: 'storm', hue: 24,
    text: 'Deal 3 to ALL twice. +1 hit per 2 Chain.', fx: { dmg: 3, hits: 2, chainHits: true },
    up: { text: 'Deal 4 to ALL twice. +1 hit per 2 Chain.', fx: { dmg: 4, hits: 2, chainHits: true } } },
  { id: 'heart-of-ashes', name: 'Heart of Ashes', cost: 2, type: 'power', rarity: 'rare', target: 'self', icon: 'ashheart', hue: 18,
    text: 'At turn start, gain Block equal to Exhausted ×2.', fx: { power: 'ash-heart' },
    up: { cost: 1, text: 'At turn start, gain Block equal to Exhausted ×2.', fx: { power: 'ash-heart' } } },
];

export const CARD_BY_ID = Object.fromEntries(CARDS.map((c) => [c.id, c]));

export function starterDeck() {
  return [
    'ember-jab', 'ember-jab', 'ember-jab', 'ember-jab',
    'aegis-sigil', 'aegis-sigil', 'aegis-sigil', 'aegis-sigil',
    'spark-brand', 'spark-brand',
  ].map((id) => ({ id, up: false }));
}

export function resolveCard(instance) {
  const base = CARD_BY_ID[instance.id];
  if (!base) return null;
  if (!instance.up || !base.up) return { ...base, up: false };
  return { ...base, ...base.up, fx: base.up.fx || base.fx, up: true };
}

export function rewardPool(rng, count = 3, elite = false) {
  const pool = CARDS.filter((c) => c.rarity !== 'starter');
  const chosen = [];
  let guard = 0;
  while (chosen.length < count && guard++ < 200) {
    const rarity = rng.weighted(elite
      ? [['common', 35], ['uncommon', 45], ['rare', 20]]
      : [['common', 58], ['uncommon', 34], ['rare', 8]]);
    const options = pool.filter((c) => c.rarity === rarity && !chosen.includes(c.id));
    if (options.length) chosen.push(rng.pick(options).id);
  }
  return chosen.map((id) => ({ id, up: false }));
}

export function cardPrice(card) {
  const base = CARD_BY_ID[card.id];
  return base.rarity === 'rare' ? 150 : base.rarity === 'uncommon' ? 90 : 50;
}

export function archetypeOf(card) {
  const fx = CARD_BY_ID[card.id].fx;
  if (fx.exhaustHand || fx.dmgFromExhaust || fx.blockFromExhaust || fx.rekindle
    || fx.power === 'ash-ward' || fx.power === 'ash-heart') return 'Ash';
  if (fx.chainBonus || fx.chainHits) return 'Chain';
  if (fx.burn || fx.doubleBurn || fx.dmgFromBurn || fx.power === 'wildfire') return 'Burn';
  if (fx.block || fx.dmgFromBlock || fx.power === 'retain-block') return 'Block';
  if (fx.discard || fx.discardAllDraw || fx.energy) return 'Cycle';
  return 'Power';
}
