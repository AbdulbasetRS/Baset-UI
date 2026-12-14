# مسؤوليات ملفات Core

## `assets/css/baset-ui.css`
**المسؤولية (إلزامي):** كل ما هو مشترك للمكتبة:
- CSS Variables (Colors, Typography, Spacing, Borders, Shadows, Radius) و Theme Variables.
- Base/Reset الخفيف.
- Layout: Containers, Grid, Flex Utilities, Responsive Utilities.
- المكونات الأساسية الصغيرة والمشتركة (Buttons, Forms, Modals, Alerts, Toasts, Cards...).

**الحالة الحالية (Task 13):** Tokens كاملة (Light/Dark)، Base، Layout (Container/Grid)، Utilities (Flexbox وSpacing وDisplay وPosition وOverflow وVisibility وBorders)، وكل نسخ الـ Breakpoints، وقسم 6 (Components) فيه Avatar وBadge وButton وButton Group وCard وCheckbox وClose Button وDialog وDrawer وForm Controls وInput وList Group وProgress وRadio وSwitch (Task 09 إلى Task 13، وحجم `baset-ui.css` بعد Task 13: 246,749 بايت خام و34,507 gzip، النمط في [COMPONENT_DEVELOPMENT.md](COMPONENT_DEVELOPMENT.md)). في Task 10 صار `baset-ui.js` يحتوي أيضاً مكونين مسجلين (`avatar` و`progress`)، وفي Task 12 ثالثاً (`password-toggle`، `baset-ui.js` 64,750 بايت خام و15,029 gzip) بعد `window.BUI = BUI`، وفي Task 13 رابعاً وخامساً (`dialog` و`drawer`، مع Overlay Manager قبل `window.BUI`؛ `baset-ui.js` 85,789 بايت خام و20,244 gzip)، لأن لهما سلوكاً صغيراً لا يستقيم بـ CSS وحده (انظر [ARCHITECTURE.md](ARCHITECTURE.md)). نسخ الـ Breakpoints موجودة لـ Display وPosition (النوع فقط) وOverflow؛ لا نسخ لـ Visibility وBorders وz-index وOffsets وtruncate/line-clamp.

### ترتيب الأقسام داخل الملف (إلزامي)
1. Tokens  2. Dark Mode  3. Base  4. Layout  5. Utilities  6. Components (أبجدياً)  7. Responsive Utilities  8. Print/Reduced-motion.
كل قسم بتعليق ترويسة واضح.

**ملاحظات تنفيذ (Task 03):** القسم 7 يضم نسخ الـ Breakpoints لكل من القسمين 4 و5 (مرتبة تصاعدياً بعد القواعد الأساسية)، لأن Mobile First يتطلب أن تأتي نسخ `min-width` بعد الأساس. Utilities تستخدم `!important` (هذا هو الاستثناء المسموح)، لأنها تسبق Components في الترتيب. قواعد Tokens والاشتقاق في [RTL_LTR_AND_THEMES.md](RTL_LTR_AND_THEMES.md).

### قواعد
- لا ملف CSS مستقل لكل Component صغير.
- كل قيم الألوان والمسافات تأتي من Tokens، لا قيم مكتوبة مباشرة داخل المكونات (راجع [RTL_LTR_AND_THEMES.md](RTL_LTR_AND_THEMES.md)).
- تُستخدم Logical Properties.
- ممنوع `!important` إلا في Utilities المصممة لذلك.

## `assets/js/baset-ui.js`
**المسؤولية (إلزامي):** Core Initialization، Global Config، Theme Manager، Locale Manager، Overlay Manager (يحل محل Modal Manager)، Toast Manager، Shared Utilities، DOM Helpers، Component Initialization، Event Management.

**الحالة الحالية (Task 06):** منفذ: Theme Manager (`BUI.theme`) وLocale Manager (`BUI.locale`) إضافة إلى ما يلي من Task 05: Namespace `BUI`، Global Config (`BUI.config`)، Registry (`BUI.register`)، Init وInstances، Events، DOM Helpers، Utilities، Options Parser، Logger، وObserver اختياري. **منفذ في Task 13:** Overlay Manager (`BUI.overlay`) و`BUI.dialog` (الاسم المستعار `BUI.modal`) و`BUI.drawer`. **منفذ في Task 15:** Toast Manager (`BUI.toast`) ومكون `alert`، وخيار `toast` في `BUI.config`. الواجهة في [JAVASCRIPT_API.md](JAVASCRIPT_API.md).

قواعد: IIFE أو UMD بدون Modules كشرط، يعرّض `window.BUI` فقط، لا متغيرات Global أخرى. التفاصيل في [JAVASCRIPT_API.md](JAVASCRIPT_API.md).

