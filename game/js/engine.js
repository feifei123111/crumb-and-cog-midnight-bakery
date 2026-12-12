// engine.js — the rules of the midnight bakery. Pure game logic with
// no DOM in sight: the browser UI renders what this file decides, and
// a headless simulator can play thousands of runs through the same code.

import { makeRng, nextInt, pick, shuffle, weightedPick, chance } from './rng.js';
import { cardById, cardView, starterDeck, rewardPool } from './data-cards.js';
import { enemyById, encounterFor } from './data-enemies.js';
import { RELICS, POTIONS, relicById, potionById } from './data-items.js';
import { generateMap } from './mapgen.js';

export function newRun(seed) {
  const rng = makeRng(seed);
  return {
    seed,
    rng,
    hp: 80,
    maxHp: 80,
    gold: 85,
    deck: starterDeck(),
    nextUid: 100,
    relics: [],
    potions: ['healing-tonic'],
    potionSlots: 3,
    map: generateMap(rng),
    currentNodeId: null,
    removals: 0,
    stats: { battlesWon: 0, elitesSlain: 0, cardsPlayed: 0, turns: 0 },
    over: null, // 'victory' | 'defeat'
  };
}

export function hasRelic(run, id) {
  return run.relics.includes(id);
}

export function addCardToDeck(run, cardId, upgraded = false) {
  const entry = { uid: run.nextUid++, id: cardId, up: upgraded };
  run.deck.push(entry);
  return entry;
}

export function gainRelic(run, specificId = null) {
  const unowned = RELICS.filter((r) => !run.relics.includes(r.id));
  if (!unowned.length) { run.gold += 40; return null; }
  const relic = specificId ? relicById(specificId) : pick(run.rng, unowned);
  if (!relic || run.relics.includes(relic.id)) { run.gold += 40; return null; }
  run.relics.push(relic.id);
  if (relic.id === 'extra-shelf') {
    run.potionSlots += 1;
    gainPotion(run);
  }
  if (relic.id === 'clockwork-heart') run.maxHp += 0; // energy handled in combat
  return relic.id;
}

export function gainPotion(run, specificId = null) {
  if (run.potions.length >= run.potionSlots) return null;
  const potion = specificId ? potionById(specificId) : pick(run.rng, POTIONS);
  run.potions.push(potion.id);
  return potion.id;
}

export function rollCardChoices(run, count, eliteBoost = false) {
  const pool = rewardPool();
  const choices = [];
  const weights = eliteBoost
    ? [{ value: 'common', weight: 35 }, { value: 'uncommon', weight: 42 }, { value: 'rare', weight: 23 }]
    : [{ value: 'common', weight: 55 }, { value: 'uncommon', weight: 32 }, { value: 'rare', weight: 13 }];
  let guard = 0;
  while (choices.length < count && guard++ < 60) {
    const rarity = weightedPick(run.rng, weights);
    const card = pick(run.rng, pool.filter((c) => c.rarity === rarity));
    if (!choices.includes(card.id)) choices.push(card.id);
  }
  return choices;
}

// ---------------------------------------------------------------------
// Combat setup
// ---------------------------------------------------------------------

let enemyUidCounter = 1;

function spawnEnemy(run, enemyId, row) {
  const def = enemyById(enemyId);
  const baseHp = nextInt(run.rng, def.hp[0], def.hp[1]);
  const scaling = def.boss ? 0 : def.elite ? Math.floor(row * 0.7) : Math.floor(row * 0.5);
  const enemy = {
    uid: enemyUidCounter++,
    id: enemyId,
    name: def.name,
    subtitle: def.subtitle || '',
    icon: def.icon,
    elite: !!def.elite,
    boss: !!def.boss,
    hp: baseHp + scaling,
    maxHp: baseHp + scaling,
    block: 0,
    statuses: {},
    dmgBonus: def.boss ? 0 : row >= 11 ? 2 : row >= 7 ? 1 : 0,
    intent: null,
    lastMove: '',
    repeat: 0,
    enraged: false,
  };
  chooseIntent(run, enemy, 1);
  return enemy;
}

