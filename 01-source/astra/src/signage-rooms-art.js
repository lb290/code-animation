// signage-rooms-art.js — ASTRA · R27 B1 · the 8 walk-in ring-arcade shops (atlas C).
// Original fictional contents (menus, notices, certificates, tags, charts) for the eight
// rooms of ring-arcade.js. Pure Canvas 2D: no WebGL, no DOM beyond <canvas>; imports only
// fonts / glyph / shared helpers from signage-art.js. Layout of ROOM_SIGNS = atlas shelf rows.
import { F_SANS, F_SERIF, F_LATIN, F_KAI, rng, hexA, glyph,
  fillRR, strokeRR, fillCircle, strokeCircle, fillEllipse, poly, line, sparkle, tracked, txt, grain, softGlow } from './signage-art.js';

const INK = '#243246', INK2 = '#3d4d60', CREAM = '#f7edd6', PAPER = '#f6eedb';
const GOLD = '#c9913f', GOLD2 = '#e8b96a', GOLD3 = '#f6d48c';
const RED = '#bf4632', RED2 = '#9d3325';
const TEAL = '#1e7072', TEAL2 = '#14585c';
const NAVY = '#1b2d46', NAVY2 = '#16263c';
const CORAL = '#d85a3d', CORAL2 = '#b8432c';
const CYAN = '#8fe6df';
const LEAF = '#2f7a4f', LEAF2 = '#1f5c3a', PINK = '#e58a9a', ROSE = '#7a2f3a';

// ---------------------------------------------------------------- local helpers
function darkBg(c, w, h, seed, c1, c2) {
  const g = c.createLinearGradient(0, 0, w * 0.35, h);
  g.addColorStop(0, c1); g.addColorStop(0.55, c2); g.addColorStop(1, c1);
  c.fillStyle = g; c.fillRect(0, 0, w, h);
  c.save(); c.globalAlpha = 0.05; c.fillStyle = '#ffffff';
  c.beginPath(); c.moveTo(0, 0); c.lineTo(w * 0.45, 0); c.lineTo(w * 0.28, h); c.lineTo(0, h); c.closePath(); c.fill(); c.restore();
  grain(c, w, h, seed, Math.round(w * h / 600), 0.055);
}
function paperBg(c, w, h, seed) {
  const g = c.createLinearGradient(0, 0, w * 0.3, h);
  g.addColorStop(0, '#faf4e6'); g.addColorStop(0.55, '#f3e9d4'); g.addColorStop(1, '#eadfc5');
  c.fillStyle = g; c.fillRect(0, 0, w, h);
  const r = rng(seed);
  c.save(); c.globalAlpha = 0.07; c.strokeStyle = '#7a5a30'; c.lineWidth = 1;
  for (let i = 0; i < 22; i++) { const y = r() * h; c.beginPath(); c.moveTo(r() * w * 0.4, y); c.lineTo(w * (0.55 + r() * 0.45), y + (r() - 0.5) * 7); c.stroke(); }
  c.restore();
  grain(c, w, h, seed + 5, Math.round(w * h / 700), 0.045);
}
function borderPaper(c, w, h, accent) {
  c.strokeStyle = 'rgba(36,50,70,0.55)'; c.lineWidth = 3; c.strokeRect(9, 9, w - 18, h - 18);
  c.strokeStyle = hexA(accent, 0.8); c.lineWidth = 2; c.strokeRect(15, 15, w - 30, h - 30);
  for (const [x, y] of [[15, 15], [w - 15, 15], [15, h - 15], [w - 15, h - 15]]) fillRR(c, x - 5, y - 5, 10, 10, 2, accent);
}
function borderDark(c, w, h, accent) {
  c.strokeStyle = hexA(accent, 0.92); c.lineWidth = 3; c.strokeRect(10, 10, w - 20, h - 20);
  c.strokeStyle = hexA(accent, 0.32); c.lineWidth = 1.5; c.strokeRect(17, 17, w - 34, h - 34);
  for (const [x, y] of [[10, 10], [w - 10, 10], [10, h - 10], [w - 10, h - 10]]) fillCircle(c, x, y, 4, accent);
}
function ttxt(c, text, x, y, sp, font, color, align) { c.font = font; c.fillStyle = color; return tracked(c, text, x, y, sp, align); }
function seal(c, x, y, r, text, bg, fg, rot, size) {
  c.save(); c.translate(x, y); c.rotate(rot == null ? -0.16 : rot);
  fillCircle(c, 0, 0, r, bg); strokeCircle(c, 0, 0, r - Math.max(3, r * 0.1), hexA(fg, 0.55), 2);
  const fs = size || Math.round(r * 0.52);
  txt(c, text, 0, fs * 0.36, '900 ' + fs + 'px ' + F_SANS, fg, 'center');
  c.restore();
}
function pill(c, x, y, w, h, text, bg, fg, size) {
  fillRR(c, x, y, w, h, h / 2, bg); txt(c, text, x + w / 2, y + h / 2 + size * 0.36, '700 ' + size + 'px ' + F_SANS, fg, 'center');
}
function leaderRow(c, x0, x1, y, name, price, o) {
  const fs = o.size || 28, pfs = o.psize || fs;
  txt(c, name, x0, y, '700 ' + fs + 'px ' + F_SANS, o.fg, 'left');
  c.font = '700 ' + fs + 'px ' + F_SANS; const nw = c.measureText(name).width;
  c.font = '700 ' + pfs + 'px ' + F_SERIF; const pw = c.measureText(price).width;
  txt(c, price, x1, y, '700 ' + pfs + 'px ' + F_SERIF, o.pfg || o.fg, 'right');
  for (let x = x0 + nw + 9; x < x1 - pw - 11; x += 8) fillCircle(c, x, y - fs * 0.12, 1.4, o.dot || hexA(o.fg, 0.28));
}
function flower(c, x, y, r, petal, centre) {
  for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2 - Math.PI / 2; fillCircle(c, x + Math.cos(a) * r * 0.6, y + Math.sin(a) * r * 0.6, r * 0.42, petal); }
  fillCircle(c, x, y, r * 0.36, centre);
}
function leafSprig(c, x, y, s, col, flip) {
  c.save(); c.translate(x, y); c.scale(flip ? -1 : 1, 1); c.rotate(-0.35);
  line(c, 0, 0, 0, -s, col, 3);
  for (let i = 0; i < 4; i++) { const yy = -s * (0.25 + i * 0.2);
    fillEllipse(c, -s * 0.16, yy, s * 0.19, s * 0.075, col); fillEllipse(c, s * 0.16, yy - s * 0.06, s * 0.19, s * 0.075, col); }
  c.restore();
}

