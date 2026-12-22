# المعمارية العامة

## هيكل المستودع

```text
Baset-UI/
├── index.html              واجهة موقع التوثيق (في الجذر لـ GitHub Pages)
├── README.md  CHANGELOG.md  CONTRIBUTING.md  LICENSE  .nojekyll
├── assets/                 ملفات المكتبة نفسها (ما يستخدمه المستخدم النهائي)
│   ├── css/baset-ui.css    الملف الأساسي
│   ├── css/extensions/     مكونات كبيرة مستقلة
│   ├── css/themes/         Themes
│   ├── js/baset-ui.js      الملف الأساسي
│   ├── js/extensions/      مكونات كبيرة مستقلة
│   ├── i18n/               ملفات الترجمة JSON
│   ├── icons/  fonts/  images/  sounds/
├── documentation/          صفحات التوثيق وملفات موقع التوثيق فقط
│   ├── getting-started/ layout/ customization/ components/ utilities/
│   ├── javascript/ extensions/ accessibility/ advanced/ development/ examples/
│   └── assets/{css,js,images}   ملفات واجهة التوثيق (ليست جزءاً من المكتبة)
├── instructions/           المرجع الأساسي للتطوير (templates/ تضم قوالب المهام وقالب صفحة التوثيق)
├── tests/                  الاختبارات (manual/{component}.html: صفحات اختبار يدوي تعمل بلا Build)
└── examples/               أمثلة تطبيقية مستقلة
```

## قواعد الفصل
1. `assets/` = المكتبة. أي شيء يحتاجه المستخدم النهائي. لا يعتمد أبداً على `documentation/`.
2. `documentation/assets/` = واجهة موقع التوثيق فقط. يستخدم Classes بالبادئة `bui-docs-*` وهي **ليست** جزءاً من API المكتبة.
3. `instructions/` لا توضع داخل `documentation/`.
4. لا تُنشأ مجلدات/ملفات جديدة دون سبب معماري موثق هنا.
5. المجلدات الفارغة تحتوي `.gitkeep` حتى أول استخدام.

## اتجاه الاعتماد
`documentation/*` يعتمد على `assets/*`، وليس العكس. Extensions تعتمد على Core، والعكس ممنوع (Core لا يعرف أسماء الـ Extensions).

## نشر GitHub Pages
- المستودع: https://github.com/AbdulbasetRS/Baset-UI
- الموقع: https://abdulbasetrs.github.io/Baset-UI/ (مسار فرعي `/Baset-UI/`، لذلك المسارات المطلقة التي تبدأ بـ `/` ممنوعة).
الجذر هو مصدر النشر. المسارات **نسبية** دائماً (`assets/...`) وليست مطلقة (`/assets/...`) لأن الموقع قد يُخدَّم من مسار فرعي. ملف `.nojekyll` موجود لتعطيل Jekyll.

## صفحات التوثيق
القالب الرسمي: [templates/DOC_PAGE_TEMPLATE.html](templates/DOC_PAGE_TEMPLATE.html). عقد العناصر (Example/Code/Callout/Tables/Anchors) في [COMPONENT_DOCUMENTATION.md](COMPONENT_DOCUMENTATION.md).

### مكان كل قسم من الـ Sidebar
المجلد يطابق قسم الـ Sidebar، واسم الملف هو عنوان العنصر بصيغة kebab-case (`Button Group` ← `button-group.html`، `Date Picker` ← `date-picker.html`).

| قسم الـ Sidebar | المجلد |
|---|---|
| Get Started | `documentation/getting-started/` |
| Layout | `documentation/layout/` |
| Customization | `documentation/customization/` |
| Components | `documentation/components/` |
| Forms | `documentation/components/` |
| Data Display | `documentation/components/` |
| Media | `documentation/components/` |
| Utilities | `documentation/utilities/` |
| JavaScript | `documentation/javascript/` |
| Extensions | `documentation/extensions/` |
| Accessibility | `documentation/accessibility/` |
| Advanced | `documentation/advanced/` |
| Development | `documentation/development/` |

- **Forms وData Display داخل `components/`** لأنها مكونات من نفس النوع (نفس الأقسام الثمانية)، فلا يلزم مجلد لكل قسم، وتبقى المجلدات قليلة. التمييز بين الأقسام يتم في `nav.js` فقط.
- **المجلدات الأربعة الجديدة** (`javascript/`, `accessibility/`, `advanced/`, `development/`) أُضيفت لأن هذه الأقسام موجودة في الـ Sidebar ولم يكن لها مكان؛ وكل مجلد يحتوي `.gitkeep` حتى أول صفحة (القاعدة 5). `examples/` لا قسم له في الـ Sidebar وبقي كما هو.
- **عمق كل صفحة ثابت (2):** `documentation/{folder}/{name}.html`، لذلك قيمة `data-root` لكل صفحة توثيق هي دائماً `../../`. تُسمح أعماق أخرى (مثلاً `../../../`) بتغيير `data-root` وروابط الملفات معاً فقط.

### صفحات JavaScript واختبار Core (Task 05)
- `documentation/javascript/{introduction,initialization,events,api-reference}.html`: قسم JavaScript في الـ Sidebar، بالقالب نفسه وبعمق مجلدين (`data-root="../../"`).
- `tests/manual/core.html`: صفحة اختبار ذاتية التشغيل للـ Core (تُنشئ مكونات تجريبية داخل الصفحة فقط ولا تُشحن مع المكتبة). السبب: `TESTING.md` يحدد `tests/manual/{component}.html` للاختبار اليدوي دون أداة أو Dependency.

### الثيمات واللغات واختبار المفاتيح (Task 06)
- `assets/css/themes/ocean.css`، و`assets/i18n/fr.json`: داخل مجلدين موجودين في الهيكل (`css/themes/` و`i18n/`)، وأُزيل `.gitkeep` من `css/themes/` لأنه لم يعد فارغاً.
- `tests/i18n-keys.js`: سكريبت Node بلا Dependencies (`node tests/i18n-keys.js`). السبب: `TESTING.md` يطلب اختبار تطابق i18n، و`tests/` هو مكان الاختبارات الآلية، والمهمة سمّت `tests/i18n-keys.*` صراحة. ملف واحد مستقل، لا يحمّل شيئاً من المكتبة.
- صفحات التوثيق الأربع: `documentation/customization/{themes,dark-mode}.html` و`documentation/advanced/{rtl-ltr,internationalization}.html`، وأُزيل `.gitkeep` من `advanced/` لأنه لم يعد فارغاً. اسم `rtl-ltr.html` من قاعدة kebab-case لعنصر Sidebar `RTL & LTR`.
- **كل صفحة توثيق (وقالبها و`index.html`) تربط `assets/css/themes/ocean.css` وتحمل Snippet منع الوميض بمفتاحي `bui-theme` و`bui-mode`** (بدل `bui-docs-mode` القديم). السبب: مبدّل الثيم/الوضع في Navbar صار يعتمد على `BUI.theme`، فلو بقي Snippet القديم لقرأ مفتاحاً لم يعد يُكتب وعاد الوميض. المفتاح `bui-docs-dir` (اتجاه Navbar) docs-only ويقرؤه نفس Snippet.
- `docs.js`: عناصر القيم الحية (`data-docs-token` وصفوف التباين) تقرأ الآن من Probes تحمل `data-bui-mode` و`data-bui-theme` معاً، وتُعاد عند `bui:theme:change`، وتقبل `data-docs-theme` لثيم صريح.

