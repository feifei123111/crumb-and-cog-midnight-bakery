// data-enemies.js — the rogue pastries that haunt the midnight bakery.
// Each enemy has a move list; engine.js picks intents from it so the
// player can always see what is coming and plan around it.
// Move fields: dmg/hits, block, self (statuses on the enemy),
// apply (statuses on the baker), summon (enemy id), weight.

export const ENEMIES = {
  'runaway-muffin': { name: 'Runaway Muffin', icon: '🧁', hp: [23, 29], tier: 1, moves: [
    { name: 'Nibble', kind: 'attack', dmg: 5, weight: 3 },
    { name: 'Crumb Toss', kind: 'attack', dmg: 3, hits: 2, weight: 2 },
    { name: 'Puff Up', kind: 'buff', block: 6, self: { proof: 1 }, weight: 1 },
  ] },
  'sour-tart': { name: 'Sour Lemon Tart', icon: '🍋', hp: [20, 26], tier: 1, moves: [
    { name: 'Acid Squirt', kind: 'attack', dmg: 4, apply: { soggy: 1 }, weight: 3 },
    { name: 'Tart Bite', kind: 'attack', dmg: 7, weight: 2 },
    { name: 'Zest Spray', kind: 'debuff', dmg: 3, apply: { sticky: 1 }, weight: 2 },
  ] },
  'espresso-gremlin': { name: 'Espresso Gremlin', icon: '☕', hp: [19, 25], tier: 1, moves: [
    { name: 'Jitter Jab', kind: 'attack', dmg: 2, hits: 3, weight: 3 },
    { name: 'Double Shot', kind: 'buff', self: { proof: 2 }, weight: 1 },
    { name: 'Bitter Splash', kind: 'attack', dmg: 4, apply: { soggy: 1 }, weight: 2 },
  ] },
  'teapot-imp': { name: 'Teapot Imp', icon: '🫖', hp: [22, 29], tier: 1, moves: [
    { name: 'Scalding Pour', kind: 'attack', dmg: 6, apply: { burnt: 2 }, weight: 3 },
    { name: 'Steam Veil', kind: 'buff', block: 7, weight: 2 },
    { name: 'Shrill Whistle', kind: 'debuff', apply: { soggy: 2 }, weight: 1 },
  ] },
  'croissant-serpent': { name: 'Croissant Serpent', icon: '🥐', hp: [29, 36], tier: 2, moves: [
    { name: 'Flaky Coil', kind: 'attack', dmg: 4, hits: 2, weight: 3 },
    { name: 'Butter Sheen', kind: 'buff', block: 8, weight: 2 },
    { name: 'Constrict', kind: 'attack', dmg: 4, apply: { sticky: 2 }, weight: 2 },
  ] },
  'jelly-cube': { name: 'Jelly Cube', icon: '🍮', hp: [31, 39], tier: 2, moves: [
    { name: 'Wobble Slam', kind: 'attack', dmg: 8, weight: 3 },
    { name: 'Set Firm', kind: 'buff', block: 6, self: { proof: 1 }, weight: 2 },
    { name: 'Jelly Splat', kind: 'attack', dmg: 5, apply: { sticky: 1 }, weight: 2 },
  ] },
  'gingerbread-brute': { name: 'Gingerbread Brute', icon: '🍪', hp: [36, 44], tier: 2, moves: [
    { name: 'Cookie Slam', kind: 'attack', dmg: 10, weight: 3 },
    { name: 'Gumdrop Guard', kind: 'buff', block: 10, weight: 2 },
    { name: 'Sugar Rage', kind: 'buff', self: { proof: 2 }, weight: 1 },
  ] },
  'pretzel-knight': { name: 'Pretzel Knight', icon: '🥨', hp: [39, 47], tier: 3, moves: [
    { name: 'Salt Lance', kind: 'attack', dmg: 11, weight: 3 },
    { name: 'Salt Shield', kind: 'buff', block: 12, self: { spiky: 2 }, weight: 2 },
    { name: 'Duel Challenge', kind: 'attack', dmg: 6, apply: { sticky: 1 }, weight: 2 },
  ] },
  'donut-golem': { name: 'Donut Golem', icon: '🍩', hp: [45, 54], tier: 3, moves: [
    { name: 'Glaze Slam', kind: 'attack', dmg: 12, weight: 3 },
    { name: 'Sprinkle Storm', kind: 'attack', dmg: 3, hits: 3, weight: 2 },
    { name: 'Harden Icing', kind: 'buff', block: 14, weight: 2 },
  ] },
  'macaron-duelist': { name: 'Macaron Duelist', icon: '🍥', hp: [33, 40], tier: 3, moves: [
    { name: 'Rapier Piping', kind: 'attack', dmg: 5, hits: 2, weight: 3 },
    { name: 'En Garde', kind: 'buff', block: 9, self: { proof: 1 }, weight: 2 },
    { name: 'Almond Feint', kind: 'attack', dmg: 8, apply: { soggy: 1 }, weight: 2 },
  ] },

  // ---- Elites -------------------------------------------------------
  'tiered-terror': { name: 'The Tiered Terror', icon: '🎂', hp: [74, 84], tier: 4, elite: true, moves: [
    { name: 'Ceremonial Slice', kind: 'attack', dmg: 12, weight: 3 },
    { name: 'Candle Flare', kind: 'attack', dmg: 5, apply: { burnt: 3 }, weight: 2 },
    { name: 'Royal Icing', kind: 'buff', block: 14, self: { proof: 1 }, weight: 2 },
  ] },
  'pie-wraith': { name: 'Pie Wraith', icon: '🥧', hp: [64, 74], tier: 4, elite: true, moves: [
    { name: 'Haunting Bite', kind: 'attack', dmg: 7, hits: 2, weight: 3 },
    { name: 'Phase Crust', kind: 'buff', block: 12, weight: 2 },
    { name: 'Chilling Filling', kind: 'debuff', apply: { soggy: 2, sticky: 1 }, weight: 2 },
  ] },
  'choux-hydra': { name: 'Choux Hydra', icon: '🐉', hp: [80, 92], tier: 4, elite: true, moves: [
    { name: 'Many Mouths', kind: 'attack', dmg: 4, hits: 3, weight: 3 },
    { name: 'Cream Flood', kind: 'attack', dmg: 14, weight: 2 },
    { name: 'Regrow Heads', kind: 'buff', block: 12, self: { proof: 1, warm: 3 }, weight: 2 },
  ] },

  // ---- Boss ---------------------------------------------------------
  'marzipan': { name: 'M.A.R.Z.I.P.A.N.', icon: '🤖', hp: [155, 155], tier: 5, boss: true,
    subtitle: 'the Clockwork Pâtissier', moves: [
    { name: 'Whisk Barrage', kind: 'attack', dmg: 5, hits: 2, weight: 3 },
    { name: 'Oven Blast', kind: 'attack', dmg: 15, weight: 2 },
    { name: 'Summon Muffins', kind: 'summon', summon: 'runaway-muffin', weight: 1 },
    { name: 'Royal Icing Protocol', kind: 'buff', block: 18, self: { proof: 2 }, weight: 1 },
    { name: 'Caramel Snare', kind: 'attack', dmg: 7, apply: { sticky: 2, soggy: 1 }, weight: 2 },
  ] },
};

