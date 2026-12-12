// data-items.js — relics (passive gear), potions (one-shot drinks)
// and the mystery-room events. Hooks are checked by name in engine.js.

export const RELICS = [
  { id: 'brass-whisk', name: 'Brass Whisk', icon: '🥄', desc: 'Your first Attack each combat deals +5 damage.' },
  { id: 'copper-kettle', name: 'Copper Kettle', icon: '🫖', desc: 'Start each combat with 8 Frosting.' },
  { id: 'pocket-oven', name: 'Pocket Oven', icon: '🔥', desc: 'Gain 1 extra Heat on the first turn of each combat.' },
  { id: 'sugar-charm', name: 'Sugar-Cube Charm', icon: '🍬', desc: 'Heal 4 HP after each combat.' },
  { id: 'golden-spatula', name: 'Golden Spatula', icon: '✨', desc: 'Gain 25% more gold from battles.' },
  { id: 'recipe-book', name: 'Grandma\'s Recipe Book', icon: '📖', desc: 'Draw 1 extra card on the first turn of each combat.' },
  { id: 'oven-glove', name: 'Oven Glove', icon: '🧤', desc: 'Keep half your Frosting between turns.' },
  { id: 'chili-flakes', name: 'Chili Flakes', icon: '🌶️', desc: 'Burnt ticks for 2 extra damage.' },
  { id: 'loyalty-card', name: 'Loyalty Card', icon: '🎟️', desc: 'Shop prices are 20% lower.' },
  { id: 'extra-shelf', name: 'Extra Shelf', icon: '🗄️', desc: 'Gain 1 potion slot and a random potion.' },
  { id: 'yeast-mother', name: 'Yeast Mother', icon: '🫙', desc: 'Start each combat with 1 Proof.' },
  { id: 'crumb-magnet', name: 'Crumb Magnet', icon: '🧲', desc: 'Card rewards offer 4 choices instead of 3.' },
  { id: 'spiky-sprinkles', name: 'Spiky Sprinkles', icon: '🌵', desc: 'Start each combat with 3 Spiky.' },
  { id: 'midnight-bell', name: 'Midnight Bell', icon: '🔔', desc: 'Resting heals 50% more. Elites drop extra gold.' },
  { id: 'clockwork-heart', name: 'Clockwork Heart', icon: '⚙️', desc: 'Gain 1 extra Heat every turn. (Boss-tier gear!)' },
];

export const POTIONS = [
  { id: 'healing-tonic', name: 'Healing Tonic', icon: '🧪', desc: 'Heal 15 HP.', heal: 15 },
  { id: 'heat-flask', name: 'Heat Flask', icon: '🔥', desc: 'Gain 2 Heat.', energy: 2 },
  { id: 'frosting-jar', name: 'Frosting Jar', icon: '🧁', desc: 'Gain 12 Frosting.', block: 12 },
  { id: 'chili-oil', name: 'Chili Oil', icon: '🌶️', desc: 'Apply 6 Burnt to ALL enemies.', applyAll: { burnt: 6 } },
  { id: 'proof-potion', name: 'Proof Potion', icon: '🍺', desc: 'Gain 2 Proof.', self: { proof: 2 } },
  { id: 'swift-tea', name: 'Swift Tea', icon: '🍵', desc: 'Draw 3 cards.', draw: 3 },
  { id: 'caramel-bomb', name: 'Caramel Bomb', icon: '💣', desc: 'Deal 14 damage to ALL enemies.', dmgAll: 14 },
  { id: 'cleanse-soda', name: 'Cleanse Soda', icon: '🥤', desc: 'Remove Soggy, Sticky and Burnt. Gain 6 Frosting.', cleanse: true, block: 6 },
];

export const EVENTS = [
  { id: 'spice-merchant', name: 'The Wandering Spice Merchant', icon: '🧂',
    text: 'A hooded figure unrolls a carpet of glowing jars. "One relic, baker, for a fair price. No refunds, no questions."',
    choices: [
      { label: 'Buy a mystery relic (60 gold)', effect: { gold: -60, relic: true }, needsGold: 60 },
      { label: 'Buy a potion (25 gold)', effect: { gold: -25, potion: true }, needsGold: 25 },
      { label: 'Walk away', effect: {} },
    ] },
  { id: 'proofing-room', name: 'Abandoned Proofing Room', icon: '🧺',
    text: 'Warm air, soft cloth, the smell of rising dough. Your shoulders drop for the first time all night.',
    choices: [
      { label: 'Rest in the warmth (heal 18 HP)', effect: { heal: 18 } },
      { label: 'Study the old charts (upgrade a random card)', effect: { upgradeRandom: true } },
    ] },
  { id: 'cursed-recipe', name: 'The Cursed Recipe', icon: '📜',
    text: 'The page whispers a technique no living baker should know. It will cost you. It will be worth it.',
    choices: [
      { label: 'Learn it (lose 8 HP, gain a rare card)', effect: { hp: -8, rareCard: true } },
      { label: 'Burn the page (gain 30 gold from the ashes)', effect: { gold: 30 } },
    ] },
  { id: 'sugar-fountain', name: 'Sugar Fountain', icon: '⛲',
    text: 'A fountain of warm caramel burbles in a marble basin. A sign reads: DRINK RESPONSIBLY.',
    choices: [
      { label: 'Drink deeply (heal 12 HP, gain 1 potion)', effect: { heal: 12, potion: true } },
      { label: 'Bottle it for sale (gain 45 gold)', effect: { gold: 45 } },
    ] },
  { id: 'clockwork-mouse', name: 'The Clockwork Mouse', icon: '🐭',
    text: 'A brass mouse bows. "I eat bad recipes, madam. One card, gone forever, free of charge."',
    choices: [
      { label: 'Feed it your worst card (remove a random starter card)', effect: { removeStarter: true } },
      { label: 'Ask for shiny things instead (gain 35 gold)', effect: { gold: 35 } },
    ] },
  { id: 'dueling-oven', name: 'The Dueling Oven', icon: '🔥',
    text: 'An oven with a dueling scar challenges you to a bake-off. Winners take its treasure. Losers get toasted.',
    choices: [
      { label: 'Accept the bake-off (fight an elite, gain a relic)', effect: { eliteFight: true } },
      { label: 'Sneak past (heal 6 HP)', effect: { heal: 6 } },
    ] },
];

const RELIC_BY_ID = new Map(RELICS.map((r) => [r.id, r]));
const POTION_BY_ID = new Map(POTIONS.map((p) => [p.id, p]));

export function relicById(id) { return RELIC_BY_ID.get(id); }
export function potionById(id) { return POTION_BY_ID.get(id); }
