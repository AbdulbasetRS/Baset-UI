# نظرة عامة على المشروع

## التعريف
**Baset-UI** مكتبة واجهات (CSS + JavaScript) تعمل مباشرة في المتصفح بدون أي Build Tools، ومعها موقع Documentation تفاعلي.

## الروابط الرسمية
- **المستودع (المصدر الأساسي للمكتبة):** https://github.com/AbdulbasetRS/Baset-UI
- **موقع التوثيق (GitHub Pages):** https://abdulbasetrs.github.io/Baset-UI/
- أي رابط GitHub داخل الكود أو التوثيق يشير إلى هذين الرابطين فقط. الموقع يُخدَّم من مسار فرعي (`/Baset-UI/`) لذلك المسارات نسبية دائماً.

## الأهداف
1. مكتبة موحدة بمعمارية واضحة ومتسقة بين جميع المكونات.
2. دعم كامل لـ RTL و LTR منذ البداية.
3. نظام Themes (Light / Dark / Custom) يتحكم في الشكل العام الكامل.
4. نظام ترجمة قابل للتوسع.
5. نظام أيقونات خاص بالمكتبة.
6. Accessibility وResponsive كجزء أصيل من كل مكون وليس إضافة لاحقة.
7. توثيق موحد لكل مكون مع Playground تفاعلي.

## النطاق
**داخل النطاق:** ملفات CSS/JS/i18n/Icons، موقع التوثيق، الاختبارات، ملفات التعليمات.
**خارج النطاق (قرارات إلزامية):**
- لا Build Tools أو Bundlers كشرط للتشغيل.
- لا Frameworks (React/Vue/...) كاعتماد للمكتبة.
- لا مكتبات خارجية كجزء من المكتبة دون قرار موثق وموافقة.

## حالة المشروع الحالية
مرحلة **التأسيس** (Task 01 إلى Task 08) وأول مكونات (Task 09 إلى Task 23): الهيكل، التعليمات، واجهة التوثيق وقالب الصفحات، Design Tokens (Light/Dark)، نظام Layout وUtilities، ونواة JavaScript (`BUI`: Registry وInit وEvents وHelpers وLogger) مع صفحات توثيقها، وTheme Manager وثيم `ocean`، وLocale Manager وثلاث لغات (en وar وfr)، ونظام الأيقونات (Phosphor، SVG Mask، 51 أيقونة بستة أوزان، Extension CSS فقط) مع كتالوج تفاعلي، وإطار Playground مشترك لقسم Customize (docs فقط). **المكونات المنفذة: Accordion وAdvanced Select وAlert وAvatar وBadge وButton وButton Group وCalendar وCard وCarousel وCharts وCheckbox وClose Button وDataTable وDate Picker وDialog وDrawer وForm Controls وInput وList Group وMaps وMenu وPagination وPopover وProgress وRadio وSelect وSwitch وTabs وTags Input وTime Picker وToast وTooltip (Task 09 إلى Task 24؛ Tabs وTooltip CSS مع JS في الـ Core، Tooltip فوق `BUI.position` والطبقة العائمة المشتركة؛ Maps Extension مستقل (`baset-ui-maps.js/css`) فوق Leaflet 1.9.4 بنسخة محلية (ملفات المكتبة فقط) مع بلاطات OpenStreetMap افتراضياً ومزود قابل للتبديل بالإعدادات، يسجل نفسه بـ `BUI.register` بلا تعديل في الـ Core؛ DataTable Extension مستقل (`baset-ui-datatable.js/css`) يسجل نفسه بـ `BUI.register` بلا تعديل في الـ Core؛ Calendar وDate Picker وTime Picker Extension واحد مستقل (`baset-ui-datetime.js/css`) ومعها Date Engine `BUI.date`، بقرار المالك، يسجل نفسه بـ `BUI.register` ويعتمد على `BUI.floating` المصدَّرة من الـ Core؛ Charts Extension مستقل (`baset-ui-charts.js/css`) بمحرك SVG خاص بلا Dependencies، يسجل نفسه بـ `BUI.register` بلا تعديل في الـ Core؛ Carousel Extension مستقل (`baset-ui-carousel.js/css`) يسجل نفسه بـ `BUI.register` بلا تعديل في الـ Core؛ Accordion وPagination CSS مع JS في الـ Core والدالة الخالصة `BUI.paginate`؛ Select CSS مع JS في الـ Core فوق `<select>` الأصلي ومعه وضع Remote؛ Menu وPopover CSS مع JS في الـ Core فوق Positioning Engine `BUI.position`؛ Alert وToast CSS مع JS في الـ Core (Toast Manager)؛ Dialog وDrawer CSS مع JS في الـ Core (Overlay Manager)؛ Card وList Group وForm Controls وCheckbox وRadio وSwitch CSS فقط، وInput CSS مع JS اختياري؛ Badge وButton وButton Group وClose Button CSS فقط، وAvatar وProgress CSS مع JS اختياري)، وباقي المكونات Planned.** ملفات اللغات تحتوي مفاتيح `common` ومفاتيح `avatar` (حالات الحضور) ومفتاح `form.showPassword` ومفتاح `overlay.loadError` ومفاتيح المكونات اللاحقة (حتى `map.*` و`tabs.label`). راجع [COMPONENTS_REGISTRY.md](COMPONENTS_REGISTRY.md) و[ROADMAP.md](ROADMAP.md).

