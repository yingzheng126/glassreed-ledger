'use strict';
/* Glassreed Ledger — game logic.
   One tide-clock day at a time: cast by power into three depth zones,
   read the bite, fight surges with line tension, fill the species
   journal and the day ledger, sell at the tackle shop, upgrade gear,
   close the day and fish a harder tomorrow. */
const $ = id => document.getElementById(id);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const lerp = (a, b, t) => a + (b - a) * t;
let RNG = Math.random;
function roll(a, b) { return a + RNG() * (b - a); }
function pick(arr) { return arr[Math.floor(RNG() * arr.length)]; }

const SAVE_KEY = 'glassreed-ledger-v1';
function freshState() {
  return {
    day: 1, hour: 6.2, weather: 'clear', coins: 60,
    mode: 'idle',            /* idle|charging|casting|waiting|bite|fight|caught */
    rodAngle: -0.72, rodBend: 0, lineTo: null, preview: null,
    power: 0, powerDir: 1, bobber: null, biteAt: 0, biteWindow: 0, nibbleAt: 0,
    fight: null, holding: false, paused: false,
    gear: { rod: 0, bait: 0, line: 0, lantern: false, creel: 0 },
    ownedBaits: [true, false, false, false],
    creel: [],               /* today's unsold fish {sp,kg,cm,value,hour} */
    caughtToday: 0, dayValue: 0, bestToday: null,
    journal: {},             /* spId -> {count,bestKg} */
    quest: null, questDone: false,
    shadows: [], particles: [], log: [],
    totalCaught: 0, totalEarned: 0,
  };
}
let S = freshState();
function save() {
  try {
    const keep = { day:S.day, hour:S.hour, weather:S.weather, coins:S.coins, gear:S.gear,
      ownedBaits:S.ownedBaits, creel:S.creel, caughtToday:S.caughtToday,
      dayValue:S.dayValue, bestToday:S.bestToday, journal:S.journal,
      quest:S.quest, questDone:S.questDone, totalCaught:S.totalCaught,
      totalEarned:S.totalEarned };
    localStorage.setItem(SAVE_KEY, JSON.stringify(keep));
  } catch (e) { /* file:// private mode: play on without saving */ }
}
function load() {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return false;
    Object.assign(S, JSON.parse(raw));
    return true;
  } catch (e) { return false; }
}
function creelCap() { return [8, 14, 22][S.gear.creel]; }
function clockText() {
  const h = Math.floor(S.hour), m = Math.floor((S.hour - h) * 60);
  return String(h).padStart(2,'0') + ':' + String(m).padStart(2,'0') + ' ' + phaseOf(S.hour);
}
function seedShadows() {
  S.shadows = [];
  for (let i = 0; i < 9; i++) {
    const zone = pick(ZONES);
    const pool = SPECIES.filter(s => s.zone === zone.id);
    S.shadows.push({ sp: pick(pool).id, x: roll(zone.x0 + 30, zone.x1 - 30),
      y: roll(WATER_Y + 42, WATER_Y + 168), len: roll(46, 96),
      dir: RNG() < 0.5 ? 1 : -1, speed: roll(9, 26), ph: roll(0, 6.28) });
  }
}
function burst(x, y, n, color, spread) {
  for (let i = 0; i < n; i++)
    S.particles.push({ x, y, vx: roll(-spread, spread), vy: roll(-190, -40),
      r: roll(1.6, 4.2), life: roll(0.5, 1), color });
}
let toastTimer = 0;
function toast(msg, ms) {
  const el = $('toast'); el.textContent = msg; el.classList.add('open');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove('open'), ms || 2600);
}

