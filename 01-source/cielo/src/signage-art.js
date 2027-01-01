// signage-art.js — CIELO · Canvas 2D art for the terrace signboards (R27).
// Pure Canvas 2D: no imports, no WebGL, no DOM beyond the 2D context handed in.
// The palette echoes src/palette.js (sRGB approximations of the linear colours) and the
// paper / ink / gold language of the almanac UI: ivory paper, cobalt ink, gold rules,
// coral seals. Every piece is an original invention for 天空鲸城; no real-world brands.
//
// Each piece is painted in its own "cell" (CELLS[name]) designed at ~430 px per metre and
// placed in the world by signage.js. Freestanding boards are painted as an A-frame cutout:
// the cell background is transparent, so only the wooden stand + paper panel show.

export const F_SERIF = '"Songti SC","Noto Serif SC","Source Han Serif SC","SimSun","STSong",Georgia,serif';
export const F_SANS = '"Helvetica Neue",Arial,"Noto Sans SC","Microsoft YaHei","PingFang SC",sans-serif';
export const F_LAT = 'Georgia,"Times New Roman",serif';

export const CELLS = {
  guide: [560, 880],
  notice: [496, 720],
  tea: [384, 600],
  poster: [360, 520],
  label: [300, 240],
};

const TAU = Math.PI * 2;
const P = {
  paper: '#f7f0de', paperHi: '#fcf8ec', paperLo: '#eee4cc',
  ink: '#14264d', ink2: '#2b3f72', ink3: '#62749c',
  cobalt: '#1a44c8', cobaltD: '#123594', cobaltL: '#2e5fe0',
  sky: '#3a8ce0', skyL: '#8fc4ee', pale: '#d6ecfb', pale2: '#eaf4fc',
  gold: '#c9953f', goldL: '#e8b45f', goldB: '#ffdca0', brass: '#b18335', brassD: '#8a6527',
  coral: '#e0654c', rose: '#ef8fa2', roseD: '#cf6478',
  green: '#4f9a4e', greenD: '#2f6b40', greenL: '#7cc463',
  wood: '#b28a55', woodD: '#7c5c33', woodL: '#d8b77d', woodHi: '#ecd29e',
  slate: '#4c63a6', slateD: '#33467a',
};

// ---------------------------------------------------------------- small utilities
function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
function rr(g, x, y, w, h, r) {
  const q = Math.min(r, w / 2, h / 2);
  g.beginPath();
  g.moveTo(x + q, y);
  g.lineTo(x + w - q, y); g.arcTo(x + w, y, x + w, y + q, q);
  g.lineTo(x + w, y + h - q); g.arcTo(x + w, y + h, x + w - q, y + h, q);
  g.lineTo(x + q, y + h); g.arcTo(x, y + h, x, y + h - q, q);
  g.lineTo(x, y + q); g.arcTo(x, y, x + q, y, q);
  g.closePath();
}
function setFont(g, weight, px, fam) { g.font = weight + ' ' + px + 'px ' + fam; }
function trackW(g, s, sp) {
  if (!sp) return g.measureText(s).width;
  let w = 0; const ch = Array.from(s);
  for (const c of ch) w += g.measureText(c).width;
  return w + sp * (ch.length - 1);
}
// tracked text; returns drawn width. align: left | center | right
function text(g, s, x, y, o = {}) {
  const px = o.px || 16, fam = o.fam || F_SANS, weight = o.weight || 400, sp = o.sp || 0;
  setFont(g, weight, px, fam);
  g.textBaseline = 'alphabetic'; g.textAlign = 'left';
  g.fillStyle = o.color || P.ink;
  const prevA = g.globalAlpha;
  if (o.alpha != null) g.globalAlpha = prevA * o.alpha;
  if (!sp) {
    const w = g.measureText(s).width;
    const dx = o.align === 'center' ? -w / 2 : o.align === 'right' ? -w : 0;
    g.fillText(s, x + dx, y);
    g.globalAlpha = prevA;
    return w;
  }
  const ch = Array.from(s);
  const ws = ch.map((c) => g.measureText(c).width);
  const total = ws.reduce((a, b) => a + b, 0) + sp * (ch.length - 1);
  let cx = x + (o.align === 'center' ? -total / 2 : o.align === 'right' ? -total : 0);
  for (let i = 0; i < ch.length; i++) { g.fillText(ch[i], cx, y); cx += ws[i] + sp; }
  g.globalAlpha = prevA;
  return total;
}
// shrink font size until tracked text fits maxW (never larger than px)
function fitPx(g, s, maxW, px, weight, fam, sp = 0) {
  let p = px;
  for (let i = 0; i < 40; i++) {
    setFont(g, weight, p, fam);
    if (trackW(g, s, sp) <= maxW || p <= 7) break;
    p *= 0.96;
  }
  return p;
}
function wrapLines(g, s, maxW, px, weight, fam) {
  setFont(g, weight, px, fam);
  const out = []; let line = '';
  for (const c of Array.from(s)) {
    if (c === '\n') { out.push(line); line = ''; continue; }
    const test = line + c;
    if (line && g.measureText(test).width > maxW) { out.push(line); line = c; } else line = test;
  }
  if (line) out.push(line);
  return out;
}

// ---------------------------------------------------------------- motifs
function diamond(g, cx, cy, r, col) {
  g.save(); g.fillStyle = col; g.translate(cx, cy); g.rotate(Math.PI / 4); g.fillRect(-r * 0.72, -r * 0.72, r * 1.44, r * 1.44); g.restore();
}
function star4(g, cx, cy, r, col, alpha = 1) {
  g.save(); g.globalAlpha *= alpha; g.fillStyle = col;
  g.beginPath();
  const k = 0.24;
  g.moveTo(cx, cy - r); g.lineTo(cx + r * k, cy - r * k); g.lineTo(cx + r, cy); g.lineTo(cx + r * k, cy + r * k);
  g.lineTo(cx, cy + r); g.lineTo(cx - r * k, cy + r * k); g.lineTo(cx - r, cy); g.lineTo(cx - r * k, cy - r * k);
  g.closePath(); g.fill(); g.restore();
}
function sunEmblem(g, cx, cy, r, o = {}) {
  const col = o.col || P.gold, hi = o.hi || P.goldB, core = o.core || P.gold;
  const rays = o.rays || 12;
  g.save(); g.translate(cx, cy);
  g.fillStyle = col;
  for (let i = 0; i < rays; i++) {
    const a = (i / rays) * TAU + (o.rot || 0);
    const long = i % 2 === 0;
    const bx = Math.cos(a) * r * 0.88, by = Math.sin(a) * r * 0.88;
    const px = -Math.sin(a) * r * 0.075, py = Math.cos(a) * r * 0.075;
    const tip = r * (long ? 1.52 : 1.24);
    g.beginPath();
    g.moveTo(bx - px, by - py); g.lineTo(Math.cos(a) * tip, Math.sin(a) * tip); g.lineTo(bx + px, by + py);
    g.closePath(); g.fill();
  }
  g.beginPath(); g.arc(0, 0, r * 0.74, 0, TAU); g.fillStyle = col; g.fill();
  g.beginPath(); g.arc(0, 0, r * 0.60, 0, TAU); g.fillStyle = hi; g.fill();
  g.beginPath(); g.arc(0, 0, r * 0.36, 0, TAU); g.fillStyle = core; g.fill();
  g.beginPath(); g.arc(0, 0, r * 0.17, 0, TAU); g.fillStyle = hi; g.fill();
  g.restore();
}
function rule(g, x1, x2, y, col, lw = 1.2) {
  g.save(); g.strokeStyle = col; g.lineWidth = lw; g.beginPath(); g.moveTo(x1, y); g.lineTo(x2, y); g.stroke(); g.restore();
}
function ruleDiamond(g, x1, x2, y, col, lw = 1.2) {
  const cx = (x1 + x2) / 2;
  rule(g, x1, cx - 12, y, col, lw); rule(g, cx + 12, x2, y, col, lw);
  diamond(g, cx, y, 4.2, col);
  diamond(g, cx - 16, y, 2.2, col); diamond(g, cx + 16, y, 2.2, col);
}
function cloud(g, cx, cy, w, col, alpha = 1) {
  g.save(); g.globalAlpha *= alpha; g.fillStyle = col;
  g.beginPath();
  g.arc(cx - w * 0.30, cy + w * 0.02, w * 0.13, 0, TAU);
  g.arc(cx - w * 0.13, cy - w * 0.07, w * 0.17, 0, TAU);
  g.arc(cx + w * 0.06, cy - w * 0.12, w * 0.20, 0, TAU);
  g.arc(cx + w * 0.25, cy - w * 0.02, w * 0.14, 0, TAU);
  g.fill();
  g.beginPath(); rr(g, cx - w * 0.42, cy, w * 0.80, w * 0.12, w * 0.06); g.fill();
  g.restore();
}
function whale(g, cx, cy, w, o = {}) {
  const col = o.col || P.cobalt, belly = o.belly || P.pale, L = w / 2;
  g.save(); g.translate(cx, cy); if (o.flip) g.scale(-1, 1);
  g.fillStyle = col;
  // tail fluke
  g.beginPath();
  g.moveTo(-L * 0.66, 0);
  g.quadraticCurveTo(-L * 0.86, -L * 0.06, -L * 1.04, -L * 0.34);
  g.quadraticCurveTo(-L * 0.84, -L * 0.28, -L * 0.70, -L * 0.11);
  g.quadraticCurveTo(-L * 0.62, -L * 0.22, -L * 0.56, -L * 0.34);
  g.quadraticCurveTo(-L * 0.52, -L * 0.10, -L * 0.62, 0);
  g.quadraticCurveTo(-L * 0.52, L * 0.10, -L * 0.56, L * 0.34);
  g.quadraticCurveTo(-L * 0.62, L * 0.22, -L * 0.70, L * 0.11);
  g.quadraticCurveTo(-L * 0.84, L * 0.28, -L * 1.04, L * 0.34);
  g.quadraticCurveTo(-L * 0.86, L * 0.06, -L * 0.66, 0);
  g.closePath(); g.fill();
  // body
  g.beginPath();
  g.moveTo(L, 0);
  g.bezierCurveTo(L * 0.92, -L * 0.40, L * 0.40, -L * 0.50, -L * 0.10, -L * 0.39);
  g.bezierCurveTo(-L * 0.40, -L * 0.31, -L * 0.60, -L * 0.16, -L * 0.70, 0);
  g.bezierCurveTo(-L * 0.60, L * 0.16, -L * 0.40, L * 0.31, -L * 0.10, L * 0.39);
  g.bezierCurveTo(L * 0.40, L * 0.50, L * 0.92, L * 0.40, L, 0);
  g.closePath(); g.fill();
  // belly
  g.fillStyle = belly;
  g.beginPath();
  g.moveTo(L * 0.86, L * 0.14);
  g.bezierCurveTo(L * 0.52, L * 0.44, -L * 0.10, L * 0.42, -L * 0.52, L * 0.18);
  g.bezierCurveTo(-L * 0.28, L * 0.36, L * 0.26, L * 0.44, L * 0.64, L * 0.26);
  g.closePath(); g.fill();
  // flipper
  g.fillStyle = col;
  g.beginPath(); g.moveTo(L * 0.10, L * 0.24); g.quadraticCurveTo(L * 0.02, L * 0.52, -L * 0.14, L * 0.46); g.quadraticCurveTo(-L * 0.02, L * 0.36, L * 0.02, L * 0.22); g.closePath(); g.fill();
  // eye
  g.fillStyle = '#fdfaf0'; g.beginPath(); g.arc(L * 0.62, -L * 0.07, L * 0.055, 0, TAU); g.fill();
  g.fillStyle = P.ink; g.beginPath(); g.arc(L * 0.64, -L * 0.07, L * 0.028, 0, TAU); g.fill();
  g.restore();
}
function sprig(g, x, y, len, ang, col, o = {}) {
  g.save(); g.translate(x, y); g.rotate(ang);
  g.strokeStyle = col; g.lineWidth = o.lw || 2; g.lineCap = 'round';
  g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(len * 0.45, -len * 0.10, len, 0); g.stroke();
  g.fillStyle = o.leaf || col;
  const n = o.n || 5;
  for (let i = 0; i < n; i++) {
    const t = (i + 0.6) / (n + 0.4);
    const px = len * t, py = -len * 0.10 * t * (1 - t) * 2;
    const sz = len * 0.16 * (1 - t * 0.35);
    for (const s of [-1, 1]) {
      g.save(); g.translate(px, py); g.rotate(-0.62 * s + 0.10);
      g.beginPath(); g.ellipse(sz * 0.8, 0, sz, sz * 0.42, 0, 0, TAU); g.fill(); g.restore();
    }
  }
  g.restore();
}
function teacup(g, cx, cy, s, o = {}) {
  const col = o.col || P.cobalt, hi = o.hi || P.gold, body = o.body || P.paperHi;
  g.save(); g.translate(cx, cy);
  // saucer
  g.fillStyle = body; g.strokeStyle = col; g.lineWidth = s * 0.07;
  g.beginPath(); g.ellipse(0, s * 0.40, s * 0.62, s * 0.16, 0, 0, TAU); g.fill(); g.stroke();
  // handle
  g.beginPath(); g.arc(s * 0.42, s * 0.06, s * 0.20, -1.25, 1.25); g.stroke();
  // cup
  g.fillStyle = body;
  g.beginPath();
  g.moveTo(-s * 0.36, -s * 0.16); g.lineTo(-s * 0.28, s * 0.30);
  g.quadraticCurveTo(0, s * 0.44, s * 0.28, s * 0.30); g.lineTo(s * 0.36, -s * 0.16);
  g.closePath(); g.fill(); g.stroke();
  // rim + tea
  g.fillStyle = hi; g.beginPath(); g.ellipse(0, -s * 0.16, s * 0.36, s * 0.09, 0, 0, TAU); g.fill();
  g.fillStyle = col; g.beginPath(); g.ellipse(0, -s * 0.15, s * 0.29, s * 0.065, 0, 0, TAU); g.fill();
  // steam
  g.strokeStyle = o.steam || P.gold; g.lineWidth = s * 0.055; g.lineCap = 'round';
  for (const dx of [-0.13, 0.10]) {
    g.beginPath(); g.moveTo(s * dx, -s * 0.34); g.bezierCurveTo(s * (dx - 0.10), -s * 0.48, s * (dx + 0.12), -s * 0.58, s * dx, -s * 0.74); g.stroke();
  }
  g.restore();
}
function seal(g, cx, cy, r, o = {}) {
  const col = o.col || P.coral;
  g.save(); g.translate(cx, cy); g.rotate(o.rot || -0.12); g.globalAlpha *= o.alpha || 0.9;
  g.strokeStyle = col; g.lineWidth = r * 0.11;
  g.beginPath(); g.arc(0, 0, r * 0.92, 0, TAU); g.stroke();
  g.lineWidth = r * 0.045; g.beginPath(); g.arc(0, 0, r * 0.76, 0, TAU); g.stroke();
  // 2x2 characters
  const chars = o.chars || ['白', '城', '王', '宫'];
  g.fillStyle = col; g.textAlign = 'center'; g.textBaseline = 'middle';
  setFont(g, 700, r * 0.52, F_SERIF);
  g.fillText(chars[0], -r * 0.26, -r * 0.27); g.fillText(chars[1], r * 0.26, -r * 0.27);
  g.fillText(chars[2], -r * 0.26, r * 0.27); g.fillText(chars[3], r * 0.26, r * 0.27);
  g.restore();
}

// small Beaux-Arts skyline silhouette: central dome + twin spires + blocks.
function skyline(g, cx, baseY, w, h, col) {
  g.save(); g.fillStyle = col;
  const u = w / 100;
  g.fillRect(cx - w / 2, baseY - h * 0.10, w, h * 0.10);
  const tower = (x, tw, th, kind) => {
    const x0 = cx + x * u;
    g.fillRect(x0 - tw * u / 2, baseY - th * h, tw * u, th * h);
    if (kind === 'dome') {
      g.beginPath(); g.arc(x0, baseY - th * h, tw * u * 0.56, Math.PI, 0); g.fill();
      g.fillRect(x0 - 0.7, baseY - th * h - tw * u * 0.56 - h * 0.10, 1.4, h * 0.10);
    } else if (kind === 'spire') {
      g.beginPath(); g.moveTo(x0 - tw * u * 0.52, baseY - th * h); g.lineTo(x0, baseY - th * h - h * 0.22); g.lineTo(x0 + tw * u * 0.52, baseY - th * h); g.closePath(); g.fill();
    } else if (kind === 'mansard') {
      g.beginPath(); g.moveTo(x0 - tw * u * 0.5, baseY - th * h); g.lineTo(x0 - tw * u * 0.34, baseY - th * h - h * 0.12); g.lineTo(x0 + tw * u * 0.34, baseY - th * h - h * 0.12); g.lineTo(x0 + tw * u * 0.5, baseY - th * h); g.closePath(); g.fill();
    }
  };
  tower(-38, 6, 0.34, 'mansard'); tower(-30, 5, 0.5, 'spire'); tower(-23, 7, 0.42, 'mansard');
  tower(-15, 6, 0.62, 'spire'); tower(-8, 7, 0.46, 'mansard');
  tower(0, 12, 0.62, 'dome');
  tower(8, 7, 0.46, 'mansard'); tower(15, 6, 0.62, 'spire'); tower(23, 7, 0.42, 'mansard');
  tower(30, 5, 0.5, 'spire'); tower(38, 6, 0.34, 'mansard');
  g.restore();
}

// ---------------------------------------------------------------- paper + wooden stand
function paper(g, w, h, o = {}) {
  const grd = g.createLinearGradient(0, 0, w * 0.35, h);
  grd.addColorStop(0, o.hi || '#fcf8ec');
  grd.addColorStop(0.55, o.base || '#f6efdd');
  grd.addColorStop(1, o.lo || '#eee5cf');
  g.fillStyle = grd; g.fillRect(0, 0, w, h);
  const rnd = mulberry32(o.seed || 7);
  const n = o.grain || 950;
  for (let i = 0; i < n; i++) {
    const x = rnd() * w, y = rnd() * h, a = 0.018 + rnd() * 0.045;
    g.fillStyle = rnd() < 0.55 ? 'rgba(96,76,44,' + a.toFixed(3) + ')' : 'rgba(255,255,255,' + (a + 0.03).toFixed(3) + ')';
    g.fillRect(x, y, 1 + rnd() * 1.8, 1 + rnd() * 1.8);
  }
  // soft edge shadow so the paper sits inside the frame
  const e = g.createLinearGradient(0, 0, 0, h);
  e.addColorStop(0, 'rgba(70,50,25,0.16)'); e.addColorStop(0.035, 'rgba(70,50,25,0)');
  e.addColorStop(0.965, 'rgba(70,50,25,0)'); e.addColorStop(1, 'rgba(70,50,25,0.14)');
  g.fillStyle = e; g.fillRect(0, 0, w, h);
  const e2 = g.createLinearGradient(0, 0, w, 0);
  e2.addColorStop(0, 'rgba(70,50,25,0.12)'); e2.addColorStop(0.03, 'rgba(70,50,25,0)');
  e2.addColorStop(0.97, 'rgba(70,50,25,0)'); e2.addColorStop(1, 'rgba(70,50,25,0.12)');
  g.fillStyle = e2; g.fillRect(0, 0, w, h);
}
function paperBorder(g, w, h, o = {}) {
  const inset = o.inset || 12;
  g.save();
  g.strokeStyle = o.outer || P.ink2; g.lineWidth = o.lw || 1.6;
  rr(g, inset, inset, w - inset * 2, h - inset * 2, 4); g.stroke();
  g.strokeStyle = o.inner || P.gold; g.lineWidth = 1;
  rr(g, inset + 4.5, inset + 4.5, w - inset * 2 - 9, h - inset * 2 - 9, 2.5); g.stroke();
  g.restore();
  if (o.corners) {
    g.save(); g.fillStyle = o.inner || P.gold;
    for (const [cx, cy] of [[inset, inset], [w - inset, inset], [inset, h - inset], [w - inset, h - inset]]) {
      diamond(g, cx, cy, 3.6, o.inner || P.gold);
    }
    g.restore();
  }
}

// A-frame wooden stand + framed paper panel. panel rect = (px,py,pw,ph), cell = W x H.
function stand(g, W, H, px, py, pw, ph, o = {}) {
  const postW = o.postW || Math.round(pw * 0.075) + 10;
  const lx = px + 2, rx = px + pw - postW - 2;
  const topY = py - 24;
  const footY = H - 10;
  // shadow under the feet / behind the frame (cell bg is transparent; keep it tight)
  g.save();
  g.fillStyle = 'rgba(40,28,14,0.16)';
  g.beginPath(); g.ellipse(px + pw / 2, footY - 1, pw * 0.55, 9, 0, 0, TAU); g.fill();
  // posts
  for (const x of [lx, rx]) {
    const grd = g.createLinearGradient(x, 0, x + postW, 0);
    grd.addColorStop(0, P.woodD); grd.addColorStop(0.30, P.wood); grd.addColorStop(0.55, P.woodHi); grd.addColorStop(0.80, P.woodL); grd.addColorStop(1, P.woodD);
    g.fillStyle = grd; rr(g, x, topY, postW, footY - topY, 5); g.fill();
    g.strokeStyle = 'rgba(70,46,20,0.55)'; g.lineWidth = 1.6; rr(g, x, topY, postW, footY - topY, 5); g.stroke();
    g.strokeStyle = 'rgba(92,62,30,0.28)'; g.lineWidth = 1;
    for (let k = 0; k < 2; k++) { g.beginPath(); g.moveTo(x + postW * (0.3 + k * 0.34), py + ph + 8); g.lineTo(x + postW * (0.34 + k * 0.34), footY - 12); g.stroke(); }
  }
  // foot pads
  for (const x of [lx - 8, rx - 6]) {
    g.fillStyle = P.woodD; rr(g, x, footY - 12, postW + 14, 14, 5); g.fill();
    g.fillStyle = P.woodL; rr(g, x + 3, footY - 12, postW + 8, 4, 2); g.fill();
    g.fillStyle = 'rgba(255,235,200,0.35)'; rr(g, x + 3, footY - 12, postW + 8, 1.5, 1); g.fill();
  }
  // cross brace between posts (under the board)
  g.fillStyle = P.wood; rr(g, lx + postW * 0.55, footY - 52, rx - lx + 2, 11, 4); g.fill();
  g.strokeStyle = 'rgba(70,46,20,0.5)'; g.lineWidth = 1.4; rr(g, lx + postW * 0.55, footY - 52, rx - lx + 2, 11, 4); g.stroke();
  g.fillStyle = P.gold; for (const x of [lx + postW * 0.55 + 8, rx + 4]) { g.beginPath(); g.arc(x, footY - 46.5, 2.6, 0, TAU); g.fill(); }
  // board shadow + backing
  g.fillStyle = 'rgba(45,30,12,0.22)'; rr(g, px - 10, py - 6, pw + 40, ph + 40, 14); g.fill();
  const bg = g.createLinearGradient(px - 18, py - 18, px + pw + 18, py + ph + 18);
  bg.addColorStop(0, P.woodHi); bg.addColorStop(0.32, P.woodL); bg.addColorStop(0.62, P.wood); bg.addColorStop(1, P.woodD);
  g.fillStyle = bg; rr(g, px - 18, py - 18, pw + 36, ph + 36, 13); g.fill();
  g.strokeStyle = 'rgba(64,42,18,0.72)'; g.lineWidth = 2.2; rr(g, px - 18, py - 18, pw + 36, ph + 36, 13); g.stroke();
  // bevel highlight
  g.strokeStyle = 'rgba(255,238,205,0.6)'; g.lineWidth = 1.4; rr(g, px - 15, py - 15, pw + 30, ph + 30, 11); g.stroke();
  // gold fillet around the paper
  g.strokeStyle = P.gold; g.lineWidth = 2.6; rr(g, px - 6.5, py - 6.5, pw + 13, ph + 13, 6); g.stroke();
  g.strokeStyle = 'rgba(255,242,208,0.65)'; g.lineWidth = 1; rr(g, px - 4.5, py - 4.5, pw + 9, ph + 9, 5); g.stroke();
  // crest rail
  const crd = g.createLinearGradient(0, topY - 20, 0, topY + 12);
  crd.addColorStop(0, P.woodHi); crd.addColorStop(0.45, P.woodL); crd.addColorStop(0.8, P.wood); crd.addColorStop(1, P.woodD);
  g.fillStyle = crd; rr(g, px - 40, topY - 20, pw + 80, 30, 15); g.fill();
  g.strokeStyle = 'rgba(64,42,18,0.6)'; g.lineWidth = 2; rr(g, px - 40, topY - 20, pw + 80, 30, 15); g.stroke();
  g.strokeStyle = P.gold; g.lineWidth = 2.2; g.beginPath(); g.moveTo(px - 16, topY - 6); g.lineTo(px + pw + 16, topY - 6); g.stroke();
  g.strokeStyle = 'rgba(255,244,210,0.7)'; g.lineWidth = 1; g.beginPath(); g.moveTo(px - 14, topY - 8.5); g.lineTo(px + pw + 14, topY - 8.5); g.stroke();
  // finials
  for (const x of [px - 34, px + pw + 34]) {
    g.fillStyle = P.gold; g.beginPath(); g.arc(x, topY - 7, 8.5, 0, TAU); g.fill();
    g.strokeStyle = 'rgba(90,60,20,0.6)'; g.lineWidth = 1.4; g.beginPath(); g.arc(x, topY - 7, 8.5, 0, TAU); g.stroke();
    g.fillStyle = P.goldB; g.beginPath(); g.arc(x - 2.4, topY - 9.4, 2.8, 0, TAU); g.fill();
  }
  // brass corner bolts
  for (const [bx, by] of [[px - 9, py - 9], [px + pw + 9, py - 9], [px - 9, py + ph + 9], [px + pw + 9, py + ph + 9]]) {
    g.fillStyle = P.gold; g.beginPath(); g.arc(bx, by, 3.8, 0, TAU); g.fill();
    g.strokeStyle = 'rgba(80,52,18,0.6)'; g.lineWidth = 1; g.beginPath(); g.arc(bx, by, 3.8, 0, TAU); g.stroke();
    g.fillStyle = 'rgba(255,246,214,0.95)'; g.beginPath(); g.arc(bx - 1.1, by - 1.1, 1.3, 0, TAU); g.fill();
  }
  g.restore();
}

