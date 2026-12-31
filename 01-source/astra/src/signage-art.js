// signage-art.js — ASTRA · Canvas 2D signage / shop-window posters / star-chart plates
// Pure Canvas 2D drawing. No WebGL, no imports. Everything here is baked into two
// 2048x2048 atlases at boot (see signage.js) and mapped onto world-space quads.

export const F_SANS = "\"Noto Sans SC\",\"Microsoft YaHei\",\"PingFang SC\",\"Hiragino Sans GB\",sans-serif";
export const F_SERIF = "\"Noto Serif SC\",\"Songti SC\",\"SimSun\",\"STSong\",Georgia,serif";
export const F_LATIN = "\"Noto Sans\",\"Avenir Next\",\"Helvetica Neue\",Arial,sans-serif";
export const F_KAI = "\"KaiTi\",\"STKaiti\",\"Kaiti SC\",\"Noto Serif SC\",serif";

export function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// ---------------------------------------------------------------- palettes
export const TONES = {
  navy: { bg: "#1b2d46", bg2: "#243e5d", fg: "#f7edd6", sub: "#e9c98a", accent: "#f1c268", line: "rgba(247,237,214,0.55)", badge: "#e9714f", dark: false },
  cream: { bg: "#f5ecd6", bg2: "#eddfc0", fg: "#243246", sub: "#8a5a32", accent: "#d85f43", line: "rgba(36,50,70,0.5)", badge: "#1f7777", dark: true },
  coral: { bg: "#e46d4d", bg2: "#d65a3d", fg: "#fff5e2", sub: "#ffe0a8", accent: "#1d334d", line: "rgba(255,245,226,0.55)", badge: "#f4d27a", dark: false },
  teal: { bg: "#1e7072", bg2: "#165b60", fg: "#f8f0da", sub: "#f0cf8e", accent: "#f3c267", line: "rgba(248,240,218,0.55)", badge: "#e9714f", dark: false },
  gold: { bg: "#efc566", bg2: "#e7b450", fg: "#233040", sub: "#70451c", accent: "#1e6f70", line: "rgba(35,48,64,0.5)", badge: "#e36c4c", dark: true },
};

export function hexA(hex, a) {
  const n = parseInt(hex.slice(1), 16);
  return "rgba(" + ((n >> 16) & 255) + "," + ((n >> 8) & 255) + "," + (n & 255) + "," + a + ")";
}

// ---------------------------------------------------------------- tiny canvas helpers
function rr(c, x, y, w, h, r) {
  const q = Math.min(r, Math.abs(w) / 2, Math.abs(h) / 2);
  c.beginPath();
  c.moveTo(x + q, y);
  c.arcTo(x + w, y, x + w, y + h, q);
  c.arcTo(x + w, y + h, x, y + h, q);
  c.arcTo(x, y + h, x, y, q);
  c.arcTo(x, y, x + w, y, q);
  c.closePath();
}
export function fillRR(c, x, y, w, h, r, fill) { rr(c, x, y, w, h, r); c.fillStyle = fill; c.fill(); }
export function strokeRR(c, x, y, w, h, r, stroke, lw) { rr(c, x, y, w, h, r); c.strokeStyle = stroke; c.lineWidth = lw; c.stroke(); }
export function fillCircle(c, x, y, r, fill) { c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.fillStyle = fill; c.fill(); }
export function strokeCircle(c, x, y, r, stroke, lw) { c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.strokeStyle = stroke; c.lineWidth = lw; c.stroke(); }
export function fillEllipse(c, x, y, rx, ry, fill) { c.beginPath(); c.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2); c.fillStyle = fill; c.fill(); }
export function poly(c, pts, fill) {
  c.beginPath();
  pts.forEach((p, i) => { if (i === 0) c.moveTo(p[0], p[1]); else c.lineTo(p[0], p[1]); });
  c.closePath(); if (fill) { c.fillStyle = fill; c.fill(); }
}
export function strokePts(c, pts, stroke, lw, close) {
  c.beginPath();
  pts.forEach((p, i) => { if (i === 0) c.moveTo(p[0], p[1]); else c.lineTo(p[0], p[1]); });
  if (close) c.closePath();
  c.strokeStyle = stroke; c.lineWidth = lw; c.lineJoin = "round"; c.lineCap = "round"; c.stroke();
}
export function line(c, x1, y1, x2, y2, stroke, lw) { c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.strokeStyle = stroke; c.lineWidth = lw; c.lineCap = "round"; c.stroke(); }
export function sparkle(c, x, y, r, fill) {
  c.beginPath();
  c.moveTo(x, y - r); c.quadraticCurveTo(x + r * 0.18, y - r * 0.18, x + r, y);
  c.quadraticCurveTo(x + r * 0.18, y + r * 0.18, x, y + r);
  c.quadraticCurveTo(x - r * 0.18, y + r * 0.18, x - r, y);
  c.quadraticCurveTo(x - r * 0.18, y - r * 0.18, x, y - r);
  c.closePath(); c.fillStyle = fill; c.fill();
}
export function tracked(c, text, x, y, spacing, align) {
  const chars = Array.from(text);
  const widths = chars.map((ch) => c.measureText(ch).width);
  const total = widths.reduce((a, b) => a + b, 0) + spacing * Math.max(0, chars.length - 1);
  let cur = align === "center" ? x - total / 2 : align === "right" ? x - total : x;
  const old = c.textAlign; c.textAlign = "left";
  for (let i = 0; i < chars.length; i++) { c.fillText(chars[i], cur, y); cur += widths[i] + spacing; }
  c.textAlign = old;
  return total;
}
export function txt(c, text, x, y, font, color, align, baseline) {
  c.font = font; c.fillStyle = color; c.textAlign = align || "left"; c.textBaseline = baseline || "alphabetic";
  c.fillText(text, x, y);
}
export function grain(c, w, h, seed, n, alpha) {
  const r = rng(seed);
  for (let i = 0; i < n; i++) {
    c.globalAlpha = alpha * (0.35 + r() * 0.65);
    c.fillStyle = r() > 0.5 ? "#ffffff" : "#000000";
    const s = 0.6 + r() * 1.6;
    c.fillRect(r() * w, r() * h, s, s);
  }
  c.globalAlpha = 1;
}
export function softGlow(c, x, y, r, color, a) {
  const g = c.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, hexA(color, a)); g.addColorStop(0.6, hexA(color, a * 0.35)); g.addColorStop(1, hexA(color, 0));
  c.fillStyle = g; c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.fill();
}

