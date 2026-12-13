// Relics: passive treasures earned from elites, shops and events.
// Hooks are checked by id in main.js / combat.js.

export const RELICS = [
  { id: 'ember-locket', name: 'Ember Locket', icon: '◆', hue: 24,
    text: 'Start each combat with 1 extra Energy on turn 1.' },
  { id: 'ashen-rosary', name: 'Ashen Rosary', icon: '✿', hue: 210,
    text: 'Heal 6 HP after every combat.' },
  { id: 'gilded-tongs', name: 'Gilded Tongs', icon: '♜', hue: 45,
    text: 'Gain 40% more gold from battles.' },
  { id: 'smoke-lens', name: 'Smoke Lens', icon: '◉', hue: 190,
    text: 'Draw 1 extra card on turn 1 of each combat.' },
  { id: 'briar-charm', name: 'Briar Charm', icon: '✦', hue: 130,
    text: 'Gain 2 Thorns at the start of each combat.' },
  { id: 'kiln-heart', name: 'Kiln Heart', icon: '♥', hue: 0,
    text: 'Gain +12 Max HP. Heal 12 HP.' },
  { id: 'flint-dice', name: 'Flint Dice', icon: '⚄', hue: 265,
    text: 'The first Attack each combat applies 3 Burn.' },
  { id: 'wardens-key', name: "Warden's Key", icon: '⚷', hue: 175,
    text: 'Start each combat with 8 Block.' },
  { id: 'phoenix-feather', name: 'Phoenix Feather', icon: '♨', hue: 36,
    text: 'The first time you would die, revive at 30% HP.' },
  { id: 'siphon-rune', name: 'Siphon Rune', icon: '☾', hue: 250,
    text: 'Whenever an enemy dies to Burn, gain 1 Energy.' },
  { id: 'merchants-seal', name: "Merchant's Seal", icon: '⬢', hue: 55,
    text: 'Shop prices are 25% lower.' },
  { id: 'storm-bell', name: 'Storm Bell', icon: '♪', hue: 200,
    text: 'Every 3rd turn, gain 1 extra Energy.' },
  { id: 'ash-hourglass', name: 'Ash Hourglass', icon: '⌛', hue: 32,
    text: 'The first card you play each combat costs 0.' },
  { id: 'cinder-crown', name: 'Cinder Crown', icon: '♛', hue: 16,
    text: 'Your Sigil Chain bonus also draws 1 card.' },
  { id: 'grave-lantern', name: 'Grave Lantern', icon: '☼', hue: 150,
    text: 'Whenever a card is Exhausted, heal 1 HP.' },
  { id: 'molten-core', name: 'Molten Core', icon: '◎', hue: 8,
    text: 'Burn ticks deal 2 extra damage.' },
];

export const RELIC_BY_ID = Object.fromEntries(RELICS.map((r) => [r.id, r]));

export function randomRelic(rng, owned) {
  const pool = RELICS.filter((r) => !owned.includes(r.id));
  return pool.length ? rng.pick(pool).id : null;
}

export function relicPrice() {
  return 160;
}
