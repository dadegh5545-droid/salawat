/*
 * عامل الخدمة — يجعل «صلاتي» يعمل دون إنترنت.
 *
 * الاستراتيجية:
 *   • ملفّ الواجهة (index.html): الشبكة أوّلاً ثم المخزَّن. هكذا يصل
 *     المستخدم إلى أحدث نسخة متى توفّرت الشبكة، ولا يعلق على نسخة قديمة.
 *   • الأصول ذات البصمة (js/ttf/png): المخزَّن أوّلاً. اسمها يتغيّر مع كل
 *     بناء، فالمخزَّن منها لا يقدُم أبداً.
 *
 * ترقية النسخة: CACHE يحمل بصمة البناء، فكل نشر يبني مخزناً جديداً ويحذف
 * ما قبله، و skipWaiting + clients.claim يجعلان النسخة الجديدة تتولّى فوراً.
 */

const CACHE = 'salati-__BUILD_ID__';

/**
 * ما يُخزَّن مسبقاً وقت التثبيت.
 *
 * القائمة تُحقن وقت البناء لأن أسماء الحزمة والخطوط تحمل بصمة المحتوى.
 * التخزين الكسول وحده لا يكفي: الحزمة تُطلب قبل أن يتولّى عامل الخدمة
 * في أوّل زيارة، فلا تمرّ عليه ولا تُخزَّن، ويفشل الإقلاع دون إنترنت.
 */
/**
 * السطر التالي يستبدله scripts/post-build.mjs بقائمة أصول البناء.
 * تركه فارغاً يُبقي الملف صالحاً للتشغيل: يفقد التطبيق العمل دون
 * إنترنت وحده، بدل أن يفشل تسجيل عامل الخدمة من أساسه.
 */
const BUILD_ASSETS = [];

const PRECACHE = ['/', '/index.html', '/manifest.webmanifest', '/offline.html'].concat(
  BUILD_ASSETS,
);

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(CACHE)
      .then((cache) =>
        // نخزّن كلاً على حدة: فشل ملف واحد يجب ألّا يُفشل التثبيت كلّه،
        // بخلاف addAll التي ترفض الدفعة بأكملها عند أوّل إخفاق
        Promise.all(
          PRECACHE.map((url) =>
            cache.add(new Request(url, { cache: 'reload' })).catch(() => undefined),
          ),
        ),
      )
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))),
      )
      .then(() => self.clients.claim()),
  );
});

/** أصل ذو بصمة في اسمه: محتواه ثابت، فالمخزَّن منه يكفي */
function isFingerprinted(url) {
  return (
    /\/_expo\/static\//.test(url.pathname) ||
    /\.(?:js|ttf|otf|woff2?|png|jpg|jpeg|svg|ico)$/.test(url.pathname)
  );
}

self.addEventListener('fetch', (event) => {
  const { request } = event;

  if (request.method !== 'GET') return;

  const url = new URL(request.url);
  // لا نتدخّل في نطاق غير نطاقنا
  if (url.origin !== self.location.origin) return;

  // ── طلب تصفّح: الشبكة أوّلاً حتى لا يعلق المستخدم على نسخة قديمة
  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request)
        .then((response) => {
          const copy = response.clone();
          void caches.open(CACHE).then((cache) => cache.put('/index.html', copy));
          return response;
        })
        .catch(async () => {
          const cache = await caches.open(CACHE);
          return (
            (await cache.match('/index.html')) ||
            (await cache.match('/offline.html')) ||
            new Response('غير متصل', {
              status: 503,
              headers: { 'content-type': 'text/plain; charset=utf-8' },
            })
          );
        }),
    );
    return;
  }

  // ── أصل ذو بصمة: المخزَّن أوّلاً، ونحدّثه في الخلفية إن غاب
  if (isFingerprinted(url)) {
    event.respondWith(
      caches.match(request).then((hit) => {
        if (hit) return hit;

        return fetch(request).then((response) => {
          if (response.ok) {
            const copy = response.clone();
            void caches.open(CACHE).then((cache) => cache.put(request, copy));
          }
          return response;
        });
      }),
    );
  }
});

// يسمح للصفحة بطلب تفعيل النسخة الجديدة فوراً بعد إخبار المستخدم
self.addEventListener('message', (event) => {
  if (event.data === 'skip-waiting') void self.skipWaiting();
});
