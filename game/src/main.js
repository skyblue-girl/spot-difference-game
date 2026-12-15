// main.js — Twinlight Atelier: game state, input, HUD and screens.
//
// A spot-the-difference campaign across four hand-painted scenes
// (scenes.js). Both panels are pre-rendered once per scene to
// offscreen canvases; each frame composites the panels, found rings,
// particles, hint pulses, the magnifier lens and the HUD. Sound is
// synthesized in audio.js. Staged screenshots are driven by
// ?shot=cover|market|hint|victory and set window.__shotReady.

import { SCENES, SCENE_W, SCENE_H, paintScenePanel } from './scenes.js';
import { SoundBank } from './audio.js';
import { rng, rr, fillRR, circ, ellipse, line, glow, star, vignette } from './art.js';

const W = 1280;
const H = 720;
const PANEL_Y = 106;
const PANEL_X = [26, 654];
const PANEL_W = 600;
const PANEL_H = 492;
const SERIF = 'Georgia, "Times New Roman", serif';
const SANS = '"Avenir Next", "Segoe UI", system-ui, sans-serif';

const params = new URLSearchParams(location.search);
const seed = Number(params.get('seed') || 1) || 1;
const shotMode = params.get('shot') || null;
const rand = rng(seed * 7919 + 13);

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const sound = new SoundBank();

// ---------------------------------------------------------------------
// Persistent progress (unlocks, stars, best scores)
// ---------------------------------------------------------------------

const SAVE_KEY = 'twinlight-atelier-v1';
function loadProgress() {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (raw) return { unlocked: 1, stars: {}, best: {}, ...JSON.parse(raw) };
  } catch { /* private mode: play without saving */ }
  return { unlocked: 1, stars: {}, best: {} };
}
function saveProgress() {
  try { localStorage.setItem(SAVE_KEY, JSON.stringify(progress)); } catch { /* ignore */ }
}
const progress = loadProgress();
if (shotMode) progress.unlocked = SCENES.length;

// ---------------------------------------------------------------------
// Game state
// ---------------------------------------------------------------------

const game = {
  screen: 'title',           // title | playing | paused | sceneComplete | campaignComplete | timeUp
  sceneIndex: 0,
  campaignScore: 0,
  campaignStars: [],
  sceneScore: 0,
  found: new Set(),
  foundAt: new Map(),
  mistakes: 0,
  hintsLeft: 3,
  timeLeft: 0,
  combo: 0,
  lastFindAt: -Infinity,
  hintTarget: null,          // { id, until }
  particles: [],
  floaters: [],              // floating score text
  missMarks: [],             // { x, y, panel, at }
  message: null,             // { text, color, until }
  shakeUntil: 0,
  lensOn: false,
  mouse: { x: -100, y: -100, panel: -1, sx: 0, sy: 0 },
  crosshair: { x: SCENE_W / 2, y: SCENE_H / 2, visible: false },
  continuedOnce: false,
  lastWarnSecond: -1,
  startedAt: 0,
};

let panelCanvases = [null, null];   // pre-rendered scene panels (2x)
let thumbCache = new Map();
let buttons = [];                    // hit-rects from the last frame

const scene = () => SCENES[game.sceneIndex];
const remaining = () => scene().diffs.length - game.found.size;
const now = () => performance.now() / 1000;

function renderPanels() {
  panelCanvases = [0, 1].map((variant) => {
    const c = document.createElement('canvas');
    c.width = SCENE_W * 2;
    c.height = SCENE_H * 2;
    paintScenePanel(c.getContext('2d'), scene(), variant, SCENE_W * 2, SCENE_H * 2);
    return c;
  });
}

function thumbnail(index, variant = 0) {
  const key = `${index}:${variant}`;
  if (!thumbCache.has(key)) {
    const c = document.createElement('canvas');
    c.width = 360; c.height = 295;
    paintScenePanel(c.getContext('2d'), SCENES[index], variant, 360, 295);
    thumbCache.set(key, c);
  }
  return thumbCache.get(key);
}

function startScene(index, { keepCampaign = true } = {}) {
  game.sceneIndex = index;
  if (!keepCampaign) { game.campaignScore = 0; game.campaignStars = []; }
  game.sceneScore = 0;
  game.found = new Set();
  game.foundAt = new Map();
  game.mistakes = 0;
  game.hintsLeft = 3;
  game.timeLeft = scene().time;
  game.combo = 0;
  game.lastFindAt = -Infinity;
  game.hintTarget = null;
  game.particles = [];
  game.floaters = [];
  game.missMarks = [];
  game.message = null;
  game.continuedOnce = false;
  game.lastWarnSecond = -1;
  game.crosshair = { x: SCENE_W / 2, y: SCENE_H / 2, visible: false };
  game.screen = 'playing';
  game.startedAt = now();
  renderPanels();
  sound.startAmbient();
}

function say(text, color = '#ffe9bd', seconds = 2.6) {
  game.message = { text, color, until: now() + seconds };
}

// ---------------------------------------------------------------------
// Core actions: mark, hint, complete
// ---------------------------------------------------------------------

function burst(sx, sy, colors, count = 26) {
  for (let i = 0; i < count; i++) {
    const a = rand() * Math.PI * 2;
    const speed = 40 + rand() * 150;
    game.particles.push({
      x: sx, y: sy,
      vx: Math.cos(a) * speed, vy: Math.sin(a) * speed - 60,
      born: now(), life: 0.7 + rand() * 0.6,
      r: 2 + rand() * 3.4,
      color: colors[i % colors.length],
      star: rand() > 0.72,
    });
  }
}

