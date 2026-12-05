# خطة التطوير المستقبلية

> اقتراح قابل للتعديل. لا شيء هنا منفذ ما لم يُسجل في [COMPONENTS_REGISTRY.md](COMPONENTS_REGISTRY.md).

| المرحلة | المحتوى |
|---|---|
| **0 (منجزة): Foundation** | الهيكل، `instructions/`، Shell التوثيق |
| 1: Core Tokens | Colors/Typography/Spacing/Breakpoints الكاملة، Container/Grid/Flex، Utilities الأساسية، أول صفحات Layout/Customization |
| 2: Core JS | `BUI` Namespace، Init، Events، Config |
| 3: Systems | Theme Manager + أول Theme إضافي، Locale Manager، قرار تقنية الأيقونات وأول مجموعة |
| 4: Playground Framework | إطار Customize المشترك + قالب صفحة التوثيق |
| 5: Basic Components | Button, Alert, Badge, Card, Close Button, Avatar, Progress, List Group |
| 6: Forms | Form Controls, Input, Checkbox, Radio, Switch, Select |
| 7: Overlays/Navigation | Dialog, Drawer, Popover, Menu, Toast, Accordion, Pagination, Carousel |
| 8: Extensions | DataTable, Charts, Calendar, Maps, Date/Time Pickers |
| 9: Quality | Accessibility audit، اختبارات آلية (بموافقة)، أداء |
| 10: Release | `v1.0.0`، توثيق كامل، أمثلة في `examples/` |

## قرارات مفتوحة تحتاج حسماً
1. ~~تقنية الأيقونات ومصدر التصميمات~~: حُسم في Task 07 (Phosphor + SVG Mask)، انظر [ICONS_SYSTEM.md](ICONS_SYSTEM.md).
2. أداة الاختبار الآلي وأداة الضغط (Dependencies).
3. قالب صفحات التوثيق المشترك (بدون Build).
4. تأكيد الترخيص MIT.

## اقتراحات خارج نطاق Task 17 (Select)
- Virtual List حقيقية لقوائم عشرات الآلاف (الرسم الحالي تدريجي بلا إزالة عناصر)، وCreate Option وTemplates وحد الاختيارات (Task 25).
- Remote: ترويسات مخصصة ودالة جلب بديلة (`fetcher`) وأسماء معاملات قابلة للضبط وحد أدنى لعدد الحروف (`minChars`).
- أزرار حذف Tag والمسح قابلة للوصول بالكيبورد (تتطلب إعادة تصميم الـ combobox).

## اقتراحات خارج نطاق Task 18 (Accordion وPagination)
- Pagination: القفز بالنقر على القطع (`...`)، ومحدد حجم الصفحة، ونقطة تحويل مضغوط أخرى غير 576px (`collapse-md`)، وإنتقال التركيز إلى المحتوى المتغير كخيار.
- Accordion: `hidden="until-found"` (البحث في الصفحة يفتح اللوحة) وأيقونة المؤشر في بداية الرأس أو بديلة (زائد/ناقص)، وربط الحالة بـ `location.hash`.
- توحيد مسارات الأيقونات المكررة في CSS الـ Core (Select وAccordion وPagination) مع الـ Extension بأداة التوليد بدل النسخ اليدوي.

## اقتراحات خارج نطاق Task 19 (Carousel)
- Loop بالنسخ المكررة (حركة لا تمر على كل الشرائح) مع معالجة ARIA والتركيز، وتحريك Autoplay بعدد صفحات (`step`) بدل الموضع الواحد، ومؤشرات بصفحات لا بمواضع عند `perView` > 1.
- أحداث `beforeslide` (قابلة للإلغاء) وحدث `slid` عند انتهاء الحركة، وربط الفهرس بـ `location.hash`، وإيقاف Autoplay خارج الشاشة بـ `IntersectionObserver`.
- أيقونتا play وpause في مجموعة الأيقونات الرسمية (6 أوزان) لتحل محل المسارين المضمنين في CSS الـ Extension (يتطلب `tools/build-icons.js` وإعادة توليد ملف الأيقونات).
- Lightbox وThumbnails Gallery (مستبعدان صراحة في المهمة)، وAutoHeight (ارتفاع الشريحة الحالية بدل أطولها)، وضوابط فوق الشرائح (Overlay) كخيار تخطيط.

