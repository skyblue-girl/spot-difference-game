// scenes.js — the four hand-designed Twinlight Atelier scenes.
//
// Each scene is painted procedurally in a 600x492 coordinate space.
// paint(ctx, changed) draws the scene; `changed` is the set of
// difference ids that differ in this panel (empty for the left panel,
// every id for the right). Differences are data: position + radius for
// click testing, and the painter branches on the same ids, so what the
// player sees and what the game accepts can never drift apart.
//
// Difference kinds used across the campaign: object removed, object
// added, colour change, count change, sign text/number change,
// direction flip, light on/off, and a moved/rotated instrument.

import {
  TAU, rng, skyGrad, rr, fillRR, circ, ellipse, tri, poly, line, glow,
  star, starField, cloud, pine, roundTree, lantern, person, cat, bird,
  windowLit, festoon, vignette, grain,
} from './art.js';

export const SCENE_W = 600;
export const SCENE_H = 492;

const on = (changed, id) => changed.has(id);

// ---------------------------------------------------------------------
// Scene 1 — Harbor at Dawn (9 differences, the gentle opener)
// ---------------------------------------------------------------------

function harborHouse(ctx, x, y, w, h, wall, roof, changed, darkWindowId) {
  fillRR(ctx, x, y, w, h, 3, wall);
  poly(ctx, [[x - 6, y + 2], [x + w / 2, y - h * 0.42], [x + w + 6, y + 2]], roof);
  fillRR(ctx, x + w * 0.68, y - h * 0.34, 9, h * 0.3, 2, 'rgba(60,40,50,0.85)');
  const cols = Math.max(2, Math.floor(w / 26));
  const rows = Math.max(2, Math.floor(h / 34));
  for (let c = 0; c < cols; c++) {
    for (let r = 0; r < rows; r++) {
      const wx = x + 9 + c * ((w - 18) / Math.max(1, cols - 1)) - 6;
      const wy = y + 12 + r * ((h - 26) / Math.max(1, rows - 1)) - 7;
      const dark = darkWindowId && c === 1 && r === 0 && on(changed, darkWindowId);
      windowLit(ctx, wx, wy, 12, 15, dark ? '#3d4a63' : '#ffd98a');
    }
  }
  fillRR(ctx, x + w / 2 - 8, y + h - 26, 16, 26, 6, 'rgba(43,30,44,0.9)');
  circ(ctx, x + w / 2 + 4, y + h - 13, 1.8, '#ffd98a');
}

function sailboat(ctx, x, y, s, hull, sailColor, changed, flagId) {
  // hull with a curved sheer
  ctx.beginPath();
  ctx.moveTo(x - 46 * s, y);
  ctx.quadraticCurveTo(x, y + 20 * s, x + 48 * s, y - 2 * s);
  ctx.lineTo(x + 38 * s, y + 15 * s);
  ctx.quadraticCurveTo(x, y + 27 * s, x - 36 * s, y + 15 * s);
  ctx.closePath();
  ctx.fillStyle = hull;
  ctx.fill();
  fillRR(ctx, x - 46 * s, y - 5 * s, 94 * s, 6 * s, 3 * s, 'rgba(255,240,214,0.85)');
  line(ctx, x, y, x, y - 96 * s, '#5a4030', 3.4 * s);
  // main sail + jib
  poly(ctx, [[x + 3 * s, y - 94 * s], [x + 3 * s, y - 8 * s], [x + 42 * s, y - 8 * s]], sailColor);
  poly(ctx, [[x - 3 * s, y - 86 * s], [x - 3 * s, y - 8 * s], [x - 34 * s, y - 8 * s]], 'rgba(255,248,232,0.92)');
  line(ctx, x, y - 96 * s, x + 46 * s, y - 2 * s, 'rgba(70,50,60,0.55)', 1.2);
  line(ctx, x, y - 96 * s, x - 44 * s, y - 2 * s, 'rgba(70,50,60,0.55)', 1.2);
  if (!flagId || !on(changed, flagId)) {
    poly(ctx, [[x, y - 96 * s], [x + 17 * s, y - 91 * s], [x, y - 86 * s]], '#e4572e');
  }
  circ(ctx, x - 18 * s, y + 8 * s, 3.4 * s, '#ffe9bd');
  circ(ctx, x + 2 * s, y + 10 * s, 3.4 * s, '#ffe9bd');
  circ(ctx, x + 22 * s, y + 8 * s, 3.4 * s, '#ffe9bd');
}

