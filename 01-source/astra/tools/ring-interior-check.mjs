// ring-interior-check.mjs — Round 21 · 环带内部（主厅 / 内街）几何体检
//   node tools/ring-interior-check.mjs
//
// 契约：src/ring-interior-plan.js（RP）。本脚本真建 ring-interior 模块与
// station-ring+ringInterior 合并汤，断言：
//   1. 三角预算 20,000 .. 150,000（不是 stub、也不吃光世界余量）
//   2. 世界包络：r ∈ [560.4, 643.4]（不碰内拱廊背墙 560.5 / 外舷窗凹龛背板 643.4）、
//      |y| ≤ 36（在环带管腔 ±37 内）、无 NaN / 远点
//   3. 材质合法 + 无死黑面（emissive ≥ 0.015）
//   4. 点光 ≤ 8（range 150..400、0 < int ≤ 2）；静态 billboard ≤ 24
//   5. 确定性：两次构建逐 float 相同
//   6. 不占 hub 腔 r < 420；不挡对接港中央通道（station-ring 的 5 条穿港射线 0 命中）
//   7. **门洞是真开口**：每座厅从隧道穿过门洞到厅内的 3 条射线 0 命中；
//      门洞上/旁的对照射线必须命中（证明洞外是实墙）
//   8. **主厅空腔是空的**：厅内 3 段纵向射线 0 命中
//   9. 门洞与隧道装卸月台同高（门洞下沿 = 厅地面 = 月台顶面 -19.2）
import { B } from '../src/engine.js';
import { buildRingInterior } from '../src/ring-interior.js';
import { buildStationRing } from '../src/station-ring.js';
import { RP, hallPoint, backAngle } from '../src/ring-interior-plan.js';
import { ST } from '../src/layout.js';

const PORT_HW = 35.2, PORT_HH = 26;
const R_OUT = ST.ringR + ST.ringW / 2;     // 646
const R_IN = ST.ringR - ST.ringW / 2;      // 554
const TRI_MIN = 20000, TRI_MAX = 150000;
const fails = [];
const ok = (cond, msg) => { console.log((cond ? '  PASS ' : '  FAIL ') + msg); if (!cond) fails.push(msg); };

function buildOne() {
  const b = new B();
  const ctx = { points: [], lanterns: [], bbDyn: [], props: {}, failures: [] };
  buildRingInterior(b, ctx);
  return { b, ctx };
}
function buildCombined() {
  const b = new B();
  const ctx = { points: [], lanterns: [], bbDyn: [], props: {}, failures: [] };
  buildStationRing(b, ctx);
  buildRingInterior(b, ctx);
  return { b, ctx };
}

function stats(b) {
  const v = b.v;
  let nan = 0, far = 0, badMat = 0, dark = 0, rMax = 0, rMin = 1e9, yAbs = 0, hub = 0, bad = 0;
  for (let i = 0; i < v.length; i += 11) {
    const x = v[i], y = v[i + 1], z = v[i + 2];
    if (!Number.isFinite(x) || !Number.isFinite(y) || !Number.isFinite(z)) nan++;
    if (Math.abs(x) > 4000 || Math.abs(y) > 1200 || Math.abs(z) > 4000) far++;
    const e = v[i + 9], g = v[i + 10];
    if (!Number.isFinite(e) || !Number.isFinite(g) || e < 0 || e > 1.2 || g < 0 || g > 1) badMat++;
    else if (e < 0.015) dark++;
    const r = Math.hypot(x, z);
    if (Number.isFinite(r)) { if (r > rMax) rMax = r; if (r < rMin) rMin = r; }
    if (Math.abs(y) > yAbs) yAbs = Math.abs(y);
    if (r < 420) hub++;
    if (!Number.isFinite(e) && !Number.isFinite(g)) bad++;
  }
  let h = 2166136261;
  for (let i = 0; i < v.length; i += 7) h = Math.imul(h ^ Math.round(v[i] * 1024), 16777619) >>> 0;
  return { tris: b.i.length / 3, verts: v.length / 11, nan, far, badMat, dark, rMax: +rMax.toFixed(2), rMin: +rMin.toFixed(2), yMax: +yAbs.toFixed(2), hub, hash: h, stack: b.stack.length, bad, badColor: b.badColor || 0, badNormal: b.badNormal || 0 };
}

