// Bundle src/ into a single self-contained HTML file (ASTRA · 星鲸环).
// usage: node build.mjs [--dev] [--as=name]
//   --as=name  writes 04-output/ASTRA.<name>.html so parallel agents do not
//              overwrite each other's build (the lead integrates into ASTRA.html).
//
// Round 17 说明：本脚本改成「不吞子进程输出」的写法（spawnSync stdio:'ignore' + esbuild CLI）。
// 原因：DSH 的 workspace-write 沙箱下，node 用 pipe 捕获子进程 stdout 会 EPERM（esbuild 的
// JS API 内部就是管道），而 stdio 'ignore' 的子进程可以正常起。构建结果与旧版逐字节等价
// （同样的 esbuild 参数），只是不再依赖执行环境的管道权限。
import fs from 'node:fs';
import path from 'node:path';
import url from 'node:url';
import { spawnSync } from 'node:child_process';
import { createRequire } from 'node:module';

const here = path.dirname(url.fileURLToPath(import.meta.url));
const dev = process.argv.includes('--dev');
// R26 · --music：把 3 段场景配乐（80/128 kbps mp3）base64 内联成 window.__ASTRA_MUSIC，
// 构建出 ASTRA-music 变体；默认构建不带任何音频数据，仍是原来的程序化环境音版本。
const withMusic = process.argv.includes('--music');
const asArg = process.argv.find((a) => a.startsWith('--as='));
const suffix = asArg ? '.' + asArg.slice(5).replace(/[^a-zA-Z0-9_-]/g, '') : '';
const outDir = path.resolve(here, '../../04-output');
fs.mkdirSync(outDir, { recursive: true });

// ---- esbuild 原生二进制（不用 JS API：它会用管道起 service）----------------
const esbuildExe = (() => {
  if (process.env.ESBUILD_BINARY_PATH) return process.env.ESBUILD_BINARY_PATH;
  const req = createRequire(import.meta.url);
  const cands = [];
  const plat = process.platform === 'win32' ? 'win32-x64' : process.platform === 'darwin' ? 'darwin-x64' : 'linux-x64';
  const exeName = process.platform === 'win32' ? 'esbuild.exe' : 'esbuild';
  try { cands.push(path.join(path.dirname(req.resolve('esbuild/package.json')), '..', '@esbuild', plat, exeName)); } catch {}
  try { cands.push(path.join(path.dirname(req.resolve('esbuild/package.json')), 'bin', exeName)); } catch {}
  cands.push(path.resolve(here, '../../../node_modules/@esbuild', plat, exeName));
  for (const c of cands) { try { if (fs.statSync(c).isFile()) return c; } catch {} }
  return 'esbuild';
})();

const tmpJs = path.join(outDir, '.astra-bundle' + suffix + '.js');
const args = [path.join(here, 'src/main.js'), '--bundle', '--format=iife', '--target=es2020',
  '--legal-comments=none', '--loader:.glsl=text', '--log-level=warning',
  '--outfile=' + tmpJs];
if (!dev) args.push('--minify');
// esbuild 的 stderr 写文件（不是管道：沙箱里 pipe 会 EPERM）；失败时把前半段错误打出来
const errFile = path.join(outDir, '.astra-esbuild' + suffix + '.log');
const errFd = fs.openSync(errFile, 'w');
const r = spawnSync(esbuildExe, args, { cwd: here, stdio: ['ignore', 'ignore', errFd] });
fs.closeSync(errFd);
const errTxt = (() => { try { return fs.readFileSync(errFile, 'utf8'); } catch { return ''; } finally { try { fs.rmSync(errFile, { force: true }); } catch {} } })();
if (r.error) { console.error('esbuild spawn failed: ' + (r.error.code || r.error.message)); process.exit(1); }
if (r.status !== 0) {
  console.error('esbuild failed (exit ' + r.status + ')');
  console.error(errTxt.split(/\r?\n/).slice(0, 24).join('\n'));
  process.exit(1);
}
const js = fs.readFileSync(tmpJs, 'utf8');
fs.rmSync(tmpJs, { force: true });

// ---- 构建戳：git HEAD 短哈希（读 .git，不 spawn git）------------------------
const gitShort = (() => {
  try {
    let dir = here;
    for (let i = 0; i < 8; i++) {
      const g = path.join(dir, '.git');
      if (fs.existsSync(g)) {
        let head = fs.readFileSync(path.join(g, 'HEAD'), 'utf8').trim();
        if (head.startsWith('ref:')) {
          const ref = path.join(g, head.slice(4).trim());
          head = fs.existsSync(ref) ? fs.readFileSync(ref, 'utf8').trim()
            : fs.readFileSync(path.join(g, 'packed-refs'), 'utf8').split(/\r?\n/)
              .filter((l) => l && !l.startsWith('#') && !l.startsWith('^'))
              .map((l) => l.split(' ')).find((p) => p[1] === head.slice(4).trim())?.[0] || 'nogit';
        }
        return head.slice(0, 7);
      }
      const up = path.dirname(dir);
      if (up === dir) break;
      dir = up;
    }
  } catch {}
  return 'nogit';
})();
const stamp = new Date().toISOString().slice(0, 16).replace('T', ' ') + ' · ' + gitShort;
const tpl = fs.readFileSync(path.join(here, 'template.html'), 'utf8');
// ---- 场景配乐（R26）：--music 时把 3 段 mp3 内联进 HTML --------------------------
let musicTag = '';
if (withMusic) {
  const musicDir = path.join(here, '..', 'scene-audio', 'music');
  const map = { space: '01-astra-space.mp3', dome: '02-astra-dome.mp3', tearoom: '03-astra-tearoom.mp3' };
  const tracks = {};
  let bytes = 0;
  for (const [cue, file] of Object.entries(map)) {
    const raw = fs.readFileSync(path.join(musicDir, file));
    bytes += raw.length;
    tracks[cue] = 'data:audio/mpeg;base64,' + raw.toString('base64');
  }
  musicTag = '<script>window.__ASTRA_MUSIC=' + JSON.stringify({ tracks, bytes, bitrate: '128k', source: '01-source/scene-audio' }) + '</script>';
  console.log('music: ' + Object.keys(tracks).length + ' cues · ' + (bytes / 1024).toFixed(0) + ' KB mp3 → ' + (bytes * 4 / 3 / 1024 / 1024).toFixed(2) + ' MB base64');
}
const html = tpl.replace('/*__MUSIC_DATA__*/', () => musicTag).replace('/*__SCRIPT__*/', () => js).replaceAll('__BUILD_STAMP__', stamp);

const name = 'ASTRA' + suffix + (dev ? '.dev' : '') + '.html';
const out = path.join(outDir, name);
fs.writeFileSync(out, html);
const kb = (Buffer.byteLength(html) / 1024).toFixed(1);
console.log('built ' + out + '  (' + kb + ' KB' + (dev ? ', dev' : '') + ')  esbuild=' + (dev ? 'dev' : 'min'));