## متى يصبح Component Extension مستقلاً؟
يكون Extension إذا تحقق **شرطان على الأقل** من التالية:
1. حجم CSS+JS المتوقع يتجاوز **15KB** غير مضغوطة (اقتراح للحد، يُراجع).
2. لا يحتاجه معظم المستخدمين في معظم الصفحات.
3. يعتمد على منطق ثقيل (حسابات، رسم Canvas/SVG، بيانات كبيرة).
4. يحتاج ملفات إضافية خاصة به (خطوط، بيانات، Workers).

أمثلة مرشحة (مستقبلي): Charts, DataTable, Rich Text Editor, Maps.

### آلية تسجيل Extensions (Task 05)
Extension سكربت مستقل يُحمَّل بعد `baset-ui.js` ويسجل مكوناته عبر الواجهة العامة فقط، دون تعديل Core ودون أي Global جديد:
```javascript
(function () {
    'use strict';
    if (!window.BUI) { console.warn('[BUI] DataTable: load baset-ui.js first.'); return; }
    BUI.register('data-table', {
        defaults: { perPage: 10 },
        create: function (element, options, context) { /* ... */ return { destroy: function () { /* ... */ } }; }
    });
})();
```
- يُحمَّل قبل `DOMContentLoaded` ليلتقطه الـ Init التلقائي، أو يستدعي `BUI.init()` بعد التسجيل.
- يفشل `register` (خطأ في Console ويرجع `null`) إن كان الاسم مسجلاً أو محجوزاً أو التعريف غير صالح؛ الـ Core لا يعرف أسماء الـ Extensions مسبقاً.
- الاسم kebab-case، ويُنشئ `BUI.dataTable` وسمة `data-bui-data-table` والأحداث `bui:data-table:*`. تعريف `create/defaults/variants` في [JAVASCRIPT_API.md](JAVASCRIPT_API.md).
- يلتزم بـ `destroy()` الذي يزيل كل ما أضافه.

### Extensions المنفذة
Image Editor (Task 27: `baset-ui-image-editor.js/css`، انظر قرار Task 27 أدناه) وTags Input (Task 25: `baset-ui-tags.js/css`، انظر قرار Task 25 أدناه) وMaps (Task 23: `baset-ui-maps.js/css` فوق Leaflet 1.9.4 المحلي، انظر قرار Task 23 أدناه) وCharts (Task 22: `baset-ui-charts.js/css`، محرك SVG خاص، انظر قرار Task 22 أدناه) والأيقونات (Task 07، CSS فقط) وCarousel (Task 19، CSS وJavaScript، انظر قرار Task 19 أدناه) وDataTable (Task 21: `baset-ui-datatable.js/css`، انظر قرار Task 21 أدناه) والتواريخ والأوقات (Task 20: `baset-ui-datetime.js/css`، Date Engine وCalendar وDate Picker وTime Picker، انظر قرار Task 20 أدناه).

### أول Extension منفذ: الأيقونات (Task 07)
`assets/css/extensions/baset-ui-icons.css` (CSS فقط، مولَّد). **استثناء موثق:** لا يسجل بـ `BUI.register` ولا يحتوي JavaScript لأنه لا سلوك له؛ التسجيل لازم فقط للمكونات ذات JS. يُحمَّل بعد `baset-ui.css`. التفاصيل في [ICONS_SYSTEM.md](ICONS_SYSTEM.md).

### قواعد الـ Extension
- ملفاته: `assets/css/extensions/baset-ui-{name}.css` و`assets/js/extensions/baset-ui-{name}.js`.
- يُحمَّل **بعد** Core ويتسجل عبر آلية تسجيل رسمية (مستقبلي: `BUI.register(...)`) دون تعديل Core.
- يلتزم بنفس معايير [COMPONENT_DEVELOPMENT.md](COMPONENT_DEVELOPMENT.md).
- يوثق في قسم Installation & Include الملفات المطلوبة وترتيبها.
- إن كان له نصوص، تُضاف مفاتيحه لجميع ملفات i18n.
- قرار جعل Component Extension يُسجل في [COMPONENTS_REGISTRY.md](COMPONENTS_REGISTRY.md) مع السبب.

### قرار Task 13: Dialog وDrawer في الـ Core لا Extension
حجم Dialog وDrawer معاً نحو 21KB خام JS و12KB خام CSS، أي يتجاوز حد 15KB (الشرط 1)، لكن الشرط 2 لا يتحقق: النوافذ المنبثقة مما يحتاجه معظم المواقع، و[CORE_ASSETS.md](CORE_ASSETS.md) نفسه يضع Modals ضمن الـ Core وModal Manager ضمن `baset-ui.js`. المطلوب شرطان على الأقل للجعل Extension، فيبقيان في الـ Core. Overlay Manager يُعرَّف قبل `window.BUI = BUI` (بنية تحتية)، والمكونان يُسجلان بعده كـ `avatar` و`progress`.