// Moller-Trumbore + AABB 预筛（与 station-ring-check 同一套）
function rayHits(b, p0, p1, eps = 2e-4) {
  const lo = [Math.min(p0[0], p1[0]), Math.min(p0[1], p1[1]), Math.min(p0[2], p1[2])];
  const hi = [Math.max(p0[0], p1[0]), Math.max(p0[1], p1[1]), Math.max(p0[2], p1[2])];
  const d = [p1[0] - p0[0], p1[1] - p0[1], p1[2] - p0[2]];
  const v = b.v, idx = b.i;
  const ts = [];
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
    if (tt > eps && tt < 1 - eps) ts.push(tt);
  }
  return ts;
}

const rp = RP();
const H = rp.HALL;
const fmt = (n) => Math.round(n).toLocaleString();

console.log('\n== 环带内部 / THE RING INTERIOR（Round 21）==\n');
const a = buildOne();
const b2 = buildOne();
const s = stats(a.b), s2 = stats(b2.b);

// ---------------------------------------------------------------- 1. 预算
console.log('[1] 三角预算');
ok(s.tris >= TRI_MIN, '三角 ' + fmt(s.tris) + ' ≥ ' + fmt(TRI_MIN) + '（不是占位 stub）');
ok(s.tris <= TRI_MAX, '三角 ' + fmt(s.tris) + ' ≤ ' + fmt(TRI_MAX) + '（模块预算）');
ok(s.verts > 0 && s.tris / s.verts < 2.2, '顶点数合理（' + fmt(s.verts) + ' verts）');

// ---------------------------------------------------------------- 2. 包络
console.log('\n[2] 世界包络 / 环带管腔');
ok(s.nan === 0, '无 NaN / 非有限顶点');
ok(s.far === 0, '无越界顶点（|x|,|z| ≤ 4000、|y| ≤ 1200）');
// Round 23：环心观景台的阳台伸到内拱廊口（r=554），所以 rMin 放宽到 553.4；
// 但**只有观景口角度范围、y 4..17.2 附近的顶点**可以低于 560.4（其余仍不许碰内拱廊背墙）。
const LK0 = rp.LOOK;
let inwardBad = 0, inwardCnt = 0;
for (let i = 0; i < a.b.v.length; i += 11) {
  const x = a.b.v[i], y = a.b.v[i + 1], z = a.b.v[i + 2];
  const rr = Math.hypot(x, z);
  if (!(rr < 560.4)) continue;
  inwardCnt++;
  const ang = Math.atan2(z, x);
  const inAngle = rp.HALLS.some((h) => Math.abs(((ang - h.lookA + Math.PI * 3) % (Math.PI * 2)) - Math.PI) < h.lookHalf + 0.02);
  if (!inAngle || y < LK0.y0 - 1.6 || y > LK0.y1 + 1.6) inwardBad++;
}
ok(s.rMin >= 553.4, '最小半径 ' + s.rMin + ' ≥ 553.4（观景阳台到内拱廊口 554）');
ok(inwardBad === 0, '低于 560.4 的顶点只出现在观景口范围内（' + inwardCnt + ' 个，越界 ' + inwardBad + '）');
ok(s.rMax <= 643.4, '最大半径 ' + s.rMax + ' ≤ 643.4（不碰外舷窗凹龛背板）');
ok(s.yMax <= 36, '|y| ' + s.yMax + ' ≤ 36（在环带管腔 ±37 内）');
ok(s.hub === 0, 'hub 腔 r < 420 内 0 顶点（实际 ' + s.hub + '）');