## اقتراحات خارج نطاق Task 20 (Calendar وDate Picker وTime Picker)
- **التقويم الهجري** (وأنظمة تقويم أخرى): قرار يُطرح على المالك قبل أي تنفيذ (يؤثر على المحرك والقيمة والعرض والتحليل).
- Date و Time معاً (`datetime-local`) في حقل واحد، وmin/max للوقت، وتعطيل أوقات بعينها، وأدوات مدى جاهزة (اليوم/هذا الأسبوع/آخر 7 أيام)، وعرض شهرين متجاورين للمدى.
- Scheduler كامل (Drag & Drop وRecurrence) وأحداث بتفاصيل (مستبعد صراحة).
- حقلان مخفيان للمدى (`name_start` و`name_end`) كبديل لفاصل ISO في حقل واحد.
- التحقق من `Intl.Locale.getWeekInfo` في Safari وFirefox، واستبدال الجدول الاحتياطي لأول يوم الأسبوع إن لزم.
- تثبيت عقد `BUI.floating` (الآن داخلي قد يتغير قبل 1.0) ووثيقته قبل الإصدار الأول، وقرار هل تصدّر بقية بنية الـ Core الداخلية (`BUI.position` معلنة، و`selectText`/`listen` منسوختان في كل Extension).
- تقسيم Extension التواريخ إلى ملفات أصغر (المحرك وCalendar وحده، والمنتقيان) لمن يحتاج التقويم فقط.
- ربط حالة Calendar بـ `location.hash`، وإظهار عدد الأيام المختارة في المدى، وحد أقصى لعدد التواريخ في الاختيار المتعدد.
- إعلان للقارئ عند النص غير المثبّت الذي يضيعه فتح اللوحة، وفحص حقيقي بقارئ شاشة.

## اقتراحات خارج نطاق Task 21 (DataTable)
- Export (CSV/Excel) وInline Editing وRow Grouping وVirtual Scrolling (مستبعدة صراحة) وSticky لعمود أول (يتطلب تثبيتاً أفقياً).
- فرز متعدد الأعمدة، وفلاتر لكل عمود، وSelect All لكل الصفحات (وضع Remote يحتاج عقداً للخادم)، وإبقاء الحالة (بحث/فرز/صفحة) في `location.hash` أو `localStorage`.
- Stacked Cards كخيار Responsive (يتطلب حلاً بديلاً لأزرار الفرز ولـ Select All).
- حقول رأس متعددة الصفوف (`colspan`) وتذييل `tfoot` للمجاميع، وصيغ جلب بديلة (`fetcher` وأسماء معاملات قابلة للضبط وترويسات)، وتحديث تلقائي (polling).
- فحص حقيقي بقارئ شاشة (إعلانات منطقة الحالة وعدد الصفوف المعروض مقابل الكلي).

## اقتراحات خارج نطاق Task 22 (Charts)
- أنواع إضافية (Radar وScatter وCombo خط+أعمدة وHeatmap) وتصدير صور (PNG/SVG) — مستبعدة صراحة في المهمة.
- Tooltip مشترك بين المخططات، وتحديد منطقة (Brush/Zoom)، ومحور قيم ثانٍ، وخط مرجعي (Threshold)، وتسميات قيم مباشرة على الأعمدة وعلى شرائح الدائرة (تحل اعتماد الشرائح على اللون وحده داخل الرسم).
- نماذج Stacked للمساحة بقيم سالبة، وإيقاف الفئات الكثيرة (Downsampling) لأكثر من آلاف النقاط، وتنقل بالكيبورد بقفزات (PageUp/PageDown) للفئات الكثيرة.
- نمط خطوط متقطعة لكل سلسلة كإشارة ثانية غير اللون، وتبديل `animate` لكل سلسلة.
- اختبار بقارئ شاشة حقيقي (إعلان `role=status` ومجموعة المخطط) وSafari وFirefox، وفحص Forced Colors على Windows الفعلي.
- لونان إضافيان في الـ Core (بنفسجي وتيل) بدل القيمتين الخام في الـ Extension، إن رُئي لهما استعمال في مكونات أخرى.

## اقتراحات خارج نطاق Task 23 (Maps)
- Routing وGeocoding وأدوات الرسم (مستبعدة صراحة في المهمة)، وتجميع العلامات الكثيرة (Clustering)، وخطوط ومضلعات ودوائر، وطبقات متعددة بتبديل (Layers)، وGeoJSON.
- Scanner/تحديد موقع المستخدم (`navigator.geolocation`): يحتاج صلاحية وHTTPS وقراراً بالخصوصية قبل أي تنفيذ.
- **خادم بلاطات أو مزود موصى به للإنتاج:** قرار للمالك خارج المكتبة (البلاطات العامة لـ OSM ليست خدمة إنتاج). وبدائل أخف أو متجهة (MapLibre) تحتاج موافقة على الاعتماد والمزود.
- بلاطات Offline أو تخزين البلاطات: **مستبعد بحكم سياسة OSM** لبلاطاتها العامة؛ يُبحث فقط مع مزود يسمح به.
- فحص حقيقي بقارئ شاشة (قراءة العلامات والـ Popup ومنطقة الحالة وقائمة الأماكن)، واختبار مع بلاطات OSM الحية من شبكة تصل إليها (قبول الـ Referer، الحدود)، وSafari وFirefox.
- ضغط اللمس: وضع "إصبعان للتحريك" (Gesture Handling) كخيار لتفادي حجز التمرير، وتتبع تغير `prefers-reduced-motion` أثناء العمل (يُقرأ الآن عند الإنشاء فقط).
- ترقية Leaflet (1.9.4 الآن) وتتبع تحديثاته الأمنية، وتصغير ملفات الـ Extension بأداة بعد موافقة.
- نصوص أزرار Leaflet الأخرى إن أضيفت (طبقات، وصول) تحتاج مفاتيح i18n؛ ونص "Leaflet" في الإشارة ثابت.

