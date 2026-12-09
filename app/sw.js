'use strict';
// أذكاري — عامل خدمة للعمل دون إنترنت. لا تتبّع، ولا طلبات لجهات خارجية.
// يحفظ ملفات التطبيق فقط (Cache Storage). بيانات المستخدم (المفضلة، التقدّم،
// الإعدادات، المسبحة، آخر صفحة في المصحف) محفوظة في localStorage ولا يمسّها هذا الملف أبدًا.
const VERSION = '70ee4178c300ae38';
const CACHE = 'athkari-' + VERSION;
const PRECACHE = ["./", "assets/AssetManifest.bin", "assets/AssetManifest.bin.json", "assets/FontManifest.json", "assets/NOTICES", "assets/assets/data/azkar.json", "assets/assets/data/jawami.json", "assets/assets/data/places.json", "assets/assets/fonts/Amiri-Bold.ttf", "assets/assets/fonts/Amiri-OFL.txt", "assets/assets/fonts/Amiri-Regular.ttf", "assets/assets/fonts/IBMPlex-OFL.txt", "assets/assets/fonts/IBMPlexSansArabic-Light.ttf", "assets/assets/fonts/IBMPlexSansArabic-Medium.ttf", "assets/assets/fonts/IBMPlexSansArabic-Regular.ttf", "assets/assets/fonts/IBMPlexSansArabic-SemiBold.ttf", "assets/assets/fonts/KFGQPC-Hafs-v18.ttf", "assets/assets/fonts/NotoNaskh-OFL.txt", "assets/assets/fonts/NotoNaskhArabic-Bold.ttf", "assets/assets/fonts/NotoNaskhArabic-Regular.ttf", "assets/assets/fonts/NotoNaskhArabic-SemiBold.ttf", "assets/assets/licenses/DATA-NOTICES.txt", "assets/assets/licenses/KFGQPC-Hafs-EULA.txt", "assets/assets/licenses/geonamescache-MIT.txt", "assets/assets/licenses/hijridate-MIT.txt", "assets/assets/quran/layout.json", "assets/assets/quran/quran.json", "assets/fonts/MaterialIcons-Regular.otf", "assets/fonts/fallback/Roboto-Regular.ttf", "assets/packages/flutter_local_notifications_web/web/notifications_service_worker.js", "assets/packages/material_ui/shaders/ink_sparkle.frag", "assets/shaders/ink_sparkle.frag", "assets/shaders/stretch_effect.frag", "favicon.png", "flutter.js", "flutter_bootstrap.js", "icons/Icon-192.png", "icons/Icon-512.png", "icons/Icon-maskable-192.png", "icons/Icon-maskable-512.png", "icons/apple-touch-icon.png", "main.dart.js", "manifest.json", "version.json"];
// بدونها لا يعمل التطبيق؛ فشل أيٍّ منها يُفشل التثبيت ليُعاد لاحقًا بدل نسخة ناقصة.
const CORE = ['./', 'flutter_bootstrap.js', 'flutter.js', 'main.dart.js', 'manifest.json',
  'version.json', 'assets/AssetManifest.bin', 'assets/AssetManifest.bin.json', 'assets/FontManifest.json'];

self.addEventListener('install', (event) => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    // كل ملف على حدة: ضعف الشبكة في ملف ثانوي لا يمنع وصول التحديث.
    const results = await Promise.allSettled(PRECACHE.map(async (u) => {
      const res = await fetch(new Request(u, {cache: 'reload'}));
      if (!res.ok) throw new Error(u);
      await cache.put(u, res);
    }));
    const failed = PRECACHE.filter((u, i) => results[i].status === 'rejected');
    if (failed.some((u) => CORE.includes(u))) throw new Error('core files missing');
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    // حذف ذاكرة ملفات النسخ السابقة فقط (athkari-*). لا شيء غيرها.
    for (const key of await caches.keys()) {
      if (key.startsWith('athkari-') && key !== CACHE) await caches.delete(key);
    }
    await self.clients.claim();
  })());
});

self.addEventListener('message', (event) => {
  if (event.data === 'SKIP_WAITING') self.skipWaiting();
});

async function networkFirst(req, cacheKey) {
  const cache = await caches.open(CACHE);
  try {
    const res = await fetch(req, {cache: 'no-cache'});
    if (res.ok && res.type === 'basic') cache.put(cacheKey || req, res.clone());
    return res;
  } catch (e) {
    return (await cache.match(cacheKey || req, {ignoreSearch: true})) || Response.error();
  }
}

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;           // لا نتدخل في أي طلب خارجي
  const scope = new URL(self.registration.scope);
  if (!url.pathname.startsWith(scope.pathname)) return;       // نطاق التطبيق فقط
  const path = url.pathname.slice(scope.pathname.length);
  if (path === 'sw.js') return;                               // يتولاه المتصفح مباشرة

  // الصفحة وملف الإصدار: الشبكة أولًا (لتصل التحديثات)، ثم المحفوظ دون إنترنت.
  if (req.mode === 'navigate') { event.respondWith(networkFirst(req, './')); return; }
  if (path === 'version.json') { event.respondWith(networkFirst(req)); return; }

  // بقية الملفات من ذاكرة هذا الإصدار (متّسقة مع بعضها)، وما لم يُحفظ يُحفظ عند أول تحميل.
  event.respondWith((async () => {
    const cache = await caches.open(CACHE);
    const hit = await cache.match(req, {ignoreSearch: true});
    if (hit) return hit;
    const res = await fetch(req);
    if (res.ok && res.type === 'basic') cache.put(req, res.clone());
    return res;
  })());
});