export function chooseIntent(run, enemy, aliveCount) {
  const def = enemyById(enemy.id);
  let move = null;
  for (let tries = 0; tries < 8; tries++) {
    move = weightedPick(run.rng, def.moves.map((m) => ({ value: m, weight: m.weight })));
    if (move.summon && aliveCount >= 3) continue;
    if (move.name === enemy.lastMove && enemy.repeat >= 2) continue;
    break;
  }
  enemy.repeat = move.name === enemy.lastMove ? enemy.repeat + 1 : 1;
  enemy.lastMove = move.name;
  enemy.intent = move;
  return move;
}

// What the player sees above an enemy: icon + honest numbers, already
// adjusted for Proof and Soggy so planning is real planning.
export function describeIntent(enemy) {
  const move = enemy.intent;
  if (!move) return { icon: '💭', label: '…' };
  const proof = enemy.statuses.proof || 0;
  const soggy = (enemy.statuses.soggy || 0) > 0;
  if (move.dmg) {
    let per = move.dmg + enemy.dmgBonus + proof;
    if (soggy) per = Math.floor(per * 0.75);
    const hits = move.hits || 1;
    return {
      icon: '⚔️',
      label: hits > 1 ? `${per}×${hits}` : `${per}`,
      name: move.name,
      debuff: !!move.apply,
    };
  }
  if (move.summon) return { icon: '🔔', label: 'Summon', name: move.name };
  if (move.block) return { icon: '🛡️', label: `${move.block}`, name: move.name };
  if (move.apply) return { icon: '🌀', label: 'Hex', name: move.name, debuff: true };
  return { icon: '💪', label: 'Buff', name: move.name };
}

export function startCombat(run, kind, row) {
  const enemyIds = encounterFor(run.rng, row, kind, pick, chance);
  const combat = {
    kind, // 'battle' | 'elite' | 'boss'
    row,
    turn: 0,
    energy: 0,
    maxEnergy: 3 + (hasRelic(run, 'clockwork-heart') ? 1 : 0),
    block: 0,
    statuses: {},
    powers: [],
    hand: [],
    drawPile: shuffle(run.rng, run.deck.map((e) => ({ ...e }))),
    discardPile: [],
    exhaustPile: [],
    enemies: enemyIds.map((id) => spawnEnemy(run, id, row)),
    firstAttackUsed: false,
    over: null,
    rewards: null,
    log: [],
  };
  if (hasRelic(run, 'copper-kettle')) combat.block += 8;
  if (hasRelic(run, 'yeast-mother')) addStatus(combat, 'proof', 1);
  if (hasRelic(run, 'spiky-sprinkles')) addStatus(combat, 'spiky', 3);
  const events = [];
  beginPlayerTurn(run, combat, events, true);
  combat.log.push(kind === 'boss'
    ? 'M.A.R.Z.I.P.A.N. winds up its whisk arms. The final bake-off begins!'
    : 'The pastries have gone rogue. Defend the bakery!');
  return { combat, events };
}

function addStatus(holder, status, stacks) {
  if (!stacks) return;
  holder.statuses[status] = (holder.statuses[status] || 0) + stacks;
  if (holder.statuses[status] <= 0) delete holder.statuses[status];
}

function drawCards(run, combat, count, events) {
  for (let i = 0; i < count; i++) {
    if (combat.hand.length >= 10) return;
    if (!combat.drawPile.length) {
      if (!combat.discardPile.length) return;
      combat.drawPile = shuffle(run.rng, combat.discardPile);
      combat.discardPile = [];
      events.push({ kind: 'shuffle', who: 'player', text: 'Discard shuffled back in' });
    }
    combat.hand.push(combat.drawPile.pop());
  }
}

