// signage-murals-art.js — ASTRA · R28/R29 large-format wall art (atlas D + two dir boards in B).
// Pure Canvas 2D. Painted once at boot:
//   · drawStationPlaque  — backlit station nameplate in the dark recess above each hall's door
//   · drawEndFrieze      — long panoramic mural over the star niche at the end of each back street
//   · drawBackDirectory  — portrait shop directory flanking the niche (per hall)
//   · drawRingMural      — chart of the ring station flanking the niche (per hall)
//   · drawStarGateFrieze — R29 · 47 m lintel band above each hall's star gate (per hall, 1700x140)
//   · drawHubLookoutLintel — R29 · 12 m lintel over each hall's hub-lookout opening (1080x99)
// All copy is original to 星鲸环 / 环心站; palette + type echo signage-art.js (navy / brass-gold /
// cream / cyan / coral, serif display + tracked Latin caps). No ink-line pass involved.
import { F_SANS, F_SERIF, F_LATIN, F_KAI, hexA, rng, fillCircle, strokeCircle, line, sparkle, tracked, txt, grain, softGlow, glyph } from './signage-art.js';

const TAU = Math.PI * 2;
const GOLD = '#f3c873', GOLD_HI = '#ffe6b0', GOLD_D = '#b5883f', CREAM = '#f8f0dc';
const CYAN = '#8fe6df', CYAN_D = '#39a4ab', CORAL = '#ea7a5c', CORAL_HI = '#ffb69e';
const DEEP = '#0a1626', NAVY = '#12253f', NAVY2 = '#1b3557';

// ---------------------------------------------------------------- small helpers
function trackedW(c, text, sp) {
  let w = 0; const ch = Array.from(text);
  for (let i = 0; i < ch.length; i++) w += c.measureText(ch[i]).width + (i ? sp : 0);
  return w;
}
function fitTracked(c, text, weight, px, fam, maxW, sp) {
  let p = px;
  for (let i = 0; i < 40; i++) {
    c.font = weight + ' ' + p + 'px ' + fam;
    if (trackedW(c, text, sp) <= maxW || p <= 9) break;
    p *= 0.955;
  }
  return Math.floor(p * 10) / 10;
}
function starField(c, w, h, seed, n, cols, alpha = 0.6, rMax = 1.5) {
  const r = rng(seed);
  for (let i = 0; i < n; i++) {
    const x = r() * w, y = r() * h, rad = 0.35 + r() * rMax;
    fillCircle(c, x, y, rad, hexA(cols[Math.floor(r() * cols.length)], alpha * (0.3 + r() * 0.7)));
  }
}
function diamond(c, x, y, r, col) { c.save(); c.translate(x, y); c.rotate(Math.PI / 4); c.fillStyle = col; c.fillRect(-r, -r, 2 * r, 2 * r); c.restore(); }
function star4(c, x, y, r, col) {
  c.save(); c.fillStyle = col; c.beginPath();
  const k = 0.24;
  c.moveTo(x, y - r); c.lineTo(x + r * k, y - r * k); c.lineTo(x + r, y); c.lineTo(x + r * k, y + r * k);
  c.lineTo(x, y + r); c.lineTo(x - r * k, y + r * k); c.lineTo(x - r, y); c.lineTo(x - r * k, y - r * k);
  c.closePath(); c.fill(); c.restore();
}
function ringEmblem(c, cx, cy, R, ac, o = {}) {
  const spokes = o.spokes || 6;
  softGlow(c, cx, cy, R * 1.5, ac, 0.16);
  if (o.orbit !== false) {
    c.save(); c.translate(cx, cy); c.rotate(-0.34);
    c.strokeStyle = hexA(ac, 0.3); c.lineWidth = Math.max(1, R * 0.018); c.beginPath(); c.ellipse(0, 0, R * 1.5, R * 0.46, 0, 0, TAU); c.stroke();
    fillCircle(c, R * 1.5 * Math.cos(0.82), R * 0.46 * Math.sin(0.82), Math.max(2, R * 0.055), ac);
    c.restore();
  }
  strokeCircle(c, cx, cy, R, ac, Math.max(1.8, R * 0.03));
  strokeCircle(c, cx, cy, R * 0.84, hexA(ac, 0.42), Math.max(1, R * 0.014));
  const ticks = 36;
  for (let i = 0; i < ticks; i++) {
    const a = (i / ticks) * TAU, r0 = R * (i % 3 === 0 ? 0.87 : 0.91), r1 = R * 0.975;
    line(c, cx + Math.cos(a) * r0, cy + Math.sin(a) * r0, cx + Math.cos(a) * r1, cy + Math.sin(a) * r1, hexA(ac, i % 3 === 0 ? 0.75 : 0.38), Math.max(1, R * 0.015));
  }
  for (let i = 0; i < spokes; i++) {
    const a = (i / spokes) * TAU + Math.PI / 6;
    line(c, cx + Math.cos(a) * R * 0.3, cy + Math.sin(a) * R * 0.3, cx + Math.cos(a) * R * 0.84, cy + Math.sin(a) * R * 0.84, hexA(ac, 0.8), Math.max(1.2, R * 0.026));
    fillCircle(c, cx + Math.cos(a) * R * 0.84, cy + Math.sin(a) * R * 0.84, Math.max(1.6, R * 0.042), ac);
  }
  fillCircle(c, cx, cy, R * 0.28, hexA(ac, 0.16));
  strokeCircle(c, cx, cy, R * 0.28, ac, Math.max(1.5, R * 0.03));
  fillCircle(c, cx, cy, R * 0.11, GOLD_HI);
  strokeCircle(c, cx, cy, R * 0.54, hexA(ac, 0.22), Math.max(1, R * 0.012));
}