// ================================================================ 1. TERRACE GUIDE BOARD (导览牌)
// 560 x 880 · paper 448 x 696 at (56, 52)
export function drawGuide(g, W, H) {
  const px = 56, py = 52, pw = 448, ph = 696;
  stand(g, W, H, px, py, pw, ph);
  g.save(); rr(g, px, py, pw, ph, 5); g.clip(); g.translate(px, py);
  paper(g, pw, ph, { seed: 1101, grain: 1300 });

  // ---- cobalt header band
  const hh = 108;
  let grd = g.createLinearGradient(0, 0, pw, hh);
  grd.addColorStop(0, '#153a9e'); grd.addColorStop(0.5, '#1a44c8'); grd.addColorStop(1, '#2a5fdc');
  g.fillStyle = grd; g.fillRect(0, 0, pw, hh);
  const rnd = mulberry32(31);
  for (let i = 0; i < 34; i++) {
    const x = rnd() * pw, y = rnd() * hh, r = 0.7 + rnd() * 1.5;
    g.fillStyle = 'rgba(255,240,200,' + (0.10 + rnd() * 0.32).toFixed(2) + ')';
    g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill();
  }
  // faint arc of the horizon in the header
  g.strokeStyle = 'rgba(255,220,160,0.20)'; g.lineWidth = 1.2;
  g.beginPath(); g.arc(pw * 0.5, hh + 120, 190, Math.PI * 1.12, Math.PI * 1.88); g.stroke();
  sunEmblem(g, 56, 54, 21, { rays: 12 });
  text(g, '天空鲸城', 98, 58, { px: 37, weight: 700, fam: F_SERIF, color: '#fcf6e4', sp: 7 });
  text(g, 'CIELO  ·  THE SKY WHALE CITY', 101, 82, { px: 9.6, fam: F_SANS, color: P.goldB, sp: 2.6 });
  text(g, '露台导览', pw - 34, 48, { px: 13, fam: F_SANS, color: 'rgba(252,246,228,0.88)', sp: 5, align: 'right' });
  text(g, 'No. 01', pw - 34, 76, { px: 18, weight: 700, fam: F_LAT, color: P.goldB, sp: 1.4, align: 'right' });
  g.fillStyle = P.gold; g.fillRect(0, hh, pw, 3);

  // ---- title block
  text(g, 'THE BELVEDERE  ·  VISITOR MAP', 34, 142, { px: 10.2, fam: F_SANS, color: P.ink2, sp: 3.1 });
  text(g, '露台导览', 31, 210, { px: 62, weight: 700, fam: F_SERIF, color: P.ink, sp: 11 });
  // little coral seal pill at the right of the title
  g.save(); g.fillStyle = 'rgba(224,101,76,0.92)'; rr(g, pw - 118, 158, 84, 34, 6); g.fill();
  text(g, '白城门槛', pw - 76, 181, { px: 15, weight: 700, fam: F_SERIF, color: '#fcf6e4', sp: 2.5, align: 'center' });
  g.restore();
  ruleDiamond(g, 34, pw - 34, 230, P.gold, 1.5);
  text(g, '露台宽九十六米  ·  海拔三十米  ·  白城最南端的观景台', 34, 252, { px: 12.4, fam: F_SERIF, color: P.ink2, sp: 1.0 });

  // ---- stylised map
  const mx = 30, my = 268, mw = pw - 60, mh = 196;
  g.save();
  g.shadowColor = 'rgba(50,40,20,0.16)'; g.shadowBlur = 8; g.shadowOffsetY = 2;
  const mg = g.createLinearGradient(mx, my, mx + mw, my + mh);
  mg.addColorStop(0, '#eef7fd'); mg.addColorStop(0.6, '#e2f0fb'); mg.addColorStop(1, '#f4f1e6');
  g.fillStyle = mg; rr(g, mx, my, mw, mh, 13); g.fill();
  g.restore();
  g.save(); rr(g, mx, my, mw, mh, 13); g.clip();
  // map grid
  g.strokeStyle = 'rgba(60,110,160,0.11)'; g.lineWidth = 1;
  for (let x = mx + 24; x < mx + mw; x += 28) { g.beginPath(); g.moveTo(x, my); g.lineTo(x, my + mh); g.stroke(); }
  for (let y = my + 22; y < my + mh; y += 28) { g.beginPath(); g.moveTo(mx, y); g.lineTo(mx + mw, y); g.stroke(); }
  // cloud drift on the west/east margins
  cloud(g, mx + 38, my + 150, 40, '#ffffff', 0.75);
  cloud(g, mx + mw - 40, my + 162, 34, '#ffffff', 0.65);
  // palace
  g.fillStyle = '#efe3c8'; g.strokeStyle = '#b9a377'; g.lineWidth = 1.4;
  rr(g, mx + 138, my + 18, 124, 34, 2); g.fill(); g.stroke();
  g.fillStyle = '#4c63a6';
  g.beginPath(); g.arc(mx + 200, my + 18, 22, Math.PI, 0); g.fill();
  g.fillStyle = '#efe3c8'; rr(g, mx + 128, my + 28, 144, 7, 2); g.fill(); g.stroke();
  g.fillStyle = '#4c63a6';
  for (const sx of [mx + 148, mx + 252]) { g.beginPath(); g.moveTo(sx - 7, my + 29); g.lineTo(sx, my + 10); g.lineTo(sx + 7, my + 29); g.closePath(); g.fill(); }
  g.fillStyle = P.gold; g.beginPath(); g.arc(mx + 200, my + 2, 3.4, 0, TAU); g.fill();
  text(g, '白城王宫', mx + 200, my + 66, { px: 10.8, weight: 600, fam: F_SERIF, color: P.ink2, sp: 2.4, align: 'center' });
  // deck: rectangular back + belvedere bow at the bottom (city side)
  const dg = g.createLinearGradient(0, my + 78, 0, my + 184);
  dg.addColorStop(0, '#fdfaf0'); dg.addColorStop(1, '#f4ecd8');
  g.fillStyle = dg; g.strokeStyle = '#c2ad7c'; g.lineWidth = 1.6;
  g.beginPath();
  g.moveTo(mx + 68, my + 84); g.lineTo(mx + 332, my + 84);
  g.lineTo(mx + 332, my + 148);
  g.bezierCurveTo(mx + 332, my + 166, mx + 262, my + 180, mx + 200, my + 180);
  g.bezierCurveTo(mx + 138, my + 180, mx + 68, my + 166, mx + 68, my + 148);
  g.closePath(); g.fill(); g.stroke();
  // balustrade line + paving joints
  g.strokeStyle = 'rgba(160,132,80,0.55)'; g.lineWidth = 1.2; g.setLineDash([3, 3]);
  g.beginPath(); g.moveTo(mx + 74, my + 146); g.bezierCurveTo(mx + 80, my + 164, mx + 142, my + 174, mx + 200, my + 174); g.bezierCurveTo(mx + 258, my + 174, mx + 320, my + 164, mx + 326, my + 146); g.stroke();
  g.setLineDash([]);
  g.strokeStyle = 'rgba(160,132,80,0.28)'; g.lineWidth = 1;
  for (const zx of [mx + 112, mx + 200, mx + 288]) { g.beginPath(); g.moveTo(zx, my + 86); g.lineTo(zx, my + 168); g.stroke(); }
  // compass medallion
  star4(g, mx + 200, my + 142, 10, P.gold, 0.95);
  g.strokeStyle = P.gold; g.lineWidth = 1.2; g.beginPath(); g.arc(mx + 200, my + 142, 15, 0, TAU); g.stroke();
  // markers: 1 guide (you are here) 2 tea 3 easel 4 palace
  const mark = (x, y, label, active) => {
    if (active) {
      g.strokeStyle = 'rgba(224,101,76,0.85)'; g.lineWidth = 2; g.beginPath(); g.arc(x, y, 16, 0, TAU); g.stroke();
      g.fillStyle = 'rgba(224,101,76,0.16)'; g.beginPath(); g.arc(x, y, 16, 0, TAU); g.fill();
    }
    g.fillStyle = active ? P.coral : P.cobalt;
    g.beginPath(); g.arc(x, y, 9.4, 0, TAU); g.fill();
    g.strokeStyle = '#fdfaf0'; g.lineWidth = 1.6; g.beginPath(); g.arc(x, y, 9.4, 0, TAU); g.stroke();
    text(g, label, x, y + 3.9, { px: 11.5, weight: 700, fam: F_SANS, color: '#fdfaf0', align: 'center' });
  };
  mark(mx + 296, my + 124, '1', true);
  mark(mx + 108, my + 132, '2');
  mark(mx + 148, my + 116, '3');
  mark(mx + 200, my + 96, '4');
  // "you are here" callout
  g.save(); g.fillStyle = 'rgba(224,101,76,0.95)'; rr(g, mx + 240, my + 140, 66, 20, 4); g.fill();
  text(g, '您在此处', mx + 273, my + 154.5, { px: 10.6, weight: 600, fam: F_SANS, color: '#fdfaf0', sp: 1.4, align: 'center' });
  g.fillStyle = 'rgba(224,101,76,0.95)'; g.beginPath(); g.moveTo(mx + 288, my + 140); g.lineTo(mx + 294, my + 140); g.lineTo(mx + 294, my + 134); g.closePath(); g.fill();
  g.restore();
  // border landmark arrows inside the map
  text(g, '← 大教堂', mx + 12, my + 112, { px: 10.5, fam: F_SANS, color: P.ink2, sp: 0.8 });
  text(g, '玻璃宫 →', mx + mw - 12, my + 112, { px: 10.5, fam: F_SANS, color: P.ink2, sp: 0.8, align: 'right' });
  text(g, '↓ 大道长街 · 中央广场', mx + mw / 2, my + 191, { px: 10.5, fam: F_SANS, color: P.ink2, sp: 1.6, align: 'center' });
  // compass rose
  g.save(); g.translate(mx + mw - 26, my + 26);
  g.fillStyle = 'rgba(253,250,240,0.9)'; g.beginPath(); g.arc(0, 0, 16, 0, TAU); g.fill();
  g.strokeStyle = P.ink2; g.lineWidth = 1.2; g.beginPath(); g.arc(0, 0, 16, 0, TAU); g.stroke();
  g.fillStyle = P.coral; g.beginPath(); g.moveTo(0, -11); g.lineTo(3.4, 0); g.lineTo(0, 9); g.lineTo(-3.4, 0); g.closePath(); g.fill();
  g.fillStyle = P.ink2; g.beginPath(); g.moveTo(0, 11); g.lineTo(2.6, 0); g.lineTo(0, -8); g.lineTo(-2.6, 0); g.closePath(); g.fill();
  text(g, 'N', 0, -19, { px: 9, weight: 700, fam: F_SANS, color: P.ink2, align: 'center' });
  g.restore();
  g.restore(); // map clip

  // marker legend
  text(g, '① 导览牌  ·  ② 露台茶席  ·  ③ 写生角  ·  ④ 白城王宫', pw / 2, 486, { px: 11.6, fam: F_SERIF, color: P.ink2, sp: 0.8, align: 'center' });

  // ---- "from here" list
  text(g, '从这里出发  ·  FROM THE BELVEDERE', 34, 514, { px: 9.4, fam: F_SANS, color: P.brass, sp: 2.8 });
  rule(g, 34 + 214, pw - 34, 511, 'rgba(201,149,63,0.55)', 1);
  const rows = [
    ['大教堂 · 双塔钟楼', '西 · W'],
    ['玻璃宫 · 蓝顶温室', '东 · E'],
    ['大道长街 · 中央广场', '南 · S · 下台阶'],
    ['白城王宫 · 圆厅画廊', '北 · N · 正门'],
    ['云上茶席 · 云海之上', '西南 · SW'],
  ];
  for (let i = 0; i < rows.length; i++) {
    const y = 542 + i * 26;
    // bullet: little compass needle
    g.save(); g.translate(42, y - 5.5); g.rotate(i * 1.1);
    g.fillStyle = i === 0 ? P.coral : P.cobalt;
    g.beginPath(); g.moveTo(0, -6.2); g.lineTo(3.6, 4.2); g.lineTo(0, 2.2); g.lineTo(-3.6, 4.2); g.closePath(); g.fill();
    g.restore();
    text(g, rows[i][0], 58, y, { px: 18.5, weight: 600, fam: F_SERIF, color: P.ink, sp: 1.2 });
    text(g, rows[i][1], pw - 34, y - 1, { px: 11.6, fam: F_SANS, color: P.ink2, sp: 1.1, align: 'right' });
    if (i < rows.length - 1) rule(g, 58, pw - 34, y + 9, 'rgba(43,63,114,0.16)', 1);
  }

  // ---- brass plaque footer (the "展签" strip: who / when / hours)
  const fy = 656;
  const fg = g.createLinearGradient(0, fy, 0, ph);
  fg.addColorStop(0, '#d9b063'); fg.addColorStop(0.35, '#c99a4c'); fg.addColorStop(1, '#a87c38');
  g.fillStyle = fg; g.fillRect(0, fy, pw, ph - fy);
  g.fillStyle = P.goldB; g.fillRect(0, fy, pw, 1.6);
  g.fillStyle = 'rgba(70,45,15,0.45)'; g.fillRect(0, fy + 1.6, pw, 1.2);
  // screw heads
  for (const sx of [15, pw - 15]) { g.fillStyle = '#8a6527'; g.beginPath(); g.arc(sx, fy + 21, 4.2, 0, TAU); g.fill(); g.fillStyle = '#f2d695'; g.beginPath(); g.arc(sx - 1, fy + 20, 1.5, 0, TAU); g.fill(); }
  text(g, '白城露台 · 星历八一二年建', 30, fy + 26, { px: 12.2, weight: 600, fam: F_SERIF, color: '#fdf6e2', sp: 1.4 });
  text(g, '开放 05:00 – 23:00', pw - 30, fy + 26, { px: 11.2, fam: F_SANS, color: '#fdf6e2', sp: 1.0, align: 'right' });
  g.restore();
  // tiny inner paper edge
  g.save(); g.strokeStyle = 'rgba(60,42,20,0.35)'; g.lineWidth = 1.4; rr(g, px, py, pw, ph, 5); g.stroke(); g.restore();
}

// ================================================================ 2. PALACE NOTICE BOARD (迎宾告示)
// 496 x 720 · paper 396 x 560 at (50, 48)
export function drawNotice(g, W, H) {
  const px = 50, py = 48, pw = 396, ph = 560;
  stand(g, W, H, px, py, pw, ph);
  g.save(); rr(g, px, py, pw, ph, 5); g.clip(); g.translate(px, py);
  paper(g, pw, ph, { seed: 2207, grain: 1100 });

  // ---- header
  const hh = 94;
  const grd = g.createLinearGradient(0, 0, pw, hh);
  grd.addColorStop(0, '#153a9e'); grd.addColorStop(0.55, '#1a44c8'); grd.addColorStop(1, '#2a5fdc');
  g.fillStyle = grd; g.fillRect(0, 0, pw, hh);
  const rnd = mulberry32(77);
  for (let i = 0; i < 26; i++) { const x = rnd() * pw, y = rnd() * hh; g.fillStyle = 'rgba(255,240,200,' + (0.12 + rnd() * 0.3).toFixed(2) + ')'; g.beginPath(); g.arc(x, y, 0.7 + rnd() * 1.4, 0, TAU); g.fill(); }
  sunEmblem(g, 48, 47, 19, { rays: 12 });
  text(g, '白城王宫', 84, 52, { px: 33, weight: 700, fam: F_SERIF, color: '#fcf6e4', sp: 6 });
  text(g, 'THE PALACE  ·  WHITE CITY', 87, 74, { px: 9.2, fam: F_SANS, color: P.goldB, sp: 2.5 });
  text(g, '迎宾告示', pw - 28, 50, { px: 12, fam: F_SANS, color: 'rgba(252,246,228,0.88)', sp: 4, align: 'right' });
  text(g, 'NOTICE', pw - 28, 72, { px: 12.5, weight: 700, fam: F_LAT, color: P.goldB, sp: 2.6, align: 'right' });
  g.fillStyle = P.gold; g.fillRect(0, hh, pw, 3);

  // ---- title
  text(g, '今日开放', 32, 164, { px: 50, weight: 700, fam: F_SERIF, color: P.ink, sp: 8 });
  g.save(); g.fillStyle = P.coral; rr(g, 255, 128, 104, 34, 17); g.fill();
  text(g, '免费入内', 307, 151, { px: 16.5, weight: 600, fam: F_SERIF, color: '#fcf6e4', sp: 2.2, align: 'center' });
  g.restore();
  ruleDiamond(g, 32, pw - 32, 182, P.gold, 1.5);
  text(g, 'OPEN TODAY  ·  ALL VISITORS WELCOME', 32, 202, { px: 9.4, fam: F_SANS, color: P.ink2, sp: 2.4 });

  // ---- info rows with little icons
  const info = [
    ['clock', '正门开放', '09:00 – 18:00 · 日落前半小时止入'],
    ['door', '可参观', '圆厅 · 长廊 · 图书馆 · 宴会厅'],
    ['moon', '黄昏以后', '只开中庭与回廊，圆厅点灯至深夜'],
  ];
  for (let i = 0; i < info.length; i++) {
    const y = 232 + i * 36;
    const [ic, k, v] = info[i];
    drawIcon(g, ic, 44, y - 5, 9, P.cobalt, P.gold);
    text(g, k, 64, y, { px: 16, weight: 700, fam: F_SERIF, color: P.ink, sp: 1.6 });
    text(g, v, 146, y, { px: 10.8, fam: F_SANS, color: P.ink2, sp: 0.2 });
    if (i < info.length - 1) rule(g, 64, pw - 30, y + 13, 'rgba(43,63,114,0.14)', 1);
  }

  // ---- "today" card
  const cx = 30, cy = 330, cw = pw - 60, ch = 146;
  g.save();
  g.shadowColor = 'rgba(50,40,20,0.14)'; g.shadowBlur = 7; g.shadowOffsetY = 2;
  g.fillStyle = '#e9f3fb'; rr(g, cx, cy, cw, ch, 10); g.fill();
  g.restore();
  g.save(); rr(g, cx, cy, cw, ch, 10); g.clip(); g.fillStyle = P.coral; g.fillRect(cx, cy, 5, ch); g.restore();
  text(g, '今 日 三 件 事', cx + 22, cy + 30, { px: 10, fam: F_SANS, color: P.coral, sp: 3.2, weight: 700 });
  rule(g, cx + 112, cx + cw - 18, cy + 26, 'rgba(224,101,76,0.35)', 1);
  const notes = [
    ['一', '写生角照常开放。画布在露台西侧，鲸还没画完。'],
    ['二', '茶席午后三点开席，今日茶单在茶桌旁。'],
    ['三', '红毯上请勿喂鸽；白鸽会一路跟到圆厅。'],
  ];
  for (let i = 0; i < notes.length; i++) {
    const y = cy + 62 + i * 30;
    g.fillStyle = P.cobalt; g.beginPath(); g.arc(cx + 30, y - 5, 9.5, 0, TAU); g.fill();
    text(g, notes[i][0], cx + 30, y - 1, { px: 11, weight: 700, fam: F_SERIF, color: '#fdfaf0', align: 'center' });
    text(g, notes[i][1], cx + 48, y, { px: 12.8, fam: F_SERIF, color: P.ink, sp: 0.3 });
  }

  // ---- skyline + seal
  skyline(g, pw / 2 - 14, 514, 214, 34, 'rgba(26,68,200,0.17)');
  seal(g, pw - 62, 474, 32, { chars: ['白', '城', '王', '宫'], col: '#d0604c', alpha: 0.86, rot: -0.15 });

  // ---- footer
  rule(g, 32, pw - 32, 526, 'rgba(43,63,114,0.22)', 1);
  text(g, '白城王宫管理处  ·  星历八一二年', 32, 546, { px: 10.4, fam: F_SERIF, color: P.ink2, sp: 1.2 });
  text(g, '愿您在露台看得见鲸。', pw - 32, 546, { px: 11.4, weight: 600, fam: F_SERIF, color: P.brass, sp: 1.2, align: 'right' });
  g.restore();
  g.save(); g.strokeStyle = 'rgba(60,42,20,0.35)'; g.lineWidth = 1.4; rr(g, px, py, pw, ph, 5); g.stroke(); g.restore();
}

// tiny flat icons for the notice/guide
function drawIcon(g, kind, cx, cy, r, col, hi) {
  g.save(); g.translate(cx, cy);
  g.strokeStyle = col; g.fillStyle = col; g.lineWidth = 1.7; g.lineCap = 'round';
  if (kind === 'clock') {
    g.beginPath(); g.arc(0, 0, r, 0, TAU); g.stroke();
    g.beginPath(); g.moveTo(0, 0); g.lineTo(0, -r * 0.62); g.moveTo(0, 0); g.lineTo(r * 0.5, r * 0.18); g.stroke();
  } else if (kind === 'door') {
    g.beginPath(); g.moveTo(-r * 0.62, r); g.lineTo(-r * 0.62, -r * 0.7); g.quadraticCurveTo(0, -r * 1.3, r * 0.62, -r * 0.7); g.lineTo(r * 0.62, r); g.closePath(); g.stroke();
    g.beginPath(); g.arc(r * 0.26, r * 0.12, 1.5, 0, TAU); g.fill();
  } else if (kind === 'moon') {
    g.beginPath(); g.arc(0, 0, r * 0.86, 0.7, TAU - 0.7 + 1.2); g.stroke();
    g.fillStyle = hi; g.beginPath(); g.arc(-r * 0.2, -r * 0.1, r * 0.55, 0, TAU); g.fill();
    star4(g, r * 0.55, -r * 0.55, r * 0.34, hi);
  } else if (kind === 'cup') {
    teacup(g, 0, 0, r * 0.9, { col, hi, body: '#fdfaf0' });
  }
  g.restore();
}