### قرار Task 15: Alert وToast في الـ Core لا Extension
الإضافة نحو 28.6KB خام JS (6.3KB gzip) و10.8KB خام CSS (1.7KB gzip) (`baset-ui.js` 114,415 بايت و`baset-ui.css` 257,517 بعد Task 15)، أي يتجاوز حد 15KB (الشرط 1). لكن: (1) هذا الملف نفسه يعدّ Toast Manager وAlerts من مسؤوليات الـ Core صراحة؛ (2) الشرط 2 غير متحقق، فالإشعارات مما تحتاجه معظم التطبيقات؛ (3) Toast يحتاج خطافاً داخل Overlay Manager (الـ Core لا يعرف أسماء الـ Extensions). المطلوب شرطان على الأقل للجعل Extension، فيبقيان في الـ Core. **ملاحظة:** الملف يُسلَّم غير مضغوط وفيه تعليقات كثيرة، وتقليله بالتصغير يحتاج موافقة على أداة (انظر RELEASE_AND_VERSIONING.md).

### قرار Task 16: Positioning Engine وPopover وMenu في الـ Core لا Extension
الإضافة نحو 46KB خام JS (10KB gzip) و12KB خام CSS (2.8KB gzip) (`baset-ui.js` 160,514 بايت و`baset-ui.css` 269,887 بعد Task 16)، أي يتجاوز حد 15KB (الشرط 1). لكن الشرط 2 غير متحقق: القوائم المنسدلة والنوافذ العائمة مما تحتاجه معظم المواقع، والمحرك بنية تحتية ستعتمد عليها Select (Task 17) وDate Picker وTooltip، والـ Core لا يعرف أسماء الـ Extensions فلا يمكن أن يكون المحرك في Extension تحمّله Select. المطلوب شرطان على الأقل للجعل Extension، فتبقى في الـ Core. ملاحظة: الملف يُسلَّم غير مضغوط وبتعليقات كثيرة (التصغير يحتاج موافقة على أداة).

### قرار Task 17: Select في الـ Core لا Extension
الإضافة 65,011 بايت JS (12,496 gzip) و17,038 بايت CSS (2,508 gzip) (`baset-ui.js` 225,525 بايت و`baset-ui.css` 286,925 بعد Task 17)، أي تتجاوز حد 15KB (الشرط 1). لكن الشرط 2 غير متحقق: القوائم المنسدلة مما تحتاجه معظم النماذج. وأهم من ذلك: المكون يعتمد على الطبقة العائمة الداخلية `floatingController` (التركيز والإغلاق بالنقر خارجاً وEsc والنقل إلى الـ Dialog المفتوح ونسخ الوضع والاتجاه)، وهي غير مُصدَّرة، والـ Core لا يعرف الـ Extensions، فإخراج Select إلى Extension يتطلب تصدير تلك الطبقة (قرار معماري لم يُطلب). المطلوب شرطان على الأقل للجعل Extension، فيبقى في الـ Core. **(حُسم في Task 20: بُني Date Picker كـ Extension وصُدّرت الطبقة العائمة كـ `BUI.floating`، انظر قرار Task 20 أدناه.) تنبيه للمهمة 20 (Date Picker):** إن بُني كـ Extension (`baset-ui-datetime.*` المقترح) فقوائمه ستظهر inert داخل Dialog ما لم تُصدَّر الطبقة العائمة؛ يلزم قرار قبل تلك المهمة. الملف يُسلَّم غير مضغوط (التصغير يحتاج موافقة على أداة).

### قرار Task 18: Accordion وPagination في الـ Core لا Extension
الإضافة 28,007 بايت خام JS (6,233 gzip) و15,223 بايت خام CSS (3,039 gzip) (`baset-ui.js` 253,532 بايت خام و55,077 gzip، و`baset-ui.css` 302,148 خام و42,963 gzip بعد Task 18، بقياس gzip مستوى 9)، أي يتجاوز حد 15KB (الشرط 1). لكن الشرط 2 غير متحقق: الأكورديون والترقيم مما تحتاجه معظم المواقع. وأهم من ذلك أن `BUI.paginate` ستستعملها DataTable (Task 21، Extension) والـ Core لا يعرف الـ Extensions فيجب أن تكون الدالة في الـ Core. المطلوب شرطان على الأقل للجعل Extension، فيبقيان في الـ Core. الملف يُسلَّم غير مضغوط وبتعليقات كثيرة (التصغير يحتاج موافقة على أداة).