// ---------------------------------------------------------------- constellations (same sky as the shop banners)
const CONST = {
  whale: {
    pts: [[-0.92, -0.1], [-0.58, -0.42], [-0.08, -0.52], [0.38, -0.38], [0.68, -0.08], [0.94, 0.28], [0.94, -0.4], [0.52, 0.2], [0.06, 0.42], [-0.42, 0.34], [-0.76, 0.16], [-0.24, 0.56], [0.3, 0.54]],
    links: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [4, 6], [4, 7], [7, 8], [8, 9], [9, 10], [10, 0], [8, 11], [8, 12]],
  },
  pages: {
    pts: [[-0.8, 0.2], [-0.4, -0.32], [0, -0.06], [0.4, -0.32], [0.8, 0.2], [-0.66, 0.62], [-0.33, 0.34], [0, 0.6], [0.33, 0.34], [0.66, 0.62]],
    links: [[0, 1], [1, 2], [2, 3], [3, 4], [0, 5], [5, 6], [6, 7], [7, 8], [8, 9], [9, 4], [2, 7]],
  },
  star: {
    pts: [[0, -0.95], [0.2, -0.2], [0.9, 0], [0.2, 0.2], [0, 0.95], [-0.2, 0.2], [-0.9, 0], [-0.2, -0.2], [-0.52, 0.58], [0.52, 0.58], [0.56, -0.56], [-0.56, -0.56]],
    links: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 6], [6, 7], [7, 0], [7, 1], [1, 3], [3, 5], [5, 7], [0, 8], [4, 9]],
  },
  cloud: {
    pts: [[-0.92, 0.56], [-0.66, 0.38], [-0.74, 0.08], [-0.46, -0.16], [-0.2, -0.08], [-0.06, -0.5], [0.26, -0.62], [0.46, -0.34], [0.72, -0.3], [0.86, 0.02], [0.64, 0.26], [0.8, 0.64], [0.36, 0.66], [0.06, 0.62], [-0.24, 0.82], [-0.56, 0.76]],
    links: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 6], [6, 7], [7, 8], [8, 9], [9, 10], [10, 11], [11, 12], [12, 13], [13, 14], [14, 15], [15, 0], [4, 13], [7, 12]],
  },
  crescent: {
    pts: [[-0.82, 0.72], [-0.88, 0.12], [-0.56, -0.5], [-0.04, -0.82], [0.5, -0.6], [0.8, -0.1], [0.66, 0.46], [0.24, 0.76], [-0.2, 0.62], [-0.56, 0.3], [-0.36, 0.02], [0.06, -0.12], [0.46, 0.02]],
    links: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 6], [6, 7], [7, 8], [8, 0], [8, 9], [9, 10], [10, 11], [11, 12], [12, 6]],
  },
  thread: {
    pts: [[-0.86, 0.92], [-0.56, 0.44], [-0.72, 0.04], [-0.2, 0.22], [0.06, -0.16], [0.44, 0.14], [0.66, -0.32], [0.92, -0.06], [-0.46, -0.92], [0.66, -0.94]],
    links: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 6], [6, 7], [8, 9]],
  },
};
function drawConst(c, kind, cx, cy, s, col, o = {}) {
  const k = CONST[kind]; if (!k) return;
  const lw = o.lw || 1.25, al = o.alpha == null ? 0.62 : o.alpha;
  for (const [i, j] of k.links) line(c, cx + k.pts[i][0] * s, cy + k.pts[i][1] * s, cx + k.pts[j][0] * s, cy + k.pts[j][1] * s, hexA(col, al), lw);
  for (let i = 0; i < k.pts.length; i++) {
    const x = cx + k.pts[i][0] * s, y = cy + k.pts[i][1] * s, big = i % 4 === 0;
    if (big) softGlow(c, x, y, s * 0.34, col, 0.42);
    fillCircle(c, x, y, big ? Math.max(2.4, s * 0.07) : Math.max(1.5, s * 0.045), hexA(col, big ? 1 : 0.82));
    if (big) sparkle(c, x, y, Math.max(5, s * 0.17), col);
  }
}

// ---------------------------------------------------------------- 1 · station plaque (1000 x 172)
// Sits inside the recessed panel above each hall's portal (22.5 m x 3.87 m in the world).
export function drawStationPlaque(c, w, h, spec) {
  const ac = spec.cool ? CYAN : GOLD_HI;
  const g = c.createLinearGradient(0, 0, w, h);
  g.addColorStop(0, '#0a1729'); g.addColorStop(0.42, '#183253'); g.addColorStop(0.72, '#132b4a'); g.addColorStop(1, '#091526');
  c.fillStyle = g; c.fillRect(0, 0, w, h);
  softGlow(c, 84, h / 2, 118, spec.cool ? CYAN_D : GOLD, 0.22);
  softGlow(c, w - 96, h / 2, 128, spec.cool ? CYAN : GOLD, 0.13);
  starField(c, w, h, 9100 + spec.hall * 37, 58, [CREAM, GOLD_HI, CYAN], 0.55);
  // soft diagonal sheen
  c.save(); c.globalAlpha = 0.06; c.fillStyle = '#ffffff'; c.beginPath(); c.moveTo(w * 0.30, 0); c.lineTo(w * 0.44, 0); c.lineTo(w * 0.32, h); c.lineTo(w * 0.18, h); c.closePath(); c.fill(); c.restore();
  // frame
  c.strokeStyle = hexA(GOLD, 0.88); c.lineWidth = 2.4; c.strokeRect(7, 7, w - 14, h - 14);
  c.strokeStyle = hexA(GOLD, 0.32); c.lineWidth = 1; c.strokeRect(14, 14, w - 28, h - 28);
  for (const [x, y, sx, sy] of [[7, 7, 1, 1], [w - 7, 7, -1, 1], [7, h - 7, 1, -1], [w - 7, h - 7, -1, -1]]) {
    line(c, x, y, x + 26 * sx, y, GOLD_HI, 2.8); line(c, x, y, x, y + 17 * sy, GOLD_HI, 2.8);
  }
  // emblem: the ring station roundel
  ringEmblem(c, 86, h / 2, 47, ac, { orbit: false });
  // 环心站
  const drawTitle = (dx, dy, fill) => {
    c.save(); c.translate(dx, dy); c.font = '900 76px ' + F_SERIF; c.fillStyle = fill; c.textBaseline = 'alphabetic';
    tracked(c, '环心站', 148, 113, 11, 'left'); c.restore();
  };
  drawTitle(2.5, 3, 'rgba(2,6,12,0.55)');
  const tg = c.createLinearGradient(0, 40, 0, 120); tg.addColorStop(0, '#fff6e2'); tg.addColorStop(1, '#f0c977');
  drawTitle(0, 0, tg);
  c.font = '700 13px ' + F_LATIN; c.fillStyle = GOLD; tracked(c, 'THE RING STATION', 152, 139, 5.2, 'left');
  // divider
  line(c, 462, 30, 462, h - 30, hexA(GOLD, 0.45), 1.2); diamond(c, 462, h / 2, 4.5, GOLD);
  // hall block
  c.font = '700 10.5px ' + F_LATIN; c.fillStyle = hexA(CREAM, 0.55); tracked(c, 'RING CENTRAL · STATION HALL', 488, 45, 3.6, 'left');
  const cnPx = fitTracked(c, spec.cn, '700', 48, F_SERIF, 330, 9);
  c.font = '700 ' + cnPx + 'px ' + F_SERIF; c.fillStyle = spec.cool ? CYAN : GOLD_HI; tracked(c, spec.cn, 488, 101, 9, 'left');
  c.font = '700 17.5px ' + F_LATIN; c.fillStyle = CREAM; tracked(c, spec.en, 490, 130, 4.4, 'left');
  // section badge
  const bx = w - 82, by = 84;
  strokeCircle(c, bx, by, 40, hexA(ac, 0.55), 1.2); strokeCircle(c, bx, by, 35, ac, 2.4);
  txt(c, spec.letter, bx, by + 16, '700 46px ' + F_SERIF, ac, 'center');
  c.font = '700 9px ' + F_LATIN; c.fillStyle = hexA(CREAM, 0.6); tracked(c, 'SECTION', bx, 42, 2.6, 'center');
  c.font = '700 9.5px ' + F_LATIN; c.fillStyle = spec.cool ? CYAN : GOLD; tracked(c, spec.where, bx, 148, 2.2, 'center');
  // bottom micro line
  c.font = '600 8.5px ' + F_LATIN; c.fillStyle = hexA(CREAM, 0.42); tracked(c, 'OPEN ALL CYCLES · ZONE 00 · 2187', 488, 153, 2.2, 'left');
  sparkle(c, w - 148, 30, 6, ac); sparkle(c, w - 32, 30, 4.5, GOLD); sparkle(c, 430, 34, 4, GOLD_HI);
  grain(c, w, h, 31 + spec.hall, 260, 0.05);
}

