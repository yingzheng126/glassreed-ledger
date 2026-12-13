'use strict';
/* Glassreed Ledger — canvas renderer. Layered painted scene:
   sky by tide-clock hour, ridges, reed beds, glassy water with
   fish shadows, pier and angler, line, bobber and hooked fish. */
const W = 1280, H = 720, WATER_Y = 408;
const PALETTES = [
  { h: 5.5,  sky:['#2c3e63','#7a6a8f','#e8a37c'], sun:'#ffb37a', far:'#4a5578', near:'#33455c',
    water:['#7d8fa8','#42597a','#22364f'], reed:'#3d5c4a', glow:0.55 },
  { h: 8,    sky:['#7ec8e8','#bfe6f2','#fdf3d0'], sun:'#fff3b0', far:'#7fa3b8', near:'#4e7d6b',
    water:['#a8d8e0','#4f97ad','#25617d'], reed:'#4d8560', glow:0.25 },
  { h: 13,   sky:['#5db4e8','#a5dcf5','#eaf9ff'], sun:'#fffbe0', far:'#86aec2', near:'#54826e',
    water:['#9fd4e2','#4592ae','#1f5c7a'], reed:'#548a62', glow:0.18 },
  { h: 17.5, sky:['#6a8fc4','#e8b07e','#ffd9a0'], sun:'#ffcf87', far:'#6d7396', near:'#43586a',
    water:['#c9b18e','#6d7f96','#334a63'], reed:'#476b52', glow:0.5 },
  { h: 19.5, sky:['#3a3f6e','#a85f7d','#ff9d6b'], sun:'#ff8f5e', far:'#4c4a72', near:'#2f4055',
    water:['#a87d8a','#545a7d','#27354f'], reed:'#33503f', glow:0.8 },
  { h: 21,   sky:['#101c38','#24355c','#3d4f73'], sun:'#f4f0d8', far:'#26324e', near:'#1a2a3c',
    water:['#4a5f82','#2a3f5e','#16263d'], reed:'#223d2f', glow:1.0 },
  { h: 23,   sky:['#0a1428','#1a2a48','#2c3f5e'], sun:'#eef0dc', far:'#1e2a42', near:'#142334',
    water:['#3d5170','#223650','#101f33'], reed:'#1c3327', glow:1.0 },
];
function hexRgb(hx) { return [parseInt(hx.slice(1,3),16), parseInt(hx.slice(3,5),16), parseInt(hx.slice(5,7),16)]; }
function mix(a, b, t) {
  const A = hexRgb(a), B = hexRgb(b);
  return 'rgb(' + A.map((v,i) => Math.round(v + (B[i]-v)*t)).join(',') + ')';
}
function paletteAt(hour) {
  let a = PALETTES[0], b = PALETTES[PALETTES.length-1];
  for (let i = 0; i < PALETTES.length - 1; i++)
    if (hour >= PALETTES[i].h && hour <= PALETTES[i+1].h) { a = PALETTES[i]; b = PALETTES[i+1]; break; }
  if (hour < PALETTES[0].h) { a = PALETTES[PALETTES.length-1]; b = PALETTES[0]; }
  const t = Math.max(0, Math.min(1, (hour - a.h) / Math.max(0.01, b.h - a.h)));
  return { sky: a.sky.map((c,i) => mix(c, b.sky[i], t)), sun: mix(a.sun,b.sun,t),
           far: mix(a.far,b.far,t), near: mix(a.near,b.near,t),
           water: a.water.map((c,i) => mix(c, b.water[i], t)),
           reed: mix(a.reed,b.reed,t), glow: a.glow + (b.glow-a.glow)*t };
}
/* deterministic pseudo-random from a seed, for stable scenery */
function srand(seed) { let s = seed >>> 0; return () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296; }
const SCENERY = (() => {
  const r = srand(20261213), stars = [], reedsBack = [], reedsFront = [], trees = [], sparkles = [];
  for (let i = 0; i < 130; i++) stars.push({ x: r()*W, y: r()*300, s: 0.6 + r()*1.6, tw: r()*6.28 });
  for (let i = 0; i < 52; i++) reedsBack.push({ x: 660 + r()*600, h: 34 + r()*52, lean: (r()-0.5)*16, ph: r()*6.28 });
  for (let i = 0; i < 46; i++) reedsFront.push({ x: r()*W, h: 60 + r()*95, lean: (r()-0.5)*22, ph: r()*6.28 });
  for (let i = 0; i < 60; i++) trees.push({ x: r()*W, s: 0.6 + r()*1.1 });
  for (let i = 0; i < 150; i++) sparkles.push({ x: r()*W, y: WATER_Y + 8 + r()*(H-WATER_Y-90), w: 8 + r()*30, ph: r()*6.28 });
  return { stars, reedsBack, reedsFront, trees, sparkles };
})();
function ridge(ctx, baseY, amp, seed, color) {
  const r = srand(seed); ctx.fillStyle = color; ctx.beginPath(); ctx.moveTo(0, WATER_Y + 4);
  let y = baseY;
  for (let x = 0; x <= W; x += 64) { y = baseY + Math.sin(x*0.004 + seed) * amp + (r()-0.5) * amp * 0.7;
    ctx.lineTo(x, y); }
  ctx.lineTo(W, WATER_Y + 4); ctx.closePath(); ctx.fill();
}
function drawSky(ctx, S, t, pal) {
  const g = ctx.createLinearGradient(0, 0, 0, WATER_Y);
  g.addColorStop(0, pal.sky[0]); g.addColorStop(0.62, pal.sky[1]); g.addColorStop(1, pal.sky[2]);
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, WATER_Y + 2);
  const night = phaseOf(S.hour) === 'night' || S.hour < 6.2;
  if (night) for (const st of SCENERY.stars) {
    ctx.globalAlpha = 0.35 + 0.6 * Math.abs(Math.sin(t*0.7 + st.tw));
    ctx.fillStyle = '#fffbe8'; ctx.beginPath(); ctx.arc(st.x, st.y, st.s, 0, 6.29); ctx.fill();
  }
  ctx.globalAlpha = 1;
  /* sun / moon travels an arc with the tide-clock */
  const dayT = Math.max(0, Math.min(1, (S.hour - 5.5) / 16));
  const sx = 180 + dayT * 920, sy = 330 - Math.sin(dayT * Math.PI) * 235;
  const halo = ctx.createRadialGradient(sx, sy, 4, sx, sy, 150);
  halo.addColorStop(0, pal.sun); halo.addColorStop(0.25, 'rgba(255,220,150,0.35)');
  halo.addColorStop(1, 'rgba(255,220,150,0)');
  ctx.fillStyle = halo; ctx.beginPath(); ctx.arc(sx, sy, 150, 0, 6.29); ctx.fill();
  ctx.fillStyle = pal.sun; ctx.beginPath(); ctx.arc(sx, sy, night ? 24 : 34, 0, 6.29); ctx.fill();
  if (night) { ctx.fillStyle = pal.sky[0]; ctx.globalAlpha = 0.85;
    ctx.beginPath(); ctx.arc(sx + 11, sy - 6, 20, 0, 6.29); ctx.fill(); ctx.globalAlpha = 1; }
  /* drifting clouds */
  ctx.fillStyle = 'rgba(255,255,255,0.34)';
  for (let i = 0; i < 6; i++) {
    const cx = ((i * 263 + t * (4 + i)) % (W + 320)) - 160, cy = 52 + i * 34;
    ctx.beginPath();
    ctx.ellipse(cx, cy, 74, 17, 0, 0, 6.29); ctx.ellipse(cx + 44, cy + 5, 52, 13, 0, 0, 6.29);
    ctx.ellipse(cx - 48, cy + 6, 46, 12, 0, 0, 6.29); ctx.fill();
  }
  /* distant birds at dawn/dusk */
  if (phaseOf(S.hour) !== 'night') {
    ctx.strokeStyle = 'rgba(30,45,60,0.65)'; ctx.lineWidth = 2;
    for (let i = 0; i < 5; i++) {
      const bx = ((t * 22 + i * 130) % (W + 120)) - 60, by = 96 + i * 22 + Math.sin(t + i) * 6;
      const flap = Math.sin(t * 6 + i * 2) * 5;
      ctx.beginPath(); ctx.moveTo(bx - 11, by + flap); ctx.quadraticCurveTo(bx, by - 4, bx + 1, by);
      ctx.quadraticCurveTo(bx + 3, by - 4, bx + 13, by + flap); ctx.stroke();
    }
  }
  ridge(ctx, 300, 46, 7, pal.far);
  ridge(ctx, 348, 30, 19, pal.near);
  /* pine silhouettes on the near ridge */
  ctx.fillStyle = pal.near;
  for (const tr of SCENERY.trees) {
    const ty = 372 + Math.sin(tr.x * 0.004 + 19) * 18, s = tr.s;
    ctx.beginPath(); ctx.moveTo(tr.x, ty - 34*s); ctx.lineTo(tr.x - 10*s, ty);
    ctx.lineTo(tr.x + 10*s, ty); ctx.closePath(); ctx.fill();
  }
}