// Attempt to mark a difference at scene coordinates (sx, sy).
// Returns 'found' | 'already' | 'miss' | 'ignored'.
function markAt(sx, sy, panel = 0) {
  if (game.screen !== 'playing') return 'ignored';
  let nearest = null;
  let nearestDist = Infinity;
  for (const d of scene().diffs) {
    const dist = Math.hypot(d.x - sx, d.y - sy);
    if (dist <= d.r && dist < nearestDist) { nearest = d; nearestDist = dist; }
  }
  if (nearest && game.found.has(nearest.id)) {
    say('Already found — keep hunting.', '#cdd8ff', 1.6);
    sound.tick();
    return 'already';
  }
  if (nearest) {
    const t = now();
    game.combo = t - game.lastFindAt < 8 ? game.combo + 1 : 1;
    game.lastFindAt = t;
    game.found.add(nearest.id);
    game.foundAt.set(nearest.id, t);
    if (game.hintTarget && game.hintTarget.id === nearest.id) game.hintTarget = null;
    const points = 100 + (game.combo - 1) * 25;
    game.sceneScore += points;
    burst(nearest.x, nearest.y, ['#ffd98a', '#7ad0a2', '#fff6e0', scene().accent]);
    game.floaters.push({ x: nearest.x, y: nearest.y - 34, text: `+${points}`, born: t, color: '#aef0c2' });
    sound.find(game.combo);
    if (remaining() === 0) {
      completeScene();
    } else {
      say(`Found — ${nearest.label}.`, '#aef0c2');
    }
    return 'found';
  }
  // Wrong spot.
  game.mistakes += 1;
  game.combo = 0;
  game.sceneScore = Math.max(0, game.sceneScore - 50);
  game.timeLeft = Math.max(0, game.timeLeft - 5);
  game.missMarks.push({ x: sx, y: sy, panel, at: now() });
  game.shakeUntil = now() + 0.32;
  game.floaters.push({ x: sx, y: sy - 26, text: '-50 · -5s', born: now(), color: '#ff9d9d' });
  say('Not there. -50 points, -5 seconds.', '#ff9d9d', 1.8);
  sound.miss();
  return 'miss';
}

function useHint() {
  if (game.screen !== 'playing') return false;
  if (game.hintsLeft <= 0) { say('No hints left in this scene.', '#ff9d9d', 1.8); sound.miss(); return false; }
  const unfound = scene().diffs.filter((d) => !game.found.has(d.id));
  if (!unfound.length) return false;
  const target = unfound[Math.floor(rand() * unfound.length)];
  game.hintsLeft -= 1;
  game.sceneScore = Math.max(0, game.sceneScore - 150);
  game.hintTarget = { id: target.id, until: now() + 4.5 };
  say('Hint: look inside the pulsing rings. (-150)', '#ffe9bd');
  sound.hint();
  return true;
}

function starsForScene() {
  const timeFrac = game.timeLeft / scene().time;
  if (game.mistakes <= 2 && timeFrac > 0.22) return 3;
  if (game.mistakes <= 6) return 2;
  return 1;
}

function completeScene() {
  const bonus = Math.round(game.timeLeft) * 2;
  game.sceneScore += bonus;
  game.timeBonus = bonus;
  game.earnedStars = starsForScene();
  game.campaignScore += game.sceneScore;
  game.campaignStars[game.sceneIndex] = game.earnedStars;
  const id = scene().id;
  progress.stars[id] = Math.max(progress.stars[id] || 0, game.earnedStars);
  progress.best[id] = Math.max(progress.best[id] || 0, game.sceneScore);
  progress.unlocked = Math.max(progress.unlocked, Math.min(SCENES.length, game.sceneIndex + 2));
  saveProgress();
  const last = game.sceneIndex === SCENES.length - 1;
  game.screen = last ? 'campaignComplete' : 'sceneComplete';
  sound.stopAmbient();
  if (last) sound.campaignWin(); else sound.sceneWin();
  for (let i = 0; i < 5; i++) {
    burst(90 + rand() * 420, 90 + rand() * 260, ['#ffd98a', '#f2789f', '#7ad0c2', '#fff6e0'], 22);
  }
}

function timeUp() {
  game.screen = 'timeUp';
  sound.stopAmbient();
  sound.timeOut();
}

// ---------------------------------------------------------------------
// Small drawing helpers (HUD)
// ---------------------------------------------------------------------

function text(str, x, y, { font = `600 16px ${SANS}`, color = '#f4ecd8', align = 'left', baseline = 'middle' } = {}) {
  ctx.font = font;
  ctx.fillStyle = color;
  ctx.textAlign = align;
  ctx.textBaseline = baseline;
  ctx.fillText(str, x, y);
}

function pill(x, y, w, h, fill, stroke = null) {
  fillRR(ctx, x, y, w, h, h / 2, fill);
  if (stroke) {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = 1.6;
    rr(ctx, x, y, w, h, h / 2);
    ctx.stroke();
  }
}

// Draw a button and register its hit-rect for this frame.
function button(x, y, w, h, label, action, { primary = false, disabled = false, fontSize = 16 } = {}) {
  const hovered = !disabled && game.mouse.x >= x && game.mouse.x <= x + w && game.mouse.y >= y && game.mouse.y <= y + h;
  const fill = disabled ? 'rgba(90,84,110,0.35)'
    : primary ? (hovered ? '#f0a13c' : '#e08a2e')
    : (hovered ? 'rgba(255,233,189,0.22)' : 'rgba(255,233,189,0.10)');
  fillRR(ctx, x, y, w, h, 11, fill);
  ctx.strokeStyle = primary ? 'rgba(255,220,170,0.8)' : 'rgba(255,233,189,0.35)';
  ctx.lineWidth = 1.6;
  rr(ctx, x, y, w, h, 11);
  ctx.stroke();
  text(label, x + w / 2, y + h / 2 + 1, {
    font: `700 ${fontSize}px ${SANS}`,
    color: disabled ? 'rgba(220,214,230,0.45)' : primary ? '#2c1a08' : '#ffe9bd',
    align: 'center',
  });
  if (!disabled) buttons.push({ x, y, w, h, action });
}

function drawStars(cx, cy, count, size = 17, gap = 44) {
  for (let i = 0; i < 3; i++) {
    const x = cx + (i - 1) * gap;
    if (i < count) {
      glow(ctx, x, cy, size * 1.9, 'rgba(255,205,110,0.5)');
      star(ctx, x, cy, size, '#ffd166');
      star(ctx, x - size * 0.18, cy - size * 0.2, size * 0.42, '#fff3d0');
    } else {
      star(ctx, x, cy, size, 'rgba(200,196,220,0.28)');
    }
  }
}

function formatTime(seconds) {
  const s = Math.max(0, Math.ceil(seconds));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

// ---------------------------------------------------------------------
// Rendering
// ---------------------------------------------------------------------

function drawBackdrop() {
  const g = ctx.createLinearGradient(0, 0, W, H);
  g.addColorStop(0, '#241840');
  g.addColorStop(0.55, '#191230');
  g.addColorStop(1, '#0f1a2c');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);
  glow(ctx, 180, -40, 420, 'rgba(122,84,190,0.20)');
  glow(ctx, 1160, 760, 420, 'rgba(46,120,140,0.18)');
  vignette(ctx, W, H, 0.28);
}

