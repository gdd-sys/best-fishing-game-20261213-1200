// The day on the pier: state, fish generation and the economy.
// Rendering and input live elsewhere; this file only decides what is true:
// who bites where and when, what a catch weighs and earns, what tackle costs.

import { SPECIES, SPOTS, BAITS, RODS, LINES, DAY_START, DAY_END, CAST_MINUTES } from './config.js';
import { clamp } from './random.js';

export function newDay(rng) {
  return {
    rng,
    phase: 'aim',            // aim | charging | flying | waiting | bite | reeling | caught | escaped
    overlay: null,           // null | 'log' | 'shop' | 'help'
    spot: SPOTS[0],
    baitIndex: 1,
    baitStock: { crumb: 8, worm: 8, corn: 4, lure: 2 },
    rodTier: 0,
    lineTier: 0,
    coins: 24,
    clock: DAY_START,        // hours, fractional
    day: 1,
    casts: 0,
    caughtCount: 0,
    escapedCount: 0,
    bestKg: 0,
    log: [],                 // {species, kg, coins, spot, clock, day}
    aimX: 860,               // where the angler is looking on the water
    power: 0,
    bobber: null,            // {x, y, vx, vy, landedAt}
    fish: null,              // the hooked fish while reeling
    lastCatch: null,
    message: 'Hold SPACE to charge your cast. Release to throw.',
    messageAt: 0,
    shadows: [],             // ambient fish silhouettes under the surface
    ripples: [],
    splashes: [],
    time: 0,
  };
}

export const rod = (s) => RODS[s.rodTier];
export const line = (s) => LINES[s.lineTier];
export const bait = (s) => BAITS[s.baitIndex];
export const basketValue = (s) => s.log.filter((e) => !e.sold).reduce((sum, e) => sum + e.coins, 0);
export const basketCount = (s) => s.log.filter((e) => !e.sold).length;

export function clockLabel(clock) {
  const h = Math.floor(clock) % 24;
  const m = Math.floor((clock - Math.floor(clock)) * 60);
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

function feedsNow(species, clock) {
  const [from, to] = species.hours;
  return from <= to ? clock >= from && clock <= to : clock >= from || clock <= to;
}

// Who is down there? Spot, hour and bait all bend the odds; a cast that
// lands far out (deep) favours the heavier species of the spot.
export function rollFish(s, depth01) {
  const pairs = [];
  for (const sp of SPECIES) {
    if (!sp.spots.includes(s.spot.id)) continue;
    let w = sp.rarity === 'common' ? 30 : sp.rarity === 'uncommon' ? 14 : sp.rarity === 'rare' ? 5 : 1.6;
    if (feedsNow(sp, s.clock)) w *= 2.6; else w *= 0.22;
    if (sp.bait === bait(s).id) w *= 2.4;
    if (depth01 > 0.62 && sp.kg[1] > 2) w *= 1.7;
    if (depth01 < 0.3 && sp.kg[1] > 4) w *= 0.35;
    pairs.push([sp, w]);
  }
  const species = s.rng.weighted(pairs);
  const sizeRoll = Math.pow(s.rng.next(), 1.6); // most fish are modest, a few are stories
  const kg = species.kg[0] + (species.kg[1] - species.kg[0]) * sizeRoll;
  const trophy = sizeRoll > 0.86;
  return {
    species, kg, trophy,
    stamina: species.stamina * (0.55 + kg / species.kg[1]),
    maxStamina: species.stamina * (0.55 + kg / species.kg[1]),
    distance: 0, dir: 1, runTimer: 0, surging: false,
    coins: Math.max(2, Math.round(species.price * (0.45 + kg / species.kg[1]) * (trophy ? 1.8 : 1))),
  };
}

export function recordCatch(s, fish) {
  const entry = {
    species: fish.species, kg: fish.kg, coins: fish.coins, trophy: fish.trophy,
    spot: s.spot.name, clock: s.clock, day: s.day, sold: false,
  };
  s.log.push(entry);
  s.caughtCount += 1;
  s.bestKg = Math.max(s.bestKg, fish.kg);
  s.lastCatch = entry;
  return entry;
}

export function sellBasket(s) {
  const value = basketValue(s);
  if (value <= 0) return 0;
  for (const e of s.log) e.sold = true;
  s.coins += value;
  return value;
}

// Shop rows are data, so the renderer and the keys agree on what is for sale.
export function shopRows(s) {
  const rows = [];
  for (const b of BAITS) rows.push({ kind: 'bait', id: b.id, name: `${b.name} ×5`, price: b.price * 5, note: b.blurb, owned: `${s.baitStock[b.id]} in pouch` });
  const nextRod = RODS[s.rodTier + 1];
  rows.push(nextRod
    ? { kind: 'rod', name: nextRod.name, price: nextRod.price, note: 'Casts farther, reels steadier', owned: `now: ${rod(s).name}` }
    : { kind: 'rod', name: rod(s).name, price: null, note: 'The finest rod on the pier', owned: 'owned' });
  const nextLine = LINES[s.lineTier + 1];
  rows.push(nextLine
    ? { kind: 'line', name: nextLine.name, price: nextLine.price, note: 'Tolerates a harder fight', owned: `now: ${line(s).name}` }
    : { kind: 'line', name: line(s).name, price: null, note: 'It sings, it does not snap', owned: 'owned' });
  const pool = SPOTS[2];
  rows.push(s.spot.id === 'pool' || s.poolUnlocked
    ? { kind: 'pool', name: 'Lantern Pool permit', price: null, note: 'The deep pool — press 3 to fish it', owned: 'owned' }
    : { kind: 'pool', name: 'Lantern Pool permit', price: pool.unlock, note: 'The deep pool under the lamps', owned: 'locked' });
  return rows;
}

export function buyRow(s, row) {
  if (row.price === null) return 'Already yours.';
  if (s.coins < row.price) return `Not enough coins — ${row.name} is ${row.price}c.`;
  s.coins -= row.price;
  if (row.kind === 'bait') s.baitStock[row.id] += 5;
  if (row.kind === 'rod') s.rodTier += 1;
  if (row.kind === 'line') s.lineTier += 1;
  if (row.kind === 'pool') s.poolUnlocked = true;
  return `Bought ${row.name} for ${row.price}c.`;
}

export function advanceClock(s) {
  s.clock += CAST_MINUTES / 60;
  if (s.clock >= DAY_END) {
    s.day += 1;
    s.clock = DAY_START;
    return true; // a new dawn
  }
  return false;
}

export function seedShadows(s, count = 7) {
  s.shadows = [];
  for (let i = 0; i < count; i++) {
    s.shadows.push({
      x: s.rng.range(430, 1220), y: s.rng.range(360, 640),
      len: s.rng.range(46, 120), speed: s.rng.range(6, 22) * (s.rng.chance(0.5) ? 1 : -1),
      phase: s.rng.range(0, Math.PI * 2),
    });
  }
}

export const speciesSeen = (s) => new Set(s.log.map((e) => e.species.id)).size;
export const tensionLimit = (s) => 100 * line(s).strength;
export const castReach = (s) => clamp(rod(s).cast, 0.5, 1);
