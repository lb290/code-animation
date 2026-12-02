// scene-music.js — R26：两个世界共用的场景配乐层（ASTRA / CIELO 都 import 它）
//
// 为什么存在：用户听过之后决定——ASTRA 原有的程序化环境音（24 分区）不再使用，
// 游览时只放这套由真实音源（GeneralUser GS SoundFont）渲染的场景配乐。
//
// 数据从构建时注入：window.__ASTRA_MUSIC = { tracks: { space: 'data:audio/mpeg;base64,...' } }。
// 没有这份数据时 enabled = false，main.js 退回程序化环境音（默认 ASTRA.html 走的就是这条路径）。
//
// 为什么用 <audio> 而不是 decodeAudioData：一段 39.5 s 立体声 48 kHz 解码成 float32 约 15 MB，
// 交叉淡化要两个缓冲（30 MB）；<audio> 由浏览器流式解码，内存代价小得多。
//
// 无缝循环：每段在离线阶段已经把尾部 2.5 s 等功率折回头部（见 01-source/scene-audio/make-loops.mjs）。
// 这里不依赖 <audio loop>（MP3 编码器的 padding 可能让接缝多出几十毫秒静音），而是在
// 播放到 duration − XFADE 时用第二个 <audio> 接同一段并交叉淡化——接缝被淡化完全盖住。

export const XFADE = 3.0;      // 交叉淡化长度（秒）：换场景和循环接缝都用它
export const VOLUME = 0.55;    // 音乐层目标音量（元素音量 0..1）。配乐已归一化到 −18.5 dBFS RMS，
                        // 0.55 约等于 −23.7 dBFS RMS，低于画面、高于原来的环境音底噪。
const Q_KEY = 'astra.audio.v1';

// 分区 → 曲子。只有 3 段（星海 / 穹顶 / 茶厅），其余分区就近归类：
//   太空、环带、对接港、脊柱 → 星海；穹顶、两条廊桥、环带内部两座站厅、其余房间 → 穹顶；
//   丝绒茶厅 → 茶厅（唯一一段有明确拍子的曲子）。
const ZONE_CUE = { space: 'space', ring: 'space', dock: 'space', hub: 'space', dome: 'dome', galleryBridge: 'dome', promBridge: 'dome' };

export class SceneMusic {
  constructor(opts = {}) {
    const data = opts.data || null;
    this.tracks = (data && data.tracks) || {};
    this.enabled = Object.keys(this.tracks).length > 0;
    this.classify = opts.classify || (() => ({ zone: 'space' }));
    this._bytes = (data && data.bytes) || 0;
    this.quiet = !!opts.quiet;
    this.muted = this.quiet;
    this.ready = false;
    this.cue = null;
    this.zone = null;
    this.volume = VOLUME;
    this.xfade = XFADE;
    this._els = [];
    this._gain = [0, 0];      // 两个元素的淡化进度 0..1（等功率映射后才是音量）
    this._active = 0;
    this._acc = 0;
    this._pending = null;
    this._pendingT = 0;
    this._switches = 0;
    this._lastPos = null;
    this._kick = null;
  }

  // 生命周期：必须挂在用户手势之后（startExperience）
  start() {
    if (!this.enabled || this.ready) return this.ready;
    if (!this.quiet) {
      try { if (localStorage.getItem(Q_KEY) === 'off') this.muted = true; } catch (e) { /* 忽略 */ }
    }
    for (let i = 0; i < 2; i++) {
      const a = new Audio();
      a.preload = 'auto';
      a.loop = false;
      a.volume = 0;
      this._els.push(a);
    }
    this.ready = true;
    // ?from=easel（从画里坠入）是定时器自动开场的，没有用户手势，play() 会被拦；
    // 和音频引擎一样，在第一次点击/按键时补一次。
    this._kick = () => {
      const el = this._els[this._active];
      if (el && el.paused && this.cue) el.play().catch(() => {});
    };
    try {
      window.addEventListener('pointerdown', this._kick);
      window.addEventListener('keydown', this._kick);
    } catch (e) { /* 忽略 */ }
    if (this._lastPos) this._decide(this._lastPos, true);
    return true;
  }

