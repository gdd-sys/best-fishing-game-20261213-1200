// Staged scenes for the entry screenshots (?shot=cover|wait|catch|shop).
// Each scene is the real game state, frozen at a good moment: same renderer,
// same species, same log — just a day that has already gone well.

import { SPECIES, SPOTS } from './config.js';
import { recordCatch } from './world.js';

const byId = (id) => SPECIES.find((sp) => sp.id === id);

function stockTheDay(s) {
  s.coins = 186;
  s.day = 2;
  const haul = [
    ['perch', 1.12, 17], ['minnow', 0.14, 5], ['pike', 3.4, 34],
    ['carp', 4.6, 31], ['trout', 1.9, 38], ['bream', 1.6, 20],
  ];
  for (const [id, kg, coins] of haul) {
    const fish = { species: byId(id), kg, coins, trophy: kg > 4 };
    recordCatch(s, fish);
  }
  s.casts = 14;
  s.escapedCount = 2;
}

export function stageShot(s, name) {
  stockTheDay(s);
  s.time = 12.4;
  if (name === 'cover') {
    // Mid-fight at dawn: a Lantern Trout on the line, tension singing.
    s.clock = 6.7; s.spot = SPOTS[1]; s.phase = 'reeling';
    s.tension = 76;
    const trout = byId('trout');
    s.fish = {
      species: trout, kg: 2.35, coins: 44, trophy: true,
      stamina: 0.42, maxStamina: 0.78, x: 905, y: 468, vy: -46,
      dir: 1, surging: true, distance: 0.46,
    };
    s.bobber = { x: 905, y: 470 };
    s.message = '';
    for (let i = 0; i < 26; i++) {
      s.splashes.push({ x: 905 + Math.sin(i * 2.7) * 74, y: 486 - Math.abs(Math.cos(i * 1.9)) * 58, r: 2.4 + (i % 4), alpha: 0.85 });
    }
    s.ripples.push({ x: 905, y: 502, r: 66, alpha: 0.7 }, { x: 905, y: 502, r: 104, alpha: 0.4 });
  } else if (name === 'wait') {
    // The quiet part: bobber out in the Reed Shallows, shadows cruising.
    s.clock = 8.2; s.spot = SPOTS[0]; s.phase = 'waiting';
    s.bobber = { x: 952, y: 512 };
    s.message = 'A shadow circles the bobber… wait for the !';
    s.ripples.push({ x: 952, y: 520, r: 30, alpha: 0.65 }, { x: 952, y: 520, r: 54, alpha: 0.38 });
  } else if (name === 'catch') {
    // The card: an Ember Koi, and the log behind it worth reading.
    s.clock = 7.1; s.spot = SPOTS[2]; s.poolUnlocked = true; s.phase = 'caught';
    const koi = { species: byId('koi'), kg: 3.62, coins: 168, trophy: true };
    recordCatch(s, koi);
    s.bobber = { x: 760, y: 520 };
    s.message = '';
  } else if (name === 'shop') {
    // Evening at the Lantern Pool, shop open, basket ready to sell.
    s.clock = 20.9; s.spot = SPOTS[2]; s.poolUnlocked = true; s.phase = 'aim';
    s.overlay = 'shop'; s.shopIndex = 5;
    s.message = '';
  }
  return s;
}