### قرار Task 20: Date Engine وCalendar وDate Picker وTime Picker Extension واحد (قرار المالك النهائي)
المهمة اقترحت `baset-ui-datetime.*` كـ Extension وتركت القرار. نُفذت أولاً داخل الـ Core بقرار المالك، فصار `baset-ui.js` 358,624 بايت خام (77,889 gzip) و`baset-ui.css` 326,456 (47,473 gzip)، أي إضافة نحو 105KB JS و24KB CSS. ثم **قرر المالك الخيار 3: كل ما أُضيف في Task 20 Extension مستقل خارج حد حجم الـ Core**، ونُقل. الأرقام النهائية (بقياس gzip مستوى 9): `baset-ui.js` 253,727 بايت خام (55,172 gzip) و`baset-ui.css` 302,148 (42,963 gzip)، أي الـ Core بحجمه بعد Task 19 (253,532 و302,148) ما عدا +195 بايت JS لتصدير `BUI.floating`؛ و`baset-ui-datetime.js` 107,426 بايت خام (24,243 gzip) و`baset-ui-datetime.css` 24,811 (5,255 gzip). **المعيار:** الشرط 1 متحقق (فوق 15KB بكثير) والشرط 2 متحقق (معظم الصفحات لا تحتاج منتقي تواريخ)، فيكون Extension، وهذا ما يطابق القاعدة هنا. **ما يحتاجه الـ Extension من الـ Core:** `BUI.register` و`BUI.locale` و`BUI.utils` (`isPlainObject` و`uid`) و`BUI.log` والطبقة العائمة، وكلها عامة؛ الأخيرة لم تكن مصدّرة (تنبيه Task 17)، فصدّرها المطلوب الأدنى من تعديل الـ Core: `BUI.floating = floatingController` (سطر واحد وتعليق). وعقدها موثق في [JAVASCRIPT_API.md](JAVASCRIPT_API.md) كواجهة داخلية قد تتغير قبل 1.0. الـ Extension يكرر دالتين صغيرتين (`listen` وجلب النص الاحتياطي) كـ Carousel، ويتحقق عند التحميل من وجود `BUI.register` و`BUI.floating` (تحذير في Console وبلا استثناء إن غابا، مختبر مع Core قديم وبدون Core). **الاعتمادات:** الـ CSS يستعمل Button في الـ Core (زرا "اليوم" و"الآن" و"تم") ومساعد `bui-visually-hidden` وTokens الـ Core، وTokens `--bui-calendar-*` و`--bui-picker-*` و`--bui-time-picker-*` معرفة في الطبقة 3 داخل ملف الـ Extension. الأيقونات (تقويم وساعة ومسح وأسهم) أقنعة CSS فلا يحتاج Extension الأيقونات. مفاتيح i18n تبقى في ملفات اللغات الأساسية. الملفات تُسلَّم غير مضغوطة (التصغير يحتاج موافقة على أداة).

### قرار Task 19: Carousel Extension لا Core
الحجم 30,921 بايت خام JS و8,625 بايت خام CSS (نحو 39.5KB)، أي يتجاوز حد 15KB (الشرط 1). والشرط 2 متحقق: معظم الصفحات والتطبيقات لا تحتاج Carousel (عكس Dialog وSelect وAlert التي يحتاجها معظم المواقع). فيتحقق شرطان فيكون Extension. ولا شيء في الـ Core يعتمد عليه (على عكس `BUI.paginate` التي تستعملها DataTable)، ولا يحتاج الـ Core تصدير أي دالة داخلية: الـ Extension يستعمل الواجهة العامة فقط (`BUI.register` و`BUI.locale` و`BUI.utils.isPlainObject` و`ctx.log` و`ctx.trigger`) ويكرر دالتين صغيرتين (`listen` وجلب النص الاحتياطي) بدل الاعتماد على دوال داخلية. **الملفات:** `assets/js/extensions/baset-ui-carousel.js` و`assets/css/extensions/baset-ui-carousel.css`؛ يُحمَّلان بعد `baset-ui.js` و`baset-ui.css`، والـ CSS يعتمد على Button في الـ Core (الأزرار) وعلى Tokens الـ Core، وTokens `--bui-carousel-*` معرفة في الطبقة 3 داخل ملف الـ Extension نفسه بنفس نمط الـ Core (`:root, [data-bui-mode], [data-bui-theme]`). **اعتماد الـ Markup:** الأزرار تُرسم بأقنعة CSS (لا يعتمد على Extension الأيقونات). ملف الـ JS يحذّر ولا يرمي إن حُمِّل بلا `baset-ui.js` (مختبر). مفاتيح i18n في ملفات اللغات الأساسية (`carousel.*`) كباقي المكونات. الملفات تُسلَّم غير مضغوطة (التصغير يحتاج موافقة على أداة).