function drawWater(ctx, S, t, pal) {
  const g = ctx.createLinearGradient(0, WATER_Y, 0, H);
  g.addColorStop(0, pal.water[0]); g.addColorStop(0.35, pal.water[1]); g.addColorStop(1, pal.water[2]);
  ctx.fillStyle = g; ctx.fillRect(0, WATER_Y, W, H - WATER_Y);
  /* sun glitter path */
  const dayT = Math.max(0, Math.min(1, (S.hour - 5.5) / 16));
  const sx = 180 + dayT * 920;
  const gl = ctx.createLinearGradient(sx - 90, 0, sx + 90, 0);
  gl.addColorStop(0, 'rgba(255,230,160,0)'); gl.addColorStop(0.5, 'rgba(255,230,160,' + (0.1 + pal.glow*0.22) + ')');
  gl.addColorStop(1, 'rgba(255,230,160,0)');
  ctx.fillStyle = gl; ctx.fillRect(sx - 90, WATER_Y, 180, H - WATER_Y);
  /* moving sparkle dashes */
  ctx.lineWidth = 2;
  for (const sp of SCENERY.sparkles) {
    const a = 0.1 + 0.3 * Math.abs(Math.sin(t * 1.4 + sp.ph));
    ctx.strokeStyle = 'rgba(255,250,225,' + a.toFixed(3) + ')';
    const wob = Math.sin(t * 0.9 + sp.ph) * 7;
    ctx.beginPath(); ctx.moveTo(sp.x + wob, sp.y); ctx.lineTo(sp.x + wob + sp.w, sp.y); ctx.stroke();
  }
  /* depth-zone tints + labels, so spots read at a glance */
  ctx.font = '600 13px Georgia, serif'; ctx.textAlign = 'center';
  const tints = ['rgba(255,240,190,0.07)', 'rgba(90,200,140,0.08)', 'rgba(20,40,110,0.20)'];
  ZONES.forEach((z, i) => {
    ctx.fillStyle = tints[i]; ctx.fillRect(z.x0, WATER_Y, z.x1 - z.x0, H - WATER_Y - 96);
    ctx.fillStyle = 'rgba(255,248,225,0.75)';
    ctx.fillText(z.name.toUpperCase(), (z.x0 + z.x1) / 2, WATER_Y + 24);
    ctx.font = 'italic 11.5px Georgia, serif'; ctx.fillStyle = 'rgba(255,248,225,0.55)';
    ctx.fillText(z.blurb, (z.x0 + z.x1) / 2, WATER_Y + 41);
    ctx.font = '600 13px Georgia, serif';
  });
  /* lily pads in the shallows */
  for (let i = 0; i < 7; i++) {
    const lx = 470 + i * 38 + Math.sin(t * 0.6 + i * 2) * 3, ly = 520 + (i % 3) * 34;
    ctx.fillStyle = 'rgba(52,110,72,0.85)';
    ctx.beginPath(); ctx.ellipse(lx, ly, 17, 6, 0, 0.4, 5.9); ctx.fill();
    if (i % 3 === 0) { ctx.fillStyle = '#f2a7c3';
      ctx.beginPath(); ctx.arc(lx + 5, ly - 4, 4.5, 0, 6.29); ctx.fill(); }
  }
}
function drawReeds(ctx, list, t, pal, front) {
  ctx.lineCap = 'round';
  for (const r of list) {
    const sway = Math.sin(t * 1.1 + r.ph) * 5;
    const baseY = front ? H - 88 : WATER_Y + 66;
    ctx.strokeStyle = pal.reed; ctx.lineWidth = front ? 4 : 3;
    ctx.beginPath(); ctx.moveTo(r.x, baseY);
    ctx.quadraticCurveTo(r.x + r.lean * 0.4, baseY - r.h * 0.6, r.x + r.lean + sway, baseY - r.h);
    ctx.stroke();
    /* cattail head on some */
    if (r.h > 86) { ctx.fillStyle = '#6b4a2c';
      ctx.beginPath(); ctx.ellipse(r.x + r.lean + sway, baseY - r.h + 8, 3.4, 11, 0.15, 0, 6.29); ctx.fill(); }
    /* glassy seed plume */
    ctx.fillStyle = 'rgba(240,230,195,0.75)';
    ctx.beginPath(); ctx.ellipse(r.x + r.lean + sway, baseY - r.h - 4, 2.6, 8, 0.2, 0, 6.29); ctx.fill();
  }
}
function drawFishShape(ctx, sp, x, y, len, dir, alpha, wiggle) {
  /* one parametric fish: body by shape, tail, dorsal + pectoral fins, eye, stripes */
  const hgt = len * { slim:0.3, deep:0.52, long:0.24, round:0.46, flat:0.6 }[sp.shape];
  ctx.save(); ctx.translate(x, y); ctx.scale(dir, 1); ctx.globalAlpha = alpha;
  const body = ctx.createLinearGradient(0, -hgt/2, 0, hgt/2);
  body.addColorStop(0, 'hsl(' + sp.hue + ',55%,62%)');
  body.addColorStop(0.55, 'hsl(' + sp.hue + ',60%,44%)');
  body.addColorStop(1, 'hsl(' + sp.hue + ',65%,30%)');
  const wag = Math.sin(wiggle) * len * 0.06;
  /* tail */
  ctx.fillStyle = 'hsl(' + sp.fin + ',70%,45%)';
  ctx.beginPath(); ctx.moveTo(-len*0.42, 0);
  ctx.lineTo(-len*0.62, -hgt*0.55 + wag); ctx.lineTo(-len*0.56, wag*0.4);
  ctx.lineTo(-len*0.62, hgt*0.55 + wag); ctx.closePath(); ctx.fill();
  /* body */
  ctx.fillStyle = body; ctx.beginPath();
  ctx.moveTo(len*0.5, 0);
  ctx.quadraticCurveTo(len*0.18, -hgt*0.62, -len*0.3, -hgt*0.3);
  ctx.quadraticCurveTo(-len*0.48, 0, -len*0.3, hgt*0.3);
  ctx.quadraticCurveTo(len*0.18, hgt*0.62, len*0.5, 0);
  ctx.fill();
  /* belly sheen */
  ctx.fillStyle = 'rgba(255,255,255,0.35)'; ctx.beginPath();
  ctx.ellipse(len*0.08, hgt*0.2, len*0.3, hgt*0.18, 0, 0, 6.29); ctx.fill();
  /* stripes / spots by species flavour */
  ctx.strokeStyle = 'hsla(' + sp.hue + ',70%,22%,0.55)'; ctx.lineWidth = Math.max(1.5, len*0.03);
  for (let i = 0; i < 3; i++) { const sx = len*(0.22 - i*0.2);
    ctx.beginPath(); ctx.moveTo(sx, -hgt*0.34); ctx.quadraticCurveTo(sx - len*0.05, 0, sx, hgt*0.34); ctx.stroke(); }
  /* dorsal + pectoral fins */
  ctx.fillStyle = 'hsla(' + sp.fin + ',75%,50%,0.9)';
  ctx.beginPath(); ctx.moveTo(len*0.12, -hgt*0.42); ctx.lineTo(-len*0.05, -hgt*0.78);
  ctx.lineTo(-len*0.24, -hgt*0.36); ctx.closePath(); ctx.fill();
  ctx.beginPath(); ctx.ellipse(len*0.16, hgt*0.3, len*0.13, hgt*0.16, 0.7, 0, 6.29); ctx.fill();
  /* gill + eye + mouth */
  ctx.strokeStyle = 'rgba(20,30,40,0.5)'; ctx.lineWidth = 1.6;
  ctx.beginPath(); ctx.arc(len*0.3, 0, hgt*0.34, -1.1, 1.1); ctx.stroke();
  ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(len*0.36, -hgt*0.14, Math.max(2.4, len*0.045), 0, 6.29); ctx.fill();
  ctx.fillStyle = '#14202c'; ctx.beginPath(); ctx.arc(len*0.375, -hgt*0.14, Math.max(1.4, len*0.026), 0, 6.29); ctx.fill();
  ctx.strokeStyle = 'rgba(20,30,40,0.65)';
  ctx.beginPath(); ctx.arc(len*0.47, hgt*0.08, len*0.05, 0.4, 2.4); ctx.stroke();
  if (sp.id === 'catfish' || sp.id === 'sturgeon') { /* whiskers */
    ctx.strokeStyle = 'rgba(240,240,220,0.8)'; ctx.lineWidth = 1.6;
    for (const s of [-1, 1]) { ctx.beginPath(); ctx.moveTo(len*0.46, hgt*0.1*s);
      ctx.quadraticCurveTo(len*0.62, hgt*0.3*s, len*0.7, hgt*0.16*s); ctx.stroke(); }
  }
  if (sp.id === 'eel') { ctx.fillStyle = 'rgba(160,255,210,0.5)';
    ctx.beginPath(); ctx.arc(len*0.3, 0, len*0.1, 0, 6.29); ctx.fill(); }
  ctx.restore();
}

