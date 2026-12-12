// data-cards.js — every recipe card the baker can learn.
// Effect fields are read by engine.js: dmg/hits, block, draw, energy,
// heal, gold, apply (statuses on the target), self (statuses on the
// baker), plus a few special keys for the fancy rares. `up` overrides
// fields when the card is upgraded at a rest site.

export const STATUS_INFO = {
  proof:  { icon: '🍞', name: 'Proof',  good: true,  blurb: 'Attacks deal +1 damage per Proof.' },
  sticky: { icon: '🍯', name: 'Sticky', good: false, blurb: 'Takes 50% more damage from attacks.' },
  soggy:  { icon: '💧', name: 'Soggy',  good: false, blurb: 'Attacks deal 25% less damage.' },
  burnt:  { icon: '🔥', name: 'Burnt',  good: false, blurb: 'Takes damage equal to Burnt each turn, then Burnt drops by 1.' },
  glazed: { icon: '✨', name: 'Glazed', good: true,  blurb: 'Keep this much Frosting (Block) between turns.' },
  spiky:  { icon: '🌵', name: 'Spiky',  good: true,  blurb: 'Attackers take damage back per hit.' },
  sugar:  { icon: '🍬', name: 'Sugar',  good: true,  blurb: 'Gain extra Heat (energy) next turn.' },
  warm:   { icon: '♨️', name: 'Warm',   good: true,  blurb: 'Heal at the start of each turn.' },
};