function paintHarbor(ctx, changed) {
  skyGrad(ctx, 0, 0, SCENE_W, 330, [
    [0, '#2e4a7a'], [0.38, '#7a6aa8'], [0.68, '#e88ca0'], [0.9, '#ffb37a'], [1, '#ffd9a0'],
  ]);
  starField(ctx, 11, 0, 0, SCENE_W, 110, 46);
  // low sun + halo, centre-left
  glow(ctx, 296, 288, 150, 'rgba(255,196,110,0.55)');
  circ(ctx, 296, 288, 40, '#ffe3ae');
  circ(ctx, 296, 288, 32, '#fff3d0');
  cloud(ctx, 104, 74, 0.95, 'rgba(255,214,196,0.9)');
  if (!on(changed, 'cloud')) cloud(ctx, 330, 52, 0.7, 'rgba(255,226,205,0.85)');
  cloud(ctx, 492, 96, 0.8, 'rgba(244,196,205,0.8)');
  cloud(ctx, 180, 138, 0.55, 'rgba(255,205,190,0.55)');
  // birds
  bird(ctx, 128, 116, 13, '#2c3350');
  bird(ctx, 168, 96, 10, '#2c3350');
  bird(ctx, 96, 148, 9, '#39406a');
  if (on(changed, 'bird')) bird(ctx, 392, 128, 11, '#2c3350');
  // far headlands
  poly(ctx, [[0, 300], [90, 252], [190, 282], [300, 262], [420, 296], [600, 272], [600, 336], [0, 336]], '#4a4a78');
  poly(ctx, [[0, 322], [130, 292], [280, 316], [450, 298], [600, 318], [600, 344], [0, 344]], '#3a3f6e');
  // harbour houses along the quay
  harborHouse(ctx, 18, 252, 74, 84, '#8a5a6e', '#4a3350', changed, null);
  harborHouse(ctx, 100, 236, 84, 100, '#a86a5e', '#54364a', changed, 'window');
  harborHouse(ctx, 192, 258, 66, 78, '#7a6a9e', '#40355e', changed, null);
  harborHouse(ctx, 330, 246, 78, 90, '#96687a', '#4c3450', changed, null);
  harborHouse(ctx, 414, 262, 60, 74, '#6e7aa8', '#38466e', changed, null);
  // church spire behind the houses
  fillRR(ctx, 282, 216, 26, 74, 3, '#5e5480');
  poly(ctx, [[278, 218], [295, 168], [312, 218]], '#3c3462');
  circ(ctx, 295, 238, 8, '#ffe9bd');
  line(ctx, 295, 238, 295, 232, '#3c3462', 2);
  line(ctx, 295, 238, 300, 241, '#3c3462', 2);
  if (!on(changed, 'spire-star')) star(ctx, 295, 160, 7, '#ffe9a8');
  // lighthouse on its rock, right
  poly(ctx, [[486, 344], [522, 306], [566, 306], [592, 344]], '#33355c');
  poly(ctx, [[500, 344], [530, 318], [560, 320], [578, 344]], '#41456e');
  const stripe = on(changed, 'stripe') ? '#2e8f86' : '#d64550';
  poly(ctx, [[524, 312], [530, 196], [556, 196], [562, 312]], '#f4ead8');
  poly(ctx, [[527.4, 282], [528.8, 252], [557.2, 252], [558.6, 282]], stripe);
  poly(ctx, [[529.6, 228], [530.6, 204], [555.4, 204], [556.4, 228]], stripe);
  fillRR(ctx, 522, 188, 42, 10, 3, '#2c2c48');
  fillRR(ctx, 531, 166, 24, 24, 3, '#2c2c48');
  if (!on(changed, 'lamp')) {
    glow(ctx, 543, 178, 58, 'rgba(255,214,120,0.75)');
    circ(ctx, 543, 178, 8.5, '#ffe9a8');
    poly(ctx, [[551, 172], [600, 150], [600, 196], [551, 186]], 'rgba(255,224,150,0.20)');
  } else {
    circ(ctx, 543, 178, 8.5, '#5a6488');
  }
  poly(ctx, [[528, 166], [543, 146], [558, 166]], '#2c2c48');
  fillRR(ctx, 537, 292, 12, 20, 5, '#2c2c48');
  windowLit(ctx, 538, 262, 10, 13, '#ffd98a');
  // water
  skyGrad(ctx, 0, 336, SCENE_W, 96, [[0, '#e8977a'], [0.25, '#9a6a9e'], [0.65, '#4a5a96'], [1, '#2e4478']]);
  const rand = rng(77);
  for (let i = 0; i < 90; i++) {
    const wy = 342 + rand() * 84;
    const wx = rand() * SCENE_W;
    const len = 8 + rand() * 30;
    const nearSun = Math.abs(wx - 296) < 70;
    ctx.globalAlpha = 0.14 + rand() * 0.4;
    line(ctx, wx, wy, wx + len, wy, nearSun ? '#ffd9a0' : '#cdd8ff', 2);
  }
  ctx.globalAlpha = 1;
  // sun glitter path
  for (let i = 0; i < 26; i++) {
    const wy = 340 + i * 3.6;
    const spread = 12 + i * 2.4;
    ctx.globalAlpha = 0.5 - i * 0.014;
    line(ctx, 296 - spread * (0.4 + rand() * 0.6), wy, 296 + spread * (0.4 + rand() * 0.6), wy, '#ffe0ae', 2.4);
  }
  ctx.globalAlpha = 1;
  // boats
  sailboat(ctx, 150, 382, 0.92, '#7a3b4a', on(changed, 'sail') ? '#f07850' : '#fdf3dd', changed, 'flag');
  sailboat(ctx, 356, 398, 0.66, '#2e5e6e', '#e8f0f4', changed, null);
  // little rowboat with a fisher
  poly(ctx, [[438, 410], [502, 410], [490, 426], [450, 426]], '#8a5a3a');
  fillRR(ctx, 438, 404, 64, 7, 3, '#a8734c');
  person(ctx, 468, 408, 40, '#3e6e8e', '#e8b48c', '#e8b64c');
  line(ctx, 478, 386, 516, 368, '#5a4030', 2.4);
  line(ctx, 516, 368, 516, 402, 'rgba(240,240,255,0.7)', 1.2);
  circ(ctx, 516, 404, 2.6, '#e4572e');
  // mooring buoy
  circ(ctx, 84, 424, 9, on(changed, 'buoy') ? '#2e8f86' : '#e4572e');
  fillRR(ctx, 78, 420, 12, 5, 2, '#fdf3dd');
  ellipse(ctx, 84, 434, 15, 3.4, 'rgba(220,230,255,0.35)');
  // foreground dock
  skyGrad(ctx, 0, 432, SCENE_W, 60, [[0, '#5e4258'], [1, '#3a2a42']]);
  for (let x = 6; x < SCENE_W; x += 42) line(ctx, x, 434, x - 8, 492, 'rgba(20,14,28,0.5)', 2.4);
  line(ctx, 0, 434, SCENE_W, 434, 'rgba(255,205,160,0.35)', 2.4);
  // crates + barrels
  const crate = (x, y, s) => {
    fillRR(ctx, x, y, s, s, 3, '#9a6c44');
    ctx.strokeStyle = 'rgba(70,44,26,0.8)'; ctx.lineWidth = 2.4;
    rr(ctx, x + 2, y + 2, s - 4, s - 4, 2); ctx.stroke();
    line(ctx, x + 3, y + 3, x + s - 3, y + s - 3, 'rgba(70,44,26,0.65)', 2.2);
    line(ctx, x + s - 3, y + 3, x + 3, y + s - 3, 'rgba(70,44,26,0.65)', 2.2);
  };
  crate(34, 446, 38); crate(76, 452, 32);
  if (!on(changed, 'crate')) crate(52, 412, 34);
  const barrel = (x, y, color) => {
    fillRR(ctx, x, y, 28, 38, 9, color);
    line(ctx, x + 1, y + 11, x + 27, y + 11, 'rgba(30,20,30,0.55)', 3);
    line(ctx, x + 1, y + 27, x + 27, y + 27, 'rgba(30,20,30,0.55)', 3);
  };
  barrel(126, 448, '#6e4a6e'); barrel(158, 452, '#4a6e7a');
  // dock lantern posts
  for (const lx of [222, 540]) {
    line(ctx, lx, 486, lx, 402, '#2c2438', 5);
    line(ctx, lx, 402, lx + (lx < 300 ? 22 : -22), 402, '#2c2438', 4);
    lantern(ctx, lx + (lx < 300 ? 22 : -22), 420, 11, '#ffb35c', 0.55);
  }
  // pier sign
  line(ctx, 300, 488, 300, 428, '#4a3626', 6);
  fillRR(ctx, 262, 402, 76, 30, 5, '#fdf3dd');
  ctx.strokeStyle = '#8a5a3a'; ctx.lineWidth = 2.6;
  rr(ctx, 262, 402, 76, 30, 5); ctx.stroke();
  ctx.fillStyle = '#5a3a2e';
  ctx.font = '800 19px "Avenir Next", "Segoe UI", system-ui, sans-serif';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(on(changed, 'sign') ? 'PIER 9' : 'PIER 7', 300, 418);
  // harbour cat watching the boats
  if (!on(changed, 'cat')) cat(ctx, 402, 484, 30, '#241f33');
  // coiled rope + gull on a post
  ctx.strokeStyle = '#c9a876'; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.ellipse(472, 478, 22, 7, 0, 0, TAU); ctx.stroke();
  ctx.beginPath(); ctx.ellipse(472, 472, 15, 5, 0, 0, TAU); ctx.stroke();
  line(ctx, 566, 492, 566, 448, '#4a3626', 7);
  ellipse(ctx, 566, 438, 13, 9, '#f4f6fa');
  circ(ctx, 577, 430, 6.5, '#f4f6fa');
  poly(ctx, [[583, 430], [592, 433], [583, 436]], '#f0a13c');
  circ(ctx, 578, 429, 1.6, '#241f33');
  vignette(ctx, SCENE_W, SCENE_H, 0.18);
  grain(ctx, 5, SCENE_W, SCENE_H, 200);
}

const HARBOR_DIFFS = [
  { id: 'cloud', x: 330, y: 52, r: 44, label: 'a cloud drifted away' },
  { id: 'bird', x: 392, y: 128, r: 34, label: 'an extra bird joined the dawn' },
  { id: 'window', x: 142, y: 252, r: 32, label: 'one window went dark' },
  { id: 'spire-star', x: 295, y: 160, r: 32, label: 'the spire star is gone' },
  { id: 'lamp', x: 543, y: 178, r: 40, label: 'the lighthouse lamp went out' },
  { id: 'stripe', x: 543, y: 267, r: 38, label: 'the lighthouse stripe changed colour' },
  { id: 'sail', x: 172, y: 338, r: 44, label: 'the big sail turned coral' },
  { id: 'flag', x: 158, y: 298, r: 32, label: 'the pennant flag vanished' },
  { id: 'buoy', x: 84, y: 424, r: 32, label: 'the buoy changed colour' },
  { id: 'sign', x: 300, y: 417, r: 42, label: 'the pier number changed' },
  { id: 'crate', x: 69, y: 429, r: 38, label: 'a crate is missing from the stack' },
  { id: 'cat', x: 402, y: 466, r: 36, label: 'the harbour cat wandered off' },
];

