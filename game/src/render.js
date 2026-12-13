'use strict';
/* Glassreed Ledger — painterly canvas renderer (v2 art pass).
   Layered scene: graded sky with volumetric clouds, misted ridges and
   pine forest, glassy water with mirrored shore + sun glitter, reed
   beds in three depth planes, a volumetric angler on a grained pier,
   and parametric fish with scales, fin rays and rim light. */
const W = 1280, H = 720, WATER_Y = 408;
const PALETTES = [
  { h: 5.5,  sky:['#27355e','#7d6390','#f0a56f'], sun:'#ffb37a', far:'#55628a', mid:'#3d4f6e', near:'#2c3f52',
    water:['#8b9bb4','#46597a','#1f3350'], reed:'#3d5c4a', glow:0.6, mist:'rgba(240,200,180,' },
  { h: 8,    sky:['#6fbde6','#b7e2f0','#fdf0c4'], sun:'#fff3b0', far:'#84a9bd', mid:'#5d8a7c', near:'#40685a',
    water:['#aedbe2','#5298ae','#235e7c'], reed:'#4d8560', glow:0.28, mist:'rgba(230,245,245,' },
  { h: 13,   sky:['#4da9e6','#9fd7f4','#eaf9ff'], sun:'#fffbe0', far:'#8ab2c4', mid:'#5f8a72', near:'#436e5c',
    water:['#a2d6e4','#4793af','#1d5a78'], reed:'#548a62', glow:0.2, mist:'rgba(235,248,250,' },
  { h: 17.5, sky:['#5f86bc','#e2a878','#ffd9a0'], sun:'#ffcf87', far:'#70769a', mid:'#4d6172', near:'#374e5c',
    water:['#cdb38f','#6d7f96','#304863'], reed:'#476b52', glow:0.55, mist:'rgba(250,220,190,' },
  { h: 19.5, sky:['#333a68','#a85f7d','#ff9d6b'], sun:'#ff8f5e', far:'#514e78', mid:'#3a4560', near:'#293c4e',
    water:['#b0828e','#565c80','#25334e'], reed:'#33503f', glow:0.85, mist:'rgba(245,205,200,' },
  { h: 21,   sky:['#101c38','#24355c','#41557c'], sun:'#f4f0d8', far:'#2a3854', mid:'#20334a', near:'#17293c',
    water:['#50658a','#2c4262','#15263e'], reed:'#223d2f', glow:1.0, mist:'rgba(200,215,240,' },
  { h: 23,   sky:['#0a1428','#1a2a48','#2c3f5e'], sun:'#eef0dc', far:'#22304a', mid:'#1a2c42', near:'#122233',
    water:['#425672','#243854','#0f1e32'], reed:'#1c3327', glow:1.0, mist:'rgba(190,205,235,' },
];
function hexRgb(hx) { return [parseInt(hx.slice(1,3),16), parseInt(hx.slice(3,5),16), parseInt(hx.slice(5,7),16)]; }
function mix(a, b, t) {
  const A = hexRgb(a), B = hexRgb(b);
  return 'rgb(' + A.map((v,i) => Math.round(v + (B[i]-v)*t)).join(',') + ')';
}
function shade(rgb, f) { /* hex or rgb() string -> darker/lighter rgb() */
  const m = rgb[0] === '#' ? hexRgb(rgb) : rgb.match(/\d+/g).map(Number);
  return 'rgb(' + m.map(v => Math.max(0, Math.min(255, Math.round(v * f)))).join(',') + ')';
}
function paletteAt(hour) {
  let a = PALETTES[0], b = PALETTES[PALETTES.length-1];
  for (let i = 0; i < PALETTES.length - 1; i++)
    if (hour >= PALETTES[i].h && hour <= PALETTES[i+1].h) { a = PALETTES[i]; b = PALETTES[i+1]; break; }
  if (hour < PALETTES[0].h) { a = PALETTES[PALETTES.length-1]; b = PALETTES[0]; }
  const t = Math.max(0, Math.min(1, (hour - a.h) / Math.max(0.01, b.h - a.h)));
  return { sky: a.sky.map((c,i) => mix(c, b.sky[i], t)), sun: mix(a.sun,b.sun,t),
           far: mix(a.far,b.far,t), mid: mix(a.mid,b.mid,t), near: mix(a.near,b.near,t),
           water: a.water.map((c,i) => mix(c, b.water[i], t)),
           reed: mix(a.reed,b.reed,t), glow: a.glow + (b.glow-a.glow)*t, mist: a.mist };
}
function srand(seed) { let s = seed >>> 0; return () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296; }
const SCENERY = (() => {
  const r = srand(20261213), stars = [], reedsBack = [], reedsMid = [], reedsFront = [],
        pines = [], sparkles = [], waves = [], clouds = [], lilies = [];
  for (let i = 0; i < 150; i++) stars.push({ x: r()*W, y: r()*300, s: 0.5 + r()*1.7, tw: r()*6.28 });
  for (let i = 0; i < 90; i++) reedsBack.push({ x: 600 + r()*670, h: 30 + r()*46, lean: (r()-0.5)*14, ph: r()*6.28, w: 2 + r()*1.6 });
  for (let i = 0; i < 64; i++) reedsMid.push({ x: 640 + r()*630, h: 52 + r()*62, lean: (r()-0.5)*18, ph: r()*6.28, w: 3 + r()*2 });
  for (let i = 0; i < 40; i++) reedsFront.push({ x: (i % 2 ? 1130 + r()*160 : -30 + r()*150), h: 130 + r()*170,
    lean: (r()-0.5)*36, ph: r()*6.28, w: 6 + r()*5 });
  for (let i = 0; i < 170; i++) pines.push({ x: r()*W, s: 0.5 + r()*1.15, d: r() });
  for (let i = 0; i < 210; i++) sparkles.push({ x: r()*W, y: WATER_Y + 6 + Math.pow(r(), 1.4)*(H-WATER_Y-96),
    w: 6 + r()*34, ph: r()*6.28 });
  for (let i = 0; i < 90; i++) waves.push({ x: r()*W, y: WATER_Y + 10 + Math.pow(r(), 1.3)*(H-WATER_Y-110),
    w: 26 + r()*70, ph: r()*6.28, sp: 0.5 + r() });
  for (let i = 0; i < 7; i++) clouds.push({ x: r()*W, y: 40 + r()*118, s: 0.42 + r()*0.62, sp: 2.5 + r()*4, seed: i * 37 + 5 });
  for (let i = 0; i < 11; i++) lilies.push({ x: 452 + r()*300, y: 492 + r()*118, s: 0.7 + r()*0.9, ph: r()*6.28, flower: r() < 0.34 });
  return { stars, reedsBack, reedsMid, reedsFront, pines, sparkles, waves, clouds, lilies };
})();
/* fine film grain, pre-rendered once, kills the flat-vector feel */
const GRAIN = (() => {
  if (typeof document === 'undefined') return null;
  const c = document.createElement('canvas'); c.width = c.height = 180;
  const g = c.getContext('2d'), img = g.createImageData(180, 180), r = srand(777);
  for (let i = 0; i < img.data.length; i += 4) {
    const v = 118 + r() * 120;
    img.data[i] = img.data[i+1] = img.data[i+2] = v; img.data[i+3] = 13;
  }
  g.putImageData(img, 0, 0); return c;
})();
function rr(ctx, x, y, w, h, rad) {
  ctx.beginPath();
  ctx.moveTo(x + rad, y); ctx.arcTo(x + w, y, x + w, y + h, rad);
  ctx.arcTo(x + w, y + h, x, y + h, rad); ctx.arcTo(x, y + h, x, y, rad);
  ctx.arcTo(x, y, x + w, y, rad); ctx.closePath();
}
function sunPos(S) {
  const dayT = Math.max(0, Math.min(1, (S.hour - 5.5) / 16));
  return { x: 190 + dayT * 900, y: 336 - Math.sin(dayT * Math.PI) * 242, dayT };
}

