# One World Matrix — V11 Final Local Image System

هذا الإصلاح يستبدل الاعتماد على `/api/images` وواجهات الصور الخارجية الخاصة بصور كروت الخدمات بنظام local-first deterministic.

## ما الذي يثبته النظام؟

- 285 service IDs من `app/data/services.js`.
- 285 SVG assets محلية، ملف واحد لكل service.
- 285 manifest entries بنفس المفاتيح بالضبط.
- لا توجد صور remote داخل service-card imagery.
- لا يوجد `_image-unavailable.svg` داخل manifest.
- لا يوجد تكرار في محتوى ملفات SVG.
- كل SVG يحتوي `data-ow-service-id` و`data-ow-domain` مطابقين للخدمة.
- `platform-v11.js` يستخدم manifest المحلي مباشرة.
- `hydrateImages()` في V11 لا يستدعي `/api/images` للخدمات، لذلك توقف البطء الناتج عن image API/rate limits.
- `index.html` يحمل manifest قبل `platform-v11.js` مع cache-busting version.

## التطبيق داخل Termux

من جذر المشروع:

```bash
cd ~/one-world
node scripts/build-service-visuals.mjs
node scripts/apply-v11-image-system.mjs
node --test scripts/test-service-images.test.mjs
```

بعد تشغيل backend:

```bash
node scripts/test-service-images-http.mjs
```

أو:

```bash
bash scripts/test-final-image-system.sh
```

النتيجة المطلوبة:

```text
1..11
# tests 11
# pass 11
# fail 0
IMAGE_HTTP_ALL_285=PASS
```

## تشغيل backend للفحص

```bash
cd ~/one-world
pkill -f "node backend/server.js" 2>/dev/null || true
nohup node backend/server.js > backend.log 2>&1 < /dev/null &
sleep 3
bash scripts/test-final-image-system.sh
```

## لماذا لا نستخدم صورة الإنترنت داخل كل service card؟

صور catalog ثابتة. الأفضل أن تكون assets محلية قابلة للنسخ والتخزين المؤقت مع versioned URLs، بدل الاعتماد على مصدر خارجي قد يرجع 429 أو يتعطل. MDN توصي بنمط cache-busting عبر version/hash عند تغيير الموارد الثابتة. كذلك توثّق أن service workers يمكنها تخزين assets محلياً لتقليل الاعتماد على الشبكة.  

المصادر:
- https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Headers/Cache-Control
- https://developer.mozilla.org/en-US/docs/Web/HTTP/Guides/Caching
- https://developer.mozilla.org/en-US/docs/Web/Progressive_web_apps/Guides/Caching

## ملاحظة مهمة

هذا النظام يستخدم **modern vector service visuals** وليس صوراً فوتوغرافية خارجية. الهدف هنا هو تثبيت الدلالة البصرية، إزالة 429، منع الصور القديمة/المطابقة الخاطئة، وجعل الـ285 service cards deterministic وقابلة للاختبار. يمكن بعد ذلك استبدال الخدمات المختارة بصور فوتوغرافية curated واحدةً واحدةً بدون تغيير wiring أو manifest contract.
