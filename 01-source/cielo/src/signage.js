// signage.js — CIELO · Canvas 2D signage: hero terrace (R27) + grand avenue (R28) + landmarks (R29).
// Three 2048² atlases painted at boot (1024² on touch / low quality), uploaded once and drawn
// as opaque world-space quads in three extra passes (3 draw calls).
//   · atlas A — cielo-terrace: the five R27 terrace boards (unchanged: same art, same atlas,
//     same positions);
//   · atlas B — cielo-avenue (R28): 5 lamp-post banners × 26 boulevard lamps (double-faced,
//     52 quads) + 4 promenade A-frame boards (4 quads);
//   · atlas C — cielo-landmarks (R29): five full-bleed paintings — the opera stage backdrop
//     《鲸过塔尖》第三幕 (25.2×20.4 m), the opera portico frieze (38.8×1.2 m), the station name
//     board (28×1.6 m), the ticket-hall DEPARTURES mural (7.6×6.6 m) and the ring-line map
//     moved to the station-front left wall bay (6.0×5.21 m; the old hall frame is behind the
//     staircase — see the ringMap note below).
// Art + copy live in signage-art.js; the atlas / batch / quad helpers are shared with ASTRA
// (../../shared/signage-core.js).
//
// Avenue placement is measured against city.js (buildStreetLife / lamp / tree / bench / topiary /
// planter) and layout.js — see the constants below and tools/signage-check.mjs, which re-derives
// every obstacle from the same loops and asserts the clearances.
import { Atlas, Batch, wallRect } from '../../shared/signage-core.js';
import {
  CELLS, drawGuide, drawNotice, drawTea, drawPoster, drawLabel,
  FLAG_CELL, FLAG_PX_PER_M, FLAG_THEMES,
  AVE_BOARD_CELL, AVE_BOARD_PX_PER_M, AVE_BOARD_ART,
  LM_CELL, LM_PX_PER_M, drawCurtain, drawOperaFrieze, drawStationName, drawDepartures, drawRingMap,
} from './signage-art.js';
export { CELLS };

export const ATLAS_SIZE = 2048;

// design pixels per world metre (the cells are painted at these densities, so a board seen
// from 4–6 m stays crisp on a 1600 px frame without wasting atlas space).
export const PX_PER_M = { guide: 430, notice: 420, tea: 430, poster: 450, label: 440 };

// Freestanding boards on the terrace. x/z = base centre on the deck, face = a point on the
// terrace the front of the board looks at (so the copy reads left-to-right from there).
export const BOARDS = [
  // visitor map at the east side of the arrival landing: faces the centre of the bow
  { name: 'guide', x: 7.2, z: 94.4, baseY: 30.035, face: [2.8, 90.6], tint: [1, 1, 1, 1.03] },
  // palace welcome notice, east of the red carpet on the forecourt: faces down the approach
  { name: 'notice', x: 5.6, z: 109.6, baseY: 30.035, face: [0.2, 96.0], tint: [1, 1, 1, 1.0] },
  // tea menu in the west garden, between the tree (z 95.9) and the topiary (z 90.0),
  // in front of the table's west chair; faces the tea table
  { name: 'tea', x: -9.75, z: 92.35, baseY: 30.035, face: [-5.0, 91.9], tint: [1, 1, 1, 1.03] },
  // painter's corner poster, on the open deck to the left of the easel; faces the walk in
  // from the tea table (and the 写生角 view camera)
  { name: 'poster', x: -5.05, z: 87.35, baseY: 30.035, face: [-9.3, 94.3], tint: [1, 1, 1, 1.03] },
  // exhibit label beside the easel: a small lectern plaque about the unfinished painting
  { name: 'label', x: -3.45, z: 88.12, baseY: 30.035, face: [-8.6, 93.2], tint: [1, 1, 1, 1.0] },
];

// ---------------------------------------------------------------- R28 · avenue (atlas B)
// The boulevard lamps (city.js buildStreetLife): x = ±12.2, z = 82; z > -204; z -= 19, skipping
// |z − L.plaza.z| < 30 (plaza z = -46) and |z − CANAL.z| < 24 (canal z = -232) → 13 per side.
export const LAMP_X = 12.2;
export const LAMP_Z = [82, 63, 44, 25, 6, -13, -89, -108, -127, -146, -165, -184, -203];