/* ---------- HUD + prompts ---------- */
function refreshHUD() {
  $('h-coins').textContent = S.coins;
  $('h-catch').textContent = S.caughtToday + ' / ' + creelCap();
  $('h-day').textContent = 'Day ' + S.day;
  $('h-clock').textContent = clockText();
  $('h-weather').textContent = WEATHERS.find(w => w.id === S.weather).name;
  const q = S.quest;
  $('quest').innerHTML = q
    ? 'Day order: catch <b>' + q.need + ' × ' + q.name + '</b> — ' +
      Math.min(q.have, q.need) + '/' + q.need +
      (S.questDone ? ' · <b>done, +' + q.reward + ' coins</b>' : ' · reward ' + q.reward + ' coins')
    : '';
  $('gearline').innerHTML = '<b>' + RODS[S.gear.rod].name + '</b><br>' +
    BAITS[S.gear.bait].name + ' · ' + LINES[S.gear.line].name +
    (S.gear.lantern ? ' · Lantern' : '');
  const btn = $('castbtn');
  btn.textContent = { idle:'Hold to cast', charging:'Release!',
    casting:'…', waiting:'Wait for the dip…', bite:'STRIKE!',
    fight:'Hold to reel', caught:'Lovely!' }[S.mode] || 'Hold to cast';
  btn.disabled = S.mode === 'casting' || S.mode === 'caught';
}
function setPrompt(html) { $('prompt').innerHTML = html; }
function idlePrompt() {
  const wx = WEATHERS.find(w => w.id === S.weather);
  setPrompt('The lake is glass. Where will you cast?' +
    '<small>Hold <b>Space</b> / button, release in the pale band. ' +
    'Shallows are safe, reeds are rich, the deep channel is brave. ' + wx.blurb + '</small>');
  $('meter-name').textContent = 'cast power';
  $('meter2-name').textContent = 'creel ' + S.creel.length + '/' + creelCap();
  $('meter2-val').textContent = 'day ' + S.dayValue + ' coins';
  $('meter-fill').style.width = '0%';
  $('meter2-fill').style.width = (S.creel.length / creelCap() * 100) + '%';
  const sweet = $('meter-sweet');
  sweet.style.left = '58%'; sweet.style.width = '22%';
}
function advanceClock(hours) {
  S.hour += hours;
  if (S.hour >= 22) { endDay(); return; }
  if (RNG() < 0.16) { /* weather fronts drift through */
    S.weather = pick(WEATHERS).id;
    toast('Weather turns: ' + WEATHERS.find(w => w.id === S.weather).name + '. ' +
          WEATHERS.find(w => w.id === S.weather).blurb);
  }
  refreshHUD();
}
/* ---------- choosing the fish that bites ---------- */
function chooseFish(zone) {
  const bait = BAITS[S.gear.bait];
  const night = phaseOf(S.hour) === 'night';
  const pool = SPECIES.map(sp => {
    let w = RARITY_W[sp.rar];
    if (sp.zone === zone.id) w *= 3.2;
    else if (Math.abs(ZONES.findIndex(z => z.id === sp.zone) -
                      ZONES.findIndex(z => z.id === zone.id)) === 1) w *= 0.55;
    else w *= 0.12;
    const inHours = S.hour >= sp.hours[0] - 1 && S.hour <= sp.hours[1] + 0.5;
    w *= inHours ? 2.1 : 0.16;
    if (sp.wx === S.weather) w *= 2.4;
    if (night && !S.gear.lantern) w *= sp.hours[0] >= 18 ? 0.25 : 0.5;
    if (night && S.gear.lantern && sp.hours[0] >= 18) w *= 2.6;
    const rarRank = { common:0, uncommon:1, rare:2, epic:3, legendary:4 }[sp.rar];
    w *= 1 + bait.rarBoost * rarRank * 0.55;
    if (S.weather === 'fog' && sp.zone === 'deep') w *= 1.7;
    if (S.weather === 'rain' && sp.zone === 'shallows') w *= 1.6;
    return { sp, w };
  });
  let total = pool.reduce((a, p) => a + p.w, 0), r = RNG() * total;
  for (const p of pool) { r -= p.w; if (r <= 0) return p.sp; }
  return pool[0].sp;
}
function rollFish(sp) {
  const t = Math.pow(RNG(), 1.6); /* big ones are rare */
  const kg = lerp(sp.w[0], sp.w[1], t);
  const cm = Math.round(18 + Math.cbrt(kg) * 26 + roll(-3, 5));
  const value = Math.max(2, Math.round(kg * sp.price * roll(0.9, 1.15)));
  return { sp, kg, cm, value };
}

