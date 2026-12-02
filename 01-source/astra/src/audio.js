// [R26 退役] 程序化环境音 R26 起不再被打包（被真实音源场景配乐替代）。保留此文件供历史对照；
// 分区判定已抽到 scene-zone.js，体检见 tools/audio-check.mjs。
// audio.js — ASTRA 第十八轮：程序化环境音（No audio files · everything synthesised）
//            第十九轮：低频"去发动机味"（用户戴耳机听过后反馈背景音像发动机在转）
//
// 为什么是"声音导演"而不是"一张循环底噪"：
//   这个世界有太空（虚空 / 星云 / 星座鲸）、环站结构（环带 / 脊柱 / 对接港）、以及十二处可进入的
//   室内（两条长廊 + 八间房 + Round 21 环带内部的两座站厅）。用一整条音量不变的底噪会把这几种
//   空间压成一种。所以每帧把**相机位置**翻译成一组区域权重（space / ring / dock / hub / dome /
//   两条廊桥 / 八间房 / 环带主厅 / 环带内街），权重再去驱动
//   固定几层合成器的增益 + 混响干湿 + 偶发点声的调度 —— 飞进穹顶会听到混响突然变长、走进水月宫
//   会听到水声与水滴、走进环带主厅会听见厅里的暖垫和远处钟声、飞在环带外只剩低频 drone 和很远的金属 ping。
//
// 约束（不许破）：
//   · 零依赖、零音频文件：只用 WebAudio 现场合成；构建后仍不请求任何外部资源。
//   · 只有用户手势后启动（startExperience 里调 start()），不碰自动播放策略。
//   · 静音只是把 master 拉到 0，不销毁节点；状态存 localStorage['astra.audio.v1']。
//   · 可测：__astra.audio() 暴露 zone / weights / levels，供 tools/audio-check.mjs 断言。
//
// 音量纪律：单层增益 0.01–0.09，master 0.5，进 L1 限幅；任何时刻都不会"炸"。
//
// 2026-11-29 第十九轮 · 去"发动机声"：第一版只做了仪器验收，用户戴耳机一听就指出背景有发动机味。
// 根因不在音量，在低频层的**波形与音程**：
//   ① 次低频是 27.5 / 41.2 / 55 三个正弦，41.2 与另外两个差 13.8 Hz，拍频落在"粗糙度"区间，
//      听感就是发动机怠速的突突；② drone 在 55/110 上用 triangle、hum 在 65.4/98 上用 triangle 且叠了
//      140 Hz Q3.2 的窄带噪声 —— 奇次谐波（165/275/330 Hz）+ 一条窄机械噪声带，正是发电机 / 空调外机的
//      频谱配方；③ 所有层都硬接在正中、幅度恒定，像一台恒速机器。
// 修法：低频段一律 sine（没有奇次谐波）；去掉会打拍的三音程；去掉 140 Hz 窄带，换成 Q0.45 的宽噪声带；
// 每个音挂一条 20–50 s 的独立慢呼吸 + 极慢失谐漂移 + 每层慢速声像漂移 —— 低音自己涨落、从中间散开。
// 层名（sub / drone / air / hum / pad / tex）与 L 表的量级都不变：audio-check 的契约不动。
//
// 2026-12-02 第二十四轮 · 复听包 + 环心观景台的长混响：
//   ① 新增 tools/audio-render.mjs：把真实合成图离线渲染成 WAV（22 段），让"声音"第一次可以被人耳复听；
//      同一套指标（20–120 Hz 能量占比 / 频谱质心 / 包络快起伏）也给 audio-check 补了"比例"断言——
//      第十九轮只钉住了波形配方，没人量过"低频占比"，这次补上（ringHall 4.7% / 八间房 4.5–8.7%，
//      内街 31–42% 是它本来就低沉的 F 和弦，不是发动机）。
//   ② 环心观景台（r 554..562.5，探进内拱廊）：新增 rim 权重，把 6.5 s 长混响顶上来、2.1 s 短混响让位、
//      漏一点星际风——"从厅里走到环心边"的换空间感。空间总湿度不变（≈3.7 → 3.8），只换尾巴。

import { ALL_ROOMS, roomEntry, gpt, ppt, GAL, PROM } from './interiors-plan.js';
import { ST } from './layout.js';
// Round 21：环带内部两座可飞入的站厅（主厅 / 内街）。几何与观景点的唯一真值在
// ring-interior-plan.js —— 本文件只读 RP() / hallLocal()，不复制一套尺寸。
import { RP, hallLocal, audioBoxes } from './ring-interior-plan.js';

const midiToHz = (m) => 440 * Math.pow(2, (m - 69) / 12);
const clamp01 = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);
const dist3 = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);

// 1 = 中心，0 = 完全在外（smoothstep 反向）
function falloff(d, inner, outer) {
  if (d <= inner) return 1;
  if (d >= outer) return 0;
  const t = (d - inner) / (outer - inner);
  return 1 - t * t * (3 - 2 * t);
}

// 点到线段（3D）距离
function segDist(p, a, b) {
  const ab = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
  const ap = [p[0] - a[0], p[1] - a[1], p[2] - a[2]];
  const len2 = ab[0] * ab[0] + ab[1] * ab[1] + ab[2] * ab[2] || 1;
  const t = clamp01((ap[0] * ab[0] + ap[1] * ab[1] + ap[2] * ab[2]) / len2);
  return Math.hypot(p[0] - (a[0] + ab[0] * t), p[1] - (a[1] + ab[1] * t), p[2] - (a[2] + ab[2] * t));
}

// ---------------------------------------------------------------- 分区锚点（单一事实源：layout / interiors-plan）
const DOME_C = [0, ST.domeY, 0];
const DOME_R = ST.domeR;
const RING_R = ST.ringR;

// 两条廊桥的中线段（桥面 = venue.y；局部 u 沿桥 ±bridgeHalfX，v=0 是桥中线）
const GAL_BRIDGE = [gpt(-GAL.bridgeHalfX, GAL.y, 0), gpt(GAL.bridgeHalfX, GAL.y, 0)];
// 星海长廊的桥：同一几何、不同方位（ppt = prom 的局部→世界）
const PROM_BRIDGE = [ppt(-PROM.bridgeHalfX, PROM.y, 0), ppt(PROM.bridgeHalfX, PROM.y, 0)];