// One banner per lamp, double-faced. The cell is 320×680 px → 0.96 m × 2.04 m at FLAG_PX_PER_M;
// the top 0.12 m of the quad carries the iron straps drawn over the lamp's cross-arm
// (arm: box(0.95, 0.10, 0.10) centred at y 4.05, x ±0.475, z ±0.05), so the cloth itself hangs
// from y 4.00 down to 2.08. The two faces sit z ±0.16 — clear of the lamp post (tapered cylinder
// r 0.140 → 0.085 from y 0.17 to 4.77, i.e. r ≈ 0.117 at the banner foot), which a ±0.075 offset
// would cut through; the painted straps then read as stand-off brackets over the arm.
export const FLAG = {
  w: FLAG_CELL[0] / FLAG_PX_PER_M,
  h: FLAG_CELL[1] / FLAG_PX_PER_M,
  bottomY: 2.08,
  zOff: 0.16,
  tint: [1, 1, 1, 1.0],
};

// Promenade A-frame boards on the outer walk (x 13..19.5; lawns end at 12.7, balustrade at ±19.6).
// They face +Z — a visitor walking from the terrace toward the plaza reads them head-on — turned
// 12–14° toward the road. z stops north of the plaza apron (PAVE_R 46 reaches z ≈ -3 at x 16.5).
export const AVE_BASE_Y = 0.06;
export const AVE_BOARDS = [
  // 大道长街导览: east walk, 50 m from the terrace steps, 92 m from the fountain
  { name: 'guide', x: 16.5, z: 46.0, yaw: 14, tint: [1, 1, 1, 1.02] },
  // 环线「一圈，二十六分钟」: west walk, opposite the lamp at z 44
  { name: 'ring', x: -16.5, z: 41.0, yaw: 14, tint: [1, 1, 1, 1.03] },
  // 歌剧《鲸过塔尖》本季演出: east walk, further down toward the plaza
  { name: 'opera', x: 16.5, z: 18.0, yaw: 12, tint: [1, 1, 1, 1.02] },
  // 黄昏市集: west walk, just north of the plaza apron
  { name: 'market', x: -16.5, z: 8.0, yaw: 12, tint: [1, 1, 1, 1.03] },
];

