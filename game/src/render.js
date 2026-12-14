// Painting Dawnlight Pier: sky by the hour, water, the pier, the angler,
// the line, the fish, and every panel (log, shop, catch card).
// Pure canvas 2D, no images: every shape is drawn from the species data.

import { VIEW, RARITY_COLOR } from './config.js';
import { clamp, lerp } from './random.js';
import { clockLabel, basketValue, basketCount, bait, rod, line as lineGear, shopRows } from './world.js';

const { w: W, h: H, horizon } = VIEW;
export const ROD_TIP = { x: 318, y: 252 };
export const ANGLER = { x: 238, y: 452 };

// Sky palettes keyed by hour; the scene lerps between neighbouring keys so
// dawn, noon, dusk and lamplight all feel like the same pier.
const SKY = [
  [5.5, '#2c3e5e', '#e8906a', '#f7c489', '#1d4e66'],
  [8, '#7fb2d9', '#cfe4ee', '#fff3d6', '#2e7d86'],
  [13, '#6fa8d8', '#d8ecf4', '#ffffff', '#2a7f8f'],
  [18, '#5d7fb0', '#e8b07d', '#ffd9a0', '#256b7d'],
  [20.5, '#33355e', '#b45a6e', '#f0a56e', '#1d4e66'],
  [23.5, '#141c33', '#2c3a5e', '#e8ecf4', '#16324a'],
];

function hexRgb(hex) {
  const n = parseInt(hex.slice(1), 16);
  return [n >> 16 & 255, n >> 8 & 255, n & 255];
}
function mix(a, b, t) {
  const A = hexRgb(a), B = hexRgb(b);
  return `rgb(${A.map((v, i) => Math.round(lerp(v, B[i], t))).join(',')})`;
}
function skyAt(clock) {
  for (let i = 0; i < SKY.length - 1; i++) {
    const [h0, ...c0] = SKY[i], [h1, ...c1] = SKY[i + 1];
    if (clock >= h0 && clock <= h1) {
      const t = (clock - h0) / (h1 - h0);
      return c0.map((c, j) => mix(c, c1[j], t));
    }
  }
  return SKY[SKY.length - 1].slice(1);
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function panel(ctx, x, y, w, h, title) {
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,.45)'; ctx.shadowBlur = 24; ctx.shadowOffsetY = 8;
  roundRect(ctx, x, y, w, h, 16);
  ctx.fillStyle = 'rgba(18,30,46,.92)'; ctx.fill();
  ctx.restore();
  roundRect(ctx, x, y, w, h, 16);
  ctx.strokeStyle = 'rgba(255,217,138,.55)'; ctx.lineWidth = 2; ctx.stroke();
  ctx.fillStyle = '#ffd98a';
  ctx.font = '700 30px Georgia, serif'; ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
  ctx.fillText(title, x + 28, y + 46);
  ctx.strokeStyle = 'rgba(255,217,138,.3)'; ctx.lineWidth = 1;
  ctx.beginPath(); ctx.moveTo(x + 28, y + 60); ctx.lineTo(x + w - 28, y + 60); ctx.stroke();
}