// ---------------------------------------------------------------------
// Scene 2 — Forest Camp (12 differences)
// ---------------------------------------------------------------------

function paintCamp(ctx, changed) {
  skyGrad(ctx, 0, 0, SCENE_W, 360, [
    [0, '#0d2038'], [0.45, '#173d52'], [0.78, '#2a6e6a'], [1, '#7ab08a'],
  ]);
  starField(ctx, 23, 0, 0, SCENE_W, 210, 130);
  // moon (phase flips between panels)
  glow(ctx, 508, 74, 84, 'rgba(230,240,255,0.35)');
  circ(ctx, 508, 74, 30, '#f2ecd8');
  circ(ctx, 508 + (on(changed, 'moon') ? -13 : 13), 66, 26, '#12283f');
  // a named little constellation
  const cons = [[96, 62], [128, 44], [162, 58], [196, 38], [228, 56]];
  ctx.strokeStyle = 'rgba(210,230,255,0.5)'; ctx.lineWidth = 1.4;
  ctx.beginPath();
  cons.forEach(([x, y], i) => (i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y)));
  ctx.stroke();
  cons.forEach(([x, y], i) => {
    if (i === 2 && on(changed, 'constellation')) return;
    star(ctx, x, y, 5.5, '#ffeec2');
  });
  // mountain ridge + pine layers
  poly(ctx, [[0, 300], [110, 196], [210, 268], [330, 182], [450, 262], [540, 210], [600, 256], [600, 360], [0, 360]], '#1d4250');
  poly(ctx, [[96, 210], [110, 196], [126, 212], [114, 216], [104, 208]], 'rgba(240,248,255,0.85)');
  poly(ctx, [[316, 196], [330, 182], [346, 198], [334, 202], [324, 194]], 'rgba(240,248,255,0.85)');
  const backPines = [[26, 330, 120], [78, 338, 96], [140, 330, 130], [452, 332, 118], [516, 340, 96], [570, 330, 128], [402, 336, 84], [196, 338, 78]];
  for (const [x, y, h] of backPines) pine(ctx, x, y, h, '#17404a');
  // meadow clearing
  skyGrad(ctx, 0, 330, SCENE_W, 162, [[0, '#2a6e5a'], [0.5, '#1e5244'], [1, '#143c34']]);
  ellipse(ctx, 300, 452, 270, 52, 'rgba(255,214,150,0.10)');
  const rand = rng(41);
  for (let i = 0; i < 130; i++) {
    const gx = rand() * SCENE_W;
    const gy = 344 + rand() * 142;
    ctx.globalAlpha = 0.25 + rand() * 0.5;
    line(ctx, gx, gy, gx + (rand() * 6 - 3), gy - 6 - rand() * 8, '#57b07e', 1.8);
  }
  ctx.globalAlpha = 1;
  // framing pines, left and right
  pine(ctx, 44, 486, 300, '#0f3238');
  pine(ctx, 104, 492, 210, '#123a3c');
  pine(ctx, 560, 488, 320, '#0f3238');
  pine(ctx, 502, 494, 196, '#123a3c');
  if (!on(changed, 'sapling')) pine(ctx, 152, 470, 74, '#1a5a4a');
  // owl on the left pine's branch
  line(ctx, 58, 300, 118, 288, '#3a2a20', 6);
  if (!on(changed, 'owl')) {
    ellipse(ctx, 96, 268, 15, 19, '#8a6a4e');
    ellipse(ctx, 96, 276, 9.5, 12, '#d9c2a0');
    circ(ctx, 96, 250, 12, '#9a7856');
    tri(ctx, 86, 242, 88, 232, 94, 240, '#8a6a4e');
    tri(ctx, 98, 240, 104, 232, 106, 242, '#8a6a4e');
    circ(ctx, 91, 250, 4.6, '#fff6e0'); circ(ctx, 101, 250, 4.6, '#fff6e0');
    circ(ctx, 91, 250, 2.2, '#241f33'); circ(ctx, 101, 250, 2.2, '#241f33');
    poly(ctx, [[93, 256], [99, 256], [96, 260]], '#f0a13c');
  }
  // tent, centre-left, warm light inside
  const tentX = 196, tentY = 448;
  poly(ctx, [[tentX - 96, tentY], [tentX, tentY - 118], [tentX + 96, tentY]], '#e07840');
  poly(ctx, [[tentX - 96, tentY], [tentX, tentY - 118], [tentX - 18, tentY]], '#c85f30');
  poly(ctx, [[tentX - 96, tentY], [tentX, tentY - 118], [tentX + 96, tentY]], 'rgba(0,0,0,0)');
  line(ctx, tentX, tentY - 118, tentX - 96, tentY, 'rgba(90,40,20,0.6)', 3);
  line(ctx, tentX, tentY - 118, tentX + 96, tentY, 'rgba(90,40,20,0.6)', 3);
  if (on(changed, 'tent-door')) {
    poly(ctx, [[tentX - 30, tentY], [tentX, tentY - 76], [tentX + 30, tentY]], '#8a4526');
    line(ctx, tentX, tentY - 76, tentX, tentY, 'rgba(60,28,14,0.8)', 2.6);
  } else {
    poly(ctx, [[tentX - 30, tentY], [tentX, tentY - 76], [tentX + 30, tentY]], '#ffd98a');
    glow(ctx, tentX, tentY - 34, 66, 'rgba(255,196,96,0.5)');
    poly(ctx, [[tentX - 30, tentY], [tentX, tentY - 76], [tentX - 6, tentY]], '#f7c46a');
  }
  // tent flag + guy ropes
  line(ctx, tentX, tentY - 118, tentX, tentY - 140, '#5a4030', 3);
  poly(ctx, [[tentX, tentY - 140], [tentX + 24, tentY - 133], [tentX, tentY - 126]], on(changed, 'tent-flag') ? '#3e9e8e' : '#e4572e');
  line(ctx, tentX - 70, tentY - 42, tentX - 118, tentY + 6, 'rgba(240,230,210,0.65)', 1.8);
  line(ctx, tentX + 70, tentY - 42, tentX + 118, tentY + 6, 'rgba(240,230,210,0.65)', 1.8);
  circ(ctx, tentX - 118, tentY + 6, 3.4, '#c9a876');
  circ(ctx, tentX + 118, tentY + 6, 3.4, '#c9a876');
  // campfire, centre-right
  const fx = 392, fy = 452;
  glow(ctx, fx, fy - 26, 118, 'rgba(255,170,80,0.5)');
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * TAU;
    ellipse(ctx, fx + Math.cos(a) * 44, fy + Math.sin(a) * 12 + 4, 11, 7.5, i % 2 ? '#5a6274' : '#454e63');
  }
  line(ctx, fx - 30, fy + 2, fx + 26, fy - 12, '#6e4526', 9);
  line(ctx, fx + 30, fy + 2, fx - 26, fy - 12, '#7d5230', 9);
  line(ctx, fx - 8, fy + 6, fx + 10, fy - 16, '#5e3c22', 8);
  const flameH = on(changed, 'flame') ? 34 : 58;
  const flame = (w, h, color, sway) => {
    ctx.beginPath();
    ctx.moveTo(fx - w, fy - 8);
    ctx.quadraticCurveTo(fx - w * 0.7, fy - h * 0.62, fx + sway, fy - h);
    ctx.quadraticCurveTo(fx + w * 0.8, fy - h * 0.55, fx + w, fy - 8);
    ctx.quadraticCurveTo(fx, fy + 2, fx - w, fy - 8);
    ctx.fillStyle = color;
    ctx.fill();
  };
  flame(27, flameH, '#e4572e', 5);
  flame(18, flameH * 0.76, '#f08c3c', -3);
  flame(10, flameH * 0.52, '#ffd98a', 2);
  // sparks
  const sparkRand = rng(9);
  for (let i = 0; i < 16; i++) {
    ctx.globalAlpha = 0.5 + sparkRand() * 0.5;
    circ(ctx, fx - 26 + sparkRand() * 52, fy - 40 - sparkRand() * 66, 1.6 + sparkRand() * 1.6, '#ffcf8a');
  }
  ctx.globalAlpha = 1;
  // kettle on a tripod over the fire's edge
  if (!on(changed, 'kettle')) {
    line(ctx, fx + 52, fy + 4, fx + 66, fy - 52, '#3a3f52', 3.4);
    line(ctx, fx + 84, fy + 4, fx + 66, fy - 52, '#3a3f52', 3.4);
    line(ctx, fx + 66, fy - 52, fx + 66, fy - 34, '#3a3f52', 2.4);
    ellipse(ctx, fx + 66, fy - 22, 15, 12, '#2e6e7e');
    fillRR(ctx, fx + 58, fy - 38, 16, 6, 3, '#245662');
    poly(ctx, [[fx + 78, fy - 26], [fx + 90, fy - 34], [fx + 80, fy - 18]], '#2e6e7e');
    ctx.strokeStyle = 'rgba(240,248,255,0.75)'; ctx.lineWidth = 2.6; ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(fx + 90, fy - 38);
    ctx.quadraticCurveTo(fx + 98, fy - 52, fx + 90, fy - 64);
    ctx.stroke();
  }
  // log bench + mug + backpack
  fillRR(ctx, 300, 462, 92, 17, 8, '#7d5230');
  circ(ctx, 302, 470, 8.5, '#c9a876'); circ(ctx, 390, 470, 8.5, '#c9a876');
  circ(ctx, 302, 470, 4.5, '#a87f52'); circ(ctx, 390, 470, 4.5, '#a87f52');
  fillRR(ctx, 330, 444, 15, 17, 3, on(changed, 'mug') ? '#3e9e8e' : '#e4572e');
  ctx.strokeStyle = on(changed, 'mug') ? '#3e9e8e' : '#e4572e'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(348, 452, 6, -Math.PI / 2, Math.PI / 2); ctx.stroke();
  const pack = on(changed, 'backpack') ? '#7a4a9e' : '#2e7e9e';
  fillRR(ctx, 118, 428, 42, 56, 13, pack);
  fillRR(ctx, 126, 448, 26, 26, 8, 'rgba(255,255,255,0.22)');
  fillRR(ctx, 126, 418, 26, 16, 7, pack);
  line(ctx, 128, 434, 128, 478, 'rgba(20,24,40,0.5)', 4);
  line(ctx, 150, 434, 150, 478, 'rgba(20,24,40,0.5)', 4);
  circ(ctx, 139, 461, 5, '#ffd98a');
  // hanging lantern on a branch, right
  line(ctx, 520, 330, 462, 318, '#3a2a20', 6);
  line(ctx, 466, 319, 466, 344, '#2c2438', 2.4);
  lantern(ctx, 466, 362, 15, on(changed, 'lantern') ? '#7ad0c2' : '#ffb35c', 0.6);
  // signpost with a flip-able arrow
  line(ctx, 316, 488, 316, 402, '#5a4030', 7);
  const dir = on(changed, 'signpost') ? -1 : 1;
  poly(ctx, [
    [316, 406], [316 + dir * 58, 406], [316 + dir * 72, 417],
    [316 + dir * 58, 428], [316, 428],
  ], '#a8734c');
  ctx.fillStyle = '#fdf3dd';
  ctx.font = '800 14px "Avenir Next", "Segoe UI", system-ui, sans-serif';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText('LAKE', 316 + dir * 28, 418);
  poly(ctx, [[316, 434], [316 - 46, 434], [316 - 58, 444], [316 - 46, 454], [316, 454]], '#8a5f3c');
  ctx.fillText('CAMP', 316 - 22, 445);
  // mushrooms + flowers
  const mushroom = (x, y, s, cap) => {
    fillRR(ctx, x - 3.4 * s, y - 12 * s, 6.8 * s, 12 * s, 3 * s, '#f0e2c8');
    ctx.beginPath();
    ctx.arc(x, y - 11 * s, 11 * s, Math.PI, 0);
    ctx.closePath();
    ctx.fillStyle = cap; ctx.fill();
    circ(ctx, x - 4.5 * s, y - 16 * s, 1.9 * s, '#fdf3dd');
    circ(ctx, x + 3.5 * s, y - 19 * s, 1.6 * s, '#fdf3dd');
    circ(ctx, x + 0.5 * s, y - 13.5 * s, 1.4 * s, '#fdf3dd');
  };
  mushroom(84, 484, 1.15, '#d64550');
  mushroom(108, 488, 0.8, '#e07840');
  if (!on(changed, 'mushroom')) mushroom(530, 486, 1.0, '#d64550');
  const flowerRand = rng(31);
  const petalColors = ['#f2a7c3', '#ffd98a', '#b8a7e8', '#f6f0ff'];
  for (let i = 0; i < 22; i++) {
    const fx2 = 30 + flowerRand() * 540;
    const fy2 = 452 + flowerRand() * 36;
    circ(ctx, fx2, fy2, 3, petalColors[i % petalColors.length]);
    circ(ctx, fx2, fy2, 1.3, '#fff3d0');
  }
  // fireflies
  const ff = rng(53);
  for (let i = 0; i < 26; i++) {
    const x = 40 + ff() * 520;
    const y = 320 + ff() * 140;
    glow(ctx, x, y, 9, 'rgba(220,255,170,0.5)');
    circ(ctx, x, y, 1.9, '#eaffb0');
  }
  vignette(ctx, SCENE_W, SCENE_H, 0.2);
  grain(ctx, 6, SCENE_W, SCENE_H, 200);
}