/* ---------- cast, bite, fight ---------- */
function castPreview(power) {
  const rod = RODS[S.gear.rod];
  const windPush = S.weather === 'wind' ? 46 : 0;
  const dist = (120 + power * 560) * rod.power + windPush;
  const tip = rodTip(S, 0), pts = [];
  const landX = clamp(408 + dist, 440, 1225);
  for (let i = 1; i <= 24; i++) {
    const u = i / 24;
    pts.push({ x: lerp(tip.x, landX, u),
               y: lerp(tip.y, WATER_Y + 4, u) - Math.sin(u * Math.PI) * (120 + power * 130) });
  }
  return { pts, landX };
}
function startCharge() {
  if (S.mode !== 'idle') return;
  if (S.creel.length >= creelCap()) {
    toast('Creel is full (' + creelCap() + ') — open the shop [B] and sell.');
    Snd.ui(); return;
  }
  S.mode = 'charging'; S.power = 0; S.powerDir = 1; S.holding = true;
  refreshHUD();
}
function releaseCast() {
  if (S.mode !== 'charging') return;
  S.holding = false;
  const sweet = S.power >= 0.58 && S.power <= 0.8;
  const { landX } = castPreview(S.power);
  const wobble = sweet ? roll(-12, 12) : roll(-70, 70) * (S.power > 0.92 ? 1.5 : 1);
  S.bobber = { x0: rodTip(S, 0).x, y0: rodTip(S, 0).y,
               x1: clamp(landX + wobble, 436, 1230), t: 0, power: S.power, sweet };
  S.mode = 'casting'; S.preview = null; S.rodAngle = -1.05;
  Snd.castWhoosh();
  setPrompt(sweet ? 'A clean cast, right on the seam…' : 'Away it goes…',
    );
  $('meter-name').textContent = 'cast power ' + Math.round(S.power * 100) + '%' +
    (sweet ? ' — sweet spot!' : '');
  refreshHUD();
}
function landBobber() {
  const x = S.bobber.x1, zone = zoneAt(x);
  S.mode = 'waiting';
  S.lineTo = { x, y: WATER_Y + 3 };
  S.rodAngle = -0.62;
  burst(x, WATER_Y + 4, 16, 'rgba(255,255,255,0.9)', 70);
  Snd.splash(false);
  const wx = WEATHERS.find(w => w.id === S.weather);
  const phaseBite = { dawn: 1.35, day: 1.0, dusk: 1.4, night: S.gear.lantern ? 1.15 : 0.55 }[phaseOf(S.hour)];
  const rate = wx.bite * BAITS[S.gear.bait].bite * phaseBite;
  S.biteAt = performance.now() + roll(2600, 7500) / rate;
  S.nibbleAt = performance.now() + roll(900, 2200);
  S.pendingZone = zone;
  setPrompt('Bobber down in the <b>' + zone.name.toLowerCase() + '</b>. Watch it…' +
    '<small>Strike only when it dips and the ! flashes. Ripples are just curiosity.</small>');
  $('meter-name').textContent = zone.name + ' · ' + BAITS[S.gear.bait].name;
  $('meter-fill').style.width = '0%';
  advanceClock(0.22);
  refreshHUD();
}
function startBite() {
  S.mode = 'bite';
  S.biteWindow = performance.now() + Math.max(620, 980 - S.day * 18);
  S.lineTo.y = WATER_Y + 13;
  burst(S.lineTo.x, WATER_Y + 4, 10, 'rgba(255,255,255,0.9)', 55);
  Snd.bite();
  setPrompt('<span class="warn">It dips — STRIKE NOW!</span><small>Tap Space / click before it spits the bait.</small>');
  refreshHUD();
}
function missFish(why) {
  S.mode = 'idle'; S.lineTo = null; S.rodAngle = -0.72; S.rodBend = 0;
  toast(why); Snd.plip(); idlePrompt(); refreshHUD(); save();
}
function hookFish() {
  const sp = chooseFish(S.pendingZone || zoneAt(S.lineTo.x));
  const f = rollFish(sp);
  const dist = Math.max(14, (S.lineTo.x - 408) / 13);
  S.fight = { sp, kg: f.kg, cm: f.cm, value: f.value,
    x: S.lineTo.x, dist, maxDist: dist, tension: 0.32,
    stamina: 0.55 + sp.fight * 0.9 + f.kg * 0.05, maxStamina: 0,
    surging: false, surgeAt: performance.now() + roll(1400, 2800),
    surgeUntil: 0, lift: 0, len: 74 + Math.cbrt(f.kg) * 46 };
  S.fight.maxStamina = S.fight.stamina;
  S.mode = 'fight'; S.rodBend = 0.7;
  Snd.hook(); burst(S.lineTo.x, WATER_Y + 4, 22, 'rgba(255,255,255,0.95)', 95);
  setPrompt('Hooked! Something ' + (sp.fight > 0.65 ? 'heavy' : 'lively') +
    ' is on the line…<small>Hold to reel. When it <b>surges</b>, let go or the line snaps.</small>');
  $('meter-name').textContent = 'line tension';
  $('meter2-name').textContent = 'fish stamina';
  const sweet = $('meter-sweet'); sweet.style.left = '82%'; sweet.style.width = '18%';
  refreshHUD();
}
function snapLine() {
  Snd.snap();
  burst(S.fight.x, WATER_Y, 26, 'rgba(255,220,180,0.95)', 120);
  const name = S.fight.sp.name;
  S.fight = null;
  missFish('The line snapped — the ' + name + ' is gone. Ease off during surges.');
}
function landFish() {
  const f = S.fight, sp = f.sp;
  S.fight = null; S.mode = 'caught'; S.lineTo = null; S.rodBend = 0.25; S.rodAngle = -0.95;
  const entry = { sp: sp.id, kg: +f.kg.toFixed(2), cm: f.cm, value: f.value,
                  hour: clockText() };
  S.creel.push(entry);
  S.caughtToday++; S.totalCaught++; S.dayValue += f.value;
  const j = S.journal[sp.id] || { count: 0, bestKg: 0 };
  const isNew = j.count === 0, isBest = f.kg > j.bestKg;
  j.count++; j.bestKg = Math.max(j.bestKg, +f.kg.toFixed(2)); S.journal[sp.id] = j;
  if (!S.bestToday || f.value > S.bestTodayValue) {
    S.bestToday = sp.name + ' ' + f.kg.toFixed(1) + ' kg'; S.bestTodayValue = f.value; }
  if (S.quest && !S.questDone && S.quest.speciesId === sp.id) {
    S.quest.have++;
    if (S.quest.have >= S.quest.need) {
      S.questDone = true; S.coins += S.quest.reward; S.totalEarned += S.quest.reward;
      setTimeout(() => { toast('Day order complete! +' + S.quest.reward + ' coins'); Snd.quest(); }, 900);
    }
  }
  burst(430, WATER_Y - 60, 34, 'rgba(255,217,104,0.95)', 130);
  Snd.splash(true); Snd.catchChime(sp.rar);
  const card = $('catchcard');
  card.innerHTML = '<div class="big">' + sp.name + '</div>' +
    '<div class="sub"><span class="rar-' + sp.rar + '">' + RARITY_LABEL[sp.rar] + '</span>' +
    ' · ' + f.kg.toFixed(2) + ' kg · ' + f.cm + ' cm' +
    (isNew ? ' · <b>new species!</b>' : '') + (isBest && !isNew ? ' · personal best!' : '') + '</div>' +
    '<div class="sub"><i>' + sp.note + '</i></div>' +
    '<div class="val">+' + f.value + ' coins in the creel · caught #' + S.caughtToday + ' today</div>';
  card.classList.add('open');
  setPrompt('In the creel it goes. <small>Journal [J] to see the ledger, shop [B] to sell and upgrade.</small>');
  advanceClock(0.3);
  refreshHUD(); save();
  setTimeout(() => {
    card.classList.remove('open');
    if (S.mode === 'caught') { S.mode = 'idle'; S.rodAngle = -0.72; S.rodBend = 0;
      idlePrompt(); refreshHUD(); }
  }, 3400);
}

