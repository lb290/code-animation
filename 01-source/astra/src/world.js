// world.js — ASTRA 世界组装。
// 与 CIELO 的 world.js 同构：每个内容模块一个 tag()，几何分块流式上传，模块失败不静默。
// 顺序 = 空间关系：先环站外壳，再核心塔（含穹顶内景），再环下的悬灯画廊与四间房，最后太空道具。
import { B } from './engine.js';
import { meshChunked } from '../../cielo/src/gl.js';
import { buildStationRing } from './station-ring.js';
import { buildRingInterior } from './ring-interior.js';
import { buildRingArcade } from './ring-arcade.js';
import { buildStationCore } from './station-core.js';
import { buildGalleryShell, galleryLights, galleryLanterns } from './room-gallery.js';
import { galleryFrame, promShellFrame } from './interiors-plan.js';
import { buildPainterRoom } from './room-painter.js';
import { buildTearoomRoom } from './room-tearoom.js';
import { buildAtelierRoom } from './room-atelier.js';
import { buildStudyRoom } from './room-study.js';
import { buildPromenadeShell, promenadeLights, promenadeLanterns } from './promenade.js';
import { buildAstralRoom } from './room-astral.js';
import { buildPrismRoom } from './room-prism.js';
import { buildBloomRoom } from './room-bloom.js';
import { buildAquaRoom } from './room-aqua.js';
import { buildSpaceProps } from './space-props.js';

export function buildWorld(gl) {
  const qs = new URLSearchParams(location.search);
  const BATCH_TRI = Number(qs.get('batch') || 200000);
  // ?only=a,b —— 只构建列出的模块（房间作者单独调自己的房间时用；不写=全建）。
  const ONLY = qs.get('only') ? new Set(qs.get('only').split(',').filter(Boolean)) : null;
  const meshes = [];
  const b = new B({ chunked: true });
  const flush = () => {
    if (!b.i.length) return;
    const m1 = meshChunked(gl, b);
    const err = gl.getError();
    if (err !== gl.NO_ERROR) ctx.failures.push({ name: 'upload', msg: 'gl error 0x' + err.toString(16) + ' at tri ' + Math.round(b.triCount) });
    meshes.push(m1);
    b.reset();
  };
  const ctx = {
    gl,
    failures: [],
    points: [],       // 点光 {p,col,range,int}
    lanterns: [],     // 静态 billboard {p,size,rot,alpha,shape,col}
    dyn: [],          // 动态 actor（本轮不用）
    bbDyn: [],        // 动态 billboard 系统（光尘）
    props: {},        // 模块间交接
    triLog: {},
  };
  const OFF_MOD = new Set(((new URLSearchParams(location.search).get('nomod') || '')).split(',').filter(Boolean));
  const tag = (name, fn) => {
    if (OFF_MOD.has(name)) { ctx.triLog[name] = 0; return; }
    if (ONLY && !ONLY.has(name)) { ctx.triLog[name] = 0; return; }
    const i0 = b.i.length / 3;
    try {
      fn();
    } catch (e) {
      console.warn('[world] module ' + name + ' failed:', e && e.message, e && e.stack);
      ctx.failures.push({ name, msg: String((e && e.message) || e) });
    }
    ctx.triLog[name] = (ctx.triLog[name] || 0) + (b.i.length / 3 - i0);
    if (b.i.length / 3 >= BATCH_TRI) flush();
  };

  tag('stationRing', () => buildStationRing(b, ctx));
  // Round 21：环带内部两座站厅（世界坐标直接建模，与 station-ring 同一套 P(a,r,y)）
  tag('ringInterior', () => buildRingInterior(b, ctx));
  // Round 25：后街内侧的 8 间可进入店铺（每间一个房间声 + 1 盏点光）
  tag('ringArcade', () => buildRingArcade(b, ctx));
  tag('stationCore', () => buildStationCore(b, ctx));
  tag('roomGallery', () => {
    b.push(galleryFrame());       // 画廊局部系 → 世界（环带下沿、方位 250°）
    buildGalleryShell(b, ctx);
    b.pop();
    galleryLights(ctx);
    galleryLanterns(ctx);
  });
  tag('roomPainter', () => buildPainterRoom(b, ctx));
  tag('roomTearoom', () => buildTearoomRoom(b, ctx));
  tag('roomAtelier', () => buildAtelierRoom(b, ctx));
  tag('roomStudy', () => buildStudyRoom(b, ctx));
  // Round 17 · 星海长廊（205° 一侧：白色水晶长廊 + 四间新室内）
  tag('roomPromenade', () => {
    b.push(promShellFrame());     // 长廊外壳系 → 世界（Round 20：与房间系分开）
    buildPromenadeShell(b, ctx);
    b.pop();
    promenadeLights(ctx);
    promenadeLanterns(ctx);
  });
  tag('roomAstral', () => buildAstralRoom(b, ctx));
  tag('roomPrism', () => buildPrismRoom(b, ctx));
  tag('roomBloom', () => buildBloomRoom(b, ctx));
  tag('roomAqua', () => buildAquaRoom(b, ctx));
  tag('spaceProps', () => buildSpaceProps(b, ctx));

  flush();
  b.release();
  let tris = 0, verts = 0;
  for (const m of meshes) { tris += m.count / 3; verts += m.vertCount; }
  return { mesh: meshes[0] || null, meshes, ctx, tris, verts };
}