function tickBurnt(run, combat, holder, who, events) {
  const burnt = holder.statuses.burnt || 0;
  if (!burnt) return;
  const extra = who !== 'player' && hasRelic(run, 'chili-flakes') ? 2 : 0;
  const damage = burnt + extra;
  if (who === 'player') {
    run.hp -= damage;
    events.push({ kind: 'damage', who, amount: damage, text: `🔥 Burnt ${damage}` });
    combat.log.push(`You smoulder for ${damage}.`);
  } else {
    holder.hp -= damage;
    events.push({ kind: 'damage', who, amount: damage, text: `🔥 ${damage}` });
    combat.log.push(`${holder.name} smoulders for ${damage}.`);
  }
  addStatus(holder, 'burnt', -1);
}

function beginPlayerTurn(run, combat, events, firstTurn = false) {
  combat.turn += 1;
  run.stats.turns += 1;
  // Frosting melts away unless glazed or kept by the oven glove.
  const glazed = combat.statuses.glazed || 0;
  const gloveKeep = hasRelic(run, 'oven-glove') ? Math.floor(combat.block / 2) : 0;
  combat.block = Math.min(combat.block, Math.max(glazed, gloveKeep));
  tickBurnt(run, combat, combat, 'player', events);
  if (checkPlayerDeath(run, combat, events)) return;
  const warm = combat.statuses.warm || 0;
  if (warm && run.hp > 0) {
    const healed = Math.min(warm, run.maxHp - run.hp);
    run.hp += healed;
    if (healed) events.push({ kind: 'heal', who: 'player', amount: healed, text: `+${healed} HP` });
  }
  combat.energy = combat.maxEnergy;
  const sugar = combat.statuses.sugar || 0;
  if (sugar) {
    combat.energy += sugar;
    delete combat.statuses.sugar;
    events.push({ kind: 'energy', who: 'player', amount: sugar, text: `🍬 +${sugar} Heat` });
  }
  if (firstTurn && hasRelic(run, 'pocket-oven')) combat.energy += 1;
  for (const power of combat.powers) {
    if (power === 'yeast-bloom' || power === 'eternal-yeast') addStatus(combat, 'proof', 1);
    if (power === 'sourdough-mother') combat.block += 4;
    if (power === 'sourdough-mother-plus') combat.block += 7;
    if (power === 'eternal-yeast') combat.block += 6;
  }
  const drawCount = 5 + (firstTurn && hasRelic(run, 'recipe-book') ? 1 : 0);
  drawCards(run, combat, drawCount, events);
}

function checkPlayerDeath(run, combat, events) {
  if (run.hp > 0) return false;
  run.hp = 0;
  combat.over = 'lost';
  run.over = 'defeat';
  events.push({ kind: 'death', who: 'player', text: 'The bakery goes dark…' });
  return true;
}

function checkCombatWon(run, combat, events) {
  if (combat.over) return true;
  if (combat.enemies.some((e) => e.hp > 0)) return false;
  combat.over = 'won';
  run.stats.battlesWon += 1;
  if (combat.kind === 'elite') run.stats.elitesSlain += 1;
  if (hasRelic(run, 'sugar-charm')) {
    const healed = Math.min(4, run.maxHp - run.hp);
    run.hp += healed;
    if (healed) events.push({ kind: 'heal', who: 'player', amount: healed, text: `🍬 +${healed} HP` });
  }
  combat.rewards = rollRewards(run, combat);
  if (combat.kind === 'boss') run.over = 'victory';
  events.push({ kind: 'victory', who: 'player', text: 'Room cleared!' });
  return true;
}

function rollRewards(run, combat) {
  let gold = combat.kind === 'elite'
    ? nextInt(run.rng, 35, 52) + (hasRelic(run, 'midnight-bell') ? 15 : 0)
    : combat.kind === 'boss' ? 0 : nextInt(run.rng, 12, 22) + combat.row;
  if (hasRelic(run, 'golden-spatula')) gold = Math.floor(gold * 1.25);
  run.gold += gold;
  const choiceCount = hasRelic(run, 'crumb-magnet') ? 4 : 3;
  const cards = combat.kind === 'boss' ? [] : rollCardChoices(run, choiceCount, combat.kind === 'elite');
  let potion = null;
  if (combat.kind !== 'boss' && chance(run.rng, 0.45)) potion = gainPotion(run);
  let relic = null;
  if (combat.kind === 'elite') relic = gainRelic(run);
  return { gold, cards, potion, relic };
}

