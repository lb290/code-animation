// ring-arcade-check.mjs — Round 25 · 环带内街 8 间店铺（THE RING ARCADE SHOPS）几何体检
//   node tools/ring-arcade-check.mjs
//
// 契约：src/ring-interior-plan.js 的 ARCADE（房间尺寸 / 门洞 / 机位）+ BACK + HALL。
// 真建 ring-arcade 模块与 station-ring+ring-interior+ring-arcade 合并汤，断言：
//   1. 三角预算 10,000..60,000；矩阵栈平衡；无 NaN / 坏材质 / 死黑面
//   2. 世界包络：房间顶点都在 r 562.2..574.2、y −19.3..−10.2（不碰内拱廊背墙 560.5 / 后街墙 574.0 之外）
//   3. 8 间房 × 每间 1 盏点光（共 8 ≤ 预算）；静态 billboard ≤ 24；参数合法
//   4. 确定性：两次构建逐 float 相同
//   5. **门洞是真开口**：每间房从街上穿过门洞打进房间的 3 条射线 0 命中；
//      门洞上方 / 门洞旁的对照射线必须命中实墙
//   6. **房间空腔是空的**：每间房 3 条内部射线 0 命中
//   7. 尺寸契约与 ring-interior-plan 一致（门洞下沿 = 后街地面；房间内墙 562.5 > 560.5；rOut = 后街内墙 574）
import { B } from '../src/engine.js';
import { buildRingArcade } from '../src/ring-arcade.js';
import { buildRingInterior } from '../src/ring-interior.js';
import { buildStationRing } from '../src/station-ring.js';
import { RP } from '../src/ring-interior-plan.js';

const TRI_MIN = 10000, TRI_MAX = 60000;
const fails = [];
const ok = (cond, msg) => { console.log((cond ? '  PASS ' : '  FAIL ') + msg); if (!cond) fails.push(msg); };
const rp = RP();
const A = rp.ARCADE;
const fmt = (n) => Math.round(n).toLocaleString();