// ---------------------------------------------------------------- R29 · landmarks (atlas C)
// Five "same-place replacements": each quad sits 0.06 m in front of a programmatic placeholder
// and covers it exactly. World axes: the opera house is placed at (104, 0, -58) with local
// (lx, ly, lz) -> (104 - lz, ly, -58 + lx), local +Z = world -X. The station is unrotated.
//   · curtain      STAGE.z0 + 1.00 = -20.00 -> world x 124.00 (the painted backdrop is at
//                  local z -20.30..-20.14 → world x 124.30..124.14; the sun ellipsoid reaches
//                  local z -20.06 → world x 124.06, so 124.00 is 6 cm in front of its front).
//                  The parted velvet curtain is at local z -14.85 → world x 118.85, 5.15 m in
//                  front of the cloth: viewers at x < 124 look +X, so left→right = world z ↑.
//   · operaFrieze  portico frieze block front at local z COL_Z+1.6 = 31.8 → world x 72.20;
//                  the 13 old gold bars reach local z 31.88 → world x 72.12; the cloth at
//                  world x 72.06 is 6 cm in front of the bars. Viewer at x < 72: right = +Z.
//   · stationName  board at ZF-0.44..-0.08 = z -126.44..-126.08, gold bars to ZF-0.02 =
//                  -126.02; the quad at z -125.96 is 6 cm in front, viewer at z > -126: right = +X.
//   · departures0  ticket-hall left mural: gold frame cx±4.2 / y 8.0..15.4, blue field
//                  cx±3.8 / y 8.4..15.0 at HZ0+0.4 = -161.10, gold bars to -161.00 and the old
//                  gold rule to -160.95; the quad sits inside the frame at z -160.94 (1 cm in
//                  front of that rule).
//   · ringMap      R29 decision: the ticket-hall RIGHT frame (76, 11.7, -160.94) is buried
//                  behind STAIRS[1] (station.js: x 67.5..82, z -160.9..-151.1 solid core wall and
//                  flights), invisible from every hall camera even before R29 — so the finished
//                  环线全图 painting moves to the plain wall bay on the LEFT of the station
//                  front: between the pilasters at x 37.8 / 45.8 (shaft inner faces 38.6 / 45.0,
//                  gold caps 38.75 / 44.85 up to y 16.6), below the name board (y 17.6+) and the
//                  cornice (y 16.6), beside the west arch (c 33) and the x 48.875 window.
//                  Quad 6.0 × 5.21 m at centre (41.8, 13.4, -125.98) = x 38.8..44.8, y 10.795..16.005,
//                  z -125.98: 0.07–0.08 m proud of the pilaster/cornice fronts (-126.06/-126.05)
//                  and 0.52 m in front of the recessed wall face (z -126.50). right = +X, normal +Z.
//                  No quad remains at the old (76, 11.7, -160.94) spot.
// Corners, right and normal are recorded per quad so tools/signage-check.mjs re-derives them.
export const LANDMARKS = [
  { name: 'curtain', region: 'curtain', center: [124.0, 13.8, -58.0], right: [0, 0, 1], up: [0, 1, 0], normal: [-1, 0, 0], w: 25.2, h: 20.4, cell: LM_CELL.curtain, pxPerM: LM_PX_PER_M.curtain, tint: [1, 1, 1, 1.0] },
  { name: 'operaFrieze', region: 'operaFrieze', center: [72.06, 19.7, -58.0], right: [0, 0, 1], up: [0, 1, 0], normal: [-1, 0, 0], w: 38.8, h: 1.2, cell: LM_CELL.operaFrieze, pxPerM: LM_PX_PER_M.operaFrieze, tint: [1, 1, 1, 1.0] },
  { name: 'stationName', region: 'stationName', center: [58.0, 18.4, -125.96], right: [1, 0, 0], up: [0, 1, 0], normal: [0, 0, 1], w: 28.0, h: 1.6, cell: LM_CELL.stationName, pxPerM: LM_PX_PER_M.stationName, tint: [1.02, 1.02, 1.02, 1.0] },
  { name: 'departures0', region: 'departures0', center: [40.0, 11.7, -160.94], right: [1, 0, 0], up: [0, 1, 0], normal: [0, 0, 1], w: 7.6, h: 6.6, cell: LM_CELL.departures, pxPerM: LM_PX_PER_M.departures, tint: [1, 1, 1, 1.0] },
  { name: 'ringMap', region: 'ringMap', center: [41.8, 13.4, -125.98], right: [1, 0, 0], up: [0, 1, 0], normal: [0, 0, 1], w: 6.0, h: 5.21, cell: LM_CELL.ringMap, pxPerM: LM_PX_PER_M.ringMap, tint: [1.02, 1.02, 1.02, 1.0] },
];

// corner order = [bottom-left, bottom-right, top-right, top-left] as seen by the front viewer
function rectCorners(center, right, up, w, h) {
  const hw = w / 2, hh = h / 2;
  const P = (sx, sy) => [
    +(center[0] + right[0] * hw * sx + up[0] * hh * sy).toFixed(4),
    +(center[1] + right[1] * hw * sx + up[1] * hh * sy).toFixed(4),
    +(center[2] + right[2] * hw * sx + up[2] * hh * sy).toFixed(4),
  ];
  return [P(-1, -1), P(1, -1), P(1, 1), P(-1, 1)];
}

export function paintCieloAtlas(scale = 1) {
  const A = new Atlas(ATLAS_SIZE, scale, { bg: 'rgba(0,0,0,0)' });
  A.add('guide', CELLS.guide[0], CELLS.guide[1], drawGuide);
  A.add('notice', CELLS.notice[0], CELLS.notice[1], drawNotice);
  A.add('tea', CELLS.tea[0], CELLS.tea[1], drawTea);
  A.add('poster', CELLS.poster[0], CELLS.poster[1], drawPoster);
  A.add('label', CELLS.label[0], CELLS.label[1], drawLabel);
  return A;
}

export function paintAvenueAtlas(scale = 1) {
  const B = new Atlas(ATLAS_SIZE, scale, { bg: 'rgba(0,0,0,0)' });
  for (const t of FLAG_THEMES) B.add('flag-' + t.key, FLAG_CELL[0], FLAG_CELL[1], t.draw);
  for (const a of AVE_BOARD_ART) B.add('board-' + a.key, AVE_BOARD_CELL[0], AVE_BOARD_CELL[1], a.draw);
  return B;
}