const CAMP_DIFFS = [
  { id: 'moon', x: 508, y: 74, r: 40, label: 'the moon changed phase' },
  { id: 'constellation', x: 162, y: 58, r: 34, label: 'a constellation star went out' },
  { id: 'owl', x: 96, y: 262, r: 38, label: 'the owl flew away' },
  { id: 'sapling', x: 152, y: 436, r: 38, label: 'a young pine is missing' },
  { id: 'tent-door', x: 196, y: 412, r: 42, label: 'the tent door closed' },
  { id: 'tent-flag', x: 208, y: 317, r: 32, label: 'the tent flag changed colour' },
  { id: 'flame', x: 392, y: 414, r: 40, label: 'the campfire burned lower' },
  { id: 'kettle', x: 458, y: 428, r: 38, label: 'the kettle is gone' },
  { id: 'lantern', x: 466, y: 362, r: 36, label: 'the lantern turned teal' },
  { id: 'signpost', x: 352, y: 417, r: 42, label: 'the LAKE arrow flipped' },
  { id: 'backpack', x: 139, y: 452, r: 38, label: 'the backpack changed colour' },
  { id: 'mug', x: 338, y: 452, r: 30, label: 'the mug changed colour' },
  { id: 'mushroom', x: 530, y: 472, r: 34, label: 'a toadstool vanished' },
];

// ---------------------------------------------------------------------
// Scene 3 — Night Market (13 differences)
// ---------------------------------------------------------------------

function stall(ctx, x, y, w, awningA, awningB, counter, changed, stripeId) {
  // posts + counter
  line(ctx, x + 6, y, x + 6, y - 118, '#4a3626', 6);
  line(ctx, x + w - 6, y, x + w - 6, y - 118, '#4a3626', 6);
  fillRR(ctx, x, y - 52, w, 52, 4, counter);
  fillRR(ctx, x - 4, y - 60, w + 8, 12, 4, '#8a5f3c');
  for (let i = 0; i < 4; i++) {
    fillRR(ctx, x + 10 + i * (w - 20) / 4, y - 40, (w - 20) / 4 - 7, 30, 3, 'rgba(0,0,0,0.18)');
  }
  // striped scalloped awning
  const stripes = 7;
  for (let i = 0; i < stripes; i++) {
    const sx = x - 10 + (i * (w + 20)) / stripes;
    const sw = (w + 20) / stripes;
    const flipped = stripeId && on(changed, stripeId) && i % 2 === 0;
    ctx.fillStyle = flipped ? '#3e9e8e' : (i % 2 === 0 ? awningA : awningB);
    ctx.beginPath();
    ctx.moveTo(sx, y - 118);
    ctx.lineTo(sx + sw, y - 118);
    ctx.lineTo(sx + sw - 4, y - 88);
    ctx.arc(sx + sw / 2, y - 88, sw / 2 - 2, 0, Math.PI);
    ctx.lineTo(sx + 4, y - 88);
    ctx.closePath();
    ctx.fill();
  }
  line(ctx, x - 10, y - 118, x + w + 10, y - 118, 'rgba(24,16,36,0.6)', 3);
}

