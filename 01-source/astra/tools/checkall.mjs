// 跑完 ASTRA 的全部体检并汇总：node tools/checkall.mjs [--only=a,b]
//
// Round 17 说明：子进程改成 stdio:'inherit'（不再用管道捕获输出）。DSH 沙箱下 node 用 pipe
// 捕获子进程 stdout 会 EPERM，而 inherit 可以正常跑。判定仍按退出码 + 输出里的 FAIL 行：
// inherit 时输出直接进控制台，本脚本同时把每个体检的最后一行抓不到就不显示了——所以只看
// 退出码（每个 check 脚本都是「0 FAIL 才 exit 0」，这是各脚本自己的契约）。
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import url from 'node:url';
const here = path.dirname(url.fileURLToPath(import.meta.url));
const all = ['station-ring-check', 'station-core-check', 'room-gallery-check', 'room-painter-check',
  'room-tearoom-check', 'room-atelier-check', 'room-study-check', 'promenade-check',
  'room-astral-check', 'room-prism-check', 'room-bloom-check', 'room-aqua-check',
  'interior-clearance-check', 'space-props-check', 'ring-interior-check', 'ring-arcade-check', 'astra-check'];
const onlyArg = process.argv.find((a) => a.startsWith('--only='));
const only = onlyArg ? onlyArg.slice(7).split(',').filter(Boolean) : null;
const names = all.filter((n) => (!only || only.includes(n)) && fs.existsSync(path.join(here, n + '.mjs')));
let bad = 0;
for (const n of names) {
  const t0 = Date.now();
  console.log('\n──────── ' + n + ' ────────');
  const r = spawnSync(process.execPath, [path.join(here, n + '.mjs')], { stdio: 'inherit', cwd: path.join(here, '..') });
  const pass = r.status === 0;
  if (!pass) bad++;
  console.log((pass ? 'PASS ' : 'FAIL ') + n.padEnd(24) + (Date.now() - t0) + 'ms');
}
console.log('\n' + (names.length - bad) + '/' + names.length + ' checks PASS' + (bad ? '  (' + bad + ' FAIL)' : ''));
process.exit(bad ? 1 : 0);