function drawHeader() {
  const s = scene();
  text('TWINLIGHT ATELIER', 28, 26, { font: `700 13px ${SANS}`, color: 'rgba(255,217,160,0.75)' });
  text(`${game.sceneIndex + 1}. ${s.name}`, 28, 56, { font: `700 30px ${SERIF}`, color: '#fdf3dd' });
  text(s.sub, 28, 82, { font: `500 13.5px ${SANS}`, color: 'rgba(226,218,240,0.72)' });

  // The big remaining counter, dead centre.
  const left = remaining();
  const label = left === 1 ? '1 difference remains' : `${left} differences remain`;
  pill(430, 16, 420, 56, 'rgba(16,11,32,0.72)', 'rgba(255,209,102,0.55)');
  circ(ctx, 472, 44, 15, 'rgba(255,209,102,0.16)');
  ctx.strokeStyle = '#ffd166'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(472, 44, 9, 0, Math.PI * 2); ctx.stroke();
  line(ctx, 479, 51, 487, 59, '#ffd166', 3.4);
  text(label, 652, 45, { font: `800 29px ${SANS}`, color: '#ffe9bd', align: 'center' });

  // Score + combo, right.
  text('SCORE', 1252, 26, { font: `700 12px ${SANS}`, color: 'rgba(255,217,160,0.75)', align: 'right' });
  text(String(game.campaignScore + game.sceneScore), 1252, 54, {
    font: `800 30px ${SANS}`, color: '#fdf3dd', align: 'right',
  });
  if (game.combo >= 2) {
    const pulse = 1 + Math.sin(now() * 9) * 0.05;
    ctx.save();
    ctx.translate(1252, 82);
    ctx.scale(pulse, pulse);
    text(`COMBO x${game.combo}`, 0, 0, { font: `800 15px ${SANS}`, color: '#7ad0a2', align: 'right' });
    ctx.restore();
  } else {
    text(`Scene ${game.sceneScore} pts`, 1252, 82, {
      font: `500 13.5px ${SANS}`, color: 'rgba(226,218,240,0.72)', align: 'right',
    });
  }

  // Timer bar across the top of the panels.
  const frac = Math.max(0, Math.min(1, game.timeLeft / s.time));
  const urgent = game.timeLeft <= 30;
  fillRR(ctx, 26, 94, W - 52, 7, 3.5, 'rgba(255,255,255,0.13)');
  const barGrad = ctx.createLinearGradient(26, 0, W - 26, 0);
  if (urgent) { barGrad.addColorStop(0, '#e4572e'); barGrad.addColorStop(1, '#f2789f'); }
  else { barGrad.addColorStop(0, '#3e9e8e'); barGrad.addColorStop(1, '#ffd166'); }
  if (frac > 0) fillRR(ctx, 26, 94, (W - 52) * frac, 7, 3.5, barGrad);
  text(formatTime(game.timeLeft), W / 2, 84, {
    font: `800 15px ${SANS}`, color: urgent ? '#ff9d9d' : 'rgba(244,236,216,0.9)', align: 'center',
  });
}

function drawFoundRing(sx, sy, radius, panelX, popScale, t) {
  const x = panelX + sx;
  const y = PANEL_Y + sy;
  const r = radius * popScale;
  glow(ctx, x, y, r * 1.55, 'rgba(122,224,162,0.30)');
  ctx.strokeStyle = 'rgba(10,24,18,0.65)';
  ctx.lineWidth = 7;
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.stroke();
  ctx.strokeStyle = '#7ae0a2';
  ctx.lineWidth = 4.2;
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.stroke();
  ctx.strokeStyle = 'rgba(255,255,255,0.9)';
  ctx.lineWidth = 1.8;
  ctx.beginPath(); ctx.arc(x, y, r - 4.4, 0, Math.PI * 2); ctx.stroke();
  // check tick in a small badge at the ring's shoulder
  const bx = x + r * 0.74;
  const by = y - r * 0.74;
  circ(ctx, bx, by, 10.5, '#2e9e63');
  ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2.8; ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(bx - 4.6, by + 0.4);
  ctx.lineTo(bx - 1.4, by + 3.8);
  ctx.lineTo(bx + 5, by - 3.6);
  ctx.stroke();
  // gentle breathing sparkle on the ring
  const a = t * 1.6 + sx * 0.01;
  star(ctx, x + Math.cos(a) * r, y + Math.sin(a) * r, 5, 'rgba(255,243,208,0.95)');
}