/* ---------- sky, clouds, ridges, forest ---------- */
function ridgePath(ctx, baseY, amp, seed) {
  const r = srand(seed), pts = [];
  for (let x = -40; x <= W + 40; x += 80)
    pts.push([x, baseY + Math.sin(x*0.0038 + seed) * amp + Math.sin(x*0.011 + seed*2) * amp*0.32 + (r()-0.5)*amp*0.4]);
  ctx.beginPath(); ctx.moveTo(-40, WATER_Y + 6); ctx.lineTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length - 1; i++) {
    const mx = (pts[i][0] + pts[i+1][0]) / 2, my = (pts[i][1] + pts[i+1][1]) / 2;
    ctx.quadraticCurveTo(pts[i][0], pts[i][1], mx, my);
  }
  ctx.lineTo(W + 40, WATER_Y + 6); ctx.closePath();
  return pts;
}
function drawCloud(ctx, cx, cy, s, pal, t, seed) {
  const r = srand(seed), puffs = [];
  for (let i = 0; i < 9; i++)
    puffs.push({ dx: (i - 4) * 30 * s + (r()-0.5)*22*s, dy: (r()-0.5)*16*s - Math.abs(i-4)*-3*s,
                 rx: (34 + r()*30) * s, ry: (9 + r()*6) * s });
  /* shaded belly first, then lit tops offset toward the sun */
  for (const p of puffs) {
    ctx.fillStyle = shade(pal.sky[1], 0.82);
    ctx.globalAlpha = 0.34;
    ctx.beginPath(); ctx.ellipse(cx + p.dx, cy + p.dy + 7*s, p.rx, p.ry, 0, 0, 6.29); ctx.fill();
  }
  for (const p of puffs) {
    const g = ctx.createRadialGradient(cx + p.dx - p.rx*0.3, cy + p.dy - p.ry*0.7, 2,
                                       cx + p.dx, cy + p.dy, p.rx);
    g.addColorStop(0, 'rgba(255,250,240,0.82)');
    g.addColorStop(0.55, 'rgba(255,244,228,0.42)');
    g.addColorStop(1, 'rgba(255,240,220,0)');
    ctx.globalAlpha = 0.72; ctx.fillStyle = g;
    ctx.beginPath(); ctx.ellipse(cx + p.dx, cy + p.dy, p.rx, p.ry, 0, 0, 6.29); ctx.fill();
  }
  ctx.globalAlpha = 1;
}
function drawSky(ctx, S, t, pal) {
  const g = ctx.createLinearGradient(0, 0, 0, WATER_Y);
  g.addColorStop(0, pal.sky[0]); g.addColorStop(0.55, pal.sky[1]); g.addColorStop(0.88, pal.sky[2]);
  g.addColorStop(1, shade(pal.sky[2], 1.06));
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, WATER_Y + 2);
  const night = phaseOf(S.hour) === 'night' || S.hour < 6.2;
  if (night) for (const st of SCENERY.stars) {
    ctx.globalAlpha = 0.3 + 0.65 * Math.abs(Math.sin(t*0.7 + st.tw));
    ctx.fillStyle = '#fffbe8'; ctx.beginPath(); ctx.arc(st.x, st.y, st.s, 0, 6.29); ctx.fill();
    if (st.s > 1.7) { ctx.globalAlpha *= 0.5;
      ctx.fillRect(st.x - st.s*3, st.y - 0.6, st.s*6, 1.2);
      ctx.fillRect(st.x - 0.6, st.y - st.s*3, 1.2, st.s*6); }
  }
  ctx.globalAlpha = 1;
  const sun = sunPos(S);
  /* layered halo + warm bloom near horizon */
  for (const [rad, a] of [[300, 0.16], [190, 0.22], [105, 0.3]]) {
    const halo = ctx.createRadialGradient(sun.x, sun.y, 4, sun.x, sun.y, rad);
    halo.addColorStop(0, 'rgba(255,214,150,' + (a * (0.4 + pal.glow)) + ')');
    halo.addColorStop(1, 'rgba(255,214,150,0)');
    ctx.fillStyle = halo; ctx.beginPath(); ctx.arc(sun.x, sun.y, rad, 0, 6.29); ctx.fill();
  }
  const disc = ctx.createRadialGradient(sun.x - 8, sun.y - 10, 4, sun.x, sun.y, night ? 25 : 36);
  disc.addColorStop(0, '#fffdf2'); disc.addColorStop(0.7, pal.sun); disc.addColorStop(1, shade(pal.sun, 0.92));
  ctx.fillStyle = disc; ctx.beginPath(); ctx.arc(sun.x, sun.y, night ? 24 : 35, 0, 6.29); ctx.fill();
  if (night) { /* moon craters + terminator */
    ctx.fillStyle = 'rgba(190,195,180,0.5)';
    for (const [dx, dy, r] of [[-7,4,4.5],[6,9,3.2],[2,-9,2.6]]) {
      ctx.beginPath(); ctx.arc(sun.x + dx, sun.y + dy, r, 0, 6.29); ctx.fill(); }
    ctx.fillStyle = pal.sky[0]; ctx.globalAlpha = 0.55;
    ctx.beginPath(); ctx.arc(sun.x + 13, sun.y - 7, 20, 0, 6.29); ctx.fill(); ctx.globalAlpha = 1;
  }
  for (const c of SCENERY.clouds) {
    const cx = ((c.x + t * c.sp) % (W + 420)) - 210;
    drawCloud(ctx, cx, c.y, c.s, pal, t, c.seed);
  }
  if (!night) { /* birds, two loose skeins */
    ctx.strokeStyle = 'rgba(28,42,58,0.7)'; ctx.lineCap = 'round';
    for (let i = 0; i < 7; i++) {
      const bx = ((t * 20 + i * 97) % (W + 160)) - 80;
      const by = 84 + (i % 3) * 26 + Math.sin(t * 0.9 + i * 1.7) * 7, s = 0.8 + (i % 3) * 0.22;
      const flap = Math.sin(t * 6.5 + i * 2.1) * 5.5 * s;
      ctx.lineWidth = 2.1 * s; ctx.beginPath();
      ctx.moveTo(bx - 12*s, by + flap);
      ctx.quadraticCurveTo(bx - 4*s, by - 4.5*s, bx, by);
      ctx.quadraticCurveTo(bx + 4*s, by - 4.5*s, bx + 13*s, by + flap);
      ctx.stroke();
    }
  }
  /* three misted ridges */
  ridgePath(ctx, 288, 52, 7); ctx.fillStyle = pal.far; ctx.fill();
  /* rim light on the far ridge crest */
  ctx.save(); ridgePath(ctx, 288, 52, 7); ctx.clip();
  const rim = ctx.createLinearGradient(0, 220, 0, 330);
  rim.addColorStop(0, 'rgba(255,226,180,0.5)'); rim.addColorStop(0.4, 'rgba(255,226,180,0)');
  ctx.fillStyle = rim; ctx.fillRect(0, 210, W, 140); ctx.restore();
  mistBand(ctx, 330, pal, 0.32);
  ridgePath(ctx, 336, 34, 19); ctx.fillStyle = pal.mid; ctx.fill();
  mistBand(ctx, 372, pal, 0.26);
  ridgePath(ctx, 374, 20, 31); ctx.fillStyle = pal.near; ctx.fill();
  /* pine forest texture on the near shore */
  for (const tr of SCENERY.pines) {
    const ty = 396 + tr.d * 14 + Math.sin(tr.x * 0.004 + 31) * 7, s = tr.s * (0.75 + tr.d * 0.6);
    ctx.fillStyle = shade(pal.near, 0.72 + tr.d * 0.4);
    for (let tier = 0; tier < 3; tier++) {
      const wTier = (13 - tier * 3.4) * s, yTier = ty - tier * 11 * s;
      ctx.beginPath();
      ctx.moveTo(tr.x, yTier - 17 * s);
      ctx.lineTo(tr.x - wTier, yTier); ctx.lineTo(tr.x - wTier * 0.35, yTier - 2.5 * s);
      ctx.lineTo(tr.x + wTier * 0.35, yTier - 2.5 * s); ctx.lineTo(tr.x + wTier, yTier);
      ctx.closePath(); ctx.fill();
    }
    ctx.fillRect(tr.x - 1.3 * s, ty - 2, 2.6 * s, 6 * s);
  }
  mistBand(ctx, 402, pal, 0.2);
}
function mistBand(ctx, y, pal, a) {
  const g = ctx.createLinearGradient(0, y - 26, 0, y + 26);
  g.addColorStop(0, pal.mist + '0)'); g.addColorStop(0.5, pal.mist + a + ')');
  g.addColorStop(1, pal.mist + '0)');
  ctx.fillStyle = g; ctx.fillRect(0, y - 26, W, 52);
}

