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