function drawPanels() {
  const t = now();
  const shaking = t < game.shakeUntil;
  const shakeX = shaking ? Math.sin((game.shakeUntil - t) * 70) * 5 * (game.shakeUntil - t) / 0.32 : 0;
  for (let panel = 0; panel < 2; panel++) {
    const px = PANEL_X[panel] + shakeX;
    // frame + drop shadow
    ctx.save();
    ctx.shadowColor = 'rgba(0,0,0,0.55)';
    ctx.shadowBlur = 26;
    ctx.shadowOffsetY = 10;
    fillRR(ctx, px - 5, PANEL_Y - 5, PANEL_W + 10, PANEL_H + 10, 16, '#2c2148');
    ctx.restore();
    ctx.strokeStyle = 'rgba(255,217,160,0.4)';
    ctx.lineWidth = 1.6;
    rr(ctx, px - 5, PANEL_Y - 5, PANEL_W + 10, PANEL_H + 10, 16);
    ctx.stroke();
    ctx.save();
    rr(ctx, px, PANEL_Y, PANEL_W, PANEL_H, 12);
    ctx.clip();
    if (panelCanvases[panel]) ctx.drawImage(panelCanvases[panel], px, PANEL_Y, PANEL_W, PANEL_H);
    ctx.restore();
    // panel caption chip
    const caption = panel === 0 ? 'ORIGINAL' : 'THE TWIN';
    pill(px + 14, PANEL_Y + 12, 104, 26, 'rgba(14,10,28,0.66)', 'rgba(255,233,189,0.3)');
    text(caption, px + 66, PANEL_Y + 26, { font: `700 12.5px ${SANS}`, color: '#ffe9bd', align: 'center' });
  }

  // hint pulse rings (both panels)
  if (game.hintTarget && t < game.hintTarget.until) {
    const d = scene().diffs.find((x) => x.id === game.hintTarget.id);
    if (d) {
      const phase = (t * 1.4) % 1;
      for (const px of PANEL_X) {
        const x = px + shakeX + d.x;
        const y = PANEL_Y + d.y;
        glow(ctx, x, y, 120, 'rgba(255,209,102,0.22)');
        for (let i = 0; i < 2; i++) {
          const rr2 = 58 + ((phase + i * 0.5) % 1) * 52;
          ctx.globalAlpha = 0.95 - ((phase + i * 0.5) % 1) * 0.55;
          ctx.strokeStyle = '#ffd166';
          ctx.lineWidth = 3.6;
          ctx.setLineDash([10, 8]);
          ctx.beginPath(); ctx.arc(x, y, rr2, 0, Math.PI * 2); ctx.stroke();
          ctx.setLineDash([]);
        }
        ctx.globalAlpha = 1;
        star(ctx, x, y - 96, 9, '#ffd166');
      }
    }
  }

  // found rings on both panels
  for (const d of scene().diffs) {
    if (!game.found.has(d.id)) continue;
    const age = t - (game.foundAt.get(d.id) || t);
    const pop = age < 0.45 ? 0.55 + (age / 0.45) * 0.55 - Math.sin((age / 0.45) * Math.PI) * 0.08 : 1.02;
    const radius = Math.max(30, Math.min(48, d.r + 7, d.x - 4, d.y - 4, SCENE_W - d.x - 4, SCENE_H - d.y - 4));
    for (const px of PANEL_X) drawFoundRing(d.x, d.y, radius, px + shakeX, pop, t);
  }

  // miss X marks
  game.missMarks = game.missMarks.filter((m) => t - m.at < 0.85);
  for (const m of game.missMarks) {
    const alpha = 1 - (t - m.at) / 0.85;
    const x = PANEL_X[m.panel] + shakeX + m.x;
    const y = PANEL_Y + m.y;
    ctx.globalAlpha = alpha;
    circ(ctx, x, y, 17, 'rgba(120,20,30,0.55)');
    ctx.strokeStyle = '#ff6b6b'; ctx.lineWidth = 4.6; ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x - 9, y - 9); ctx.lineTo(x + 9, y + 9);
    ctx.moveTo(x + 9, y - 9); ctx.lineTo(x - 9, y + 9);
    ctx.stroke();
    ctx.globalAlpha = 1;
  }

  // particles (mirrored on both panels)
  game.particles = game.particles.filter((p) => t - p.born < p.life);
  for (const p of game.particles) {
    const age = t - p.born;
    const px = p.x + p.vx * age;
    const py = p.y + p.vy * age + 190 * age * age;
    ctx.globalAlpha = Math.max(0, 1 - age / p.life);
    for (const panelX of PANEL_X) {
      if (p.star) star(ctx, panelX + shakeX + px, PANEL_Y + py, p.r * 1.7, p.color);
      else circ(ctx, panelX + shakeX + px, PANEL_Y + py, p.r, p.color);
    }
  }
  ctx.globalAlpha = 1;

  // floating score text
  game.floaters = game.floaters.filter((f) => t - f.born < 1.25);
  for (const f of game.floaters) {
    const age = t - f.born;
    ctx.globalAlpha = Math.max(0, 1 - age / 1.25);
    for (const panelX of PANEL_X) {
      text(f.text, panelX + shakeX + f.x, PANEL_Y + f.y - age * 44, {
        font: `800 21px ${SANS}`, color: f.color, align: 'center',
      });
    }
  }
  ctx.globalAlpha = 1;

  // keyboard crosshair, mirrored
  if (game.crosshair.visible && game.screen === 'playing') {
    for (const px of PANEL_X) {
      const x = px + shakeX + game.crosshair.x;
      const y = PANEL_Y + game.crosshair.y;
      ctx.strokeStyle = 'rgba(10,10,24,0.7)'; ctx.lineWidth = 5;
      ctx.beginPath(); ctx.arc(x, y, 17, 0, Math.PI * 2); ctx.stroke();
      ctx.strokeStyle = '#ffd166'; ctx.lineWidth = 2.6;
      ctx.beginPath(); ctx.arc(x, y, 17, 0, Math.PI * 2); ctx.stroke();
      line(ctx, x - 26, y, x - 9, y, '#ffd166', 2.6);
      line(ctx, x + 9, y, x + 26, y, '#ffd166', 2.6);
      line(ctx, x, y - 26, x, y - 9, '#ffd166', 2.6);
      line(ctx, x, y + 9, x, y + 26, '#ffd166', 2.6);
      circ(ctx, x, y, 2.4, '#ffd166');
    }
  }

  drawLens(shakeX);
}

// Magnifier: a brass lens over the hovered panel, mirrored on its twin.
function drawLens(shakeX = 0) {
  if (!game.lensOn || game.screen !== 'playing') return;
  let sx; let sy; let activePanel = 0;
  if (game.mouse.panel >= 0) {
    sx = game.mouse.sx; sy = game.mouse.sy; activePanel = game.mouse.panel;
  } else if (game.crosshair.visible) {
    sx = game.crosshair.x; sy = game.crosshair.y;
  } else return;
  const R = 98;
  const zoom = 1.9;
  for (let panel = 0; panel < 2; panel++) {
    const cx = PANEL_X[panel] + shakeX + sx;
    const cy = PANEL_Y + sy;
    ctx.save();
    ctx.shadowColor = 'rgba(0,0,0,0.6)';
    ctx.shadowBlur = 22;
    circ(ctx, cx, cy, R, '#1a1430');
    ctx.restore();
    ctx.save();
    ctx.beginPath(); ctx.arc(cx, cy, R - 5, 0, Math.PI * 2); ctx.clip();
    const src = panelCanvases[panel];
    if (src) {
      // source rect in the 2x panel canvas
      const srcHalf = (R / zoom) * 2;
      ctx.drawImage(
        src,
        sx * 2 - srcHalf, sy * 2 - srcHalf, srcHalf * 2, srcHalf * 2,
        cx - R, cy - R, R * 2, R * 2,
      );
    }
    // found rings inside the lens, at zoomed positions
    for (const d of scene().diffs) {
      if (!game.found.has(d.id)) continue;
      const lx = cx + (d.x - sx) * zoom;
      const ly = cy + (d.y - sy) * zoom;
      if (Math.hypot(lx - cx, ly - cy) < R + 40) {
        ctx.strokeStyle = '#7ae0a2'; ctx.lineWidth = 4;
        ctx.beginPath(); ctx.arc(lx, ly, Math.min(48, d.r + 7) * zoom, 0, Math.PI * 2); ctx.stroke();
      }
    }
    // glass sheen
    const sheen = ctx.createLinearGradient(cx - R, cy - R, cx + R * 0.4, cy + R * 0.4);
    sheen.addColorStop(0, 'rgba(255,255,255,0.20)');
    sheen.addColorStop(0.45, 'rgba(255,255,255,0.02)');
    sheen.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = sheen;
    ctx.fillRect(cx - R, cy - R, R * 2, R * 2);
    ctx.restore();
    // brass rim + handle on the active panel only
    ctx.strokeStyle = panel === activePanel ? '#e8b64c' : 'rgba(232,182,76,0.75)';
    ctx.lineWidth = 6;
    ctx.beginPath(); ctx.arc(cx, cy, R - 2, 0, Math.PI * 2); ctx.stroke();
    ctx.strokeStyle = 'rgba(90,60,20,0.8)';
    ctx.lineWidth = 1.8;
    ctx.beginPath(); ctx.arc(cx, cy, R + 2.5, 0, Math.PI * 2); ctx.stroke();
    if (panel === activePanel) {
      line(ctx, cx + R * 0.68, cy + R * 0.68, cx + R * 1.06, cy + R * 1.06, '#8a5a2e', 13);
      line(ctx, cx + R * 0.68, cy + R * 0.68, cx + R * 1.06, cy + R * 1.06, '#c98d4c', 7);
    }
    circ(ctx, cx, cy, 2.6, 'rgba(255,209,102,0.95)');
  }
}

