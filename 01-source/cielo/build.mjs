// Bundle src/ into a single self-contained HTML file.
// usage: node build.mjs [--dev] [--as=name] [--no-music]
//   --as=name   writes 04-output/CIELO.<name>.html so parallel agents do not
//               overwrite each other's build (the lead integrates into CIELO.html).
//   --no-music  don't inline the scene music (debugging the "no audio data" path:
//               SceneMusic.enabled = false, the page simply stays silent).
//
// R26：CIELO 的程序化环境音（src/audio.js）换成 3 段真实音源场景配乐，
// 默认就把 01-source/scene-audio/music/ 里的 04/05/06 三段 mp3（48 kHz / 128 kbps /
// 39.5 s 无缝循环）base64 内联成 window.__CIELO_MUSIC，单文件 HTML 从 ~1.0 MB 变成 ~3.5 MB。
import * as esbuild from 'esbuild';
import fs from 'node:fs';
import path from 'node:path';
import url from 'node:url';
import { execFileSync } from 'node:child_process';

const here = path.dirname(url.fileURLToPath(import.meta.url));
const dev = process.argv.includes('--dev');
const withMusic = !process.argv.includes('--no-music');
const asArg = process.argv.find((a) => a.startsWith('--as='));
const suffix = asArg ? '.' + asArg.slice(5).replace(/[^a-zA-Z0-9_-]/g, '') : '';
const outDir = path.resolve(here, '../../04-output');
fs.mkdirSync(outDir, { recursive: true });

const res = await esbuild.build({
  entryPoints: [path.join(here, 'src/main.js')],
  bundle: true,
  format: 'iife',
  target: ['es2020'],
  minify: !dev,
  write: false,
  legalComments: 'none',
  logLevel: 'warning',
  loader: { '.glsl': 'text' },
});
const js = res.outputFiles[0].text;
const tpl = fs.readFileSync(path.join(here, 'template.html'), 'utf8');
// 构建戳：写进标题页 / 帮助面板 / ?diag，方便一眼认出手机上那份是不是最新构建。
// （第十一轮的教训：用户从旧目录拷了一份 CIELO.html，缺了大教堂/茶席，却以为是新版本。）
const hash = (() => { try { return execFileSync('git', ['rev-parse', '--short', 'HEAD'], { cwd: here, encoding: 'utf8' }).trim(); } catch { return 'nogit'; } })();
const stamp = new Date().toISOString().slice(0, 16).replace('T', ' ') + ' · ' + hash;

// ---- 场景配乐（R26）：把 3 段 mp3 内联进 HTML ---------------------------------
// key 就是 main.js 里 classifyScene() 返回的 zone：露台 / 鲸背 / 玻璃宫。
let musicTag = '';
if (withMusic) {
  const musicDir = path.join(here, '..', 'scene-audio', 'music');
  const map = { terrace: '04-cielo-terrace.mp3', whale: '05-cielo-whale.mp3', glass: '06-cielo-glass.mp3' };
  const tracks = {};
  let bytes = 0;
  for (const [cue, file] of Object.entries(map)) {
    const raw = fs.readFileSync(path.join(musicDir, file));
    bytes += raw.length;
    tracks[cue] = 'data:audio/mpeg;base64,' + raw.toString('base64');
  }
  musicTag = '<script>window.__CIELO_MUSIC=' + JSON.stringify({
    tracks, bytes, bitrate: '128k', source: '01-source/scene-audio',
  }) + '</script>';
  console.log('music: ' + Object.keys(tracks).length + ' cues · ' + (bytes / 1024).toFixed(0) + ' KB mp3 → ' +
    (bytes * 4 / 3 / 1024 / 1024).toFixed(2) + ' MB base64');
} else {
  console.log('music: skipped (--no-music) → SceneMusic.enabled = false');
}

const html = tpl
  .replace('/*__MUSIC_DATA__*/', () => musicTag)
  .replace('/*__SCRIPT__*/', () => js)
  .replaceAll('__BUILD_STAMP__', stamp);

const name = 'CIELO' + suffix + (dev ? '.dev' : '') + '.html';
const out = path.join(outDir, name);
fs.writeFileSync(out, html);
const bytes = Buffer.byteLength(html);
const kb = (bytes / 1024).toFixed(1);
console.log(`built ${out}  (${kb} KB = ${bytes} bytes${dev ? ', dev' : ''}${withMusic ? ', music' : ', no-music'})`);