function paintMarket(ctx, changed) {
  skyGrad(ctx, 0, 0, SCENE_W, 330, [
    [0, '#160f33'], [0.5, '#2c1e56'], [0.85, '#5e2e63'], [1, '#8a4460'],
  ]);
  starField(ctx, 37, 0, 0, SCENE_W, 170, 90);
  glow(ctx, 66, 62, 70, 'rgba(240,238,255,0.32)');
  circ(ctx, 66, 62, 24, '#f2ecd8');
  circ(ctx, 56, 56, 5, 'rgba(190,180,160,0.6)');
  circ(ctx, 76, 72, 3.6, 'rgba(190,180,160,0.6)');
  // rooftops behind the stalls
  const roofs = [[-10, 196, 150, 130, '#241a44'], [128, 168, 130, 158, '#2c2050'], [246, 190, 150, 136, '#241a44'], [384, 160, 120, 166, '#2c2050'], [492, 186, 128, 140, '#241a44']];
  for (const [x, y, w, h, c] of roofs) {
    fillRR(ctx, x, y, w, h, 3, c);
    poly(ctx, [[x - 6, y + 2], [x + w / 2, y - 34], [x + w + 6, y + 2]], '#1a1236');
  }
  // lit windows in the rooftops (one goes dark)
  const winRand = rng(61);
  for (let i = 0; i < 34; i++) {
    const wx = 14 + winRand() * 560;
    const wy = 196 + winRand() * 96;
    if (i === 7 && on(changed, 'window')) {
      windowLit(ctx, 452, 214, 13, 17, '#241a44');
      continue;
    }
    if (i === 7) { windowLit(ctx, 452, 214, 13, 17, '#ffd98a'); continue; }
    windowLit(ctx, wx, wy, 11, 14, winRand() > 0.25 ? '#ffca7a' : '#3a2e63');
  }
  // cat on the middle roof
  if (!on(changed, 'roof-cat')) cat(ctx, 322, 168, 26, '#120d26');
  // festoon strings across the street
  festoon(ctx, -6, 96, 210, 74, 34, 11, ['#ffb35c', '#f2789f', '#7ad0c2', '#ffd98a']);
  festoon(ctx, 210, 74, 420, 92, 38, on(changed, 'bulbs') ? 8 : 11, ['#7ad0c2', '#ffd98a', '#f2789f', '#ffb35c']);
  festoon(ctx, 420, 92, 606, 70, 32, 10, ['#f2789f', '#ffb35c', '#b8a7e8', '#ffd98a']);
  // big hanging lanterns
  line(ctx, 150, 118, 150, 138, '#241a36', 2.4);
  lantern(ctx, 150, 158, 19, '#e4572e', 0.6);
  line(ctx, 452, 112, 452, 132, '#241a36', 2.4);
  lantern(ctx, 452, 152, 19, on(changed, 'lantern') ? '#3e9e8e' : '#e4572e', 0.6);
  // street
  skyGrad(ctx, 0, 424, SCENE_W, 68, [[0, '#3a2a52'], [1, '#241a3c']]);
  const cobble = rng(71);
  for (let i = 0; i < 70; i++) {
    ctx.globalAlpha = 0.12 + cobble() * 0.22;
    ellipse(ctx, cobble() * SCENE_W, 434 + cobble() * 52, 12 + cobble() * 16, 4.5, '#b8a7e8');
  }
  ctx.globalAlpha = 1;
  ellipse(ctx, 300, 470, 290, 26, 'rgba(255,180,110,0.10)');
  // --- noodle stall (left) ---
  stall(ctx, 26, 448, 168, '#d64550', '#fdf3dd', '#6e3a4a', changed, null);
  // steaming pot
  ellipse(ctx, 78, 392, 26, 9, '#39415e');
  fillRR(ctx, 52, 392, 52, 26, 6, '#4a5478');
  ellipse(ctx, 78, 392, 22, 6.5, '#f2c879');
  if (!on(changed, 'steam')) {
    ctx.strokeStyle = 'rgba(245,248,255,0.8)'; ctx.lineWidth = 3.4; ctx.lineCap = 'round';
    for (const sx of [66, 80, 92]) {
      ctx.beginPath();
      ctx.moveTo(sx, 382);
      ctx.quadraticCurveTo(sx - 7, 366, sx + 2, 352);
      ctx.quadraticCurveTo(sx + 9, 340, sx + 2, 328);
      ctx.stroke();
    }
  }
  // stacked bowls + hanging menu board
  for (let i = 0; i < 3; i++) {
    ctx.beginPath();
    ctx.arc(138, 384 - i * 11, 15, 0.15 * Math.PI, 0.85 * Math.PI);
    ctx.closePath();
    ctx.fillStyle = i % 2 ? '#7ad0c2' : '#fdf3dd';
    ctx.fill();
  }
  fillRR(ctx, 110, 298, 78, 42, 5, '#fdf3dd');
  ctx.strokeStyle = '#8a5a3a'; ctx.lineWidth = 2.6;
  rr(ctx, 110, 298, 78, 42, 5); ctx.stroke();
  ctx.fillStyle = '#a83a44';
  ctx.font = '800 16px "Avenir Next", "Segoe UI", system-ui, sans-serif';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText('NOODLE', 149, 313);
  ctx.fillStyle = '#5a3a2e';
  ctx.font = '800 15px "Avenir Next", "Segoe UI", system-ui, sans-serif';
  ctx.fillText(on(changed, 'price') ? '8 coins' : '5 coins', 149, 330);
  person(ctx, 168, 448, 72, '#2e6e8e', '#c98a5e', '#d64550');
  // --- fruit stall (centre) ---
  stall(ctx, 222, 448, 164, '#3e9e8e', '#fdf3dd', '#3a5e4a', changed, 'awning');
  const fruitCrate = (x, y, colors, count) => {
    fillRR(ctx, x, y, 62, 24, 3, '#9a6c44');
    line(ctx, x, y + 8, x + 62, y + 8, 'rgba(70,44,26,0.7)', 2.2);
    for (let i = 0; i < count; i++) {
      const fx = x + 10 + (i % 5) * 11.5;
      const fy = y - 4 - Math.floor(i / 5) * 10;
      circ(ctx, fx, fy, 6.4, colors[i % colors.length]);
      ellipse(ctx, fx + 3, fy - 6, 3.4, 1.8, '#57b07e', -0.6);
    }
  };
  fruitCrate(234, 404, ['#f08c3c', '#f6a83c'], on(changed, 'oranges') ? 6 : 10);
  fruitCrate(306, 404, ['#d64550', '#e4572e', '#f2789f'], 10);
  // hanging scale + banner
  line(ctx, 304, 356, 304, 376, '#241a36', 2.4);
  line(ctx, 282, 376, 326, 376, '#c9a876', 3.4);
  ctx.beginPath(); ctx.arc(282, 388, 13, 0.1 * Math.PI, 0.9 * Math.PI); ctx.closePath();
  ctx.fillStyle = '#c9a876'; ctx.fill();
  ctx.beginPath(); ctx.arc(326, 388, 13, 0.1 * Math.PI, 0.9 * Math.PI); ctx.closePath();
  ctx.fillStyle = '#c9a876'; ctx.fill();
  circ(ctx, 282, 384, 5.5, '#f08c3c');
  fillRR(ctx, 330, 296, 44, 58, 4, '#a83a44');
  if (on(changed, 'banner')) {
    circ(ctx, 352, 320, 11, '#ffe9a8');
    circ(ctx, 358, 316, 9.5, '#a83a44');
  } else {
    star(ctx, 352, 320, 13, '#ffe9a8');
  }
  ctx.fillStyle = '#fdf3dd';
  ctx.font = '800 13px "Avenir Next", "Segoe UI", system-ui, sans-serif';
  ctx.fillText('FRUIT', 352, 343);
  // --- tea & lantern stall (right) ---
  stall(ctx, 414, 448, 164, '#7a4a9e', '#f2d8f0', '#4a3468', changed, null);
  // teapots on the counter
  const teapot = (x, y, color) => {
    ellipse(ctx, x, y, 17, 12.5, color);
    circ(ctx, x, y - 12, 4.5, color);
    poly(ctx, [[x - 15, y - 4], [x - 27, y - 12], [x - 14, y + 4]], color);
    ctx.strokeStyle = color; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.arc(x + 18, y - 2, 8, -Math.PI / 2, Math.PI / 2); ctx.stroke();
  };
  teapot(456, 402, '#3e9e8e');
  teapot(504, 404, on(changed, 'teapot') ? '#e4572e' : '#d64550');
  teapot(546, 402, '#e8b64c');
  // paper lanterns for sale, hanging in a row
  const saleColors = ['#f2789f', '#ffb35c', '#7ad0c2', '#b8a7e8'];
  for (let i = 0; i < 4; i++) {
    const lx = 440 + i * 38;
    line(ctx, lx, 356, lx, 368, '#241a36', 2);
    lantern(ctx, lx, 382, 11, saleColors[i], 0.4);
  }
  fillRR(ctx, 428, 300, 58, 34, 5, '#fdf3dd');
  ctx.strokeStyle = '#7a4a9e'; ctx.lineWidth = 2.6;
  rr(ctx, 428, 300, 58, 34, 5); ctx.stroke();
  ctx.fillStyle = '#5e2e7e';
  ctx.font = '800 18px "Avenir Next", "Segoe UI", system-ui, sans-serif';
  ctx.fillText(on(changed, 'tea-sign') ? 'TEAS' : 'TEA', 457, 318);
  // shoppers in the street
  person(ctx, 208, 486, 66, '#a83a44', '#e8b48c', on(changed, 'hat') ? null : '#fdf3dd');
  fillRR(ctx, 222, 448, 20, 26, 4, '#e8b64c'); // shopping bag
  line(ctx, 226, 448, 232, 436, '#8a5f3c', 2.6);
  line(ctx, 238, 448, 232, 436, '#8a5f3c', 2.6);
  person(ctx, 398, 488, 60, '#2e7e9e', '#8a5a3c', '#2c2c48');
  person(ctx, 428, 484, 44, '#e07840', '#e8b48c', null); // child
  line(ctx, 412, 458, 420, 452, '#2e7e9e', 5);
  // bicycle leaning at the right edge
  ctx.strokeStyle = '#cdd8ff'; ctx.lineWidth = 3.4;
  ctx.beginPath(); ctx.arc(540, 470, 17, 0, TAU); ctx.stroke();
  ctx.beginPath(); ctx.arc(584, 470, 17, 0, TAU); ctx.stroke();
  line(ctx, 540, 470, 562, 442, '#cdd8ff', 3.2);
  line(ctx, 562, 442, 584, 470, '#cdd8ff', 3.2);
  line(ctx, 562, 442, 556, 470, '#cdd8ff', 3.2);
  line(ctx, 556, 470, 540, 470, '#cdd8ff', 3.2);
  line(ctx, 578, 436, 584, 470, '#cdd8ff', 3.2);
  line(ctx, 570, 434, 586, 432, '#cdd8ff', 3.4);
  fillRR(ctx, 550, 436, 15, 5, 2.5, '#8a5a3a');
  if (!on(changed, 'basket')) {
    fillRR(ctx, 572, 442, 24, 17, 3, '#c9a876');
    circ(ctx, 580, 442, 5.5, '#f2789f');
    circ(ctx, 590, 441, 5.5, '#ffd98a');
  }
  vignette(ctx, SCENE_W, SCENE_H, 0.2);
  grain(ctx, 7, SCENE_W, SCENE_H, 200);
}

