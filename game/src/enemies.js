// Foes of the burning tower. Each enemy has a readable intent pattern:
// attack / defend / buff / debuff / summon. `art` picks an original SVG
// silhouette drawn in render.js; `hue` tints it.

export const ENEMIES = [
  { id: 'ember-imp', name: 'Ember Imp', hp: [24, 30], art: 'imp', hue: 18, tier: 1,
    moves: [{ kind: 'attack', amt: 6 }, { kind: 'attack', amt: 8 }, { kind: 'debuff', status: 'weak', amt: 1 }] },
  { id: 'ash-hound', name: 'Ash Hound', hp: [28, 34], art: 'hound', hue: 28, tier: 1,
    moves: [{ kind: 'attack', amt: 5, hits: 2 }, { kind: 'attack', amt: 9 }, { kind: 'buff', status: 'str', amt: 2 }] },
  { id: 'cinder-beetle', name: 'Cinder Beetle', hp: [36, 44], art: 'beetle', hue: 40, tier: 1,
    moves: [{ kind: 'defend', amt: 10 }, { kind: 'attack', amt: 8 }, { kind: 'attack', amt: 11 }] },
  { id: 'smoke-serpent', name: 'Smoke Serpent', hp: [30, 38], art: 'serpent', hue: 190, tier: 1,
    moves: [{ kind: 'debuff', status: 'vuln', amt: 2 }, { kind: 'attack', amt: 10 }, { kind: 'attack', amt: 6, hits: 2 }] },
  { id: 'ash-golem', name: 'Ash Golem', hp: [52, 62], art: 'golem', hue: 210, tier: 2,
    moves: [{ kind: 'attack', amt: 12 }, { kind: 'defend', amt: 14 }, { kind: 'attack', amt: 16 }] },
  { id: 'cinder-witch', name: 'Cinder Witch', hp: [40, 48], art: 'witch', hue: 275, tier: 2,
    moves: [{ kind: 'debuff', status: 'weak', amt: 2 }, { kind: 'attack', amt: 11 }, { kind: 'buff', status: 'str', amt: 3 }] },
  { id: 'furnace-knight', name: 'Furnace Knight', hp: [58, 68], art: 'knight', hue: 8, tier: 2,
    moves: [{ kind: 'attack', amt: 13 }, { kind: 'defend', amt: 12 }, { kind: 'attack', amt: 8, hits: 2 }] },
  { id: 'glass-wraith', name: 'Glass Wraith', hp: [38, 46], art: 'wraith', hue: 175, tier: 2,
    moves: [{ kind: 'attack', amt: 7, hits: 2 }, { kind: 'debuff', status: 'vuln', amt: 2 }, { kind: 'attack', amt: 14 }] },
  { id: 'magma-brute', name: 'Magma Brute', hp: [70, 82], art: 'brute', hue: 4, tier: 2,
    moves: [{ kind: 'buff', status: 'str', amt: 3 }, { kind: 'attack', amt: 15 }, { kind: 'attack', amt: 19 }] },
  { id: 'kiln-mother', name: 'Kiln Mother', hp: [86, 96], art: 'kiln', hue: 24, tier: 3, elite: true,
    moves: [{ kind: 'summon', summon: 'ember-imp' }, { kind: 'attack', amt: 14 }, { kind: 'defend', amt: 16 }, { kind: 'attack', amt: 9, hits: 2 }] },
  { id: 'obsidian-duelist', name: 'Obsidian Duelist', hp: [92, 104], art: 'duelist', hue: 255, tier: 3, elite: true,
    moves: [{ kind: 'attack', amt: 9, hits: 3 }, { kind: 'buff', status: 'str', amt: 2 }, { kind: 'attack', amt: 20 }, { kind: 'debuff', status: 'weak', amt: 2 }] },
  { id: 'soot-sprite', name: 'Soot Sprite', hp: [22, 28], art: 'sprite', hue: 160, tier: 1,
    moves: [{ kind: 'debuff', status: 'weak', amt: 1 }, { kind: 'attack', amt: 5, hits: 2 }, { kind: 'buff', status: 'str', amt: 2 }] },
  { id: 'chain-warden', name: 'Chain Warden', hp: [56, 66], art: 'warden', hue: 230, tier: 2,
    moves: [{ kind: 'defend', amt: 14 }, { kind: 'attack', amt: 12 }, { kind: 'debuff', status: 'vuln', amt: 2 }, { kind: 'attack', amt: 7, hits: 2 }] },
  { id: 'pyre-acolyte', name: 'Pyre Acolyte', hp: [36, 44], art: 'acolyte', hue: 320, tier: 2,
    moves: [{ kind: 'buff', status: 'str', amt: 2, all: true }, { kind: 'attack', amt: 9 }, { kind: 'debuff', status: 'weak', amt: 2 }, { kind: 'summon', summon: 'soot-sprite' }] },
  { id: 'pyre-colossus', name: 'Pyre Colossus', hp: [158, 158], art: 'colossus', hue: 14, tier: 4, boss: true,
    moves: [
      { kind: 'attack', amt: 16 }, { kind: 'summon', summon: 'ember-imp' },
      { kind: 'attack', amt: 10, hits: 2 }, { kind: 'defend', amt: 20 },
      { kind: 'buff', status: 'str', amt: 3 }, { kind: 'attack', amt: 24 },
    ] },
];

