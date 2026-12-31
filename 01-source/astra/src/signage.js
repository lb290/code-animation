// signage.js — Canvas 2D → WebGL texture pipeline for ASTRA.
// Two 2048² SRGB atlases are painted at boot, uploaded once, and drawn as world-space
// quads in one extra opaque pass (2 draw calls). Art lives in signage-art.js.
import { customMesh } from "../../cielo/src/gl.js";
import { RP, hallAngle, backAngle } from "./ring-interior-plan.js";
import { HALL_SHOPS, ARCADE_SIGNAGE, drawSign, drawPoster, drawPlate } from "./signage-art.js";

const AL = 2048;
const PAD = 8;

function newCanvas(w, h) {
  const c = document.createElement("canvas");
  c.width = w; c.height = h;
  return c;
}

function setPad(g) { g.textBaseline = "alphabetic"; g.textAlign = "left"; g.lineJoin = "round"; g.lineCap = "round"; }

// ---- Atlas A: 14 hall signs (768x100) + 8 back-street signs (768x120) + 14 star plates (128x576)
function paintAtlasA(scale = 1) {
  const cv = newCanvas(Math.round(AL * scale), Math.round(AL * scale));
  const g = cv.getContext("2d");
  g.fillStyle = "#0b1420"; g.fillRect(0, 0, cv.width, cv.height);
  g.scale(scale, scale);
  setPad(g);
  const reg = {};
  // hall signs: 2 columns x 7 rows, cell 784x116
  for (let k = 0; k < HALL_SHOPS.length; k++) {
    const x = (k % 2) * 784 + PAD;
    const y = Math.floor(k / 2) * 116 + PAD;
    const s = HALL_SHOPS[k];
    g.save(); g.translate(x, y);
    drawSign(g, 768, 100, { ...s, no: String(k + 1).padStart(2, "0"), where: "环心站 · 主厅西廊", seed: 20 + k * 7 });
    g.restore();
    reg["hallSign" + k] = [x, y, 768, 100];
  }
  // arcade signs: 2 columns x 4 rows, cell 784x136, start y = 812
  const arcKeys = Object.keys(ARCADE_SIGNAGE);
  for (let k = 0; k < arcKeys.length; k++) {
    const key = arcKeys[k];
    const x = (k % 2) * 784 + PAD;
    const y = 812 + Math.floor(k / 2) * 136 + PAD;
    // names come from the shared room plan
    const room = RP().ARCADE.rooms.find((r) => r.key === key);
    const info = ARCADE_SIGNAGE[key];
    g.save(); g.translate(x, y);
    drawSign(g, 768, 120, { ...info, cn: room ? room.name : key, en: room ? room.en : key, seed: 300 + k * 11 });
    g.restore();
    reg["arcadeSign" + key] = [x, y, 768, 120];
  }
  // star-chart plates: 14 in a row, cell 144x592, start y = 1360
  for (let k = 0; k < HALL_SHOPS.length; k++) {
    const x = k * 144 + PAD;
    const y = 1360 + PAD;
    g.save(); g.translate(x, y);
    drawPlate(g, 128, 576, { ...HALL_SHOPS[k].plate, seed: 700 + k * 19 }, k);
    g.restore();
    reg["plate" + k] = [x, y, 128, 576];
  }
  return { canvas: cv, reg };
}

// ---- Atlas B: 14 shop-window posters (448x496), 4x4 grid, cell 464x512
function paintAtlasB(scale = 1) {
  const cv = newCanvas(Math.round(AL * scale), Math.round(AL * scale));
  const g = cv.getContext("2d");
  g.fillStyle = "#0b1420"; g.fillRect(0, 0, cv.width, cv.height);
  g.scale(scale, scale);
  setPad(g);
  const reg = {};
  for (let k = 0; k < HALL_SHOPS.length; k++) {
    const x = (k % 4) * 464 + PAD;
    const y = Math.floor(k / 4) * 512 + PAD;
    g.save(); g.translate(x, y);
    drawPoster(g, 448, 496, HALL_SHOPS[k], k);
    g.restore();
    reg["poster" + k] = [x, y, 448, 496];
  }
  return { canvas: cv, reg };
}

// ---- GL: sRGB texture with mipmaps (sampling returns linear RGB for the HDR scene)
function uploadCanvas(gl, canvas, name) {
  const tex = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, tex);
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, canvas);
  gl.generateMipmap(gl.TEXTURE_2D);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
  const err = gl.getError();
  if (err !== gl.NO_ERROR) console.warn("[signage] texture upload " + name + " 0x" + err.toString(16));
  return tex;
}

// ---- geometry: world-space quads. Vertex = pos(3) uv(2) tint(4) = 9 floats.
class Batch {
  constructor(gl) { this.gl = gl; this.v = []; this.i = []; this.n = 0; this.quads = 0; }
  vert(p, u, v, tint) { this.v.push(p[0], p[1], p[2], u, v, tint[0], tint[1], tint[2], tint[3]); return this.n++; }
  quad(a, b, c, d, uv, tint) {
    const i0 = this.vert(a, uv[0], uv[1], tint);
    const i1 = this.vert(b, uv[2], uv[1], tint);
    const i2 = this.vert(c, uv[2], uv[3], tint);
    const i3 = this.vert(d, uv[0], uv[3], tint);
    this.i.push(i0, i1, i2, i0, i2, i3);
    this.quads++;
  }
  mesh(layout) { return customMesh(this.gl, this.v, this.i, layout, 9); }
}

