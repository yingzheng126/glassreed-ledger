'use strict';
/* Glassreed Ledger — species, gear and quest data.
   Every fish has a home zone, favourite hours and weather, a body
   shape the renderer draws from, and a fight profile. */
const ZONES = [
  { id: 'shallows', name: 'Shallows', x0: 430, x1: 700, blurb: 'sun-warmed, forgiving' },
  { id: 'reeds',    name: 'Reed beds', x0: 700, x1: 960, blurb: 'ambush water' },
  { id: 'deep',     name: 'Deep channel', x0: 960, x1: 1210, blurb: 'cold, dark, valuable' },
];
function zoneAt(x) {
  for (const z of ZONES) if (x >= z.x0 && x < z.x1) return z;
  return x < ZONES[0].x0 ? ZONES[0] : ZONES[2];
}

/* hue = body colour, fin = fin colour, shape: slim|deep|long|round|flat
   hours: [from,to] peak window (24h), wx: weather it loves (or null)
   w: [minKg,maxKg], price: coins per kg, fight: 0..1 stubbornness */
const SPECIES = [
  { id:'minnow',   name:'Glass Minnow',   rar:'common',    zone:'shallows', hue:200, fin:180, shape:'slim',  w:[0.05,0.3],  price:14,  fight:0.08, hours:[6,20],  wx:null,   note:'Translucent as lake glass.' },
  { id:'perch',    name:'Reed Perch',     rar:'common',    zone:'shallows', hue:95,  fin:35,  shape:'deep',  w:[0.2,1.1],   price:22,  fight:0.22, hours:[6,19],  wx:null,   note:'Stripes like reed shadows.' },
  { id:'dace',     name:'Silver Dace',    rar:'common',    zone:'shallows', hue:210, fin:200, shape:'slim',  w:[0.1,0.6],   price:18,  fight:0.15, hours:[5,21],  wx:'rain', note:'Rises when rain dimples the lake.' },
  { id:'gudgeon',  name:'Mud Gudgeon',    rar:'common',    zone:'shallows', hue:40,  fin:30,  shape:'round', w:[0.1,0.8],   price:12,  fight:0.12, hours:[6,22],  wx:null,   note:'Humble, honest, soup-worthy.' },
  { id:'roach',    name:'Ember Roach',    rar:'uncommon',  zone:'shallows', hue:18,  fin:5,   shape:'deep',  w:[0.3,1.4],   price:34,  fight:0.3,  hours:[17,21], wx:null,   note:'Fins the colour of dusk coals.' },
  { id:'tench',    name:'Velvet Tench',   rar:'uncommon',  zone:'reeds',    hue:130, fin:90,  shape:'round', w:[0.5,2.6],   price:38,  fight:0.42, hours:[5,10],  wx:'fog',  note:'Dawn fish, green as bottle glass.' },
  { id:'pike',     name:'Reed Pike',      rar:'uncommon',  zone:'reeds',    hue:110, fin:60,  shape:'long',  w:[0.8,4.5],   price:46,  fight:0.55, hours:[6,20],  wx:null,   note:'A green torpedo with opinions.' },
  { id:'bream',    name:'Ledger Bream',   rar:'common',    zone:'reeds',    hue:45,  fin:40,  shape:'flat',  w:[0.4,2.2],   price:26,  fight:0.28, hours:[7,20],  wx:null,   note:'Flat as a page, priced by the kilo.' },
  { id:'rudd',     name:'Gilded Rudd',    rar:'uncommon',  zone:'reeds',    hue:42,  fin:12,  shape:'deep',  w:[0.3,1.6],   price:52,  fight:0.36, hours:[16,21], wx:'clear',note:'Turns to gold in evening light.' },
  { id:'catfish',  name:'Mudwhisker',     rar:'rare',      zone:'reeds',    hue:260, fin:280, shape:'long',  w:[1.5,7.0],   price:58,  fight:0.68, hours:[19,23], wx:'rain', note:'Whiskers taste the dark.' },
  { id:'trout',    name:'Mist Trout',     rar:'rare',      zone:'deep',     hue:190, fin:330, shape:'slim',  w:[0.6,3.2],   price:74,  fight:0.62, hours:[5,9],   wx:'fog',  note:'Only shows itself in fog.' },
  { id:'char',     name:'Ember Char',     rar:'rare',      zone:'deep',     hue:220, fin:15,  shape:'slim',  w:[0.8,4.0],   price:86,  fight:0.7,  hours:[17,22], wx:null,   note:'Cold-water fish, hot belly.' },
  { id:'eel',      name:'Lantern Eel',    rar:'rare',      zone:'deep',     hue:160, fin:90,  shape:'long',  w:[0.7,3.8],   price:92,  fight:0.66, hours:[20,23], wx:null,   note:'Glows faintly; needs lantern light.' },
  { id:'sturgeon', name:'Old Cartographer', rar:'epic',    zone:'deep',     hue:212, fin:196, shape:'long',  w:[4,14],      price:120, fight:0.85, hours:[6,22],  wx:'wind', note:'Its back is mapped with scutes.' },
  { id:'koi',      name:'Moon Koi',       rar:'epic',      zone:'reeds',    hue:350, fin:20,  shape:'round', w:[1,5],       price:150, fight:0.6,  hours:[19,23], wx:'clear',note:'White as a coin of moonlight.' },
  { id:'walleye',  name:'Glass Walleye',  rar:'epic',      zone:'deep',     hue:150, fin:120, shape:'slim',  w:[1.2,6],     price:132, fight:0.78, hours:[18,23], wx:'fog',  note:'Eyes like polished lake glass.' },
  { id:'queen',    name:'Reed Queen',     rar:'legendary', zone:'deep',     hue:285, fin:320, shape:'deep',  w:[3,11],      price:260, fight:0.95, hours:[5,8],   wx:'fog',  note:'Dawn, fog, deep water. Then pray.' },
  { id:'ledgerfish', name:'The Ledger Fish', rar:'legendary', zone:'reeds', hue:48, fin:38, shape:'flat', w:[2,9],       price:300, fight:0.9,  hours:[20,23], wx:'rain', note:'Scales ruled like account lines.' },
];
const RARITY_W = { common: 100, uncommon: 46, rare: 18, epic: 6.5, legendary: 2.2 };
const RARITY_LABEL = { common:'Common', uncommon:'Uncommon', rare:'Rare', epic:'Epic', legendary:'Legendary' };

