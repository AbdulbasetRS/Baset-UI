# Changelog

يتبع صيغة [Keep a Changelog](https://keepachangelog.com) و[SemVer](https://semver.org).

## [Unreleased]

### Changed (Design Refresh: تحديث طبقة التصميم قبل v1)
- **الرموز:** رمادي محايد (zinc)، ولون تمييز indigo واحد (`#4f46e5`، وفي Dark `#8b93f8`)، ومستويات أسطح `--bui-color-page|surface|raised` و`--bui-color-border-subtle` (جديدة، إضافة فقط) و`--bui-shadow-xs`، وظلال هادئة متعددة الطبقات، و`radius-sm` 6px و`lg` 12px، ونص الواجهة 14px (16px للحقول على اللمس)، وارتفاع الأزرار والحقول md 36px وlg 44px (أهداف اللمس كما هي)، والحركة 150/200/300ms بمنحنى واحد.
- **الحركة (تُلغى الإزاحة والتكبير مع `prefers-reduced-motion`):** ضغط الأزرار، رفع بطاقات Stretched Link، دخول Dialog بتكبير وتلاشٍ، انزلاق Toast، تلاشي لوحات Tabs، وShimmer لحالة تحميل DataTable.
- **DataTable:** رأس `sticky` بالـ CSS، صفوف أوسع، شريط بداية للصف المحدد (RTL وLTR)، حالة فراغ أوسع.
- ثيم `ocean` (رموز raised/xs واستدارة داخل 6-12px)، ولون السلسلة السادسة في Charts صار أرجوانياً ليتميز عن اللون الأساسي، وأسطح موقع التوثيق.
- **تغيير سلوكي للثيمات المخصصة:** ثيم خارجي يعيد تعريف الرمادي يحتاج تعريف `--bui-color-raised` في Light وDark، وإلا ظهرت البطاقات والقوائم بلون السطح الافتراضي.

### Fixed (Design Refresh)
- حقل `input[type=file].bui-input` كان يأخذ حد القراءة فقط الباهت لأن `:read-only` يطابقه.

### Verification (Design Refresh، Chromium فقط)
- 96 صفحة × ثيمان × وضعان × اتجاهان = 768 تحميلاً، و6,144 فحص عرض (320-1920): صفر Overflow و404 وملاحظات تباين نص أو حدود حقول (في الحالة الساكنة). أخطاء Console الوحيدة: بلاطات الخرائط المحجوبة في `tests/manual/maps.html`.
- 4,440 ضغطة Tab على 74 صفحة، و`core.html` 43/43، وi18n 304 مفتاحاً، وفحص الأيقونات.
- حدود البطاقات والفواصل الزخرفية 1.2-1.35:1 (أقل من 3:1 عن قصد). غير مختبر: قارئ شاشة وFirefox وSafari ولمس فعلي وForced Colors.

### Added (Task 32: المراجعة الشاملة، الإصدار معلّق)
- **الإصدار 1.0.0 معلّق بقرار المالك بانتظار مهمة تحديث التصميم:** لم يُرفع رقم الإصدار (يبقى `0.0.0-foundation` في الترويسات و`BUI.version` والـ Footer)، ولم يُجهَّز وسم، ولا يوجد مدخل CHANGELOG نهائي لإصدار. هذا المدخل تحت `[Unreleased]` فقط.
- **أمثلة تطبيقية (`examples/`):** `landing.html` و`dashboard.html` و`form.html`، مبنية بمكونات المكتبة فقط، مستقلة وتعمل من `file://` ومن http. Landing محتواه حقائق من المستودع (بلا إحصاءات أو شهادات). Dashboard بيانات عينة **معلنة** في الصفحة (Charts وDataTable وTabs وProgress). Form يتحقق بـ Constraint Validation الأصلي ولا يرسل شيئاً (معلن). أزيل `.gitkeep` من `examples/`.
- **مسودة `RELEASE_NOTES.md`** في الجذر (للصق فقط بعد الاعتماد، بدون رقم إصدار ولا قائمة وسم).
- **اختبارات المراجعة (Chromium فقط، خارج المستودع):** مصفوفة 71 صفحة x ثيمان x وضعان x اتجاهان x 8 عروض (320 إلى 1920) = 4,544 فحصاً بلا Horizontal Overflow ولا أخطاء Console ولا 404؛ الأمثلة 192 فحصاً بالمعيار نفسه؛ التباين المحسوب لكل نص ظاهر (4 تركيبات): صفر ملاحظات بعد الإصلاح أدناه؛ تنقل الكيبورد حتى 200 نقطة تركيز لكل صفحة (7,547 نقطة): لا فخاخ ولا عنصر بلا مؤشر تركيز؛ فحص هيكلي (أسماء العناصر وتكرار المعرفات وترتيب العناوين و`lang` و`main`)؛ الروابط الداخلية (96 ملف HTML، صفر مكسور)؛ Globals (المكتبة بكل Extensions وLeaflet تضيف `BUI` فقط)؛ `node --check` وJSON وi18n (304 مفتاحاً) وفحص الأيقونات؛ لا Emojis.

### Fixed (Task 32)
- **List Group وStretched Link في صفحات التوثيق:** قاعدة `.bui-docs-content a` كانت تطغى على ألوان المكونين داخل المعاينات (نص العنصر النشط بلون خلفيته، نسبة 1:1، ورابط بطاقة Solid أزرق بدل الأبيض). ضُيّقت إلى `a:not([class*="bui-"])` في `docs.css` (docs فقط، لا تأثير على المكتبة).
- **Internationalization:** زر Close التوضيحي كان بلا نص ولا اسم وصولي قبل تحميل أي لغة؛ أُضيف النص الاحتياطي `Close` للمعاينة والكود المعروض.
- **Globals في صفحات التوثيق:** سكربتات Accordion وPagination وMaps وQR & Barcode كانت تسرب متغيرات؛ غُلفت بـ IIFE (دُمج سكربتا QR لأنهما يتشاركان `DOCS_LOGO`) بلا تغيير سلوك.

### Added (Task 31: Get Started والصفحات الشاملة)
- **صفحات توثيق جديدة (11) بلا مكونات ولا ميزات جديدة:** `documentation/getting-started/` (Introduction وInstallation وQuick Start وDownload وBrowser Support)، `documentation/accessibility/` (Guidelines وKeyboard Navigation)، `documentation/extensions/overview.html`، `documentation/development/` (Changelog وContributing). كلها مفعلة في `nav.js` (لم يبق في الـ Sidebar أي عنصر بلا صفحة: 70 عنصراً) وبقالب الصفحة (`data-root="../../"`). صفحات غير Components فلا تتبع الأقسام الثمانية (الاستثناء الموثق في COMPONENT_DOCUMENTATION.md).
- **Quick Start:** صفحة كاملة (مبنية على Container وAlert وCard وForm Group وButton وDialog المفتوح من HTML وToast وتبديل الوضع)، والكود المعروض هو الملف المختبر نفسه حرفياً (مستخرج من الصفحة وشُغّل من مجلد نظيف فيه ثلاثة ملفات مكتبة فقط).
- **Browser Support:** مصفوفة 26 ميزة مبنية على بحث في الكود (CSS وJS) مع أول إصدار داعم من حزمة MDN browser-compat-data 8.1.14، وتصنيف كل ميزة (مطلوبة، لها بديل، تتدهور بلطف) والحد الأدنى المستنتج حسابياً (Chrome 88 وFirefox 98 وSafari 15.4، وللاتجاه RTL الصحيح Chrome 120 وSafari 16.4). **حسابية لا اختبارية.**
- **Keyboard Navigation:** جدول موحد مستخرج من قسم Accessibility في صفحات المكونات (لا اختراع). **Guidelines:** القواعد والأنماط وحدود كل مكون وحالة الاختبار (لا قارئ شاشة ولا أداة تدقيق آلية).
- **Extensions Overview:** كل الـ Extensions الفعلية (11 ملف JS+CSS والأيقونات CSS فقط وملفا Leaflet) بالأحجام (raw وgzip مستوى 9، مقاسة من الملفات)، وما يسجله كل منها، واعتماداتها على الـ Core (مستخرجة من الكود)، وترتيب التحميل، وعقد `BUI.register`.
- **Changelog:** صفحة ثابتة بملخص حسب المهمة (القرار: لا جلب وقت التشغيل، لأن الملف كبير وبالعربية ويحتاج محلل Markdown ولا يعمل `fetch` من `file://`) مع رابط CHANGELOG.md. **Contributing:** ترجمة أمينة لـ CONTRIBUTING.md.
- **الصفحة الرئيسية `index.html`:** تعريف مختصر، ابدأ من هنا، ما بالداخل، وحالة الإصدار مع التحذيرات (لا إصدار، Chromium فقط). لا أرقام غير مقاسة (38 صفحة مكون).

### Changed (Task 31: مراجعة JavaScript وAdvanced)
- `documentation/javascript/api-reference.html`: كانت تقول إن ما لم يُذكر فيها غير موجود، بينما ينقصها كثير من أعضاء `BUI` الحقيقي (Theme وLocale وOverlay وToast وكل المكونات). أُضيف قسما Systems وComponents وصفوف الجدول؛ تحقق آلي: كل مفتاح من `Object.keys(BUI)` (55، بعد تحميل الـ Core وكل الـ Extensions) مذكور فيها.
- `introduction.html` و`events.html` و`initialization.html`: حُذف قول "لا يحتوي الـ Core مكوناً ولا نظام Theme أو Locale أو Toast أو Dialog" (غير صحيح منذ Task 06)، وأُضيف وصف ما في الـ Core فعلاً.
- `advanced/icons.html` و`internationalization.html` و`rtl-ltr.html`: صُححت ثلاث جمل ("لا Button ولا Select ولا Input بعد" وجملة أيقونة RTL غير المنفذة وجملة المكونات التي تنعكس أسهمها). لم يُغيَّر Markup أي مثال.
- ملفات `instructions/` المعدلة: README (الجذر) وCOMPONENTS_REGISTRY وARCHITECTURE وPROJECT_OVERVIEW وJAVASCRIPT_API (ترويسة قديمة: "لا يوجد أي Component منفذ") وTESTING وROADMAP.

### Removed (Task 31)
- `.gitkeep` من `documentation/getting-started/` و`accessibility/` و`extensions/` و`development/` (لم تعد فارغة).

### Tested (Task 31: Chromium 159 عبر Playwright، خارج المستودع)
- 18 صفحة (الجديدة والمراجعة والرئيسية) x 8 عروض (320 إلى 1920) x ltr/rtl x light/dark x default/ocean: 1,152 فحصاً بلا Overflow أفقي ولا أخطاء Console ولا 404. زحف كل الموقع (71 صفحة) عند 320 و1280: بلا أخطاء ولا Overflow.
- 1,001 رابطاً داخلياً (وAnchors) في كل صفحات التوثيق والاختبار اليدوي: لا رابط مكسور في الصفحات الجديدة أو المعدلة (الباقي أمثلة `?page=` في Pagination وسلاسل JavaScript وAnchors مولدة في صفحات الاختبار اليدوي، قديمة). روابط GitHub الخارجية (الملفات وReleases) ردت 200، وZIP الفرع الرئيسي 302.
- Quick Start: يعمل من http ومن `file://` (الوضع والـ Toast والـ Dialog وEsc، الأيقونات)، ومثاله الحي داخل صفحة التوثيق.
- تحميل كل Extension بلا الـ Core: تحذير `[BUI]` بلا استثناء. `tests/i18n-keys.js`: 304 مفتاحاً، ناجح (لا مفاتيح جديدة).
- **غير مختبر:** قارئ شاشة، Firefox/Safari، لمس فعلي. رابط موقع Pages (https://abdulbasetrs.github.io/Baset-UI/) لم يُتحقق منه: النطاق غير متاح لبيئة الاختبار (مكتوب كما أعطاه المالك). لا رابط CDN موثق.

### Added (Task 30: QR & Barcode)
- **QR & Barcode (Extension)**: `assets/js/extensions/baset-ui-codes.js` (63,856 بايت خام (18,358 gzip)) و`assets/css/extensions/baset-ui-codes.css` (2,418 (962 gzip)). مولدا QR وباركود بلا مكتبات، المحركان مكتوبان من المواصفات ويخرجان SVG (وPNG عبر canvas عند الطلب). **QR:** أوضاع Numeric وAlphanumeric وByte (UTF-8)، المستويات L/M/Q/H، أصغر إصدار تلقائياً (1 إلى 40) أو إصدار ثابت، Reed-Solomon، الأقنعة الثمانية مع اختيار الأقل عقوبة (أو قناع ثابت)، معلومات Format وVersion، رأس ECI اختياري، شعار في المنتصف (يرفع المستوى إلى H مع تحذير)، ألوان، وهامش 4 افتراضياً. **الباركود:** Code 128 (المجموعات A/B/C باختيار تلقائي بأقل عدد رموز أو إجبار مجموعة)، Code 39 (mod 43 اختياري)، EAN-13 وEAN-8 وUPC-A (رقم التحقق يُحسب أو يُتحقق منه)، وITF (رقم تحقق اختياري)، مع النص تحت الأشرطة وأشرطة حماية أطول لـ EAN/UPC. `BUI.qr` و`BUI.barcode` (الاسمان المسجلان `qr` و`barcode`)، `data-bui-qr="النص"` و`data-bui-barcode`، والطرق `toSVG/toPNG/download/getInfo/update/refresh/destroy` (و`getMatrix` لـ QR)، وأحداث `bui:qr:*` و`bui:barcode:*`، ودالتان نقيتان `BUI.qr.encode` و`BUI.barcode.encode` وقائمة `BUI.barcode.formats`، وأزرار تنزيل بالسمات `data-bui-qr-download` و`data-bui-barcode-download`.
- صفحة `documentation/components/qr-barcode.html` (قسم **Media** بعد Video Player) بالأقسام الثمانية وPlaygroundين (QR وBarcode)، وصفحة `tests/manual/codes.html`، ومفاتيح `qr.*` (3) و`barcode.*` (8) في en وar وfr (304 مفتاحاً).
- **قرارات:** (1) Extension لا Core، **ولا تعديل على الـ Core** (`baset-ui.js` 308,595 و`baset-ui.css` 325,211 بايتاً كما بعد Task 29). (2) QR بوضع واحد للنص كله (لا تقسيم متعدد الأوضاع). (3) الوضع الداكن: الأكواد سوداء على بيضاء في كل الأوضاع ولا تُعكس تلقائياً، والألوان من Tokens `--bui-qr-*` و`--bui-barcode-*` (تحذير عند كود أفتح من خلفيته أو تباين أقل من 3:1). (4) نص QR وقيمة الباركود نصان دائماً (الافتراضي `''`): لو كان الافتراضي `null` لحوّل الـ Core `"0123"` إلى الرقم 123. (5) القيمة غير القابلة للترميز لا ترمي: رسالة مكان الكود (`role="status"`) وحدث `error`. (6) ITF بنسبة عرض 3:1 (المسموح 2.25 إلى 3).
- لا Scanner ولا Data Matrix/PDF417/Aztec ولا Dynamic QR (مستبعدة صراحة)؛ قرار الـ Scanner مسجل في ROADMAP.

### Fixed (Task 30)
- اكتُشف أثناء الاختبار: أرقام النص تحت الباركود كانت تظهر في شجرة الوصول أبناءً للصورة (13 ابناً لـ EAN-13) فتُقرأ مع الاسم الذي يحمل القيمة أصلاً؛ صارت مجموعة النص `aria-hidden`.

### Tested (Task 30: Chromium 158 عبر Playwright، وأدوات مرجعية خارج المستودع ولا تُشحن)
- **المحركان مقابل مراجع مستقلة (حرفياً، لا بالنظر):** مصفوفات QR مقابل `qrcode` (بايثون، وضع واحد للنص): **827 حالة، صفر اختلاف في المصفوفة أو في الإصدار المختار** (حدود السعة لكل إصدار 1 إلى 40 ولكل مستوى، كل الأقنعة، رقمي وأبجدي وبايت، عربي وياباني ويوناني وعبري ولاتيني بنقاط، عناوين طويلة، 250 نصاً عشوائياً)؛ و47 نصاً أطول من سعة مستواه رفضه محركي والمرجع معاً. حالات ECI (24) لا يملك المرجع رأس ECI فلم تُقارن حرفياً وفُكّت بالمفككات. **اختيار القناع التلقائي** طابق اختيار المرجع في 480 من 643 حالة (75%)؛ الباقي قناع مختلف وصالح (تفاصيل دالة العقوبة تختلف بين المكتبات). (`segno` جُرّب أولاً واختلف عن الاثنين في وضع البايت المفروض، فاعتُمد `qrcode`.) الباركود مقابل `python-barcode`: EAN-13 (300) وEAN-8 (150) وUPC-A (150) أشرطة مطابقة بالبت، وCode 39 (300) وITF (200) تسلسل العناصر الضيقة والعريضة مطابق (المرجع يستعمل نسبة 2:5 لـ ITF)، وجدول رموز Code 128 (الرموز 0 إلى 105) مطابق ونمط الإيقاف مطابق، وأرقام التحقق (ITF-14/EAN-14 وCode 39 mod 43) **200 قيمة بلا اختلاف**.
- **فك ترميز فعلي في المتصفح** (المخرج PNG من canvas، والمخرج SVG بلقطة شاشة للعنصر): **QR: 286 حالة، zxing-cpp 286/286 على المسارين** (إصدارات 1 إلى 40 × L/M/Q/H عند السعة، 8 أقنعة، رقمي حتى 7,089 رقماً وأبجدي حتى 4,296 وبايت حتى 2,953، عناوين، Unicode، ECI، شعارات بأحجام ومستويات وإصدارات مختلفة، ألوان، هوامش)، وOpenCV (QRCodeDetector وAruco) 284/286: الإخفاقان إصدار 21 بمستوى L (فشل OpenCV نفسه على صورة المكتبة المرجعية للبيانات ذاتها) وهامش 0 (لا منطقة هدوء). **الباركود: 438 تصييراً (219 قيمة، بنص وبدون نص)، zxing-cpp وzbar: 438/438 لكل منهما على المسارين**، مع الصدق في ثلاثة استثناءات من الاحتساب: قراءات Code 39 لنصوص فيها `$ / + %` عند zxing (32 قراءة، يفسرها بوضع Code 39 الموسَّع من جهة القارئ؛ zbar أعاد النص الخام في كلها)، وقراءات ITF بأقل من 6 أرقام (16 قراءة، ترفضها المفككات ونمطها مطابق للمرجع)، وUPC-A يقرؤه المفككان EAN-13 بصفر بادئ (قُبل). وCode 128 منفصلاً: 850 قيمة (مجموعات تلقائية ومفروضة، رموز تحكم، shifts) 850/850 بمقارنة البايتات الخام.
- **الأحجام والأداء:** QR بنص من 37 وحدة فُك بـ zxing من 48px حتى 2048px (أصغرها 1.3 بكسل للوحدة، قدرة مفكك لا توصية)، وEAN-13 بعرض شريط 1 إلى 10. ترميز عنوان عادي 0.37ms، وإصدار 40 رقمياً (7,089 رقماً) 15ms، ورسم إصدار 40 بايت وإدراجه 19ms بملف SVG حجمه 117,845 بايتاً.
- **حزمة سلوكية (51 فحصاً):** أخطاء الترميز (4 لـ QR و18 للباركود) بالأكواد والرسائل بالإنجليزية والعربية والفرنسية، إنشاء مرتين، `update` بقيم صالحة وغير صالحة، `destroy` يعيد العنصر وصنفه كما كان حرفياً، التنزيل (SVG وPNG لكل من QR والباركود: الاسم والتوقيع والفك)، **لا تسرب (عدد العقد والمستمعات ثابت بعد 150 دورة)**، XSS (نصوص وتسميات وألوان وخطوط وشعارات وصيغ خبيثة: لا عنصر ولا سمة حدث ولا تنفيذ، والألوان الخبيثة تسقط إلى الافتراضي)، المخرجات XML سليمة، **الطباعة الفعلية** (PDF بوضع Dark وثيم ocean وبلا خلفيات ثم تحويله لصورة بـ 200 dpi وفك الأكواد الثلاثة)، **تطابق البكسل** حرفياً (md5 للقطات) في RTL وDark وocean ومعها Forced Colors، والاستجابة في عمود 280px عند 320 و480 و768 و1280 و1920 (يتقلص الكود، وfluid يملأ العمود، بلا Overflow).
- **التوثيق والانحدار:** 64 تركيبة (8 عروض × LTR/RTL × Light/Dark × default/ocean) لصفحة QR & Barcode بلا Overflow ولا أخطاء Console ولا 404، وتباين نص رسالة الخطأ 13.9:1 فأكثر وحدّها 5.2:1 فأكثر، و60 حالة عشوائية لكل Playground تطابق فيها المعاينة نص Code Output، و183 تحميلاً (61 صفحة × 3 عروض) لكل صفحات التوثيق بلا تراجع، و`tests/manual/core.html` 43 من 43، و`node tests/i18n-keys.js` (304 مفتاحاً) و`node tools/build-icons.js --check`.
- **شجرة الوصول (Chromium):** الصورة `image` بالاسم الصحيح وبلا أبناء، ورسالة الخطأ `status` بنصها، والأكواد خارج ترتيب Tab.
- **غير مختبر:** قارئ شاشة، Safari وFirefox، لمس فعلي، Forced Colors على Windows الفعلي (محاكاة Chromium فقط)، قراءة الأكواد بكاميرا هاتف أو قارئ ضوئي حقيقي (المفككات برمجية على صور مرسومة)، الطباعة على ورق، وتصدير PNG لشعار من أصل آخر.

### Added (Task 29: Video Player Controls)
- **Video Player (Extension)**: `assets/js/extensions/baset-ui-video.js` (46,867 بايت خام (11,305 gzip)) و`assets/css/extensions/baset-ui-video.css` (14,055 (3,733 gzip)). واجهة تحكم فوق `<video>` الأصلي بلا مكتبات: Play/Pause، شريط تقدم مع المقاطع المخزنة ومعاينة الوقت، Volume وMute، سرعة (Menu)، ترجمات من `<track>` (Menu، مرسومة بالمشغل فوق الضوابط)، Loop، Picture-in-Picture وملء الشاشة (تُخفى عند عدم الدعم)، Loading/Buffering/Error/No source، إخفاء تلقائي لا يخفي عن مستخدم الكيبورد، نقر ونقر مزدوج ولمس مزدوج اختياري، واختصارات كيبورد. `BUI.videoPlayer` (الاسم المسجل `video`) وأحداث `bui:video:*`. صفحة `documentation/components/video-player.html` (قسم **Media** بعد Image Editor)، وصفحة `tests/manual/video.html`، ومفاتيح `video.*` (30) في en وar وfr.
- **قرار RTL (مفوَّض في المهمة):** ترتيب الأزرار ينعكس، والخط الزمني يبقى من اليسار لليمين مع السهم الأيمن للأمام دائماً (الفيديو لا ينعكس، والوقت المعروض بجانبه يتقدم من اليسار)؛ ومنزلق الصوت يتبع اتجاه الصفحة. التفاصيل في `instructions/COMPONENT_DEVELOPMENT.md`.
- **المشروع بلا ملفات وسائط:** الصفحتان تعملان بملف يختاره القارئ أو عنوان يكتبه؛ الترجمات (نص عينة بالإنجليزية والعربية) والملصق مولدان بالسكربت ومعلنان.

### Fixed (Task 29: Core)
- `baset-ui.js` (`layerHost`): قوائم Menu وPopover وSelect ومنتقيات التواريخ داخل عنصر بملء الشاشة كانت تُرسم فوقه لكن لا تستقبل النقر (ما خارج عنصر ملء الشاشة لا يُصاب بالنقر، مقاس في Chromium). صارت الطبقة تُنقل داخل عنصر ملء الشاشة إن كان يحوي المرتكز (ولا تتغير داخل Dialog وDrawer خارجه). +349 بايت خام (308,246 إلى 308,595؛ gzip 66,543 إلى 66,651). السبب المعماري: اكتُشف أثناء اختبار قوائم المشغل؛ لا يمكن حله داخل الـ Extension لأن Menu هو من ينقل اللوحة.

### Tested (Task 29: Chromium عبر Playwright، خارج المستودع)
- فيديوهات اختبار مولدة بـ ffmpeg خارج المستودع (WebM VP8/Vorbis بصوت وبدون صوت، MP4 H.264/AAC، ملفا ترجمة، ملف تالف، عنوان مفقود). 66 فحصاً سلوكياً: التشغيل بالزر والنقر والكيبورد (Space وK والأسهم وM وF وC والأرقام، وتخطي حقول الإدخال، وتخطيط لوحة عربي بالمفتاح الفيزيائي)، شريط التقدم (Home وEnd وPage وسحب بالفأرة ومعاينة الوقت والمقاطع المخزنة وaria-valuetext)، الصوت (نقر وأسهم وعكس المفاتيح في RTL)، القوائم (السرعة والترجمة وإعادة التركيز للزر)، الترجمة (Markup محفوظ وتبديل المسار والعربي)، الأحداث الـ 7، الإخفاء التلقائي (فأرة وكيبورد)، ملء الشاشة (القائمة تفتح وتُنقر داخله، F، نقر مزدوج مع بقاء الحالة)، Picture-in-Picture (دخول وخروج وتحويل الترجمة للمتصفح)، تبديل اللغة إلى ar، انعكاس الترتيب وبقاء الخط الزمني.
- 24 فحصاً: حالات الخطأ (مصدر تالف وعنوان مفقود) و No source وبدون `<video>`، فيديو بلا صوت وبـ `loop`، التخطيط عند 300 و500px، قائمة More، تكرار التهيئة (نسخة واحدة) والاسم المستعار، اللمس (نقر مزدوج لليمين واليسار يحافظ على الحالة، نقر يشغل، أهداف 44px)، 60 دورة إنشاء/تدمير بلا تسرب (عقد DOM ومستمعو JS عند الأساس) و`destroy` مع قائمة مفتوحة، واستعادة سمات `class` و`controls` و`preload` و`tabindex` كما كانت. (فحصان أُسقطا لأنهما أخطاء في الاختبار نفسه: عرض صفحة اختبار ثابت 500px ومقارنة نص `innerHTML` بين لقطتين؛ تحقق منهما مباشرة بعد ذلك: منزلق الصوت ظاهر عند 500px، والسمات بعد `destroy` تطابق الأصل تماماً.)
- صفحة التوثيق: 96 فحصاً (بلا أخطاء Console ولا 404، الأقسام الثمانية بالترتيب، Active في Sidebar، اختيار ملف يغيّر كل المشغلات والمعاينة، Playground بـ 30 حالة عشوائية: المعاينة تطابق Code Output، و40 تركيبة Overflow: 5 عروض x اتجاهان x وضعان x ثيمان بلا Overflow وبلا أخطاء Console). `tests/manual/core.html` 43/43، وصفحات `tests/manual/{popover-menu,select,date-time,tags-advanced-select}.html` بلا أخطاء JavaScript، و59 صفحة توثيق (كل صفحات المجلد) بلا أخطاء Console ولا Overflow عند 390px (ما عدا طلبات بلاطات OSM المتوقعة في صفحة Maps)، و`node tests/i18n-keys.js` (293 مفتاحاً) و`node tools/build-icons.js --check` ناجحان.
- **غير مختبر:** قارئ شاشة (فقط شجرة الوصول ونص منطقة الإعلان)، Safari وFirefox، iOS (ملء الشاشة الأصلي للفيديو ومنزلق الصوت المخفي)، لمس فعلي (CDP فقط)، Forced Colors على Windows الفعلي، تباين الضوابط فوق إطارات حقيقية متنوعة (قيس الحساب: نص أبيض فوق طبقة سوداء 78%)، مواضع الترجمة `line/position` (تُتجاهل)، ملف H.264 خارج Chromium هذا، الإعلانات الصوتية، Fullscreen وPiP على متصفحات أخرى.

### Added (Task 28: Rich Text Editor)
- **Rich Text Editor (Extension)**: `assets/js/extensions/baset-ui-richtext.js` (64,034 بايت خام، 16,334 gzip) و`assets/css/extensions/baset-ui-richtext.css` (16,175 خام، 4,196 gzip). صفحة `documentation/components/rich-text-editor.html` (قسم Forms)، وصفحة `tests/manual/richtext.html`، ومفاتيح `richtext.*` في en وar وfr.
- **قرار بوابة Task 28 (المالك):** الخيار (أ)، تنفيذ خاص محدود فوق `contenteditable` و`beforeinput` وSelection API دون `document.execCommand` ودون مكتبة، مع Sanitizer بقائمة سماح للمدخلات والمخرجات. التفاصيل في `instructions/CORE_ASSETS.md`.

### Tested (Task 28: Chromium عبر Playwright، خارج المستودع)
- 61 فحصاً آلياً: 27 متجه XSS عبر `setHTML` واللصق (المحرر والمخرج داخل قائمة السماح، ولم يُنفَّذ شيء، ولا طلبات من المحتوى)، القيمة الأولية، الاختصارات، الكتل والقوائم، الروابط، الحد الأقصى، القص واللصق، أشكال لصق تحاكي Word وGoogle Docs والويب (Fixtures مكتوبة يدوياً)، النموذج وReset، شريط الأدوات بالكيبورد وRTL، داخل Dialog، تبديل اللغة، destroy.
- اختبار عشوائي (8 بذور x 150 عملية)، IME عبر CDP، لمس بمحاكاة، تباين (أدنى نص 5.90:1 وغير نصي 3.73:1)، تسرب (60 دورة: صفر)، Overflow في صفحة التوثيق (64 تركيبة: صفر)، 30 حالة Playground، 59 صفحة بلا أخطاء Console، و`tests/manual/core.html` 43/43.
- **غير مختبر:** قارئ شاشة، Safari/Firefox، أجهزة لمس ولوحات مفاتيح الهاتف الفعلية، لصق من Word/Google Docs الفعليين، Forced Colors.

### Added (Task 27: Image Editor)
- **Image Editor (Extension)**: `assets/js/extensions/baset-ui-image-editor.js` (81,411 بايت خام، 20,905 gzip) و`assets/css/extensions/baset-ui-image-editor.css` (8,595، 2,214 gzip)، محرر Canvas بلا مكتبات: قص (حر/1:1/4:3/16:9/مخصص) بمقابض ماوس ولمس وكيبورد وحقول رقمية، تدوير 90 وزاوية حرة، قلب بصري، تكبير وتحريك، تغيير حجم المخرج، سطوع/تباين/تشبع، Undo/Redo/Reset، معاينة قبل/بعد، وتصدير PNG/JPEG/WebP (Blob وFile وDataURL). `BUI.imageEditor(el, opts)` (مسجل باسم `imageeditor`، السمة `data-bui-imageeditor` والأحداث `bui:imageeditor:load|change|export|error`) و`BUI.imageEditor.edit(source, opts)` الذي يفتح المحرر في `BUI.dialog` ويرجع `File` أو `false` فيصلح مباشرة لخطاف `transformFile` في File Upload (حوار واحد في كل مرة). EXIF بـ `createImageBitmap(..., { imageOrientation: "from-image" })` وبلا EXIF في المخرج، نسخة معاينة حتى 2560px مع الأصل لفك التصدير الكامل، رفض صريح للصور من أصل آخر بلا CORS (لا Canvas ملوث)، وبديل بكسلي لـ `filter` الـ Canvas. 73 مفتاح `imageEditor.*` في en وar وfr. صفحة `documentation/components/image-editor.html` (الأقسام الثمانية وPlayground) وقسم Media جديد في `nav.js`، و`tests/manual/image-editor.html`.
- **Range slider** في Form Controls: `<input type="range" class="bui-range">` (CSS فقط في `baset-ui.css`، +5,031 بايت خام و+797 gzip)، أحجام `--sm|--lg`، Tokens `--bui-range-*`، وتوثيقه وPlayground في صفحة Input وصف في `tests/manual/forms.html`.
- عشر أيقونات لأدوات المحرر من Phosphor 2.1.1 بالإجراء الموثق (`crop`, `arrow-clockwise`, `arrow-counter-clockwise`, `flip-horizontal`, `flip-vertical`, `magnifying-glass-plus`, `magnifying-glass-minus`, `corners-out`, `arrow-u-up-left`, `arrow-u-up-right`): 67 أيقونة، و`baset-ui-icons.css` من 171,253 إلى 196,147 بايت خام (من 31,817 إلى 36,087 gzip).

### Tested (Task 27: Chromium 158 عبر Playwright، خارج المستودع)
- دقة البكسل مقابل PIL (27 فحصاً)، EXIF والصيغ والأخطاء وCORS وصورة 8000x6000 (26)، تفاعل ماوس/كيبورد/حقول (37)، اختبار عشوائي لـ 400 عملية مع ثوابت وتصدير، لمس وقرص بمحاكاة CDP (9)، تكامل File Upload مع خادم مؤقت (17)، تسرب وتدمير وar/fr وRTL (15)، تباين وOverflow في 80 تركيبة، صفحة التوثيق وPlayground (10 فحوص و24 حالة)، الصفحة اليدوية (12)، و58 صفحة توثيق بلا أخطاء Console ولا 404 ولا Overflow عند 320/768/1280، و`tests/manual/core.html` (43/43)، و`node tests/i18n-keys.js` و`node tools/build-icons.js --check`.
- **لم يُختبر:** قارئ شاشة، Safari وFirefox، لمس فعلي، Forced Colors الفعلي، HEIC/AVIF/BMP.

### Fixed (Task 27)
- أخطاء وُجدت أثناء الاختبار وأُصلحت قبل التسليم: حواف شبه شفافة عند الزاوية الحرة (صار هامش 2px داخل الصورة المدورة)، واختيار "Custom" كان يرجع فوراً إلى النسبة الجاهزة، و`reset()` كان يفقد الحالة الأصلية بعد تجاوز حد 100 حالة، وتحذير Tooltip لغياب الاسم (الاسم يُضبط قبل إنشائه)، وتذييل حوار المحرر كان يخرج من الشاشة القصيرة (صار الحوار `scrollable`)، وإشارة الأرقام في RTL (`+10` كانت تظهر `10+`).

### Added (Task 26: File Upload)
- `baset-ui-upload.js/css` ومفاتيح `upload.*` وصفحة توثيق مختصرة مع Playground. اختبار آلي جزئي في Chromium (خادم مؤقت). أضيف: `directory` و`paste` و`notify` و`transformFile` ورسالة required. أُصلح: إعادة المحاولة اليدوية كانت تبدأ كل المنتظر، و`required` كان يمنع الإرسال دائماً مع `url`. أضيفت `tests/manual/upload.html` وإعلان منتصف التقدم، و`required` يمنع الإرسال أثناء الرفع. وُسِّعت صفحة التوثيق وPlayground. أضيفت ست أيقونات أنواع ملفات من Phosphor 2.1.1 (57 أيقونة؛ `baset-ui-icons.css` من 149,674 إلى 171,253 بايت خام). أُصلح ظهور شريط التقدم للملفات غير المرفوعة.

### Added (Task 25: Advanced Select + Tags Input)
- **Tags Input (Extension مستقل)** `assets/js/extensions/baset-ui-tags.js` (67,675 بايت خام، 14,511 gzip) و`assets/css/extensions/baset-ui-tags.css` (16,834، 3,652 gzip): `BUI.tags(el, options)` و`<input type="text" data-bui-tags>`. تحويل النص إلى وسوم بـ Enter أو الفاصل أو Blur (`addOn`)، حذف بـ Backspace وزر الإغلاق وDelete، لصق قائمة مفصولة بفواصل وأسطر. القواعد بالترتيب: `unique`/`caseSensitive` ثم `max` ثم `minLength` ثم `maxLength` ثم `validate` (JavaScript)، والمرفوض يبقى نصه في الحقل مع رسالة وإعلان، و`keepInvalid` يبقي الوسم غير الصالح بعلامة (حد متقطع وأيقونة تحذير، ليس باللون وحده) ويمنع النموذج بـ `setCustomValidity`. تكامل Form كامل (الحقل الأصلي مصدر الحقيقة: `csv` أو `name[]`، Reset وrequired وFormData وdisabled وreadonly وvalid/invalid). اقتراحات اختيارية من قائمة (`suggestions`) أو Remote (`url`) بنفس عقد Select (debounce وإلغاء وLoading/Empty/Error/Retry وتمرير لا نهائي أو زر) فوق `BUI.floating`. مظهر الوسم من Badge (`variant` و`color` و`size`). كيبورد: Left/Right (تنعكس في RTL) بين الحقل والوسوم، Home/End وDelete وBackspace؛ نقطة Tab واحدة. ARIA: `role=list` بعناصر `listitem` وزر إزالة بالاسم ومنطقة `role=status` للإعلانات وcombobox/listbox للاقتراحات. الطرق `getValue/setValue/add/remove/clear/validate/refresh/update/destroy` والأحداث `bui:tags:add|remove|invalid|change|search|beforeopen|open|beforeclose|close`. Tokens `--bui-tags-*`. لا تعديل على الـ Core من أجله. لا Dependencies.
- **Advanced Select (خيارات اختيارية في `BUI.select` بالـ Core):** `create` (عنصر "Create ..." للنص المكتوب، يضيف `<option>` حقيقياً) و`max` (حد الاختيارات) و`actions` (Select all وClear all، وCtrl+A وCtrl+Shift+A) و`template` (JavaScript: `(record) => Node | string`) و`countAfter` ("n selected" بدل الوسوم) و`sortable` (ترتيب الوسوم بالسحب أو Alt+الأسهم، ويتبعه ترتيب `<option>` الأصلي ليُرسَل بالترتيب). حقول السجل `icon` و`avatar` و`description` (سمات `data-bui-*` على `<option>` أو في `setOptions()` وعناصر Remote)، والطريقة `selectAll()`، والأحداث `bui:select:beforecreate` (قابل للإلغاء) و`create` و`limit` و`reorder`. بلا HTML: كل نص بـ `textContent`، رابط الصورة بقائمة سماح (http وhttps ونسبي وraster data:)، `javascript:` وSVG data مرفوضان. اختيار Remote محفوظ بين الصفحات والبحث. تجميع وخيارات معطلة داخل المجموعات تعمل مع كل الخيارات (Select all يتجاوزها). كلها مطفأة افتراضياً.
- **قرار الحجم (موثق في CORE_ASSETS.md):** Tags Input Extension. Advanced Select في الـ Core (استثناء معلن من حد 15KB لأن الميزات تعمل على حالة Select الخاصة غير المصدّرة): `baset-ui.js` 282,174 إلى 308,246 بايت خام (+26,072؛ gzip 61,117 إلى 66,539) و`baset-ui.css` 317,064 إلى 320,180 (+3,116؛ gzip 45,764 إلى 46,276). **سؤال مفتوح للمالك:** نقله إلى Extension يتطلب أولاً واجهة ربط (hooks) في Select. **قرار Virtual List: لا** (القياس: 10,000 خيار: فتح 20ms وتصفية 33ms؛ 50,000: 53ms و34ms؛ Select All مع وسوم 396ms و2,022ms ويقل مع `countAfter`).
- صفحتان `documentation/components/tags-input.html` و`advanced-select.html` (الأقسام الثمانية بالترتيب وPlayground حقيقي: Schema `tags` بـ 11 خياراً و`advanced-select` بـ 10)، مفعلتان في `nav.js` (قسم Forms بعد Select). مفاتيح i18n جديدة في en وar وfr معاً: `tags.*` (15) و`select.create|created|max|selectAll|clearAll|count|moved` (7)؛ `node tests/i18n-keys.js`: 139 مفتاحاً ناجح. صفحة الاختبار اليدوي `tests/manual/tags-advanced-select.html` (Fixtures معلنة، انظر ARCHITECTURE.md).
- **اختُبر آلياً في Chromium فقط (Playwright، خارج المستودع):** Tags Input 44 فحصاً (لصق 100 وسم، تكرار، حد أقصى، أطوال، validate، keepInvalid، كيبورد كامل، أحداث، اقتراحات ثابتة وRemote بصفحات وخطأ وفراغ وإلغاء الطلب، FormData بالنوعين، Reset، required، disabled، RTL، تسرب 60 دورة، استعادة الـ Markup حرفياً، XSS)؛ Advanced Select 36 فحصاً (create وmax وactions وقوالب وcountAfter وترتيب بالكيبورد والسحب LTR وRTL وXSS) و13 فحصاً (Remote وحفظ الاختيار وcreate منفرد وإلغاء `beforecreate` وRTL وتسرب 60 دورة وأداء 1,000 و10,000 و50,000)؛ **مقارنة DOM وسلوك 21 Select أساسياً بين الـ Core قبل Task 25 وبعده: مطابقة تامة**؛ `tests/manual/core.html` 43/43؛ 40 حالة Playground لكل صفحة (المعاينة = Code Output)؛ 256 تركيبة Overflow (4 صفحات x 8 عروض x ثيمان x وضعان x اتجاهان) ولوحتا الاقتراحات والخيارات داخل الشاشة عند 320px في LTR وRTL؛ 56 صفحة توثيق بلا أخطاء Console ولا 404 ولا Overflow؛ تباين (أدنى نص 5.02:1 للوسم solid warning و5.51:1 لوصف الخيار النشط، وحد الحقل 3.73:1). **غير مختبر:** قارئ شاشة (فقط شجرة الوصول في Chromium ونصوص منطقة الإعلان)، Safari/Firefox (خصوصاً `display: contents` مع `role="list"`)، لمس فعلي (السحب بمحاكاة فقط)، Forced Colors على Windows الفعلي.
- **حدود معروفة (موثقة في الصفحتين):** فاصل CSV لا يصلح داخل وسم (استعمل `submit: "array"`)؛ أزرار إزالة الوسم 20px (28px باللمس) والبديل Backspace/Delete؛ في Select غير القابل للبحث مع `sortable` الوسوم داخل عنصر `role=combobox`؛ ترتيب `<option>` الأصلي لا يتغير إن كانت المحددة في مجموعات مختلفة (و`getValue()` يحفظ الترتيب)؛ Select All في Remote يأخذ المحمّل والمعروض فقط؛ `touch-action: none` على الوسوم القابلة للترتيب يحجب تمرير الصفحة من فوقها؛ الخيارات المنشأة في Static تبقى `<option>` بعد `destroy()`.

### Changed (Task 25)
- `assets/js/baset-ui.js` (المكون `select`: خيارات جديدة وسجلات بحقول `icon` و`avatar` و`description` وطريقة `selectAll` وأحداث) و`assets/css/baset-ui.css` (كتلة "Advanced options" بعد `.bui-select__more`). **لم يتغير سلوك Select الأساسي** (انظر المقارنة أعلاه).
- `assets/i18n/en.json` و`ar.json` و`fr.json` (مفاتيح جديدة فقط، بلا تغيير في الموجود).
- ملفات `instructions/` المعدلة: `COMPONENTS_REGISTRY.md` وCORE_ASSETS.md وARCHITECTURE.md وCOMPONENT_DEVELOPMENT.md وJAVASCRIPT_API.md وNAMING_CONVENTIONS.md وINTERNATIONALIZATION.md وACCESSIBILITY.md وTESTING.md وROADMAP.md وPROJECT_OVERVIEW.md. و`documentation/assets/js/nav.js` (عنصران في Forms) و`documentation/components/select.html` (تنبيه يشير إلى Advanced Select).

### Added (Task 24: Tabs + Tooltip)
- **Tabs وTooltip في الـ Core** (`assets/js/baset-ui.js` و`assets/css/baset-ui.css`، بلا ملفات جديدة في `assets/`): `BUI.tabs` و`BUI.tooltip` مسجلان بعد Accordion وقبل التهيئة التلقائية، وقواعدهما في قسم 6 (Tabs بين Switch وToast، وTooltip بعد Toast) وTokens `--bui-tabs-*` و`--bui-tooltip-*` في الطبقة 3. الحجم: `baset-ui.js` 253,727 إلى 282,174 بايت خام (+28,447؛ gzip 55,172 إلى 61,108) و`baset-ui.css` 302,148 إلى 317,064 (+14,916؛ gzip 42,963 إلى 45,453). **قرار Core لا Extension** موثق في [CORE_ASSETS.md](instructions/CORE_ASSETS.md) (حد 15KB متجاوز لكن الشرط 2 غير متحقق). لا Dependencies.
- **Tabs:** نمط ARIA Tabs (`tablist` و`tab` و`tabpanel`، `aria-selected` و`aria-controls` و`aria-labelledby`، Roving tabindex، اللوحة بلا عناصر قابلة للتركيز `tabindex=0`). أفقي وعمودي (`bui-tabs--vertical`) وعمودي من عرض (`--vertical-sm|md|lg`، يتبع `aria-orientation` تغير العرض)، 3 Variants (line افتراضي، `--pills`، `--enclosed`)، تفعيل `auto` أو `manual`، تمرير القائمة داخلياً عند الضيق مع إظهار التبويب النشط (يعمل في RTL)، لوحات كسولة `lazy` (لوحة ابنها الوحيد `<template>` تُملأ عند أول إظهار ثم `BUI.init`)، تبويب معطل (`disabled` أو `aria-disabled`) تتخطاه المفاتيح. الأسهم الأفقية تنعكس في RTL والرأسية لا. API: `select/getIndex/refresh/update/destroy`، الأحداث `bui:tabs:beforechange` (قابل للإلغاء) و`change` و`load`. `destroy()` يعيد كل سمة غيّرها السكربت. مفتاح i18n `tabs.label` (en وar وfr).
- **Tooltip:** `data-bui-tooltip="النص"` فوق Positioning Engine والطبقة العائمة المشتركة (Top Layer، ويُنقل داخل Dialog/Drawer المفتوح). الخيارات `content/placement/offset/arrow/flip/shift/delay/hideDelay/trigger/touch/focusable`، `show/hide/isOpen/update/destroy`، الأحداث `bui:tooltip:beforeshow|show|beforehide|hide`. WCAG 1.4.13: Esc يغلقه، والمؤشر يمر إلى المحتوى دون إغلاق (`hideDelay`)، ويبقى حتى زوال التحويم/التركيز. `aria-describedby` (يُضاف للقائمة الموجودة) و`role="tooltip"`. التركيز بالكيبورد يظهره فوراً **بشرط `:focus-visible`** (نقرة الفأرة أو تركيز برمجي داخل Dialog لا يظهرانه). اللمس: نقرة تظهره فوراً ويبقى حتى نقرة أخرى أو Esc. مرتكز غير قابل للتركيز: يضيف السكربت `tabindex="0"` مع تحذير (`focusable`)، والزر المعطل يُغلَّف بعنصر قابل للتركيز (مثال في الصفحة). تحذيرات: بلا نص (خطأ)، `title` مكرر، مرتكز بلا اسم وصولي.
- صفحتا `documentation/components/tabs.html` و`tooltip.html` (الأقسام الثمانية بالترتيب وPlayground حقيقي: Schema `tabs` بـ 6 خيارات و`tooltip` بـ 7)، مفعلتان في `nav.js` (Tabs قبل Toast وTooltip بعده، قسم Components). تفعيلهما غيّر Next/Previous في صفحات List Group (Next صار Tabs) وToast (Previous صار Tabs وNext صار Tooltip) وForm Controls (Previous صار Tooltip).
- **ملف جديد خارج قائمة ملفات المهمة:** `tests/manual/tabs-tooltip.html` (السبب في [ARCHITECTURE.md](instructions/ARCHITECTURE.md)، Fixtures معلنة).
- **تعديلات `instructions/`:** `ACCESSIBILITY.md` و`ARCHITECTURE.md` و`COMPONENTS_REGISTRY.md` و`COMPONENT_DEVELOPMENT.md` و`CORE_ASSETS.md` و`INTERNATIONALIZATION.md` و`JAVASCRIPT_API.md` و`NAMING_CONVENTIONS.md` و`PROJECT_OVERVIEW.md` و`ROADMAP.md` و`TESTING.md`.
- **اختُبر آلياً في Chromium فقط (Playwright، خارج المستودع):** Tabs 43 فحصاً (ARIA والنقر والأسهم في LTR وRTL وأفقي وعمودي وHome/End والالتفاف والتبويب المعطل والتفعيل اليدوي وRoving tabindex والكسول والتمرير الأفقي في LTR وRTL والمتداخل وAPI وإلغاء `beforechange` وتغير الاتجاه مع العرض وتكرار التهيئة و`destroy` يعيد السمات)، وTooltip 56 فحصاً (التأخير وHideDelay وقابلية التحويم وEsc والتركيز بالكيبورد و`:focus-visible` وأوضاع trigger والمواضع الأربعة وRTL والنص الطويل وحواف الشاشة عند 320px وFlip والتمرير داخل حاوية والمرتكز غير القابل للتركيز والمغلِّف للزر المعطل وAPI و`update()` أثناء الفتح وإلغاء `beforeshow` والنقر خارجاً وداخل Dialog (يُنقل ويُنقر، Esc الأول يغلق الـ Tooltip فقط) واللمس بمحاكاة CDP)، و60 دورة إنشاء/تدمير لكل منهما بلا تسرب عقد أو مستمعين (CDP)، والتباين (أدنى نص 5.51:1 وأدنى غير نصي 6.01:1: default وocean x Light وDark)، و192 تركيبة Overflow (3 صفحات x 8 عروض x اتجاهان x وضعان x ثيمان) بلا Overflow، و60 حالة Playground لكل صفحة (المعاينة = Code Output)، وتراجع 54 صفحة توثيق x 3 عروض بلا أخطاء Console ولا 404 ولا Overflow، وتشغيل `tests/manual/core.html` (43/43)، وReduced Motion، وأهداف 44px (`pointer: coarse`)، ومحاكاة Forced Colors، والتحذيرات. `node tests/i18n-keys.js`: 117 مفتاحاً ناجح.
- **غير مختبر:** قارئ شاشة (طريقة قراءة `aria-describedby` وتبديل التبويبات)، Safari/Firefox، لمس فعلي (اللمس بمحاكاة فقط)، Forced Colors على Windows الفعلي. صفحة `tests/manual/maps.html` تسجل خطأ تحميل البلاطات في هذه البيئة لعدم وصولها لخادم OpenStreetMap (كما في Task 23، ليس تراجعاً).
- **حدود معروفة:** (Tooltip) Esc يغلق الـ Tooltip أولاً حتى لو أُريد إغلاق Dialog خلفه (ضغطة ثانية تغلق الـ Dialog)؛ `update()` لموضع أو إزاحة أثناء الفتح يعيد إظهاره (تُطلق الأحداث)؛ المرتكز المعطل لا يعمل دون مغلِّف؛ المؤقت لا يتتبع التبويب الخلفي. (Tabs) `tabindex` اللوحة يُحسب عند الإظهار فمحتوى يُضاف لاحقاً يحتاج `refresh()`؛ لا تحميل من URL للوحات الكسولة؛ لا ربط بـ `location.hash`.

### Added (Task 23: Maps)
- `assets/js/extensions/baset-ui-maps.js` (52,696 بايت خام، 13,427 gzip) و`assets/css/extensions/baset-ui-maps.css` (11,218 خام، 3,011 gzip): **Extension** يسجل المكون `map` بـ `BUI.register` فقط (`BUI.map`، `data-bui-map`، الأحداث `bui:map:*`، و`BUI.map.config` لضبط مزود البلاطات). **لم يُعدَّل الـ Core** (`baset-ui.js` 253,727 و`baset-ui.css` 302,148 بايت خام كما بعد Task 22).
- **بوابة القرار (Task 23):** عُرضت التوصية (Leaflet مع بلاطات OpenStreetMap، نسخة محلية مقابل CDN، وبدائل MapLibre أو مزود تجاري بمفتاح). **اعتُمد: Leaflet 1.9.4 (BSD-2-Clause) بنسخة محلية** في `assets/js/extensions/vendor/` و`assets/css/extensions/vendor/` مع ملف الترخيص، وبلاطات OpenStreetMap افتراضياً مع الإشارة للمصدر واتباع سياسة استخدام البلاطات، باختيار منسق Instinct بتفويض المالك قبل التنفيذ. موثق في [CORE_ASSETS.md](instructions/CORE_ASSETS.md) و[THIRD_PARTY.md](THIRD_PARTY.md). "محلي" يعني ملفات المكتبة فقط وليس بلاطات Offline.
- **Leaflet خاص بالـ Extension:** يأخذ `window.L` مرة واحدة ثم يعيد `window.L` و`window.leaflet` (يبقى `BUI` هو الـ Global الوحيد، مقاس)، ولا يُكشف شيء من Leaflet في الواجهة العامة. تحميل Leaflet بعده فقط يكفي (`refresh()` أو زر المحاولة).
- **مزود البلاطات إعداد لا كود:** `tiles` (`url` و`darkUrl` و`attribution` و`maxZoom` و`minZoom` و`subdomains` و`tileSize` و`zoomOffset` و`referrerPolicy` و`crossOrigin` و`detectRetina` و`darkFilter`) لخريطة واحدة (JS أو `data-bui-tiles` JSON)، أو `BUI.map.config({ tiles })` للخرائط اللاحقة، أو `update({ tiles })` لخريطة تعمل. الترتيب: الافتراضي ثم `config` ثم الخيار. روابط غير صالحة (بلا `{z}{x}{y}` أو `javascript:`) تُرفض بتحذير.
- **سياسة بلاطات OSM (مطبقة ومقاسة):** الإشارة للمصدر ظاهرة دائماً ولا تُزال عن بلاطات OSM (إشارة فارغة أو غريبة تُستبدل بالافتراضية مع تحذير)، والإشارة تُعاد بناؤها من قائمة سماح (نص و`a` بروابط http(s) و`b/strong/i/em`) لأنها قد تأتي من سمة HTML، وصور البلاطات ترسل `Referrer-Policy: strict-origin-when-cross-origin` (فيصل أصل الصفحة حتى لو كتبت الصفحة `no-referrer`، مقاس)، بلا معاملات على الروابط وبلا تحميل مسبق وبلا تخزين وبلا Offline، وتخزين المتصفح العادي. **وُثق أن البلاطات العامة ليست خدمة إنتاج مضمونة** (في صفحة المكون والـ THIRD_PARTY). لا حسابات ولا مفاتيح API ولا إنفاق.
- **الوظائف:** `lat/lng/zoom` وعلامات (Markers) بأيقونات نظام الأيقونات (`map-pin` الصلب افتراضياً، أي اسم أيقونة، و6 ألوان دلالية) وPopups (نص آمن لا HTML، أو عنصر، أو محتوى عنصر قائمة في الـ Markup)، `size` (`sm|md|lg`) و`height` (طول CSS)، ارتفاع متجاوب بـ `clamp()` بلا Media Query، **Lazy Init** بـ `IntersectionObserver` (الخرائط خارج الشاشة لا تبدأ ولا تطلب بلاطات، وخريطة داخل Dialog مغلق تبدأ عند فتحه)، `ResizeObserver` لإعادة حساب الحجم، `scrollWheelZoom` معطل افتراضياً (لا تُخطف عجلة الصفحة)، و`dragging` و`zoomControl` و`keyboard` و`description`. Methods: `setView/getView/addMarker/removeMarker/clearMarkers/getMarkers/fitBounds/invalidateSize/refresh/update/destroy`، وكل علامة Handle (`setLatLng/setPopup/openPopup/closePopup/remove`). الأحداث: `ready` و`viewchange` (`source: user|api`) و`markeradd` و`markerremove` و`markerclick` و`popupopen` و`popupclose` و`error` (`reason: library|tiles`).
- **RTL:** الخريطة نفسها لا تنعكس، وأزرار التكبير والإشارة تنتقل لركني البداية والنهاية (أعلى اليسار وأسفل اليمين في LTR، وعكسها في RTL) بحسب الاتجاه الحي (تُعاد عند تغير `dir` أو اللغة)، وزر إغلاق الـ Popup وكتلة نصه يتبعان اتجاه الصفحة. **الثيم الداكن للبلاطات (قرار موثق):** فلتر CSS على طبقة البلاطات فقط (لا العلامات ولا الأزرار ولا الـ Popups) عند `data-bui-mode="dark"`، أو `tiles.darkUrl` لمزود له نمط داكن (يتبدل الرابط مع الوضع)، و`tiles.darkFilter: false` لتعطيل الفلتر.
- **Accessibility:** الجذر `role="region"` و`aria-roledescription="map"` واسم (من الكاتب أو "Map" من i18n) ووصف مخفي فيه تلميح الكيبورد، الحاوية قابلة للتركيز بالأسهم و+ و-، العلامات `role="button"` بأسماء (Enter وSpace)، الـ Popup `role="dialog"` غير مودال باسم العلامة وزر إغلاقه "Close" مترجم، وعند فتحه بالكيبورد ينتقل التركيز إليه ويعود للعلامة عند الإغلاق، وEsc يغلق الـ Popup أولاً ولا يغلق Dialog حول الخريطة. قائمة الأماكن `ul.bui-map__places` **بديل نصي** يقرأه قارئ الشاشة (مخفية بصرياً فقط). Reduced Motion يعطل حركات Leaflet. أهداف لمس 44px.
- **بديل عند فشل التحميل:** غياب Leaflet (`is-fallback`): رسالة وقائمة الأماكن ظاهرة وزر "Try again" ورابط لنفس المكان على openstreetmap.org (لبلاطات OSM) والحدث `error` بـ `reason: library`. فشل البلاطات (لا شبكة أو مزود محجوب): رسالة `role=status` وزر "Try again" والعلامات والأزرار تبقى تعمل، والحدث `error` بـ `reason: tiles`.
- i18n: مفاتيح `map.*` (10) في `en.json` و`ar.json` و`fr.json` معاً (`label` و`hint` و`zoomIn` و`zoomOut` و`places` و`marker` و`libraryError` و`tilesError` و`retry` و`openOsm`)، وتعيد استعمال `common.loading` و`common.close`. الاختبار: `node tests/i18n-keys.js` (116 مفتاحاً، ناجح).
- Tokens `--bui-map-*` (ارتفاعات الأحجام والـ Radius والألوان وحجم العلامة وألوان الـ Popup والأزرار وفلتر الوضع الداكن) في الطبقة 3 داخل الـ Extension. نسخ Leaflet: `leaflet.js` (147,516 خام، 42,324 gzip) و`leaflet.css` (14,806 خام، 3,534 gzip) و5 صور (6,503 بايت). صفحة `documentation/components/maps.html` (قسم Data Display) مفعلة في `nav.js` بالأقسام الثمانية وPlayground حقيقي (Schema `map`، 11 خياراً). `THIRD_PARTY.md`: Leaflet (BSD-2) وبلاطات OpenStreetMap وسياستها.
- `tests/manual/maps.html` و`tests/manual/fixtures/maps-no-leaflet.html` (ملفان خارج قائمة المهمة، السبب في [ARCHITECTURE.md](instructions/ARCHITECTURE.md)). Fixtures معلنة: كل الأسماء والنصوص عينة، والإحداثيات أماكن حقيقية تُستعمل مواضع فقط.
- `PROJECT_OVERVIEW.md`: أُضيف DataTable (وMaps) إلى جملة المكونات المنفذة (طلب المنسق).

### Fixed (Task 23)
- أثناء التنفيذ: `map.remove()` في Leaflet 1.9.4 يترك مستمعي الحاوية (نحو 22 مستمعاً و15 عقدة لكل دورة إنشاء/تدمير على عنصر ثابت) فتحتفظ بالخريطة الميتة. يُعالَج في `destroy()` بـ `Leaflet.DomEvent.off(el)` بعد `map.remove()` (و**لا** يُستدعى `map.off()` قبله لأنه يمنع تنظيف Leaflet نفسه). مقاس: 60 دورة بلا نمو في العقد ولا المستمعين.

### Not tested (Task 23)
- **بلاطات OpenStreetMap الحية:** بيئة الاختبار لا تصل إلى `tile.openstreetmap.org` (طلب `curl` لم يُجب)، فكل اختبارات البلاطات استعملت بلاطات PNG مولدة تُرد من Playwright بدل الخادم. لم يُتحقق من ردّ الخادم الحقيقي على الطلبات (قبوله للـ Referer، أو حجبه، أو تقييده). الذي قيس هو **ما يرسله المتصفح** (ترويسة Referer بأصل الصفحة)، لا ما يقبله الخادم.
- قارئ الشاشة، Safari/Firefox، لمس فعلي (محاكاة Chromium فقط: `has_touch` وأحداث `tap`)، Forced Colors على Windows الفعلي (محاكاة Chromium)، `Intl`/`IntersectionObserver` في متصفحات أقدم.

### Added (Task 22: Charts)
- `assets/js/extensions/baset-ui-charts.js` (59,483 بايت خام، 14,738 gzip) و`assets/css/extensions/baset-ui-charts.css` (13,127 خام، 3,406 gzip): **Extension** يسجل المكون `chart` بـ `BUI.register` فقط (`BUI.chart`، `data-bui-chart`، الأحداث `bui:chart:*`). **لم يُعدَّل الـ Core** (`baset-ui.js` و`baset-ui.css` بنفس حجميهما بعد Task 21).
- **بوابة القرار (Task 22):** عُرض خياران وتوصية: (أ) محرك SVG خاص بلا Dependencies، (ب) مكتبة خارجية. **اعتُمد (أ)** باختيار منسق Instinct بتفويض المالك قبل التنفيذ. موثق في [CORE_ASSETS.md](instructions/CORE_ASSETS.md) (الأسباب والثمن والحجم). لا ترخيص ولا `THIRD_PARTY.md` جديد.
- الأنواع: `line` و`area` و`bar` (مجمع و`stacked` و`horizontal`) و`pie` و`donut`. شكل بيانات واحد `{ labels, series: [{ name, values }] }` (قيمة منتهية أو `null` = فجوة). `BUI.chart('#el', { type, data, options })` و`<div data-bui-chart data-bui-type>` مع JSON في `<script type="application/json">` أو `data-bui-data` (الأسبقية: JS ثم السمة ثم وسم JSON).
- الخيارات داخل `options`: `height` و`stacked` و`horizontal` و`legend` و`tooltip` و`grid` و`axes` و`points` و`smooth` و`animate` و`table` و`tableToggle` و`mirror` و`numerals` و`yMin` و`yMax` و`innerRadius` و`title` و`description`. Axes وGrid بخطوات جميلة (1/2/5 x 10^k) وتسميات مدمجة من 10,000، Legend أزرار تبديل، Tooltip خاص، `ResizeObserver`، حركة دخول تُلغى مع Reduced Motion، `update(data)`.
- **RTL:** `mirror` (`auto|true|false`) يعكس محور الفئات ويضع محور القيم عند النهاية وتنمو الأعمدة الأفقية من النهاية وتدور الدائرة عكس عقارب الساعة، والأسهم تتبع الاتجاه المرئي. `numerals` (`auto|latn|arab`) يختار الأرقام (`Intl.NumberFormat` بامتداد `-u-nu-`).
- **Accessibility:** `role="img"` مع `title/desc`، **بديل جدول بيانات** حقيقي بزر تبديل، نقطة Tab واحدة للمخطط مع الأسهم وHome/End وEsc وإعلان بـ `role=status`، شكل علامة مختلف لكل سلسلة (8 أشكال) فلا يعتمد الخط على اللون وحده.
- Tokens: `--bui-chart-1` إلى `--bui-chart-8` (ستة من الألوان الدلالية، والبنفسجي والتيل `--bui-chart-purple|teal` قيمتان خام معلنتان لكل وضع داخل الـ Extension) و`--bui-chart-*` للنص والشبكة والمحور والخط والحركة والـ Tooltip. i18n: مفاتيح `chart.*` (16) في `en.json` و`ar.json` و`fr.json` معاً (106 مفاتيح، `node tests/i18n-keys.js` ناجح).
- التوثيق: `documentation/components/charts.html` بالأقسام الثمانية وPlayground (18 خياراً)، مفعلة في `nav.js` (Data Display). `tests/manual/charts.html` (Fixtures معلنة، ملف جديد خارج قائمة المهمة: السبب في ARCHITECTURE.md).
- ملفات `instructions/` المعدلة: `COMPONENTS_REGISTRY.md` و`ARCHITECTURE.md` و`CORE_ASSETS.md` و`COMPONENT_DEVELOPMENT.md` و`JAVASCRIPT_API.md` و`NAMING_CONVENTIONS.md` و`ACCESSIBILITY.md` و`INTERNATIONALIZATION.md` و`TESTING.md` و`PROJECT_OVERVIEW.md` و`ROADMAP.md`.

### Tested (Task 22: Chromium 157 عبر Playwright، خارج المستودع)
- **وظيفي (50 فحصاً):** قراءة JSON من وسم السكربت و`data-bui-options`، `role=img` وربط `title/desc`، Legend (تبديل، ومنع إخفاء آخر سلسلة، وإعادة)، المؤشر (Tooltip بصفوف السلاسل داخل حدود اللوحة وعند الحافة اليمنى، وعلى شريحة Pie بنسبة)، الكيبورد (التركيز يعلن الأولى، الأسهم وHome/End والقص عند الحد، وEsc، والخروج بـ Tab بلا حبس، وPie)، RTL (انعكاس تلقائي وأول فئة على اليمين والسهم يتبع الاتجاه المرئي)، الأرقام (`arab` و`latn` والمدمجة)، الجدول (إظهار وإخفاء، `th scope`، عمود النسبة)، الحالات الفارغة، `update` (بيانات ونوع) والأحداث، تغيير العرض، `destroy` يعيد الـ Markup والصنف حرفياً وإعادة التهيئة، Reduced Motion.
- **إضافي:** ar وfr (نص الزر والوصف والرسالة الفارغة وعنوان الجدول والإعلان) وتبديل الاتجاه مع اللغة، لوحة أفقية بالكيبورد، عنصر مخفي عند الإنشاء يُرسم عند ظهوره، تحذيرات النوع والخيارات غير الصالحة، لمس (نقرة تُظهر Tooltip، وأهداف Legend 44px، و`touch-action: pan-y`)، Forced Colors (محاكاة: الأعمدة تحتفظ بلونها)، بلا Globals جديدة، تحذير بلا استثناء عند التحميل بلا Core، `yMin`/`yMax`، JSON معطوب يُسجَّل خطأ ولا يكسر.
- **التسرب:** 60 دورة (إنشاء وتحديث وتبديل جدول وتدمير) بعدّادات CDP: العقد 6413 قبل وبعد، والمستمعون 288 قبل وبعد، ولا إعادة رسم بعد `destroy`.
- **التباين:** 8 ألوان x default وocean x Light وDark على الخلفية والسطح: أدنى 4.68:1 (حد 3:1)، ونص المحاور أدنى 5.51:1 (حد 4.5:1).
- **Playground:** 60 حالة عشوائية لكل الخيارات: SVG المخطط المبني من نص Code Output يطابق SVG المعاينة حرفياً، وفحوص دلالية (Stacked وLegend وGrid وAxes وزر الجدول وإجمالي Donut).
- **Responsive:** 128 تركيبة (صفحتان x 8 عروض من 320 إلى 1920 x اتجاهان x وضعان x ثيمان) بلا Overflow أفقي، و51 صفحة توثيق x 3 عروض بلا Overflow ولا أخطاء Console ولا 404، و`tests/manual/core.html` (43/43).
- **الأداء (قياس هذه البيئة، يتفاوت بين الأجهزة):** إنشاء ثم إعادة رسم بـ ms: خط 1,000 نقطة x 3 سلاسل 22 و18، خط 5,000 نقطة 34 و26، أعمدة 500 فئة x 4 سلاسل 41 و69 (2,048 عنصر SVG)، مساحة 2,000 x 3 31 و24. فوق 40 فئة تُحذف علامات الخطوط.
- **غير مختبر:** قارئ شاشة (إعلان `role=status` ومجموعة المخطط)، Safari/Firefox، لمس فعلي (محاكاة فقط)، Forced Colors على Windows الفعلي، خطوط غير النظام (قياس عرض النص يعتمد على الخط المحمّل).

### Added (Task 21: DataTable)
- `assets/js/extensions/baset-ui-datatable.js` (59,012 بايت خام، 13,714 gzip) و`assets/css/extensions/baset-ui-datatable.css` (10,068 خام، 2,824 gzip): **Extension** يسجل المكون `datatable` بـ `BUI.register` فقط (`data-bui-datatable`، الأحداث `bui:datatable:*`، و`BUI.dataTable` اسم مستعار للدالة نفسها). **لا تعديل على `baset-ui.js` ولا `baset-ui.css`** (253,727 و302,148 بايت خام كما بعد Task 20). يلف `<table>` الأصلي بحاوية فيها شريط أدوات ومنطقة تمرير قابلة للتركيز وتذييل (نص المعلومات + `BUI.pagination` من الـ Core)، ويبقي صفوف الصفحة الحالية فقط في DOM.
- الوظائف: Search (بلا حساسية للحالة والتشكيل والأرقام العربية، كل الكلمات يجب أن تطابق) وSort (عمود واحد، دورة تصاعدي/تنازلي/إلغاء، ثابت، الفارغ أخيراً، أنواع `number|date|string` مع كشف تلقائي للأرقام و`data-bui-value`) وPagination وPage Size (Select من الـ Core) وRow Selection (Checkbox وSelect All للصفحة، يبقى الاختيار عبر الصفحات بالمعرّف) وSticky Header وإظهار/إخفاء الأعمدة (Popover من الـ Core) وحالات Loading/Empty/Error مع Retry، وRemote (`url`: `page` و`perPage` و`search` و`sort` و`dir` -> `{ items, total }`، إلغاء الطلب السابق وتجاهل الاستجابة المتأخرة).
- الطرق: `reload/search/sort/goToPage/setPageSize/getSelected/setData/update/destroy`. الأحداث: `search` و`sort` و`page` و`pagesize` و`select` و`load` و`loaderror`. Tokens `--bui-datatable-*` في الطبقة 3 داخل ملف الـ Extension.
- **قرار الـ Responsive:** تمرير أفقي داخل منطقة الجدول (لا Stacked Cards): يبقى الجدول جدولاً حقيقياً فتبقى أزرار الفرز وSelect All والرأس اللاصق تعمل.
- **قرار تسمية:** خيار الترقيم اسمه `paginate` (`data-bui-paginate`) وليس `pagination`، لأن `data-bui-pagination` يهيئ مكون Pagination في الـ Core فكان يحوّل الجدول نفسه إلى `nav` (اكتُشف باختبار Playground).
- i18n: مفاتيح `datatable.*` (14: `label` و`search` و`perPage` و`columns` و`selectAll` و`selectRow` و`selected` و`results` (جمع) و`empty` و`loadError` و`retry` و`sortAscending` و`sortDescending` و`sortNone`) في `en.json` و`ar.json` و`fr.json` معاً (90 مفتاحاً، `node tests/i18n-keys.js` ناجح). تعيد استعمال `common.search|loading|noResults|showing`.
- التوثيق: `documentation/components/datatable.html` بالأقسام الثمانية وPlayground (11 خياراً)، مفعلة في `nav.js`. `tests/manual/datatable.html` (ملف جديد خارج قائمة المهمة: السبب في ARCHITECTURE.md).
- **الأداء (Chromium، قياس هذه البيئة، `setData` ثم عمليات على 10,000 صف):** `setData` + أول رسم 8.2ms، بحث 12.5ms، فرز نص 29ms، فرز رقم 11ms، الانتقال لصفحة 0.6ms. 1,000 صف: 2.4 و3.1 و4.5 و1.5ms. 50,000 صف: 9.7 و78 و220 و36ms. في DOM دائماً صفحة واحدة فقط (25 صفاً في الاختبار). الأرقام تتفاوت بين الأجهزة.
- اختُبر آلياً في Chromium فقط (انظر تقرير Task 21 في CHANGELOG أسفله): 36 فحصاً وظيفياً، 23 فحص Remote وتنظيف وأداء، 18 فحص مظهر/لغة/لمس، 60 حالة Playground، و150 تحميلاً لـ 50 صفحة بلا Overflow ولا أخطاء Console.

### Added (Task 19: Carousel)
- `assets/js/extensions/baset-ui-carousel.js` (30,921 بايت خام) و`assets/css/extensions/baset-ui-carousel.css` (8,625 بايت خام): **Extension** يسجل المكون `carousel` بـ `BUI.register` فقط (`BUI.carousel`، `data-bui-carousel`). الخيارات: `interval` و`autoplay` و`loop` و`transition` (`slide|fade`) و`controls` و`indicators` و`keyboard` و`swipe` و`pauseOnHover` و`perView` و`perViewSm|Md|Lg|Xl` و`index`. الطرق: `next/prev/goTo/play/pause/isPlaying/getIndex/getCount/refresh/update/destroy`. الأحداث: `bui:carousel:slide` و`play` و`pause`. Tokens `--bui-carousel-*` في الطبقة 3 داخل ملف الـ Extension. الأزرار هي Button والأيقونات أقنعة CSS (لا اعتماد على Extension الأيقونات). **لا تعديل على `baset-ui.js` ولا `baset-ui.css`** (حجمهما كما في Task 18: 253,532 و302,148 بايت خام).
- القرار Extension لا Core في [CORE_ASSETS.md](instructions/CORE_ASSETS.md): يتحقق شرطان (يتجاوز 15KB، ولا تحتاجه معظم الصفحات)، ولا شيء في الـ Core يعتمد عليه. أول Extension بـ JavaScript.
- i18n: مفاتيح `carousel.label|roleCarousel|roleSlide|slideLabel|status|previous|next|goTo|indicators|play|pause` في `en.json` و`ar.json` و`fr.json` معاً (45 مفتاحاً، `node tests/i18n-keys.js` ناجح).
- التوثيق: `documentation/components/carousel.html` بالأقسام الثمانية وPlayground (11 خياراً)، مفعلة في `nav.js`. `tests/manual/carousel.html` (Fixtures معلنة، ملف جديد خارج قائمة المهمة: السبب في ARCHITECTURE.md).
- ملفات `instructions/` المعدلة: `COMPONENTS_REGISTRY.md` و`ARCHITECTURE.md` و`CORE_ASSETS.md` و`COMPONENT_DEVELOPMENT.md` و`JAVASCRIPT_API.md` و`NAMING_CONVENTIONS.md` و`ACCESSIBILITY.md` و`INTERNATIONALIZATION.md` و`TESTING.md` و`PROJECT_OVERVIEW.md` و`ROADMAP.md`.

### Tested (Task 19: Chromium عبر Playwright، خارج المستودع)
- 131 فحصاً آلياً ناجحاً في Chromium فقط: ARIA والتنقل والـ Loop وFade وعدد الشرائح في العرض بحسب العرض (400 و800 و1280px) وتثبيت الفهرس عند تغير العرض، RTL (موضع الشرائح، انعكاس السهم، الأسهم، اتجاه السحب)، Autoplay (التقدم، Hover وFocus والصفحة المخفية، زر الإيقاف والتشغيل مع الإشارة لـ `aria-live`، التوقف عند الآخر، التشغيل بعد Focus/Hover)، Keyboard (الأسهم وHome وEnd وShift مُتجاهل، تحويل التركيز مع المؤشر، تجاهل المفاتيح داخل الشرائح، عدم الوصول لمحتوى الشرائح المخفية)، السحب بالفأرة واللمس (CDP) في LTR وRTL وFade، السحب الرأسي يمرر الصفحة، السحب من حقل إدخال لا يحرك، إلغاء النقر بعد السحب، التداخل (carousel داخل carousel)، دورة الحياة (init مرتين، destroy يعيد الـ Markup حرفياً، 60 دورة بلا تسرب مستمعات، المؤقت يُمسح)، التحقق من الخيارات والتحذيرات، `refresh()` و`update()`، Reduced Motion (لا يبدأ، والتشغيل الصريح يعمل، والتحول المباشر إلى Reduce يوقفه)، i18n (ar وfr مباشرة)، التباين (أدنى 3.73:1 لحلقة المؤشر و6.01:1 للمؤشر الحالي و5.90:1 لأيقونات الأزرار في default وocean x Light وDark x LTR وRTL)، Focus مرئي، محاكاة Forced Colors، أهداف لمس 44px (`pointer: coarse`)، و128 تركيبة بلا Overflow أفقي (صفحتان x 8 عروض x ثيمان x وضعان x اتجاهان)، و60 حالة Playground عشوائية (الكود المعروض = سمات المعاينة = سلوكها)، و46 صفحة توثيق x 3 عروض و11 صفحة اختبار يدوي بلا أخطاء Console ولا 404، و`tests/manual/core.html` (43/43)، و`node tests/i18n-keys.js`، و`node tools/build-icons.js --check`.
- **غير مختبر:** قارئ شاشة (إعلان Live Region وأسماء الشرائح)، Safari وFirefox، لمس فعلي (المحاكاة بأحداث اللمس عبر CDP)، Forced Colors على Windows الفعلي (محاكاة Chromium فقط).

### Added (Task 18: Accordion + Pagination)
- `assets/js/baset-ui.js` (253,532 بايت خام و55,077 gzip، كان 225,525 و48,844): الدالة الخالصة **`BUI.paginate({ total, perPage, page, siblings })`** (نموذج الصفحات: `items` من صفحات وقطع، `from/to`، `prev/next`؛ عدد عناصر ثابت فوق `siblings*2+5` صفحة)، ومكون **Pagination** (`BUI.pagination`، `data-bui-pagination`: `total` و`perPage` و`page` و`siblings` و`collapse` و`onChange`، الطرق `getPage/setPage/getModel/update/destroy`، الحدث `bui:pagination:change`)، ومكون **Accordion** (`BUI.accordion`، `data-bui-accordion`: `multiple` و`keyboard`، الطرق `open/close/toggle/openAll/closeAll/isOpen/getOpen/refresh/update/destroy`، الأحداث `bui:accordion:beforeopen|open|beforeclose|close`). القرارات في [COMPONENT_DEVELOPMENT.md](instructions/COMPONENT_DEVELOPMENT.md) (قسم إضافات Task 18) و[CORE_ASSETS.md](instructions/CORE_ASSETS.md) (Core لا Extension).
- `assets/css/baset-ui.css` (302,148 بايت خام و42,963 gzip، كان 286,925 و39,924): قسما Accordion وPagination في القسم 6 وTokens `--bui-accordion-*` و`--bui-pagination-*` في الطبقة 3. المؤشر والأسهم أقنعة CSS لمسارات `caret-down` و`caret-left` و`caret-right` نفسها (لا اعتماد على Extension الأيقونات)، مع قواعد Forced Colors وأهداف لمس 44px ووضع مضغوط تحت 576px.
- i18n: مفاتيح `pagination.label|previous|next|page|status` في `en.json` و`ar.json` و`fr.json` معاً (34 مفتاحاً، `node tests/i18n-keys.js` ناجح).
- التوثيق: `documentation/components/accordion.html` و`pagination.html` بالأقسام الثمانية وPlayground لكل منهما، مفعلتان في `nav.js`. `tests/manual/accordion-pagination.html` (Fixtures معلنة، ملف جديد خارج قائمة المهمة: السبب في ARCHITECTURE.md).
- ملفات `instructions/` المعدلة: ACCESSIBILITY, ARCHITECTURE, COMPONENTS_REGISTRY, COMPONENT_DEVELOPMENT, CORE_ASSETS, INTERNATIONALIZATION, JAVASCRIPT_API, NAMING_CONVENTIONS, PROJECT_OVERVIEW, ROADMAP, TESTING.

### Tested (Task 18: Chromium عبر Playwright، خارج المستودع)
- `BUI.paginate`: 18 حالة حدية (إجمالي 0، صفحة واحدة، صفحة أعلى من الأخيرة، قيم سالبة أو نصية أو كسرية أو غير صالحة، `siblings` 0 و1 و2، 500 صفحة)، وكل النتائج بعدد عناصر ثابت وقطع تخفي صفحتين فأكثر.
- 35 فحصاً سلوكياً: Accordion (Single وMultiple والأسهم وHome/End والتخطي والالتفاف وEnter وSpace والمعطل والتداخل وقيم API الراجعة والأحداث وإلغاء `beforeopen` و`beforeclose` ومصدر `sibling` ونقل التركيز عند الإغلاق والحركة (مرحلة منتصف وخاتمة) وإكمال الـ Markup ثم `destroy` وReduced Motion)، وPagination (العرض والنقر والتركيز بعد التغيير والانتقال للصفحة الحالية عند الطرف ومنطقة الحالة وEnter وأحداث `change` ومصدرها والقص و`destroy` واستعادة الـ DOM وغير `nav` وتسمية الكاتب والوضع المضغوط عند 400 و800 وRTL وتبديل اللغة).
- Playground: 60 حالة عشوائية لكل صفحة (المعاينة = Code Output وسلوك المكون). التسرب: 60 دورة إنشاء/تدمير بلا مستمعات متبقية، و`destroy` أثناء الحركة، وحاوية مخفية، وإزالة العنصر وهو يتحرك، وتهيئة مكررة.
- التباين (default وocean x Light وDark x LTR وRTL x 400 و1280): نص الأكورديون أدنى 5.90:1 (المعطل) و13.91:1 (المفتوح)، وPagination أدنى 5.51:1 (المعطل) و6.01:1 (الحالية، وهي أيضاً تعبئة غير نصية). حدود روابط Pagination وفواصل Accordion 1.29:1 (زخرفية).
- Overflow: 192 تركيبة (3 صفحات x 8 عروض 320-1920 x اتجاهان x وضعان x ثيمان) بلا Overflow أفقي، و45 صفحة توثيق x 3 عروض x (LTR/Light وRTL/Dark) بلا أخطاء Console ولا 404. `tests/manual/core.html` 43/43 بوضعي autoInit.
- اللمس (محاكاة `has_touch` و`pointer: coarse`): أهداف 44px وTap يعمل. التركيز: حلقة داخلية 2px مرئية، وحلقة بيضاء على الصفحة الحالية. Forced Colors (محاكاة): أيقونات مرئية والصفحة الحالية متميزة.
- **غير مختبر:** قارئ شاشة (NVDA/VoiceOver)، Safari وFirefox، أجهزة لمس فعلية، Forced Colors على Windows الفعلي، اتجاه الكتابة العمودي.

### Changed (Task 18)
- أُصلح أثناء الاختبار: (1) الصيغة الأولى لخوارزمية القطع كانت تُنتج قطعة تخفي صفحة واحدة (مثل `1 ... 3 [4] 5 ... 10`)؛ صارت القطعة تخفي صفحتين فأكثر دائماً. (2) أيقونات الأسهم والمؤشر كانت تختفي في Forced Colors والصفحة الحالية لا تتميز؛ أُضيفت قواعد `forced-colors`. (3) رسالة تحذير `setPage()` كانت تذكر قيمة بديلة مضللة؛ صارت "ignored".
- لا تغيير في API مكونات منفذة سابقاً.

### Added (Task 17: Select)
- `assets/js/baset-ui.js` (225,525 بايت خام و48,844 gzip، كان 160,514 و36,348): مكون **Select** (`BUI.select` والنسخة `BUI.select.remote`، `data-bui-select`): combobox مخصص فوق `<select>` الأصلي (يبقى في الصفحة مخفياً خارج ترتيب Tab، وهو مصدر الحقيقة للنموذج: Submit وReset وrequired وFormData). Single وMultiple (Tags) وSearchable وClearable وPlaceholder (خيار فارغ أو `data-bui-placeholder`) وOption Groups وDisabled (للعنصر وللخيار والمجموعة) وSizes (`sm|md|lg`) وValidation (`is-valid`/`is-invalid`/`aria-invalid` على الأصلي والمكون يتبعها بـ MutationObserver). Remote: `data-bui-select="remote" data-bui-url data-bui-per-page`، `fetch` أصلي، الطلب `GET url?page&perPage&search` (search يُحذف إن كان فارغاً) والاستجابة `{ items: [{ value, label }], total }`، Debounce (300ms) وإلغاء الطلب السابق (`AbortController`) وتجاهل الإجابة المتأخرة، تحميل عند أول فتح، Infinite Scroll أو زر Load more (`loadMore`) مع اكتفاء بالتمرير بالأسهم عند آخر خيار، حالات Loading وEmpty وError مع Retry (Enter من الكيبورد)، والقيمة المختارة تُكتب في الأصلي فتُرسل حتى لو لم تكن في الصفحة المحملة. API: `getValue/setValue/open/close/isOpen/clear/setOptions/refresh/update/destroy`، أحداث `bui:select:change|open|close|search` وأيضاً `beforeopen|beforeclose` القابلان للإلغاء. نمط ARIA Combobox/Listbox مع `aria-activedescendant` (التركيز يبقى على المكون)، Type-ahead، Home/End/PageUp/PageDown، Esc يغلق القائمة فقط (وDialog خلفها يبقى)، Backspace يحذف آخر Tag، RTL.
- `assets/css/baset-ui.css` (286,925 بايت خام و39,924 gzip، كان 269,887 و37,416): قسم **Select** (بين Radio وSwitch) وTokens `--bui-select-*` في الطبقة 3. الأيقونات (السهم والمسح والحذف وعلامة الاختيار) أقنعة CSS فلا يتطلب المكون Extension الأيقونات.
- `assets/i18n/{en,ar,fr}.json`: مجموعة `select` (`clear` و`remove` و`selected` و`removed` و`results` (جمع) و`loadError` و`retry` و`loadMore`)، ويعيد المكون استعمال `common.loading` و`common.noResults`.
- `documentation/components/select.html` (Forms، مفعلة في `nav.js`) بالأقسام الثمانية وPlayground حقيقي (Schema `select`، 10 خيارات تقابل خيارات موثقة). `documentation/assets/data/select-countries.json`: **Fixture معلن** (250 دولة، رمز ISO واسم إنجليزي، مولد من `Intl.DisplayNames`) لمثال Remote؛ لأن الموقع ساكن بلا خادم يجيب سكربت في الصفحة عن `api/countries` بتقطيع الملف حسب `page` و`perPage` و`search` بعد تأخير (مفاتيح التأخير والفشل والفراغ لأدوات الصفحة لا خيارات للمكون). `tests/manual/select.html`: صفحة اختبار يدوي بنفس الأسلوب.
- **قرار (Core لا Extension):** الإضافة 65,011 بايت JS (12,496 gzip) و17,038 CSS (2,508 gzip)، أي تتجاوز حد 15KB (الشرط 1) لكن الشرط 2 غير متحقق (القوائم المنسدلة في معظم النماذج)، والمكون يعتمد على الطبقة العائمة الداخلية `floatingController` التي لا تُصدَّر، فلا يمكن أن يكون Extension دون تصديرها. انظر [CORE_ASSETS.md](instructions/CORE_ASSETS.md).
- **قرار (الرسم التدريجي):** القائمة تُرسم 100 خيار في الدفعة (الدفعة التالية عند التمرير قرب النهاية أو حين يصل الكيبورد إليها) مع `aria-setsize`/`aria-posinset`. القياس في Chromium قبل ذلك: فتح 10,000 خيار 252ms ومسح الفلتر 288ms؛ بعده 23ms و18ms. ليست Virtual List (نوافذ التمرير مهمة لاحقة: Task 25).
- **قرار:** الأصلي مصدر الحقيقة: الاختيار يُكتب فيه (Static: `option.selected`؛ Remote: `<option selected>` للقيم المختارة فقط) ويصدر `input` و`change` الأصليان عند اختيار المستخدم؛ `setValue()` لا يصدر حدثاً أصلياً (قاعدة المنصة) بل `bui:select:change` بـ `source: "api"`.
### Tested (Task 17: Chromium 157 عبر Playwright، خارج المستودع)
- **سلوك:** فتح وإغلاق بالفأرة والكيبورد؛ Type-ahead وHome/End/PageUp/PageDown وEnter وSpace وEsc (Dialog خلفه يبقى مفتوحاً) وTab (يغلق بلا اختيار) والنقر خارجاً وفتح آخر يغلق الأول؛ Searchable وSearchable متعدد (Backspace يحذف آخر Tag، تعديل النص لا يغيّر القيمة قبل الاختيار، استعادة النص عند Esc والنقر خارجاً)؛ Clearable؛ Groups (تخطي خيار مجموعة معطلة، `role=group` و`aria-labelledby`)؛ `beforeopen` القابل للإلغاء؛ `setOptions` (اختيار محفوظ وحدث change واحد) و`update` (يحفظ القيمة ويضيف البحث) و`setValue`/`clear`؛ تغيير الأصلي من الخارج (`disabled` وحدث `change`).
- **النموذج:** required يمنع الإرسال ويحوّل التركيز إلى المكون، Submit يرسل FormData الصحيح (`req=b&fm[]=a&fm[]=c`)، Reset يعيد الـ Placeholder والخيار الافتراضي (وحالة Placeholder بلا خيار فارغ).
- **Remote** (خادم Fixture بتأخير): الطلب `?page=1&perPage=20` عند أول فتح، `page=2` عند التمرير، `search=uni` بعد Debounce، إلغاء الطلب السابق (طلبان فقط من ثلاث ضربات مع تأخير 1200ms وتطبيق الأخير)، Loading ثم الاختيار (الأصلي يحمل الخيار المختار فقط)، خطأ 500 مع Retry (Enter) ثم نجاح، فراغ، وضع الزر (10 ثم 20) واختيار متعدد، وعدم حفظ النتيجة الفاشلة/الفارغة بين الفتحين.
- **الأداء (Chromium، آلة الاختبار):** بعد الرسم التدريجي: فتح 1,000/5,000/10,000 خيار بـ 22/18/23ms، والفلترة بـ 22-32ms، ومسح الفلتر 30/30/18ms (قبله 252ms و288ms لـ 10,000). `setOptions` لـ 10,000 خيار 154ms (إنشاء عناصر `option` الأصلية). End على 10,000 يصل إلى آخر خيار.
- **التموضع:** داخل Dialog (القائمة تُنقل داخله وتبقى قابلة للنقر)، Flip إلى الأعلى قرب أسفل الصفحة، RTL مع Dark وocean (لقطة مراجعة).
- **التباين** (default وocean x Light وDark، مقاس): نص القيمة 15.44:1 (أدنى)، Placeholder وأيقونة السهم وعنوان المجموعة والخيار المعطل 5.90:1 (أدنى)، المعطل 5.51:1، حدود الحقل 3.73:1 (أدنى) والصحيح 5.07:1 والخاطئ 5.62:1، نص الـ Tag 12.28:1. حد اللوحة والـ Tag 1.29:1 (زخرفي؛ المحتوى محدد بالظل والخلفية، مثل Menu).
- **i18n:** `node tests/i18n-keys.js` ناجح (29 مفتاحاً)؛ بالعربية: `aria-label` لزر المسح والـ Tag وإعلان "4 نتائج متاحة" بالجمع.
- **المتصفح الآلي (انحدار):** 43 صفحة توثيق x العروض 320 و768 و1920 x (LTR/Light وRTL/Dark): لا Overflow أفقي ولا أخطاء Console ولا 404؛ صفحة Select x 5 عروض x اتجاهان x ثيمان x وضعان بلا Overflow؛ `tests/manual/core.html` 43/43؛ Popover وMenu (فتح، Esc، إعادة التركيز) بلا تأثر بتعديل `floatingController`.
- **اللمس (محاكاة `has_touch`/`is_mobile`):** ارتفاع الحقل والخيار 44px، النقر يفتح ويختار، بلا Overflow عند 390px.
- **Reduced Motion** (حركة القائمة 0.00001s ودوران السهم 0s) وForced Colors (محاكاة Chromium: الخيار النشط بألوان النظام).
- **التسرب:** عدد مستمعي `document` و`window` ثابت (8) قبل وبعد 40 دورة فتح/إغلاق وبعد `destroy` وإعادة التهيئة؛ لا عناصر (`bui-select` أو لوحات أو معرفات Labels) متبقية بعد `destroy`؛ الأصلي يعود بلا فئة أو `tabindex` أو `aria-hidden` أضافها المكون.
- **XSS:** خيارات بنصوص `<img onerror>` و`<script>` عبر `setOptions` تُعرض نصاً ولا تُنفَّذ. Playground: نص Placeholder يحوي HTML يُهرَّب في Code Output ولا يُنفَّذ في المعاينة؛ 24 تركيبة (اختيار/بحث/مسح/مجموعات/Remote) المعاينة تطابق الكود، وباقي الخيارات (الحجم والحالة والنص وperPage وloadMore) مفحوصة.
- **غير مختبر:** قارئ شاشة (NVDA وJAWS وVoiceOver: إعلان `aria-activedescendant` والـ Live Region)، Safari وFirefox، لمس فعلي، Forced Colors على Windows الفعلي، خادم حقيقي بـ CORS (الاختبار بسكربت Fixture يعترض `fetch` وبخادم ساكن محلي)، حاويات التمرير والمرتكز الثابت (تغطيها اختبارات Positioning Engine في Task 16، ولم تُعد لـ Select تحديداً)، IME (كتابة بأحرف مركبة).
### Changed (Task 17)
- `floatingController` (داخلي): خيار اختياري جديد `control` لعنصر يحمل `aria-expanded` وإعادة التركيز (الافتراضي `trigger` فلا يتغير سلوك Popover وMenu). السبب: عنصر الـ combobox داخل منطقة المرتكز لا هو المرتكز نفسه. اختُبر أن Popover وMenu لم يتأثرا (فتح وإغلاق وإعادة التركيز).
- `documentation/assets/js/nav.js`: Select مفعل (يغير Next/Previous في Input وCheckbox).

### Added (Task 16: Positioning Engine + Popover + Menu)
- `assets/js/baset-ui.js` (160,514 بايت خام و36,332 gzip، كان 114,415 و26,330): **Positioning Engine** `BUI.position(anchor, floating, opts)` (واجهة داخلية موثقة: Placements `top|bottom|start|end` مع `-start|-end`، Flip، Shift، Offset، Arrow، `start/end` منطقيان ينعكسان في RTL، تحديث تلقائي عند Scroll لكل أب قابل للتمرير وللنافذة وعند Resize وتغير حجم العنصرين مع تنظيف كامل، `data-bui-detached` حين يخرج المرتكز من مجال الرؤية، والخصائص `--bui-position-available-width|height`)، ومكوّنان: **Popover** (`BUI.popover`، Triggers: click وhover وfocus وmanual) و**Menu** (`BUI.menu`، نمط ARIA Menu Button).
- `assets/css/baset-ui.css` (269,887 بايت خام و37,932 gzip، كان 257,517 و35,102): قسما **Menu** و**Popover** في قسم 6 (بين List Group وProgress) وTokens `--bui-popover-*` و`--bui-menu-*` في الطبقة 3.
- **قرار (Top Layer وDialog، يحل الخطر الذي سُجل في Task 13/15):** اللوحة العائمة تُنقل عند الفتح إلى `body` أو إلى الـ Dialog/Drawer المفتوح الذي يحوي المرتكز، وتُعاد إلى مكانها عند الإغلاق، وتُعرض بـ Popover API (`popover="manual"`) حين يتوفر وإلا `position: fixed` بـ `z-index` من Token. السبب: `showModal()` يجعل كل ما خارج الـ Dialog inert (مقاس في Task 15). الخطاف الداخلي `overlayChanged` (كان مرجعاً واحداً لـ Toast) صار قائمة `overlayHooks` ليخدم Toast وPopover/Menu، وأي طبقة عائمة لم يعد مضيفها أعلى Overlay تُغلق (`detail.source: "overlay"`).
- **قرار:** Popover وMenu ينقلان `data-bui-mode` و`data-bui-theme` و`dir` و`lang` من أقرب نطاق للمرتكز إلى اللوحة المنقولة حين تخرج منه (وإلا فقدت Playground وأي حاوية داخلية الوضع الداكن واتجاهها)، وتُزال عند الإغلاق.
- **قرار:** Trigger `manual` لا يُغلق بالنقر الخارجي ولا بفقدان التركيز (فقط `hide()` وEsc)، وإلا أغلق زر خارجي يبدّله اللوحة قبل نقرته ثم أعاد فتحها. Esc يغلق أعلى طبقة فقط (ويمنع إغلاق Dialog خلفها). الطبقات المتداخلة (Menu داخل Popover) لا تُغلق الأب عند النقر داخل الابن.
- **قرار:** أحداث Popover `beforeshow|show|beforehide|hide` (طرق `show/hide/toggle`) وأحداث Menu `beforeopen|open|beforeclose|close|select` (طرق `open/close/toggle`)، بلا شرطة بين الكلمات كما في Dialog. الأحداث تُطلق على المرتكز.
- **قرار (Menu):** عناصر `aria-disabled="true"` قابلة للوصول بالأسهم (كما يطلب نمط ARIA) ولا تفعل شيئاً، والزر `disabled` الأصلي يُتخطى. `orientation: horizontal` يجعل الأسهم الأفقية هي التنقل وتنعكس في RTL (في القائمة العمودية لا تفعل الأسهم الأفقية شيئاً). `closeOnSelect` مع استثناء لكل عنصر `data-bui-keep-open`. Submenus خارج النطاق.
- **قرار الحجم:** Core لا Extension. الإضافة نحو 46KB خام JS و12KB خام CSS تتجاوز 15KB (الشرط 1)، لكن المحرك بنية تحتية ستعتمد عليها Select وDate Picker وTooltip، والقوائم المنسدلة مما تحتاجه معظم المواقع (الشرط 2 غير متحقق)، فيبقيان في الـ Core.
- لا مفاتيح i18n جديدة: لا نص داخلي في المكونين (العنوان والمحتوى والعناصر من كاتب الصفحة). `node tests/i18n-keys.js` ناجح (21 مفتاحاً).
- `documentation/components/popover.html` و`menu.html` بالأقسام الثمانية وPlayground حقيقي لكل منهما، ومفعلتان في `nav.js`. المحرك موثق في قسم JavaScript API من صفحة Popover وفي [JAVASCRIPT_API.md](instructions/JAVASCRIPT_API.md).
- **ملف جديد (خارج قائمة ملفات المهمة):** `tests/manual/popover-menu.html` (السبب في [ARCHITECTURE.md](instructions/ARCHITECTURE.md): Checklist يدوي لكل مكون في [TESTING.md](instructions/TESTING.md)، والمصفوفة لا تتسع في صفحات التوثيق). Fixtures معلنة في رأسه.
- **الاختبار (Chromium فقط، Playwright خارج المستودع ولم يُشحن):** 12 Placement x LTR وRTL بالقياس الهندسي (الجانب والمحاذاة والإزاحة والاسم المنطقي)؛ Flip وShift وعنصر أعرض/أطول من الشاشة ومرتكزات ثابتة في الزوايا الأربع؛ متابعة التمرير داخل حاوية قابلة للتمرير وفي الصفحة، والإخفاء عند خروج المرتكز؛ قائمة من 40 عنصراً تتمرر داخلياً وتبقى داخل الشاشة؛ كيبورد Menu كاملاً (الأسهم والالتفاف وHome/End وType-ahead وEnter وSpace وEsc وTab وShift+Tab، RTL والعمودي والأفقي، Checkbox وRadio، العنصر المعطل، `keep-open`)؛ Popover (click/hover/focus/manual، إدارة التركيز وإرجاعه، Tab من آخر عنصر)؛ Popover وMenu داخل Dialog وDrawer (التركيز والنقر يعملان، Esc يغلق الطبقة وحدها، إغلاق الـ Dialog يغلق اللوحة)؛ Menu داخل Popover؛ نسخ النطاق (داكن وRTL)؛ 200 دورة create/open/destroy بلا نمو في العقد (3141 عقدة ثابتة بعد 405 دورات) ولا في المستمعات، ومستمعات `document` و`window` تزول عند الإغلاق؛ خصائص ومرتكز `destroy` تعود كما كانت؛ التباين (أدنى نص 5.90:1 لعنوان Menu، وحلقة التركيز 13.91:1، 8 تركيبات ثيم/وضع/اتجاه)؛ 192 تركيبة Overflow (3 صفحات x 8 عروض x ثيمان x وضعان x اتجاهان)؛ 12 لوحة/قائمة داخل Viewport بعرض 320 في LTR وRTL؛ Reduced Motion وForced Colors (محاكاة)؛ محاكاة لمس (`pointer: coarse`: 44px، والنقر والنقر خارج اللوحة)؛ كل خيارات Playground لصفحتي المكونين (245 فحصاً: Code Output يطابق المعاينة، النص لا يُفسَّر HTML)؛ ومراجعة التراجع: `tests/manual/core.html` 43/43، و42 صفحة توثيق x 3 عروض بلا Overflow ولا أخطاء Console ولا 404، وToast فوق Dialog بعد إعادة بناء الخطاف.
- **غير مختبر:** قارئ شاشة (NVDA/VoiceOver، كيف يُعلن Menu وPopover وهل يقرأ حالة `aria-expanded`)، Safari/Firefox، لمس فعلي (اللمس محاكى فقط)، Forced Colors على Windows الفعلي، متصفحات بلا Popover API (المسار البديل `position: fixed` مكتوب وغير مختبر)، وأداة فحص آلي للإتاحة (لا Dependency).
- **حدود معروفة:** (1) لوحة داخل سلف له `transform` لا تُموضع صحيحاً (موثق، اللوحة تُنقل إلى `body` أو الـ Dialog فلا يحدث مع المكونات). (2) `hover` على أجهزة اللمس يعتمد على أحداث الفأرة المحاكاة ولم يُختبر على جهاز حقيقي. (3) حدود Border للوحة مقابل الصفحة 1.29:1 (نفس `--bui-color-border` المستعمل في Card؛ عنصر زخرفي لا يحمل معلومة، والظل يفصلها). (4) الاسم الوصولي لـ Header في Menu يعتمد على `role="group"` + `aria-labelledby` من كاتب الصفحة. (5) المحرك يملك `position/margin/right/bottom/left/top` المضمنة للعنصر العائم.
- **ما تُرك عمداً خارج النطاق:** Tooltip وSelect وSubmenus وسحب الإغلاق باللمس وإغلاق Popover بحركة خروج (يُغلق فوراً؛ حركة الدخول فقط).

### Added (Task 15: Alert + Toast Manager)
- `assets/css/baset-ui.css` (257,517 بايت خام و35,102 gzip، كان 246,749 و33,427): **Alert** في قسم 6 (قبل Avatar) و**Toast** (بعد Switch)، وTokens `--bui-alert-*` و`--bui-toast-*` في الطبقة 3. Alert: `bui-alert` بستة ألوان (`--primary` الافتراضي و`--secondary` و`--success` و`--warning` و`--danger` و`--info`) وأجزاء `__icon/__content/__title/__description/__actions/__close`، وحافة بداية سميكة تنتقل في RTL. Toast يعيد استخدام شكل Alert (`bui-toast bui-alert bui-alert--{type}`) ويضيف الحاوية `bui-toast-region` والأكوام `bui-toast-stack--{top|bottom}-{start|center|end}`.
- `assets/js/baset-ui.js` (114,415 بايت خام و26,330 gzip، كان 85,789 و20,047): مكون `alert` (`BUI.alert`: `close/isClosed/destroy`، الحدثان `bui:alert:beforeclose` القابل للإلغاء و`bui:alert:close`) ومعالج مفوض لـ `data-bui-dismiss="alert"`، و**Toast Manager** `BUI.toast.{show,success,error,warning,info,clear}` مع Handle `{id,element,close,update,isOpen}` والحدثين `bui:toast:show|hide`، وخيار `toast` في `BUI.config` (`position` و`duration` و`max` و`closable`).
- **قرار (Top Layer):** حاوية Toast `popover="manual"`. قيس في Chromium: `showModal()` يجعل Popover خارج الـ Dialog inert (لا تركيز ولا نقر)، وإعادة توليده داخل الـ Dialog تعمل. لذلك أُضيف خطاف داخلي `overlayChanged` في Overlay Manager ينقل الحاوية إلى أعلى Dialog/Drawer مفتوح (وإلى `body` حين لا يوجد)، بلا إعادة تشغيل حركة الدخول. بلا Popover API تعمل كعنصر ثابت بـ `--bui-toast-z` (مختبر بحذف الواجهة).
- **قرار:** Toast وAlert في الـ Core لا Extension. حجم الإضافة نحو 28.6KB خام JS و10.8KB خام CSS يتجاوز 15KB (الشرط 1) لكن [CORE_ASSETS.md](instructions/CORE_ASSETS.md) يحدد Toast Manager ضمن مسؤوليات `baset-ui.js` صراحة، والخطاف مع Overlay Manager يحتاج أن يكونا معاً. الشرط 2 غير متحقق (الإشعارات مما تحتاجه معظم التطبيقات).
- **قرار:** toast له `actions` بلا `duration` صريح يصير دائماً (`duration: 0`)، وإلا يختفي قبل أن يصل المستخدم للزر (WCAG 2.2.1). حد المكدس **لكل موضع** وليس إجمالياً.
- `assets/i18n/{en,ar,fr}.json`: `alert.typePrimary|typeSecondary|typeSuccess|typeWarning|typeDanger|typeInfo` (كلمة النوع المخفية بصرياً قبل عنوان كل Toast) و`toast.region` (21 مفتاحاً، `node tests/i18n-keys.js` ناجح). نص الإغلاق يعيد استعمال `common.close`.
- `documentation/components/alert.html` و`toast.html` بالأقسام الثمانية وPlayground حقيقي لكل منهما (Toast: زر المعاينة ينفذ `BUI.toast.show` بالخيارات نفسها المعروضة في Code Output). مفعلتان في `nav.js`، وأُضيف **Toast** إلى قسم Components بعد List Group (قرار المهمة).
- `tests/manual/alert-toast.html` (Fixture معلن، انظر ARCHITECTURE.md).

### Changed (Task 15)
- **Dialog وDrawer:** معالج `data-bui-dismiss` صار يغلق الطبقة فقط حين تكون القيمة فارغة أو نوع الطبقة نفسها (`dialog`/`drawer`). السبب: Alert داخل Dialog بزر `data-bui-dismiss="alert"` كان سيغلق الـ Dialog كله. كل الاستخدامات الموجودة (85 موضعاً) بلا قيمة فلا تتأثر. (تعديل سلوك صغير في مكون منفذ، موثق في صفحتي Dialog وDrawer.)
- `documentation/javascript/introduction.html`: جدول `BUI.config` فيه `toast`، وصُححت جملة "Settings other than these three do not exist yet".
- `documentation/assets/css/docs.css`: قاعدة واحدة (`.bui-docs-content .bui-alert__title { margin: 0 }`) لأن قاعدة `p` في التوثيق (هامش 16px) كانت تتغلب على صفر هامش عنوان Alert في المعاينات (docs فقط).
- `instructions/`: `ARCHITECTURE.md` و`COMPONENTS_REGISTRY.md` و`COMPONENT_DEVELOPMENT.md` و`CORE_ASSETS.md` و`INTERNATIONALIZATION.md` و`JAVASCRIPT_API.md` و`NAMING_CONVENTIONS.md` و`PROJECT_OVERVIEW.md` و`TESTING.md` و`ACCESSIBILITY.md`.

### Tests (Task 15، Chromium فقط، Playwright خارج المستودع)
- سلوك Toast: 71 فحصاً (6 مواضع x LTR وRTL بالقياس، الطابور والترتيب، الإيقاف بـ Hover وFocus ودقة الزمن المتبقي، الإجراءات، `update/close/clear`، مدخلات غير صالحة، `BUI.config`، الأحداث، التسرب، i18n، Reduced Motion، فوق Dialog وDialog متداخل وDrawer، حذف Dialog يحمل الحاوية، بلا Popover API). Alert: الأدوار والأحداث وإلغاء `beforeclose` وداخل Dialog.
- Playground: 51 حالة (39 Toast و12 Alert) المعاينة = تنفيذ الكود الظاهر. أمثلة التوثيق وأزرار العرض.
- التباين: 768 عينة (أدنى نص 11.35:1، أيقونة 6.26:1، حافة البداية 4.49:1، زر الإجراء 5.10:1).
- 192 تركيبة Overflow للصفحات الجديدة، و39 صفحة توثيق x 3 عروض (تراجع)، `tests/manual/core.html` 43/43، `node tests/i18n-keys.js` وفحص الأيقونات ناجحان.
- **غير مختبر:** قارئ شاشة (إعلان الحاوية وتوقيت أول toast وإعلان toast الـ danger داخل منطقة polite)، Safari/Firefox، لمس فعلي، Forced Colors الفعلي على Windows.
- **أخطاء وُجدت وصُححت أثناء التنفيذ والاختبار:** (1) Code Output في Playground كان يكسر النصوص التي تحوي apostrophe. (2) كتلة سكربت `alert.html` خرجت من المولّد بسطر جديد داخل نص JS. (3) حدّ المكدس لم يحسب toasts المنتظرة إنشاء الحاوية (كان يسمح بتجاوزه عند استدعاءات متتالية سريعة).

### Changed (Task 14: كتالوج الأيقونات وShell التوثيق على مكونات المكتبة)
- `documentation/advanced/icons.html`: تفاصيل الأيقونة في `BUI.dialog` (كان `<dialog>` أصلياً docs-only) مع تركيز أولي على الوزن المحدد وإعادة التركيز لزر الفتح؛ الأزرار وحقل البحث وCheckbox وRadio من المكتبة (`bui-btn` و`bui-input` و`bui-checkbox` و`bui-radio`)؛ بقيت القائمتان `<select>` بـ `bui-docs-select` (لا Select بعد).
- `docs.js` و`docs.css` و`index.html`: زر القائمة بأيقونتي `list`/`x` تتبدلان بـ `aria-expanded`، وسهم طي الأقسام أيقونة `caret-down` تدور عند الفتح، بدل الرموز المرسومة بـ CSS (`bui-docs-burger` و`::after`)؛ أزرار Navbar (RTL وDark mode وGitHub) صارت `bui-btn` (الضغط يبدّل Variant من outline إلى solid).
- إضافة `<link>` لـ `baset-ui-icons.css` إلى `<head>` 21 صفحة توثيق وقالب الصفحة و`index.html` (السبب: الـ Shell يحتاجه في كل صفحة).
- `instructions/`: `ARCHITECTURE.md` (قسم Task 14) و`COMPONENTS_REGISTRY.md` و`ICONS_SYSTEM.md`.
- لا تغيير في API المكتبة (`baset-ui.css`/`baset-ui.js`/i18n لم تُعدَّل). اختُبر في Chromium فقط: 2,432 تركيبة بلا Overflow أو أخطاء، وكيبورد الحوار، وتباين نص الحوار، و`tests/manual/core.html` 43/43. غير مختبر: قارئ شاشة، Safari/Firefox، لمس فعلي.

### Added (Task 13: Overlay Manager + Dialog + Drawer)
- `assets/js/baset-ui.js` (85,789 بايت خام و20,244 gzip، كان 64,750 و15,029): **Overlay Manager** (`BUI.overlay.{getStack,getTop,closeAll}`) قبل `window.BUI = BUI`، والمكونان `dialog` و`drawer` مسجلان بعد `password-toggle`، والاسم المستعار `BUI.modal === BUI.dialog`، ومستمع نقر مفوّض واحد لـ `data-bui-dialog-open` و`data-bui-drawer-open`. قفل تمرير واحد مشترك بلا إزاحة، وتنظيف تلقائي إن أُزيلت طبقة مفتوحة من DOM.
- `assets/css/baset-ui.css` (246,749 بايت خام و34,507 gzip، كان 235,063 و31,553): Dialog وDrawer في قسم 6 (بين Close Button وForm Controls)، وTokens `--bui-overlay-*` (مشتركة) و`--bui-dialog-*` و`--bui-drawer-size-*` في الطبقة 3.
- **Dialog:** `bui-dialog` على `<dialog>` الأصلي، `__panel/__header/__title/__body/__footer`، `--sm|md|lg|xl` و`--centered` و`--scrollable` (Body) والافتراضي Page و`--fullscreen` و`--fullscreen-until-{sm|md|lg|xl}`، Static (`data-bui-static`) وخيار `keyboard`، تداخل، `<form method="dialog">`، محتوى ديناميكي (`load` أو `url`).
- **Drawer:** `bui-drawer` بنفس الأساس، `--start|end|top|bottom` (start/end تنعكس في RTL مع اتجاه الانزلاق) و`--sm|md|lg|xl` و`--no-backdrop`.
- **JS:** الخيارات `static` و`keyboard` و`focus` و`restoreFocus` و`url` و`load` و`loadOnce`؛ الطرق `open/close/toggle/isOpen/destroy`؛ الأحداث القابلة للإلغاء `bui:dialog|drawer:beforeopen` و`beforeclose` ثم `open` و`close` و`load` و`loaderror`.
- `assets/i18n/{en,ar,fr}.json`: `overlay.loadError` (14 مفتاحاً، `node tests/i18n-keys.js` ناجح).
- `documentation/components/dialog.html` و`drawer.html` بالأقسام الثمانية وPlayground حقيقي لكل منهما، ومفعلتان في `nav.js`.
- `tests/manual/overlays.html` و`tests/manual/fixtures/overlay-content.html` (Fixtures معلنة، انظر ARCHITECTURE.md).
- **قرارات (انظر COMPONENT_DEVELOPMENT.md):** (1) `<dialog>` الأصلي بدل المخصص مع أدلة وأثر على Toast/Popover (يجب أن يعملا في الـ Top Layer). (2) Dialog وDrawer في الـ Core لا Extension (CORE_ASSETS.md). (3) الاسم الرسمي `BUI.dialog` و`BUI.modal` اسم مستعار. (4) **الأحداث `beforeopen`/`beforeclose` بلا شرطة** بدل `before-open` الوارد في JAVASCRIPT_API.md (تعارض حُسم بأولوية المهمة الصريحة، ويحتاج تأكيدك). (5) لاحقة `--fullscreen-until-{bp}`.
- **ثمن معروف:** مع `scrollbar-gutter` (لعدم الإزاحة) لا يغطي الـ Scrim مساحة شريط التمرير المحجوزة على المنصات ذات الأشرطة الكلاسيكية، فتظهر بعرض الشريط بلا تعتيم.

### Changed (Task 13)
- ملفات `instructions/` المعدلة: `COMPONENTS_REGISTRY.md` و`PROJECT_OVERVIEW.md` و`ARCHITECTURE.md` و`COMPONENT_DEVELOPMENT.md` و`CORE_ASSETS.md` و`NAMING_CONVENTIONS.md` و`JAVASCRIPT_API.md` و`INTERNATIONALIZATION.md` و`TESTING.md`. تغيير قاعدة موجودة: اسما الحدثين `before-open`/`before-close` صارا `beforeopen`/`beforeclose` (JAVASCRIPT_API.md وNAMING_CONVENTIONS.md). بند Modal Manager المستقبلي حلّ محله Overlay Manager. `AI_RULES.md` لم يتغير.

### Tested (Task 13، Chromium 157 فقط عبر Playwright خارج المستودع)
- فتح/إغلاق بالزر وAPI وDismiss وEsc والنقر خارجاً (وسحب من الصندوق إلى الخارج لا يغلق)؛ عزل الصفحة؛ Tab وShift+Tab 12 مرة لا تخرج؛ إعادة التركيز لزر الفتح؛ Nested (Esc يغلق B ثم A، والقفل يبقى حتى آخر طبقة)؛ ترتيب الأحداث ومصادر الإغلاق؛ إلغاء `beforeopen` و`beforeclose` (Esc وDismiss)؛ Static وkeyboard=false (4 ضغطات Esc)؛ `<form method="dialog">` مع `returnValue`؛ `focus` وحالة بلا عنصر قابل للتركيز؛ 29/29.
- قفل التمرير: لا إزاحة (عرض body وعنصر ثابت وscrollY) في صفحة طويلة LTR وRTL وصفحة قصيرة بلا شريط، واستعادة `style` كاملاً؛ Drawer: الجوانب الأربعة بالقياس في LTR وRTL وعرض 24rem واتجاه الانزلاق وNo-backdrop وDrawer+Dialog و`closeAll`؛ المحتوى الديناميكي (دالة، فشل، `url` من نفس الأصل، رفض عبر الأصول، ترجمة الخطأ ar)؛ destroy أثناء الفتح ومستمعات 0 بعد destroy و60 دورة create/destroy؛ إزالة الحوار من DOM وهو مفتوح؛ عنصر غير `<dialog>` يرجع `null`؛ `fullscreen-until-md` عند 500 و900؛ لا Overflow أفقي لـ xl عند 320 و480 و768 و1920؛ 33/33.
- التوثيق: صفحتان بلا أخطاء Console ولا 404 وأقسام ثمانية بالترتيب ولا معرفات مكررة؛ Playground: 25 حالة لـ Dialog و21 لـ Drawer (المعاينة تطابق Code Output، وتهريب نص العنوان) وفتح المعاينة فعلياً (الحجم وملء الشاشة والتوسط وStart/End مع RTL المعاينة)؛ 12/12؛ لا Overflow أفقي في 128 تركيبة؛ التباين 432 عينة (أدنى 5.90:1)؛ Reduced Motion (إغلاق فوري) وحركة عادية (ينتظر الخروج)؛ Forced Colors بمحاكاة (Scrim شفاف وحدّ للصندوق).
- التراجع: `tests/manual/core.html` 43/43، و43 صفحة (توثيق وindex واختبارات يدوية) بلا أخطاء Console ولا 404، و`node tests/i18n-keys.js` ناجح.
- **غير مختبر:** قارئ شاشة (NVDA/VoiceOver/JAWS)، Firefox وSafari (الدعم من المنصة لا من اختبار)، لمس فعلي وقفل التمرير على iOS/Android، Forced Colors على Windows الفعلي، مسار Padding البديل حيث لا يوجد `scrollbar-gutter`، `:dir(rtl)` في متصفحات أقدم، السحب للإغلاق (غير منفذ).

### Added (Task 12: Form Controls + Input + Checkbox + Radio + Switch)
- `assets/css/baset-ui.css` (235,063 بايت خام و31,553 gzip، كان 207,037 و26,437): Form Controls وCheckbox وInput وRadio وSwitch في قسم 6 بالترتيب الأبجدي (Checkbox بعد Card، Form Controls وInput قبل List Group، Radio وSwitch بعد Progress)، وTokens في الطبقة 3 (`--bui-form-*` و`--bui-input-*` و`--bui-check-*` و`--bui-switch-*`). لا ملف CSS جديد.
- **Form Controls:** `bui-form-group` (Grid، عمودي، و`--horizontal` و`--horizontal-sm|md|lg`) و`bui-form-label` (`--required`) و`bui-form-text` (`--error` و`--success`) و`bui-form-fieldset` و`bui-form-legend`.
- **Input:** `bui-input` على `input` (text وemail وpassword وnumber وsearch وurl وtel وdate) و`textarea`، أحجام `--sm|--md|--lg`، حالات readonly وdisabled وvalid وinvalid (حلقة داخلية فتختلف الحافة بغير اللون)، Input Group (`bui-input-group` و`bui-input-group__text` و`--sm|--lg`)، قاعدة Autofill (`:-webkit-autofill`)، وارتفاع أكبر على المؤشر الخشن.
- **Checkbox وRadio وSwitch:** على `<input>` الأصلي بـ `appearance: none`، داخل `bui-checkbox` و`bui-radio` و`bui-switch` (`__input` ثم `__label`)، أحجام `--sm|--md|--lg`، `--inline`، Indeterminate لـ Checkbox، `role="switch"` لـ Switch، وقواعد مشتركة بين الثلاثة (الـ Label وhover وdisabled والتحقق وFocus وForced Colors).
- `assets/js/baset-ui.js` (64,750 بايت خام و15,029 gzip، كان 61,801 و14,476): مكون اختياري `password-toggle` (`data-bui-password-toggle`، `BUI.passwordToggle`، `show/hide/toggle/isVisible/destroy`، الحدث `bui:password-toggle:toggle`). الاسم الوصولي ثابت والحالة بـ `aria-pressed`.
- i18n: مفتاح `form.showPassword` في `en.json` وar وfr معاً (`node tests/i18n-keys.js` ناجح: 13 مفتاحاً).
- `documentation/components/form-controls.html` و`input.html` و`checkbox.html` و`radio.html` و`switch.html`، بالأقسام الثمانية بالترتيب وPlayground حقيقي لكل صفحة، ومفعلة في `nav.js`.
- `tests/manual/forms.html`: Fixture معلن (انظر ARCHITECTURE.md).

### Changed (Task 12)
- `COMPONENTS_REGISTRY.md` وARCHITECTURE.md وCOMPONENT_DEVELOPMENT.md وNAMING_CONVENTIONS.md وINTERNATIONALIZATION.md وJAVASCRIPT_API.md وCORE_ASSETS.md وPROJECT_OVERVIEW.md وCUSTOMIZATION_AND_PLAYGROUND.md (ملفات `instructions/`).
- تفعيل صفحات Forms الخمس غيّر رابط Next/Previous في أسفل بعض صفحات التوثيق الموجودة (لا تغيير في أي مكون سابق: قورنت 35 صفحة قبل التعديل وبعده في Chromium، والفروق الوحيدة روابط Next/Previous).

### Decisions (Task 12)
- **لا Floating Label:** يعتمد على Placeholder مخفي وانكماش الـ Label عند التركيز ويتأثر بتبديل الاتجاه؛ الـ Label الظاهر فوق الحقل أأمن. موثق في صفحة Form Controls.
- **حالة invalid:** تُقبل `is-invalid` و`aria-invalid="true"` بالمظهر نفسه (طلب المهمة صراحة `is-valid`/`is-invalid` مع `aria-invalid`، وقاعدة الحالة بالسمة تفضّل السمة القياسية)؛ `is-valid` فئة لأنه لا سمة قياسية للصحة.
- **مساعد كلمة المرور داخل الـ Core:** يتبع قرار Task 10 (JS صغير اختياري مسجل في `baset-ui.js` لما لا يستقيم بـ CSS). الاسم ثابت و`aria-pressed` بدل تبديل الاسم، فلا مفتاح i18n إلا `form.showPassword`.
- **`fieldset` لا يصلح Grid أفقياً** (المتصفح لا يضع `legend` كعنصر شبكة)، فالأفقي لمجموعات الراديو بـ `role="radiogroup"` و`aria-labelledby`.
- **`<select>` الأصلي لم يُنسَّق** (Select مهمة لاحقة)، وChrome الأصلي لحقول file/color/range لم يُلمس.
- **اتجاه النص:** `dir="ltr"` لحقول البريد والرابط والهاتف والرقم، و`dir="auto"` للنص الحر. قيس أن الحقل الفارغ بـ `dir="auto"` يصبح LTR في صفحة RTL (وفق المتصفح) وهو موثق.
- **علامة Checkbox بحدود فيزيائية** عمداً (رسم لا يُعكس في RTL)، وبقية المكان Logical Properties (المؤشر `inset-inline-start`).

### Tested (Task 12) - Chromium (Playwright)، بلا متصفحات أخرى
- تشغيل: 5 صفحات توثيق وFixture بلا أخطاء Console ولا 404. صياغة: `node --check` لـ `baset-ui.js` ولسكربتات الصفحات. `node tests/i18n-keys.js` وفحص الأيقونات ناجحان.
- التباين: 1,024 عينة، صفر فشل (أدنى نص 5.07:1، أدنى غير نصي 3.73:1).
- Overflow: 320 تركيبة للصفحات الخمس و64 للـ Fixture، صفر Overflow أفقي.
- Playground: 97 حالة (كل الخيارات في الصفحات الخمس)، المعاينة تطابق Code Output. تهيئة `password-toggle` داخل المعاينة بـ Hooks، وIndeterminate.
- كيبورد: ترتيب Tab، Space على Checkbox وSwitch، أسهم Radio في LTR وRTL، نقر الـ Label بالنمطين. Switch: موضع المؤشر في LTR وRTL. المؤشر الخشن: ارتفاعات 40/44/48 وصفوف 44. Forced Colors (محاكاة).
- **غير مختبر:** قارئ شاشة، Safari/Firefox، لمس فعلي، Autofill حقيقي، Forced Colors على Windows، `content: "*" / ""` في متصفحات لا تدعم النص البديل، `dir="auto"` على أجهزة فعلية.

### Added (Task 11: Card + List Group)
- `assets/css/baset-ui.css` (207,037 بايت خام و26,437 gzip، كان 185,831 و23,505): Card بين Button Group وClose Button، وList Group بين Close Button وProgress في قسم 6، وTokens في الطبقة 3 (`--bui-card-*` و`--bui-list-group-*`). بلا JS وبلا مفاتيح i18n (لا نص داخلي).
- **Card:** `bui-card` مع `__header/__body/__footer/__title/__subtitle/__text/__media`، وVariants (افتراضي محايد، `--solid` و`--subtle` و`--outline`) x ستة ألوان، وأفقي `--horizontal` و`--horizontal-sm|md|lg`، وStretched Link (`__stretched-link`) بحلقة تركيز حول البطاقة كلها، وبطاقة بارتفاع 100% لتتساوى في الـ Grid. قائمة List Group داخل Card تتبع ألوان البطاقة.
- **List Group:** `bui-list-group` و`__item` على `li` أو `a[href]` أو `button`، و`--flush` و`--numbered` (عداد CSS) و`--horizontal` و`--horizontal-sm|md|lg`، والحالات بالسمات (`aria-current` و`aria-disabled` و`disabled`)، وHover وPressed للروابط والأزرار فقط، وارتفاع 44 بكسل للمؤشر اللمسي.
- `documentation/components/card.html` و`list-group.html` بالأقسام الثمانية بالترتيب وPlayground حقيقي لكل منهما (Schema خاص: 11 و10 عناصر تحكم)، ومفعلتان في `nav.js`. قسم JavaScript API يذكر أنهما CSS فقط.
- `tests/manual/card-list-group.html`: Fixture للمصفوفات الكاملة والأفقي والـ Stretched Link والـ Grid والقوائم داخل Cards (انظر ARCHITECTURE.md). Fixtures معلنة: نصوص عينة وSVG مضمن مولد.

### Changed (Task 11)
- `documentation/assets/js/nav.js`: Card وList Group تحولا من نصين إلى `{ title, href }` (الترتيب لم يتغير: List Group ما زال بعد Progress كما كان).
- `instructions/` المعدلة: `COMPONENTS_REGISTRY.md` وARCHITECTURE.md وCOMPONENT_DEVELOPMENT.md (قسم إضافات Task 11) وNAMING_CONVENTIONS.md وCORE_ASSETS.md وPROJECT_OVERVIEW.md.

### Decisions (Task 11)
- **Stretched Link بعنصر `bui-card__stretched-link` لا Utility عامة:** المطلوب ضمن Card، وUtility عامة تحتاج مهمة Utilities. يُرفع ما حوله من عناصر تفاعلية بـ `:where()` (تخصيص صفري) و`:has()`، مع `@supports not selector(:has(*))` للرفع الشامل.
- **الحالة بالسمة (`aria-current`/`aria-disabled`/`disabled`) بلا فئة `active`/`disabled`**، حسب NAMING_CONVENTIONS.
- **Header/Footer غير مدعومين كأبناء مباشرين في Card الأفقي، و`--flush` لا يجتمع مع الأفقي في List Group.** بديل Grid لأجل الـ Header/Footer رُفض لأنه يعتمد على عدد الصفوف الضمنية؛ القيدان موثقان.
- **اللون في Card يعمل مع Variant فقط** (البطاقة الافتراضية محايدة)، كما في Badge.

### Tested (Task 11) - Chromium 157 (Playwright)، بلا متصفحات أخرى
- تباين النص: 524 عينة (Card: العنوان والعنوان الفرعي والنص والـ Header والـ Footer لكل Variant x لون، وعناصر List Group وقوائم داخل Cards) x ثيمان (default وocean) x وضعان: لا إخفاق، الأدنى 5.02. Hover/Pressed داخل Cards: 64 عينة >= 4.5. حلقة تركيز Stretched Link >= 3:1.
- لا Horizontal Overflow: 64 تركيبة (ثيمان x وضعان x اتجاهان x 8 عروض من 320 إلى 1920) على الـ Fixture، و20 تركيبة لكل صفحة توثيق.
- Breakpoints الأفقية (576/768/992) صحيحة عند 8 عروض x 8 تركيبات (ثيمان x وضعان x اتجاهان). ارتفاعات متساوية في الـ Grid وFooter في الأسفل عند 3 عروض.
- Stretched Link: النقر على الزاوية والوسائط، والعناصر الداخلية (زر ورابط) تستجيب دون تفعيل الرابط، Tab وEnter وSpace، في LTR وRTL: 34 فحصاً ناجحاً. List Group: Hover لا يغير النشط ولا المعطل، Tab يتخطى المعطل.
- Playground: كل عنصر تحكم في الصفحتين يغير المخرج كما هو موثق (فحص آلي). لا أخطاء Console ولا 404 في الصفحتين.
- **لم يُختبر:** قارئات الشاشة، الأجهزة اللمسية الحقيقية (محاكاة `pointer: coarse` فقط)، Safari وFirefox (الاعتماد على `:has()` و`:dir` و`outline` المنحني)، وVoiceOver مع `list-style: none`.

### Added (Task 10: Badge + Avatar + Progress)
- `assets/css/baset-ui.css` (185,831 بايت خام و23,505 gzip، كان 161,098 و19,109): ثلاثة مكونات في قسم 6 مرتبة أبجدياً (Avatar قبل Button، وBadge بينهما، وProgress بعد Close Button)، وComponent Tokens في الطبقة 3 (`--bui-avatar-*` و`--bui-badge-*` و`--bui-progress-*`).
- `assets/js/baset-ui.js` (61,801 بايت خام و14,476 gzip، كان 52,004 و12,143): مكونان مسجلان بـ `BUI.register`: `avatar` و`progress` (انظر Decisions).
- **Badge (CSS فقط):** `bui-badge` بثلاثة Variants (solid وsubtle وoutline) x ستة ألوان x ثلاثة أحجام، `--pill` و`--dot` وأيقونة بالـ Extension، وشارة إشعار عائمة: `bui-badge-anchor` على المضيف و`bui-badge--floating` (+ `--bottom` و`--start`) بـ `inset-inline-end` و`inset-block-start`.
- **Avatar:** `bui-avatar` بخمسة أحجام (`xs` إلى `xl`) وثلاثة أشكال (`circle` وهو الافتراضي، `rounded`، `square`)، محتواه أحرف (`__text`) أو أيقونة أو صورة (`__img`) مع Fallback، ومؤشر حالة `__status--{online|away|busy|offline}`، و`bui-avatar-group` (+ `--{xs..xl}`) بتداخل `margin-inline-start` سالب نسبته `--bui-avatar-group-overlap`. `BUI.avatar(el)`: `isFallback` و`refresh` و`destroy`، والحدث `bui:avatar:fallback`.
- **Progress:** `bui-progress` محدد وغير محدد، ستة ألوان x ثلاثة أحجام، تسمية داخل الشريط (`__label`) أو خارجه (`bui-progress-label`)، وSegments عبر `bui-progress-stack`. `BUI.progress(el)`: `set(value|null)` و`get` و`getPercent` و`refresh` و`destroy`، والحدثان `bui:progress:change` و`bui:progress:complete`، ومزامنة `[data-bui-progress-text]`.
- `assets/i18n/en.json` و`ar.json` و`fr.json`: مجموعة `avatar` (`statusOnline` و`statusOffline` و`statusBusy` و`statusAway`) في الملفات الثلاثة معاً. `node tests/i18n-keys.js` ينجح (12 مفتاحاً).
- ثلاث صفحات توثيق في `documentation/components/` (`badge.html` و`avatar.html` و`progress.html`) بالأقسام الثمانية بالترتيب وPlayground حقيقي لكل منها (Schema خاص: 9 و6 و6 عناصر تحكم)، مفعلة في `nav.js` (Active State مختبر). قسم JavaScript API في Badge يقول صراحة إنه CSS فقط.
- `tests/manual/badge-avatar-progress.html`: Fixture للمصفوفات الكاملة والـ Fallback والمجموعات وحالات Progress، مع مبدلات الثيم والوضع والاتجاه (انظر ARCHITECTURE.md). Fixtures معلنة: صورة SVG مولدة وصورة معطوبة عمداً بـ data URI.

### Changed (Task 10)
- `documentation/assets/js/nav.js`: Avatar وBadge وProgress تحولت من نصوص إلى `{ title, href }` (الترتيب لم يتغير).
- `instructions/` المعدلة: `COMPONENTS_REGISTRY.md` وARCHITECTURE.md وCOMPONENT_DEVELOPMENT.md (قسم إضافات Task 10) وNAMING_CONVENTIONS.md وCORE_ASSETS.md وJAVASCRIPT_API.md وINTERNATIONALIZATION.md وPROJECT_OVERVIEW.md.

### Decisions (Task 10)
- **JS اختياري ضمن الـ Core:** `avatar` لأن CSS لا يكشف فشل تحميل الصورة، و`progress` لأن إبقاء `aria-valuenow` و`--bui-progress-value` متطابقين يدوياً هو الخطأ الأشيع. كلاهما بلا Options. Badge بلا JS. بدون JS يعمل كل شيء من الـ Markup عدا الـ Fallback ومزامنة القيمة.
- **الحالة:** Progress غير المحدد = غياب `aria-valuenow` (السمة القياسية هي الحالة)؛ Avatar الاحتياطي فئة `is-fallback` لأن لا سمة قياسية لفشل الصورة (الاستثناء الذي تسمح به NAMING_CONVENTIONS.md). عند الـ Fallback ينقل الـ JS اسم `alt` إلى عنصر الأحرف (`role="img"` + `aria-label`) ويعيد الأصل عند عودة الصورة.
- **أسماء كاملة** `bui-badge` و`bui-avatar` و`bui-progress` لأن لا اختصار معتمداً لها في جدول NAMING_CONVENTIONS.md.
- **نقطة Badge من نوع subtle** تُملأ بلون solid، لأن خلفيتها الفاتحة بلا نص تقاس 1.10:1 (Light) و1.37:1 (Dark) وتكاد تختفي؛ نقطة outline حلقة مجوفة.
- **نص Badge subtle** بلون `-hover` لا اللون العادي، لأن اللون العادي على الخلفية الفاتحة أقل من 4.5:1 (success في Light).
- **مؤشرات حالة Avatar بأشكال مختلفة** (نقطة، ونقطة ينقصها ربع، ونقطة بشريط، وحلقة مجوفة) فلا يكون اللون الإشارة الوحيدة.
- **Avatar Group** تداخله نسبة من حجم كل صورة (`--bui-avatar-group-overlap: 0.25`) بـ `margin-inline-start`، فيعمل في RTL بلا قاعدة خاصة، والأحدث ترسم فوق الأقدم.
- **تسمية Progress الداخلية** مركزة على المسار كله ويتبدل لون النص عند حافة التعبئة (تدرج مقصوص بالنص، `to right` وفي RTL `to left`) فتبقى مقروءة عند أي قيمة. الاحتياط: لون النص العادي حيث لا يدعم المتصفح `background-clip: text`، وقرص Canvas في Forced Colors. عند 50% يظهر نصف النص بكل لون، وهذا مقصود وموثق.
- **Reduced Motion:** حركة Progress غير المحدد تُبطأ إلى 3s ولا تتوقف (مؤشر حالة، الفلسفة نفسها لـ Spinner الزر)؛ تغير القيمة المحدد يبقى انتقالاً قصيراً.
- **Segments:** كل جزء Progress كامل بقيمته وتسميته، وقيمته نسبته من المسار كله؛ الجمع حتى 100 مسؤولية كاتب الصفحة.
- **حجم `sm` لـ Progress** يخفي التسمية الداخلية (لا يتسع لها)، والغير المحدد لا تسمية له (لا قيمة).

### Tested (Task 10, Chromium عبر Playwright فقط، خادم http محلي)
- **التباين (قياس حي في المتصفح، default وocean x Light وDark x LTR وRTL):** Badge 432 عينة، أدنى نص 5.02:1 (solid warning، Light)، وحد outline على سطح 4.68:1 كأدنى قيمة، والنقطة 40 عينة (أدنى 5.02:1)؛ أحرف Avatar 120 عينة (أدنى 8.06:1)، ومؤشر الحالة 288 (أدنى 5.02:1)؛ Progress: التسمية فوق التعبئة 160 عينة (أدنى 5.02:1) وفوق المسار 160 (أدنى 9.96:1)، والتعبئة مقابل المسار 208 (أدنى 3.73:1، فوق حد 3:1 لغير النص).
- **Fixture:** 24 تركيبة (ثيمان x وضعان x اتجاهان x 320 و768 و1920): فشل الصورة وعدم فشل الصورة السليمة (3 + 1 حالات)، ترتيب مجموعة Avatar وتداخلها صحيحان في LTR وRTL، مؤشر الحالة على الحافة الصحيحة، `role` و`aria-valuemin/max/now` لكل Progress وغياب `aria-valuenow` لغير المحدد، بلا Overflow أفقي ولا أخطاء Console.
- **JS API:** `set(75)` يزامن `aria-valuenow` و`--bui-progress-value` والنص؛ `set(999)` يقص إلى 100 ويطلق `complete` مرة؛ `set(null)` يزيل `aria-valuenow`؛ `set(-5)` يقص إلى 0؛ حدث Avatar `fallback` عند فشل الصورة؛ Reduced Motion يعطي 3s.
- **صفحات التوثيق:** 3 صفحات x LTR وRTL: Active State في Sidebar، الأقسام 01 إلى 08 بالترتيب، بلا Console ولا 404؛ مسح Responsive (320 و375 و768 و1024 و1920 x ltr/light وrtl/dark) بلا Overflow أفقي؛ Playground: 26 فحصاً بتحريك كل عنصر تحكم (المعاينة تطابق Code Output، تهريب النص، الخيارات غير المنطبقة).
- **i18n:** تبديل en/ar/fr يحدّث اسم مؤشر الحالة (Online/متصل/En ligne) و`dir`، وProgress يعيد رسم نصه عند `bui:locale:change`.
- **الكيبورد:** Badge وAvatar وProgress غير قابلة للتركيز (لا عناصر تفاعلية).
- **التراجع:** 33 صفحة HTML (كل صفحات التوثيق والـ Fixtures و`index.html`) بلا Console ولا 404 عدا ما يلي، و`tests/manual/core.html` 43/43، و`node tools/build-icons.js --check` ينجح، و`node --check assets/js/baset-ui.js`، وصحة JSON للغات الثلاث.
- **مشكلة سابقة ليست من Task 10:** ظهر مرة واحدة 404 على `index.html` (لم يتكرر في إعادة التشغيل؛ لا يوجد `<link rel="icon">` في `index.html` فالمرجح `/favicon.ico`). الملف لم يُعدَّل في هذه المهمة (مطابق للأصل). لم يُعالج لأنه خارج النطاق.
- **لم يُختبر:** قارئات الشاشة (NVDA وVoiceOver)، خاصة إعلان تغيير Progress وقراءة عدد الشارة العائمة، Safari وFirefox، أجهزة لمس فعلية، Forced Colors على Windows الفعلي (بدائل Canvas وحدود Avatar مكتوبة بمحاكاة CSS فقط)، متصفحات بلا `@property` أو `:dir()` أو `background-clip: text`، صور Avatar حقيقية من الشبكة (Fixtures مولدة)، الاستخدام داخل Card/List Group/Dialog (غير منفذة).

### Added (Task 09: Button + Button Group + Close Button)
- `assets/css/baset-ui.css` (161,098 بايت خام و19,109 gzip، كان 140,405 و15,024): قسم 6 (Components) فيه ثلاثة مكونات CSS فقط، وComponent Tokens في الطبقة 3 (`--bui-btn-*` و`--bui-btn-close-*`).
- **Button:** 4 Variants (solid وoutline وghost وlink) x 6 ألوان دلالية x 3 أحجام (`sm`/`md`/`lg`)، `bui-btn--block` للعرض الكامل و`bui-btn--icon` لزر الأيقونة فقط، حالات hover وfocus-visible وactive وdisabled وloading. يعمل على `button` و`a` و`input type="button"`. Loading عبر `aria-busy="true"`: Spinner داخلي (`::before`) يحل محل الأيقونة ويمنع إدخال المؤشر.
- **Button Group:** صف وعمود (`--vertical`) وأحجام (`--sm`/`--lg`) وتحول عمودي متجاوب `--stack-sm|md|lg` (Mobile First)، تلاصق حدود وزوايا بـ Logical Properties يعمل في RTL، فاصل بلون النص بين أزرار solid.
- **Close Button:** زر مربع (`--sm`/`--md`/`--lg`) لأيقونة `x`، ألوانه Tokens يعيد المكون الأب تعريفها.
- ثلاث صفحات توثيق في `documentation/components/` (`button.html` و`button-group.html` و`close-button.html`) بالأقسام الثمانية بالترتيب وPlayground حقيقي لكل منها (Schema خاص: 9 و8 و4 عناصر تحكم)، مفعلة في `nav.js`.
- `tests/manual/button.html`: Fixture لمصفوفة Variant x Color x Size والحالات والمجموعات وClose Button، مع مبدلات الثيم والوضع والاتجاه (انظر ARCHITECTURE.md).

### Changed (Task 09)
- `instructions/`: `COMPONENT_DEVELOPMENT.md` (قسم **النمط المرجعي**: تسمية Tokens وبنية CSS وشكل Playground Schema)، `NAMING_CONVENTIONS.md` (Tokens الخاصة `_` والحالة بالسمة وKeyframes)، `COMPONENTS_REGISTRY.md` (المكونات الثلاثة Documented وملاحظات الأنظمة)، `ARCHITECTURE.md` (قسم Task 09)، `CORE_ASSETS.md` وPROJECT_OVERVIEW.md وRTL_LTR_AND_THEMES.md وINTERNATIONALIZATION.md وCUSTOMIZATION_AND_PLAYGROUND.md (أسطر الحالة فقط).
- حُذف `documentation/components/.gitkeep` لأن المجلد لم يعد فارغاً (قاعدة 5 في ARCHITECTURE.md).
- `assets/i18n/*.json`: **لم تتغير.** المكونات تعيد استخدام `common.close` و`common.loading`.

### Changed (Task 09, تسمية مختصرة بطلبك)
- الأصناف: `bui-btn` و`bui-btn-group` و`bui-btn-close` (بدل `bui-button` و`bui-button-group` و`bui-close-button`)، والـ Modifiers كما هي (`bui-btn--outline`، `bui-btn--lg`، `bui-btn-group--stack-md`). الـ Tokens: `--bui-btn-*` و`--bui-btn-close-*`، والـ Keyframes `bui-btn-spin`. بدون Aliases للأسماء القديمة. القاعدة وجدول الاختصارات المعتمدة في `NAMING_CONVENTIONS.md`. أسماء الملفات (`button.html`) وSchemas الـ Playground (`button`) بقيت كما هي.

### Decisions (Task 09)
- **النمط المرجعي** (التفاصيل في COMPONENT_DEVELOPMENT.md): Tokens عامة `--bui-{component}-{prop}[-{size}]` في الطبقة 3؛ قيم خاصة `--bui-{component}-_*`؛ الألوان تأتي من Tokens الألوان الدلالية عبر Modifier اللون (فيتحكم الثيم بها دون Tokens لونية خاصة بالمكون)؛ Modifier افتراضي لكل خيار؛ Playground Schema يحذف القيم الافتراضية من Code Output.
- **السمة هي الحالة:** `disabled` و`aria-disabled="true"` و`aria-busy="true"` وليس فئة `is-loading`. السبب: نقل الحالة الدلالية مع الشكل في مكان واحد وعدم تكرارها. `aria-busy` وحدها تمنع المؤشر فقط ولا تمنع Enter/Space: موثق، والتوصية معالج يتحقق من السمة أو إضافة `disabled`.
- **Loading لا يخفي النص:** Spinner بجانب النص (يحل محل الأيقونة) بدل تغطية الزر، فيبقى النص مقروءاً. الثمن: عرض الزر يتغير عند التبديل إن لم يكن فيه أيقونة. `aria-busy` لا تعلنها قارئات الشاشة غالباً فيُوصى بنص مخفي `common.loading` داخل الزر.
- **`input type="button"` لا يدعم Spinner ولا أيقونة** (عنصر بلا محتوى): موثق، يدعم باقي الخيارات.
- **رابط معطل:** بلا `href` ومعه `role="link"` و`aria-disabled="true"`؛ `aria-disabled` وحدها على رابط له `href` لا توقف تنقل الكيبورد.
- **التحول العمودي المتجاوب:** `--stack-{sm|md|lg}` (576 و768 و992). الأساس عمودي و`min-width` يعيد الصف. تُنفذ الأعلام `_h`/`_v` بدل تكرار قواعد الزوايا لكل نقطة.
- **فاصل أزرار solid:** خط بلون نص الزر (`--bui-color-*-contrast`) على حافة البداية فقط، لأن حدودها بلون الخلفية فتختفي عند التلاصق. أزرار outline تتداخل حدودها بدل ذلك.
- **أهداف اللمس** (`pointer: coarse`): Button 40 و44 و48px، Close Button 36 و44 و48px. حجم `sm` على اللمس أقل من توصية 44px وأعلى من حد WCAG 2.2 AA (24px).
- **Close Button:** الاسم `aria-label` ثابت بالإنجليزية (يعمل بلا JS) + `data-bui-i18n-attr="aria-label:common.close"` للترجمة (يحتاج `baset-ui.js`)، لأن CSS وحده لا يترجم. يتطلب Extension الأيقونات في Include وإلا يظهر فارغاً (موثق).
- `Spinner` يُبطأ (2s) تحت `prefers-reduced-motion` ولا يتوقف لأنه مؤشر حالة، بخلاف بقية الحركة التي تتوقف بـ Tokens المدة.

### Tested (Task 09, Chromium 157 عبر Playwright فقط، خادم http محلي)
- **التباين:** 2,984 عينة لـ Button (4 Variants x 6 ألوان x 3 أحجام x حالات rest وhover وactive وfocus-visible وloading، إضافة a وinput، x default وocean x Light وDark x LTR وRTL): أدنى نسبة نص 5.02:1 (solid warning، Light)، أدنى حلقة تركيز 6.01:1، أدنى حد outline 5.02:1. Close Button: 48 عينة، أدنى 5.90:1 (سكون) و12.28:1 (hover) و9.96:1 (active). حالات hover وactive وfocus بإجبارها عبر CDP (`CSS.forcePseudoState`)، وتأكد أن الستايل يتغير فعلاً. disabled مستثنى من الشرط.
- **الهندسة:** زوايا وتداخل الحدود في الصف والعمود وLTR وRTL (الزر الأول يمين في RTL)، وStack عند 320 و575 و576 و767 و768 و992 و1920، الفاصل على الحافة الصحيحة في الاتجاهين، الأحجام (32 و40 و48)، زر الأيقونة مربع، الزر الكامل يلتف النص بلا Overflow.
- **الكيبورد والمؤشر:** Enter وSpace على button وinput وClose Button، Tab يتخطى المعطل والرابط بلا `href`، المعطل لا يطلق Click، `aria-disabled` و`aria-busy` يمنعان المؤشر، `aria-busy` وحدها لا تمنع الكيبورد (كما هو موثق)، حلقة التركيز ظاهرة (2px بإزاحة 2px).
- **Responsive:** 256 تركيبة (3 صفحات توثيق + Fixture x 8 عروض 320-1920 x اتجاهان x وضعان x ثيمان) بلا Overflow أفقي ولا أخطاء Console ولا 404.
- **Playground:** 62 فحصاً بتحريك كل عنصر تحكم في الصفحات الثلاث: المعاينة تطابق Code Output، تهريب النص، Reset، عدم تطبيق الخيارات غير المنطبقة.
- **i18n:** `node tests/i18n-keys.js` ينجح (لم تتغير الملفات)، وتبديل en/ar/fr يحدّث `aria-label` و`lang` و`dir` فعلياً. **لمس:** محاكاة `pointer: coarse` (hasTouch وisMobile) تعطي الأحجام أعلاه. **Reduced motion وForced Colors:** بمحاكاة Chromium.
- **التراجع:** 26 صفحة (كل صفحات التوثيق و`index.html`) بلا Console ولا 404، و`tests/manual/core.html` 43/43، و`node tools/build-icons.js --check` ينجح، و`node --check` للـ JS، وصحة JSON.
- **لم يُختبر:** قارئات الشاشة (NVDA وVoiceOver)، Safari وFirefox، أجهزة لمس فعلية، Forced Colors على Windows الفعلي، متصفحات أقدم من الحديثة (الـ CSS يعتمد على `:dir()` و`:not()` بقوائم و`calc()` بقيم أعلام و`@media (hover)`)، الاستخدام داخل Alert/Dialog/Toast (غير منفذة).

### Added (Task 08: Playground Framework)
- `documentation/assets/js/playground.js` (45,061 بايت) و`documentation/assets/css/playground.css` (11,895 بايت): إطار Customize مشترك للتوثيق بلا Dependencies. `BUI_DOCS_PLAYGROUND.define(name, schema)` و`mount(element, schema)` و`escape(text)`؛ النسخة: `getState` و`setState` و`reset` و`resetPreview` و`destroy`.
- Schema: `controls` بثمانية أنواع (select وradio-group وcheckbox وswitch وrange وtext وnumber وcolor) مع قيم افتراضية، و`template(state, helpers)` يرجع HTML أو `{ html, js }`، و`beforeRender`/`afterRender` اختياريان. تحقق من الـ Schema برسائل خطأ واضحة.
- معاينة حية، Code Output بكتلتين (HTML وJavaScript) بنسخ مستقل، Reset options وReset preview، Light/Dark وRTL/LTR على حاوية المعاينة فقط، أزرار عرض (Full وBase 320 وXS..XXXL من `--bui-bp-*`) مع مقبض سحب وكيبورد، وإعلان مهذب (polite، مؤجل 700ms) لقارئ الشاشة.

### Changed (Task 08)
- `documentation/assets/js/docs.js` (+6 أسطر): يعرّض `window.BUI_DOCS_HELPERS = { highlight, copyText }` ليعيد الإطار استخدام التلوين والنسخ. سبب خروجه عن قائمة الملفات موثق في `ARCHITECTURE.md`.
- `instructions/CUSTOMIZATION_AND_PLAYGROUND.md` (شكل Schema وطريقة الاستخدام والقيد المعروف؛ أُزيل وسم "مستقبلي")، `instructions/templates/COMPONENT_DOCUMENTATION_TEMPLATE.md` (مثال استخدام قسم Customize وبند قائمة تحقق)، `instructions/ARCHITECTURE.md`، `instructions/COMPONENTS_REGISTRY.md`، `instructions/PROJECT_OVERVIEW.md` و`README.md` (سطر الحالة).

### Decisions (Task 08)
- **العرض يطابق المطلوب ولا يُقصّ بعمود الصفحة:** عمود محتوى التوثيق نحو 820px حتى على شاشة 1920، فلو قُصّ العرض لانهارت أزرار XL وXXL وXXXL إلى القيمة نفسها. الحاوية تأخذ العرض فعلاً (320 إلى 1920) و**منطقة العرض** تتمرر أفقياً (منطقة مسماة قابلة للتركيز)، فلا Overflow للصفحة.
- الحاوية تحمل أيضاً `data-bui-theme` للصفحة وتتبع تغييره: Dark الخاص بـ Theme (ocean) لا يُطبق إلا إن حمل العنصر الوسمين معاً. هذه إضافة على `data-bui-mode` و`dir` المطلوبين.
- القيمة الابتدائية للوضع والاتجاه تتبع الصفحة ثم تستقل، وReset preview يعيدها من حالة الصفحة الحالية.
- المعاينة `innerHTML` (لا تنفذ سكربتات) و`helpers.escape` لقيم `text`؛ قيم بقية الأنواع مقيدة بالنوع. تُعرض `js` ولا تُنفذ، وتهيئة المكونات ذات JS عبر Hooks يتحمل كاتب الصفحة مطابقتها.
- Reset زران: خيارات المكون، والمعاينة (وضع واتجاه وعرض). لا اختصار كيبورد مخترع.
- قيم الإطار (نصوص الواجهة) إنجليزية ثابتة كباقي Shell، ولا تدخل ملفات i18n.
- **قيد معروف موثق:** عرض الحاوية لا يغيّر نتيجة `@media` (الأعمدة `md` تبقى جنباً إلى جنب في حاوية 320 على Viewport 1280)؛ المعاينة ليست بديلاً عن فحص الجهاز.

### Tested (Task 08, Chrome for Testing 153 عبر Playwright فقط، صفحة مؤقتة خارج المشروع لا تُسلَّم، وهي Fixture معلنة بعناصر HTML عادية)
- وظيفي (50 فحصاً): الأنواع الثمانية بالفأرة والكيبورد، التحديث متزامن، تطابق Code Output مع المعاينة بعد تغييرات متتالية، تهريب `<img onerror>` (لا تنفيذ)، `maxLength`، حالات `number` (خارج الحدود، فارغ)، Reset، `setState/getState`.
- الحاوية (78): Dark وRTL على الحاوية فقط (`<html>` وجسم الصفحة لا يتغيران، لون الخلفية يطابق Token الداكن)، Dark لثيم ocean صحيح، تتبع تغيير الثيم، عرض بدقة كل Breakpoint، سحب الفأرة (LTR وRTL معكوس) وأسهم/Home/End/Shift، حدود 320 و1920، Reset preview.
- التخطيط (51): 128 تركيبة (8 عروض x اتجاهان x وضعان x ثيمان x عرضان) بلا Overflow ولا عنصر مقصوص؛ التباين (4 تراكيب ثيم/وضع) للنص والحدود والمقبض ومفتاح التبديل؛ الأهداف 24px (مؤشر عادي) و44px (محاكاة `pointer: coarse`)؛ تأكيد القيد المعروف.
- الوصولية والدورة (76): أسماء كل العناصر، Tab يصل لكل عنصر، تشغيل كل عنصر بالكيبورد وأزرار Reset، حلقة تركيز ظاهرة، إعلان مؤجل وحيد للتغييرات السريعة وفوري للـ Reset، Copy (نجاح وفشل مع تحديد الكود)، `prefers-reduced-motion`، Forced Colors بمحاكاة، `destroy` متوازن المستمعين وObserver، تركيب مزدوج، 14 حالة Schema خاطئة (خطأ واضح بلا كسر وقالب يرمي استثناء ويتعافى).
- تراجع: 23 صفحة x (1280 LTR فاتح، 320 RTL داكن) بلا Console ولا Overflow (ملاحظة قديمة موجودة دون تعديلاتي: طلب `/favicon.ico` على `index.html` يعطي 404)، `core.html` 43/43، `tests/i18n-keys.js` وبناء الأيقونات `--check` ناجحان، وCopy في صفحة موجودة ما زال يعمل.
- **غير مختبر:** قارئات الشاشة، Safari/Firefox، أجهزة اللمس الفعلية، Hooks مع مكون JS حقيقي، Forced Colors على Windows الفعلي.

### Added (Task 07: Icons System)
- `assets/icons/{thin,light,regular,solid,bold,duotone}/{name}.svg` و`assets/icons/icons.json`: 51 أيقونة بستة أوزان (Phosphor Icons 2.1.1، MIT؛ `solid` = "fill")، منسوخة مرة واحدة دون تغيير في التصميم. الأسماء والفئات والكلمات المفتاحية في `icons.json` من بيانات Phosphor.
- `assets/css/extensions/baset-ui-icons.css` (149,674 بايت خام، 28,515 gzip): Extension CSS فقط، مولَّد. الفئات `bui-icon-{weight}` و`bui-icon-{name}` و`bui-icon-{sm|md|lg|xl}` و`bui-icon-flip-rtl`، الوزن الافتراضي `light`، التلوين بـ `currentColor`، Tokens `--bui-icon-size-*`، ودعم Forced Colors والطباعة. لا JavaScript ولا Global جديد.
- `tools/build-icons.js`: مولّد بلا Dependencies (`node tools/build-icons.js` و`--check`): يتحقق من الأوزان الستة ومن سلامة الـ SVG (يرفض سكربتات وروابط وصوراً مضمنة)، ويولّد الـ CSS وبيانات الكتالوج.
- `documentation/advanced/icons.html` (مفعلة في `nav.js`) و`documentation/assets/js/icons-data.js` (مولَّد): كتالوج بشبكة وبحث (بالاسم والكلمات المفتاحية) وتصفية (فئة، اتجاهية) واختيار وزن العرض، ولوحة تفاصيل بـ `<dialog>` أصلي: الأوزان الستة، الحجم واللون وقلب RTL وزخرفية/بوسم، كود HTML مطابق للمعاينة مع Copy.
- `docs.css`: أصناف الكتالوج `bui-docs-icon-*` (docs فقط).
- `THIRD_PARTY.md`: إسناد Phosphor ونص ترخيص MIT.

### Changed (Task 07)
- `ICONS_SYSTEM.md` أُعيد كتابته (القرارات، الاستخدام، المجموعة الأولية، إجراء الإضافة، الحجم، Accessibility). `ARCHITECTURE.md` (مجلد `tools/` والملفات الجديدة)، `CORE_ASSETS.md` (أول Extension)، `ROADMAP.md` (قرار الأيقونات حُسم)، `TESTING.md`، `COMPONENTS_REGISTRY.md`، `PROJECT_OVERVIEW.md`، `README.md` (سطر الحالة).
- حذف `.gitkeep` من `assets/icons/` و`assets/css/extensions/` (لم يعودا فارغين).

### Decisions (Task 07)
- المصدر: Phosphor (MIT)، وهو مصدر نسخ لمرة واحدة وليس Dependency. التقنية: SVG Mask. الملف: Extension (حجمه بعيد عن 15KB ولا تحتاجه معظم الصفحات). استثناء موثق: Extension بلا `BUI.register` لأنه CSS فقط.
- **تصحيح لتقدير سابق:** Duotone لا يحتاج طبقتين ولا يضاعف الحجم؛ القناع يحتفظ بقناة alpha فيظهر الشكل الخلفي بـ 20% من اللون من نفس الملف.
- اسم الفئة يعتمد على Custom Properties داخلية لكل وزن (`--bui-icon-{weight}-src`) على فئة الأيقونة، وفئة الوزن تختار منها؛ لأن CSS لا يجمع فئتين في `url()` واحد. الخصائص الداخلية مسجلة `@property` بلا وراثة.
- القلب في RTL بفئة يدوية `bui-icon-flip-rtl` (`:dir(rtl)`) وليس تلقائياً.
- فئات محجوزة لا تصلح أسماء أيقونات: الأوزان وsm/md/lg/xl وflip-rtl (يفحصها المولّد).
- مجلد `tools/` جديد لأداة بلا Dependencies، وبيانات الكتالوج في ملف JS مولَّد (ليعمل من `file://`)، وكلاهما موثق في `ARCHITECTURE.md`.
- الكتالوج يستخدم `<dialog>` أصلياً docs-only ولم يُنشأ `BUI.dialog` (Task 13).

### Tested (Task 07, Chromium 157 عبر Playwright فقط، خادم http محلي)
- الأوزان الستة: قيم `mask-image` مختلفة، والافتراضي = light، ورسم فعلي بالبكسل (الشكل غير فارغ ولا مربع ممتلئ؛ solid أثقل من thin وbold أثقل من regular؛ duotone فيه نغمة 20%). اللون `currentColor`، والأحجام (1em/16/24/32/48)، والقلب في RTL فقط مع الفئة.
- الكتالوج: بحث بالاسم والكلمة المفتاحية (يتسامح مع الشرطة/المسافة)، تصفية الفئة والاتجاهية (6)، حالة الفراغ، تغيير وزن الشبكة. الـ dialog: فتح بـ Enter، التركيز داخله، الكود مطابق للمعاينة (HTML الفعلي)، الأوزان بأسهم الكيبورد، Esc والنقر على الخلفية وزر Close، عودة التركيز للمصدر، Copy (Clipboard) وفق حالة الاختبار، وعدم تسرب التركيز لعناصر الصفحة (الانتقال إلى واجهة المتصفح هو سلوك `showModal()` الأصلي).
- Forced Colors (محاكاة Chromium): الأيقونة ظاهرة بلون نظام.
- 64 تركيبة (8 عروض 320-1920 x ltr/rtl x light/dark x default/ocean) والـ dialog مفتوح: بلا Overflow أفقي، الـ dialog داخل الشاشة، بلا أخطاء Console ولا 404.
- تراجع: 23 صفحة (index وكل صفحات التوثيق) بلا أخطاء ولا Overflow؛ `tests/manual/core.html` 43/43 بوضعي autoInit؛ `node tests/i18n-keys.js` ناجح؛ `BUI` بلا أعضاء جديدة؛ `node tools/build-icons.js --check` ناجح.
- لم يُختبر: قارئات الشاشة، Safari/Firefox، أجهزة اللمس، Forced Colors على نظام فعلي، متصفحات لا تدعم `:dir()` أو `mask` بلا بادئة، أداء الرسم مع آلاف الأيقونات.

### Added (Task 06: Theme Manager + Locale Manager)
- `assets/js/baset-ui.js` (52,004 بايت خام، 12,143 gzip، +18,376 عن Task 05): `BUI.theme` (`set`, `setMode`, `toggleMode`, `get`, `getMode`, `load`) و`BUI.locale` (`use`, `t`, `get`, `getDirection`, `register`, `apply`). الأحداث `bui:theme:change` و`bui:locale:change`. ما زال الـ Global الوحيد `BUI`.
- `assets/css/themes/ocean.css` (5,405 بايت): ثيم Light وDark يعيد تعريف الألوان والخط والـ Radius والظلال وعرض الحد السميك وسماكة Focus دون لمس Core. تباين 40/40 في Light وDark.
- `assets/i18n/fr.json` بنفس مفاتيح `en` و`ar`. مفاتيح جديدة لكل اللغات: `common.showing` و`common.items` (جمع).
- `tests/i18n-keys.js`: اختبار تطابق المفاتيح والمتغيرات والبنية بلا Dependencies.
- صفحات التوثيق: Themes وDark Mode (`documentation/customization/`)، RTL & LTR وInternationalization (`documentation/advanced/`)، مفعلة في `nav.js`.
- Navbar التوثيق: مبدّل ثيم (Default/Ocean) ومبدّل RTL/LTR، وزر الوضع مربوط بـ `BUI.theme`.

### Changed (Task 06)
- كل صفحات التوثيق و`index.html` وقالب الصفحة: Snippet `<head>` بمفتاحي `bui-theme` و`bui-mode` (بدل `bui-docs-mode`) ورابط `ocean.css`. أُزيل `bui-docs-mode`، فتفضيل الوضع المحفوظ سابقاً في المتصفحات لن يُقرأ مرة واحدة.
- `docs.js`: القيم الحية والتباين تتبع ثيم الصفحة وتُحدَّث عند تغيره، مع `data-docs-theme` اختيارياً. زر الوضع في Navbar تسميته ثابتة (`Dark mode`) مع `aria-pressed`، بدل تبديل النص. في العرض الضيق (أقل من 576px) يُخفى مربع البحث (معطل أصلاً) وتختصر الأزرار لتتسع عند 320px.
- `docs.css`: أصناف `bui-docs-select` و`bui-docs-input` و`bui-docs-demo-fill`، وإعادة ترتيب Navbar للعرض الضيق.
- التعليمات: `INTERNATIONALIZATION.md`, `RTL_LTR_AND_THEMES.md`, `JAVASCRIPT_API.md`, `CORE_ASSETS.md`, `ARCHITECTURE.md`, `TESTING.md`, `COMPONENT_DOCUMENTATION.md`, `COMPONENTS_REGISTRY.md`, `PROJECT_OVERVIEW.md`، وقالب `templates/DOC_PAGE_TEMPLATE.html`، و`README.md` (سطر الحالة).
- حذف `.gitkeep` من `assets/css/themes/` و`documentation/advanced/` (لم يعودا فارغين).

### Decisions (Task 06)
- ترتيب تحديد الوضع: المحفوظ ثم `prefers-color-scheme` ثم `data-bui-mode` في الـ HTML. تفضيل النظام يتفوق على سمة الـ HTML، وإلا لما احترم نظام لقوالب تكتب `light` دائماً.
- اختيار الوضع صراحة يوقف تتبع النظام حتى لو فشل الحفظ. `set()` لا يتحقق من وجود ملف الثيم. `load()` لا يفعّل الثيم.
- جمع الترجمة: كائن بفئات CLDR مع `other` إلزامي؛ اختبار التطابق يعامله كمفتاح واحد (لأن العربية ست فئات والإنجليزية اثنتان) ويقارن أسماء المتغيرات.
- `use()` يضبط `lang` و`dir` دائماً، ويطلق `bui:locale:change` عند تغير الرمز فقط. آخر استدعاء `use()` هو الذي يُطبَّق. فشل `fallback` تحذير؛ فشل اللغة الرئيسية رفض للوعد دون تغيير.
- `url` الافتراضي `../i18n/{code}.json` نسبةً إلى `baset-ui.js`. خيار `fallbackUrl` أُضيف لأن الـ Fallback يحتاج مساره. `BUI.locale.apply(root)` أُضيف لعناصر تُضاف بعد التحميل. لا خيار `locale` في `BUI.config`.
- HTML Binding: `data-bui-i18n-attr` يقبل أزواجاً `attr:key` تفصلها `;`، وسمات `on*` مرفوضة.
- مبدّل اتجاه التوثيق يضبط `<html dir>` ويحفظه بـ `bui-docs-dir` (docs فقط). لا حدث لتغيير `dir` مباشرة.
- ocean: خطوط نظام فقط (لا خطوط خارجية)، ولا يعيد تعريف success/warning/danger/info.

### Tested (Task 06, Chromium عبر Playwright فقط، خادم http محلي)
- `node tests/i18n-keys.js`: ناجح (3 ملفات، 8 مفاتيح)، وفشل مقصود في نسخة معدلة (مفتاح ناقص، متغير مختلف، مفتاح غير camelCase). `node --check` ناجح للـ JS.
- 26 فحصاً للثيم والتخزين: تبديل الثيم والوضع دون إعادة تحميل، الأحداث وتفاصيلها، الحفظ والاسترجاع بعد إعادة التحميل، `load()`، `localStorage` محجوبة (`get` يرمي) و`setItem` يرمي: بلا أخطاء، `prefers-color-scheme` (بدء، تتبع حي، التوقف بعد اختيار صريح، المحفوظ يتفوق).
- 18 فحصاً للغة: ar/fr/en بالواجهة (lang وdir وBinding والمتغيرات والجمع العربي لست فئات والفرنسي)، انقلاب الـ Shell (الـ Sidebar يمين)، مفتاح مفقود (يرجع المفتاح ويحذر مرة)، `register`، سباق `use()`، `fallback:false`، `apply`، رفض `on*`، وفشل `file://` برسالة واضحة.
- Snippet منع الوميض: السمات والأنماط مطبقة قبل تحميل Core المؤخر 1.5 ثانية. Keyboard: Tab/Enter/Space/الأسهم على عناصر Navbar الجديدة.
- 648 تركيبة (9 صفحات x 9 عروض 320-1920 x ثيمين x وضعين x اتجاهين): بلا Overflow أفقي ولا أخطاء Console ولا 404. تباين 40 ثنائية: Default وOcean، Light وDark: 40/40. `tests/manual/core.html`: 43/43 (http وfile، autoInit تشغيل وإيقاف). مقطع "استبدال Default" في صفحة Themes اختُبر فعلاً في Light وDark.
- لم يُختبر: Safari/Firefox، أجهزة اللمس، قارئات الشاشة، Forced Colors، تأثير الثيم أو اللغة على مكونات (لا مكون منفذ)، `file://` للتحميل (غير مدعوم عمداً).

### Added (Task 05: Core JavaScript)
- `assets/js/baset-ui.js`: نواة `BUI` (33,628 بايت خام، 7,806 gzip): `version`, `config`, `register`, `init`, `getInstance`, `destroy`, `destroyAll`, `on/off/emit`, `trigger`, `options` (Parser)، `dom`, `utils`, `log`، وObserver اختياري. Global واحد فقط: `BUI`.
- `tests/manual/core.html`: 43 فحصاً ذاتي التشغيل (مكونات تجريبية داخل الصفحة فقط)، يدعم `?autoinit=0`.
- صفحات التوثيق: `documentation/javascript/` (introduction, initialization, events, api-reference) مفعلة في `nav.js`.
- `CORE_ASSETS.md`: قسم آلية تسجيل Extensions.

### Changed (Task 05)
- `JAVASCRIPT_API.md` أُعيد كتابته: الواجهة المنفذة مفصلة، وما بقي "مستقبلي" محدد صراحة.
- `COMPONENT_DEVELOPMENT.md` (وسما `BUI.init()` وgetInstance لم يعودا مستقبليين)، `ARCHITECTURE.md` (tests/manual وصفحات JavaScript)، `TESTING.md` (سطر الحالة)، `COMPONENTS_REGISTRY.md`، `README.md` و`PROJECT_OVERVIEW.md` (سطر الحالة فقط).

### Decisions (Task 05)
- اسم المكون kebab-case عند `register`؛ Factory بـ camelCase (`BUI.datePicker`)؛ السمة `data-bui-<name>`؛ قيمة السمة تختار الـ Variant.
- أسماء أحداث DOM kebab-case (`before-open`). `BUI.trigger` يرجع `false` عند الإلغاء أو عند وسيط غير صالح.
- `create()` يجب أن يرجع نسخة بها `destroy()`، والـ Core يغلّفه ليزيل النسخة من السجل. أنواع الخيارات تُستنتج من القيم الافتراضية.
- `BUI.config` يقبل `autoInit` و`observe` و`logLevel` فقط؛ مفتاح غير معروف يُرفض بتحذير (الأنظمة اللاحقة تضيف مفاتيحها بنفسها).
- `WeakMap` للنسخ و`WeakRef` لتمكين `destroyAll()` دون مراجع قوية.
- الـ Observer يهيئ فقط ولا يهدم عند الإزالة (قد يعاد إدراج العنصر).

### Fixed (Task 05)
- أثناء الاختبار: حارس التلوث بـ `__proto__` في `deepMerge` كان يقارن `FORBIDDEN_KEYS[key] === 1` فيُرجع `Object.prototype` للمفتاح `__proto__` ولا يحجبه (تلويث فعلي). استُبدل بمقارنة مباشرة بالمفاتيح، وأُضيف اختبار لذلك.

### Tested (Task 05, Chromium 153 عبر Playwright فقط)
- `tests/manual/core.html`: 43/43 ناجح (autoInit تشغيل وإيقاف)، وعبر `file://`، ومع إعادة التشغيل بـ RTL وDark. صفحة بيضاء بالمكتبة فقط: Global جديد واحد هو `BUI`. `node --check` ناجح.
- 8 صفحات (4 جديدة و4 سابقة) x LTR/RTL x Light/Dark x 8 عروض (320-1920): بلا Overflow أفقي ولا أخطاء Console ولا 404.
- لم يُختبر: Safari/Firefox، أجهزة اللمس، قارئات الشاشة، Component حقيقي فوق الـ Core.

### Added (Task 04: Utilities)
- `baset-ui.css`: Display (`bui-d-{none,block,inline,inline-block,flex,inline-flex,grid}` + نسخ لكل Breakpoint)، Position (النوع بنسخ Breakpoint، Offsets منطقية `top/bottom/start/end` بقيم 0/50/100، translate-middle وx وy، Z-index من Tokens)، Overflow (كل المحاور + نسخ Breakpoint، `bui-text-truncate`، `bui-line-clamp-1..5`)، Visibility (`visible`, `invisible`, `visually-hidden`, `visually-hidden-focusable`)، Borders (عرض/نمط/لون من Tokens، جوانب منطقية t/b/s/e وإزالتها، Radius بالمقياس مع زوايا منطقية ss/se/es/ee، Shadows).
- حجم `baset-ui.css`: 140,405 بايت خام (+24,308 عن Task 03)، 14,419 بايت gzip. مولَّد بسكريبت لمرة واحدة غير مُسلَّم، كل قاعدة تُصرَّح مرة واحدة.
- صفحات التوثيق: `documentation/utilities/` (display, position, overflow, visibility, borders) مفعلة في `nav.js`.

### Changed (Task 04)
- `COMPONENTS_REGISTRY.md` (Utilities: Documented، وصفحات Utilities الخمس) و`CORE_ASSETS.md` و`PROJECT_OVERVIEW.md` و`RTL_LTR_AND_THEMES.md`: تحديث الحالة والملاحظات.

### Decisions (Task 04)
- كل أدوات Task 04 بـ `!important` (الاستثناء المسموح) وموثق في كل صفحة.
- `bui-flex` و`bui-inline-flex` (Task 03) أُبقيا للتوافق، و`bui-d-flex` و`bui-d-inline-flex` هما الشكل ذو النسخ المتجاوبة.
- translate-middle يقلب الإزاحة الأفقية في RTL بـ `:dir(rtl)`؛ يتطلب متصفحاً حديثاً.
- عرض/نمط الحد كخصائص `--bui-util-border-*` معرّفة بـ `@property` (`inherits:false`) كي لا تتسرب من أب إلى أبناء.
- الـ Borders والـ Visibility والـ z-index والـ Offsets وtruncate/line-clamp بلا نسخ Breakpoint لأنها لا تغيّر البنية، وأضيف ذلك للتوثيق.
- أمثلة صفحات Utilities الخمس تستخدم أدوات المكتبة نفسها فقط (`bui-border` و`bui-border-primary` و`bui-rounded-sm` و`bui-p-2` وغيرها) بلا أي صنف `bui-docs-demo-*`، فيكون الكود المنسوخ نظيفاً. لا توجد أدوات للخلفية ولا لمحاذاة النص ولا للأبعاد، لذا تُستخدم Styles مضمنة (`grid-template-columns`, `height`, `width`) حين يلزم، بدل تعديل `docs.css`.
- صفحات Layout وCustomization من Task 03 لم تُعدَّل وما زالت تستخدم `bui-docs-demo-*`.

### Tested (Task 04, Chromium 153 عبر Playwright فقط)
- 5 صفحات x LTR/RTL x Light/Dark x 8 عروض (320/480/576/768/992/1200/1600/1920): بلا Overflow أفقي، بلا أخطاء/تحذيرات Console، بلا 404. 14 صفحة في المشروع تعمل بلا أخطاء (تراجع).
- Computed Style: Display المتجاوب، جوانب Border وزواياه منطقياً في LTR/RTL، عدم تسرب العرض/النمط، translate-middle بالاتجاهين، line-clamp، Visually-hidden (التركيز بـ Tab يُظهره)، Z-index.
- لم يُختبر: قارئ شاشة، Safari/Firefox، Forced Colors، أجهزة لمس، Print.

### Added (Task 03: Design Tokens + Layout)
- `baset-ui.css`: Tokens كاملة (Neutral Scale، 6 ألوان Semantic x 6 أشكال، Aliases، Typography، Spacing 0-6، Borders، Radius، Shadows، Motion، Z-index، Focus Ring، Breakpoints، Container) بوضعي Light وDark.
- `baset-ui.css`: Layout (`bui-container`, `bui-container-fluid`, Grid 12 عمود مع Gutters وOffset وOrder وRow Cols) وUtilities (Flexbox وSpacing بـ Logical Properties) بنسخ متجاوبة لكل Breakpoint.
- حجم `baset-ui.css`: 116,097 بايت خام (12,140 بايت gzip)، مولَّد بسكريبت لمرة واحدة غير مُسلَّم، بلا تكرار قواعد (كل قاعدة تُصرَّح مرة واحدة).
- صفحات التوثيق: `layout/` (breakpoints, container, grid, flexbox, spacing) و`customization/` (colors, typography, css-variables)، مفعلة في `nav.js`.
- `docs.js`: خلايا قيم Tokens حية، جدول تباين WCAG محسوب حياً، مؤشر Breakpoint الحالي. `docs.css`: عناصر العرض التوضيحي (`bui-docs-*`).

### Changed (Task 03)
- `baset-ui.css`: محددات Tokens صارت `[data-bui-mode]` و`[data-bui-theme]` بدل `:root` فقط (تعمل على أي عنصر). أسماء الـ Tokens القديمة لم تتغير (`--bui-color-primary`, `--bui-space-1..5`, `--bui-radius-md`, `--bui-shadow-sm`, ...).
- `RTL_LTR_AND_THEMES.md` و`CORE_ASSETS.md` و`COMPONENT_DOCUMENTATION.md` و`README.md` و`PROJECT_OVERVIEW.md`: تحديث الحالة والمحددات والاستثناء الموثق (انظر Decisions).

### Decisions (Task 03)
- ثلاث طبقات Tokens: Raw حسب الوضع، Static على `:root`، وAliases/Component تُعاد تعريفها على كل Scope بـ `var()` فقط (القاعدة في صفحة CSS Variables وفي `RTL_LTR_AND_THEMES.md`). السبب: قيمة `var()` تُحسب عند التصريح، فبدون إعادة التصريح يبقى Alias موروثاً بقيمة الصفحة.
- Utilities (Flex وSpacing) تستخدم `!important` لأن قسم Utilities يسبق قسم Components بالترتيب الإلزامي. Grid/Container بدون `!important`.
- كل نسخ الـ Breakpoints (Layout وUtilities) في القسم 7 مرتبة تصاعدياً.
- `bui-flex` و`bui-inline-flex` أُضيفا لأن بقية أدوات Flex تحتاج Flex Container، ولا يُعدّان بديلاً عن Display Utilities (Task 04).
- Gutter Classes من 0 إلى 5 فقط وبدون نسخ متجاوبة، لتفادي Overflow أفقي (القاعدة: Gutter <= ضعف `--bui-container-padding-x`).
- لا Web Fonts (لا Dependencies): Fallback عربي بخطوط النظام.
- صفحات Layout وCustomization معفاة من الأقسام الثمانية (ليست Components)، موثق في `COMPONENT_DOCUMENTATION.md`.
- الأرقام في جداول التوثيق (قيم Tokens ونسب التباين) لا تُكتب يدوياً: تُقرأ من CSS عند التحميل.

### Added (Task 02: Docs Page Template)
- `instructions/templates/DOC_PAGE_TEMPLATE.html`: قالب صفحة توثيق (هيكل Component بالأقسام الثمانية وAnchors ثابتة).
- `docs.js`: بناء Navbar/Sidebar/Footer حول `<main>`، Breadcrumb، فهرس "On this page" مع Scroll Spy، Previous/Next من `nav.js`، Example Block، Code Block مع Copy وتلوين ذاتي، تغليف الجداول، ومناطق التمرير القابلة للتركيز.
- `docs.css`: تنسيق عناصر الصفحة (`bui-docs-*`) بمنطق Mobile First وLogical Properties.
- مجلدات `documentation/javascript/`, `accessibility/`, `advanced/`, `development/` (مع `.gitkeep`).
- `COMPONENT_DOCUMENTATION.md`: عقد عناصر الصفحة وإجراء إضافة صفحة محدث. `nav.js`: توثيق الصيغة في الرأس (لا تغيير في البيانات).

### Changed (Task 02)
- `ARCHITECTURE.md`: مكان كل قسم من الـ Sidebar في المجلدات، وقرار المسارات (`data-root`).
- `docs.css`: `overflow-x: hidden` على `html, body` استُبدل بـ `clip`، وقاعدة `max-width` لزر GitHub حُوّلت إلى Mobile First.

### Fixed (Task 02)
- Navbar والـ Sidebar لم يكونا يثبتان عند التمرير (`position: sticky` معطل لأن `overflow-x: hidden` على `html` و`body` يجعل `body` حاوية تمرير). أُصلح بـ `overflow-x: clip`.

### Decisions (Task 02)
- `data-root` على `<html>` هو مصدر الجذر للصفحات المتداخلة، مع استنتاج بديل من مسار `docs.js`؛ لا مسارات مطلقة بسبب `/Baset-UI/` وfile://. السبب في `ARCHITECTURE.md`.
- Forms وData Display داخل `documentation/components/`؛ أي صفحة بعمق مجلدين وقيمة `data-root` لها `../../`.
- كود الـ Example يُولَّد من المعاينة الحية نفسها لضمان تطابقه مع ما يعمل.
- `index.html` لم يُعدَّل (Shell ثابت من Task 01 يعمل كما هو).

### Added
- **Task 20: Date Engine, Calendar, Date Picker, Time Picker (Extension `baset-ui-datetime`).**
  - **القرار (المالك، نهائي):** Extension واحد مستقل خارج حد حجم الـ Core، بنمط Carousel. نُفذت المهمة أولاً في الـ Core (بقرار سابق من المالك، فصار `baset-ui.js` 358,624 بايت خام و`baset-ui.css` 326,456) ثم قرر المالك الخيار 3 فنُقلت كلها إلى `assets/js/extensions/baset-ui-datetime.js` (107,426 بايت خام، 24,243 gzip) و`assets/css/extensions/baset-ui-datetime.css` (24,811 خام، 5,255 gzip). التفاصيل في CORE_ASSETS.md.
  - **الـ Core:** `baset-ui.css` لم يتغير (302,148 بايت، يطابق Task 19). `baset-ui.js` 253,727 بايت (55,172 gzip، كان 253,532): **تغيير واحد** هو `BUI.floating = floatingController;` مع تعليق (+195 بايت) لتصدير الطبقة العائمة (واجهة داخلية موثقة في JAVASCRIPT_API.md، قد تتغير قبل 1.0)، دون أي تغيير في سلوك قائم. مفاتيح i18n (`calendar.*` 13 و`datePicker.*` 7 و`timePicker.*` 11) تبقى في en وar وfr (`node tests/i18n-keys.js`: 76 مفتاحاً، ناجح).
  - **الـ Extension:** يتحقق عند التحميل من `BUI.register` و`BUI.floating` (تحذير ولا استثناء إن غاب أحدهما، مختبر)، ويستعمل الواجهة العامة فقط (`BUI.register` و`BUI.locale` و`BUI.utils` و`BUI.log`) ويكرر دالتين صغيرتين (`listen` والنص الاحتياطي). ما يُضاف للـ Global هو `BUI` فقط (مختبر). واجهات `BUI.date` و`BUI.calendar` و`BUI.datePicker` و`BUI.timePicker` وسلوكها كما نُفذت أولاً، لم تتغير.
  - **المحتوى:** Date Engine `BUI.date` (دوال خالصة؛ التاريخ تقويمي بلا زمن ولا منطقة والحساب على أيام UTC؛ ميلادي فقط)، Calendar (شهر/سنة/عقد، single/range/multiple، حدود وتواريخ معطلة بقائمة أو دالة، أحداث، ARIA Grid)، Date Picker (فوق `<input>` أصلي بقيمة `YYYY-MM-DD` أو فاصل ISO للمدى، كتابة بصيغ وتحقق وتكامل نموذج)، Time Picker (قوائم، 12/24 ساعة، خطوة، ثوانٍ، القيمة `HH:mm[:ss]` بـ 24 ساعة). Tokens `--bui-calendar-*` و`--bui-picker-*` (مشتركة) و`--bui-time-picker-*`.
  - ثلاث صفحات توثيق (`calendar.html` و`date-picker.html` و`time-picker.html`) مفعلة في `nav.js` وتحمّل ملفي الـ Extension، وصفحة اختبار يدوي `tests/manual/date-time.html` (خارج قائمة الملفات المتوقعة، السبب في ARCHITECTURE.md).
  - **اختُبر آلياً في Chromium فقط (Playwright خارج المستودع، وأُعيد كله بعد النقل إلى Extension):** Date Engine 67 فحصاً x 4 مناطق زمنية بلا فشل. Calendar 57 من 57. Date/Time Picker 92 من 92 (كتابة وحدود ونموذج وReset وFormData ومدى وأحداث وdestroy وDialog). فحوص إضافية 24 من 24 (لمس، 320px، Reduced Motion، الفتح لأعلى، Dialog وDrawer حيث Esc يغلق اللوحة فقط، عربي RTL بأرقام عربية، التسرب، Forced Colors بمحاكاة). **فحوص التحميل 16 من 16** (الـ Extension وحده، مع Core قديم، الـ Core وحده، الـ Global، وPopover وMenu وSelect تعمل كما كانت). 120 حالة Playground عشوائية بلا عدم تطابق. 256 تركيبة Overflow (4 صفحات x 8 عروض 320-1920 x ثيمان x وضعان x اتجاهان) بلا Overflow. تباين (default وocean، Light وDark، LTR وRTL): أدنى نص 5.90:1 وأدنى تعبئة محدد 6.01:1 وأدنى حد حقل 3.73:1. تسرب 60 دورة: المستمعون 433 قبل وبعد والعقد 2,711 قبل وبعد. 49 صفحة توثيق x 3 عروض (التراجع على القديمة) بلا أخطاء Console ولا 404 ولا Overflow، و`tests/manual/core.html`: 43 من 43.
  - **غير مختبر:** قارئ شاشة (NVDA وVoiceOver)، Safari وFirefox (خصوصاً `Intl.Locale.getWeekInfo` والجدول الاحتياطي)، لمس فعلي (محاكاة فقط)، Forced Colors على Windows الفعلي، Autofill، مناطق Intl أخرى غير en وar وfr.
  - **حدود معروفة:** `BUI.floating` واجهة داخلية قد تتغير قبل 1.0 (تغييرها يتطلب تحديث الـ Extension)؛ الإدخال الأصلي يُحوَّل إلى `type="text"` أثناء عمل المنتقيات؛ المدى في Calendar قد يمر على أيام معطلة (التحقق على التطبيق)؛ لا min/max للوقت؛ لا وقت مع التاريخ؛ الملفات تُسلَّم غير مضغوطة.
  - **ملفات `instructions/` المعدلة:** COMPONENTS_REGISTRY وARCHITECTURE وCORE_ASSETS وCOMPONENT_DEVELOPMENT وACCESSIBILITY وJAVASCRIPT_API وNAMING_CONVENTIONS وINTERNATIONALIZATION وROADMAP وTESTING وPROJECT_OVERVIEW.
- Task 01 (Foundation): إعادة تأسيس المشروع من الصفر.
- هيكل المستودع (`assets/`, `documentation/`, `instructions/`, `tests/`, `examples/`).
- مجلد `instructions/` بـ 20 ملفاً و3 قوالب.
- `assets/css/baset-ui.css`: Design Tokens افتراضية (Light/Dark) وBase فقط.
- `assets/js/baset-ui.js`: ملف تعليمات فقط بلا تنفيذ.
- `assets/i18n/en.json` و`ar.json`: الهيكل ومفاتيح `common` الأولية فقط.
- واجهة التوثيق: Navbar، Sidebar (قابل للطي، Mobile)، Footer، منطقة محتوى فارغة.
- `LICENSE` (MIT، مبدئي) و`.nojekyll` و`.gitignore`.

### Changed
- روابط GitHub تشير إلى المستودع الرسمي وموقع Pages الرسمي.
- إضافة مرحلة التسليم (Preview + ZIP) إلى سير العمل وقواعد الـ AI.

### Decisions
- Sidebar يُرسم من `documentation/assets/js/nav.js` لسهولة إضافة الروابط.
- لا أيقونات في Shell التوثيق الحالي (رسم CSS) لأن نظام الأيقونات غير منفذ بعد.