function buildOne() {
  const b = new B();
  const ctx = { points: [], lanterns: [], bbDyn: [], props: {}, failures: [] };
  buildRingArcade(b, ctx);
  return { b, ctx };
}
function buildSoup() {
  const b = new B();
  const ctx = { points: [], lanterns: [], bbDyn: [], props: {}, failures: [] };
  buildStationRing(b, ctx);
  buildRingInterior(b, ctx);
  buildRingArcade(b, ctx);
  return { b, ctx };
}
function stats(b) {
  const v = b.v;
  let nan = 0, far = 0, badMat = 0, dark = 0, rMin = 1e9, rMax = 0, yMin = 1e9, yMax = -1e9;
  for (let i = 0; i < v.length; i += 11) {
    const x = v[i], y = v[i + 1], z = v[i + 2];
    if (!Number.isFinite(x) || !Number.isFinite(y) || !Number.isFinite(z)) nan++;
    if (Math.abs(x) > 4000 || Math.abs(y) > 1200 || Math.abs(z) > 4000) far++;
    const e = v[i + 9], g = v[i + 10];
    if (!Number.isFinite(e) || !Number.isFinite(g) || e < 0 || e > 1.2 || g < 0 || g > 1) badMat++;
    else if (e < 0.015) dark++;
    const r = Math.hypot(x, z);
    if (Number.isFinite(r)) { if (r < rMin) rMin = r; if (r > rMax) rMax = r; }
    if (y < yMin) yMin = y; if (y > yMax) yMax = y;
  }
  let h = 2166136261;
  for (let i = 0; i < v.length; i += 7) h = Math.imul(h ^ Math.round(v[i] * 1024), 16777619) >>> 0;
  return { tris: b.i.length / 3, verts: v.length / 11, nan, far, badMat, dark,
    rMin: +rMin.toFixed(2), rMax: +rMax.toFixed(2), yMin: +yMin.toFixed(2), yMax: +yMax.toFixed(2),
    hash: h, stack: b.stack.length, badColor: b.badColor || 0, badNormal: b.badNormal || 0 };
}
// Moller-Trumbore + AABB 预筛（与 ring-interior-check 同一套）
function rayHits(b, p0, p1, eps = 2e-4) {
  const lo = [Math.min(p0[0], p1[0]), Math.min(p0[1], p1[1]), Math.min(p0[2], p1[2])];
  const hi = [Math.max(p0[0], p1[0]), Math.max(p0[1], p1[1]), Math.max(p0[2], p1[2])];
  const d = [p1[0] - p0[0], p1[1] - p0[1], p1[2] - p0[2]];
  const v = b.v, idx = b.i;
  let n = 0;
  for (let t = 0; t < idx.length; t += 3) {
    const ia = idx[t] * 11, ib = idx[t + 1] * 11, ic = idx[t + 2] * 11;
    const a0 = v[ia], a1 = v[ia + 1], a2 = v[ia + 2];
    const b0 = v[ib], b1 = v[ib + 1], b2 = v[ib + 2];
    const c0 = v[ic], c1 = v[ic + 1], c2 = v[ic + 2];
    if (Math.max(a0, b0, c0) < lo[0] || Math.min(a0, b0, c0) > hi[0]) continue;
    if (Math.max(a1, b1, c1) < lo[1] || Math.min(a1, b1, c1) > hi[1]) continue;
    if (Math.max(a2, b2, c2) < lo[2] || Math.min(a2, b2, c2) > hi[2]) continue;
    const e1 = [b0 - a0, b1 - a1, b2 - a2];
    const e2 = [c0 - a0, c1 - a1, c2 - a2];
    const pv = [d[1] * e2[2] - d[2] * e2[1], d[2] * e2[0] - d[0] * e2[2], d[0] * e2[1] - d[1] * e2[0]];
    const det = e1[0] * pv[0] + e1[1] * pv[1] + e1[2] * pv[2];
    if (Math.abs(det) < 1e-9) continue;
    const inv = 1 / det;
    const tv = [p0[0] - a0, p0[1] - a1, p0[2] - a2];
    const u = (tv[0] * pv[0] + tv[1] * pv[1] + tv[2] * pv[2]) * inv;
    if (u < -1e-6 || u > 1 + 1e-6) continue;
    const qv = [tv[1] * e1[2] - tv[2] * e1[1], tv[2] * e1[0] - tv[0] * e1[2], tv[0] * e1[1] - tv[1] * e1[0]];
    const vv = (d[0] * qv[0] + d[1] * qv[1] + d[2] * qv[2]) * inv;
    if (vv < -1e-6 || u + vv > 1 + 1e-6) continue;
    const tt = (e2[0] * qv[0] + e2[1] * qv[1] + e2[2] * qv[2]) * inv;
    if (tt > eps && tt < 1 - eps) n++;
  }
  return n;
}
const P = (a, r, y) => [Math.cos(a) * r, y, Math.sin(a) * r];

console.log('\n== 环带店铺 / THE RING ARCADE SHOPS（Round 25）==\n');
const one = buildOne();
const two = buildOne();
const s = stats(one.b), s2 = stats(two.b);

console.log('[1] 尺寸契约（ring-interior-plan · ARCADE）');
ok(A.rooms.length === 8, '契约里有 8 间店铺（实际 ' + A.rooms.length + '）');
ok(A.rIn === rp.HALL.rIn, '房间内墙 ' + A.rIn + ' = 厅内墙半径（不另造一个数）');
ok(A.rIn > 560.5, '房间内墙 ' + A.rIn + ' > 内拱廊背墙 560.5');
ok(A.rOut === rp.BACK.rIn, '房间外墙 ' + A.rOut + ' = 后街内墙');
ok(A.yFloor === rp.BACK.yFloor, '房间地面 ' + A.yFloor + ' = 后街地面（门洞没有门槛）');
ok(A.doorHw > 1.5 && A.doorHw < 3.5, '门半宽 ' + A.doorHw + ' m（4 m 级通道）');
ok(A.yCeil - A.yFloor >= 7 && A.yCeil - A.yFloor <= 12, '净高 ' + (A.yCeil - A.yFloor).toFixed(1) + ' m（小店尺度）');
const wide = A.halfU * 2 * rp.BACK.spanRad * 600;
ok(wide > 9 && wide < 14, '房间环向宽 ≈ ' + wide.toFixed(1) + ' m（r=600 处）');
let layoutBad = [];
for (const hall of rp.HALLS) {
  const rs = A.rooms.filter((r) => r.hallKey === hall.key);
  if (rs.length !== 4) layoutBad.push({ hall: hall.key, n: rs.length });
  for (const r of rs) if (!(r.u > 0.1 && r.u < 0.9)) layoutBad.push({ key: r.key, u: r.u });
}
ok(layoutBad.length === 0, '每座厅 4 间、u ∈ (0.1, 0.9)（门不会开在街角）', layoutBad);
let overlap = 0;
for (const r of A.rooms) for (const q of A.rooms) {
  if (r === q || r.hallKey !== q.hallKey) continue;
  if (Math.abs(r.u - q.u) < (A.halfU * 2) * 0.98) overlap++;
}
ok(overlap === 0, '同一后街上的房间角度不重叠（中间留墙墩）');

