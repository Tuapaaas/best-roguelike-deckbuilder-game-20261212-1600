// Pure combat math for Emberfall Sigils: damage pipeline, status ticks,
// block absorption and card-effect resolution. State lives in main.js;
// these helpers mutate the combat object they are given and return events
// ({kind, target, amount}) so the renderer can float numbers and play sfx.

export function attackDamage(base, attacker, defender) {
  let dmg = base + (attacker.str || 0);
  if (attacker.weak > 0) dmg = Math.floor(dmg * 0.75);
  if (defender && defender.vuln > 0) dmg = Math.floor(dmg * 1.5);
  return Math.max(0, dmg);
}

export function dealDamage(target, amount, events, kind = 'hit') {
  let remaining = amount;
  let blocked = 0;
  if (target.block > 0 && amount > 0) {
    blocked = Math.min(target.block, remaining);
    target.block -= blocked;
    remaining -= blocked;
  }
  target.hp -= remaining;
  target.flash = 1;
  events.push({ kind, target, amount: remaining, blocked });
  return remaining;
}

export function gainBlock(target, amount, events) {
  target.block += amount;
  events.push({ kind: 'block', target, amount });
}

export function applyStatus(target, status, amount, events) {
  target[status] = (target[status] || 0) + amount;
  events.push({ kind: 'status', target, status, amount });
}

export function tickBurn(combat, events) {
  // Burn deals its stacks as damage at the start of the owner's turn,
  // then decreases by 1 (unless Wildfire is in play for enemies).
  const wildfire = combat.powers.includes('wildfire');
  const coreBonus = combat.relics && combat.relics.includes('molten-core') ? 2 : 0;
  for (const enemy of combat.enemies) {
    if (enemy.hp > 0 && enemy.burn > 0) {
      const wasAlive = enemy.hp > 0;
      dealDamage(enemy, enemy.burn + coreBonus, events, 'burn');
      if (wasAlive && enemy.hp <= 0 && combat.relics.includes('siphon-rune')) {
        combat.energy += 1;
        events.push({ kind: 'energy', amount: 1 });
      }
      if (!wildfire) enemy.burn = Math.max(0, enemy.burn - 1);
    }
  }
}

export function decayStatuses(fighter) {
  for (const s of ['weak', 'vuln']) {
    if (fighter[s] > 0) fighter[s] -= 1;
  }
}

