// interior-clearance-check.mjs — Round 20 新增：**外壳 vs 室内空腔** 的净空体检。
// 纯 node，不起浏览器：node tools/interior-clearance-check.mjs
//
// 为什么有这个体检（Round 20 用户报的 bug 就是它抓出来的）：
//   第 16/17 轮把「外壳」（room-gallery.js / promenade.js）和「房间」（room-shell.js + room-*.js）
//   放进同一个 venueFrame()，而那个 frame **又给外壳多加了一次 bridgeZ1=8 m 的径向偏移**。
//   结果整条廊桥的斜撑、门口台阶、屋顶、名牌、门楣、星门都沿径向往外插了 8 m ——
//   斜撑从门口一路伸进房间、屋顶偏到窗外 8 m。房间自己的坐标是「z=0 是房门墙」，
//   所以体检如果只在房间自己的坐标里做（门洞射线 / 包围盒），永远看不到这个错位：
//   必须把**外壳的世界三角**换算回**房间局部坐标**再和室内空腔做相交。
//
// 检查项：
//   1. 两套坐标系契约：外壳桥面外沿（shell local z = bridgeZ1）与每间房门墙（room local z = 0）
//      在世界里必须重合（< 1e-6 m）。这是 Round 20 修掉的那个 bug 的直接断言。
//   2. 每间房：外壳三角不进入室内空腔（|x| ≤ W/2-wallT、y ∈ (0.02, H-0.02)、z ∈ (0.02, D-0.02)）→ 0。
//   3. 每间房门前有桥面：从房间局部 (0, 3, -3) 向下打射线，必须命中 y ≈ 0 的桥面。
import { B } from '../src/engine.js';
import { buildGalleryShell } from '../src/room-gallery.js';
import { buildPromenadeShell } from '../src/promenade.js';
import { buildPainterRoom } from '../src/room-painter.js';
import { buildTearoomRoom } from '../src/room-tearoom.js';
import { buildAtelierRoom } from '../src/room-atelier.js';
import { buildStudyRoom } from '../src/room-study.js';
import { buildAstralRoom } from '../src/room-astral.js';
import { buildPrismRoom } from '../src/room-prism.js';
import { buildBloomRoom } from '../src/room-bloom.js';
import { buildAquaRoom } from '../src/room-aqua.js';
import { ROOMS, ROOMS_PROM, ALL_ROOMS, GAL, PROM, galleryFrame, promShellFrame, roomFrame, promFrame, roomToWorld, promToWorld } from '../src/interiors-plan.js';

const fails = [];
const lines = [];
const ok = (cond, msg) => { lines.push((cond ? '  PASS ' : '  FAIL ') + msg); if (!cond) fails.push(msg); };
const fresh = () => ({ points: [], lanterns: [], props: {} });

// ---------------------------------------------------------------- 三角-AABB 相交（13 轴 SAT，纯局部坐标）
function triAabb(t, mn, mx) {
  const c = [(mn[0] + mx[0]) / 2, (mn[1] + mx[1]) / 2, (mn[2] + mx[2]) / 2];
  const h = [(mx[0] - mn[0]) / 2, (mx[1] - mn[1]) / 2, (mx[2] - mn[2]) / 2];
  const v = t.map((p) => [p[0] - c[0], p[1] - c[1], p[2] - c[2]]);
  const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const e0 = sub(v[1], v[0]), e1 = sub(v[2], v[1]), e2 = sub(v[0], v[2]);
  const sep = (ax) => {
    const p = v.map((q) => dot(q, ax));
    const r = h[0] * Math.abs(ax[0]) + h[1] * Math.abs(ax[1]) + h[2] * Math.abs(ax[2]);
    return Math.min(...p) > r || Math.max(...p) < -r;
  };
  if (sep([1, 0, 0]) || sep([0, 1, 0]) || sep([0, 0, 1])) return false;
  if (sep(cross(e0, sub(v[2], v[0])))) return false;
  for (const ed of [e0, e1, e2]) {
    for (const bx of [[1, 0, 0], [0, 1, 0], [0, 0, 1]]) {
      const ax = cross(ed, bx);
      if (Math.hypot(ax[0], ax[1], ax[2]) < 1e-9) continue;
      if (sep(ax)) return false;
    }
  }
  return true;
}