### الأيقونات والأداة (Task 07)
- `assets/icons/{thin,light,regular,solid,bold,duotone}/{name}.svg` و`assets/icons/icons.json` (قائمة الأيقونات): داخل `assets/icons/` الموجود في الهيكل، وأُزيل `.gitkeep` منه ومن `assets/css/extensions/` لأنهما لم يعودا فارغين.
- `assets/css/extensions/baset-ui-icons.css`: Extension بحسب [CORE_ASSETS.md](CORE_ASSETS.md) (مولَّد).
- `tools/build-icons.js`: **مجلد جديد `tools/`** لأدوات المطور الخالية من Dependencies. السبب: ICONS_SYSTEM.md يطلب إجراء موثقاً لإضافة أيقونة، وتوليد ملف CSS من مئات الـ SVG يدوياً غير عملي؛ `tests/` للاختبارات فقط، و`assets/` لما يستخدمه المستخدم النهائي، فالأداة لا تنتمي لأي منهما. لا يعتمد عليه تشغيل المكتبة ولا الموقع.
- `documentation/assets/js/icons-data.js`: بيانات الكتالوج (مولَّد، docs فقط، مثل `nav.js`). السبب: الصفحة يجب أن تعمل من `file://` فلا يصلح `fetch` لـ JSON.
- `documentation/advanced/icons.html` (مفعلة في `nav.js`). `THIRD_PARTY.md` في الجذر (إسناد وترخيص Phosphor).

### إطار Playground (Task 08)
- `documentation/assets/js/playground.js` و`documentation/assets/css/playground.css`: إطار docs-only (الملفان من قائمة المهمة) بلا Dependencies. تحمّلهما صفحات Components التي فيها Playground فقط، ولا يضافان إلى `DOC_PAGE_TEMPLATE.html` كي لا تطلبهما كل صفحة. متغير عام وحيد: `BUI_DOCS_PLAYGROUND`.
- **تعديل `docs.js` (خارج قائمة الملفات المتوقعة، 6 أسطر):** يعرّض `window.BUI_DOCS_HELPERS = { highlight, copyText }`. السبب: Code Output يتغير عند كل خيار، ويجب أن يُلوَّن وينسخ بنفس سلوك بقية الكتل. البديل (مُلوّن ونسخ ثانٍ داخل `playground.js`) يكرر نحو 150 سطراً ويفترق عن `docs.js` مع الوقت. الإطار يعمل بدونه بتدهور لطيف (كود غير ملون، ونسخ عبر Clipboard API).
- المعاينة حاوية وليست `iframe` (قرار المهمة): قيدها (Media Queries تتبع الـ Viewport) موثق في [CUSTOMIZATION_AND_PLAYGROUND.md](CUSTOMIZATION_AND_PLAYGROUND.md).

### Button وButton Group وClose Button (Task 09)
- الكود داخل `assets/css/baset-ui.css` (قسم 6 من [CORE_ASSETS.md](CORE_ASSETS.md))، بلا ملف CSS أو JS جديد في `assets/`. ثلاث صفحات في `documentation/components/` (`button.html` و`button-group.html` و`close-button.html`) مفعلة في `nav.js`. لا مجلدات جديدة.
- **ملف جديد: `tests/manual/button.html`** (خارج قائمة ملفات المهمة). السبب: [TESTING.md](TESTING.md) يطلب Checklist اختبار يدوي لكل مكون في `tests/manual/{component}.html`، والمصفوفة الكاملة Variant x Color x Size x الحالات (ومعها المجموعات وClose Button) لا تتسع في صفحات التوثيق. ملف واحد للمكونات الثلاثة لأنها تتشارك الأصناف والـ Tokens. Fixture معلن، لا يُشحن كمكون ولا يحمّله شيء.
- **الاعتماد:** Close Button يرسم أيقونة `x` من Extension الأيقونات، لكن الاعتماد على مستوى الـ Markup (الأيقونة عنصر داخل الزر) وليس في CSS الـ Core، فيبقى اتجاه الاعتماد سليماً (Core لا يعرف الـ Extension). `[class*="bui-icon-"]` في Button محدد عام.
- صفحات المكونات الثلاث تحمّل `playground.css` و`playground.js` وأيقونات الـ Extension في `<head>` (الأيقونات لازمة لأمثلة الأزرار ذات الأيقونة).
- النمط المرجعي (Tokens والـ CSS والـ Playground Schema) في [COMPONENT_DEVELOPMENT.md](COMPONENT_DEVELOPMENT.md).

### Badge وAvatar وProgress (Task 10)
- الكود في `assets/css/baset-ui.css` (قسم 6) و`assets/js/baset-ui.js`، بلا ملف جديد في `assets/`. ثلاث صفحات في `documentation/components/` (`badge.html` و`avatar.html` و`progress.html`) مفعلة في `nav.js`.
- **JS داخل الـ Core:** `avatar` و`progress` مسجلان في `baset-ui.js` بعد `window.BUI = BUI` (قسم Components shipped with the Core)، لا في ملف Extension، لأنهما مكونان أساسيان صغيران (نحو 9.8 كيلوبايت خام معاً) ويتبعان قاعدة "Core فيه ما يحتاجه كل موقع". Badge لا JS له.
- **ملف جديد: `tests/manual/badge-avatar-progress.html`** (خارج قائمة ملفات المهمة). السبب: [TESTING.md](TESTING.md) يطلب Checklist يدوي لكل مكون في `tests/manual/{component}.html`، ومصفوفة Variant x Color x Size والحالات وحالات الاحتياط لا تتسع في صفحات التوثيق. ملف واحد للثلاثة لأنها صغيرة وتتشارك الصفحة والمبدلات. **Fixtures معلنة** في رأس الملف: صورة SVG مولدة كـ data URI، وصورة معطوبة عمداً (`data:image/png;base64,AAAA`) لاختبار الـ Fallback بلا طلب شبكة ولا 404. لا يُشحن كمكون ولا يحمّله شيء.
- صفحات التوثيق الثلاث تستخدم الـ Fixtures نفسها (صورة مولدة وصورة معطوبة) في أمثلة Avatar وPlayground، وتذكر ذلك في نص الصفحة. كود المثال المعروض يستعمل مساراً وهمياً (`img/sara.jpg`) والمعاينة تستعمل الـ data URI.
- النمط المرجعي في [COMPONENT_DEVELOPMENT.md](COMPONENT_DEVELOPMENT.md) (قسم إضافات Task 10).

### Card وList Group (Task 11)
- الكود في `assets/css/baset-ui.css` (قسم 6: Card بين Button Group وClose Button، وList Group بين Close Button وProgress) بلا ملف جديد في `assets/` وبلا JS. صفحتان في `documentation/components/` (`card.html` و`list-group.html`) مفعلتان في `nav.js`.
- **ملف جديد: `tests/manual/card-list-group.html`** (خارج قائمة ملفات المهمة). السبب: [TESTING.md](TESTING.md) يطلب Checklist يدوي لكل مكون في `tests/manual/{component}.html`، ومصفوفة Variant x Color والتخطيطات الأفقية وStretched Link مع عناصر داخلية وقوائم داخل Cards لا تتسع في صفحات التوثيق. ملف واحد للمكونين لأن قائمة داخل Card تختبرهما معاً. **Fixtures معلنة** في رأس الملف: كل النصوص والأرقام نص عينة، والوسائط SVG مضمن مولد بألوان الـ Tokens بلا ملف ولا طلب شبكة. لا يُشحن كمكون ولا يحمّله شيء.
- أمثلة التوثيق تستعمل SVG مضمناً مولداً بدل صورة، فكود المثال المعروض هو نفسه الذي يعمل (بخلاف Avatar).
- النمط المرجعي في [COMPONENT_DEVELOPMENT.md](COMPONENT_DEVELOPMENT.md) (قسم إضافات Task 11).