// One fish, drawn from its species: body depth by shape, stripes, fins,
// a forked tail that beats with `wiggle`, and an eye that knows.
export function drawFish(ctx, x, y, len, species, flip = 1, wiggle = 0, alpha = 1) {
  const depth = species.shape === 'deep' ? 0.52 : species.shape === 'long' ? 0.26 : 0.36;
  const hgt = len * depth;
  const bend = Math.sin(wiggle) * len * 0.06;
  ctx.save();
  ctx.translate(x, y); ctx.scale(flip, 1); ctx.globalAlpha = alpha;
  // tail
  ctx.fillStyle = species.fin;
  ctx.beginPath();
  ctx.moveTo(-len * 0.42, bend * 0.4);
  ctx.quadraticCurveTo(-len * 0.68, -hgt * 0.62 + bend, -len * 0.62, bend);
  ctx.quadraticCurveTo(-len * 0.68, hgt * 0.62 + bend, -len * 0.42, bend * 0.4);
  ctx.fill();
  // body
  const grad = ctx.createLinearGradient(0, -hgt / 2, 0, hgt / 2);
  grad.addColorStop(0, species.body); grad.addColorStop(0.62, species.body); grad.addColorStop(1, species.belly);
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.moveTo(-len * 0.46, bend * 0.4);
  ctx.quadraticCurveTo(-len * 0.1, -hgt * 0.58, len * 0.3, -hgt * 0.34);
  ctx.quadraticCurveTo(len * 0.52, -hgt * 0.1, len * 0.5, 0);
  ctx.quadraticCurveTo(len * 0.52, hgt * 0.14, len * 0.3, hgt * 0.36);
  ctx.quadraticCurveTo(-len * 0.1, hgt * 0.58, -len * 0.46, bend * 0.4);
  ctx.fill();
  // stripes clipped to the body
  ctx.save(); ctx.clip();
  ctx.fillStyle = species.stripe; ctx.globalAlpha = alpha * 0.5;
  const stripes = species.shape === 'long' ? 7 : 4;
  for (let i = 0; i < stripes; i++) {
    const sx = -len * 0.34 + i * (len * 0.72 / stripes);
    ctx.beginPath();
    ctx.ellipse(sx, 0, len * 0.035, hgt * 0.52, 0.25, 0, Math.PI * 2);
    ctx.fill();
  }
  if (species.id === 'koi') { // ember patches
    ctx.globalAlpha = alpha * 0.9; ctx.fillStyle = species.stripe;
    for (const [px, py, pr] of [[-0.18, -0.1, 0.16], [0.08, 0.12, 0.2], [0.3, -0.14, 0.12]]) {
      ctx.beginPath(); ctx.ellipse(len * px, hgt * py, len * pr, hgt * pr * 0.9, 0.4, 0, Math.PI * 2); ctx.fill();
    }
  }
  ctx.restore();
  // dorsal + pectoral fins
  ctx.fillStyle = species.fin; ctx.globalAlpha = alpha;
  ctx.beginPath();
  ctx.moveTo(-len * 0.12, -hgt * 0.44);
  ctx.quadraticCurveTo(len * 0.05, -hgt * 0.78, len * 0.2, -hgt * 0.4);
  ctx.quadraticCurveTo(len * 0.02, -hgt * 0.34, -len * 0.12, -hgt * 0.44);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(len * 0.16, hgt * 0.3, len * 0.13, hgt * 0.16, 0.7 + Math.sin(wiggle * 1.4) * 0.25, 0, Math.PI * 2);
  ctx.fill();
  // gill + eye + mouth
  ctx.strokeStyle = species.stripe; ctx.lineWidth = Math.max(1.5, len * 0.012);
  ctx.beginPath(); ctx.arc(len * 0.28, 0, hgt * 0.34, -1.1, 1.1); ctx.stroke();
  ctx.fillStyle = '#14202c';
  ctx.beginPath(); ctx.arc(len * 0.37, -hgt * 0.12, Math.max(2.4, len * 0.028), 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,.9)';
  ctx.beginPath(); ctx.arc(len * 0.38, -hgt * 0.15, Math.max(1, len * 0.01), 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = species.stripe;
  ctx.beginPath(); ctx.arc(len * 0.47, hgt * 0.06, len * 0.045, 0.4, 2.4); ctx.stroke();
  if (species.id === 'catfish') { // whiskers
    ctx.lineWidth = Math.max(1.5, len * 0.01);
    for (const s of [-1, 1]) {
      ctx.beginPath(); ctx.moveTo(len * 0.46, hgt * 0.05 * s);
      ctx.quadraticCurveTo(len * 0.62, hgt * 0.22 * s, len * 0.7, hgt * 0.1 * s); ctx.stroke();
    }
  }
  ctx.restore();
}

function drawSky(ctx, s) {
  const [top, low, glow, water] = skyAt(s.clock);
  const grad = ctx.createLinearGradient(0, 0, 0, horizon + 40);
  grad.addColorStop(0, top); grad.addColorStop(0.78, low); grad.addColorStop(1, glow);
  ctx.fillStyle = grad; ctx.fillRect(0, 0, W, horizon + 2);
  // sun or moon travelling the day arc
  const dayT = clamp((s.clock - 5.5) / 18, 0, 1);
  const sunX = lerp(180, 1120, dayT);
  const sunY = horizon - 30 - Math.sin(dayT * Math.PI) * 190;
  const night = s.clock > 20.2 || s.clock < 6;
  const halo = ctx.createRadialGradient(sunX, sunY, 4, sunX, sunY, 150);
  halo.addColorStop(0, night ? 'rgba(232,236,244,.85)' : 'rgba(255,214,140,.95)');
  halo.addColorStop(0.25, night ? 'rgba(200,210,235,.28)' : 'rgba(255,180,100,.4)');
  halo.addColorStop(1, 'rgba(255,180,100,0)');
  ctx.fillStyle = halo; ctx.fillRect(sunX - 160, sunY - 160, 320, 320);
  ctx.fillStyle = night ? '#eef1f8' : '#fff0c4';
  ctx.beginPath(); ctx.arc(sunX, sunY, night ? 24 : 34, 0, Math.PI * 2); ctx.fill();
  if (night) { // stars
    ctx.fillStyle = 'rgba(255,255,255,.8)';
    for (let i = 0; i < 70; i++) {
      const x = (i * 173.3) % W, y = (i * 97.7) % 210;
      ctx.globalAlpha = 0.35 + 0.6 * Math.abs(Math.sin(s.time * 0.7 + i));
      ctx.fillRect(x, y, 2, 2);
    }
    ctx.globalAlpha = 1;
  }
  // gulls working the morning shift
  ctx.strokeStyle = 'rgba(30,48,66,.65)'; ctx.lineWidth = 2.6; ctx.lineCap = 'round';
  for (let i = 0; i < 4; i++) {
    const gx = ((i * 290 + s.time * 17) % (W + 160)) - 80;
    const gy = 96 + i * 30 + Math.sin(s.time * 1.7 + i * 2) * 7;
    const flap = Math.sin(s.time * 7 + i * 1.6) * 6;
    ctx.beginPath();
    ctx.moveTo(gx - 15, gy + flap); ctx.quadraticCurveTo(gx - 5, gy - 5, gx, gy);
    ctx.quadraticCurveTo(gx + 5, gy - 5, gx + 15, gy + flap);
    ctx.stroke();
  }
  // clouds drifting
  ctx.fillStyle = 'rgba(255,250,240,.5)';
  for (let i = 0; i < 5; i++) {
    const cx = ((i * 330 + s.time * (4 + i)) % (W + 260)) - 130;
    const cy = 52 + i * 34;
    for (const [dx, dy, r] of [[0, 0, 34], [38, 6, 26], [-40, 8, 24], [12, -12, 24]]) {
      ctx.beginPath(); ctx.ellipse(cx + dx, cy + dy, r * 1.7, r * 0.52, 0, 0, Math.PI * 2); ctx.fill();
    }
  }
  // far hills + a lighthouse that minds its own business
  ctx.fillStyle = 'rgba(38,62,84,.55)';
  ctx.beginPath(); ctx.moveTo(0, horizon);
  for (let x = 0; x <= W; x += 80) ctx.lineTo(x, horizon - 26 - 34 * Math.abs(Math.sin(x * 0.004 + 1.2)));
  ctx.lineTo(W, horizon); ctx.closePath(); ctx.fill();
  ctx.fillStyle = 'rgba(24,44,62,.8)';
  ctx.beginPath(); ctx.moveTo(0, horizon);
  for (let x = 0; x <= W; x += 80) ctx.lineTo(x, horizon - 8 - 18 * Math.abs(Math.sin(x * 0.006 + 4)));
  ctx.lineTo(W, horizon); ctx.closePath(); ctx.fill();
  ctx.save(); ctx.translate(1152, horizon - 62);
  ctx.fillStyle = '#e8e2d4'; ctx.fillRect(-9, 0, 18, 62);
  ctx.fillStyle = '#c33d1c'; ctx.fillRect(-9, 12, 18, 12); ctx.fillRect(-9, 36, 18, 12);
  ctx.fillStyle = '#22344a'; ctx.fillRect(-12, -12, 24, 12);
  ctx.fillStyle = night || s.clock > 18.5 ? '#ffe9a8' : '#fff6da';
  ctx.beginPath(); ctx.arc(0, -6, 5, 0, Math.PI * 2); ctx.fill();
  if (night) {
    const beam = ctx.createLinearGradient(0, 0, -320, 30);
    beam.addColorStop(0, 'rgba(255,233,168,.4)'); beam.addColorStop(1, 'rgba(255,233,168,0)');
    ctx.fillStyle = beam;
    ctx.beginPath(); ctx.moveTo(0, -6); ctx.lineTo(-330, -34); ctx.lineTo(-330, 44); ctx.closePath(); ctx.fill();
  }
  ctx.restore();
  return water;
}

function drawWater(ctx, s, waterColor) {
  const grad = ctx.createLinearGradient(0, horizon, 0, H);
  grad.addColorStop(0, waterColor);
  grad.addColorStop(0.35, mix(waterColor.startsWith('#') ? waterColor : '#256b7d', '#123a52', 0.45));
  grad.addColorStop(1, '#0d2c42');
  ctx.fillStyle = grad; ctx.fillRect(0, horizon, W, H - horizon);
  // sun glitter path
  const dayT = clamp((s.clock - 5.5) / 18, 0, 1);
  const sunX = lerp(180, 1120, dayT);
  for (let i = 0; i < 90; i++) {
    const y = horizon + 8 + (i * 37.3) % (H - horizon - 30);
    const spread = 30 + (y - horizon) * 0.55;
    const x = sunX + Math.sin(i * 12.9898) * spread + Math.sin(s.time * 1.6 + i * 2.1) * 9;
    const len = 14 + (y - horizon) * 0.16 * (0.5 + 0.5 * Math.sin(i * 7.7 + s.time * 2));
    ctx.strokeStyle = `rgba(255,226,160,${0.1 + 0.3 * (1 - (y - horizon) / (H - horizon))})`;
    ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.moveTo(x - len / 2, y); ctx.lineTo(x + len / 2, y); ctx.stroke();
  }
  // gentle wave strokes
  ctx.lineWidth = 2;
  for (let row = 0; row < 9; row++) {
    const y = horizon + 26 + row * 44;
    ctx.strokeStyle = `rgba(190,230,240,${0.16 - row * 0.012})`;
    ctx.beginPath();
    for (let x = 300; x <= W; x += 26) {
      const yy = y + Math.sin(x * 0.02 + s.time * 1.3 + row * 1.7) * 3;
      if (x === 300) ctx.moveTo(x, yy); else ctx.lineTo(x, yy);
    }
    ctx.stroke();
  }
  // ambient fish shadows cruising under the surface
  for (const sh of s.shadows) {
    const flip = sh.speed > 0 ? 1 : -1;
    ctx.save();
    ctx.translate(sh.x, sh.y + Math.sin(s.time * 1.4 + sh.phase) * 5);
    ctx.scale(flip, 1);
    ctx.fillStyle = 'rgba(10,34,52,.4)';
    ctx.beginPath();
    ctx.ellipse(0, 0, sh.len / 2, sh.len * 0.13, 0, 0, Math.PI * 2);
    ctx.moveTo(-sh.len / 2, 0);
    ctx.lineTo(-sh.len * 0.72, -sh.len * 0.16 + Math.sin(s.time * 6 + sh.phase) * 4);
    ctx.lineTo(-sh.len * 0.72, sh.len * 0.16 - Math.sin(s.time * 6 + sh.phase) * 4);
    ctx.closePath(); ctx.fill();
    ctx.restore();
  }
  // ripples and splashes
  for (const r of s.ripples) {
    ctx.strokeStyle = `rgba(220,244,250,${r.alpha})`; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.ellipse(r.x, r.y, r.r, r.r * 0.32, 0, 0, Math.PI * 2); ctx.stroke();
  }
  for (const p of s.splashes) {
    ctx.fillStyle = `rgba(235,250,255,${p.alpha})`;
    ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.fill();
  }
}

function drawSpotDressing(ctx, s) {
  if (s.spot.id === 'reed') {
    for (let i = 0; i < 26; i++) {
      const x = 1050 + (i * 37) % 220, base = 700, hgt = 150 + (i * 53) % 130;
      const sway = Math.sin(s.time * 1.2 + i) * 7;
      ctx.strokeStyle = i % 3 ? '#3f7a4e' : '#57915c'; ctx.lineWidth = 5;
      ctx.beginPath(); ctx.moveTo(x, base);
      ctx.quadraticCurveTo(x + sway * 0.4, base - hgt * 0.6, x + sway, base - hgt); ctx.stroke();
      ctx.fillStyle = '#7a5230';
      ctx.beginPath(); ctx.ellipse(x + sway, base - hgt - 12, 6, 20, sway * 0.02, 0, Math.PI * 2); ctx.fill();
    }
  } else if (s.spot.id === 'jetty') {
    ctx.fillStyle = '#5a6672';
    for (const [x, y, r] of [[1010, 668, 74], [1110, 692, 92], [1210, 664, 80], [940, 700, 60]]) {
      ctx.beginPath(); ctx.ellipse(x, y, r, r * 0.52, 0, Math.PI, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#6d7a86';
      ctx.beginPath(); ctx.ellipse(x - r * 0.25, y - r * 0.3, r * 0.55, r * 0.26, -0.3, Math.PI, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#5a6672';
    }
  } else { // lantern pool: lamps on posts, reflections in the deep
    for (const x of [980, 1120, 1240]) {
      ctx.strokeStyle = '#2c2620'; ctx.lineWidth = 7;
      ctx.beginPath(); ctx.moveTo(x, 712); ctx.lineTo(x, 512); ctx.stroke();
      const glow = ctx.createRadialGradient(x, 492, 2, x, 492, 74);
      glow.addColorStop(0, 'rgba(255,214,140,.95)'); glow.addColorStop(1, 'rgba(255,180,90,0)');
      ctx.fillStyle = glow; ctx.fillRect(x - 80, 412, 160, 160);
      ctx.fillStyle = '#ffe2a0'; roundRect(ctx, x - 13, 472, 26, 40, 7); ctx.fill();
      ctx.strokeStyle = '#2c2620'; ctx.lineWidth = 3; roundRect(ctx, x - 13, 472, 26, 40, 7); ctx.stroke();
      for (let i = 0; i < 7; i++) {
        const y = 530 + i * 26;
        ctx.strokeStyle = `rgba(255,206,130,${0.4 - i * 0.045})`; ctx.lineWidth = 3.4;
        const wob = Math.sin(s.time * 2 + i * 1.8 + x) * 8;
        ctx.beginPath(); ctx.moveTo(x - 18 + wob, y); ctx.lineTo(x + 18 + wob, y); ctx.stroke();
      }
    }
  }
}

function drawPierAndAngler(ctx, s) {
  // posts into the water
  ctx.fillStyle = '#4a3826';
  for (const x of [40, 150, 262, 348]) ctx.fillRect(x, 452, 20, 210);
  ctx.fillStyle = 'rgba(10,34,52,.35)';
  for (const x of [40, 150, 262, 348]) ctx.fillRect(x - 4, 560, 28, 110);
  // planks
  for (let i = 0; i < 7; i++) {
    const y = 438 + i * 17;
    ctx.fillStyle = i % 2 ? '#8a6a44' : '#7c5e3c';
    ctx.fillRect(0, y, 400 - i * 6, 15);
    ctx.fillStyle = 'rgba(0,0,0,.18)'; ctx.fillRect(0, y + 13, 400 - i * 6, 2);
  }
  ctx.fillStyle = '#6b4f30'; ctx.fillRect(0, 430, 404, 10);
  // crate + bucket with the day's basket
  ctx.fillStyle = '#9a7648'; ctx.fillRect(52, 372, 74, 60);
  ctx.strokeStyle = '#6b4f30'; ctx.lineWidth = 4; ctx.strokeRect(52, 372, 74, 60);
  ctx.beginPath(); ctx.moveTo(52, 402); ctx.lineTo(126, 402); ctx.stroke();
  ctx.fillStyle = '#b0483a';
  ctx.beginPath(); ctx.moveTo(146, 386); ctx.lineTo(196, 386); ctx.lineTo(188, 434); ctx.lineTo(154, 434); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#7fb8c9'; ctx.beginPath(); ctx.ellipse(171, 388, 25, 6, 0, 0, Math.PI * 2); ctx.fill();
  if (basketCount(s) > 0) { // a tail sticking out of the bucket
    ctx.save(); ctx.translate(176, 384); ctx.rotate(-0.7);
    ctx.fillStyle = '#d99a3d';
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(26, -14); ctx.lineTo(22, 4); ctx.lineTo(26, 18); ctx.closePath(); ctx.fill();
    ctx.restore();
  }
  // the angler: hat, coat, boots, and a rod that bends with the fight
  const bend = s.phase === 'reeling' ? clamp(s.tension / 130, 0, 1) * 46 : s.phase === 'charging' ? s.power * 26 : 6;
  const tip = { x: ROD_TIP.x + bend * 0.35, y: ROD_TIP.y + bend };
  s.rodTip = tip;
  ctx.strokeStyle = '#2e2a24'; ctx.lineWidth = 13; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(232, 368); ctx.lineTo(226, 430); ctx.stroke(); // legs
  ctx.beginPath(); ctx.moveTo(250, 368); ctx.lineTo(262, 430); ctx.stroke();
  ctx.fillStyle = '#31435c'; // coat
  ctx.beginPath();
  ctx.moveTo(214, 292); ctx.quadraticCurveTo(240, 278, 264, 292);
  ctx.lineTo(272, 376); ctx.quadraticCurveTo(240, 390, 208, 376); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#c96f4a'; ctx.fillRect(214, 348, 56, 9); // belt
  ctx.fillStyle = '#e8b98d'; // head
  ctx.beginPath(); ctx.arc(240, 262, 21, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#d9a441'; // straw hat
  ctx.beginPath(); ctx.ellipse(240, 248, 40, 9, -0.06, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.ellipse(240, 240, 22, 13, 0, Math.PI, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#b0483a'; ctx.fillRect(218, 244, 44, 6);
  // arms to the rod grip
  ctx.strokeStyle = '#31435c'; ctx.lineWidth = 12;
  ctx.beginPath(); ctx.moveTo(256, 306); ctx.quadraticCurveTo(282, 322, 292, 342); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(252, 318); ctx.quadraticCurveTo(272, 340, 282, 356); ctx.stroke();
  ctx.fillStyle = '#e8b98d';
  ctx.beginPath(); ctx.arc(293, 343, 8, 0, Math.PI * 2); ctx.fill();
  // rod
  ctx.strokeStyle = '#5a4630'; ctx.lineWidth = 6;
  ctx.beginPath(); ctx.moveTo(278, 366); ctx.lineTo(292, 343); ctx.stroke();
  ctx.strokeStyle = '#8a6a44'; ctx.lineWidth = 4.5;
  ctx.beginPath(); ctx.moveTo(292, 343);
  ctx.quadraticCurveTo(312, 296 + bend * 0.4, tip.x, tip.y); ctx.stroke();
  ctx.fillStyle = '#c9ccd2'; ctx.beginPath(); ctx.arc(286, 352, 9, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#5a6672'; ctx.beginPath(); ctx.arc(286, 352, 4, 0, Math.PI * 2); ctx.fill();
  return tip;
}

function drawLineAndBobber(ctx, s, tip) {
  const target = s.phase === 'reeling' && s.fish ? { x: s.fish.x, y: s.fish.y }
    : s.bobber ? { x: s.bobber.x, y: s.bobber.y } : null;
  if (!target) return;
  const taut = s.phase === 'reeling';
  const sag = taut ? clamp(26 - s.tension * 0.22, 2, 26) : 64;
  ctx.strokeStyle = taut && s.tension > 78 ? 'rgba(255,120,90,.95)' : 'rgba(240,248,250,.85)';
  ctx.lineWidth = taut ? 2.2 : 1.6;
  ctx.beginPath(); ctx.moveTo(tip.x, tip.y);
  ctx.quadraticCurveTo((tip.x + target.x) / 2, Math.max(tip.y, target.y) + sag - 60, target.x, target.y);
  ctx.stroke();
  if (s.bobber && s.phase !== 'reeling') {
    const b = s.bobber;
    ctx.fillStyle = '#e8e2d4'; ctx.beginPath(); ctx.arc(b.x, b.y, 9, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#c33d1c'; ctx.beginPath(); ctx.arc(b.x, b.y, 9, Math.PI, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#2c2620'; ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.moveTo(b.x, b.y - 9); ctx.lineTo(b.x, b.y - 22); ctx.stroke();
    ctx.fillStyle = '#ffd98a'; ctx.beginPath(); ctx.arc(b.x, b.y - 25, 4, 0, Math.PI * 2); ctx.fill();
  }
}

function drawHookedFish(ctx, s) {
  if (s.phase !== 'reeling' || !s.fish) return;
  const f = s.fish;
  const len = clamp(90 + f.kg * 26, 100, 300);
  const flip = f.dir > 0 ? 1 : -1;
  ctx.save();
  ctx.translate(f.x, f.y);
  ctx.rotate(clamp(f.vy * 0.0016, -0.5, 0.5) * flip);
  ctx.translate(-f.x, -f.y);
  drawFish(ctx, f.x, f.y, len, f.species, flip, s.time * (f.surging ? 17 : 10));
  ctx.restore();
  // hook sparkle at the mouth
  ctx.fillStyle = '#ffe9a8';
  ctx.beginPath(); ctx.arc(f.x + flip * len * 0.48, f.y + 4, 4.5, 0, Math.PI * 2); ctx.fill();
}

function drawHud(ctx, s) {
  ctx.save();
  roundRect(ctx, 18, 16, W - 36, 64, 14);
  ctx.fillStyle = 'rgba(14,26,40,.78)'; ctx.fill();
  ctx.strokeStyle = 'rgba(255,217,138,.4)'; ctx.lineWidth = 1.5; ctx.stroke();
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'left';
  ctx.fillStyle = '#ffd98a'; ctx.font = '700 29px Georgia, serif';
  ctx.fillText('Dawnlight Pier', 38, 49);
  ctx.fillStyle = '#f3e9d2'; ctx.font = '600 21px Georgia, serif';
  ctx.fillText(`Day ${s.day} · ${clockLabel(s.clock)}`, 292, 49);
  ctx.fillText(`${s.spot.name} (${s.spot.depth})`, 452, 49);
  ctx.textAlign = 'right';
  ctx.fillStyle = '#8fd0a8';
  ctx.fillText(`Caught ${s.caughtCount}`, 880, 49);
  ctx.fillStyle = '#f3e9d2';
  ctx.fillText(`Basket ${basketCount(s)} · ${basketValue(s)}c`, 1086, 49);
  ctx.fillStyle = '#ffd98a';
  ctx.fillText(`${s.coins}c`, W - 40, 49);
  ctx.restore();
  // bait + tackle strip, bottom left over the pier
  ctx.save();
  roundRect(ctx, 18, H - 58, 560, 42, 10);
  ctx.fillStyle = 'rgba(14,26,40,.72)'; ctx.fill();
  ctx.fillStyle = '#f3e9d2'; ctx.font = '600 19px Georgia, serif'; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
  ctx.fillText(`Bait: ${bait(s).name} ×${s.baitStock[bait(s).id]}  [Q]    ${rod(s).name} · ${lineGear(s).name}`, 34, H - 36);
  ctx.textAlign = 'right';
  ctx.fillText('[L] log   [B] shop   [H] help', W - 34, H - 36);
  ctx.restore();
}

function drawMeters(ctx, s) {
  if (s.phase === 'charging' || s.phase === 'aim') {
    const x = 470, y = H - 112, w = 340;
    ctx.fillStyle = 'rgba(14,26,40,.72)'; roundRect(ctx, x - 16, y - 34, w + 32, 66, 12); ctx.fill();
    ctx.fillStyle = '#f3e9d2'; ctx.font = '600 18px Georgia, serif'; ctx.textAlign = 'left';
    ctx.fillText(s.phase === 'charging' ? 'CAST POWER — release to throw' : 'Hold SPACE / mouse to cast', x, y - 12);
    roundRect(ctx, x, y, w, 18, 9); ctx.fillStyle = 'rgba(255,255,255,.16)'; ctx.fill();
    if (s.power > 0) {
      const grad = ctx.createLinearGradient(x, 0, x + w, 0);
      grad.addColorStop(0, '#8fd0a8'); grad.addColorStop(0.7, '#ffd98a'); grad.addColorStop(1, '#e86a4a');
      roundRect(ctx, x, y, w * clamp(s.power, 0, 1), 18, 9); ctx.fillStyle = grad; ctx.fill();
    }
    // aim marker on the water
    if (s.phase === 'aim') {
      ctx.strokeStyle = 'rgba(255,217,138,.85)'; ctx.lineWidth = 2.4;
      ctx.beginPath(); ctx.ellipse(s.aimX, 470 + (s.aimX - 480) * 0.16, 34, 11, 0, 0, Math.PI * 2); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(s.aimX - 12, 470 + (s.aimX - 480) * 0.16); ctx.lineTo(s.aimX + 12, 470 + (s.aimX - 480) * 0.16); ctx.stroke();
    }
  }
  if (s.phase === 'reeling' && s.fish) {
    const x = 400, y = 104, w = 480;
    ctx.fillStyle = 'rgba(14,26,40,.8)'; roundRect(ctx, x - 18, y - 40, w + 36, 104, 14); ctx.fill();
    ctx.strokeStyle = 'rgba(255,217,138,.4)'; ctx.stroke();
    ctx.fillStyle = '#ffd98a'; ctx.font = '700 22px Georgia, serif'; ctx.textAlign = 'left';
    ctx.fillText(`${s.fish.species.name} · ${s.fish.kg.toFixed(2)} kg`, x, y - 14);
    ctx.textAlign = 'right'; ctx.fillStyle = '#f3e9d2'; ctx.font = '600 19px Georgia, serif';
    ctx.fillText(s.fish.surging ? 'IT RUNS — ease off!' : 'Hold to reel', x + w, y - 14);
    // tension
    ctx.textAlign = 'left'; ctx.font = '600 16px Georgia, serif'; ctx.fillStyle = '#cdbd97';
    ctx.fillText('LINE TENSION', x, y + 14);
    roundRect(ctx, x + 128, y + 2, w - 128, 16, 8); ctx.fillStyle = 'rgba(255,255,255,.15)'; ctx.fill();
    const t01 = clamp(s.tension / 115, 0, 1);
    const grad = ctx.createLinearGradient(x, 0, x + w, 0);
    grad.addColorStop(0, '#8fd0a8'); grad.addColorStop(0.62, '#ffd98a'); grad.addColorStop(0.85, '#e86a4a'); grad.addColorStop(1, '#c33d1c');
    roundRect(ctx, x + 128, y + 2, (w - 128) * t01, 16, 8); ctx.fillStyle = grad; ctx.fill();
    ctx.fillStyle = '#fff'; ctx.fillRect(x + 128 + (w - 128) * (100 / 115) - 1.5, y, 3, 20);
    // fish stamina
    ctx.fillStyle = '#cdbd97'; ctx.fillText('FISH STAMINA', x, y + 42);
    roundRect(ctx, x + 128, y + 30, w - 128, 14, 7); ctx.fillStyle = 'rgba(255,255,255,.15)'; ctx.fill();
    roundRect(ctx, x + 128, y + 30, (w - 128) * clamp(s.fish.stamina / s.fish.maxStamina, 0, 1), 14, 7);
    ctx.fillStyle = '#7fb8e8'; ctx.fill();
  }
  if (s.phase === 'bite') {
    const pulse = 1 + Math.sin(s.time * 18) * 0.14;
    ctx.save();
    ctx.translate(s.bobber.x, s.bobber.y - 86); ctx.scale(pulse, pulse);
    ctx.fillStyle = '#ffd98a'; ctx.strokeStyle = '#7c4d16'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(0, 0, 34, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#7c2d12'; ctx.font = '900 52px Georgia, serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('!', 0, 3);
    ctx.restore();
    ctx.fillStyle = '#fff3d6'; ctx.font = '700 26px Georgia, serif'; ctx.textAlign = 'center';
    ctx.fillText('STRIKE! Press SPACE / click', s.bobber.x, s.bobber.y - 140);
  }
}

function drawMessage(ctx, s) {
  if (!s.message) return;
  ctx.save();
  ctx.font = '600 23px Georgia, serif';
  const w = ctx.measureText(s.message).width + 44;
  roundRect(ctx, (W - w) / 2, H - 168, w, 44, 12);
  ctx.fillStyle = 'rgba(14,26,40,.8)'; ctx.fill();
  ctx.strokeStyle = 'rgba(255,217,138,.35)'; ctx.stroke();
  ctx.fillStyle = '#f7ecd2'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(s.message, W / 2, H - 145);
  ctx.restore();
}

function drawCatchCard(ctx, s) {
  const e = s.lastCatch;
  if (!e) return;
  const x = 640, y = 150, w = 560, h = 400;
  panel(ctx, x, y, w, h, e.trophy ? 'A trophy catch!' : 'Caught!');
  const len = clamp(150 + e.kg * 22, 170, 380);
  drawFish(ctx, x + w / 2, y + 168, len, e.species, 1, s.time * 5);
  ctx.textAlign = 'center';
  ctx.fillStyle = RARITY_COLOR[e.species.rarity];
  ctx.font = '700 38px Georgia, serif';
  ctx.fillText(e.species.name, x + w / 2, y + 278);
  ctx.fillStyle = '#cdbd97'; ctx.font = 'italic 21px Georgia, serif';
  ctx.fillText(e.species.latin, x + w / 2, y + 308);
  ctx.fillStyle = '#f3e9d2'; ctx.font = '600 25px Georgia, serif';
  ctx.fillText(`${e.kg.toFixed(2)} kg · worth ${e.coins}c · ${e.spot}`, x + w / 2, y + 344);
  ctx.fillStyle = '#8fd0a8'; ctx.font = '600 21px Georgia, serif';
  ctx.fillText(`Catch #${s.caughtCount} of the day — basket now ${basketValue(s)}c`, x + w / 2, y + 376);
}

function drawLog(ctx, s) {
  const x = 300, y = 108, w = 680, h = 504;
  panel(ctx, x, y, w, h, `Fishing log — Day ${s.day}`);
  ctx.font = '600 20px Georgia, serif';
  const rows = s.log.slice(-9);
  if (rows.length === 0) {
    ctx.fillStyle = '#cdbd97'; ctx.textAlign = 'left';
    ctx.fillText('Nothing yet. The water is patient; be patient back.', x + 28, y + 110);
  }
  rows.forEach((e, i) => {
    const ry = y + 102 + i * 40;
    drawFish(ctx, x + 66, ry - 7, 64, e.species, 1, 0);
    ctx.textAlign = 'left';
    ctx.fillStyle = RARITY_COLOR[e.species.rarity];
    ctx.fillText(e.species.name + (e.trophy ? ' ★' : ''), x + 116, ry);
    ctx.fillStyle = '#f3e9d2';
    ctx.fillText(`${e.kg.toFixed(2)} kg`, x + 380, ry);
    ctx.fillStyle = '#cdbd97';
    ctx.fillText(`${e.spot} ${clockLabel(e.clock)}`, x + 478, ry);
    ctx.textAlign = 'right'; ctx.fillStyle = e.sold ? '#8a9a8f' : '#ffd98a';
    ctx.fillText(e.sold ? 'sold' : `${e.coins}c`, x + w - 28, ry);
  });
  ctx.strokeStyle = 'rgba(255,217,138,.3)';
  ctx.beginPath(); ctx.moveTo(x + 28, y + h - 86); ctx.lineTo(x + w - 28, y + h - 86); ctx.stroke();
  ctx.textAlign = 'left'; ctx.fillStyle = '#f3e9d2'; ctx.font = '700 23px Georgia, serif';
  ctx.fillText(`Caught ${s.caughtCount} · escaped ${s.escapedCount} · best ${s.bestKg.toFixed(2)} kg`, x + 28, y + h - 48);
  ctx.textAlign = 'right'; ctx.fillStyle = '#ffd98a';
  ctx.fillText(`Basket worth ${basketValue(s)}c — [S] sell`, x + w - 28, y + h - 48);
}

function drawShop(ctx, s) {
  const x = 250, y = 96, w = 780, h = 528;
  panel(ctx, x, y, w, h, `Pier shop — you have ${s.coins}c`);
  const rows = shopRows(s);
  rows.forEach((row, i) => {
    const ry = y + 88 + i * 56;
    if (i === s.shopIndex) {
      roundRect(ctx, x + 18, ry - 34, w - 36, 50, 10);
      ctx.fillStyle = 'rgba(255,217,138,.16)'; ctx.fill();
      ctx.strokeStyle = 'rgba(255,217,138,.6)'; ctx.stroke();
    }
    ctx.textAlign = 'left'; ctx.fillStyle = '#f3e9d2'; ctx.font = '700 23px Georgia, serif';
    ctx.fillText(`${i + 1}. ${row.name}`, x + 34, ry);
    ctx.fillStyle = '#cdbd97'; ctx.font = '19px Georgia, serif';
    ctx.fillText(row.note, x + 360, ry);
    ctx.textAlign = 'right';
    ctx.fillStyle = row.price === null ? '#8fd0a8' : s.coins >= row.price ? '#ffd98a' : '#e88a7a';
    ctx.font = '700 23px Georgia, serif';
    ctx.fillText(row.price === null ? row.owned : `${row.price}c`, x + w - 34, ry);
  });
  ctx.textAlign = 'left'; ctx.fillStyle = '#cdbd97'; ctx.font = '600 20px Georgia, serif';
  ctx.fillText('↑↓ choose · ENTER buy · [S] sell basket · [B]/ESC close', x + 28, y + h - 26);
  ctx.textAlign = 'right'; ctx.fillStyle = '#ffd98a';
  ctx.fillText(`Basket ${basketCount(s)} fish = ${basketValue(s)}c`, x + w - 28, y + h - 26);
}

function drawHelp(ctx, s) {
  const x = 300, y = 108, w = 680, h = 504;
  panel(ctx, x, y, w, h, 'How to fish Dawnlight Pier');
  const lines = [
    ['Aim', 'Mouse or ← → moves your eye along the water'],
    ['Cast', 'Hold SPACE / mouse to charge, release to throw'],
    ['Bite', 'Small dips are nibbles. On the !, strike at once'],
    ['Reel', 'Hold to reel. When it runs, ease off or the line snaps'],
    ['Steer', 'A / D (or ← →) leans against the fish\'s run'],
    ['Spots', '1 Reed Shallows · 2 Stone Jetty · 3 Lantern Pool'],
    ['Bait', 'Q cycles bait — species have favourites'],
    ['Day', 'Each cast moves the sun; species feed at their hours'],
    ['Sell', 'L log · S sell the basket · B shop for tackle'],
    ['Sound', 'M mutes the pier'],
  ];
  ctx.font = '600 22px Georgia, serif';
  lines.forEach(([k, v], i) => {
    const ry = y + 108 + i * 40;
    ctx.textAlign = 'left'; ctx.fillStyle = '#ffd98a'; ctx.fillText(k, x + 34, ry);
    ctx.fillStyle = '#f3e9d2'; ctx.font = '21px Georgia, serif';
    ctx.fillText(v, x + 150, ry);
    ctx.font = '600 22px Georgia, serif';
  });
}

export function draw(ctx, s) {
  const water = drawSky(ctx, s);
  drawWater(ctx, s, water);
  drawSpotDressing(ctx, s);
  const tip = drawPierAndAngler(ctx, s);
  drawLineAndBobber(ctx, s, tip);
  drawHookedFish(ctx, s);
  drawHud(ctx, s);
  drawMeters(ctx, s);
  if (s.phase === 'caught') drawCatchCard(ctx, s);
  else if (!s.overlay) drawMessage(ctx, s);
  if (s.overlay === 'log') drawLog(ctx, s);
  if (s.overlay === 'shop') drawShop(ctx, s);
  if (s.overlay === 'help') drawHelp(ctx, s);
}