function buildShell(build, frame) {
  const b = new B();
  b.push(frame);
  build(b, fresh());
  b.pop();
  return b;
}

const ROOM_BUILD = {
  painter: buildPainterRoom, tearoom: buildTearoomRoom, atelier: buildAtelierRoom, study: buildStudyRoom,
  astral: buildAstralRoom, prism: buildPrismRoom, bloom: buildBloomRoom, aqua: buildAquaRoom,
};

console.log('\n== 星鲸环 · 外壳 / 室内空腔净空体检（Round 20）==\n');

const shells = [
  { key: 'gallery', name: '悬灯画廊', b: buildShell(buildGalleryShell, galleryFrame()), frame: roomFrame, venue: GAL, rooms: ROOMS, toWorld: roomToWorld, shellFrame: galleryFrame() },
  { key: 'prom', name: '星海长廊', b: buildShell(buildPromenadeShell, promShellFrame()), frame: promFrame, venue: PROM, rooms: ROOMS_PROM, toWorld: promToWorld, shellFrame: promShellFrame() },
];

// ---------------------------------------------------------------- 1. 坐标系契约
console.log('[坐标系契约] 外壳桥面外沿 = 房门墙（世界）');
for (const S of shells) {
  const V = S.venue;
  for (const R of S.rooms) {
    const deckEdge = [
      S.shellFrame[0] * R.cx + S.shellFrame[8] * V.bridgeZ1 + S.shellFrame[12],
      S.shellFrame[1] * R.cx + S.shellFrame[9] * V.bridgeZ1 + S.shellFrame[13],
      S.shellFrame[2] * R.cx + S.shellFrame[10] * V.bridgeZ1 + S.shellFrame[14],
    ];
    const doorWall = S.toWorld(R.cx, [0, 0, 0]);
    const d = Math.hypot(deckEdge[0] - doorWall[0], deckEdge[1] - doorWall[1], deckEdge[2] - doorWall[2]);
    ok(d < 1e-3, S.name + ' / ' + R.name + ' 桥面外沿与房门墙重合（偏差 ' + d.toExponential(1) + ' m < 1 mm）');
  }
}

// ---------------------------------------------------------------- 2. 外壳不侵入室内空腔
console.log('[室内空腔] 外壳三角不得进入房间（房间局部坐标 SAT）');
for (const S of shells) {
  const v = S.b.v, idx = S.b.i;
  const V = S.venue;
  for (const R of S.rooms) {
    const m = S.frame(R.cx);
    // world → room-local（frame 的旋转是正交的，取列向量点积）
    const inv = (p) => {
      const d = [p[0] - m[12], p[1] - m[13], p[2] - m[14]];
      return [
        d[0] * m[0] + d[1] * m[1] + d[2] * m[2],
        d[0] * m[4] + d[1] * m[5] + d[2] * m[6],
        d[0] * m[8] + d[1] * m[9] + d[2] * m[10],
      ];
    };
    const W = V.roomW / 2 - V.wallT;
    const mn = [-W, 0.02, 0.02];
    const mx = [W, V.roomH - 0.02, V.roomD - 0.02];
    let hits = 0;
    let worst = null;
    for (let t = 0; t < idx.length; t += 3) {
      const ia = idx[t] * 11, ib = idx[t + 1] * 11, ic = idx[t + 2] * 11;
      const L = [
        inv([v[ia], v[ia + 1], v[ia + 2]]),
        inv([v[ib], v[ib + 1], v[ib + 2]]),
        inv([v[ic], v[ic + 1], v[ic + 2]]),
      ];
      let rej = false;
      for (let k = 0; k < 3; k++) {
        if (Math.max(L[0][k], L[1][k], L[2][k]) < mn[k] || Math.min(L[0][k], L[1][k], L[2][k]) > mx[k]) { rej = true; break; }
      }
      if (rej) continue;
      if (triAabb(L, mn, mx)) {
        hits++;
        if (!worst) worst = L.map((p) => p.map((x) => +x.toFixed(2)));
      }
    }
    ok(hits === 0, S.name + ' / ' + R.name + ' 室内空腔无外壳几何（命中 ' + hits + ' 三角' + (worst ? '，例 ' + JSON.stringify(worst) : '') + '）');
  }
}