// 八间房：中心（局部 [0,8,13] = 房间正中、8 m 高）+ 房间局部坐标系的逆变换。
// 用"盒子 SDF"判定是否在室内，而不是一个球：廊桥就在门外 13 m，用球会把站在桥上的人也判成"在房间里"。
const ROOMS = ALL_ROOMS.map((raw) => {
  const R = roomEntry(raw.key);
  const m = R.frame();
  return {
    key: raw.key, name: raw.name, venue: R.venue,
    center: R.toWorld([0, 8, 13]),
    // m 是 m4（列主序）：m[12..14] = 房间门墙中心，m[0..2]/m[4..6]/m[8..10] = 三个轴
    origin: [m[12], m[13], m[14]],
    ax: [m[0], m[1], m[2]], ay: [m[4], m[5], m[6]], az: [m[8], m[9], m[10]],
    // 房间盒（局部）：x ±20、y 0..18、z 0..26；向外留一点点余量
    hx: 21, y0: -1.5, y1: 19, z0: -0.5, z1: 27,
  };
});

// 环带内部的两座站厅（Round 21）：主厅 ringHall（对接港 +X 侧）/ 内街 ringStreet（−X 侧）。
// 它们不是"房间"，是环带管壁里挖出来的大盒子（约 118 m 环向 × 80 m 径向 × 45 m 高），
// 判定用 hallLocal() 给的 [dArc, r, y]（dArc = 相对厅中线的环向弧长，单位 m），
// 再做和八间房同款的盒子 SDF（盒内 1、盒外 12 m 衰减到 0）。
// 注意：厅在整个环带外壳（r = R_OUT = 646）以内，所以 r 超出壳面就不再算"在厅里"——
// 否则掠过环带外表面时会听到厅里的声音（SDF 在 rOut 一侧的 12 m 余量正好落在壳体外面）。
const RING_OUTER = ST.ringR + ST.ringW / 2;
// Round 22：每座厅 + 它后面的后街各一个盒子（后街沿用所属厅的 key，同一套房间声）。
// audioBoxes() 给的是 { key, aMid, halfArc, rIn, rOut, yFloor, yCeil }，判定时逐盒用自己的截面。
const HALLS = { list: audioBoxes() };
// Round 24/25：audioBoxes() 每个盒子带 kind（hall / back / look / room）。
// 环心观景台的换空间权重只认 kind === 'look'（R25 的店铺盒子 rIn 也 < 厅内墙，不能按半径猜）。

// 世界点 → 房间局部坐标（正交基的转置 = 逆旋转）
function roomLocal(r, p) {
  const dx = p[0] - r.origin[0], dy = p[1] - r.origin[1], dz = p[2] - r.origin[2];
  return [
    dx * r.ax[0] + dy * r.ax[1] + dz * r.ax[2],
    dx * r.ay[0] + dy * r.ay[1] + dz * r.ay[2],
    dx * r.az[0] + dy * r.az[1] + dz * r.az[2],
  ];
}

// pad 和弦（MIDI）、pad 低通、材质噪声 [中心频率, Q, 相对增益]、偶发点声 [名字, 最小间隔 s, 最大间隔 s]
const ROOM_SOUND = {
  painter: { chord: [60, 64, 67, 71], padCut: 1450, tex: [2200, 1.8, 0.9], shots: [['bird', 6, 16]] },
  tearoom: { chord: [53, 57, 60, 64], padCut: 1050, tex: [900, 0.9, 0.8], shots: [['porcelain', 9, 22]] },
  atelier: { chord: [55, 59, 62, 66], padCut: 1600, tex: [3100, 2.4, 0.9], shots: [['glass', 8, 20]] },
  study: { chord: [50, 57, 62, 66], padCut: 1200, tex: [1600, 1.4, 0.85], shots: [['page', 7, 18]] },
  astral: { chord: [45, 52, 57, 60], padCut: 900, tex: [700, 1.1, 1.0], shots: [['ember', 2, 6], ['tick', 5, 14]] },
  prism: { chord: [48, 55, 60, 64], padCut: 1300, tex: [500, 0.7, 1.0], shots: [['wave', 10, 24], ['drip', 5, 13]] },
  bloom: { chord: [55, 59, 62, 67], padCut: 1800, tex: [2600, 1.6, 0.95], shots: [['bird', 5, 14], ['drip', 12, 30]] },
  aqua: { chord: [50, 54, 57, 62], padCut: 1000, tex: [420, 0.6, 1.1], shots: [['drip', 2.5, 7], ['splash', 9, 22]] },
  // Round 21：环带内部两座站厅。和八间房同一规格（_cfgFor 的 isRoom 分支：pad 0.05 + 短混响）。
  // 主厅是"大空间的暖垫"：F 大调加九（F/A/C/G），低通 1150 Hz 偏暖，材质噪声走中频人声带，
  // 偶发一声很远的钟。低频层一律不动（A2 的"去发动机味"断言盯着 0.5–500 Hz 的波形与 Q）。
  ringHall: { chord: [53, 57, 60, 67], padCut: 1150, tex: [1400, 1.1, 0.85], shots: [['chime', 13, 32]] },
  // 内街是货运内街：pad 更低更暗（F2/C3/F3/C4，低通 700 Hz），但仍然是 sine 垫；
  // 材质噪声取**宽**一点的低频带（Q1.0 ≤ 1.5，不做窄带机械噪声），偶发起重机的金属闷响。
  ringStreet: { chord: [41, 48, 53, 60], padCut: 700, tex: [260, 1.0, 0.9], shots: [['clank', 14, 34]] },
  // Round 25：环带内街的 8 间店铺（后街内侧的门后小房间）——每间一套"房间声"，
  // 让"走进去"和"走在街上"听得出差别；量级沿用八间房（pad 0.05 + 短混响）。
  shopBook:   { chord: [53, 57, 60, 64], padCut: 1350, tex: [2100, 1.5, 0.80], shots: [['page', 6, 16]] },
  shopCafe:   { chord: [55, 59, 62, 67], padCut: 1250, tex: [1100, 0.9, 0.95], shots: [['porcelain', 7, 18], ['glass', 11, 26]] },
  shopClock:  { chord: [48, 55, 60, 64], padCut: 1300, tex: [2500, 2.0, 0.70], shots: [['tick', 3, 9]] },
  shopBloom:  { chord: [55, 59, 62, 67], padCut: 1750, tex: [2600, 1.6, 0.90], shots: [['bird', 5, 14], ['drip', 12, 28]] },
  shopOffice: { chord: [41, 48, 53, 60], padCut: 900,  tex: [520, 1.0, 0.95], shots: [['tick', 6, 16], ['clank', 16, 36]] },
  shopNoodle: { chord: [50, 54, 57, 61], padCut: 1100, tex: [880, 0.8, 1.00], shots: [['porcelain', 6, 16], ['splash', 14, 32]] },
  shopParts:  { chord: [43, 50, 55, 62], padCut: 1000, tex: [720, 1.0, 0.90], shots: [['clank', 10, 26]] },
  shopTailor: { chord: [53, 57, 60, 65], padCut: 1250, tex: [1800, 1.3, 0.85], shots: [['page', 9, 22], ['tick', 7, 18]] },
};