// ================================================================ 3. TEA MENU (露台茶席 · 今日茶单)
// 384 x 600 · paper 296 x 448 at (44, 42)
export function drawTea(g, W, H) {
  const px = 44, py = 42, pw = 296, ph = 448;
  stand(g, W, H, px, py, pw, ph, { postW: 24 });
  g.save(); rr(g, px, py, pw, ph, 5); g.clip(); g.translate(px, py);
  paper(g, pw, ph, { seed: 3301, grain: 800 });
  // thin cobalt frame inside the paper
  g.strokeStyle = 'rgba(26,68,200,0.80)'; g.lineWidth = 2; rr(g, 11, 11, pw - 22, ph - 22, 7); g.stroke();
  g.strokeStyle = P.gold; g.lineWidth = 1; rr(g, 16, 16, pw - 32, ph - 32, 5); g.stroke();
  // corner ornaments
  for (const [x, y] of [[27, 27], [pw - 27, 27], [27, ph - 27], [pw - 27, ph - 27]]) star4(g, x, y, 5, P.gold);

  // header
  teacup(g, pw / 2, 56, 22, { col: P.cobalt, hi: P.gold, body: '#fdfaf0', steam: P.gold });
  text(g, '露台茶席', pw / 2, 112, { px: 38, weight: 700, fam: F_SERIF, color: P.ink, sp: 8, align: 'center' });
  text(g, 'THE BELVEDERE TEA', pw / 2, 131, { px: 9.2, fam: F_SANS, color: P.ink2, sp: 3.2, align: 'center' });
  ruleDiamond(g, 34, pw - 34, 144, P.gold, 1.3);
  text(g, '今 日 茶 单  ·  MENU', pw / 2, 163, { px: 9.6, fam: F_SANS, color: P.brass, sp: 2.6, align: 'center', weight: 700 });

  const items = [
    ['云顶白茶', '三枚', '云端采的春白茶，回甘很长'],
    ['玫瑰气泡水', '二枚', '露台花园的玫瑰，加一点气泡'],
    ['蜂蜜黄油酥', '两枚', '现烤，配茶刚好'],
    ['写生特调 · 蓝柑苏打', '三枚', '颜色像画布另一边的天空'],
  ];
  let y = 190;
  for (let i = 0; i < items.length; i++) {
    const [nm, pr, ds] = items[i];
    text(g, nm, 30, y, { px: 18.5, weight: 700, fam: F_SERIF, color: P.ink, sp: 0.8 });
    text(g, pr, pw - 30, y, { px: 13, weight: 600, fam: F_SERIF, color: P.coral, sp: 1.0, align: 'right' });
    // dotted leader between name and price
    const setW = (() => { setFont(g, 700, 18.5, F_SERIF); return trackW(g, nm, 0.8); })();
    g.save(); g.strokeStyle = 'rgba(43,63,114,0.30)'; g.lineWidth = 1.2; g.setLineDash([1.5, 3.4]);
    g.beginPath(); g.moveTo(30 + setW + 10, y - 5); g.lineTo(pw - 30 - 36, y - 5); g.stroke(); g.setLineDash([]); g.restore();
    text(g, ds, 30, y + 17, { px: 11.2, fam: F_SERIF, color: P.ink2, sp: 0.3 });
    y += 52;
  }
  // footer
  rule(g, 30, pw - 30, 384, 'rgba(43,63,114,0.28)', 1);
  text(g, '午后三点开席 · 日落收席', pw / 2, 403, { px: 11.8, weight: 600, fam: F_SERIF, color: P.ink2, sp: 1.2, align: 'center' });
  text(g, '茶资以铜币计 · 添水自便', pw / 2, 420, { px: 10.2, fam: F_SANS, color: P.ink3, sp: 1.2, align: 'center' });
  // little sprigs in the top corners
  sprig(g, 28, 40, 36, 0.5, 'rgba(79,154,78,0.85)', { leaf: 'rgba(79,154,78,0.75)', n: 4, lw: 1.6 });
  sprig(g, pw - 28, 40, 36, Math.PI - 0.5, 'rgba(79,154,78,0.85)', { leaf: 'rgba(79,154,78,0.75)', n: 4, lw: 1.6 });
  g.restore();
  g.save(); g.strokeStyle = 'rgba(60,42,20,0.35)'; g.lineWidth = 1.4; rr(g, px, py, pw, ph, 5); g.stroke(); g.restore();
}

// ================================================================ 4. PAINTER'S CORNER POSTER (写生角 · 画中世界)
// 360 x 520 · paper 280 x 384 at (40, 40)
export function drawPoster(g, W, H) {
  const px = 40, py = 40, pw = 280, ph = 384;
  stand(g, W, H, px, py, pw, ph, { postW: 22 });
  g.save(); rr(g, px, py, pw, ph, 5); g.clip(); g.translate(px, py);
  paper(g, pw, ph, { seed: 4409, grain: 700 });

  // ---- cobalt title band
  const hh = 82;
  const grd = g.createLinearGradient(0, 0, pw, hh);
  grd.addColorStop(0, '#153a9e'); grd.addColorStop(0.55, '#1a44c8'); grd.addColorStop(1, '#2a5fdc');
  g.fillStyle = grd; g.fillRect(0, 0, pw, hh);
  const rnd = mulberry32(53);
  for (let i = 0; i < 22; i++) { const x = rnd() * pw, y = rnd() * hh; g.fillStyle = 'rgba(255,240,200,' + (0.12 + rnd() * 0.3).toFixed(2) + ')'; g.beginPath(); g.arc(x, y, 0.7 + rnd() * 1.3, 0, TAU); g.fill(); }
  text(g, 'THE PAINTER’S CORNER', pw / 2, 28, { px: 8.6, fam: F_SANS, color: P.goldB, sp: 3.0, align: 'center' });
  text(g, '写生角', pw / 2, 70, { px: 42, weight: 700, fam: F_SERIF, color: '#fcf6e4', sp: 12, align: 'center' });
  g.fillStyle = P.gold; g.fillRect(0, hh, pw, 2.6);
  sprig(g, 16, 42, 34, 0.7, 'rgba(255,220,160,0.8)', { leaf: 'rgba(255,220,160,0.7)', n: 4, lw: 1.6 });
  sprig(g, pw - 16, 42, 34, Math.PI - 0.7, 'rgba(255,220,160,0.8)', { leaf: 'rgba(255,220,160,0.7)', n: 4, lw: 1.6 });

  // ---- illustration: the view from the easel (sky, sun, cloud, city, whale, easel)
  const ix = 14, iy = 92, iw = pw - 28, ih = 176;
  g.save(); rr(g, ix, iy, iw, ih, 9); g.clip();
  const sk = g.createLinearGradient(0, iy, 0, iy + ih);
  sk.addColorStop(0, '#2f6ed6'); sk.addColorStop(0.42, '#6aa9e8'); sk.addColorStop(0.72, '#cfe8fb'); sk.addColorStop(1, '#fdf6e6');
  g.fillStyle = sk; g.fillRect(ix, iy, iw, ih);
  // sun + halo
  g.fillStyle = 'rgba(255,236,180,0.35)'; g.beginPath(); g.arc(ix + iw - 56, iy + 44, 30, 0, TAU); g.fill();
  sunEmblem(g, ix + iw - 56, iy + 44, 13, { rays: 12, col: '#ffe3a2', hi: '#fff3d2', core: '#f2b64a' });
  // clouds
  cloud(g, ix + 48, iy + 52, 62, '#ffffff', 0.94);
  cloud(g, ix + 150, iy + 36, 44, '#ffffff', 0.8);
  cloud(g, ix + 92, iy + 92, 40, '#ffffff', 0.62);
  cloud(g, ix + iw - 26, iy + 94, 46, '#ffffff', 0.72);
  // cloud sea
  const cs = g.createLinearGradient(0, iy + 118, 0, iy + ih);
  cs.addColorStop(0, 'rgba(255,252,242,0.0)'); cs.addColorStop(0.35, '#fbf8ef'); cs.addColorStop(1, '#e7eef8');
  g.fillStyle = cs; g.fillRect(ix, iy + 110, iw, ih - 110);
  // city silhouette rising out of the cloud sea
  skyline(g, ix + iw * 0.52, iy + 142, 186, 78, '#3d5aa8');
  skyline(g, ix + iw * 0.52, iy + 142, 186, 78, 'rgba(253,250,240,0.0)');
  // twin spires highlight (cathedral) at left of the skyline
  g.fillStyle = '#33467a';
  for (const sx of [-40, -26]) {
    const sx0 = ix + iw * 0.52 + sx;
    g.fillRect(sx0 - 4, iy + 96, 8, 46);
    g.beginPath(); g.moveTo(sx0 - 5, iy + 96); g.lineTo(sx0, iy + 72); g.lineTo(sx0 + 5, iy + 96); g.closePath(); g.fill();
    g.fillStyle = P.goldB; g.beginPath(); g.arc(sx0, iy + 82, 2.2, 0, TAU); g.fill(); g.fillStyle = '#33467a';
  }
  // the whale, gliding over the towers
  whale(g, ix + 72, iy + 74, 84, { col: '#244fae', belly: '#bcd8f2' });
  // little spout sparkles
  for (const [sx, sy] of [[ix + 46, iy + 54], [ix + 52, iy + 46], [ix + 60, iy + 42]]) star4(g, sx, sy, 3.4, '#fff6d8', 0.9);
  // foreground: little easel on the deck
  g.save(); g.translate(ix + iw - 46, iy + ih - 14);
  g.strokeStyle = '#7c5c33'; g.lineWidth = 2.6; g.lineCap = 'round';
  g.beginPath(); g.moveTo(-13, 0); g.lineTo(2, -34); g.stroke();
  g.beginPath(); g.moveTo(13, 0); g.lineTo(-2, -34); g.stroke();
  g.fillStyle = '#fdfaf0'; g.strokeStyle = '#b28a55'; g.lineWidth = 2.4;
  g.beginPath(); g.moveTo(-17, -37); g.lineTo(17, -37); g.lineTo(15, -13); g.lineTo(-15, -13); g.closePath(); g.fill(); g.stroke();
  g.fillStyle = '#2f6ed6'; g.fillRect(-11, -33, 22, 8);
  g.fillStyle = '#f7c948'; g.beginPath(); g.arc(5, -30, 3, 0, TAU); g.fill();
  g.restore();
  g.restore(); // illustration clip
  g.strokeStyle = 'rgba(26,68,200,0.55)'; g.lineWidth = 1.6; rr(g, ix, iy, iw, ih, 9); g.stroke();

  // ---- copy
  text(g, '等一头鲸，', pw / 2, 296, { px: 24, weight: 700, fam: F_SERIF, color: P.ink, sp: 2.2, align: 'center' });
  text(g, '从塔尖后面游出来。', pw / 2, 326, { px: 24, weight: 700, fam: F_SERIF, color: P.ink, sp: 2.2, align: 'center' });
  ruleDiamond(g, 66, pw - 66, 338, P.gold, 1.3);
  text(g, '画布的另一边是天空 —— 走近看看。', pw / 2, 356, { px: 12.2, fam: F_SERIF, color: P.ink2, sp: 0.6, align: 'center' });
  text(g, '画架与画布备于露台西侧  ·  请勿触摸', pw / 2, 375, { px: 8.4, fam: F_SANS, color: P.brass, sp: 1.4, align: 'center' });
  g.restore();
  g.save(); g.strokeStyle = 'rgba(60,42,20,0.35)'; g.lineWidth = 1.4; rr(g, px, py, pw, ph, 5); g.stroke(); g.restore();
}

// ================================================================ 5. EXHIBIT LABEL (写生角展签)
// 300 x 240 · paper 232 x 150 at (34, 36), single post below
export function drawLabel(g, W, H) {
  const px = 34, py = 36, pw = 232, ph = 150;
  // ---- single-post lectern stand (cutout)
  const postW = 16, cxp = W / 2;
  g.save();
  g.fillStyle = 'rgba(40,28,14,0.16)'; g.beginPath(); g.ellipse(cxp, H - 8, 46, 7, 0, 0, TAU); g.fill();
  const pg = g.createLinearGradient(cxp - postW / 2, 0, cxp + postW / 2, 0);
  pg.addColorStop(0, P.woodD); pg.addColorStop(0.35, P.woodL); pg.addColorStop(0.6, P.woodHi); pg.addColorStop(1, P.woodD);
  g.fillStyle = pg; rr(g, cxp - postW / 2, py + ph - 4, postW, H - 10 - (py + ph - 4), 4); g.fill();
  g.strokeStyle = 'rgba(64,42,18,0.6)'; g.lineWidth = 1.4; rr(g, cxp - postW / 2, py + ph - 4, postW, H - 10 - (py + ph - 4), 4); g.stroke();
  // foot
  g.fillStyle = P.woodD; rr(g, cxp - 46, H - 18, 92, 12, 5); g.fill();
  g.fillStyle = P.woodL; rr(g, cxp - 42, H - 18, 84, 4, 2); g.fill();
  // board backing
  g.fillStyle = 'rgba(45,30,12,0.22)'; rr(g, px - 8, py - 4, pw + 26, ph + 26, 11); g.fill();
  const bg = g.createLinearGradient(px - 14, py - 14, px + pw + 14, py + ph + 14);
  bg.addColorStop(0, P.woodHi); bg.addColorStop(0.35, P.woodL); bg.addColorStop(0.68, P.wood); bg.addColorStop(1, P.woodD);
  g.fillStyle = bg; rr(g, px - 14, py - 14, pw + 28, ph + 28, 11); g.fill();
  g.strokeStyle = 'rgba(64,42,18,0.72)'; g.lineWidth = 2; rr(g, px - 14, py - 14, pw + 28, ph + 28, 11); g.stroke();
  g.strokeStyle = 'rgba(255,238,205,0.6)'; g.lineWidth = 1.2; rr(g, px - 11.5, py - 11.5, pw + 23, ph + 23, 9); g.stroke();
  g.strokeStyle = P.gold; g.lineWidth = 2.4; rr(g, px - 5.5, py - 5.5, pw + 11, ph + 11, 5); g.stroke();
  g.restore();

  // ---- paper
  g.save(); rr(g, px, py, pw, ph, 4); g.clip(); g.translate(px, py);
  paper(g, pw, ph, { seed: 5501, grain: 420, base: '#faf5e8' });
  g.strokeStyle = 'rgba(26,68,200,0.72)'; g.lineWidth = 1.6; rr(g, 8, 8, pw - 16, ph - 16, 3); g.stroke();
  // little blue daub swatch (whale blue) + sparkle
  g.fillStyle = '#1a44c8'; g.beginPath(); g.ellipse(30, 36, 13, 10, -0.4, 0, TAU); g.fill();
  g.fillStyle = '#3a8ce0'; g.beginPath(); g.ellipse(33, 33, 8, 5.5, -0.5, 0, TAU); g.fill();
  star4(g, 38, 29, 3.6, '#fdf6e4');
  text(g, '《等一头鲸》', 54, 36, { px: 23, weight: 700, fam: F_SERIF, color: P.ink, sp: 1.2 });
  text(g, 'EXHIBIT  ·  未完成', pw - 18, 34, { px: 7.8, fam: F_SANS, color: P.brass, sp: 1.4, align: 'right' });
  rule(g, 18, pw - 18, 46, 'rgba(201,149,63,0.8)', 1.1);
  text(g, '纸本水粉  ·  露台写生  ·  作者不详', 20, 63, { px: 10.6, fam: F_SERIF, color: P.ink2, sp: 0.6 });
  text(g, '“鲸画不完，因为它一直在动。”', 20, 84, { px: 11.4, weight: 600, fam: F_SERIF, color: P.ink, sp: 0.3 });
  text(g, '画布的另一边是天空：把眼睛贴到画上，', 20, 104, { px: 9.8, fam: F_SERIF, color: P.ink2, sp: 0.2 });
  text(g, '能听见很远的地方，有金属环慢慢转过去。', 20, 119, { px: 9.8, fam: F_SERIF, color: P.ink2, sp: 0.2 });
  text(g, '写生角  ·  请勿触摸画布', 20, 136, { px: 8.4, fam: F_SANS, color: P.brass, sp: 1.4 });
  text(g, 'No. 03', pw - 18, 136, { px: 8, weight: 700, fam: F_LAT, color: P.ink3, sp: 1, align: 'right' });
  g.restore();
  g.save(); g.strokeStyle = 'rgba(60,42,20,0.35)'; g.lineWidth = 1.3; rr(g, px, py, pw, ph, 4); g.stroke(); g.restore();
}

// ================================================================ R28 · 大道长街 · 灯杆旗（5 款）
// 320×680 的透明抠图：顶部 0..48 px 是铁艺吊带 + 黄铜横杆 + 球头（世界坐标里正好压在灯柱横臂
// y 4.00–4.10 上）；旗布在 x 14..306、y 46..668，底边浅燕尾 + 金边。世界尺寸 0.96 m × 2.04 m
// （PX_PER_M = 1000/3）。两面各一片 quad（背面 right = −X），所以文字 / 图案双面都可读。
export const FLAG_CELL = [320, 680];
export const FLAG_PX_PER_M = 1000 / 3;
export const FLAG_THEMES = [
  { key: 'opera', draw: drawFlagOpera },
  { key: 'ring', draw: drawFlagRing },
  { key: 'bloom', draw: drawFlagBloom },
  { key: 'star', draw: drawFlagStar },
  { key: 'market', draw: drawFlagMarket },
];

const FLAG_L = 14, FLAG_R = 306, FLAG_T = 46, FLAG_B = 668, FLAG_NOTCH = 20;

function flagClothPath(g, W) {
  g.beginPath();
  g.moveTo(FLAG_L, FLAG_T); g.lineTo(FLAG_R, FLAG_T); g.lineTo(FLAG_R, FLAG_B);
  g.lineTo(W / 2, FLAG_B - FLAG_NOTCH); g.lineTo(FLAG_L, FLAG_B); g.closePath();
}
function flagHanger(g, W) {
  // two iron straps clamped over the lamp arm + scroll curls
  g.save(); g.strokeStyle = '#3b465c'; g.lineWidth = 3.2; g.lineCap = 'round';
  for (const dir of [-1, 1]) {
    g.beginPath(); g.moveTo(160 + dir * 20, 14); g.bezierCurveTo(160 + dir * 46, 3, 160 + dir * 74, 10, 160 + dir * 70, 25); g.stroke();
    g.fillStyle = '#3b465c'; g.beginPath(); g.arc(160 + dir * 62, 25, 5.4, 0, TAU); g.fill();
    g.fillStyle = '#6b7891'; g.beginPath(); g.arc(160 + dir * 62, 25, 2, 0, TAU); g.fill();
  }
  g.restore();
  for (const sx of [86, 234]) {
    const grd = g.createLinearGradient(sx - 6, 0, sx + 6, 0);
    grd.addColorStop(0, '#1c2333'); grd.addColorStop(0.42, '#4a5568'); grd.addColorStop(0.62, '#6b7891'); grd.addColorStop(1, '#232b3d');
    g.fillStyle = grd; rr(g, sx - 6, 0, 12, 48, 3); g.fill();
    g.strokeStyle = 'rgba(10,14,24,0.75)'; g.lineWidth = 1.2; rr(g, sx - 6, 0, 12, 48, 3); g.stroke();
    g.fillStyle = P.gold; g.beginPath(); g.arc(sx, 30, 2.7, 0, TAU); g.fill();
    g.fillStyle = '#fff0c8'; g.beginPath(); g.arc(sx - 0.8, 29.2, 1.0, 0, TAU); g.fill();
  }
  // brass rod + finials
  g.save(); g.shadowColor = 'rgba(8,10,26,0.45)'; g.shadowBlur = 5; g.shadowOffsetY = 2.5;
  const rg = g.createLinearGradient(0, 39, 0, 50);
  rg.addColorStop(0, '#f6dca0'); rg.addColorStop(0.38, '#dcb062'); rg.addColorStop(0.74, '#b18335'); rg.addColorStop(1, '#7c5a22');
  g.fillStyle = rg; rr(g, 22, 39, W - 44, 11, 5.5); g.fill();
  g.restore();
  g.strokeStyle = 'rgba(70,46,18,0.78)'; g.lineWidth = 1.4; rr(g, 22, 39, W - 44, 11, 5.5); g.stroke();
  g.strokeStyle = 'rgba(255,244,210,0.6)'; g.lineWidth = 1.1; g.beginPath(); g.moveTo(30, 42); g.lineTo(W - 30, 42); g.stroke();
  for (const fx of [20, W - 20]) {
    g.fillStyle = '#c9953f'; g.beginPath(); g.arc(fx, 44.5, 7.6, 0, TAU); g.fill();
    g.strokeStyle = 'rgba(60,40,14,0.82)'; g.lineWidth = 1.4; g.beginPath(); g.arc(fx, 44.5, 7.6, 0, TAU); g.stroke();
    g.fillStyle = '#ffe9bc'; g.beginPath(); g.arc(fx - 2, 42.4, 2.5, 0, TAU); g.fill();
  }
}
function flagBase(g, W, H, o) {
  // cloth
  g.save(); flagClothPath(g, W);
  const grd = g.createLinearGradient(0, FLAG_T, 0, FLAG_B);
  grd.addColorStop(0, o.bg[0]); grd.addColorStop(1, o.bg[1]);
  g.fillStyle = grd; g.fill(); g.clip();
  // woven texture
  for (let x = FLAG_L + 2; x < FLAG_R; x += 5) { g.fillStyle = (Math.round(x) % 10 < 5) ? 'rgba(255,255,255,0.028)' : 'rgba(0,0,0,0.036)'; g.fillRect(x, FLAG_T, 1.4, FLAG_B - FLAG_T); }
  // broad silk sheen: darker edges, soft light bands
  const sh = g.createLinearGradient(FLAG_L, 0, FLAG_R, 0);
  sh.addColorStop(0, 'rgba(0,0,0,0.20)'); sh.addColorStop(0.11, 'rgba(255,255,255,0.07)'); sh.addColorStop(0.30, 'rgba(255,255,255,0)');
  sh.addColorStop(0.62, 'rgba(0,0,0,0)'); sh.addColorStop(0.86, 'rgba(0,0,0,0.10)'); sh.addColorStop(1, 'rgba(0,0,0,0.24)');
  g.fillStyle = sh; g.fillRect(FLAG_L, FLAG_T, FLAG_R - FLAG_L, FLAG_B - FLAG_T);
  const rnd = mulberry32(o.seed || 101);
  for (let i = 0; i < 520; i++) {
    g.fillStyle = rnd() < 0.5 ? 'rgba(255,255,255,' + (0.02 + rnd() * 0.05).toFixed(3) + ')' : 'rgba(0,0,0,' + (0.02 + rnd() * 0.05).toFixed(3) + ')';
    g.fillRect(FLAG_L + rnd() * (FLAG_R - FLAG_L), FLAG_T + rnd() * (FLAG_B - FLAG_T), 1.5, 2.2);
  }
  // shadow under the top rod
  const hs = g.createLinearGradient(0, FLAG_T, 0, FLAG_T + 30);
  hs.addColorStop(0, 'rgba(0,0,0,0.46)'); hs.addColorStop(0.5, 'rgba(0,0,0,0.16)'); hs.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = hs; g.fillRect(FLAG_L, FLAG_T, FLAG_R - FLAG_L, 30);
  // gold hem along the swallowtail
  const hg = g.createLinearGradient(0, FLAG_B - 32, 0, FLAG_B);
  hg.addColorStop(0, '#e8b45f'); hg.addColorStop(0.45, '#c9953f'); hg.addColorStop(1, '#9a6f2c');
  g.fillStyle = hg; g.fillRect(FLAG_L, FLAG_B - 32, FLAG_R - FLAG_L, 38);
  g.fillStyle = o.hemHi || P.goldB; g.fillRect(FLAG_L, FLAG_B - 32, FLAG_R - FLAG_L, 2.2);
  g.fillStyle = 'rgba(56,36,12,0.5)'; g.fillRect(FLAG_L, FLAG_B - 29.4, FLAG_R - FLAG_L, 1.4);
  g.strokeStyle = 'rgba(60,40,14,0.32)'; g.lineWidth = 1;
  for (let x = FLAG_L + 4; x < FLAG_R; x += 6) { g.beginPath(); g.moveTo(x, FLAG_B - 27); g.lineTo(x + 1.4, FLAG_B - 1); g.stroke(); }
  g.restore();
  // double rule border
  g.save();
  g.strokeStyle = o.border || 'rgba(255,220,160,0.82)'; g.lineWidth = 2; rr(g, FLAG_L + 12, FLAG_T + 9, FLAG_R - FLAG_L - 24, 570, 5); g.stroke();
  g.strokeStyle = o.border2 || 'rgba(255,220,160,0.32)'; g.lineWidth = 1; rr(g, FLAG_L + 16.5, FLAG_T + 13.5, FLAG_R - FLAG_L - 33, 561, 4); g.stroke();
  g.restore();
  flagHanger(g, W);
}
function medallion(g, r, o = {}) {
  g.save(); g.shadowColor = 'rgba(8,10,26,0.40)'; g.shadowBlur = 14; g.shadowOffsetY = 5;
  g.fillStyle = o.ring || P.gold; g.beginPath(); g.arc(0, 0, r + 5.4, 0, TAU); g.fill(); g.restore();
  g.fillStyle = o.ringHi || P.goldB; g.beginPath(); g.arc(0, 0, r + 2.0, 0, TAU); g.fill();
  g.fillStyle = o.ring || P.gold; g.beginPath(); g.arc(0, 0, r + 1.0, 0, TAU); g.fill();
  g.fillStyle = o.disk || P.paperHi; g.beginPath(); g.arc(0, 0, r, 0, TAU); g.fill();
}
function medallionRing(g, r, col) { g.strokeStyle = col || 'rgba(20,38,77,0.5)'; g.lineWidth = 1.8; g.beginPath(); g.arc(0, 0, r - 1.4, 0, TAU); g.stroke(); }
function leaf(g, x, y, len, ang, col, vein) {
  g.save(); g.translate(x, y); g.rotate(ang);
  g.fillStyle = col; g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(len * 0.45, -len * 0.36, len, 0); g.quadraticCurveTo(len * 0.45, len * 0.36, 0, 0); g.fill();
  g.strokeStyle = vein || 'rgba(255,255,255,0.35)'; g.lineWidth = 1.1; g.beginPath(); g.moveTo(3, 0); g.lineTo(len - 4, 0); g.stroke();
  g.restore();
}
function flower(g, cx, cy, r, o = {}) {
  const petals = o.petals || 6, rings = o.rings || 2;
  g.save(); g.translate(cx, cy); g.rotate(o.rot || 0);
  for (let ring = 0; ring < rings; ring++) {
    const pr = r * (ring === 0 ? 0.60 : 0.40), ry = pr * (ring === 0 ? 0.56 : 0.50);
    for (let i = 0; i < petals; i++) {
      g.save(); g.rotate((i / petals) * TAU + ring * (Math.PI / petals));
      g.fillStyle = ring === 0 ? (o.col || '#e0654c') : (o.col2 || '#ef8fa2');
      g.beginPath(); g.ellipse(0, -r + pr, ry, pr, 0, 0, TAU); g.fill(); g.restore();
    }
  }
  g.fillStyle = o.core || P.gold; g.beginPath(); g.arc(0, 0, r * 0.23, 0, TAU); g.fill();
  g.fillStyle = 'rgba(255,246,214,0.82)'; g.beginPath(); g.arc(-r * 0.06, -r * 0.07, r * 0.085, 0, TAU); g.fill();
  g.restore();
}
function flagLayout(g, W, H, o) {
  flagBase(g, W, H, o);
  const cx = W / 2;
  // kicker with short side rules
  setFont(g, 700, o.kickerPx || 12, F_SANS);
  const kw = trackW(g, o.kicker, o.kickerSp == null ? 2.6 : o.kickerSp);
  text(g, o.kicker, cx, 98, { px: o.kickerPx || 12, weight: 700, fam: F_SANS, color: o.kickerCol || o.accent || P.goldB, sp: o.kickerSp == null ? 2.6 : o.kickerSp, align: 'center' });
  g.save(); g.strokeStyle = o.kickerCol || o.accent || P.goldB; g.globalAlpha = 0.6; g.lineWidth = 1.2;
  g.beginPath(); g.moveTo(cx - kw / 2 - 28, 94); g.lineTo(cx - kw / 2 - 11, 94); g.moveTo(cx + kw / 2 + 11, 94); g.lineTo(cx + kw / 2 + 28, 94); g.stroke(); g.restore();
  // medallion motif
  g.save(); g.translate(cx, o.motifY || 196); o.motif(g, o.r || 79); g.restore();
  // title
  let ty = o.titleY || 352;
  if (o.titleShadow) { g.save(); g.shadowColor = 'rgba(8,10,26,0.45)'; g.shadowBlur = 5; g.shadowOffsetY = 2.6; }
  for (const ln of o.title) {
    const px = fitPx(g, ln, 258, o.titlePx || 86, 700, F_SERIF, o.titleSp == null ? 8 : o.titleSp);
    text(g, ln, cx, ty, { px, weight: 700, fam: F_SERIF, color: o.titleCol || P.ink, sp: o.titleSp == null ? 8 : o.titleSp, align: 'center' });
    ty += o.titleGap || 86;
  }
  if (o.titleShadow) g.restore();
  ty -= (o.titleGap || 86);
  // English + rule
  const enY = ty + (o.enGap || 30);
  text(g, o.en, cx, enY, { px: o.enPx || 10.2, weight: 600, fam: F_SANS, color: o.enCol || o.titleCol || P.ink, sp: o.enSp == null ? 2.4 : o.enSp, align: 'center', alpha: 0.94 });
  ruleDiamond(g, 56, W - 56, enY + 16, o.ruleCol || P.gold, 1.3);
  // info lines: [text, px, weight, family, colour, spacing, advance]
  let iy = enY + 44;
  for (const ln of o.info || []) {
    text(g, ln[0], cx, iy, { px: ln[1], weight: ln[2] || 600, fam: ln[3] || F_SERIF, color: ln[4] || o.titleCol || P.ink, sp: ln[5] == null ? 0.6 : ln[5], align: 'center' });
    iy += ln[6] || (ln[1] + 10);
  }
  if (o.ornament) { for (const dx of [-22, 0, 22]) star4(g, cx + dx, 563, dx === 0 ? 4.6 : 3.2, o.accent || P.gold, 0.9); }
  // footer
  if (o.footer) {
    g.save(); g.strokeStyle = o.footCol || P.goldB; g.globalAlpha = 0.42; g.lineWidth = 1;
    g.beginPath(); g.moveTo(64, 588); g.lineTo(W - 64, 588); g.stroke();
    g.restore();
    text(g, o.footer, cx, 605, { px: 9.6, weight: 600, fam: F_SANS, color: o.footCol || P.goldB, sp: 2.2, align: 'center' });
  }
}

