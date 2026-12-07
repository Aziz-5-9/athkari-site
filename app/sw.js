'use strict';
// أذكاري — عامل خدمة للعمل دون إنترنت. لا تتبّع، ولا طلبات لجهات خارجية.
const VERSION = '0a597e0904e40332';
const CACHE = 'athkari-' + VERSION;
const PRECACHE = ["./", "assets/AssetManifest.bin", "assets/AssetManifest.bin.json", "assets/FontManifest.json", "assets/NOTICES", "assets/assets/data/azkar.json", "assets/assets/data/jawami.json", "assets/assets/data/places.json", "assets/assets/fonts/Amiri-Bold.ttf", "assets/assets/fonts/Amiri-OFL.txt", "assets/assets/fonts/Amiri-Regular.ttf", "assets/assets/fonts/IBMPlex-OFL.txt", "assets/assets/fonts/IBMPlexSansArabic-Light.ttf", "assets/assets/fonts/IBMPlexSansArabic-Medium.ttf", "assets/assets/fonts/IBMPlexSansArabic-Regular.ttf", "assets/assets/fonts/IBMPlexSansArabic-SemiBold.ttf", "assets/assets/fonts/KFGQPC-Hafs-v18.ttf", "assets/assets/licenses/DATA-NOTICES.txt", "assets/assets/licenses/KFGQPC-Hafs-EULA.txt", "assets/assets/licenses/geonamescache-MIT.txt", "assets/assets/licenses/hijridate-MIT.txt", "assets/assets/quran/layout.json", "assets/assets/quran/quran.json", "assets/fonts/MaterialIcons-Regular.otf", "assets/fonts/fallback/Roboto-Regular.ttf", "assets/packages/flutter_local_notifications_web/web/notifications_service_worker.js", "assets/packages/material_ui/shaders/ink_sparkle.frag", "assets/shaders/ink_sparkle.frag", "assets/shaders/stretch_effect.frag", "favicon.png", "flutter.js", "flutter.js.map", "flutter_bootstrap.js", "icons/Icon-192.png", "icons/Icon-512.png", "icons/Icon-maskable-192.png", "icons/Icon-maskable-512.png", "icons/apple-touch-icon.png", "main.dart.js", "manifest.json", "privacy.html", "version.json"];

self.addEventListener('install', (event) => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    await cache.addAll(PRECACHE.map((u) => new Request(u, {cache: 'reload'})));
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    for (const key of await caches.keys()) {
      if (key.startsWith('athkari-') && key !== CACHE) await caches.delete(key);
    }
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;           // لا نتدخل في أي طلب خارجي
  const scope = new URL(self.registration.scope);
  if (!url.pathname.startsWith(scope.pathname)) return;       // نطاق التطبيق فقط

  // الصفحة الرئيسية: الشبكة أولًا (لتصل التحديثات)، ثم النسخة المحفوظة دون إنترنت.
  if (req.mode === 'navigate') {
    event.respondWith((async () => {
      const cache = await caches.open(CACHE);
      try {
        const res = await fetch(req);
        if (res.ok) cache.put('./', res.clone());
        return res;
      } catch (e) {
        return (await cache.match('./')) || Response.error();
      }
    })());
    return;
  }

  // بقية الملفات: من الذاكرة أولًا، وما لم يُحفظ بعدُ (مثل محرك العرض) يُحفظ عند أول تحميل.
  event.respondWith((async () => {
    const cache = await caches.open(CACHE);
    const key = url.pathname.endsWith('/sw.js') ? null : req;
    const hit = key && await cache.match(req, {ignoreSearch: true});
    if (hit) return hit;
    const res = await fetch(req);
    if (key && res.ok && res.type === 'basic') cache.put(req, res.clone());
    return res;
  })());
});
