// Dawnlight Pier — the cast-by-cast loop.
// Phases: aim → charging → flying → waiting → bite → reeling → caught.
// Reading the water matters: nibbles are not bites, a running fish must be
// given line, and the hour decides who is feeding.

import { SPOTS, BAITS } from './config.js';
import { makeRandom, clamp, lerp } from './random.js';
import { newDay, rollFish, recordCatch, sellBasket, buyRow, shopRows, advanceClock, seedShadows, bait, rod, tensionLimit } from './world.js';
import { draw } from './render.js';
import { makeInput } from './input.js';
import { sfx } from './audio.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('water');
const ctx = canvas.getContext('2d');
const params = new URLSearchParams(location.search);
const seed = Number(params.get('seed')) || 20261214;
const s = newDay(makeRandom(seed));
s.tension = 0;
s.shopIndex = 0;
seedShadows(s);
const input = makeInput(canvas);

let biteTimer = 0;      // seconds until the next nibble or the real bite
let nibblesLeft = 0;
let biteWindow = 0;     // seconds left to strike
let phaseTimer = 0;
let reelClickAt = 0;
let strainAt = 0;

function say(text) { s.message = text; s.messageAt = s.time; }

function splashAt(x, y, count, power = 1) {
  for (let i = 0; i < count; i++) {
    s.splashes.push({
      x: x + s.rng.range(-16, 16), y: y - s.rng.range(0, 8),
      vx: s.rng.range(-70, 70) * power, vy: s.rng.range(-190, -60) * power,
      r: s.rng.range(1.8, 4.2), alpha: 0.9,
    });
  }
  s.ripples.push({ x, y: y + 8, r: 12, alpha: 0.75 });
}

function startCast() {
  if (s.baitStock[bait(s).id] <= 0) {
    say(`Out of ${bait(s).name} — press Q for another bait, B for the shop.`);
    sfx.denied();
    return;
  }
  s.phase = 'charging';
  s.power = 0;
}

function releaseCast() {
  const reach = rod(s).cast;
  const targetX = lerp(520, 1230, clamp(s.power, 0.08, 1) * reach);
  const targetY = 452 + (targetX - 480) * 0.17;
  s.baitStock[bait(s).id] -= 1;
  s.casts += 1;
  s.bobber = { x: s.rodTip.x, y: s.rodTip.y, tx: targetX, ty: targetY, t: 0 };
  s.phase = 'flying';
  sfx.cast();
  say('');
}

function landBobber() {
  const b = s.bobber;
  b.x = b.tx; b.y = b.ty;
  s.phase = 'waiting';
  splashAt(b.x, b.y, 14, 0.8);
  sfx.splash(false);
  const depth01 = clamp((b.x - 520) / 710, 0, 1);
  s.pendingFish = rollFish(s, depth01);
  // Wary fish inspect longer; the right bait shortens the wait.
  const wary = s.pendingFish.species.wary;
  nibblesLeft = s.rng.int(0, 2) + (wary > 0.7 ? 1 : 0);
  biteTimer = s.rng.range(1.6, 3.4) + wary * 2.2;
  say(depth01 > 0.62 ? 'Deep water. Something heavy could be down there…' : 'The bobber settles. Watch it, not the sky.');
}

function strike() {
  const f = s.pendingFish;
  f.x = s.bobber.x; f.y = s.bobber.y + 6; f.vy = -60;
  f.distance = clamp((s.bobber.x - 430) / 800, 0.18, 1);
  f.dir = s.rng.chance(0.5) ? 1 : -1;
  f.runTimer = s.rng.range(0.7, 1.6);
  s.fish = f;
  s.tension = 34;
  s.phase = 'reeling';
  splashAt(f.x, f.y, 26, 1.25);
  sfx.splash(true);
  say(`Hooked! A ${f.species.name} — hold to reel, ease off when it runs.`);
}

function missBite(reason) {
  s.phase = 'aim'; s.bobber = null; s.fish = null; s.power = 0;
  s.escapedCount += 1;
  const newDawn = advanceClock(s);
  say(newDawn ? `Dawn, day ${s.day}. ${reason}` : reason);
}

function landFish() {
  const entry = recordCatch(s, s.fish);
  splashAt(430, 470, 30, 1.3);
  sfx.landed();
  s.phase = 'caught';
  phaseTimer = 3.6;
  s.fish = null; s.bobber = null; s.power = 0; s.tension = 0;
  advanceClock(s);
  say('');
  return entry;
}