// ================================================================ BOOKSHOP · 星图书店
function drawBookNew(c, w, h) {
  paperBg(c, w, h, 5101); borderPaper(c, w, h, RED);
  ttxt(c, '星图书店 · 新书速递', 34, 42, 2.6, '700 17px ' + F_SANS, '#8a5a32', 'left');
  txt(c, '本月新书榜', 30, 94, '900 58px ' + F_SANS, INK, 'left');
  ttxt(c, 'NEW ARRIVALS', w - 34, 44, 2.6, '700 13px ' + F_LATIN, '#8a5a32', 'right');
  ttxt(c, 'SIGNED · LIMITED', w - 34, 64, 2.2, '600 12px ' + F_LATIN, GOLD, 'right');
  sparkle(c, w - 50, 90, 11, RED); sparkle(c, w - 72, 78, 5, GOLD);
  line(c, 30, 106, w - 30, 106, 'rgba(36,50,70,0.5)', 2);
  const covers = [
    { x: 44, col: NAVY, accent: GOLD2, title: ['星图', '年鉴'], price: '¥28', rot: -0.045 },
    { x: 232, col: CORAL, accent: CREAM, title: ['鲸歌', '与潮汐'], price: '¥32', rot: 0.03 },
    { x: 420, col: TEAL, accent: GOLD2, title: ['环心站', '手记'], price: '¥26', rot: 0.055 },
  ];
  for (const b of covers) {
    c.save(); c.translate(b.x + 56, 174); c.rotate(b.rot);
    fillRR(c, -52, -64, 108, 132, 7, 'rgba(36,50,70,0.16)');
    fillRR(c, -56, -70, 106, 132, 6, b.col);
    strokeRR(c, -49, -63, 92, 118, 4, hexA(b.accent, 0.82), 2);
    fillRR(c, -56, -70, 9, 132, 5, 'rgba(0,0,0,0.22)');
    sparkle(c, 0, -42, 11, b.accent); sparkle(c, 20, -56, 4.5, hexA(b.accent, 0.8));
    txt(c, b.title[0], 0, -2, '900 29px ' + F_SANS, CREAM, 'center');
    txt(c, b.title[1], 0, 32, '900 29px ' + F_SANS, CREAM, 'center');
    txt(c, b.price, 0, 56, '900 22px ' + F_SERIF, b.accent, 'center');
    c.restore();
  }
  line(c, 30, 250, w - 30, 250, 'rgba(36,50,70,0.4)', 1.5);
  txt(c, '签名本 · 星图卡 · 每周三上新', 32, 267, '700 16px ' + F_SANS, '#6b4a2c', 'left');
  ttxt(c, 'STARBOOK SHOP · B-01', w - 32, 267, 1.8, '700 12px ' + F_LATIN, '#8a5a32', 'right');
}

function drawBookRecycle(c, w, h) {
  darkBg(c, w, h, 5102, TEAL, TEAL2); borderDark(c, w, h, GOLD2);
  c.save(); c.globalAlpha = 0.12; leafSprig(c, w - 54, 88, 64, CREAM, false); c.restore();
  fillCircle(c, 76, 128, 46, hexA(CREAM, 0.96)); strokeCircle(c, 76, 128, 41, GOLD2, 2.5);
  glyph(c, 'book', 76, 130, 27, [INK, GOLD, RED]);
  txt(c, '旧书回收', 138, 108, '900 58px ' + F_SANS, CREAM, 'left');
  txt(c, '以书换书 · 让故事继续', 140, 146, '700 24px ' + F_SANS, GOLD3, 'left');
  pill(c, 140, 164, 126, 38, '三本换一册', CREAM, INK, 19);
  pill(c, 276, 164, 112, 38, '免费估价', hexA(CREAM, 0.16), CREAM, 19);
  line(c, 30, 232, w - 30, 232, hexA(GOLD2, 0.4), 1.5);
  sparkle(c, 36, 258, 8, GOLD2);
  txt(c, '星图书店 · 环带后街 B-01', 52, 264, '700 17px ' + F_SANS, CREAM, 'left');
  ttxt(c, 'SECOND READER', w - 32, 264, 1.4, '700 11px ' + F_LATIN, hexA(GOLD2, 0.9), 'right');
}

function drawBookNotice(c, w, h) {
  paperBg(c, w, h, 5103); borderPaper(c, w, h, RED);
  txt(c, '读者公约', w / 2, 78, '900 60px ' + F_SANS, INK, 'center');
  ttxt(c, 'READER’S CHARTER', w / 2, 102, 3.2, '700 12px ' + F_LATIN, '#8a5a32', 'center');
  line(c, 44, 114, w - 44, 114, 'rgba(36,50,70,0.45)', 2);
  const rules = ['保持安静，轻拿轻放', '一次取阅一册，读毕归架', '请勿折页、涂写或饮食', '旧书可换，好书共享'];
  for (let i = 0; i < rules.length; i++) {
    const y = 146 + i * 32;
    sparkle(c, 50, y - 9, 6.5, RED);
    txt(c, rules[i], 66, y, '700 27px ' + F_SANS, INK, 'left');
  }
  seal(c, w - 62, 214, 34, '星图', RED, CREAM, -0.18, 22);
  txt(c, '星图书店', w - 62, 266, '700 16px ' + F_SANS, '#8a5a32', 'center');
}

// ================================================================ CAFÉ · 环心咖啡
function drawCafeMenu(c, w, h) {
  darkBg(c, w, h, 5201, NAVY, NAVY2); borderDark(c, w, h, GOLD2);
  softGlow(c, w - 80, 20, 170, GOLD2, 0.16);
  fillCircle(c, 58, 62, 31, CREAM); strokeCircle(c, 58, 62, 27, GOLD2, 2.5);
  glyph(c, 'coffee', 58, 63, 19, [NAVY, GOLD, CORAL]);
  txt(c, '环心咖啡', 104, 64, '900 50px ' + F_SANS, CREAM, 'left');
  ttxt(c, 'THE RING CAFÉ · DRINK MENU', 106, 88, 2.8, '700 13px ' + F_LATIN, GOLD2, 'left');
  seal(c, w - 54, 56, 27, '自烘', RED, CREAM, -0.14, 16);
  line(c, 34, 100, w - 34, 100, hexA(GOLD2, 0.5), 2);
  const O = { size: 28, psize: 30, fg: CREAM, pfg: GOLD3 };
  const L = ['环心拿铁', '¥18', '星屑冷萃', '¥20', '月桂澳白', '¥22', '黑潮美式', '¥15'];
  const R = ['焦糖星云', '¥19', '海盐奶盖', '¥21', '琥珀肉桂', '¥18', '今日手冲', '¥24'];
  for (let i = 0; i < 4; i++) {
    const y = 132 + i * 33;
    leaderRow(c, 36, 288, y, L[i * 2], L[i * 2 + 1], O);
    leaderRow(c, 316, 566, y, R[i * 2], R[i * 2 + 1], O);
  }
  line(c, 34, 246, w - 34, 246, hexA(GOLD2, 0.35), 1.5);
  sparkle(c, 38, 264, 6, GOLD2);
  txt(c, '自烘豆 · 每日鲜萃 · 环带后街 B-02', 52, 267, '600 16px ' + F_SANS, hexA(CREAM, 0.86), 'left');
  ttxt(c, 'ROASTED IN-HOUSE', w - 34, 267, 1.6, '700 12px ' + F_LATIN, GOLD2, 'right');
}

function drawCafeToday(c, w, h) {
  paperBg(c, w, h, 5202); borderPaper(c, w, h, GOLD);
  txt(c, '今日单品', 32, 70, '900 50px ' + F_SANS, INK, 'left');
  ttxt(c, 'TODAY’S SINGLE ORIGIN', 34, 94, 2.2, '700 12px ' + F_LATIN, '#8a5a32', 'left');
  seal(c, w - 48, 56, 27, '手冲', GOLD, INK, 0.12, 16);
  line(c, 34, 106, w - 34, 106, 'rgba(36,50,70,0.45)', 2);
  const rows = [['埃塞俄比亚 · 星愿', '¥26'], ['哥伦比亚 · 白夜', '¥24'], ['今日冷萃 · 琥珀', '¥22']];
  for (let i = 0; i < rows.length; i++) leaderRow(c, 36, w - 36, 150 + i * 40, rows[i][0], rows[i][1], { size: 29, psize: 30, fg: INK, pfg: RED2 });
  line(c, 34, 248, w - 34, 248, 'rgba(36,50,70,0.35)', 1.5);
  txt(c, '柑橘 · 茉莉 · 可可 · 烤坚果', 36, 267, '700 16px ' + F_SANS, '#6b4a2c', 'left');
}

