// gen-astra-icons.mjs — 星鲸环 · ASTRA 的 PWA 主屏图标生成器（零依赖：node + zlib 手写 PNG）。
//
// 画面：深靛紫-墨黑渐变底 + 一颗带金色环的蓝紫行星（右上一点高光、边缘蓝紫大气辉光）
//       + 几颗星，气质对齐标题页 #loading .crest（环形行星）与 #loading 的三层 radial 光。
// 三枚产物（都写到仓库根的 assets/pwa/，与 CIELO 的图标同目录）：
//   astra-192.png           192×192，purpose any
//   astra-512.png           512×512，purpose any
//   astra-maskable-512.png  512×512，purpose maskable（内容缩到中央 70%，四周 ≥15% 安全边）
//
// 确定性：不用 Math.random（星星用固定种子的 mulberry32）；zlib.deflateSync 固定
//   level/memLevel，同一 Node 版本下逐字节可复现。脚本生成后会重新解码自检：
//   PNG 签名 / 每个 chunk 的 CRC / IHDR 尺寸 / 滤镜字节 / 解压长度。
//
// usage:
//   node tools/gen-astra-icons.mjs           重新生成三枚图标并自检（会写盘）
//   node tools/gen-astra-icons.mjs --check   不写盘：把磁盘文件与重新生成结果逐字节比较
//                                            （用来证明「重跑逐字节确定」，退出码 0 = 一致）
//
// 想换画面：改下面的 STYLE / renderIcon()；想换尺寸：改 ICONS 表（manifest 里同步改）。
import fs from 'node:fs';
import path from 'node:path';
import url from 'node:url';
import zlib from 'node:zlib';
import crypto from 'node:crypto';

const here = path.dirname(url.fileURLToPath(import.meta.url));
const OUT = path.resolve(here, '../../../assets/pwa');
const CHECK = process.argv.includes('--check');