/* ---------- journal, ledger, shop ---------- */
function ledgerHTML() {
  if (!S.creel.length)
    return '<div class="row"><span>Creel is empty</span><span class="v">0</span></div>' +
      '<div class="row total"><span>Day value so far</span><span class="v">' +
      S.dayValue + ' coins</span></div>';
  const rows = S.creel.map((c, i) => {
    const sp = speciesById(c.sp);
    return '<div class="row"><span>' + (i + 1) + '. ' + sp.name + ' · ' +
      c.kg.toFixed(2) + ' kg · ' + c.cm + ' cm</span><span class="v">' + c.value + '</span></div>';
  }).join('');
  const creelValue = S.creel.reduce((a, c) => a + c.value, 0);
  return rows +
    '<div class="row total"><span>Creel worth (' + S.creel.length + ' fish)</span>' +
    '<span class="v">' + creelValue + ' coins</span></div>' +
    '<div class="row"><span>Caught today</span><span class="v">' + S.caughtToday + '</span></div>' +
    '<div class="row"><span>Best catch</span><span class="v">' + (S.bestToday || '—') + '</span></div>' +
    '<div class="row"><span>Day value (incl. sold)</span><span class="v">' + S.dayValue + ' coins</span></div>';
}
function renderJournal() {
  const known = Object.keys(S.journal).length;
  $('journal-sub').textContent = known + ' / 18 species · ' + S.totalCaught +
    ' fish lifetime · day ' + S.day;
  $('speciesgrid').innerHTML = SPECIES.map(sp => {
    const j = S.journal[sp.id];
    const col = 'hsl(' + sp.hue + ',62%,58%)';
    if (!j) return '<div class="sp unknown" style="--c:' + col + '"><span class="rar rar-' + sp.rar + '">' +
      RARITY_LABEL[sp.rar] + '</span><div class="nm"><span class="fish">≈</span>? ? ?</div>' +
      ZONES.find(z => z.id === sp.zone).name + ' · ' + sp.hours[0] + ':00–' + sp.hours[1] + ':00' +
      (sp.wx ? ' · loves ' + sp.wx : '') + '</div>';
    return '<div class="sp" style="--c:' + col + '"><span class="rar rar-' + sp.rar + '">' + RARITY_LABEL[sp.rar] +
      '</span><div class="nm"><span class="fish">≋</span>' + sp.name + '</div>×' + j.count +
      ' · best ' + j.bestKg.toFixed(2) + ' kg<br>' + sp.price + ' coins/kg · ' +
      ZONES.find(z => z.id === sp.zone).name + '</div>';
  }).join('');
  $('ledger').innerHTML = ledgerHTML();
}
function shopItemHTML(kind, idx, item, owned, equipped) {
  const afford = S.coins >= item.price;
  let btn;
  if (equipped) btn = '<button disabled>Equipped ✓</button>';
  else if (owned) btn = '<button data-buy="' + kind + ':' + idx + '">Equip</button>';
  else btn = '<button data-buy="' + kind + ':' + idx + '"' + (afford ? '' : ' disabled') +
             '>Buy · ' + item.price + ' coins</button>';
  const ic = { rod:'⌒', bait:'●', line:'∿', extra:'🏮' }[kind] || '✦';
  return '<div class="item' + (equipped ? ' owned' : '') + '"><span class="ic">' + ic + '</span>' +
    '<div class="tier">' + kind + (equipped ? ' · in use' : owned ? ' · owned' : '') + '</div>' +
    '<div class="nm">' + item.name + '</div>' + item.blurb + btn + '</div>';
}
function renderShop() {
  $('shop-sub').textContent = 'you have ' + S.coins + ' coins · creel ' +
    S.creel.length + '/' + creelCap();
  let html = '';
  RODS.forEach((r, i) => html += shopItemHTML('rod', i, r, i <= S.gear.rod, i === S.gear.rod));
  BAITS.forEach((b, i) => html += shopItemHTML('bait', i, b, S.ownedBaits[i], i === S.gear.bait));
  LINES.forEach((l, i) => html += shopItemHTML('line', i, l, i <= S.gear.line, i === S.gear.line));
  EXTRAS.forEach((x, i) => {
    const owned = x.id === 'lantern' ? S.gear.lantern
      : x.id === 'creel2' ? S.gear.creel >= 1 : S.gear.creel >= 2;
    html += shopItemHTML('extra', i, x, owned, owned);
  });
  $('shopgrid').innerHTML = html;
  $('shopledger').innerHTML = ledgerHTML();
  const bonus = S.gear.creel >= 2 ? 1.1 : 1;
  const total = Math.round(S.creel.reduce((a, c) => a + c.value, 0) * bonus);
  $('btn-sell').textContent = S.creel.length
    ? 'Sell whole creel · +' + total + ' coins' : 'Creel is empty';
  $('btn-sell').disabled = !S.creel.length;
  document.querySelectorAll('[data-buy]').forEach(b =>
    b.addEventListener('click', () => buy(b.dataset.buy)));
}
function buy(spec) {
  const [kind, idxS] = spec.split(':'); const idx = +idxS;
  const tables = { rod: RODS, bait: BAITS, line: LINES, extra: EXTRAS };
  const item = tables[kind][idx];
  const owned = kind === 'bait' ? S.ownedBaits[idx]
    : kind === 'rod' ? idx <= S.gear.rod
    : kind === 'line' ? idx <= S.gear.line
    : (item.id === 'lantern' ? S.gear.lantern
       : item.id === 'creel2' ? S.gear.creel >= 1 : S.gear.creel >= 2);
  if (!owned) {
    if (S.coins < item.price) { toast('Not enough coins for ' + item.name + '.'); return; }
    S.coins -= item.price; Snd.buy();
    toast('Bought ' + item.name + ' for ' + item.price + ' coins.');
  } else Snd.ui();
  if (kind === 'rod') S.gear.rod = idx;
  if (kind === 'line') S.gear.line = idx;
  if (kind === 'bait') { S.ownedBaits[idx] = true; S.gear.bait = idx; }
  if (kind === 'extra') {
    if (item.id === 'lantern') S.gear.lantern = true;
    if (item.id === 'creel2') S.gear.creel = Math.max(S.gear.creel, 1);
    if (item.id === 'creel3') S.gear.creel = 2;
  }
  renderShop(); refreshHUD(); save();
}
function sellCreel() {
  if (!S.creel.length) return;
  const bonus = S.gear.creel >= 2 ? 1.1 : 1;
  const total = Math.round(S.creel.reduce((a, c) => a + c.value, 0) * bonus);
  const n = S.creel.length;
  S.creel = []; S.coins += total; S.totalEarned += total;
  Snd.coin();
  toast('Sold ' + n + ' fish for ' + total + ' coins. The ledger smiles.');
  renderShop(); refreshHUD(); save();
}
function openOverlay(id) {
  document.querySelectorAll('.overlay').forEach(o => o.classList.remove('open'));
  if (id) $(id).classList.add('open');
  if (id === 'ov-journal') renderJournal();
  if (id === 'ov-shop') renderShop();
  Snd.ui();
}
function anyOverlayOpen() { return !!document.querySelector('.overlay.open'); }
function endDay() {
  S.hour = 22; S.mode = 'idle'; S.lineTo = null; S.fight = null;
  const creelValue = S.creel.reduce((a, c) => a + c.value, 0);
  const species = new Set(S.creel.map(c => c.sp)).size;
  $('summary-title').textContent = 'Day ' + S.day + ' ledger closed';
  $('summarybody').innerHTML =
    'Caught <b>' + S.caughtToday + ' fish</b> (' + species + ' species in the creel)<br>' +
    'Creel worth <b>' + creelValue + ' coins</b> · day value <b>' + S.dayValue + ' coins</b><br>' +
    'Best catch: <b>' + (S.bestToday || 'the one that got away') + '</b><br>' +
    'Day order: ' + (S.questDone ? '<b>complete (+' + S.quest.reward + ')</b>'
                                  : 'unfinished — tomorrow, then') + '<br>' +
    'Coins in purse: <b>' + S.coins + '</b> · journal ' +
    Object.keys(S.journal).length + '/18 species<br>' +
    '<i>Sell the creel in the shop, upgrade, then start day ' + (S.day + 1) +
    ' — orders grow, and so do the fish worth chasing.</i>';
  openOverlay('ov-summary');
  refreshHUD(); save();
}
function nextDay() {
  S.day++; S.hour = 6.2; S.weather = pick(WEATHERS).id;
  S.caughtToday = 0; S.dayValue = 0; S.bestToday = null; S.bestTodayValue = 0;
  S.quest = makeQuest(S.day, RNG); S.questDone = false;
  seedShadows(); openOverlay(null); idlePrompt(); refreshHUD(); save();
  toast('Day ' + S.day + ' — ' + WEATHERS.find(w => w.id === S.weather).name +
        '. Order: ' + S.quest.need + ' × ' + S.quest.name + '.');
}

