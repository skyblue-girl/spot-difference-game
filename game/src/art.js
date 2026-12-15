// art.js — shared vector-painting helpers for Twinlight Atelier.
// Every scene is drawn with plain canvas paths: gradients, silhouettes,
// glow and small repeated motifs (lanterns, pines, windows, stars).
// Scene painters in scenes.js compose these primitives; nothing here
// knows about game state, so the same code paints both panels, the
// title-screen thumbnails and the victory collage.

export const TAU = Math.PI * 2;

// Deterministic pseudo-random generator (mulberry32) so a scene always
// paints identically in both panels and across reloads for a given seed.
export function rng(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Vertical (or angled) linear gradient fill over a rectangle.
export function skyGrad(ctx, x, y, w, h, stops) {
  const g = ctx.createLinearGradient(x, y, x, y + h);
  for (const [at, color] of stops) g.addColorStop(at, color);
  ctx.fillStyle = g;
  ctx.fillRect(x, y, w, h);
  return g;
}

export function rr(ctx, x, y, w, h, r) {
  const rad = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.arcTo(x + w, y, x + w, y + h, rad);
  ctx.arcTo(x + w, y + h, x, y + h, rad);
  ctx.arcTo(x, y + h, x, y, rad);
  ctx.arcTo(x, y, x + w, y, rad);
  ctx.closePath();
}

export function fillRR(ctx, x, y, w, h, r, color) {
  rr(ctx, x, y, w, h, r);
  ctx.fillStyle = color;
  ctx.fill();
}

export function circ(ctx, x, y, r, color) {
  ctx.beginPath();
  ctx.arc(x, y, r, 0, TAU);
  ctx.fillStyle = color;
  ctx.fill();
}

export function ellipse(ctx, x, y, rx, ry, color, rot = 0) {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, rot, 0, TAU);
  ctx.fillStyle = color;
  ctx.fill();
}

export function tri(ctx, x1, y1, x2, y2, x3, y3, color) {
  ctx.beginPath();
  ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.lineTo(x3, y3);
  ctx.closePath();
  ctx.fillStyle = color;
  ctx.fill();
}

export function poly(ctx, points, color) {
  ctx.beginPath();
  ctx.moveTo(points[0][0], points[0][1]);
  for (let i = 1; i < points.length; i++) ctx.lineTo(points[i][0], points[i][1]);
  ctx.closePath();
  ctx.fillStyle = color;
  ctx.fill();
}

export function line(ctx, x1, y1, x2, y2, color, width = 2, cap = 'round') {
  ctx.beginPath();
  ctx.moveTo(x1, y1); ctx.lineTo(x2, y2);
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.lineCap = cap;
  ctx.stroke();
}

// Soft radial glow disc (lamps, moon halo, lantern light).
export function glow(ctx, x, y, r, inner, outer = 'rgba(255,190,90,0)') {
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, inner);
  g.addColorStop(1, outer);
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, TAU);
  ctx.fill();
}

// Five-point star path centred on (x, y).
export function star(ctx, x, y, r, color, rot = -Math.PI / 2) {
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const rad = i % 2 === 0 ? r : r * 0.45;
    const a = rot + (i * Math.PI) / 5;
    const px = x + Math.cos(a) * rad;
    const py = y + Math.sin(a) * rad;
    if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fillStyle = color;
  ctx.fill();
}

// A field of tiny stars with varied size/alpha, seeded for stability.
export function starField(ctx, seed, x, y, w, h, count, color = '#ffffff') {
  const rand = rng(seed);
  for (let i = 0; i < count; i++) {
    const sx = x + rand() * w;
    const sy = y + rand() * h;
    const r = 0.7 + rand() * 1.7;
    ctx.globalAlpha = 0.35 + rand() * 0.65;
    circ(ctx, sx, sy, r, color);
    if (rand() > 0.88) { // occasional sparkle cross
      line(ctx, sx - r * 3, sy, sx + r * 3, sy, color, 1);
      line(ctx, sx, sy - r * 3, sx, sy + r * 3, color, 1);
    }
  }
  ctx.globalAlpha = 1;
}

