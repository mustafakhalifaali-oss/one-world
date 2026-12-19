# One World Matrix — PostgreSQL Hardening V1

## نطاق هذه الحزمة
- استبدال Repository بواجهة V2 تحفظ ترتيب الصفوف عبر `position`.
- السماح بتكرار `record_id` لأن المفتاح الأساسي هو `(collection, position)`.
- إضافة `mutate()` لتوفير read-modify-write ذري داخل transaction وقفل لكل collection.
- إضافة قفل عام إلى Migration Runner ومنع تعديل checksum لترحيل سابق.
- جعل Cutover Gate يفحص ملفات backend تلقائياً ويمنع الانتقال ما دامت أنماط read/write القديمة موجودة.
- Migration إضافي فقط؛ لا يحذف ولا ينسخ بيانات من الجداول القديمة.

## تحذير مهم
هذه الحزمة **لا تنفذ نقل JSON إلى PostgreSQL**، ولا تغيّر `DATABASE_DRIVER`، ولا تشغّل migrations تلقائياً.
المسارات الحالية ما زالت تحتوي عمليات `read()` ثم `write()`؛ لذلك سيمنع Cutover Gate الانتقال إلى PostgreSQL حتى تحويل هذه العمليات إلى `mutate()` ومراجعتها.

## التثبيت
1. انسخ ملف tar.gz إلى مجلد المشروع `~/one-world`.
2. فك الضغط في مجلد مؤقت:
   `mkdir -p /tmp/owm-hardening-v1 && tar -xzf OWM_POSTGRES_HARDENING_V1.tar.gz -C /tmp/owm-hardening-v1`
3. شغّل:
   `bash /tmp/owm-hardening-v1/install.sh "$HOME/one-world"`
4. راجع التقرير الناتج في `reports/`.
5. لا تشغّل أي migration أو تغيّر متغيرات البيئة في هذه المرحلة.

المثبت ينشئ نسخاً احتياطية للملفات التي سيستبدلها، ويتحقق من الملفات الأربعة المحمية قبل وبعد التطبيق. إذا لم يستطع التحقق منها فسيتوقف.

## ما لا تغطيه V1
- تحويل كل مسارات التطبيق إلى `mutate()`؛ يحتاج ذلك تغييرات منطقية على مستوى كل عملية.
- أداة نقل JSON إلى PostgreSQL.
- اختبار اتصال حقيقي أو E2E؛ يتطلب ذلك بيئة PostgreSQL وبيانات اعتماد محلية لا تُرسل إلى المحادثة.
