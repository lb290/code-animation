import { customMesh } from '../cielo/src/gl.js';

// signage-core.js — shared Canvas 2D → atlas → world-space quad pipeline (R27 B0).
// Used by both ASTRA (astra/src/signage.js) and CIELO (cielo/src/signage.js).
// No third-party dependencies, no DOM assumptions beyond <canvas>. All drawing stays in each
// world's signage-art.js; this file only packs atlases, uploads them and batches quads.

export const PAD = 8;

// customMesh layout: aPos(3) aUV(2) aTint(4) = 9 floats per vertex.
export const LAYOUT = [{ loc: 0, size: 3, offset: 0 }, { loc: 1, size: 2, offset: 3 }, { loc: 2, size: 4, offset: 5 }];

export function newCanvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  return c;
}

export function setPad(g) {
  g.textBaseline = 'alphabetic'; g.textAlign = 'left'; g.lineJoin = 'round'; g.lineCap = 'round';
}

// atlas region [x,y,w,h] (base canvas px, top-left) -> uv, inset by 1 px to avoid mip bleed.
export function uvOf(reg, size = 2048, ix = 1) {
  const [x, y, w, h] = reg;
  return [(x + ix) / size, 1 - (y + h - ix) / size, (x + w - ix) / size, 1 - (y + ix) / size];
}

// RGBA8 + mipmaps. Shader decodes sRGB bytes with pow(2.2); do NOT decode twice.
export function uploadCanvas(gl, canvas, name) {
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
  if (err !== gl.NO_ERROR) console.warn('[signage] texture upload ' + name + ' 0x' + err.toString(16));
  return tex;
}

// ---- Atlas: fixed square canvas + shelf packer (insertion order) + one-time paint + upload.
// Regions are recorded in base coordinates (0..size), so uvOf(region, size) stays valid when
// scale=0.5 paints the same layout into a size*0.5 canvas.
export class Atlas {
  constructor(size = 2048, scale = 1, opts = {}) {
    this.size = size;
    this.scale = Math.max(0.25, Math.min(1, scale || 1));
    this.bg = opts.bg || '#0b1420';
    this.canvas = newCanvas(Math.round(size * this.scale), Math.round(size * this.scale));
    this.reg = {};
    this.items = [];
    this._x = PAD; this._y = PAD; this._rowH = 0;
    this._painted = false;
    this.tex = null;
  }
  // Force the next add() onto a fresh shelf (e.g. before a row of narrow items).
  newRow() { if (this._x > PAD) { this._x = PAD; this._y += this._rowH; this._rowH = 0; } }
  // draw(g, w, h) is called once at paint() with the context already translated to the cell.
  add(name, w, h, draw) {
    if (this._painted) throw new Error('atlas: add() after paint(): ' + name);
    if (!name || this.reg[name]) throw new Error('atlas: bad or duplicate region name: ' + name);
    if (w + 2 * PAD > this.size || h + 2 * PAD > this.size) throw new Error('atlas: region too big: ' + name + ' ' + w + 'x' + h);
    if (this._x + w + PAD > this.size) { this._x = PAD; this._y += this._rowH; this._rowH = 0; }
    if (this._y + h + PAD > this.size) throw new Error('atlas: full at ' + name + ' (' + w + 'x' + h + ')');
    const region = [this._x, this._y, w, h];
    this.reg[name] = region;
    this.items.push({ name, region, draw });
    this._x += w + 2 * PAD;
    this._rowH = Math.max(this._rowH, h + 2 * PAD);
    return region;
  }
  paint(bg) {
    if (this._painted) return this.canvas;
    const g = this.canvas.getContext('2d');
    g.fillStyle = bg || this.bg;
    g.fillRect(0, 0, this.canvas.width, this.canvas.height);
    g.scale(this.scale, this.scale);
    setPad(g);
    for (const it of this.items) {
      const [x, y, w, h] = it.region;
      g.save(); g.translate(x, y);
      try { it.draw(g, w, h); } finally { g.restore(); }
    }
    this._painted = true;
    return this.canvas;
  }
  upload(gl, label) {
    if (!this._painted) this.paint();
    this.tex = uploadCanvas(gl, this.canvas, label || 'atlas');
    return this.tex;
  }
  region(name) { return this.reg[name]; }
  uv(name) { const r = this.reg[name]; if (!r) throw new Error('atlas: unknown region: ' + name); return uvOf(r, this.size); }
}

// ---- Geometry: world-space quads. Vertex = pos(3) uv(2) tint(4) = 9 floats.
export class Batch {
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
  mesh(layout = LAYOUT) { return this._mesh || (this._mesh = customMesh(this.gl, this.v, this.i, layout, 9)); }
}

// rectQuad: arbitrary world-space wall. corners = [bottom-left, bottom-right, top-right, top-left]
// as seen by a viewer looking at the front of the quad; uv = [u0,v0,u1,v1] with v0 at the bottom.
// Note: no backface culling is assumed (the tex pass draws both sides), so order corners from
// the viewer's left-to-right to keep text unmirrored.
export function rectQuad(batch, corners, uv, tint) {
  batch.quad(corners[0], corners[1], corners[2], corners[3], uv, tint);
}

// wallRect: axis-aligned-in-a-plane rect from center, right (viewer's right), up, width, height.
export function wallRect(batch, uv, tint, center, right, up, w, h) {
  const hw = w / 2, hh = h / 2;
  const P = (sx, sy) => [
    center[0] + right[0] * hw * sx + up[0] * hh * sy,
    center[1] + right[1] * hw * sx + up[1] * hh * sy,
    center[2] + right[2] * hw * sx + up[2] * hh * sy,
  ];
  rectQuad(batch, [P(-1, -1), P(1, -1), P(1, 1), P(-1, 1)], uv, tint);
}

// wallQuad: vertical curved wall around the origin (ASTRA halls). facing = -1: normal points
// inward (-r, viewed from smaller radius); facing = +1: normal points outward (+r, viewed from
// larger radius). u always runs left -> right from the viewer's point of view.
export function wallQuad(batch, uv, tint, aC, halfArc, r, y0, y1, facing) {
  const aL = facing < 0 ? aC - halfArc : aC + halfArc;
  const aR = facing < 0 ? aC + halfArc : aC - halfArc;
  const P = (a, y) => [Math.cos(a) * r, y, Math.sin(a) * r];
  batch.quad(P(aL, y0), P(aR, y0), P(aR, y1), P(aL, y1), uv, tint);
}

// customMesh lives in CIELO's shared geometry helpers (astra/src/engine.js re-exports it).