console.log('\n[2] 三角预算 / 矩阵栈');
ok(s.tris >= TRI_MIN, '三角 ' + fmt(s.tris) + ' ≥ ' + fmt(TRI_MIN) + '（不是占位 stub）');
ok(s.tris <= TRI_MAX, '三角 ' + fmt(s.tris) + ' ≤ ' + fmt(TRI_MAX) + '（模块预算）');
ok(s.verts > 0 && s.tris / s.verts < 2.2, '顶点数合理（' + fmt(s.verts) + ' verts）');
ok(s.stack === 1, '矩阵 push/pop 配对（栈深 ' + s.stack + '）');

console.log('\n[3] 世界包络');
ok(s.nan === 0, '无 NaN / 非有限顶点');
ok(s.far === 0, '无越界顶点（|x|,|z| ≤ 4000、|y| ≤ 1200）');
ok(s.rMin >= 562.2, '最小半径 ' + s.rMin + ' ≥ 562.2（不碰内拱廊背墙 560.5）');
ok(s.rMax <= 574.2, '最大半径 ' + s.rMax + ' ≤ 574.2（不穿出后街内墙 574）');
ok(s.yMin >= -19.3, '最低点 ' + s.yMin + ' ≥ −19.3（= 后街地面 −19.2）');
ok(s.yMax <= -10.2, '最高点 ' + s.yMax + ' ≤ −10.2（= 房间天花 −10.8 + 梁）');

console.log('\n[4] 材质 / 法线');
ok(s.badMat === 0, '材质 [emissive, gloss] 区间合法（异常 ' + s.badMat + '）');
ok(s.dark === 0, '没有 emissive < 0.015 的死黑面（' + s.dark + ' 个）');
ok(s.badColor === 0 && s.badNormal === 0, '无坏颜色 / 退化法线（' + s.badColor + '/' + s.badNormal + '）');

console.log('\n[5] 灯光 / 光斑');
ok(one.ctx.points.length === 8, '点光 ' + one.ctx.points.length + ' = 8 间房各 1 盏（模块预算 8）');
let badLight = 0, roomNoLight = [];
for (const q of one.ctx.points) {
  if (!Array.isArray(q.p) || !q.p.every(Number.isFinite) || !q.col.every(Number.isFinite)) badLight++;
  else if (!(q.range >= 20 && q.range <= 120)) badLight++;
  else if (!(q.int > 0 && q.int <= 3)) badLight++;
}
ok(badLight === 0, '点光参数合理（range 20..120 / 0 < int ≤ 3；异常 ' + badLight + '）');
for (const room of A.rooms) {
  const inside = one.ctx.points.filter((q) => {
    const ang = Math.atan2(q.p[2], q.p[0]);
    let d = ang - room.angle; d = ((d + Math.PI * 3) % (Math.PI * 2)) - Math.PI;
    const r = Math.hypot(q.p[0], q.p[2]);
    return Math.abs(d) <= room.halfAngle && r >= A.rIn && r <= A.rOut && q.p[1] >= A.yFloor && q.p[1] <= A.yCeil;
  });
  if (inside.length !== 1) roomNoLight.push({ key: room.key, n: inside.length });
}
ok(roomNoLight.length === 0, '每间店铺里正好 1 盏点光', roomNoLight);
ok(one.ctx.lanterns.length <= 24, '静态 billboard ' + one.ctx.lanterns.length + ' ≤ 24');
let badLan = 0;
for (const l of one.ctx.lanterns) {
  if (!Array.isArray(l.p) || !l.p.every(Number.isFinite)) badLan++;
  else if (!(l.size > 0 && l.size < 400) || !(l.shape >= 0 && l.shape <= 6)) badLan++;
}
ok(badLan === 0, '静态 billboard 参数合理（异常 ' + badLan + '）');