// ---------------------------------------------------------------------
// Damage
// ---------------------------------------------------------------------

function dealDamage(run, combat, attacker, target, base, events, opts = {}) {
  // attacker/target: 'player' or an enemy object.
  let amount = base;
  const attackerStatuses = attacker === 'player' ? combat.statuses : attacker.statuses;
  if (!opts.raw) {
    amount += attackerStatuses.proof || 0;
    if ((attackerStatuses.soggy || 0) > 0) amount = Math.floor(amount * 0.75);
  }
  const targetHolder = target === 'player' ? combat : target;
  if (!opts.raw && (targetHolder.statuses.sticky || 0) > 0) amount = Math.floor(amount * 1.5);
  amount = Math.max(0, amount);

  let remaining = amount;
  if (!opts.ignoreBlock && targetHolder.block > 0) {
    const absorbed = Math.min(targetHolder.block, remaining);
    targetHolder.block -= absorbed;
    remaining -= absorbed;
    if (absorbed) events.push({
      kind: 'block', who: target === 'player' ? 'player' : target.uid,
      amount: absorbed, text: `🛡️ ${absorbed}`,
    });
  }
  if (remaining > 0) {
    if (target === 'player') run.hp -= remaining;
    else target.hp -= remaining;
    events.push({
      kind: 'damage', who: target === 'player' ? 'player' : target.uid,
      amount: remaining, text: `-${remaining}`,
    });
  } else if (amount > 0) {
    events.push({
      kind: 'blocked', who: target === 'player' ? 'player' : target.uid,
      amount: 0, text: 'Blocked!',
    });
  }

  // Spiky sprinkles bite back, straight past frosting.
  const spiky = targetHolder.statuses.spiky || 0;
  if (spiky && attacker !== target && amount > 0) {
    if (attacker === 'player') {
      run.hp -= spiky;
      events.push({ kind: 'damage', who: 'player', amount: spiky, text: `🌵 -${spiky}` });
    } else {
      attacker.hp -= spiky;
      events.push({ kind: 'damage', who: attacker.uid, amount: spiky, text: `🌵 -${spiky}` });
    }
  }

  if (target !== 'player' && target.boss && !target.enraged && target.hp > 0 && target.hp <= target.maxHp / 2) {
    target.enraged = true;
    addStatus(target, 'proof', 2);
    target.dmgBonus += 2;
    events.push({ kind: 'status', who: target.uid, text: '⚙️ OVERDRIVE!' });
    combat.log.push('M.A.R.Z.I.P.A.N. shifts into OVERDRIVE!');
  }
  return remaining;
}

function sweepDeadEnemies(run, combat, events) {
  for (const enemy of combat.enemies) {
    if (enemy.hp <= 0 && !enemy.dead) {
      enemy.dead = true;
      enemy.hp = 0;
      events.push({ kind: 'death', who: enemy.uid, text: `${enemy.icon} crumbled!` });
      combat.log.push(`${enemy.name} crumbles into crumbs.`);
    }
  }
}

// ---------------------------------------------------------------------
// Playing cards and potions
// ---------------------------------------------------------------------