/* ---------- water: reflection, glitter, wavelets, lilies ---------- */
function drawWater(ctx, S, t, pal) {
  const g = ctx.createLinearGradient(0, WATER_Y, 0, H);
  g.addColorStop(0, pal.water[0]); g.addColorStop(0.3, pal.water[1]); g.addColorStop(1, pal.water[2]);
  ctx.fillStyle = g; ctx.fillRect(0, WATER_Y, W, H - WATER_Y);
  /* mirrored shore: flipped ridges, broken by horizontal shimmer slices */
  ctx.save();
  ctx.beginPath(); ctx.rect(0, WATER_Y, W, 150); ctx.clip();
  ctx.globalAlpha = 0.34;
  ctx.translate(0, WATER_Y * 2 + 6); ctx.scale(1, -1);
  ridgePath(ctx, 336, 34, 19); ctx.fillStyle = pal.mid; ctx.fill();
  ridgePath(ctx, 374, 20, 31); ctx.fillStyle = pal.near; ctx.fill();
  ctx.restore();
  ctx.globalAlpha = 1;
  /* shimmer slices erase the mirror into moving water */
  for (let i = 0; i < 46; i++) {
    const y = WATER_Y + 3 + i * 3.4, off = Math.sin(t * 1.6 + i * 1.3) * (4 + i * 0.35);
    ctx.fillStyle = 'rgba(255,255,255,' + (0.05 + 0.05 * Math.sin(t * 2 + i)).toFixed(3) + ')';
    ctx.fillRect(off, y, W, 1.4);
  }
  /* sky tint wash + sun glitter column */
  const sun = sunPos(S);
  const wash = ctx.createLinearGradient(0, WATER_Y, 0, WATER_Y + 190);
  wash.addColorStop(0, pal.mist + (0.16 + pal.glow * 0.14) + ')');
  wash.addColorStop(1, pal.mist + '0)');
  ctx.fillStyle = wash; ctx.fillRect(0, WATER_Y, W, 190);
  const gl = ctx.createLinearGradient(sun.x - 120, 0, sun.x + 120, 0);
  gl.addColorStop(0, 'rgba(255,228,160,0)');
  gl.addColorStop(0.5, 'rgba(255,228,160,' + (0.1 + pal.glow * 0.24) + ')');
  gl.addColorStop(1, 'rgba(255,228,160,0)');
  ctx.fillStyle = gl; ctx.fillRect(sun.x - 120, WATER_Y, 240, H - WATER_Y);
  /* glitter dashes, denser inside the sun column */
  ctx.lineCap = 'round';
  for (const sp of SCENERY.sparkles) {
    const nearSun = Math.max(0, 1 - Math.abs(sp.x - sun.x) / 300);
    const a = (0.08 + 0.5 * nearSun) * Math.abs(Math.sin(t * 1.7 + sp.ph));
    if (a < 0.03) continue;
    ctx.strokeStyle = 'rgba(255,246,214,' + a.toFixed(3) + ')';
    ctx.lineWidth = 1.6 + nearSun * 1.6;
    const wob = Math.sin(t * 0.9 + sp.ph) * 8;
    ctx.beginPath(); ctx.moveTo(sp.x + wob, sp.y);
    ctx.lineTo(sp.x + wob + sp.w * (0.6 + nearSun), sp.y); ctx.stroke();
  }
  /* long lazy wavelets with lit crests */
  for (const wv of SCENERY.waves) {
    const x = ((wv.x + t * 9 * wv.sp) % (W + 160)) - 80;
    const a = 0.1 + 0.13 * Math.abs(Math.sin(t * 0.8 + wv.ph));
    ctx.strokeStyle = 'rgba(240,250,250,' + a.toFixed(3) + ')';
    ctx.lineWidth = 1.7; ctx.beginPath();
    ctx.moveTo(x, wv.y);
    ctx.quadraticCurveTo(x + wv.w * 0.5, wv.y - 3.2, x + wv.w, wv.y);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(10,30,48,' + (a * 0.8).toFixed(3) + ')';
    ctx.beginPath(); ctx.moveTo(x + 4, wv.y + 3.4);
    ctx.quadraticCurveTo(x + wv.w * 0.5, wv.y + 0.6, x + wv.w - 4, wv.y + 3.4);
    ctx.stroke();
  }
  /* horizon foam line */
  ctx.fillStyle = 'rgba(255,252,240,0.5)'; ctx.fillRect(0, WATER_Y - 1, W, 2);
  ctx.fillStyle = 'rgba(255,252,240,0.18)'; ctx.fillRect(0, WATER_Y + 2, W, 3);
  /* depth-zone tints (labels drawn later as pills) */
  const tints = ['rgba(255,240,190,0.06)', 'rgba(90,200,140,0.07)', 'rgba(16,36,104,0.22)'];
  ZONES.forEach((z, i) => {
    const zg = ctx.createLinearGradient(0, WATER_Y, 0, H - 96);
    zg.addColorStop(0, tints[i]); zg.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = zg; ctx.fillRect(z.x0, WATER_Y, z.x1 - z.x0, H - WATER_Y - 96);
  });
  /* lily pads with veins, notch and flowers */
  for (const lp of SCENERY.lilies) {
    const bobY = lp.y + Math.sin(t * 0.8 + lp.ph) * 2, s = lp.s;
    ctx.fillStyle = 'rgba(8,32,40,0.35)';
    ctx.beginPath(); ctx.ellipse(lp.x, bobY + 4 * s, 21 * s, 6.5 * s, 0, 0, 6.29); ctx.fill();
    const pg = ctx.createRadialGradient(lp.x - 6*s, bobY - 3*s, 2, lp.x, bobY, 22 * s);
    pg.addColorStop(0, '#5da06e'); pg.addColorStop(1, '#2e6442');
    ctx.fillStyle = pg; ctx.beginPath();
    ctx.ellipse(lp.x, bobY, 21 * s, 7.5 * s, 0, 0.5, 5.85);
    ctx.lineTo(lp.x, bobY); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(220,255,220,0.35)'; ctx.lineWidth = 1;
    for (let i = 0; i < 5; i++) {
      const a = 0.7 + i * 1.05;
      ctx.beginPath(); ctx.moveTo(lp.x, bobY);
      ctx.lineTo(lp.x + Math.cos(a) * 18 * s, bobY + Math.sin(a) * 6 * s); ctx.stroke();
    }
    if (lp.flower) {
      for (let i = 0; i < 6; i++) {
        const a = i / 6 * 6.28;
        ctx.fillStyle = i % 2 ? '#f6c3d4' : '#f2a7c3';
        ctx.beginPath();
        ctx.ellipse(lp.x + 7*s + Math.cos(a) * 4.4*s, bobY - 4*s + Math.sin(a) * 2.6*s,
                    4.6*s, 2.6*s, a, 0, 6.29); ctx.fill();
      }
      ctx.fillStyle = '#ffd968';
      ctx.beginPath(); ctx.arc(lp.x + 7*s, bobY - 4*s, 2.6*s, 0, 6.29); ctx.fill();
    }
  }
}
/* ---------- reeds in three depth planes ---------- */
function drawReedBlade(ctx, r, baseY, t, color, dark, alpha) {
  const sway = Math.sin(t * 1.05 + r.ph) * (3 + r.h * 0.045);
  const tipX = r.x + r.lean + sway, tipY = baseY - r.h;
  const midX = r.x + r.lean * 0.35 + sway * 0.4, midY = baseY - r.h * 0.55;
  ctx.globalAlpha = alpha;
  /* tapered blade */
  ctx.fillStyle = color; ctx.beginPath();
  ctx.moveTo(r.x - r.w / 2, baseY);
  ctx.quadraticCurveTo(midX - r.w * 0.32, midY, tipX, tipY);
  ctx.quadraticCurveTo(midX + r.w * 0.32, midY, r.x + r.w / 2, baseY);
  ctx.closePath(); ctx.fill();
  /* lit edge */
  ctx.strokeStyle = 'rgba(255,244,200,0.35)'; ctx.lineWidth = Math.max(0.8, r.w * 0.22);
  ctx.beginPath(); ctx.moveTo(r.x + r.w * 0.2, baseY - 2);
  ctx.quadraticCurveTo(midX + r.w * 0.2, midY, tipX, tipY + 3); ctx.stroke();
  /* long leaf peeling away on taller blades */
  if (r.h > 70) {
    ctx.fillStyle = dark; ctx.beginPath();
    const ly = baseY - r.h * 0.62, dir = r.lean >= 0 ? 1 : -1;
    ctx.moveTo(r.x + r.lean * 0.4, ly);
    ctx.quadraticCurveTo(r.x + dir * r.h * 0.34, ly - r.h * 0.1,
                         r.x + dir * r.h * 0.44, ly + r.h * 0.16);
    ctx.quadraticCurveTo(r.x + dir * r.h * 0.2, ly + r.h * 0.08, r.x + r.lean * 0.4, ly + 6);
    ctx.closePath(); ctx.fill();
  }
  /* cattail + glassy seed plume */
  if (r.h > 108) {
    const cg = ctx.createLinearGradient(tipX - 4, 0, tipX + 4, 0);
    cg.addColorStop(0, '#8a5f36'); cg.addColorStop(0.5, '#6b4423'); cg.addColorStop(1, '#4c2f16');
    ctx.fillStyle = cg; ctx.beginPath();
    ctx.ellipse(tipX, tipY + 12, Math.max(2.2, r.w * 0.62), 11.5, (r.lean + sway) * 0.004, 0, 6.29); ctx.fill();
  }
  ctx.fillStyle = 'rgba(242,232,198,0.8)'; ctx.beginPath();
  ctx.ellipse(tipX, tipY - 3, Math.max(1.8, r.w * 0.55), 8.5, 0.18, 0, 6.29); ctx.fill();
  ctx.globalAlpha = 1;
}
function drawReeds(ctx, S, t, pal) {
  for (const r of SCENERY.reedsBack)
    drawReedBlade(ctx, r, WATER_Y + 58, t, shade(pal.reed, 1.18), shade(pal.reed, 0.9), 0.75);
  for (const r of SCENERY.reedsMid)
    drawReedBlade(ctx, r, WATER_Y + 96, t, pal.reed, shade(pal.reed, 0.72), 0.95);
}
function drawForegroundReeds(ctx, t, pal) {
  /* big soft framing blades at the corners, slightly out of focus */
  for (const r of SCENERY.reedsFront) {
    drawReedBlade(ctx, r, H + 6, t, shade(pal.reed, 0.52), shade(pal.reed, 0.38), 0.8);
    drawReedBlade(ctx, { ...r, x: r.x + 3 }, H + 6, t, shade(pal.reed, 0.62), shade(pal.reed, 0.4), 0.35);
  }
}
function drawZonePills(ctx) {
  ctx.textAlign = 'center';
  for (const z of ZONES) {
    const cx = (z.x0 + z.x1) / 2, label = z.name.toUpperCase();
    ctx.font = '600 11.5px Verdana, sans-serif';
    const w = ctx.measureText(label).width + 26;
    ctx.fillStyle = 'rgba(10,28,40,0.42)';
    rr(ctx, cx - w/2, WATER_Y + 13, w, 21, 10.5); ctx.fill();
    ctx.strokeStyle = 'rgba(255,240,200,0.35)'; ctx.lineWidth = 1;
    rr(ctx, cx - w/2, WATER_Y + 13, w, 21, 10.5); ctx.stroke();
    ctx.fillStyle = 'rgba(255,248,225,0.95)';
    ctx.fillText(label, cx, WATER_Y + 27.5);
  }
}