// 房间之外的区域：pad 只给穹顶/廊桥（太空里要的是 drone 不是和弦）
const ZONE_SOUND = {
  space: { chord: [33, 40, 45, 52], padCut: 520, pad: 0.006, tex: [900, 0.6, 0.5], shots: [['whale', 26, 64], ['ping', 34, 78]] },
  ring: { chord: [38, 45, 50, 57], padCut: 620, pad: 0.008, tex: [640, 0.9, 0.6], shots: [['ping', 22, 60], ['whale', 40, 90]] },
  dock: { chord: [33, 40, 47, 52], padCut: 560, pad: 0.008, tex: [300, 1.2, 0.7], shots: [['clank', 12, 34]] },
  hub: { chord: [36, 43, 48, 55], padCut: 700, pad: 0.008, tex: [220, 2.0, 0.6], shots: [['tick', 8, 22]] },
  dome: { chord: [38, 45, 50, 57], padCut: 1400, pad: 0.055, tex: [1200, 0.8, 0.7], shots: [['chime', 5, 14]] },
  galleryBridge: { chord: [45, 52, 57, 64], padCut: 900, pad: 0.011, tex: [1500, 1.2, 0.7], shots: [['chime', 16, 40]] },
  promBridge: { chord: [43, 50, 55, 62], padCut: 1000, pad: 0.011, tex: [1800, 1.4, 0.7], shots: [['chime', 11, 30], ['ping', 30, 70]] },
};

const Q_KEY = 'astra.audio.v1';

// 总电平：所有层（含点声）统一乘这个数再进 master。2026-11-29 实测（穹顶中庭，Analyser RMS）
// LEVEL=1 时只有 -43 dBFS RMS（太轻，像捂着耳朵）；×4 后约 -31 dBFS RMS / -21 dBFS 峰值，
// 是"戴耳机听得见、不盖过画面"的档位。改它之前先跑 node tools/audio-check.mjs 看 RMS。
const LEVEL = 4;

export class SoundDirector {
  constructor(opts = {}) {
    this.ctx = null;
    this.ready = false;
    this.quiet = !!opts.quiet;     // ?audio=0：强制静音，且不读写用户的"记住静音"设置
    this.muted = this.quiet;
    this.zone = 'space';
    this.roomKey = null;
    this.weights = { space: 1, ring: 0, dock: 0, hub: 0, bridge: 0, interior: 0 };
    this.levels = {};
    this._gainAcc = 0;
    this._shotAt = 0;
    this._shotCfg = null;
    this._zoneCfg = ZONE_SOUND.space;
    this._pos = [0, 0, 0];
    this._masterTarget = 0;
    this.wet = { space: 0, room: 0 };
  }

  // ---------------------------------------------------------------- 生命周期
  start() {
    if (this.ctx) { this._unmuteIfNeeded(); return true; }
    const AC = typeof window !== 'undefined' && (window.AudioContext || window.webkitAudioContext);
    if (!AC) return false;
    let ctx;
    try { ctx = new AC(); } catch (e) { return false; }
    this.ctx = ctx;
    const now = ctx.currentTime;

    // 恢复上次的"记住静音"（?audio=0 时不读：那是自动化截图的临时要求，不改用户设置）
    if (!this.quiet) {
      try { if (localStorage.getItem(Q_KEY) === 'off') this.muted = true; } catch (e) { /* 忽略 */ }
    }

    // 总线：master → 限幅 → 扬声器；两条并联混响（太空长 / 室内短）
    this.master = ctx.createGain();
    this.master.gain.value = 0;
    this.masterTarget = this.muted ? 0 : 0.5;
    const lim = ctx.createDynamicsCompressor();
    lim.threshold.value = -14; lim.knee.value = 12; lim.ratio.value = 6;
    lim.attack.value = 0.008; lim.release.value = 0.35;
    this.master.connect(lim);
    lim.connect(ctx.destination);

    // 干声 + 两条混响
    const dry = (this.dry = ctx.createGain());
    dry.gain.value = 0.9 * LEVEL;
    dry.connect(this.master);

    this.spaceVerb = ctx.createConvolver();
    this.spaceVerb.buffer = this._impulse(6.5, 2.7);
    this.spaceWet = ctx.createGain();
    this.spaceWet.gain.value = 0.42;
    this.spaceVerb.connect(this.spaceWet);
    this.spaceWet.connect(this.master);
    this.spaceSend = ctx.createGain();
    this.spaceSend.gain.value = 0.5;
    this.spaceSend.connect(this.spaceVerb);

    this.roomVerb = ctx.createConvolver();
    this.roomVerb.buffer = this._impulse(2.1, 3.4);
    this.roomWet = ctx.createGain();
    this.roomWet.gain.value = 0.0;
    this.roomVerb.connect(this.roomWet);
    this.roomWet.connect(this.master);
    this.roomSend = ctx.createGain();
    this.roomSend.gain.value = 0.4;
    this.roomSend.connect(this.roomVerb);

    this._noise = this._noiseBuffer(7);
    this._buildLayers();

    // 淡入 4 s（和标题页那层星光一起亮起来）
    this.master.gain.setValueAtTime(0.0001, now);
    this.master.gain.linearRampToValueAtTime(this.masterTarget, now + 4.0);
    this.ready = true;

    // 从画里坠入 / 刚点亮星海：一层很轻的低频涌起（3 s 后消失，不抢戏）
    this._swell(now + 0.35, 0.055, 3.2);
    this._shotAt = now + 6 + Math.random() * 10;

    // 自动播放策略：?from=easel（从画里坠入）是定时器自动开场的，没有用户手势，AudioContext 会
    // 停在 suspended。这里在**第一次点击/按键**时把它恢复——不这样做，从画里进来的那条主动线会一直没声音。
    this._kick = () => { if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume().catch(() => {}); };
    try {
      window.addEventListener('pointerdown', this._kick);
      window.addEventListener('keydown', this._kick);
    } catch (e) { /* 忽略 */ }
    this._kick();
    return true;
  }

  // 静音（不销毁节点）；persist=true 时写 localStorage
  setMuted(m, persist = true) {
    this.muted = !!m;
    this.masterTarget = this.muted ? 0 : 0.5;
    if (this.ctx && this.master) {
      const now = this.ctx.currentTime;
      this.master.gain.cancelScheduledValues(now);
      this.master.gain.setTargetAtTime(this.masterTarget, now, 0.18);
      if (!this.muted) this._shotAt = now + 2.5;   // 解静音后别立刻砸一个点声
    }
    if (persist) { try { localStorage.setItem(Q_KEY, this.muted ? 'off' : 'on'); } catch (e) { /* 忽略 */ } }
    return !this.muted;
  }