// ---- motif 1 · 歌剧季《鲸过塔尖》：象牙徽章里，鲸游过双塔与穹顶
function flagMotifOpera(g, r) {
  medallion(g, r, { disk: '#f8f1df' });
  g.save(); g.beginPath(); g.arc(0, 0, r - 1.5, 0, TAU); g.clip();
  const sk = g.createLinearGradient(0, -r, 0, r);
  sk.addColorStop(0, '#d5e7fb'); sk.addColorStop(0.5, '#f6f2e4'); sk.addColorStop(1, '#efe4ca');
  g.fillStyle = sk; g.fillRect(-r, -r, 2 * r, 2 * r);
  // coral crescent moon + stars
  g.fillStyle = '#e0654c'; g.beginPath(); g.arc(42, -42, 16, 0, TAU); g.fill();
  g.fillStyle = '#eef0f6'; g.beginPath(); g.arc(36, -47, 14.4, 0, TAU); g.fill();
  const rnd = mulberry32(2201);
  for (let i = 0; i < 18; i++) star4(g, -r + 9 + rnd() * (2 * r - 18), -r + 9 + rnd() * 66, 1.5 + rnd() * 2.2, '#c9953f', 0.5 + rnd() * 0.4);
  // city silhouette: dome + twin spires + mansards
  skyline(g, 0, 54, 160, 72, '#2a3f8e');
  g.fillStyle = '#3a55ad'; g.beginPath(); g.arc(0, 54 - 72 * 0.62, 17, Math.PI, 0); g.fill();
  g.fillStyle = P.gold; g.beginPath(); g.arc(0, 54 - 72 * 0.62 - 19, 3.2, 0, TAU); g.fill();
  g.fillStyle = 'rgba(255,220,160,0.9)'; for (let i = -5; i <= 5; i++) g.fillRect(i * 12 - 2, 44, 4, 7);
  // the whale crossing in front of the spires
  whale(g, -6, -18, 124, { col: '#1a44c8', belly: '#bcd8f2' });
  for (const [sx, sy, sr] of [[-44, -46, 3.8], [-35, -54, 2.8], [-26, -59, 2.1], [4, -46, 2.5]]) star4(g, sx, sy, sr, '#fff6d8', 0.95);
  // wind ribbons
  g.save(); g.strokeStyle = 'rgba(255,220,160,0.75)'; g.lineWidth = 1.8; g.lineCap = 'round';
  g.beginPath(); g.moveTo(-r + 4, 10); g.bezierCurveTo(-32, 0, -18, 22, 8, 10); g.stroke();
  g.beginPath(); g.moveTo(14, 26); g.bezierCurveTo(36, 16, 52, 32, r - 6, 18); g.stroke();
  g.restore();
  g.restore();
  medallionRing(g, r, P.gold);
}
// ---- motif 2 · 环线：钴蓝徽章里一圈金轨、小列车和 26 分的钟面
function flagMotifRing(g, r) {
  medallion(g, r, { disk: '#16358c' });
  g.save(); g.beginPath(); g.arc(0, 0, r - 1.5, 0, TAU); g.clip();
  const bg = g.createRadialGradient(0, -12, 6, 0, 0, r);
  bg.addColorStop(0, '#3068e6'); bg.addColorStop(0.55, '#1a3fa6'); bg.addColorStop(1, '#0d2264');
  g.fillStyle = bg; g.fillRect(-r, -r, 2 * r, 2 * r);
  const rnd = mulberry32(3307);
  for (let i = 0; i < 20; i++) star4(g, -r + 10 + rnd() * (2 * r - 20), -r + 10 + rnd() * (2 * r - 20), 1.4 + rnd() * 1.8, '#ffe6b4', 0.32 + rnd() * 0.42);
  // the loop: silver glow + gold track + cyan light band
  g.strokeStyle = 'rgba(201,224,255,0.5)'; g.lineWidth = 8.5; g.beginPath(); g.arc(0, 0, 58, 0, TAU); g.stroke();
  g.strokeStyle = P.gold; g.lineWidth = 3.2; g.beginPath(); g.arc(0, 0, 58, 0, TAU); g.stroke();
  g.save(); g.strokeStyle = 'rgba(120,232,236,0.9)'; g.lineWidth = 1.8; g.setLineDash([5, 4]); g.beginPath(); g.arc(0, 0, 66, 0, TAU); g.stroke(); g.restore();
  g.strokeStyle = 'rgba(255,236,196,0.5)'; g.lineWidth = 1.2;
  for (let i = 0; i < 40; i++) { const a = (i / 40) * TAU; g.beginPath(); g.moveTo(Math.cos(a) * 53.4, Math.sin(a) * 53.4); g.lineTo(Math.cos(a) * 62.6, Math.sin(a) * 62.6); g.stroke(); }
  // stations (degrees: 0 = east, 90 = south)
  const st = (deg, col, rad) => { const a = (deg * Math.PI) / 180; g.fillStyle = '#fbf4e2'; g.beginPath(); g.arc(Math.cos(a) * 58, Math.sin(a) * 58, rad + 2.4, 0, TAU); g.fill(); g.fillStyle = col; g.beginPath(); g.arc(Math.cos(a) * 58, Math.sin(a) * 58, rad, 0, TAU); g.fill(); };
  st(58, P.coral, 5.6); st(4, P.gold, 4.6); st(270, P.gold, 4.6); st(196, P.gold, 4.6);
  // little train: 3 double-deck coaches + streamline head, clockwise
  const arc = (a0, a1, col, lw) => { g.save(); g.strokeStyle = col; g.lineWidth = lw; g.lineCap = 'butt'; g.beginPath(); g.arc(0, 0, 58, (a0 * Math.PI) / 180, (a1 * Math.PI) / 180); g.stroke(); g.restore(); };
  arc(112, 120.5, '#f6efdd', 10); arc(122.5, 131, '#f6efdd', 10); arc(133, 141.5, '#f6efdd', 10); arc(143, 153.5, '#ffe2a8', 11);
  for (const [a0, a1] of [[113.4, 119], [123.9, 129.5], [134.4, 140], [144.6, 151.6]]) arc(a0, a1, '#1a44c8', 2.8);
  g.save(); g.strokeStyle = P.gold; g.lineWidth = 1.4; g.beginPath(); g.arc(0, 0, 58, (112 * Math.PI) / 180, (153.5 * Math.PI) / 180); g.stroke(); g.restore();
  { const a = (154.5 * Math.PI) / 180, hx = Math.cos(a) * 58, hy = Math.sin(a) * 58; g.fillStyle = 'rgba(255,246,216,0.35)'; g.beginPath(); g.arc(hx, hy, 9, 0, TAU); g.fill(); g.fillStyle = '#fff6d8'; g.beginPath(); g.arc(hx, hy, 3.6, 0, TAU); g.fill(); }
  // clock face: 26 minutes past
  g.save(); g.shadowColor = 'rgba(4,8,24,0.5)'; g.shadowBlur = 8; g.shadowOffsetY = 3; g.fillStyle = '#fbf4e2'; g.beginPath(); g.arc(0, 0, 31, 0, TAU); g.fill(); g.restore();
  g.strokeStyle = P.gold; g.lineWidth = 3.4; g.beginPath(); g.arc(0, 0, 31, 0, TAU); g.stroke();
  g.strokeStyle = 'rgba(26,68,200,0.78)'; g.lineWidth = 1.9;
  for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU; g.beginPath(); g.moveTo(Math.cos(a) * 25.5, Math.sin(a) * 25.5); g.lineTo(Math.cos(a) * (i % 3 === 0 ? 19.5 : 22), Math.sin(a) * (i % 3 === 0 ? 19.5 : 22)); g.stroke(); }
  const hand = (deg, len, lw, col) => { const a = ((deg - 90) * Math.PI) / 180; g.strokeStyle = col; g.lineWidth = lw; g.lineCap = 'round'; g.beginPath(); g.moveTo(0, 0); g.lineTo(Math.cos(a) * len, Math.sin(a) * len); g.stroke(); };
  hand((26 / 60) * 360, 19, 2.8, '#14264d'); hand((26 / 60) * 30, 12, 3.6, '#e0654c');
  g.fillStyle = P.gold; g.beginPath(); g.arc(0, 0, 3.2, 0, TAU); g.fill();
  text(g, '26′', 0, 24, { px: 8.6, weight: 700, fam: F_LAT, color: P.cobalt, align: 'center' });
  g.restore();
  medallionRing(g, r, P.gold);
}
// ---- motif 3 · 白城花季：象牙徽章里的一束珊瑚、金、白花与一只小蝴蝶
function flagMotifBloom(g, r) {
  medallion(g, r, { disk: '#fbf4e2' });
  g.save(); g.beginPath(); g.arc(0, 0, r - 1.5, 0, TAU); g.clip();
  const sk = g.createLinearGradient(0, -r, 0, r);
  sk.addColorStop(0, '#dcf1ea'); sk.addColorStop(0.5, '#fbf5e6'); sk.addColorStop(1, '#f1e5ca');
  g.fillStyle = sk; g.fillRect(-r, -r, 2 * r, 2 * r);
  g.strokeStyle = 'rgba(41,150,138,0.18)'; g.lineWidth = 11; g.beginPath(); g.arc(0, -104, 124, 0.28 * Math.PI, 0.72 * Math.PI); g.stroke();
  g.strokeStyle = 'rgba(201,149,63,0.3)'; g.lineWidth = 2; g.beginPath(); g.arc(0, -120, 138, 0.32 * Math.PI, 0.68 * Math.PI); g.stroke();
  // stems + leaves
  const leafCols = ['#3f8a4a', '#4f9a4e', '#7cc463'];
  for (const [x, y, len, ang, ci] of [[-6, 68, 46, -2.5, 0], [10, 70, 48, -0.62, 1], [-16, 60, 40, -1.9, 2], [22, 64, 40, -0.35, 0], [-36, 42, 34, -2.4, 1], [42, 36, 36, -0.7, 2], [-48, 60, 30, -2.0, 0], [48, 58, 30, -1.0, 1]]) leaf(g, x, y, len, ang, leafCols[ci], 'rgba(255,255,255,0.38)');
  g.save(); g.strokeStyle = '#3f8a4a'; g.lineWidth = 3; g.lineCap = 'round';
  g.beginPath(); g.moveTo(-10, 72); g.quadraticCurveTo(-16, 36, -12, 8); g.stroke();
  g.beginPath(); g.moveTo(2, 74); g.quadraticCurveTo(22, 42, 33, -10); g.stroke();
  g.beginPath(); g.moveTo(-16, 70); g.quadraticCurveTo(-42, 32, -42, -10); g.stroke();
  g.beginPath(); g.moveTo(10, 74); g.quadraticCurveTo(28, 52, 34, 28); g.stroke();
  g.restore();
  flower(g, -12, 6, 30, { col: '#e0654c', col2: '#f59a7e', core: '#e8b45f', petals: 7, rot: 0.2 });
  flower(g, 34, -22, 20, { col: '#f7c948', col2: '#ffe28a', core: '#c9953f', petals: 6, rot: -0.3 });
  flower(g, -42, -16, 17, { col: '#ef8fa2', col2: '#fbc0ca', core: '#e8b45f', petals: 6, rot: 0.5 });
  flower(g, 30, 32, 13, { col: '#fff8f0', col2: '#fdf2e4', core: '#f7c948', petals: 5, rot: 0.1 });
  flower(g, -32, 36, 12, { col: '#6f8ff0', col2: '#a9bdff', core: '#ffdca0', petals: 5, rings: 1, rot: 0.3 });
  // butterfly
  g.save(); g.translate(40, -48); g.rotate(-0.35);
  g.fillStyle = '#e0654c'; g.beginPath(); g.ellipse(-6, 0, 8, 5.5, -0.5, 0, TAU); g.fill(); g.beginPath(); g.ellipse(6, 0, 8, 5.5, 0.5, 0, TAU); g.fill();
  g.fillStyle = '#ffdca0'; g.beginPath(); g.ellipse(-5, 1.5, 4.4, 2.6, -0.5, 0, TAU); g.fill(); g.beginPath(); g.ellipse(5, 1.5, 4.4, 2.6, 0.5, 0, TAU); g.fill();
  g.strokeStyle = '#5a3a1e'; g.lineWidth = 1.6; g.beginPath(); g.moveTo(0, -4); g.lineTo(0, 6); g.stroke(); g.restore();
  for (const [x, y] of [[-52, -46], [55, 8], [-22, -54]]) star4(g, x, y, 3.2, P.gold, 0.85);
  g.restore();
  medallionRing(g, r, '#2f8a7e');
}
// ---- motif 4 · 玻璃宫云端星象台：深蓝天幕上的黄铜浑天仪与三颗行星
function flagMotifStar(g, r) {
  medallion(g, r, { disk: '#101a4a' });
  g.save(); g.beginPath(); g.arc(0, 0, r - 1.5, 0, TAU); g.clip();
  const bg = g.createRadialGradient(-10, -16, 6, 0, 0, r);
  bg.addColorStop(0, '#2d3994'); bg.addColorStop(0.55, '#1a2364'); bg.addColorStop(1, '#0b1134');
  g.fillStyle = bg; g.fillRect(-r, -r, 2 * r, 2 * r);
  const rnd = mulberry32(4409);
  for (let i = 0; i < 48; i++) { g.fillStyle = 'rgba(255,244,214,' + (0.25 + rnd() * 0.6).toFixed(2) + ')'; g.beginPath(); g.arc(-r + 6 + rnd() * (2 * r - 12), -r + 6 + rnd() * (2 * r - 12), 0.6 + rnd() * 1.3, 0, TAU); g.fill(); }
  for (const [x, y, s] of [[-46, -34, 4.2], [42, -44, 3.6], [50, 24, 2.8], [-38, 42, 2.6], [-8, -56, 2.4]]) star4(g, x, y, s, '#ffe6b4', 0.95);
  g.fillStyle = '#ffe6b4'; g.beginPath(); g.arc(-52, -14, 9, 0, TAU); g.fill();
  g.fillStyle = '#141c50'; g.beginPath(); g.arc(-48.5, -17, 8, 0, TAU); g.fill();
  const ell = (rx, ry, rot, col, lw) => { g.save(); g.rotate(rot); g.strokeStyle = col; g.lineWidth = lw; g.beginPath(); g.ellipse(0, 0, rx, ry, 0, 0, TAU); g.stroke(); g.restore(); };
  g.save(); g.shadowColor = 'rgba(255,214,140,0.65)'; g.shadowBlur = 8;
  ell(58, 21, -0.42, '#ffdca0', 3.2); ell(58, 21, 1.02, '#8fe3ff', 2.4); ell(21, 58, 0.12, '#fdf2d8', 2.2);
  g.restore();
  g.strokeStyle = 'rgba(255,220,160,0.5)'; g.lineWidth = 1.4; g.beginPath(); g.arc(0, 0, 61, 0, TAU); g.stroke();
  const onEll = (rx, ry, rot, t, col, rad) => { g.save(); g.rotate(rot); g.fillStyle = col; g.shadowColor = col; g.shadowBlur = 7; g.beginPath(); g.arc(rx * Math.cos(t), ry * Math.sin(t), rad, 0, TAU); g.fill(); g.restore(); };
  onEll(58, 21, -0.42, 0.62, '#ff9d84', 5.4); onEll(58, 21, 1.02, 2.5, '#8fe3ff', 3.8); onEll(21, 58, 0.12, 4.3, '#fff3d2', 3.2);
  g.save(); g.shadowColor = '#ffd98a'; g.shadowBlur = 20;
  const sg = g.createRadialGradient(0, 0, 1, 0, 0, 15); sg.addColorStop(0, '#fff8e0'); sg.addColorStop(0.5, '#ffd77e'); sg.addColorStop(1, '#e8a544');
  g.fillStyle = sg; g.beginPath(); g.arc(0, 0, 13, 0, TAU); g.fill(); g.restore();
  g.save(); g.strokeStyle = '#ffdca0'; g.lineWidth = 1.8; g.lineCap = 'round';
  for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU; g.beginPath(); g.moveTo(Math.cos(a) * 16, Math.sin(a) * 16); g.lineTo(Math.cos(a) * 22, Math.sin(a) * 22); g.stroke(); }
  g.restore();
  g.restore();
  medallionRing(g, r, P.gold);
}
// ---- motif 5 · 中央广场黄昏市集：树影、灯串、条纹棚下的热甘蔗汁、纸风车与小铜鲸
function flagMotifMarket(g, r) {
  medallion(g, r, { disk: '#fbf2df' });
  g.save(); g.beginPath(); g.arc(0, 0, r - 1.5, 0, TAU); g.clip();
  const sk = g.createLinearGradient(0, -r, 0, r);
  sk.addColorStop(0, '#372b78'); sk.addColorStop(0.34, '#8a3f80'); sk.addColorStop(0.60, '#e2685a'); sk.addColorStop(0.80, '#ffb066'); sk.addColorStop(1, '#ffe0a8');
  g.fillStyle = sk; g.fillRect(-r, -r, 2 * r, 2 * r);
  g.fillStyle = 'rgba(255,236,170,0.36)'; g.beginPath(); g.arc(38, 2, 30, 0, TAU); g.fill();
  g.fillStyle = '#ffe08a'; g.beginPath(); g.arc(38, 2, 17, 0, TAU); g.fill();
  cloud(g, -30, -26, 54, 'rgba(255,214,214,0.5)'); cloud(g, 26, -42, 42, 'rgba(255,230,200,0.42)');
  // tree shade hanging in from the top-left (树影)
  g.fillStyle = 'rgba(28,50,62,0.92)';
  for (const [x, y, rx, ry] of [[-60, -56, 34, 22], [-38, -64, 28, 18], [-20, -52, 22, 15], [-68, -38, 20, 14]]) { g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, TAU); g.fill(); }
  g.strokeStyle = '#3a2a2a'; g.lineWidth = 4; g.beginPath(); g.moveTo(-60, -56); g.quadraticCurveTo(-57, -30, -63, -10); g.stroke();
  // string of lanterns
  g.strokeStyle = 'rgba(60,36,30,0.85)'; g.lineWidth = 1.4; g.beginPath(); g.moveTo(-72, -20); g.quadraticCurveTo(-18, -2, 38, -26); g.stroke();
  for (const [lx, ly, col] of [[-52, -14, '#ffd27a'], [-30, -7, '#ff9d84'], [-6, -7, '#ffd27a'], [16, -13, '#ffb0b8']]) {
    g.fillStyle = col; g.beginPath(); g.ellipse(lx, ly + 6, 6.5, 8.5, 0, 0, TAU); g.fill();
    g.fillStyle = 'rgba(255,246,214,0.85)'; g.fillRect(lx - 1.2, ly + 3, 2.4, 6);
    g.fillStyle = '#8a4a2a'; g.fillRect(lx - 3, ly - 4, 6, 2.2);
  }
  // stall: striped scalloped awning, poles, counter
  const ax0 = -54, ax1 = 58, ay = 10, ah = 19;
  for (let i = 0; i < 8; i++) {
    const x0 = ax0 + ((ax1 - ax0) * i) / 8, x1 = ax0 + ((ax1 - ax0) * (i + 1)) / 8;
    g.fillStyle = i % 2 ? '#fbf2e0' : '#e0654c';
    g.beginPath(); g.moveTo(x0, ay); g.lineTo(x1, ay); g.lineTo(x0 + (x1 - x0) * 0.94, ay + ah); g.lineTo(x0 + (x1 - x0) * 0.06, ay + ah); g.closePath(); g.fill();
    g.beginPath(); g.arc((x0 + x1) / 2, ay + ah, ((x1 - x0) / 2) * 0.9, 0, Math.PI); g.fill();
  }
  g.fillStyle = '#b18335'; g.fillRect(ax0 - 2, ay - 3.5, ax1 - ax0 + 4, 4.4);
  g.fillStyle = '#7c5c33'; g.fillRect(ax0 + 1, ay + ah, 5, 58); g.fillRect(ax1 - 6, ay + ah, 5, 58);
  g.fillStyle = '#b28a55'; rr(g, ax0 - 4, 66, ax1 - ax0 + 8, 13, 3); g.fill();
  g.fillStyle = '#d8b77d'; g.fillRect(ax0 - 4, 66, ax1 - ax0 + 8, 3.4);
  g.fillStyle = 'rgba(70,46,20,0.45)'; g.fillRect(ax0 - 4, 77, ax1 - ax0 + 8, 2);
  // cup of hot sugarcane juice
  g.save(); g.translate(-28, 41);
  g.fillStyle = '#fbf4e2'; g.beginPath(); g.moveTo(-11, 0); g.lineTo(-8, 23); g.quadraticCurveTo(0, 28, 8, 23); g.lineTo(11, 0); g.closePath(); g.fill();
  g.strokeStyle = '#c9953f'; g.lineWidth = 2; g.stroke();
  g.fillStyle = '#d9a44e'; g.beginPath(); g.ellipse(0, 0, 11, 3.6, 0, 0, TAU); g.fill();
  g.fillStyle = '#a86a2a'; g.beginPath(); g.ellipse(0, -0.4, 8.6, 2.6, 0, 0, TAU); g.fill();
  g.strokeStyle = 'rgba(224,101,76,0.75)'; g.lineWidth = 1.7; g.beginPath(); g.moveTo(-6, 6.5); g.lineTo(6, 6.5); g.moveTo(-5, 12.5); g.lineTo(5, 12.5); g.stroke();
  g.strokeStyle = 'rgba(255,246,226,0.92)'; g.lineWidth = 2.2; g.lineCap = 'round';
  for (const dx of [-4.5, 3.5]) { g.beginPath(); g.moveTo(dx, -6); g.bezierCurveTo(dx - 5, -13, dx + 5, -17, dx, -25); g.stroke(); }
  g.restore();
  // paper pinwheel
  g.save(); g.translate(2, 34);
  g.strokeStyle = '#7c5c33'; g.lineWidth = 2.6; g.beginPath(); g.moveTo(0, 34); g.lineTo(0, 0); g.stroke();
  const pcols = ['#e0654c', '#f7c948', '#3a8ce0', '#fbf4e2'];
  for (let i = 0; i < 4; i++) { g.save(); g.rotate((i / 4) * TAU + 0.35); g.fillStyle = pcols[i]; g.beginPath(); g.moveTo(0, 0); g.lineTo(15, -5); g.lineTo(11, 9); g.closePath(); g.fill(); g.restore(); }
  g.fillStyle = '#ffdca0'; g.beginPath(); g.arc(0, 0, 3, 0, TAU); g.fill(); g.restore();
  // tiny copper whale
  whale(g, 36, 56, 34, { col: '#c2713c', belly: '#f2c690' });
  // counter shadow
  g.fillStyle = 'rgba(50,28,36,0.55)'; g.fillRect(-r, 78, 2 * r, 12);
  g.restore();
  medallionRing(g, r, P.gold);
}