const MARKET_DIFFS = [
  { id: 'window', x: 458, y: 222, r: 32, label: 'an upstairs window went dark' },
  { id: 'roof-cat', x: 322, y: 150, r: 34, label: 'the roof cat slipped away' },
  { id: 'bulbs', x: 315, y: 118, r: 44, label: 'festoon bulbs are missing' },
  { id: 'lantern', x: 452, y: 152, r: 38, label: 'the big lantern turned teal' },
  { id: 'steam', x: 80, y: 356, r: 38, label: 'the noodle steam stopped' },
  { id: 'price', x: 149, y: 331, r: 36, label: 'the noodle price went up' },
  { id: 'awning', x: 304, y: 334, r: 46, label: 'the fruit awning changed stripes' },
  { id: 'oranges', x: 265, y: 392, r: 38, label: 'oranges are missing from the crate' },
  { id: 'banner', x: 352, y: 320, r: 36, label: 'the banner star became a moon' },
  { id: 'tea-sign', x: 457, y: 317, r: 36, label: 'the tea sign gained a letter' },
  { id: 'teapot', x: 504, y: 402, r: 34, label: 'a teapot changed colour' },
  { id: 'hat', x: 208, y: 428, r: 34, label: 'the shopper lost her hat' },
  { id: 'basket', x: 584, y: 448, r: 34, label: 'the bicycle basket is gone' },
];

// ---------------------------------------------------------------------
// Scene 4 — Observatory Roof (13 differences, the finale)
// ---------------------------------------------------------------------