// Atlas C shelf order: curtain 1260×1016 → departures0 760×660 → ringMap 760×660 →
// stationName 1960×112 → operaFrieze 1940×60 (≈ 3.0 M px; the remaining shelf area is left
// transparent). Regions: [8,8] [8,1040] [784,1040] [8,1716] [8,1844].
export function paintLandmarkAtlas(scale = 1) {
  const C = new Atlas(ATLAS_SIZE, scale, { bg: 'rgba(0,0,0,0)' });
  C.add('curtain', LM_CELL.curtain[0], LM_CELL.curtain[1], drawCurtain);
  C.add('departures0', LM_CELL.departures[0], LM_CELL.departures[1], drawDepartures);
  C.add('ringMap', LM_CELL.ringMap[0], LM_CELL.ringMap[1], drawRingMap);
  C.add('stationName', LM_CELL.stationName[0], LM_CELL.stationName[1], drawStationName);
  C.add('operaFrieze', LM_CELL.operaFrieze[0], LM_CELL.operaFrieze[1], drawOperaFrieze);
  return C;
}

export function buildCieloSignage(gl, opts = {}) {
  const t0 = performance.now();
  const scale = Math.max(0.25, Math.min(1, opts.scale || 1));
  const atlasA = paintCieloAtlas(scale);
  const texA = atlasA.upload(gl, 'cielo-terrace');
  const atlasB = paintAvenueAtlas(scale);
  const texB = atlasB.upload(gl, 'cielo-avenue');
  const atlasC = paintLandmarkAtlas(scale);
  const texC = atlasC.upload(gl, 'cielo-landmarks');

  // ---- pass 1 · terrace (R27, unchanged)
  const batchA = new Batch(gl);
  const placed = [];
  for (const b of BOARDS) {
    const [cw, ch] = CELLS[b.name];
    const ppm = PX_PER_M[b.name];
    const w = cw / ppm, h = ch / ppm;
    // n = direction the board faces (towards its viewer); viewer's right = up × n
    let dx = b.face[0] - b.x, dz = b.face[1] - b.z;
    const L = Math.hypot(dx, dz) || 1;
    dx /= L; dz /= L;
    const right = [dz, 0, -dx];
    const center = [b.x, b.baseY + h / 2, b.z];
    wallRect(batchA, atlasA.uv(b.name), b.tint, center, right, [0, 1, 0], w, h);
    placed.push({ name: b.name, x: b.x, y: b.baseY, z: b.z, w: +w.toFixed(3), h: +h.toFixed(3), face: b.face.slice() });
  }

  // ---- pass 2 · avenue: 52 banner faces + 4 promenade boards
  const batchB = new Batch(gl);
  const banners = [];
  const yc = FLAG.bottomY + FLAG.h / 2;
  const themes = FLAG_THEMES.length;
  for (const side of [-1, 1]) {
    for (let i = 0; i < LAMP_Z.length; i++) {
      const z = LAMP_Z[i];
      const th = FLAG_THEMES[(i + (side > 0 ? 2 : 0)) % themes];
      const uv = atlasB.uv('flag-' + th.key);
      const x = side * LAMP_X;
      // front: viewer at +Z, right = +X; back: viewer at -Z, right = -X (text stays unmirrored)
      const fC = [x, yc, z + FLAG.zOff], bC = [x, yc, z - FLAG.zOff];
      wallRect(batchB, uv, FLAG.tint, fC, [1, 0, 0], [0, 1, 0], FLAG.w, FLAG.h);
      wallRect(batchB, uv, FLAG.tint, bC, [-1, 0, 0], [0, 1, 0], FLAG.w, FLAG.h);
      banners.push({
        kind: 'banner', side: side < 0 ? 'W' : 'E', lampIndex: i, x, lampZ: z, theme: th.key, region: 'flag-' + th.key,
        w: +FLAG.w.toFixed(3), h: +FLAG.h.toFixed(3), bottomY: FLAG.bottomY, topY: +(FLAG.bottomY + FLAG.h).toFixed(3),
        faces: [
          { side: 'front', viewer: '+Z', z: +(z + FLAG.zOff).toFixed(3), normal: [0, 0, 1], right: [1, 0, 0], corners: rectCorners(fC, [1, 0, 0], [0, 1, 0], FLAG.w, FLAG.h) },
          { side: 'back', viewer: '-Z', z: +(z - FLAG.zOff).toFixed(3), normal: [0, 0, -1], right: [-1, 0, 0], corners: rectCorners(bC, [-1, 0, 0], [0, 1, 0], FLAG.w, FLAG.h) },
        ],
      });
    }
  }

  const avenueBoards = [];
  for (const b of AVE_BOARDS) {
    const art = AVE_BOARD_ART.find((a) => a.key === b.name);
    const w = AVE_BOARD_CELL[0] / AVE_BOARD_PX_PER_M;
    const h = AVE_BOARD_CELL[1] / AVE_BOARD_PX_PER_M;
    const yaw = (b.yaw * Math.PI) / 180;
    const inward = b.x > 0 ? -1 : 1;                 // turn the face a little toward the road centre
    const nx = inward * Math.sin(yaw), nz = Math.cos(yaw);
    const right = [nz, 0, -nx];
    const center = [b.x, AVE_BASE_Y + h / 2, b.z];
    wallRect(batchB, atlasB.uv('board-' + art.key), b.tint, center, right, [0, 1, 0], w, h);
    avenueBoards.push({
      kind: 'board', name: b.name, theme: b.name, region: 'board-' + art.key,
      x: b.x, y: AVE_BASE_Y, baseY: AVE_BASE_Y, z: b.z,
      w: +w.toFixed(3), h: +h.toFixed(3), yaw: b.yaw,
      facing: [+nx.toFixed(4), 0, +nz.toFixed(4)], right: [+right[0].toFixed(4), 0, +right[2].toFixed(4)],
      corners: rectCorners(center, right, [0, 1, 0], w, h), tint: b.tint.slice(),
    });
  }

  // ---- pass 3 · landmarks (R29): five single-faced paintings over the old placeholders
  const batchC = new Batch(gl);
  const landmarks = [];
  const landmarkRegions = {};
  for (const lm of LANDMARKS) {
    const up = lm.up || [0, 1, 0];
    wallRect(batchC, atlasC.uv(lm.region), lm.tint, lm.center, lm.right, up, lm.w, lm.h);
    landmarkRegions[lm.name] = lm.region;
    landmarks.push({
      name: lm.name, region: lm.region,
      center: lm.center.slice(), right: lm.right.slice(), up: up.slice(), normal: lm.normal.slice(),
      w: lm.w, h: lm.h, cell: lm.cell.slice(), pxPerM: lm.pxPerM,
      y0: +(lm.center[1] - lm.h / 2).toFixed(4), y1: +(lm.center[1] + lm.h / 2).toFixed(4),
      corners: rectCorners(lm.center, lm.right, up, lm.w, lm.h),
    });
  }

  const meshA = batchA.mesh();
  const meshB = batchB.mesh();
  const meshC = batchC.mesh();
  const qA = batchA.quads, qB = batchB.quads;
  const qC = batchC.quads;
  const tA = batchA.i.length / 3, tB = batchB.i.length / 3, tC = batchC.i.length / 3;
  const ms = performance.now() - t0;
  return {
    passes: [
      { name: 'cielo-terrace', tex: texA, mesh: meshA, quads: qA, tris: tA },
      { name: 'cielo-avenue', tex: texB, mesh: meshB, quads: qB, tris: tB },
      { name: 'cielo-landmarks', tex: texC, mesh: meshC, quads: qC, tris: tC },
    ],
    quads: qA + qB + qC,
    tris: tA + tB + tC,
    buildMs: ms,
    scale,
    atlasSize: ATLAS_SIZE,
    atlasWidth: atlasA.canvas.width,
    atlas: atlasA.canvas,                 // R27 field: atlas A
    atlasB: atlasB.canvas,
    atlasC: atlasC.canvas,
    atlases: { A: atlasA.canvas, B: atlasB.canvas, C: atlasC.canvas },
    regions: atlasA.reg,                  // R27 field: atlas A regions
    regionsB: atlasB.reg,
    regionsC: atlasC.reg,
    landmarkRegions,
    landmarks,
    boards: placed,
    banners,
    avenueBoards,
    lampZ: LAMP_Z.slice(),
    uDim: 1,
  };
}

export default { buildCieloSignage };