export function playCard(run, combat, handIndex, targetUid = null) {
  const events = [];
  if (combat.over) return { ok: false, error: 'Combat is over', events };
  const entry = combat.hand[handIndex];
  if (!entry) return { ok: false, error: 'No such card', events };
  const card = cardView(entry);
  if (card.cost > combat.energy) return { ok: false, error: 'Not enough Heat', events };
  let target = null;
  if (card.target === 'enemy') {
    target = combat.enemies.find((e) => e.uid === targetUid && e.hp > 0)
      || combat.enemies.find((e) => e.hp > 0);
    if (!target) return { ok: false, error: 'No target', events };
  }
  combat.energy -= card.cost;
  combat.hand.splice(handIndex, 1);
  run.stats.cardsPlayed += 1;
  combat.log.push(`You play ${card.name}.`);

  if (card.energy) {
    combat.energy += card.energy;
    events.push({ kind: 'energy', who: 'player', amount: card.energy, text: `🔥 +${card.energy}` });
  }
  if (card.block) {
    combat.block += card.block;
    events.push({ kind: 'block', who: 'player', amount: card.block, text: `🧁 +${card.block}` });
  }
  if (card.heal) {
    const healed = Math.min(card.heal, run.maxHp - run.hp);
    run.hp += healed;
    events.push({ kind: 'heal', who: 'player', amount: healed, text: `+${healed} HP` });
  }
  if (card.self) {
    for (const [status, stacks] of Object.entries(card.self)) {
      addStatus(combat, status, stacks);
      events.push({ kind: 'status', who: 'player', text: `${status} +${stacks}` });
    }
  }
  if (card.doubleProof) {
    const proof = combat.statuses.proof || 0;
    if (proof) addStatus(combat, 'proof', proof);
    events.push({ kind: 'status', who: 'player', text: `🍞 Proof ×2` });
  }
  if (card.discardDraw) {
    const discards = Math.min(2, combat.hand.length);
    for (let i = 0; i < discards; i++) {
      const idx = nextInt(run.rng, 0, combat.hand.length - 1);
      combat.discardPile.push(combat.hand.splice(idx, 1)[0]);
    }
    drawCards(run, combat, card.discardDraw, events);
  }
  if (card.draw) drawCards(run, combat, card.draw, events);
  if (card.power) {
    combat.powers.push(card.power);
    events.push({ kind: 'status', who: 'player', text: `${card.icon} ${card.name}` });
  }

  const targets = card.target === 'all'
    ? combat.enemies.filter((e) => e.hp > 0)
    : target ? [target] : [];
  if (card.apply) {
    for (const t of targets) {
      for (const [status, stacks] of Object.entries(card.apply)) {
        addStatus(t, status, stacks);
        events.push({ kind: 'status', who: t.uid, text: `${status} +${stacks}` });
      }
    }
  }
  const isAttack = card.type === 'attack';
  if (isAttack && (card.dmg || card.blockDmg !== undefined)) {
    for (const t of targets) {
      if (t.hp <= 0) continue;
      let base = card.dmg || 0;
      if (card.blockDmg !== undefined) base = combat.block + card.blockDmg;
      if (card.dmgPerBurnt) {
        base += (t.statuses.burnt || 0) * card.dmgPerBurnt;
        delete t.statuses.burnt;
      }
      const hits = card.hits || 1;
      for (let h = 0; h < hits && t.hp > 0; h++) {
        let hitBase = base;
        if (!combat.firstAttackUsed && hasRelic(run, 'brass-whisk')) hitBase += 5;
        dealDamage(run, combat, 'player', t, hitBase, events);
        if (checkPlayerDeath(run, combat, events)) break;
      }
    }
    combat.firstAttackUsed = true;
  }

  if (card.type === 'power') {
    // Powers stay in play; they leave the deck for this combat.
  } else if (card.exhaust) {
    combat.exhaustPile.push(entry);
  } else {
    combat.discardPile.push(entry);
  }
  sweepDeadEnemies(run, combat, events);
  if (!combat.over) checkCombatWon(run, combat, events);
  return { ok: true, events };
}

