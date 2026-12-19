# One World Matrix — خارطة التشغيل والنشر العام

1. **قاعدة البيانات (PostgreSQL):** تطبيق `database/owm_complete_schema.sql` على خادم PostgreSQL سحابي (مثل Neon / Render PostgreSQL) وضبط `DATABASE_URL` في متغيرات البيئة.
2. **الحسابات والصلاحيات:** تفعيل المصادقة وإدارة الجلسات والأدوار (`user`, `provider`, `moderator`, `admin`) عبر `backend/owm-core-engine.js`.
3. **السوق والاشتراكات والمدفوعات:** إدارة الخطط (`free`, `plus`, `pro`, `enterprise`) وطلبات الخدمات، وتفعيل الخصم المالي الحقيقي فقط بعد ضبط `OWM_LIVE_CHARGES_ENABLED=true` واستكمال إعداد بوابة الدفع.
4. **النشر العام والهواتف:** ربط النطاق العام الرسمي عبر HTTPS، وتفعيل `manifest.webmanifest` و`sw.js` لتجربة التطبيق التقدمي على الهواتف والأجهزة المختلفة.