// ---------------------------------------------------------------- 2 · back-street end frieze (1700 x 300)
// One long panoramic mural above the star niche at the end of each back street (50.6 m x 8.9 m).
export function drawEndFrieze(c, w, h, spec) {
  const cool = !!spec.cool;
  const hi = cool ? CYAN : GOLD_HI, ac = cool ? CYAN : GOLD;
  const g = c.createLinearGradient(0, 0, w, 0);
  if (cool) { g.addColorStop(0, '#07141c'); g.addColorStop(0.38, '#0e2a34'); g.addColorStop(0.72, '#123640'); g.addColorStop(1, '#081820'); }
  else { g.addColorStop(0, '#081324'); g.addColorStop(0.38, '#11284a'); g.addColorStop(0.72, '#173154'); g.addColorStop(1, '#0a172c'); }
  c.fillStyle = g; c.fillRect(0, 0, w, h);
  // nebula washes + horizon glow
  softGlow(c, 1280, 250, 330, cool ? '#2f9aa6' : '#c26a4e', 0.22);
  softGlow(c, 980, 60, 260, cool ? '#2b7fa8' : '#5a78c8', 0.16);
  softGlow(c, 180, 150, 240, ac, 0.14);
  starField(c, w, h, 4200 + (cool ? 1 : 0) * 91, 240, [CREAM, hi, '#bcd4ff'], 0.62, 1.4);
  for (let i = 0; i < 16; i++) {
    const r = rng(710 + i * 13 + (cool ? 500 : 0));
    for (let k = 0; k < 3; k++) sparkle(c, 560 + r() * 1100, 16 + r() * (h - 32), 3 + r() * 4.5, k === 0 ? hi : CREAM);
  }
  // border
  c.strokeStyle = hexA(ac, 0.7); c.lineWidth = 2; c.strokeRect(8, 8, w - 16, h - 16);
  c.strokeStyle = hexA(ac, 0.25); c.lineWidth = 1; c.strokeRect(15, 15, w - 30, h - 30);
  for (const [x, y] of [[8, 8], [w - 8, 8], [8, h - 8], [w - 8, h - 8]]) diamond(c, x, y, 5, ac);
  // ---- left: ring emblem + title
  ringEmblem(c, 122, 150, 86, ac, { orbit: true });
  const tg = c.createLinearGradient(290, 60, 290, 160); tg.addColorStop(0, '#fff6e2'); tg.addColorStop(1, cool ? '#9fe8e0' : '#f0c977');
  const title = spec.titleCn;
  c.font = '900 88px ' + F_SERIF;
  c.save(); c.translate(3, 4); c.fillStyle = 'rgba(2,6,12,0.55)'; tracked(c, title, 292, 150, 16, 'left'); c.restore();
  c.fillStyle = tg; tracked(c, title, 292, 150, 16, 'left');
  c.font = '700 24px ' + F_LATIN; c.fillStyle = ac; tracked(c, spec.titleEn, 296, 192, 8, 'left');
  line(c, 296, 208, 760, 208, hexA(ac, 0.4), 1.2); diamond(c, 296, 208, 3.6, ac);
  c.font = '700 11.5px ' + F_LATIN; c.fillStyle = hexA(CREAM, 0.62); tracked(c, spec.kicker, 296, 232, 2.6, 'left');
  // ---- right: constellations, comet, ringed planet
  drawConst(c, 'pages', 880, 92, 34, hi, { alpha: 0.66 });
  drawConst(c, 'whale', 1090, 152, 58, hi, { alpha: 0.7, lw: 1.4 });
  drawConst(c, 'star', 1210, 52, 22, CREAM, { alpha: 0.5 });
  drawConst(c, 'cloud', 1552, 60, 36, hi, { alpha: 0.42 });
  drawConst(c, 'crescent', 1618, 158, 25, hi, { alpha: 0.4 });
  // comet
  {
    const x0 = 880, y0 = 34, x1 = 1290, y1 = 172;
    const cg = c.createLinearGradient(x0, y0, x1, y1); cg.addColorStop(0, hexA(hi, 0)); cg.addColorStop(0.7, hexA(hi, 0.35)); cg.addColorStop(1, hexA('#ffffff', 0.9));
    c.strokeStyle = cg; c.lineWidth = 3; c.lineCap = 'round'; c.beginPath(); c.moveTo(x0, y0); c.quadraticCurveTo(1120, 60, x1, y1); c.stroke();
    c.strokeStyle = hexA(hi, 0.28); c.lineWidth = 9; c.beginPath(); c.moveTo(1010, 66); c.quadraticCurveTo(1180, 102, x1, y1); c.stroke();
    softGlow(c, x1, y1, 26, hi, 0.7); fillCircle(c, x1, y1, 4, '#ffffff');
  }
  // ringed planet
  drawPlanet(c, 1404, 112, 56, cool);
  // poem (right)
  c.font = '600 27px ' + F_KAI; c.fillStyle = CREAM; c.textAlign = 'right';
  c.save(); c.translate(w - 62, 242); c.fillText(spec.line, 0, 0); c.restore();
  c.font = '700 9.5px ' + F_LATIN; c.fillStyle = hexA(ac, 0.85); tracked(c, spec.lineEn, w - 64, 262, 2.4, 'right');
  sparkle(c, w - 56, 224, 6, hi);
  // bottom brass rule
  line(c, 36, 276, w - 36, 276, hexA(ac, 0.26), 1);
  diamond(c, w / 2, 276, 4, ac);
  grain(c, w, h, 88 + (cool ? 7 : 0), 900, 0.045);
}
function drawPlanet(c, cx, cy, R, cool) {
  softGlow(c, cx, cy, R * 2.3, cool ? '#6fd3ff' : '#8fb2ff', 0.24);
  c.save(); c.translate(cx, cy); c.rotate(-0.36);
  c.strokeStyle = hexA(GOLD, 0.5); c.lineWidth = R * 0.085; c.beginPath(); c.ellipse(0, 0, R * 1.85, R * 0.5, 0, Math.PI, TAU); c.stroke();
  c.restore();
  const g = c.createRadialGradient(cx - R * 0.36, cy - R * 0.36, R * 0.08, cx, cy, R);
  if (cool) { g.addColorStop(0, '#d3f0f4'); g.addColorStop(0.5, '#4f93b4'); g.addColorStop(1, '#183556'); }
  else { g.addColorStop(0, '#ffe9b8'); g.addColorStop(0.5, '#d79a60'); g.addColorStop(1, '#553050'); }
  c.beginPath(); c.arc(cx, cy, R, 0, TAU); c.fillStyle = g; c.fill();
  c.save(); c.beginPath(); c.arc(cx, cy, R, 0, TAU); c.clip();
  for (let i = -3; i <= 3; i++) {
    c.fillStyle = hexA(i % 2 ? '#ffffff' : '#16233e', 0.1);
    c.beginPath(); c.ellipse(cx, cy + i * R * 0.25, R * 1.15, R * 0.065, -0.1, 0, TAU); c.fill();
  }
  c.restore();
  strokeCircle(c, cx, cy, R, hexA(GOLD_HI, 0.55), 1.6);
  c.save(); c.translate(cx, cy); c.rotate(-0.36);
  c.strokeStyle = hexA(GOLD, 0.86); c.lineWidth = R * 0.085; c.beginPath(); c.ellipse(0, 0, R * 1.85, R * 0.5, 0, 0, Math.PI); c.stroke();
  c.strokeStyle = hexA(GOLD_HI, 0.5); c.lineWidth = R * 0.028; c.beginPath(); c.ellipse(0, 0, R * 2.05, R * 0.58, 0, 0, Math.PI); c.stroke();
  c.restore();
  fillCircle(c, cx + R * 1.55, cy - R * 0.86, R * 0.1, CREAM);
  fillCircle(c, cx - R * 1.42, cy + R * 0.98, R * 0.07, hexA(CYAN, 0.9));
}