// Puffy cloud made of overlapping ellipses.
export function cloud(ctx, x, y, s, color, alpha = 1) {
  ctx.globalAlpha = alpha;
  ellipse(ctx, x, y, 46 * s, 17 * s, color);
  ellipse(ctx, x - 30 * s, y + 5 * s, 30 * s, 13 * s, color);
  ellipse(ctx, x + 32 * s, y + 5 * s, 32 * s, 14 * s, color);
  ellipse(ctx, x - 8 * s, y - 10 * s, 28 * s, 16 * s, color);
  ellipse(ctx, x + 16 * s, y - 8 * s, 24 * s, 14 * s, color);
  ctx.globalAlpha = 1;
}

// Layered pine tree: trunk plus three jagged foliage tiers.
export function pine(ctx, x, y, h, color, trunk = '#4a3226') {
  const w = h * 0.42;
  fillRR(ctx, x - h * 0.035, y - h * 0.16, h * 0.07, h * 0.17, 2, trunk);
  for (let i = 0; i < 3; i++) {
    const tierY = y - h * (0.12 + i * 0.27);
    const tierW = w * (1 - i * 0.24);
    const tierH = h * 0.42;
    tri(ctx, x - tierW / 2, tierY, x + tierW / 2, tierY, x, tierY - tierH, color);
  }
}

// Round-canopy tree with a few highlight blobs.
export function roundTree(ctx, x, y, h, color, hi) {
  fillRR(ctx, x - 4, y - h * 0.45, 8, h * 0.45, 3, '#5a3d2a');
  line(ctx, x, y - h * 0.4, x - h * 0.2, y - h * 0.62, '#5a3d2a', 5);
  line(ctx, x, y - h * 0.42, x + h * 0.18, y - h * 0.66, '#5a3d2a', 5);
  circ(ctx, x, y - h * 0.78, h * 0.34, color);
  circ(ctx, x - h * 0.26, y - h * 0.62, h * 0.24, color);
  circ(ctx, x + h * 0.26, y - h * 0.62, h * 0.24, color);
  if (hi) {
    circ(ctx, x - h * 0.14, y - h * 0.88, h * 0.13, hi);
    circ(ctx, x + h * 0.16, y - h * 0.72, h * 0.1, hi);
  }
}

// Paper lantern: ribbed oval with caps and a tassel.
export function lantern(ctx, x, y, r, color, glowAlpha = 0.5) {
  glow(ctx, x, y, r * 2.6, `rgba(255,196,96,${glowAlpha})`);
  ellipse(ctx, x, y, r * 0.82, r, color);
  ctx.strokeStyle = 'rgba(90,30,20,0.35)';
  ctx.lineWidth = 1.2;
  for (const f of [-0.55, -0.28, 0, 0.28, 0.55]) {
    ctx.beginPath();
    ctx.ellipse(x, y, Math.abs(f) * r * 0.82 + 1.5, r, 0, 0, TAU);
    ctx.stroke();
  }
  fillRR(ctx, x - r * 0.34, y - r - 4, r * 0.68, 6, 2, '#7a2e22');
  fillRR(ctx, x - r * 0.34, y + r - 2, r * 0.68, 6, 2, '#7a2e22');
  line(ctx, x, y + r + 4, x, y + r + 13, '#e8b64c', 2.5);
  circ(ctx, x, y + r + 15, 3, '#e8b64c');
}

// Simple standing person silhouette with head, coat and legs.
export function person(ctx, x, y, h, coat, skin = '#e8b48c', hat = null) {
  const headR = h * 0.11;
  circ(ctx, x, y - h + headR, headR, skin);
  if (hat) {
    ellipse(ctx, x, y - h + headR * 0.55, headR * 1.7, headR * 0.42, hat);
    fillRR(ctx, x - headR * 0.95, y - h - headR * 0.55, headR * 1.9, headR * 1.15, 3, hat);
  }
  // coat body, slightly tapered
  poly(ctx, [
    [x - h * 0.16, y - h * 0.34], [x - h * 0.13, y - h * 0.78],
    [x + h * 0.13, y - h * 0.78], [x + h * 0.16, y - h * 0.34],
  ], coat);
  line(ctx, x - h * 0.13, y - h * 0.72, x - h * 0.24, y - h * 0.42, coat, h * 0.075);
  line(ctx, x + h * 0.13, y - h * 0.72, x + h * 0.24, y - h * 0.42, coat, h * 0.075);
  line(ctx, x - h * 0.07, y - h * 0.34, x - h * 0.08, y, '#2c2c3a', h * 0.085);
  line(ctx, x + h * 0.07, y - h * 0.34, x + h * 0.09, y, '#2c2c3a', h * 0.085);
}