/* ---- gear: rods, bait, line, lantern, creel ---- */
const RODS = [
  { name:'Willow Switch',  price:0,    power:0.82, reel:0.8,  blurb:'A bent willow and hope.' },
  { name:'Reedglass Rod',  price:180,  power:1.0,  reel:1.0,  blurb:'Casts true to the reed beds.' },
  { name:'Tideclock Rod',  price:520,  power:1.18, reel:1.22, blurb:'Reaches the deep channel clean.' },
  { name:'Queenfisher',    price:1400, power:1.38, reel:1.5,  blurb:'Built for the Reed Queen.' },
];
const BAITS = [
  { id:'crumb',  name:'Bread Crumb',   price:0,   rarBoost:0,    bite:1.0,  blurb:'Honest crumbs. Common fish approve.' },
  { id:'worm',   name:'Reed Worm',     price:90,  rarBoost:0.5,  bite:1.15, blurb:'Uncommon fish cannot resist.' },
  { id:'moth',   name:'Dusk Moth',     price:260, rarBoost:1.1,  bite:1.05, blurb:'Rare fish rise for a dusk moth.' },
  { id:'pearl',  name:'Moon Pearl Lure', price:700, rarBoost:2.0, bite:0.95, blurb:'Epic and legendary eyes follow it.' },
];
const LINES = [
  { name:'Twine Line',      price:0,   strength:1.0,  blurb:'Snaps if you bully a surge.' },
  { name:'Braided Reedline', price:220, strength:1.45, blurb:'Forgives a held breath.' },
  { name:'Glasswire',       price:650, strength:2.0,  blurb:'Nearly unbreakable, sings when taut.' },
];
const EXTRAS = [
  { id:'lantern', name:'Pier Lantern', price:300, blurb:'Opens the night bite: eels, koi, queens after dark.' },
  { id:'creel2',  name:'Big Creel',    price:240, blurb:'Creel holds 14 fish instead of 8.' },
  { id:'creel3',  name:'Ledger Creel', price:600, blurb:'Creel holds 22 fish; +10% sale prices.' },
];
const WEATHERS = [
  { id:'clear', name:'Clear',  bite:1.0,  blurb:'Glassy water, honest bites.' },
  { id:'rain',  name:'Rain',   bite:1.25, blurb:'Rain stirs the shallows.' },
  { id:'fog',   name:'Fog',    bite:0.9,  blurb:'Fog favours deep, rare fish.' },
  { id:'wind',  name:'Wind',   bite:0.95, blurb:'Wind pushes casts further.' },
];
/* Daily orders scale with the day number. */
function makeQuest(day, rng) {
  const pool = SPECIES.filter(s => day < 3 ? s.rar !== 'legendary' && s.rar !== 'epic'
                                         : s.rar !== 'legendary');
  const sp = pool[Math.floor(rng() * pool.length)];
  const need = Math.min(2 + Math.floor(day / 2), 5);
  return { speciesId: sp.id, name: sp.name, need, have: 0,
           reward: Math.round(need * sp.price * 1.6) + 40 * day };
}
function speciesById(id) { return SPECIES.find(s => s.id === id); }
function phaseOf(hour) {
  if (hour < 7.5) return 'dawn';
  if (hour < 17) return 'day';
  if (hour < 19.5) return 'dusk';
  return 'night';
}