function drawCafeRoast(c, w, h) {
  paperBg(c, w, h, 5203); borderPaper(c, w, h, GOLD);
  fillCircle(c, w - 60, 60, 30, GOLD3); strokeCircle(c, w - 60, 60, 26, hexA(INK, 0.4), 2);
  txt(c, '烘', w - 60, 70, '900 30px ' + F_SERIF, INK, 'center');
  txt(c, '今日烘焙', 32, 64, '900 46px ' + F_SANS, INK, 'left');
  ttxt(c, 'ROASTED TODAY', 34, 88, 2.4, '700 11px ' + F_LATIN, '#8a5a32', 'left');
  line(c, 34, 100, w - 34, 100, 'rgba(36,50,70,0.45)', 2);
  txt(c, '晨星拼配', 36, 140, '900 38px ' + F_SANS, INK, 'left');
  txt(c, '中浅烘 · 花果香', 36, 174, '700 23px ' + F_SANS, '#8a5a32', 'left');
  txt(c, '出炉 08:00 / 14:00', 36, 212, '900 27px ' + F_SERIF, RED2, 'left');
  line(c, 34, 240, w - 34, 240, 'rgba(36,50,70,0.35)', 1.5);
  txt(c, '环心咖啡 · 每杯现磨', 36, 265, '700 17px ' + F_SANS, '#6b4a2c', 'left');
}

// ================================================================ CLOCKWRIGHT · 钟表铺
function drawClockCert(c, w, h) {
  paperBg(c, w, h, 5301);
  c.strokeStyle = 'rgba(36,50,70,0.55)'; c.lineWidth = 4; c.strokeRect(20, 20, w - 40, h - 40);
  c.strokeStyle = hexA(GOLD, 0.85); c.lineWidth = 2; c.strokeRect(29, 29, w - 58, h - 58);
  c.strokeStyle = hexA(GOLD, 0.4); c.lineWidth = 1.5; c.strokeRect(35, 35, w - 70, h - 70);
  for (const [x, y] of [[29, 29], [w - 29, 29], [29, h - 29], [w - 29, h - 29]]) { fillCircle(c, x, y, 6, GOLD); fillCircle(c, x, y, 2.4, PAPER); }
  ttxt(c, '环心钟表行 · CHRONOMETRY', w / 2, 62, 2.2, '700 14px ' + F_SANS, '#8a5a32', 'center');
  fillCircle(c, w / 2, 98, 34, NAVY); strokeCircle(c, w / 2, 98, 34, GOLD2, 4); strokeCircle(c, w / 2, 98, 27, hexA(GOLD2, 0.4), 1.5);
  glyph(c, 'clock', w / 2, 99, 22, [CREAM, GOLD2, CREAM]);
  txt(c, '检定证书', w / 2, 206, '900 68px ' + F_SANS, INK, 'center');
  ttxt(c, 'CERTIFICATE OF CHRONOMETRY', w / 2, 228, 3, '700 11px ' + F_LATIN, '#8a5a32', 'center');
  line(c, 56, 242, w - 56, 242, hexA(GOLD, 0.7), 2); sparkle(c, w / 2, 242, 8, GOLD);
  txt(c, '编号 RA-0416', w / 2 - 24, 304, '700 38px ' + F_SERIF, INK, 'center');
  txt(c, '日差 ±2 秒', w / 2 - 24, 352, '700 38px ' + F_SERIF, INK, 'center');
  txt(c, '结论：合格', w / 2 - 24, 400, '900 40px ' + F_SANS, RED2, 'center');
  seal(c, w - 92, 364, 38, '钟表铺', RED, CREAM, -0.2, 21);
  line(c, 58, 416, 196, 416, hexA(INK, 0.5), 1.5);
  txt(c, '检定师 沈星回', 60, 436, '700 18px ' + F_SANS, INK, 'left');
  ttxt(c, 'CLOCKWRIGHT', w - 52, 438, 1.4, '700 10px ' + F_LATIN, '#8a5a32', 'right');
}

function drawClockPoster(c, w, h) {
  darkBg(c, w, h, 5302, NAVY, '#122238'); borderDark(c, w, h, GOLD2);
  // sunburst behind the clock
  const cx = 374, cy = 160;
  for (let i = 0; i < 24; i++) { const a = (i / 24) * Math.PI * 2; line(c, cx + Math.cos(a) * 82, cy + Math.sin(a) * 82, cx + Math.cos(a) * (i % 2 ? 108 : 122), cy + Math.sin(a) * (i % 2 ? 108 : 122), hexA(GOLD2, 0.32), 2); }
  fillCircle(c, cx, cy, 76, CREAM); strokeCircle(c, cx, cy, 76, GOLD2, 6); strokeCircle(c, cx, cy, 66, hexA(INK, 0.35), 1.5);
  glyph(c, 'clock', cx, cy + 2, 46, [CREAM, GOLD, INK]);
  ttxt(c, 'EST. 2148 · 环心站', 32, 44, 2.4, '700 13px ' + F_LATIN, GOLD2, 'left');
  txt(c, '环心钟表行', 28, 102, '900 50px ' + F_SANS, CREAM, 'left');
  txt(c, '修表 · 校时 · 定做', 32, 140, '700 27px ' + F_SANS, CREAM, 'left');
  txt(c, '差一秒，也不算准。', 32, 184, '700 27px ' + F_KAI, GOLD3, 'left');
  line(c, 32, 202, 290, 202, hexA(GOLD2, 0.45), 1.5);
  pill(c, 32, 214, 240, 34, '星图钟表协会 · 认证老店', hexA(CREAM, 0.12), CREAM, 17);
  sparkle(c, 290, 60, 9, GOLD2); sparkle(c, 40, 244, 7, GOLD2);
  ttxt(c, 'THE CLOCKWRIGHT · BACK STREET B-03', 32, 266, 1.5, '700 11px ' + F_LATIN, hexA(CREAM, 0.8), 'left');
}

function drawClockHours(c, w, h) {
  paperBg(c, w, h, 5303); borderPaper(c, w, h, GOLD);
  txt(c, '营业时间', 32, 70, '900 52px ' + F_SANS, INK, 'left');
  ttxt(c, 'OPENING HOURS', 34, 94, 2.8, '700 12px ' + F_LATIN, '#8a5a32', 'left');
  fillCircle(c, w - 62, 60, 32, NAVY); strokeCircle(c, w - 62, 60, 32, GOLD, 3);
  glyph(c, 'clock', w - 62, 61, 20, [CREAM, GOLD2, CREAM]);
  line(c, 34, 106, w - 34, 106, 'rgba(36,50,70,0.45)', 2);
  const rows = [['周一 — 周五', '09:00 – 19:00'], ['周六 · 星日', '10:00 – 17:00'], ['检修日 · 初一', '闭店']];
  for (let i = 0; i < rows.length; i++) leaderRow(c, 36, w - 36, 142 + i * 36, rows[i][0], rows[i][1], { size: 27, psize: 27, fg: INK, pfg: RED2 });
  line(c, 34, 248, w - 34, 248, 'rgba(36,50,70,0.35)', 1.5);
  txt(c, '整点鸣钟 · 免费校时', 36, 267, '700 17px ' + F_SANS, '#6b4a2c', 'left');
}