// atlas region [x,y,w,h] (canvas px, top-left) -> uv inset by 1 px to avoid mip bleed
function uvOf(reg) {
  const [x, y, w, h] = reg;
  const ix = 1;
  return [(x + ix) / AL, 1 - (y + h - ix) / AL, (x + w - ix) / AL, 1 - (y + ix) / AL];
}

// A vertical wall quad around the origin. facing = -1: wall normal points inward (-r,
// viewed from smaller radius); facing = +1: normal points outward (+r, viewed from larger radius).
// u always runs left -> right from the viewer point of view.
function wallQuad(batch, uv, tint, aC, halfArc, r, y0, y1, facing) {
  const aL = facing < 0 ? aC - halfArc : aC + halfArc;
  const aR = facing < 0 ? aC + halfArc : aC - halfArc;
  const P = (a, y) => [Math.cos(a) * r, y, Math.sin(a) * r];
  batch.quad(P(aL, y0), P(aR, y0), P(aR, y1), P(aL, y1), uv, tint);
}

export function buildSignage(gl, opts = {}) {
  const t0 = performance.now();
  const scale = Math.max(0.25, Math.min(1, opts.scale || 1));
  const rp = RP();
  const H = rp.HALL;
  const rOut = H.rOut;
  const A = paintAtlasA(scale);
  const B = paintAtlasB(scale);
  const texA = uploadCanvas(gl, A.canvas, "atlasA");
  const texB = uploadCanvas(gl, B.canvas, "atlasB");
  const batchA = new Batch(gl);
  const batchB = new Batch(gl);
  const layout = [{ loc: 0, size: 3, offset: 0 }, { loc: 1, size: 2, offset: 3 }, { loc: 2, size: 4, offset: 5 }];
  const T_OPAQUE = [1, 1, 1, 0.98];
  const T_SIGN = [1, 1, 1, 1.02];
  const T_PLATE = [1, 1, 1, 1.0];

  // ---- 1. both halls' outer walls: 14 storefronts each (sign + window poster + tall banner)
  for (const hall of rp.HALLS) {
    for (let k = 0; k < 14; k++) {
      const tc = 0.03 + (0.94 * (k + 0.5)) / 14;
      const a = hallAngle(hall, tc);
      // glowing sign band: 6.2m x 0.8m, in front of the existing glow quad (rOut - 0.60)
      wallQuad(batchA, uvOf(A.reg["hallSign" + k]), T_SIGN, a, 3.05 / rOut, rOut - 0.68, -9.68, -8.92, -1);
      // shop window poster: 5.64m x 6.22m, in front of the brass mullions (box front at rOut - 0.37)
      wallQuad(batchB, uvOf(B.reg["poster" + k]), T_OPAQUE, a, 2.82 / rOut, rOut - 0.42, -16.86, -10.64, -1);
      // tall shop banner in the brass frame above the shops: 2.76m x 12.4m
      const ta = hallAngle(hall, 0.045 + (0.91 * k) / 13);
      wallQuad(batchA, uvOf(A.reg["plate" + k]), T_PLATE, ta, 1.38 / rOut, rOut - 0.12, -6.5, 5.9, -1);
    }
  }

  // ---- 2. back-street entrance signs for the 8 walk-in shops (both halls)
  for (const hall of rp.HALLS) {
    const shops = rp.ARCADE.rooms.filter((r) => r.hallKey === hall.key);
    for (const room of shops) {
      const info = ARCADE_SIGNAGE[room.key];
      if (!info) continue;
      const sA = (room.d0 + room.d1) / 2;
      const sHw = (room.d1 - room.d0) * 1.12;
      const yy1 = rp.BACK.yFloor + rp.ARCADE.doorH;
      wallQuad(batchA, uvOf(A.reg["arcadeSign" + room.key]), T_SIGN, sA, sHw, rp.BACK.rIn + 0.12, yy1 + 0.8, yy1 + 2.2, 1);
    }
  }

  // ---- 3. back streets: dress the 5+5 glowing blank "show windows" per street with posters
  for (const hall of rp.HALLS) {
    const Bk = rp.BACK;
    const hi = hall === rp.HALLS[0] ? 0 : 7;
    for (const side of [{ r: Bk.rOut, facing: -1, off: -0.18 }, { r: Bk.rIn, facing: 1, off: 0.18 }]) {
      for (let k = 0; k < 5; k++) {
        const u = 0.10 + (0.80 * k) / 4;
        const a = backAngle(hall, u);
        const idx = (hi + k * 3) % 14;
        wallQuad(batchB, uvOf(B.reg["poster" + idx]), T_OPAQUE, a, 2.61 / side.r, side.r + side.off, Bk.yFloor + 0.92, Bk.yFloor + 6.68, side.facing);
      }
    }
  }

  const passes = [
    { name: "signage-atlasA", tex: texA, mesh: batchA.mesh(layout), quads: batchA.quads, tris: batchA.i.length / 3 },
    { name: "signage-atlasB", tex: texB, mesh: batchB.mesh(layout), quads: batchB.quads, tris: batchB.i.length / 3 },
  ];
  const ms = performance.now() - t0;
  return { passes, texA, texB, quads: batchA.quads + batchB.quads, tris: (batchA.i.length + batchB.i.length) / 3, buildMs: ms, scale, atlases: { A: A.canvas, B: B.canvas } };
}

export default { buildSignage };

