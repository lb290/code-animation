// signage.js — CIELO · Canvas 2D signage on the hero terrace (R27 · B2).
// One 2048² atlas painted at boot (1024² on touch / low quality), uploaded once and drawn
// as opaque world-space quads in one extra pass (1 draw call). Art + copy live in
// signage-art.js; the atlas / batch / quad helpers are shared with ASTRA
// (../../shared/signage-core.js).
//
// Everything is placed against real terrace geometry (src/terrace.js, src/terrace-set.js):
//   · deck top y = 30.03 (terrace.js overlay), the boards stand on the marble paving;
//   · the painter's corner (easel -2.0/88.9, paint kit -3.35/89.55, table -6.6/92.6,
//     tree -9.85/95.9, topiary -10.5/90.0, compass medallion at 0/88.4 r 2.1) is kept clear;
//   · nothing is placed on the sight lines of the girl (3, 86.1), the easel, the tea table,
//     the doves, the balloons or the giraffe below the balustrade;
//   · the palace forecourt boards stay off the red carpet (|x| < 2.2) and the guards (x ±8,
//     z 120.9), braziers (±13.2, 111.5) and urns (±19.6, 119.6).
import { Atlas, Batch, wallRect } from '../../shared/signage-core.js';
import { CELLS, drawGuide, drawNotice, drawTea, drawPoster, drawLabel } from './signage-art.js';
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

export function paintCieloAtlas(scale = 1) {
  const A = new Atlas(ATLAS_SIZE, scale, { bg: 'rgba(0,0,0,0)' });
  A.add('guide', CELLS.guide[0], CELLS.guide[1], drawGuide);
  A.add('notice', CELLS.notice[0], CELLS.notice[1], drawNotice);
  A.add('tea', CELLS.tea[0], CELLS.tea[1], drawTea);
  A.add('poster', CELLS.poster[0], CELLS.poster[1], drawPoster);
  A.add('label', CELLS.label[0], CELLS.label[1], drawLabel);
  return A;
}

export function buildCieloSignage(gl, opts = {}) {
  const t0 = performance.now();
  const scale = Math.max(0.25, Math.min(1, opts.scale || 1));
  const atlas = paintCieloAtlas(scale);
  const tex = atlas.upload(gl, 'cielo-terrace');

  const batch = new Batch(gl);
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
    wallRect(batch, atlas.uv(b.name), b.tint, center, right, [0, 1, 0], w, h);
    placed.push({ name: b.name, x: b.x, y: b.baseY, z: b.z, w: +w.toFixed(3), h: +h.toFixed(3), face: b.face.slice() });
  }
  const mesh = batch.mesh();
  const ms = performance.now() - t0;
  return {
    passes: [{ name: 'cielo-terrace', tex, mesh, quads: batch.quads, tris: batch.i.length / 3 }],
    quads: batch.quads,
    tris: batch.i.length / 3,
    buildMs: ms,
    scale,
    atlasSize: ATLAS_SIZE,
    atlasWidth: atlas.canvas.width,
    atlas: atlas.canvas,
    atlases: { A: atlas.canvas },
    regions: atlas.reg,
    boards: placed,
    uDim: 1,
  };
}

export default { buildCieloSignage };