// ================================================================ FLORIST · 花房
function drawBloomLang(c, w, h) {
  paperBg(c, w, h, 5401);
  c.save(); c.globalAlpha = 0.16; leafSprig(c, 30, 112, 86, LEAF, false); leafSprig(c, w - 26, 112, 86, LEAF, true); c.restore();
  borderPaper(c, w, h, LEAF);
  txt(c, '花语牌', 36, 72, '900 56px ' + F_SANS, LEAF2, 'left');
  ttxt(c, 'THE LANGUAGE OF FLOWERS', 38, 96, 2.4, '700 12px ' + F_LATIN, '#8a5a32', 'left');
  flower(c, w - 56, 52, 24, PINK, GOLD3); sparkle(c, w - 88, 34, 6, LEAF);
  line(c, 34, 108, w - 34, 108, 'rgba(36,50,70,0.42)', 2);
  const cols = [
    { x: 86, petal: PINK, centre: GOLD3, name: '星海棠', mean: '等待回信' },
    { x: 240, petal: GOLD3, centre: RED, name: '月见草', mean: '静默的勇气' },
    { x: 394, petal: CYAN, centre: CREAM, name: '鲸尾鸢尾', mean: '远行平安' },
  ];
  for (const f of cols) {
    line(c, f.x, 170, f.x, 152, LEAF2, 4); fillEllipse(c, f.x - 12, 160, 14, 6, LEAF); fillEllipse(c, f.x + 12, 162, 14, 6, LEAF);
    flower(c, f.x, 146, 24, f.petal, f.centre);
    txt(c, f.name, f.x, 204, '900 34px ' + F_SANS, INK, 'center');
    txt(c, f.mean, f.x, 238, '700 25px ' + F_KAI, '#8a5a32', 'center');
  }
  line(c, 34, 248, w - 34, 248, 'rgba(36,50,70,0.35)', 1.5);
  txt(c, '星图花房 · 每束花都有想说的话', 36, 267, '700 17px ' + F_SANS, '#6b4a2c', 'left');
}

function drawBloomTags(c, w, h) {
  paperBg(c, w, h, 5402); borderPaper(c, w, h, LEAF);
  txt(c, '品种价签', 40, 84, '900 62px ' + F_SANS, LEAF2, 'left');
  ttxt(c, 'TODAY’S CUTS & PRICES', 44, 110, 2.8, '700 13px ' + F_LATIN, '#8a5a32', 'left');
  flower(c, w - 58, 64, 25, PINK, GOLD3);
  line(c, 40, 128, w - 38, 128, 'rgba(36,50,70,0.45)', 2);
  const tags = [['星海棠', '¥15', LEAF], ['月见草', '¥12', PINK], ['鲸尾鸢尾', '¥18', GOLD], ['浮光铃兰', '¥20', TEAL]];
  for (let i = 0; i < tags.length; i++) {
    const y = 150 + i * 66, t = tags[i];
    fillRR(c, 46, y + 3, 390, 58, 29, 'rgba(36,50,70,0.13)');
    fillRR(c, 44, y, 390, 58, 29, '#fffaf0');
    c.save(); c.beginPath(); c.rect(44, y, 60, 58); c.clip(); fillRR(c, 44, y, 60, 58, 29, t[2]); c.restore();
    strokeRR(c, 44, y, 390, 58, 29, hexA(t[2], 0.9), 2.5);
    fillCircle(c, 74, y + 29, 8, '#fffaf0'); strokeCircle(c, 74, y + 29, 8, hexA(INK, 0.4), 2);
    txt(c, t[0], 112, y + 42, '900 40px ' + F_SANS, INK, 'left');
    txt(c, t[1], 410, y + 43, '900 42px ' + F_SERIF, RED2, 'right');
  }
  line(c, 40, 428, w - 38, 428, 'rgba(36,50,70,0.35)', 1.5);
  txt(c, '今日鲜切 · 售完即止', 44, 456, '700 20px ' + F_SANS, '#6b4a2c', 'left');
  ttxt(c, 'FLORIST · B-04', w - 42, 456, 1.8, '700 13px ' + F_LATIN, '#8a5a32', 'right');
}

function drawBloomCare(c, w, h) {
  darkBg(c, w, h, 5403, TEAL, TEAL2); borderDark(c, w, h, GOLD2);
  txt(c, '养护须知', 32, 68, '900 52px ' + F_SANS, CREAM, 'left');
  ttxt(c, 'CARE NOTES', 34, 92, 2.8, '700 12px ' + F_LATIN, GOLD2, 'left');
  flower(c, w - 56, 52, 22, PINK, GOLD3);
  line(c, 34, 104, w - 34, 104, hexA(GOLD2, 0.5), 2);
  const rows = [['散射光，避免直晒', 'drop'], ['见干见湿，勿让盆积水', 'wave'], ['花谢后，轻剪残花', 'cut']];
  for (let i = 0; i < rows.length; i++) {
    const y = 140 + i * 39, cx = 52;
    fillCircle(c, cx, y - 9, 17, hexA(CREAM, 0.14)); strokeCircle(c, cx, y - 9, 17, hexA(GOLD2, 0.85), 2);
    if (i === 0) { fillCircle(c, cx, y - 5, 5.5, GOLD3); poly(c, [[cx - 5, y - 8], [cx, y - 18], [cx + 5, y - 8]], GOLD3); }
    else if (i === 1) { for (let k = 0; k < 2; k++) { c.beginPath(); c.moveTo(cx - 9, y - 11 + k * 6); c.quadraticCurveTo(cx - 4, y - 15 + k * 6, cx, y - 11 + k * 6); c.quadraticCurveTo(cx + 4, y - 7 + k * 6, cx + 9, y - 11 + k * 6); c.strokeStyle = GOLD3; c.lineWidth = 2.4; c.lineCap = 'round'; c.stroke(); } }
    else { strokeCircle(c, cx - 5, y - 4, 4.5, GOLD3, 2.2); strokeCircle(c, cx + 5, y - 4, 4.5, GOLD3, 2.2); line(c, cx - 2, y - 7, cx + 8, y - 16, GOLD3, 2.2); line(c, cx + 2, y - 7, cx - 8, y - 16, GOLD3, 2.2); }
    txt(c, rows[i][0], 84, y, '700 31px ' + F_SANS, CREAM, 'left');
  }
  line(c, 34, 247, w - 34, 247, hexA(GOLD2, 0.35), 1.5);
  txt(c, '花房 · 环带后街 B-04', 36, 267, '700 17px ' + F_SANS, hexA(CREAM, 0.88), 'left');
}

// ================================================================ DISPATCH · 调度室
function drawOfficeShift(c, w, h) {
  darkBg(c, w, h, 5501, NAVY, '#0e1a2a');
  c.save(); c.strokeStyle = hexA(CYAN, 0.07); c.lineWidth = 1; for (let x = 30; x < w; x += 30) { c.beginPath(); c.moveTo(x, 18); c.lineTo(x, h - 18); c.stroke(); } for (let y = 30; y < h; y += 30) { c.beginPath(); c.moveTo(18, y); c.lineTo(w - 18, y); c.stroke(); } c.restore();
  borderDark(c, w, h, CYAN);
  fillCircle(c, 44, 46, 7, CYAN); fillCircle(c, 44, 46, 12, hexA(CYAN, 0.25));
  ttxt(c, '星图调度 · DISPATCH', 66, 52, 2.2, '700 14px ' + F_SANS, CYAN, 'left');
  txt(c, '班次表', 32, 94, '900 56px ' + F_SANS, CREAM, 'left');
  ttxt(c, 'DAY 2187 · 041', w - 32, 52, 2, '700 13px ' + F_LATIN, CYAN, 'right');
  pill(c, w - 32 - 92, 62, 92, 28, '三班轮值', hexA(CYAN, 0.16), CYAN, 15);
  line(c, 34, 106, w - 34, 106, hexA(CYAN, 0.5), 2);
  const cols = [44, 116, 250, 372];
  const heads = ['班次', '时段', '岗位', '区域'];
  for (let i = 0; i < 4; i++) ttxt(c, heads[i], cols[i], 130, 1.4, '700 14px ' + F_SANS, hexA(CYAN, 0.85), 'left');
  const rows = [
    ['甲班', '06:00–12:00', '站台调度', 'A-1 环心', CYAN],
    ['乙班', '12:00–18:00', '后街巡检', 'B-2 后街', GOLD3],
    ['丙班', '18:00–24:00', '港口对接', 'C-3 港区', CYAN],
    ['丁班', '24:00–06:00', '星图值守', 'D-4 观星', GOLD3],
  ];
  for (let i = 0; i < rows.length; i++) {
    const y = 160 + i * 26, r = rows[i];
    if (i % 2 === 0) fillRR(c, 34, y - 20, w - 68, 25, 5, hexA(CYAN, 0.06));
    fillCircle(c, 38, y - 7, 3.5, r[4]);
    txt(c, r[0], cols[0], y, '900 22px ' + F_SANS, r[4], 'left');
    txt(c, r[1], cols[1], y, '600 20px ' + F_LATIN, CREAM, 'left');
    txt(c, r[2], cols[2], y, '700 21px ' + F_SANS, CREAM, 'left');
    txt(c, r[3], cols[3], y, '600 20px ' + F_SANS, CREAM, 'left');
  }
  line(c, 34, 250, w - 34, 250, hexA(CYAN, 0.35), 1.5);
  txt(c, '调度室 · 环带后街 C-01 · 交接请签字', 36, 267, '600 15px ' + F_SANS, hexA(CREAM, 0.86), 'left');
}