// ---- the five banners
export function drawFlagOpera(g, W, H) {
  flagLayout(g, W, H, {
    seed: 2201, bg: ['#152c74', '#1d44b4'], hemHi: '#ffe6b4',
    border: 'rgba(255,220,160,0.84)', border2: 'rgba(255,220,160,0.34)',
    kicker: '白城歌剧院 · 本季上演', kickerCol: '#ffe0a8',
    motif: flagMotifOpera, motifY: 196, r: 79,
    title: ['鲸过', '塔尖'], titlePx: 86, titleGap: 86, titleY: 350, titleSp: 10, titleCol: '#fcf6e4', titleShadow: true,
    en: 'THE WHALE OVER THE SPIRES', enCol: '#ffe0a8', ruleCol: P.gold,
    info: [
      ['三幕歌剧 · 本季上演', 16.5, 700, F_SERIF, '#fcf6e4', 1.5, 28],
      ['第三幕的合唱，要用真的风声', 12.8, 600, F_SERIF, '#ffe9c8', 0.6, 24],
      ['歌剧院 · 中央广场东侧', 11.2, 500, F_SANS, 'rgba(246,238,218,0.88)', 1.6, 24],
    ],
    footer: '白城抄本 · 卷一 · 歌剧季', footCol: '#ffe0a8',
  });
}
export function drawFlagRing(g, W, H) {
  flagLayout(g, W, H, {
    seed: 3307, bg: ['#fbf5e6', '#efe4cb'], hemHi: '#ffe6b4',
    border: 'rgba(26,68,200,0.78)', border2: 'rgba(26,68,200,0.34)',
    kicker: '白城环线 · 银轨', kickerCol: '#8a6527',
    motif: flagMotifRing, motifY: 196, r: 79,
    title: ['环线', '银轨'], titlePx: 86, titleGap: 86, titleY: 350, titleSp: 10, titleCol: '#14264d',
    en: 'THE RING LINE · 26 MINUTES', enCol: '#2b3f72', ruleCol: P.gold,
    info: [
      ['一圈，二十六分钟', 17, 700, F_SERIF, '#14264d', 1.6, 28],
      ['环线全长一千二百六十三米', 12.8, 600, F_SERIF, '#2b3f72', 0.6, 24],
      ['高架车站 · 中央广场东南', 11.2, 500, F_SANS, '#33467a', 1.6, 24],
    ],
    footer: '白城抄本 · 卷一 · 银轨', footCol: '#b18335',
  });
}
export function drawFlagBloom(g, W, H) {
  flagLayout(g, W, H, {
    seed: 4409, bg: ['#17756d', '#22968a'], hemHi: '#ffe6b4',
    border: 'rgba(255,236,196,0.82)', border2: 'rgba(255,236,196,0.32)',
    kicker: '白城花季 · 大道花坛', kickerCol: '#ffe9c0',
    motif: flagMotifBloom, motifY: 196, r: 79,
    title: ['白城', '花季'], titlePx: 86, titleGap: 86, titleY: 350, titleSp: 10, titleCol: '#fdf8ea', titleShadow: true,
    en: 'WHITE CITY IN BLOOM', enCol: '#ffe9c0', ruleCol: P.gold,
    info: [
      ['花坛按季节换颜色', 17, 700, F_SERIF, '#fdf8ea', 1.8, 28],
      ['郁金香 · 玫瑰 · 铃兰 · 百日草', 12.8, 600, F_SERIF, '#ffe9c8', 0.6, 24],
      ['露台 · 大道 · 中央广场', 11.2, 500, F_SANS, 'rgba(246,240,224,0.88)', 1.6, 24],
    ],
    footer: '白城抄本 · 卷一 · 花季', footCol: '#ffe9c0',
  });
}
export function drawFlagStar(g, W, H) {
  flagLayout(g, W, H, {
    seed: 5501, bg: ['#221d5e', '#3b2f94'], hemHi: '#ffe6b4',
    border: 'rgba(255,220,160,0.84)', border2: 'rgba(255,220,160,0.34)',
    kicker: '玻璃宫 · 云端之上', kickerCol: '#a8e8ff',
    motif: flagMotifStar, motifY: 196, r: 79,
    title: ['星象台'], titlePx: 88, titleY: 404, titleSp: 12, titleCol: '#ffe9bc', titleShadow: true,
    en: 'THE CLOUD OBSERVATORY', enCol: '#a8e8ff', ruleCol: P.gold,
    info: [
      ['黄铜浑天仪悬在观星回廊正中', 15.2, 700, F_SERIF, '#fdf6e4', 1.2, 28],
      ['鼓座与穹顶之间 · 玻璃宫', 12.8, 600, F_SERIF, '#ffe9c8', 0.6, 24],
      ['环上串着会发光的星体', 11.2, 500, F_SANS, 'rgba(232,238,252,0.88)', 1.6, 24],
    ],
    ornament: true, footCol: '#a8e8ff',
    footer: '白城抄本 · 卷一 · 星象台',
  });
}
export function drawFlagMarket(g, W, H) {
  flagLayout(g, W, H, {
    seed: 6607, bg: ['#5e2548', '#c2573e'], hemHi: '#ffe6b4',
    border: 'rgba(255,228,180,0.84)', border2: 'rgba(255,228,180,0.32)',
    kicker: '中央广场 · 树影下', kickerCol: '#ffe4b0',
    motif: flagMotifMarket, motifY: 196, r: 79,
    title: ['黄昏', '市集'], titlePx: 86, titleGap: 86, titleY: 350, titleSp: 10, titleCol: '#fff6e2', titleShadow: true,
    en: 'THE DUSK MARKET', enCol: '#ffe4b0', ruleCol: P.gold,
    info: [
      ['热甘蔗汁 · 纸风车 · 小铜鲸', 16.2, 700, F_SERIF, '#fff6e2', 1.0, 28],
      ['—— 树影下，傍晚。', 13.4, 600, F_SERIF, '#ffe9c8', 1.0, 24],
      ['中央广场 · 沿大道往南', 11.2, 500, F_SANS, 'rgba(250,240,226,0.88)', 1.6, 24],
    ],
    footer: '白城抄本 · 卷一 · 市集', footCol: '#ffe4b0',
  });
}

// ================================================================ R28 · 大道长街 · 步道立牌（4 块）
// 与露台立牌同一套「木架 + 象牙纸面 + 钴蓝/金/珊瑚」语言：440×720 的透明抠图，面板 348×596。
// 世界尺寸 440/450 × 720/450 = 0.978 m × 1.600 m（PX_PER_M = 450）。
export const AVE_BOARD_CELL = [440, 720];
export const AVE_BOARD_PX_PER_M = 450;
export const AVE_BOARD_ART = [
  { key: 'guide', draw: drawAveGuide },
  { key: 'ring', draw: drawAveRing },
  { key: 'opera', draw: drawAveOpera },
  { key: 'market', draw: drawAveMarket },
];
const AVE_PX = 46, AVE_PY = 58, AVE_PW = 348, AVE_PH = 596;

function aveHeader(g, pw, o) {
  const hh = 82;
  const grd = g.createLinearGradient(0, 0, pw, hh);
  grd.addColorStop(0, o.c0 || '#153a9e'); grd.addColorStop(0.55, o.c1 || '#1a44c8'); grd.addColorStop(1, o.c2 || '#2a5fdc');
  g.fillStyle = grd; g.fillRect(0, 0, pw, hh);
  const rnd = mulberry32(o.seed || 17);
  for (let i = 0; i < 26; i++) { const x = rnd() * pw, y = rnd() * hh; g.fillStyle = 'rgba(255,240,200,' + (0.10 + rnd() * 0.30).toFixed(2) + ')'; g.beginPath(); g.arc(x, y, 0.7 + rnd() * 1.4, 0, TAU); g.fill(); }
  g.strokeStyle = 'rgba(255,220,160,0.20)'; g.lineWidth = 1.2; g.beginPath(); g.arc(pw * 0.5, hh + 96, 150, Math.PI * 1.12, Math.PI * 1.88); g.stroke();
  sunEmblem(g, 42, 41, 17, { rays: 12 });
  text(g, o.cn, 74, 44, { px: o.cnPx || 28, weight: 700, fam: F_SERIF, color: '#fcf6e4', sp: o.cnPx ? 4.5 : 5.5 });
  text(g, o.en, 77, 65, { px: 8.2, fam: F_SANS, color: P.goldB, sp: 2.2 });
  text(g, o.right, pw - 24, 36, { px: 10.4, fam: F_SANS, color: 'rgba(252,246,228,0.9)', sp: 3.4, align: 'right' });
  text(g, o.no, pw - 24, 62, { px: 15, weight: 700, fam: F_LAT, color: P.goldB, sp: 1.2, align: 'right' });
  g.fillStyle = P.gold; g.fillRect(0, hh, pw, 3);
  return hh + 3;
}
function aveFooter(g, pw, ph, o) {
  const fy = ph - 40;
  const fg = g.createLinearGradient(0, fy, 0, ph);
  fg.addColorStop(0, o.c0 || '#d9b063'); fg.addColorStop(0.35, o.c1 || '#c99a4c'); fg.addColorStop(1, o.c2 || '#a87c38');
  g.fillStyle = fg; g.fillRect(0, fy, pw, ph - fy);
  g.fillStyle = P.goldB; g.fillRect(0, fy, pw, 1.6);
  g.fillStyle = 'rgba(70,45,15,0.45)'; g.fillRect(0, fy + 1.6, pw, 1.2);
  for (const sx of [13, pw - 13]) { g.fillStyle = '#8a6527'; g.beginPath(); g.arc(sx, fy + 20, 3.8, 0, TAU); g.fill(); g.fillStyle = '#f2d695'; g.beginPath(); g.arc(sx - 1, fy + 19, 1.4, 0, TAU); g.fill(); }
  text(g, o.left, 26, fy + 24.5, { px: 10.4, weight: 600, fam: F_SERIF, color: '#fdf6e2', sp: 1.0 });
  text(g, o.right, pw - 26, fy + 24.5, { px: 9.6, fam: F_SANS, color: '#fdf6e2', sp: 0.8, align: 'right' });
}
function aveClose(g, px, py, pw, ph) {
  g.restore();
  g.save(); g.strokeStyle = 'rgba(60,42,20,0.35)'; g.lineWidth = 1.4; rr(g, px, py, pw, ph, 5); g.stroke(); g.restore();
}

// ================================================================ R28-1 · 大道长街导览（长街 A·01）
export function drawAveGuide(g, W, H) {
  const px = AVE_PX, py = AVE_PY, pw = AVE_PW, ph = AVE_PH;
  stand(g, W, H, px, py, pw, ph);
  g.save(); rr(g, px, py, pw, ph, 5); g.clip(); g.translate(px, py);
  paper(g, pw, ph, { seed: 7101, grain: 1050 });
  aveHeader(g, pw, { cn: '天空鲸城', en: 'CIELO · SKY WHALE CITY', right: '长街导览', no: 'A · 01', seed: 31 });
  text(g, 'THE GRAND AVENUE · VISITOR MAP', 26, 110, { px: 8.6, fam: F_SANS, color: P.ink2, sp: 2.5 });
  text(g, '大道长街', 24, 162, { px: 44, weight: 700, fam: F_SERIF, color: P.ink, sp: 8 });
  g.save(); g.fillStyle = 'rgba(224,101,76,0.92)'; rr(g, pw - 100, 130, 78, 28, 6); g.fill();
  text(g, '白城脊梁', pw - 61, 149.5, { px: 12.6, weight: 700, fam: F_SERIF, color: '#fcf6e4', sp: 2.2, align: 'center' }); g.restore();
  ruleDiamond(g, 26, pw - 26, 176, P.gold, 1.4);
  text(g, '一条直的、二十六米宽的路，从露台一直通到车站。', pw / 2, 197, { px: 11.0, fam: F_SERIF, color: P.ink2, sp: 0.2, align: 'center' });

  // ---- strip map: north (露台) at the top, 云井塔 at the bottom; the coral dot is this board (z = 46)
  const mx = 24, my = 210, mw = 300, mh = 206, cxr = 174;
  const Y = (z) => 224 + ((96 - z) / 328) * 178;
  g.save(); g.shadowColor = 'rgba(50,40,20,0.16)'; g.shadowBlur = 8; g.shadowOffsetY = 2;
  const mg = g.createLinearGradient(mx, my, mx + mw, my + mh);
  mg.addColorStop(0, '#eef7fd'); mg.addColorStop(0.6, '#e2f0fb'); mg.addColorStop(1, '#f4f1e6');
  g.fillStyle = mg; rr(g, mx, my, mw, mh, 11); g.fill(); g.restore();
  g.save(); rr(g, mx, my, mw, mh, 11); g.clip();
  g.strokeStyle = 'rgba(60,110,160,0.10)'; g.lineWidth = 1;
  for (let x = mx + 26; x < mx + mw; x += 26) { g.beginPath(); g.moveTo(x, my); g.lineTo(x, my + mh); g.stroke(); }
  for (let y = my + 22; y < my + mh; y += 26) { g.beginPath(); g.moveTo(mx, y); g.lineTo(mx + mw, y); g.stroke(); }
  cloud(g, mx + 36, my + mh - 30, 44, '#ffffff', 0.72); cloud(g, mx + mw - 40, my + mh - 24, 36, '#ffffff', 0.62);
  // road band + dashed centre
  g.fillStyle = '#f1e7d2'; g.fillRect(cxr - 11, 226, 22, 174);
  g.strokeStyle = 'rgba(160,132,80,0.6)'; g.lineWidth = 1.4; g.beginPath(); g.moveTo(cxr - 11, 226); g.lineTo(cxr - 11, 400); g.moveTo(cxr + 11, 226); g.lineTo(cxr + 11, 400); g.stroke();
  g.save(); g.strokeStyle = 'rgba(201,149,63,0.85)'; g.lineWidth = 1.6; g.setLineDash([4, 4]); g.beginPath(); g.moveTo(cxr, 236); g.lineTo(cxr, 396); g.stroke(); g.restore();
  // 露台 (north end)
  g.fillStyle = '#fdf8ec'; g.strokeStyle = '#c2ad7c'; g.lineWidth = 1.5; rr(g, cxr - 44, 213, 88, 14, 4); g.fill(); g.stroke();
  g.strokeStyle = 'rgba(160,132,80,0.6)'; g.lineWidth = 1; for (let i = 0; i < 7; i++) { g.beginPath(); g.moveTo(cxr - 38 + i * 12, 215); g.lineTo(cxr - 38 + i * 12, 225); g.stroke(); }
  text(g, '露台', cxr - 52, 224, { px: 10, weight: 700, fam: F_SERIF, color: P.ink, sp: 1.6, align: 'right' });
  text(g, '↑ 白城王宫', mx + 8, 222, { px: 8, fam: F_SANS, color: P.ink3, sp: 0.8 });
  // you are here (z=46)
  const yy = Y(46);
  g.save(); g.strokeStyle = 'rgba(224,101,76,0.9)'; g.lineWidth = 2; g.beginPath(); g.arc(cxr, yy, 10.5, 0, TAU); g.stroke(); g.fillStyle = 'rgba(224,101,76,0.18)'; g.beginPath(); g.arc(cxr, yy, 10.5, 0, TAU); g.fill(); g.restore();
  g.fillStyle = P.coral; g.beginPath(); g.arc(cxr, yy, 4.6, 0, TAU); g.fill();
  g.save(); g.fillStyle = 'rgba(224,101,76,0.95)'; rr(g, 96, yy - 10, 62, 19, 4); g.fill(); g.restore();
  text(g, '您在此处', 127, yy + 3.4, { px: 9.4, weight: 600, fam: F_SANS, color: '#fdfaf0', sp: 1.4, align: 'center' });
  g.strokeStyle = 'rgba(224,101,76,0.95)'; g.lineWidth = 1.4; g.beginPath(); g.moveTo(158, yy); g.lineTo(cxr - 11, yy); g.stroke();
  text(g, '约 50 m', cxr, 238.5, { px: 7.6, weight: 600, fam: F_SANS, color: '#8a6527', align: 'center' });
  text(g, '约 92 m', cxr, 277, { px: 7.6, weight: 600, fam: F_SANS, color: '#8a6527', align: 'center' });
  // 玻璃宫 (east, z=44)
  g.save(); g.translate(206, 255);
  g.fillStyle = '#cfe4f8'; g.strokeStyle = '#3a8ce0'; g.lineWidth = 1.2; rr(g, -11, -2, 22, 9, 2); g.fill(); g.stroke();
  g.fillStyle = '#6aa9e8'; g.beginPath(); g.arc(0, -2, 10, Math.PI, 0); g.fill();
  g.fillStyle = P.gold; g.beginPath(); g.arc(0, -13, 2, 0, TAU); g.fill(); g.restore();
  text(g, '玻璃宫', 222, 259, { px: 9.8, weight: 700, fam: F_SERIF, color: P.ink2, sp: 1.4 });
  // 大教堂 (west, z=-24)
  g.save(); g.translate(139, 292); g.fillStyle = '#4c63a6';
  for (const sx of [-6, 6]) { g.fillRect(sx - 2.4, -10, 4.8, 14); g.beginPath(); g.moveTo(sx - 3.4, -10); g.lineTo(sx, -21); g.lineTo(sx + 3.4, -10); g.closePath(); g.fill(); }
  g.fillRect(-7, -2, 14, 6); g.fillStyle = P.gold; for (const sx of [-6, 6]) { g.beginPath(); g.arc(sx, -16, 1.6, 0, TAU); g.fill(); } g.restore();
  text(g, '大教堂', 127, 288, { px: 9.8, weight: 700, fam: F_SERIF, color: P.ink2, sp: 1.4, align: 'right' });
  // 中央广场 (z=-46): fountain circle
  const py2 = Y(-46);
  g.fillStyle = '#d6ecfb'; g.strokeStyle = '#1a44c8'; g.lineWidth = 1.6; g.beginPath(); g.arc(cxr, py2, 21, 0, TAU); g.fill(); g.stroke();
  g.strokeStyle = 'rgba(201,149,63,0.85)'; g.lineWidth = 1.4; g.beginPath(); g.arc(cxr, py2, 13.5, 0, TAU); g.stroke();
  g.fillStyle = '#6fb6e8'; g.beginPath(); g.arc(cxr, py2, 6.4, 0, TAU); g.fill();
  g.fillStyle = '#ffffff'; for (const [dx, dy] of [[-2.5, -2], [2.2, -3.4], [3.6, 1.6], [-1.6, 3], [0, -1]]) { g.beginPath(); g.arc(cxr + dx, py2 + dy, 1.3, 0, TAU); g.fill(); }
  text(g, '中央广场', 144, py2 + 3.4, { px: 9.8, weight: 700, fam: F_SERIF, color: P.ink, sp: 1.2, align: 'right' });
  // 歌剧院 (east, z=-58)
  g.save(); g.translate(206, 312); g.fillStyle = '#3a55ad'; g.fillRect(-11, -3, 22, 7); g.fillStyle = '#6a7ed6'; g.fillRect(-9, -8, 18, 5); g.fillStyle = '#4f9a8a'; g.beginPath(); g.arc(0, -8, 7.5, Math.PI, 0); g.fill(); g.fillStyle = P.gold; g.beginPath(); g.arc(0, -17, 1.8, 0, TAU); g.fill(); g.restore();
  text(g, '歌剧院', 222, 315, { px: 9.8, weight: 700, fam: F_SERIF, color: P.ink2, sp: 1.4 });
  // 高架车站 + 银轨 (east, z=-146)
  const sy = Y(-146);
  g.save(); g.strokeStyle = '#8fa0b8'; g.lineWidth = 3.2; g.beginPath(); g.moveTo(150, sy + 8); g.lineTo(px + pw - 8, sy + 8); g.stroke();
  g.strokeStyle = '#ffffff'; g.lineWidth = 1.4; g.setLineDash([5, 4]); g.beginPath(); g.moveTo(150, sy + 8); g.lineTo(px + pw - 8, sy + 8); g.stroke(); g.setLineDash([]); g.restore();
  g.save(); g.translate(206, sy + 2); g.fillStyle = '#bfe2f4'; g.strokeStyle = '#1a44c8'; g.lineWidth = 1.3; g.beginPath(); g.moveTo(-12, 3); g.lineTo(-12, -3); g.quadraticCurveTo(0, -13, 12, -3); g.lineTo(12, 3); g.closePath(); g.fill(); g.stroke(); g.restore();
  text(g, '高架车站', 222, sy + 5, { px: 9.8, weight: 700, fam: F_SERIF, color: P.ink2, sp: 1.4 });
  // 云井塔 (z=-232) at the bottom
  g.save(); g.translate(cxr, 393); g.fillStyle = 'rgba(58,140,224,0.88)'; rr(g, -7, -15, 14, 20, 3); g.fill(); g.strokeStyle = '#1a44c8'; g.lineWidth = 1.2; rr(g, -7, -15, 14, 20, 3); g.stroke(); g.fillStyle = '#2b3f72'; g.beginPath(); g.moveTo(-9, -15); g.lineTo(0, -24); g.lineTo(9, -15); g.closePath(); g.fill(); g.fillStyle = P.gold; g.beginPath(); g.arc(0, -26, 1.8, 0, TAU); g.fill(); g.restore();
  text(g, '云井塔', 188, 400, { px: 9.8, weight: 700, fam: F_SERIF, color: P.ink2, sp: 1.4 });
  text(g, '南 ↓', px + pw - 22, 409, { px: 7.8, weight: 600, fam: F_SANS, color: P.ink3, sp: 1.0, align: 'right' });
  // compass
  g.save(); g.translate(mx + mw - 22, my + 23);
  g.fillStyle = 'rgba(253,250,240,0.92)'; g.beginPath(); g.arc(0, 0, 11, 0, TAU); g.fill(); g.strokeStyle = P.ink2; g.lineWidth = 1.1; g.beginPath(); g.arc(0, 0, 11, 0, TAU); g.stroke();
  g.fillStyle = P.coral; g.beginPath(); g.moveTo(0, -8); g.lineTo(2.6, 0); g.lineTo(0, 6); g.lineTo(-2.6, 0); g.closePath(); g.fill();
  text(g, 'N', 0, -13, { px: 7.4, weight: 700, fam: F_SANS, color: P.ink2, align: 'center' }); g.restore();
  g.restore(); // map clip
  g.save(); g.strokeStyle = 'rgba(26,68,200,0.34)'; g.lineWidth = 1.4; rr(g, mx, my, mw, mh, 11); g.stroke(); g.restore();

  // ---- from here
  text(g, '从这里出发 · FROM HERE', 26, 438, { px: 8.4, fam: F_SANS, color: P.brass, sp: 2.4 });
  rule(g, 176, pw - 26, 435, 'rgba(201,149,63,0.55)', 1);
  const rows = [
    ['露台 · 回望北', '约 50 米'],
    ['中央广场 · 喷泉', '南 · 约 92 米'],
    ['高架车站 · 银轨', '东南 · 约 195 米'],
    ['云井塔 · 大道尽头', '南 · 约 280 米'],
  ];
  for (let i = 0; i < rows.length; i++) {
    const y = 462 + i * 24;
    diamond(g, 33, y - 5, 4.0, i === 0 ? P.coral : P.cobalt);
    text(g, rows[i][0], 46, y, { px: 14.6, weight: 600, fam: F_SERIF, color: P.ink, sp: 1.0 });
    text(g, rows[i][1], pw - 26, y - 0.5, { px: 9.4, fam: F_SANS, color: P.ink2, sp: 0.8, align: 'right' });
    if (i < rows.length - 1) rule(g, 46, pw - 26, y + 8, 'rgba(43,63,114,0.14)', 1);
  }
  aveFooter(g, pw, ph, { left: '白城抄本 · 卷一 · 大道长街', right: '往南 · 中央广场' });
  aveClose(g, px, py, pw, ph);
}

