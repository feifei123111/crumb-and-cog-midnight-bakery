// main.js — boots the bakery, owns the app state, answers clicks and
// keys, plays the little kitchen sounds and spawns damage floaters.
// Also builds the staged ?scene=… states used for screenshots.

import {
  newRun, startCombat, playCard, endTurn, usePotion, addCardToDeck,
  makeShop, openTreasure, applyEventChoice, gainRelic, gainPotion, restHealAmount,
} from './engine.js';
import { cardView } from './data-cards.js';
import { enemyById } from './data-enemies.js';
import { EVENTS, relicById } from './data-items.js';
import { nodeById } from './mapgen.js';
import { pick } from './rng.js';
import { renderApp } from './render.js';
import { playSound, setMuted, isMuted } from './audio.js';

const SAVE_KEY = 'crumb-and-cog-save-v1';
const root = document.getElementById('app');
const floaterLayer = document.getElementById('floaters');

const app = {
  screen: 'title',
  run: null,
  combat: null,
  shop: null,
  shopRemoving: false,
  restUpgrading: false,
  event: null,
  treasure: null,
  selectedCard: null,
  modal: null,
  muted: false,
  hasSave: !!localStorage.getItem(SAVE_KEY),
  staged: false,
  busy: false,
};

function render(events = []) {
  root.innerHTML = renderApp(app);
  spawnFloaters(events);
}

function toast(message) {
  document.querySelector('.toast')?.remove();
  const el = document.createElement('div');
  el.className = 'toast';
  el.textContent = message;
  document.body.appendChild(el);
  setTimeout(() => el.remove(), 2600);
}

function spawnFloaters(events) {
  const perFighter = {};
  for (const event of events) {
    if (!event.text || event.who === undefined) continue;
    const target = root.querySelector(`[data-fighter="${event.who}"]`);
    if (!target) continue;
    const rect = target.getBoundingClientRect();
    const slot = perFighter[event.who] = (perFighter[event.who] || 0) + 1;
    const el = document.createElement('div');
    el.className = 'floater' + (event.kind === 'damage' ? ' hurt'
      : event.kind === 'blocked' || event.kind === 'block' ? ' blocked' : ' good');
    el.textContent = event.text;
    el.style.left = `${rect.left + rect.width / 2 + (slot % 3 - 1) * 34}px`;
    el.style.top = `${rect.top + rect.height * 0.32 - slot * 6}px`;
    floaterLayer.appendChild(el);
    setTimeout(() => el.remove(), 1250);
    if (event.kind === 'damage') {
      target.classList.remove('shake');
      void target.offsetWidth;
      target.classList.add('shake');
    }
  }
  if (events.some((e) => e.kind === 'damage' && e.who === 'player')) playSound('hurt');
  else if (events.some((e) => e.kind === 'damage')) playSound('hit');
  if (events.some((e) => e.kind === 'death')) playSound('death');
  if (events.some((e) => e.kind === 'heal')) playSound('heal');
}

function saveRun() {
  if (app.staged || !app.run || app.run.over) return;
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify({ run: app.run }));
    app.hasSave = true;
  } catch { /* private mode: the run simply will not persist */ }
}

function clearSave() {
  localStorage.removeItem(SAVE_KEY);
  app.hasSave = false;
}

function goToMap() {
  app.screen = 'map';
  app.combat = null;
  app.selectedCard = null;
  app.shopRemoving = false;
  app.restUpgrading = false;
  saveRun();
  render();
}

function enterNode(node) {
  const run = app.run;
  node.visited = true;
  run.currentNodeId = node.id;
  app.selectedCard = null;
  if (node.type === 'battle' || node.type === 'elite' || node.type === 'boss') {
    const { combat, events } = startCombat(run, node.type, node.row);
    app.combat = combat;
    app.screen = 'combat';
    render(events);
    if (node.type === 'boss') toast('🤖 M.A.R.Z.I.P.A.N. has been expecting you.');
    else if (node.type === 'elite') toast('👑 An elite pastry blocks the way!');
  } else if (node.type === 'shop') {
    app.shop = makeShop(run);
    app.shopRemoving = false;
    app.screen = 'shop';
    render();
  } else if (node.type === 'rest') {
    app.restUpgrading = false;
    app.screen = 'rest';
    render();
  } else if (node.type === 'mystery') {
    app.event = pick(run.rng, EVENTS);
    app.screen = 'event';
    render();
  } else if (node.type === 'treasure') {
    app.treasure = openTreasure(run);
    app.screen = 'treasure';
    playSound('coin');
    render();
  }
}

