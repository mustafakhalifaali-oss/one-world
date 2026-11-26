# ONE WORLD MATRIX — Travel Runtime → V11 Integration V1

الحزمة التالية هي الخطوة الهندسية بعد Runtime Contract Engine V1: ربط عقد السفر بمحرك V11 نفسه مع الحفاظ على الخدمات الـ285 وعدم تغيير الـIDs.

## ما تضيفه
- Registry موحد لعقود السفر الـ13 مع **545 option atoms**.
- UI ديناميكية تقرأ Service Option Universe بدل افتراض عدد ثابت من المجموعات.
- جميع structured inputs للعقد تظهر ديناميكيًا.
- queryFromForm يمرر الحقول الديناميكية إلى API بدل حصرها في travel-hotels فقط.
- Backend runtime contract API: `/api/runtime/travel-contract` و `/api/runtime/travel-contract/<serviceId>`.
- تحقق آلي: 13 عقد سفر، 545 atom، عدم التكرار، بقاء 285 خدمة، وعدم كسر بناء V11.
- Recovery snapshot + APPLICATION_RECORD عند التطبيق.

## سياسة التشغيل
هذه الحزمة لا تعتبر مطبقة بمجرد تنزيلها. التطبيق الحقيقي يتم فقط بتشغيل `APPLY_ONE_WORLD_TRAVEL_RUNTIME_V11_INTEGRATION_V1.sh` داخل المشروع المقصود، وفق سياسة Service Option Universe.

## ما لم ندّعه
هذه الحزمة لا تدّعي أن 13 خدمة أصبحت كلها transactional. الحجز والدفع يبقيان مشروطين بقدرة المزود والتنفيذ والدفع. Flight/Hotel provider integration يبقى مسارًا مستقلًا ويجب ألا تعرض الواجهة إجراء Book إذا لم تكن الشروط متحققة.

## أساس البحث
IATA NDC/ONE Order/Payment، Booking.com Demand API، Google Places، Google Routes. هذه المصادر تدعم فصل Offer/Order/Payment، الفلاتر الغنية، وتصميم المدخلات التشغيلية؛ ولا تُستخدم لاختراع قدرات غير مدعومة.
