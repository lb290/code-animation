// make-scores.mjs — 为「游览场景」写 6 段可循环的背景配乐（音符级 score）
// 用法：node 01-source/scene-audio/make-scores.mjs
// 产出：01-source/scene-audio/scores/*.json（可直接喂给 anyaudio_music 的 score 参数）
// 约定：每段 40 s，时长整数、结尾回到开头和弦 → 2.5 s 交叉淡化就能无缝循环。
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = dirname(fileURLToPath(import.meta.url));
const OUT = join(HERE, 'scores');

const n = (t, d, p, v = 88) => [t, d, p, v];               // 单音/和弦
const DUR = 40;                                              // 每段固定 40 s
const pad = (chords, v = 54, extra = 1.2) => {                 // 长音铺底：和弦整体持续（尾音不越过 39.4 s）
  const last = DUR - 0.6;
  return chords.flatMap((c) => {
    const d = Math.min(c.d + extra, last - c.t);
    return c.p.map((p) => n(c.t, +d.toFixed(2), p, v));
  });
};
const line = (notes, v = 70) => notes.map(([t, d, p]) => n(t, d, p, v));
// 分解和弦：step 秒一个音，pattern 是音高索引序列（可跨八度）
const arp = (chords, { step = 0.5, pattern = [0, 1, 2, 3], v = 46, oct = 0 } = {}) => {
  const out = [];
  for (const c of chords) {
    const ps = c.p.map((p, i) => (i + oct));
    let k = 0;
    for (let t = c.t; t < c.t + c.d - 0.01; t += step) {
      const idx = pattern[k % pattern.length];
      out.push(n(+t.toFixed(3), step * 0.92, c.p[idx % c.p.length], v + (k % 3) * 3));
      k++;
    }
  }
  return out;
};