function drawFooter() {
  const s = scene();
  // progress pips
  const total = s.diffs.length;
  const foundCount = game.found.size;
  text(`Found ${foundCount} of ${total}`, 28, 626, { font: `700 16px ${SANS}`, color: '#fdf3dd' });
  for (let i = 0; i < total; i++) {
    const x = 34 + i * 26;
    if (i < foundCount) {
      glow(ctx, x, 652, 15, 'rgba(122,224,162,0.45)');
      circ(ctx, x, 652, 8.5, '#2e9e63');
      ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2.2; ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(x - 3.6, 652.4); ctx.lineTo(x - 1, 655.2); ctx.lineTo(x + 4, 648.8);
      ctx.stroke();
    } else {
      ctx.strokeStyle = 'rgba(226,218,240,0.45)'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(x, 652, 8.5, 0, Math.PI * 2); ctx.stroke();
      circ(ctx, x, 652, 2.2, 'rgba(226,218,240,0.5)');
    }
  }
  text(`Mistakes ${game.mistakes} · wrong click -50 / -5s`, 28, 686, {
    font: `500 13px ${SANS}`, color: 'rgba(226,218,240,0.66)',
  });

  // centre message toast
  if (game.message && now() < game.message.until) {
    ctx.font = `700 19px ${SANS}`;
    const w = Math.min(620, ctx.measureText(game.message.text).width + 52);
    pill(W / 2 - w / 2, 622, w, 44, 'rgba(14,10,28,0.78)', 'rgba(255,233,189,0.35)');
    text(game.message.text, W / 2, 645, {
      font: `700 19px ${SANS}`, color: game.message.color, align: 'center',
    });
  } else {
    text('Click either picture to mark a difference', W / 2, 638, {
      font: `600 16.5px ${SANS}`, color: 'rgba(244,236,216,0.82)', align: 'center',
    });
    text('Arrows/WASD + Enter · H hint · Z lens · P pause · R restart · M mute', W / 2, 664, {
      font: `500 13px ${SANS}`, color: 'rgba(226,218,240,0.6)', align: 'center',
    });
  }

  // action buttons, right
  const by = 620;
  button(836, by, 128, 46, `Hint (${game.hintsLeft})`, () => useHint(), { disabled: game.hintsLeft <= 0 });
  button(974, by, 104, 46, game.lensOn ? 'Lens on' : 'Lens (Z)', () => { game.lensOn = !game.lensOn; sound.tick(); }, { primary: game.lensOn });
  button(1088, by, 76, 46, 'Pause', () => pauseGame());
  button(1174, by, 80, 46, sound.muted ? 'Unmute' : 'Mute', () => toggleMute());
  button(836, by + 56, 128, 40, 'Restart (R)', () => startScene(game.sceneIndex));
  button(974, by + 56, 104, 40, 'Menu', () => goTitle());
  text('Find streaks earn combo bonus · hints cost 150', W / 2, by + 80, {
    font: `500 12.5px ${SANS}`, color: 'rgba(226,218,240,0.55)', align: 'center',
  });
}

// ---------------------------------------------------------------------
// Title, pause, scene-complete, time-up and campaign screens
// ---------------------------------------------------------------------