### Form Controls وInput وCheckbox وRadio وSwitch (Task 12)
- الكود في `assets/css/baset-ui.css` (قسم 6، بالترتيب الأبجدي) و`assets/js/baset-ui.js` (مكون `password-toggle` الاختياري في قسم Components shipped with the Core، كـ`avatar` و`progress`)، بلا ملف جديد في `assets/`. خمس صفحات في `documentation/components/` (`form-controls.html` و`input.html` و`checkbox.html` و`radio.html` و`switch.html`) مفعلة في `nav.js` تحت قسم Forms (القاعدة: Forms داخل `components/`). لا مجلدات جديدة.
- **ملف جديد: `tests/manual/forms.html`** (خارج قائمة ملفات المهمة). السبب: [TESTING.md](TESTING.md) يطلب Checklist يدوي لكل مكون في `tests/manual/{component}.html`، ومصفوفة النوع x الحجم x الحالة (والتحقق ومجموعات Input وتخطيطات Form Group وترتيب Tab) لا تتسع في صفحات التوثيق. ملف واحد للخمسة لأنها تتشارك الحالات والـ Tokens ولأن Form Group يجمعها. **Fixtures معلنة** في رأس الملف: كل النصوص والقيم نص عينة، بلا صور ولا طلبات شبكة. لا يُشحن كمكون ولا يحمّله شيء.
- المكونات الثلاثة (Checkbox وRadio وSwitch) تشترك في كتلة قواعد واحدة معلنة داخل قسم Checkbox (Selectors مشتركة)، ويضيف Radio وSwitch بعدها ما يخصه فقط. هذا استثناء من "قسم لكل مكون" لأن تكرار الأحجام والـ Label وhover وdisabled والتحقق ثلاث مرات يفرّق الثلاثة مع الوقت.
- صفحات المكونات الخمس تحمّل `playground.css` و`playground.js` وأيقونات الـ Extension في `<head>` (الأيقونات لأمثلة Input Group ومساعد كلمة المرور).
- النمط المرجعي في [COMPONENT_DEVELOPMENT.md](COMPONENT_DEVELOPMENT.md) (قسم إضافات Task 12).

### Dialog وDrawer وOverlay Manager (Task 13)
- الكود في `assets/css/baset-ui.css` (قسم 6: Dialog وDrawer بين Close Button وForm Controls، مع Tokens `--bui-overlay-*` و`--bui-dialog-*` و`--bui-drawer-*` في الطبقة 3) و`assets/js/baset-ui.js` (Overlay Manager قبل `window.BUI = BUI`، والمكونان `dialog` و`drawer` مسجلان بعد `password-toggle`). لا ملف جديد في `assets/`. صفحتان في `documentation/components/` (`dialog.html` و`drawer.html`) مفعلتان في `nav.js`. مفتاح i18n جديد `overlay.loadError`.
- **ملفان جديدان (خارج قائمة ملفات المهمة):** `tests/manual/overlays.html` (السبب: [TESTING.md](TESTING.md) يطلب Checklist يدوي لكل مكون، ومصفوفة الأحجام والأنماط والتداخل والمحتوى الديناميكي لا تتسع في صفحات التوثيق؛ ملف واحد للمكونين لأن Drawer يُفتح فوق Dialog وبالعكس) و`tests/manual/fixtures/overlay-content.html` (**مجلد جديد `tests/manual/fixtures/`**: مقطع HTML صغير بلا ملف CSS أو JS، يلزم لاختبار خيار `url` فعلياً، لأن `fetch` يحتاج عنواناً حقيقياً من نفس الأصل. Fixture معلن، لا يُشحن كمكون ولا يحمّله شيء سوى الصفحة اليدوية). **Fixtures معلنة** في رأس الصفحة: كل النصوص نص عينة.
- **القرار: `<dialog>` الأصلي مقابل التنفيذ المخصص** موثق مع الأدلة في [COMPONENT_DEVELOPMENT.md](COMPONENT_DEVELOPMENT.md) (قسم إضافات Task 13).

### ترقية كتالوج الأيقونات وShell التوثيق (Task 14)
- لا ملفات ولا مجلدات جديدة. التعديل في `documentation/advanced/icons.html` و`documentation/assets/css/docs.css` و`documentation/assets/js/docs.js` و`index.html` وقالب الصفحة.
- **تعديل خارج قائمة الملفات المتوقعة (سببه معماري):** أُضيف `<link>` لـ `assets/css/extensions/baset-ui-icons.css` إلى `<head>` **كل** صفحة توثيق (21 صفحة كانت تفتقده، والبقية تحمّله أصلاً). السبب: الـ Shell يُبنى في كل صفحة ويرسم الآن أيقونات المكتبة، والقاعدة الموثقة أدناه تقضي بأن روابط CSS تُكتب في الصفحة نفسها لأنها تُحمَّل قبل أي JavaScript (حقنها من `docs.js` يسبب وميضاً بلا أيقونات). ثمنه: نحو 28.5KB مضغوطة (149,674 خام) تُحمَّل في كل صفحة توثيق وتُخزَّن مؤقتاً بعد الأولى.
- **الأيقونات:** زر القائمة `bui-icon-regular bui-icon-list` وأيقونة `bui-icon-regular bui-icon-x` في الزر نفسه تتبدلان بـ CSS من `aria-expanded` (الاسم ثابت `Toggle navigation`)، وسهم الأقسام `bui-icon-bold bui-icon-caret-down` يدور 180 درجة بـ CSS عند `aria-expanded="true"`. الأيقونات غير اتجاهية فلا `bui-icon-flip-rtl`. لا زر إغلاق منفصل في الـ Sidebar: أيقونة `x` في زر القائمة نفسه هي الإغلاق (هذا هو تفسير "إغلاق الـ Sidebar" في المهمة).
- **أزرار Navbar:** `bui-btn bui-btn--outline bui-btn--secondary bui-btn--sm` (والتبديل بـ `bui-btn--icon bui-btn--ghost` للقائمة). **قرار:** Button المكتبة لا يملك حالة `aria-pressed`، ولا يجوز تغيير API المكونات في هذه المهمة، فيبدّل `docs.js` الفئة `bui-btn--outline` (غير مضغوط) إلى Variant solid (مضغوط) مع `aria-pressed` للتقنيات المساعدة. حشوة أفقية أضيق تحت SM بإعادة تعريف `--bui-btn-padding-x-sm` على حاوية الـ Navbar (Token عام) لاتساع الصف عند 320px.
- **الكتالوج:** تفاصيل الأيقونة في `<dialog class="bui-dialog" data-bui-dialog>` بدل `<dialog>` الأصلي المنسق بـ `bui-docs-icon-dialog` (حُذفت قواعده). `data-bui-focus` يضع التركيز الأولي على الوزن المحدد (كان زر Close)، وزر الفتح يمرَّر لـ `open()` فيعاد إليه التركيز. أزرار الحوار والـ Checkbox والـ Radio وحقل البحث والتسمية من المكتبة؛ كل وزن بطاقة فيها Radio مرئي بدل Input مخفي. **القائمتان المنسدلتان تبقيان `<select>` أصلية بـ `bui-docs-select`** لأن Select (Task 17) غير منفذ، ولا يجوز تنفيذه هنا.
- **ما بقي docs-only بقرار (خارج نطاق المهمة):** `bui-docs-btn` في أزرار Copy داخل Code Blocks (`docs.js`) وفي عناصر Playground (`playground.js` و`playground.css`) وأمثلة صفحات Themes وDark Mode وRTL & LTR وInternationalization. ترقيتها تحتاج موافقة لأنها تغيّر ملفات خارج القائمة.

