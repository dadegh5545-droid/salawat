/*
 * حارس عامل الخدمة وترقيته.
 *
 * منطق التسجيل يعيش في `public/index.html` لا في وحدة قابلة للاستيراد،
 * فنفحص نصّه. الانحدار الذي يحرسه حقيقي ووقع فعلاً: بلا `update()` يبقى
 * المستخدم على نسخة قديمة إلى الأبد لأن المتصفّح لا يفحص `sw.js` إلّا مع
 * طلب تصفّح، وتطبيقٌ مثبّت قد يبقى مفتوحاً أياماً بلا طلب واحد. وبلا
 * `controllerchange` تبقى الصفحة على حزمة قديمة حُذفت من المخزن.
 */

import fs from 'node:fs';
import path from 'node:path';

const PUBLIC = path.join(__dirname, '..', '..', 'public');

const read = (file: string) => fs.readFileSync(path.join(PUBLIC, file), 'utf8');

describe('تسجيل عامل الخدمة وترقيته', () => {
  const html = read('index.html');

  it('يسجّل عامل الخدمة بعد الإقلاع لا قبله', () => {
    expect(html).toMatch(/navigator\.serviceWorker\s*\n?\s*\.?register\(['"]\/sw\.js['"]\)/);
    expect(html).toContain("window.addEventListener('load'");
  });

  it('يفحص وجود نسخة جديدة عند الفتح وعند العودة إلى التبويب', () => {
    expect(html).toContain('registration.update()');
    expect(html).toContain("document.addEventListener('visibilitychange'");
    expect(html).toContain("document.visibilityState === 'visible'");
  });

  it('يعيد تحميل الصفحة عند تولّي نسخة جديدة، مرّةً واحدة', () => {
    expect(html).toContain("addEventListener('controllerchange'");
    expect(html).toContain('window.location.reload()');

    // حارسٌ ضدّ حلقة إعادة تحميل لا تنتهي
    expect(html).toContain('reloading');
    expect(html).toMatch(/if \(reloading\) return/);
  });

  it('لا يعيد التحميل عند أوّل تولٍّ — الصفحة حينها محمَّلة من الشبكة', () => {
    expect(html).toMatch(/var controlled = !!navigator\.serviceWorker\.controller/);
    expect(html).toMatch(/if \(!controlled\)/);
  });

  it('فشل التسجيل لا يعطّل التطبيق', () => {
    expect(html).toContain('.catch(');
  });
});

describe('عامل الخدمة نفسه', () => {
  const sw = read('sw.js');

  it('يتولّى فوراً بدل انتظار إغلاق كل التبويبات', () => {
    expect(sw).toContain('self.skipWaiting()');
    expect(sw).toContain('self.clients.claim()');
  });

  it('اسم المخزن يحمل بصمة البناء فيبطل القديم مع كل نشر', () => {
    expect(sw).toContain('__BUILD_ID__');
    // موضع الحقن الذي يعتمده scripts/post-build.mjs
    expect(sw).toContain('const BUILD_ASSETS = [];');
  });

  it('يحذف المخازن القديمة عند التفعيل', () => {
    expect(sw).toMatch(/caches\s*\n?\s*\.keys\(\)/);
    expect(sw).toContain('caches.delete');
  });

  it('يخزّن صفحة الانقطاع ويعود إليها عند تعذّر كل شيء', () => {
    expect(sw).toContain("'/offline.html'");
    expect(sw).toContain("cache.match('/offline.html')");
  });

  it('طلب التصفّح من الشبكة أوّلاً حتى لا يعلق المستخدم على نسخة قديمة', () => {
    expect(sw).toContain("request.mode === 'navigate'");
  });
});

describe('صفحة الانقطاع', () => {
  const offline = read('offline.html');

  it('عربية باتجاه صحيح وفيها زرّ إعادة محاولة', () => {
    expect(offline).toContain('lang="ar"');
    expect(offline).toContain('dir="rtl"');
    expect(offline).toContain('لا يوجد اتصال');
    expect(offline).toContain('إعادة المحاولة');
  });
});