// ---------------------------------------------------------------- 3 · back-street shop directory (440 x 480)
// Portrait board flanking the niche (11.1 m x 12.1 m in the world).
export function drawBackDirectory(c, w, h, spec) {
  const cool = !!spec.cool, ac = cool ? CYAN : GOLD, hi = cool ? CYAN : GOLD_HI;
  const g = c.createLinearGradient(0, 0, w, h);
  g.addColorStop(0, '#0c1b30'); g.addColorStop(0.55, '#173053'); g.addColorStop(1, '#0a1729');
  c.fillStyle = g; c.fillRect(0, 0, w, h);
  softGlow(c, w - 60, 60, 130, ac, 0.15); softGlow(c, 40, h - 40, 120, CORAL, 0.1);
  starField(c, w, h, 5150 + spec.hall * 53, 46, [CREAM, hi], 0.45);
  c.strokeStyle = hexA(ac, 0.85); c.lineWidth = 2.2; c.strokeRect(7, 7, w - 14, h - 14);
  c.strokeStyle = hexA(ac, 0.28); c.lineWidth = 1; c.strokeRect(13, 13, w - 26, h - 26);
  for (const [x, y, sx, sy] of [[7, 7, 1, 1], [w - 7, 7, -1, 1], [7, h - 7, 1, -1], [w - 7, h - 7, -1, -1]]) {
    line(c, x, y, x + 18 * sx, y, hi, 2.4); line(c, x, y, x, y + 13 * sy, hi, 2.4);
  }
  // header
  c.font = '700 10px ' + F_LATIN; c.fillStyle = ac; tracked(c, 'RING CENTRAL · BACK STREET', 28, 44, 2.6, 'left');
  c.font = '900 44px ' + F_SERIF; c.fillStyle = CREAM; tracked(c, '后街导览', 26, 96, 7, 'left');
  c.font = '700 10.5px ' + F_LATIN; c.fillStyle = hexA(CREAM, 0.62); tracked(c, 'FOUR SHOPS ON THIS LANE', 28, 120, 2.8, 'left');
  ringEmblem(c, w - 58, 62, 30, ac, { orbit: false });
  line(c, 26, 138, w - 26, 138, hexA(ac, 0.45), 1.2); diamond(c, w / 2, 138, 3.6, ac);
  // rows
  const rows = spec.shops || [];
  for (let i = 0; i < rows.length; i++) {
    const s = rows[i], cy = 178 + i * 70;
    txt(c, '0' + (i + 1), 21, cy + 5, '700 14px ' + F_LATIN, ac, 'left');
    fillCircle(c, 68, cy, 21, hexA(ac, 0.13)); strokeCircle(c, 68, cy, 21, hexA(ac, 0.65), 1.3);
    glyph(c, s.icon, 68, cy, 12.5, [CREAM, hi, cool ? CYAN : CORAL]);
    c.font = '700 27px ' + F_SERIF; c.fillStyle = CREAM; tracked(c, s.cn, 102, cy + 3, 2.5, 'left');
    c.font = '700 8.5px ' + F_LATIN; c.fillStyle = hexA(CREAM, 0.58); tracked(c, s.en, 104, cy + 22, 2, 'left');
    c.font = '700 9px ' + F_LATIN; c.fillStyle = ac; tracked(c, s.tag, w - 30, cy + 4, 2, 'right');
    if (i < rows.length - 1) { line(c, 28, cy + 35, w - 28, cy + 35, hexA(CREAM, 0.14), 1); }
  }
  // footer
  line(c, 26, h - 58, w - 26, h - 58, hexA(ac, 0.4), 1.1);
  c.font = '700 11px ' + F_LATIN; c.fillStyle = ac; tracked(c, 'THE STAR NICHE', 28, h - 36, 2.8, 'left');
  c.font = '600 12px ' + F_SANS; c.fillStyle = hexA(CREAM, 0.7); tracked(c, '星图龛 · 沿此街返回', 28, h - 19, 2.4, 'left');
  c.font = '700 9px ' + F_LATIN; c.fillStyle = hexA(CREAM, 0.45); tracked(c, 'B-01 — B-04', w - 28, h - 19, 1.8, 'right');
  sparkle(c, w - 120, 34, 6, hi); sparkle(c, w - 36, 28, 4, CORAL_HI);
  grain(c, w, h, 64 + spec.hall, 480, 0.05);
}
// ---------------------------------------------------------------- 4 · chart of the ring (900 x 536)
// Landscape board flanking the niche (20.3 m x 12.1 m in the world): a true plan of the station.
export function drawRingMural(c, w, h, spec) {
  const cool = !!spec.cool, ac = cool ? CYAN : GOLD, hi = cool ? CYAN : GOLD_HI;
  const g = c.createLinearGradient(0, 0, w, h);
  g.addColorStop(0, '#0a182b'); g.addColorStop(0.5, '#132b4a'); g.addColorStop(1, '#0a182b');
  c.fillStyle = g; c.fillRect(0, 0, w, h);
  softGlow(c, 300, 300, 330, ac, 0.11); softGlow(c, w - 150, 100, 200, cool ? '#2b7fa8' : '#c26a4e', 0.12);
  starField(c, w, h, 7300 + spec.hall * 31, 120, [CREAM, hi, '#bcd4ff'], 0.42, 1.2);
  // frame
  c.strokeStyle = hexA(ac, 0.8); c.lineWidth = 2; c.strokeRect(8, 8, w - 16, h - 16);
  c.strokeStyle = hexA(ac, 0.26); c.lineWidth = 1; c.strokeRect(14, 14, w - 28, h - 28);
  for (const [x, y, sx, sy] of [[8, 8, 1, 1], [w - 8, 8, -1, 1], [8, h - 8, 1, -1], [w - 8, h - 8, -1, -1]]) {
    line(c, x, y, x + 22 * sx, y, hi, 2.4); line(c, x, y, x, y + 16 * sy, hi, 2.4);
  }
  // header
  c.font = '700 10px ' + F_LATIN; c.fillStyle = ac; tracked(c, '环心站 · 星图档案 · ARCHIVE OF THE RING', 40, 40, 2.5, 'left');
  c.font = '900 40px ' + F_SERIF; c.fillStyle = CREAM; tracked(c, spec.titleCn, 38, 86, 6, 'left');
  c.font = '700 11.5px ' + F_LATIN; c.fillStyle = ac; tracked(c, spec.titleEn, 40, 108, 3.6, 'left');
  // compass
  {
    const cx = w - 60, cy = 62;
    strokeCircle(c, cx, cy, 22, hexA(ac, 0.7), 1.4); strokeCircle(c, cx, cy, 15, hexA(ac, 0.3), 1);
    star4(c, cx, cy, 15, hi); diamond(c, cx, cy, 3.4, DEEP);
    c.font = '700 8px ' + F_LATIN; c.fillStyle = hexA(CREAM, 0.6); txt(c, 'N', cx, cy - 28, '700 8px ' + F_LATIN, hexA(CREAM, 0.6), 'center');
  }
  // ---- chart geometry (world angles: dock at 270 deg; canvas angle = a - 180)
  const cx = 286, cy = 278, RO = 144, RI = 118, RH = 34;
  const pos = (a, r) => { const t = (a - 180) * Math.PI / 180; return [cx + Math.cos(t) * r, cy + Math.sin(t) * r]; };
  const arc = (a0, a1, r, style) => { const t0 = (a0 - 180) * Math.PI / 180, t1 = (a1 - 180) * Math.PI / 180; c.beginPath(); c.arc(cx, cy, r, t0, t1); c.strokeStyle = style; c.stroke(); };
  // faint chart rings
  strokeCircle(c, cx, cy, RO + 24, hexA(ac, 0.16), 1); strokeCircle(c, cx, cy, RO + 46, hexA(ac, 0.1), 1);
  for (let k = 0; k < 12; k++) { const a = k * 30; const p0 = pos(a, RO + 22), p1 = pos(a, RO + 29); line(c, p0[0], p0[1], p1[0], p1[1], hexA(ac, 0.35), 1.2); }
  // axis lines
  for (const a of [270, 0, 90, 180]) { const p0 = pos(a, RO + 6), p1 = pos(a, RO + 46); line(c, p0[0], p0[1], p1[0], p1[1], hexA(ac, 0.14), 1); }
  // gallery arcs (promenade 205 deg, lantern gallery 250 deg; each spans ~208 m at r=636 = +-9.4 deg)
  c.lineCap = 'round';
  arc(205 - 9.4, 205 + 9.4, RO + 20, hexA(CYAN, 0.9));
  arc(250 - 9.4, 250 + 9.4, RO + 20, hexA(GOLD, 0.9));
  c.lineWidth = 5; arc(205 - 9.4, 205 + 9.4, RO + 20, hexA(CYAN, 0.9)); arc(250 - 9.4, 250 + 9.4, RO + 20, hexA(GOLD, 0.9));
  // ring band
  c.lineWidth = RO - RI; arc(0, 360, (RO + RI) / 2, hexA(ac, 0.1));
  c.lineWidth = 2.2; strokeCircle(c, cx, cy, RO, hexA(ac, 0.95), 2.4); strokeCircle(c, cx, cy, RI, hexA(ac, 0.6), 1.4);
  // spoke ring
  strokeCircle(c, cx, cy, RO * 0.62, hexA(ac, 0.16), 1);
  // halls + back streets as arcs on the band
  c.lineCap = 'butt'; c.lineWidth = 9;
  arc(273.12, 284.37, (RO + RI) / 2, hexA(GOLD, spec.hall === 0 ? 0.95 : 0.55));
  arc(255.63, 266.88, (RO + RI) / 2, hexA(GOLD, spec.hall === 1 ? 0.95 : 0.55));
  c.lineWidth = 5.5;
  arc(284.37, 291.87, (RO + RI) / 2, spec.hall === 0 ? CORAL : hexA(CORAL, 0.4));
  arc(248.13, 255.63, (RO + RI) / 2, spec.hall === 1 ? CORAL : hexA(CORAL, 0.4));
  // dock notch (270 +- 3.1 deg) and arrow
  c.lineWidth = RO - RI + 4; c.strokeStyle = '#0e2138'; arc(266.9, 273.1, (RO + RI) / 2, '#0e2138');
  c.lineWidth = 2; arc(266.9, 266.9, (RO + RI) / 2, hexA(CYAN, 0.9));
  const dp0 = pos(270, RO + 8), dp1 = pos(270, RO + 34);
  line(c, dp0[0], dp0[1], dp1[0], dp1[1], CYAN, 2);
  c.beginPath(); c.moveTo(dp1[0], dp1[1] + 7); c.lineTo(dp1[0] - 6, dp1[1] - 2); c.lineTo(dp1[0] + 6, dp1[1] - 2); c.closePath(); c.fillStyle = CYAN; c.fill();
  // hub + spokes
  for (let k = 0; k < 6; k++) {
    const a = k * 60 + 30; const p0 = pos(a, RH), p1 = pos(a, RI);
    line(c, p0[0], p0[1], p1[0], p1[1], hexA(ac, 0.72), 2.2); fillCircle(c, p1[0], p1[1], 3, ac);
  }
  fillCircle(c, cx, cy, RH, hexA(ac, 0.16)); strokeCircle(c, cx, cy, RH, ac, 2.4); strokeCircle(c, cx, cy, RH * 0.5, hexA(ac, 0.5), 1.2); fillCircle(c, cx, cy, 6, GOLD_HI);
  // numbered markers (1..6)
  const mark = (n, x, y, col) => {
    fillCircle(c, x, y, 10.5, '#0b1a2e'); strokeCircle(c, x, y, 10.5, col, 1.8);
    txt(c, String(n), x, y + 4, '700 12px ' + F_LATIN, col, 'center');
  };
  { const p = pos(318, (RO + RI) / 2); mark(1, p[0], p[1], hi); }
  { const p = pos(32, RO * 0.66); mark(2, p[0], p[1], hi); }
  { const p = pos(238, RH * 0.95); mark(3, p[0], p[1], hi); }
  { const p = pos(270, RO + 44); mark(4, p[0], p[1], CYAN); }
  { const p = pos(216, RO + 30); mark(5, p[0], p[1], hi); }
  { const a = spec.hall === 0 ? 288.1 : 251.9; const p = pos(a, RO + 34); mark(6, p[0], p[1], CORAL_HI); }
  // 'you are here' callout under the chart
  {
    const a = spec.hall === 0 ? 288.1 : 251.9; const p = pos(a, RO + 34);
    const tx = cx, ty = 500;
    line(c, p[0], p[1] + 11, p[0] + (spec.hall === 0 ? 10 : -10), ty - 12, hexA(CORAL_HI, 0.65), 1.2);
    c.font = '700 14px ' + F_SERIF; c.fillStyle = CORAL_HI; tracked(c, '环带后街 · 你在这里', tx, ty, 2.4, 'center');
    c.font = '700 8px ' + F_LATIN; c.fillStyle = hexA(CORAL_HI, 0.75); tracked(c, 'THE BACK STREET — YOU ARE HERE', tx, ty + 12, 2, 'center');
  }
  // ---- legend panel (right)
  const lx = 568, ly = 140;
  line(c, lx - 22, 52, lx - 22, h - 44, hexA(ac, 0.22), 1);
  c.font = '700 10px ' + F_LATIN; c.fillStyle = ac; tracked(c, '图例 · LEGEND', lx, 62, 3, 'left');
  line(c, lx, 72, w - 44, 72, hexA(ac, 0.35), 1);
  const rows = spec.legend;
  for (let i = 0; i < rows.length; i++) {
    const r = rows[i], y = ly + 8 + i * 54, col = r.hot ? CORAL_HI : hi;
    fillCircle(c, lx + 10, y - 5, 10.5, '#0b1a2e'); strokeCircle(c, lx + 10, y - 5, 10.5, col, 1.7);
    txt(c, String(i + 1), lx + 10, y - 1, '700 12px ' + F_LATIN, col, 'center');
    c.font = '700 17px ' + F_SERIF; c.fillStyle = r.hot ? CORAL_HI : CREAM; tracked(c, r.cn, lx + 32, y, 1.6, 'left');
    c.font = '700 8.5px ' + F_LATIN; c.fillStyle = hexA(CREAM, r.hot ? 0.8 : 0.56); tracked(c, r.en, lx + 33, y + 16, 1.8, 'left');
    if (r.note) { c.font = '600 9.5px ' + F_SANS; c.fillStyle = hexA(CREAM, 0.5); c.textAlign = 'right'; c.fillText(r.note, w - 46, y - 2); c.textAlign = 'left'; }
    if (i < rows.length - 1) line(c, lx + 28, y + 26, w - 46, y + 26, hexA(CREAM, 0.1), 1);
  }
  // culture line at the bottom of the legend
  c.font = '600 22px ' + F_KAI; c.fillStyle = CREAM; tracked(c, spec.line, lx, 486, 2.6, 'left');
  c.font = '700 8.5px ' + F_LATIN; c.fillStyle = hexA(ac, 0.8); tracked(c, 'RING CENTRAL · CHART No.01 · RA 04h 12m · 2187', lx, 506, 1.9, 'left');
  grain(c, w, h, 77 + spec.hall, 420, 0.045);
}