### Alert وToast (Task 15)
- الكود في `assets/css/baset-ui.css` (قسم 6: Alert قبل Avatar، وToast بعد Switch، مع Tokens `--bui-alert-*` و`--bui-toast-*` في الطبقة 3) و`assets/js/baset-ui.js` (مكون `alert` والمعالج المفوض لـ `data-bui-dismiss="alert"` وToast Manager بعد تسجيل `dialog`/`drawer`، وخيار `toast` في `BUI.config`، وخطاف `overlayChanged` في Overlay Manager). بلا ملف جديد في `assets/`. صفحتان في `documentation/components/` (`alert.html` و`toast.html`) مفعلتان في `nav.js` (Toast أضيف بعد List Group). مفاتيح i18n جديدة: `alert.type*` و`toast.region`. **قرار Core لا Extension:** انظر [CORE_ASSETS.md](CORE_ASSETS.md).
- **ملف جديد: `tests/manual/alert-toast.html`** (خارج قائمة ملفات المهمة). السبب: [TESTING.md](TESTING.md) يطلب Checklist يدوي لكل مكون، ومصفوفة ألوان Alert (عادي ومع إغلاق وإجراءات) وتشغيل Toast لكل نوع وموضع وللطابور وللتحديث وفوق Dialog وDrawer متداخلين لا تتسع في صفحات التوثيق. ملف واحد للمكونين لأن Toast هو Alert في حاوية عائمة. **Fixtures معلنة** في رأسه: كل النصوص نص عينة، بلا صور ولا طلبات شبكة. لا يُشحن كمكون ولا يحمّله شيء.
- **تعديل خارج قائمة الملفات المتوقعة (سببه معماري):** (1) `documentation/assets/css/docs.css` (قاعدة واحدة تعيد هامش عنوان Alert إلى صفر داخل `.bui-docs-content`، لأن قاعدة `p` في التوثيق أقوى من قاعدة المكتبة وتشوّه المعاينات، docs فقط). (2) `documentation/javascript/introduction.html` (جدول `BUI.config` يضم `toast` وتصحيح جملة قديمة). (3) `documentation/components/dialog.html` و`drawer.html` (صف `data-bui-dismiss` يذكر تقييد القيمة، وفقرة الـ Toast في Overlay Manager).
- **تعديل سلوك مكون منفذ:** Dialog وDrawer يغلقان بـ `data-bui-dismiss` الفارغ (أو باسم نوعهما) فقط. السبب وتفاصيل القيم في [NAMING_CONVENTIONS.md](NAMING_CONVENTIONS.md) و[JAVASCRIPT_API.md](JAVASCRIPT_API.md).
- النمط المرجعي (مقاس Top Layer، الحد والطابور، المؤقت، i18n الاحتياطي، Playground لمكون مدير) في [COMPONENT_DEVELOPMENT.md](COMPONENT_DEVELOPMENT.md) (قسم إضافات Task 15).

### Positioning Engine وPopover وMenu (Task 16)
- الكود في `assets/css/baset-ui.css` (قسم 6: Menu وPopover بين List Group وProgress، مع Tokens `--bui-popover-*` و`--bui-menu-*` في الطبقة 3) و`assets/js/baset-ui.js` (المحرك `BUI.position` وبنية الطبقات العائمة المشتركة ثم المكونان `popover` و`menu`، بعد Toast Manager). بلا ملف جديد في `assets/`. صفحتان في `documentation/components/` (`popover.html` و`menu.html`) مفعلتان في `nav.js`. لا مجلدات جديدة ولا مفاتيح i18n.
- **ملف جديد: `tests/manual/popover-menu.html`** (خارج قائمة ملفات المهمة). السبب: [TESTING.md](TESTING.md) يطلب Checklist يدوي لكل مكون في `tests/manual/{component}.html`، ومصفوفة الـ Placements الاثني عشر والمرتكزات في زوايا الشاشة وحاويات التمرير والمرتكز الثابت وDialog وDrawer وقائمة بـ 40 عنصراً والقائمة الأفقية ومعاينة المحرك الخام لا تتسع في صفحات التوثيق. ملف واحد للمكونين والمحرك لأن الثلاثة تشترك في المصفوفة (Menu داخل Popover أيضاً). **Fixtures معلنة** في رأسه: كل النصوص نص عينة. لا يُشحن كمكون ولا يحمّله شيء.
- القرارات في [COMPONENT_DEVELOPMENT.md](COMPONENT_DEVELOPMENT.md) (قسم إضافات Task 16).

### Select (Task 17)
- الكود في `assets/css/baset-ui.css` (قسم 6 بين Radio وSwitch) و`assets/js/baset-ui.js` (المكون `select` بعد `menu`). بلا ملف جديد في `assets/`. صفحة واحدة `documentation/components/select.html` (قسم Forms، مفعلة في `nav.js`). مفاتيح i18n `select.*` (8).
- **مجلد جديد: `documentation/assets/data/`** وفيه `select-countries.json` (**Fixture معلن**: 250 دولة، `{ value: رمز ISO، label: الاسم الإنجليزي }`، مولد بـ `Intl.DisplayNames` في Node واستُبعدت الرموز القديمة والمحجوزة). السبب: مثال Remote يحتاج بيانات حقيقية للتصفح والبحث، والمهمة سمّت `documentation/assets/data/*.json` صراحة. الموقع ساكن بلا خادم، فالصفحة تحمل سكربتاً (يُعلن في نصها) يجيب عن `fetch('api/countries')` بتقطيع الملف حسب `page` و`perPage` و`search` بعد تأخير؛ هو أداة توثيق ولا يُشحن مع المكتبة. الملف docs فقط ولا يعتمد عليه شيء في `assets/`.
- **ملف جديد: `tests/manual/select.html`** (خارج قائمة ملفات المهمة). السبب: [TESTING.md](TESTING.md) يطلب Checklist يدوي لكل مكون، والمصفوفة (الأوضاع والأحجام والتحقق والنموذج وReset وDialog والـ Flip والـ Remote بمفاتيح التأخير والفشل والفراغ وقوائم 1,000 و5,000 و10,000 خيار) لا تتسع في صفحة التوثيق. **Fixtures معلنة** في رأس الملف (نصوص عينة، وملف الدول نفسه، وقائمة مولدة "Item N" للأداء). لا يُشحن كمكون ولا يحمّله شيء.
- النمط المرجعي في [COMPONENT_DEVELOPMENT.md](COMPONENT_DEVELOPMENT.md) (قسم إضافات Task 17).

### Accordion وPagination (Task 18)
- الكود في `assets/css/baset-ui.css` (قسم 6: Accordion قبل Alert، وPagination قبل Progress، مع Tokens `--bui-accordion-*` و`--bui-pagination-*` في الطبقة 3) و`assets/js/baset-ui.js` (الدالة الخالصة `BUI.paginate` والمكونان `pagination` و`accordion` قبل التهيئة التلقائية، أي بعد `select`). بلا ملف جديد في `assets/` وبلا مجلدات جديدة. صفحتان في `documentation/components/` (`accordion.html` و`pagination.html`) مفعلتان في `nav.js`. مفاتيح i18n `pagination.*` (5). **قرار Core لا Extension:** انظر [CORE_ASSETS.md](CORE_ASSETS.md).
- **ملف جديد: `tests/manual/accordion-pagination.html`** (خارج قائمة ملفات المهمة). السبب: [TESTING.md](TESTING.md) يطلب Checklist يدوي لكل مكون في `tests/manual/{component}.html`، والمصفوفة (Single وMultiple وFlush والمعطل والمتداخل والعناوين الطويلة ولوحة بمحتوى قابل للتركيز وأزرار API وسجل الأحداث، وكل أحجام Pagination ومحاذاتها وCSS فقط وCollapse وإجمالي كبير وفارغ وقائمة موصولة بـ `onChange` وأزرار API ومبدل اللغة، ومخرجات `BUI.paginate` للحالات الحدية) لا تتسع في صفحة التوثيق. ملف واحد للمكونين لأنهما صغيران ويتشاركان الصفحة والمبدلات. **Fixtures معلنة** في رأسه: كل النصوص والأرقام نص عينة، وعناصر القائمة الـ95 مولدة بالسكربت، ومعجما ar وfr للتبديل مسجلان داخل الصفحة بـ `BUI.locale.register`. لا يُشحن كمكون ولا يحمّله شيء.
- أمثلة صفحة Pagination تحتوي Fixture معلناً أيضاً: 95 عنصراً مولداً بالسكربت داخل الصفحة (يُذكر في نصها).
- النمط المرجعي في [COMPONENT_DEVELOPMENT.md](COMPONENT_DEVELOPMENT.md) (قسم إضافات Task 18).