function drawTitle() {
  // Dimmed observatory backdrop with a slow drifting glow.
  ctx.drawImage(thumbnail(3, 0), 0, -90, W, W * (295 / 360));
  const shade = ctx.createLinearGradient(0, 0, 0, H);
  shade.addColorStop(0, 'rgba(14,10,32,0.55)');
  shade.addColorStop(0.55, 'rgba(14,10,32,0.78)');
  shade.addColorStop(1, 'rgba(10,8,26,0.94)');
  ctx.fillStyle = shade;
  ctx.fillRect(0, 0, W, H);
  glow(ctx, W / 2, 128, 380, 'rgba(255,205,130,0.16)');

  text('T W I N L I G H T   A T E L I E R', W / 2, 74, {
    font: `700 17px ${SANS}`, color: '#ffd9a0', align: 'center',
  });
  text('Spot the Difference', W / 2, 128, {
    font: `700 64px ${SERIF}`, color: '#fdf3dd', align: 'center',
  });
  text('Four hand-painted scenes, each with a near-identical twin. Find every difference before the light runs out.', W / 2, 168, {
    font: `500 17.5px ${SANS}`, color: 'rgba(240,234,250,0.88)', align: 'center',
  });

  // Scene cards
  const cardW = 284;
  const cardH = 252;
  const gap = 22;
  const startX = (W - (cardW * 4 + gap * 3)) / 2;
  const cardY = 206;
  SCENES.forEach((s, i) => {
    const x = startX + i * (cardW + gap);
    const unlocked = i < progress.unlocked;
    const hovered = unlocked && game.mouse.x >= x && game.mouse.x <= x + cardW
      && game.mouse.y >= cardY && game.mouse.y <= cardY + cardH;
    ctx.save();
    ctx.shadowColor = 'rgba(0,0,0,0.55)';
    ctx.shadowBlur = hovered ? 34 : 20;
    ctx.shadowOffsetY = 8;
    fillRR(ctx, x, cardY, cardW, cardH, 16, '#221845');
    ctx.restore();
    ctx.save();
    rr(ctx, x + 8, cardY + 8, cardW - 16, 168, 11);
    ctx.clip();
    ctx.drawImage(thumbnail(i, 0), x + 8, cardY + 8, cardW - 16, 168);
    if (!unlocked) {
      ctx.fillStyle = 'rgba(12,9,28,0.72)';
      ctx.fillRect(x + 8, cardY + 8, cardW - 16, 168);
    }
    ctx.restore();
    ctx.strokeStyle = hovered ? s.accent : 'rgba(255,233,189,0.28)';
    ctx.lineWidth = hovered ? 2.6 : 1.5;
    rr(ctx, x, cardY, cardW, cardH, 16);
    ctx.stroke();
    if (!unlocked) {
      // padlock
      const lx = x + cardW / 2;
      const ly = cardY + 92;
      ctx.strokeStyle = '#ffe9bd'; ctx.lineWidth = 5;
      ctx.beginPath(); ctx.arc(lx, ly - 12, 15, Math.PI, 0); ctx.stroke();
      fillRR(ctx, lx - 21, ly - 12, 42, 34, 6, '#e8b64c');
      circ(ctx, lx, ly + 2, 5, '#5a3c14');
      fillRR(ctx, lx - 2.4, ly + 2, 4.8, 10, 2, '#5a3c14');
      text('Finish the previous scene', lx, ly + 46, {
        font: `600 13.5px ${SANS}`, color: 'rgba(244,236,216,0.85)', align: 'center',
      });
    }
    text(`${i + 1}. ${s.name}`, x + 18, cardY + 200, { font: `700 20px ${SERIF}`, color: '#fdf3dd' });
    text(`${s.diffs.length} differences · ${formatTime(s.time)}`, x + 18, cardY + 228, {
      font: `500 14px ${SANS}`, color: 'rgba(226,218,240,0.75)',
    });
    const earned = progress.stars[s.id] || 0;
    if (earned > 0) drawStars(x + cardW - 58, cardY + 214, earned, 12, 30);
    if (unlocked) buttons.push({ x, y: cardY, w: cardW, h: cardH, action: () => startScene(i, { keepCampaign: false }) });
  });

  button(W / 2 - 150, 486, 300, 58, 'Begin the hunt', () => startScene(0, { keepCampaign: false }), { primary: true, fontSize: 20 });
  text('How to play: click either picture where they differ. Rings mark your finds on both panels.', W / 2, 578, {
    font: `600 16px ${SANS}`, color: 'rgba(244,236,216,0.9)', align: 'center',
  });
  text('Wrong clicks cost 50 points and 5 seconds. Three hints per scene pulse around a hidden difference.', W / 2, 604, {
    font: `500 15px ${SANS}`, color: 'rgba(226,218,240,0.75)', align: 'center',
  });
  text('Keyboard: arrows / WASD move the reticle, Enter marks · H hint · Z magnifier lens · P pause · R restart · M mute', W / 2, 640, {
    font: `500 14.5px ${SANS}`, color: 'rgba(226,218,240,0.66)', align: 'center',
  });
  const totalStars = SCENES.reduce((sum, s) => sum + (progress.stars[s.id] || 0), 0);
  if (totalStars > 0) {
    text(`Your gallery: ${totalStars} of 12 stars earned`, W / 2, 676, {
      font: `700 15px ${SANS}`, color: '#ffd166', align: 'center',
    });
  }
}

function overlayCard(w, h) {
  ctx.fillStyle = 'rgba(10,7,24,0.68)';
  ctx.fillRect(0, 0, W, H);
  const x = (W - w) / 2;
  const y = (H - h) / 2;
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.65)';
  ctx.shadowBlur = 44;
  ctx.shadowOffsetY = 14;
  fillRR(ctx, x, y, w, h, 22, '#251a4a');
  ctx.restore();
  ctx.strokeStyle = 'rgba(255,217,160,0.45)';
  ctx.lineWidth = 1.8;
  rr(ctx, x, y, w, h, 22);
  ctx.stroke();
  glow(ctx, W / 2, y + 30, w * 0.42, 'rgba(255,205,130,0.14)');
  return { x, y };
}

function drawPause() {
  const { y } = overlayCard(460, 380);
  text('Paused', W / 2, y + 66, { font: `700 44px ${SERIF}`, color: '#fdf3dd', align: 'center' });
  text(`${scene().name} · ${remaining()} differences remain · ${formatTime(game.timeLeft)} left`, W / 2, y + 110, {
    font: `500 16px ${SANS}`, color: 'rgba(226,218,240,0.85)', align: 'center',
  });
  button(W / 2 - 130, y + 142, 260, 52, 'Resume (P)', () => resumeGame(), { primary: true, fontSize: 18 });
  button(W / 2 - 130, y + 208, 260, 48, 'Restart scene (R)', () => startScene(game.sceneIndex));
  button(W / 2 - 130, y + 268, 260, 48, 'Back to menu', () => goTitle());
}

function drawSceneComplete() {
  const { y } = overlayCard(560, 430);
  text('Scene complete!', W / 2, y + 62, { font: `700 44px ${SERIF}`, color: '#fdf3dd', align: 'center' });
  text(scene().name, W / 2, y + 102, { font: `600 17px ${SANS}`, color: scene().accent, align: 'center' });
  drawStars(W / 2, y + 152, game.earnedStars || 1, 26, 66);
  const lines = [
    `Scene score  ${game.sceneScore} pts  (time bonus +${game.timeBonus || 0})`,
    `Mistakes ${game.mistakes} · hints left ${game.hintsLeft} · time to spare ${formatTime(game.timeLeft)}`,
    `Campaign total  ${game.campaignScore} pts`,
  ];
  lines.forEach((l, i) => {
    text(l, W / 2, y + 202 + i * 30, { font: `600 16.5px ${SANS}`, color: 'rgba(244,236,216,0.92)', align: 'center' });
  });
  button(W / 2 - 262, y + 306, 252, 54, `Next: ${SCENES[game.sceneIndex + 1].name}`, () => startScene(game.sceneIndex + 1), { primary: true, fontSize: 17 });
  button(W / 2 + 10, y + 306, 118, 54, 'Replay', () => startScene(game.sceneIndex));
  button(W / 2 + 140, y + 306, 122, 54, 'Menu', () => goTitle());
}

function drawTimeUp() {
  const { y } = overlayCard(540, 400);
  text('The light ran out', W / 2, y + 64, { font: `700 42px ${SERIF}`, color: '#fdf3dd', align: 'center' });
  text(`${remaining()} ${remaining() === 1 ? 'difference was' : 'differences were'} still hiding in ${scene().name}.`, W / 2, y + 108, {
    font: `500 16.5px ${SANS}`, color: 'rgba(226,218,240,0.9)', align: 'center',
  });
  text(`Found ${game.found.size} of ${scene().diffs.length} · scene score ${game.sceneScore} pts`, W / 2, y + 140, {
    font: `600 16px ${SANS}`, color: 'rgba(244,236,216,0.9)', align: 'center',
  });
  if (!game.continuedOnce) {
    button(W / 2 - 240, y + 178, 480, 54, 'Keep looking: +60s for -300 pts', () => {
      game.continuedOnce = true;
      game.sceneScore = Math.max(0, game.sceneScore - 300);
      game.timeLeft = 60;
      game.screen = 'playing';
      sound.startAmbient();
      say('One more minute. Make it count.', '#ffe9bd');
    }, { primary: true, fontSize: 17 });
  }
  button(W / 2 - 240, y + 246, 232, 50, 'Try the scene again', () => startScene(game.sceneIndex));
  button(W / 2 + 8, y + 246, 232, 50, 'Back to menu', () => goTitle());
}