// ---------------------------------------------------------------- 5 · star-gate frieze (1700 x 140)
// R29 · the long lintel band above each hall's star gate: 47 m x 3.9 m on the far wall
// (r 570.5..617.5, y 2.55..6.45 in ring-interior.js). The band is asymmetric about the gate /
// clock axis (r 601): 16.5 m on the clock's high-r side and 30.5 m on its low-r side. The viewer
// in the hall sees left→right = −dir·r, so hall0 (dir +1, gold) has the short wing on the left
// and hall1 (dir −1, cyan) mirrors it. spec.axis = the gate axis in canvas px (597 / 1103).
// Painted at 36.2 px/m: title cap ≈ 1.3 m, poem ≈ 0.86 m.
function wingText(c, x, y, text, px, weight, fam, col, sp, align, maxW) {
  const p = maxW ? fitTracked(c, text, weight, px, fam, maxW, sp) : px;
  c.font = weight + ' ' + p + 'px ' + fam; c.fillStyle = col; c.textBaseline = 'alphabetic';
  return tracked(c, text, x, y, sp, align || 'left');
}
function starGateEmblem(c, cx, cy, R, ac, hi, cool) {
  softGlow(c, cx, cy, R * 1.7, ac, 0.2);
  // tilted orbit + a far moon
  c.save(); c.translate(cx, cy); c.rotate(-0.42);
  c.strokeStyle = hexA(ac, 0.32); c.lineWidth = Math.max(1, R * 0.03); c.beginPath(); c.ellipse(0, 0, R * 1.42, R * 0.42, 0, 0, TAU); c.stroke();
  fillCircle(c, R * 1.42 * Math.cos(0.8), R * 0.42 * Math.sin(0.8), Math.max(2, R * 0.07), ac);
  c.restore();
  // ring + ticks
  strokeCircle(c, cx, cy, R, ac, Math.max(2, R * 0.045));
  strokeCircle(c, cx, cy, R * 0.84, hexA(ac, 0.45), Math.max(1, R * 0.02));
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * TAU + 0.13, r0 = R * (i % 2 ? 0.9 : 0.94), r1 = R * 0.985;
    line(c, cx + Math.cos(a) * r0, cy + Math.sin(a) * r0, cx + Math.cos(a) * r1, cy + Math.sin(a) * r1, hexA(ac, i % 2 ? 0.4 : 0.75), Math.max(1, R * 0.022));
  }
  // the gate itself: two pylons + an arch, a star at the crown, a lit threshold and two steps
  const ax = R * 0.44, yb = cy + R * 0.5, ys = cy - R * 0.06, lw = Math.max(2.4, R * 0.085);
  c.lineCap = 'butt';
  line(c, cx - ax, yb, cx - ax, ys, hi, lw); line(c, cx + ax, yb, cx + ax, ys, hi, lw);
  c.beginPath(); c.arc(cx, ys, ax, Math.PI, TAU); c.strokeStyle = hi; c.lineWidth = lw; c.stroke();
  line(c, cx - R * 0.62, yb + R * 0.10, cx + R * 0.62, yb + R * 0.10, hexA(hi, 0.82), Math.max(1.4, R * 0.05));
  line(c, cx - R * 0.74, yb + R * 0.2, cx + R * 0.74, yb + R * 0.2, hexA(ac, 0.55), Math.max(1.2, R * 0.035));
  softGlow(c, cx, cy + R * 0.18, R * 0.52, cool ? CYAN : GOLD_HI, 0.34);
  star4(c, cx, ys - ax * 0.26, R * 0.36, '#fff6e2');
  fillCircle(c, cx, cy + R * 0.2, Math.max(1.6, R * 0.07), hi);
  sparkle(c, cx - R * 0.72, cy - R * 0.5, R * 0.14, hi); sparkle(c, cx + R * 0.7, cy + R * 0.34, R * 0.11, CREAM);
}
export function drawStarGateFrieze(c, w, h, spec) {
  const cool = !!spec.cool, ac = cool ? CYAN : GOLD, hi = cool ? CYAN : GOLD_HI;
  const g = c.createLinearGradient(0, 0, w, 0);
  if (cool) { g.addColorStop(0, '#07141c'); g.addColorStop(0.35, '#0d2933'); g.addColorStop(0.7, '#123741'); g.addColorStop(1, '#081820'); }
  else { g.addColorStop(0, '#081324'); g.addColorStop(0.35, '#11284a'); g.addColorStop(0.7, '#173154'); g.addColorStop(1, '#0a172c'); }
  c.fillStyle = g; c.fillRect(0, 0, w, h);
  softGlow(c, spec.axis, h / 2, 230, ac, 0.2);
  softGlow(c, cool ? 1330 : 370, h - 10, 280, cool ? '#2f9aa6' : '#c26a4e', 0.16);
  softGlow(c, cool ? 250 : 1450, 16, 230, cool ? '#2b7fa8' : '#5a78c8', 0.14);
  starField(c, w, h, 8200 + spec.hall * 41, 150, [CREAM, hi, '#bcd4ff'], 0.55, 1.2);
  // double border + brass corner brackets
  c.strokeStyle = hexA(ac, 0.7); c.lineWidth = 2; c.strokeRect(6, 6, w - 12, h - 12);
  c.strokeStyle = hexA(ac, 0.24); c.lineWidth = 1; c.strokeRect(12, 12, w - 24, h - 24);
  for (const [x, y, sx, sy] of [[6, 6, 1, 1], [w - 6, 6, -1, 1], [6, h - 6, 1, -1], [w - 6, h - 6, -1, -1]]) {
    line(c, x, y, x + 20 * sx, y, hi, 2.6); line(c, x, y, x, y + 12 * sy, hi, 2.6);
  }
  // gate emblem on the gate axis (directly under the clock disc)
  starGateEmblem(c, spec.axis, h / 2, 46, ac, hi, cool);
  // wings: hall0 = short wing left / long wing right; hall1 mirrored
  const shortL = spec.hall === 0;
  const longX0 = shortL ? spec.axis + 74 : 24, longX1 = shortL ? w - 24 : spec.axis - 74;
  const shortX0 = shortL ? 24 : spec.axis + 64, shortX1 = shortL ? spec.axis - 64 : w - 24;
  // ---- long wing: title + Latin + rule + poem
  const ts = 68, tsp = 10;
  c.font = '900 ' + ts + 'px ' + F_SERIF;
  const tw = trackedW(c, spec.titleCn, tsp);
  const xT = longX0 + 2;
  const tg = c.createLinearGradient(0, 20, 0, 88); tg.addColorStop(0, '#fff6e2'); tg.addColorStop(1, cool ? '#9fe8e0' : '#f0c977');
  c.save(); c.translate(2.5, 3); c.font = '900 ' + ts + 'px ' + F_SERIF; c.fillStyle = 'rgba(2,6,12,0.55)'; c.textBaseline = 'alphabetic'; tracked(c, spec.titleCn, xT, 80, tsp, 'left'); c.restore();
  c.font = '900 ' + ts + 'px ' + F_SERIF; c.fillStyle = tg; c.textBaseline = 'alphabetic'; tracked(c, spec.titleCn, xT, 77, tsp, 'left');
  wingText(c, xT + 3, 101, spec.titleEn, 14, '700', F_LATIN, ac, 5.6, 'left');
  const xD = xT + tw + 24;
  line(c, xD, 28, xD, 110, hexA(ac, 0.42), 1.2); diamond(c, xD, 69, 4, ac);
  const xP = xD + 24, pMax = longX1 - xP - 62;
  wingText(c, xP, 73, spec.line, 31, '600', F_KAI, CREAM, 3, 'left', pMax);
  wingText(c, xP + 1, 97, spec.lineEn, 10.5, '700', F_LATIN, hexA(ac, 0.88), 2.4, 'left', pMax);
  if (cool) { drawConst(c, 'crescent', longX1 - 34, 68, 27, hi, { alpha: 0.5 }); sparkle(c, longX1 - 12, 32, 5, CREAM); }
  else drawPlanet(c, longX1 - 34, 68, 20, false);
  // ---- short wing: what lies beyond the gate + a constellation at the outer end
  const cx0 = shortL ? 104 : shortX1 - 76, tx = shortL ? 170 : shortX0;
  drawConst(c, cool ? 'cloud' : 'whale', cx0, 70, cool ? 25 : 30, hi, { alpha: 0.62, lw: 1.2 });
  wingText(c, tx, 40, spec.kicker, 9.5, '700', F_LATIN, ac, 2.4, 'left');
  wingText(c, tx, 72, spec.beyondCn, 25, '700', F_SERIF, CREAM, 3.6, 'left');
  line(c, tx, 83, tx + 34, 83, hexA(ac, 0.7), 1.4);
  wingText(c, tx, 103, spec.beyond, 16.2, '500', F_SANS, hexA(CREAM, 0.86), 0.6, 'left');
  wingText(c, tx, 121, spec.beyondEn, 8.8, '700', F_LATIN, hexA(ac, 0.8), 2, 'left');
  grain(c, w, h, 133 + spec.hall * 7, 620, 0.045);
}