export function enemyById(id) {
  return ENEMIES[id];
}

// Encounter tables by map row: the deeper into the bakery, the meaner
// the pastries. Returns a list of enemy ids for one battle node.
export function encounterFor(rng, row, kind, pickFn, chanceFn) {
  const t1 = ['runaway-muffin', 'sour-tart', 'espresso-gremlin', 'teapot-imp'];
  const t2 = ['croissant-serpent', 'jelly-cube', 'gingerbread-brute'];
  const t3 = ['pretzel-knight', 'donut-golem', 'macaron-duelist'];
  if (kind === 'boss') return ['marzipan'];
  if (kind === 'elite') {
    const elite = pickFn(rng, ['tiered-terror', 'pie-wraith', 'choux-hydra']);
    return row >= 10 && chanceFn(rng, 0.4) ? [elite, pickFn(rng, t1)] : [elite];
  }
  if (row <= 1) return [pickFn(rng, t1)];
  if (row <= 3) return chanceFn(rng, 0.3) ? [pickFn(rng, t1), pickFn(rng, t1)] : [pickFn(rng, [...t1, ...t2])];
  if (row <= 6) {
    const roll = chanceFn(rng, 0.35);
    if (roll) return [pickFn(rng, t2)];
    return chanceFn(rng, 0.65) ? [pickFn(rng, t2), pickFn(rng, t1)] : [pickFn(rng, t2), pickFn(rng, t2)];
  }
  if (row <= 9) return chanceFn(rng, 0.55) ? [pickFn(rng, t3), pickFn(rng, t1)] : [pickFn(rng, t2), pickFn(rng, t2)];
  if (row <= 11) return chanceFn(rng, 0.22)
    ? [pickFn(rng, t3), pickFn(rng, t2), pickFn(rng, t1)]
    : [pickFn(rng, t3), pickFn(rng, t2)];
  return [pickFn(rng, t3), pickFn(rng, t2)];
}