/* ---------- per-frame update ---------- */
let lastT = performance.now();
function update(now) {
  const dt = Math.min(0.05, (now - lastT) / 1000); lastT = now;
  if (S.paused) return;
  for (const f of S.shadows) {
    f.x += f.dir * f.speed * dt;
    if (f.x > 1230) f.dir = -1; if (f.x < 445) f.dir = 1;
    f.y += Math.sin(now / 900 + f.ph) * 6 * dt;
  }
  S.particles = S.particles.filter(p => {
    p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 520 * dt; p.life -= dt * 1.15;
    return p.life > 0;
  });
  if (S.mode === 'charging') {
    S.power += S.powerDir * dt * 0.85;
    if (S.power > 1) { S.power = 1; S.powerDir = -1; }
    if (S.power < 0) { S.power = 0; S.powerDir = 1; }
    S.rodAngle = lerp(-0.45, -1.25, S.power);
    S.rodBend = S.power * 0.8;
    const pv = castPreview(S.power);
    S.preview = pv.pts;
    $('meter-fill').style.width = (S.power * 100) + '%';
    $('meter-val').textContent = Math.round(S.power * 100) + '% → ' + zoneAt(pv.landX).name;
    setPrompt('Charging the cast… release in the pale band.' +
      '<small>More power = further water. Wind ' +
      (S.weather === 'wind' ? 'is pushing casts long today.' : 'is calm.') + '</small>');
  } else if (S.mode === 'casting') {
    const b = S.bobber; b.t += dt * 1.45;
    const u = Math.min(1, b.t);
    S.lineTo = { x: lerp(b.x0, b.x1, u),
                 y: lerp(b.y0, WATER_Y + 3, u) - Math.sin(u * Math.PI) * (120 + b.power * 130) };
    S.rodAngle = lerp(-1.05, -0.62, u); S.rodBend = 0.7 * (1 - u);
    if (u >= 1) landBobber();
  } else if (S.mode === 'waiting') {
    S.lineTo.y = WATER_Y + 3 + Math.sin(now / 420) * 2.2;
    if (now > S.nibbleAt) { /* a curious nibble: ripple + plip, do not strike */
      S.nibbleAt = now + roll(1400, 3200);
      burst(S.lineTo.x, WATER_Y + 4, 5, 'rgba(255,255,255,0.7)', 34);
      Snd.plip();
    }
    $('meter-fill').style.width =
      clamp(100 - (S.biteAt - now) / 70, 0, 100) + '%';
    if (now >= S.biteAt) startBite();
  } else if (S.mode === 'bite') {
    S.lineTo.y = WATER_Y + 13 + Math.sin(now / 60) * 3;
    $('meter-fill').style.width =
      clamp((S.biteWindow - now) / 9.8, 0, 100) + '%';
    if (now > S.biteWindow) missFish('Too slow — it spat the bait and left a ring of ripples.');
  } else if (S.mode === 'fight' && S.fight) {
    updateFight(now, dt);
  }
}
function updateFight(now, dt) {
  const f = S.fight, sp = f.sp;
  if (!f.surging && now >= f.surgeAt) {
    f.surging = true; f.surgeUntil = now + roll(750, 1500) * (0.6 + sp.fight);
    Snd.surge();
    setPrompt('<span class="warn">SURGE! Let go of the reel!</span>' +
      '<small>Holding through a surge spikes tension past the red.</small>');
  }
  if (f.surging && now >= f.surgeUntil) {
    f.surging = false; f.surgeAt = now + roll(1300, 3000) / (0.5 + sp.fight);
    setPrompt('It tires… reel while it rests.' +
      '<small>Hold to reel; release the instant it surges again.</small>');
  }
  const strength = LINES[S.gear.line].strength;
  if (S.holding) {
    Snd.reelTick();
    const reelRate = RODS[S.gear.rod].reel * (f.surging ? 0.25 : 1);
    f.dist -= dt * 8.6 * reelRate * (1.25 - sp.fight * 0.55);
    f.tension += dt * (f.surging ? 0.85 : 0.13) * (0.6 + sp.fight) / strength;
    f.stamina -= dt * (f.surging ? 0.02 : 0.11);
    f.lift = clamp(f.lift + dt * 1.6, 0, 1);
  } else {
    f.tension -= dt * 0.55;
    f.dist += dt * (f.surging ? 3.4 : 0.7) * (0.5 + sp.fight);
    f.stamina -= dt * (f.surging ? 0.16 : 0.015); /* surges tire it */
    f.lift = clamp(f.lift - dt * 1.2, 0, 1);
  }
  if (f.stamina <= 0) { f.dist -= dt * 16; f.tension -= dt * 0.4; } /* spent: haul it in */
  f.tension = clamp(f.tension, 0.04, 1.15);
  f.x = 408 + f.dist * 13;
  S.lineTo = { x: f.x - f.len * 0.46, y: WATER_Y + 16 - f.lift * 30 };
  S.rodBend = 0.35 + f.tension * 0.85;
  S.rodAngle = -0.78 - f.tension * 0.22;
  $('meter-fill').style.width = clamp(f.tension * 100, 0, 100) + '%';
  $('meter-val').textContent = Math.round(f.tension * 100) + '%' +
    (f.tension > 0.82 ? ' — DANGER' : '');
  $('meter2-fill').style.width =
    clamp(f.stamina / f.maxStamina * 100, 0, 100) + '%';
  $('meter2-val').textContent = Math.max(0, f.dist).toFixed(0) + ' m out';
  if (f.tension >= 1) { snapLine(); return; }
  if (f.dist <= 1.2) landFish();
}
/* ---------- input ---------- */
function pressDown() {
  Snd.unlock(); Ambient.setWeather(S.weather);
  if (anyOverlayOpen()) return;
  if (S.mode === 'idle') startCharge();
  else if (S.mode === 'bite') hookFish();
  else if (S.mode === 'waiting') missFish('You struck at a ripple — spooked it. Wait for the dip and the !');
  else if (S.mode === 'fight') S.holding = true;
}
function pressUp() {
  if (S.mode === 'charging') releaseCast();
  S.holding = false;
}
function bindInput() {
  const btn = $('castbtn');
  btn.addEventListener('pointerdown', e => { e.preventDefault(); pressDown(); });
  window.addEventListener('pointerup', pressUp);
  $('lake').addEventListener('pointerdown', () => { if (S.mode !== 'idle') pressDown(); });
  window.addEventListener('keydown', e => {
    if (e.repeat) return;
    const k = e.key.toLowerCase();
    if (k === ' ' || k === 'enter') { e.preventDefault(); pressDown(); }
    else if (k === 'j') openOverlay($('ov-journal').classList.contains('open') ? null : 'ov-journal');
    else if (k === 'b') openOverlay($('ov-shop').classList.contains('open') ? null : 'ov-shop');
    else if (k === 'h') openOverlay($('ov-help').classList.contains('open') ? null : 'ov-help');
    else if (k === 'm') toggleMute();
    else if (k === 'p') { S.paused = !S.paused; toast(S.paused ? 'Paused.' : 'Back to the water.'); }
    else if (k === 'escape') openOverlay(null);
    else if (['1','2','3','4'].includes(k) && S.ownedBaits[+k - 1]) {
      S.gear.bait = +k - 1; toast('Bait: ' + BAITS[S.gear.bait].name);
      refreshHUD(); if ($('ov-shop').classList.contains('open')) renderShop(); save();
    }
  });
  window.addEventListener('keyup', e => {
    if (e.key === ' ' || e.key === 'Enter') pressUp();
  });
  $('btn-journal').addEventListener('click', () => openOverlay('ov-journal'));
  $('btn-shop').addEventListener('click', () => openOverlay('ov-shop'));
  $('btn-help').addEventListener('click', () => openOverlay('ov-help'));
  $('btn-mute').addEventListener('click', toggleMute);
  $('btn-sell').addEventListener('click', sellCreel);
  $('btn-nextday').addEventListener('click', nextDay);
  document.querySelectorAll('[data-close]').forEach(b =>
    b.addEventListener('click', () => openOverlay(null)));
}
function toggleMute() {
  const m = Snd.toggleMute();
  $('btn-mute').textContent = m ? 'Muted [M]' : 'Sound [M]';
  toast(m ? 'Sound off.' : 'Sound on.');
}

