// pwa.js — ASTRA「星鲸环」的 PWA 装配（manifest + service worker）。
//
// 为什么是 JS 注入而不是写进 template.html 的 <head>：
//   直接双击单文件（file://）时，浏览器会去读 <link rel=manifest>，但 file:// 下
//   跨文件读取会被 CORS 拦掉，控制台留一条红字；而线上 https（GitHub Pages）又
//   确实需要这条 link 才能「添加到主屏幕」。所以在启动时按协议判断，只在 http(s)
//   页面注入，file:// 静默返回，两边都干净。
//
// 约定（Round 18）：
//   · 零依赖，只用 DOM / 浏览器 API，不 import 任何东西；
//   · 幂等：重复调用只注入一次、只注册一次，返回同一个状态对象；
//   · 返回 { supported, manifest, sw }，并把 installPWA 挂到 window.__astraPWA，
//     供 tools/pwa-check.mjs（以及真机 console）体检；
//   · manifest 与 sw 都放在 04-output/，与本页同目录：相对路径 = 线上路径。
//
// 由 main.js 调用（lead 集成）：
//   import { installPWA } from './pwa.js';
//   installPWA();                    // 放在启动接线处，ready() 之前即可
//
// 状态字段含义：
//   supported —— 当前页面是 http(s) 且拿得到 DOM，可以做 PWA；
//   manifest  —— <link rel="manifest" href="astra.webmanifest"> 已在 <head> 里；
//   sw        —— service worker 注册已发起（浏览器拒绝时会被 catch，不影响页面）。
//                局域网 http 不是安全上下文，注册会被浏览器拒绝，此时 sw 会在
//                异步失败后变成 false；127.0.0.1 / https 下是 true。

let STATUS = null;

export function installPWA() {
  // 幂等：第二次调用（或 main.js 与体检脚本同时调用）直接拿第一次的结果。
  if (STATUS) return STATUS;

  const httpish = typeof location !== 'undefined' && (location.protocol === 'http:' || location.protocol === 'https:');
  const hasDom = typeof document !== 'undefined' && !!document.head;
  const status = { supported: !!(httpish && hasDom), manifest: false, sw: false };
  STATUS = status;

  // file://（双击单文件）或没有 DOM（纯 node 测试环境）：什么都不做，静默返回。
  if (!status.supported) return status;

  try {
    // 1) manifest：只注入一次；若 template 将来自己带了 manifest link 也认。
    let link = document.querySelector('link[rel="manifest"]');
    if (!link) {
      link = document.createElement('link');
      link.rel = 'manifest';
      link.href = 'astra.webmanifest';
      document.head.appendChild(link);
    }
    status.manifest = true;

    // 2) iOS 不读 manifest 的 icons，补一条 apple-touch-icon 兜底（与 CIELO 同做法）。
    if (!document.querySelector('link[rel="apple-touch-icon"]')) {
      const icon = document.createElement('link');
      icon.rel = 'apple-touch-icon';
      icon.href = '../assets/pwa/astra-192.png';
      document.head.appendChild(icon);
    }
  } catch (e) {
    status.manifest = false;   // 极老的浏览器 / 奇怪的 CSP：不抛给页面
  }

  // 3) service worker：file:// 已经在上面 return 了；局域网 http 注册会被浏览器
  //    拒绝（不是安全上下文），catch 掉即可——用户只是失去离线能力，页面照常。
  try {
    if (typeof navigator !== 'undefined' && navigator.serviceWorker) {
      status.sw = true;                                    // 已发起注册
      navigator.serviceWorker.register('astra-sw.js').catch(() => { status.sw = false; });
    }
  } catch (e) {
    status.sw = false;
  }

  return status;
}

// 体检 / 真机 console 用：window.__astraPWA() 与 installPWA() 完全等价。
if (typeof window !== 'undefined') window.__astraPWA = installPWA;

export default installPWA;
