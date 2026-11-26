# ONE WORLD WORK & ECONOMY — Career Intelligence & Application Optimization Wave 12

الهدف: تحويل نتائج Waves 1–11 إلى طبقة ذكاء تقيس جودة المطابقة، فجوات المهارات، أثر المهارات على نتائج الطلبات، وتقارن المسارات المهنية البديلة.

## المسار
Profile → Jobs → Applications → Outcomes → Intelligence → Recommendations → Learning/Application revision.

## API
POST /api/runtime/work-economy/career/intelligence

## المخرجات
- applicationOptimization: جاهزية الطلب ومهارات مطابقة/ناقصة.
- skillImpact: مؤشرات ملاحظة تربط المهارات بنتائج مسجلة فقط، وليست سببية.
- careerAlternatives: المسارات البديلة وفجوات المهارات والوظائف المرتبطة.

## قيود السلامة
- لا تقديم وظائف أو نتائج غير موجودة في الإدخال.
- لا ادعاء توظيف أو قبول.
- لا رفض تلقائي.
- لا تقديم طلبات تلقائياً.
- لا تغيير ملف المستخدم دون إجراء صريح.
- مؤشرات skillImpact ارتباطية/وصفية وليست إثباتاً للسببية.

## مصادر التصميم
ESCO يدعم job matching وcareer management وlearning management، ويدعم اقتراح التدريب والمسارات المهنية؛ Europass يدعم الملف المهني وأهداف المهنة واقتراح الوظائف وإنشاء CV/cover letter؛ O*NET ينظم المهارات والتعليم والخبرة وخصائص العامل والعمل.