/* ---------- showcase scenes (?scene=cast|fight|journal|shop) ----------
   Real game states, seeded rich so a screenshot shows the systems:
   counted catches, journal progress, ledger values, gear tiers. */
function seedRichDay() {
  S.day = 4; S.coins = 486; S.weather = 'clear';
  S.gear = { rod: 1, bait: 1, line: 1, lantern: true, creel: 1 };
  S.ownedBaits = [true, true, false, false];
  S.journal = { minnow:{count:6,bestKg:0.28}, perch:{count:9,bestKg:1.02},
    dace:{count:4,bestKg:0.55}, gudgeon:{count:3,bestKg:0.71},
    roach:{count:5,bestKg:1.31}, tench:{count:3,bestKg:2.44},
    pike:{count:4,bestKg:4.18}, bream:{count:6,bestKg:2.05},
    rudd:{count:2,bestKg:1.47}, trout:{count:2,bestKg:2.86},
    char:{count:1,bestKg:3.42}, koi:{count:1,bestKg:3.9} };
  S.creel = [
    { sp:'perch', kg:0.84, cm:34, value:19, hour:'06:40' },
    { sp:'tench', kg:2.44, cm:52, value:94, hour:'07:15' },
    { sp:'pike',  kg:3.61, cm:78, value:168, hour:'09:02' },
    { sp:'rudd',  kg:1.47, cm:41, value:79, hour:'17:48' },
    { sp:'char',  kg:3.42, cm:66, value:298, hour:'18:20' },
    { sp:'roach', kg:1.12, cm:36, value:39, hour:'18:47' },
  ];
  S.caughtToday = 6;
  S.dayValue = S.creel.reduce((a, c) => a + c.value, 0);
  S.bestToday = 'Ember Char 3.42 kg'; S.bestTodayValue = 298;
  S.totalCaught = 46; S.totalEarned = 2140;
  S.quest = { speciesId:'pike', name:'Reed Pike', need:3, have:2, reward:420 };
  S.questDone = false;
}
function applyScene(name) {
  seedRichDay(); seedShadows();
  if (name === 'cast') {
    S.hour = 6.85; S.mode = 'charging'; S.power = 0.69; S.holding = true;
    S.rodAngle = lerp(-0.45, -1.25, S.power); S.rodBend = S.power * 0.8;
    S.preview = castPreview(S.power).pts;
    setPrompt('Charging the cast… release in the pale band.' +
      '<small>Reed beds at 69% power — pike and tench water. Dawn bite is on.</small>');
    $('meter-fill').style.width = '69%';
    $('meter-val').textContent = '69% → Reed beds';
    $('meter2-name').textContent = 'creel 6/14';
    $('meter2-fill').style.width = '43%';
    $('meter2-val').textContent = 'day ' + S.dayValue + ' coins';
  } else if (name === 'fight') {
    S.hour = 18.8; S.weather = 'clear';
    const sp = speciesById('sturgeon');
    S.mode = 'fight'; S.holding = true;
    S.fight = { sp, kg: 9.8, cm: 128, value: 1176, x: 862, dist: 38, maxDist: 52,
      tension: 0.88, stamina: 0.62, maxStamina: 1.4, surging: true,
      surgeAt: 0, surgeUntil: performance.now() + 60000, lift: 1.0, len: 208 };
    S.lineTo = { x: 862 - 208 * 0.44, y: WATER_Y - 52 };
    S.rodBend = 1.1; S.rodAngle = -0.97;
    setPrompt('<span class="warn">SURGE! Let go of the reel!</span>' +
      '<small>Old Cartographer, 9.8 kg — holding now snaps the Braided Reedline.</small>');
    $('meter-name').textContent = 'line tension';
    $('meter-fill').style.width = '88%';
    $('meter-val').textContent = '88% — DANGER';
    const sweet = $('meter-sweet'); sweet.style.left = '82%'; sweet.style.width = '18%';
    $('meter2-name').textContent = 'fish stamina';
    $('meter2-fill').style.width = '44%';
    $('meter2-val').textContent = '38 m out';
  } else if (name === 'journal') {
    S.hour = 19.05; S.mode = 'idle'; idlePrompt(); openOverlay('ov-journal');
  } else if (name === 'shop') {
    S.hour = 19.15; S.mode = 'idle'; idlePrompt(); openOverlay('ov-shop');
  }
  refreshHUD();
}
/* ---------- boot ---------- */
function fitStage() {
  const scale = Math.min(window.innerWidth / 1280, window.innerHeight / 720);
  $('stage').style.transform = 'scale(' + scale + ')';
}
function boot() {
  const params = new URLSearchParams(location.search);
  const scene = params.get('scene');
  if (!scene && load() && S.day) { /* returning angler */ }
  if (!S.quest) S.quest = makeQuest(S.day, RNG);
  seedShadows();
  bindInput(); fitStage();
  window.addEventListener('resize', fitStage);
  if (scene) applyScene(scene);
  else { idlePrompt(); refreshHUD();
    if (S.caughtToday === 0 && S.day === 1)
      toast('Day 1 on the Glassreed. Hold Space to cast — dawn bites best.', 4200); }
  const ctx = $('lake').getContext('2d');
  const frame = now => {
    if (!scene) update(now);
    else { /* keep water alive behind showcase states */
      for (const f of S.shadows) { f.x += f.dir * f.speed * 0.016;
        if (f.x > 1230) f.dir = -1; if (f.x < 445) f.dir = 1; }
    }
    drawScene(ctx, S, now / 1000);
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
  setInterval(() => { if (!scene && phaseOf(S.hour) !== 'night' && RNG() < 0.4)
    Snd.ambientBird(); }, 9000);
}
document.addEventListener('DOMContentLoaded', boot);