function drawPierAndAngler(ctx, S, t, pal) {
  /* pier planks from the left bank */
  ctx.fillStyle = '#5d4630'; ctx.fillRect(0, 452, 408, 16);
  ctx.fillStyle = '#6f563c';
  for (let x = 6; x < 400; x += 34) ctx.fillRect(x, 450, 30, 6);
  ctx.fillStyle = '#4a3826';
  for (const px of [40, 150, 262, 378]) ctx.fillRect(px, 466, 13, 96);
  ctx.strokeStyle = 'rgba(255,250,230,0.35)'; ctx.lineWidth = 2;
  for (const px of [46, 156, 268, 384]) {
    ctx.beginPath(); ctx.ellipse(px, 562, 26 + Math.sin(t*1.6+px)*4, 5, 0, 0, 6.29); ctx.stroke(); }
  /* creel basket + tackle box on the pier */
  ctx.fillStyle = '#8a6a42'; ctx.beginPath();
  ctx.moveTo(96, 452); ctx.lineTo(104, 420); ctx.lineTo(152, 420); ctx.lineTo(160, 452); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = '#6d5230'; ctx.lineWidth = 2;
  for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.moveTo(100 + i*3, 428 + i*7); ctx.lineTo(156 - i*3, 428 + i*7); ctx.stroke(); }
  ctx.fillStyle = '#3f6b5e'; ctx.fillRect(196, 430, 52, 22);
  ctx.fillStyle = '#d8b25e'; ctx.fillRect(216, 424, 12, 8);
  /* lantern post (lit at dusk/night or when owned) */
  const lit = S.gear.lantern && (phaseOf(S.hour) === 'night' || phaseOf(S.hour) === 'dusk');
  ctx.fillStyle = '#3c2e20'; ctx.fillRect(352, 356, 7, 96);
  ctx.fillRect(338, 350, 36, 7);
  if (S.gear.lantern) {
    if (lit) { const lg = ctx.createRadialGradient(356, 374, 2, 356, 374, 120);
      lg.addColorStop(0, 'rgba(255,205,110,0.75)'); lg.addColorStop(1, 'rgba(255,205,110,0)');
      ctx.fillStyle = lg; ctx.beginPath(); ctx.arc(356, 374, 120, 0, 6.29); ctx.fill(); }
    ctx.fillStyle = lit ? '#ffd98a' : '#9db8ad';
    ctx.beginPath(); ctx.arc(356, 374, 10, 0, 6.29); ctx.fill();
    ctx.strokeStyle = '#3c2e20'; ctx.lineWidth = 2.4;
    ctx.strokeRect(346, 361, 20, 26);
  }
  /* angler silhouette with hat, scarf, rod arm follows game state */
  const ax = 300, ay = 452, bob = Math.sin(t * 1.7) * 1.6;
  ctx.fillStyle = '#22303e';
  ctx.beginPath(); ctx.ellipse(ax, ay - 62 + bob, 17, 34, 0.08, 0, 6.29); ctx.fill(); /* torso */
  ctx.fillRect(ax - 13, ay - 34, 10, 34); ctx.fillRect(ax + 4, ay - 34, 10, 34);      /* legs */
  ctx.fillStyle = '#e8b98d'; ctx.beginPath(); ctx.arc(ax + 3, ay - 104 + bob, 12, 0, 6.29); ctx.fill();
  ctx.fillStyle = '#7a4a2e'; /* hat */
  ctx.beginPath(); ctx.ellipse(ax + 3, ay - 112 + bob, 21, 5, -0.06, 0, 6.29); ctx.fill();
  ctx.fillRect(ax - 8, ay - 126 + bob, 22, 14);
  ctx.fillStyle = '#c4533c'; /* scarf, flutters in wind */
  const flut = S.weather === 'wind' ? Math.sin(t * 7) * 6 : Math.sin(t * 2.4) * 2.5;
  ctx.beginPath(); ctx.moveTo(ax - 6, ay - 94 + bob);
  ctx.quadraticCurveTo(ax - 30, ay - 90 + flut, ax - 44, ay - 78 + flut * 1.6);
  ctx.lineTo(ax - 40, ay - 68 + flut * 1.6);
  ctx.quadraticCurveTo(ax - 22, ay - 78 + bob, ax - 4, ay - 84 + bob); ctx.closePath(); ctx.fill();
  /* arm to rod grip */
  const grip = rodGrip(S), tip = rodTip(S, t);
  ctx.strokeStyle = '#22303e'; ctx.lineWidth = 9; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(ax + 8, ay - 82 + bob); ctx.lineTo(grip.x, grip.y); ctx.stroke();
  ctx.fillStyle = '#e8b98d'; ctx.beginPath(); ctx.arc(grip.x, grip.y, 6, 0, 6.29); ctx.fill();
  /* rod, bending with tension / cast charge */
  const bend = S.rodBend || 0;
  ctx.strokeStyle = '#4a3220'; ctx.lineWidth = 4.4;
  ctx.beginPath(); ctx.moveTo(grip.x - 26, grip.y + 14);
  ctx.quadraticCurveTo((grip.x + tip.x)/2, (grip.y + tip.y)/2 - bend * 26, tip.x, tip.y);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(240,230,200,0.5)'; ctx.lineWidth = 1.2;
  for (let i = 1; i <= 4; i++) { const u = i / 5;
    const px = grip.x + (tip.x - grip.x) * u, py = grip.y + (tip.y - grip.y) * u - bend * 20 * Math.sin(u * 3.14);
    ctx.beginPath(); ctx.arc(px, py + 4, 3, 0, 6.29); ctx.stroke(); }
  return tip;
}
function rodGrip(S) { return { x: 330, y: 382 }; }
function rodTip(S, t) {
  const a = S.rodAngle; /* radians, set by game state */
  const len = 205;
  return { x: 330 + Math.cos(a) * len, y: 382 + Math.sin(a) * len + Math.sin(t * 1.7) * 1.5 };
}
function drawLineAndBobber(ctx, S, t, tip) {
  if (!S.lineTo) return;
  const p = S.lineTo, taut = S.mode === 'fight';
  ctx.strokeStyle = taut ? 'rgba(255,240,200,0.95)' : 'rgba(245,245,235,0.75)';
  ctx.lineWidth = taut ? 2.2 : 1.6;
  ctx.beginPath(); ctx.moveTo(tip.x, tip.y);
  if (taut) ctx.lineTo(p.x, p.y);
  else ctx.quadraticCurveTo((tip.x + p.x)/2, Math.max(tip.y, p.y) + 46, p.x, p.y);
  ctx.stroke();
  if (S.mode === 'casting' || S.mode === 'waiting' || S.mode === 'bite') {
    /* red-white bobber */
    ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(Math.sin(t * 2.2) * 0.14);
    ctx.fillStyle = '#e84a3c'; ctx.beginPath(); ctx.arc(0, 0, 8, Math.PI, 0); ctx.fill();
    ctx.fillStyle = '#fdf6e0'; ctx.beginPath(); ctx.arc(0, 0, 8, 0, Math.PI); ctx.fill();
    ctx.fillStyle = '#e84a3c'; ctx.fillRect(-1.6, -17, 3.2, 10);
    ctx.restore();
    if (S.mode !== 'casting') { /* ripples around bobber */
      ctx.strokeStyle = 'rgba(255,250,230,0.55)'; ctx.lineWidth = 2;
      for (let i = 0; i < 3; i++) {
        const rr = ((t * 26 + i * 22) % 66) + 8;
        ctx.globalAlpha = 0.65 * (1 - rr / 74);
        ctx.beginPath(); ctx.ellipse(p.x, WATER_Y + 6 + (p.y - WATER_Y), rr, rr * 0.24, 0, 0, 6.29); ctx.stroke();
      }
      ctx.globalAlpha = 1;
    }
  }
  if (S.mode === 'bite') { /* the readable bite: big ! + splash ring */
    const pulse = 1 + Math.sin(t * 18) * 0.16;
    ctx.save(); ctx.translate(p.x, p.y - 58); ctx.scale(pulse, pulse);
    ctx.font = 'bold 52px Georgia, serif'; ctx.textAlign = 'center';
    ctx.lineWidth = 7; ctx.strokeStyle = 'rgba(90,30,10,0.85)';
    ctx.strokeText('!', 0, 0); ctx.fillStyle = '#ffd23e'; ctx.fillText('!', 0, 0);
    ctx.restore();
  }
}

