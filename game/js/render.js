// render.js — draws every screen of the bakery as HTML.
// It only reads game state and stamps data-action attributes on
// clickable things; main.js owns the state and answers the clicks.

import { cardById, cardView, STATUS_INFO } from './data-cards.js';
import { relicById, potionById } from './data-items.js';
import { describeIntent, restHealAmount } from './engine.js';
import { NODE_INFO, nodeById, reachableNodes } from './mapgen.js';

function esc(text) {
  return String(text).replace(/[&<>"']/g, (ch) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  }[ch]));
}

const RARITY_GEM = { common: '⚪', uncommon: '🔵', rare: '🟡', starter: '🟤' };

export function cardHtml(entry, opts = {}) {
  const view = typeof entry === 'string' ? cardView({ id: entry, up: !!opts.upgraded }) : cardView(entry);
  const classes = ['card', view.type, view.rarity, opts.extraClass || ''].join(' ');
  const attrs = opts.action
    ? `data-action="${opts.action}" data-arg="${opts.arg ?? ''}" role="button" tabindex="0"`
    : '';
  const style = opts.style ? `style="${opts.style}"` : '';
  return `<div class="${classes}" ${attrs} ${style} title="${esc(view.name)} — ${esc(view.desc)}">
    <div class="cost">${view.cost}</div>
    <div class="rarity-gem">${RARITY_GEM[view.rarity] || ''}</div>
    <div class="card-name">${esc(view.name)}</div>
    <div class="card-art">${view.icon}</div>
    <div class="card-type">${view.type} · ${view.rarity}</div>
    <div class="card-desc">${esc(view.desc)}</div>
  </div>`;
}

function statusChips(statuses) {
  const chips = Object.entries(statuses || {})
    .filter(([, n]) => n > 0)
    .map(([status, n]) => {
      const info = STATUS_INFO[status];
      if (!info) return '';
      return `<span class="status-chip ${info.good ? 'good' : 'bad'}" title="${esc(info.name)}: ${esc(info.blurb)}">${info.icon} ${info.name} ${n}</span>`;
    })
    .join('');
  return `<div class="status-row">${chips}</div>`;
}

function hpBar(hp, maxHp) {
  const pct = Math.max(0, Math.min(100, (hp / maxHp) * 100));
  return `<div class="hpbar"><i style="width:${pct}%"></i><span>${hp} / ${maxHp}</span></div>`;
}

export function topbarHtml(app) {
  const run = app.run;
  if (!run) return '';
  const floor = run.currentNodeId === null ? 0 : nodeById(run.map, run.currentNodeId).row + 1;
  const relics = run.relics.map((id) => {
    const r = relicById(id);
    return `<div class="relic-chip" title="${esc(r.name)} — ${esc(r.desc)}">${r.icon}</div>`;
  }).join('');
  const potions = [];
  for (let i = 0; i < run.potionSlots; i++) {
    const id = run.potions[i];
    if (id) {
      const p = potionById(id);
      potions.push(`<button class="potion-chip" data-action="potion" data-arg="${i}" title="${esc(p.name)} — ${esc(p.desc)} (click to drink)">${p.icon}</button>`);
    } else {
      potions.push('<div class="potion-chip empty" title="Empty potion slot">🧪</div>');
    }
  }
  return `<header class="topbar">
    <div class="logo">🥐 CRUMB &amp; COG<small>THE MIDNIGHT BAKERY</small></div>
    <div class="stat" title="Health">❤️ <span class="bar"><i style="width:${(run.hp / run.maxHp) * 100}%"></i></span> ${run.hp}/${run.maxHp}</div>
    <div class="stat" title="Gold">🪙 ${run.gold}</div>
    <div class="stat" title="Floor">🏰 Floor ${floor}/15</div>
    <button class="icon-btn" data-action="view-deck" title="View your deck">🃏 Deck ${run.deck.length}</button>
    <div class="relic-row">${relics}${potions.join('')}
      <button class="icon-btn" data-action="help" title="How to play">?</button>
      <button class="icon-btn" data-action="mute" title="Toggle sound">${app.muted ? '🔇' : '🔊'}</button>
    </div>
  </header>`;
}

function titleHtml(app) {
  return `<div class="stage title-stage">
    <div class="title-cog">⚙️</div>
    <h1 class="game-title">CRUMB <span class="amp">&amp;</span> COG</h1>
    <div class="game-subtitle">— THE MIDNIGHT BAKERY —</div>
    <p class="title-blurb">At midnight the ovens woke up hungry. The pastries have gone rogue,
      the shelves are barricaded, and <b>M.A.R.Z.I.P.A.N.</b>, the Clockwork Pâtissier,
      is piping an army. You are the night baker. Your recipe deck is your only weapon.</p>
    <div class="title-pastries">🧁 🥐 🍩 🥨 🎂</div>
    <div>
      <button class="big-btn" data-action="start">🔥 Start the Night Shift</button>
      ${app.hasSave ? '<button class="big-btn secondary" data-action="continue">↩️ Continue Run</button>' : ''}
    </div>
    <div class="howto">
      <div>🗺️ <b>Pick a route</b> up 15 floors: battles, elites, shops, rests and mysteries.</div>
      <div>🔥 <b>Spend Heat</b> to play recipe cards. Frosting blocks damage; Proof makes every hit bigger.</div>
      <div>⚔️ <b>Read intents</b> above enemies — the number is exactly what they will hit you for.</div>
      <div>🎂 <b>Build a deck</b> of 34 recipes, relics and potions, then face the boss.</div>
    </div>
    <p style="opacity:.65;font-size:13px;margin-top:12px">Keyboard: 1–9 select card · E end turn · Esc cancel · D view deck</p>
  </div>`;
}

function mapHtml(app) {
  const run = app.run;
  const available = new Set(reachableNodes(run.map, run.currentNodeId).map((n) => n.id));
  const pos = (node) => ({ x: node.x * 100, y: 95.5 - node.row * (91 / 14) });
  let lines = '';
  for (const node of run.map.nodes) {
    const a = pos(node);
    for (const nextId of node.next) {
      const b = pos(nodeById(run.map, nextId));
      const isRoute = node.id === run.currentNodeId && available.has(nextId);
      const walked = node.visited && nodeById(run.map, nextId).visited;
      const stroke = isRoute ? '#7fe3c3' : walked ? '#ffb35c' : 'rgba(255,243,221,.28)';
      const width = isRoute ? 4.5 : walked ? 3.5 : 2;
      lines += `<line x1="${a.x}%" y1="${a.y}%" x2="${b.x}%" y2="${b.y}%" stroke="${stroke}" stroke-width="${width}" stroke-dasharray="${isRoute || walked ? 'none' : '5 6'}" stroke-linecap="round"/>`;
    }
  }
  const nodes = run.map.nodes.map((node) => {
    const p = pos(node);
    const info = NODE_INFO[node.type];
    const cls = ['map-node', node.type,
      node.visited ? 'visited' : '',
      node.id === run.currentNodeId ? 'current' : '',
      available.has(node.id) && !node.visited ? 'available' : 'locked',
    ].join(' ');
    const action = available.has(node.id) && !node.visited
      ? `data-action="node" data-arg="${node.id}"` : '';
    return `<button class="${cls}" ${action} style="left:${p.x}%;top:${p.y}%"
      title="Floor ${node.row + 1}: ${info.label}">${info.icon}</button>`;
  }).join('');
  const floorLabels = run.map.rows.map((row, i) => {
    const y = 95.5 - i * (91 / 14);
    return `<div class="floor-label" style="top:${y}%">${i === 14 ? 'BOSS' : 'F' + (i + 1)}</div>`;
  }).join('');
  const legend = Object.entries(NODE_INFO)
    .map(([, info]) => `<span>${info.icon} ${info.label}</span>`).join('');
  const floor = run.currentNodeId === null ? 0 : nodeById(run.map, run.currentNodeId).row + 1;
  return `<div class="map-stage">
    <aside class="map-side">
      <h2>🗺️ The Bakery Route</h2>
      <p>${floor === 0
        ? 'Three pantry doors creak open. Choose where your night begins, baker.'
        : `Floor ${floor} cleared. The ovens rumble above — pick your next room.`}</p>
      <p style="margin-top:10px">Glowing rooms are reachable. Elites 👑 drop relics but hit like falling wedding cakes. Rest before the boss on floor 14.</p>
      <div class="legend">${legend}</div>
    </aside>
    <div class="map-board">
      <svg preserveAspectRatio="none">${lines}</svg>
      ${floorLabels}${nodes}
    </div>
  </div>`;
}

function fighterHtml(app, combat) {
  const run = app.run;
  const powers = combat.powers.length
    ? `<div class="status-row">${combat.powers.map((p) => `<span class="status-chip good">✨ ${esc(p.replace(/-/g, ' '))}</span>`).join('')}</div>`
    : '';
  return `<div class="fighter player" data-fighter="player">
    <div class="intent buff" title="Your Frosting blocks the next damage you take">🧁 Frosting ${combat.block}</div>
    <div class="plate">👩‍🍳</div>
    <div class="name">You, the Night Baker</div>
    <div class="hp-row">${combat.block > 0 ? `<div class="block-chip">🛡️ ${combat.block}</div>` : ''}${hpBar(run.hp, run.maxHp)}</div>
    ${statusChips(combat.statuses)}${powers}
  </div>`;
}

function enemyHtml(app, combat, enemy) {
  const intent = describeIntent(enemy);
  const selected = app.selectedCard !== null ? combat.hand[app.selectedCard] : null;
  const needsTarget = selected && cardView(selected).target === 'enemy';
  const targetable = needsTarget && enemy.hp > 0;
  const intentCls = intent.debuff ? 'intent debuff' : enemy.intent && enemy.intent.dmg ? 'intent' : 'intent buff';
  return `<div class="fighter enemy ${enemy.boss ? 'boss' : ''} ${enemy.hp <= 0 ? 'dead' : ''} ${targetable ? 'targetable' : ''}"
      data-fighter="${enemy.uid}" ${targetable ? `data-action="enemy" data-arg="${enemy.uid}"` : ''}>
    ${enemy.hp > 0 ? `<div class="${intentCls}" title="Intent: ${esc(intent.name || '')}">${intent.icon} ${esc(intent.label)} <small>${esc(intent.name || '')}</small></div>` : '<div class="intent buff">💨 crumbled</div>'}
    <div class="plate">${enemy.icon}</div>
    <div class="name">${esc(enemy.name)}${enemy.subtitle ? `<small>${esc(enemy.subtitle)}</small>` : ''}${enemy.elite ? '<small>👑 ELITE</small>' : ''}</div>
    <div class="hp-row">${enemy.block > 0 ? `<div class="block-chip">🛡️ ${enemy.block}</div>` : ''}${hpBar(Math.max(0, enemy.hp), enemy.maxHp)}</div>
    ${statusChips(enemy.statuses)}
  </div>`;
}

function combatHtml(app) {
  const combat = app.combat;
  const hand = combat.hand.map((entry, i) => {
    const view = cardView(entry);
    const mid = (combat.hand.length - 1) / 2;
    const rotate = (i - mid) * 3.2;
    const lift = Math.abs(i - mid) * 7;
    const cls = [
      view.cost > combat.energy ? 'unplayable' : 'pickable',
      app.selectedCard === i ? 'selected' : '',
    ].join(' ');
    return cardHtml(entry, {
      action: 'card', arg: i, extraClass: cls,
      style: `transform: rotate(${rotate}deg) translateY(${lift}px); z-index:${i + 1}`,
    });
  }).join('');
  const log = combat.log.slice(-4).map((line) => `<div>${esc(line)}</div>`).join('');
  const hint = app.selectedCard !== null
    ? '🎯 Click an enemy to serve it!'
    : combat.kind === 'boss' ? '🎂 The final bake-off!' : 'Click a card to play it';
  return `<div class="combat-stage">
    <div class="bakery-sign">🥐 MIDNIGHT BAKERY 🥐</div>
    <div class="moon">🌙</div>
    <div class="shelf">🫙 🍯 🧂 🫙 🍯 🧂 🫙 🍯 🧂</div>
    <div class="combat-log">${log}</div>
    <div class="arena">
      ${fighterHtml(app, combat)}
      <div class="vs-badge">⚔️</div>
      <div class="enemies">${combat.enemies.map((e) => enemyHtml(app, combat, e)).join('')}</div>
    </div>
    <div class="hand-zone">
      <div class="energy-orb" title="Heat: energy for playing cards, refills each turn">
        <div class="num">${combat.energy}/${combat.maxEnergy}</div><div class="lbl">🔥 HEAT</div>
      </div>
      <div class="pile-counts">
        <button class="pile" data-action="view-draw" title="Draw pile">🃏 Draw ${combat.drawPile.length}</button>
        <button class="pile" data-action="view-discard" title="Discard pile">♻️ Discard ${combat.discardPile.length}</button>
        <button class="pile" data-action="view-exhaust" title="Exhausted cards">💨 ${combat.exhaustPile.length}</button>
      </div>
      <div class="turn-banner">Turn ${combat.turn}<br>${hint}</div>
      <button class="end-turn" data-action="end-turn">End Turn ⏭️</button>
      <div class="hand">${hand || '<p style="font-size:19px;font-weight:800;padding-bottom:90px">Hand empty — end the turn, baker.</p>'}</div>
    </div>
    <div class="counter"></div>
  </div>`;
}

function rewardHtml(app) {
  const rewards = app.combat.rewards;
  const bits = [`🪙 +${rewards.gold} gold`];
  if (rewards.potion) bits.push(`${potionById(rewards.potion).icon} ${potionById(rewards.potion).name}`);
  if (rewards.relic) bits.push(`${relicById(rewards.relic).icon} Relic: ${relicById(rewards.relic).name} — ${relicById(rewards.relic).desc}`);
  const cards = rewards.cards.map((id, i) =>
    cardHtml(id, { action: 'reward-card', arg: i, extraClass: 'pickable' })).join('');
  return `<div class="stage"><div class="panel">
    <div style="font-size:40px;letter-spacing:12px">🧁 🥐 🍩 🥨</div>
    <h2>🎉 Room Cleared!</h2>
    <p class="reward-banner">${bits.map(esc).join(' &nbsp;·&nbsp; ')}</p>
    <p style="margin-top:10px">Add one recipe to your deck — or keep it lean and skip.</p>
    <div class="choice-row">${cards}</div>
    <button class="big-btn secondary" data-action="reward-skip">Skip — keep the deck lean</button>
  </div></div>`;
}

function shopHtml(app) {
  const shop = app.shop;
  if (app.shopRemoving) {
    const cards = app.run.deck.map((entry) =>
      cardHtml(entry, { action: 'shop-remove-card', arg: entry.uid, extraClass: 'pickable' })).join('');
    return `<div class="stage"><div class="panel">
      <h2>🗑️ Recipe Removal</h2>
      <p>The shopkeeper sharpens a knife. Pick a card to cut from your deck forever.</p>
      <div class="deck-grid">${cards}</div>
      <button class="big-btn secondary" data-action="shop-cancel-remove">Never mind</button>
    </div></div>`;
  }
  const cards = shop.cards.map((offer, i) => `
    <div class="${offer.sold ? 'sold-out' : ''}">
      ${cardHtml(offer.id, { action: 'shop-card', arg: i, extraClass: 'pickable' })}
      <div class="price-tag">🪙 ${offer.price}</div>
    </div>`).join('');
  const relicOffer = shop.relic ? `
    <div class="${shop.relic.sold ? 'sold-out' : ''}" style="width:158px">
      <div class="card power pickable" data-action="shop-relic" title="${esc(relicById(shop.relic.id).desc)}">
        <div class="card-name">${esc(relicById(shop.relic.id).name)}</div>
        <div class="card-art">${relicById(shop.relic.id).icon}</div>
        <div class="card-type">relic</div>
        <div class="card-desc">${esc(relicById(shop.relic.id).desc)}</div>
      </div>
      <div class="price-tag">🪙 ${shop.relic.price}</div>
    </div>` : '';
  const potionOffer = `
    <div class="${shop.potion.sold ? 'sold-out' : ''}" style="width:158px">
      <div class="card skill pickable" data-action="shop-potion" title="${esc(potionById(shop.potion.id).desc)}">
        <div class="card-name">${esc(potionById(shop.potion.id).name)}</div>
        <div class="card-art">${potionById(shop.potion.id).icon}</div>
        <div class="card-type">potion</div>
        <div class="card-desc">${esc(potionById(shop.potion.id).desc)}</div>
      </div>
      <div class="price-tag">🪙 ${shop.potion.price}</div>
    </div>`;
  return `<div class="stage"><div class="panel" style="width:min(1060px,96vw)">
    <h2>🛒 The Pantry Shop</h2>
    <p>"Fresh recipes, warm relics, no refunds." &nbsp; You carry <b>🪙 ${app.run.gold}</b>.</p>
    <div class="shop-grid">${cards}${relicOffer}${potionOffer}</div>
    <div>
      <button class="big-btn secondary" data-action="shop-remove" ${shop.removed || app.run.gold < shop.removePrice ? 'disabled' : ''}>
        🗑️ Remove a card — 🪙 ${shop.removePrice}</button>
      <button class="big-btn" data-action="leave-room">Leave the Shop →</button>
    </div>
  </div></div>`;
}

function restHtml(app) {
  if (app.restUpgrading) {
    const cards = app.run.deck.filter((e) => !e.up).map((entry) =>
      cardHtml(entry, { action: 'rest-upgrade-card', arg: entry.uid, extraClass: 'pickable' })).join('');
    return `<div class="stage"><div class="panel">
      <h2>✨ Sharpen a Recipe</h2>
      <p>Choose a card to upgrade for the rest of the run.</p>
      <div class="deck-grid">${cards || '<p>Every card is already upgraded. Impressive.</p>'}</div>
      <button class="big-btn secondary" data-action="rest-cancel">Back</button>
    </div></div>`;
  }
  const heal = restHealAmount(app.run);
  return `<div class="stage"><div class="panel">
    <div style="font-size:64px">🛏️</div>
    <h2>A Quiet Corner</h2>
    <p>Flour sacks make a fine mattress. The ovens hum a lullaby — for now.</p>
    <div class="choice-row">
      <button class="big-btn" data-action="rest-heal">😴 Rest — heal ${heal} HP</button>
      <button class="big-btn secondary" data-action="rest-upgrade">✨ Upgrade a card</button>
    </div>
  </div></div>`;
}

function eventHtml(app) {
  const event = app.event;
  const choices = event.choices.map((choice, i) => {
    const disabled = choice.needsGold && app.run.gold < choice.needsGold;
    return `<button class="big-btn ${i === 0 ? '' : 'secondary'}" data-action="event-choice" data-arg="${i}" ${disabled ? 'disabled' : ''}>${esc(choice.label)}</button>`;
  }).join('');
  return `<div class="stage"><div class="panel">
    <div style="font-size:72px">${event.icon}</div>
    <h2>${esc(event.name)}</h2>
    <p>${esc(event.text)}</p>
    <div class="choice-row" style="flex-direction:column;align-items:center">${choices}</div>
  </div></div>`;
}

function treasureHtml(app) {
  const t = app.treasure;
  const relic = t.relic ? relicById(t.relic) : null;
  return `<div class="stage"><div class="panel">
    <div style="font-size:72px">🎁</div>
    <h2>The Treasure Vault</h2>
    <p class="reward-banner">🪙 +${t.gold} gold</p>
    ${relic ? `<div class="choice-row"><div class="card power rare">
      <div class="card-name">${esc(relic.name)}</div>
      <div class="card-art">${relic.icon}</div>
      <div class="card-type">relic</div>
      <div class="card-desc">${esc(relic.desc)}</div>
    </div></div>` : '<p>No relic this time — extra gold instead.</p>'}
    <button class="big-btn" data-action="leave-room">Onward →</button>
  </div></div>`;
}

function endHtml(app) {
  const run = app.run;
  const won = app.screen === 'victory';
  const floor = run.currentNodeId === null ? 0 : nodeById(run.map, run.currentNodeId).row + 1;
  return `<div class="stage"><div class="panel">
    <div style="font-size:80px">${won ? '🏆🎂' : '🌑🥐'}</div>
    <h2>${won ? 'The Bakery Is Saved!' : 'The Ovens Win Tonight…'}</h2>
    <p>${won
      ? 'M.A.R.Z.I.P.A.N. winds down with a sad little ding. Dawn breaks over a peaceful, crumb-covered bakery. You are a legend of the night shift.'
      : `You fell on floor ${floor}. The pastries throw a tiny parade. But every great baker rises again — like dough.`}</p>
    <p class="reward-banner" style="margin-top:14px">
      Floors cleared: ${floor}/15 · Battles won: ${run.stats.battlesWon} · Elites slain: ${run.stats.elitesSlain}<br>
      Cards played: ${run.stats.cardsPlayed} · Deck size: ${run.deck.length} · Relics: ${run.relics.length} · Gold: ${run.gold}
    </p>
    <button class="big-btn" data-action="start">🔥 New Night Shift</button>
    <button class="big-btn secondary" data-action="title">Title Screen</button>
  </div></div>`;
}

function modalHtml(app) {
  if (!app.modal) return '';
  if (app.modal === 'help') {
    return `<div class="modal-backdrop" data-action="close-modal"><div class="panel" style="text-align:left">
      <h2 style="text-align:center">📖 Baker's Handbook</h2>
      <p><b>Goal:</b> climb 15 floors and defeat M.A.R.Z.I.P.A.N. 🤖 on the top floor.</p>
      <p style="margin-top:8px"><b>Combat:</b> you have 3 🔥 Heat each turn. Click a card to play it;
        attacks ask you to click a target. 🧁 Frosting blocks damage but melts at turn start
        (Glazed keeps some). The bubble above each enemy is its <b>intent</b> — exact damage included.</p>
      <p style="margin-top:8px"><b>Statuses:</b> 🍞 Proof +damage per hit · 🍯 Sticky takes +50% ·
        💧 Soggy deals −25% · 🔥 Burnt ticks every turn · 🌵 Spiky reflects · 🍬 Sugar = Heat next turn ·
        ♨️ Warm heals each turn.</p>
      <p style="margin-top:8px"><b>Between fights:</b> draft 1 of 3 cards, buy at shops 🛒,
        rest 🛏️ to heal or upgrade, and hunt elites 👑 for relics. Potions 🧪 are clicked in the top bar.</p>
      <div style="text-align:center"><button class="big-btn" data-action="close-modal">Back to Baking</button></div>
    </div></div>`;
  }
  const piles = {
    deck: ['🃏 Your Deck', app.run.deck],
    draw: ['🃏 Draw Pile', app.combat ? app.combat.drawPile : []],
    discard: ['♻️ Discard Pile', app.combat ? app.combat.discardPile : []],
    exhaust: ['💨 Exhausted', app.combat ? app.combat.exhaustPile : []],
  };
  const [title, cards] = piles[app.modal] || piles.deck;
  const sorted = cards.slice().sort((a, b) => cardById(a.id).name.localeCompare(cardById(b.id).name));
  return `<div class="modal-backdrop" data-action="close-modal"><div class="panel" style="width:min(1020px,96vw)">
    <h2>${title} (${cards.length})</h2>
    <div class="deck-grid">${sorted.map((entry) => cardHtml(entry)).join('') || '<p>Empty.</p>'}</div>
    <button class="big-btn" data-action="close-modal">Close</button>
  </div></div>`;
}

export function renderApp(app) {
  const screens = {
    title: titleHtml,
    map: mapHtml,
    combat: combatHtml,
    reward: rewardHtml,
    shop: shopHtml,
    rest: restHtml,
    event: eventHtml,
    treasure: treasureHtml,
    victory: endHtml,
    defeat: endHtml,
  };
  const body = (screens[app.screen] || titleHtml)(app);
  return `${app.screen === 'title' ? '' : topbarHtml(app)}${body}${modalHtml(app)}`;
}