// ---------------------------------------------------------------- 3. 卫生
console.log('\n[3] 材质 / 法线');
ok(s.badMat === 0, '材质 [emissive, gloss] 区间合法（异常 ' + s.badMat + '）');
ok(s.dark === 0, '没有 emissive < 0.015 的死黑面（' + s.dark + ' 个）');
ok(s.bad === 0 && s.badColor === 0 && s.badNormal === 0, '无 NaN 顶点 / 坏颜色 / 退化法线（' + s.bad + '/' + s.badColor + '/' + s.badNormal + '）');
ok(s.stack === 1, '矩阵 push/pop 配对（栈深 ' + s.stack + '）');

// ---------------------------------------------------------------- 4. 灯光 / billboard
console.log('\n[4] 灯光 / 光斑');
ok(a.ctx.points.length <= 8, '点光 ' + a.ctx.points.length + ' ≤ 8');
let badLight = 0;
for (const q of a.ctx.points) {
  if (!Array.isArray(q.p) || !q.p.every(Number.isFinite) || !q.col.every(Number.isFinite)) badLight++;
  else if (!(q.range >= 150 && q.range <= 400)) badLight++;
  else if (!(q.int > 0 && q.int <= 2)) badLight++;
}
ok(badLight === 0, '点光参数合理（range 150..400 / 0 < int ≤ 2；异常 ' + badLight + '）');
ok(a.ctx.points.length >= 4, '两座厅都真的有灯（' + a.ctx.points.length + ' 盏）');
ok(a.ctx.lanterns.length <= 24, '静态 billboard ' + a.ctx.lanterns.length + ' ≤ 24');
let badLan = 0;
for (const l of a.ctx.lanterns) {
  if (!Array.isArray(l.p) || !l.p.every(Number.isFinite)) badLan++;
  else if (!(l.size > 0 && l.size < 400) || !(l.shape >= 0 && l.shape <= 6)) badLan++;
}
ok(badLan === 0, '静态 billboard 参数合理（异常 ' + badLan + '）');

// ---------------------------------------------------------------- 5. 确定性
console.log('\n[5] 确定性');
let floatDiff = 0;
if (a.b.v.length !== b2.b.v.length) floatDiff = -1;
else for (let i = 0; i < a.b.v.length; i++) if (a.b.v[i] !== b2.b.v[i]) { floatDiff++; break; }
ok(a.b.v.length === b2.b.v.length, '顶点数确定（' + fmt(a.b.v.length / 11) + '）');
ok(floatDiff === 0, '两次构建逐 float 相同');
ok(s.hash === s2.hash, 'FNV 顶点哈希相同（' + s.hash + '）');

// ---------------------------------------------------------------- 6. 门洞契约 / 月台同高
console.log('\n[6] 门洞契约');
const DR = { r0: H.doorR0, r1: H.doorR1, y0: H.doorY0, y1: H.doorY1 };
ok(DR.r0 > R_IN + 3 && DR.r1 < R_OUT - 3, '门洞径向 ' + DR.r0 + '..' + DR.r1 + ' 落在隧道切面内');
ok(DR.y0 > -ST.ringH / 2 + 2 && DR.y1 < ST.ringH / 2 - 2, '门洞高度 ' + DR.y0 + '..' + DR.y1 + ' 落在切面内');
const PLATFORM_TOP = -PORT_HH + 4.6 + 4.4 / 2;   // station-ring 隧道两侧装卸月台顶面 = −19.2
ok(Math.abs(H.yFloor - PLATFORM_TOP) < 1e-6, '厅地面 ' + H.yFloor + ' = 隧道装卸月台顶面 ' + PLATFORM_TOP);
ok(DR.y0 === H.yFloor, '门洞下沿 = 厅地面（没有悬空门槛）');
ok(H.rIn > 560.5, '厅内墙 ' + H.rIn + ' > 内拱廊背墙 560.5');
ok(H.rOut < 643.4, '厅外墙 ' + H.rOut + ' < 外舷窗凹龛背板 643.4');