// ---------------------------------------------------------------- glyphs (unit box, centred)
// Every glyph draws inside about [-1,1] with three colours: c1 main, c2 secondary, c3 accent.
const GLYPHS = {
  book(c, P) {
    poly(c, [[-1.05, -0.68], [0, -0.45], [1.05, -0.68], [1.05, 0.62], [0, 0.86], [-1.05, 0.62]], P[1]);
    poly(c, [[-0.92, -0.55], [-0.03, -0.33], [-0.03, 0.68], [-0.92, 0.48]], P[0]);
    poly(c, [[0.92, -0.55], [0.03, -0.33], [0.03, 0.68], [0.92, 0.48]], P[0]);
    poly(c, [[-0.05, -0.36], [0.05, -0.34], [0.05, 0.8], [-0.05, 0.8]], P[1]);
    for (let i = 0; i < 3; i++) {
      line(c, -0.8, -0.14 + i * 0.2, -0.18, 0.0 + i * 0.2, hexA(P[0] === "#f7edd6" ? "#243246" : "#f7edd6", 0.55), 0.045);
      line(c, 0.18, 0.0 + i * 0.2, 0.8, -0.14 + i * 0.2, hexA(P[0] === "#f7edd6" ? "#243246" : "#f7edd6", 0.55), 0.045);
    }
    poly(c, [[0.58, -0.63], [0.76, -0.65], [0.76, -0.2], [0.67, -0.29], [0.58, -0.2]], P[2]);
  },
  tea(c, P) {
    fillEllipse(c, 0, 0.22, 0.62, 0.44, P[0]);
    fillEllipse(c, 0, -0.2, 0.35, 0.11, P[1]);
    fillCircle(c, 0, -0.36, 0.085, P[1]);
    poly(c, [[-0.52, 0.04], [-0.98, -0.14], [-1.04, -0.3], [-0.82, -0.22], [-0.56, 0.2]], P[0]);
    c.beginPath(); c.arc(0.6, 0.12, 0.36, -1.15, 1.25); c.strokeStyle = P[1]; c.lineWidth = 0.13; c.lineCap = "round"; c.stroke();
    c.beginPath(); c.moveTo(-0.65, 0.3); c.bezierCurveTo(-0.55, 0.18, -0.76, 0.1, -0.64, 0.0); c.strokeStyle = P[2]; c.lineWidth = 0.055; c.stroke();
    fillEllipse(c, 0.63, 0.58, 0.3, 0.17, P[1]);
    c.beginPath(); c.arc(0.95, 0.55, 0.16, -1.2, 1.2); c.strokeStyle = P[1]; c.lineWidth = 0.1; c.stroke();
    fillEllipse(c, 0.63, 0.78, 0.43, 0.07, P[2]);
    fillEllipse(c, 0.63, 0.57, 0.2, 0.1, P[0]);
    for (let i = 0; i < 2; i++) { c.beginPath(); c.moveTo(0.55 + i * 0.14, 0.42); c.bezierCurveTo(0.48 + i * 0.14, 0.32, 0.66 + i * 0.14, 0.26, 0.58 + i * 0.14, 0.16); c.strokeStyle = hexA(P[0] === "#f7edd6" ? "#ffffff" : "#243246", 0.5); c.lineWidth = 0.04; c.stroke(); }
  },
  coffee(c, P) {
    fillEllipse(c, 0, 0.46, 0.82, 0.13, P[1]);
    poly(c, [[-0.62, -0.28], [0.62, -0.28], [0.48, 0.42], [-0.48, 0.42]], P[0]);
    fillEllipse(c, 0, -0.28, 0.62, 0.14, P[1]);
    fillEllipse(c, 0, -0.27, 0.5, 0.09, "#4a2c1c");
    c.beginPath(); c.arc(0.68, 0.02, 0.27, -1.25, 1.25); c.strokeStyle = P[0]; c.lineWidth = 0.13; c.lineCap = "round"; c.stroke();
    for (let i = 0; i < 3; i++) { c.beginPath(); c.moveTo(-0.3 + i * 0.3, -0.52); c.bezierCurveTo(-0.42 + i * 0.3, -0.72, -0.18 + i * 0.3, -0.82, -0.28 + i * 0.3, -1.04); c.strokeStyle = P[2]; c.lineWidth = 0.06; c.lineCap = "round"; c.stroke(); }
  },
  bread(c, P) {
    c.save(); c.rotate(-0.5); fillRR(c, -1.0, -0.95, 0.34, 1.55, 0.17, P[1]); for (let i = 0; i < 4; i++) line(c, -0.95, -0.7 + i * 0.32, -0.72, -0.78 + i * 0.32, P[2], 0.07); c.restore();
    fillEllipse(c, 0.08, 0.32, 0.82, 0.5, P[0]);
    c.beginPath(); c.ellipse(0.08, 0.32, 0.6, 0.32, 0, Math.PI * 1.03, Math.PI * 1.97); c.strokeStyle = hexA(P[0] === "#f7edd6" ? "#243246" : "#f7edd6", 0.4); c.lineWidth = 0.06; c.stroke();
    for (let i = 0; i < 3; i++) { c.beginPath(); c.moveTo(-0.34 + i * 0.34, 0.06); c.quadraticCurveTo(-0.26 + i * 0.34, 0.24, -0.38 + i * 0.34, 0.34); c.strokeStyle = P[2]; c.lineWidth = 0.075; c.lineCap = "round"; c.stroke(); }
    fillEllipse(c, 0.72, 0.78, 0.28, 0.2, P[1]);
    sparkle(c, -0.7, -0.4, 0.15, P[2]);
  },
  record(c, P) {
    c.save(); c.translate(-0.5, -0.32); c.rotate(-0.08); fillRR(c, -0.42, -0.55, 0.95, 1.25, 0.06, P[1]); strokeRR(c, -0.34, -0.47, 0.79, 1.09, 0.04, P[2], 0.035); sparkle(c, 0.05, -0.05, 0.18, P[2]); fillCircle(c, 0.05, 0.28, 0.09, P[0]); c.restore();
    fillCircle(c, 0.28, 0.12, 0.78, P[0]);
    for (const r of [0.66, 0.55, 0.44]) strokeCircle(c, 0.28, 0.12, r, hexA(P[1], 0.38), 0.035);
    fillCircle(c, 0.28, 0.12, 0.26, P[2]);
    strokeCircle(c, 0.28, 0.12, 0.26, hexA(P[1], 0.7), 0.04);
    fillCircle(c, 0.28, 0.12, 0.06, P[1]);
    c.beginPath(); c.arc(0.28, 0.12, 0.7, -2.5, -1.7); c.strokeStyle = hexA(P[2], 0.8); c.lineWidth = 0.05; c.stroke();
  },
  camera(c, P) {
    fillRR(c, -0.95, -0.5, 1.9, 1.22, 0.17, P[0]);
    fillRR(c, -0.45, -0.72, 0.66, 0.32, 0.08, P[1]);
    fillRR(c, 0.44, -0.66, 0.42, 0.22, 0.06, P[1]);
    fillCircle(c, 0, 0.08, 0.5, P[1]);
    fillCircle(c, 0, 0.08, 0.37, P[0]);
    fillCircle(c, 0, 0.08, 0.24, P[2]);
    fillCircle(c, -0.11, -0.03, 0.09, hexA("#ffffff", 0.8));
    fillRR(c, -0.78, -0.35, 0.24, 0.11, 0.03, P[2]);
    fillCircle(c, 0.64, -0.62, 0.08, P[2]);
    fillCircle(c, -0.7, 0.44, 0.07, hexA(P[1], 0.8));
  },
  needle(c, P) {
    poly(c, [[-0.95, -0.7], [-0.12, 0.04], [-0.3, 0.2], [-1.05, -0.42]], P[0]);
    poly(c, [[0.95, -0.7], [0.12, 0.04], [0.3, 0.2], [1.05, -0.42]], P[1]);
    fillCircle(c, 0, 0.1, 0.09, P[2]);
    strokeCircle(c, -0.42, 0.62, 0.25, P[0], 0.13);
    strokeCircle(c, 0.42, 0.62, 0.25, P[1], 0.13);
    c.beginPath(); c.moveTo(0.1, 0.16); c.bezierCurveTo(0.55, 0.35, 0.1, 0.7, 0.55, 0.82); c.strokeStyle = P[2]; c.lineWidth = 0.055; c.stroke();
  },
  thread(c, P) {
    fillRR(c, -0.42, -0.52, 0.84, 1.1, 0.1, P[1]);
    for (let i = 0; i < 6; i++) line(c, -0.42, -0.36 + i * 0.16, 0.42, -0.42 + i * 0.16, P[0], 0.06);
    fillEllipse(c, 0, -0.56, 0.56, 0.15, P[2]);
    fillEllipse(c, 0, 0.62, 0.56, 0.15, P[2]);
    fillEllipse(c, 0, -0.56, 0.2, 0.05, P[0]);
    c.beginPath(); c.moveTo(0.42, 0.05); c.bezierCurveTo(0.95, 0.1, 0.5, 0.62, 1.0, 0.5); c.strokeStyle = P[0]; c.lineWidth = 0.06; c.lineCap = "round"; c.stroke();
    c.save(); c.translate(0.62, -0.55); c.rotate(0.55); line(c, -0.4, 0, 0.45, 0, P[0], 0.07); c.beginPath(); c.arc(-0.42, 0, 0.07, 0, Math.PI * 2); c.strokeStyle = P[0]; c.lineWidth = 0.06; c.stroke(); c.restore();
  },
  crate(c, P) {
    line(c, -1.0, 0.72, 1.0, 0.72, P[2], 0.1);
    fillRR(c, -0.86, -0.5, 0.46, 1.2, 0.1, P[1]); fillRR(c, -0.72, -0.75, 0.18, 0.3, 0.05, P[1]); fillRR(c, -0.84, 0.02, 0.42, 0.3, 0.04, P[0]);
    fillRR(c, -0.26, -0.12, 0.52, 0.82, 0.12, P[0]); fillRR(c, -0.26, -0.28, 0.52, 0.16, 0.06, P[2]); fillEllipse(c, 0, 0.26, 0.16, 0.16, P[2]);
    fillRR(c, 0.42, -0.68, 0.36, 1.38, 0.12, P[2]); fillRR(c, 0.52, -0.92, 0.16, 0.3, 0.05, P[2]); fillRR(c, 0.42, -0.15, 0.36, 0.34, 0.03, P[0]);
    sparkle(c, -0.38, -0.86, 0.14, P[2]);
  },
  candy(c, P) {
    poly(c, [[-0.46, -0.3], [-0.98, -0.58], [-0.88, 0.0], [-0.98, 0.58], [-0.46, 0.3]], P[1]);
    poly(c, [[0.46, -0.3], [0.98, -0.58], [0.88, 0.0], [0.98, 0.58], [0.46, 0.3]], P[1]);
    fillRR(c, -0.52, -0.36, 1.04, 0.72, 0.3, P[0]);
    for (let i = 0; i < 3; i++) { c.beginPath(); c.moveTo(-0.26 + i * 0.26, -0.34); c.quadraticCurveTo(-0.4 + i * 0.26, 0, -0.26 + i * 0.26, 0.34); c.strokeStyle = P[2]; c.lineWidth = 0.07; c.stroke(); }
    sparkle(c, 0.82, -0.82, 0.13, P[2]); sparkle(c, -0.86, 0.84, 0.1, P[2]);
    fillCircle(c, 0.9, 0.72, 0.1, P[2]); fillCircle(c, -0.86, -0.8, 0.07, P[0]);
  },
  icecream(c, P) {
    poly(c, [[-0.46, 0.02], [0.46, 0.02], [0.02, 1.05]], P[1]);
    line(c, -0.3, 0.2, 0.28, 0.28, P[2], 0.05); line(c, -0.18, 0.48, 0.2, 0.5, P[2], 0.05); line(c, -0.06, 0.74, 0.12, 0.72, P[2], 0.05);
    fillCircle(c, -0.3, -0.24, 0.37, P[0]); fillCircle(c, 0.3, -0.22, 0.36, P[1]); fillCircle(c, 0.0, -0.62, 0.4, P[0]);
    fillCircle(c, 0.0, -1.04, 0.11, P[2]); c.beginPath(); c.moveTo(0.0, -1.14); c.quadraticCurveTo(0.16, -1.32, 0.3, -1.2); c.strokeStyle = P[2]; c.lineWidth = 0.055; c.stroke();
    sparkle(c, 0.92, -0.6, 0.14, P[2]); sparkle(c, -0.92, 0.2, 0.1, P[0]);
  },
  bowl(c, P) {
    c.beginPath(); c.moveTo(-0.98, 0.08); c.quadraticCurveTo(-0.92, 0.82, 0, 0.86); c.quadraticCurveTo(0.92, 0.82, 0.98, 0.08); c.closePath(); c.fillStyle = P[0]; c.fill();
    fillEllipse(c, 0, 0.08, 0.96, 0.2, P[1]);
    fillEllipse(c, 0, 0.08, 0.8, 0.13, P[2]);
    for (let i = 0; i < 4; i++) { c.beginPath(); c.moveTo(-0.55 + i * 0.28, 0.04); c.quadraticCurveTo(-0.66 + i * 0.28, -0.14, -0.5 + i * 0.28, -0.28); c.strokeStyle = P[2]; c.lineWidth = 0.07; c.lineCap = "round"; c.stroke(); }
    c.save(); c.translate(0.5, -0.42); c.rotate(0.45); line(c, -0.9, 0, 0.4, 0, P[1], 0.07); line(c, -0.86, 0.16, 0.36, 0.16, P[1], 0.07); c.restore();
    for (let i = 0; i < 3; i++) { c.beginPath(); c.moveTo(-0.3 + i * 0.28, -0.34); c.bezierCurveTo(-0.42 + i * 0.28, -0.55, -0.18 + i * 0.28, -0.65, -0.3 + i * 0.28, -0.88); c.strokeStyle = hexA(P[0], 0.6); c.lineWidth = 0.06; c.lineCap = "round"; c.stroke(); }
    fillEllipse(c, -0.28, 0.0, 0.22, 0.11, P[1]);
    fillCircle(c, -0.28, -0.02, 0.07, P[2]);
  },
  pencil(c, P) {
    fillRR(c, -0.9, -0.4, 0.98, 1.16, 0.09, P[1]);
    for (let i = 0; i < 4; i++) { fillCircle(c, -0.82, -0.28 + i * 0.26, 0.07, P[2]); line(c, -0.68, -0.22 + i * 0.26, 0.0, -0.22 + i * 0.26, hexA(P[0], 0.4), 0.035); }
    fillRR(c, 0.22, -0.82, 0.26, 1.3, 0.04, P[2]);
    fillRR(c, 0.22, 0.48, 0.26, 0.12, 0.02, P[0]);
    poly(c, [[0.22, 0.6], [0.48, 0.6], [0.35, 0.95]], P[0]);
    poly(c, [[0.31, 0.84], [0.39, 0.84], [0.35, 0.95]], P[1]);
    fillRR(c, 0.22, -0.86, 0.26, 0.12, 0.04, P[1]);
    c.beginPath(); c.moveTo(-0.72, 0.52); c.bezierCurveTo(-1.0, 0.6, -0.7, 0.92, -0.92, 1.02); c.strokeStyle = P[0]; c.lineWidth = 0.055; c.stroke();
  },
  suitcase(c, P) {
    fillRR(c, -0.9, -0.38, 1.8, 1.08, 0.18, P[0]);
    strokeRR(c, -0.32, -0.7, 0.64, 0.42, 0.16, P[1], 0.11);
    fillRR(c, -0.56, -0.38, 0.16, 1.08, 0.04, P[1]); fillRR(c, 0.4, -0.38, 0.16, 1.08, 0.04, P[1]);
    fillCircle(c, -0.22, 0.1, 0.17, P[2]); fillCircle(c, -0.22, 0.1, 0.07, P[0]);
    fillRR(c, 0.06, -0.08, 0.5, 0.36, 0.05, P[1]); line(c, 0.12, 0.02, 0.5, 0.02, P[0], 0.035); line(c, 0.12, 0.14, 0.4, 0.14, P[0], 0.035);
    sparkle(c, 0.72, 0.38, 0.15, P[2]);
    c.beginPath(); c.moveTo(-1.05, 0.86); c.bezierCurveTo(-0.8, 0.56, -0.52, 0.86, -0.3, 0.72); c.strokeStyle = P[1]; c.lineWidth = 0.06; c.stroke();
  },
  flower(c, P) {
    fillRR(c, -0.34, 0.18, 0.68, 0.78, 0.14, P[1]); fillRR(c, -0.44, 0.1, 0.88, 0.16, 0.08, P[2]);
    const stems = [[0.0, 0.16, 0.0, -0.5], [-0.34, 0.16, -0.58, -0.34], [0.34, 0.16, 0.58, -0.34]];
    for (const s of stems) { c.beginPath(); c.moveTo(s[0], s[1]); c.quadraticCurveTo((s[0] + s[2]) / 2 + 0.1, (s[1] + s[3]) / 2, s[2], s[3]); c.strokeStyle = P[0]; c.lineWidth = 0.07; c.stroke(); }
    fillEllipse(c, -0.3, -0.02, 0.22, 0.09, P[0]); fillEllipse(c, 0.32, 0.04, 0.2, 0.085, P[0]);
    const bloom = (x, y, r, col, cen) => { for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2; fillCircle(c, x + Math.cos(a) * r * 0.62, y + Math.sin(a) * r * 0.62, r * 0.42, col); } fillCircle(c, x, y, r * 0.34, cen); };
    bloom(0.0, -0.66, 0.4, P[0], P[2]); bloom(-0.62, -0.46, 0.3, P[2], P[1]); bloom(0.62, -0.46, 0.3, P[1], P[2]);
    sparkle(c, -0.9, -0.86, 0.11, P[2]); sparkle(c, 0.9, -0.9, 0.09, P[0]);
  },
  rocket(c, P) {
    c.beginPath(); c.moveTo(0.0, -1.05); c.quadraticCurveTo(0.36, -0.66, 0.34, -0.36); c.lineTo(0.34, 0.46); c.lineTo(-0.34, 0.46); c.lineTo(-0.34, -0.36); c.quadraticCurveTo(-0.36, -0.66, 0.0, -1.05); c.closePath(); c.fillStyle = P[0]; c.fill();
    poly(c, [[-0.34, 0.14], [-0.8, 0.62], [-0.34, 0.56]], P[1]); poly(c, [[0.34, 0.14], [0.8, 0.62], [0.34, 0.56]], P[1]);
    poly(c, [[-0.2, 0.46], [0.0, 0.98], [0.2, 0.46]], P[2]); poly(c, [[-0.09, 0.46], [0.0, 0.72], [0.09, 0.46]], P[1]);
    fillCircle(c, 0.0, -0.22, 0.16, P[2]); fillCircle(c, 0.0, -0.22, 0.1, P[0]); fillCircle(c, -0.03, -0.25, 0.035, hexA("#ffffff", 0.8));
    line(c, -0.34, 0.22, 0.34, 0.22, P[2], 0.06);
    sparkle(c, 0.86, -0.7, 0.11, P[2]); sparkle(c, -0.88, -0.16, 0.09, P[2]); sparkle(c, 0.72, 0.86, 0.08, P[0]);
  },
  clock(c, P) {
    fillCircle(c, 0, -0.8, 0.11, P[1]); fillRR(c, -0.12, -0.88, 0.24, 0.2, 0.05, P[1]);
    fillCircle(c, 0, 0.06, 0.86, P[1]); fillCircle(c, 0, 0.06, 0.7, P[0]);
    for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; const r0 = i % 3 === 0 ? 0.52 : 0.58; line(c, Math.cos(a) * r0, 0.06 + Math.sin(a) * r0, Math.cos(a) * 0.64, 0.06 + Math.sin(a) * 0.64, P[2], i % 3 === 0 ? 0.06 : 0.035); }
    line(c, 0, 0.06, 0, -0.38, P[2], 0.075); line(c, 0, 0.06, 0.36, 0.26, P[2], 0.075); fillCircle(c, 0, 0.06, 0.08, P[1]);
    sparkle(c, 0.74, -0.64, 0.12, P[2]);
  },
  gear(c, P) {
    for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2; c.save(); c.rotate(a); fillRR(c, -0.15, -1.0, 0.3, 0.33, 0.06, P[0]); c.restore(); }
    fillCircle(c, 0, 0, 0.74, P[0]); fillCircle(c, 0, 0, 0.47, P[1]); fillCircle(c, 0, 0, 0.28, P[0]); fillCircle(c, 0, 0, 0.14, P[2]);
    strokeCircle(c, 0, 0, 0.6, hexA(P[1], 0.5), 0.045);
  },
  radio(c, P) {
    line(c, 0.6, -0.5, 0.98, -1.02, P[1], 0.065); fillCircle(c, 0.98, -1.04, 0.075, P[2]);
    fillRR(c, -0.95, -0.5, 1.86, 1.24, 0.14, P[0]);
    fillCircle(c, -0.42, 0.12, 0.36, P[2]); fillCircle(c, -0.42, 0.12, 0.25, P[1]); fillCircle(c, -0.42, 0.12, 0.11, P[0]);
    fillCircle(c, 0.36, -0.16, 0.2, P[1]); fillCircle(c, 0.36, -0.16, 0.13, P[2]); line(c, 0.36, -0.16, 0.46, -0.28, P[0], 0.045);
    for (let i = 0; i < 3; i++) fillRR(c, 0.16 + i * 0.2, 0.2, 0.13, 0.16, 0.04, P[2]);
    for (let i = 0; i < 2; i++) { c.beginPath(); c.arc(0.98, -1.04, 0.26 + i * 0.2, -1.25, -0.35); c.strokeStyle = P[2]; c.lineWidth = 0.055; c.stroke(); }
  },
};