// Sitting cat silhouette (body, head, ears, curled tail).
export function cat(ctx, x, y, s, color) {
  ellipse(ctx, x, y - s * 0.32, s * 0.42, s * 0.34, color);
  circ(ctx, x + s * 0.3, y - s * 0.72, s * 0.26, color);
  tri(ctx, x + s * 0.12, y - s * 0.9, x + s * 0.2, y - s * 1.12, x + s * 0.34, y - s * 0.94, color);
  tri(ctx, x + s * 0.36, y - s * 0.94, x + s * 0.5, y - s * 1.12, x + s * 0.54, y - s * 0.88, color);
  ctx.beginPath();
  ctx.arc(x - s * 0.42, y - s * 0.16, s * 0.3, Math.PI * 0.4, Math.PI * 1.45);
  ctx.strokeStyle = color;
  ctx.lineWidth = s * 0.13;
  ctx.lineCap = 'round';
  ctx.stroke();
  fillRR(ctx, x + s * 0.18, y - s * 0.42, s * 0.13, s * 0.42, 3, color);
}

// Bird silhouette: two arcs for wings.
export function bird(ctx, x, y, s, color) {
  ctx.strokeStyle = color;
  ctx.lineWidth = Math.max(1.6, s * 0.14);
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.arc(x - s * 0.5, y, s * 0.52, Math.PI * 1.08, Math.PI * 1.92);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(x + s * 0.5, y, s * 0.52, Math.PI * 1.08, Math.PI * 1.92);
  ctx.stroke();
}

// Lit window with frame and cross muntins.
export function windowLit(ctx, x, y, w, h, lit = '#ffd98a', frame = 'rgba(20,16,30,0.55)') {
  fillRR(ctx, x, y, w, h, 2, lit);
  ctx.strokeStyle = frame;
  ctx.lineWidth = 1.6;
  rr(ctx, x, y, w, h, 2); ctx.stroke();
  line(ctx, x + w / 2, y, x + w / 2, y + h, frame, 1.4);
  line(ctx, x, y + h / 2, x + w, y + h / 2, frame, 1.4);
}

// String of festoon bulbs along a sagging catenary-ish curve.
export function festoon(ctx, x1, y1, x2, y2, sag, count, colors, bulbR = 4) {
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.quadraticCurveTo((x1 + x2) / 2, Math.max(y1, y2) + sag * 2, x2, y2);
  ctx.strokeStyle = 'rgba(24,18,36,0.8)';
  ctx.lineWidth = 1.8;
  ctx.stroke();
  for (let i = 1; i < count; i++) {
    const t = i / count;
    const mx = (x1 + x2) / 2;
    const my = Math.max(y1, y2) + sag * 2;
    const px = (1 - t) * (1 - t) * x1 + 2 * (1 - t) * t * mx + t * t * x2;
    const py = (1 - t) * (1 - t) * y1 + 2 * (1 - t) * t * my + t * t * y2;
    line(ctx, px, py, px, py + 5, 'rgba(24,18,36,0.8)', 1.4);
    glow(ctx, px, py + 5 + bulbR, bulbR * 3.2, 'rgba(255,205,110,0.4)');
    circ(ctx, px, py + 5 + bulbR, bulbR, colors[i % colors.length]);
  }
}

// Soft vignette + top light wash to seat a scene inside its frame.
export function vignette(ctx, w, h, strength = 0.22) {
  const g = ctx.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.42, w / 2, h / 2, Math.max(w, h) * 0.78);
  g.addColorStop(0, 'rgba(10,6,20,0)');
  g.addColorStop(1, `rgba(10,6,20,${strength})`);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);
}

// Grain: a few hundred faint specks for a printed-poster feel.
export function grain(ctx, seed, w, h, count = 260) {
  const rand = rng(seed);
  for (let i = 0; i < count; i++) {
    ctx.globalAlpha = 0.03 + rand() * 0.05;
    circ(ctx, rand() * w, rand() * h, 0.8 + rand() * 1.1, rand() > 0.5 ? '#ffffff' : '#000000');
  }
  ctx.globalAlpha = 1;
}
