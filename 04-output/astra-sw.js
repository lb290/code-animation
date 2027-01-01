// astra-sw.js — 第十八轮 PWA 离线壳（结构照 cielo-sw.js）。
// 只缓存星鲸环这一页（单文件 HTML + manifest + 三枚图标），装到主屏后断网也能打开。
// ASTRA.html 是约 3.1 MB 的单文件（R26 起内联了 3 段场景配乐），缓存它就够，不缓存任何其他资源。
//
// 换版本时把 VERSION 的日期/版本号改掉：activate 会清掉所有 astra- 前缀的旧缓存。
// 注意：改完必须重新构建 04-output/ASTRA.html 并推送，Pages 上才看得到新版本。
const VERSION = 'astra-v29.0-2027-01-01';   // Round 29：星门门楣长卷 + 环心观景口门楣（图集 D 重排，dir 两格迁入 B）
const CORE = [
  './ASTRA.html',
  './astra.webmanifest',
  '../assets/pwa/astra-192.png',
  '../assets/pwa/astra-512.png',
  '../assets/pwa/astra-maskable-512.png',
];

self.addEventListener('install', (e) => {
  e.waitUntil(
    caches.open(VERSION)
      .then((c) => c.addAll(CORE).catch(() => c.add('./ASTRA.html')))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k.startsWith('astra-') && k !== VERSION).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== location.origin) return;

  // 页面导航：联网时**优先网络**（一刷新就是最新构建），断网才回落到缓存。
  // 缓存优先会让发版后用户看两次旧版才发现更新（CIELO 第十一轮踩过这个坑）。
  if (req.mode === 'navigate') {
    e.respondWith((async () => {
      const cache = await caches.open(VERSION);
      const cached = await cache.match('./ASTRA.html');
      const net = await fetch(req).catch(() => null);
      if (net && net.ok) {
        cache.put('./ASTRA.html', net.clone()).catch(() => {});
        return net;
      }
      return cached || net || new Response('离线且没有缓存，请先联网打开一次。', { status: 503, headers: { 'content-type': 'text/plain; charset=utf-8' } });
    })());
    return;
  }

  // 其余同源资源：缓存优先，缺了再取网络并补进缓存
  e.respondWith(
    caches.match(req).then((hit) => hit || fetch(req).then((res) => {
      if (res && res.ok) {
        const copy = res.clone();
        caches.open(VERSION).then((c) => c.put(req, copy));
      }
      return res;
    }).catch(() => hit))
  );
});