### Carousel (Task 19)
- **ملفان جديدان في مجلدي الـ Extensions الموجودين:** `assets/js/extensions/baset-ui-carousel.js` و`assets/css/extensions/baset-ui-carousel.css` (أول Extension بـ JavaScript، وأُزيل `.gitkeep` من `assets/js/extensions/` لأنه لم يعد فارغاً). القرار Extension لا Core في [CORE_ASSETS.md](CORE_ASSETS.md). لا تعديل على `baset-ui.js` ولا `baset-ui.css`.
- صفحة واحدة `documentation/components/carousel.html` مفعلة في `nav.js` (قسم Components). تحمّل الصفحة ملفي الـ Extension في `<head>` وآخر `<body>`.
- **ملف جديد: `tests/manual/carousel.html`** (خارج قائمة ملفات المهمة). السبب: [TESTING.md](TESTING.md) يطلب Checklist يدوي لكل مكون في `tests/manual/{component}.html`، والمصفوفة (Slide وFade وLoop وAutoplay وعدة شرائح بحسب العرض وشريحة واحدة وتداخل وحقول وروابط داخل الشرائح وأزرار API مع سجل أحداث وإضافة/حذف شرائح وعدد كبير) لا تتسع في صفحة التوثيق. **Fixtures معلنة** في رأسه: كل النصوص نص عينة والشرائح Cards بلا صور ولا طلبات شبكة (تبديل اللغة يقرأ ملفي ar وfr فيحتاج http). لا يُشحن كمكون ولا يحمّله شيء.
- أمثلة صفحة التوثيق شرائح Card بنص عينة، وكتل الكود فيها صريحة (Markup الكاتب فقط) لأن `docs.js` يولد الكود من DOM بعد التهيئة فكان سيعرض الضوابط المولدة.
- النمط المرجعي في [COMPONENT_DEVELOPMENT.md](COMPONENT_DEVELOPMENT.md) (قسم إضافات Task 19).

### Date Engine وCalendar وDate Picker وTime Picker (Task 20)
- **Extension واحد في مجلدي الـ Extensions الموجودين:** `assets/js/extensions/baset-ui-datetime.js` (107,426 بايت خام، 24,243 gzip) و`assets/css/extensions/baset-ui-datetime.css` (24,811 خام، 5,255 gzip)، بنفس نمط Carousel: يُحمَّلان بعد `baset-ui.js` و`baset-ui.css`، ويسجل المكونات `calendar` و`date-picker` و`time-picker` بـ `BUI.register` ويضيف `BUI.date`، ويستعمل الواجهة العامة فقط. القرار والأرقام في [CORE_ASSETS.md](CORE_ASSETS.md) (قرار المالك النهائي: Extension، بعد أن نُفذت المهمة أولاً في الـ Core). **التعديل الوحيد على الـ Core:** `baset-ui.js` يصدّر الطبقة العائمة كـ `BUI.floating` (3 أسطر: تعليق وسطر وفراغ، +195 بايت؛ `baset-ui.css` لم يتغير)، لأن لوحات المنتقيات تحتاجها لتعمل داخل Dialog وDrawer.
- صفحات `documentation/components/calendar.html` و`date-picker.html` و`time-picker.html` مفعلة في `nav.js` (Calendar في Data Display، والآخران في Forms؛ القاعدة: كلها داخل `components/`) وتحمّل ملفي الـ Extension. مفاتيح i18n `calendar.*` و`datePicker.*` و`timePicker.*` تبقى في ملفات اللغات الأساسية (قرار المالك). لا مجلدات جديدة.
- **ملف جديد: `tests/manual/date-time.html`** (خارج قائمة ملفات المهمة). السبب: [TESTING.md](TESTING.md) يطلب Checklist يدوي لكل مكون في `tests/manual/{component}.html`، والمصفوفة (كل أوضاع Calendar وأيام بداية الأسبوع والسنة الكبيسة وعرضا السنة والعقد، وأحجام المنتقيات وصيغها وحالاتها، ونموذج بسجل Submit/Reset، والفتح لأعلى قرب أسفل الشاشة وداخل حاوية تمرير وDialog وDrawer، ومخرجات `BUI.date` للحالات الحدية) لا تتسع في صفحات التوثيق. ملف واحد للثلاثة لأنها تتشارك المحرك والصفحة والمبدلات. **Fixtures معلنة** في رأسه: كل التواريخ والأوقات والأسماء نص عينة، بلا صور ولا طلبات شبكة (تبديل اللغة يقرأ ar.json وfr.json فيحتاج http).
- النمط المرجعي والقرارات في [COMPONENT_DEVELOPMENT.md](COMPONENT_DEVELOPMENT.md) (قسم إضافات Task 20).

### DataTable (Task 21)
- **Extension في مجلدي الـ Extensions الموجودين:** `assets/js/extensions/baset-ui-datatable.js` و`assets/css/extensions/baset-ui-datatable.css` (القرار في [CORE_ASSETS.md](CORE_ASSETS.md)). لا تعديل على `baset-ui.js` ولا `baset-ui.css`. صفحة `documentation/components/datatable.html` (قسم Data Display) مفعلة في `nav.js`، وتحمّل ملفي الـ Extension. مفاتيح i18n `datatable.*` (14). لا مجلدات جديدة.
- **ملف جديد: `tests/manual/datatable.html`** (خارج قائمة ملفات المهمة). السبب: [TESTING.md](TESTING.md) يطلب Checklist يدوي لكل مكون، والمصفوفة (جدول ثابت ببحث وتحديد وأعمدة وترتيب أولي، وجدول من `columns`/`data`، ورأس لاصق، وجدول فارغ، وقيم مختلطة بأرقام عربية وفراغات وتواريخ بـ `data-bui-value` وكلمة طويلة، وRemote بمفاتيح التأخير والفشل والفراغ، ومولد 1,000 و10,000 و50,000 صف، وأزرار API مع سجل أحداث) لا تتسع في صفحة التوثيق. **Fixtures معلنة** في رأسه: كل الأسماء والأرقام والتواريخ نص عينة مولد بالسكربت، وسكربت يستبدل `fetch` ليجيب عن `api/employees` فقط (لا خادم ولا طلبات شبكة أخرى). لا يُشحن كمكون ولا يحمّله شيء.
- **Fixture صفحة التوثيق:** 240 صفاً مولدة بالسكربت داخل الصفحة نفسها (قوائم أسماء وأقسام معلنة في النص)، وسكربت `fetch` بديل يجيب عن `api/employees` من الصفوف نفسها (توثيق فقط، كنهج Select). لا ملف بيانات جديد.
- النمط المرجعي والقرارات في [COMPONENT_DEVELOPMENT.md](COMPONENT_DEVELOPMENT.md) (قسم إضافات Task 21).

### Charts (Task 22)
- **Extension في مجلدي الـ Extensions الموجودين:** `assets/js/extensions/baset-ui-charts.js` و`assets/css/extensions/baset-ui-charts.css` (القرار في [CORE_ASSETS.md](CORE_ASSETS.md)). لا تعديل على `baset-ui.js` ولا `baset-ui.css`. صفحة `documentation/components/charts.html` (قسم Data Display) مفعلة في `nav.js`، وتحمّل ملفي الـ Extension. مفاتيح i18n `chart.*` (16). لا مجلدات جديدة.
- **ملف جديد: `tests/manual/charts.html`** (خارج قائمة ملفات المهمة). السبب: [TESTING.md](TESTING.md) يطلب Checklist يدوي لكل مكون في `tests/manual/{component}.html`، والمصفوفة (كل الأنواع وStacked والأفقي والسالب وأرقام كبيرة وكسور صغيرة وفجوات وفئة واحدة و120 فئة وتسميات طويلة وثماني وعشر سلاسل وقطعة وحيدة وبيانات فارغة وغير صالحة وmirror وnumerals، وأزرار API بسجل أحداث) لا تتسع في صفحة التوثيق. **Fixtures معلنة** في رأسه: كل التسميات والأرقام بيانات عينة يولدها سكربت الصفحة بمولد شبه عشوائي ببذرة ثابتة، بلا صور ولا طلبات شبكة (تبديل اللغة يقرأ ar.json وfr.json فيحتاج http). لا يُشحن كمكون ولا يحمّله شيء.
- **Fixture صفحة التوثيق:** بيانات عينة مكتوبة في الصفحة (أمثلة JSON ظاهرة)، وفي الـ Playground تُولَّد بمعادلة ثابتة (فلا تتغير الأرقام بين الزيارات وبين المعاينة والكود). لا ملف بيانات جديد.
- النمط المرجعي والقرارات في [COMPONENT_DEVELOPMENT.md](COMPONENT_DEVELOPMENT.md) (قسم إضافات Task 22).