function snapLine() {
  sfx.snap();
  splashAt(s.fish.x, s.fish.y, 20, 1.1);
  missBite(`The line sang, then snapped. The ${s.pendingFish.species.name} keeps your ${bait(s).name.toLowerCase()}.`);
}

function updateReeling(dt) {
  const f = s.fish;
  f.runTimer -= dt;
  if (f.runTimer <= 0) {
    f.surging = !f.surging && f.stamina > f.maxStamina * 0.18;
    f.runTimer = f.surging ? s.rng.range(0.8, 1.7) : s.rng.range(0.9, 2.0);
    if (f.surging && s.rng.chance(0.45)) f.dir *= -1;
  }
  const reeling = input.handDown;
  const lean = input.lean();
  const countered = lean !== 0 && lean !== f.dir; // leaning against the run
  const surgePull = f.surging ? f.species.surge * (countered ? 34 : 58) : 9;
  if (reeling) {
    s.tension += (surgePull + 26) * dt;
    f.distance -= dt * 0.16 * rod(s).reel * (f.surging ? 0.25 : 1);
    f.stamina -= dt * (f.surging ? 0.05 : 0.16);
    if (s.time - reelClickAt > 0.09) { sfx.reelClick(); reelClickAt = s.time; }
  } else {
    s.tension -= 64 * dt;
    if (f.surging) f.distance += dt * 0.11 * f.species.surge;
    f.stamina -= dt * 0.035;
  }
  if (countered && f.surging) f.stamina -= dt * 0.1;
  s.tension = clamp(s.tension, 4, 140);
  if (s.tension > tensionLimit(s) * 0.82 && s.time - strainAt > 0.5) { sfx.strain(); strainAt = s.time; }
  if (s.tension >= tensionLimit(s)) return snapLine();
  if (f.distance > 1.12) return missBite('It ran for the reeds and shook the hook. Gone.');
  // The fish shows itself at the surface, nearer as distance closes.
  const targetX = lerp(452, 1180, clamp(f.distance, 0, 1));
  f.x += (targetX - f.x) * Math.min(1, dt * 3.2) + f.dir * (f.surging ? 46 : 10) * dt;
  f.x = clamp(f.x, 420, 1240);
  const surfaceY = 452 + (f.x - 480) * 0.17;
  f.vy += (f.surging ? -260 : 420) * dt;
  f.y += f.vy * dt;
  if (f.y > surfaceY + 16) { f.y = surfaceY + 16; f.vy = f.surging ? -150 : -40; splashAt(f.x, surfaceY, 8, 0.8); }
  if (f.y < surfaceY - 74) f.vy += 900 * dt;
  if (f.distance <= 0.04 || f.stamina <= 0) {
    if (f.stamina <= 0 && f.distance > 0.3) f.distance = Math.max(0.04, f.distance - dt * 0.5);
    else return landFish();
  }
}

function handlePress(code) {
  sfx.unlock();
  if (code === 'KeyM') { say(sfx.toggleMute() ? 'The pier goes quiet. [M] for sound.' : 'Sound on.'); return; }
  if (s.overlay) {
    if (code === 'Escape' || code === 'KeyL' || code === 'KeyB' || code === 'KeyH') { s.overlay = null; return; }
    if (s.overlay === 'shop') {
      const rows = shopRows(s);
      if (code === 'ArrowUp') s.shopIndex = (s.shopIndex + rows.length - 1) % rows.length;
      if (code === 'ArrowDown') s.shopIndex = (s.shopIndex + 1) % rows.length;
      if (code >= 'Digit1' && code <= 'Digit7') s.shopIndex = Math.min(rows.length - 1, Number(code.slice(5)) - 1);
      if (code === 'Enter' || code === 'Space') {
        const result = buyRow(s, rows[s.shopIndex]);
        say(result);
        if (result.startsWith('Bought')) sfx.buy(); else sfx.denied();
      }
      if (code === 'KeyS') sellAll();
    }
    if (s.overlay === 'log' && code === 'KeyS') sellAll();
    return;
  }
  if (code === 'KeyL') { s.overlay = 'log'; return; }
  if (code === 'KeyB') { s.overlay = 'shop'; s.shopIndex = 0; return; }
  if (code === 'KeyH') { s.overlay = 'help'; return; }
  if (code === 'KeyS') { sellAll(); return; }
  if (code === 'KeyQ' && (s.phase === 'aim' || s.phase === 'caught')) {
    s.baitIndex = (s.baitIndex + 1) % BAITS.length;
    say(`Bait: ${bait(s).name} — ${bait(s).blurb.toLowerCase()}.`);
    return;
  }
  if ((code === 'Digit1' || code === 'Digit2' || code === 'Digit3') && s.phase === 'aim') {
    const spot = SPOTS[Number(code.slice(5)) - 1];
    if (spot.id === 'pool' && !s.poolUnlocked) { say('The Lantern Pool needs a permit — 120c in the shop [B].'); sfx.denied(); return; }
    s.spot = spot;
    seedShadows(s);
    say(`${spot.name}, ${spot.depth} deep. ${spot.blurb}`);
    return;
  }
  if (code === 'Hand' || code === 'Space') {
    if (s.phase === 'aim') startCast();
    else if (s.phase === 'bite') strike();
    else if (s.phase === 'caught') { s.phase = 'aim'; say('Again. The water owes you nothing, and gives anyway.'); }
  }
  if (code === 'HandUp' && s.phase === 'charging') releaseCast();
}