console.log('\n[6] 确定性');
let floatDiff = 0;
if (one.b.v.length !== two.b.v.length) floatDiff = -1;
else for (let i = 0; i < one.b.v.length; i++) if (one.b.v[i] !== two.b.v[i]) { floatDiff++; break; }
ok(one.b.v.length === two.b.v.length, '顶点数确定（' + fmt(one.b.v.length / 11) + '）');
ok(floatDiff === 0 && s.hash === s2.hash, '两次构建逐 float 相同（FNV ' + s.hash + '）');

console.log('\n[7] 合并汤：门洞是真开口（stationRing + ringInterior + ringArcade）');
const soup = buildSoup();
let doorFail = 0, doorRes = [];
for (const room of A.rooms) {
  for (const y of [A.yFloor + 2.2, A.yFloor + 3.6, A.yFloor + 5.0]) {
    const a = room.angle;
    const p0 = P(a, 578.5, y), p1 = P(a, 566.0, y);
    const hits = rayHits(soup.b, p0, p1);
    if (hits > 0) doorFail++;
    doorRes.push(room.key + '@' + (y - A.yFloor).toFixed(1) + ':' + hits);
  }
}
ok(doorFail === 0, '8 间 × 3 条穿门射线 0 命中（' + doorRes.join(' ') + '）');
let doorCtrl = 0;
for (const room of A.rooms) {
  const a = room.angle;
  // 门楣上方（应为实墙）
  if (rayHits(soup.b, P(a, 578.5, A.yFloor + A.doorH + 1.6), P(a, 566.0, A.yFloor + A.doorH + 1.6)) === 0) doorCtrl++;
  // 门旁（应为实墙）
  const side = room.d1 + 1.2 / A.rOut;
  if (rayHits(soup.b, P(side, 578.5, A.yFloor + 3.6), P(side, 566.0, A.yFloor + 3.6)) === 0) doorCtrl++;
}
ok(doorCtrl === 0, '门楣上方 / 门旁的对照射线都命中实墙（异常 ' + doorCtrl + '）');

console.log('\n[8] 合并汤：房间空腔是空的');
let cavFail = 0, cavRes = [];
for (const room of A.rooms) {
  const a0 = room.a0, a1 = room.a1, w = a1 - a0;
  // 环向射线（贴着天花板下方净空走）
  cavRes.push(room.key + ':' + rayHits(soup.b, P(a0 + w * 0.22, A.rIn + 8.0, A.yFloor + 7.6), P(a0 + w * 0.78, A.rIn + 8.0, A.yFloor + 7.6)));
  // 径向射线（偏移 0.3 个房宽，避开正中的吊灯）
  cavRes.push(room.key + ':' + rayHits(soup.b, P(a0 + w * 0.42, A.rIn + 1.5, A.yFloor + 7.6), P(a0 + w * 0.42, A.rOut - 1.5, A.yFloor + 7.6)));
}
if (cavRes.some((x) => Number(x.split(':')[1]) > 0)) cavFail++;
ok(cavFail === 0, '8 间 × 2 条内部射线 0 命中（' + cavRes.join(' ') + '）');
// 后街本身没被店铺堵住（沿街中线一条纵向射线）
let streetFail = 0;
for (const hall of rp.HALLS) {
  const a0 = hall.backA0 + hall.dir * 0.02, a1 = hall.backA1 - hall.dir * 0.02;
  if (rayHits(soup.b, P(a0, 601, -2), P(a1, 601, -2)) > 0) streetFail++;
}
ok(streetFail === 0, '两座厅的后街中线（r=601 / y=−2）仍可直穿（店铺没有堵街）');

console.log('\nreport', JSON.stringify({
  tris: s.tris, rooms: A.rooms.length, lights: one.ctx.points.length, lanterns: one.ctx.lanterns.length,
  envelope: { r: [s.rMin, s.rMax], y: [s.yMin, s.yMax] },
  arcade: { r: [A.rIn, A.rOut], y: [A.yFloor, A.yCeil], doorHw: A.doorHw, doorH: A.doorH, halfU: A.halfU },
  deterministic: s.hash === s2.hash && floatDiff === 0,
}, null, 1));

if (fails.length) { console.log('\nFAIL\n - ' + fails.join('\n - ')); process.exit(1); }
console.log('\nPASS  ring-arcade: ' + fmt(s.tris) + ' tris · ' + A.rooms.length + ' 间可进入店铺（' + A.rooms.map((r) => r.key).join(' / ') +
  '）· 门洞真开口 · 房间空腔 0 命中 · ' + one.ctx.points.length + ' 点光 / ' + one.ctx.lanterns.length + ' billboard · deterministic');