### Maps (Task 23)
- **Extension في مجلدي الـ Extensions الموجودين:** `assets/js/extensions/baset-ui-maps.js` و`assets/css/extensions/baset-ui-maps.css` (القرار في [CORE_ASSETS.md](CORE_ASSETS.md)). لا تعديل على `baset-ui.js` ولا `baset-ui.css`. صفحة `documentation/components/maps.html` (قسم Data Display) مفعلة في `nav.js`. مفاتيح i18n `map.*` (10).
- **مجلدان جديدان: `assets/js/extensions/vendor/` و`assets/css/extensions/vendor/`** (وفي الثاني `images/`). السبب: أول طرف ثالث يُشحن داخل `assets/` (Leaflet 1.9.4، BSD-2-Clause)، والمهمة سمّت `vendor/` صراحة. الفصل في مجلد `vendor/` يبقي ملفات الطرف الثالث غير المعدلة بعيدة عن ملفات المكتبة، ويسهل ترقيتها واستبدالها. المحتوى: `leaflet.js` (الملف المصغر `dist/leaflet.js` بعد حذف سطر تعليق الـ source map الأخير، ولا تغيير غيره، وموثق في `THIRD_PARTY.md`)، و`LEAFLET-LICENSE.txt` (الترخيص)، و`leaflet.css` و`images/*.png` غير معدلة (الـ CSS يشير إليها). قاعدة الاعتماد: الـ Extension هو من يعتمد على `vendor/`، ولا يعتمد الـ Core على شيء منها. `THIRD_PARTY.md` في الجذر: Leaflet وبلاطات OpenStreetMap وسياستها.
- **الاعتماد على ما بجانب الـ Extension:** يُحمَّل `vendor/leaflet.css` **قبل** `baset-ui-maps.css` (الأخير يعيد تنسيقه بالأولوية والترتيب)، و`vendor/leaflet.js` **قبل** `baset-ui-maps.js`. لا يحمّل الـ Extension شيئاً بنفسه (لا سكربتات ديناميكية ولا CDN)، فلا يعتمد على موضع الملف ولا على الشبكة لمكتبة الخرائط. الأيقونات (علامات الخريطة) تتطلب Extension الأيقونات في Include، كـ Close Button.
- **ثلاثة ملفات جديدة خارج قائمة ملفات المهمة:** `tests/manual/maps.html` (السبب: [TESTING.md](TESTING.md) يطلب Checklist يدوي لكل مكون، والمصفوفة: خريطة من الـ Markup وأخرى من JavaScript والأحجام والارتفاع المخصص والألوان والخريطة بلا إحداثيات وخريطة داخل صندوق تمرير وداخل Dialog وأزرار API مع سجل أحداث ومبدل لمزود البلاطات، لا تتسع في صفحة التوثيق)، و`tests/manual/fixtures/maps-no-leaflet.html` (في المجلد الموجود `tests/manual/fixtures/`: صفحة تحمّل الـ Extension **بلا** Leaflet عمداً لاختبار البديل عند فشل المكتبة، ولا يمكن اختباره في الصفحة نفسها لأن Leaflet يُحمَّل فيها). **Fixtures معلنة** في رأس الصفحتين: كل الأسماء والنصوص عينة، والإحداثيات أماكن حقيقية (القاهرة والإسكندرية والجيزة وأسوان والأقصر) تُستعمل مواضع فقط. لا يُشحن أي منهما كمكون ولا يحمّله شيء. البلاطات في الصفحتين من المزود المضبوط (OpenStreetMap افتراضياً) فتحتاجان http أو https وإنترنت.
- **Fixture صفحة التوثيق:** ثلاثة أماكن عينة مكتوبة في الصفحة (`SAMPLE_PLACES`) بأسماء نص وإحداثيات أماكن حقيقية، ومعاينة Playground وأمثلة JavaScript تبنيها. أمثلة مزود آخر ومزود داكن كتل كود بلا معاينة حية (المضيف `tiles.example.com` مثال لا خدمة، والمكتبة بلا حساب ولا مفتاح مع أي مزود).
- النمط المرجعي والقرارات في [COMPONENT_DEVELOPMENT.md](COMPONENT_DEVELOPMENT.md) (قسم إضافات Task 23).

### Tabs وTooltip (Task 24)
- الكود في `assets/css/baset-ui.css` (قسم 6: Tabs بين Switch وToast، وTooltip بعد Toast، مع Tokens `--bui-tabs-*` و`--bui-tooltip-*` في الطبقة 3) و`assets/js/baset-ui.js` (المكونان `tabs` و`tooltip` بعد `accordion` وقبل التهيئة التلقائية). بلا ملف جديد في `assets/` وبلا مجلدات جديدة. صفحتان في `documentation/components/` (`tabs.html` و`tooltip.html`) مفعلتان في `nav.js` (Tabs قبل Toast وTooltip بعده). مفتاح i18n `tabs.label`. **قرار Core لا Extension:** انظر [CORE_ASSETS.md](CORE_ASSETS.md).
- **ملف جديد: `tests/manual/tabs-tooltip.html`** (خارج قائمة ملفات المهمة). السبب: [TESTING.md](TESTING.md) يطلب Checklist يدوي لكل مكون في `tests/manual/{component}.html`، والمصفوفة (Variants وأفقي وعمودي و`--vertical-md` مع تغيير النافذة وتفعيل يدوي وتبويب معطل ولوحة كسولة وتمرير قائمة طويلة وTabs متداخل وداخل Dialog، وTooltip: المواضع وحواف الشاشة وحاوية تمرير ومرتكز غير قابل للتركيز وزر معطل بمغلِّف وداخل Dialog وأزرار API بسجل أحداث) لا تتسع في صفحتي التوثيق. ملف واحد للمكونين لأن Tabs داخل Dialog مع Tooltip يختبران الطبقات معاً. **Fixtures معلنة** في رأسه: كل النصوص نص عينة، بلا صور ولا طلبات شبكة. لا يُشحن كمكون ولا يحمّله شيء.
- أمثلة التوثيق نص عينة معلن، وكتل الكود في الأمثلة مولدة من الـ Markup الحي (قبل التهيئة).
- النمط المرجعي في [COMPONENT_DEVELOPMENT.md](COMPONENT_DEVELOPMENT.md) (قسم إضافات Task 24).

