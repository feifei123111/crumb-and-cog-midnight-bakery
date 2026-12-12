// rng.js — a tiny seedable random number generator.
// The whole run is driven by one of these so a seed always replays the
// same bakery: same map, same shuffles, same enemy moods.

export function makeRng(seed) {
  // mulberry32 state kept in a plain object so it survives JSON saving.
  return { s: (seed >>> 0) || 1 };
}

export function nextFloat(rng) {
  rng.s = (rng.s + 0x6d2b79f5) >>> 0;
  let t = rng.s;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

export function nextInt(rng, lo, hi) {
  // Inclusive on both ends.
  return lo + Math.floor(nextFloat(rng) * (hi - lo + 1));
}

export function pick(rng, list) {
  return list[Math.floor(nextFloat(rng) * list.length)];
}

export function shuffle(rng, list) {
  const out = list.slice();
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(nextFloat(rng) * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

export function weightedPick(rng, entries) {
  // entries: [{ value, weight }]
  let total = 0;
  for (const e of entries) total += e.weight;
  let roll = nextFloat(rng) * total;
  for (const e of entries) {
    roll -= e.weight;
    if (roll <= 0) return e.value;
  }
  return entries[entries.length - 1].value;
}

export function chance(rng, probability) {
  return nextFloat(rng) < probability;
}
