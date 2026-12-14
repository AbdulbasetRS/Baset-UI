# قواعد الاختبار

> الحالة: لا توجد أطر اختبار مثبتة. يوجد اختبار يدوي ذاتي التشغيل واحد: `tests/manual/core.html` (Task 05)، واختبار آلي بلا Dependencies لتطابق مفاتيح i18n: `node tests/i18n-keys.js` (Task 06)، وفحص الأيقونات: `node tools/build-icons.js --check` (Task 07: يتحقق من الأوزان الستة لكل أيقونة ومن أن الملفات المولَّدة حديثة). اختيار أداة اختبار آلية = إضافة Dependency تحتاج موافقة ([AI_RULES.md](AI_RULES.md)).

> Task 13: صفحة الاختبار اليدوي `tests/manual/overlays.html` (مع Fixture `tests/manual/fixtures/overlay-content.html` لاختبار `url`، تحتاج http أو https). الاختبارات الآلية للسلوك نُفذت بمتصفح آلي خارج المستودع (Playwright/Chromium) ولا تُشحن لأنها تحتاج Dependency، وملخصها في CHANGELOG.

## المبدأ
لا مهمة مكتملة دون اختبار فعلي، ويُذكر في التقرير ما اختُبر وكيف وما لم يُختبر.

## الاختبارات المطلوبة لكل مهمة
| النوع | المطلوب |
|---|---|
| **تشغيل** | فتح `index.html` بدون أخطاء Console ولا طلبات 404 |
| **Static** | فحص صياغة JS/CSS/JSON (مثال `node --check`، تحقق JSON) |
| **RTL/LTR** | مراجعة بصرية للمكون بالاتجاهين |
| **Light/Dark** | مراجعة بالوضعين |
| **Responsive** | العروض المذكورة في [RESPONSIVE_DESIGN.md](RESPONSIVE_DESIGN.md)، ولا Horizontal Overflow |
| **Keyboard/A11y** | حسب [ACCESSIBILITY.md](ACCESSIBILITY.md) |
| **i18n** | تطابق مفاتيح كل ملفات `assets/i18n/*.json`: `node tests/i18n-keys.js` |
| **JS Lifecycle** | init مرتين، destroy، عدم تسرب مستمعات |
| **التراجع** | المكونات المسجلة الأخرى لم تتأثر |

## التنظيم
- `tests/` تحتوي الاختبارات الآلية وصفحات الاختبار اليدوية (`tests/manual/{component}.html`).
- كل مكون له Checklist اختبار يدوي في صفحته أو في `tests/`.
- يجب أن يعمل أي اختبار بدون Build إن أمكن (اقتراح).

## قالب التقرير
قائمة بما اختُبر (+ البيئة/المتصفح/الأحجام)، النتيجة، وما لم يُختبر وسببه. ممنوع الادعاء بنجاح لم يُنفذ فعلاً.

> Task 15: صفحة الاختبار اليدوي `tests/manual/alert-toast.html` (Fixture معلن؛ تعمل من `file://` عدا تبديل اللغة الذي يحتاج http). الاختبارات الآلية (Playwright/Chromium) نُفذت خارج المستودع ولم تُشحن لأنها تحتاج Dependency، وملخصها في CHANGELOG.

> Task 16: صفحة الاختبار اليدوي `tests/manual/popover-menu.html` (Fixture معلن). الاختبارات الآلية (Playwright/Chromium) نُفذت خارج المستودع ولم تُشحن لأنها تحتاج Dependency، وملخصها في CHANGELOG. محاكاة اللمس: سياق بـ `has_touch` و`is_mobile` (يفعّل `pointer: coarse`)؛ `Emulation.setEmulatedMedia` لـ `pointer` لم يفعّل الاستعلام في Chromium المستعمل.

> Task 17: صفحة الاختبار اليدوي `tests/manual/select.html` (Fixtures معلنة؛ تحتاج http أو https لقراءة ملف الدول، وتبديل اللغة). الاختبارات الآلية (Playwright/Chromium) نُفذت خارج المستودع ولم تُشحن لأنها تحتاج Dependency، وملخصها في CHANGELOG. لاختبار Remote بشبكة بطيئة وخطأ وفراغ استعمل مفاتيح الصفحة.