### Tags Input وAdvanced Select (Task 25)
- **Tags Input Extension في مجلدي الـ Extensions الموجودين:** `assets/js/extensions/baset-ui-tags.js` و`assets/css/extensions/baset-ui-tags.css` (القرار في [CORE_ASSETS.md](CORE_ASSETS.md)). **Advanced Select خيارات في `BUI.select`:** تعديل `assets/js/baset-ui.js` (المكون `select`) و`assets/css/baset-ui.css` (قسم Select، كتلة "Advanced options")، بلا ملفات جديدة. صفحتان في `documentation/components/` (`tags-input.html` و`advanced-select.html`) مفعلتان في `nav.js` (قسم Forms بعد Select). مفاتيح i18n `tags.*` (15) و`select.*` الجديدة (7). لا مجلدات جديدة. الصفحتان تحمّلان `playground.css` و`playground.js`، وصفحة Tags تحمّل ملفي الـ Extension.
- **ملف جديد: `tests/manual/tags-advanced-select.html`** (خارج قائمة ملفات المهمة). السبب: [TESTING.md](TESTING.md) يطلب Checklist يدوي لكل مكون في `tests/manual/{component}.html`، والمصفوفة (Tags: قواعد وkeepInvalid واقتراحات ثابتة وRemote وSubmit/Reset بالنوعين وأحجام وألوان وقرب حافة الشاشة؛ Select: create وmax وactions ومجموعات ومعطل وقوالب وcountAfter وترتيب بالسحب والكيبورد وRemote بحفظ الاختيار؛ ونصوص عدائية لـ XSS؛ وقوائم 1,000 و10,000 و50,000 بقياس الزمن) لا تتسع في صفحتي التوثيق. ملف واحد للمكونين لأن Tags وSelect المتقدم يتشاركان الصفحة والمبدلات ومولد Remote. **Fixtures معلنة** في رأسه: كل النصوص نص عينة، وملف الدول `documentation/assets/data/select-countries.json` عبر سكربت `fetch` بديل في الصفحة (يعمل كخادم لـ `api/countries` فقط)، والخيارات الكبيرة مولدة بالسكربت ("Item N"). النصوص العدائية (`<img onerror>` وغيره) موجودة عمداً لاختبار XSS، ورابط الصورة `javascript:` موجود عمداً لإثبات رفضه (تحذير متوقع في Console). لا يُشحن كمكون ولا يحمّله شيء. تحتاج http أو https.
- **Fixture صفحتي التوثيق:** ملف الدول نفسه عبر السكربت نفسه (يُعلن في نص الصفحة)، و10,000 خيار مولدة بالسكربت لمثال القائمة الكبيرة، وصور رمزية PNG مولدة بـ canvas (مُعلنة) لمثال الصور الرمزية. لا ملفات بيانات جديدة.
- النمط المرجعي والقرارات في [COMPONENT_DEVELOPMENT.md](COMPONENT_DEVELOPMENT.md) (قسم إضافات Task 25).

### Get Started والصفحات الشاملة (Task 31)
- **لا ملفات ولا مجلدات جديدة خارج الهيكل الموثق:** 11 صفحة في المجلدات الأربعة الموجودة أصلاً (`getting-started/` و`accessibility/` و`extensions/` و`development/`)، وأُزيل `.gitkeep` منها لأنها لم تعد فارغة (القاعدة 5). التعديل على `nav.js` و`index.html` (الذي صار فيه محتوى داخل `<main>`، والـ Shell ثابت كما هو) وصفحات JavaScript وAdvanced الموجودة.
- **أسماء الصفحات:** `getting-started/{introduction,installation,quick-start,download,browser-support}.html` و`accessibility/{guidelines,keyboard-navigation}.html` و`extensions/overview.html` و`development/{changelog,contributing}.html`. `introduction.html` موجود أيضاً في `javascript/` (مجلد مختلف، فلا تعارض؛ الـ Breadcrumb يميز بالقسم).
- **صفحة Changelog ثابتة (قرار):** ملخص حسب المهمة مع رابط `CHANGELOG.md` على GitHub. رُفض الجلب وقت التشغيل لأن الملف نحو 165KB بالعربية، ويحتاج محلل Markdown (كود أو Dependency)، و`fetch` لا يعمل من `file://`، وعرضه كاملاً لا يفيد قارئ التوثيق. يحتاج الملخص تحديثاً يدوياً مع كل مهمة جديدة (هذا ثمن القرار).
- **لا ملف اختبار يدوي جديد:** الصفحات الجديدة نص وجداول بلا سلوك يحتاج Checklist في `tests/manual/`. التحقق (روابط، عروض، Quick Start من مجلد نظيف، مفاتيح `BUI`) نُفذ بنصوص خارج المستودع.
- **الأرقام في الصفحات** (أحجام الملفات، عدد المفاتيح والأيقونات) تُقاس من الملفات وقت التوليد لا من النصوص القديمة؛ تحتاج مراجعة عند كل تغيير في الملفات (انظر Task 32).

### الأمثلة التطبيقية وملفات الإصدار (Task 32)
- `examples/{landing,dashboard,form}.html`: **داخل المجلد الموجود `examples/`** في الهيكل (أُزيل `.gitkeep` لأنه لم يعد فارغاً). كل صفحة **مستقلة** (أنماطها الخاصة بالصفحة مضمنة بأصناف `ex-*`، ومكوناتها كلها من المكتبة)، ومساراتها نسبية (`../assets/...`) فتعمل من `file://` ومن أي خادم ساكن، ولا تحمّل ملف لغة (فلا تحتاج http). تستعمل `BUI.theme` للثيم والوضع، وتحفظ الاتجاه بمفتاح `bui-dir` (خاص بالأمثلة، وليس `bui-docs-dir` الخاص بالتوثيق). **Fixtures معلنة** في تعليق رأس كل ملف وفي الصفحة نفسها حيث يلزم (Dashboard: بيانات عينة؛ Form: لا إرسال).
- `RELEASE_NOTES.md` في الجذر: **مسودة للصق فقط** (يطلبها نص المهمة)، لا تُحمّله أي صفحة. الإصدار معلّق، فهي بلا رقم نسخة.
- **Globals لصفحات التوثيق:** المتغيرات العامة الوحيدة التي تُنشئها صفحات التوثيق (خارج المكتبة) هي `BUI_DOCS_HELPERS` و`BUI_DOCS_PLAYGROUND` و`BUI_DOCS_NAV` و`BUI_DOCS_ICONS` (بيانات كتالوج الأيقونات) و`BUI_DOCS_VIDEO` (مساعد صفحة Video Player). المكتبة نفسها تُنشئ `BUI` فقط (مقاس بتحميل الـ Core وكل Extensions وLeaflet). صفحات `tests/manual/` تسرب متغيرات من سكربتاتها المضمنة (أدوات اختبار، لا تُشحن كمكونات) ولم تُغلَّف.

### قرار المسارات في الصفحات المتداخلة
- كل صفحة تضع `data-root="../../"` على `<html>`: المسار **من الصفحة نفسها** إلى جذر الموقع (مجلد `index.html`). يُقرأ في `docs.js` ويُبنى عليه كل رابط (Sidebar، Breadcrumb، Previous/Next، رابط الشعار).
- إن غابت السمة يستنتج `docs.js` الجذر من مسار سكربت `docs.js` نفسه (دائماً ثلاثة مستويات تحت الجذر)، فتبقى الصفحة تعمل. السمة هي المصدر الأساسي لأنها صريحة ولا تعتمد على موضع السكربت.
- **السبب:** لا مسارات مطلقة (`/assets/...`) لأن الموقع يُخدَّم من `/Baset-UI/` على GitHub Pages، ولا Build Tools لتوليد المسارات، ويجب أن تعمل الصفحات من `file://` ومن خادم محلي. الروابط في `<head>` (CSS) وآخر `<body>` (JS) تُكتب في الصفحة نفسها بنفس بادئة `data-root` لأنها تُحمَّل قبل تشغيل أي JavaScript.
- مقارنة الصفحة الحالية بعناصر `nav.js` تتم على المسار النسبي للجذر بعد حذف `.html` و`/index`، فيستمر التمييز النشط حتى لو قُدِّمت الصفحة بدون الامتداد (GitHub Pages يفعل ذلك).