// ---------------------------------------------------------------- 小工具
const clamp01 = (x) => (x < 0 ? 0 : x > 1 ? 1 : x);
const smoothstep = (a, b, x) => { const t = clamp01((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const mix = (a, b, t) => [
  a[0] + (b[0] - a[0]) * t,
  a[1] + (b[1] - a[1]) * t,
  a[2] + (b[2] - a[2]) * t,
];

// 固定种子 PRNG（星星布局与亮度）：不要在渲染里用 Math.random，否则每次出的图不一样。
function mulberry32(a) {
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// ---------------------------------------------------------------- PNG 编码（zlib 手写）
const CRC_TABLE = (() => {
  const t = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1;
    t[n] = c >>> 0;
  }
  return t;
})();
function crc32(buf) {
  let c = 0xFFFFFFFF;
  for (let i = 0; i < buf.length; i++) c = CRC_TABLE[(c ^ buf[i]) & 0xFF] ^ (c >>> 8);
  return (c ^ 0xFFFFFFFF) >>> 0;
}
const PNG_SIG = Buffer.from([0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A]);
function chunk(type, data) {
  const len = Buffer.alloc(4); len.writeUInt32BE(data.length, 0);
  const t = Buffer.from(type, 'ascii');
  const crc = Buffer.alloc(4); crc.writeUInt32BE(crc32(Buffer.concat([t, data])), 0);
  return Buffer.concat([len, t, data, crc]);
}
// rgb: Uint8Array(w*h*3)，8-bit RGB、无 alpha（背景不透明，图标不需要透明通道）
function encodePNG(w, h, rgb) {
  const stride = w * 3;
  const raw = Buffer.alloc((stride + 1) * h);
  for (let y = 0; y < h; y++) {
    raw[y * (stride + 1)] = 0;                        // filter type 0（None）
    for (let i = 0; i < stride; i++) raw[y * (stride + 1) + 1 + i] = rgb[y * stride + i];
  }
  const idat = zlib.deflateSync(raw, { level: 9, memLevel: 9, strategy: zlib.constants.Z_DEFAULT_STRATEGY });
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(w, 0);
  ihdr.writeUInt32BE(h, 4);
  ihdr[8] = 8;   // bit depth
  ihdr[9] = 2;   // color type: truecolour RGB
  ihdr[10] = 0;  // compression
  ihdr[11] = 0;  // filter
  ihdr[12] = 0;  // interlace
  return Buffer.concat([PNG_SIG, chunk('IHDR', ihdr), chunk('IDAT', idat), chunk('IEND', Buffer.alloc(0))]);
}
// 自检：把刚写出的 PNG 重新解析一遍（签名 / chunk CRC / 尺寸 / 滤镜 / 解压长度）
function inspectPNG(buf) {
  if (buf.length < 8 || !buf.subarray(0, 8).equals(PNG_SIG)) throw new Error('bad PNG signature');
  let p = 8, w = 0, h = 0, bitDepth = 0, colorType = -1;
  const idat = [], types = [];
  while (p < buf.length) {
    if (p + 12 > buf.length) throw new Error('truncated chunk at ' + p);
    const len = buf.readUInt32BE(p);
    const type = buf.toString('ascii', p + 4, p + 8);
    if (p + 12 + len > buf.length) throw new Error('chunk ' + type + ' overruns file');
    const data = buf.subarray(p + 8, p + 8 + len);
    const crc = buf.readUInt32BE(p + 8 + len);
    if (crc32(buf.subarray(p + 4, p + 8 + len)) !== crc) throw new Error('bad CRC in ' + type);
    if (type === 'IHDR') {
      if (len !== 13) throw new Error('bad IHDR length');
      w = data.readUInt32BE(0); h = data.readUInt32BE(4);
      bitDepth = data[8]; colorType = data[9];
      if (data[10] !== 0 || data[11] !== 0 || data[12] !== 0) throw new Error('unsupported IHDR flags');
    } else if (type === 'IDAT') idat.push(data);
    types.push(type);
    p += 12 + len;
  }
  if (!idat.length) throw new Error('no IDAT');
  if (bitDepth !== 8 || colorType !== 2) throw new Error('expected 8-bit RGB, got depth ' + bitDepth + ' type ' + colorType);
  const raw = zlib.inflateSync(Buffer.concat(idat));
  const stride = w * 3 + 1;
  if (raw.length !== stride * h) throw new Error('inflated length ' + raw.length + ' != ' + stride * h);
  for (let y = 0; y < h; y++) if (raw[y * stride] !== 0) throw new Error('unexpected filter type on row ' + y);
  return { w, h, bitDepth, colorType, chunks: types, bytes: buf.length };
}

// ---------------------------------------------------------------- 画面参数
const STYLE = {
  cx: 0.5,          // 行星圆心（归一化坐标，y 向下）
  cy: 0.505,
  planetR: 0.238,   // 球半径
  ringA: 0.407,     // 环长半轴
  ringB: 0.114,     // 环短半轴
  ringTilt: (-16 * Math.PI) / 180,   // 与标题页 .crest:before 的 rotate(-16deg) 一致
  starSeed: 0xA57A2026,
  starCount: 66,
};

// 背景：标题页 #loading 的三层 radial-gradient + 底色 linear-gradient(180deg,#0d1132,#070a1d,#04050e)
function bgAt(u, v) {
  let c = mix([0.051, 0.067, 0.196], [0.027, 0.039, 0.114], smoothstep(0.0, 0.62, v));
  c = mix(c, [0.016, 0.020, 0.055], smoothstep(0.60, 1.0, v));
  const glow = (col, gx, gy, rad, amp) => {
    const dx = u - gx, dy = v - gy;
    const d = Math.sqrt(dx * dx + dy * dy) / rad;
    const f = Math.exp(-d * d * 2.6);
    return [col[0] * f * amp, col[1] * f * amp, col[2] * f * amp];
  };
  const g1 = glow([0.48, 0.25, 0.66], 0.62, 0.32, 0.62, 0.46);   // 右上：紫
  const g2 = glow([0.15, 0.36, 0.62], 0.26, 0.70, 0.58, 0.40);   // 左下：蓝
  const g3 = glow([0.72, 0.50, 0.26], 0.50, 1.16, 0.62, 0.34);   // 底部：暖金
  return [
    c[0] + g1[0] + g2[0] + g3[0],
    c[1] + g1[1] + g2[1] + g3[1],
    c[2] + g1[2] + g2[2] + g3[2],
  ];
}

// 星层（独立 buffer，按像素撒；行星/环会遮住它们）
function buildStarLayer(size) {
  const layer = new Float32Array(size * size * 3);
  const rnd = mulberry32(STYLE.starSeed);
  const tints = [
    [0.80, 0.86, 1.00],   // 冷白
    [0.80, 0.86, 1.00],
    [1.00, 0.90, 0.72],   // 暖金
    [0.82, 0.72, 1.00],   // 紫
  ];
  const stars = [];
  for (let i = 0; i < STYLE.starCount; i++) {
    stars.push({
      x: rnd() * size,
      y: rnd() * size,
      r: 0.65 + rnd() * 1.05,                       // 像素半径（与尺寸无关，192 上也看得见）
      b: 0.18 + Math.pow(rnd(), 1.7) * 0.82,
      tint: tints[Math.floor(rnd() * tints.length)],
      sparkle: false,
    });
  }
  // 四颗亮星：带一点点十字星芒
  for (let i = 0; i < 4; i++) {
    stars.push({
      x: (0.08 + rnd() * 0.84) * size,
      y: (0.06 + rnd() * 0.88) * size,
      r: 1.9 + rnd() * 1.1,
      b: 0.85 + rnd() * 0.15,
      tint: tints[Math.floor(rnd() * tints.length)],
      sparkle: true,
    });
  }
  const splat = (cx, cy, r, b, tint, sparkle) => {
    const rad = Math.ceil(r * (sparkle ? 3.2 : 2.6));
    const x0 = Math.max(0, Math.floor(cx - rad)), x1 = Math.min(size - 1, Math.ceil(cx + rad));
    const y0 = Math.max(0, Math.floor(cy - rad)), y1 = Math.min(size - 1, Math.ceil(cy + rad));
    for (let y = y0; y <= y1; y++) {
      for (let x = x0; x <= x1; x++) {
        const dx = x + 0.5 - cx, dy = y + 0.5 - cy;
        const rr = r * r;
        let f = Math.exp(-(dx * dx + dy * dy) / rr * 1.7);
        if (sparkle) {
          // 十字星芒：横向 + 纵向各拉长 9 倍
          f += 0.45 * Math.exp(-(dx * dx) / (rr * 16) - (dy * dy) / (rr * 0.05));
          f += 0.45 * Math.exp(-(dx * dx) / (rr * 0.05) - (dy * dy) / (rr * 16));
        }
        const i = (y * size + x) * 3;
        layer[i] += tint[0] * f * b;
        layer[i + 1] += tint[1] * f * b;
        layer[i + 2] += tint[2] * f * b;
      }
    }
  };
  for (const s of stars) splat(s.x, s.y, s.r, s.b, s.tint, s.sparkle);
  return layer;
}

// 环：返回 {a, col, yp, halo}；yp<0 = 环在行星后面（被遮），yp>=0 = 环在行星前面
function ringAt(u, v, cfg) {
  const dx = u - cfg.cx, dy = v - cfg.cy;
  const ct = Math.cos(cfg.ringTilt), st = Math.sin(cfg.ringTilt);
  const xp = dx * ct + dy * st;
  const yp = -dx * st + dy * ct;
  const e = Math.hypot(xp / cfg.ringA, yp / cfg.ringB);
  const halo = Math.exp(-Math.pow((e - 0.95) / 0.20, 2)) * 0.05;   // 环的柔光（加色）
  if (e < 0.695 || e > 1.008) return { a: 0, col: [0, 0, 0], yp, halo };
  // 环带剖面：内薄环 + 主环（含一条细卡西尼缝）+ 外缘提亮
  let a = smoothstep(0.706, 0.742, e) * (1 - smoothstep(0.992, 1.007, e));
  a *= 1 - 0.58 * (smoothstep(0.856, 0.872, e) * (1 - smoothstep(0.898, 0.914, e)));
  a *= 0.78 + 0.22 * smoothstep(0.93, 0.996, e);
  // 环带内的细密度纹理（确定性正弦，不是随机）
  a *= 0.88 + 0.12 * (0.5 + 0.5 * Math.sin(e * 180.0));
  a = clamp01(a * 1.12);
  const side = clamp01((xp / cfg.ringA) * 0.5 + 0.5);
  const lit = 0.50 + 0.50 * smoothstep(0.04, 0.96, side);          // 光从右上：右侧亮
  const near = yp >= 0 ? 1.0 : 0.78;                                // 近侧亮、远侧暗
  let col = mix([0.33, 0.25, 0.14], [0.95, 0.80, 0.53], lit);
  col = [col[0] * near, col[1] * near, col[2] * near];
  const warm = Math.exp(-Math.pow((e - 0.79) / 0.055, 2)) * 0.34 * near;
  col[0] += 0.52 * warm; col[1] += 0.32 * warm; col[2] += 0.10 * warm;
  return { a: clamp01(a), col, yp, halo };
}

// 行星：返回 {a, col}；r > 1 的部分是大气辉光（加色，单独处理）
function planetAt(u, v, cfg) {
  const dx = (u - cfg.cx) / cfg.planetR;
  const dy = (v - cfg.cy) / cfg.planetR;
  const r2 = dx * dx + dy * dy;
  if (r2 > 1.16) return null;
  const r = Math.sqrt(r2);
  if (r > 1) {
    const g1 = Math.exp(-(r - 1) * 13.0) * 0.50;   // 贴着边缘的亮环
    const g2 = Math.exp(-(r - 1) * 4.2) * 0.11;    // 更散的大气辉光
    const g = g1 + g2;
    return { a: 0, col: [0, 0, 0], glow: [0.30 * g, 0.42 * g, 1.00 * g] };
  }
  const nz = Math.sqrt(Math.max(0, 1 - r2));
  // 光从右上前方来（屏幕坐标 y 向下）：L ≈ (0.45, -0.60, 0.66)
  const lam = clamp01(dx * 0.4506 + dy * -0.6008 + nz * 0.6609);
  // 球面底色：墨紫（夜侧）→ 深靛蓝紫（晨昏线）→ 蓝紫（受光侧）
  let col = mix([0.026, 0.030, 0.098], [0.135, 0.140, 0.430], smoothstep(0.012, 0.56, lam));
  col = mix(col, [0.395, 0.390, 0.900], smoothstep(0.56, 0.985, lam));
  // 气体巨行星的细横带（随纬度，确定性的）
  const band = 0.5 + 0.5 * Math.sin(dy * 12.0 + 0.9 * Math.sin(dx * 3.2) + 3.4);
  const bandAmp = 0.028 * smoothstep(0.12, 0.9, lam);
  col[0] += bandAmp * band; col[1] += bandAmp * 0.82 * band; col[2] += bandAmp * 1.05 * band;
  col[0] -= bandAmp * 0.30 * (1 - band); col[1] -= bandAmp * 0.26 * (1 - band); col[2] -= bandAmp * 0.18 * (1 - band);
  // 边缘大气环（蓝紫，标题页那圈 box-shadow 的味道）
  const rim = Math.pow(1 - nz, 3.4);
  col[0] += 0.26 * rim; col[1] += 0.35 * rim; col[2] += 0.72 * rim;
  // 右上一点高光（收小、收紧，别读成另一颗月亮）
  const spec = Math.pow(lam, 34) * 0.52;
  col[0] += spec * 1.00; col[1] += spec * 0.97; col[2] += spec * 0.90;
  return { a: 1, col };
}

// 单样本合成：远侧环 → 行星 → 近侧环；大气辉光 / 环柔光加色
function sampleScene(u, v, cfg, out) {
  const ring = ringAt(u, v, cfg);
  const pl = planetAt(u, v, cfg);
  let cr = 0, cg = 0, cb = 0, a = 0;
  const over = (col, alpha) => {
    if (alpha <= 0) return;
    cr = col[0] * alpha + cr * (1 - alpha);
    cg = col[1] * alpha + cg * (1 - alpha);
    cb = col[2] * alpha + cb * (1 - alpha);
    a = alpha + a * (1 - alpha);
  };
  if (ring.a > 0 && ring.yp < 0) over(ring.col, ring.a);          // 环的远侧（被行星挡住的那半）
  if (pl && pl.a > 0) over(pl.col, pl.a);                         // 行星
  if (ring.a > 0 && ring.yp >= 0) over(ring.col, ring.a);         // 环的近侧（挡在行星前面）
  out.cr = cr; out.cg = cg; out.cb = cb; out.a = a;
  out.glr = (pl && pl.glow ? pl.glow[0] : 0) + ring.halo * (0.9 + 0.6 * ring.a);
  out.glg = (pl && pl.glow ? pl.glow[1] : 0) + ring.halo * (0.72 + 0.3 * ring.a);
  out.glb = (pl && pl.glow ? pl.glow[2] : 0) + ring.halo * (0.42 + 0.18 * ring.a);
}

// ---------------------------------------------------------------- 渲染
function renderIcon(size, scale) {
  const cfg = {
    cx: STYLE.cx, cy: STYLE.cy,
    planetR: STYLE.planetR * scale,
    ringA: STYLE.ringA * scale,
    ringB: STYLE.ringB * scale,
    ringTilt: STYLE.ringTilt,
  };
  const stars = buildStarLayer(size);
  const rgb = new Uint8Array(size * size * 3);
  const SS = 4;                                  // 4×4 超采样：环 / 球边缘才会干净
  const inv = 1 / size;
  // 需要超采样的区域：环+大气辉光的外接圆（外接半径按旋转椭圆算）
  const ct = Math.cos(cfg.ringTilt), st = Math.sin(cfg.ringTilt);
  const ringX = Math.hypot(cfg.ringA * ct, cfg.ringB * st);
  const ringY = Math.hypot(cfg.ringA * st, cfg.ringB * ct);
  const boundR = Math.max(ringX, ringY, cfg.planetR * 1.08);
  const pxBound = Math.ceil(boundR * size) + 3;
  const cxPx = cfg.cx * size, cyPx = cfg.cy * size;
  const samp = { cr: 0, cg: 0, cb: 0, a: 0, glr: 0, glg: 0, glb: 0 };
  const subW = 1 / (SS * size);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const u = (x + 0.5) * inv, v = (y + 0.5) * inv;
      const bgc = bgAt(u, v);                     // 背景（解析式）
      let colR = bgc[0], colG = bgc[1], colB = bgc[2];
      let covA = 0;                                 // 该像素被行星/环覆盖的平均比例（用于压暗星层）
      const dPx = Math.hypot(x + 0.5 - cxPx, y + 0.5 - cyPx);
      if (dPx < pxBound) {
        let scr = 0, scg = 0, scb = 0, sa = 0, sgr = 0, sgg = 0, sgb = 0;
        for (let sy = 0; sy < SS; sy++) {
          for (let sx = 0; sx < SS; sx++) {
            const su = u + (sx - (SS - 1) / 2) * subW;
            const sv = v + (sy - (SS - 1) / 2) * subW;
            sampleScene(su, sv, cfg, samp);
            scr += samp.cr; scg += samp.cg; scb += samp.cb; sa += samp.a;
            sgr += samp.glr; sgg += samp.glg; sgb += samp.glb;
          }
        }
        const n = SS * SS;
        covA = sa / n;
        // 背景与（预乘过的）行星/环合成；再加大气 / 环柔光
        colR = bgc[0] * (1 - covA) + scr / n + sgr / n;
        colG = bgc[1] * (1 - covA) + scg / n + sgg / n;
        colB = bgc[2] * (1 - covA) + scb / n + sgb / n;
      }
      // 星层：被行星/环遮住的部分要压掉（用该像素的平均覆盖率近似）
      const k = 1 - covA;
      colR += stars[(y * size + x) * 3] * k;
      colG += stars[(y * size + x) * 3 + 1] * k;
      colB += stars[(y * size + x) * 3 + 2] * k;
      // 暗角（跟标题页一样，四周压一点，中心留亮）
      const vig = 1 - 0.34 * smoothstep(0.44, 0.96, Math.hypot((u - 0.5) * 1.02, (v - 0.5) * 0.98) * 1.12);
      const i = (y * size + x) * 3;
      rgb[i] = Math.round(clamp01(colR * vig) * 255);
      rgb[i + 1] = Math.round(clamp01(colG * vig) * 255);
      rgb[i + 2] = Math.round(clamp01(colB * vig) * 255);
    }
  }
  return encodePNG(size, size, rgb);
}

// ---------------------------------------------------------------- 主流程
const ICONS = [
  { file: 'astra-192.png', size: 192, scale: 1.0 },
  { file: 'astra-512.png', size: 512, scale: 1.0 },
  // maskable：关键内容缩到中央 70%，四周 ≥15% 安全边（Android 自适应图标会裁成圆 / 圆角方）
  { file: 'astra-maskable-512.png', size: 512, scale: 0.70 },
];

fs.mkdirSync(OUT, { recursive: true });
let failures = 0;
for (const icon of ICONS) {
  const buf = renderIcon(icon.size, icon.scale);
  const info = inspectPNG(buf);
  const sha = crypto.createHash('sha256').update(buf).digest('hex');
  const dest = path.join(OUT, icon.file);
  if (CHECK) {
    let disk = null;
    try { disk = fs.readFileSync(dest); } catch {}
    const same = !!disk && disk.equals(buf);
    if (!same) failures++;
    console.log(
      (same ? 'OK    ' : 'DIFF  ') + icon.file +
      '  ' + info.w + 'x' + info.h + '  ' + (info.bytes / 1024).toFixed(1) + ' KB' +
      '  sha256=' + sha.slice(0, 16) +
      (disk ? '  disk=' + disk.length + ' B' : '  (missing on disk)')
    );
  } else {
    fs.writeFileSync(dest, buf);
    console.log(
      'wrote ' + icon.file + '  ' + info.w + 'x' + info.h +
      '  ' + (info.bytes / 1024).toFixed(1) + ' KB' +
      '  chunks=' + info.chunks.join(',') +
      '  sha256=' + sha.slice(0, 16)
    );
  }
}
if (CHECK) {
  if (failures) { console.log('\n' + failures + ' icon(s) differ → run without --check to regenerate'); process.exit(1); }
  console.log('\nall ' + ICONS.length + ' icons byte-identical to a fresh render');
} else {
  console.log('\nicons → ' + OUT);
}