function drawCampaignComplete() {
  ctx.drawImage(thumbnail(3, 0), 0, -90, W, W * (295 / 360));
  const shade = ctx.createLinearGradient(0, 0, 0, H);
  shade.addColorStop(0, 'rgba(14,10,32,0.6)');
  shade.addColorStop(1, 'rgba(10,8,26,0.95)');
  ctx.fillStyle = shade;
  ctx.fillRect(0, 0, W, H);
  glow(ctx, W / 2, 110, 420, 'rgba(255,205,130,0.18)');
  text('THE GALLERY IS COMPLETE', W / 2, 62, { font: `700 16px ${SANS}`, color: '#ffd9a0', align: 'center' });
  text('Every twin, untangled!', W / 2, 112, { font: `700 54px ${SERIF}`, color: '#fdf3dd', align: 'center' });
  const totalStars = game.campaignStars.reduce((a, b) => a + (b || 0), 0);
  text(`Campaign score ${game.campaignScore} pts · ${totalStars} of 12 stars`, W / 2, 156, {
    font: `700 21px ${SANS}`, color: '#ffe9bd', align: 'center',
  });
  // four scene thumbnails with their stars
  const cardW = 284;
  const gap = 22;
  const startX = (W - (cardW * 4 + gap * 3)) / 2;
  const cardY = 192;
  SCENES.forEach((s, i) => {
    const x = startX + i * (cardW + gap);
    ctx.save();
    ctx.shadowColor = 'rgba(0,0,0,0.55)';
    ctx.shadowBlur = 22;
    ctx.shadowOffsetY = 8;
    fillRR(ctx, x, cardY, cardW, 268, 16, '#221845');
    ctx.restore();
    ctx.save();
    rr(ctx, x + 8, cardY + 8, cardW - 16, 176, 11);
    ctx.clip();
    ctx.drawImage(thumbnail(i, 0), x + 8, cardY + 8, cardW - 16, 176);
    ctx.restore();
    ctx.strokeStyle = 'rgba(255,233,189,0.3)';
    ctx.lineWidth = 1.5;
    rr(ctx, x, cardY, cardW, 268, 16);
    ctx.stroke();
    text(s.name, x + cardW / 2, cardY + 208, { font: `700 19px ${SERIF}`, color: '#fdf3dd', align: 'center' });
    drawStars(x + cardW / 2, cardY + 240, game.campaignStars[i] || progress.stars[s.id] || 0, 13, 36);
  });
  button(W / 2 - 262, 500, 252, 56, 'Play the campaign again', () => startScene(0, { keepCampaign: false }), { primary: true, fontSize: 17 });
  button(W / 2 + 10, 500, 252, 56, 'Back to menu', () => goTitle(), { fontSize: 17 });
  text('Tip: replay any scene from the menu to chase a three-star gallery.', W / 2, 596, {
    font: `500 15px ${SANS}`, color: 'rgba(226,218,240,0.75)', align: 'center',
  });
}

function pauseGame() {
  if (game.screen !== 'playing') return;
  game.screen = 'paused';
  sound.tick();
}
function resumeGame() {
  if (game.screen !== 'paused') return;
  game.screen = 'playing';
  sound.tick();
}
function goTitle() {
  game.screen = 'title';
  sound.stopAmbient();
  sound.tick();
}
function toggleMute() {
  sound.unlock();
  sound.setMuted(!sound.muted);
  if (!sound.muted) sound.tick();
}

// ---------------------------------------------------------------------
// Input
// ---------------------------------------------------------------------

function canvasPoint(event) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: ((event.clientX - rect.left) / rect.width) * W,
    y: ((event.clientY - rect.top) / rect.height) * H,
  };
}

function updateMouse(point) {
  game.mouse.x = point.x;
  game.mouse.y = point.y;
  game.mouse.panel = -1;
  for (let panel = 0; panel < 2; panel++) {
    const sx = point.x - PANEL_X[panel];
    const sy = point.y - PANEL_Y;
    if (sx >= 0 && sx <= PANEL_W && sy >= 0 && sy <= PANEL_H) {
      game.mouse.panel = panel;
      game.mouse.sx = sx;
      game.mouse.sy = sy;
    }
  }
}

canvas.addEventListener('pointermove', (event) => updateMouse(canvasPoint(event)));
canvas.addEventListener('pointerdown', (event) => {
  sound.unlock();
  const point = canvasPoint(event);
  updateMouse(point);
  // Buttons first (registered by the last rendered frame).
  for (let i = buttons.length - 1; i >= 0; i--) {
    const b = buttons[i];
    if (point.x >= b.x && point.x <= b.x + b.w && point.y >= b.y && point.y <= b.y + b.h) {
      sound.tick();
      b.action();
      return;
    }
  }
  if (game.screen === 'playing' && game.mouse.panel >= 0) {
    game.crosshair.visible = false;
    markAt(game.mouse.sx, game.mouse.sy, game.mouse.panel);
  }
});

window.addEventListener('keydown', (event) => {
  const key = event.key.toLowerCase();
  if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(key)) event.preventDefault();
  sound.unlock();
  if (key === 'm') { toggleMute(); return; }
  if (game.screen === 'title') {
    if (key === 'enter' || key === ' ') startScene(0, { keepCampaign: false });
    const n = Number(key);
    if (n >= 1 && n <= SCENES.length && n <= progress.unlocked) startScene(n - 1, { keepCampaign: false });
    return;
  }
  if (key === 'p' || key === 'escape') {
    if (game.screen === 'playing') pauseGame();
    else if (game.screen === 'paused') resumeGame();
    return;
  }
  if (key === 'r' && ['playing', 'paused', 'timeUp'].includes(game.screen)) {
    startScene(game.sceneIndex);
    return;
  }
  if (game.screen !== 'playing') {
    if ((key === 'enter' || key === ' ') && game.screen === 'sceneComplete') startScene(game.sceneIndex + 1);
    return;
  }
  const step = event.shiftKey ? 42 : 17;
  const move = (dx, dy) => {
    game.crosshair.visible = true;
    game.crosshair.x = Math.max(8, Math.min(SCENE_W - 8, game.crosshair.x + dx));
    game.crosshair.y = Math.max(8, Math.min(SCENE_H - 8, game.crosshair.y + dy));
  };
  if (key === 'arrowleft' || key === 'a') move(-step, 0);
  else if (key === 'arrowright' || key === 'd') move(step, 0);
  else if (key === 'arrowup' || key === 'w') move(0, -step);
  else if (key === 'arrowdown' || key === 's') move(0, step);
  else if (key === 'enter' || key === ' ') markAt(game.crosshair.x, game.crosshair.y, 0);
  else if (key === 'h') useHint();
  else if (key === 'z') { game.lensOn = !game.lensOn; sound.tick(); }
});

