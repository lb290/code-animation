// signage.js — ASTRA · Canvas 2D signage placement (R27 · B0 refactor).
// Atlas packing, upload, quad batching and the generic world-space quad helpers live in
// ../../shared/signage-core.js (shared with CIELO). Art + content data live in signage-art.js.
import { Atlas, Batch, rectQuad, wallQuad } from '../../shared/signage-core.js';
import { RP, hallAngle, backAngle } from './ring-interior-plan.js';
import { HALL_SHOPS, ARCADE_SIGNAGE, drawSign, drawPoster, drawPlate } from './signage-art.js';
import { ROOM_SIGNS, ROOM_PLACEMENTS } from './signage-rooms-art.js';

const ATLAS = 2048;

// ---- Atlas A: 14 hall signs (768x100) + 8 back-street signs (768x120) + 14 star plates (128x576)
function paintAtlasA(scale = 1) {
  const A = new Atlas(ATLAS, scale, { bg: '#0b1420' });
  for (let k = 0; k < HALL_SHOPS.length; k++) {
    const s = HALL_SHOPS[k];
    A.add('hallSign' + k, 768, 100, (g, w, h) => drawSign(g, w, h, { ...s, no: String(k + 1).padStart(2, '0'), where: '环心站 · 主厅西廊', seed: 20 + k * 7 }));
  }
  const arcKeys = Object.keys(ARCADE_SIGNAGE);
  for (let k = 0; k < arcKeys.length; k++) {
    const key = arcKeys[k];
    const room = RP().ARCADE.rooms.find((r) => r.key === key);
    const info = ARCADE_SIGNAGE[key];
    A.add('arcadeSign' + key, 768, 120, (g, w, h) => drawSign(g, w, h, { ...info, cn: room ? room.name : key, en: room ? room.en : key, seed: 300 + k * 11 }));
  }
  A.newRow(); // plates: one full row of 14 narrow star-chart banners
  for (let k = 0; k < HALL_SHOPS.length; k++) {
    A.add('plate' + k, 128, 576, (g, w, h) => drawPlate(g, w, h, { ...HALL_SHOPS[k].plate, seed: 700 + k * 19 }, k));
  }
  return A;
}

// ---- Atlas B: 14 shop-window posters (448x496)
function paintAtlasB(scale = 1) {
  const B = new Atlas(ATLAS, scale, { bg: '#0b1420' });
  for (let k = 0; k < HALL_SHOPS.length; k++) {
    B.add('poster' + k, 448, 496, (g, w, h) => drawPoster(g, w, h, HALL_SHOPS[k], k));
  }
  return B;
}

// ---- Atlas C: 24 room-interior boards for the 8 walk-in back-street shops (R27 B1).
// 4 square 480x480 pages + 20 landscape boards in five rows (see signage-rooms-art.js).
function paintAtlasC(scale = 1) {
  const C = new Atlas(ATLAS, scale, { bg: '#0b1420' });
  let row = -1;
  for (const s of ROOM_SIGNS) {
    if (s.row !== row) { C.newRow(); row = s.row; }
    C.add(s.name, s.w, s.h, s.draw);
  }
  return C;
}

// Flat radial side wall of a room (a = room.a1, the viewer-left wall in views 44..51).
// Pushed off metres into the room; viewer left->right runs from rHi down to rLo.
function sideRect(batch, uv, tint, room, rc, w, yc, h, off) {
  const a = room.a1, nx = Math.sin(a), nz = -Math.cos(a);
  const rLo = rc - w / 2, rHi = rc + w / 2, y0 = yc - h / 2, y1 = yc + h / 2;
  const pt = (r, y) => [Math.cos(a) * r + nx * off, y, Math.sin(a) * r + nz * off];
  rectQuad(batch, [pt(rHi, y0), pt(rLo, y0), pt(rLo, y1), pt(rHi, y1)], uv, tint);
}