function afterCombatCheck(events) {
  const combat = app.combat;
  if (!combat || !combat.over) { render(events); return; }
  app.busy = true;
  render(events);
  setTimeout(() => {
    app.busy = false;
    if (combat.over === 'lost') {
      app.screen = 'defeat';
      clearSave();
      playSound('lose');
      render();
    } else if (combat.kind === 'boss') {
      app.screen = 'victory';
      clearSave();
      playSound('win');
      render();
    } else {
      app.screen = 'reward';
      playSound('win');
      render();
    }
  }, 800);
}

function tryPlayCard(handIndex, targetUid = null) {
  const combat = app.combat;
  const entry = combat.hand[handIndex];
  if (!entry) return;
  const view = cardView(entry);
  if (view.cost > combat.energy) {
    toast(`🔥 Not enough Heat — ${view.name} costs ${view.cost}.`);
    return;
  }
  if (view.target === 'enemy' && targetUid === null) {
    app.selectedCard = app.selectedCard === handIndex ? null : handIndex;
    playSound('click');
    render();
    return;
  }
  const result = playCard(app.run, combat, handIndex, targetUid);
  app.selectedCard = null;
  if (!result.ok) { toast(result.error); render(); return; }
  playSound(view.type === 'attack' ? 'hit' : 'card');
  afterCombatCheck(result.events);
}

const actions = {
  'start': () => {
    app.run = newRun((Date.now() % 900000000) + 1);
    app.staged = false;
    clearSave();
    goToMap();
    toast('🌙 The night shift begins. Pick a pantry door!');
  },
  'continue': () => {
    try {
      const saved = JSON.parse(localStorage.getItem(SAVE_KEY));
      app.run = saved.run;
      app.staged = false;
      goToMap();
    } catch {
      toast('That save crumbled. Starting fresh.');
      actions.start();
    }
  },
  'title': () => { app.screen = 'title'; app.hasSave = !!localStorage.getItem(SAVE_KEY); render(); },
  'node': (arg) => enterNode(nodeById(app.run.map, Number(arg))),
  'card': (arg) => tryPlayCard(Number(arg)),
  'enemy': (arg) => {
    if (app.selectedCard !== null) tryPlayCard(app.selectedCard, Number(arg));
  },
  'end-turn': () => {
    app.selectedCard = null;
    playSound('turn');
    const events = endTurn(app.run, app.combat);
    afterCombatCheck(events);
  },
  'potion': (arg) => {
    const inCombat = app.screen === 'combat' ? app.combat : null;
    const result = usePotion(app.run, inCombat, Number(arg));
    if (!result.ok) { toast(`🧪 ${result.error}`); return; }
    playSound('heal');
    if (inCombat) afterCombatCheck(result.events);
    else render(result.events);
  },
  'reward-card': (arg) => {
    const cardId = app.combat.rewards.cards[Number(arg)];
    addCardToDeck(app.run, cardId);
    playSound('card');
    toast(`🃏 Added to your deck. Deck size: ${app.run.deck.length}`);
    goToMap();
  },
  'reward-skip': () => goToMap(),
  'leave-room': () => goToMap(),
  'shop-card': (arg) => {
    const offer = app.shop.cards[Number(arg)];
    if (offer.sold) return;
    if (app.run.gold < offer.price) { toast('🪙 Not enough gold.'); return; }
    app.run.gold -= offer.price;
    offer.sold = true;
    addCardToDeck(app.run, offer.id);
    playSound('coin');
    render();
  },
  'shop-relic': () => {
    const offer = app.shop.relic;
    if (!offer || offer.sold) return;
    if (app.run.gold < offer.price) { toast('🪙 Not enough gold.'); return; }
    app.run.gold -= offer.price;
    offer.sold = true;
    gainRelic(app.run, offer.id);
    playSound('coin');
    toast(`${relicById(offer.id).icon} ${relicById(offer.id).name} is yours!`);
    render();
  },
  'shop-potion': () => {
    const offer = app.shop.potion;
    if (offer.sold) return;
    if (app.run.potions.length >= app.run.potionSlots) { toast('🧪 Potion shelf is full.'); return; }
    if (app.run.gold < offer.price) { toast('🪙 Not enough gold.'); return; }
    app.run.gold -= offer.price;
    offer.sold = true;
    gainPotion(app.run, offer.id);
    playSound('coin');
    render();
  },
  'shop-remove': () => { app.shopRemoving = true; render(); },
  'shop-cancel-remove': () => { app.shopRemoving = false; render(); },
  'shop-remove-card': (arg) => {
    if (app.run.gold < app.shop.removePrice) { toast('🪙 Not enough gold.'); return; }
    app.run.gold -= app.shop.removePrice;
    app.run.deck = app.run.deck.filter((e) => e.uid !== Number(arg));
    app.run.removals += 1;
    app.shop.removed = true;
    app.shopRemoving = false;
    playSound('coin');
    toast('🗑️ Recipe cut from the deck.');
    render();
  },
  'rest-heal': () => {
    const before = app.run.hp;
    app.run.hp = Math.min(app.run.maxHp, app.run.hp + restHealAmount(app.run));
    playSound('heal');
    toast(`😴 Rested. +${app.run.hp - before} HP.`);
    goToMap();
  },
  'rest-upgrade': () => { app.restUpgrading = true; render(); },
  'rest-cancel': () => { app.restUpgrading = false; render(); },
  'rest-upgrade-card': (arg) => {
    const entry = app.run.deck.find((e) => e.uid === Number(arg));
    if (entry) entry.up = true;
    playSound('win');
    toast('✨ Recipe sharpened!');
    goToMap();
  },
  'event-choice': (arg) => {
    const result = applyEventChoice(app.run, app.event, Number(arg));
    if (result.notes.length) toast(`❓ ${result.notes.join(' · ')}`);
    if (result.startElite) {
      const node = nodeById(app.run.map, app.run.currentNodeId);
      const { combat, events } = startCombat(app.run, 'elite', node.row);
      app.combat = combat;
      app.screen = 'combat';
      render(events);
    } else {
      goToMap();
    }
  },
  'view-deck': () => { app.modal = 'deck'; render(); },
  'view-draw': () => { app.modal = 'draw'; render(); },
  'view-discard': () => { app.modal = 'discard'; render(); },
  'view-exhaust': () => { app.modal = 'exhaust'; render(); },
  'help': () => { app.modal = 'help'; render(); },
  'close-modal': () => { app.modal = null; render(); },
  'mute': () => {
    app.muted = !app.muted;
    setMuted(app.muted);
    render();
  },
};