// ================================================================ R28-2 · 环线「一圈，二十六分钟」（长街 A·02）
export function drawAveRing(g, W, H) {
  const px = AVE_PX, py = AVE_PY, pw = AVE_PW, ph = AVE_PH;
  stand(g, W, H, px, py, pw, ph);
  g.save(); rr(g, px, py, pw, ph, 5); g.clip(); g.translate(px, py);
  paper(g, pw, ph, { seed: 7207, grain: 1050 });
  aveHeader(g, pw, { cn: '白城环线', en: 'THE RING LINE', right: '线路时刻', no: 'A · 02', seed: 29 });
  text(g, '一圈一千二百六十三米 · 银桥把旧城抱在里面', pw / 2, 108, { px: 9.8, fam: F_SERIF, color: P.ink2, sp: 0.9, align: 'center' });
  // title
  text(g, '一圈，', 24, 166, { px: 54, weight: 700, fam: F_SERIF, color: P.ink, sp: 6 });
  text(g, '二十六分钟', 26, 216, { px: 38, weight: 700, fam: F_SERIF, color: P.cobalt, sp: 5 });
  // small clock at the right
  g.save(); g.translate(pw - 66, 180);
  g.save(); g.shadowColor = 'rgba(50,40,20,0.18)'; g.shadowBlur = 7; g.shadowOffsetY = 2; g.fillStyle = '#fdfaf0'; g.beginPath(); g.arc(0, 0, 26, 0, TAU); g.fill(); g.restore();
  g.strokeStyle = P.cobalt; g.lineWidth = 3; g.beginPath(); g.arc(0, 0, 26, 0, TAU); g.stroke();
  g.strokeStyle = 'rgba(201,149,63,0.95)'; g.lineWidth = 1.4; g.beginPath(); g.arc(0, 0, 21.5, 0, TAU); g.stroke();
  g.strokeStyle = 'rgba(43,63,114,0.7)'; g.lineWidth = 1.5; for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU; g.beginPath(); g.moveTo(Math.cos(a) * 18, Math.sin(a) * 18); g.lineTo(Math.cos(a) * (i % 3 === 0 ? 14 : 15.6), Math.sin(a) * (i % 3 === 0 ? 14 : 15.6)); g.stroke(); }
  { const hand = (deg, len, lw, col) => { const a = ((deg - 90) * Math.PI) / 180; g.strokeStyle = col; g.lineWidth = lw; g.lineCap = 'round'; g.beginPath(); g.moveTo(0, 0); g.lineTo(Math.cos(a) * len, Math.sin(a) * len); g.stroke(); }; hand((26 / 60) * 360, 16, 2.2, P.ink); hand((26 / 60) * 30, 10, 3.0, P.coral); g.fillStyle = P.gold; g.beginPath(); g.arc(0, 0, 2.8, 0, TAU); g.fill(); }
  g.restore();
  text(g, '26′', pw - 66, 218, { px: 9.4, weight: 700, fam: F_LAT, color: P.cobalt, align: 'center', sp: 0.6 });
  ruleDiamond(g, 26, pw - 26, 238, P.gold, 1.4);
  text(g, 'TWENTY-SIX MINUTES AROUND THE CITY', pw / 2, 256, { px: 8.4, fam: F_SANS, color: P.ink2, sp: 2.0, align: 'center' });

  // ---- loop diagram
  const cx = 174, cy = 350, R = 66;
  g.save();
  g.strokeStyle = 'rgba(154,168,192,0.55)'; g.lineWidth = 9; g.beginPath(); g.arc(cx, cy, R, 0, TAU); g.stroke();
  g.strokeStyle = '#4c5f92'; g.lineWidth = 3.2; g.beginPath(); g.arc(cx, cy, R, 0, TAU); g.stroke();
  g.strokeStyle = 'rgba(60,160,180,0.85)'; g.lineWidth = 2.0; g.setLineDash([5, 4]); g.beginPath(); g.arc(cx, cy, R - 7.5, 0, TAU); g.stroke(); g.setLineDash([]);
  g.strokeStyle = 'rgba(43,63,114,0.3)'; g.lineWidth = 1.1; for (let i = 0; i < 48; i++) { const a = (i / 48) * TAU; g.beginPath(); g.moveTo(cx + Math.cos(a) * (R - 4), cy + Math.sin(a) * (R - 4)); g.lineTo(cx + Math.cos(a) * (R + 4), cy + Math.sin(a) * (R + 4)); g.stroke(); }
  // stations
  const stn = (deg, col, rad) => { const a = (deg * Math.PI) / 180; g.fillStyle = '#fdfaf0'; g.beginPath(); g.arc(cx + Math.cos(a) * R, cy + Math.sin(a) * R, rad + 2.4, 0, TAU); g.fill(); g.fillStyle = col; g.beginPath(); g.arc(cx + Math.cos(a) * R, cy + Math.sin(a) * R, rad, 0, TAU); g.fill(); };
  stn(58, P.coral, 5.6); stn(2, P.cobalt, 4.6); stn(270, P.cobalt, 4.6); stn(178, P.cobalt, 4.6);
  // little train (navy + brass) on the lower-left arc
  const arcS = (cx0, cy0, r, a0, a1, col, lw) => { g.save(); g.strokeStyle = col; g.lineWidth = lw; g.lineCap = 'butt'; g.beginPath(); g.arc(cx0, cy0, r, (a0 * Math.PI) / 180, (a1 * Math.PI) / 180); g.stroke(); g.restore(); };
  arcS(cx, cy, R, 108, 116, '#22304e', 9.5); arcS(cx, cy, R, 118, 126, '#22304e', 9.5); arcS(cx, cy, R, 128, 136, '#22304e', 9.5); arcS(cx, cy, R, 138, 147.5, '#1a44c8', 10.5);
  for (const [a0, a1] of [[109.2, 114.8], [119.2, 124.8], [129.2, 134.8]]) arcS(cx, cy, R, a0, a1, '#bfe2f4', 2.6);
  arcS(cx, cy, R, 139.4, 146.2, '#ffe2a8', 3.0);
  arcS(cx, cy, R, 108, 147.5, '#c9953f', 1.2);
  { const a = (148.6 * Math.PI) / 180, hx = cx + Math.cos(a) * R, hy = cy + Math.sin(a) * R; g.fillStyle = 'rgba(255,224,150,0.4)'; g.beginPath(); g.arc(hx, hy, 8, 0, TAU); g.fill(); g.fillStyle = '#ffe9b8'; g.beginPath(); g.arc(hx, hy, 3, 0, TAU); g.fill(); }
  // labels
  text(g, '宫后长桥', cx, 279, { px: 9.6, weight: 700, fam: F_SERIF, color: P.ink2, sp: 1.6, align: 'center' });
  text(g, '玻璃宫', 250, 356, { px: 9.8, weight: 700, fam: F_SERIF, color: P.ink2, sp: 1.4 });
  text(g, '大教堂', 98, 356, { px: 9.8, weight: 700, fam: F_SERIF, color: P.ink2, sp: 1.4, align: 'right' });
  text(g, '高架车站', 216, 414, { px: 9.8, weight: 700, fam: F_SERIF, color: P.coral, sp: 1.4 });
  g.strokeStyle = 'rgba(224,101,76,0.7)'; g.lineWidth = 1.2; g.beginPath(); g.moveTo(214, 411); g.lineTo(cx + Math.cos((58 * Math.PI) / 180) * R + 8, cy + Math.sin((58 * Math.PI) / 180) * R + 5); g.stroke();
  // centre
  text(g, '露台', cx, 311, { px: 8.4, weight: 600, fam: F_SERIF, color: P.brass, sp: 3, align: 'center' });
  text(g, '26′', cx, 352, { px: 46, weight: 700, fam: F_LAT, color: P.cobalt, align: 'center', sp: 0.5 });
  text(g, '分钟 · 1,263 m', cx, 371, { px: 8.2, fam: F_SANS, color: P.ink2, sp: 1.4, align: 'center' });
  g.restore();

  // ---- notes
  text(g, '乘车小记 · NOTES', 26, 446, { px: 8.4, fam: F_SANS, color: P.brass, sp: 2.4 });
  rule(g, 156, pw - 26, 443, 'rgba(201,149,63,0.55)', 1);
  const notes = [
    '三节双层车厢，加一节流线车头',
    '高架车站 · 中央广场东南 · 玻璃车棚下',
    '傍晚起，桥侧青色灯带绕成全环',
  ];
  for (let i = 0; i < notes.length; i++) {
    const y = 470 + i * 23;
    diamond(g, 33, y - 5, 3.6, i === 0 ? P.coral : P.cobalt);
    text(g, notes[i], 46, y, { px: 11.6, weight: 500, fam: F_SERIF, color: P.ink, sp: 0.4 });
    if (i < notes.length - 1) rule(g, 46, pw - 26, y + 7, 'rgba(43,63,114,0.14)', 1);
  }
  aveFooter(g, pw, ph, { left: '白城抄本 · 卷一 · 银轨', right: '一圈，二十六分钟' });
  aveClose(g, px, py, pw, ph);
}

// ================================================================ R28-3 · 歌剧《鲸过塔尖》本季演出（长街 A·03）
export function drawAveOpera(g, W, H) {
  const px = AVE_PX, py = AVE_PY, pw = AVE_PW, ph = AVE_PH;
  stand(g, W, H, px, py, pw, ph);
  g.save(); rr(g, px, py, pw, ph, 5); g.clip(); g.translate(px, py);
  paper(g, pw, ph, { seed: 7311, grain: 1050 });
  aveHeader(g, pw, { cn: '白城歌剧院', cnPx: 25, en: 'THE OPERA HOUSE', right: '本季演出', no: 'A · 03', c0: '#221c66', c1: '#302c98', c2: '#4a43c4', seed: 41 });
  text(g, '歌剧 · 三幕 · 本季上演', 26, 108, { px: 9.4, weight: 700, fam: F_SANS, color: P.brass, sp: 2.4 });
  text(g, '鲸过塔尖', 24, 160, { px: 50, weight: 700, fam: F_SERIF, color: P.ink, sp: 6 });
  g.save(); g.fillStyle = 'rgba(224,101,76,0.92)'; rr(g, pw - 102, 130, 76, 28, 6); g.fill();
  text(g, '本季上演', pw - 64, 149.5, { px: 12, weight: 700, fam: F_SERIF, color: '#fcf6e4', sp: 2.2, align: 'center' }); g.restore();
  ruleDiamond(g, 26, pw - 26, 176, P.gold, 1.4);
  text(g, '“第三幕的合唱，要用真的风声。”', pw / 2, 198, { px: 13, weight: 600, fam: F_SERIF, color: P.ink, sp: 0.6, align: 'center' });

  // ---- illustration: dusk, whale over opera house, wind ribbons
  const ix = 22, iy = 214, iw = 304, ih = 150;
  g.save(); rr(g, ix, iy, iw, ih, 9); g.clip();
  const sk = g.createLinearGradient(0, iy, 0, iy + ih);
  sk.addColorStop(0, '#141f5c'); sk.addColorStop(0.34, '#2a2f86'); sk.addColorStop(0.62, '#7a3f8e'); sk.addColorStop(0.84, '#d8665c'); sk.addColorStop(1, '#f6b26a');
  g.fillStyle = sk; g.fillRect(ix, iy, iw, ih);
  const rnd = mulberry32(411);
  for (let i = 0; i < 26; i++) { const x = ix + rnd() * iw, y = iy + rnd() * 62; g.fillStyle = 'rgba(255,244,214,' + (0.35 + rnd() * 0.55).toFixed(2) + ')'; g.beginPath(); g.arc(x, y, 0.6 + rnd() * 1.3, 0, TAU); g.fill(); }
  for (const [sx, sy, ss] of [[ix + 34, iy + 26, 4], [ix + 120, iy + 16, 3.2], [ix + 214, iy + 20, 2.6], [ix + 272, iy + 54, 3]]) star4(g, sx, sy, ss, '#ffe6b4', 0.9);
  // low gold moon
  g.fillStyle = 'rgba(255,226,160,0.28)'; g.beginPath(); g.arc(ix + iw - 54, iy + 46, 30, 0, TAU); g.fill();
  g.fillStyle = '#ffe3a2'; g.beginPath(); g.arc(ix + iw - 54, iy + 46, 15, 0, TAU); g.fill();
  cloud(g, ix + 64, iy + 62, 74, 'rgba(255,206,214,0.34)'); cloud(g, ix + 196, iy + 82, 96, 'rgba(255,220,206,0.28)'); cloud(g, ix + 30, iy + 106, 60, 'rgba(255,226,200,0.28)');
  // city silhouette + the opera house
  const ox = ix + iw * 0.56, oy = iy + ih - 14;
  skyline(g, ox, oy, 208, 66, 'rgba(22,28,78,0.9)');
  g.fillStyle = '#1e2666'; g.fillRect(ox - 52, oy - 14, 104, 14);
  g.fillStyle = '#2b3488'; g.fillRect(ox - 46, oy - 27, 92, 13);
  g.fillStyle = '#5a68c8'; for (let i = 0; i < 6; i++) g.fillRect(ox - 40 + i * 15, oy - 42, 6, 15);
  g.fillStyle = '#7c88e0'; g.beginPath(); g.moveTo(ox - 48, oy - 42); g.lineTo(ox, oy - 57); g.lineTo(ox + 48, oy - 42); g.closePath(); g.fill();
  g.fillStyle = '#8f9bea'; g.fillRect(ox - 18, oy - 65, 36, 8);
  g.fillStyle = '#3f8a80'; g.beginPath(); g.arc(ox, oy - 65, 19, Math.PI, 0); g.fill();
  g.fillStyle = '#5fae9f'; g.beginPath(); g.arc(ox - 4, oy - 72, 12, Math.PI * 1.05, Math.PI * 1.7); g.fill();
  g.fillStyle = '#ffdca0'; g.beginPath(); g.arc(ox, oy - 86, 2.8, 0, TAU); g.fill();
  g.fillStyle = '#ffd88a'; for (let i = 0; i < 6; i++) g.fillRect(ox - 38 + i * 15, oy - 24, 4, 6);
  g.fillStyle = 'rgba(255,216,138,0.9)'; g.fillRect(ox - 2, oy - 12, 4, 12);
  // warm window dots in the dark towers
  for (let i = 0; i < 16; i++) { g.fillStyle = 'rgba(255,220,150,' + (0.25 + rnd() * 0.5).toFixed(2) + ')'; g.fillRect(ix + 14 + rnd() * 84, oy - 30 + rnd() * 26, 2.4, 3); g.fillRect(ix + iw - 96 + rnd() * 80, oy - 28 + rnd() * 24, 2.4, 3); }
  // the whale gliding over the towers
  whale(g, ix + 92, iy + 58, 124, { col: '#1e3a9a', belly: '#b9d3ee' });
  g.save(); g.globalAlpha = 0.5; g.fillStyle = '#7ea2e8'; g.beginPath(); g.ellipse(ix + 118, iy + 44, 34, 7, -0.12, 0, TAU); g.fill(); g.restore();
  for (const [sx, sy, sr] of [[ix + 36, iy + 34, 3.6], [ix + 46, iy + 26, 2.6], [ix + 56, iy + 21, 2.0], [ix + 138, iy + 30, 2.4]]) star4(g, sx, sy, sr, '#fff6d8', 0.95);
  // wind ribbons
  g.save(); g.lineCap = 'round';
  for (const [y0, y1, y2, y3, a] of [[iy + 106, iy + 96, iy + 122, iy + 108, 0.55], [iy + 124, iy + 114, iy + 136, iy + 124, 0.4]]) { g.strokeStyle = 'rgba(255,232,190,' + a + ')'; g.lineWidth = 2.2; g.beginPath(); g.moveTo(ix + 10, y0); g.bezierCurveTo(ix + 80, y1, ix + 170, y3 + 10, ix + iw - 10, y2); g.stroke(); }
  g.restore();
  g.restore(); // illustration clip
  g.save(); g.strokeStyle = 'rgba(255,220,160,0.9)'; g.lineWidth = 2.0; rr(g, ix, iy, iw, ih, 9); g.stroke(); g.strokeStyle = 'rgba(36,28,90,0.55)'; g.lineWidth = 1; rr(g, ix - 2.4, iy - 2.4, iw + 4.8, ih + 4.8, 11); g.stroke(); g.restore();

  // ---- details
  const rows = [
    ['地点', '中央广场东侧 · 正门朝西'],
    ['方向', '沿大道往南约 115 米，广场东侧'],
    ['建筑', '十级台阶 · 六柱柱廊 · 铜绿穹顶'],
    ['本季', '歌剧《鲸过塔尖》· 三幕'],
  ];
  for (let i = 0; i < rows.length; i++) {
    const y = 400 + i * 24;
    text(g, rows[i][0], 26, y, { px: 8.8, weight: 700, fam: F_SANS, color: P.coral, sp: 2.0 });
    text(g, rows[i][1], 62, y, { px: 11.6, weight: 500, fam: F_SERIF, color: P.ink, sp: 0.3 });
    if (i < rows.length - 1) rule(g, 62, pw - 84, y + 7.5, 'rgba(43,63,114,0.14)', 1);
  }
  text(g, '“没有演出时，空场也会响。”', 26, 516, { px: 11.8, weight: 600, fam: F_SERIF, color: P.ink2, sp: 0.5 });
  seal(g, pw - 48, 502, 25, { chars: ['鲸', '过', '塔', '尖'], col: '#d0604c', alpha: 0.88, rot: -0.14 });
  aveFooter(g, pw, ph, { left: '白城抄本 · 卷一 · 歌剧季', right: '歌剧院 · 广场东侧' });
  aveClose(g, px, py, pw, ph);
}

// ================================================================ R28-4 · 中央广场 · 黄昏市集（长街 A·04）
export function drawAveMarket(g, W, H) {
  const px = AVE_PX, py = AVE_PY, pw = AVE_PW, ph = AVE_PH;
  stand(g, W, H, px, py, pw, ph);
  g.save(); rr(g, px, py, pw, ph, 5); g.clip(); g.translate(px, py);
  paper(g, pw, ph, { seed: 7417, grain: 1050 });
  aveHeader(g, pw, { cn: '中央广场', en: 'THE CENTRAL PLAZA', right: '市集告示', no: 'A · 04', c0: '#5a2144', c1: '#8a2f4b', c2: '#c2543f', seed: 53 });
  text(g, 'THE DUSK MARKET · 树影下，傍晚', 26, 108, { px: 8.8, fam: F_SANS, color: P.ink2, sp: 2.2 });
  text(g, '黄昏市集', 24, 162, { px: 50, weight: 700, fam: F_SERIF, color: P.ink, sp: 6 });
  g.save(); g.fillStyle = 'rgba(224,101,76,0.92)'; rr(g, pw - 90, 132, 64, 28, 6); g.fill();
  text(g, '树影下', pw - 58, 151.5, { px: 12.4, weight: 700, fam: F_SERIF, color: '#fcf6e4', sp: 2.4, align: 'center' }); g.restore();
  ruleDiamond(g, 26, pw - 26, 178, P.gold, 1.4);

  // ---- illustration: the stall under the tree shade at dusk
  const ix = 22, iy = 192, iw = 304, ih = 152;
  g.save(); rr(g, ix, iy, iw, ih, 9); g.clip();
  const sk = g.createLinearGradient(0, iy, 0, iy + ih);
  sk.addColorStop(0, '#3a2a6e'); sk.addColorStop(0.34, '#8a3f7e'); sk.addColorStop(0.60, '#e2685a'); sk.addColorStop(0.82, '#ffb066'); sk.addColorStop(1, '#ffe0a8');
  g.fillStyle = sk; g.fillRect(ix, iy, iw, ih);
  g.fillStyle = 'rgba(255,236,170,0.34)'; g.beginPath(); g.arc(ix + iw - 64, iy + ih - 56, 32, 0, TAU); g.fill();
  g.fillStyle = '#ffe08a'; g.beginPath(); g.arc(ix + iw - 64, iy + ih - 56, 17, 0, TAU); g.fill();
  cloud(g, ix + 96, iy + 24, 70, 'rgba(255,214,214,0.42)', 1); cloud(g, ix + 232, iy + 44, 54, 'rgba(255,230,200,0.36)', 1);
  // tree canopy in the top-left corner (树影)
  g.fillStyle = 'rgba(26,50,62,0.94)';
  for (const [x, y, rx, ry] of [[ix + 8, iy + 10, 44, 26], [ix + 46, iy + 4, 34, 20], [ix + 78, iy + 16, 26, 16], [ix + 4, iy + 38, 26, 16]]) { g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, TAU); g.fill(); }
  g.strokeStyle = '#3a2622'; g.lineWidth = 5; g.beginPath(); g.moveTo(ix + 10, iy + 14); g.quadraticCurveTo(ix + 18, iy + 30, ix + 12, iy + 52); g.stroke();
  // lantern string
  g.strokeStyle = 'rgba(60,36,30,0.9)'; g.lineWidth = 1.4; g.beginPath(); g.moveTo(ix + 4, iy + 30); g.quadraticCurveTo(ix + 150, iy + 58, ix + iw - 6, iy + 30); g.stroke();
  for (const [lx, ly, col] of [[ix + 42, iy + 42, '#ffd27a'], [ix + 92, iy + 48, '#ff9d84'], [ix + 146, iy + 50, '#ffd27a'], [ix + 204, iy + 48, '#ffb0b8'], [ix + 256, iy + 40, '#ffd27a']]) {
    g.fillStyle = col; g.beginPath(); g.ellipse(lx, ly + 7, 7, 9, 0, 0, TAU); g.fill();
    g.fillStyle = 'rgba(255,246,214,0.85)'; g.fillRect(lx - 1.3, ly + 3.5, 2.6, 6.5);
    g.fillStyle = '#8a4a2a'; g.fillRect(lx - 3.4, ly - 3.4, 6.8, 2.4);
  }
  // stall: awning, poles, counter
  const ax0 = ix + 48, ax1 = ix + 258, ay = iy + 60, ah = 25;
  for (let i = 0; i < 8; i++) {
    const x0 = ax0 + ((ax1 - ax0) * i) / 8, x1 = ax0 + ((ax1 - ax0) * (i + 1)) / 8;
    g.fillStyle = i % 2 ? '#fbf2e0' : '#6e2546';
    g.beginPath(); g.moveTo(x0, ay); g.lineTo(x1, ay); g.lineTo(x0 + (x1 - x0) * 0.94, ay + ah); g.lineTo(x0 + (x1 - x0) * 0.06, ay + ah); g.closePath(); g.fill();
    g.beginPath(); g.arc((x0 + x1) / 2, ay + ah, ((x1 - x0) / 2) * 0.9, 0, Math.PI); g.fill();
    g.strokeStyle = 'rgba(201,149,63,0.9)'; g.lineWidth = 1.4; g.beginPath(); g.arc((x0 + x1) / 2, ay + ah, ((x1 - x0) / 2) * 0.9, 0.06, Math.PI - 0.06); g.stroke();
  }
  g.fillStyle = '#b18335'; g.fillRect(ax0 - 3, ay - 4, ax1 - ax0 + 6, 5);
  g.fillStyle = '#7c5c33'; g.fillRect(ax0 + 1, ay + ah, 6, 68); g.fillRect(ax1 - 7, ay + ah, 6, 68);
  g.fillStyle = '#b28a55'; rr(g, ax0 - 6, iy + 116, ax1 - ax0 + 12, 15, 3); g.fill();
  g.fillStyle = '#d8b77d'; g.fillRect(ax0 - 6, iy + 116, ax1 - ax0 + 12, 3.6);
  g.fillStyle = 'rgba(70,46,20,0.45)'; g.fillRect(ax0 - 6, iy + 128, ax1 - ax0 + 12, 2);
  text(g, '黄 昏 市 集', (ax0 + ax1) / 2, iy + 126.4, { px: 8.4, weight: 700, fam: F_SERIF, color: '#fdf6e2', sp: 2.2, align: 'center' });
  // cup of hot sugarcane juice
  g.save(); g.translate(ax0 + 40, iy + 86);
  g.fillStyle = '#fbf4e2'; g.beginPath(); g.moveTo(-12, 0); g.lineTo(-9, 26); g.quadraticCurveTo(0, 31, 9, 26); g.lineTo(12, 0); g.closePath(); g.fill();
  g.strokeStyle = '#c9953f'; g.lineWidth = 2; g.stroke();
  g.fillStyle = '#d9a44e'; g.beginPath(); g.ellipse(0, 0, 12, 3.8, 0, 0, TAU); g.fill();
  g.fillStyle = '#a86a2a'; g.beginPath(); g.ellipse(0, -0.4, 9.4, 2.8, 0, 0, TAU); g.fill();
  g.strokeStyle = 'rgba(224,101,76,0.75)'; g.lineWidth = 1.8; g.beginPath(); g.moveTo(-7, 7); g.lineTo(7, 7); g.moveTo(-6, 14); g.lineTo(6, 14); g.stroke();
  g.strokeStyle = 'rgba(255,246,226,0.95)'; g.lineWidth = 2.4; g.lineCap = 'round';
  for (const dx of [-5, 4]) { g.beginPath(); g.moveTo(dx, -7); g.bezierCurveTo(dx - 6, -15, dx + 6, -19, dx, -28); g.stroke(); }
  g.restore();
  // paper pinwheel
  g.save(); g.translate(ax0 + 100, iy + 74);
  g.strokeStyle = '#7c5c33'; g.lineWidth = 2.8; g.beginPath(); g.moveTo(0, 42); g.lineTo(0, 0); g.stroke();
  const pcols = ['#fff6e2', '#ffd24a', '#3a8ce0', '#ff6f8a'];
  for (let i = 0; i < 4; i++) { g.save(); g.rotate((i / 4) * TAU + 0.35); g.fillStyle = pcols[i]; g.strokeStyle = 'rgba(60,36,30,0.55)'; g.lineWidth = 1.2; g.beginPath(); g.moveTo(0, 0); g.lineTo(19, -6); g.lineTo(14, 11); g.closePath(); g.fill(); g.stroke(); g.restore(); }
  g.fillStyle = '#ffdca0'; g.beginPath(); g.arc(0, 0, 3.6, 0, TAU); g.fill(); g.restore();
  // tiny copper whale on the counter
  whale(g, ax1 - 40, iy + 106, 42, { col: '#c2713c', belly: '#f2c690' });
  // ground: dark foreground + warm pools
  g.fillStyle = 'rgba(42,24,44,0.72)'; g.fillRect(ix, iy + ih - 18, iw, 18);
  for (const [gx, gw] of [[ix + 50, 70], [ix + 160, 96], [ix + 250, 50]]) { g.fillStyle = 'rgba(255,206,120,0.22)'; g.beginPath(); g.ellipse(gx, iy + ih - 12, gw / 2, 5, 0, 0, TAU); g.fill(); }
  g.restore(); // illustration clip
  g.save(); g.strokeStyle = 'rgba(255,224,180,0.85)'; g.lineWidth = 2.0; rr(g, ix, iy, iw, ih, 9); g.stroke(); g.strokeStyle = 'rgba(70,30,40,0.5)'; g.lineWidth = 1; rr(g, ix - 2.4, iy - 2.4, iw + 4.8, ih + 4.8, 11); g.stroke(); g.restore();

  // ---- copy
  text(g, '热甘蔗汁 · 纸风车 · 小铜鲸', pw / 2, 378, { px: 19, weight: 700, fam: F_SERIF, color: P.ink, sp: 0.6, align: 'center' });
  text(g, '—— 树影下，傍晚。', pw / 2, 399, { px: 14, weight: 600, fam: F_SERIF, color: P.brass, sp: 1.2, align: 'center' });
  ruleDiamond(g, 92, pw - 92, 411, 'rgba(201,149,63,0.7)', 1.1);
  const ql = ['高架上的列车从头顶滑过时，摊主会习惯性地', '按住纸风车，等风过去再松手。'];
  for (let i = 0; i < ql.length; i++) text(g, ql[i], pw / 2, 430 + i * 17, { px: 11.4, weight: 500, fam: F_SERIF, color: P.ink2, sp: 0.3, align: 'center' });
  const rows = [
    ['地点', '中央广场 · 树影下'],
    ['方向', '沿大道往南约 55 米'],
    ['时辰', '傍晚起，入夜收摊'],
  ];
  for (let i = 0; i < rows.length; i++) {
    const y = 486 + i * 23;
    text(g, rows[i][0], 26, y, { px: 8.8, weight: 700, fam: F_SANS, color: P.coral, sp: 2.0 });
    text(g, rows[i][1], 62, y, { px: 11.8, weight: 500, fam: F_SERIF, color: P.ink, sp: 0.3 });
    if (i < rows.length - 1) rule(g, 62, pw - 26, y + 7.5, 'rgba(43,63,114,0.14)', 1);
  }
  aveFooter(g, pw, ph, { left: '白城抄本 · 卷一 · 市集', right: '树影下，傍晚' });
  aveClose(g, px, py, pw, ph);
}

