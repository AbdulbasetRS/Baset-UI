# Baset-UI

مكتبة واجهات (CSS + JavaScript) تعمل مباشرة في المتصفح بدون Build Tools، مع موقع Documentation.

**الحالة: لا إصدار منشور بعد (`0.0.0-foundation`).** المنفذ: Design Tokens وLayout وUtilities، ونواة JavaScript (`BUI`) مع Theme Manager (ثيما default وocean) وLocale Manager (en وar وfr)، ونظام الأيقونات (67 أيقونة بستة أوزان)، و38 صفحة مكون موثقة (Core وExtensions)، وصفحات Get Started وAccessibility وExtensions Overview وDevelopment في موقع التوثيق. كل الاختبارات أُجريت على Chromium فقط. لم تُختبر Firefox وSafari وقارئات الشاشة وأجهزة اللمس. الملفات غير مضغوطة ولا يوجد رابط CDN. الإسناد والتراخيص: [THIRD_PARTY.md](THIRD_PARTY.md). سجل التغييرات: [CHANGELOG.md](CHANGELOG.md).

**الإصدار 1.0.0 معلّق** بانتظار مهمة تحديث التصميم؛ لم يُرفع رقم الإصدار. أمثلة تطبيقية مستقلة في [examples/](examples/) (Landing وDashboard وForm).

## الروابط
- المستودع (المصدر الأساسي): https://github.com/AbdulbasetRS/Baset-UI
- موقع التوثيق (GitHub Pages): https://abdulbasetrs.github.io/Baset-UI/

## التشغيل محلياً
افتح `index.html` مباشرة، أو استخدم أي خادم ساكن، مثلاً `python3 -m http.server` ثم افتح `http://localhost:8000`.

## النشر
GitHub Pages من فرع `main` والمجلد الجذر.

## للمطورين وأدوات الذكاء الاصطناعي
ابدأ من [instructions/README.md](instructions/README.md). هو المرجع الإلزامي لكل مهمة.

## الاصطلاحات
Prefix `bui-` و JavaScript Namespace `BUI`. التفاصيل: [NAMING_CONVENTIONS](instructions/NAMING_CONVENTIONS.md).

## الترخيص
MIT (مبدئي، بانتظار تأكيد المالك). انظر [LICENSE](LICENSE).
