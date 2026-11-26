# ONE WORLD MATRIX — Work & Economy Vacancy Runtime Wave 4

هذه الحزمة تضيف طبقة البحث عن الشواغر الفعلية فوق Runtime Wave 3.

## Providers
- Jooble REST API: بحث بالكلمات والموقع والصفحة، مع قيود المفتاح الإقليمي وحصة الخطة المجانية كما في وثائق Jooble الحالية.
- USAJOBS REST API: إعلانات الوظائف الحكومية الأمريكية المفتوحة، ويتطلب API Key وUser-Agent email.

## التصميم
`Vacancy Query -> Provider Adapters -> Normalized Vacancy -> ESCO/O*NET Matching (Wave 3) -> Fit/Skill Gaps -> Next Action`

لا يتم تنفيذ التقديم على الوظيفة من هذه الطبقة. `apply/submit` غير مفعّل؛ النتيجة Discovery فقط، وتحتوي كل نتيجة على المصدر والوقت والرابط.

## EURES
تم اعتماد EURES كمصدر/مرجع أوروبي رسمي في البحث، لكن لم يتم اختراع API غير موثق. EURES يعلن وجود ملايين الشواغر والمطابقة ويستخدم ESCO في ترميز المهن والمهارات، ولذلك يُضاف كمسار Provider رسمي عندما تتوفر واجهة/قناة تكامل موثقة ومسموح بها.

## Credentials
`JOOBLE_API_KEY`, `JOOBLE_COUNTRY`, `USAJOBS_API_KEY`, `USAJOBS_EMAIL`.

الحزمة GENERATED وليست APPLIED إلى Termux.