function paintObservatory(ctx, changed) {
  skyGrad(ctx, 0, 0, SCENE_W, 380, [
    [0, '#070d26'], [0.5, '#12204a'], [0.82, '#27406e'], [1, '#3d5a8a'],
  ]);
  starField(ctx, 83, 0, 0, SCENE_W, 320, 210);
  // milky way band
  const mw = rng(97);
  for (let i = 0; i < 240; i++) {
    const t = mw();
    const mx = 40 + t * 520;
    const my = 268 - t * 230 + (mw() - 0.5) * 74;
    ctx.globalAlpha = 0.05 + mw() * 0.3;
    circ(ctx, mx, my, 1 + mw() * 2.6, mw() > 0.4 ? '#dfe9ff' : '#ffe9c9');
  }
  ctx.globalAlpha = 1;
  // ringed planet, upper left
  glow(ctx, 108, 92, 76, 'rgba(190,200,255,0.30)');
  circ(ctx, 108, 92, 27, '#d9a86e');
  ctx.save();
  ctx.beginPath(); ctx.arc(108, 92, 27, 0, TAU); ctx.clip();
  ellipse(ctx, 108, 82, 30, 7, 'rgba(160,104,64,0.55)');
  ellipse(ctx, 108, 100, 30, 6, 'rgba(240,205,160,0.6)');
  ellipse(ctx, 94, 92, 9, 27, 'rgba(90,60,60,0.28)');
  ctx.restore();
  if (!on(changed, 'planet-ring')) {
    ctx.strokeStyle = 'rgba(240,220,190,0.9)';
    ctx.lineWidth = 5;
    ctx.beginPath(); ctx.ellipse(108, 96, 46, 12.5, -0.22, 0.12 * Math.PI, 0.92 * Math.PI); ctx.stroke();
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.ellipse(108, 96, 54, 15, -0.22, 0.14 * Math.PI, 0.9 * Math.PI); ctx.stroke();
  }
  // small red planet + comet
  circ(ctx, 516, 66, 11, '#c96a5a');
  circ(ctx, 512, 62, 3.4, 'rgba(255,210,190,0.7)');
  if (!on(changed, 'comet')) {
    const grad = ctx.createLinearGradient(392, 52, 316, 108);
    grad.addColorStop(0, 'rgba(220,240,255,0.95)');
    grad.addColorStop(1, 'rgba(220,240,255,0)');
    ctx.strokeStyle = grad; ctx.lineWidth = 5; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(392, 52); ctx.lineTo(322, 104); ctx.stroke();
    ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.moveTo(392, 52); ctx.lineTo(330, 118); ctx.stroke();
    glow(ctx, 394, 50, 26, 'rgba(220,240,255,0.8)');
    circ(ctx, 394, 50, 5, '#ffffff');
  }
  // constellation (one star missing in the twin)
  const cons = [[196, 150], [232, 122], [272, 140], [306, 110], [344, 132]];
  ctx.strokeStyle = 'rgba(210,230,255,0.45)'; ctx.lineWidth = 1.4;
  ctx.beginPath();
  cons.forEach(([x, y], i) => (i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y)));
  ctx.stroke();
  cons.forEach(([x, y], i) => {
    if (i === 3 && on(changed, 'constellation')) return;
    star(ctx, x, y, 6, '#ffeec2');
  });
  // distant clock tower
  fillRR(ctx, 44, 252, 44, 150, 4, '#1a2450');
  poly(ctx, [[38, 254], [66, 204], [94, 254]], '#111a3e');
  line(ctx, 66, 204, 66, 186, '#111a3e', 4);
  star(ctx, 66, 180, 6, '#ffe9a8');
  circ(ctx, 66, 282, 17, '#f2ecd8');
  ctx.strokeStyle = '#8a7a52'; ctx.lineWidth = 2.6;
  ctx.beginPath(); ctx.arc(66, 282, 17, 0, TAU); ctx.stroke();
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * TAU;
    line(ctx, 66 + Math.cos(a) * 13.5, 282 + Math.sin(a) * 13.5, 66 + Math.cos(a) * 16, 282 + Math.sin(a) * 16, '#5a4a34', 1.6);
  }
  const hourA = on(changed, 'clock') ? -0.5 : -2.2;   // ~11 vs ~2
  const minA = on(changed, 'clock') ? 2.6 : 0.9;
  line(ctx, 66, 282, 66 + Math.cos(hourA) * 9, 282 + Math.sin(hourA) * 9, '#2c2438', 3.2);
  line(ctx, 66, 282, 66 + Math.cos(minA) * 13.5, 282 + Math.sin(minA) * 13.5, '#2c2438', 2.4);
  circ(ctx, 66, 282, 2.4, '#2c2438');
  windowLit(ctx, 58, 322, 16, 22, '#ffd98a');
  windowLit(ctx, 58, 358, 16, 22, '#3a4a7e');
  // skyline rooftops
  const skyline = [[92, 330, 96, 80], [180, 308, 84, 102], [404, 316, 92, 94], [488, 336, 112, 74]];
  for (const [x, y, w, h] of skyline) {
    fillRR(ctx, x, y, w, h, 3, '#16204a');
    poly(ctx, [[x - 5, y + 2], [x + w / 2, y - 26], [x + w + 5, y + 2]], '#0e1738');
  }
  const winRand = rng(103);
  for (let i = 0; i < 26; i++) {
    const wx = 104 + winRand() * 472;
    const wy = 330 + winRand() * 62;
    if (wx > 252 && wx < 404) continue; // keep the dome clear
    windowLit(ctx, wx, wy, 10, 13, winRand() > 0.3 ? '#ffca7a' : '#2c3a6e');
  }
  // chimneys with smoke
  fillRR(ctx, 128, 292, 17, 40, 3, '#1e2a58');
  fillRR(ctx, 124, 286, 25, 9, 3, '#141e44');
  if (!on(changed, 'smoke')) {
    ctx.fillStyle = 'rgba(214,226,248,0.5)';
    circ(ctx, 140, 272, 9, 'rgba(214,226,248,0.45)');
    circ(ctx, 152, 254, 12, 'rgba(214,226,248,0.38)');
    circ(ctx, 168, 232, 16, 'rgba(214,226,248,0.3)');
    circ(ctx, 188, 208, 20, 'rgba(214,226,248,0.22)');
  }
  fillRR(ctx, 520, 300, 17, 40, 3, '#1e2a58');
  fillRR(ctx, 516, 294, 25, 9, 3, '#141e44');
  circ(ctx, 532, 282, 8, 'rgba(214,226,248,0.4)');
  circ(ctx, 544, 264, 11, 'rgba(214,226,248,0.3)');
  // satellite dish on the right roof
  if (!on(changed, 'dish')) {
    line(ctx, 452, 316, 452, 292, '#8a97bd', 4.4);
    ctx.save();
    ctx.translate(452, 284);
    ctx.rotate(-0.7);
    ctx.beginPath();
    ctx.ellipse(0, 0, 27, 10, 0, 0, TAU);
    ctx.fillStyle = '#cdd8f2';
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(0, -2.5, 21, 7, 0, 0, TAU);
    ctx.fillStyle = '#9fb0d8';
    ctx.fill();
    ctx.restore();
    line(ctx, 452, 284, 466, 266, '#8a97bd', 2.6);
    circ(ctx, 467, 265, 3.4, '#e4572e');
  }
  // weather vane on the left roof (arrow flips)
  line(ctx, 222, 300, 222, 258, '#8a97bd', 3.4);
  const vaneDir = on(changed, 'vane') ? -1 : 1;
  line(ctx, 222 - vaneDir * 24, 264, 222 + vaneDir * 24, 264, '#e8b64c', 3.4);
  poly(ctx, [
    [222 + vaneDir * 24, 256], [222 + vaneDir * 40, 264], [222 + vaneDir * 24, 272],
  ], '#e8b64c');
  fillRR(ctx, 222 - vaneDir * 36, 258, 13, 12, 2, '#e8b64c');
  circ(ctx, 222, 264, 4, '#c9a876');
  ctx.fillStyle = '#cdd8f2';
  ctx.font = '800 12px "Avenir Next", "Segoe UI", system-ui, sans-serif';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText('N', 222, 246);
  // --- the observatory dome, centre ---
  const domeX = 328, domeBase = 404;
  fillRR(ctx, domeX - 86, domeBase - 58, 172, 58, 5, '#2c3a6e');
  for (let i = 0; i < 5; i++) {
    const wx = domeX - 68 + i * 32;
    const dark = i === 3 && on(changed, 'dome-window');
    windowLit(ctx, wx, domeBase - 42, 17, 24, dark ? '#1a2450' : '#ffd98a');
  }
  fillRR(ctx, domeX - 15, domeBase - 34, 30, 34, 12, '#1a2450');
  circ(ctx, domeX + 8, domeBase - 17, 2.4, '#ffd98a');
  // dome shell with panel seams
  ctx.beginPath();
  ctx.arc(domeX, domeBase - 58, 92, Math.PI, 0);
  ctx.closePath();
  const domeGrad = ctx.createLinearGradient(domeX - 92, domeBase - 150, domeX + 92, domeBase - 58);
  domeGrad.addColorStop(0, '#5e74b8');
  domeGrad.addColorStop(0.55, '#42579c');
  domeGrad.addColorStop(1, '#2c3c74');
  ctx.fillStyle = domeGrad;
  ctx.fill();
  ctx.strokeStyle = 'rgba(16,24,54,0.55)';
  ctx.lineWidth = 2;
  for (const f of [-0.66, -0.34, 0.34, 0.66]) {
    ctx.beginPath();
    ctx.ellipse(domeX, domeBase - 58, Math.abs(f) * 92, 92, 0, Math.PI, TAU);
    ctx.stroke();
  }
  ctx.beginPath();
  ctx.ellipse(domeX, domeBase - 58, 92, 34, 0, Math.PI, TAU);
  ctx.stroke();
  fillRR(ctx, domeX - 96, domeBase - 64, 192, 10, 4, '#1e2a58');
  // observation slit + telescope (angle changes)
  const slitOpen = true;
  ctx.save();
  ctx.beginPath();
  ctx.arc(domeX, domeBase - 58, 92, Math.PI, 0);
  ctx.closePath();
  ctx.clip();
  if (slitOpen) {
    poly(ctx, [
      [domeX - 15, domeBase - 58], [domeX - 9, domeBase - 152],
      [domeX + 17, domeBase - 152], [domeX + 15, domeBase - 58],
    ], '#0a122e');
  }
  ctx.restore();
  if (slitOpen) {
    const tilt = on(changed, 'telescope') ? -0.32 : -0.78;
    ctx.save();
    ctx.translate(domeX + 2, domeBase - 74);
    ctx.rotate(tilt);
    fillRR(ctx, -11, -84, 22, 80, 8, '#cdd8f2');
    fillRR(ctx, -13, -92, 26, 16, 5, '#8a97bd');
    circ(ctx, 0, -84, 7.5, '#7ad0f2');
    fillRR(ctx, -11, -44, 22, 9, 3, '#e8b64c');
    fillRR(ctx, -6, -8, 12, 16, 3, '#39415e');
    ctx.restore();
    line(ctx, domeX + 2, domeBase - 70, domeX - 16, domeBase - 44, '#39415e', 5);
    line(ctx, domeX + 2, domeBase - 70, domeX + 20, domeBase - 44, '#39415e', 5);
  }
  if (on(changed, 'beacon')) {
    circ(ctx, domeX + 4, domeBase - 156, 4.5, '#5a6488');
  } else {
    glow(ctx, domeX + 4, domeBase - 156, 16, 'rgba(255,110,90,0.55)');
    circ(ctx, domeX + 4, domeBase - 156, 4.5, '#e4572e');
  }
  // foreground roof terrace
  skyGrad(ctx, 0, 404, SCENE_W, 88, [[0, '#232f5e'], [1, '#141e44']]);
  for (let x = 0; x < SCENE_W; x += 54) line(ctx, x, 406, x - 14, 492, 'rgba(8,12,32,0.55)', 3);
  line(ctx, 0, 406, SCENE_W, 406, 'rgba(160,190,255,0.35)', 2.4);
  // string lights along the terrace rail
  festoon(ctx, 6, 424, 200, 418, 20, 9, ['#ffd98a', '#f2789f', '#7ad0c2']);
  festoon(ctx, 400, 418, 594, 424, 20, 9, ['#7ad0c2', '#ffd98a', '#f2789f']);
  line(ctx, 6, 452, 594, 452, 'rgba(140,165,220,0.5)', 3);
  for (let x = 14; x < 594; x += 34) line(ctx, x, 452, x, 476, 'rgba(140,165,220,0.4)', 2.6);
  // potted plants (one flower changes colour)
  const plant = (x, flowerColor) => {
    poly(ctx, [[x - 15, 486], [x + 15, 486], [x + 11, 458], [x - 11, 458]], '#a85a44');
    fillRR(ctx, x - 16, 452, 32, 9, 3, '#8a4634');
    for (const a of [-0.9, -0.45, 0, 0.45, 0.9]) {
      line(ctx, x, 454, x + Math.sin(a) * 26, 454 - Math.cos(a) * 26, '#2e7e5e', 4.4);
      ellipse(ctx, x + Math.sin(a) * 27, 452 - Math.cos(a) * 27, 8, 4.4, '#3e9e74', a);
    }
    circ(ctx, x - 10, 430, 5, flowerColor);
    circ(ctx, x + 9, 426, 5, flowerColor);
    circ(ctx, x, 420, 5.6, flowerColor);
    circ(ctx, x, 420, 2, '#fff3d0');
  };
  plant(66, '#f2789f');
  plant(534, on(changed, 'flower') ? '#7ad0f2' : '#f2789f');
  // astronomer with a star chart + cat
  person(ctx, 150, 488, 64, '#5e2e7e', '#e8b48c', '#2c2c48');
  fillRR(ctx, 162, 448, 34, 26, 3, '#fdf3dd');
  star(ctx, 172, 457, 4, '#e8b64c');
  star(ctx, 186, 464, 3.2, '#7a4a9e');
  line(ctx, 172, 457, 186, 464, 'rgba(90,70,120,0.6)', 1.4);
  if (!on(changed, 'cat')) cat(ctx, 452, 488, 28, '#0d1230');
  // armillary sphere ornament
  line(ctx, 246, 488, 246, 462, '#8a97bd', 4.4);
  ctx.strokeStyle = '#e8b64c'; ctx.lineWidth = 2.8;
  ctx.beginPath(); ctx.arc(246, 446, 17, 0, TAU); ctx.stroke();
  ctx.beginPath(); ctx.ellipse(246, 446, 17, 6.5, 0.5, 0, TAU); ctx.stroke();
  ctx.beginPath(); ctx.ellipse(246, 446, 6.5, 17, 0.5, 0, TAU); ctx.stroke();
  circ(ctx, 246, 446, 4, '#ffd98a');
  vignette(ctx, SCENE_W, SCENE_H, 0.2);
  grain(ctx, 8, SCENE_W, SCENE_H, 200);
}