// ================================================================ R29 · LANDMARK ATLAS C
// Five cells for the placeholder upgrades (opera stage backdrop, opera frieze, station name
// board, ticket-hall departures board + ring-line map). Deep cobalt / ivory / gold / coral,
// serif Chinese + small tracked English, almanac voice. Every cell is full-bleed (the atlas
// background beyond the cells stays transparent).
export const LM_CELL = {
  curtain: [1260, 1016],       // 25.2 × 20.4 m @ 50 px/m
  departures: [760, 660],      // 7.6 × 6.6 m @ 100 px/m (ticket-hall left mural)
  ringMap: [760, 660],         // 6.0 × 5.21 m @ 126.7 px/m (station-front left bay)
  stationName: [1960, 112],    // 28.0 × 1.6 m @ 70 px/m
  operaFrieze: [1940, 60],     // 38.8 × 1.2 m @ 50 px/m
};
// curtain is 1260×1016 px stretched over 25.2×20.4 m (nominal 50 px/m; 49.8 vertically, 0.4%
// — keeps the cloth exactly covering y 3.6..24.0). ringMap is 760×660 px shown on the 6.0 m-wide
// station-front bay (126.7 px/m). The rest are exact: 100 / 70 / 50 px/m.
export const LM_PX_PER_M = { curtain: 50, departures: 100, ringMap: 126.7, stationName: 70, operaFrieze: 50 };
const LM = {
  ivory: '#fdf6e4', ivoryD: '#f0e2be', gold: '#e8b45f', goldL: '#ffd98a', goldB: '#ffe9b8', goldD: '#b8823a',
  coral: '#ef8a6c', coralD: '#d0604c', teal: '#5fc2b8', tealD: '#2f8f86',
};

// a row of small pale Beaux-Arts houses with lit windows (used for the painted white city)
function lmCity(g, x0, x1, base, hMin, hMax, seed, o = {}) {
  const rnd = mulberry32(seed);
  const col = o.col || '#f6eeda', roof = o.roof || '#3a4ab2', dome = o.dome || '#4fae9f', win = o.win || '#ffd27a';
  let x = x0;
  while (x < x1 - 12) {
    const w = 15 + rnd() * 26, h = hMin + rnd() * (hMax - hMin), kind = rnd();
    g.fillStyle = col; g.fillRect(x, base - h, w, h + 6);
    g.fillStyle = 'rgba(38,50,118,0.28)'; g.fillRect(x + w - Math.max(3, w * 0.24), base - h, Math.max(3, w * 0.24), h + 6);
    if (kind < 0.3) {
      g.fillStyle = roof; g.beginPath(); g.moveTo(x - 2, base - h); g.lineTo(x + w * 0.2, base - h - 9 - rnd() * 9); g.lineTo(x + w * 0.8, base - h - 9 - rnd() * 9); g.lineTo(x + w + 2, base - h); g.closePath(); g.fill();
    } else if (kind < 0.52) {
      const r = Math.min(w * 0.44, 12);
      g.fillStyle = dome; g.beginPath(); g.arc(x + w / 2, base - h, r, Math.PI, 0); g.fill();
      g.fillStyle = LM.goldL; g.beginPath(); g.arc(x + w / 2, base - h - r - 2, 2.2, 0, TAU); g.fill();
    } else if (kind < 0.7) {
      const sh = 12 + rnd() * 20;
      g.fillStyle = roof; g.beginPath(); g.moveTo(x + w * 0.16, base - h); g.lineTo(x + w * 0.5, base - h - sh); g.lineTo(x + w * 0.84, base - h); g.closePath(); g.fill();
    }
    if (o.win !== null) {
      const cols = Math.max(1, Math.floor(w / 8)), rows = Math.max(1, Math.floor(h / 12));
      for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) {
        if (rnd() < 0.4) continue;
        g.globalAlpha = 0.55 + rnd() * 0.4; g.fillStyle = win;
        g.fillRect(x + 3 + i * ((w - 6) / cols), base - h + 5 + j * ((h - 8) / rows), 2.8, 4.2);
      }
      g.globalAlpha = 1;
    }
    x += w + 2 + rnd() * 9;
  }
}

// ---- C1 · 歌剧院舞台大幕《鲸过塔尖》第三幕 · 1260×1016 = 25.2 × 20.4 m @ 50 px/m
// The parted velvet drapes (local x ±3.1..±9.1 at zc = -14.85 → world x 118.85, 5.15 m in front
// of the cloth) hide everything but the middle band: from view 57 the visible backdrop is
// local x ≈ ±4.05 (cell x 428..832) × world y 3.6..19.4. Moon, the whale carrying the little
// white city, the white city + its spire and the title cartouche are all composed inside that
// window; the outer 3.5 m each side continues the sky, far city and cloud sea for close cameras.
export function drawCurtain(g, W, H) {
  // 1 · night sky + horizon glow
  const sky = g.createLinearGradient(0, 0, 0, H);
  sky.addColorStop(0, '#050a2c'); sky.addColorStop(0.26, '#0e1854'); sky.addColorStop(0.5, '#1e2c84');
  sky.addColorStop(0.66, '#4a3a94'); sky.addColorStop(0.77, '#a2507a'); sky.addColorStop(0.86, '#e88a66'); sky.addColorStop(1, '#f6c48a');
  g.fillStyle = sky; g.fillRect(0, 0, W, H);
  const glow = g.createRadialGradient(650, 760, 30, 650, 760, 880);
  glow.addColorStop(0, 'rgba(255,200,136,0.55)'); glow.addColorStop(0.36, 'rgba(238,136,110,0.24)'); glow.addColorStop(1, 'rgba(238,136,110,0)');
  g.fillStyle = glow; g.fillRect(0, 0, W, H);
  // 2 · stars
  const rnd = mulberry32(0x2911);
  for (let i = 0; i < 380; i++) {
    const x = 40 + rnd() * (W - 80), y = 34 + rnd() * 600, r = 0.55 + rnd() * 1.9;
    const a = (0.28 + rnd() * 0.6) * Math.max(0.12, 1 - y / 700);
    g.fillStyle = 'rgba(255,244,214,' + a.toFixed(2) + ')'; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill();
  }
  for (const [sx, sy, sr, sa] of [[372, 150, 8, 0.95], [558, 104, 5.4, 0.85], [878, 128, 6.6, 0.9], [968, 288, 5, 0.8], [452, 352, 4.2, 0.72], [858, 432, 4.6, 0.72], [300, 318, 4.4, 0.7], [1040, 178, 4.8, 0.75], [648, 158, 4, 0.7], [236, 476, 4.2, 0.6], [1132, 404, 4.6, 0.6], [820, 214, 3.6, 0.8], [498, 256, 3.2, 0.7], [130, 232, 4, 0.6]]) {
    star4(g, sx, sy, sr, '#fff3cf', sa); g.fillStyle = 'rgba(255,244,210,' + (sa * 0.5).toFixed(2) + ')'; g.beginPath(); g.arc(sx, sy, sr * 0.5, 0, TAU); g.fill();
  }
  // 3 · the moon (upper right of the visible window)
  const mx = 742, my = 335;
  const mg = g.createRadialGradient(mx, my, 20, mx, my, 130);
  mg.addColorStop(0, 'rgba(255,228,158,0.55)'); mg.addColorStop(0.35, 'rgba(255,206,140,0.24)'); mg.addColorStop(1, 'rgba(255,206,140,0)');
  g.fillStyle = mg; g.beginPath(); g.arc(mx, my, 130, 0, TAU); g.fill();
  g.fillStyle = '#fff4cf'; g.beginPath(); g.arc(mx, my, 34, 0, TAU); g.fill();
  g.fillStyle = 'rgba(240,206,142,0.55)'; for (const [dx, dy, r] of [[-10, -8, 6.5], [9, 7, 8], [-6, 13, 4.5], [14, -12, 4]]) { g.beginPath(); g.arc(mx + dx, my + dy, r, 0, TAU); g.fill(); }
  g.strokeStyle = 'rgba(255,240,200,0.45)'; g.lineWidth = 1.6; g.beginPath(); g.arc(mx, my, 40, 0, TAU); g.stroke();
  // birds near the moon
  g.strokeStyle = 'rgba(255,236,204,0.72)'; g.lineWidth = 1.8; g.lineCap = 'round';
  for (const [bx, by, s] of [[808, 386, 1], [824, 398, 0.8], [792, 402, 0.72], [676, 276, 0.8]]) {
    g.beginPath(); g.moveTo(bx - 6 * s, by); g.quadraticCurveTo(bx - 3 * s, by - 4 * s, bx, by - 0.5 * s); g.quadraticCurveTo(bx + 3 * s, by - 4 * s, bx + 6 * s, by); g.stroke();
  }
  // 4 · thin high clouds
  for (const [cx, cy, w, a] of [[290, 600, 300, 0.18], [980, 620, 340, 0.16], [660, 636, 420, 0.16], [130, 664, 240, 0.18], [1130, 674, 260, 0.18]]) cloud(g, cx, cy, w, '#ffd9b8', a);
  // 5 · far skyline silhouette
  skyline(g, 640, 736, 1040, 132, 'rgba(176,192,244,0.36)');
  // 6 · the cloud sea bank behind the city
  for (const [cx, cy, w, col, a] of [[190, 716, 300, '#eaa887', 0.82], [560, 724, 360, '#f7c496', 0.86], [1040, 716, 330, '#eaa887', 0.82], [80, 738, 260, '#a07ab0', 0.85], [1180, 738, 260, '#a07ab0', 0.85], [420, 736, 320, '#c98aa4', 0.7], [880, 736, 320, '#c98aa4', 0.7]]) cloud(g, cx, cy, w, col, a);
  // 7 · the whale gliding left → right over the spire, warm rim against the night
  const wx = 640, wy = 538, ww = 356, wl = ww / 2;
  const wg = g.createRadialGradient(wx, wy + 20, 30, wx, wy + 20, 300);
  wg.addColorStop(0, 'rgba(246,168,132,0.26)'); wg.addColorStop(1, 'rgba(246,168,132,0)');
  g.fillStyle = wg; g.beginPath(); g.arc(wx, wy + 20, 300, 0, TAU); g.fill();
  whale(g, wx, wy, ww, { col: '#1b2c86', belly: '#b9d3ee' });
  g.save(); g.strokeStyle = 'rgba(255,214,164,0.86)'; g.lineWidth = 2.8; g.lineCap = 'round';
  g.beginPath(); g.moveTo(wx + wl * 0.9, wy - wl * 0.2); g.bezierCurveTo(wx + wl * 0.52, wy - wl * 0.54, wx - wl * 0.02, wy - wl * 0.52, wx - wl * 0.42, wy - wl * 0.34); g.stroke();
  g.strokeStyle = 'rgba(126,160,236,0.5)'; g.lineWidth = 4; g.beginPath(); g.moveTo(wx - wl * 0.5, wy + wl * 0.12); g.quadraticCurveTo(wx - wl * 0.9, wy + wl * 0.34, wx - wl * 1.02, wy + wl * 0.26); g.stroke();
  g.restore();
  // 8 · the little white city riding on the whale's back (鲸驮城)
  g.fillStyle = '#1b2c86'; g.beginPath(); g.ellipse(666, 464, 82, 21, -0.02, 0, TAU); g.fill();
  g.fillStyle = 'rgba(255,214,164,0.5)'; g.beginPath(); g.ellipse(662, 447, 60, 4.4, -0.03, 0, TAU); g.fill();
  const crnd = mulberry32(0x2912);
  for (let i = 0; i < 9; i++) {
    const bx = 604 + i * 14 + crnd() * 4, bh = 20 + crnd() * 24, bw = 9 + crnd() * 7;
    g.fillStyle = i % 3 === 0 ? '#fff3d8' : '#f0e4c8'; g.fillRect(bx, 460 - bh, bw, bh + 8);
    g.fillStyle = 'rgba(36,48,118,0.32)'; g.fillRect(bx + bw - 2.5, 460 - bh, 2.5, bh + 8);
    if (i === 4) { g.fillStyle = LM.teal; g.beginPath(); g.arc(bx + bw / 2, 460 - bh, 7, Math.PI, 0); g.fill(); g.fillStyle = LM.goldL; g.beginPath(); g.arc(bx + bw / 2, 460 - bh - 9, 2, 0, TAU); g.fill(); }
    else if (i % 2) { g.fillStyle = '#3a4ab2'; g.beginPath(); g.moveTo(bx - 1, 460 - bh); g.lineTo(bx + bw / 2, 460 - bh - 8); g.lineTo(bx + bw + 1, 460 - bh); g.closePath(); g.fill(); }
    g.fillStyle = '#ffd78a'; for (let k = 0; k < 2; k++) g.fillRect(bx + 2.4, 460 - bh + 6 + k * 7, 2.4, 3.6);
  }
  g.fillStyle = '#f8f0da'; g.fillRect(648, 408, 12, 34); g.fillStyle = LM.goldL; g.beginPath(); g.arc(654, 404, 4, 0, TAU); g.fill(); g.fillRect(652.6, 390, 2.8, 14);
  // 9 · the white city below (two pale rows + two strong rows)
  lmCity(g, 70, 380, 734, 22, 50, 0x11, { col: 'rgba(206,216,248,0.8)', roof: 'rgba(104,120,204,0.72)', dome: 'rgba(112,180,178,0.72)', win: 'rgba(255,222,154,0.7)' });
  lmCity(g, 900, 1190, 734, 22, 50, 0x12, { col: 'rgba(206,216,248,0.8)', roof: 'rgba(104,120,204,0.72)', dome: 'rgba(112,180,178,0.72)', win: 'rgba(255,222,154,0.7)' });
  lmCity(g, 310, 452, 738, 22, 46, 0x21, { col: '#e6e2e6', roof: '#4a55b8', dome: '#59b3aa', win: '#ffd27a' });
  lmCity(g, 828, 980, 738, 22, 46, 0x22, { col: '#e6e2e6', roof: '#4a55b8', dome: '#59b3aa', win: '#ffd27a' });
  lmCity(g, 452, 606, 740, 28, 62, 0x23, { col: '#f8f0da', roof: '#3f4cb8', dome: '#54b3a8', win: '#ffd88c' });
  lmCity(g, 668, 828, 740, 28, 62, 0x24, { col: '#f8f0da', roof: '#3f4cb8', dome: '#54b3a8', win: '#ffd88c' });
  // 10 · cloud puffs in front of the side clusters
  for (const [cx, cy, w, col, a] of [[330, 730, 240, '#f6be96', 0.86], [950, 730, 250, '#f4b490', 0.86], [120, 744, 260, '#b98aa8', 0.9], [1140, 744, 260, '#b98aa8', 0.9]]) cloud(g, cx, cy, w, col, a);
  // 11 · the central white tower — teal dome, needle spire, lit windows; its needle passes in front of the whale's belly
  g.fillStyle = '#f8f0da'; g.fillRect(608, 690, 60, 54);
  g.fillStyle = 'rgba(36,48,118,0.26)'; g.fillRect(650, 690, 18, 54);
  g.fillStyle = '#e9dcbe'; g.fillRect(600, 684, 76, 8); g.fillRect(604, 700, 68, 3.6);
  g.fillStyle = '#f8f0da'; g.fillRect(618, 652, 40, 36);
  g.fillStyle = '#e9dcbe'; g.fillRect(612, 648, 52, 6);
  g.fillStyle = LM.teal; g.beginPath(); g.arc(638, 650, 22, Math.PI, 0); g.fill();
  g.fillStyle = 'rgba(150,230,214,0.75)'; g.beginPath(); g.arc(632, 648, 11, Math.PI, 0); g.fill();
  g.fillStyle = LM.gold; g.fillRect(636.6, 596, 3, 36); g.beginPath(); g.arc(638.1, 594, 4.6, 0, TAU); g.fill();
  g.fillStyle = '#ffe6ad'; g.beginPath(); g.arc(638.1, 593.2, 1.9, 0, TAU); g.fill();
  g.fillStyle = '#ffd27a'; for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) g.fillRect(616 + i * 12, 708 + j * 12, 5, 7);
  g.fillStyle = 'rgba(28,38,98,0.6)'; g.fillRect(630, 722, 16, 22);
  g.fillStyle = '#ffe6ad'; g.fillRect(634, 728, 8, 16);
  for (const sx of [596, 672]) { g.fillStyle = '#efe6cc'; g.fillRect(sx, 704, 9, 40); g.fillStyle = '#3f4cb8'; g.beginPath(); g.moveTo(sx - 1, 704); g.lineTo(sx + 4.5, 690); g.lineTo(sx + 10, 704); g.closePath(); g.fill(); g.fillStyle = LM.goldL; g.beginPath(); g.arc(sx + 4.5, 688, 1.8, 0, TAU); g.fill(); }
  // 12 · title cartouche (full-width band; gold rules + margin captions)
  const by0 = 716, by1 = 870;
  const band = g.createLinearGradient(0, by0, 0, by1);
  band.addColorStop(0, 'rgba(8,12,44,0.94)'); band.addColorStop(0.45, 'rgba(19,30,90,0.95)'); band.addColorStop(1, 'rgba(6,10,36,0.96)');
  g.fillStyle = band; g.fillRect(0, by0, W, by1 - by0);
  g.fillStyle = LM.gold; g.fillRect(0, by0, W, 2.6); g.fillStyle = 'rgba(255,236,190,0.9)'; g.fillRect(0, by0, W, 0.9);
  g.fillStyle = LM.gold; g.fillRect(0, by1 - 2.6, W, 2.6);
  g.fillStyle = 'rgba(255,224,160,0.32)'; g.fillRect(0, by0 + 6, W, 1); g.fillRect(0, by1 - 7, W, 1);
  // The band spans the whole 25.2 m cloth for a clean painted rule, but ONLY the centre block is
  // lettered: from the auditorium the velvet drapes leave just local x ≈ ±4.05 visible, so any
  // side caption would peek out as a clipped fragment beside the title. The margins stay dark
  // with the gold rules and a quiet row of tiny stars.
  for (const sx of [150, 190, 230, 270, 310, 350, 910, 950, 990, 1030, 1070, 1110]) star4(g, sx, by0 + 78, 4.2, 'rgba(255,226,170,0.55)', 0.9);
  text(g, '白城歌剧院 · 本季歌剧', 630, 752, { px: 25, weight: 600, fam: F_SERIF, color: '#f6dfb0', sp: 4, align: 'center' });
  text(g, '鲸过塔尖', 633, 832, { px: 82, weight: 700, fam: F_SERIF, color: 'rgba(4,8,30,0.9)', sp: 14, align: 'center' });
  const tg = g.createLinearGradient(0, 760, 0, 838);
  tg.addColorStop(0, '#fffbe8'); tg.addColorStop(0.46, '#ffe4a8'); tg.addColorStop(0.72, '#f6c068'); tg.addColorStop(1, '#dfa046');
  text(g, '鲸过塔尖', 630, 828, { px: 82, weight: 700, fam: F_SERIF, color: tg, sp: 14, align: 'center' });
  for (const sx of [421, 839]) { diamond(g, sx, 801, 5.6, LM.goldL); diamond(g, sx, 815, 2.6, LM.gold); }
  text(g, '第三幕 · 塔尖上的城', 686, 855, { px: 21, weight: 600, fam: F_SERIF, color: '#fff2d6', sp: 2, align: 'right' });
  text(g, '· ACT III', 698, 854, { px: 18, weight: 700, fam: F_LAT, color: '#ffe0a0', sp: 3 });
  // 13 · foreground below the cartouche
  const fg = g.createLinearGradient(0, by1, 0, H);
  fg.addColorStop(0, '#131b56'); fg.addColorStop(0.55, '#0b1240'); fg.addColorStop(1, '#05082a');
  g.fillStyle = fg; g.fillRect(0, by1, W, H - by1);
  for (const [cx, cy, w, col, a] of [[120, 966, 200, '#26327e', 0.9], [400, 982, 240, '#1d286e', 0.9], [820, 978, 250, '#1d286e', 0.9], [1110, 962, 220, '#26327e', 0.9], [628, 1008, 340, '#131b54', 0.95]]) cloud(g, cx, cy, w, col, a);
  g.fillStyle = 'rgba(255,214,164,0.35)'; g.fillRect(0, by1, 300, 1.6); g.fillRect(W - 280, by1, 280, 1.6);
  // 14 · painterly vignette + gold border
  const vg = g.createRadialGradient(W / 2, 470, 320, W / 2, 500, 760);
  vg.addColorStop(0, 'rgba(4,6,26,0)'); vg.addColorStop(1, 'rgba(4,6,26,0.62)');
  g.fillStyle = vg; g.fillRect(0, 0, W, H);
  const side = g.createLinearGradient(0, 0, 110, 0);
  side.addColorStop(0, 'rgba(4,6,26,0.66)'); side.addColorStop(1, 'rgba(4,6,26,0)');
  g.fillStyle = side; g.fillRect(0, 0, 110, H);
  const side2 = g.createLinearGradient(W, 0, W - 110, 0);
  side2.addColorStop(0, 'rgba(4,6,26,0.66)'); side2.addColorStop(1, 'rgba(4,6,26,0)');
  g.fillStyle = side2; g.fillRect(W - 110, 0, 110, H);
  g.save(); g.strokeStyle = LM.gold; g.lineWidth = 4; rr(g, 9, 9, W - 18, H - 18, 3); g.stroke();
  g.strokeStyle = 'rgba(255,226,170,0.6)'; g.lineWidth = 1.3; rr(g, 17, 17, W - 34, H - 34, 2); g.stroke();
  for (const [cx, cy] of [[10, 10], [W - 10, 10], [10, H - 10], [W - 10, H - 10]]) diamond(g, cx, cy, 7, LM.goldL);
  g.restore();
}