/* ---------- parametric fish: scales, fin rays, rim light ---------- */
function fishBodyPath(ctx, len, hgt) {
  ctx.beginPath();
  ctx.moveTo(len*0.5, 0);
  ctx.bezierCurveTo(len*0.34, -hgt*0.52, len*0.05, -hgt*0.6, -len*0.22, -hgt*0.42);
  ctx.bezierCurveTo(-len*0.4, -hgt*0.28, -len*0.46, -hgt*0.1, -len*0.46, 0);
  ctx.bezierCurveTo(-len*0.46, hgt*0.1, -len*0.4, hgt*0.28, -len*0.22, hgt*0.42);
  ctx.bezierCurveTo(len*0.05, hgt*0.6, len*0.34, hgt*0.52, len*0.5, 0);
  ctx.closePath();
}
function drawFin(ctx, sp, pts, alpha) {
  const g = ctx.createLinearGradient(pts[0][0], pts[0][1], pts[2][0], pts[2][1]);
  g.addColorStop(0, 'hsla(' + sp.fin + ',78%,58%,' + alpha + ')');
  g.addColorStop(1, 'hsla(' + sp.fin + ',82%,38%,' + alpha * 0.55 + ')');
  ctx.fillStyle = g; ctx.beginPath();
  ctx.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
  ctx.closePath(); ctx.fill();
  /* fin rays fanning from the base */
  ctx.strokeStyle = 'hsla(' + sp.fin + ',85%,30%,' + alpha * 0.65 + ')';
  ctx.lineWidth = 1.1;
  for (let i = 1; i < pts.length; i++) {
    ctx.beginPath(); ctx.moveTo(pts[0][0], pts[0][1]);
    ctx.lineTo(pts[0][0] + (pts[i][0] - pts[0][0]) * 0.94,
               pts[0][1] + (pts[i][1] - pts[0][1]) * 0.94); ctx.stroke();
  }
}
function drawFishShape(ctx, sp, x, y, len, dir, alpha, wiggle, rot) {
  const hgt = len * { slim:0.3, deep:0.52, long:0.24, round:0.46, flat:0.6 }[sp.shape];
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot || 0); ctx.scale(dir, 1);
  ctx.globalAlpha = alpha;
  const wag = Math.sin(wiggle) * len * 0.055;
  const bend = Math.sin(wiggle - 0.7) * len * 0.02;
  /* forked tail with translucent lobes */
  drawFin(ctx, sp, [[-len*0.42, bend], [-len*0.66, -hgt*0.62 + wag], [-len*0.57, wag*0.35],
                    [-len*0.66, hgt*0.62 + wag], [-len*0.42, bend]], 0.92);
  /* dorsal + anal fins behind body */
  drawFin(ctx, sp, [[len*0.14, -hgt*0.4], [-len*0.02, -hgt*0.86], [-len*0.2, -hgt*0.62],
                    [-len*0.3, -hgt*0.34]], 0.9);
  drawFin(ctx, sp, [[-len*0.05, hgt*0.44], [-len*0.18, hgt*0.78], [-len*0.32, hgt*0.36]], 0.85);
  /* body: iridescent vertical gradient */
  const body = ctx.createLinearGradient(0, -hgt/2, 0, hgt/2);
  body.addColorStop(0, 'hsl(' + sp.hue + ',58%,66%)');
  body.addColorStop(0.34, 'hsl(' + sp.hue + ',62%,48%)');
  body.addColorStop(0.62, 'hsl(' + ((sp.hue + 24) % 360) + ',55%,40%)');
  body.addColorStop(0.85, 'hsl(' + sp.hue + ',42%,72%)');
  body.addColorStop(1, 'hsl(' + sp.hue + ',48%,58%)');
  fishBodyPath(ctx, len, hgt); ctx.fillStyle = body; ctx.fill();
  /* clipped detail: scale rows, stripes, sheen, lateral line */
  ctx.save(); fishBodyPath(ctx, len, hgt); ctx.clip();
  const sc = Math.max(6, len * 0.078);
  ctx.lineWidth = 1.15;
  for (let row = 0; row < 7; row++) {
    const ry = -hgt * 0.42 + row * hgt * 0.14;
    for (let col = 0; col < 12; col++) {
      const cx = len * 0.34 - col * sc * 1.55 - (row % 2) * sc * 0.75;
      if (cx < -len * 0.44) continue;
      ctx.strokeStyle = 'hsla(' + sp.hue + ',65%,' + (row < 3 ? 26 : 84) + '%,0.17)';
      ctx.beginPath(); ctx.arc(cx, ry, sc * 0.82, 0.25, 2.9); ctx.stroke();
      ctx.fillStyle = 'hsla(' + ((sp.hue + 40) % 360) + ',80%,78%,0.16)';
      ctx.beginPath(); ctx.arc(cx - sc * 0.3, ry - sc * 0.35, sc * 0.3, 0, 6.29); ctx.fill();
    }
  }
  /* species striping */
  ctx.strokeStyle = 'hsla(' + sp.hue + ',72%,20%,0.36)';
  ctx.lineWidth = Math.max(2, len * 0.035); ctx.lineCap = 'round';
  for (let i = 0; i < 4; i++) {
    const sx = len * (0.24 - i * 0.17);
    ctx.beginPath(); ctx.moveTo(sx, -hgt * 0.46);
    ctx.quadraticCurveTo(sx - len * 0.06, 0, sx, hgt * 0.46); ctx.stroke();
  }
  /* speckles */
  const r = srand(sp.hue * 131 + len | 0);
  ctx.fillStyle = 'hsla(' + sp.hue + ',70%,18%,0.45)';
  for (let i = 0; i < 26; i++) {
    ctx.beginPath();
    ctx.arc(len * (0.36 - r() * 0.78), (r() - 0.5) * hgt * 0.72, 1 + r() * len * 0.012, 0, 6.29);
    ctx.fill();
  }
  /* glassy sheen band + belly light */
  const sheen = ctx.createLinearGradient(-len*0.4, -hgt/2, len*0.45, hgt/2);
  sheen.addColorStop(0, 'rgba(255,255,255,0)');
  sheen.addColorStop(0.45, 'rgba(255,255,255,0.34)');
  sheen.addColorStop(0.62, 'rgba(255,255,255,0.05)');
  sheen.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = sheen; ctx.fillRect(-len/2, -hgt/2, len, hgt);
  ctx.fillStyle = 'rgba(255,252,238,0.4)';
  ctx.beginPath(); ctx.ellipse(len*0.05, hgt*0.3, len*0.32, hgt*0.17, 0, 0, 6.29); ctx.fill();
  /* lateral line */
  ctx.strokeStyle = 'hsla(' + sp.hue + ',80%,86%,0.75)'; ctx.lineWidth = 1.6;
  ctx.setLineDash([5, 4]); ctx.beginPath();
  ctx.moveTo(len*0.34, -hgt*0.05);
  ctx.quadraticCurveTo(0, hgt*0.04, -len*0.44, 0); ctx.stroke(); ctx.setLineDash([]);
  ctx.restore();
  /* rim light along the back */
  ctx.strokeStyle = 'rgba(255,246,214,0.85)'; ctx.lineWidth = Math.max(1.6, len * 0.016);
  ctx.beginPath();
  ctx.moveTo(len*0.46, -hgt*0.14);
  ctx.bezierCurveTo(len*0.3, -hgt*0.52, len*0.02, -hgt*0.6, -len*0.24, -hgt*0.42);
  ctx.stroke();
  /* gill plate shading + edge */
  const gill = ctx.createRadialGradient(len*0.3, 0, 2, len*0.3, 0, hgt*0.42);
  gill.addColorStop(0, 'rgba(255,255,255,0.22)'); gill.addColorStop(1, 'rgba(0,0,0,0.18)');
  ctx.fillStyle = gill; ctx.beginPath();
  ctx.ellipse(len*0.28, 0, len*0.13, hgt*0.42, 0, 0, 6.29); ctx.fill();
  ctx.strokeStyle = 'rgba(16,28,40,0.55)'; ctx.lineWidth = 1.8;
  ctx.beginPath(); ctx.arc(len*0.27, 0, hgt*0.4, -1.15, 1.15); ctx.stroke();
  /* pectoral fin over the gill */
  drawFin(ctx, sp, [[len*0.2, hgt*0.14], [len*0.02, hgt*0.52], [len*0.22, hgt*0.42]], 0.88);
  /* eye: iris, pupil, twin highlights */
  const ex = len*0.37, ey = -hgt*0.15, er = Math.max(3, len*0.05);
  ctx.fillStyle = '#f4ecd8'; ctx.beginPath(); ctx.arc(ex, ey, er, 0, 6.29); ctx.fill();
  ctx.fillStyle = 'hsl(' + sp.fin + ',65%,32%)';
  ctx.beginPath(); ctx.arc(ex + er*0.12, ey, er*0.68, 0, 6.29); ctx.fill();
  ctx.fillStyle = '#0e1822'; ctx.beginPath(); ctx.arc(ex + er*0.16, ey, er*0.42, 0, 6.29); ctx.fill();
  ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(ex + er*0.34, ey - er*0.34, er*0.2, 0, 6.29); ctx.fill();
  ctx.beginPath(); ctx.arc(ex - er*0.2, ey + er*0.3, er*0.11, 0, 6.29); ctx.fill();
  /* mouth + nostril */
  ctx.strokeStyle = 'rgba(16,28,40,0.7)'; ctx.lineWidth = 1.9; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.arc(len*0.465, hgt*0.1, len*0.045, 0.5, 2.5); ctx.stroke();
  ctx.fillStyle = 'rgba(16,28,40,0.6)';
  ctx.beginPath(); ctx.arc(len*0.44, -hgt*0.2, 1.5, 0, 6.29); ctx.fill();
  if (sp.id === 'catfish' || sp.id === 'sturgeon') {
    ctx.strokeStyle = 'rgba(244,242,224,0.9)'; ctx.lineWidth = 2;
    for (const s of [-1, 1]) for (let i = 0; i < 2; i++) {
      ctx.beginPath(); ctx.moveTo(len*0.46, hgt*0.08*s + i*3);
      ctx.quadraticCurveTo(len*0.64, hgt*(0.3 + i*0.14)*s, len*0.74, hgt*(0.14 + i*0.1)*s);
      ctx.stroke();
    }
    if (sp.id === 'sturgeon') { /* scute plates along the back */
      ctx.fillStyle = 'hsla(' + sp.hue + ',45%,30%,0.9)';
      for (let i = 0; i < 6; i++) {
        const px = len * (0.24 - i * 0.12);
        ctx.beginPath();
        ctx.moveTo(px, -hgt*0.52); ctx.lineTo(px - len*0.035, -hgt*0.34);
        ctx.lineTo(px + len*0.035, -hgt*0.34); ctx.closePath(); ctx.fill();
      }
    }
  }
  if (sp.id === 'eel') {
    const eg = ctx.createRadialGradient(len*0.3, 0, 1, len*0.3, 0, len*0.16);
    eg.addColorStop(0, 'rgba(170,255,214,0.75)'); eg.addColorStop(1, 'rgba(170,255,214,0)');
    ctx.fillStyle = eg; ctx.beginPath(); ctx.arc(len*0.3, 0, len*0.16, 0, 6.29); ctx.fill();
  }
  if (sp.id === 'koi') { /* moon-white patches */
    ctx.fillStyle = 'rgba(252,248,240,0.85)';
    for (const [px, py, pr] of [[0.16,-0.18,0.13],[-0.08,0.14,0.16],[-0.3,-0.1,0.1]]) {
      ctx.beginPath(); ctx.ellipse(len*px, hgt*py, len*pr, hgt*pr*0.8, 0.4, 0, 6.29); ctx.fill(); }
  }
  ctx.restore();
}