  toggle() { return this.setMuted(!this.muted); }

  _unmuteIfNeeded() {
    // start() 已经在创建节点时读过持久化状态；这里只把当前静音状态重新应用到 master
    this.masterTarget = this.muted ? 0 : 0.5;
    if (this.ctx && this.master) {
      const now = this.ctx.currentTime;
      this.master.gain.setTargetAtTime(this.masterTarget, now, 0.2);
    }
  }

  // ---------------------------------------------------------------- 每帧
  update(dt, pos) {
    if (!this.ready || !pos) return;
    this._pos = pos;
    const w = this._weights(pos);
    this.weights = w;
    // 分区切换用"持续 0.35 s 才换"的防抖，而不是比权重：站在门口来回飘时，
    // 和弦/pad 会不停滑来滑去（听感上像走音）。0.35 s 足够遮住这种抖动，又不会拖慢进门。
    const cand = this._pickZone(w);
    if (cand === this.zone) { this._pending = null; this._pendingT = 0; }
    else {
      if (cand !== this._pending) { this._pending = cand; this._pendingT = 0; }
      this._pendingT += dt;
      if (this._pendingT >= 0.35) {
        this._enterZone(cand, w);
        this.zone = cand;
        this._pending = null; this._pendingT = 0;
      }
    }
    if (this.muted) return;

    this._gainAcc += dt;
    if (this._gainAcc >= 0.1) { this._gainAcc = 0; this._applyGains(w); }
    this._pumpShots();
  }

