// mapgen.js — builds the branching route through the midnight bakery.
// Fifteen floors: pantry battles at the bottom, a treasure vault in the
// middle, a quiet rest floor, then M.A.R.Z.I.P.A.N. waiting at the top.

import { nextFloat, nextInt, pick, weightedPick } from './rng.js';

export const MAP_ROWS = 15;
export const NODE_INFO = {
  battle:   { icon: '⚔️', label: 'Battle' },
  elite:    { icon: '👑', label: 'Elite' },
  rest:     { icon: '🛏️', label: 'Rest' },
  shop:     { icon: '🛒', label: 'Shop' },
  mystery:  { icon: '❓', label: 'Mystery' },
  treasure: { icon: '🎁', label: 'Treasure' },
  boss:     { icon: '🤖', label: 'BOSS' },
};

function nodeTypeForRow(rng, row) {
  if (row === 0) return 'battle';
  if (row === 7) return 'treasure';
  if (row === 13) return 'rest';
  if (row === 14) return 'boss';
  const options = [
    { value: 'battle', weight: 46 },
    { value: 'mystery', weight: 16 },
    { value: 'rest', weight: row >= 3 ? 13 : 4 },
    { value: 'shop', weight: row >= 2 ? 11 : 0 },
    { value: 'elite', weight: row >= 3 ? 14 : 0 },
  ];
  return weightedPick(rng, options);
}

export function generateMap(rng) {
  const rows = [];
  let nextId = 0;
  for (let row = 0; row < MAP_ROWS; row++) {
    const width = row === 14 ? 1 : row === 0 ? 3 : nextInt(rng, 3, 4);
    const nodes = [];
    for (let col = 0; col < width; col++) {
      nodes.push({
        id: nextId++,
        row,
        col,
        // x is a 0..1 fraction across the map, jittered so routes wander.
        x: width === 1 ? 0.5 : 0.14 + (0.72 * col) / (width - 1) + (nextFloat(rng) - 0.5) * 0.05,
        type: nodeTypeForRow(rng, row),
        next: [],
        visited: false,
      });
    }
    rows.push(nodes);
  }

  // Guarantee at least one shop in the middle stretch so gold matters.
  const midRows = rows.slice(4, 10).flat();
  if (!midRows.some((n) => n.type === 'shop')) {
    pick(rng, midRows.filter((n) => n.type === 'battle')).type = 'shop';
  }
  // Guarantee an elite is reachable for brave bakers chasing relics.
  const eliteRows = rows.slice(4, 12).flat();
  if (!eliteRows.some((n) => n.type === 'elite')) {
    pick(rng, eliteRows.filter((n) => n.type === 'battle')).type = 'elite';
  }

  // Wire edges: each node reaches the nearest node(s) on the next floor,
  // sometimes forking to a neighbour so the player has real choices.
  for (let row = 0; row < MAP_ROWS - 1; row++) {
    const here = rows[row];
    const above = rows[row + 1];
    for (const node of here) {
      const sorted = above.slice().sort((a, b) => Math.abs(a.x - node.x) - Math.abs(b.x - node.x));
      node.next.push(sorted[0].id);
      if (sorted[1] && nextFloat(rng) < 0.55) node.next.push(sorted[1].id);
      if (sorted[2] && nextFloat(rng) < 0.12) node.next.push(sorted[2].id);
    }
    // No orphan rooms: every node above needs at least one way in.
    for (const target of above) {
      if (!here.some((n) => n.next.includes(target.id))) {
        const nearest = here.slice().sort((a, b) => Math.abs(a.x - target.x) - Math.abs(b.x - target.x))[0];
        nearest.next.push(target.id);
      }
    }
    for (const node of here) node.next = [...new Set(node.next)].sort((a, b) => a - b);
  }

  return { rows, nodes: rows.flat() };
}

export function nodeById(map, id) {
  return map.nodes.find((n) => n.id === id);
}

// Which nodes may the baker step to right now?
export function reachableNodes(map, currentId) {
  if (currentId === null || currentId === undefined) return map.rows[0];
  const current = nodeById(map, currentId);
  return current.next.map((id) => nodeById(map, id));
}