// ---------------------------------------------------------------- 7. 合并汤：门洞是真开口 + 不挡港口
console.log('\n[7] 合并汤（stationRing + ringInterior）');
const c = buildCombined();
const dirOf = (h) => (h.aFar > h.aDoor ? 1 : -1);
let doorRayFail = 0, doorRayRes = [];
for (const h of rp.HALLS) {
  const dir = dirOf(h);
  const rc = (DR.r0 + DR.r1) / 2;
  for (const [dy, drr] of [[0, -1.5], [0, 0], [0, 1.5]]) {
    const p0 = hallPoint(h, 0, 0, 0);
    void p0;
    const A = h.aDoor;
    const a0 = A - dir * (0.9 * Math.PI / 180), a1 = A + dir * (0.9 * Math.PI / 180);
    const y = (DR.y0 + DR.y1) / 2 + dy;
    const r = rc + drr;
    const hits = rayHits(c.b, [Math.cos(a0) * r, y, Math.sin(a0) * r], [Math.cos(a1) * r, y, Math.sin(a1) * r]).length;
    if (hits > 0) doorRayFail++;
    doorRayRes.push(h.key + ':' + hits);
  }
}
ok(doorRayFail === 0, '两座厅 × 3 条穿门射线 0 命中（' + doorRayRes.join(' ') + '）');
// 对照：门洞以上 / 门洞径向以内的射线必须撞到实墙
let ctrlBad = 0;
for (const h of rp.HALLS) {
  const dir = dirOf(h);
  const a0 = h.aDoor - dir * (0.9 * Math.PI / 180), a1 = h.aDoor + dir * (0.9 * Math.PI / 180);
  for (const [r, y] of [[(DR.r0 + DR.r1) / 2, DR.y1 + 6], [(DR.r0 + DR.r1) / 2, 0], [DR.r0 - 8, (DR.y0 + DR.y1) / 2]]) {
    const hits = rayHits(c.b, [Math.cos(a0) * r, y, Math.sin(a0) * r], [Math.cos(a1) * r, y, Math.sin(a1) * r]).length;
    if (hits === 0) ctrlBad++;
  }
}
ok(ctrlBad === 0, '门洞上 / 门洞旁的对照射线都命中实墙（异常 ' + ctrlBad + '）');
// 对接港中央通道：station-ring 的 5 条穿港射线打到 ringInterior 上也必须 0 命中
const zFar = -(R_OUT) - 220, zDeep = -470;
let portFail = 0, portRes = [];
for (const [name, x, y] of [['centre', 0, 0], ['left', -22, 0], ['right', 22, 0], ['high', 0, 16], ['low', 0, -16]]) {
  const h = rayHits(c.b, [x, y, zFar], [x, y, zDeep]).length;
  if (h > 0) portFail++;
  portRes.push(name + ':' + h);
}
ok(portFail === 0, '对接港 5 条中央通道射线 0 命中（' + portRes.join(' ') + '）');

// ---------------------------------------------------------------- 8. 主厅空腔是空的
console.log('\n[8] 主厅空腔');
let cavFail = 0, cavRes = [];
for (const h of rp.HALLS) {
  // 射线避开陈设（龙门吊横梁 y=-3 / 吊灯 y≈9.2+），走净空高度
  for (const [t0, y] of [[0.25, 4], [0.5, 16], [0.72, 4]]) {
    const p0 = hallPoint(h, t0, 601.5, y);
    const p1 = hallPoint(h, t0 + 0.08, 601.5, y);
    const hits = rayHits(a.b, p0, p1).length;
    if (hits > 0) cavFail++;
    cavRes.push(h.key + '@' + t0 + ':' + hits);
  }
}
ok(cavFail === 0, '厅内 6 条纵向射线 0 命中（' + cavRes.join(' ') + '）');