// small ring-line emblem: a gold loop with station beads and a coral express bead
function lmRingMark(g, cx, cy, r) {
  g.save();
  g.strokeStyle = LM.gold; g.lineWidth = Math.max(2.6, r * 0.17); g.beginPath(); g.arc(cx, cy, r * 0.92, 0, TAU); g.stroke();
  g.strokeStyle = 'rgba(255,236,190,0.85)'; g.lineWidth = 1.1; g.beginPath(); g.arc(cx, cy, r * 1.02, 0, TAU); g.stroke();
  for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU + 0.24; g.fillStyle = LM.goldL; g.beginPath(); g.arc(cx + Math.cos(a) * r * 0.92, cy + Math.sin(a) * r * 0.92, r * 0.12, 0, TAU); g.fill(); }
  g.fillStyle = LM.coral; g.beginPath(); g.arc(cx + Math.cos(-0.86) * r * 0.92, cy + Math.sin(-0.86) * r * 0.92, r * 0.21, 0, TAU); g.fill();
  g.fillStyle = LM.gold; g.beginPath(); g.arc(cx, cy, r * 0.3, 0, TAU); g.fill();
  g.fillStyle = '#fff6dc'; g.beginPath(); g.arc(cx - r * 0.08, cy - r * 0.08, r * 0.1, 0, TAU); g.fill();
  g.restore();
}

// navy enamel plaque ground + gold frame (shared by the three flat landmark boards)
function lmNavy(g, W, H, seed) {
  const bg = g.createLinearGradient(0, 0, 0, H);
  bg.addColorStop(0, '#0a1342'); bg.addColorStop(0.45, '#142a78'); bg.addColorStop(1, '#081136');
  g.fillStyle = bg; g.fillRect(0, 0, W, H);
  const sh = g.createLinearGradient(0, 0, 0, H * 0.5);
  sh.addColorStop(0, 'rgba(120,150,255,0.18)'); sh.addColorStop(1, 'rgba(120,150,255,0)');
  g.fillStyle = sh; g.fillRect(0, 0, W, H * 0.5);
  const rnd = mulberry32(seed);
  const n = Math.round((W * H) / 4200);
  for (let i = 0; i < n; i++) {
    const x = rnd() * W, y = rnd() * H;
    g.fillStyle = 'rgba(255,236,190,' + (0.04 + rnd() * 0.13).toFixed(2) + ')';
    g.beginPath(); g.arc(x, y, 0.5 + rnd() * 1.4, 0, TAU); g.fill();
  }
  g.save();
  g.strokeStyle = LM.gold; g.lineWidth = 4.5; rr(g, 6, 6, W - 12, H - 12, 5); g.stroke();
  g.strokeStyle = 'rgba(255,226,170,0.5)'; g.lineWidth = 1.2; rr(g, 13, 13, W - 26, H - 26, 2.5); g.stroke();
  for (const [cx, cy] of [[14, 14], [W - 14, 14], [14, H - 14], [W - 14, H - 14]]) diamond(g, cx, cy, 4.2, LM.goldL);
  g.restore();
}

// ---- C3 · 车站正门站名板 · 1960×112 = 28.0 × 1.6 m @ 70 px/m (lacquer cobalt + gold/ivory)
export function drawStationName(g, W, H) {
  const bg = g.createLinearGradient(0, 0, W, 0);
  bg.addColorStop(0, '#081238'); bg.addColorStop(0.5, '#152c80'); bg.addColorStop(1, '#081238');
  g.fillStyle = bg; g.fillRect(0, 0, W, H);
  const vbg = g.createLinearGradient(0, 0, 0, H);
  vbg.addColorStop(0, 'rgba(130,160,255,0.22)'); vbg.addColorStop(0.45, 'rgba(130,160,255,0)'); vbg.addColorStop(1, 'rgba(0,0,20,0.38)');
  g.fillStyle = vbg; g.fillRect(0, 0, W, H);
  const rnd = mulberry32(0x31a1);
  for (let i = 0; i < 240; i++) {
    const x = 20 + rnd() * (W - 40), y = 14 + rnd() * (H - 28);
    g.fillStyle = 'rgba(255,236,190,' + (0.06 + rnd() * 0.26).toFixed(2) + ')';
    g.beginPath(); g.arc(x, y, 0.6 + rnd() * 1.4, 0, TAU); g.fill();
  }
  g.save();
  g.strokeStyle = LM.gold; g.lineWidth = 5; rr(g, 5.5, 5.5, W - 11, H - 11, 3); g.stroke();
  g.strokeStyle = 'rgba(255,226,170,0.55)'; g.lineWidth = 1.4; rr(g, 13, 13, W - 26, H - 26, 2); g.stroke();
  for (const [cx, cy] of [[14, 14], [W - 14, 14], [14, H - 14], [W - 14, H - 14]]) diamond(g, cx, cy, 4.6, LM.goldL);
  g.restore();
  // centre title
  text(g, '白城中央车站', 983, 77, { px: 68, weight: 700, fam: F_SERIF, color: 'rgba(4,8,30,0.85)', sp: 12, align: 'center' });
  const tg = g.createLinearGradient(0, 14, 0, 78);
  tg.addColorStop(0, '#fffbe9'); tg.addColorStop(0.5, '#ffedc4'); tg.addColorStop(1, '#f2c377');
  text(g, '白城中央车站', 980, 74, { px: 68, weight: 700, fam: F_SERIF, color: tg, sp: 12, align: 'center' });
  text(g, 'CIELO CENTRAL', 980, 97, { px: 19, weight: 600, fam: F_LAT, color: '#ffe2a8', sp: 10, align: 'center' });
  // left block: ring line
  lmRingMark(g, 132, 56, 24);
  text(g, '白城环线', 172, 52, { px: 30, weight: 600, fam: F_SERIF, color: '#ffe8b8', sp: 5 });
  text(g, 'THE RING LINE', 174, 74, { px: 13, weight: 600, fam: F_SANS, color: LM.gold, sp: 4 });
  rule(g, 358, 700, 56, 'rgba(232,180,95,0.7)', 1.3);
  for (let i = 0; i < 6; i++) diamond(g, 384 + i * 50, 56, i === 2 ? 5 : 3.2, i === 2 ? LM.goldL : LM.gold);
  // right block: the loop takes 26 minutes
  text(g, '一圈 · 二十六分钟', 1790, 52, { px: 27, weight: 600, fam: F_SERIF, color: '#ffe8b8', sp: 3, align: 'right' });
  text(g, 'TWENTY-SIX MINUTES AROUND THE CITY', 1788, 74, { px: 13, weight: 600, fam: F_SANS, color: LM.gold, sp: 3, align: 'right' });
  rule(g, 1240, 1412, 56, 'rgba(232,180,95,0.7)', 1.3);
  for (let i = 0; i < 4; i++) diamond(g, 1266 + i * 44, 56, i === 1 ? 5 : 3.2, i === 1 ? LM.goldL : LM.gold);
}

// ---- C6 · 歌剧院柱廊檐壁铭文 · 1940×60 = 38.8 × 1.2 m @ 50 px/m (gold type on deep cobalt)
export function drawOperaFrieze(g, W, H) {
  const bg = g.createLinearGradient(0, 0, W, 0);
  bg.addColorStop(0, '#07102e'); bg.addColorStop(0.28, '#0e1c5a'); bg.addColorStop(0.5, '#1b3090'); bg.addColorStop(0.72, '#0e1c5a'); bg.addColorStop(1, '#07102e');
  g.fillStyle = bg; g.fillRect(0, 0, W, H);
  const gl = g.createRadialGradient(W / 2, 31, 20, W / 2, 31, 560);
  gl.addColorStop(0, 'rgba(255,206,130,0.24)'); gl.addColorStop(1, 'rgba(255,206,130,0)');
  g.fillStyle = gl; g.fillRect(0, 0, W, H);
  const rnd = mulberry32(0x51f2);
  for (let i = 0; i < 210; i++) { const x = rnd() * W, y = 6 + rnd() * 48; g.fillStyle = 'rgba(255,236,190,' + (0.05 + rnd() * 0.22).toFixed(2) + ')'; g.beginPath(); g.arc(x, y, 0.5 + rnd() * 1.1, 0, TAU); g.fill(); }
  g.fillStyle = LM.gold; g.fillRect(0, 0, W, 3); g.fillRect(0, H - 3, W, 3);
  g.fillStyle = 'rgba(255,236,190,0.85)'; g.fillRect(0, 0.6, W, 0.9); g.fillRect(0, H - 3, W, 0.9);
  // left block
  sunEmblem(g, 62, 30, 13.5, { rays: 12 });
  text(g, '白城歌剧院', 88, 26.5, { px: 23, weight: 600, fam: F_SERIF, color: '#ffeac2', sp: 4 });
  text(g, 'THE OPERA HOUSE', 90, 45.5, { px: 12, weight: 600, fam: F_SANS, color: LM.gold, sp: 3.8 });
  // right block
  text(g, '本季歌剧', 1856, 26.5, { px: 23, weight: 600, fam: F_SERIF, color: '#ffeac2', sp: 4, align: 'right' });
  text(g, 'OPERA SEASON · ACT III', 1854, 45.5, { px: 12, weight: 600, fam: F_SANS, color: LM.gold, sp: 3.4, align: 'right' });
  // diamond fillers
  for (const [x0, x1] of [[300, 690], [1250, 1620]]) {
    rule(g, x0, x1, 30, 'rgba(232,180,95,0.7)', 1.3);
    for (let i = 0; i < 7; i++) diamond(g, x0 + 34 + i * ((x1 - x0 - 68) / 6), 30, i === 3 ? 5 : 3, i === 3 ? LM.goldL : LM.gold);
  }
  // main title
  text(g, '歌剧院 ·《鲸过塔尖》', 973, 44, { px: 44, weight: 700, fam: F_SERIF, color: 'rgba(3,6,24,0.92)', sp: 5, align: 'center' });
  const tg = g.createLinearGradient(0, 5, 0, 48);
  tg.addColorStop(0, '#fffbe9'); tg.addColorStop(0.45, '#ffe6ad'); tg.addColorStop(1, '#e9b055');
  text(g, '歌剧院 ·《鲸过塔尖》', 970, 43, { px: 44, weight: 700, fam: F_SERIF, color: tg, sp: 5, align: 'center' });
}

// ---- C4a · 售票厅壁画 · 发车时刻 DEPARTURES · 760×660 = 7.6 × 6.6 m @ 100 px/m
export function drawDepartures(g, W, H) {
  lmNavy(g, W, H, 0x4a11);
  const hg = g.createLinearGradient(0, 14, 0, 108);
  hg.addColorStop(0, 'rgba(40,64,170,0.55)'); hg.addColorStop(1, 'rgba(15,26,80,0.2)');
  g.fillStyle = hg; g.fillRect(18, 16, W - 36, 90);
  sunEmblem(g, 62, 60, 20, { rays: 12 });
  text(g, '发车时刻', 101, 72, { px: 54, weight: 700, fam: F_SERIF, color: 'rgba(4,8,28,0.9)', sp: 8 });
  const tg = g.createLinearGradient(0, 24, 0, 76);
  tg.addColorStop(0, '#fffbe9'); tg.addColorStop(0.5, '#ffedc4'); tg.addColorStop(1, '#f2c377');
  text(g, '发车时刻', 98, 70, { px: 54, weight: 700, fam: F_SERIF, color: tg, sp: 8 });
  text(g, 'DEPARTURES', 102, 96, { px: 16, weight: 600, fam: F_SANS, color: LM.gold, sp: 7 });
  text(g, '白城中央车站', 722, 56, { px: 25, weight: 600, fam: F_SERIF, color: '#ffe8b8', sp: 3, align: 'right' });
  text(g, 'CIELO CENTRAL · TICKET HALL', 720, 78, { px: 11, weight: 600, fam: F_SANS, color: LM.gold, sp: 2.6, align: 'right' });
  text(g, '环线 · THE RING LINE', 720, 97, { px: 12, weight: 600, fam: F_SANS, color: 'rgba(253,246,228,0.84)', sp: 2, align: 'right' });
  g.fillStyle = LM.gold; g.fillRect(30, 112, W - 60, 2.6); g.fillStyle = 'rgba(255,238,196,0.8)'; g.fillRect(30, 112, W - 60, 0.8);
  // column labels
  text(g, '时刻 · TIME', 54, 143, { px: 19, weight: 600, fam: F_SANS, color: '#ffd98a', sp: 2.4 });
  text(g, '目的地 · DESTINATION', 212, 143, { px: 19, weight: 600, fam: F_SANS, color: '#ffd98a', sp: 2.4 });
  text(g, '站台 · PLAT.', 708, 143, { px: 19, weight: 600, fam: F_SANS, color: '#ffd98a', sp: 2.4, align: 'right' });
  g.fillStyle = 'rgba(232,180,95,0.75)'; g.fillRect(40, 152, W - 80, 1.6);
  const ROWS = [
    ['06:40', '露台', 1], ['07:06', '中央广场', 2], ['07:32', '玻璃宫', 3], ['07:58', '大教堂', 4], ['08:24', '歌剧院', 5],
    ['08:50', '云上茶席', 6], ['09:16', '王宫', 1], ['09:42', '黄昏市集', 2], ['10:08', '云井塔', 3],
  ];
  for (let i = 0; i < ROWS.length; i++) {
    const y0 = 158 + i * 46, by = y0 + 39;
    if (i % 2 === 0) { g.fillStyle = 'rgba(120,150,255,0.07)'; g.fillRect(34, y0, W - 68, 46); }
    text(g, ROWS[i][0], 54, by, { px: 38, weight: 700, fam: F_LAT, color: '#ffe2a4', sp: 0.6 });
    text(g, ROWS[i][1], 212, by, { px: 40, weight: 600, fam: F_SERIF, color: '#fff8e8', sp: 2 });
    diamond(g, 596, y0 + 23, 3, 'rgba(255,217,138,0.7)');
    g.fillStyle = LM.gold; g.beginPath(); g.arc(676, y0 + 23, 17, 0, TAU); g.fill();
    g.strokeStyle = 'rgba(255,238,196,0.9)'; g.lineWidth = 1.4; g.beginPath(); g.arc(676, y0 + 23, 17, 0, TAU); g.stroke();
    text(g, String(ROWS[i][2]), 676, y0 + 31, { px: 23, weight: 700, fam: F_LAT, color: '#0c1748', align: 'center' });
    if (i < ROWS.length - 1) { g.strokeStyle = 'rgba(232,180,95,0.34)'; g.lineWidth = 1; g.beginPath(); g.moveTo(42, y0 + 45.5); g.lineTo(W - 42, y0 + 45.5); g.stroke(); }
  }
  g.fillStyle = LM.gold; g.fillRect(30, 580, W - 60, 2.4); g.fillStyle = 'rgba(255,238,196,0.75)'; g.fillRect(30, 580, W - 60, 0.8);
  text(g, '白城环线 · 每二十六分钟一班', 50, 606, { px: 21, weight: 600, fam: F_SERIF, color: '#fff4dc', sp: 2 });
  text(g, 'THE ALMANAC OF CIELO · VOL. I', 52, 628, { px: 11.5, weight: 600, fam: F_SANS, color: LM.gold, sp: 2.8 });
  text(g, '一圈 · 26′', 710, 620, { px: 30, weight: 700, fam: F_SERIF, color: '#ffe2a4', sp: 2, align: 'right' });
}

// ---- C4b · 环线全图 · 760×660 px → 6.0 × 5.21 m @ 126.7 px/m on the station-front left bay
// (R29 decision: the ticket-hall right frame is buried behind STAIRS[1], so the finished ring map
// moves to the plain wall bay between the west pilasters at the station entrance, view 45.)
export function drawRingMap(g, W, H) {
  lmNavy(g, W, H, 0x4b27);
  const hg = g.createLinearGradient(0, 14, 0, 108);
  hg.addColorStop(0, 'rgba(40,64,170,0.55)'); hg.addColorStop(1, 'rgba(15,26,80,0.2)');
  g.fillStyle = hg; g.fillRect(18, 16, W - 36, 90);
  lmRingMark(g, 62, 60, 22);
  text(g, '环线全图', 101, 72, { px: 54, weight: 700, fam: F_SERIF, color: 'rgba(4,8,28,0.9)', sp: 8 });
  const tg = g.createLinearGradient(0, 24, 0, 76);
  tg.addColorStop(0, '#fffbe9'); tg.addColorStop(0.5, '#ffedc4'); tg.addColorStop(1, '#f2c377');
  text(g, '环线全图', 98, 70, { px: 54, weight: 700, fam: F_SERIF, color: tg, sp: 8 });
  text(g, 'THE RING LINE', 102, 96, { px: 14, weight: 600, fam: F_SANS, color: LM.gold, sp: 4.5 });
  text(g, '一圈，二十六分钟', 722, 58, { px: 26, weight: 600, fam: F_SERIF, color: '#ffe8b8', sp: 3, align: 'right' });
  text(g, '白城抄本 · 卷一', 720, 82, { px: 17, weight: 600, fam: F_SERIF, color: 'rgba(253,246,228,0.86)', sp: 2, align: 'right' });
  g.fillStyle = LM.gold; g.fillRect(30, 112, W - 60, 2.6); g.fillStyle = 'rgba(255,238,196,0.8)'; g.fillRect(30, 112, W - 60, 0.8);
  // ---- the loop: 26 minute ticks, double gold track, eight station beads
  const cx = 258, cy = 362, R = 128;
  for (let i = 0; i < 26; i++) {
    const a = (i / 26) * TAU - Math.PI / 2, r0 = R + 9, r1 = R + (i % 2 ? 13 : 16);
    g.strokeStyle = i % 2 ? 'rgba(255,217,138,0.42)' : 'rgba(255,217,138,0.82)'; g.lineWidth = i % 2 ? 1.2 : 2;
    g.beginPath(); g.moveTo(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0); g.lineTo(cx + Math.cos(a) * r1, cy + Math.sin(a) * r1); g.stroke();
  }
  g.strokeStyle = 'rgba(6,10,34,0.9)'; g.lineWidth = 15; g.beginPath(); g.arc(cx, cy, R, 0, TAU); g.stroke();
  g.strokeStyle = '#d9a44e'; g.lineWidth = 9; g.beginPath(); g.arc(cx, cy, R, 0, TAU); g.stroke();
  g.strokeStyle = 'rgba(255,230,176,0.9)'; g.lineWidth = 2; g.beginPath(); g.arc(cx, cy, R + 3.2, 0, TAU); g.stroke();
  g.strokeStyle = 'rgba(60,22,20,0.45)'; g.lineWidth = 1.4; g.beginPath(); g.arc(cx, cy, R - 4, 0, TAU); g.stroke();
  g.save(); g.strokeStyle = 'rgba(95,194,184,0.85)'; g.lineWidth = 1.8; g.setLineDash([5, 5]); g.beginPath(); g.arc(cx, cy, R - 15, 0, TAU); g.stroke(); g.restore();
  const STN = [['露台', -90, 0], ['玻璃宫', -45, 0], ['歌剧院', 0, 0], ['黄昏市集', 45, 0], ['高架车站', 90, 1], ['云井塔', 135, 0], ['大教堂', 180, 0], ['王宫', 225, 0]];
  for (const [name, deg, here] of STN) {
    const a = (deg * Math.PI) / 180, px = cx + Math.cos(a) * R, py = cy + Math.sin(a) * R;
    if (here) { g.fillStyle = 'rgba(239,138,108,0.24)'; g.beginPath(); g.arc(px, py, 19, 0, TAU); g.fill(); }
    g.fillStyle = '#fdf6e4'; g.beginPath(); g.arc(px, py, here ? 10.5 : 8, 0, TAU); g.fill();
    g.fillStyle = here ? LM.coral : LM.gold; g.beginPath(); g.arc(px, py, here ? 7 : 5, 0, TAU); g.fill();
    g.fillStyle = '#fff6e0'; g.beginPath(); g.arc(px - 1.6, py - 1.8, here ? 2.4 : 1.6, 0, TAU); g.fill();
    let lx, ly, al = 'left';
    if (deg === -90) { lx = px; ly = py - 28; al = 'center'; }
    else if (deg === 90) { lx = px; ly = py + 40; al = 'center'; }
    else if (deg === 0) { lx = px + 18; ly = py + 7; }
    else if (deg === 180) { lx = px - 18; ly = py + 7; al = 'right'; }
    else if (deg === -45) { lx = px + 16; ly = py + 6; }
    else if (deg === 45) { lx = px + 16; ly = py + 15; }
    else if (deg === 135) { lx = px - 16; ly = py + 15; al = 'right'; }
    else { lx = px - 16; ly = py + 6; al = 'right'; }
    text(g, name, lx, ly, { px: 21, weight: 700, fam: F_SERIF, color: here ? '#ffd2b8' : '#fff4da', sp: 1.6, align: al });
  }
  // centre: the plaza fountain at the heart of the loop
  star4(g, 258, 322, 8.5, LM.goldL, 0.95);
  text(g, '中央广场', 258, 352, { px: 18, weight: 600, fam: F_SERIF, color: '#ffd98a', sp: 4, align: 'center' });
  text(g, '26′', 258, 396, { px: 50, weight: 700, fam: F_LAT, color: '#fff3d4', sp: 1, align: 'center' });
  text(g, '一圈 · 1,263 m', 258, 415, { px: 14, weight: 600, fam: F_SANS, color: 'rgba(253,246,228,0.86)', sp: 1.8, align: 'center' });
  // ---- right column: almanac notes + the 26-minute clock
  text(g, '环线小记', 506, 152, { px: 21, weight: 700, fam: F_SERIF, color: '#ffe2a4', sp: 3 });
  text(g, 'NOTES', 610, 152, { px: 11, weight: 600, fam: F_SANS, color: LM.gold, sp: 3 });
  g.fillStyle = 'rgba(232,180,95,0.65)'; g.fillRect(506, 160, 216, 1.4);
  const NOTES = [['一圈 1,263 米', 20, '#fff8e8'], ['环上八站 · 每 26 分钟', 15.5, '#f6ead2'], ['首班 06:40 · 末班 00:26', 14, '#f6ead2'], ['银桥把旧城抱在里面', 15.5, '#f6ead2']];
  let ny = 190;
  for (const [s, px, col] of NOTES) {
    diamond(g, 512, ny - 6, 4, LM.gold); text(g, s, 526, ny, { px, weight: 600, fam: F_SERIF, color: col, sp: 1.2 });
    ny += px >= 20 ? 34 : 27;
  }
  g.save(); g.translate(618, 470);
  g.fillStyle = 'rgba(6,10,34,0.6)'; g.beginPath(); g.arc(0, 2, 42, 0, TAU); g.fill();
  g.fillStyle = '#fdf6e4'; g.beginPath(); g.arc(0, 0, 38, 0, TAU); g.fill();
  g.strokeStyle = LM.gold; g.lineWidth = 4; g.beginPath(); g.arc(0, 0, 38, 0, TAU); g.stroke();
  g.strokeStyle = 'rgba(26,38,90,0.9)'; g.lineWidth = 1.6;
  for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU; g.beginPath(); g.moveTo(Math.cos(a) * 30, Math.sin(a) * 30); g.lineTo(Math.cos(a) * (i % 3 === 0 ? 23 : 26), Math.sin(a) * (i % 3 === 0 ? 23 : 26)); g.stroke(); }
  const hand = (deg, len, lw, col) => { const a = ((deg - 90) * Math.PI) / 180; g.strokeStyle = col; g.lineWidth = lw; g.lineCap = 'round'; g.beginPath(); g.moveTo(0, 0); g.lineTo(Math.cos(a) * len, Math.sin(a) * len); g.stroke(); };
  hand((26 / 60) * 360, 24, 4.6, '#1a2a78'); hand(0.7 * 30, 16, 3.2, LM.coralD);
  g.fillStyle = LM.gold; g.beginPath(); g.arc(0, 0, 3.4, 0, TAU); g.fill();
  g.restore();
  text(g, '一圈 · 二十六分钟', 618, 536, { px: 14, weight: 600, fam: F_SERIF, color: 'rgba(253,246,228,0.86)', sp: 2.4, align: 'center' });
  // footer
  g.fillStyle = LM.gold; g.fillRect(30, 566, W - 60, 2.4); g.fillStyle = 'rgba(255,238,196,0.75)'; g.fillRect(30, 566, W - 60, 0.8);
  text(g, '白城抄本 · 卷一 · 银轨', 50, 596, { px: 19, weight: 600, fam: F_SERIF, color: '#fff4dc', sp: 2 });
  text(g, 'THE RING LINE · CIELO', 52, 618, { px: 11, weight: 600, fam: F_SANS, color: LM.gold, sp: 2.8 });
  text(g, '白城中央车站 · 正门', 710, 596, { px: 15, weight: 600, fam: F_SERIF, color: 'rgba(253,246,228,0.86)', sp: 1.6, align: 'right' });
  text(g, 'CIELO CENTRAL', 710, 618, { px: 11, weight: 600, fam: F_SANS, color: LM.gold, sp: 2.8, align: 'right' });
}
