# ONE WORLD MATRIX — Work & Economy Provider Runtime Wave 3

## الهدف
هذه الحزمة تنقل Work & Economy من **Provider Capability Baseline** إلى أول Runtime Adapter حقيقي لمجال **الوظائف + المهارات + الاستكشاف المهني + المطابقة المهنية**.

## ما تم تثبيته
- ESCO: مصدر رسمي أوروبي للوظائف والمهارات والعلاقات بينها.
- O*NET: مصدر رسمي لبيانات المهن والمهارات والمعرفة والأنشطة المهنية.
- المطابقة الحالية **ليست محرك وظائف شاغرة**؛ لا يوجد اختلاق لإعلانات وظائف. هذا المحرك يطابق المستخدم مع مهن/مهارات من taxonomies رسمية.
- O*NET يحتاج `ONET_API_KEY`.
- ESCO يستخدم Web API ويمكن لاحقاً نقل الحمل إلى Local API عند الحاجة للأداء والاستقلالية.
- لا توجد أي عملية دفع أو تقديم وظيفة أو معاملة مالية في هذه الموجة.

## المسارات
- `GET /api/runtime/work-economy/career/search?keyword=software%20engineer`
- `POST /api/runtime/work-economy/career/match` body: `{ "keyword": "software engineer", "skills": ["python", "databases"] }`
- `GET /api/runtime/work-economy/career/onet/15-1252.00`

## حدود صارمة
هذه الموجة لا تدعي وجود live vacancies. البحث عن الوظائف الشاغرة يحتاج Vacancy Provider مستقل، وسيأتي كموجة منفصلة.

## التطبيق على Termux
الحزمة لا تعني أنها مطبقة. التطبيق الفعلي فقط عبر `APPLY_ONE_WORLD_WORK_ECONOMY_PROVIDER_RUNTIME_WAVE3.sh` داخل `$HOME/one-world` مع recovery snapshot وفحوص آلية.