### قرار Task 21: DataTable Extension لا Core
الحجم 59,012 بايت خام JS (13,714 gzip) و10,068 خام CSS (2,824 gzip)، أي يتجاوز حد 15KB (الشرط 1)، ولا تحتاجه معظم الصفحات (الشرط 2) وفيه منطق ثقيل (فرز وبحث وجلب)، فيكون Extension. لا شيء في الـ Core يعتمد عليه، **ولم يُعدَّل الـ Core** (`baset-ui.js` 253,727 و`baset-ui.css` 302,148 بايت خام كما بعد Task 20). يستعمل الواجهة العامة فقط: `BUI.register` و`BUI.locale` و`BUI.utils` (`isPlainObject` و`uid`) و`BUI.pagination` و`BUI.select` و`BUI.popover`، ويكرر دالة `listen` الصغيرة كباقي الـ Extensions. يتحقق عند التحميل من وجود `BUI.register` و`BUI.pagination` (تحذير بلا استثناء إن غابا). **الاعتمادات:** الـ CSS يعتمد على Button وInput وCheckbox وPopover وPagination وSelect في `baset-ui.css` وعلى Tokens الـ Core، وTokens `--bui-datatable-*` معرفة في الطبقة 3 داخل ملف الـ Extension. أسهم الفرز أقنعة CSS (لا يحتاج Extension الأيقونات). مفاتيح i18n في ملفات اللغات الأساسية. الملفات تُسلَّم غير مضغوطة.

### قرار Task 22: Charts Extension لا Core، ومحرك SVG خاص بلا Dependencies
**بوابة القرار (إلزامية في المهمة):** عُرض خياران: (أ) محرك SVG خاص بالمكتبة، (ب) تضمين مكتبة رسوم خارجية (تحتاج موافقة على الاعتماد والترخيص). **الخيار المعتمد: (أ)** (اختاره منسق Instinct بتفويض المالك العام لاختيار الأنسب، وجاء في رسالة المهمة نفسها قبل التنفيذ). **الأسباب:** يحقق شرط عدم وجود Dependencies، ويجعل الألوان Tokens فتتحكم بها الثيمات وDark مباشرة (`--bui-chart-1..8`)، ويدعم RTL بالعكس المباشر للمحاور بدل تكييف مكتبة بنيت لـ LTR، ويعطي تحكماً كاملاً في إمكانية الوصول (بديل جدول وكيبورد)، ولا يضيف ملف ترخيص ولا `THIRD_PARTY.md`. **الثمن:** المكتبة هي التي تصون الكود (أنواع محدودة بالنطاق، وليست بديلاً عن مكتبة رسوم كاملة).
**الحجم:** `baset-ui-charts.js` 59,483 بايت خام (14,738 gzip) و`baset-ui-charts.css` 13,127 (3,406 gzip)، يتجاوز حد 15KB (الشرط 1)، ولا تحتاجه معظم الصفحات (الشرط 2) فهو Extension. **لم يُعدَّل الـ Core** (`baset-ui.js` 253,727 و`baset-ui.css` 302,148 بايت خام كما بعد Task 21). يستعمل الواجهة العامة فقط: `BUI.register` و`BUI.locale` و`BUI.utils` (`isPlainObject` و`uid`) و`BUI.trigger`، ويكرر دالة `listen` الصغيرة كباقي الـ Extensions. يتحقق عند التحميل من وجود `BUI.register` (تحذير بلا استثناء إن غاب). **الاعتمادات:** الـ CSS يستعمل Button في `baset-ui.css` (زر البديل الجدولي) ومساعد `bui-visually-hidden` وTokens الـ Core؛ لا يحتاج Extension الأيقونات. Tokens `--bui-chart-*` معرفة في الطبقة 3 داخل ملف الـ Extension، ولونا البنفسجي والتيل (`--bui-chart-purple` و`--bui-chart-teal`) **قيمتان خام** في نطاقي الوضعين (الطبقة 1) داخل الـ Extension نفسه، لأن الألوان الدلالية في الـ Core ستة ويلزم ثمانية متباينة في الوضعين. مفاتيح i18n في ملفات اللغات الأساسية. الملفات تُسلَّم غير مضغوطة.