> Task 18: صفحة الاختبار اليدوي `tests/manual/accordion-pagination.html` (Fixtures معلنة؛ تعمل من `file://`، ومبدل اللغة فيها يستخدم معجمين مسجلين داخل الصفحة فلا يحتاج http). الاختبارات الآلية (Playwright/Chromium) نُفذت خارج المستودع ولم تُشحن لأنها تحتاج Dependency، وملخصها في CHANGELOG. محاكاة اللمس: سياق بـ `has_touch` و`is_mobile`؛ Forced Colors: `forced_colors='active'` (محاكاة Chromium لا Windows الفعلي).

> Task 19: صفحة الاختبار اليدوي `tests/manual/carousel.html` (Fixtures معلنة؛ تبديل اللغة يقرأ `assets/i18n/{ar,fr}.json` فيحتاج http أو https). الاختبارات الآلية (Playwright/Chromium) نُفذت خارج المستودع ولم تُشحن لأنها تحتاج Dependency، وملخصها في CHANGELOG. محاكاة اللمس: سياق بـ `has_touch` و`is_mobile` مع أحداث لمس CDP (`Input.dispatchTouchEvent`)؛ أما `Input.synthesizeScrollGesture` فلم يمرر الصفحة في البيئة فلا يصلح لاختبار التمرير الرأسي. Reduced Motion: `reduced_motion='reduce'` في سياق المتصفح أو `emulate_media` أثناء الصفحة. Forced Colors: `forced_colors='active'` (محاكاة Chromium لا Windows الفعلي).

> Task 20: صفحة الاختبار اليدوي `tests/manual/date-time.html` (Fixtures معلنة؛ تعمل من `file://`، وتبديل اللغة يقرأ `ar.json` و`fr.json` فيحتاج http أو https). الاختبارات الآلية (Playwright/Chromium) نُفذت خارج المستودع ولم تُشحن لأنها تحتاج Dependency، وملخصها في CHANGELOG. المحرك يُختبر في 4 مناطق زمنية بـ `timezone_id` لسياق المتصفح (يغيّر `Date` المحلي). اللمس: سياق بـ `has_touch` و`is_mobile`؛ Reduced Motion: `reduced_motion='reduce'`؛ Forced Colors: `forced_colors='active'` (محاكاة Chromium لا Windows الفعلي). التباين يُقاس من الألوان المحسوبة بعد انتهاء الانتقالات (الانتقال القصير يعطي قيماً وسيطة خاطئة إن قيس مبكراً). لاختبار الفتح لأعلى استعمل مرتكزاً قرب أسفل الشاشة (في الصفحة كتلة طويلة لذلك).
> Task 20 (بعد النقل إلى Extension): أُعيدت كل الاختبارات على الـ Extension، وأضيفت فحوص التحميل: الـ Extension وحده (تحذير بلا استثناء)، مع Core قديم بلا `BUI.floating` (تحذير ولا شيء يُسجَّل)، الـ Core وحده (لا تتأثر السمات)، وبعد تحميلهما ما يُضاف للـ Global هو `BUI` فقط. الصفحات التي تستعمل المنتقيات تحمّل ملفي الـ Extension (صفحات التوثيق الثلاث و`tests/manual/date-time.html`).

> Task 21: صفحة الاختبار اليدوي `tests/manual/datatable.html` (Fixtures معلنة؛ تعمل من `file://`، وتبديل اللغة يقرأ `ar.json` و`fr.json` فيحتاج http أو https). الاختبارات الآلية (Playwright/Chromium) نُفذت خارج المستودع ولم تُشحن لأنها تحتاج Dependency، وملخصها في CHANGELOG. الأداء يُقاس بـ `performance.now()` داخل الصفحة (يتفاوت بين الأجهزة). لاختبار Remote استعمل مفاتيح الصفحة (فشل وفراغ وتأخير). الفحص الآلي للتسرب: عدد العقد وعدد مستمعي `document` و`documentElement` عبر CDP (`DOMDebugger.getEventListeners`) قبل وبعد 60 دورة إنشاء/تدمير.