export function resolveCardFx(combat, player, card, target, rng, events, hooks) {
  const fx = card.fx;
  const foes = combat.enemies.filter((e) => e.hp > 0);
  const targets = card.target === 'all' ? foes : target ? [target] : [];

  if (fx.power && !combat.powers.includes(fx.power)) {
    combat.powers.push(fx.power);
    events.push({ kind: 'power', amount: 0 });
  }
  if (fx.str) applyStatus(player, 'str', fx.str, events);
  if (fx.regen) applyStatus(player, 'regen', fx.regen, events);
  if (fx.thorns) applyStatus(player, 'thorns', fx.thorns, events);
  if (fx.heal) {
    const healed = Math.min(player.maxHp - player.hp, fx.heal);
    player.hp += healed;
    events.push({ kind: 'heal', target: player, amount: healed });
  }
  if (fx.hpLoss) {
    player.hp = Math.max(1, player.hp - fx.hpLoss);
    events.push({ kind: 'player-hit', target: player, amount: fx.hpLoss });
  }
  if (fx.block) gainBlock(player, fx.block, events);
  if (fx.blockFromHand) gainBlock(player, combat.hand.length * fx.blockFromHand, events);
  if (fx.blockFromExhaust) {
    gainBlock(player, combat.exhaustPile.length * fx.blockFromExhaust, events);
  }
  if (fx.energy) {
    combat.energy += fx.energy;
    events.push({ kind: 'energy', amount: fx.energy });
  }

  for (const foe of targets) {
    if (fx.doubleBurn) {
      foe.burn *= 2;
      events.push({ kind: 'status', target: foe, status: 'burn', amount: foe.burn });
    }
    let base = fx.dmg || 0;
    if (fx.dmgFromBlock) base += player.block * fx.dmgFromBlock;
    if (fx.dmgFromBurn) base += foe.burn * fx.dmgFromBurn;
    if (fx.dmgFromExhaust) base += combat.exhaustPile.length * fx.dmgFromExhaust;
    if (fx.rampage) base += combat.attacksPlayed * fx.rampage;
    if (fx.execute && foe.hp <= foe.maxHp / 2) base *= 2;
    if (base > 0) {
      let hits = fx.hits || 1;
      if (fx.chainHits) hits += Math.floor((combat.chain || 0) / 2);
      for (let h = 0; h < hits && foe.hp > 0; h++) {
        dealDamage(foe, attackDamage(base, player, foe), events, 'hit');
      }
    }
    if (fx.chainBonus && foe.hp > 0 && (combat.chain || 0) >= fx.chainBonus.at) {
      dealDamage(foe, attackDamage(fx.chainBonus.dmg, player, foe), events, 'hit');
      events.push({ kind: 'chain', amount: combat.chain });
    }
    if (foe.hp > 0) {
      if (fx.burn) applyStatus(foe, 'burn', fx.burn, events);
      if (fx.weak) applyStatus(foe, 'weak', fx.weak, events);
      if (fx.vuln) applyStatus(foe, 'vuln', fx.vuln, events);
    }
  }
  if (fx.weak && card.target === 'enemy' && !targets.length) { /* no-op */ }
  if (card.type === 'attack') {
    combat.attacksPlayed += 1;
    if (combat.powers.includes('burn-on-attack')) {
      for (const foe of targets) if (foe.hp > 0) applyStatus(foe, 'burn', 1, events);
    }
    if (combat.firstAttack && combat.relics.includes('flint-dice')) {
      for (const foe of targets) if (foe.hp > 0) applyStatus(foe, 'burn', 3, events);
    }
    combat.firstAttack = false;
  }
  if (fx.exhaustHand && hooks.exhaustRandom) hooks.exhaustRandom(fx.exhaustHand);
  if (fx.rekindle && hooks.rekindle) hooks.rekindle();
  if (fx.discardAllDraw !== undefined) {
    const n = combat.hand.length;
    hooks.discardHand();
    hooks.draw(n + fx.discardAllDraw);
  } else {
    if (fx.discard) hooks.discardRandom(fx.discard);
    if (fx.draw) hooks.draw(fx.draw);
  }
  return events;
}

export function enemyAct(combat, player, enemy, intent, rng, events, summon) {
  if (!intent || enemy.hp <= 0) return;
  switch (intent.kind) {
    case 'attack': {
      const hits = intent.hits || 1;
      for (let h = 0; h < hits; h++) {
        dealDamage(player, attackDamage(intent.amt, enemy, player), events, 'player-hit');
        if (player.thorns > 0 && enemy.hp > 0) {
          dealDamage(enemy, player.thorns, events, 'thorns');
        }
      }
      break;
    }
    case 'defend':
      gainBlock(enemy, intent.amt, events);
      break;
    case 'buff':
      if (intent.all) {
        for (const foe of combat.enemies) {
          if (foe.hp > 0) applyStatus(foe, 'str', intent.amt, events);
        }
      } else {
        applyStatus(enemy, 'str', intent.amt, events);
      }
      break;
    case 'debuff':
      applyStatus(player, intent.status, intent.amt, events);
      break;
    case 'summon':
      if (combat.enemies.filter((e) => e.hp > 0).length < 4) summon(intent.summon);
      break;
  }
  enemy.moveIndex += 1;
}

export function combatOutcome(combat, player) {
  if (player.hp <= 0) return 'defeat';
  if (combat.enemies.every((e) => e.hp <= 0)) return 'victory';
  return null;
}

export function goldReward(kind, rng, relics) {
  let gold = kind === 'boss' ? 120 : kind === 'elite' ? rng.int(45, 70) : rng.int(18, 34);
  if (relics.includes('gilded-tongs')) gold = Math.round(gold * 1.4);
  return gold;
}