export function glyph(c, kind, cx, cy, s, P) {
  const fn = GLYPHS[kind];
  if (!fn) return;
  c.save(); c.translate(cx, cy); c.scale(s, s); c.lineJoin = "round"; c.lineCap = "round";
  fn(c, P);
  c.restore();
}

// ---------------------------------------------------------------- sign boards
// Hall signs: 768x100 (6.2m x 0.8m); arcade signs: 768x120 (8.96m x 1.4m).
export function drawSign(c, w, h, spec) {
  const T = TONES[spec.tone] || TONES.navy;
  const g = c.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0, T.bg); g.addColorStop(0.55, T.bg2); g.addColorStop(1, T.bg);
  c.fillStyle = g; c.fillRect(0, 0, w, h);
  // faint diagonal sheen
  c.save(); c.globalAlpha = 0.07; c.fillStyle = "#ffffff"; c.beginPath(); c.moveTo(0, 0); c.lineTo(w * 0.42, 0); c.lineTo(w * 0.28, h); c.lineTo(0, h); c.closePath(); c.fill(); c.restore();
  // frame lines
  strokeRR(c, 6, 6, w - 12, h - 12, 8, T.line, 1.6);
  c.globalAlpha = 0.35; strokeRR(c, 12, 12, w - 24, h - 24, 6, T.line, 1); c.globalAlpha = 1;
  // emblem disc
  const er = Math.min(h * 0.38, 44); const ex = 30 + er + 6; const ey = h / 2;
  fillCircle(c, ex, ey, er + 3, T.fg);
  fillCircle(c, ex, ey, er, "#1c2e46");
  strokeCircle(c, ex, ey, er - 5, T.accent, 1.6);
  glyph(c, spec.icon, ex, ey, er * 0.56, ["#f7edd6", "#f0c56a", "#e9714f"]);
  // title block
  const cnSize = Math.round(h * 0.53);
  const tx = ex + er + 20;
  txt(c, spec.cn, tx, h * 0.57, "900 " + cnSize + "px " + F_SANS, T.fg, "left");
  c.font = "700 " + Math.round(h * 0.135) + "px " + F_LATIN;
  c.fillStyle = T.sub; tracked(c, spec.en, tx + 2, h * 0.82, Math.max(1.5, h * 0.026), "left");
  // right block
  const rx = w - 174;
  line(c, rx - 22, 18, rx - 22, h - 18, T.line, 1.2);
  c.globalAlpha = 0.7; txt(c, "No.", rx, h * 0.36, "600 " + Math.round(h * 0.12) + "px " + F_LATIN, T.sub, "left"); c.globalAlpha = 1;
  txt(c, spec.no, rx + 26, h * 0.58, "700 " + Math.round(h * 0.35) + "px " + F_SERIF, spec.tone === "coral" || spec.tone === "navy" || spec.tone === "teal" ? T.accent : T.fg, "left");
  c.font = "600 " + Math.round(h * 0.115) + "px " + F_SANS; c.fillStyle = T.sub; tracked(c, spec.where, rx, h * 0.82, 1.6, "left");
  // corner sparkles
  sparkle(c, w - 28, 26, 8, T.accent); sparkle(c, w - 48, 36, 4.5, T.sub);
  grain(c, w, h, spec.seed || 7, 140, 0.06);
  if (spec.darken) { c.fillStyle = "rgba(0,0,0," + spec.darken + ")"; c.fillRect(0, 0, w, h); }
}