function drawShadowsAndFight(ctx, S, t) {
  /* ambient fish shadows cruising under the surface */
  for (const f of S.shadows) {
    const sp = speciesById(f.sp);
    drawFishShape(ctx, sp, f.x, f.y, f.len, f.dir, 0.34, t * 6 + f.ph);
  }
  /* the hooked fish: thrashing at the end of the line */
  if (S.mode === 'fight' && S.fight) {
    const f = S.fight, sp = f.sp;
    const fx = f.x, fy = WATER_Y + 26 + Math.sin(t * 3.1) * 9 - f.lift * 34;
    /* boiling water + spray */
    ctx.strokeStyle = 'rgba(255,252,240,0.8)'; ctx.lineWidth = 2.4;
    for (let i = 0; i < 3; i++) {
      const rr = 34 + i * 26 + Math.sin(t * 7 + i) * 7;
      ctx.globalAlpha = 0.75 - i * 0.2;
      ctx.beginPath(); ctx.ellipse(fx, WATER_Y + 12, rr, rr * 0.22, 0, 0, 6.29); ctx.stroke();
    }
    ctx.globalAlpha = 1;
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * 6.28 + t * 2, r = 20 + (i % 5) * 13;
      ctx.fillStyle = 'rgba(255,255,255,0.85)';
      ctx.beginPath(); ctx.arc(fx + Math.cos(a) * r, WATER_Y + 4 - Math.abs(Math.sin(a + t * 5)) * 26,
        2.4, 0, 6.29); ctx.fill();
    }
    drawFishShape(ctx, sp, fx, fy, f.len, -1, 1, t * 13);
    if (f.surging) { /* surge warning banner over the fish */
      ctx.font = 'bold 25px Georgia, serif'; ctx.textAlign = 'center';
      const label = '⚠ SURGE — LET GO!';
      ctx.lineWidth = 6; ctx.strokeStyle = 'rgba(80,20,8,0.9)';
      ctx.strokeText(label, fx, WATER_Y - 66);
      ctx.fillStyle = '#ffcf4d'; ctx.fillText(label, fx, WATER_Y - 66);
    } else {
      ctx.font = 'bold 19px Georgia, serif'; ctx.textAlign = 'center';
      const label = sp.name + ' · ' + f.kg.toFixed(1) + ' kg · ' + Math.max(0, f.dist).toFixed(0) + ' m out';
      ctx.lineWidth = 5; ctx.strokeStyle = 'rgba(20,40,55,0.85)';
      ctx.strokeText(label, fx, WATER_Y - 60);
      ctx.fillStyle = '#fff6dd'; ctx.fillText(label, fx, WATER_Y - 60);
    }
  }
  /* cast trajectory preview while charging */
  if (S.mode === 'charging' && S.preview) {
    ctx.fillStyle = 'rgba(255,246,210,0.9)';
    for (const pt of S.preview) { ctx.beginPath(); ctx.arc(pt.x, pt.y, 3.4, 0, 6.29); ctx.fill(); }
    const land = S.preview[S.preview.length - 1];
    if (land) { ctx.strokeStyle = '#ffd968'; ctx.lineWidth = 2.6;
      ctx.beginPath(); ctx.ellipse(land.x, WATER_Y + 8, 30, 8, 0, 0, 6.29); ctx.stroke();
      ctx.font = 'bold 16px Georgia, serif'; ctx.textAlign = 'center';
      ctx.fillStyle = '#ffe9b0';
      ctx.fillText(zoneAt(land.x).name, land.x, WATER_Y - 14); }
  }
  /* particles: splashes, sparkles on catch */
  for (const p of S.particles) {
    ctx.globalAlpha = Math.max(0, p.life);
    ctx.fillStyle = p.color;
    ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 6.29); ctx.fill();
  }
  ctx.globalAlpha = 1;
}
function drawWeather(ctx, S, t) {
  if (S.weather === 'rain') {
    ctx.strokeStyle = 'rgba(210,230,250,0.55)'; ctx.lineWidth = 1.6;
    for (let i = 0; i < 130; i++) {
      const x = (i * 97 + t * 260) % W, y = (i * 61 + t * 620) % H;
      ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - 5, y + 17); ctx.stroke();
    }
    ctx.strokeStyle = 'rgba(255,255,255,0.4)';
    for (let i = 0; i < 26; i++) {
      const x = (i * 173 + 40) % W, y = WATER_Y + 16 + ((i * 53) % 190);
      const rr = ((t * 30 + i * 9) % 20) + 3;
      ctx.beginPath(); ctx.ellipse(x, y, rr, rr * 0.26, 0, 0, 6.29); ctx.stroke();
    }
  } else if (S.weather === 'fog') {
    for (let i = 0; i < 7; i++) {
      const y = 300 + i * 44, x = ((t * (7 + i * 2) + i * 240) % (W + 500)) - 250;
      const fg = ctx.createRadialGradient(x, y, 10, x, y, 300);
      fg.addColorStop(0, 'rgba(235,242,245,0.34)'); fg.addColorStop(1, 'rgba(235,242,245,0)');
      ctx.fillStyle = fg; ctx.beginPath(); ctx.ellipse(x, y, 300, 44, 0, 0, 6.29); ctx.fill();
    }
  } else if (S.weather === 'wind') {
    ctx.strokeStyle = 'rgba(255,255,255,0.4)'; ctx.lineWidth = 2;
    for (let i = 0; i < 9; i++) {
      const x = ((t * 330 + i * 211) % (W + 240)) - 120, y = 120 + i * 38;
      ctx.beginPath(); ctx.moveTo(x, y);
      ctx.quadraticCurveTo(x + 55, y - 9, x + 115, y + 2); ctx.stroke();
    }
  }
  /* vignette to keep the interface readable over the water */
  const v = ctx.createRadialGradient(W/2, H/2, 380, W/2, H/2, 820);
  v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(6,16,26,0.34)');
  ctx.fillStyle = v; ctx.fillRect(0, 0, W, H);
}
function drawScene(ctx, S, t) {
  const pal = paletteAt(S.hour);
  drawSky(ctx, S, t, pal);
  drawWater(ctx, S, t, pal);
  drawReeds(ctx, SCENERY.reedsBack, t, pal, false);
  /* zone labels redrawn over the reeds so spots always read */
  ctx.textAlign = 'center'; ctx.font = '600 13px Georgia, serif';
  for (const z of ZONES) {
    ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(18,38,52,0.55)';
    ctx.strokeText(z.name.toUpperCase(), (z.x0 + z.x1) / 2, WATER_Y + 24);
    ctx.fillStyle = 'rgba(255,248,225,0.92)';
    ctx.fillText(z.name.toUpperCase(), (z.x0 + z.x1) / 2, WATER_Y + 24);
  }
  drawShadowsAndFight(ctx, S, t);
  const tip = drawPierAndAngler(ctx, S, t, pal);
  drawLineAndBobber(ctx, S, t, tip);
  drawReeds(ctx, SCENERY.reedsFront.filter(r => r.x < 430 || r.x > 1180), t, pal, true);
  drawWeather(ctx, S, t);
}