// ---------------------------------------------------------------- 6 · hub-lookout lintel (1080 x 99)
// R29 · 12 m x 1.1 m over each hall's hub-lookout opening (r 562.58, y 18.9..20.0), replacing the
// blank warm light band. Painted at 90 px/m: title cap ≈ 0.62 m, so it reads from the hall floor.
export function drawHubLookoutLintel(c, w, h, spec) {
  const cool = !!spec.cool, ac = cool ? CYAN : GOLD, hi = cool ? CYAN : GOLD_HI;
  const g = c.createLinearGradient(0, 0, w, 0);
  if (cool) { g.addColorStop(0, '#08202a'); g.addColorStop(0.4, '#0f313c'); g.addColorStop(1, '#081a22'); }
  else { g.addColorStop(0, '#0b1a30'); g.addColorStop(0.4, '#183354'); g.addColorStop(1, '#0a172b'); }
  c.fillStyle = g; c.fillRect(0, 0, w, h);
  softGlow(c, 54, h / 2, 110, ac, 0.24); softGlow(c, w - 90, h / 2, 130, cool ? '#2f9aa6' : '#c26a4e', 0.16);
  starField(c, w, h, 9100 + spec.hall * 29, 70, [CREAM, hi, '#bcd4ff'], 0.55, 1.1);
  c.strokeStyle = hexA(ac, 0.75); c.lineWidth = 2; c.strokeRect(5, 5, w - 10, h - 10);
  c.strokeStyle = hexA(ac, 0.26); c.lineWidth = 1; c.strokeRect(10, 10, w - 20, h - 20);
  for (const [x, y] of [[5, 5], [w - 5, 5], [5, h - 5], [w - 5, h - 5]]) diamond(c, x, y, 4, hi);
  // ring roundel
  ringEmblem(c, 50, h / 2, 35, ac, { orbit: false });
  // title
  c.font = '900 64px ' + F_SERIF;
  const tg = c.createLinearGradient(0, 14, 0, 74); tg.addColorStop(0, '#fff6e2'); tg.addColorStop(1, cool ? '#9fe8e0' : '#f0c977');
  c.save(); c.translate(2, 2.5); c.font = '900 64px ' + F_SERIF; c.fillStyle = 'rgba(2,6,12,0.55)'; c.textBaseline = 'alphabetic'; tracked(c, spec.titleCn, 102, 64, 8, 'left'); c.restore();
  c.font = '900 64px ' + F_SERIF; c.fillStyle = tg; c.textBaseline = 'alphabetic'; tracked(c, spec.titleCn, 102, 62, 8, 'left');
  wingText(c, 105, 84, spec.titleEn, 13, '700', F_LATIN, ac, 5.4, 'left');
  // divider + what this opening is
  const xD = 498;
  line(c, xD, 18, xD, 81, hexA(ac, 0.42), 1.2); diamond(c, xD, 49.5, 3.6, ac);
  wingText(c, xD + 22, 54, spec.noteCn, 27, '700', F_SERIF, CREAM, 3.2, 'left');
  wingText(c, xD + 23, 75, spec.noteEn, 10.5, '700', F_LATIN, hexA(ac, 0.88), 2.6, 'left');
  // right ornament: constellation + station micro mark
  drawConst(c, 'star', 842, 50, 24, hi, { alpha: 0.62, lw: 1.15 });
  line(c, 892, 20, 892, 79, hexA(ac, 0.32), 1);
  wingText(c, 912, 46, '环心站', 27, '700', F_SERIF, CREAM, 4, 'left');
  wingText(c, 913, 63, 'THE RING STATION', 8.6, '700', F_LATIN, ac, 2.2, 'left');
  wingText(c, 913, 78, 'ZONE 02 · LEVEL 2', 8.6, '700', F_LATIN, hexA(CREAM, 0.6), 2.2, 'left');
  sparkle(c, w - 26, 24, 5, hi); sparkle(c, 470, 22, 4, hi);
  grain(c, w, h, 207 + spec.hall, 300, 0.045);
}
// ---------------------------------------------------------------- content data (hall-indexed)
export const STATION_PLAQUES = [
  { hall: 0, cn: '环带主厅', en: 'THE RING CONCOURSE', letter: 'A', where: 'GRAND HALL', cool: false },
  { hall: 1, cn: '环带内街', en: 'THE RING ARCADE', letter: 'B', where: 'FREIGHT ARCADE', cool: true },
];
export const END_FRIEZES = [
  { hall: 0, titleCn: '星海长卷', titleEn: 'THE LONG VOYAGE', kicker: '环心站 · 后街尽头 · 星图长卷', line: '愿所有远行者，都能在环心找到归途。', lineEn: 'FOR EVERY WANDERER, A WAY HOME THROUGH THE HUB', cool: false },
  { hall: 1, titleCn: '千里同途', titleEn: 'ALL ROADS RETURN', kicker: '环心站 · 货运后街 · 星图长卷', line: '每一条远路，最后都绕回环心。', lineEn: 'EVERY LONG ROAD FINDS THE RING IN THE END', cool: true },
];
export const RING_CHARTS = [
  { hall: 0, titleCn: '环心全图', titleEn: 'CHART OF THE RING', cool: false, line: '一条环带，六条辐，一颗心。', legend: [
    { cn: '环带', en: 'THE RING BAND', note: 'R 600 m' }, { cn: '六辐', en: 'SIX SPOKES' }, { cn: '环心穹顶', en: 'THE HUB DOME' },
    { cn: '对接港', en: 'THE DOCK', note: '270°' }, { cn: '双长廊', en: 'THE TWO GALLERIES' }, { cn: '后街 · 你在这里', en: 'BACK STREET — YOU ARE HERE', hot: true },
  ] },
  { hall: 1, titleCn: '环带货运图', titleEn: 'THE FREIGHT CHART', cool: true, line: '货走千条路，心只一颗。', legend: [
    { cn: '环带', en: 'THE RING BAND', note: 'R 600 m' }, { cn: '六辐', en: 'SIX SPOKES' }, { cn: '环心穹顶', en: 'THE HUB DOME' },
    { cn: '对接港 · 货运月台', en: 'THE DOCK — FREIGHT DECK', note: '270°' }, { cn: '双长廊', en: 'THE TWO GALLERIES' }, { cn: '后街 · 你在这里', en: 'BACK STREET — YOU ARE HERE', hot: true },
  ] },
];
// R29 · star-gate lintels: axis = gate/clock axis in canvas px (hall0 short wing left → 597;
// hall1 mirrored → 1103); copy differs per hall (主厅 = departure, 内街 = homecoming).
export const STAR_GATE_FRIEZES = [
  { hall: 0, cool: false, axis: 597, titleCn: '环心站 · 星门', titleEn: 'THE STAR GATE', kicker: 'RING CENTRAL · GATE 03',
    line: '所有星路，都从这里启程。', lineEn: 'EVERY STAR-ROAD BEGINS HERE',
    beyondCn: '门后 · 后街四铺', beyond: '星图书店 · 环心咖啡 · 钟表铺 · 花房', beyondEn: 'FOUR SHOPS BEYOND THE GATE' },
  { hall: 1, cool: true, axis: 1103, titleCn: '环心站 · 星门', titleEn: 'THE STAR GATE', kicker: 'RING CENTRAL · FREIGHT GATE',
    line: '门后是归途，门前是星海。', lineEn: 'BEYOND THE GATE, THE WAY HOME',
    beyondCn: '门后 · 后街四铺', beyond: '调度室 · 热食摊 · 零件铺 · 织补铺', beyondEn: 'FOUR SHOPS BEYOND THE GATE' },
];
export const LOOKOUT_LINTELS = [
  { hall: 0, cool: false, titleCn: '环心观景台', titleEn: 'THE HUB LOOKOUT', noteCn: '上夹层 · 观景台入口', noteEn: 'UPPER MEZZANINE · ENTRANCE' },
  { hall: 1, cool: true, titleCn: '环心观景台', titleEn: 'THE HUB LOOKOUT', noteCn: '内街侧 · 观景台入口', noteEn: 'ARCADE SIDE · ENTRANCE' },
];