// ---------------------------------------------------------------------
// Main loop
// ---------------------------------------------------------------------

let lastFrame = performance.now();
function frame(tms) {
  const dt = Math.min(0.05, (tms - lastFrame) / 1000);
  lastFrame = tms;
  if (game.screen === 'playing' && !shotMode) {
    game.timeLeft -= dt;
    if (game.timeLeft <= 10.5 && game.timeLeft > 0) {
      const sec = Math.ceil(game.timeLeft);
      if (sec !== game.lastWarnSecond) { game.lastWarnSecond = sec; sound.warn(); }
    }
    if (game.timeLeft <= 0) { game.timeLeft = 0; timeUp(); }
  }
  buttons = [];
  drawBackdrop();
  if (game.screen === 'title') {
    drawTitle();
  } else if (game.screen === 'campaignComplete') {
    drawCampaignComplete();
    // keep celebration particles alive over the gallery
    const t = now();
    game.particles = game.particles.filter((p) => t - p.born < p.life);
    for (const p of game.particles) {
      const age = t - p.born;
      ctx.globalAlpha = Math.max(0, 1 - age / p.life);
      const px = PANEL_X[0] + p.x + p.vx * age + 300;
      const py = 120 + p.y + p.vy * age + 190 * age * age;
      if (p.star) star(ctx, px, py, p.r * 1.7, p.color);
      else circ(ctx, px, py, p.r, p.color);
    }
    ctx.globalAlpha = 1;
  } else {
    drawHeader();
    drawPanels();
    drawFooter();
    if (game.screen === 'paused') drawPause();
    else if (game.screen === 'sceneComplete') drawSceneComplete();
    else if (game.screen === 'timeUp') drawTimeUp();
  }
  requestAnimationFrame(frame);
}

function fitCanvas() {
  const scale = Math.min(window.innerWidth / W, window.innerHeight / H);
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  canvas.style.width = `${Math.floor(W * scale)}px`;
  canvas.style.height = `${Math.floor(H * scale)}px`;
  canvas.width = W * dpr;
  canvas.height = H * dpr;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}
window.addEventListener('resize', fitCanvas);
fitCanvas();

// ---------------------------------------------------------------------
// Staged screenshots + debug hooks for the headless playtest
// ---------------------------------------------------------------------

function stageShot(name) {
  const findIds = (ids) => {
    for (const id of ids) {
      game.found.add(id);
      game.foundAt.set(id, now() - 2); // settled rings, no pop mid-shot
    }
  };
  if (name === 'cover') {
    startScene(0, { keepCampaign: false });
    findIds(['cloud', 'lamp', 'sail', 'sign', 'cat']);
    game.sceneScore = 640;
    game.combo = 3;
    game.timeLeft = 171;
    game.mistakes = 1;
    say('Found — the harbour cat wandered off.', '#aef0c2', 60);
    burst(402, 466, ['#ffd98a', '#7ad0a2', '#fff6e0'], 20);
  } else if (name === 'market' || name === 'scene2') {
    startScene(2, { keepCampaign: false });
    game.campaignScore = 1980;
    findIds(['steam', 'lantern', 'banner', 'hat']);
    game.sceneScore = 520;
    game.combo = 2;
    game.timeLeft = 204;
    game.mistakes = 2;
    say('Found — the shopper lost her hat.', '#aef0c2', 60);
    burst(208, 428, ['#ffd98a', '#f2789f', '#fff6e0'], 20);
  } else if (name === 'hint') {
    startScene(1, { keepCampaign: false });
    game.campaignScore = 1240;
    findIds(['owl', 'tent-door', 'backpack']);
    game.sceneScore = 330;
    game.timeLeft = 188;
    game.hintsLeft = 2;
    game.hintTarget = { id: 'lantern', until: now() + 600 };
    game.lensOn = true;
    game.mouse = { x: PANEL_X[1] + 466, y: PANEL_Y + 362, panel: 1, sx: 466, sy: 362 };
    say('Hint: look inside the pulsing rings. (-150)', '#ffe9bd', 60);
  } else if (name === 'victory') {
    startScene(3, { keepCampaign: false });
    game.campaignScore = 5210;
    game.campaignStars = [3, 3, 2, 3];
    game.screen = 'campaignComplete';
  } else if (name === 'title') {
    game.screen = 'title';
  }
}

window.__game = {
  state: () => ({
    screen: game.screen,
    sceneIndex: game.sceneIndex,
    sceneName: scene().name,
    found: [...game.found],
    remaining: remaining(),
    total: scene().diffs.length,
    sceneScore: game.sceneScore,
    campaignScore: game.campaignScore,
    combo: game.combo,
    mistakes: game.mistakes,
    hintsLeft: game.hintsLeft,
    timeLeft: Math.round(game.timeLeft),
    lensOn: game.lensOn,
  }),
  layout: () => ({ W, H, panelX: PANEL_X, panelY: PANEL_Y, panelW: PANEL_W, panelH: PANEL_H }),
  diffs: () => scene().diffs.map((d) => ({ ...d, found: game.found.has(d.id) })),
  startScene: (i) => startScene(i, { keepCampaign: false }),
  markScene: (x, y, panel = 0) => markAt(x, y, panel),
  findNext: () => {
    const d = scene().diffs.find((x) => !game.found.has(x.id));
    return d ? markAt(d.x, d.y, 1) : 'none';
  },
  useHint: () => useHint(),
  hintTarget: () => game.hintTarget,
  completeScene: () => { while (remaining() > 0) window.__game.findNext(); },
  setLens: (onOff) => { game.lensOn = !!onOff; },
  pause: () => pauseGame(),
  resume: () => resumeGame(),
};

if (shotMode) {
  stageShot(shotMode);
  requestAnimationFrame(() => requestAnimationFrame(() => { window.__shotReady = true; }));
}
requestAnimationFrame(frame);