// ---------------------------------------------------------------- window posters (448x496)
const GLYPH_COL = {
  navy: ["#f7edd6", "#f0c56a", "#e9714f"],
  cream: ["#22364e", "#c98b3e", "#d85f43"],
  coral: ["#fff5e2", "#ffe0a8", "#1d334d"],
  teal: ["#f8f0da", "#f0cf8e", "#f3c267"],
  gold: ["#233040", "#f7edd6", "#e36c4c"],
};

export function drawPoster(c, w, h, spec, idx) {
  const T = TONES[spec.tone] || TONES.cream;
  const r = rng((spec.seed || 11) + idx * 37);
  // background wash
  const g = c.createLinearGradient(0, 0, w, h);
  g.addColorStop(0, T.bg); g.addColorStop(1, T.bg2);
  c.fillStyle = g; c.fillRect(0, 0, w, h);
  // decorative pattern behind everything
  c.save();
  if (idx % 3 === 0) {
    for (let i = 0; i < 26; i++) sparkle(c, r() * w, r() * h * 0.9, 2 + r() * 5, hexA(T.fg, 0.10 + r() * 0.08));
  } else if (idx % 3 === 1) {
    c.strokeStyle = hexA(T.fg, 0.09); c.lineWidth = 1;
    for (let i = -6; i < 22; i++) { c.beginPath(); c.moveTo(i * 42, 0); c.lineTo(i * 42 + h * 0.5, h); c.stroke(); }
  } else {
    c.fillStyle = hexA(T.fg, 0.07);
    for (let y = 0; y < h; y += 24) for (let x = (y / 24 % 2) * 12; x < w; x += 24) { c.beginPath(); c.arc(x, y, 2.2, 0, Math.PI * 2); c.fill(); }
  }
  c.restore();
  // frame
  c.strokeStyle = hexA(T.fg, 0.75); c.lineWidth = 2; c.strokeRect(14, 14, w - 28, h - 28);
  c.strokeStyle = T.line; c.lineWidth = 1; c.strokeRect(20, 20, w - 40, h - 40);
  // corner ticks
  for (const [cx, cy, sx, sy] of [[20, 20, 1, 1], [w - 20, 20, -1, 1], [20, h - 20, 1, -1], [w - 20, h - 20, -1, -1]]) {
    line(c, cx, cy, cx + 14 * sx, cy, T.accent, 2.5); line(c, cx, cy, cx, cy + 14 * sy, T.accent, 2.5);
  }
  // header
  c.font = "700 11px " + F_SANS; c.fillStyle = T.sub; tracked(c, spec.kicker, 32, 42, 1.2, "left");
  c.font = "600 10px " + F_LATIN; c.fillStyle = hexA(T.fg, 0.7); tracked(c, "EST. 2187", w - 32, 42, 1.6, "right");
  // title
  const cnSize = spec.cn.length >= 5 ? 52 : 60;
  txt(c, spec.cn, 30, 108, "900 " + cnSize + "px " + F_SANS, T.fg, "left");
  c.font = "700 12.5px " + F_LATIN; c.fillStyle = T.sub; tracked(c, spec.en, 33, 132, 2.4, "left");
  line(c, 30, 146, w - 30, 146, T.line, 1.4);
  sparkle(c, w - 44, 94, 13, T.accent); sparkle(c, w - 65, 114, 6, T.sub);
  // illustration disc + rings
  const iy = 272;
  fillCircle(c, w / 2, iy, 104, hexA(T.accent, T.dark ? 0.22 : 0.9));
  strokeCircle(c, w / 2, iy, 112, hexA(T.fg, 0.35), 1.4);
  strokeCircle(c, w / 2, iy, 122, hexA(T.fg, 0.16), 1);
  sparkle(c, 68, 192, 9, T.accent); sparkle(c, w - 62, 352, 8, T.fg); sparkle(c, w - 86, 196, 5, T.accent); sparkle(c, 80, 356, 5, T.sub);
  glyph(c, spec.icon, w / 2, iy, 74, GLYPH_COL[spec.tone] || GLYPH_COL.cream);
  // seal
  if (spec.seal) {
    c.save(); c.translate(w - 56, 206); c.rotate(0.2); fillCircle(c, 0, 0, 27, T.badge); strokeCircle(c, 0, 0, 23, hexA(T.dark ? "#243246" : "#fff5e2", 0.6), 1.2);
    txt(c, spec.seal, 0, 5, "900 16px " + F_SANS, T.dark ? "#243246" : "#fff5e2", "center"); c.restore();
  }
  // tagline
  txt(c, spec.tagline, 30, 412, "700 21px " + F_SANS, T.fg, "left");
  // pills
  let px = 30; const py = 428;
  c.font = "600 12.5px " + F_SANS;
  for (let i = 0; i < Math.min(2, spec.pills.length); i++) {
    const label = spec.pills[i];
    const tw = c.measureText(label).width + 20;
    fillRR(c, px, py, tw, 26, 13, i === 0 ? T.fg : hexA(T.fg, 0.16));
    txt(c, label, px + 10, py + 17.5, "600 12.5px " + F_SANS, i === 0 ? (T.dark ? T.bg : "#1b2d46") : T.fg, "left");
    px += tw + 8;
  }
  // footer
  line(c, 30, 466, w - 30, 466, T.line, 1);
  c.font = "600 9.5px " + F_LATIN; c.fillStyle = hexA(T.fg, 0.78); tracked(c, spec.hours, 30, 480, 1.2, "left");
  // tiny barcode at right
  { const rr2 = rng(200 + idx); let bx = w - 78; for (let i = 0; i < 18; i++) { const bw = 1 + Math.floor(rr2() * 2.2); c.fillStyle = hexA(T.fg, 0.7); c.fillRect(bx, 470, bw, 10); bx += bw + 1.4; } }
  grain(c, w, h, (spec.seed || 3) + 90, 520, 0.07);
}