export function usePotion(run, combat, potionIndex) {
  const events = [];
  const potionId = run.potions[potionIndex];
  if (!potionId) return { ok: false, error: 'No potion there', events };
  const potion = potionById(potionId);
  if (!combat && !potion.heal) return { ok: false, error: 'Save that for combat', events };
  run.potions.splice(potionIndex, 1);
  if (potion.heal) {
    const healed = Math.min(potion.heal, run.maxHp - run.hp);
    run.hp += healed;
    events.push({ kind: 'heal', who: 'player', amount: healed, text: `🧪 +${healed} HP` });
  }
  if (combat) {
    if (potion.energy) {
      combat.energy += potion.energy;
      events.push({ kind: 'energy', who: 'player', amount: potion.energy, text: `🔥 +${potion.energy}` });
    }
    if (potion.block) combat.block += potion.block;
    if (potion.draw) drawCards(run, combat, potion.draw, events);
    if (potion.self) for (const [s, n] of Object.entries(potion.self)) addStatus(combat, s, n);
    if (potion.cleanse) {
      delete combat.statuses.soggy;
      delete combat.statuses.sticky;
      delete combat.statuses.burnt;
    }
    if (potion.applyAll) {
      for (const enemy of combat.enemies.filter((e) => e.hp > 0)) {
        for (const [s, n] of Object.entries(potion.applyAll)) addStatus(enemy, s, n);
      }
    }
    if (potion.dmgAll) {
      for (const enemy of combat.enemies.filter((e) => e.hp > 0)) {
        dealDamage(run, combat, 'player', enemy, potion.dmgAll, events, { raw: true });
      }
    }
    sweepDeadEnemies(run, combat, events);
    if (!combat.over) checkCombatWon(run, combat, events);
  }
  return { ok: true, events };
}

// ---------------------------------------------------------------------
// Enemy phase
// ---------------------------------------------------------------------

export function endTurn(run, combat) {
  const events = [];
  if (combat.over) return events;
  // Hand goes to the discard; Soggy/Sticky on the baker fade.
  combat.discardPile.push(...combat.hand);
  combat.hand = [];
  addStatus(combat, 'soggy', -1);
  addStatus(combat, 'sticky', -1);

  for (const enemy of combat.enemies) {
    if (combat.over) break;
    if (enemy.hp <= 0) continue;
    enemy.block = 0;
    tickBurnt(run, combat, enemy, enemy.uid, events);
    if (enemy.hp <= 0) { sweepDeadEnemies(run, combat, events); continue; }
    const warm = enemy.statuses.warm || 0;
    if (warm) enemy.hp = Math.min(enemy.maxHp, enemy.hp + warm);
    const move = enemy.intent;
    combat.log.push(`${enemy.name} uses ${move.name}.`);
    if (move.block) {
      enemy.block += move.block;
      events.push({ kind: 'block', who: enemy.uid, amount: move.block, text: `🛡️ +${move.block}` });
    }
    if (move.self) {
      for (const [s, n] of Object.entries(move.self)) {
        addStatus(enemy, s, n);
        events.push({ kind: 'status', who: enemy.uid, text: `${s} +${n}` });
      }
    }
    if (move.summon && combat.enemies.filter((e) => e.hp > 0).length < 4) {
      const minion = spawnEnemy(run, move.summon, combat.row);
      combat.enemies.push(minion);
      events.push({ kind: 'summon', who: minion.uid, text: `${minion.icon} summoned!` });
      combat.log.push(`${enemy.name} summons a ${minion.name}!`);
    }
    if (move.apply) {
      for (const [s, n] of Object.entries(move.apply)) {
        addStatus(combat, s, n);
        events.push({ kind: 'status', who: 'player', text: `${s} +${n}` });
      }
    }
    if (move.dmg) {
      const hits = move.hits || 1;
      for (let h = 0; h < hits; h++) {
        dealDamage(run, combat, enemy, 'player', move.dmg + enemy.dmgBonus, events);
        if (enemy.hp <= 0) break; // spiky sprinkles finished it mid-swing
        if (checkPlayerDeath(run, combat, events)) break;
      }
    }
    sweepDeadEnemies(run, combat, events);
    addStatus(enemy, 'soggy', -1);
    addStatus(enemy, 'sticky', -1);
    if (checkPlayerDeath(run, combat, events)) break;
  }

  if (!combat.over && checkCombatWon(run, combat, events)) return events;
  if (combat.over) return events;
  const alive = combat.enemies.filter((e) => e.hp > 0).length;
  for (const enemy of combat.enemies) {
    if (enemy.hp > 0) chooseIntent(run, enemy, alive);
  }
  beginPlayerTurn(run, combat, events, false);
  return events;
}