  // 区域权重（全部 0..1，互不归一：interior 是"进入室内"的程度，其余是各自的空间氛围）
  _weights(p) {
    const w = { space: 0, ring: 0, dock: 0, hub: 0, galleryBridge: 0, promBridge: 0, interior: 0, bridge: 0, rim: 0, roomKey: null };

    // 室内：最近的那间房，按"房间盒子"的 SDF 判定（盒内 1，盒外 12 m 衰减到 0）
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

    // 环带内部的两座站厅（Round 21）：同一套盒子 SDF，只是盒子在环向。
    // hallLocal() → [dArc, r, y]；dOut 是到盒子的距离（盒内 0），盒外 12 m 衰减到 0。
    // 和八间房取 larger，roomKey 跟着走 —— 进了厅就是"在室内"，外面的环带/港口/廊桥声
    // 由下面 ex = 1 - interior 让位（和进房间一个规矩）。
    let hallW = 0, hallKey = null;
    for (const h of HALLS.list) {
      const [dArc, r, y] = hallLocal(h, p);
      const dOut = Math.hypot(
        Math.max(Math.abs(dArc) - h.halfArc, 0),
        Math.max(r - h.rOut, h.yFloor - y, y - h.yCeil, 0),
        Math.max(h.rIn - r, 0),
      );
      // 厅在环带壳体以内：r 越过外表面（646）后的 1.2 m 内淡出到 0
      const v = falloff(dOut, 0, 12) * falloff(r, RING_OUTER, RING_OUTER + 1.2);
      if (v > hallW) { hallW = v; hallKey = h.key; }
    }
    if (hallW > interior) { interior = hallW; roomKey = hallKey; }

    // Round 24 · 环心观景台的声音：这是整站唯一一个"人站在环带里、面前是 1.2 km 环内空腔"的位置。
    // 以前它和厅内听到的是同一套短混响（audioBoxes 的观景台盒子只是让分区判定仍然算"在厅里"）。
    // 这里单独给一个 rim 权重（盒内 1、盒外 2.5 m 衰减到 0）：它只在阳台上 > 0，
    // _applyGains 用它把长混响（spaceVerb，6.5 s）顶上来、厅内短混响（roomVerb，2.1 s）让位，
    // 再漏一点星际风——听感上是"从厅里走到环心边上，空间突然变大"。
    let rim = 0;
    for (const h of HALLS.list) {
      if (h.kind !== 'look') continue;                 // 只认观景台盒子（R25 起用 kind 标记，店铺盒子也是 rIn < 厅内墙）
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

    // 两条廊桥（桥面 ±16 m 高度内、离中线 16 m 内为 1）
    const onBridge = (seg) => {
      if (Math.abs(p[1] - seg[0][1]) > 20) return 0;
      return falloff(segDist(p, seg[0], seg[1]), 16, 44);
    };
    w.galleryBridge = onBridge(GAL_BRIDGE);
    w.promBridge = onBridge(PROM_BRIDGE);
    w.bridge = Math.max(w.galleryBridge, w.promBridge);

    // 对接港（平台 + 舌台 + 导引塔都在这个球里）
    // 进入室内后，外面的结构声全部让位（房间里听到的是房间自己的"签名声"）
    const ex = 1 - interior;
    w.galleryBridge *= ex;
    w.promBridge *= ex;
    w.bridge *= ex;

    // 对接港：不是"离某个点多远"，而是"是否在港口轴线附近"——港在环带 −Z 上，开口朝外。
    // 沿 −Z 的轴向深度 a = (−z − 600)，横向半径 ρ = hypot(x, y+20)。
    const dockA = -p[2] - RING_R;                 // 出环带平面之后的深度（负 = 还在环带内侧）
    const dockRho = Math.hypot(p[0], p[1] + 20); // 到港口轴线的横向距离
    let dockAf = clamp01((dockA - 30) / 110);    // 只有飞出口子才听得到港口（环带本身挡声）
    dockAf = dockAf * dockAf * (3 - 2 * dockAf);
    w.dock = falloff(dockRho, 150, 265) * dockAf * ex;
    // 脊柱（中央塔）：水平半径小、且不要在天顶/配重外太远
    const rxy = Math.hypot(p[0], p[2]);
    w.hub = falloff(rxy, 200, 330) * falloff(Math.abs(p[1] - 60), 380, 620) * ex;
    // 环带：到半径 600、y=0 的圆环（环面）距离
    w.ring = falloff(Math.hypot(rxy - RING_R, p[1]), 130, 265) * ex;

    const ext = Math.max(w.interior, w.bridge, w.dock, w.hub, w.ring);
    w.space = clamp01(1 - ext);
    return w;
  }

  _pickZone(w) {
    if (w.interior >= 0.35) return w.roomKey || 'space';
    let best = 0, zone = 'space';
    for (const k of ['galleryBridge', 'promBridge', 'dock', 'hub', 'ring']) {
      if (w[k] > best) { best = w[k]; zone = k; }
    }
    // 阈值：区域氛围要够明显才切过去，否则留在"太空"这一层（避免远处飞过时乱换）
    return best >= 0.45 ? zone : 'space';
  }

  _cfgFor(zone) {
    if (ROOM_SOUND[zone]) return { ...ROOM_SOUND[zone], pad: 0.05, isRoom: true };
    return ZONE_SOUND[zone] || ZONE_SOUND.space;
  }

  _enterZone(zone, w) {
    const cfg = this._cfgFor(zone);
    this._zoneCfg = cfg;
    const now = this.ctx.currentTime;
    // pad 换和弦 + 换低通：1.0 s 滑过去，不要跳变
    for (let i = 0; i < this.padOscs.length; i++) {
      const m = cfg.chord[i % cfg.chord.length];
      this.padOscs[i].frequency.setTargetAtTime(midiToHz(m), now, 0.9);
    }
    this.padFilter.frequency.setTargetAtTime(cfg.padCut, now, 1.0);
    // 材质噪声：换带通中心/Q
    if (cfg.tex) {
      this.texFilter.frequency.setTargetAtTime(cfg.tex[0], now, 0.9);
      this.texFilter.Q.setTargetAtTime(cfg.tex[1], now, 0.9);
    }
    // 偶发点声重新排期
    this._shotCfg = cfg.shots || [];
    this._shotAt = now + (this._shotCfg.length ? this._shotCfg[0][1] * (0.4 + Math.random() * 0.6) : 30);
  }

  _applyGains(w) {
    const now = this.ctx.currentTime;
    const set = (g, v, tau = 0.45) => { g.gain.setTargetAtTime(v, now, tau); };          // GainNode → 它的 .gain
    const setP = (p, v, tau = 0.45) => { p.setTargetAtTime(v, now, tau); };              // 直接给 AudioParam
    const cfg = this._zoneCfg;
    const padGain = cfg.pad || 0.01;
    const texGain = (cfg.tex && cfg.tex[2] != null ? cfg.tex[2] : 0.8) * 0.028;

    const rim = w.rim || 0;
    const L = (this.levels = {
      sub: 0.046 * (0.22 + 0.78 * w.space) + 0.018 * (w.ring + w.dock + w.hub),
      drone: 0.055 * w.space + 0.03 * w.ring + 0.018 * w.dock,
      // 站在环心观景台上会漏进一点环内空腔的风（很轻：0.018，和"环带外圈上飞"的 0.022 同量级）
      air: 0.032 * w.space + 0.05 * w.bridge + 0.022 * w.ring + 0.018 * rim,
      hum: 0.024 * w.ring + 0.04 * w.dock + 0.03 * w.hub + 0.012 * w.interior,
      pad: padGain * w.interior + 0.012 * w.bridge + (cfg.isRoom ? 0 : padGain * 0.4 * w.ring),
      tex: texGain * w.interior + 0.016 * w.bridge,
    });
    set(this.subGain, L.sub);
    set(this.droneGain, L.drone);
    set(this.airGain, L.air);
    set(this.humGain, L.hum);
    set(this.padGain, L.pad, 0.6);
    set(this.texGain, L.tex, 0.6);
    // 混响干湿：太空里空间混响多、室内换成短混响。
    // Round 24：环心观景台上两者交叉——long 混响 +0.30、短混响 ×0.55，总湿度基本不变但尾巴长了，
    // "从厅里走出去、站在环心边"的空间感就来自这一条（两侧总湿 ≈ 3.8 vs 3.7，不会突然变响）。
    const spaceWet = LEVEL * (0.30 + 0.45 * w.space + 0.12 * (w.ring + w.dock) + 0.30 * rim);
    const roomWet = LEVEL * (0.62 * w.interior * (1 - 0.45 * rim) + 0.16 * w.bridge);
    this.wet = { space: spaceWet, room: roomWet };      // 体检用（stats().wet）
    setP(this.spaceWet.gain, spaceWet, 0.6);
    setP(this.roomWet.gain, roomWet, 0.6);
  }

  // ---------------------------------------------------------------- 偶发点声
  _pumpShots() {
    const now = this.ctx.currentTime;
    if (now < this._shotAt) return;
    const list = this._shotCfg || [];
    if (!list.length) { this._shotAt = now + 20; return; }
    const [name, min, max] = list[Math.floor(Math.random() * list.length)];
    const pan = Math.random() * 1.6 - 0.8;
    this._shot(name, now + 0.04, pan);
    this._shotAt = now + min + Math.random() * Math.max(0.1, max - min);
  }

  _shot(name, t, pan) {
    switch (name) {
      case 'whale': return this._whale(t, pan);
      case 'ping': return this._ping(t, pan);
      case 'chime': return this._bell(t, [74, 77, 79, 81, 84, 86][Math.floor(Math.random() * 6)], 0.05, pan, 3.4);
      case 'glass': return this._bell(t, 88 + Math.floor(Math.random() * 4), 0.035, pan, 1.6);
      case 'porcelain': return this._bell(t, 81 + Math.floor(Math.random() * 5), 0.028, pan, 1.2);
      case 'drip': return this._drip(t, pan);
      case 'bird': return this._bird(t, pan);
      case 'ember': return this._burst(t, { freq: 2400, q: 1.2, dur: 0.03 + Math.random() * 0.05, gain: 0.016, pan });
      case 'page': return this._burst(t, { freq: 1700, q: 1.1, dur: 0.22, gain: 0.02, pan, attack: 0.06 });
      case 'clank': return this._clank(t, pan);
      case 'tick': return this._tick(t, pan);
      case 'wave': return this._wave(t, pan);
      case 'splash': return this._splash(t, pan);
      default: return undefined;
    }
  }

  // ---------------------------------------------------------------- 合成器层
  _buildLayers() {
    const ctx = this.ctx;

    // 每层怎么接出去：干声 / 太空混响 / 室内混响；可选一条极慢的声像漂移（立体声"呼吸"）。
    // 旧版所有层都硬接在正中 → 低频永远钉在脑门中间、一动不动，那也像机器；现在每层自己慢慢左右游。
    const route = (node, { space = 1, room = 0, panHz = 0.017, panDepth = 0 } = {}) => {
      let tail = node;
      if (panDepth > 0.001 && ctx.createStereoPanner) {
        const p = ctx.createStereoPanner();
        this._lfo(p.pan, panHz, panDepth);
        node.connect(p); tail = p;
      }
      tail.connect(this.dry);
      if (space > 0) { const s = ctx.createGain(); s.gain.value = space; tail.connect(s); s.connect(this.spaceSend); }
      if (room > 0) { const r = ctx.createGain(); r.gain.value = room; tail.connect(r); r.connect(this.roomSend); }
      return node;
    };
    // 单个振荡器的慢呼吸：0.02–0.05 Hz（20–50 s 一个周期，比"发动机转速"慢两个数量级）
    const breathe = (g, depth, hz) => { this._lfo(g.gain, hz, depth); return g; };

    // ① 次低频：太空的"重量"。只用 sine —— 27.5 太深很多人听不到，所以留 55 Hz 八度让它在小音箱上也有体感。
    //    旧版是 27.5 / 41.2 / 55 三个正弦：41.2 与另外两个差 13.8 Hz，拍频落在"粗糙度"区间，
    //    听感就是发动机怠速的突突。八度不会打拍（融合成一个音），再各挂一条不同周期的慢呼吸。
    this.subGain = ctx.createGain();
    this.subGain.gain.value = 0;
    route(this.subGain, { panHz: 0.011, panDepth: 0.14 });
    for (const [f, a, hz, dep] of [[27.5, 0.4, 0.031, 0.11], [55, 0.26, 0.043, 0.07]]) {
      const o = ctx.createOscillator(); o.type = 'sine'; o.frequency.value = f;
      const g = ctx.createGain(); g.gain.value = a;
      o.connect(g); g.connect(this.subGain);
      breathe(g, dep, hz);
      o.start();
    }

    // ② 星际 drone：A–E 纯正弦长音（55 / 82.41 / 110 / 164.81）。
    //    旧版在 55 与 110 上用了 triangle —— 三角波的奇次谐波（165 / 275 / 330 Hz）叠起来正是一台
    //    远处的发电机。正弦没有谐波，靠"每个音一条独立慢呼吸 + ±2 音分的极慢失谐漂移 +
    //    整层 0.007 Hz 的声像漂移"出气感：它是会呼吸的空间，不是恒速机器。
    this.droneGain = ctx.createGain();
    this.droneGain.gain.value = 0;
    route(this.droneGain, { panHz: 0.007, panDepth: 0.3 });
    this.droneFilter = ctx.createBiquadFilter();
    this.droneFilter.type = 'lowpass'; this.droneFilter.frequency.value = 520; this.droneFilter.Q.value = 0.55;
    this.droneFilter.connect(this.droneGain);
    for (const [f, a, hz] of [[55, 0.22, 0.021], [82.41, 0.16, 0.027], [110, 0.13, 0.034], [164.81, 0.075, 0.046]]) {
      const o = ctx.createOscillator(); o.type = 'sine'; o.frequency.value = f;
      o.detune.value = (Math.random() * 2 - 1) * 3;         // 每个音的随机微小失谐：不叠成一个"纯"机器音
      const g = ctx.createGain(); g.gain.value = a;
      breathe(g, a * 0.55, hz);
      this._lfo(o.detune, hz * 0.37, 2.2);                  // 极慢的失谐漂移（±2.2 音分）
      o.connect(g); g.connect(this.droneFilter); o.start();
    }
    this._lfo(this.droneFilter.frequency, 0.043, 60);

    // ③ 星际风：粉噪 + 宽一点的带通 + 极慢飘移（气声，不是机械噪声）
    this.airGain = ctx.createGain();
    this.airGain.gain.value = 0;
    route(this.airGain, { panHz: 0.023, panDepth: 0.35 });
    this.airFilter = ctx.createBiquadFilter();
    this.airFilter.type = 'bandpass'; this.airFilter.frequency.value = 700; this.airFilter.Q.value = 0.55;
    this.airFilter.connect(this.airGain);
    const air = ctx.createBufferSource();
    air.buffer = this._noise; air.loop = true;
    air.connect(this.airFilter); air.start();
    this._lfo(this.airFilter.frequency, 0.037, 210);

    // ④ 结构 hum：环带 / 脊柱 / 港口的"结构呼吸"。
    //    旧版是 65.4 三角 + 98 三角 + 140 Hz Q3.2 的窄带噪声 —— 奇次谐波 + 一条窄的机械噪声带，
    //    这是发动机最典型的频谱配方。改成 49 / 98 两条正弦（八度，融合成一个音）+
    //    一条 Q0.45 的宽噪声带（听成风穿过桁架，而不是轴承在转）+ 更慢的呼吸。
    this.humGain = ctx.createGain();
    this.humGain.gain.value = 0;
    route(this.humGain, { panHz: 0.009, panDepth: 0.22 });
    this.humFilter = ctx.createBiquadFilter();
    this.humFilter.type = 'lowpass'; this.humFilter.frequency.value = 300; this.humFilter.Q.value = 0.5;
    this.humFilter.connect(this.humGain);
    for (const [f, a, hz] of [[49, 0.2, 0.026], [98, 0.1, 0.038]]) {
      const o = ctx.createOscillator(); o.type = 'sine'; o.frequency.value = f;
      const g = ctx.createGain(); g.gain.value = a;
      breathe(g, a * 0.6, hz);
      o.connect(g); g.connect(this.humFilter); o.start();
    }
    const humNoise = ctx.createBufferSource();
    humNoise.buffer = this._noise; humNoise.loop = true;
    const humBp = ctx.createBiquadFilter(); humBp.type = 'bandpass'; humBp.frequency.value = 210; humBp.Q.value = 0.45;
    const humNg = ctx.createGain(); humNg.gain.value = 0.26;
    breathe(humNg, 0.12, 0.019);
    humNoise.connect(humBp); humBp.connect(humNg); humNg.connect(this.humFilter); humNoise.start();

    // ⑤ 室内 pad：四音和弦（换房间时滑到新和弦）。也用 sine：三角波垫在房间里像暖气的低频嗡鸣。
    this.padGain = ctx.createGain();
    this.padGain.gain.value = 0;
    route(this.padGain, { space: 1, room: 1, panHz: 0.013, panDepth: 0.18 });
    this.padFilter = ctx.createBiquadFilter();
    this.padFilter.type = 'lowpass'; this.padFilter.frequency.value = 1100; this.padFilter.Q.value = 0.5;
    this.padFilter.connect(this.padGain);
    this.padOscs = [];
    const startChord = ZONE_SOUND.space.chord;
    for (let i = 0; i < 4; i++) {
      const o = ctx.createOscillator();
      o.type = 'sine';
      o.frequency.value = midiToHz(startChord[i]);
      o.detune.value = (i - 1.5) * 4 + (Math.random() * 2 - 1) * 2;
      const g = ctx.createGain(); g.gain.value = 0.26;
      breathe(g, 0.1, 0.018 + i * 0.006);   // 四个音不同周期地呼吸：和弦不会一直平平地顶在那里
      o.connect(g); g.connect(this.padFilter); o.start();
      this.padOscs.push(o);
    }
    this._lfo(this.padFilter.frequency, 0.031, 160);

    // ⑥ 材质噪声：每间房/每个区域不同的带通（水声 / 鸟鸣 / 余烬 / 纸页…）
    this.texGain = ctx.createGain();
    this.texGain.gain.value = 0;
    this.texGain.connect(this.dry);
    this.texGain.connect(this.roomSend);
    this.texFilter = ctx.createBiquadFilter();
    this.texFilter.type = 'bandpass'; this.texFilter.frequency.value = 900; this.texFilter.Q.value = 0.8;
    this.texFilter.connect(this.texGain);
    const tex = ctx.createBufferSource();
    tex.buffer = this._noise; tex.loop = true;
    tex.connect(this.texFilter); tex.start();
  }

  _lfo(param, hz, depth) {
    const ctx = this.ctx;
    const o = ctx.createOscillator(); o.type = 'sine'; o.frequency.value = hz;
    const g = ctx.createGain(); g.gain.value = depth;
    o.connect(g); g.connect(param); o.start();
    return o;
  }

  _impulse(seconds, decay) {
    const ctx = this.ctx;
    const len = Math.max(1, Math.floor(ctx.sampleRate * seconds));
    const buf = ctx.createBuffer(2, len, ctx.sampleRate);
    for (let ch = 0; ch < 2; ch++) {
      const d = buf.getChannelData(ch);
      for (let i = 0; i < len; i++) {
        const t = i / len;
        // 前 20 ms 起振，避免"啪"声；指数衰减 + 一点点早期反射
        const env = Math.pow(1 - t, decay) * (1 - Math.exp(-i / (ctx.sampleRate * 0.02)));
        d[i] = (Math.random() * 2 - 1) * env;
      }
    }
    return buf;
  }

  _noiseBuffer(seconds) {
    const ctx = this.ctx;
    const len = Math.floor(ctx.sampleRate * seconds);
    const buf = ctx.createBuffer(2, len, ctx.sampleRate);
    for (let ch = 0; ch < 2; ch++) {
      const d = buf.getChannelData(ch);
      let b0 = 0, b1 = 0, b2 = 0;
      for (let i = 0; i < len; i++) {
        const w = Math.random() * 2 - 1;
        b0 = 0.99765 * b0 + w * 0.099046;
        b1 = 0.963 * b1 + w * 0.2965164;
        b2 = 0.57 * b2 + w * 1.0526913;
        d[i] = (b0 + b1 + b2 + w * 0.1848) * 0.11;
      }
    }
    return buf;
  }

  // 一个带声像的"干声输出"（点声统一走这里：干声 + 双混响各一份）
  _panned(pan, { space = 0.5, room = 0.5, dry = 1 } = {}) {
    const ctx = this.ctx;
    let node;
    if (ctx.createStereoPanner) {
      node = ctx.createStereoPanner();
      node.pan.value = Math.max(-1, Math.min(1, pan));
    } else {
      node = ctx.createGain();
    }
    const d = ctx.createGain(); d.gain.value = dry; node.connect(d); d.connect(this.dry);
    if (space > 0) { const s = ctx.createGain(); s.gain.value = space; node.connect(s); s.connect(this.spaceSend); }
    if (room > 0) { const r = ctx.createGain(); r.gain.value = room; node.connect(r); r.connect(this.roomSend); }
    return node;
  }

  _noiseShot(t, dur) {
    const ctx = this.ctx;
    const src = ctx.createBufferSource();
    src.buffer = this._noise;
    src.loop = true;
    const off = Math.random() * Math.max(0, this._noise.duration - dur - 0.05);
    src.start(t, off);
    src.stop(t + dur + 0.05);
    return src;
  }

  // ---------------------------------------------------------------- 点声生成器
  // 一层很轻的低频涌起（点亮星海 / 从画中坠入时用，3 s 内自己消失）
  _swell(t, gain = 0.05, dur = 3.2) {
    const ctx = this.ctx;
    const o = ctx.createOscillator(); o.type = 'sine';
    o.frequency.setValueAtTime(46, t);
    o.frequency.linearRampToValueAtTime(34, t + dur);
    const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 180;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(gain, t + dur * 0.42);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(lp); lp.connect(g);
    g.connect(this.dry);
    const s = ctx.createGain(); s.gain.value = 0.7; g.connect(s); s.connect(this.spaceSend);
    o.start(t); o.stop(t + dur + 0.1);
  }

  // 星座鲸的呼唤：低频正弦慢扫 + 颤音 + 大混响（"远处有鲸游过"）
  _whale(t, pan = 0) {
    const ctx = this.ctx;
    const out = this._panned(pan, { space: 1.1, room: 0, dry: 0.35 });
    const base = 58 + Math.random() * 24;
    const o = ctx.createOscillator(); o.type = 'sine';
    o.frequency.setValueAtTime(base, t);
    o.frequency.linearRampToValueAtTime(base * 1.6, t + 1.5);
    o.frequency.linearRampToValueAtTime(base * 0.82, t + 4.4);
    const o2 = ctx.createOscillator(); o2.type = 'sine';
    o2.frequency.setValueAtTime(base * 2.02, t);
    o2.frequency.linearRampToValueAtTime(base * 3.1, t + 1.7);
    const o2g = ctx.createGain(); o2g.gain.value = 0.18;
    const vib = ctx.createOscillator(); vib.type = 'sine'; vib.frequency.value = 3.6;
    const vg = ctx.createGain(); vg.gain.value = 2.4;
    vib.connect(vg); vg.connect(o.frequency);
    const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 520;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(0.11, t + 0.9);
    g.gain.linearRampToValueAtTime(0.045, t + 2.8);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 5.2);
    o.connect(lp); o2.connect(o2g); o2g.connect(lp); lp.connect(g); g.connect(out);
    o.start(t); o2.start(t); vib.start(t);
    o.stop(t + 5.4); o2.stop(t + 5.4); vib.stop(t + 5.4);
  }