// ---------------------------------------------------------------- star-chart plates (128x576)
const PLATE_BG = ["#1c3b59", "#1f4058", "#1b3f45", "#26334f", "#1c3d55"];
const CONSTELLATIONS = {
  pages(c, cx, cy, s, col) {
    const pts = [[-0.8, 0.2], [-0.4, -0.32], [0, -0.06], [0.4, -0.32], [0.8, 0.2], [-0.66, 0.62], [-0.33, 0.34], [0, 0.6], [0.33, 0.34], [0.66, 0.62]];
    const links = [[0, 1], [1, 2], [2, 3], [3, 4], [0, 5], [5, 6], [6, 7], [7, 8], [8, 9], [9, 4], [2, 7]];
    drawConst(c, pts, links, cx, cy, s, col);
  },
  smoke(c, cx, cy, s, col) {
    const pts = [[-0.5, 1.0], [-0.7, 0.62], [-0.28, 0.34], [-0.56, 0.0], [-0.08, -0.3], [-0.3, -0.68], [0.1, -1.0], [0.42, 0.56], [0.66, 0.2], [0.44, -0.16], [0.7, -0.5]];
    const links = [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 6], [7, 8], [8, 9], [9, 10]];
    drawConst(c, pts, links, cx, cy, s, col);
  },
  wheat(c, cx, cy, s, col) {
    const pts = [[0, 1.0], [0, 0.62], [0, 0.24], [0, -0.14], [0, -0.52], [0, -0.9], [-0.34, 0.46], [-0.32, 0.06], [-0.3, -0.36], [0.34, 0.46], [0.32, 0.06], [0.3, -0.36]];
    const links = [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [2, 6], [2, 9], [3, 7], [3, 10], [4, 8], [4, 11], [6, 7], [9, 10]];
    drawConst(c, pts, links, cx, cy, s, col);
  },
  whale(c, cx, cy, s, col) {
    const pts = [[-0.92, -0.1], [-0.58, -0.42], [-0.08, -0.52], [0.38, -0.38], [0.68, -0.08], [0.94, 0.28], [0.94, -0.4], [0.52, 0.2], [0.06, 0.42], [-0.42, 0.34], [-0.76, 0.16], [-0.24, 0.56], [0.3, 0.54]];
    const links = [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [4, 6], [4, 7], [7, 8], [8, 9], [9, 10], [10, 0], [8, 11], [8, 12]];
    drawConst(c, pts, links, cx, cy, s, col);
  },
  ray(c, cx, cy, s, col) {
    const pts = [[0, 0.1], [-0.72, -0.84], [-0.4, -0.92], [-0.52, -0.5], [-0.2, -0.72], [-0.08, -0.32], [0.12, -0.78], [0.26, -0.42], [0.56, -0.9], [0.46, -0.46], [0.82, -0.62], [0.44, -0.08], [0.86, 0.3], [0.3, 0.26], [0.1, 0.8], [-0.18, 0.36], [-0.7, 0.5], [-0.36, 0.16]];
    const links = [[0, 1], [0, 2], [0, 3], [0, 4], [0, 5], [0, 6], [0, 7], [0, 8], [0, 9], [0, 10], [0, 11], [0, 12], [0, 13], [0, 14], [0, 15], [0, 16], [0, 17]];
    drawConst(c, pts, links, cx, cy, s, col);
  },
  thread(c, cx, cy, s, col) {
    const pts = [[-0.86, 0.92], [-0.56, 0.44], [-0.72, 0.04], [-0.2, 0.22], [0.06, -0.16], [0.44, 0.14], [0.66, -0.32], [0.92, -0.06], [-0.46, -0.92], [0.66, -0.94]];
    const links = [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 6], [6, 7], [8, 9]];
    drawConst(c, pts, links, cx, cy, s, col);
  },
  luggage(c, cx, cy, s, col) {
    const pts = [[-0.6, 0.7], [-0.6, 0.02], [-0.28, -0.08], [0, -0.5], [0.28, -0.08], [0.6, 0.02], [0.6, 0.7], [-0.6, 0.7], [-0.3, 0.34], [0.3, 0.34]];
    const links = [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 6], [6, 7], [0, 8], [8, 9], [9, 7]];
    drawConst(c, pts, links, cx, cy, s, col);
  },
  glass(c, cx, cy, s, col) {
    const pts = [[0, -0.92], [-0.52, -0.22], [0, 0.32], [0.52, -0.22], [0, -0.92], [0, 0.32], [0, 0.92], [-0.36, 0.94], [0.36, 0.94], [-0.52, -0.22], [0.52, -0.22]];
    const links = [[0, 1], [1, 2], [2, 3], [3, 4], [4, 0], [2, 5], [5, 6], [6, 7], [6, 8], [1, 9], [3, 10]];
    drawConst(c, pts, links, cx, cy, s, col);
  },
  dust(c, cx, cy, s, col) {
    const r = rng(0x51a7);
    const pts = []; for (let i = 0; i < 16; i++) pts.push([(r() - 0.5) * 1.8, (r() - 0.5) * 1.9]);
    const links = [[0, 1], [1, 2], [3, 4], [4, 5], [6, 7], [8, 9], [10, 11]];
    drawConst(c, pts, links, cx, cy, s, col, 0.5 + 0.5 * 0);
  },
  crescent(c, cx, cy, s, col) {
    const pts = []; for (let i = 0; i <= 8; i++) { const a = -2.35 + (i / 8) * 3.9; pts.push([Math.cos(a) * 0.78, Math.sin(a) * 0.78 * 0.95 + 0.08]); }
    const n = pts.length; for (let i = 0; i <= 6; i++) { const a = 2.3 - (i / 6) * 3.0; pts.push([Math.cos(a) * 0.62 * -1 + 0.34, Math.sin(a) * 0.6 * 0.95 + 0.06]); }
    const links = []; for (let i = 0; i < n - 1; i++) links.push([i, i + 1]); for (let i = n; i < pts.length - 1; i++) links.push([i, i + 1]); links.push([0, n], [n - 1, pts.length - 1]);
    drawConst(c, pts, links, cx, cy, s, col);
    sparkle(c, cx + 42, cy - 58, 8, col);
  },
  ink(c, cx, cy, s, col) {
    const pts = [[-0.86, 0.86], [-0.62, 0.4], [-0.72, -0.05], [-0.3, -0.26], [-0.42, -0.66], [0.02, -0.5], [0.28, -0.92], [0.42, -0.4], [0.86, -0.56], [0.58, 0.02], [0.9, 0.34], [0.44, 0.34], [0.56, 0.86], [0.16, 0.52], [-0.2, 0.9]];
    const links = [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 6], [6, 7], [7, 8], [8, 9], [9, 10], [10, 11], [11, 12], [12, 13], [13, 14], [14, 0]];
    drawConst(c, pts, links, cx, cy, s, col);
  },
  cloud(c, cx, cy, s, col) {
    const pts = [[-0.92, 0.56], [-0.66, 0.38], [-0.74, 0.08], [-0.46, -0.16], [-0.2, -0.08], [-0.06, -0.5], [0.26, -0.62], [0.46, -0.34], [0.72, -0.3], [0.86, 0.02], [0.64, 0.26], [0.8, 0.64], [0.36, 0.66], [0.06, 0.62], [-0.24, 0.82], [-0.56, 0.76]];
    const links = [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 6], [6, 7], [7, 8], [8, 9], [9, 10], [10, 11], [11, 12], [12, 13], [13, 14], [14, 15], [15, 0], [4, 13], [7, 12]];
    drawConst(c, pts, links, cx, cy, s, col);
  },
  petals(c, cx, cy, s, col) {
    const pts = [[0, 0]]; for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2; pts.push([Math.cos(a) * 0.82, Math.sin(a) * 0.82]); } for (let i = 0; i < 8; i++) { const a = ((i + 0.5) / 8) * Math.PI * 2; pts.push([Math.cos(a) * 0.46, Math.sin(a) * 0.46]); }
    const links = []; for (let i = 1; i <= 8; i++) { links.push([0, i]); links.push([i, i === 8 ? 1 : i + 1]); } for (let i = 9; i <= 16; i++) { links.push([i === 16 ? 9 : i, i === 16 ? 9 : i + 1]); links.push([i - 8, i]); }
    drawConst(c, pts, links, cx, cy, s, col);
    fillCircle(c, cx, cy, 6, col);
  },
  star(c, cx, cy, s, col) {
    const pts = [[0, -0.95], [0.2, -0.2], [0.9, 0], [0.2, 0.2], [0, 0.95], [-0.2, 0.2], [-0.9, 0], [-0.2, -0.2], [-0.52, 0.58], [0.52, 0.58], [0.56, -0.56], [-0.56, -0.56]];
    const links = [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 6], [6, 7], [7, 0], [7, 1], [1, 3], [3, 5], [5, 7], [8, 9], [10, 11], [0, 8], [4, 9]];
    drawConst(c, pts, links, cx, cy, s, col);
  },
};