function drawOfficeNotice(c, w, h) {
  paperBg(c, w, h, 5502); borderPaper(c, w, h, RED);
  ttxt(c, '星图调度室 · NOTICE', 44, 54, 2.2, '700 17px ' + F_SANS, '#8a5a32', 'left');
  txt(c, '调度告示', 40, 128, '900 78px ' + F_SANS, INK, 'left');
  ttxt(c, 'DISPATCH NOTICE · 2187', 44, 156, 2.6, '700 13px ' + F_LATIN, '#8a5a32', 'left');
  line(c, 44, 170, w - 44, 170, 'rgba(36,50,70,0.5)', 2);
  const lines = ['星门 18:00 停止检票', '后街 3 号口 临时封闭', '遇红灯 请至调度台', '巡夜请双人同行'];
  for (let i = 0; i < lines.length; i++) {
    const y = 212 + i * 38;
    fillRR(c, 46, y - 22, 8, 26, 3, RED);
    txt(c, lines[i], 66, y, '700 32px ' + F_SANS, INK, 'left');
  }
  seal(c, w - 86, 340, 42, '调度室', RED, CREAM, -0.18, 23);
  txt(c, '2187 · 04 · 16', 66, 378, '700 25px ' + F_SERIF, INK2, 'left');
  line(c, 66, 398, 236, 398, hexA(INK, 0.5), 1.5);
  txt(c, '值班调度 陆', 66, 422, '700 21px ' + F_SANS, INK, 'left');
  line(c, 44, 436, w - 44, 436, 'rgba(36,50,70,0.3)', 1.5);
  txt(c, '星图调度室 · 环带后街 C-01', 46, 454, '700 15px ' + F_SANS, '#6b4a2c', 'left');
}

function drawOfficeSafety(c, w, h) {
  const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#f3cc72'); g.addColorStop(0.6, '#eec05f'); g.addColorStop(1, '#e2ad48');
  c.fillStyle = g; c.fillRect(0, 0, w, h);
  // hazard stripes top & bottom
  for (const [y0, y1] of [[0, 15], [h - 15, h]]) {
    c.save(); c.beginPath(); c.rect(0, y0, w, y1 - y0); c.clip();
    c.fillStyle = '#22344a'; c.fillRect(0, y0, w, y1 - y0);
    c.fillStyle = '#f0c65a'; for (let x = -30; x < w + 30; x += 34) { c.beginPath(); c.moveTo(x, y1); c.lineTo(x + 15, y0); c.lineTo(x + 31, y0); c.lineTo(x + 16, y1); c.closePath(); c.fill(); }
    c.restore();
  }
  borderDark(c, w, h, '#22344a');
  txt(c, '安全须知', 32, 80, '900 54px ' + F_SANS, '#1c2c40', 'left');
  ttxt(c, 'SAFETY FIRST', 34, 102, 3, '700 13px ' + F_LATIN, '#5a3a16', 'left');
  // warning triangle
  c.save(); c.translate(w - 60, 62); poly(c, [[0, -26], [26, 18], [-26, 18]], '#1c2c40'); txt(c, '!', 0, 12, '900 34px ' + F_LATIN, '#f0c65a', 'center'); c.restore();
  line(c, 34, 114, w - 34, 114, 'rgba(28,44,64,0.55)', 2);
  const rows = ['作业区请佩戴胸牌', '星图大屏请勿触碰', '异常情况立即报调度'];
  for (let i = 0; i < rows.length; i++) {
    const y = 150 + i * 37;
    fillCircle(c, 50, y - 10, 15, '#22344a'); txt(c, String(i + 1), 50, y - 2, '900 20px ' + F_LATIN, '#f6d48c', 'center');
    txt(c, rows[i], 78, y, '700 29px ' + F_SANS, '#1c2c40', 'left');
  }
  line(c, 34, 242, w - 34, 242, 'rgba(28,44,64,0.45)', 1.5);
  txt(c, '调度室 · 安全第一 · 预防为主', 36, 264, '700 17px ' + F_SANS, '#3a2a12', 'left');
}

// ================================================================ NOODLE COUNTER · 热食摊
function drawNoodleMenu(c, w, h) {
  paperBg(c, w, h, 5601); borderPaper(c, w, h, RED);
  fillCircle(c, 60, 58, 31, RED); strokeCircle(c, 60, 58, 27, hexA(CREAM, 0.7), 2.5);
  glyph(c, 'bowl', 60, 59, 20, [CREAM, GOLD3, RED2]);
  txt(c, '热食摊', 106, 68, '900 54px ' + F_SANS, RED2, 'left');
  ttxt(c, 'THE NOODLE COUNTER · HAND-PULLED', 108, 92, 2.4, '700 12px ' + F_LATIN, '#8a5a32', 'left');
  seal(c, w - 54, 56, 28, '现煮', RED, CREAM, -0.12, 17);
  line(c, 34, 106, w - 34, 106, hexA(RED, 0.55), 2);
  const L = ['红烧星骨面', '¥22', '清汤云吞面', '¥18', '麻酱拌面', '¥16', '葱油阳春面', '¥12'];
  const R = ['酸汤肥牛面', '¥26', '番茄牛腩面', '¥24', '星椒燃面', '¥20', '今日例汤面', '¥15'];
  for (let i = 0; i < 4; i++) {
    const y = 138 + i * 32;
    leaderRow(c, 36, 288, y, L[i * 2], L[i * 2 + 1], { size: 28, psize: 30, fg: INK, pfg: RED2 });
    leaderRow(c, 316, 566, y, R[i * 2], R[i * 2 + 1], { size: 28, psize: 30, fg: INK, pfg: RED2 });
  }
  line(c, 34, 248, w - 34, 248, 'rgba(36,50,70,0.35)', 1.5);
  sparkle(c, 38, 264, 6, RED);
  txt(c, '环带后街 C-02 · 加料见旁牌 · 热汤免费续', 52, 267, '700 16px ' + F_SANS, '#6b4a2c', 'left');
}

