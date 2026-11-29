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