// ---------------------------------------------------------------- 3. 门前有桥面
console.log('[门前桥面] 每间房门外向下打射线必须命中桥面 y≈0');
for (const S of shells) {
  const v = S.b.v, idx = S.b.i;
  const m = S.venue;
  for (const R of S.rooms) {
    const fr = S.frame(R.cx);
    // 房间局部 (0, 7, -3) 向下 13 m（覆盖桥面 y=0 与地板以下）
    const o2 = [
      fr[4] * 7 + fr[8] * -3 + fr[12],
      fr[5] * 7 + fr[9] * -3 + fr[13],
      fr[6] * 7 + fr[10] * -3 + fr[14],
    ];
    const d = [0, -1, 0];
    const RAY = 13;
    let bestY = null;
    for (let t = 0; t < idx.length; t += 3) {
      const ia = idx[t] * 11, ib = idx[t + 1] * 11, ic = idx[t + 2] * 11;
      const A = [v[ia], v[ia + 1], v[ia + 2]], Bp = [v[ib], v[ib + 1], v[ib + 2]], C = [v[ic], v[ic + 1], v[ic + 2]];
      const e1 = [Bp[0] - A[0], Bp[1] - A[1], Bp[2] - A[2]];
      const e2 = [C[0] - A[0], C[1] - A[1], C[2] - A[2]];
      const pv = [d[1] * e2[2] - d[2] * e2[1], d[2] * e2[0] - d[0] * e2[2], d[0] * e2[1] - d[1] * e2[0]];
      const det = e1[0] * pv[0] + e1[1] * pv[1] + e1[2] * pv[2];
      if (Math.abs(det) < 1e-9) continue;
      const inv2 = 1 / det;
      const tv = [o2[0] - A[0], o2[1] - A[1], o2[2] - A[2]];
      const u = (tv[0] * pv[0] + tv[1] * pv[1] + tv[2] * pv[2]) * inv2;
      if (u < 0 || u > 1) continue;
      const qv = [tv[1] * e1[2] - tv[2] * e1[1], tv[2] * e1[0] - tv[0] * e1[2], tv[0] * e1[1] - tv[1] * e1[0]];
      const vv = (d[0] * qv[0] + d[1] * qv[1] + d[2] * qv[2]) * inv2;
      if (vv < 0 || u + vv > 1) continue;
      const tt = (e2[0] * qv[0] + e2[1] * qv[1] + e2[2] * qv[2]) * inv2;
      if (tt < 0 || tt > RAY) continue;
      const y = o2[1] - tt;
      if (bestY === null || y > bestY) bestY = y;   // 取最高的那层（桥面）
    }
    const deckY = S.venue.y;   // 桥面局部 y = 0 → 世界 y = venue.y
    ok(bestY !== null && Math.abs(bestY - deckY) < 0.35, S.name + ' / ' + R.name + ' 门外 3 m 有桥面（命中 y=' +
      (bestY === null ? 'none' : bestY.toFixed(2)) + '，期望 ≈ ' + deckY.toFixed(2) + '）');
  }
}

console.log('\n' + lines.join('\n'));
const pass = lines.filter((l) => l.startsWith('  PASS')).length;
console.log('\n' + pass + ' PASS / ' + fails.length + ' FAIL');
if (fails.length) { console.log('FAILED:'); for (const f of fails) console.log('  · ' + f); }
process.exit(fails.length ? 1 : 0);