root.addEventListener('click', (event) => {
  const el = event.target.closest('[data-action]');
  if (!el || app.busy) return;
  const action = el.dataset.action;
  if (action === 'close-modal' && el.classList.contains('modal-backdrop')
      && event.target.closest('.panel') && !event.target.closest('button')) return;
  if (actions[action]) actions[action](el.dataset.arg);
});

document.addEventListener('keydown', (event) => {
  if (app.busy) return;
  if (event.key === 'Escape') {
    if (app.modal) actions['close-modal']();
    else if (app.selectedCard !== null) { app.selectedCard = null; render(); }
    return;
  }
  if (app.screen !== 'combat' || app.modal) {
    if ((event.key === 'd' || event.key === 'D') && app.run && app.screen !== 'title') actions['view-deck']();
    return;
  }
  if (event.key >= '1' && event.key <= '9') tryPlayCard(Number(event.key) - 1);
  else if (event.key === 'e' || event.key === 'E' || event.key === ' ') {
    event.preventDefault();
    actions['end-turn']();
  } else if (event.key === 'd' || event.key === 'D') actions['view-deck']();
});

// ---------------------------------------------------------------------
// Staged scenes for screenshots: rich mid-game states, fixed by seed.
// ---------------------------------------------------------------------

function enrichRun(run) {
  const additions = [
    ['flambe', true], ['whisk-flurry', true], ['frosting-wall', false],
    ['caramel-cage', false], ['bakers-dozen', false], ['yeast-bloom', false],
    ['sticky-glaze', false], ['oven-mitts', true], ['golden-crust', false],
    ['second-helping', false], ['burnt-toast', true], ['cooling-rack', false],
  ];
  for (const [id, up] of additions) addCardToDeck(run, id, up);
  for (const id of ['brass-whisk', 'copper-kettle', 'yeast-mother', 'spiky-sprinkles']) {
    if (!run.relics.includes(id)) run.relics.push(id);
  }
  run.potions = ['chili-oil', 'healing-tonic', 'swift-tea'];
  run.gold = 186;
  run.hp = 54;
  run.stats.battlesWon = 6;
  run.stats.elitesSlain = 1;
  run.stats.cardsPlayed = 41;
}