export function buildSignage(gl, opts = {}) {
  const t0 = performance.now();
  const scale = Math.max(0.25, Math.min(1, opts.scale || 1));
  const rp = RP();
  const H = rp.HALL;
  const rOut = H.rOut;
  const A = paintAtlasA(scale);
  const B = paintAtlasB(scale);
  const C = paintAtlasC(scale);
  const texA = A.upload(gl, 'atlasA');
  const texB = B.upload(gl, 'atlasB');
  const texC = C.upload(gl, 'atlasC');
  const batchA = new Batch(gl);
  const batchB = new Batch(gl);
  const batchC = new Batch(gl);
  const T_OPAQUE = [1, 1, 1, 0.98];
  const T_SIGN = [1, 1, 1, 1.02];
  const T_PLATE = [1, 1, 1, 1.0];
  const T_ROOM = [1, 1, 1, 0.97];

  // ---- 1. both halls' outer walls: 14 storefronts each (sign + window poster + tall banner)
  for (const hall of rp.HALLS) {
    for (let k = 0; k < 14; k++) {
      const tc = 0.03 + (0.94 * (k + 0.5)) / 14;
      const a = hallAngle(hall, tc);
      // glowing sign band: 6.2m x 0.8m, in front of the existing glow quad (rOut - 0.60)
      wallQuad(batchA, A.uv('hallSign' + k), T_SIGN, a, 3.05 / rOut, rOut - 0.68, -9.68, -8.92, -1);
      // shop window poster: 5.64m x 6.22m, in front of the brass mullions (box front at rOut - 0.37)
      wallQuad(batchB, B.uv('poster' + k), T_OPAQUE, a, 2.82 / rOut, rOut - 0.42, -16.86, -10.64, -1);
      // tall shop banner in the brass frame above the shops: 2.76m x 12.4m
      const ta = hallAngle(hall, 0.045 + (0.91 * k) / 13);
      wallQuad(batchA, A.uv('plate' + k), T_PLATE, ta, 1.38 / rOut, rOut - 0.12, -6.5, 5.9, -1);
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
      wallQuad(batchA, A.uv('arcadeSign' + room.key), T_SIGN, sA, sHw, rp.BACK.rIn + 0.12, yy1 + 0.8, yy1 + 2.2, 1);
    }
  }

  // ---- 3. back streets: dress the 5+5 glowing blank 'show windows' per street with posters
  for (const hall of rp.HALLS) {
    const Bk = rp.BACK;
    const hi = hall === rp.HALLS[0] ? 0 : 7;
    for (const side of [{ r: Bk.rOut, facing: -1, off: -0.18 }, { r: Bk.rIn, facing: 1, off: 0.18 }]) {
      for (let k = 0; k < 5; k++) {
        const u = 0.10 + (0.80 * k) / 4;
        const a = backAngle(hall, u);
        const idx = (hi + k * 3) % 14;
        wallQuad(batchB, B.uv('poster' + idx), T_OPAQUE, a, 2.61 / side.r, side.r + side.off, Bk.yFloor + 0.92, Bk.yFloor + 6.68, side.facing);
      }
    }
  }

  // ---- 4. the 8 walk-in shops: interior boards on each room's left wall + back wall (R27 B1)
  {
    const byKey = {};
    for (const s of ROOM_SIGNS) byKey[s.name] = s;
    const roomOf = {};
    for (const rm of rp.ARCADE.rooms) roomOf[rm.key] = rm;
    for (const pl of ROOM_PLACEMENTS) {
      const s = byKey[pl.key], room = roomOf[pl.room];
      if (!s || !room) continue;
      const h = pl.w * s.h / s.w;
      sideRect(batchC, C.uv(pl.key), T_ROOM, room, pl.rc, pl.w, pl.yc, h, 0.10);
    }
  }

  const passes = [
    { name: 'signage-atlasA', tex: texA, mesh: batchA.mesh(), quads: batchA.quads, tris: batchA.i.length / 3 },
    { name: 'signage-atlasB', tex: texB, mesh: batchB.mesh(), quads: batchB.quads, tris: batchB.i.length / 3, canvas: B.canvas },
    { name: 'signage-atlasC', tex: texC, mesh: batchC.mesh(), quads: batchC.quads, tris: batchC.i.length / 3, canvas: C.canvas },
  ];
  const ms = performance.now() - t0;
  return {
    passes, texA, texB, texC,
    quads: batchA.quads + batchB.quads + batchC.quads,
    tris: (batchA.i.length + batchB.i.length + batchC.i.length) / 3,
    buildMs: ms, scale,
    atlases: { A: A.canvas, B: B.canvas, C: C.canvas },
    atlasSizes: { A: [A.canvas.width, A.canvas.height], B: [B.canvas.width, B.canvas.height], C: [C.canvas.width, C.canvas.height] },
  };
}

export default { buildSignage };
