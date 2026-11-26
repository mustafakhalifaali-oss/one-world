# ONE WORLD MATRIX — Travel Runtime Contract Engine V1

الحالة: GENERATED / NOT APPLIED

هذه الحزمة تحول عقود السفر V2 إلى طبقة Runtime قابلة للاستهلاك من واجهة V11 وطبقة التنفيذ، مع الحفاظ على 13 خدمة سفر و545 option/capability atoms.

## ما الذي تم بناؤه
- Registry موحد لـ 13 خدمة سفر.
- Service Option Universe كامل لكل خدمة؛ لا يوجد حد عددي مصطنع.
- Structured inputs + conditional inputs.
- مسارات تنفيذ مميزة للرحلات والفنادق.
- توجيه رسمي لخدمات التأشيرات والهجرة.
- فصل العلاقات/رحلات المستخدم عن option chips.
- Result normalization.
- Action gating: الحجز لا يظهر كإجراء تنفيذي إلا عند توفر provider execution + payment.
- Validator آلي مدمج.
- Apply script ينشئ recovery snapshot وسجل تطبيق.

## قاعدة مهمة
هذه الحزمة لا تدّعي أن كل خدمة سفر أصبحت live transaction. هي Runtime Contract Engine يحدد ما يمكن عرضه وتنفيذه بناءً على حالة provider/payment الفعلية.

## البحث المرجعي
- IATA NDC: Offer/Order/Customer Payment.
- IATA Payment Services: الدفع جزء استراتيجي من Modern Airline Retailing.
- Booking.com Demand API: فلاتر الإقامة، الدفع، الإلغاء، تفاصيل الغرف.
- Google Places: أنواع أماكن متعددة وفلاتر قابلة للاستخدام.
- Geoapify Places: فئات هرمية وشروط accessibility/Wi-Fi وغيرها.
- Google Routes: route modifiers مثل تجنب الرسوم/الطرق السريعة والعبّارات.

## التطبيق في Termux
لا تعتبر الملفات مطبقة بمجرد تنزيل ZIP. التطبيق الفعلي يتم فقط بتشغيل `APPLY_ONE_WORLD_TRAVEL_RUNTIME_CONTRACT_ENGINE_V1.sh` من الحزمة ضد `$HOME/one-world` أو تحديد `ONE_WORLD_ROOT`.