// ---------------------------------------------------------------- 8b. 后街（Round 22）
console.log('\n[8b] 后街 / THE BACK STREETS');
const B3 = rp.BACK;
// 星门是真通道：厅内 → 后街，穿过星门洞 0 命中；门洞上方对照射线命中实墙
let gateFail = 0, gateRes = [];
for (const h of rp.HALLS) {
  const dir = dirOf(h);
  const a0 = h.aFar - dir * (1.0 * Math.PI / 180);
  const a1 = h.backA0 + dir * ((B3.wallT + 5.0) / 600);
  for (const [r, y] of [[601, -8], [595, -8], [607, -16]]) {
    const hits = rayHits(c.b, [Math.cos(a0) * r, y, Math.sin(a0) * r], [Math.cos(a1) * r, y, Math.sin(a1) * r]).length;
    if (hits > 0) gateFail++;
    gateRes.push(h.key + ':' + hits);
  }
}
ok(gateFail === 0, '两座厅 × 3 条穿星门射线 0 命中（' + gateRes.join(' ') + '）');
let gateCtrl = 0;
for (const h of rp.HALLS) {
  const dir = dirOf(h);
  const a0 = h.aFar - dir * (1.0 * Math.PI / 180);
  const a1 = h.backA0 + dir * ((B3.wallT + 5.0) / 600);
  for (const [r, y] of [[601, 2.5], [580, -8]]) {
    const hits = rayHits(c.b, [Math.cos(a0) * r, y, Math.sin(a0) * r], [Math.cos(a1) * r, y, Math.sin(a1) * r]).length;
    if (hits === 0) gateCtrl++;
  }
}
ok(gateCtrl === 0, '星门上方 / 星门旁的对照射线都命中实墙（异常 ' + gateCtrl + '）');
// 后街空腔
let backFail = 0, backRes = [];
for (const h of rp.HALLS) {
  for (const [u0, r, y] of [[0.30, 605, 2], [0.62, 597, 2], [0.14, 601, -9]]) {
    const p0 = [Math.cos(backAngle(h, u0)) * r, y, Math.sin(backAngle(h, u0)) * r];
    const p1 = [Math.cos(backAngle(h, u0 + 0.08)) * r, y, Math.sin(backAngle(h, u0 + 0.08)) * r];
    const hits = rayHits(a.b, p0, p1).length;
    if (hits > 0) backFail++;
    backRes.push(h.key + '@' + u0 + ':' + hits);
  }
}
ok(backFail === 0, '后街 6 条纵向射线 0 命中（' + backRes.join(' ') + '）');
// 后街截面在环带管腔里
ok(B3.rIn >= 560.4 && B3.rOut <= 643.4, '后街截面 r ' + B3.rIn + '..' + B3.rOut + ' 在 560.4..643.4 内');
ok(B3.yCeil <= 36 && B3.yFloor >= -36, '后街高度 ' + B3.yFloor + '..' + B3.yCeil + ' 在环带管腔 ±36 内');