function drawNoodleExtra(c, w, h) {
  darkBg(c, w, h, 5602, '#a83a28', '#7e2a1d'); borderDark(c, w, h, GOLD2);
  txt(c, '加料 · 自选', 32, 70, '900 52px ' + F_SANS, CREAM, 'left');
  ttxt(c, 'EXTRA TOPPINGS', 34, 94, 2.8, '700 12px ' + F_LATIN, GOLD3, 'left');
  fillCircle(c, w - 58, 54, 26, hexA(CREAM, 0.95)); glyph(c, 'bowl', w - 58, 55, 17, [RED2, GOLD, '#f0c65a']);
  line(c, 34, 106, w - 34, 106, hexA(GOLD3, 0.5), 2);
  const L = ['卤蛋', '¥2', '云吞', '¥6', '青菜', '¥3'];
  const R = ['星骨丸', '¥5', '加面', '¥2', '辣油', '¥1'];
  for (let i = 0; i < 3; i++) {
    const y = 142 + i * 34;
    leaderRow(c, 38, 226, y, L[i * 2], L[i * 2 + 1], { size: 30, psize: 31, fg: CREAM, pfg: GOLD3, dot: hexA(GOLD3, 0.4) });
    leaderRow(c, 258, 446, y, R[i * 2], R[i * 2 + 1], { size: 30, psize: 31, fg: CREAM, pfg: GOLD3, dot: hexA(GOLD3, 0.4) });
  }
  line(c, 34, 247, w - 34, 247, hexA(GOLD3, 0.35), 1.5);
  txt(c, '加料请先报号 · 热食摊', 36, 267, '700 17px ' + F_SANS, hexA(CREAM, 0.9), 'left');
}

function drawNoodleSoup(c, w, h) {
  paperBg(c, w, h, 5603); borderPaper(c, w, h, GOLD);
  txt(c, '今日例汤', 32, 68, '900 50px ' + F_SANS, RED2, 'left');
  ttxt(c, 'SOUP OF THE DAY', 34, 92, 2.6, '700 12px ' + F_LATIN, '#8a5a32', 'left');
  fillCircle(c, w - 60, 56, 29, RED); strokeCircle(c, w - 60, 56, 29, GOLD, 3); glyph(c, 'bowl', w - 60, 57, 18, [CREAM, GOLD3, RED2]);
  line(c, 34, 104, w - 34, 104, 'rgba(36,50,70,0.45)', 2);
  txt(c, '星贝冬瓜汤', 36, 156, '900 44px ' + F_SANS, INK, 'left');
  txt(c, '清甜 · 解腻 · 每碗现盛', 36, 194, '700 24px ' + F_SANS, '#8a5a32', 'left');
  pill(c, 36, 210, 198, 36, '每日限量 60 碗', GOLD3, INK, 19);
  line(c, 34, 250, w - 34, 250, 'rgba(36,50,70,0.35)', 1.5);
  txt(c, '热食摊 · 环带后街 C-02', 36, 267, '700 17px ' + F_SANS, '#6b4a2c', 'left');
}

// ================================================================ PARTS SHOP · 零件铺
function drawPartsIndex(c, w, h) {
  darkBg(c, w, h, 5701, NAVY, '#12202f');
  c.save(); for (let y = 22; y < h - 20; y += 22) for (let x = 22 + ((y / 22) % 2) * 11; x < w - 20; x += 22) fillCircle(c, x, y, 1.2, hexA(CYAN, 0.14)); c.restore();
  borderDark(c, w, h, '#e8b96a');
  txt(c, '零件索引', 30, 68, '900 48px ' + F_SANS, CREAM, 'left');
  ttxt(c, 'PARTS INDEX · BIN LIST', 32, 90, 2.2, '700 11px ' + F_LATIN, CYAN, 'left');
  fillCircle(c, w - 52, 50, 23, hexA(CYAN, 0.14)); glyph(c, 'gear', w - 52, 50, 16, [GOLD3, CREAM, CYAN]);
  line(c, 30, 100, w - 30, 100, hexA(CYAN, 0.45), 2);
  const items = [['A-01', '星图轴承', '¥120'], ['A-02', '黄铜齿轮', '¥45'], ['B-01', '稳压线圈', '¥68'], ['B-02', '密封胶圈', '¥12'], ['C-01', '信号灯珠', '¥8'], ['C-02', '弹簧组件', '¥16'], ['D-01', '游标卡尺', '¥88'], ['D-02', '星图螺丝', '¥6']];
  for (let i = 0; i < items.length; i++) {
    const colX = i % 2 === 0 ? 28 : 228, y = 128 + Math.floor(i / 2) * 34, it = items[i];
    fillRR(c, colX, y - 20, 44, 23, 5, hexA(CYAN, 0.2)); txt(c, it[0], colX + 22, y - 3, '700 13px ' + F_LATIN, CYAN, 'center');
    txt(c, it[1], colX + 50, y, '700 20px ' + F_SANS, CREAM, 'left');
    txt(c, it[2], colX + 190, y, '700 20px ' + F_SERIF, GOLD3, 'right');
  }
  line(c, 30, 250, w - 30, 250, hexA(CYAN, 0.32), 1.5);
  txt(c, '环心零件铺 · 后街 C-03 · 缺货请登记', 32, 267, '600 14px ' + F_SANS, hexA(CREAM, 0.86), 'left');
}

function drawPartsManual(c, w, h) {
  paperBg(c, w, h, 5702); borderPaper(c, w, h, TEAL);
  txt(c, '安装说明', 32, 64, '900 48px ' + F_SANS, INK, 'left');
  ttxt(c, 'QUICK FIT GUIDE · RA-P07', 34, 86, 2.2, '700 11px ' + F_LATIN, '#8a5a32', 'left');
  fillCircle(c, w - 56, 52, 26, hexA(TEAL, 0.16)); glyph(c, 'gear', w - 56, 52, 17, [INK, GOLD, TEAL]);
  line(c, 32, 96, w - 32, 96, 'rgba(36,50,70,0.45)', 2);
  const steps = ['对准卡槽，垂直插入', '顺时针压紧至卡实', '手动试转两圈，不卡滞'];
  for (let i = 0; i < steps.length; i++) {
    const y = 136 + i * 40;
    fillCircle(c, 52, y - 11, 18, TEAL); strokeCircle(c, 52, y - 11, 18, hexA(INK, 0.35), 2); txt(c, String(i + 1), 52, y - 3, '900 23px ' + F_LATIN, CREAM, 'center');
    txt(c, steps[i], 84, y, '700 30px ' + F_SANS, INK, 'left');
    if (i < steps.length - 1) line(c, 84, y + 12, w - 40, y + 12, hexA(INK, 0.13), 1.5);
  }
  line(c, 32, 244, w - 32, 244, 'rgba(36,50,70,0.35)', 1.5);
  txt(c, '零件铺 · 安装后请手动试转两圈', 34, 266, '700 16px ' + F_SANS, '#6b4a2c', 'left');
}

function drawPartsSpec(c, w, h) {
  paperBg(c, w, h, 5703); borderPaper(c, w, h, INK2);
  txt(c, '规格对照表', 32, 66, '900 46px ' + F_SANS, INK, 'left');
  ttxt(c, 'SPECIFICATION CHART', 34, 88, 2.4, '700 11px ' + F_LATIN, '#8a5a32', 'left');
  line(c, 32, 98, w - 32, 98, 'rgba(36,50,70,0.45)', 2);
  const cx = [34, 140, 224, 308], heads = ['型号', '内径', '外径', '适用'];
  fillRR(c, 30, 108, w - 60, 28, 5, hexA(TEAL, 0.18));
  for (let i = 0; i < 4; i++) txt(c, heads[i], cx[i], 128, '700 17px ' + F_SANS, TEAL2, 'left');
  const rows = [['A-01', '8 mm', '22 mm', '主轴承'], ['A-02', '6 mm', '18 mm', '齿轮组'], ['B-01', '12 mm', '30 mm', '稳压器'], ['C-01', '4 mm', '10 mm', '信号灯']];
  for (let i = 0; i < rows.length; i++) {
    const y = 158 + i * 26;
    if (i % 2 === 1) fillRR(c, 30, y - 18, w - 60, 25, 4, 'rgba(36,50,70,0.05)');
    for (let k = 0; k < 4; k++) txt(c, rows[i][k], cx[k], y, (k === 0 ? '700 ' : '600 ') + (k === 0 ? '20px ' + F_LATIN : '21px ' + F_SANS), k === 0 ? TEAL2 : INK, 'left');
  }
  line(c, 32, 244, w - 32, 244, 'rgba(36,50,70,0.35)', 1.5);
  txt(c, '单位 mm · 公差 ±0.02 · 零件铺', 34, 266, '700 16px ' + F_SANS, '#6b4a2c', 'left');
}