  stop() {
    for (const el of this._els) { try { el.pause(); } catch (e) { /* 忽略 */ } }
    this.ready = false;
  }

  setMuted(m, persist = true) {
    this.muted = !!m;
    if (persist) { try { localStorage.setItem(Q_KEY, this.muted ? 'off' : 'on'); } catch (e) { /* 忽略 */ } }
    if (this.muted) for (const el of this._els) el.volume = 0;
    return !this.muted;
  }

  toggle() { return this.setMuted(!this.muted); }

  // 每帧：选曲（0.25 s 节流 + 0.5 s 防抖）、推进淡化、到点接循环
  update(dt, pos) {
    if (!this.ready) return;
    if (pos) this._lastPos = pos;
    this._acc += dt;
    if (this._acc >= 0.25) { this._acc = 0; if (this._lastPos) this._decide(this._lastPos, false); }
    this._tick(dt);
    this._scheduleLoop();
  }

  _cueAt(pos) {
    let zone = 'space';
    try { const r = this.classify(pos); zone = (r && r.zone) || 'space'; } catch (e) { /* 保持默认 */ }
    this.zone = zone;
    if (this.tracks[zone]) return zone;
    if (ZONE_CUE[zone]) return ZONE_CUE[zone];
    // 其余都是房间 key（painter / atelier / study / astral / prism / bloom / aqua / shopX / ringHall / ringStreet）
    return this.tracks.dome ? 'dome' : (this.tracks.space ? 'space' : null);
  }

  _decide(pos, immediate) {
    const cue = this._cueAt(pos);
    if (!cue || cue === this.cue) { this._pending = null; this._pendingT = 0; return; }
    if (immediate) { this._play(cue); return; }
    if (cue !== this._pending) { this._pending = cue; this._pendingT = 0; }
    this._pendingT += 0.25;
    if (this._pendingT >= 0.5) this._play(cue);
  }

  _play(cue) {
    if (!this.tracks[cue] || !this._els.length) return;
    const idle = 1 - this._active;
    const el = this._els[idle];
    if (!el) return;
    if (el.src !== this.tracks[cue]) el.src = this.tracks[cue];
    try { el.currentTime = 0; } catch (e) { /* 忽略 */ }
    el.play().catch(() => {});
    this._active = idle;
    this.cue = cue;
    this._pending = null;
    this._pendingT = 0;
    this._switches++;
  }

  _tick(dt) {
    const step = dt / this.xfade;
    for (let i = 0; i < 2; i++) {
      const el = this._els[i];
      if (!el) continue;
      const target = i === this._active ? 1 : 0;
      const g = this._gain[i];
      if (g < target) this._gain[i] = Math.min(target, g + step);
      else if (g > target) this._gain[i] = Math.max(target, g - step);
      const e = this._gain[i];
      // 等功率：两个元素互补时 sin²+cos² = 1，换场景与循环接缝都不会掉 3 dB
      const v = Math.sin(e * Math.PI / 2) * this.volume * (this.muted ? 0 : 1);
      el.volume = v < 0 ? 0 : v > 1 ? 1 : v;
      if (e === 0 && i !== this._active && !el.paused) { try { el.pause(); } catch (err) { /* 忽略 */ } }
    }
  }

  _scheduleLoop() {
    const el = this._els[this._active];
    if (!el || el.paused || !this.cue) return;
    const d = el.duration;
    if (!isFinite(d) || d <= this.xfade * 2) return;
    if (el.currentTime >= d - this.xfade) this._play(this.cue);
  }

  // 体检用
  stats() {
    const el = this._els[this._active];
    return {
      enabled: this.enabled,
      ready: this.ready,
      cue: this.cue,
      zone: this.zone,
      muted: this.muted,
      volume: this.volume,
      gains: this._gain.map((g) => Math.round(g * 1000) / 1000),
      active: this._active,
      switches: this._switches,
      time: el ? Math.round((el.currentTime || 0) * 100) / 100 : 0,
      duration: el && isFinite(el.duration) ? Math.round(el.duration * 100) / 100 : 0,
      paused: el ? el.paused : true,
      bytes: this._bytes,
    };
  }
}