// ---------------------------------------------------------------------
// Between rooms: shop, rest, treasure, events
// ---------------------------------------------------------------------

export function shopPrice(run, base) {
  return hasRelic(run, 'loyalty-card') ? Math.floor(base * 0.8) : base;
}

export function makeShop(run) {
  const cardIds = rollCardChoices(run, 5, false);
  const priceFor = (id) => {
    const rarity = cardById(id).rarity;
    const base = rarity === 'rare' ? nextInt(run.rng, 130, 160)
      : rarity === 'uncommon' ? nextInt(run.rng, 68, 92)
      : nextInt(run.rng, 42, 60);
    return shopPrice(run, base);
  };
  const unowned = RELICS.filter((r) => !run.relics.includes(r.id));
  return {
    cards: cardIds.map((id) => ({ id, price: priceFor(id), sold: false })),
    relic: unowned.length
      ? { id: pick(run.rng, unowned).id, price: shopPrice(run, nextInt(run.rng, 140, 170)), sold: false }
      : null,
    potion: { id: pick(run.rng, POTIONS).id, price: shopPrice(run, 50), sold: false },
    removePrice: shopPrice(run, 75 + run.removals * 25),
    removed: false,
  };
}

export function restHealAmount(run) {
  const base = Math.floor(run.maxHp * 0.35);
  return hasRelic(run, 'midnight-bell') ? Math.floor(base * 1.5) : base;
}

export function openTreasure(run) {
  const gold = nextInt(run.rng, 25, 45);
  run.gold += gold;
  const relic = gainRelic(run);
  return { gold, relic };
}

export function applyEventChoice(run, event, choiceIndex) {
  const choice = event.choices[choiceIndex];
  const fx = choice.effect || {};
  const notes = [];
  if (fx.gold) {
    run.gold = Math.max(0, run.gold + fx.gold);
    notes.push(fx.gold > 0 ? `+${fx.gold} gold` : `${fx.gold} gold`);
  }
  if (fx.heal) {
    const healed = Math.min(fx.heal, run.maxHp - run.hp);
    run.hp += healed;
    notes.push(`healed ${healed} HP`);
  }
  if (fx.hp) {
    run.hp = Math.max(1, run.hp + fx.hp);
    notes.push(`lost ${-fx.hp} HP`);
  }
  if (fx.relic) {
    const relic = gainRelic(run);
    notes.push(relic ? `gained ${relicById(relic).name}` : 'gained 40 gold instead');
  }
  if (fx.potion) {
    const potion = gainPotion(run);
    notes.push(potion ? `gained ${potionById(potion).name}` : 'potion shelf was full');
  }
  if (fx.rareCard) {
    const rare = pick(run.rng, rewardPool().filter((c) => c.rarity === 'rare'));
    addCardToDeck(run, rare.id);
    notes.push(`learned ${rare.name}`);
  }
  if (fx.upgradeRandom) {
    const candidates = run.deck.filter((e) => !e.up);
    if (candidates.length) {
      const entry = pick(run.rng, candidates);
      entry.up = true;
      notes.push(`upgraded ${cardById(entry.id).name}`);
    }
  }
  if (fx.removeStarter) {
    const starters = run.deck.filter((e) => cardById(e.id).rarity === 'starter');
    if (starters.length) {
      const entry = pick(run.rng, starters);
      run.deck = run.deck.filter((e) => e.uid !== entry.uid);
      notes.push(`removed ${cardById(entry.id).name}`);
    } else {
      run.gold += 20;
      notes.push('no starter cards left, +20 gold');
    }
  }
  return { notes, startElite: !!fx.eliteFight };
}