/* ---------- pier and volumetric angler ---------- */
function woodPlank(ctx, x, y, w, h, tone, seed) {
  const g = ctx.createLinearGradient(x, y, x, y + h);
  g.addColorStop(0, shade(tone, 1.16)); g.addColorStop(0.5, tone); g.addColorStop(1, shade(tone, 0.72));
  ctx.fillStyle = g; ctx.fillRect(x, y, w, h);
  const r = srand(seed);
  ctx.strokeStyle = 'rgba(40,24,12,0.35)'; ctx.lineWidth = 1;
  for (let i = 0; i < 3; i++) {
    const gy = y + 2 + r() * (h - 4);
    ctx.beginPath(); ctx.moveTo(x + 2, gy);
    ctx.bezierCurveTo(x + w*0.3, gy + (r()-0.5)*3, x + w*0.7, gy + (r()-0.5)*3, x + w - 2, gy);
    ctx.stroke();
  }
  ctx.fillStyle = 'rgba(30,20,12,0.8)';
  ctx.beginPath(); ctx.arc(x + 5, y + h/2, 1.7, 0, 6.29); ctx.fill();
  ctx.beginPath(); ctx.arc(x + w - 5, y + h/2, 1.7, 0, 6.29); ctx.fill();
}
function drawPierAndAngler(ctx, S, t, pal) {
  /* posts + their reflections first (under deck) */
  for (const px of [36, 148, 262, 374]) {
    ctx.fillStyle = 'rgba(20,36,48,0.4)';
    ctx.fillRect(px + Math.sin(t*1.4 + px)*2, 486, 15, 84);
    const pg = ctx.createLinearGradient(px, 0, px + 15, 0);
    pg.addColorStop(0, '#5d4630'); pg.addColorStop(0.45, '#77593a'); pg.addColorStop(1, '#42301e');
    ctx.fillStyle = pg; ctx.fillRect(px, 462, 15, 104);
    ctx.strokeStyle = 'rgba(255,250,230,0.5)'; ctx.lineWidth = 2;
    for (let i = 0; i < 2; i++) {
      const rr2 = 22 + i * 17 + Math.sin(t*1.8 + px + i*2)*4;
      ctx.globalAlpha = 0.55 - i * 0.22;
      ctx.beginPath(); ctx.ellipse(px + 7, 566, rr2, rr2 * 0.2, 0, 0, 6.29); ctx.stroke();
    }
    ctx.globalAlpha = 1;
  }
  /* deck: perspective planks with grain, warm rim from the sun side */
  ctx.fillStyle = 'rgba(10,24,36,0.45)';
  ctx.beginPath(); ctx.ellipse(205, 486, 225, 17, 0, 0, 6.29); ctx.fill();
  for (let i = 0; i < 12; i++)
    woodPlank(ctx, -6 + i * 36, 446 + (i % 2), 34, 17, i % 3 ? '#7a5a3a' : '#86643f', 100 + i * 7);
  ctx.fillStyle = '#4e3822'; ctx.fillRect(0, 463, 424, 9);
  ctx.fillStyle = 'rgba(255,224,170,0.55)'; ctx.fillRect(0, 445, 424, 2.4);
  /* cross braces */
  ctx.strokeStyle = '#4a3520'; ctx.lineWidth = 7; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(52, 470); ctx.lineTo(148, 528); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(278, 470); ctx.lineTo(374, 528); ctx.stroke();
  /* woven creel basket with lid + strap */
  const cg = ctx.createLinearGradient(92, 404, 92, 448);
  cg.addColorStop(0, '#a37c4c'); cg.addColorStop(1, '#75552e');
  ctx.fillStyle = cg; ctx.beginPath();
  ctx.moveTo(92, 448); ctx.lineTo(100, 408); ctx.lineTo(154, 408); ctx.lineTo(162, 448);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(70,48,22,0.65)'; ctx.lineWidth = 2;
  for (let i = 0; i < 5; i++) {
    ctx.beginPath(); ctx.moveTo(96 + i*2.2, 416 + i*7.4); ctx.lineTo(158 - i*2.2, 416 + i*7.4); ctx.stroke(); }
  for (let i = 0; i < 6; i++) {
    ctx.beginPath(); ctx.moveTo(104 + i*9.4, 409); ctx.lineTo(100 + i*10.6, 447); ctx.stroke(); }
  ctx.fillStyle = '#8a6538'; rr(ctx, 96, 400, 62, 11, 5); ctx.fill();
  ctx.strokeStyle = '#5d4222'; ctx.lineWidth = 3.4;
  ctx.beginPath(); ctx.arc(127, 402, 21, Math.PI * 1.08, Math.PI * 1.92); ctx.stroke();
  /* tackle box: enamel green, brass latch, handle */
  const tg = ctx.createLinearGradient(0, 416, 0, 448);
  tg.addColorStop(0, '#4d8272'); tg.addColorStop(1, '#2f574c');
  ctx.fillStyle = tg; rr(ctx, 188, 418, 60, 30, 5); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.22)'; rr(ctx, 188, 418, 60, 9, 5); ctx.fill();
  ctx.fillStyle = '#d8b25e'; rr(ctx, 211, 429, 14, 11, 2.5); ctx.fill();
  ctx.strokeStyle = '#26473e'; ctx.lineWidth = 3.6;
  ctx.beginPath(); ctx.arc(218, 419, 15, Math.PI * 1.1, Math.PI * 1.9); ctx.stroke();
  /* bucket with a fish tail flopping out */
  const bg = ctx.createLinearGradient(258, 0, 292, 0);
  bg.addColorStop(0, '#7e8b94'); bg.addColorStop(0.4, '#b6c2ca'); bg.addColorStop(1, '#66737c');
  ctx.fillStyle = bg; ctx.beginPath();
  ctx.moveTo(258, 448); ctx.lineTo(263, 420); ctx.lineTo(291, 420); ctx.lineTo(296, 448);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#93a5ae'; ctx.beginPath(); ctx.ellipse(277, 420, 14, 3.6, 0, 0, 6.29); ctx.fill();
  const flop = Math.sin(t * 5.2) * 0.3;
  ctx.save(); ctx.translate(277, 419); ctx.rotate(flop);
  ctx.fillStyle = 'hsl(150,45%,52%)'; ctx.beginPath();
  ctx.moveTo(0, 0); ctx.lineTo(-9, -17); ctx.lineTo(-2, -12); ctx.lineTo(4, -18);
  ctx.lineTo(6, -4); ctx.closePath(); ctx.fill(); ctx.restore();
  /* rope coil + enamel mug with steam */
  ctx.strokeStyle = '#b39a6d'; ctx.lineWidth = 3.4;
  for (let i = 0; i < 3; i++) {
    ctx.beginPath(); ctx.ellipse(340, 444 - i * 2.6, 17 - i * 3.4, 5.4 - i, 0, 0, 6.29); ctx.stroke(); }
  ctx.fillStyle = '#c4533c'; rr(ctx, 366, 432, 15, 15, 3); ctx.fill();
  ctx.strokeStyle = '#c4533c'; ctx.lineWidth = 2.6;
  ctx.beginPath(); ctx.arc(383, 439, 5, -1.2, 1.2); ctx.stroke();
  ctx.strokeStyle = 'rgba(255,252,244,0.65)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(371, 428);
  ctx.bezierCurveTo(368 + Math.sin(t*2.4)*2.4, 420, 375 + Math.cos(t*2.1)*2.4, 414, 372, 406);
  ctx.stroke();
  /* lantern post, detailed cage + breathing glow */
  const lit = S.gear.lantern && (phaseOf(S.hour) === 'night' || phaseOf(S.hour) === 'dusk');
  ctx.fillStyle = '#3c2e20'; ctx.fillRect(402, 348, 8, 100);
  ctx.fillStyle = '#4c3a26'; ctx.fillRect(402, 348, 3, 100);
  ctx.fillRect(386, 342, 42, 7);
  if (S.gear.lantern) {
    if (lit) {
      const flick = 0.9 + Math.sin(t * 11) * 0.05 + Math.sin(t * 23) * 0.04;
      const lg = ctx.createRadialGradient(407, 368, 2, 407, 368, 150 * flick);
      lg.addColorStop(0, 'rgba(255,212,118,0.95)');
      lg.addColorStop(0.4, 'rgba(255,192,98,0.4)');
      lg.addColorStop(1, 'rgba(255,190,96,0)');
      ctx.fillStyle = lg; ctx.beginPath(); ctx.arc(407, 368, 150 * flick, 0, 6.29); ctx.fill();
      /* light pool on water */
      ctx.fillStyle = 'rgba(255,205,120,0.16)';
      ctx.beginPath(); ctx.ellipse(424, 486, 66, 13, 0, 0, 6.29); ctx.fill();
    }
    ctx.fillStyle = lit ? '#ffe1a0' : '#a9c4b8';
    rr(ctx, 396, 356, 22, 27, 5); ctx.fill();
    if (lit) { ctx.fillStyle = '#fff6da';
      ctx.beginPath(); ctx.ellipse(407, 372, 4.6, 7.5, Math.sin(t*9)*0.14, 0, 6.29); ctx.fill(); }
    ctx.strokeStyle = '#2e2114'; ctx.lineWidth = 2.6;
    rr(ctx, 396, 356, 22, 27, 5); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(407, 356); ctx.lineTo(407, 383); ctx.stroke();
    ctx.fillStyle = '#2e2114';
    ctx.beginPath(); ctx.moveTo(392, 357); ctx.lineTo(407, 346); ctx.lineTo(422, 357);
    ctx.closePath(); ctx.fill();
  }
  drawAngler(ctx, S, t, pal);
  /* rod over the angler's hands, bending with state */
  const grip = rodGrip(S), tip = rodTip(S, t), bend = S.rodBend || 0;
  const butt = { x: grip.x - 34, y: grip.y + 19 };
  ctx.lineCap = 'round';
  ctx.strokeStyle = '#33220f'; ctx.lineWidth = 7;
  ctx.beginPath(); ctx.moveTo(butt.x, butt.y); ctx.lineTo(grip.x + 8, grip.y - 3); ctx.stroke();
  /* reel: spool, body, handle */
  const rx = grip.x - 6, ry = grip.y + 13;
  ctx.fillStyle = '#8c6a34'; ctx.beginPath(); ctx.arc(rx, ry, 10.5, 0, 6.29); ctx.fill();
  ctx.fillStyle = '#c9a24e'; ctx.beginPath(); ctx.arc(rx, ry, 7.6, 0, 6.29); ctx.fill();
  ctx.strokeStyle = 'rgba(70,50,20,0.7)'; ctx.lineWidth = 1.3;
  for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.arc(rx, ry, 3 + i * 2.2, 0, 6.29); ctx.stroke(); }
  const ha = t * (S.mode === 'fight' && S.holding ? 9 : 0.6);
  ctx.strokeStyle = '#5d4222'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(rx, ry);
  ctx.lineTo(rx + Math.cos(ha) * 15, ry + Math.sin(ha) * 15); ctx.stroke();
  ctx.fillStyle = '#7a4a2e';
  ctx.beginPath(); ctx.arc(rx + Math.cos(ha) * 15, ry + Math.sin(ha) * 15, 4.2, 0, 6.29); ctx.fill();
  /* tapered blank with highlight */
  for (const [lw, col] of [[5.2, '#4a3220'], [2.2, '#7d5a38']]) {
    ctx.strokeStyle = col; ctx.lineWidth = lw; ctx.beginPath();
    ctx.moveTo(grip.x, grip.y);
    ctx.quadraticCurveTo((grip.x + tip.x)/2 + 6, (grip.y + tip.y)/2 - bend * 34, tip.x, tip.y);
    ctx.stroke();
  }
  ctx.strokeStyle = 'rgba(240,230,200,0.75)'; ctx.lineWidth = 1.4;
  for (let i = 1; i <= 5; i++) {
    const u = i / 6;
    const px = grip.x + (tip.x - grip.x) * u + 6 * Math.sin(u * 3.14);
    const py = grip.y + (tip.y - grip.y) * u - bend * 26 * Math.sin(u * 3.14);
    ctx.beginPath(); ctx.arc(px, py + 4.5, 3.4 - u * 1.4, 0, 6.29); ctx.stroke();
  }
  return tip;
}
function rodGrip(S) { return { x: 326, y: 378 }; }
function rodTip(S, t) {
  const a = S.rodAngle, len = 228;
  return { x: 326 + Math.cos(a) * len, y: 378 + Math.sin(a) * len + Math.sin(t * 1.7) * 1.6 };
}