> Task 22: صفحة الاختبار اليدوي `tests/manual/charts.html` (Fixtures معلنة؛ تعمل من `file://`، وتبديل اللغة يقرأ `ar.json` و`fr.json` فيحتاج http أو https). الاختبارات الآلية (Playwright/Chromium) نُفذت خارج المستودع ولم تُشحن لأنها تحتاج Dependency، وملخصها في CHANGELOG. **مقارنة Playground بالكود:** يُبنى مخطط جديد من نص Code Output داخل حاوية بنفس العرض والاتجاه وتُقارن `outerHTML` للـ SVG بعد حذف المعرفات والأنماط المضمنة بـ `outerHTML` المعاينة (60 حالة). **التباين:** يُقاس من الألوان المحسوبة لعناصر مؤقتة بخلفية `var(--bui-chart-N)` مقابل لون خلفية الصفحة وسطح `--bui-color-surface`. **التسرب:** عدّادات CDP (`Memory.getDOMCounters`) قبل وبعد 60 دورة إنشاء وتحديث وتبديل جدول وتدمير بعد تجميع المهملات. محاكاة اللمس: سياق بـ `has_touch` و`is_mobile`؛ Forced Colors: `forced_colors='active'` (محاكاة Chromium لا Windows الفعلي)؛ Reduced Motion: `reduced_motion='reduce'`.

> Task 23: صفحتا الاختبار اليدوي `tests/manual/maps.html` و`tests/manual/fixtures/maps-no-leaflet.html` (Fixtures معلنة؛ البلاطات من المزود المضبوط وتحتاج http أو https وإنترنت، وتبديل اللغة يقرأ `ar.json` و`fr.json`). الاختبارات الآلية (Playwright/Chromium) نُفذت خارج المستودع ولم تُشحن لأنها تحتاج Dependency، وملخصها في CHANGELOG. **بلاطات الاختبار الآلي مولدة:** بيئة الاختبار لا تصل إلى خادم OSM، فيرد Playwright (`route`) على طلبات البلاطات بصور PNG مولدة (وبـ `abort()` لاختبار الفشل)؛ وهذا يختبر سلوك المكون لا الخادم الحقيقي، ويجب ذكر ذلك في التقرير. هندسة العلامات تُقاس بمقارنة موضع رأس الدبوس بإسقاط Web Mercator المحسوب للإحداثي. التباين من الألوان المحسوبة؛ ألوان البلاطات (للعلامات) تقاس برسم عينة بفلتر الداكن وقراءة بكسلها. التسرب: عدّادات CDP (`Memory.getDOMCounters`) قبل وبعد 60 دورة إنشاء وتحديث وتدمير على **عنصر ثابت** يُعاد استعماله (حاوية تُحذف كل دورة تخفي تسرب مستمعي Leaflet). Reduced Motion: `reduced_motion='reduce'`. Forced Colors: `forced_colors='active'` (محاكاة Chromium). اللمس: سياق بـ `has_touch` و`is_mobile`.

> Task 24: صفحة الاختبار اليدوي `tests/manual/tabs-tooltip.html` (Fixtures معلنة؛ تعمل من `file://`). الاختبارات الآلية (Playwright/Chromium) نُفذت خارج المستودع ولم تُشحن لأنها تحتاج Dependency، وملخصها في CHANGELOG. اللمس: سياق بـ `has_touch` و`is_mobile` مع `page.tap` (أحداث `pointerType: touch`)؛ Reduced Motion: `reduced_motion='reduce'`؛ Forced Colors: `forced_colors='active'` (محاكاة Chromium لا Windows الفعلي). التباين يُقاس من الألوان المحسوبة بدمج الشفافية فوق خلفيات الآباء. تسرب المستمعات والعقد: عدّادات CDP (`Memory.getDOMCounters`) بعد تجميع المهملات قبل وبعد 60 دورة إنشاء/تدمير على **عنصر ثابت**. مقارنة Playground: بناء نسخة من نص Code Output وتهيئتها ومقارنتها بالمعاينة (60 حالة عشوائية لكل صفحة). **حساب بيئي:** `tests/manual/maps.html` تسجل أخطاء تحميل بلاطات لأن البيئة لا تصل لخادم OSM (متوقع منذ Task 23).