// ================================================================ TAILOR · 织补铺
function drawTailorPrice(c, w, h) {
  paperBg(c, w, h, 5801); borderPaper(c, w, h, ROSE);
  txt(c, '改衣价目', 32, 70, '900 56px ' + F_SANS, ROSE, 'left');
  ttxt(c, 'ALTERATIONS & MENDING', 34, 94, 2.8, '700 12px ' + F_LATIN, '#8a5a32', 'left');
  seal(c, w - 54, 56, 28, '改衣', ROSE, CREAM, -0.12, 17);
  line(c, 34, 106, w - 34, 106, hexA(ROSE, 0.55), 2);
  const L = ['改裤长', '¥18', '收腰', '¥28', '换拉链', '¥22', '补洞', '¥12'];
  const R = ['改袖长', '¥20', '换衬里', '¥45', '织补星纹', '¥15', '定制量体', '免费'];
  for (let i = 0; i < 4; i++) {
    const y = 138 + i * 32;
    leaderRow(c, 36, 288, y, L[i * 2], L[i * 2 + 1], { size: 28, psize: 30, fg: INK, pfg: ROSE });
    leaderRow(c, 316, 566, y, R[i * 2], R[i * 2 + 1], { size: 28, psize: 30, fg: INK, pfg: ROSE });
  }
  line(c, 34, 248, w - 34, 248, 'rgba(36,50,70,0.35)', 1.5);
  txt(c, '织补铺 · 环带后街 C-04 · 取衣请凭条', 36, 267, '700 16px ' + F_SANS, '#6b4a2c', 'left');
}

function drawTailorSize(c, w, h) {
  paperBg(c, w, h, 5802); borderPaper(c, w, h, ROSE);
  txt(c, '尺寸表', 32, 64, '900 48px ' + F_SANS, ROSE, 'left');
  ttxt(c, 'SIZE CHART · CM', 34, 86, 2.6, '700 11px ' + F_LATIN, '#8a5a32', 'left');
  // measuring tape
  fillRR(c, w - 132, 38, 98, 22, 11, GOLD3); for (let x = w - 122; x < w - 40; x += 11) line(c, x, 42, x, 47 + ((x / 11) % 2) * 4, INK, 1.6);
  line(c, 32, 96, w - 32, 96, 'rgba(36,50,70,0.45)', 2);
  const cx = [36, 158, 232, 306, 380], heads = ['部位', 'S', 'M', 'L', 'XL'];
  fillRR(c, 30, 106, w - 60, 30, 6, hexA(ROSE, 0.14));
  for (let i = 0; i < 5; i++) txt(c, heads[i], cx[i], 127, '700 19px ' + (i === 0 ? F_SANS : F_LATIN), ROSE, 'left');
  const rows = [['衣长', '62', '66', '70', '74'], ['胸围', '92', '98', '104', '110'], ['肩宽', '40', '42', '44', '46']];
  for (let i = 0; i < rows.length; i++) {
    const y = 162 + i * 28;
    if (i % 2 === 1) fillRR(c, 30, y - 19, w - 60, 27, 5, 'rgba(36,50,70,0.05)');
    for (let k = 0; k < 5; k++) txt(c, rows[i][k], cx[k], y, (k === 0 ? '700 22px ' + F_SANS : '600 22px ' + F_LATIN), k === 0 ? INK : INK2, 'left');
  }
  line(c, 32, 248, w - 32, 248, 'rgba(36,50,70,0.35)', 1.5);
  txt(c, '单位 cm · 量体请至裁缝台', 34, 266, '700 16px ' + F_SANS, '#6b4a2c', 'left');
}

function drawTailorFabric(c, w, h) {
  paperBg(c, w, h, 5803); borderPaper(c, w, h, ROSE);
  txt(c, '布料标签', 42, 86, '900 62px ' + F_SANS, ROSE, 'left');
  ttxt(c, 'FABRIC SWATCHES', 46, 112, 2.8, '700 13px ' + F_LATIN, '#8a5a32', 'left');
  fillCircle(c, w - 62, 66, 30, hexA(ROSE, 0.12)); glyph(c, 'thread', w - 62, 66, 19, [ROSE, GOLD, PINK]);
  line(c, 42, 128, w - 40, 128, 'rgba(36,50,70,0.45)', 2);
  const sw = [
    { col: '#5a1f2c', hi: '#8a3a48', pat: 'velvet', name: '暮色丝绒', comp: '丝 70% · 棉 30%', price: '¥180/m' },
    { col: '#2c5878', hi: '#4f86a8', pat: 'linen', name: '星蓝棉麻', comp: '麻 55% · 棉 45%', price: '¥96/m' },
    { col: '#c98a4a', hi: '#e8b06a', pat: 'cord', name: '琥珀灯芯绒', comp: '棉 100%', price: '¥120/m' },
  ];
  for (let i = 0; i < sw.length; i++) {
    const y = 148 + i * 96, s = sw[i];
    fillRR(c, 46, y + 4, 120, 82, 7, 'rgba(36,50,70,0.16)');
    fillRR(c, 44, y, 120, 82, 7, s.col);
    c.save(); c.beginPath(); c.rect(44, y, 120, 82); c.clip();
    if (s.pat === 'velvet') { const g = c.createLinearGradient(44, 0, 164, 0); g.addColorStop(0, 'rgba(255,255,255,0.24)'); g.addColorStop(0.4, 'rgba(255,255,255,0.02)'); g.addColorStop(1, 'rgba(0,0,0,0.22)'); c.fillStyle = g; c.fillRect(44, y, 120, 82); }
    else if (s.pat === 'linen') { c.strokeStyle = hexA('#ffffff', 0.16); c.lineWidth = 1; for (let k = 0; k < 14; k++) { c.beginPath(); c.moveTo(44 + k * 9, y); c.lineTo(44 + k * 9, y + 82); c.stroke(); c.beginPath(); c.moveTo(44, y + k * 7); c.lineTo(164, y + k * 7); c.stroke(); } }
    else { for (let k = 0; k < 16; k++) { line(c, 48 + k * 7.5, y + 2, 48 + k * 7.5, y + 80, hexA(k % 2 ? '#ffffff' : '#000000', 0.18), 2.4); } }
    c.restore();
    strokeRR(c, 44, y, 120, 82, 7, hexA(s.hi, 0.9), 2.5);
    fillCircle(c, 150, y + 14, 7, GOLD3); strokeCircle(c, 150, y + 14, 7, hexA(INK, 0.4), 1.5);
    txt(c, s.name, 186, y + 35, '900 34px ' + F_SANS, INK, 'left');
    txt(c, s.comp, 186, y + 68, '600 23px ' + F_SANS, '#8a5a32', 'left');
    txt(c, s.price, w - 42, y + 38, '700 19px ' + F_SERIF, ROSE, 'right');
  }
  line(c, 42, 434, w - 40, 434, 'rgba(36,50,70,0.35)', 1.5);
  txt(c, '织补铺 · 布样可借出 · 环带后街 C-04', 46, 456, '700 17px ' + F_SANS, '#6b4a2c', 'left');
}