export const CARDS = [
  // ---- Starter deck -------------------------------------------------
  { id: 'rolling-pin', name: 'Rolling Pin', cost: 1, type: 'attack', rarity: 'starter', icon: '🪵', target: 'enemy',
    dmg: 7, desc: 'Deal 7 damage.', up: { dmg: 10, desc: 'Deal 10 damage.' } },
  { id: 'apron-guard', name: 'Apron Guard', cost: 1, type: 'skill', rarity: 'starter', icon: '🧣', target: 'none',
    block: 6, desc: 'Gain 6 Frosting.', up: { block: 9, desc: 'Gain 9 Frosting.' } },
  { id: 'taste-test', name: 'Taste Test', cost: 0, type: 'skill', rarity: 'starter', icon: '🥄', target: 'none',
    draw: 1, desc: 'Draw 1 card.', up: { draw: 2, desc: 'Draw 2 cards.' } },

  // ---- Commons ------------------------------------------------------
  { id: 'whisk-flurry', name: 'Whisk Flurry', cost: 1, type: 'attack', rarity: 'common', icon: '🥄', target: 'enemy',
    dmg: 3, hits: 2, desc: 'Deal 3 damage twice. Loves Proof.', up: { dmg: 4, desc: 'Deal 4 damage twice. Loves Proof.' } },
  { id: 'tray-slam', name: 'Tray Slam', cost: 2, type: 'attack', rarity: 'common', icon: '🍽️', target: 'enemy',
    dmg: 12, apply: { soggy: 1 }, desc: 'Deal 12 damage. Apply 1 Soggy.',
    up: { dmg: 16, apply: { soggy: 2 }, desc: 'Deal 16 damage. Apply 2 Soggy.' } },
  { id: 'caramel-lash', name: 'Caramel Lash', cost: 1, type: 'attack', rarity: 'common', icon: '🍮', target: 'enemy',
    dmg: 7, apply: { sticky: 1 }, desc: 'Deal 7 damage. Apply 1 Sticky.',
    up: { dmg: 10, apply: { sticky: 2 }, desc: 'Deal 10 damage. Apply 2 Sticky.' } },
  { id: 'burnt-toast', name: 'Burnt Toast', cost: 1, type: 'attack', rarity: 'common', icon: '🍞', target: 'enemy',
    dmg: 5, apply: { burnt: 3 }, desc: 'Deal 5 damage. Apply 3 Burnt.',
    up: { dmg: 7, apply: { burnt: 4 }, desc: 'Deal 7 damage. Apply 4 Burnt.' } },
  { id: 'flour-bomb', name: 'Flour Bomb', cost: 1, type: 'attack', rarity: 'common', icon: '💨', target: 'all',
    dmg: 4, apply: { soggy: 1 }, desc: 'Deal 4 damage to ALL enemies. Apply 1 Soggy.',
    up: { dmg: 6, desc: 'Deal 6 damage to ALL enemies. Apply 1 Soggy.' } },
  { id: 'skewer', name: 'Skewer', cost: 0, type: 'attack', rarity: 'common', icon: '🍢', target: 'enemy',
    dmg: 4, desc: 'Deal 4 damage.', up: { dmg: 6, desc: 'Deal 6 damage.' } },
  { id: 'candy-shard', name: 'Candy Shard', cost: 1, type: 'attack', rarity: 'common', icon: '🍭', target: 'enemy',
    dmg: 8, desc: 'Deal 8 damage.', up: { dmg: 11, desc: 'Deal 11 damage.' } },
  { id: 'oven-mitts', name: 'Oven Mitts', cost: 1, type: 'skill', rarity: 'common', icon: '🧤', target: 'none',
    block: 9, desc: 'Gain 9 Frosting.', up: { block: 12, desc: 'Gain 12 Frosting.' } },
  { id: 'second-helping', name: 'Second Helping', cost: 1, type: 'skill', rarity: 'common', icon: '🍰', target: 'none',
    draw: 2, desc: 'Draw 2 cards.', up: { cost: 0, desc: 'Draw 2 cards.' } },
  { id: 'sticky-glaze', name: 'Sticky Glaze', cost: 1, type: 'skill', rarity: 'common', icon: '🍯', target: 'enemy',
    apply: { sticky: 2 }, draw: 1, desc: 'Apply 2 Sticky. Draw 1 card.',
    up: { apply: { sticky: 3 }, desc: 'Apply 3 Sticky. Draw 1 card.' } },
  { id: 'cooling-rack', name: 'Cooling Rack', cost: 1, type: 'skill', rarity: 'common', icon: '🧊', target: 'none',
    block: 7, draw: 1, desc: 'Gain 7 Frosting. Draw 1 card.',
    up: { block: 10, desc: 'Gain 10 Frosting. Draw 1 card.' } },
  { id: 'mise-en-place', name: 'Mise en Place', cost: 0, type: 'skill', rarity: 'common', icon: '🔪', target: 'none',
    energy: 1, exhaust: true, desc: 'Gain 1 Heat. Exhaust.',
    up: { draw: 1, desc: 'Gain 1 Heat. Draw 1 card. Exhaust.' } },
  { id: 'proofing-cloth', name: 'Proofing Cloth', cost: 1, type: 'skill', rarity: 'common', icon: '🧺', target: 'none',
    self: { proof: 1 }, exhaust: true, desc: 'Gain 1 Proof. Exhaust.',
    up: { cost: 0, desc: 'Gain 1 Proof. Exhaust.' } },
  { id: 'warm-towel', name: 'Warm Towel', cost: 1, type: 'skill', rarity: 'common', icon: '🧖', target: 'none',
    block: 5, self: { warm: 2 }, desc: 'Gain 5 Frosting and 2 Warm.',
    up: { block: 7, self: { warm: 3 }, desc: 'Gain 7 Frosting and 3 Warm.' } },

  // ---- Uncommons ----------------------------------------------------
  { id: 'flambe', name: 'Flambé', cost: 2, type: 'attack', rarity: 'uncommon', icon: '🔥', target: 'enemy',
    dmg: 12, apply: { burnt: 4 }, desc: 'Deal 12 damage. Apply 4 Burnt.',
    up: { dmg: 16, apply: { burnt: 6 }, desc: 'Deal 16 damage. Apply 6 Burnt.' } },
  { id: 'butter-barrage', name: 'Butter Barrage', cost: 2, type: 'attack', rarity: 'uncommon', icon: '🧈', target: 'enemy',
    dmg: 4, hits: 3, desc: 'Deal 4 damage 3 times.', up: { dmg: 5, desc: 'Deal 5 damage 3 times.' } },
  { id: 'frosting-wall', name: 'Frosting Wall', cost: 2, type: 'skill', rarity: 'uncommon', icon: '🧁', target: 'none',
    block: 14, self: { glazed: 6 }, desc: 'Gain 14 Frosting and 6 Glazed.',
    up: { block: 18, self: { glazed: 9 }, desc: 'Gain 18 Frosting and 9 Glazed.' } },
  { id: 'caramel-cage', name: 'Caramel Cage', cost: 2, type: 'skill', rarity: 'uncommon', icon: '🕸️', target: 'all',
    block: 10, apply: { sticky: 2 }, desc: 'Gain 10 Frosting. Apply 2 Sticky to ALL enemies.',
    up: { block: 13, apply: { sticky: 3 }, desc: 'Gain 13 Frosting. Apply 3 Sticky to ALL enemies.' } },
  { id: 'recipe-swap', name: 'Recipe Swap', cost: 1, type: 'skill', rarity: 'uncommon', icon: '📖', target: 'none',
    discardDraw: 3, desc: 'Discard 2 random cards. Draw 3 cards.',
    up: { discardDraw: 4, desc: 'Discard 2 random cards. Draw 4 cards.' } },
  { id: 'golden-crust', name: 'Golden Crust', cost: 1, type: 'skill', rarity: 'uncommon', icon: '🥖', target: 'none',
    block: 5, self: { spiky: 3 }, desc: 'Gain 5 Frosting and 3 Spiky.',
    up: { block: 7, self: { spiky: 5 }, desc: 'Gain 7 Frosting and 5 Spiky.' } },
  { id: 'hot-coals', name: 'Hot Coals', cost: 1, type: 'skill', rarity: 'uncommon', icon: '🌶️', target: 'enemy',
    apply: { burnt: 5 }, exhaust: true, desc: 'Apply 5 Burnt. Exhaust.',
    up: { apply: { burnt: 8 }, desc: 'Apply 8 Burnt. Exhaust.' } },
  { id: 'frosting-cannon', name: 'Frosting Cannon', cost: 2, type: 'attack', rarity: 'uncommon', icon: '🎂', target: 'enemy',
    blockDmg: 0, desc: 'Deal damage equal to your Frosting.',
    up: { blockDmg: 6, desc: 'Deal damage equal to your Frosting + 6.' } },
  { id: 'yeast-bloom', name: 'Yeast Bloom', cost: 2, type: 'power', rarity: 'uncommon', icon: '🌱', target: 'none',
    power: 'yeast-bloom', desc: 'Power: at the start of your turn, gain 1 Proof.',
    up: { cost: 1, desc: 'Power: at the start of your turn, gain 1 Proof.' } },
  { id: 'sourdough-mother', name: 'Sourdough Mother', cost: 1, type: 'power', rarity: 'uncommon', icon: '🫙', target: 'none',
    power: 'sourdough-mother', desc: 'Power: at the start of your turn, gain 4 Frosting.',
    up: { power: 'sourdough-mother-plus', desc: 'Power: at the start of your turn, gain 7 Frosting.' } },
  { id: 'sugar-rush', name: 'Sugar Rush', cost: 1, type: 'skill', rarity: 'uncommon', icon: '🍬', target: 'none',
    self: { sugar: 1 }, draw: 2, desc: 'Draw 2 cards. Gain 1 Sugar (extra Heat next turn).',
    up: { self: { sugar: 2 }, desc: 'Draw 2 cards. Gain 2 Sugar (extra Heat next turn).' } },
  { id: 'double-proof', name: 'Double Proof', cost: 2, type: 'skill', rarity: 'uncommon', icon: '🎈', target: 'none',
    doubleProof: true, exhaust: true, desc: 'Double your Proof. Exhaust.',
    up: { cost: 1, desc: 'Double your Proof. Exhaust.' } },

  // ---- Rares --------------------------------------------------------
  { id: 'wedding-cake-drop', name: 'Wedding Cake Drop', cost: 3, type: 'attack', rarity: 'rare', icon: '💒', target: 'enemy',
    dmg: 28, desc: 'Deal 28 damage. Three tiers of it.',
    up: { dmg: 36, desc: 'Deal 36 damage. Three tiers of it.' } },
  { id: 'inferno-oven', name: 'Inferno Oven', cost: 3, type: 'attack', rarity: 'rare', icon: '🌋', target: 'all',
    dmg: 14, apply: { burnt: 6 }, exhaust: true,
    desc: 'Deal 14 damage to ALL enemies. Apply 6 Burnt. Exhaust.',
    up: { dmg: 18, apply: { burnt: 8 }, desc: 'Deal 18 damage to ALL enemies. Apply 8 Burnt. Exhaust.' } },
  { id: 'bakers-dozen', name: "Baker's Dozen", cost: 2, type: 'attack', rarity: 'rare', icon: '🥯', target: 'enemy',
    dmg: 2, hits: 6, desc: 'Deal 2 damage 6 times. (One extra, on the house.)',
    up: { dmg: 3, desc: 'Deal 3 damage 6 times. (One extra, on the house.)' } },
  { id: 'master-recipe', name: 'Master Recipe', cost: 2, type: 'skill', rarity: 'rare', icon: '📜', target: 'none',
    draw: 3, energy: 1, exhaust: true, desc: 'Draw 3 cards. Gain 1 Heat. Exhaust.',
    up: { cost: 1, desc: 'Draw 3 cards. Gain 1 Heat. Exhaust.' } },
  { id: 'sugar-glass-armor', name: 'Sugar-Glass Armor', cost: 2, type: 'skill', rarity: 'rare', icon: '🛡️', target: 'none',
    block: 20, self: { spiky: 4 }, desc: 'Gain 20 Frosting and 4 Spiky.',
    up: { block: 26, self: { spiky: 6 }, desc: 'Gain 26 Frosting and 6 Spiky.' } },
  { id: 'flaming-finale', name: 'Flaming Finale', cost: 2, type: 'attack', rarity: 'rare', icon: '🎆', target: 'enemy',
    dmg: 6, dmgPerBurnt: 3, desc: 'Deal 6 damage, plus 3 per Burnt on the target. Remove its Burnt.',
    up: { dmg: 8, dmgPerBurnt: 4, desc: 'Deal 8 damage, plus 4 per Burnt on the target. Remove its Burnt.' } },
  { id: 'eternal-yeast', name: 'Eternal Yeast', cost: 3, type: 'power', rarity: 'rare', icon: '♾️', target: 'none',
    power: 'eternal-yeast', desc: 'Power: at the start of your turn, gain 1 Proof and 6 Frosting.',
    up: { cost: 2, desc: 'Power: at the start of your turn, gain 1 Proof and 6 Frosting.' } },
  { id: 'midnight-feast', name: 'Midnight Feast', cost: 2, type: 'skill', rarity: 'rare', icon: '🌙', target: 'none',
    heal: 10, draw: 2, exhaust: true, desc: 'Heal 10 HP. Draw 2 cards. Exhaust.',
    up: { heal: 14, desc: 'Heal 14 HP. Draw 2 cards. Exhaust.' } },
];

const BY_ID = new Map(CARDS.map((c) => [c.id, c]));

export function cardById(id) {
  return BY_ID.get(id);
}

// A deck entry is { uid, id, up }. cardView merges the upgrade overrides
// so the rest of the game only ever sees final numbers.
export function cardView(entry) {
  const base = BY_ID.get(entry.id);
  if (!entry.up) return { ...base, uid: entry.uid, upgraded: false };
  return { ...base, ...base.up, uid: entry.uid, upgraded: true, name: base.name + '+' };
}

export function starterDeck() {
  const deck = [];
  let uid = 1;
  const add = (id, n) => { for (let i = 0; i < n; i++) deck.push({ uid: uid++, id, up: false }); };
  add('rolling-pin', 5);
  add('apron-guard', 4);
  add('taste-test', 1);
  return deck;
}

export function rewardPool() {
  return CARDS.filter((c) => c.rarity !== 'starter');
}