> Task 25: صفحة الاختبار اليدوي `tests/manual/tags-advanced-select.html` (Fixtures معلنة؛ تحتاج http أو https لقراءة ملف الدول وملفات اللغة). الاختبارات الآلية (Playwright/Chromium) نُفذت خارج المستودع ولم تُشحن لأنها تحتاج Dependency، وملخصها في CHANGELOG. **مقارنة الانحدار لـ Select الأساسي:** تحميل `tests/manual/select.html` مرتين، مرة بملفي `baset-ui.js` و`baset-ui.css` القديمين (عبر `route` في Playwright) ومرة بالجديدين، ومقارنة `outerHTML` لكل `.bui-select` (بعد حذف المعرفات) بعد التهيئة وبعد فتح كل واحد واختيار بالكيبورد، ومقارنة قيم `selectedOptions`. **مقارنة Playground بالكود:** يُبنى من نص Code Output عنصر جديد في حاوية خارج الشاشة ويُهيَّأ ويقارن `innerHTML` بالمعاينة بعد حذف المعرفات (40 حالة عشوائية لكل صفحة؛ لاحظ أن المعرفات المكررة مع المعاينة تسبب تحذيراً بلا اسم وصولي في الاختبار وحده). قياسات الأداء بـ `performance.now()` في الصفحة (تتفاوت بين الأجهزة). التباين: من الألوان المحسوبة لعناصر مؤقتة بعد دمج الشفافية فوق الخلفيات، في default وocean x Light وDark x LTR وRTL. محاكاة الفشل والتأخير والفراغ عبر مفاتيح الصفحة. **ملاحظة اختبارات الكيبورد:** النقر على خانة اختيار في الصفحة ينقل التركيز فيغلق الاقتراحات (متوقع)، فتُضبط الخانات بالسكربت في الاختبار.

> Task 26: صفحة الاختبار اليدوي `tests/manual/upload.html`. الاختبارات الآلية (Playwright/Chromium وخادم رفع مؤقت) خارج المستودع ولم تُشحن. المراجعة البصرية لازمة: فحوص السمات لم تكشف شريط تقدم ظاهراً رغم `hidden`.

> Task 27: صفحة الاختبار اليدوي `tests/manual/image-editor.html` (Fixtures معلنة تُولَّد وقت التشغيل؛ تحتاج http أو https لتبديل اللغة) وكتلة Range في `tests/manual/forms.html`. الاختبارات الآلية (Playwright/Chromium وخوادم محلية مؤقتة) نُفذت خارج المستودع ولم تُشحن لأنها تحتاج Dependency، وملخصها في CHANGELOG. **دقة التصدير:** صورة مولدة بـ PIL يشفّر كل بكسل فيها موضعه (PNG بلا فقد)، ثم يُقارن المخرج بـ `numpy` (`rot90` و`flip` والمقاطع) فرقاً صفرياً. **EXIF:** صور JPEG بوسم Orientation 6 و8 صنعها Pillow (الأبعاد والألوان بعد التصحيح). **CORS:** خادمان محليان على منفذين، أحدهما يرسل `Access-Control-Allow-Origin` والآخر لا. **الرفع:** خادم `do_POST` مؤقت يحلل `multipart` ويحفظ الملف المستلم لفحص اسمه ونوعه وأبعاده بـ Pillow. **الذاكرة:** `Memory.getDOMCounters` (العقد والمستمعون) بعد `HeapProfiler.collectGarbage` قبل وبعد دورات إنشاء/تدمير؛ ذاكرة `ImageBitmap` الأصلية لا تظهر في تلك العدادات، ويثبتها فقط استدعاء `close()` (مراجعة كود) وعودة حجم الـ Heap لمستواه. **اللمس:** `has_touch` و`is_mobile` وأحداث CDP (`Input.dispatchTouchEvent`) للسحب والقرص (محاكاة لا جهاز). **مسار البديل البكسلي:** بحذف الخاصية `filter` من `CanvasRenderingContext2D.prototype` أثناء الاختبار (محاكاة لغيابها في Safari القديم، لا تشغيل على Safari). عند تشغيل المتصفح بالسكربت الذي يرجع Promise في `evaluate` يتجمد الاختبار حتى يُحل الـ Promise: لف الاستدعاء بتعبير ينتهي بـ `0`.

> Task 28: صفحة الاختبار اليدوي `tests/manual/richtext.html`. الاختبارات الآلية (Playwright/Chromium) خارج المستودع ولم تُشحن. تشمل حزمة XSS بفحص قائمة السماح على المخرج والمحرر، واختباراً عشوائياً للتحرير، وIME عبر `Input.imeSetComposition`.