// ================================================================ atlas C manifest
// Each entry is one atlas region. row = shelf row in the 2048² atlas (4×480 tall squares,
// then five rows of 290-tall boards: 600+480+440+440 / 600+480+440+440 / 600+480+440+440 /
// 600+480+440+440 / 440+480+480+440). Total used: 8 + 496 + 5×306 = 2034 px of 2048.
export const ROOM_SIGNS = [
  { name: 'clock-cert', row: 0, w: 480, h: 480, draw: drawClockCert },
  { name: 'office-notice', row: 0, w: 480, h: 480, draw: drawOfficeNotice },
  { name: 'bloom-tags', row: 0, w: 480, h: 480, draw: drawBloomTags },
  { name: 'tailor-fabric', row: 0, w: 480, h: 480, draw: drawTailorFabric },
  { name: 'cafe-menu', row: 1, w: 600, h: 290, draw: drawCafeMenu },
  { name: 'bloom-lang', row: 1, w: 480, h: 290, draw: drawBloomLang },
  { name: 'cafe-today', row: 1, w: 440, h: 290, draw: drawCafeToday },
  { name: 'clock-hours', row: 1, w: 440, h: 290, draw: drawClockHours },
  { name: 'book-new', row: 2, w: 600, h: 290, draw: drawBookNew },
  { name: 'office-shift', row: 2, w: 480, h: 290, draw: drawOfficeShift },
  { name: 'book-recycle', row: 2, w: 440, h: 290, draw: drawBookRecycle },
  { name: 'cafe-roast', row: 2, w: 440, h: 290, draw: drawCafeRoast },
  { name: 'noodle-menu', row: 3, w: 600, h: 290, draw: drawNoodleMenu },
  { name: 'clock-poster', row: 3, w: 480, h: 290, draw: drawClockPoster },
  { name: 'bloom-care', row: 3, w: 440, h: 290, draw: drawBloomCare },
  { name: 'noodle-soup', row: 3, w: 440, h: 290, draw: drawNoodleSoup },
  { name: 'tailor-price', row: 4, w: 600, h: 290, draw: drawTailorPrice },
  { name: 'noodle-extra', row: 4, w: 480, h: 290, draw: drawNoodleExtra },
  { name: 'parts-spec', row: 4, w: 440, h: 290, draw: drawPartsSpec },
  { name: 'office-safety', row: 4, w: 440, h: 290, draw: drawOfficeSafety },
  { name: 'parts-index', row: 5, w: 440, h: 290, draw: drawPartsIndex },
  { name: 'parts-manual', row: 5, w: 480, h: 290, draw: drawPartsManual },
  { name: 'tailor-size', row: 5, w: 480, h: 290, draw: drawTailorSize },
  { name: 'book-notice', row: 5, w: 440, h: 290, draw: drawBookNotice },
];

// Placement inside the 8 rooms (ring-arcade.js geometry). All 24 boards hang on the flat radial
// side wall at room.a1 — the big blank wall on the viewer's left in views 44..51 — pushed 0.10 m
// into the room. That keeps the theme centrepieces (back-wall niches, shelves, racks, the
// dispatch light row at y=-14.3, the bloom flower racks up to y≈-15.1) untouched. rc = radial
// centre of the board, w = world width, yc = world centre height; height follows atlas aspect.
// The a1 wall is viewed obliquely: r≈565.4 lands near screen x≈570, r≈570.85 near x≈30, and
// r>570.9 is off-screen in the default view — so the near-door column (568.4..570.85, ≈320 px
// wide on a 1600×900 shot) carries the third board and the far column (565.4..568.2) the second.
export const ROOM_PLACEMENTS = [
  // 星图书店 — 本月新书榜 / 旧书回收 / 读者公约
  { key: 'book-new', room: 'shopBook', wall: 'a1', rc: 567.75, w: 4.8, yc: -15.2 },
  { key: 'book-recycle', room: 'shopBook', wall: 'a1', rc: 566.8, w: 2.8, yc: -12.78 },
  { key: 'book-notice', room: 'shopBook', wall: 'a1', rc: 569.65, w: 2.4, yc: -12.85 },
  // 环心咖啡 — 价目板 / 今日烘焙 / 今日单品
  { key: 'cafe-menu', room: 'shopCafe', wall: 'a1', rc: 567.8, w: 4.9, yc: -15.2 },
  { key: 'cafe-roast', room: 'shopCafe', wall: 'a1', rc: 566.8, w: 2.8, yc: -12.75 },
  { key: 'cafe-today', room: 'shopCafe', wall: 'a1', rc: 569.65, w: 2.4, yc: -12.85 },
  // 钟表铺 — 检定证书 / 老海报 / 营业时间
  { key: 'clock-cert', room: 'shopClock', wall: 'a1', rc: 566.8, w: 2.9, yc: -15.4 },
  { key: 'clock-poster', room: 'shopClock', wall: 'a1', rc: 569.65, w: 2.4, yc: -15.55 },
  { key: 'clock-hours', room: 'shopClock', wall: 'a1', rc: 569.65, w: 2.4, yc: -12.85 },
  // 花房 — 花语牌 / 品种价签 / 养护须知 (above the wall flower racks)
  { key: 'bloom-lang', room: 'shopBloom', wall: 'a1', rc: 567.1, w: 3.4, yc: -13.6 },
  { key: 'bloom-tags', room: 'shopBloom', wall: 'a1', rc: 569.9, w: 1.9, yc: -14.0 },
  { key: 'bloom-care', room: 'shopBloom', wall: 'a1', rc: 570.0, w: 1.7, yc: -12.3 },
  // 调度室 — 班次表 / 安全须知 / 调度告示 (clear of the status-light row at y=-14.3)
  { key: 'office-shift', room: 'shopOffice', wall: 'a1', rc: 567.15, w: 3.6, yc: -12.8 },
  { key: 'office-safety', room: 'shopOffice', wall: 'a1', rc: 566.9, w: 3.0, yc: -15.5 },
  { key: 'office-notice', room: 'shopOffice', wall: 'a1', rc: 570.0, w: 1.7, yc: -13.15 },
  // 热食摊 — 面食菜单 / 加料牌 / 今日例汤
  { key: 'noodle-menu', room: 'shopNoodle', wall: 'a1', rc: 567.8, w: 4.9, yc: -15.2 },
  { key: 'noodle-extra', room: 'shopNoodle', wall: 'a1', rc: 566.8, w: 2.6, yc: -12.95 },
  { key: 'noodle-soup', room: 'shopNoodle', wall: 'a1', rc: 569.65, w: 2.4, yc: -12.85 },
  // 零件铺 — 零件索引 / 安装说明 / 规格对照
  { key: 'parts-index', room: 'shopParts', wall: 'a1', rc: 567.35, w: 4.0, yc: -15.3 },
  { key: 'parts-manual', room: 'shopParts', wall: 'a1', rc: 566.75, w: 2.6, yc: -13.0 },
  { key: 'parts-spec', room: 'shopParts', wall: 'a1', rc: 569.65, w: 2.4, yc: -12.85 },
  // 织补铺 — 改衣价目 / 尺寸表 / 布料标签
  { key: 'tailor-price', room: 'shopTailor', wall: 'a1', rc: 567.8, w: 4.9, yc: -15.28 },
  { key: 'tailor-size', room: 'shopTailor', wall: 'a1', rc: 566.8, w: 2.8, yc: -12.85 },
  { key: 'tailor-fabric', room: 'shopTailor', wall: 'a1', rc: 569.75, w: 2.2, yc: -12.85 },
];