// ---------------------------------------------------------------- 8d. 环心观景台（Round 23）
console.log('\n[8d] 环心观景台 / THE HUB LOOKOUTS');
const LK = rp.LOOK;
// 从厅内（r=575）穿过观景口望到 hub 侧（r=540）：0 命中（洞是真开的）
let lookFail = 0, lookRes = [];
for (const h of rp.HALLS) {
  for (const y of [LK.y0 + 2, (LK.y0 + LK.y1) / 2, LK.y1 - 2]) {
    const a = h.lookA;
    const p0 = [Math.cos(a) * 575, y, Math.sin(a) * 575];
    const p1 = [Math.cos(a) * 540, y, Math.sin(a) * 540];
    const hits = rayHits(c.b, p0, p1).length;
    if (hits > 0) lookFail++;
    lookRes.push(h.key + '@' + y.toFixed(1) + ':' + hits);
  }
}
ok(lookFail === 0, '两座厅 × 3 条穿观景口射线 0 命中（' + lookRes.join(' ') + '）');
// 对照：观景口上方 / 观景口角度外的同高度射线必须命中实墙
let lookCtrl = 0;
for (const h of rp.HALLS) {
  for (const [a, y] of [[h.lookA, LK.y1 + 4], [h.lookA + h.lookHalf * 2.2, (LK.y0 + LK.y1) / 2]]) {
    const p0 = [Math.cos(a) * 575, y, Math.sin(a) * 575];
    const p1 = [Math.cos(a) * 540, y, Math.sin(a) * 540];
    if (rayHits(c.b, p0, p1).length === 0) lookCtrl++;
  }
}
ok(lookCtrl === 0, '观景口上方 / 角度外的对照射线都命中实墙（异常 ' + lookCtrl + '）');
// 阳台是实的：从阳台上方向下打射线必须落在 y≈4 的板面上
let deckBad = 0, deckRes = [];
for (const h of rp.HALLS) {
  const aAng = h.lookA + 3 / 600;
  const hits = rayHits(a.b, [Math.cos(aAng) * 556, 9, Math.sin(aAng) * 556], [Math.cos(aAng) * 556, 1, Math.sin(aAng) * 556]);
  if (!hits.length) deckBad++;
  deckRes.push(h.key + ':' + hits.length);
}
ok(deckBad === 0, '观景台阳台板命中（' + deckRes.join(' ') + '）');

// ---------------------------------------------------------------- 8c. 室内浮尘（动态 billboard）
console.log('\n[8c] 室内浮尘');
const dust = (a.ctx.bbDyn || []).filter((s) => s && s.name === 'ringDust');
ok(dust.length === 1, 'ctx.bbDyn 里有 1 个 ringDust 系统（实际 ' + dust.length + '）');
let moteCount = 0, moteBad = 0;
if (dust.length === 1) {
  ok(!!dust[0].additive && typeof dust[0].fill === 'function', 'ringDust additive + fill 合法');
  const sink = { count: 0, add(x, y, z, sz, rot, al, shape, col) {
    this.count++;
    if (![x, y, z, sz, al].every(Number.isFinite) || sz <= 0 || al < 0 || al > 1) moteBad++;
    if (!Array.isArray(col) || !col.every(Number.isFinite)) moteBad++;
  } };
  dust[0].fill(12.3, sink);
  moteCount = sink.count;
}
ok(moteCount >= 200 && moteCount <= 900, '浮尘数量 ' + moteCount + ' ∈ [200, 900]');
ok(moteBad === 0, '浮尘位置/大小/透明度/颜色全部有限（异常 ' + moteBad + '）');

// ---------------------------------------------------------------- report
console.log('\nreport', JSON.stringify({
  tris: s.tris, verts: s.verts, rMin: s.rMin, rMax: s.rMax, yMax: s.yMax,
  lights: a.ctx.points.length, lanterns: a.ctx.lanterns.length,
  halls: rp.HALLS.map((h) => h.key), door: DR,
  backStreet: { r: [B3.rIn, B3.rOut], y: [B3.yFloor, B3.yCeil] },
  lookout: { halfArcDeg: +(LK.halfArc / 600 * 180 / Math.PI).toFixed(2), y: [LK.y0, LK.y1], r: [LK.rMouth, LK.rWall] },
  motes: moteCount,
  deterministic: s.hash === s2.hash && floatDiff === 0,
}, null, 1));

if (fails.length) {
  console.log('\nFAIL\n - ' + fails.join('\n - '));
  process.exit(1);
}
console.log('\nPASS  ring-interior: ' + fmt(s.tris) + ' tris · 2 座厅 + 2 条后街（' + rp.HALLS.map((h) => h.key).join(' / ') +
  '）· 门洞/星门真开口 · 厅内/后街空腔 0 命中 · ' + a.ctx.points.length + ' 点光 · ' + a.ctx.lanterns.length + ' billboard · ' +
  moteCount + ' 浮尘 · deterministic');
