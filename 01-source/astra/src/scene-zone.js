// scene-zone.js — R26：把「相机在哪」翻译成场景分区（从 audio.js 的 _weights/_pickZone 抽出来）。
//
// 为什么单独成文件：R26 起 ASTRA 的程序化环境音不再使用，改放真实音源渲染的场景配乐。
// 配乐只需要「当前在哪个分区」来做选曲，不需要整套合成器；把判定抽成纯函数后，
// 成品里就不带 audio.js 的合成层了（audio.js 保留在源码里供历史对照，不再被打包）。
//
// 判定口径与 R18–R25 的 audio.js 完全一致（同一条 SDF / 同一组阈值），
// tools/audio-check.mjs 会拿 52 个观景点 + 随机点跟旧实现逐点比对，防止选曲位置漂移。
import { ALL_ROOMS, roomEntry, gpt, ppt, GAL, PROM } from './interiors-plan.js';
import { ST } from './layout.js';
import { hallLocal, audioBoxes } from './ring-interior-plan.js';

const clamp01 = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);
function falloff(d, inner, outer) {
  if (d <= inner) return 1;
  if (d >= outer) return 0;
  const t = (d - inner) / (outer - inner);
  return 1 - t * t * (3 - 2 * t);
}
const dist3 = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
function segDist(p, a, b) {
  const ab = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
  const ap = [p[0] - a[0], p[1] - a[1], p[2] - a[2]];
  const len2 = ab[0] * ab[0] + ab[1] * ab[1] + ab[2] * ab[2] || 1;
  const t = clamp01((ap[0] * ab[0] + ap[1] * ab[1] + ap[2] * ab[2]) / len2);
  return Math.hypot(p[0] - (a[0] + ab[0] * t), p[1] - (a[1] + ab[1] * t), p[2] - (a[2] + ab[2] * t));
}

// 分区锚点（单一事实源：layout / interiors-plan）
const DOME_C = [0, ST.domeY, 0];
const DOME_R = ST.domeR;
const RING_R = ST.ringR;
const RING_OUTER = ST.ringR + ST.ringW / 2;
const GAL_BRIDGE = [gpt(-GAL.bridgeHalfX, GAL.y, 0), gpt(GAL.bridgeHalfX, GAL.y, 0)];
const PROM_BRIDGE = [ppt(-PROM.bridgeHalfX, PROM.y, 0), ppt(PROM.bridgeHalfX, PROM.y, 0)];

// 八间房：中心 + 房间局部坐标系的逆变换（盒子 SDF 判定，不用球）
const ROOMS = ALL_ROOMS.map((raw) => {
  const R = roomEntry(raw.key);
  const m = R.frame();
  return {
    key: raw.key, name: raw.name, venue: R.venue,
    center: R.toWorld([0, 8, 13]),
    origin: [m[12], m[13], m[14]],
    ax: [m[0], m[1], m[2]], ay: [m[4], m[5], m[6]], az: [m[8], m[9], m[10]],
    hx: 21, y0: -1.5, y1: 19, z0: -0.5, z1: 27,
  };
});
const HALLS = { list: audioBoxes() };

function roomLocal(r, p) {
  const dx = p[0] - r.origin[0], dy = p[1] - r.origin[1], dz = p[2] - r.origin[2];
  return [
    dx * r.ax[0] + dy * r.ax[1] + dz * r.ax[2],
    dx * r.ay[0] + dy * r.ay[1] + dz * r.ay[2],
    dx * r.az[0] + dy * r.az[1] + dz * r.az[2],
  ];
}