### ما يُكرَّر وما لا يُكرَّر في كل صفحة
- لا يُكتب Navbar ولا Sidebar ولا Footer ولا Skip Link في الصفحات: يبنيها `docs.js` حول `<main id="bui-docs-main">`. المكرَّر في كل صفحة هو فقط: `<head>` (3 روابط/سكربتات ثابتة + سكربت الوضع المبكر) و`<main>` ومحتواه وسطر سكربتات الـ body.
- `index.html` يحتفظ بـ Shell ثابت من Task 01 ويعمل كما هو؛ `docs.js` يتجاوز البناء عند وجوده. (اقتراح مستقبلي: ترحيل `index.html` إلى نفس الصيغة المختصرة لإلغاء ازدواج تعريف الـ Navbar بين `index.html` و`docs.js`.)
- ترتيب الـ Sidebar وBreadcrumb وPrevious/Next مصدره الوحيد `nav.js` (صيغته موثقة في رأس الملف).

### تفعيل رابط في الـ Sidebar
تعديل `documentation/assets/js/nav.js` فقط: استبدال النص بكائن `{ title, href }` حيث `href` نسبي لجذر الموقع (بدون `/` في البداية ولا `../`). العناصر بدون `href` تظهر معطلة (Placeholder). قيمة `href` غير الصالحة تُرفض مع تحذير `[BUI docs]` في Console.

## تعديل المعمارية
أي تعديل على هذا الهيكل يتطلب: سبب مكتوب هنا، وإدخال في CHANGELOG، وموافقة المالك إذا كان يغير مسارات عامة.

### File Upload (Task 26)
- Extension في `assets/{js,css}/extensions/baset-ui-upload.*`، وصفحة `documentation/components/file-upload.html`. بلا تعديل على الـ Core.
- ملف خارج قائمة المهمة: `tests/manual/upload.html` لأن TESTING.md يطلب Checklist يدوياً. Fixture معلن بلا خادم.

### Image Editor (Task 27)
- **Extension في مجلدي الـ Extensions الموجودين:** `assets/js/extensions/baset-ui-image-editor.js` و`assets/css/extensions/baset-ui-image-editor.css` (القرار في [CORE_ASSETS.md](CORE_ASSETS.md)). صفحة `documentation/components/image-editor.html` مفعلة في `nav.js` تحت قسم **Media** (قسم جديد بعنصر واحد؛ لم يكن موجوداً في `nav.js` رغم أن فهرس المهام يذكره من Task 01.1، ولم يُضف له Placeholders لـ Video Player وQR & Barcode لأنهما مهمتان لاحقتان). قاعدة Media داخل `components/` كـ Forms وData Display.
- **تعديلات على ملفات موجودة:** `baset-ui.css` (Range، +5,031 بايت خام)، وملفات الأيقونات الستة (60 ملف SVG جديد لعشر أيقونات) و`icons.json` و`baset-ui-icons.css` و`documentation/assets/js/icons-data.js` (مولدان بـ `tools/build-icons.js`)، و`en|ar|fr.json` (مجموعة `imageEditor`)، و`nav.js`، و`input.html` (قسم Range وPlayground)، و`documentation/advanced/icons.html` (أرقام الحجم)، و`THIRD_PARTY.md`، و`tests/manual/forms.html` (كتلة Range). **لم يُعدَّل `baset-ui.js`.**
- **ملف جديد خارج قائمة ملفات المهمة: `tests/manual/image-editor.html`.** السبب: [TESTING.md](TESTING.md) يطلب Checklist يدوياً لكل مكون، والمصفوفة (Fixtures: EXIF 6 و8 وPNG شفاف وصورة 8000x6000 وملف تالف وملف نصي وصورة من ملف أو رابط، ثم حوار وطابور حوارين وخطاف الرفع وكل طرق الـ API وتبديل الثيم والوضع والاتجاه واللغة) لا تتسع في صفحة التوثيق. **Fixtures معلنة** في رأس الملف، تُولَّد بالـ Canvas وقت التشغيل (لا ملف صورة مرفق) وEXIF يُركَّب بإدراج مقطع APP1 في JPEG مولّد. لا يُشحن كمكون ولا يحمّله شيء.
- **Fixtures صفحة التوثيق:** صورة 1200x800 مرسومة بالـ Canvas وJPEG بـ EXIF 6 يولدهما سكربت الصفحة (يُعلن في نصها). لا ملفات بيانات جديدة.

### Rich Text Editor (Task 28)
- Extension في `assets/{js,css}/extensions/baset-ui-richtext.*`، وصفحة `documentation/components/rich-text-editor.html`. بلا تعديل على الـ Core ولا مجلدات جديدة.
- ملف خارج قائمة المهمة: `tests/manual/richtext.html` لأن TESTING.md يطلب Checklist يدوياً (Fixtures نصية معلنة).

### Video Player (Task 29)
- Extension في `assets/{js,css}/extensions/baset-ui-video.*`، وصفحة `documentation/components/video-player.html` (قسم Media، مفعلة في `nav.js` بعد Image Editor). **تعديل واحد على الـ Core:** `layerHost` في `baset-ui.js` (سطور قليلة) ليبقى ما يفتحه Menu وPopover وSelect داخل عنصر ملء الشاشة، السبب في [CORE_ASSETS.md](CORE_ASSETS.md). لا مجلدات جديدة.
- **ملف خارج قائمة المهمة:** `tests/manual/video.html` لأن [TESTING.md](TESTING.md) يطلب Checklist يدوياً (المصفوفة: العروض 600 و430 و320 وحالات No source والتالف وخيارات مطفأة وDialog وأزرار API وسجل أحداث). **Fixtures معلنة:** لا ملف فيديو في المشروع (نص المهمة)، فالفيديو يختاره المختبر أو يكتب عنوانه، والترجمات والملصق مولدة بالسكربت (Blob وCanvas)، والفيديو التالف هو العنوان `data:video/webm;base64,AAAA`. لا يُشحن كمكون ولا يحمّله شيء.
- **Fixtures صفحة التوثيق:** الشريط الذي يختار الفيديو (docs فقط، لا رفع)، وترجمتان نموذجيتان بنص عينة (إنجليزي وعربي كل 5 ثوانٍ) وملصق مرسوم بالـ Canvas. لا ملفات بيانات جديدة.

### QR & Barcode (Task 30)
- Extension في `assets/js/extensions/baset-ui-codes.js` و`assets/css/extensions/baset-ui-codes.css` (القرار في [CORE_ASSETS.md](CORE_ASSETS.md))، يسجل المكونين `qr` و`barcode` في ملف واحد (كما نصت المهمة)، **بلا تعديل في الـ Core ولا مجلدات جديدة**. صفحة واحدة `documentation/components/qr-barcode.html` لهما معاً، مفعلة في `nav.js` تحت قسم **Media** بعد Video Player (قاعدة Media داخل `components/`).
- **ملف جديد خارج قائمة ملفات المهمة: `tests/manual/codes.html`.** السبب: [TESTING.md](TESTING.md) يطلب Checklist يدوياً لكل مكون في `tests/manual/{component}.html`، والمصفوفة (المستويات الأربعة والأقنعة الثمانية والأوضاع والـ Unicode والإصدار 40 والشعار والألوان المعكوسة والهامش 0 وكل صيغ الباركود وقيمها الخاطئة ورسائلها بالثلاث لغات وعمود 280px وأزرار التنزيل والـ API وسجل الأحداث ومبدلات الثيم والوضع والاتجاه والطباعة) لا تتسع في صفحة التوثيق. **Fixtures معلنة** في رأسها: كل النصوص والأرقام عينة، وأرقام EAN وUPC وITF صحيحة غير مسجلة لمنتجات، والشعار والنص الطويل (2,953 حرفاً) والشبكات مولدة بالسكربت. لا يُشحن كمكون ولا يحمّله شيء. تبديل اللغة يقرأ `ar.json` و`fr.json` فيحتاج http.
- **Fixtures صفحة التوثيق:** شعار عينة مولد بسكربت الصفحة (مربع بحرف)، وقيم عينة مكتوبة في الصفحة. لا ملفات بيانات جديدة.
- المحركان لا يستعملان الشبكة ولا يحمّلان شيئاً، ولا يحتاج الموقع إلا الملفين.