function drawConst(c, pts, links, cx, cy, s, col, dim) {
  c.save();
  for (const [i, j] of links) {
    c.beginPath(); c.moveTo(cx + pts[i][0] * s, cy + pts[i][1] * s); c.lineTo(cx + pts[j][0] * s, cy + pts[j][1] * s);
    c.strokeStyle = hexA(col, 0.66); c.lineWidth = 1.35; c.stroke();
  }
  for (let i = 0; i < pts.length; i++) {
    const x = cx + pts[i][0] * s, y = cy + pts[i][1] * s;
    const big = i % 4 === 0;
    fillCircle(c, x, y, big ? 4.2 : 2.7, hexA(col, big ? 0.98 : 0.82));
    if (big) { softGlow(c, x, y, 24, col, 0.4); sparkle(c, x, y, 9.5, col); }
  }
  c.restore();
  void dim;
}

export function drawPlate(c, w, h, spec, idx) {
  spec = { ...spec, accent: spec.accent || ["#ffd27a", "#ffe0a0", "#93e6df", "#ffd27a"][idx % 4] };
  const bg = PLATE_BG[idx % PLATE_BG.length];
  const g = c.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0, bg); g.addColorStop(1, "#0e2439");
  c.fillStyle = g; c.fillRect(0, 0, w, h);
  const r = rng(spec.seed || 100 + idx * 13);
  // deep-space wash
  softGlow(c, w * (0.3 + r() * 0.4), 160 + r() * 120, 110, spec.accent, 0.3);
  for (let i = 0; i < 56; i++) { const x = r() * w, y = r() * h; fillCircle(c, x, y, r() * 1.3 + 0.3, hexA("#fff4dc", 0.3 + r() * 0.55)); }
  // border
  c.strokeStyle = hexA(spec.accent, 0.8); c.lineWidth = 1.4; c.strokeRect(7, 7, w - 14, h - 14);
  c.strokeStyle = hexA(spec.accent, 0.28); c.lineWidth = 1; c.strokeRect(11, 11, w - 22, h - 22);
  for (const [x, y] of [[7, 7], [w - 7, 7], [7, h - 7], [w - 7, h - 7]]) { fillCircle(c, x, y, 2.6, spec.accent); }
  // header
  c.font = "700 7.5px " + F_LATIN; c.fillStyle = hexA("#fff4dc", 0.92); tracked(c, "ASTRA OBSERVATORY", w / 2, 29, 1.1, "center");
  c.font = "700 8.5px " + F_LATIN; c.fillStyle = spec.accent; tracked(c, "PLATE No. " + String(idx + 1).padStart(2, "0"), w / 2, 44, 1.5, "center");
  line(c, 30, 53, w - 30, 53, hexA(spec.accent, 0.35), 1);
  // constellation
  const fn = CONSTELLATIONS[spec.kind]; if (fn) fn(c, w / 2, 176, 46, spec.accent);
  // separator
  line(c, 42, 330, w - 42, 330, hexA(spec.accent, 0.35), 1); sparkle(c, w / 2, 330, 7, spec.accent);
  // two big characters
  txt(c, spec.cn[0], w / 2, 408, "700 60px " + F_SERIF, spec.accent, "center");
  txt(c, spec.cn[1], w / 2, 470, "700 60px " + F_SERIF, "#fff6e0", "center");
  // English name
  c.font = "700 9px " + F_LATIN; c.fillStyle = spec.accent; tracked(c, spec.en, w / 2, 506, 1.15, "center");
  line(c, 34, 519, w - 34, 519, hexA(spec.accent, 0.45), 1);
  c.font = "600 6.5px " + F_LATIN; c.fillStyle = hexA("#fff4dc", 0.66); tracked(c, "RING CONCOURSE · 2187", w / 2, 536, 0.8, "center");
  c.font = "700 6.5px " + F_LATIN; c.fillStyle = hexA(spec.accent, 0.9); tracked(c, "RA " + String(4 + idx).padStart(2, "0") + "h " + String(12 + idx * 3) + "m", w / 2, 552, 0.8, "center");
  grain(c, w, h, 500 + idx, 260, 0.07);
}