// 区域权重（0..1，互不归一）：interior 是「进入室内」的程度，其余是各自的空间氛围
export function sceneWeights(p) {
  const w = { space: 0, ring: 0, dock: 0, hub: 0, galleryBridge: 0, promBridge: 0, interior: 0, bridge: 0, rim: 0, roomKey: null };

  // 室内：最近的那间房（盒内 1、盒外 12 m 衰减到 0）
  let best = 1e9, key = null;
  for (const r of ROOMS) {
    const l = roomLocal(r, p);
    const dOut = Math.hypot(
      Math.max(Math.abs(l[0]) - r.hx, 0),
      Math.max(l[1] - r.y1, r.y0 - l[1], 0),
      Math.max(l[2] - r.z1, r.z0 - l[2], 0),
    );
    if (dOut < best) { best = dOut; key = r.key; }
  }
  let interior = falloff(best, 0, 12), roomKey = key;

  // 环带内部两座站厅 + 后街 + 店铺（R21/R22/R25 的盒子，沿环向）
  let hallW = 0, hallKey = null;
  for (const h of HALLS.list) {
    const [dArc, r, y] = hallLocal(h, p);
    const dOut = Math.hypot(
      Math.max(Math.abs(dArc) - h.halfArc, 0),
      Math.max(r - h.rOut, h.yFloor - y, y - h.yCeil, 0),
      Math.max(h.rIn - r, 0),
    );
    const v = falloff(dOut, 0, 12) * falloff(r, RING_OUTER, RING_OUTER + 1.2);
    if (v > hallW) { hallW = v; hallKey = h.key; }
  }
  if (hallW > interior) { interior = hallW; roomKey = hallKey; }

  // 环心观景台（只认 kind === 'look' 的盒子）
  let rim = 0;
  for (const h of HALLS.list) {
    if (h.kind !== 'look') continue;
    const [dArc, r, y] = hallLocal(h, p);
    const dOut = Math.hypot(
      Math.max(Math.abs(dArc) - h.halfArc, 0),
      Math.max(r - h.rOut, h.rIn - r, 0),
      Math.max(h.yFloor - y, y - h.yCeil, 0),
    );
    const v = falloff(dOut, 0, 2.5);
    if (v > rim) rim = v;
  }
  w.rim = rim;

  // 穹顶：球心 112 m 内为 1
  const dome = falloff(dist3(p, DOME_C), DOME_R - 20, DOME_R + 20);
  if (dome > interior) { interior = dome; roomKey = 'dome'; }
  w.interior = interior;
  w.roomKey = roomKey;

  // 两条廊桥（桥面 ±20 m 高度内、离中线 16 m 内为 1）
  const onBridge = (seg) => {
    if (Math.abs(p[1] - seg[0][1]) > 20) return 0;
    return falloff(segDist(p, seg[0], seg[1]), 16, 44);
  };
  w.galleryBridge = onBridge(GAL_BRIDGE);
  w.promBridge = onBridge(PROM_BRIDGE);
  w.bridge = Math.max(w.galleryBridge, w.promBridge);

  const ex = 1 - interior;
  w.galleryBridge *= ex;
  w.promBridge *= ex;
  w.bridge *= ex;

  // 对接港（沿 −Z 轴向、离开环带平面之后才听得到）
  const dockA = -p[2] - RING_R;
  const dockRho = Math.hypot(p[0], p[1] + 20);
  let dockAf = clamp01((dockA - 30) / 110);
  dockAf = dockAf * dockAf * (3 - 2 * dockAf);
  w.dock = falloff(dockRho, 150, 265) * dockAf * ex;
  // 脊柱（中央塔）
  const rxy = Math.hypot(p[0], p[2]);
  w.hub = falloff(rxy, 200, 330) * falloff(Math.abs(p[1] - 60), 380, 620) * ex;
  // 环带（到半径 ringR、y=0 的圆环距离）
  w.ring = falloff(Math.hypot(rxy - RING_R, p[1]), 130, 265) * ex;

  const ext = Math.max(w.interior, w.bridge, w.dock, w.hub, w.ring);
  w.space = clamp01(1 - ext);
  return w;
}

export function pickZone(w) {
  if (w.interior >= 0.35) return w.roomKey || 'space';
  let best = 0, zone = 'space';
  for (const k of ['galleryBridge', 'promBridge', 'dock', 'hub', 'ring']) {
    if (w[k] > best) { best = w[k]; zone = k; }
  }
  return best >= 0.45 ? zone : 'space';
}

// 体检 / 配乐共用：只按坐标算分区（不需要跑帧）
export function classifyZone(pos) {
  const weights = sceneWeights(pos);
  return { zone: pickZone(weights), weights };
}