// 音名 → MIDI（用于检查音域）
const PC = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
function midi(p) {
  if (typeof p === 'number') return p;
  const m = /^([A-G])(#|b)?(-?\d+)$/.exec(p);
  if (!m) throw new Error('bad pitch ' + p);
  const acc = m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0;
  return PC[m[1]] + acc + (parseInt(m[3], 10) + 1) * 12;
}

const t = (name, instrument, notes, o = {}) => ({
  name, instrument, notes,
  gainDb: o.gainDb ?? -8, pan: o.pan ?? 0, reverb: o.reverb ?? 0.45,
  ...(o.humanize ? { humanize: o.humanize } : {}),
  ...(o.drums ? { drums: true } : {}),
});

// ------------------------------------------------------------------ ① 星海 · 环站全景（ASTRA 太空）
const cue1 = {
  title: '星海 · 环站全景',
  tracks: [
    t('星海 · 低音', 'contrabass', [
      n(0, 10.5, 'D2', 60), n(10, 10.5, 'Bb1', 58), n(20, 10.5, 'G1', 58), n(30, 9.5, 'D2', 60),
    ], { gainDb: -10, reverb: 0.3 }),
    t('星海 · 弦乐铺底', 'slow-strings', pad([
      { t: 0, d: 10, p: ['D3', 'F3', 'A3', 'E4'] },
      { t: 10, d: 10, p: ['Bb2', 'D3', 'F3', 'A3'] },
      { t: 20, d: 10, p: ['G2', 'Bb2', 'D3', 'F3'] },
      { t: 30, d: 9, p: ['D3', 'F3', 'A3', 'E4'] },
    ], 52), { gainDb: -9, reverb: 0.62, pan: -0.15 }),
    t('星海 · 合唱', 'choir', [
      n(14, 8, ['D4', 'A4'], 44), n(22, 8, ['F4', 'C5'], 42), n(30, 8.5, ['D4', 'A4'], 44),
    ], { gainDb: -14, reverb: 0.7, pan: 0.18 }),
    t('星海 · 竖琴', 'harp', line([
      [2, 2.2, 'D5'], [5, 1.5, 'A4'], [7, 2.6, 'F5'], [11, 2.0, 'Bb4'], [14, 3.0, 'D5'],
      [18, 2.0, 'F5'], [21, 2.0, 'G4'], [24, 2.5, 'Bb4'], [28, 2.0, 'A4'], [31, 3.0, 'D5'],
      [35, 2.0, 'A4'],
    ], 64), { gainDb: -6, reverb: 0.6, pan: 0.08 }),
    t('星海 · 水晶', 'crystal', [
      n(3, 3, 'A5', 40), n(8.5, 3, 'D6', 38), n(17, 3, 'F6', 36), n(23.5, 3, 'A5', 38),
      n(29, 3, 'D6', 36), n(35.5, 3, 'A5', 38),
    ], { gainDb: -15, reverb: 0.8, pan: -0.3 }),
  ],
};

// ------------------------------------------------------------------ ② 穹顶中庭 · 鲸骨祭坛（ASTRA 室内大空间）
const cue2 = {
  title: '穹顶中庭 · 鲸骨祭坛',
  tracks: [
    t('中庭 · 大提琴', 'cello', [
      n(0, 10.5, 'F2', 58), n(10, 10.5, 'D2', 56), n(20, 10.5, 'Bb1', 56), n(30, 9.5, 'C2', 58),
    ], { gainDb: -9, reverb: 0.35 }),
    t('中庭 · 弦乐铺底', 'strings', pad([
      { t: 0, d: 10, p: ['F2', 'A2', 'C3', 'E3', 'G3'] },
      { t: 10, d: 10, p: ['D2', 'F2', 'A2', 'C3', 'E3'] },
      { t: 20, d: 10, p: ['Bb1', 'F2', 'A2', 'D3'] },
      { t: 30, d: 9, p: ['C2', 'G2', 'C3', 'E3', 'G3'] },
    ], 56), { gainDb: -8, reverb: 0.58, pan: 0.1 }),
    t('中庭 · 编钟', 'tubular-bells', line([
      [2, 2.0, 'F5'], [5.5, 2.0, 'A5'], [9, 2.5, 'C6'], [13, 2.0, 'D6'], [17, 3.0, 'F5'],
      [21, 2.0, 'D5'], [24, 2.5, 'F5'], [28, 2.0, 'A5'], [32, 3.0, 'C6'], [36, 2.0, 'G5'],
    ], 62), { gainDb: -7, reverb: 0.7, pan: -0.22 }),
    t('中庭 · 合唱', 'choir', [
      n(6, 10, ['F4', 'C5'], 44), n(18, 10, ['A4', 'E5'], 42), n(30, 9, ['G4', 'C5'], 44),
    ], { gainDb: -13, reverb: 0.72, pan: 0.2 }),
    t('中庭 · 圆号', 'horn', line([
      [14, 4.0, 'A3'], [19, 3.0, 'G3'], [23, 4.0, 'F3'], [28, 3.0, 'E3'], [32, 4.0, 'G3'],
    ], 66), { gainDb: -10, reverb: 0.5, pan: 0.28 }),
  ],
};

// ------------------------------------------------------------------ ③ 丝绒茶厅（ASTRA 室内小房间 · 3/4 圆舞曲）
const BAR = 2.5;
const PROG = ['G', 'G', 'C', 'C', 'Am', 'Am', 'D', 'D', 'G', 'Em', 'C', 'D', 'G', 'C', 'D', 'G'];
const CH = {
  G: ['G2', 'B3', 'D4', 'G4'], C: ['C3', 'E4', 'G4', 'C5'], Am: ['A2', 'C4', 'E4', 'A4'],
  D: ['D3', 'F#4', 'A4', 'D5'], Em: ['E2', 'G3', 'B3', 'E4'],
};
const rootOf = { G: 'G2', C: 'C3', Am: 'A2', D: 'D3', Em: 'E2' };
const piano = [], cello = [];
PROG.forEach((c, i) => {
  const bt = i * BAR, ch = CH[c];
  piano.push(n(bt, 0.9, ch[0], 58));
  piano.push(n(bt + 0.85, 0.65, ch.slice(1), 46));
  piano.push(n(bt + 1.66, 0.65, ch.slice(1), 44));
  cello.push(n(bt, 2.35, rootOf[c], 54));
});
const cue3 = {
  title: '丝绒茶厅',
  tracks: [
    t('茶厅 · 钢琴', 'piano', piano, { gainDb: -7, reverb: 0.42, pan: -0.1, humanize: { timingMs: 7, velocity: 5 } }),
    t('茶厅 · 大提琴', 'cello', cello, { gainDb: -9, reverb: 0.35, pan: 0.15 }),
    t('茶厅 · 竖琴', 'harp', line([
      [0, 1.2, 'B4'], [1.25, 1.2, 'D5'], [2.5, 2.2, 'G5'], [5, 1.2, 'E5'], [6.25, 1.2, 'G5'],
      [7.5, 2.2, 'C6'], [10, 1.2, 'A5'], [11.25, 1.2, 'E5'], [12.5, 2.2, 'C5'], [15, 1.2, 'F#5'],
      [16.25, 1.2, 'A5'], [17.5, 2.2, 'D5'], [20, 1.2, 'B4'], [21.25, 1.2, 'D5'], [22.5, 2.2, 'E5'],
      [25, 1.2, 'G5'], [26.25, 1.2, 'E5'], [27.5, 2.2, 'A5'], [30, 1.2, 'B5'], [31.25, 1.2, 'G5'],
      [32.5, 2.2, 'E5'], [35, 1.2, 'D5'], [36.25, 1.2, 'F#5'], [37.5, 2.3, 'G5'],
    ], 68), { gainDb: -6, reverb: 0.5, pan: 0.05, humanize: { timingMs: 8, velocity: 6 } }),
    t('茶厅 · 单簧管', 'clarinet', line([
      [20, 2.2, 'B3'], [22.5, 2.2, 'G3'], [25, 2.2, 'E4'], [27.5, 2.2, 'D4'],
      [30, 2.2, 'B3'], [32.5, 2.2, 'G3'], [35, 2.2, 'A3'], [37.5, 2.2, 'G3'],
    ], 52), { gainDb: -11, reverb: 0.45, pan: -0.25 }),
  ],
};

// ------------------------------------------------------------------ ④ 露台初见（CIELO 云上白城）
const c4ch = [
  { t: 0, d: 8, p: ['C3', 'E3', 'G3', 'B3', 'D4'] },
  { t: 8, d: 8, p: ['B2', 'D3', 'G3', 'B3'] },
  { t: 16, d: 8, p: ['A2', 'C3', 'E3', 'G3'] },
  { t: 24, d: 8, p: ['F2', 'A2', 'C3', 'E3'] },
  { t: 32, d: 7.5, p: ['C3', 'E3', 'G3', 'B3', 'D4'] },
];
const cue4 = {
  title: '露台初见',
  tracks: [
    t('露台 · 弦乐铺底', 'strings', pad(c4ch, 52), { gainDb: -9, reverb: 0.55, pan: -0.1 }),
    t('露台 · 竖琴', 'harp', arp(c4ch, { step: 0.5, pattern: [0, 2, 4, 1, 3, 2], v: 44 }), { gainDb: -10, reverb: 0.5, pan: 0.18, humanize: { timingMs: 6, velocity: 4 } }),
    t('露台 · 长笛', 'flute', line([
      [1.5, 2.0, 'E5'], [4, 2.0, 'G5'], [6.5, 2.5, 'A5'], [9.5, 1.5, 'G5'], [11.5, 2.5, 'E5'],
      [14.5, 2.0, 'D5'], [17, 2.5, 'C5'], [20, 2.0, 'E5'], [22.5, 3.0, 'G5'], [26, 2.0, 'A5'],
      [28.5, 2.5, 'C6'], [31.5, 2.0, 'B5'], [34, 2.5, 'A5'], [37, 2.5, 'G5'],
    ], 70), { gainDb: -6, reverb: 0.42, pan: 0.12, humanize: { timingMs: 9, velocity: 6 } }),
    t('露台 · 钢片琴', 'celesta', [
      n(3, 2.5, 'E6', 42), n(11, 2.5, 'A5', 40), n(19, 2.5, 'C6', 40), n(27, 2.5, 'G5', 40), n(35, 3, 'C6', 38),
    ], { gainDb: -15, reverb: 0.65, pan: -0.3 }),
  ],
};

// ------------------------------------------------------------------ ⑤ 云上鲸背（CIELO 高空 · 壮阔）
const c5ch = [
  { t: 0, d: 10, p: ['Eb2', 'G2', 'Bb2', 'D3'] },
  { t: 10, d: 10, p: ['C2', 'Eb2', 'G2', 'Bb2', 'D3'] },
  { t: 20, d: 10, p: ['Ab1', 'Eb2', 'G2', 'C3'] },
  { t: 30, d: 9, p: ['Bb1', 'Eb2', 'F2', 'Bb2'] },
];
const cue5 = {
  title: '云上鲸背',
  tracks: [
    t('鲸背 · 大提琴', 'cello', [
      n(0, 10.5, 'Eb2', 58), n(10, 10.5, 'C2', 56), n(20, 10.5, 'Ab1', 56), n(30, 9.5, 'Bb1', 58),
    ], { gainDb: -9, reverb: 0.3 }),
    t('鲸背 · 弦乐铺底', 'slow-strings', pad(c5ch, 56), { gainDb: -8, reverb: 0.6, pan: 0.12 }),
    t('鲸背 · 圆号', 'horn', line([
      [2, 4.0, 'Bb3'], [6.5, 4.0, 'Eb4'], [11, 4.0, 'G4'], [15.5, 3.0, 'Eb4'],
      [19, 4.0, 'C4'], [23.5, 4.0, 'Eb4'], [28, 3.0, 'G4'], [31.5, 3.0, 'Ab4'], [35, 3.5, 'F4'],
    ], 66), { gainDb: -8, reverb: 0.55, pan: -0.2, humanize: { timingMs: 10, velocity: 6 } }),
    t('鲸背 · 合唱', 'choir', [
      n(8, 10, ['Eb4', 'Bb4'], 42), n(20, 10, ['C4', 'G4'], 42), n(32, 8, ['Bb3', 'F4'], 44),
    ], { gainDb: -13, reverb: 0.72, pan: 0.22 }),
    t('鲸背 · 竖琴', 'harp', [
      n(4, 2.5, 'G5', 38), n(12, 2.5, 'Bb5', 36), n(18, 2.5, 'C6', 36), n(26, 2.5, 'G5', 36), n(34, 3, 'Eb5', 38),
    ], { gainDb: -14, reverb: 0.7, pan: -0.32 }),
  ],
};

// ------------------------------------------------------------------ ⑥ 玻璃宫穹（CIELO 水晶宫）
const c6ch = [
  { t: 0, d: 10, p: ['A2', 'C#3', 'E3', 'G#3'] },
  { t: 10, d: 10, p: ['F#2', 'A2', 'C#3', 'E3', 'G#3'] },
  { t: 20, d: 10, p: ['D2', 'F#2', 'A2', 'C#3'] },
  { t: 30, d: 9, p: ['E2', 'A2', 'B2', 'E3'] },
];
const cue6 = {
  title: '玻璃宫穹',
  tracks: [
    t('玻璃宫 · 大提琴', 'cello', [
      n(0, 10.5, 'A2', 54), n(10, 10.5, 'F#2', 52), n(20, 10.5, 'D2', 52), n(30, 9.5, 'E2', 54),
    ], { gainDb: -10, reverb: 0.32 }),
    t('玻璃宫 · 弦乐铺底', 'strings', pad(c6ch, 50), { gainDb: -9, reverb: 0.62, pan: -0.12 }),
    t('玻璃宫 · 钢片琴', 'celesta', line([
      [1, 2.0, 'E5'], [4, 2.0, 'C#6'], [7, 2.5, 'A5'], [10.5, 2.0, 'F#5'], [13, 2.5, 'E5'],
      [16, 2.0, 'C#5'], [19, 3.0, 'A5'], [23, 2.0, 'F#5'], [26, 2.5, 'D5'], [29, 2.0, 'E5'],
      [32, 3.0, 'B4'], [36, 2.5, 'C#5'],
    ], 62), { gainDb: -6, reverb: 0.6, pan: 0.1, humanize: { timingMs: 8, velocity: 5 } }),
    t('玻璃宫 · 颤音琴', 'vibraphone', arp(c6ch, { step: 0.75, pattern: [1, 2, 3, 2], v: 38 }), { gainDb: -13, reverb: 0.65, pan: -0.28 }),
    t('玻璃宫 · 合唱', 'choir', [
      n(6, 9, ['A4', 'E5'], 40), n(16, 9, ['F#4', 'C#5'], 38), n(26, 9, ['D4', 'A4'], 40), n(35, 5, ['E4', 'B4'], 38),
    ], { gainDb: -14, reverb: 0.72, pan: 0.24 }),
  ],
};

// ------------------------------------------------------------------ 写出 + 体检
const cues = [cue1, cue2, cue3, cue4, cue5, cue6];
mkdirSync(OUT, { recursive: true });
let bad = 0;
const report = [];
cues.forEach((s, i) => {
  const file = join(OUT, String(i + 1).padStart(2, '0') + '-' + ['astra-space', 'astra-dome', 'astra-tearoom', 'cielo-terrace', 'cielo-whale', 'cielo-glass'][i] + '.json');
  const score = { title: s.title, durationSec: DUR, tailSec: 0.8, tracks: s.tracks };
  // 体检：音域 / 越界 / 时长
  for (const tr of s.tracks) {
    for (const nt of tr.notes) {
      const [tt, dd, pp] = nt;
      if (tt < 0 || tt + dd > DUR + 0.01) { console.log('✗ out of time', s.title, tr.name, nt); bad++; }
      const ps = Array.isArray(pp) ? pp : [pp];
      for (const p of ps) {
        const m = midi(p);
        if (m < 24 || m > 96) { console.log('✗ pitch range', s.title, tr.name, p, m); bad++; }
      }
    }
    tr.notes.sort((a, b) => a[0] - b[0]);
  }
  writeFileSync(file, JSON.stringify(score, null, 1));
  report.push({ i: i + 1, title: s.title, tracks: s.tracks.length, notes: s.tracks.reduce((a, x) => a + x.notes.length, 0), file: file.replace(/^.*scene-audio[\\/]/, '') });
});
console.log(JSON.stringify(report, null, 1));
console.log(bad ? '✗ ' + bad + ' problems' : '✓ all cues valid');
process.exit(bad ? 1 : 0);