// ---------------------------------------------------------------- content data
export const HALL_SHOPS = [
  { cn: "纸月书房", en: "PAPER MOON BOOKS", icon: "book", tone: "navy", tagline: "新刊 · 星图诗集 · 旧书回收", pills: ["星图诗集 ¥28", "明信片 ¥6"], hours: "OPEN 08:00 – 22:00", seal: "新刊", plate: { cn: "纸月", en: "PAPER MOON", kind: "pages" }, seed: 101, kicker: "环心站 · 主厅西廊 / No. 01" },
  { cn: "月桂茶室", en: "LAUREL TEA ROOM", icon: "tea", tone: "cream", tagline: "一壶热茶，半日清闲", pills: ["月桂红茶 ¥12", "星屑奶茶 ¥15"], hours: "OPEN 10:00 – 23:00", seal: "热茶", plate: { cn: "月桂", en: "LAUREL", kind: "smoke" }, seed: 202, kicker: "环心站 · 主厅西廊 / No. 02" },
  { cn: "白昼面包房", en: "DAYLIGHT BAKERY", icon: "bread", tone: "gold", tagline: "07:00 第一炉出炉", pills: ["可颂 ¥6", "奶油卷 ¥7"], hours: "BAKED AT 07:00 & 15:00", seal: "现烤", plate: { cn: "白昼", en: "DAYLIGHT", kind: "wheat" }, seed: 303, kicker: "环心站 · 主厅西廊 / No. 03" },
  { cn: "潮汐唱片", en: "TIDAL RECORDS", icon: "record", tone: "coral", tagline: "本周推荐 · 鲸歌合辑 Vol.3", pills: ["黑胶 ¥68", "磁带 ¥25"], hours: "LISTENING BAR · 11:00 – 22:00", seal: "试听", plate: { cn: "潮汐", en: "TIDAL", kind: "whale" }, seed: 404, kicker: "环心站 · 主厅西廊 / No. 04" },
  { cn: "浮光写真馆", en: "FLOATLIGHT PHOTO", icon: "camera", tone: "navy", tagline: "把今天留在银盐里", pills: ["证件照 ¥20", "胶片冲印 ¥15"], hours: "PORTRAIT · FILM · RESTORE", seal: "胶片", plate: { cn: "浮光", en: "FLOATLIGHT", kind: "ray" }, seed: 505, kicker: "环心站 · 主厅西廊 / No. 05" },
  { cn: "银线裁缝铺", en: "SILVER THREAD", icon: "needle", tone: "cream", tagline: "量体裁衣 · 改衣织补", pills: ["改衣 ¥18 起", "定制 ¥120 起"], hours: "TAILOR & MEND · 10:00 – 20:00", seal: "改衣", plate: { cn: "银线", en: "SILVER THREAD", kind: "thread" }, seed: 606, kicker: "环心站 · 主厅西廊 / No. 06" },
  { cn: "轨道杂货", en: "ORBIT GENERAL STORE", icon: "crate", tone: "teal", tagline: "旅行与日常的小物", pills: ["星灯 ¥32", "帆布袋 ¥28"], hours: "EVERYDAY GOODS SINCE 2187", seal: "杂货", plate: { cn: "轨道", en: "ORBIT", kind: "luggage" }, seed: 707, kicker: "环心站 · 主厅西廊 / No. 07" },
  { cn: "琉璃菓子", en: "GLASS CONFECTIONERY", icon: "candy", tone: "cream", tagline: "像星星一样甜的糖", pills: ["海盐太妃 ¥9", "星莓软糖 ¥8"], hours: "SWEETS & GIFTS · 09:00 – 21:00", seal: "甘味", plate: { cn: "琉璃", en: "GLASS", kind: "glass" }, seed: 808, kicker: "环心站 · 主厅西廊 / No. 08" },
  { cn: "星屑冰淇淋", en: "STARDUST ICE CREAM", icon: "icecream", tone: "teal", tagline: "今日口味：海盐、蜜桃、香草", pills: ["单球 ¥6", "双球 ¥10"], hours: "SCOOPS · 11:00 – 21:00", seal: "冰", plate: { cn: "星屑", en: "STARDUST", kind: "dust" }, seed: 909, kicker: "环心站 · 主厅西廊 / No. 09" },
  { cn: "长夜食堂", en: "MIDNIGHT DINER", icon: "bowl", tone: "coral", tagline: "深夜也有一碗热汤", pills: ["定食 ¥22", "饭团 ¥5"], hours: "OPEN LATE · 18:00 – 02:00", seal: "深夜", plate: { cn: "长夜", en: "LONG NIGHT", kind: "crescent" }, seed: 1010, kicker: "环心站 · 主厅西廊 / No. 10" },
  { cn: "黄铜文具", en: "BRASS STATIONERY", icon: "pencil", tone: "navy", tagline: "笔记本 · 墨水 · 羽毛笔", pills: ["羽毛笔 ¥18", "墨水 ¥12"], hours: "PAPER & INK · 09:00 – 20:00", seal: "文具", plate: { cn: "黄铜", en: "BRASS", kind: "ink" }, seed: 1111, kicker: "环心站 · 主厅西廊 / No. 11" },
  { cn: "云上旅具", en: "CLOUDLINE OUTFITTERS", icon: "suitcase", tone: "gold", tagline: "去下一颗星球的行囊", pills: ["登山包 ¥88", "透明伞 ¥25"], hours: "TRAVEL GOODS · 10:00 – 21:00", seal: "出发", plate: { cn: "云程", en: "CLOUDLINE", kind: "cloud" }, seed: 1212, kicker: "环心站 · 主厅西廊 / No. 12" },
  { cn: "静海花店", en: "STILL SEA FLORIST", icon: "flower", tone: "cream", tagline: "把一小片春天带回家", pills: ["今日花束 ¥15 起", "干花 ¥12"], hours: "BOUQUETS · DAILY 08:00 – 20:00", seal: "花", plate: { cn: "静海", en: "STILL SEA", kind: "petals" }, seed: 1313, kicker: "环心站 · 主厅西廊 / No. 13" },
  { cn: "小行星玩具", en: "ASTEROID TOYS", icon: "rocket", tone: "teal", tagline: "给所有没长大的孩子", pills: ["玩具火箭 ¥26", "星图拼图 ¥22"], hours: "TOYS & KITES · 09:00 – 20:00", seal: "玩具", plate: { cn: "远星", en: "FAR STAR", kind: "star" }, seed: 1414, kicker: "环心站 · 主厅西廊 / No. 14" },
];

// The 8 walk-in shops on the two back streets (names come from ring-interior-plan ARCADE).
export const ARCADE_SIGNAGE = {
  shopBook: { icon: "book", tone: "navy", where: "环带后街 · B-01", no: "01" },
  shopCafe: { icon: "coffee", tone: "cream", where: "环带后街 · B-02", no: "02" },
  shopClock: { icon: "clock", tone: "teal", where: "环带后街 · B-03", no: "03" },
  shopBloom: { icon: "flower", tone: "coral", where: "环带后街 · B-04", no: "04" },
  shopOffice: { icon: "radio", tone: "navy", where: "环带后街 · C-01", no: "05" },
  shopNoodle: { icon: "bowl", tone: "coral", where: "环带后街 · C-02", no: "06" },
  shopParts: { icon: "gear", tone: "teal", where: "环带后街 · C-03", no: "07" },
  shopTailor: { icon: "thread", tone: "gold", where: "环带后街 · C-04", no: "08" },
};