### قرار Task 23: Maps Extension فوق Leaflet بنسخة محلية، وبلاطات OpenStreetMap افتراضياً
**بوابة القرار (إلزامية في المهمة):** عُرضت التوصية: Leaflet (BSD-2) مع بلاطات OpenStreetMap (إشارة للمصدر وسياسة الاستخدام)، أو بدائل (MapLibre، مزود تجاري بمفتاح API)، وطريقة التضمين (نسخة محلية في `vendor/` مع الترخيص مقابل CDN). **اعتُمد:** Leaflet 1.9.4 بنسخة محلية، وبلاطات OpenStreetMap افتراضياً مع الإشارة للمصدر واتباع سياسة الاستخدام (اختاره منسق Instinct بتفويض المالك قبل التنفيذ، وأضاف: "محلي" يعني ملفات المكتبة فقط وليس بلاطات Offline؛ والمزود قابل للتبديل بالإعدادات بلا تعديل الكود؛ ولا حسابات ولا مفاتيح API ولا إنفاق؛ ولا تُقدَّم بلاطات OSM العامة كخدمة إنتاج مضمونة). **الأسباب:** بناء الخرائط من الصفر غير واقعي؛ Leaflet صغير نسبياً (147,516 بايت خام، 42,324 gzip) وناضج ومرخص BSD-2 ويعمل بلا Build وبلا Framework؛ النسخة المحلية تبقي الموقع بلا اعتماد على CDN (خصوصية وثبات، وتتوافق مع شرط "بلا Dependencies خارجية وقت التشغيل"، فالملف جزء من المستودع كـ Phosphor)؛ ومزود البلاطات إعداد فلا يقيد المستخدم بمزود. **البدائل:** MapLibre GL أكبر بكثير (لم يُقس هنا) ويحتاج WebGL وبلاطات متجهة (مزود أو خادم)؛ المزودون التجاريون يحتاجون حسابات ومفاتيح (مستبعد صراحة). **الثمن:** ملف طرف ثالث بحجم 147KB خام يُشحن (لا يُحمَّل إلا في صفحات الخرائط)، وتحديثاته الأمنية تُتابع يدوياً (انظر THIRD_PARTY.md)، واعتماد أول طرف ثالث داخل `assets/`.
**الحجم:** `baset-ui-maps.js` 52,696 بايت خام (13,427 gzip) و`baset-ui-maps.css` 11,218 (3,011 gzip)، ومعهما Leaflet (JS وCSS) 162,322 بايت خام (45,858 gzip) للـ JS والـ CSS معاً: الإجمالي نحو 226KB خام (62KB gzip) في صفحة خريطة. يتجاوز حد 15KB (الشرط 1) ولا تحتاجه معظم الصفحات (الشرط 2) فهو Extension. **لم يُعدَّل الـ Core** (`baset-ui.js` 253,727 و`baset-ui.css` 302,148 بايت خام كما بعد Task 22). يستعمل الواجهة العامة فقط: `BUI.register` و`BUI.locale` و`BUI.utils` (`isPlainObject` و`uid`) ويكرر دالة `listen` الصغيرة كباقي الـ Extensions. يتحقق عند التحميل من وجود `BUI.register` (تحذير بلا استثناء إن غاب).
**Leaflet خاص:** `vendor/leaflet.js` يعرّف `window.L` و`window.leaflet`، وقاعدة المشروع أن `BUI` هو الـ Global الوحيد. فيأخذ الـ Extension Leaflet مرة واحدة عند التحميل (أو عند أول خريطة إن حُمّل بعده) ثم يستدعي `L.noConflict()` ويحذف `window.L` و`window.leaflet`. لا يُكشف شيء من Leaflet في الواجهة العامة (العقد هو `BUI.map` الموثق)، فيمكن في المستقبل تغيير المكتبة دون كسر الواجهة. غياب Leaflet لا يكسر الصفحة: بديل نصي وحدث `error`.
**الاعتمادات:** الـ CSS يعتمد على Tokens الـ Core وعلى Button (زر المحاولة) وعلى `vendor/leaflet.css` (يُحمَّل قبله)، والعلامات على Extension الأيقونات في الـ Markup. Tokens `--bui-map-*` معرفة في الطبقة 3 داخل الـ Extension. مفاتيح i18n في ملفات اللغات الأساسية. الملفات تُسلَّم غير مضغوطة (التصغير يحتاج موافقة على أداة).
**سياسة بلاطات OpenStreetMap:** (https://operations.osmfoundation.org/policies/tiles/) مطبقة في الكود: إشارة ظاهرة لا تُزال، Referer صحيح (`referrerPolicy` على صور البلاطات)، تخزين المتصفح العادي بلا معاملات على الروابط، بلا تحميل جماعي ولا Offline ولا تحميل مسبق. **البلاطات العامة مجتمعية بلا ضمان خدمة وقد تُقيد أو تُحجب عند الاستعمال الكثيف: ليست خدمة إنتاج مضمونة**، ويُنصح لأي منتج بخادم بلاطات خاص أو مزود يختاره المستخدم (إعداد `tiles`). صفحة `file://` لا ترسل Referer فقد يرفضها الخادم. موثق في صفحة المكون (01 و06) وفي THIRD_PARTY.md.
**الثيم الداكن للبلاطات (قرار موثق):** فلتر CSS على طبقة البلاطات فقط (`invert + hue-rotate + brightness + contrast`، Token `--bui-map-dark-filter`) عند `data-bui-mode="dark"`، لأنه يعمل مع أي مزود بلا إعداد؛ والبديل `tiles.darkUrl` لمزود له نمط داكن حقيقي (أدق ألواناً)، و`tiles.darkFilter: false` لإيقاف الفلتر. السبب: لا مزود ولا حساب في المشروع فلا يمكن اعتماد نمط داكن ثابت. الثمن: الفلتر تقريب لألوان البلاطات.

### قرار Task 25: Tags Input Extension، وAdvanced Select خيارات في Select (الـ Core)
**Tags Input = Extension مستقل.** الحجم `baset-ui-tags.js` 67,675 بايت خام (14,511 gzip) و`baset-ui-tags.css` 16,834 (3,652 gzip)، فيتجاوز حد 15KB (الشرط 1)، ولا تحتاجه معظم الصفحات (الشرط 2). لا شيء في الـ Core يعتمد عليه، ويستعمل الواجهة العامة فقط: `BUI.register` و`BUI.locale` و`BUI.utils` (`isPlainObject` و`uid`) و`BUI.floating` (للاقتراحات)، ويكرر دالتين صغيرتين (`listen` وجلب النص الاحتياطي) كباقي الـ Extensions. يتحقق عند التحميل من `BUI.register` (تحذير بلا استثناء إن غاب) ومن `BUI.floating` (إن غاب تتعطل الاقتراحات فقط). الـ CSS يعتمد على Tokens الـ Core و`bui-visually-hidden`؛ Tokens `--bui-tags-*` معرفة في الطبقة 3 داخل الـ Extension، والأيقونات أقنعة CSS فلا يحتاج Extension الأيقونات. مفاتيح i18n في ملفات اللغات الأساسية.
**Advanced Select = خيارات اختيارية داخل `BUI.select` في الـ Core (استثناء معلن من قاعدة الحجم).** الإضافة +26,072 بايت JS (282,174 إلى 308,246 خام؛ gzip 61,117 إلى 66,539، +5,422) و+3,116 بايت CSS (317,064 إلى 320,180 خام؛ gzip 45,764 إلى 46,276، +512)، بقياس gzip مستوى 9. هذا يتجاوز حد 15KB (الشرط 1) ولا تحتاجه معظم الصفحات (الشرط 2)، فبحسب قاعدة الحجم وحدها يكون Extension. **اخترنا الـ Core لسبب معماري:** كل ميزة (Create وmax وSelect All والقوالب والعدّاد والترتيب) تعمل على الحالة الخاصة لـ Select (الاختيارات `selected` والقائمة المرسومة `visible` والعناصر `items` والرسم التدريجي)، وهي غير مصدّرة. جعلها Extension يتطلب أولاً تصميم واجهة ربط (hooks) عامة في Select (نقاط عند رسم الخيار وقبل الاختيار وعند رسم القيمة وعند الرسم وفي لوحة المفاتيح)، وهذا تغيير أكبر لم يُطلب ويعرّض Select الأساسي للخطر ("لا كسر لـ Select"). نفس المنطق الذي اعتُمد لـ Select نفسه في Task 17. **الثمن:** الـ Core أكبر بنحو 26KB خام، وكل الخيارات مطفأة افتراضياً (لا كلفة سلوكية على من لا يستعملها). **سؤال مفتوح للمالك:** إن كان حجم الـ Core أهم، فالخطوة التالية تصميم واجهة الربط ونقل الكود إلى `baset-ui-select-advanced.js` دون تغيير الخيارات والأحداث الموثقة. **التحقق من عدم الكسر:** مقارنة DOM بعد التهيئة وبعد تفاعل لوحة المفاتيح، وقيم 21 Select أساسياً بين نسخة الـ Core قبل Task 25 وبعده: مطابقة تامة.
**قرار Virtual List: لا.** قيس 1,000 و10,000 و50,000 خيار (فتح القائمة 16 إلى 53ms والتصفية 33ms)، والرسم بدفعات من 100 يكفي. الكلفتان المتبقيتان موثقتان في صفحة Advanced Select.

### قرار Task 24: Tabs وTooltip في الـ Core لا Extension
الإضافة 28,447 بايت خام JS (5,936 gzip) و14,916 بايت خام CSS (2,490 gzip) (`baset-ui.js` 282,174 خام و61,108 gzip، و`baset-ui.css` 317,064 خام و45,453 gzip بعد Task 24، بقياس gzip مستوى 9)، أي يتجاوز حد 15KB (الشرط 1) ولو قُسّم على المكونين (Tabs نحو 16KB خام JS وTooltip نحو 12KB). لكن الشرط 2 غير متحقق: التبويبات والتلميحات من أكثر مكونات الواجهات شيوعاً في معظم الصفحات، وبلا منطق ثقيل أو بيانات أو ملفات إضافية (الشرطان 3 و4 غير متحققين). المطلوب شرطان على الأقل للجعل Extension، فيبقيان في الـ Core، وهذا ما تنص عليه المهمة (الملفات المتوقعة `baset-ui.js/css`). Tooltip يعتمد على `BUI.position` والطبقة العائمة الداخلية (`floatingController`) اللتين في الـ Core أصلاً. الملف يُسلَّم غير مضغوط وبتعليقات كثيرة (التصغير يحتاج موافقة على أداة).

### قرار Task 26: File Upload Extension
JS 16030 بايت خام (4502 gzip) وCSS 1469 بايت خام (593 gzip). لا تحتاجه معظم الصفحات، ولا يعتمد الـ Core عليه. يستعمل `BUI.register` و`BUI.trigger` و`BUI.progress` و`BUI.toast`.

الحجم النهائي لـ Task 26: `baset-ui-upload.js` 16,816 بايت خام (4,725 gzip) و`baset-ui-upload.css` 1,619 بايت خام (645 gzip).

### قرار Task 27: Image Editor Extension لا Core، وRange في الـ Core
**Image Editor:** `baset-ui-image-editor.js` 81,411 بايت خام (20,905 gzip) و`baset-ui-image-editor.css` 8,595 (2,214 gzip)، يتجاوز حد 15KB (الشرط 1)، ولا تحتاجه معظم الصفحات (الشرط 2) وفيه منطق ثقيل (Canvas وفك الترميز والتصدير)، فهو Extension. **لم يُعدَّل `baset-ui.js`** (308,246 بايت خام كما بعد Task 25). يستعمل الواجهة العامة فقط: `BUI.register` و`BUI.locale` و`BUI.utils.uid` و`BUI.log` (عبر السياق) و`BUI.dialog` (لـ `edit()`) و`BUI.tooltip` (اختياري: تلميحات الأدوات، وبدونه `title`)، ويكرر دالة `listen` الصغيرة كباقي الـ Extensions. يتحقق عند التحميل من `BUI.register` (تحذير بلا استثناء إن غاب). **الاعتمادات في الـ Markup والـ CSS:** Button وInput وRadio وSwitch وRange وForm Label وDialog في الـ Core، وExtension الأيقونات لأيقونات الشريط (بدونه تظهر الأزرار فارغة، كـ Close Button وFile Upload). Tokens `--bui-image-editor-*` معرفة في الطبقة 3 داخل ملف الـ Extension. الملفات تُسلَّم غير مضغوطة.
**Range:** +5,031 بايت خام و+797 gzip في `baset-ui.css` (320,180 إلى 325,211؛ 46,263 إلى 47,060)، وهو أقل من حد 15KB، ويتبع Input وCheckbox في الـ Core (عنصر نموذج أصلي بتنسيق CSS فقط، وتحتاجه نماذج كثيرة)، لا Extension.
**الأيقونات:** إضافة عشر أيقونات رفعت `baset-ui-icons.css` من 171,253 إلى 196,147 بايت خام (31,817 إلى 36,087 gzip): الثمن +4.3KB gzip في كل صفحة توثيق لأنها تحمّل ملف الأيقونات (انظر Task 14). **سؤال مفتوح للمالك:** AI_RULES تقول اطلب إضافة أيقونة بدل بديل خارجي، والمهمة تشترط أيقونات المكتبة فأُضيفت بالإجراء الموثق؛ إن رأيت أن الحجم أولى فالبديل أقنعة CSS مضمنة في الـ Extension كما فعل Carousel (يحتاج قراراً).

### قرار Task 28: Rich Text Editor Extension بتنفيذ خاص (بوابة القرار)
**المقارنة:** (أ) تنفيذ خاص محدود فوق `contenteditable`: بلا Dependency ولا ترخيص جديد، وتحكم كامل بالـ Themes وRTL وقائمة السماح؛ ثمنه أن صيانة سلوك التحرير واختلافات المتصفحات على المكتبة. (ب) محرر جاهز (Quill، Trix وغيرهما): نضج أعلى في التحرير، لكنه طرف ثالث داخل `assets/` بتنسيقه ومخرجه ويحتاج Sanitizer فوقه. لم تُقس أحجام المكتبات ولم تُراجع نسخها في هذه المهمة. **القرار (المالك): (أ).** لا يُستعمل `document.execCommand` (مُهمَل في MDN).
**التصميم:** المحتوى نموذج كتل ونصوص (`parse` ثم `build`)، والمخرج يُبنى بـ `createElement` فقط، فلا يوجد في المحرر أو المخرج ما هو خارج قائمة السماح. HTML غير الموثوق يُحلَّل بـ `DOMParser` (مستند خامل). قراءة العقد بـ getters النموذج الأولي تفادياً لـ DOM Clobbering.
**الحجم:** فوق حد 15KB ولا تحتاجه معظم الصفحات، فهو Extension. **لم يُعدَّل `baset-ui.js` ولا `baset-ui.css`.** يستعمل `BUI.register` و`BUI.locale` و`BUI.utils.uid` و`BUI.dialog`. **الأيقونات:** أقنعة CSS من مسارات Phosphor 2.1.1 داخل ملف الـ Extension (سابقة Carousel)، فلا يكبر ملف الأيقونات العام.
**حد أمني:** الفلترة في المتصفح ليست بديلاً عن Sanitizer في الخادم.