function drawAngler(ctx, S, t, pal) {
  /* volumetric angler, ~175px tall, leaning with the action */
  const lean = S.mode === 'charging' ? -0.1 - (S.power || 0) * 0.14
             : S.mode === 'fight' ? -0.13 - (S.fight ? S.fight.tension * 0.13 : 0)
             : S.mode === 'casting' ? 0.16 : -0.03;
  const bob = Math.sin(t * 1.7) * 1.5;
  ctx.save();
  ctx.translate(296, 448); ctx.rotate(lean * 0.55);
  /* soft contact shadow */
  ctx.fillStyle = 'rgba(8,20,30,0.4)';
  ctx.beginPath(); ctx.ellipse(2, 2, 40, 7, 0, 0, 6.29); ctx.fill();
  /* reflection smear below deck edge */
  ctx.fillStyle = 'rgba(24,40,52,0.3)';
  ctx.beginPath(); ctx.ellipse(6, 34, 30, 30, 0, 0, 6.29); ctx.fill();
  /* boots + trousers with cuffs and creases */
  for (const [lx, fwd] of [[-15, 0], [9, 7]]) {
    const tg = ctx.createLinearGradient(lx, -78, lx + 17, -78);
    tg.addColorStop(0, '#2e3d4a'); tg.addColorStop(0.5, '#46586a'); tg.addColorStop(1, '#24313d');
    ctx.fillStyle = tg; ctx.beginPath();
    ctx.moveTo(lx, -80); ctx.lineTo(lx + 16, -80);
    ctx.lineTo(lx + 15 + fwd * 0.4, -18); ctx.lineTo(lx + 2, -18);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(12,20,28,0.55)'; ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.moveTo(lx + 8, -76); ctx.lineTo(lx + 8 + fwd * 0.3, -24); ctx.stroke();
    ctx.fillStyle = '#1d2833'; ctx.fillRect(lx + 1, -25, 15 + fwd * 0.4, 7);
    /* boot */
    const bg2 = ctx.createLinearGradient(0, -20, 0, 0);
    bg2.addColorStop(0, '#5a3d24'); bg2.addColorStop(1, '#33220f');
    ctx.fillStyle = bg2; ctx.beginPath();
    ctx.moveTo(lx, -19); ctx.lineTo(lx + 15 + fwd * 0.4, -19);
    ctx.lineTo(lx + 21 + fwd, -7); ctx.quadraticCurveTo(lx + 22 + fwd, 0, lx + 13 + fwd, 0);
    ctx.lineTo(lx - 2, 0); ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(255,230,190,0.35)';
    ctx.fillRect(lx + 2, -18, 4, 13);
  }
  /* coat: flared skirt, shaded panels, folds, belt, pockets, buttons */
  const coat = ctx.createLinearGradient(-30, -150, 34, -60);
  coat.addColorStop(0, '#3d5a52'); coat.addColorStop(0.45, '#527a6c');
  coat.addColorStop(0.75, '#3a5c50'); coat.addColorStop(1, '#2b463e');
  ctx.fillStyle = coat; ctx.beginPath();
  ctx.moveTo(-19, -146 + bob);
  ctx.bezierCurveTo(-30, -118, -33, -92, -31, -64);
  ctx.quadraticCurveTo(-14, -56, 2, -60);
  ctx.quadraticCurveTo(20, -56, 29, -66);
  ctx.bezierCurveTo(30, -96, 26, -124, 17, -146 + bob);
  ctx.quadraticCurveTo(0, -154 + bob, -19, -146 + bob);
  ctx.closePath(); ctx.fill();
  /* warm rim light on the sun side */
  ctx.strokeStyle = 'rgba(255,214,150,0.75)'; ctx.lineWidth = 2.6; ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(17, -144 + bob);
  ctx.bezierCurveTo(26, -122, 30, -96, 28, -68); ctx.stroke();
  /* folds */
  ctx.strokeStyle = 'rgba(16,32,28,0.5)'; ctx.lineWidth = 2;
  for (const fx of [-18, -6, 8]) {
    ctx.beginPath(); ctx.moveTo(fx, -128 + bob);
    ctx.bezierCurveTo(fx - 3, -104, fx + 2, -84, fx - 2, -64); ctx.stroke();
  }
  ctx.strokeStyle = 'rgba(190,230,205,0.28)';
  for (const fx of [-12, 2, 15]) {
    ctx.beginPath(); ctx.moveTo(fx, -126 + bob);
    ctx.bezierCurveTo(fx - 2, -102, fx + 2, -84, fx, -66); ctx.stroke();
  }
  /* placket + brass buttons */
  ctx.strokeStyle = 'rgba(14,28,24,0.65)'; ctx.lineWidth = 2.2;
  ctx.beginPath(); ctx.moveTo(4, -146 + bob); ctx.lineTo(5, -62); ctx.stroke();
  ctx.fillStyle = '#d8b25e';
  for (let i = 0; i < 4; i++) {
    ctx.beginPath(); ctx.arc(4.5, -132 + i * 17 + bob, 2.6, 0, 6.29); ctx.fill(); }
  /* belt + buckle, flap pockets */
  ctx.fillStyle = '#4a3220'; ctx.fillRect(-29, -92, 57, 9);
  ctx.strokeStyle = '#d8b25e'; ctx.lineWidth = 2.4;
  rr(ctx, -3, -93, 13, 11, 2.5); ctx.stroke();
  ctx.fillStyle = 'rgba(20,40,34,0.55)';
  rr(ctx, -26, -80, 17, 13, 3); ctx.fill();
  rr(ctx, 13, -80, 16, 13, 3); ctx.fill();
  ctx.strokeStyle = 'rgba(190,230,205,0.35)'; ctx.lineWidth = 1.4;
  rr(ctx, -26, -80, 17, 13, 3); ctx.stroke();
  rr(ctx, 13, -80, 16, 13, 3); ctx.stroke();
  /* far arm (behind rod) bent to the reel */
  ctx.strokeStyle = '#33544a'; ctx.lineWidth = 13; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(-14, -136 + bob);
  ctx.quadraticCurveTo(-26, -112, -8, -94); ctx.stroke();
  ctx.strokeStyle = '#2b463e'; ctx.lineWidth = 11;
  ctx.beginPath(); ctx.moveTo(-8, -94); ctx.quadraticCurveTo(8, -84, 22, -72); ctx.stroke();
  /* head: profile face, beard, ear, nose */
  const hy = -162 + bob;
  const skin = ctx.createRadialGradient(2, hy - 6, 3, 4, hy, 19);
  skin.addColorStop(0, '#f2c79c'); skin.addColorStop(1, '#d69c6c');
  ctx.fillStyle = skin; ctx.beginPath();
  ctx.ellipse(3, hy, 14.5, 16.5, 0.06, 0, 6.29); ctx.fill();
  ctx.fillStyle = '#e8b98d'; /* nose */
  ctx.beginPath(); ctx.moveTo(16, hy - 2); ctx.lineTo(21.5, hy + 3.5); ctx.lineTo(15.5, hy + 5);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#767c86'; /* grey beard */
  ctx.beginPath();
  ctx.moveTo(8, hy + 4);
  ctx.bezierCurveTo(17, hy + 10, 15, hy + 24, 6, hy + 30);
  ctx.bezierCurveTo(-2, hy + 26, -6, hy + 16, -4, hy + 6);
  ctx.quadraticCurveTo(2, hy + 12, 8, hy + 4);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(70,76,84,0.6)'; ctx.lineWidth = 1.3;
  for (let i = 0; i < 4; i++) {
    ctx.beginPath(); ctx.moveTo(2 + i * 3.4, hy + 12);
    ctx.quadraticCurveTo(3 + i * 3.2, hy + 20, 4 + i * 2.6, hy + 27); ctx.stroke(); }
  ctx.fillStyle = '#22303e'; /* eye + brow */
  ctx.beginPath(); ctx.arc(11, hy - 3, 2.3, 0, 6.29); ctx.fill();
  ctx.fillStyle = 'rgba(232,150,110,0.5)';
  ctx.beginPath(); ctx.ellipse(9, hy + 3, 4.4, 3, 0, 0, 6.29); ctx.fill();
  ctx.strokeStyle = '#5d4a34'; ctx.lineWidth = 2.4;
  ctx.beginPath(); ctx.moveTo(6.5, hy - 8.5); ctx.lineTo(14.5, hy - 7.5); ctx.stroke();
  ctx.fillStyle = '#e0aa7c'; /* ear */
  ctx.beginPath(); ctx.ellipse(-3, hy + 1, 3.6, 5, 0, 0, 6.29); ctx.fill();
  /* wide-brim hat with band, crown shading, stitched brim */
  const hg = ctx.createLinearGradient(-26, hy - 26, 30, hy - 8);
  hg.addColorStop(0, '#8a5f36'); hg.addColorStop(0.55, '#a9763f'); hg.addColorStop(1, '#6f4a26');
  ctx.fillStyle = hg; ctx.beginPath();
  ctx.ellipse(4, hy - 13, 30, 7.5, -0.05, 0, 6.29); ctx.fill();
  ctx.strokeStyle = 'rgba(70,44,18,0.55)'; ctx.lineWidth = 1.2;
  ctx.beginPath(); ctx.ellipse(4, hy - 13, 25, 5.6, -0.05, 0, 6.29); ctx.stroke();
  ctx.fillStyle = hg; ctx.beginPath();
  ctx.moveTo(-12, hy - 14);
  ctx.bezierCurveTo(-13, hy - 30, -4, hy - 36, 5, hy - 35);
  ctx.bezierCurveTo(15, hy - 34, 19, hy - 26, 18, hy - 14);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#7a2f22'; ctx.fillRect(-12.5, hy - 20, 31, 6.5);
  ctx.fillStyle = 'rgba(255,230,190,0.4)';
  ctx.beginPath(); ctx.ellipse(-2, hy - 31, 8, 3.4, -0.25, 0, 6.29); ctx.fill();
  /* scarf: wrapped collar + flowing tail with fringe */
  const flut = S.weather === 'wind' ? Math.sin(t * 7) * 7 : Math.sin(t * 2.3) * 3;
  const sg = ctx.createLinearGradient(-8, hy + 12, -58, hy + 44);
  sg.addColorStop(0, '#d85f43'); sg.addColorStop(1, '#a83c28');
  ctx.fillStyle = sg; ctx.beginPath();
  ctx.moveTo(-6, hy + 15);
  ctx.bezierCurveTo(-30, hy + 16 + flut * 0.4, -50, hy + 26 + flut, -62, hy + 42 + flut * 1.5);
  ctx.lineTo(-50, hy + 52 + flut * 1.5);
  ctx.bezierCurveTo(-38, hy + 38 + flut * 0.7, -20, hy + 30, -4, hy + 28);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(255,220,190,0.5)'; ctx.lineWidth = 1.6;
  for (let i = 0; i < 4; i++) {
    ctx.beginPath();
    ctx.moveTo(-60 + i * 3.4, hy + 44 + flut * 1.5 + i * 2);
    ctx.lineTo(-63 + i * 3.4, hy + 52 + flut * 1.5 + i * 2); ctx.stroke(); }
  ctx.fillStyle = '#c4533c';
  ctx.beginPath(); ctx.ellipse(2, hy + 17, 15, 7.5, 0.1, 0, 6.29); ctx.fill();
  ctx.fillStyle = 'rgba(255,220,190,0.35)';
  ctx.beginPath(); ctx.ellipse(-2, hy + 14.5, 10, 3.4, 0.1, 0, 6.29); ctx.fill();
  /* near arm: shoulder -> elbow -> hand on the grip (world grip 326,378) */
  const gripLocal = { x: 326 - 296, y: 378 - 448 };
  ctx.strokeStyle = '#40665a'; ctx.lineWidth = 14.5;
  ctx.beginPath(); ctx.moveTo(13, -138 + bob);
  ctx.quadraticCurveTo(30, -116, gripLocal.x - 4, gripLocal.y + 8); ctx.stroke();
  ctx.strokeStyle = 'rgba(255,214,150,0.5)'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(16, -140 + bob);
  ctx.quadraticCurveTo(32, -118, gripLocal.x - 2, gripLocal.y + 4); ctx.stroke();
  /* cuff + hand with fingers wrapping the grip */
  ctx.strokeStyle = '#2b463e'; ctx.lineWidth = 12;
  ctx.beginPath(); ctx.moveTo(gripLocal.x - 9, gripLocal.y + 6);
  ctx.lineTo(gripLocal.x - 3, gripLocal.y + 2); ctx.stroke();
  ctx.fillStyle = '#eeb98c';
  ctx.beginPath(); ctx.ellipse(gripLocal.x + 1, gripLocal.y + 1, 8, 7, 0.5, 0, 6.29); ctx.fill();
  ctx.strokeStyle = 'rgba(150,100,60,0.75)'; ctx.lineWidth = 1.7;
  for (let i = 0; i < 3; i++) {
    ctx.beginPath(); ctx.arc(gripLocal.x + 2, gripLocal.y + 1, 5.6 - i * 0.4, 0.6 + i * 0.5, 2.2 + i * 0.5);
    ctx.stroke(); }
  ctx.restore();
}