function sellAll() {
  const value = sellBasket(s);
  if (value > 0) { say(`Sold the basket for ${value}c. The shopkeeper nods, once.`); sfx.coin(); }
  else { say('The basket is empty. Fish first, fortune later.'); sfx.denied(); }
}

function update(dt) {
  s.time += dt;
  for (const code of input.drainPressed()) handlePress(code);
  for (const sh of s.shadows) {
    sh.x += sh.speed * dt;
    if (sh.x > 1260) sh.x = 420;
    if (sh.x < 400) sh.x = 1240;
  }
  for (const r of s.ripples) { r.r += dt * 46; r.alpha -= dt * 0.55; }
  s.ripples = s.ripples.filter((r) => r.alpha > 0.02);
  for (const p of s.splashes) {
    p.x += (p.vx || 0) * dt; p.y += (p.vy || 0) * dt;
    p.vy = (p.vy || 0) + 620 * dt; p.alpha -= dt * 1.5;
  }
  s.splashes = s.splashes.filter((p) => p.alpha > 0.03);
  if (s.overlay) return;

  if (s.phase === 'aim') {
    const lean = input.lean();
    if (lean) s.aimX = clamp(s.aimX + lean * 420 * dt, 500, 1220);
    else s.aimX = clamp(input.mouseX, 500, 1220);
    s.power = clamp((s.aimX - 500) / 720, 0.06, 1) * 0.55;
  } else if (s.phase === 'charging') {
    s.power = clamp(s.power + dt * 0.85, 0, 1);
    if (s.power >= 1) releaseCast(); // a full arm throws itself
  } else if (s.phase === 'flying') {
    const b = s.bobber;
    b.t += dt / 0.85;
    const t = Math.min(1, b.t);
    b.x = lerp(s.rodTip.x, b.tx, t);
    b.y = lerp(s.rodTip.y, b.ty, t) - Math.sin(t * Math.PI) * 190;
    if (t >= 1) landBobber();
  } else if (s.phase === 'waiting') {
    s.bobber.y = s.bobber.ty + Math.sin(s.time * 2.2) * 3;
    biteTimer -= dt;
    if (biteTimer <= 0) {
      if (nibblesLeft > 0) {
        nibblesLeft -= 1;
        biteTimer = s.rng.range(0.9, 2.0);
        s.bobber.y += 7;
        s.ripples.push({ x: s.bobber.x, y: s.bobber.ty + 6, r: 10, alpha: 0.7 });
        sfx.nibble();
        say('A nibble… not yet. Wait for the !');
      } else {
        s.phase = 'bite';
        biteWindow = clamp(1.0 - s.pendingFish.species.wary * 0.38, 0.55, 1.0);
        s.bobber.y += 16;
        splashAt(s.bobber.x, s.bobber.ty, 12, 0.9);
        sfx.bite();
        say('');
      }
    }
  } else if (s.phase === 'bite') {
    biteWindow -= dt;
    s.bobber.y = s.bobber.ty + 14 + Math.sin(s.time * 16) * 4;
    if (biteWindow <= 0) missBite('Too slow — it felt the hook and left. Strike on the !');
  } else if (s.phase === 'reeling') {
    updateReeling(dt);
  } else if (s.phase === 'caught') {
    phaseTimer -= dt;
    if (phaseTimer <= 0) { s.phase = 'aim'; say('Cast again, or [L] admire the log, [B] visit the shop.'); }
  }
}

// Screenshot scenes freeze the day at a staged moment; the game still draws
// itself, so the picture is a real render of this exact code.
const shot = params.get('shot');
if (shot) {
  stageShot(s, shot);
  draw(ctx, s);
  window.__shotReady = true;
} else {
  let last = performance.now();
  const frame = (now) => {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    update(dt);
    draw(ctx, s);
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
}
