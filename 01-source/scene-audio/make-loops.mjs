// make-loops.mjs — 把 42 s 的配乐成品折成「无缝循环」：尾部 2.5 s 用等功率交叉淡化折回头部。
// 用法：node 01-source/scene-audio/make-loops.mjs <cues 目录> <loops 输出目录>
// 为什么这么做：场景背景音是循环播放的，直接把 42 s 硬接回 0 s 会在接缝处听到混响被切断的"咔"。
// 折回去之后 loop 长度 = 42 − 2.5 = 39.5 s，接缝处样本连续，<audio loop> 就能无缝循环。
import { readFileSync, writeFileSync, mkdirSync, readdirSync } from 'node:fs';
import { join, basename } from 'node:path';

const SRC = process.argv[2];
const DST = process.argv[3];
const FADE = 2.5;          // 交叉淡化长度（秒）
const TARGET_PEAK_DB = -1.5;   // 峰值上限
// 目标响度：配乐默认 -18.5 dBFS；环境音床传第 4 个参数（如 -27.5），保持"音乐在环境音之上"的层次
const TARGET_RMS_DB = process.argv[4] ? parseFloat(process.argv[4]) : -18.5;

function readWav(file) {
  const buf = readFileSync(file);
  if (buf.toString('ascii', 0, 4) !== 'RIFF' || buf.toString('ascii', 8, 12) !== 'WAVE') throw new Error('not wav: ' + file);
  let off = 12, fmt = null, data = null;
  while (off + 8 <= buf.length) {
    const id = buf.toString('ascii', off, off + 4);
    const size = buf.readUInt32LE(off + 4);
    const body = off + 8;
    if (id === 'fmt ') {
      fmt = {
        audioFormat: buf.readUInt16LE(body),
        channels: buf.readUInt16LE(body + 2),
        sampleRate: buf.readUInt32LE(body + 4),
        bits: buf.readUInt16LE(body + 14),
      };
    } else if (id === 'data') data = { off: body, size: Math.min(size, buf.length - body) };
    off = body + size + (size & 1);
  }
  if (!fmt || !data) throw new Error('missing fmt/data: ' + file);
  if (fmt.audioFormat !== 1 || fmt.bits !== 16) throw new Error('expect 16-bit PCM: ' + file);
  const frames = Math.floor(data.size / (fmt.channels * 2));
  const chans = [];
  for (let c = 0; c < fmt.channels; c++) chans.push(new Float32Array(frames));
  for (let i = 0; i < frames; i++) {
    for (let c = 0; c < fmt.channels; c++) {
      const v = buf.readInt16LE(data.off + (i * fmt.channels + c) * 2);
      chans[c][i] = v / 32768;
    }
  }
  return { ...fmt, frames, chans };
}

function writeWav(file, channels, sampleRate) {
  const n = channels[0].length, ch = channels.length;
  const dataSize = n * ch * 2;
  const buf = Buffer.alloc(44 + dataSize);
  buf.write('RIFF', 0); buf.writeUInt32LE(36 + dataSize, 4); buf.write('WAVE', 8);
  buf.write('fmt ', 12); buf.writeUInt32LE(16, 16); buf.writeUInt16LE(1, 20); buf.writeUInt16LE(ch, 22);
  buf.writeUInt32LE(sampleRate, 24); buf.writeUInt32LE(sampleRate * ch * 2, 28);
  buf.writeUInt16LE(ch * 2, 32); buf.writeUInt16LE(16, 34);
  buf.write('data', 36); buf.writeUInt32LE(dataSize, 40);
  let o = 44;
  for (let i = 0; i < n; i++) for (let c = 0; c < ch; c++) {
    const v = Math.max(-1, Math.min(1, channels[c][i]));
    buf.writeInt16LE(Math.round(v * 32767), o); o += 2;
  }
  writeFileSync(file, buf);
  return buf.length;
}

const db = (x) => (x <= 0 ? -Infinity : 20 * Math.log10(x));

mkdirSync(DST, { recursive: true });
const files = readdirSync(SRC).filter((f) => f.endsWith('.wav')).sort();
const report = [];
for (const f of files) {
  const w = readWav(join(SRC, f));
  const F = Math.round(FADE * w.sampleRate);
  const L = w.frames - F;
  const out = w.chans.map(() => new Float32Array(L));
  for (let c = 0; c < w.chans.length; c++) {
    const src = w.chans[c], dst = out[c];
    for (let i = 0; i < L; i++) {
      if (i < F) {
        const t = i / (F - 1);
        const a = Math.sin(t * Math.PI / 2);      // 头：从尾段淡入
        const b = Math.cos(t * Math.PI / 2);      // 尾：从正片淡出
        dst[i] = src[L + i] * a + src[i] * b;
      } else {
        dst[i] = src[i];
      }
    }
  }
  // 折回去可能抬高峰值 → 压回 -1.5 dBFS；同时把各段拉齐到同一响度（切场景时不跳音量）
  let peak = 0, sq = 0, cnt = 0;
  for (const d of out) { for (let i = 0; i < d.length; i++) { peak = Math.max(peak, Math.abs(d[i])); sq += d[i] * d[i]; cnt++; } }
  const rms0 = Math.sqrt(sq / cnt);
  const gainRms = Math.pow(10, (TARGET_RMS_DB - db(rms0)) / 20);
  const gainPeak = Math.pow(10, (TARGET_PEAK_DB - db(peak)) / 20);
  const gain = Math.min(gainRms, gainPeak);
  if (gain !== 1) for (const d of out) for (let i = 0; i < d.length; i++) d[i] *= gain;
  // 接缝体检：loop 末尾 → 开头的样本跳变（相对 RMS）
  let sum = 0, peak2 = 0;
  for (const d of out) { for (let i = 0; i < d.length; i++) { sum += d[i] * d[i]; peak2 = Math.max(peak2, Math.abs(d[i])); } }
  const rms = Math.sqrt(sum / (L * out.length));
  const seam = Math.max(...out.map((d) => Math.abs(d[0] - d[d.length - 1])));
  const outFile = join(DST, f);
  const bytes = writeWav(outFile, out, w.sampleRate);
  report.push({ file: basename(outFile), sec: +(L / w.sampleRate).toFixed(3), peakDb: +db(peak2).toFixed(2), rmsDb: +db(rms).toFixed(2), seamJumpDb: +db(seam).toFixed(1), kb: Math.round(bytes / 1024) });
}
console.log(JSON.stringify(report, null, 1));
