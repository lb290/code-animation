// signage.js — ASTRA · Canvas 2D signage placement (R27 · B0 refactor).
// Atlas packing, upload, quad batching and the generic world-space quad helpers live in
// ../../shared/signage-core.js (shared with CIELO). Art + content data live in signage-art.js.
import { Atlas, Batch, rectQuad, wallQuad } from '../../shared/signage-core.js';
import { RP, hallAngle, backAngle } from './ring-interior-plan.js';
import { HALL_SHOPS, ARCADE_SIGNAGE, drawSign, drawPoster, drawPlate } from './signage-art.js';
import { ROOM_SIGNS, ROOM_PLACEMENTS } from './signage-rooms-art.js';
import { drawStationPlaque, drawEndFrieze, drawBackDirectory, drawRingMural, drawStarGateFrieze, drawHubLookoutLintel, STATION_PLAQUES, END_FRIEZES, RING_CHARTS, STAR_GATE_FRIEZES, LOOKOUT_LINTELS } from './signage-murals-art.js';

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

// ---- Atlas B: 14 shop-window posters (448x496) + R29: the two back-street directory boards
// (440x480) moved here from D's R28 spot (B's last row had two free 448x496 cells) so that D
// can give two full-width rows to the new 1700-px star-gate lintels. Same art, same world quads.
function paintAtlasB(scale = 1) {
  const B = new Atlas(ATLAS, scale, { bg: '#0b1420' });
  for (let k = 0; k < HALL_SHOPS.length; k++) {
    B.add('poster' + k, 448, 496, (g, w, h) => drawPoster(g, w, h, HALL_SHOPS[k], k));
  }
  const ms = muralSpecs();
  for (let hi = 0; hi < 2; hi++) B.add('dir' + hi, 440, 480, (g, w, h) => drawBackDirectory(g, w, h, ms.dir[hi]));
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

// ---- Atlas D (R28 portal plaques + end-wall triptychs; R29 star-gate + lookout lintels).
// R29 repack (2048², shelf order): ring0,ring1 900x536 · plaque0,plaque1 1000x172 · gate0,gate1
// 1700x140 · frieze0,frieze1 1700x300 · lookout0,lookout1 1080x99. dir0/dir1 now live in atlas B.
const ROOM_ICON = { shopBook: 'book', shopCafe: 'coffee', shopClock: 'clock', shopBloom: 'flower', shopOffice: 'radio', shopNoodle: 'bowl', shopParts: 'gear', shopTailor: 'thread' };
const ROOM_TAG = { shopBook: 'BOOKS', shopCafe: 'COFFEE', shopClock: 'CLOCKS', shopBloom: 'FLOWERS', shopOffice: 'DISPATCH', shopNoodle: 'NOODLES', shopParts: 'PARTS', shopTailor: 'TAILOR' };
let MURAL_CACHE = null;
function muralSpecs() {
  if (MURAL_CACHE) return MURAL_CACHE;
  const rp = RP();
  const dir = [0, 1].map((hi) => ({
    hall: hi, cool: hi === 1,
    shops: rp.ARCADE.rooms.filter((r) => r.hall === hi).map((r) => ({ cn: r.name, en: r.en, icon: ROOM_ICON[r.key] || 'crate', tag: ROOM_TAG[r.key] || 'SHOP' })),
  }));
  MURAL_CACHE = { dir, ring: RING_CHARTS };
  return MURAL_CACHE;
}
function paintAtlasD(scale = 1) {
  const D = new Atlas(ATLAS, scale, { bg: '#0b1420' });
  const ms = muralSpecs();
  for (let hi = 0; hi < 2; hi++) D.add('ring' + hi, 900, 536, (g, w, h) => drawRingMural(g, w, h, ms.ring[hi]));
  for (let hi = 0; hi < 2; hi++) D.add('plaque' + hi, 1000, 172, (g, w, h) => drawStationPlaque(g, w, h, STATION_PLAQUES[hi]));
  // R29: 1700x140 star-gate lintels (one cell per hall; each is drawn as two quads) …
  for (let hi = 0; hi < 2; hi++) D.add('gate' + hi, 1700, 140, (g, w, h) => drawStarGateFrieze(g, w, h, STAR_GATE_FRIEZES[hi]));
  for (let hi = 0; hi < 2; hi++) D.add('frieze' + hi, 1700, 300, (g, w, h) => drawEndFrieze(g, w, h, END_FRIEZES[hi]));
  // … and 1080x99 hub-lookout lintels.
  for (let hi = 0; hi < 2; hi++) D.add('lookout' + hi, 1080, 99, (g, w, h) => drawHubLookoutLintel(g, w, h, LOOKOUT_LINTELS[hi]));
  return D;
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
  const D = paintAtlasD(scale);
  const texA = A.upload(gl, 'atlasA');
  const texB = B.upload(gl, 'atlasB');
  const texC = C.upload(gl, 'atlasC');
  const texD = D.upload(gl, 'atlasD');
  const batchA = new Batch(gl);
  const batchB = new Batch(gl);
  const batchC = new Batch(gl);
  const batchD = new Batch(gl);
  const T_OPAQUE = [1, 1, 1, 0.98];
  const T_SIGN = [1, 1, 1, 1.02];
  // R28: plates read as dark bars from 30–60 m — lift them ~+30 % and warm slightly.
  const T_PLATE = [1.2, 1.22, 1.26, 1.08];
  const T_ROOM = [1, 1, 1, 0.97];
  const T_MURAL = [1, 1, 1, 1.02];
  const T_PLAQUE = [1, 1, 1, 1.04];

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

  // ---- 5. R28 · portal station plaques (both halls): the dark recess above each door
  // Plane = the door wall (aFace = aDoor + dir·wallT/600), 8 cm into the hall. Viewer is in the
  // hall looking back at the door: their left→right runs with +r for dir=+1, with −r for dir=−1.
  {
    const P3 = (a, r, y) => [Math.cos(a) * r, y, Math.sin(a) * r];
    for (let hi = 0; hi < 2; hi++) {
      const hall = rp.HALLS[hi];
      const dir = hall.dir || Math.sign(hall.aFar - hall.aDoor) || 1;
      const aFace = hall.aDoor + dir * (H.wallT / 600);
      const aP = aFace + dir * (0.08 / 600);
      const w = 22.5, h = w * 172 / 1000, yc = -4.55, r0 = 580.75, r1 = r0 + w;
      const rL = dir > 0 ? r0 : r1, rR = dir > 0 ? r1 : r0;
      rectQuad(batchD, [P3(aP, rL, yc - h / 2), P3(aP, rR, yc - h / 2), P3(aP, rR, yc + h / 2), P3(aP, rL, yc + h / 2)], D.uv('plaque' + hi), T_PLAQUE);
    }
    // ---- 6. R28 · back-street end walls: a triptych around the star niche (both halls).
    // The end wall is the radial plane at aEnd = backA1 − dir·0.0002 (geometry in ring-interior.js).
    // Viewer in the street looks along +dir·tangent: their left→right = −dir·r (dir=+1 → r decreasing).
    for (let hi = 0; hi < 2; hi++) {
      const hall = rp.HALLS[hi];
      const dir = hall.dir || Math.sign(hall.aFar - hall.aDoor) || 1;
      const aEnd = hall.backA1 - dir * 0.0002;
      const aP = aEnd - dir * (0.07 / 600);          // 7 cm toward the street
      const wall = (batch, uv, r0, r1, yc, h, tint) => {
        const rL = dir > 0 ? r1 : r0, rR = dir > 0 ? r0 : r1;
        rectQuad(batch, [P3(aP, rL, yc - h / 2), P3(aP, rR, yc - h / 2), P3(aP, rR, yc + h / 2), P3(aP, rL, yc + h / 2)], uv, tint);
      };
      // frieze over the niche: 50.6 m x 8.93 m, y −4.45..4.48 (below the brass band at 4.8)
      {
        const r0 = 580.2, r1 = 630.8, w = r1 - r0, h = w * 300 / 1700;
        wall(batchD, D.uv('frieze' + hi), r0, r1, 0.015, h, T_MURAL);
      }
      // right flank (smaller r): shop directory 11.1 m x 12.11 m — R29: its cell moved to atlas B
      {
        const r0 = 580.4, r1 = 591.5, w = r1 - r0, h = w * 480 / 440;
        wall(batchB, B.uv('dir' + hi), r0, r1, -11.2, h, T_MURAL);
      }
      // left flank (larger r): ring chart 20.3 m x 12.09 m
      {
        const r0 = 610.5, r1 = 630.8, w = r1 - r0, h = w * 536 / 900;
        wall(batchD, D.uv('ring' + hi), r0, r1, -11.2, h, T_MURAL);
      }
    }
  }

  // ---- 7. R29 · star-gate lintels (both halls): the 47 m x 3.9 m band over each far-wall gate.
  // Wall face: the radial plane aF = h.aFar − dir·0.0002 (buildFarWall). The band r 570.5..617.5
  // sits between the pillars at r 570 / 618, y 2.55..6.45 (above the keystone top 2.5, below the
  // brass belt 6.5). Overlay 8 cm into the hall. Viewer in the hall: left→right = −dir·r. Each
  // hall is two coplanar quads split at rG ≈ 599.42 — canvas x 654 (hall0) / 1046 (hall1), a quiet
  // gap beside the emblem (the one 1700x140 cell is cut by UV, so the seam is continuous).
  const gatePanes = [], lookoutLintels = [];
  {
    const G = { r0: 570.5, r1: 617.5, y0: 2.55, y1: 6.45 };
    const SPLIT_X = [654, 1046];
    const P3 = (a, r, y) => [Math.cos(a) * r, y, Math.sin(a) * r];
    for (let hi = 0; hi < 2; hi++) {
      const hall = rp.HALLS[hi];
      const dir = hall.dir || Math.sign(hall.aFar - hall.aDoor) || 1;
      const aF = hall.aFar - dir * 0.0002, aP = aF - dir * (0.08 / 600);
      const U = D.uv('gate' + hi);
      const uAt = (r) => (dir > 0 ? (G.r1 - r) : (r - G.r0)) / (G.r1 - G.r0);
      const rS = dir > 0 ? G.r1 - (G.r1 - G.r0) * SPLIT_X[hi] / 1700 : G.r0 + (G.r1 - G.r0) * SPLIT_X[hi] / 1700;
      for (const [ra, rb] of [[G.r0, rS], [rS, G.r1]]) {
        const rL = dir > 0 ? rb : ra, rR = dir > 0 ? ra : rb;
        const u0 = uAt(rL), u1 = uAt(rR);
        const uv = [U[0] + (U[2] - U[0]) * u0, U[1], U[0] + (U[2] - U[0]) * u1, U[3]];
        const corners = [P3(aP, rL, G.y0), P3(aP, rR, G.y0), P3(aP, rR, G.y1), P3(aP, rL, G.y1)];
        rectQuad(batchD, corners, uv, T_MURAL);
        gatePanes.push({ hall: hi, r0: ra, r1: rb, rL, rR, y0: G.y0, y1: G.y1, aP, dir, u0: +u0.toFixed(5), u1: +u1.toFixed(5), corners });
      }
    }
  }

  // ---- 8. R29 · hub-lookout lintels (both halls): 12 m x 1.1 m over the mezzanine lookout mouth.
  // ring-interior.js paints a blank glow band at r = LOOK.rWall (562.5), y 18.9..20.0, normal +r;
  // overlay 8 cm into the hall at r 562.58. wallQuad(facing +1): viewer at larger r, u left→right.
  for (let hi = 0; hi < 2; hi++) {
    const hall = rp.HALLS[hi];
    const rO = rp.LOOK.rWall + 0.08, half = 6 / rO, y0 = rp.LOOK.y1 + 1.7, y1 = rp.LOOK.y1 + 2.8;
    wallQuad(batchD, D.uv('lookout' + hi), T_MURAL, hall.lookA, half, rO, y0, y1, 1);
    const P = (a, y) => [Math.cos(a) * rO, y, Math.sin(a) * rO];
    lookoutLintels.push({ hall: hi, a: hall.lookA, halfArc: half, r: rO, y0, y1,
      corners: [P(hall.lookA + half, y0), P(hall.lookA - half, y0), P(hall.lookA - half, y1), P(hall.lookA + half, y1)] });
  }

  const passes = [
    { name: 'signage-atlasA', tex: texA, mesh: batchA.mesh(), quads: batchA.quads, tris: batchA.i.length / 3 },
    { name: 'signage-atlasB', tex: texB, mesh: batchB.mesh(), quads: batchB.quads, tris: batchB.i.length / 3, canvas: B.canvas },
    { name: 'signage-atlasC', tex: texC, mesh: batchC.mesh(), quads: batchC.quads, tris: batchC.i.length / 3, canvas: C.canvas },
    { name: 'signage-atlasD', tex: texD, mesh: batchD.mesh(), quads: batchD.quads, tris: batchD.i.length / 3, canvas: D.canvas },
  ];
  const ms = performance.now() - t0;
  return {
    passes, texA, texB, texC, texD,
    quads: batchA.quads + batchB.quads + batchC.quads + batchD.quads,
    tris: (batchA.i.length + batchB.i.length + batchC.i.length + batchD.i.length) / 3,
    buildMs: ms, scale,
    atlases: { A: A.canvas, B: B.canvas, C: C.canvas, D: D.canvas },
    atlasSizes: { A: [A.canvas.width, A.canvas.height], B: [B.canvas.width, B.canvas.height], C: [C.canvas.width, C.canvas.height], D: [D.canvas.width, D.canvas.height] },
    muralRegions: {
      plaque: D.region('plaque0'), frieze: D.region('frieze0'), ring: D.region('ring0'),
      gate0: D.region('gate0'), gate1: D.region('gate1'), lookout0: D.region('lookout0'), lookout1: D.region('lookout1'),
      dir0: B.region('dir0'), dir1: B.region('dir1'),
    },
    atlasRegions: { B: B.reg, D: D.reg },
    gatePanes, lookoutLintels,
  };
}

export default { buildSignage };