## القرارات المعمارية المعتمدة
| القرار | السبب |
|---|---|
| Prefix `bui-` و Namespace `BUI` | منع التعارض مع مكتبات أخرى، وتوحيد التسمية |
| بدون Build Tools | سهولة الاستخدام والنشر على GitHub Pages |
| ملف CSS وJS أساسي واحد + Extensions للمكونات الكبيرة | تقليل الطلبات مع عدم تحميل ما لا يلزم |
| `index.html` في الجذر | متطلب GitHub Pages |
| `instructions/` خارج `documentation/` | فصل تعليمات التطوير عن محتوى المستخدمين |
| ترخيص MIT في `LICENSE` | قرار مبدئي، **يحتاج تأكيد المالك** |

## Task 26
أضيف مكون File Upload (Extension)، ومجموعة الأيقونات صارت 57.

## Task 27
أُضيف Image Editor (Extension `baset-ui-image-editor.js/css`، محرر Canvas بلا مكتبات يعمل مستقلاً أو في `BUI.dialog` ويتكامل مع File Upload عبر `transformFile`)، وRange Slider في Form Controls، وقسم Media في الـ Sidebar، وعشر أيقونات (67).

## Task 28
أُضيف Rich Text Editor (Extension `baset-ui-richtext.js/css`) بتنفيذ خاص وSanitizer بقائمة سماح.

## Task 29
أُضيف Video Player Controls (Extension `baset-ui-video.js/css`: واجهة تحكم فوق `<video>` الأصلي بلا مكتبات، تتكامل مع Menu)، وإصلاح في الـ Core (الطبقات العائمة داخل ملء الشاشة). عنصر Video Player في قسم Media بالـ Sidebar.

## Task 30
أُضيف QR & Barcode (Extension `baset-ui-codes.js/css`: مولد QR (مستويات L-Q-H، UTF-8، شعار اختياري) ومولد باركود (Code 128 وCode 39 وEAN-13 وEAN-8 وUPC-A وITF) بمحركين خاصين بلا مكتبات يخرجان SVG وPNG، وأزرار تنزيل). عنصر QR & Barcode في قسم Media بالـ Sidebar. لا تعديل في الـ Core.

## Task 31
أُضيفت الصفحات الشاملة لموقع التوثيق: Get Started (Introduction وInstallation وQuick Start وDownload وBrowser Support)، Accessibility (Guidelines وKeyboard Navigation)، Extensions Overview، Development (Changelog وContributing)، ومحتوى الصفحة الرئيسية. صُححت صفحات JavaScript وAdvanced لتطابق الكود (api-reference يغطي كل مفتاح من `BUI`). لا مكونات جديدة. الإصدار ما زال `0.0.0-foundation` ولا يوجد Release.

## Task 32
مراجعة شاملة (انحدار وتباين وكيبورد وروابط وGlobals) مع إصلاح ثلاثة عيوب في صفحات التوثيق، وثلاثة أمثلة تطبيقية في `examples/`، ومسودة `RELEASE_NOTES.md`. **لم يُرفع الإصدار ولم يُجهَّز وسم:** الإصدار الأول معلّق بقرار المالك بانتظار مهمة تحديث التصميم، والنسخة ما زالت `0.0.0-foundation`.