export const ENEMY_BY_ID = Object.fromEntries(ENEMIES.map((e) => [e.id, e]));

export function spawnEnemy(id, rng, floorScale = 0) {
  const def = ENEMY_BY_ID[id];
  const bonus = Math.round(floorScale * (def.boss ? 0 : 1.6));
  const hp = rng.int(def.hp[0], def.hp[1]) + bonus;
  return {
    uid: Math.random().toString(36).slice(2, 9),
    defId: id, name: def.name, art: def.art, hue: def.hue,
    hp, maxHp: hp, block: 0,
    burn: 0, weak: 0, vuln: 0, str: 0, regen: 0,
    moveIndex: rng.int(0, def.moves.length - 1),
    intent: null, flash: 0, boss: !!def.boss, elite: !!def.elite,
  };
}

export function encounterFor(floor, rng, kind) {
  if (kind === 'boss') return ['pyre-colossus'];
  if (kind === 'elite') {
    const elite = rng.pick(ENEMIES.filter((e) => e.elite)).id;
    return floor >= 6 ? [elite, 'ember-imp'] : [elite];
  }
  const tier = floor <= 3 ? 1 : 2;
  const pool = ENEMIES.filter((e) => e.tier === tier || (tier === 2 && e.tier === 1));
  const count = floor <= 2 ? rng.int(1, 2) : rng.int(2, 3);
  const picks = [];
  for (let i = 0; i < count; i++) picks.push(rng.pick(pool).id);
  if (count === 3 && picks.every((p) => ENEMY_BY_ID[p].tier === 2)) picks[2] = 'ember-imp';
  return picks;
}

export function nextIntent(enemy) {
  const def = ENEMY_BY_ID[enemy.defId];
  // Boss enrages below half HP: favours its heavy swing.
  if (def.boss && enemy.hp <= enemy.maxHp / 2 && enemy.moveIndex % 3 === 2) {
    return { kind: 'attack', amt: 26, enraged: true };
  }
  return def.moves[enemy.moveIndex % def.moves.length];
}

export function intentLabel(intent, enemy) {
  if (!intent) return '';
  switch (intent.kind) {
    case 'attack': {
      const each = Math.max(0, Math.floor((intent.amt + enemy.str) * (enemy.weak > 0 ? 0.75 : 1)));
      return intent.hits > 1 ? `${each}×${intent.hits}` : `${each}`;
    }
    case 'defend': return `Block ${intent.amt}`;
    case 'buff': return intent.all ? `+${intent.amt} STR ALL` : `+${intent.amt} STR`;
    case 'debuff': return intent.status === 'weak' ? `Weak ${intent.amt}` : `Vuln ${intent.amt}`;
    case 'summon': return 'Summon';
    default: return '';
  }
}

export function intentIcon(intent) {
  if (!intent) return '◆';
  return { attack: '⚔', defend: '⛨', buff: '▲', debuff: '▼', summon: '✚' }[intent.kind] || '◆';
}