  // 很远的金属 ping（结构热胀冷缩 / 缆索）
  _ping(t, pan = 0) {
    this._bell(t, 91 + Math.floor(Math.random() * 5), 0.018, pan, 4.2, { space: 1.2, room: 0, dry: 0.3 });
  }

  // 钟/风铃/玻璃/瓷器共用：一组非整数倍泛音，衰减由 decay 决定
  _bell(t, midi, gain = 0.04, pan = 0, decay = 2.6, mix = { space: 0.9, room: 0.7, dry: 1 }) {
    const ctx = this.ctx;
    const out = this._panned(pan, mix);
    const f = midiToHz(midi);
    const partials = [[1, 1], [2.01, 0.46], [3.03, 0.24], [4.98, 0.11], [6.9, 0.05]];
    for (const [mul, amp] of partials) {
      const o = ctx.createOscillator(); o.type = 'sine';
      o.frequency.value = f * mul;
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(gain * amp, t + 0.008);
      g.gain.exponentialRampToValueAtTime(0.0001, t + decay * (0.5 + mul * 0.16));
      o.connect(g); g.connect(out);
      o.start(t); o.stop(t + decay + 1.2);
    }
  }

  // 水滴：频率下滑 + 一下很轻的噪声点击
  _drip(t, pan = 0) {
    const ctx = this.ctx;
    const out = this._panned(pan, { space: 0.3, room: 0.9, dry: 0.8 });
    const f0 = 900 + Math.random() * 700;
    const o = ctx.createOscillator(); o.type = 'sine';
    o.frequency.setValueAtTime(f0, t);
    o.frequency.exponentialRampToValueAtTime(f0 * 0.36, t + 0.1);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(0.05, t + 0.005);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.22);
    o.connect(g); g.connect(out);
    o.start(t); o.stop(t + 0.25);
    const n = this._noiseShot(t, 0.03);
    const hp = ctx.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 2500;
    const ng = ctx.createGain(); ng.gain.setValueAtTime(0.02, t); ng.gain.exponentialRampToValueAtTime(0.0001, t + 0.03);
    n.connect(hp); hp.connect(ng); ng.connect(out);
  }

  // 鸟鸣：2–4 个短促的上滑音
  _bird(t, pan = 0) {
    const ctx = this.ctx;
    const out = this._panned(pan, { space: 0.2, room: 0.8, dry: 0.9 });
    const n = 2 + Math.floor(Math.random() * 3);
    for (let i = 0; i < n; i++) {
      const tt = t + i * (0.1 + Math.random() * 0.1);
      const f0 = 2100 + Math.random() * 1100;
      const o = ctx.createOscillator(); o.type = 'sine';
      o.frequency.setValueAtTime(f0, tt);
      o.frequency.exponentialRampToValueAtTime(f0 * 1.32, tt + 0.035);
      o.frequency.exponentialRampToValueAtTime(f0 * 0.88, tt + 0.075);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, tt);
      g.gain.linearRampToValueAtTime(0.013, tt + 0.008);
      g.gain.exponentialRampToValueAtTime(0.0001, tt + 0.09);
      o.connect(g); g.connect(out);
      o.start(tt); o.stop(tt + 0.12);
    }
  }

  // 噪声型点声（余烬 / 纸页 / 布料）：带通 + 包络
  _burst(t, { freq = 1500, q = 1.2, dur = 0.05, gain = 0.02, pan = 0, attack = 0.008 } = {}) {
    const ctx = this.ctx;
    const out = this._panned(pan, { space: 0.35, room: 0.9, dry: 0.9 });
    const n = this._noiseShot(t, dur);
    const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = freq * (0.8 + Math.random() * 0.5); bp.Q.value = q;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(gain, t + Math.min(attack, dur * 0.6));
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    n.connect(bp); bp.connect(g); g.connect(out);
  }

  // 对接港的闷响：低频正弦 + 噪声，短促有重量（旧版用方波，短促的奇次谐波像柴油机闷响）
  _clank(t, pan = 0) {
    const ctx = this.ctx;
    const out = this._panned(pan, { space: 0.9, room: 0, dry: 0.8 });
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(0.05, t + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.9);
    const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 420; lp.Q.value = 1.4;
    g.connect(lp); lp.connect(out);
    for (const [f, a] of [[72 + Math.random() * 12, 1.0], [118, 0.42]]) {
      const o = ctx.createOscillator(); o.type = 'sine'; o.frequency.value = f;
      const og = ctx.createGain(); og.gain.value = a;
      o.connect(og); og.connect(g); o.start(t); o.stop(t + 1);
    }
    this._burst(t, { freq: 520, q: 0.8, dur: 0.16, gain: 0.03, pan });
  }

  // 浑天仪 / 机械的极轻滴答
  _tick(t, pan = 0) {
    const ctx = this.ctx;
    const out = this._panned(pan, { space: 0.2, room: 0.7, dry: 1 });
    const o = ctx.createOscillator(); o.type = 'square'; o.frequency.value = 2400 + Math.random() * 600;
    const hp = ctx.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 1800;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(0.009, t + 0.002);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.05);
    o.connect(hp); hp.connect(g); g.connect(out);
    o.start(t); o.stop(t + 0.07);
  }

  // 窗外的浪：很长的呼吸式包络（琉璃海阁的"窗内海平线"）
  _wave(t, pan = 0) {
    const ctx = this.ctx;
    const out = this._panned(pan, { space: 0.2, room: 0.8, dry: 0.7 });
    const dur = 3.2 + Math.random() * 1.6;
    const n = this._noiseShot(t, dur);
    const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 380 + Math.random() * 200; lp.Q.value = 0.6;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(0.055, t + dur * 0.42);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    n.connect(lp); lp.connect(g); g.connect(out);
  }

  // 锦鲤摆尾 / 水花：一簇短噪声 + 一点水声
  _splash(t, pan = 0) {
    this._burst(t, { freq: 900, q: 0.7, dur: 0.32, gain: 0.032, pan, attack: 0.01 });
    this._drip(t + 0.06, pan);
  }

  // ---------------------------------------------------------------- 体检用
  // 只按坐标算分区（不需要跑帧），tools/audio-check.mjs 用它断言"哪个观景点该听到什么"
  classify(pos) {
    const w = this._weights(pos);
    return { zone: this._pickZone(w), weights: w };
  }

  stats() {
    const r = (v) => Math.round(v * 1000) / 1000;
    const num = (o) => Object.fromEntries(Object.entries(o || {}).filter(([, v]) => typeof v === 'number').map(([k, v]) => [k, r(v)]));
    return {
      ready: this.ready,
      hasCtx: !!this.ctx,
      state: this.ctx ? this.ctx.state : 'none',
      muted: this.muted,
      master: r(this.masterTarget),
      zone: this.zone,
      weights: num(this.weights),
      levels: num(this.levels),
      wet: num(this.wet),
      sampleRate: this.ctx ? this.ctx.sampleRate : 0,
      storage: (() => { try { return localStorage.getItem(Q_KEY) || ''; } catch (e) { return ''; } })(),
    };
  }
}

