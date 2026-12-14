// The pier's field guide: species, fishing spots, bait and tackle.
// Every name, colour and price here is original to Dawnlight Pier.
// A species carries its size range, its fight (stamina, surge, wariness),
// where it lives, when it feeds, and which bait it cannot resist.

export const VIEW = { w: 1280, h: 720, horizon: 300, pierY: 452 };

export const SPECIES = [
  { id: 'minnow', name: 'Glass Minnow', latin: 'Vitrea parva', kg: [0.04, 0.18], price: 6,
    body: '#b8d4de', belly: '#eef6f2', fin: '#7fa8b8', stripe: '#5d879b', shape: 'slim',
    stamina: 0.25, surge: 0.3, wary: 0.1, spots: ['reed', 'jetty'], hours: [5, 20], bait: 'crumb', rarity: 'common' },
  { id: 'perch', name: 'Amber Perch', latin: 'Perca aurata', kg: [0.3, 1.4], price: 14,
    body: '#d99a3d', belly: '#f6ddae', fin: '#b06f24', stripe: '#7c4d16', shape: 'deep',
    stamina: 0.55, surge: 0.55, wary: 0.35, spots: ['reed', 'jetty'], hours: [6, 19], bait: 'worm', rarity: 'common' },
  { id: 'bream', name: 'Moon Bream', latin: 'Luna brama', kg: [0.5, 2.2], price: 18,
    body: '#9fb4c7', belly: '#e8eef2', fin: '#6d869c', stripe: '#546e84', shape: 'deep',
    stamina: 0.6, surge: 0.45, wary: 0.5, spots: ['jetty', 'pool'], hours: [17, 23], bait: 'crumb', rarity: 'common' },
  { id: 'pike', name: 'Reed Pike', latin: 'Esox arundinis', kg: [1.2, 5.5], price: 30,
    body: '#5f7d4a', belly: '#d9dfba', fin: '#41592f', stripe: '#31451f', shape: 'long',
    stamina: 0.9, surge: 0.95, wary: 0.55, spots: ['reed'], hours: [5, 11], bait: 'lure', rarity: 'uncommon' },
  { id: 'carp', name: 'Old Copper Carp', latin: 'Cyprinus cuprum', kg: [1.5, 7.0], price: 26,
    body: '#b87333', belly: '#eecfa3', fin: '#8a5220', stripe: '#6e3f16', shape: 'deep',
    stamina: 1.15, surge: 0.6, wary: 0.65, spots: ['reed', 'pool'], hours: [4, 22], bait: 'corn', rarity: 'uncommon' },
  { id: 'trout', name: 'Lantern Trout', latin: 'Trutta lucerna', kg: [0.6, 2.8], price: 34,
    body: '#7a9e7e', belly: '#f2e3c2', fin: '#c96f4a', stripe: '#a34a2e', shape: 'slim',
    stamina: 0.85, surge: 0.9, wary: 0.8, spots: ['jetty', 'pool'], hours: [5, 9], bait: 'lure', rarity: 'uncommon' },
  { id: 'catfish', name: 'Mudbell Catfish', latin: 'Silurus campana', kg: [2.5, 11], price: 38,
    body: '#4c5a68', belly: '#b9c2c4', fin: '#333f4a', stripe: '#28323c', shape: 'long',
    stamina: 1.4, surge: 0.7, wary: 0.6, spots: ['pool'], hours: [19, 4], bait: 'worm', rarity: 'rare' },
  { id: 'koi', name: 'Ember Koi', latin: 'Koi favilla', kg: [1.0, 4.2], price: 128,
    body: '#e8e2d4', belly: '#fbf7ec', fin: '#d45a2e', stripe: '#c33d1c', shape: 'deep',
    stamina: 1.0, surge: 0.85, wary: 0.95, spots: ['pool'], hours: [6, 8], bait: 'corn', rarity: 'rare' },
  { id: 'sturgeon', name: 'Widow Sturgeon', latin: 'Acipenser vidua', kg: [6, 18], price: 160,
    body: '#3e4a56', belly: '#c8cfd2', fin: '#2b343e', stripe: '#20272f', shape: 'long',
    stamina: 1.9, surge: 1.0, wary: 0.9, spots: ['pool'], hours: [20, 5], bait: 'worm', rarity: 'legendary' },
];

export const SPOTS = [
  { id: 'reed', key: '1', name: 'Reed Shallows', depth: '0.8 m', unlock: 0,
    blurb: 'Warm shallows. Pike hunt the reed edge at dawn.', tint: '#2e7d86' },
  { id: 'jetty', key: '2', name: 'Stone Jetty', depth: '2.4 m', unlock: 0,
    blurb: 'Deeper water off the stones. Trout rise early.', tint: '#256b7d' },
  { id: 'pool', key: '3', name: 'Lantern Pool', depth: '5.1 m', unlock: 120,
    blurb: 'The deep pool under the lamps. Something old lives here.', tint: '#1d4e66' },
];

export const BAITS = [
  { id: 'crumb', name: 'Bread Crumb', price: 1, blurb: 'Minnows and bream' },
  { id: 'worm', name: 'Garden Worm', price: 2, blurb: 'Perch and catfish' },
  { id: 'corn', name: 'Sweet Corn', price: 3, blurb: 'Carp and koi' },
  { id: 'lure', name: 'Copper Lure', price: 6, blurb: 'Pike and trout' },
];

// Tackle tiers: each rod casts farther and reels steadier, each line
// tolerates more tension before it sings, then snaps.
export const RODS = [
  { name: 'Willow Switch', price: 0, cast: 0.72, reel: 1.0 },
  { name: 'Split-Cane Rod', price: 90, cast: 0.86, reel: 1.18 },
  { name: 'Dawnlight Carbon', price: 260, cast: 1.0, reel: 1.38 },
];
export const LINES = [
  { name: 'Hemp Line', price: 0, strength: 1.0 },
  { name: 'Silk Line', price: 70, strength: 1.3 },
  { name: 'Braided Moonline', price: 210, strength: 1.65 },
];

export const RARITY_COLOR = { common: '#cfe3d8', uncommon: '#8fd0a8', rare: '#7fb8e8', legendary: '#ffd98a' };
export const DAY_START = 5.5;   // the pier opens at half past five
export const DAY_END = 23.5;    // and the lamps go out late
export const CAST_MINUTES = 22; // every cast moves the sun a little