function walkMapTo(run, targetRow) {
  let node = run.map.rows[0][1] || run.map.rows[0][0];
  node.visited = true;
  run.currentNodeId = node.id;
  while (node.row < targetRow) {
    const nextId = node.next[Math.min(1, node.next.length - 1)];
    node = nodeById(run.map, nextId);
    node.visited = true;
    run.currentNodeId = node.id;
  }
  return node;
}

function stageHand(combat, specs) {
  combat.hand = specs.map(([id, up], i) => ({ uid: 900 + i, id, up }));
}

function forceAttackIntent(enemy) {
  const def = enemyById(enemy.id);
  const attack = def.moves.filter((m) => m.dmg).sort((a, b) => b.dmg - a.dmg)[0];
  if (attack) enemy.intent = attack;
}

function stageScene(name, seed) {
  app.staged = true;
  app.hasSave = false;
  const run = newRun(seed);
  app.run = run;
  enrichRun(run);

  if (name === 'map') {
    walkMapTo(run, 6);
    app.screen = 'map';
  } else if (name === 'reward') {
    walkMapTo(run, 5);
    const { combat } = startCombat(run, 'elite', 5);
    combat.rewards = {
      gold: 47, potion: 'chili-oil', relic: 'crumb-magnet',
      cards: ['inferno-oven', 'yeast-bloom', 'bakers-dozen'],
    };
    if (!run.relics.includes('crumb-magnet')) run.relics.push('crumb-magnet');
    app.combat = combat;
    app.screen = 'reward';
  } else if (name === 'boss') {
    walkMapTo(run, 14);
    run.hp = 41;
    run.gold = 94;
    const { combat } = startCombat(run, 'boss', 14);
    const boss = combat.enemies[0];
    boss.hp = 118;
    boss.block = 14;
    boss.statuses = { proof: 2, burnt: 5, sticky: 1 };
    boss.intent = enemyById('marzipan').moves.find((m) => m.name === 'Oven Blast');
    combat.block = 13;
    combat.statuses = { proof: 3, glazed: 6, spiky: 3 };
    combat.energy = 3;
    combat.turn = 7;
    combat.log = [
      'M.A.R.Z.I.P.A.N. shifts into OVERDRIVE!',
      'You play Yeast Bloom. Your dough keeps rising…',
      'The Clockwork Pâtissier winds up an Oven Blast!',
    ];
    stageHand(combat, [
      ['flaming-finale', false], ['bakers-dozen', true], ['frosting-wall', true],
      ['master-recipe', false], ['whisk-flurry', true],
    ]);
    app.combat = combat;
    app.screen = 'combat';
  } else if (name === 'shop') {
    walkMapTo(run, 5);
    app.shop = makeShop(run);
    app.screen = 'shop';
  } else {
    // Default staged scene: a juicy mid-game fight for the cover shot.
    walkMapTo(run, 5);
    let combat = null;
    for (let tries = 0; tries < 12 && !combat; tries++) {
      const attempt = startCombat(run, 'battle', 8).combat;
      if (attempt.enemies.length >= 2) combat = attempt;
    }
    combat = combat || startCombat(run, 'battle', 8).combat;
    combat.enemies.forEach((enemy, i) => {
      forceAttackIntent(enemy);
      enemy.hp = Math.max(9, Math.floor(enemy.maxHp * (i === 0 ? 0.62 : 0.85)));
    });
    combat.enemies[0].statuses = { burnt: 4, sticky: 2 };
    if (combat.enemies[1]) combat.enemies[1].statuses = { proof: 1 };
    combat.block = 9;
    combat.statuses = { proof: 2, spiky: 3 };
    combat.energy = 3;
    combat.turn = 4;
    combat.log = [
      'The pastries wind up their attacks…',
      'You play Burnt Toast. Something smells crispy.',
      'Your Proof is rising — multi-hit cards love this.',
    ];
    stageHand(combat, [
      ['flambe', true], ['whisk-flurry', true], ['frosting-wall', false],
      ['sticky-glaze', false], ['bakers-dozen', false],
    ]);
    app.combat = combat;
    app.screen = 'combat';
  }
  render();
}

const params = new URLSearchParams(location.search);
const scene = params.get('scene');
if (scene) {
  stageScene(scene, Number(params.get('seed')) || 7);
} else {
  render();
}