/* ---------- line, bobber, fight, trajectory ---------- */
function drawLineAndBobber(ctx, S, t, tip) {
  if (!S.lineTo) return;
  const p = S.lineTo, taut = S.mode === 'fight';
  ctx.lineCap = 'round';
  if (taut) { /* glowing taut line with a faint vibration */
    ctx.strokeStyle = 'rgba(255,214,140,0.4)'; ctx.lineWidth = 4.4;
    ctx.beginPath(); ctx.moveTo(tip.x, tip.y);
    ctx.lineTo(p.x, p.y + Math.sin(t * 40) * 1.2); ctx.stroke();
  }
  ctx.strokeStyle = taut ? 'rgba(255,244,210,0.98)' : 'rgba(248,248,238,0.8)';
  ctx.lineWidth = taut ? 2.2 : 1.6;
  ctx.beginPath(); ctx.moveTo(tip.x, tip.y);
  if (taut) ctx.lineTo(p.x, p.y);
  else ctx.quadraticCurveTo((tip.x + p.x)/2, Math.max(tip.y, p.y) + 52, p.x, p.y);
  ctx.stroke();
  if (S.mode === 'casting' || S.mode === 'waiting' || S.mode === 'bite') {
    if (S.mode !== 'casting') {
      ctx.strokeStyle = 'rgba(255,250,230,0.6)'; ctx.lineWidth = 2;
      for (let i = 0; i < 3; i++) {
        const r2 = ((t * 24 + i * 21) % 62) + 9;
        ctx.globalAlpha = 0.6 * (1 - r2 / 72);
        ctx.beginPath(); ctx.ellipse(p.x, p.y + 7, r2, r2 * 0.23, 0, 0, 6.29); ctx.stroke();
      }
      ctx.globalAlpha = 1;
      ctx.fillStyle = 'rgba(10,30,44,0.35)';
      ctx.beginPath(); ctx.ellipse(p.x, p.y + 8, 11, 3.4, 0, 0, 6.29); ctx.fill();
    }
    /* painted bobber: shaded sphere, stem, bead */
    ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(Math.sin(t * 2.2) * 0.15);
    const bg3 = ctx.createRadialGradient(-3, -4, 1.5, 0, 0, 9.5);
    bg3.addColorStop(0, '#ff9a7a'); bg3.addColorStop(0.55, '#e84a3c'); bg3.addColorStop(1, '#a82a20');
    ctx.fillStyle = bg3; ctx.beginPath(); ctx.arc(0, 0, 8.6, Math.PI, 0); ctx.fill();
    const wg = ctx.createRadialGradient(-3, 2, 1.5, 0, 1, 9.5);
    wg.addColorStop(0, '#fffdf4'); wg.addColorStop(1, '#d9cdb2');
    ctx.fillStyle = wg; ctx.beginPath(); ctx.arc(0, 0, 8.6, 0, Math.PI); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    ctx.beginPath(); ctx.ellipse(-3.2, -4.6, 2.6, 1.7, -0.6, 0, 6.29); ctx.fill();
    ctx.strokeStyle = '#7a2018'; ctx.lineWidth = 2.6;
    ctx.beginPath(); ctx.moveTo(0, -8); ctx.lineTo(0, -19); ctx.stroke();
    ctx.fillStyle = '#ffd23e'; ctx.beginPath(); ctx.arc(0, -20.5, 3.4, 0, 6.29); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.9)';
    ctx.beginPath(); ctx.arc(-1.1, -21.8, 1.2, 0, 6.29); ctx.fill();
    ctx.restore();
  }
  if (S.mode === 'bite') {
    const pulse = 1 + Math.sin(t * 18) * 0.15;
    ctx.save(); ctx.translate(p.x, p.y - 62); ctx.scale(pulse, pulse);
    const halo = ctx.createRadialGradient(0, -16, 2, 0, -16, 44);
    halo.addColorStop(0, 'rgba(255,210,62,0.55)'); halo.addColorStop(1, 'rgba(255,210,62,0)');
    ctx.fillStyle = halo; ctx.beginPath(); ctx.arc(0, -16, 44, 0, 6.29); ctx.fill();
    ctx.font = 'bold 54px Georgia, serif'; ctx.textAlign = 'center';
    ctx.lineWidth = 8; ctx.strokeStyle = 'rgba(90,30,10,0.9)';
    ctx.strokeText('!', 0, 0);
    const fg = ctx.createLinearGradient(0, -46, 0, 2);
    fg.addColorStop(0, '#ffe98a'); fg.addColorStop(1, '#f5a623');
    ctx.fillStyle = fg; ctx.fillText('!', 0, 0);
    ctx.restore();
  }
}
function splashCrown(ctx, fx, t, power) {
  /* foam ring + arcing droplet crown + mist */
  ctx.strokeStyle = 'rgba(255,252,240,0.85)'; ctx.lineWidth = 2.6;
  for (let i = 0; i < 3; i++) {
    const r2 = (36 + i * 30 + Math.sin(t * 7 + i) * 8) * power;
    ctx.globalAlpha = 0.8 - i * 0.24;
    ctx.beginPath(); ctx.ellipse(fx, WATER_Y + 14, r2, r2 * 0.21, 0, 0, 6.29); ctx.stroke();
  }
  ctx.globalAlpha = 1;
  const r = srand(4242);
  for (let i = 0; i < 150; i++) {
    const a = Math.PI * (0.08 + r() * 0.84);
    const speed = (0.45 + r() * 0.75) * power;
    const ph = (t * (0.9 + r() * 0.5) + r()) % 1;
    const dx = Math.cos(a) * 130 * speed * ph;
    const dy = -Math.sin(a) * 118 * speed * ph + 150 * ph * ph * power;
    const x = fx + dx, y = WATER_Y + 8 + dy;
    if (y > WATER_Y + 22) continue;
    ctx.globalAlpha = (1 - ph) * 0.95;
    ctx.fillStyle = i % 5 ? 'rgba(255,255,255,0.95)' : 'rgba(255,230,190,0.95)';
    ctx.beginPath();
    ctx.ellipse(x, y, 1.7 + r() * 3.2 * power, 2.6 + r() * 4.4 * power, dx * 0.01, 0, 6.29);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  const mg = ctx.createRadialGradient(fx, WATER_Y - 6, 4, fx, WATER_Y - 6, 120 * power);
  mg.addColorStop(0, 'rgba(255,252,244,0.24)'); mg.addColorStop(1, 'rgba(255,252,244,0)');
  ctx.fillStyle = mg; ctx.beginPath();
  ctx.ellipse(fx, WATER_Y - 4, 120 * power, 34 * power, 0, 0, 6.29); ctx.fill();
  /* foam flecks drifting out */
  ctx.fillStyle = 'rgba(255,252,244,0.8)';
  for (let i = 0; i < 26; i++) {
    const a = r() * 6.28, d = (30 + r() * 95) * power;
    ctx.beginPath();
    ctx.ellipse(fx + Math.cos(a) * d, WATER_Y + 13 + Math.sin(a) * d * 0.16,
                2 + r() * 5, 1.2 + r() * 1.8, 0, 0, 6.29); ctx.fill();
  }
}
function banner(ctx, x, y, text, fill, font) {
  ctx.font = font; ctx.textAlign = 'center';
  const w = ctx.measureText(text).width + 38;
  ctx.fillStyle = 'rgba(24,14,8,0.62)';
  rr(ctx, x - w/2, y - 27, w, 38, 19); ctx.fill();
  ctx.strokeStyle = 'rgba(255,214,150,0.65)'; ctx.lineWidth = 1.6;
  rr(ctx, x - w/2, y - 27, w, 38, 19); ctx.stroke();
  ctx.fillStyle = fill; ctx.fillText(text, x, y);
}
function drawShadowsAndFight(ctx, S, t) {
  for (const f of S.shadows) {
    const sp = speciesById(f.sp);
    ctx.fillStyle = 'rgba(8,26,40,0.3)';
    ctx.beginPath(); ctx.ellipse(f.x, f.y + f.len * 0.16, f.len * 0.44, f.len * 0.09, 0, 0, 6.29);
    ctx.fill();
    drawFishShape(ctx, sp, f.x, f.y, f.len, f.dir, 0.3, t * 6 + f.ph);
    ctx.fillStyle = 'rgba(30,70,96,0.28)';
    ctx.beginPath(); ctx.ellipse(f.x, f.y, f.len*0.46, f.len*0.17, 0, 0, 6.29); ctx.fill();
  }
  if (S.mode === 'fight' && S.fight) {
    const f = S.fight, sp = f.sp;
    const leap = f.lift || 0;
    const fx = f.x, fy = WATER_Y + 26 - leap * 80 + Math.sin(t * 3.4) * 5;
    const rot = -0.42 * leap + Math.sin(t * 9) * 0.05;
    /* shadow + reflection on the water */
    ctx.fillStyle = 'rgba(8,26,40,0.42)';
    ctx.beginPath(); ctx.ellipse(fx, WATER_Y + 20, f.len * 0.5, 11, 0, 0, 6.29); ctx.fill();
    ctx.save(); ctx.globalAlpha = 0.3;
    ctx.translate(0, (WATER_Y + 16) * 2); ctx.scale(1, -0.55);
    drawFishShape(ctx, sp, fx, fy, f.len, -1, 0.8, t * 13, -rot);
    ctx.restore();
    splashCrown(ctx, fx, t, 0.9 + leap * 0.65);
    drawFishShape(ctx, sp, fx, fy, f.len, -1, 1, t * 13, rot);
    /* water sheeting off the body */
    ctx.strokeStyle = 'rgba(255,255,255,0.75)'; ctx.lineWidth = 2; ctx.lineCap = 'round';
    const r = srand(99);
    for (let i = 0; i < 14; i++) {
      const sx = fx - f.len * 0.4 + r() * f.len * 0.8;
      const sy = fy + f.len * 0.1 + r() * 14;
      const ph = (t * 1.6 + r()) % 1;
      ctx.globalAlpha = (1 - ph) * 0.8;
      ctx.beginPath(); ctx.moveTo(sx, sy + ph * 42); ctx.lineTo(sx - 2, sy + ph * 42 + 9); ctx.stroke();
    }
    ctx.globalAlpha = 1;
    if (f.surging)
      banner(ctx, fx, WATER_Y - 132, '⚠ SURGE — LET GO!', '#ffcf4d', 'bold 25px Georgia, serif');
    else
      banner(ctx, fx, WATER_Y - 128,
        sp.name + ' · ' + f.kg.toFixed(1) + ' kg · ' + Math.max(0, f.dist).toFixed(0) + ' m out',
        '#fff6dd', 'bold 19px Georgia, serif');
  }
  if (S.mode === 'charging' && S.preview) {
    const n = S.preview.length;
    S.preview.forEach((pt, i) => {
      const u = i / Math.max(1, n - 1);
      ctx.globalAlpha = 0.35 + u * 0.65;
      ctx.fillStyle = '#ffe9b0';
      ctx.beginPath(); ctx.arc(pt.x, pt.y, 2.2 + u * 2.6, 0, 6.29); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.9)';
      ctx.beginPath(); ctx.arc(pt.x - 1, pt.y - 1, 1 + u, 0, 6.29); ctx.fill();
    });
    ctx.globalAlpha = 1;
    const land = S.preview[n - 1];
    if (land) {
      const pulse = 1 + Math.sin(t * 6) * 0.12;
      ctx.strokeStyle = '#ffd968'; ctx.lineWidth = 2.8;
      ctx.beginPath(); ctx.ellipse(land.x, WATER_Y + 9, 34 * pulse, 9 * pulse, 0, 0, 6.29); ctx.stroke();
      ctx.strokeStyle = 'rgba(255,217,104,0.55)'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.ellipse(land.x, WATER_Y + 9, 50 * pulse, 13 * pulse, 0, 0, 6.29); ctx.stroke();
      banner(ctx, land.x, WATER_Y - 22, zoneAt(land.x).name, '#ffe9b0', 'bold 16px Georgia, serif');
    }
  }
  for (const p of S.particles) {
    ctx.globalAlpha = Math.max(0, p.life);
    ctx.fillStyle = p.color;
    ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 6.29); ctx.fill();
  }
  ctx.globalAlpha = 1;
}
function drawWeather(ctx, S, t) {
  if (S.weather === 'rain') {
    ctx.strokeStyle = 'rgba(214,232,250,0.5)'; ctx.lineWidth = 1.6; ctx.lineCap = 'round';
    for (let i = 0; i < 150; i++) {
      const x = (i * 97 + t * 270) % W, y = (i * 61 + t * 640) % H;
      ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - 5, y + 18); ctx.stroke();
    }
    ctx.strokeStyle = 'rgba(255,255,255,0.42)';
    for (let i = 0; i < 30; i++) {
      const x = (i * 173 + 40) % W, y = WATER_Y + 16 + ((i * 53) % 190);
      const r2 = ((t * 30 + i * 9) % 20) + 3;
      ctx.beginPath(); ctx.ellipse(x, y, r2, r2 * 0.26, 0, 0, 6.29); ctx.stroke();
    }
  } else if (S.weather === 'fog') {
    for (let i = 0; i < 8; i++) {
      const y = 292 + i * 42, x = ((t * (7 + i * 2) + i * 240) % (W + 560)) - 280;
      const fg = ctx.createRadialGradient(x, y, 10, x, y, 320);
      fg.addColorStop(0, 'rgba(236,243,246,0.3)'); fg.addColorStop(1, 'rgba(236,243,246,0)');
      ctx.fillStyle = fg; ctx.beginPath(); ctx.ellipse(x, y, 320, 42, 0, 0, 6.29); ctx.fill();
    }
  } else if (S.weather === 'wind') {
    ctx.strokeStyle = 'rgba(255,255,255,0.38)'; ctx.lineWidth = 2; ctx.lineCap = 'round';
    for (let i = 0; i < 9; i++) {
      const x = ((t * 340 + i * 211) % (W + 260)) - 130, y = 116 + i * 38;
      ctx.beginPath(); ctx.moveTo(x, y);
      ctx.quadraticCurveTo(x + 58, y - 10, x + 120, y + 2); ctx.stroke();
    }
  }
}
function drawScene(ctx, S, t) {
  const pal = paletteAt(S.hour);
  drawSky(ctx, S, t, pal);
  drawWater(ctx, S, t, pal);
  drawReeds(ctx, S, t, pal);
  drawZonePills(ctx);
  drawShadowsAndFight(ctx, S, t);
  const tip = drawPierAndAngler(ctx, S, t, pal);
  drawLineAndBobber(ctx, S, t, tip);
  drawForegroundReeds(ctx, t, pal);
  drawWeather(ctx, S, t);
  /* colour grade: warm top light, deepened edges, film grain */
  const grade = ctx.createLinearGradient(0, 0, 0, H);
  grade.addColorStop(0, 'rgba(255,220,170,' + (0.03 + pal.glow * 0.05) + ')');
  grade.addColorStop(0.55, 'rgba(0,0,0,0)');
  grade.addColorStop(1, 'rgba(6,22,38,0.16)');
  ctx.fillStyle = grade; ctx.fillRect(0, 0, W, H);
  const v = ctx.createRadialGradient(W/2, H/2 - 30, 360, W/2, H/2, 830);
  v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(5,14,24,0.38)');
  ctx.fillStyle = v; ctx.fillRect(0, 0, W, H);
  if (GRAIN) {
    ctx.save(); ctx.globalCompositeOperation = 'overlay'; ctx.globalAlpha = 0.5;
    const pat = ctx.createPattern(GRAIN, 'repeat');
    ctx.fillStyle = pat; ctx.fillRect(0, 0, W, H); ctx.restore();
  }
}