const OBSERVATORY_DIFFS = [
  { id: 'planet-ring', x: 108, y: 94, r: 48, label: 'the planet lost its ring' },
  { id: 'comet', x: 358, y: 78, r: 44, label: 'the comet streaked away' },
  { id: 'constellation', x: 306, y: 110, r: 34, label: 'a constellation star went out' },
  { id: 'clock', x: 66, y: 282, r: 36, label: 'the tower clock shows another time' },
  { id: 'smoke', x: 162, y: 238, r: 42, label: 'the chimney smoke cleared' },
  { id: 'vane', x: 222, y: 264, r: 42, label: 'the weather vane swung round' },
  { id: 'dish', x: 452, y: 284, r: 40, label: 'the satellite dish is gone' },
  { id: 'beacon', x: 332, y: 248, r: 32, label: 'the dome beacon went dark' },
  { id: 'telescope', x: 306, y: 290, r: 44, label: 'the telescope tilted' },
  { id: 'dome-window', x: 392, y: 374, r: 34, label: 'an observatory window went dark' },
  { id: 'flower', x: 534, y: 428, r: 38, label: 'the terrace flowers changed colour' },
  { id: 'cat', x: 452, y: 470, r: 36, label: 'the astronomer cat slipped off' },
];

// ---------------------------------------------------------------------
// Campaign table
// ---------------------------------------------------------------------

export const SCENES = [
  {
    id: 'harbor', name: 'Harbor at Dawn', sub: 'First light over Pier 7',
    time: 240, diffs: HARBOR_DIFFS, paint: paintHarbor, accent: '#ffb37a',
  },
  {
    id: 'camp', name: 'Forest Camp', sub: 'Embers, owls and one lost kettle',
    time: 260, diffs: CAMP_DIFFS, paint: paintCamp, accent: '#7ad0a2',
  },
  {
    id: 'market', name: 'Night Market', sub: 'Lanterns, noodles and small print',
    time: 280, diffs: MARKET_DIFFS, paint: paintMarket, accent: '#f2789f',
  },
  {
    id: 'observatory', name: 'Observatory Roof', sub: 'The twin sky, examined closely',
    time: 300, diffs: OBSERVATORY_DIFFS, paint: paintObservatory, accent: '#9fc2ff',
  },
];

// Paint one panel of a scene into any context, scaled to (w, h).
// variant 0 = original (left), variant 1 = twin with every difference.
export function paintScenePanel(ctx, scene, variant, w, h) {
  ctx.save();
  ctx.scale(w / SCENE_W, h / SCENE_H);
  const changed = variant === 1 ? new Set(scene.diffs.map((d) => d.id)) : new Set();
  scene.paint(ctx, changed);
  ctx.restore();
}
