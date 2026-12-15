# معايير تطوير المكونات

كل Component يتبع نفس المعمارية مع السماح باختلافات منطقية حسب طبيعته. (المنفذ حتى Task 13: Avatar وBadge وButton وButton Group وCard وCheckbox وClose Button وDialog وDrawer وForm Controls وInput وList Group وProgress وRadio وSwitch. النمط المرجعي أدناه من Task 09، وTask 10 اتبعه.)

## قائمة قبل البدء
- التأكد من وجود المكون في [COMPONENTS_REGISTRY.md](COMPONENTS_REGISTRY.md) أو إضافته.
- تحديد: Core أم Extension ([CORE_ASSETS.md](CORE_ASSETS.md)).
- تحديد هل يحتاج JavaScript أم CSS فقط (CSS فقط هو الأفضل متى أمكن).

## طرق التهيئة
عندما تناسب المكون، تُدعم الطريقتان وتعطيان نفس النتيجة:

**HTML Attributes**
```html
<select data-bui-select="remote" data-bui-url="/api/users" data-bui-per-page="10"></select>
```
**JavaScript**
```javascript
const select = BUI.select.remote('#users', { perPage: 10 });
```
لا يُفرض أسلوب واحد على كل المكونات. المكون الذي لا معنى لـ JS فيه (مثل Badge) يبقى CSS فقط. التهيئة التلقائية من HTML تتم عبر `BUI.init()` (منفذ في Task 05، انظر [JAVASCRIPT_API.md](JAVASCRIPT_API.md)). المكون يسجل نفسه بـ `BUI.register(name, definition)`.

## Lifecycle (إلزامي للمكونات ذات JS)
1. **Create/Init:** قراءة الخيارات بالترتيب: Defaults < HTML Attributes < JS Options. التهيئة مرة واحدة فقط لكل عنصر (تكرار الاستدعاء يُرجع النسخة الموجودة).
2. **Mount:** إضافة ARIA، الأحداث، الحالة الأولية.
3. **Update:** `update(options)` و/أو `refresh()` عند تغير DOM/اللغة/الاتجاه.
4. **Destroy:** `destroy()` يزيل كل المستمعات والمؤقتات والعناصر المضافة ويعيد DOM لحالته الأصلية.

## Configuration & Options
- لكل خيار: اسم camelCase، النوع، القيمة الافتراضية، المقابل في HTML (`data-bui-*`)، وتوثيقه.
- تحقق من صحة الخيارات؛ القيم غير الصالحة تُرجع للافتراضي مع تحذير في Console (انظر Error Handling).

## Events
- أحداث DOM بالصيغة `bui:{component}:{event}` مع `detail`، قابلة للإلغاء عند الحاجة (`before*` events).
- نفس الأحداث تتاح عبر callbacks اختيارية `onOpen` إلخ (اقتراح).

## Methods
واجهة موحدة حيثما انطبقت: `open/close/toggle`، `show/hide`، `update`، `destroy`، `getInstance` (منفذ في الـ Core: `BUI.getInstance(el, name)`). التسمية في [JAVASCRIPT_API.md](JAVASCRIPT_API.md).

## Error Handling
- لا Exceptions تكسر الصفحة بسبب عنصر واحد خاطئ. سجّل `console.warn` برسالة واضحة تبدأ بـ `[BUI]` واذكر المكون والسبب.
- Selector غير موجود: تحذير وإرجاع `null`.

## Memory Management
- كل `addEventListener` له إزالة مقابلة في `destroy()`.
- لا مراجع قوية لعناصر محذوفة؛ استخدم `WeakMap` لتخزين النسخ.
- أوقف `setInterval`/`requestAnimationFrame`/`ResizeObserver`/`MutationObserver` عند Destroy.

## التكامل مع Extensions والنظام
- الاعتماد على Tokens فقط للأشكال ([RTL_LTR_AND_THEMES.md](RTL_LTR_AND_THEMES.md)).
- النصوص الداخلية عبر i18n وليست مكتوبة داخل الكود ([INTERNATIONALIZATION.md](INTERNATIONALIZATION.md)).
- الأيقونات من نظام المكتبة فقط ([ICONS_SYSTEM.md](ICONS_SYSTEM.md)).
- يدعم Keyboard/ARIA ([ACCESSIBILITY.md](ACCESSIBILITY.md)) وResponsive ([RESPONSIVE_DESIGN.md](RESPONSIVE_DESIGN.md)).
- تفاعل المكون مع تغيير Theme/Locale/Direction أثناء التشغيل دون إعادة تحميل.

## تعريف الاكتمال (Definition of Done)
الكود + Documentation بالترتيب الإلزامي + Playground + اختبارات ناجحة + مراجعة RTL/LTR/Light/Dark/Responsive + تحديث Registry.

## النمط المرجعي (Task 09: Button وButton Group وClose Button)
أول مكونات المكتبة. باقي المكونات تتبع هذا النمط ما لم يوجد سبب موثق للخروج عنه.

### التسمية
- Block/Modifier حسب [NAMING_CONVENTIONS.md](NAMING_CONVENTIONS.md): `bui-btn`، `bui-btn--{variant|color|size|block|icon}`. مكون مجموعة له Block خاص (`bui-btn-group`). المكون الافتراضي بلا Modifier (`bui-btn` = solid وprimary وmd)، ولكل قيمة افتراضية Modifier صريح اختياري (`--solid`, `--primary`, `--md`) ليستطيع الـ Playground وكاتب الصفحة التصريح بها.
- **Component Tokens (عامة):** `--bui-{component}-{prop}` وللأحجام `--bui-{component}-{prop}-{sm|md|lg}`، وللمس `--bui-{component}-touch-{prop}-{size}`. تُعرَّف في **الطبقة 3** من `baset-ui.css` (`:root, [data-bui-mode], [data-bui-theme]`) بـ `var()` على Tokens الطبقة 1 و2 فقط (مقاسات وألوان من مقياس المسافات والألوان الدلالية، لا قيم حرة).
- **قيم خاصة:** الاسم الذي يحتوي `_` بعد اسم المكون (`--bui-btn-_bg`) داخلي وليس API ولا يوثق كخيار. تُستخدم لحساب القيمة المطبقة من الـ Modifiers.
- **الألوان ليست Component Tokens:** Modifier اللون يعيّن مجموعة `_accent*` من `--bui-color-{name}*`، فيتحكم الثيم بالمكون عبر Tokens الألوان العامة. Component Tokens للشكل والحجم والحركة والحالات.
- أنماط الحالة: لكل Variant قيم السكون وhover وactive، وقواعد الحالة تبدل ثلاث قيم مطبقة فقط (`_bg-c` و`_fg-c` و`_border-c`).

### بنية CSS داخل `baset-ui.css` (قسم 6، ترتيب أبجدي)
1. تعليق ترويسة يشرح النمط. 2. `@keyframes` بالبادئة `bui-{component}-`. 3. القاعدة الأساسية بكل القيم الافتراضية. 4. Variants ثم Colors ثم Sizes ثم الخيارات (`block`, `icon`). 5. الحالات. 6. `@media (pointer: coarse)` لرفع الأهداف. 7. المكونات المرتبطة (Group) بعد المكون.
- مرجع الحالة: **السمة هي الحالة** حين يوجد معيار (`:disabled`، `[aria-disabled="true"]`، `[aria-busy="true"]`) بدل فئة `is-*` المكررة. الفئة `is-*` للحالات التي لا تقابلها سمة قياسية.
- `:hover` داخل `@media (hover: hover)`. التحريك يستخدم Tokens المدة فيتوقف بـ `prefers-reduced-motion`؛ المؤشرات التي تدل على حالة (Spinner) تُبطأ ولا تتوقف (قاعدة في القسم 8).
- أهداف اللمس: `min-height: max(القيمة العادية, قيمة المس)`. أي ارتفاع يبقى قابلاً للتخصيص بالثيم.
- التلاصق وتبديل التخطيط: أعلام أرقام (`--bui-btn-group-_h`/`_v` بقيمة 0 أو 1) تتحكم بالتداخل وأنصاف الأقطار بـ `calc()`، فتبديل الاتجاه (عمودي أو Stack متجاوب) يغيّر الأعلام و`flex-direction` فقط بلا تكرار القواعد.
- الأيقونات داخل المكون تُحدد بـ `[class*="bui-icon-"]` (محدد عام، بلا اعتماد على ملف الـ Extension). المكون الذي يرسم أيقونة (Close Button) يتطلب الـ Extension في Include ويوثق ذلك. Core لا يعتمد على Extension: الاعتماد على مستوى الـ Markup فقط.
- أحجام المجموعة تتفوق على الحجم في الزر (خصوصية أعلى) ويُوثق ذلك.
- مكون سيوضع داخل غيره (Close Button داخل Alert لاحقاً): ألوانه Tokens عامة يعيد الأب تعريفها على نفسه.

### شكل Playground Schema
- `{ title, controls, template }` فقط (بلا Hooks للمكونات CSS فقط). اسم Schema = اسم المكون (`button`, `button-group`, `close-button`).
- كل خيار يقابل Class أو سمة موثقة في قسم 04. `select` للقيم الكثيرة (Variant وColor وElement)، `radio-group` للأحجام والاتجاه، `switch` للحالات والخيارات المنطقية (`disabled`, `loading`, `block`)، `range` للأعداد (عدد أزرار المجموعة)، `text` للنصوص (يمر عبر `h.escape()`) مثل Label.
- `template` يحذف القيم الافتراضية (لا يطبع `bui-btn--primary` ولا `--md`) فيبقى Code Output هو الحد الأدنى المنسوخ.
- الخيارات التي لا تنطبق على تركيبة (أيقونة على `input`) تُهمل في القالب وتُوثق في فقرة قسم Customize، ولا تُخفى الواجهة ديناميكياً (الإطار لا يدعم الاعتماد بين الخيارات).
- الصفحة تضيف معالج نقر docs-only يمنع قفز `href="#"` داخل المعاينة.
- ترتيب الملفات في `<head>`: `baset-ui.css` ثم Extension الأيقونات ثم الثيم ثم `docs.css` ثم `playground.css`؛ وآخر `<body>`: `baset-ui.js` ثم `nav.js` ثم `docs.js` ثم `playground.js` ثم سكربت الصفحة.

### Fixture الاختبار
`tests/manual/button.html`: يعرض Variant x Color x Size والحالات التي تحتاج سمة (disabled وloading) والعناصر الأخرى وكل تخطيطات المجموعة والـ Close Button، مع مبدلات الثيم والوضع والاتجاه. حالات hover وactive وfocus تُفحص بالمؤشر أو بالكيبورد أو بإجبارها من أدوات المطور.

### إضافات Task 10 (Badge وAvatar وProgress)
- **CSS فقط أم JS صغير:** Badge CSS فقط. Avatar وProgress CSS مع JS **اختياري** مسجل بـ `BUI.register` داخل `baset-ui.js` (قسم Components shipped with the Core). المعيار: JS يُضاف فقط حين لا يستطيع CSS إنجاز السلوك (Avatar: كشف فشل تحميل الصورة؛ Progress: إبقاء `aria-valuenow` و`--bui-progress-value` متطابقين). الصفحة تقول بوضوح "CSS only" في قسم JavaScript API للمكون بلا JS.
- **الحالة:** السمة القياسية حين توجد. Progress غير المحدد = غياب `aria-valuenow` (هذا ما تقوله ARIA، وCSS يقرأه بـ `:not([aria-valuenow])`). Avatar الاحتياطي لا سمة قياسية له، فالحالة فئة `is-fallback` (استثناء مبرر بالقاعدة نفسها في NAMING_CONVENTIONS.md).
- **Logical Properties حصراً** للموضع (`inset-inline-end`) والتداخل (`margin-inline-start` السالب)، فلا فئة RTL. الاتجاه الذي لا تحله الخصائص المنطقية (حركة Progress غير المحدد، وتدرج نص التسمية) يُقلب بـ `:dir(rtl)` على قيمة خاصة (`--bui-progress-_dir`) أو تدرج خاص.
- **اللون ليس الإشارة الوحيدة:** مؤشرات حالة Avatar لكل منها شكل مختلف (نقطة وربع مفقود وشريط وحلقة).
- **Fixture:** `tests/manual/badge-avatar-progress.html` (انظر ARCHITECTURE.md). صور الاختبار مولدة (data URI) ومعلنة في رأس الملف، ولا صور خارجية.

### إضافات Task 11 (Card وList Group)
- **Flags الاتجاه:** `--bui-card-_h/_v` و`--bui-list-group-_h/_v` (1 للصف و0 للعمود وعكسها) تتحكم في تداخل الحدود وانحناء أول وآخر ابن وحجم الوسائط، فالتخطيط الأفقي (دائماً أو من Breakpoint) يقلب الـ Flags واتجاه الـ Flex فقط. انحناءات الأبناء بخصائص منطقية فتصح في RTL بلا قواعد إضافية.
- **الحالة بالسمة:** نشط = `aria-current` (أي قيمة غير `"false"`)، معطل = `disabled` أو `aria-disabled="true"`، بلا فئات `is-*`. قواعد hover/pressed تستثني النشط والمعطل بـ `:where(:not(...))` لتبقى بتخصيص منخفض فلا تتغلب على حالة النشط.
- **تخصيص صفري للتعاون بين المكونات:** رفع العناصر التفاعلية فوق الـ Stretched Link يتم بـ `:where(...)` (تخصيص 0) فلا يكسر مكوناً يحدد موضعه بنفسه. الـ Fallback لغير الداعمين لـ `:has()` في `@supports not selector(:has(*))`.
- **مكون داخل مكون:** الأب يعيد تصريح Tokens الابن على نفسه (Card يعيد تصريح `--bui-list-group-*` لقوائمه) بدل أن يتضمن الابن معرفة بالأب.
- **حلقة التركيز داخل العنصر:** عند تداخل الجيران أو وجود `overflow` عند الأب تُرسم الحلقة بـ `outline-offset` سالب، ولونها يتبدل حيث يطابق لون الحلقة لون الخلفية (العنصر النشط، وCard solid).
- **قيد معلن:** Header وFooter في Card أفقي غير مدعومين كأبناء مباشرين (يصيران عمودين)، و`--flush` في List Group لا يجتمع مع الأفقي. كلاهما موثق في صفحتي التوثيق، وخيارات Playground المتعارضة تُهمل في القالب وتُذكر في فقرة Customize.

### إضافات Task 12 (Form Controls وInput وCheckbox وRadio وSwitch)
- **العنصر الأصلي أولاً:** المكون يرسم `<input>` و`<textarea>` الأصليين (`appearance: none`) ولا يستبدلهما، فيبقى التركيز والإرسال وConstraint Validation API والـ Autofill للمتصفح. لا JavaScript للتحقق: الصفحة تبدّل `is-valid`/`is-invalid`/`aria-invalid` بسكربتها (موثق كمثال لا API).
- **ترتيب العنصر في Markup:** `__input` قبل `__label` (الأخ التالي)، لأن حالة الـ Label المعطل وhover الغلاف تعتمد على `input + label` و`wrapper:hover > input`. الغلاف `div` أو `label` بالقواعد نفسها.
- **كتلة مشتركة:** مكونات الفئة نفسها (Checkbox وRadio وSwitch) تشترك في Selectors واحدة للحجم والـ Label والحالات، وتعلن ذلك في تعليق الترويسة. الخصائص الداخلية المشتركة `--bui-check-_size` و`--bui-check-_font-size` (ليست API).
- **حالة التحقق:** `is-valid` فئة (لا سمة قياسية للصحة)، و`is-invalid` أو `aria-invalid="true"` بمظهر واحد. الحالة لا تعتمد على اللون: حلقة `box-shadow` داخلية تزيد سماكة الحافة دون تغيير التخطيط (`--bui-input-_ring`)، وتبقى مع Autofill.
- **قواعد hover تستثني حالات التحقق** (`:not(.is-valid):not(.is-invalid):not([aria-invalid="true"])`) كي لا تتغلب على لون الحافة.
- **Grid بدل Flex لـ Form Group** وأعلام مكانية (`--bui-form-group-_cols` و`_content-col` و`_label-min`)، فالتخطيط الأفقي (دائماً أو من Breakpoint) يبدّل ثلاث قيم فقط بلا تكرار القواعد.
- **المؤشر الخشن:** لكل حجم Token لمس (`--bui-input-touch-height-*`) و`min-block-size: max(...)`، وصفوف Check تصل 44px والـ Label يتمدد لصف كامل.
- **Forced Colors:** المكونات المرسومة بـ `appearance: none` تعيد رسم التعبئة والعلامات بألوان النظام (`@media (forced-colors: active)`).
- **JS اختياري (`password-toggle`):** يتبع نمط Task 10 (مسجل في `baset-ui.js`، `destroy()` يعيد النوع الأصلي ويزيل `aria-pressed`). الاسم الوصولي ثابت والحالة بـ `aria-pressed` (نمط Toggle Button)، فلا تبديل نص ولا اعتماد JS على الترجمة. الأيقونتان تتبدلان بـ CSS من الحالة بـ Selector أعلى من قاعدة الـ Extension، فلا يعرف الـ Core أسماء الأيقونات.
- **Playground بـ Hooks:** Input يستعمل `beforeRender` (`BUI.destroy(frame)`) و`afterRender` (`BUI.init(frame)`)، وCheckbox يضبط `indeterminate` في `afterRender` ويعرض سطر `js` في Code Output. أول استخدام حقيقي للـ Hooks (اختُبر في Chromium).
- **Fixture:** `tests/manual/forms.html` (انظر ARCHITECTURE.md).

### إضافات Task 13 (Overlay Manager وDialog وDrawer)

#### قرار: `<dialog>` الأصلي (`showModal`) بدل تنفيذ مخصص بـ `role="dialog"`
**القرار: الأصلي.** القياس في Chromium 157 (Playwright، شريط تمرير حقيقي) والباقي من مواصفات المنصة (لم يُختبر Firefox ولا Safari في هذه البيئة):

| المطلوب | الأصلي | ملاحظة |
|---|---|---|
| عزل الخلفية (`inert`/`aria-hidden`) | يوفره المتصفح لكل ما خارج الـ Dialog المفتوح | مقاس: `focus()` على عنصر خارجي يفشل، وكذلك على Dialog سفلي أثناء التداخل |
| Esc يغلق الأعلى فقط | حدث `cancel` على الأعلى فقط | مقاس مع Dialog متداخل (Esc الأول يغلق B، الثاني A) |
| Stack وترتيب الطبقات | الـ Top Layer بترتيب الفتح | لا حاجة لـ `z-index` (انظر الأثر أدناه) |
| Focus Trap | التركيز لا يصل للصفحة، لكن Tab من آخر عنصر قد يخرج لواجهة المتصفح | أُضيف التفاف يدوي صغير (Tab وShift+Tab) على أعلى طبقة، مقاس |
| إعادة التركيز | يعيده المتصفح لآخر عنصر مركّز | Safari لا يركّز الزر عند النقر، فيُخزَّن زر الفتح صراحة ويُعاد إليه |
| Scroll Lock | **لا يوفره** | يوفره Overlay Manager (انظر أدناه) |
| Static Backdrop | يتطلب اعتراض `cancel` | `preventDefault()` على `cancel` وحده لا يكفي في بعض إصدارات Chrome (تكرار Esc يغلق)، فيُمنع أيضاً `keydown` لـ Esc حين `keyboard: false`، وهذا مقاس |

**الأثر المقبول:** عناصر الـ Top Layer تتجاوز `z-index`، فلا يُعيَّن `z-index` لـ Dialog/Drawer، وتبقى Tokens `--bui-z-*` لما ليس في الـ Top Layer. **خطر على المهام اللاحقة (حُلّ لـ Toast في Task 15، وما زال قائماً لـ Popover/Menu في Task 16):** أي عنصر عائم يُضاف إلى `<body>` بـ `z-index` عادي سيظهر **خلف** Dialog مفتوح؛ يجب أن يعمل في الـ Top Layer أيضاً (مثلاً Popover API أو `<dialog>` غير مشروط) أو يُحمَّل داخل الـ Dialog. ما يُرسم داخل الـ Dialog نفسه (قائمة داخل Dialog) يرث موقعه فلا يتأثر.

#### Overlay Manager
- مكدس عناصر `{ el, type, instance, release }` من الأسفل. **قفل التمرير واحد مشترك** (يبدأ عند أول طبقة ويُرفع عند آخر طبقة). `overflow: hidden` على `<html>`؛ لمنع الإزاحة: إن وُجد شريط تمرير فعلاً (`innerWidth - clientWidth > 0`) يُضبط `scrollbar-gutter: stable` فيبقى مكانه محجوزاً (لا يتحرك المحتوى ولا العناصر الثابتة، مقاس: عرض الـ body وموضع عنصر `position: fixed` وscrollY قبل/أثناء/بعد، في LTR وRTL، وفي صفحة قصيرة بلا شريط). **لا يُطبَّق `stable` بلا قياس** لأن `scrollbar-gutter: stable` على عنصر `overflow: hidden` يحجز المساحة حتى بلا شريط (مقاس) فيزيح الصفحة. حيث لا يُدعم `scrollbar-gutter` يُضاف Padding بنفس العرض على `<html>` (تتحرك العناصر الثابتة؛ مسار مكتوب وغير مختبر). **ثمن معروف:** الـ Scrim الثابت لا يغطي الشريط المحجوز (مقاس: محاولة تمديده بـ `inset` سالب لا ترسم فيه)، فيظهر بعرض الشريط بلا تعتيم على المنصات ذات الأشرطة الكلاسيكية؛ البديل (Padding) يعتم كل شيء لكنه يزيح العناصر الثابتة، واخترنا عدم الإزاحة لأنه المطلوب صراحة. الشريط الطافي (macOS وأجهزة اللمس) بعرض 0 فلا أثر.
- **الأمان من التسرب:** `MutationObserver` على المستند يعمل فقط ما دام المكدس غير فارغ، ويسحب أي طبقة أُزيلت من DOM وهي مفتوحة ويرفع القفل (مختبر).
- iOS: `overflow: hidden` على `<html>` هو الأسلوب المعتمد؛ iOS قديم قد يحتاج حيلة `position: fixed`، وهذا غير منفذ وغير مختبر.

#### النمط
- **الـ `<dialog>` نفسه هو الـ Scrim** (عنصر بحجم النافذة بلون `--bui-overlay-backdrop-bg`، و`::backdrop` الأصلي شفاف)، وأول ابن له `__panel` هو الصندوق المرئي. السبب: ألوان الـ Scrim تأتي من Tokens وراثة عادية (ليس `::backdrop` الذي لا يرث الخصائص المخصصة في المتصفحات الأقدم)، والنقر على الـ Scrim = النقر على `<dialog>` نفسه. إغلاق الـ Backdrop يتطلب أن يبدأ `pointerdown` على الـ Scrim أيضاً (سحب من النص إلى الخارج لا يغلق، مختبر).
- **Flags لا نسخ:** `--bui-dialog-_fs` (0 أو 1) يتحكم بتحول ملء الشاشة (الحشوة والعرض الأقصى والارتفاع والحدّ والانحناء بـ `calc()`)، فصنف `--fullscreen-until-md` يبدّل رقماً واحداً داخل `min-width` (Mobile First). `--bui-drawer-_dir` (1 أو -1 بـ `:dir(rtl)`) يقلب اتجاه الانزلاق، والمواضع بخصائص منطقية.
- **الإغلاق بحركة:** `is-closing` يشغّل حركة الخروج، ويُنتظر `Animation.finished` لكل الحركات الجارية (مع مهلة أمان) ثم يُستدعى `close()` الأصلي؛ المعالجة النهائية (رفع القفل وإعادة التركيز وحدث `close`) في حدث `close` الأصلي، فتعمل أيضاً حين يُستدعى `dialog.close()` مباشرة. مع `prefers-reduced-motion` تُصفَّر المدة فيُغلق فوراً (مقاس).
- **`<form method="dialog">`:** يُعترض `submit` ويمر بـ `beforeclose` (`source: 'form'`) و`returnValue` من الزر. استدعاء `dialog.close()` الأصلي مباشرة يتخطى `beforeclose` (طبيعة المنصة).
- **المحتوى الديناميكي:** `load` دالة أو `url` من نفس الأصل؛ `innerHTML` للنص الراجع (لمحتوى موثوق، موثق بتحذير). النص الإنجليزي لسطر الحالة نص HTML Binding الافتراضي، ولا يُترجَم إلا حين توجد لغة نشطة (خلاف ذلك يُرجع `translate` المفتاح نفسه، وهذا اكتُشف أثناء التنفيذ).
- **Playground:** المعاينة زر فتح وحوار حقيقي (لا يمكن عرضه مفتوحاً مع بقاء عناصر التحكم متاحة لأنه Modal)، بـ Hooks `beforeRender` (`BUI.destroy(frame)`) و`afterRender` (`BUI.init(frame)`). مقاس الحوار من نافذة المتصفح لا من حاوية المعاينة.
- **Fixture:** `tests/manual/overlays.html` (انظر ARCHITECTURE.md).

### إضافات Task 15 (Alert وToast)
- **Toast مبني على Alert:** عنصر toast هو `bui-toast bui-alert bui-alert--{type}` فيرث الأجزاء والألوان والـ Tokens، و`bui-toast` يضيف الظل والعرض والحركة فقط. المكون الذي يعيد استخدام شكل غيره يفعل ذلك بتركيب الأصناف لا بنسخ القواعد.
- **اللون والتباين:** نص Alert على لون النص العادي (لا على لون التمييز)، والأيقونة بلون `-hover` (الأغمق، لأن التمييز العادي على الخلفية الفاتحة أقل من 4.5:1 لبعض الألوان، كما في Badge)، والروابط والعنوان بلون النص مع خط سفلي. المقاس: 768 عينة، أدنى نص 11.35:1 وأدنى أيقونة 6.26:1.
- **Logical فقط:** الحافة السميكة `border-inline-start` والمواضع `inset-inline-*` و`align-items: flex-start|flex-end`، فلا قواعد RTL. حركة الدخول والخروج رأسية فقط (لا اتجاه يُعكس).
- **Toast في الـ Top Layer وفوق Dialog (قياس Chromium 157):** عنصر `popover="manual"` خارج `<dialog>` مفتوح بـ `showModal()` يصير inert (تركيزه يفشل، واختبار النقر يصيب الـ Dialog)، ونقله داخل الـ Dialog يعمل. الحل: الحاوية تنتقل داخل أعلى طبقة مفتوحة عبر الخطاف الداخلي `overlayChanged`، وتُقرأ الطبقة العليا في Microtask (لأن `overlayPush` يسبق `showModal()`). النقل يوقف حركة الدخول مؤقتاً بالصنف `is-relocating`. أزرار toast داخل الـ Dialog تدخل دورة Tab الخاصة به (آخر الترتيب)، وEsc على toast مركّز يستدعي `preventDefault` و`stopPropagation` على keydown (مقاس: الـ Dialog يبقى مفتوحاً). **لـ Popover/Menu (Task 16): نفس المشكلة وحُلت بنفس الأسلوب (تحميل اللوحة داخل الـ Dialog المفتوح الذي يحوي المرتكز)، انظر قسم إضافات Task 16.**
- **Live Region:** حاوية واحدة تُنشأ عند أول toast وتُزال بعد آخر واحد (لا عناصر ولا مؤقتات متبقية، مقاس). أول toast يُضاف بعد نحو 50ms لأن التقنيات المساعدة تعلن فقط التغييرات داخل منطقة معروضة مسبقاً. لا يمكن تأكيد سلوك قارئات الشاشة هنا (لم يُختبر).
- **الحد والطابور لكل موضع:** نموذج لكل موضع `{ visible, queue, pending }`؛ `pending` يحسب toasts المنتظرة إنشاء الحاوية كي لا يُتجاوز الحد باستدعاءات متتالية سريعة.
- **المؤقت:** `setTimeout` مع الزمن المتبقي (يُحفظ عند الإيقاف بـ Hover/Focus)، لا `setInterval`. `duration: 0` بلا مؤقت. المؤقت لا يتوقف في التبويب الخلفي (غير منفذ).
- **i18n الاحتياطي:** نصوص JS (`Close` و`Notifications` وكلمة النوع) تُكتب بالإنجليزية وتُترجم عبر `data-bui-i18n` عند وجود لغة نشطة فقط (`textOf`)، لأن `translate` يرجع المفتاح نفسه بلا لغة (نفس درس Task 13).
- **Playground لمكون JS مدير:** المعاينة زر يشغّل `BUI.toast.show` بالكائن نفسه الذي يُولَّد منه سطر JavaScript في Code Output (دالة `toOptions` واحدة ودالة `literal` تهرّب `'` و`\`)، فلا يختلفان. سكربت الصفحة بعد `playground.js`.
- **Fixture:** `tests/manual/alert-toast.html` (انظر ARCHITECTURE.md).

### إضافات Task 16 (Positioning Engine وPopover وMenu)
- **المحرك قياس لا CSS:** `BUI.position` يقيس مستطيل المرتكز واللوحة (`getBoundingClientRect`) ويضع `left/top` بالبكسل مع `position: fixed`، فالإحداثيات فيزيائية بطبيعتها. المنطقي هو الإدخال (`start/end`) ويُحوَّل بحسب `direction` المحسوب للمرتكز. السهم يستعمل الجانب الفيزيائي `data-bui-side` (استثناء موثق من قاعدة Logical Properties في CSS السهم فقط). القياس يجري والعنصر عند `left: 0; top: 0` كي لا يضيق عرضه (Shrink-to-fit) قرب الحافة اليمنى، ويُعاد مرة واحدة إن تغير حجمه بعد تطبيق `--bui-position-available-*` (Menu طويل يتمرر). التقريب لبكسل الجهاز لا يتجاوز حدود Shift (لوحظ تجاوز 0.33px قبل التصحيح).
- **القياس:** الحجم يؤخذ من `getBoundingClientRect` لا `offsetWidth` (الأول كسري)، والحركة تحويلات إزاحة فقط (لا Scale) فلا تغيّر القياس.
- **الطبقة العائمة (`floatingController`) مشتركة** بين Popover وMenu وستستخدمها Select وغيرها: تنقل اللوحة إلى مضيفها عند الفتح وتعيدها مكانها بعلامة تعليق عند الإغلاق، وتفتحها في الـ Top Layer بـ `popover="manual"` + `showPopover()` حين يتوفر الـ API وإلا `position: fixed` بـ `z-index` من Token، وتنسخ `data-bui-mode` و`data-bui-theme` و`dir` و`lang` من أقرب نطاق للمرتكز إلى اللوحة المنقولة (تُزال عند الإغلاق)، ولها مستمعو `document` واحد (`pointerdown` و`focusin` و`keydown` في Capture) يُضافون عند أول طبقة ويُزالون عند آخر طبقة.
- **المضيف:** `body`، أو الـ `<dialog>` المفتوح الذي يحوي المرتكز (Dialog أو Drawer) لأن `showModal()` يجعل ما خارجه inert (قياس Task 15). الاعتماد على خطاف `overlayHooks`: أي طبقة عائمة لم يعد مضيفها أعلى Overlay تُغلق (`source: "overlay"`).
- **قواعد الإغلاق:** النقر خارج اللوحة والمرتكز (وخارج أي طبقة ابنة: قائمة داخل Popover لا تُغلق الأب)، Esc للطبقة العليا وحدها (مع `preventDefault` و`stopPropagation` في Capture فلا يغلق Dialog خلفها)، وخروج التركيز إلى خارج الطبقة (Click وMenu فقط). Trigger اليدوي لا يُغلق إلا بـ `hide()` وEsc.
- **التركيز:** Popover click/API ينقل التركيز إلى أول عنصر قابل للتركيز في اللوحة (أو اللوحة نفسها بـ `tabindex=-1`)، وTab من آخر عنصر يغلق ويعيد التركيز للمرتكز فيكمل المتصفح من المرتكز (تجنباً لخروج ترتيب Tab عن موضع اللوحة في DOM). Menu: العناصر `tabindex=-1` والتركيز بالسكربت (Roving)، والمرتكز نقطة Tab واحدة.
- **الحالة بالسمة:** `aria-expanded` على المرتكز، `.is-open` على اللوحة (لا سمة قياسية للعرض)، `aria-checked` للعناصر، `aria-disabled` للعنصر المعطل (يبقى قابلاً للوصول بالأسهم حسب نمط ARIA).
- **Tokens:** `--bui-popover-*` و`--bui-menu-*` في الطبقة 3 من مقاسات ألوان وظلال عامة. خصائص `_` داخلية للاتجاه الفيزيائي للحركة (`--bui-popover-_dx/_dy`) و`--bui-menu-_mark`.
- **ما لم يُنفَّذ:** حركة خروج للوحة، Submenus، السحب باللمس، Tooltip (مهمة لاحقة). تذكير للمهام اللاحقة: `floatingController` داخلي (غير مُصدَّر). Select وDate Picker إن بُنيا داخل `baset-ui.js` يستعملانه مباشرة؛ وإن كانا Extension فتحتاج تلك المهمة قراراً بتصديره، وإلا ستظهر قوائمهما inert داخل Dialog.
- **Fixture:** `tests/manual/popover-menu.html` (انظر ARCHITECTURE.md).

### إضافات Task 17 (Select)
- **الأصلي مصدر الحقيقة (مكون فوق عنصر نموذج):** المكون يغلّف `<select>` ويبقيه في الصفحة (`bui-select__native`: شفاف فوق المكون، `aria-hidden` و`tabindex="-1"`، **لا** `display:none` ولا `inert` لأن رسالة التحقق ومرتكز `invalid` يحتاجان عنصراً قابلاً للتركيز)، فيبقى Submit وReset وFormData وrequired للمتصفح. الاختيار الداخلي (`Map` بترتيب الاختيار) يُكتب إلى الأصلي في `commit()` الوحيدة، ويصدر `input` ثم `change` الأصليان عند اختيار المستخدم فقط (علَم يمنع المعالج الداخلي من إعادة القراءة)، و`setValue()` يصدر `bui:select:change` بلا حدث أصلي. التغيير الخارجي يُلتقط: `change` من الخارج وReset (بعد مهمة واحدة لأن المتصفح يعيد الاختيار الافتراضي بعد الحدث) وMutationObserver على `disabled/class/aria-invalid/required/multiple` وعلى الخيارات (Static فقط). `observer.takeRecords()` بعد كل كتابة ذاتية لتجنب الحلقة. `focus` على الأصلي (نقر Label أو التحقق) يحوّل التركيز إلى الـ combobox، و`invalid` أيضاً.
- **الاختيار الوهمي للـ Placeholder:** `<option value="">` الأول لا يُدرج في القائمة ونصه هو الـ Placeholder. من دونه يُضبط `selectedIndex = -1` عند البدء وبعد Reset (المتصفح يعيد اختيار أول خيار عند Reset) إلا إن وُجد `selected` في الـ Markup.
- **Remote:** الأصلي يحمل `<option selected>` للمختار فقط (تُعاد كتابته مع كل تغيير) فيُرسل مع النموذج حتى لو لم يكن في الصفحة المحملة. `token` لكل طلب (تجاهل الإجابة المتأخرة) و`AbortController`. التحميل كسول عند أول فتح. نتيجة فاشلة أو فارغة لا تُحفظ (فتح لاحق يعيد الطلب). `perPage` و`debounce` و`loadMore` خيارات للـ Remote فقط. ما لم يُنفذ: ترويسات مخصصة ونقل بديل (`fetcher`) ومعاملات بأسماء قابلة للضبط (الأسماء ثابتة `page` و`perPage` و`search`).
- **الرسم التدريجي:** `appendUpTo(limit)` يرسم الدفعة التالية (100) ويحافظ على استمرارية المجموعة (`optgroup`) بين الدفعات، و`setActive` يرسم حتى الفهرس المطلوب. `aria-setsize` و`aria-posinset` لأن الجزء المرسوم ليس القائمة كلها. المقياس والقرار في CHANGELOG.
- **ARIA:** عنصر الـ combobox هو الإدخال (Searchable) أو منطقة القيمة (غير Searchable)؛ المنطقة تحوي أزرار (حذف Tag) لذلك تُخفى `aria-hidden` وتبقى للفأرة واللمس، والبديل Backspace. اسم الـ combobox من `el.labels` (تُعطى الـ Labels معرفات مؤقتة وتُزال عند `destroy`).
- **تعديل الطبقة العائمة (داخلي):** `floatingController` يقبل `control` اختيارياً (عنصر يحمل `aria-expanded`، الافتراضي المرتكز) لأن الـ combobox داخل منطقة المرتكز وليس المرتكز. لوحة Select لا تأخذ التركيز أبداً (`mousedown` على اللوحة يُمنع) والتركيز يبقى على الـ combobox مع `aria-activedescendant`، فلا `restoreFocus`.
- **Playground:** المعاينة هي المكون الحقيقي بـ Hooks (`BUI.destroy(frame)` ثم `BUI.init(frame)`). الأمثلة المهيّأة بـ JS في صفحة التوثيق لها كتل كود صريحة لأن `docs.js` يولد الكود من الـ DOM بعد التهيئة فيعرض الغلاف المولد.
- **Fixture:** `tests/manual/select.html` و`documentation/assets/data/select-countries.json` (انظر ARCHITECTURE.md).

### إضافات Task 18 (Accordion وPagination)
- **دالة خالصة مفصولة عن الواجهة:** `BUI.paginate` لا تلمس DOM ولا تخزن حالة، وتُرجع نموذج الصفحات الذي يرسمه `BUI.pagination` وستعيد استعماله DataTable (Extension لاحق، والـ Core لا يعرف الـ Extensions فلذلك الدالة في الـ Core). **الخوارزمية:** أول صفحة وآخرها دائماً، والحالية وحولها `siblings`، وقطع للباقي؛ فوق `siblings * 2 + 5` صفحة يبقى عدد العناصر ثابتاً (حتى لا يتغير عرض المكون أثناء التنقل). بشرط `left > 3` و`right < totalPages - 2` لإظهار القطع، فالقطعة تمثل صفحتين على الأقل دائماً (الصيغة الأولى `left > 2` كانت تُنتج قطعة تخفي صفحة واحدة، واكتُشف ذلك بالاختبار الفعلي وصُحح). عدد الصفحات لا يقل عن 1 حتى لو الإجمالي 0. المدخلات تُقص لأرقام صحيحة، والقيمة غير الصالحة تُستبدل بالافتراضي مع تحذير (وفي `update()` تبقى القيمة الحالية).
- **الأيقونات بأقنعة CSS داخل الـ Core:** مؤشر Accordion وأسهم Pagination أقنعة `mask` بـ data URI من **المسارات نفسها** لأيقونات `caret-down` و`caret-left` و`caret-right` في Phosphor (`assets/icons/regular/`)، سابقة Select (Task 17) نفسها، لأن JS الـ Core يولد الـ Markup ولا يجوز أن يعتمد على Extension الأيقونات. **ثمن معلن:** النسخ ثلاث (الـ Extension، والمسار هنا) فإن تغيّر رسم أيقونة في المجموعة لزم تحديث CSS يدوياً. أسهم Pagination تنعكس في RTL بـ `:dir(rtl)` على الأيقونة (نفس قرار `bui-icon-flip-rtl`)، ومؤشر Accordion يدور 180 درجة فلا يحتاج انعكاساً. وفي Forced Colors يُعاد تلوين الأقنعة بألوان النظام (`ButtonText` و`GrayText`) وتتميز الصفحة الحالية بزوج `Highlight` (اكتُشف بالاختبار أن الأيقونات كانت تختفي).
- **الحركة بـ Web Animations API لا بـ CSS:** ارتفاع اللوحة من `auto` لا يُحرَّك بـ CSS دون حيل، فيقيس السكربت الارتفاع ويحرّكه ويضع `is-animating` (قص فقط أثناء الحركة حتى لا يُقص ظل أو حلقة تركيز عناصر داخلية في الوضع المستقر). المدة تُقرأ من Token `--bui-accordion-duration` فيجعلها Reduced Motion شبه صفر فيُتخطى الـ animation كلياً. الإغلاق المقاطع بحركة جارية يبدأ من الارتفاع الحالي، والحالة النهائية (`aria-expanded` و`hidden`) تُحدَّد قبل الحركة وبعدها فلا يتغير شيء إن فشلت. `destroy()` يلغي الحركة. قيد: الحركة بـ `height` الفيزيائي، فاتجاه الكتابة العمودي غير مختبر.
- **الحالة بالسمة:** `aria-expanded` على زر Accordion (ولا فئة `is-open` مكررة)، و`aria-current="page"` و`disabled`/`aria-disabled` في Pagination.
- **حدود مثيل مكون متداخل:** عناصر Accordion أبناء مباشرون للحاوية، ولكل حاوية نسخة مستقلة (`entries` تحتوي عناصرها فقط)، فلا يتعامل Accordion خارجي مع أزرار الداخلي. أحداث الداخلي تصعد للخارجي (تُقارَن `event.target`)، كـ Dialog المتداخل.
- **إكمال الـ Markup:** السكربت يكمل فقط ما غاب (`id` و`aria-controls` و`role="region"` و`aria-labelledby` و`type="button"`) ولا يكتب فوق ما كتبه الكاتب، ويسجل الأصل لـ `destroy()` الذي يعيده. وفي Single مع أكثر من عنصر مفتوح في الـ Markup يبقى الأول فقط (تحذير). **Playground:** يحترم هذه القاعدة في `template` (العنصر الثاني لا يبدأ مفتوحاً مع الأول في Single) كي لا يختلف الكود المعروض عن المعاينة.
- **إلغاء `beforeclose`:** في Single، فتح عنصر يطلق `beforeclose` للمفتوح (`source: "sibling"`)، فإن ألغاه المستمع أُلغي الفتح كله (القيمة الراجعة false) وبقيت الحالة كما هي.
- **Pagination تعيد رسم DOM كاملاً عند كل تغيير**، فتحفظ المفتاح (`data-bui-pagination-key`) للعنصر المركّز قبل الرسم وتعيد التركيز بعده، وتنتقل للصفحة الحالية إن صار العنصر معطلاً. الإعلان `role="status"` عنصر ثابت خارج القائمة لا يُعاد بناؤه، ويكتب النص عند تغيير المستخدم فقط.
- **الوضع المضغوط Mobile First:** الأساس يخفي الأرقام والقطع (`bui-pagination--collapse`) ويُظهر نص الحالة، ومن 576px (`SM`) يُعكس ذلك. هو الافتراضي للسكربت (`collapse: true`) ومعطل في HTML المكتوب يدوياً ما لم يُضف الصنف. نقطة التحويل ثابتة ولا نسخ لـ `md` و`lg`. **Playground:** معاينته حاوية، فتبديل العرض فيها لا يفعّل الـ Media Query (موثق في صفحة المكون).
- **حدود الحاويات:** `overflow: hidden` على `.bui-accordion` (لقص الزوايا المنحنية) يقص أي عنصر عائم يخرج عن حدودها من داخل لوحة (قوائم Popover/Menu تنتقل إلى `body` فلا تتأثر؛ ظل عنصر داخلي قد يُقص عند الحافة). حلقة التركيز للأزرار مرسومة داخلها بـ `outline-offset` سالب لهذا السبب.
- **Fixture:** `tests/manual/accordion-pagination.html` (انظر ARCHITECTURE.md).

### إضافات Task 19 (Carousel، أول Extension بـ JavaScript)
- **Extension بالواجهة العامة فقط:** الملف IIFE يتحقق من `window.BUI` ثم يستعمل `BUI.register` و`BUI.locale` و`BUI.utils` وسياق `create()` (`ctx.log` و`ctx.trigger`). دوال الـ Core الداخلية (`listen` وجلب النص الاحتياطي `selectText`) غير مصدّرة فتُكتب نسخة صغيرة منها داخل الـ Extension. ملاحظة للمهام اللاحقة: أي Extension يحتاج `floatingController` (الطبقة العائمة) يحتاج قراراً بتصديره، انظر تنبيه Task 17.
- **الحركة بـ CSS وحده:** السكربت لا يقيس شيئاً ولا يحرك العناصر؛ يضع خصائص مخصصة داخلية (`--bui-carousel-_per-view` و`_index` و`_drag`) على الجذر، والـ CSS يحسب الإزاحة بالنسب المئوية: `translateX(_dir * _index * (_slide + gap) + _drag)` حيث `_slide = (100% - (n-1)*gap) / n`، والنسبة في `translate` تُحسب على عرض المسار نفسه (يساوي الـ Viewport) فيصح الحساب بلا قياس وبلا معالج Resize. **الاتجاه:** علم `--bui-carousel-_dir` يساوي -1 ويصير 1 بـ `:dir(rtl)` (نفس قرار Drawer)، والـ JS يقرأ الاتجاه من `getComputedStyle(el).direction` للأسهم والسحب فقط. Fade: الشرائح في خلية Grid واحدة وتتغير الشفافية، و`visibility` تتأخر بمدة الحركة فلا تبقى الشريحة المخفية قابلة للتفاعل.
- **الحالة:** `is-active` على كل شريحة في العرض، والباقي `inert` و`aria-hidden` (يُعاد الأصل في `destroy()`). `aria-disabled` لا `disabled` لأزرار الطرف حتى لا يضيع التركيز (يتجاهلها `go()`). `is-playing` على زر التبديل (لا سمة قياسية) و`aria-current` على المؤشر الحالي، وتنقل المؤشرات بـ Roving tabindex (نقطة Tab واحدة).
- **المؤقت:** `setTimeout` متسلسل (لا `setInterval`) يُعاد جدولته بعد كل حركة. حالة التشغيل `playing` (ما يراه الزر) منفصلة عن التعليقات المؤقتة `holds` (Hover وFocus والسحب والصفحة المخفية) التي لا تطلق أحداثاً. **البدء الصريح** بالزر أو `play()` يتجاهل Hover وFocus القائمين حتى يغادرهما المستخدم (وإلا لا يعمل الزر ما دام المؤشر فوقه). Reduced Motion: لا يبدأ تلقائياً، ويتوقف إن فُعّل أثناء التشغيل (`source: reduced-motion`)، والمدة تصفَّر بـ Token فتصير الحركة فورية.
- **Live Region:** `aria-live` يُحدَّث مع حالة المؤقت (`off` حين يعمل فعلاً، `polite` غير ذلك) في دالة الجدولة نفسها، وليس عند تغير الشريحة، فلا يتغير الوصف والنص معاً. النص "Slide x of y" يُكتب دائماً عند التغيير.
- **السحب:** Pointer Events على الـ Viewport مع `touch-action: pan-y` (المتصفح يمرر رأسياً ونحن نأخذ الأفقي). يبدأ بعد 6px أفقية (الرأسي أكبر يتخلى عنه)، ويلتقط المؤشر (`setPointerCapture`) عند البدء فقط حتى لا يتعطل النقر العادي، ويلغي النقر الذي يلي السحب (لمدة قصيرة)، ويستثني `input` و`textarea` و`select` وعناصر `contenteditable`، ويتجاهل أحداث Viewport متداخل. القرار: مسافة >= 15% من العرض (بين 30 و80px) أو سرعة > 0.5px/ms مع 20px. مقاومة عند الحافة بلا Loop (x0.25). في Fade لا إزاحة حية لكن العتبة نفسها.
- **Markup ملك للصفحة:** الشرائح والـ Viewport والمسار من الكاتب فقط، والسكربت يبني الضوابط ومنطقة Live ويعيد كل سمة غيّرها في `destroy()` (مختبر: Markup مطابق حرفياً). الخيارات غير الصالحة تُرفض بتحذير `[BUI] Carousel:` مع إبقاء القيمة السابقة.
- **Loop قرار:** التفاف (Wrap) بلا نسخ مكررة: التالي من الأخيرة يعود للأولى بحركة تمر على كل الشرائح. البديل (نسخ على الأطراف) يضيف شرائح DOM وتعقيد ARIA وتركيز، وأُجّل. موثق في الصفحة والـ ROADMAP.
- **Playground:** المعاينة هي المكون الحقيقي بـ Hooks (`BUI.destroy(frame)` ثم `BUI.init(frame)`)، والمعاينة حاوية لا Viewport فلا تفعّل `perViewSm` وأخواتها (موثق في فقرة Customize). مثال JavaScript في الصفحة يستعمل `BUI.carousel(el)` (تعيد النسخة الموجودة) لأن سكربت الصفحة يعمل قبل التهيئة التلقائية.
- **Fixture:** `tests/manual/carousel.html` (انظر ARCHITECTURE.md).

### إضافات Task 20 (Date Engine وCalendar وDate Picker وTime Picker)
- **التاريخ تقويمي لا لحظة:** التاريخ نص `YYYY-MM-DD` (لا زمن ولا منطقة)، ويُقبل `Date` (بحقوله المحلية) و`{ year, month, day }`. كل الحساب على أرقام أيام UTC (`setUTCFullYear` لتفادي قاعدة السنوات 0-99)، فتغيير التوقيت الصيفي لا يحرّك تاريخاً (مقاس في 4 مناطق زمنية). التنسيق بـ `Intl.DateTimeFormat` بالمنطقة `UTC` لتاريخ منتصف النهار UTC فيبقى اليوم نفسه. `calendar: 'gregory'` تُفرض دائماً (لغات مثل `ar-SA` تفترض غير الميلادي). "اليوم" فقط يستعمل الساعة المحلية أو `timeZone`.
- **أول يوم أسبوع:** `Intl.Locale.getWeekInfo()` (أو `weekInfo`) ثم جدول مناطق احتياطي؛ الأخير غير مختبر خارج Chromium. مقياس Intl: 1 الاثنين إلى 7 الأحد، ويُحوَّل إلى 0 الأحد.
- **القيمة نص واحد:** المنتقيات تحمل القيمة كنص في العنصر الأصلي (`2026-11-29` أو `a/b` أو `HH:mm`) وتحوّل إلى الشكل العام (`getValue`) عند الخروج، فالأصلي هو ما يُرسل ويُقرأ في Reset. المدى فاصل ISO 8601 (`/`) في حقل واحد (بديل حقلين مخفيين لم يُعتمد لتبقى الصيغة حقلاً واحداً).
- **الغلاف المشترك `pickerShell` (داخلي):** يتبع نمط Select (الأصلي مخفي فوق المكون بـ `opacity: 0` وبلا `display:none` ليبقى هدف رسالة التحقق، وتحويل التركيز إلى الحقل المرئي، وReset بعد مهمة، وMutationObserver على الخصائص). يستقبل `spec` (coerce وformat وparseText وcheck وbuildPanel وsyncPanel وonOpened وdestroyPanel)، فيُكتب Date Picker وTime Picker بمنطقهما فقط. اللوحة تُبنى عند أول فتح (كسول). **الأصلي يُحوَّل إلى `type="text"`** (ويُعاد في `destroy()`) لأن `type="date"` لا يقبل المدى ولا يحتفظ بقيمة نص غير صالح.
- **التحقق بالنموذج الأصلي:** نص غير صالح أو تاريخ غير متاح: القيمة الأصلية تصير فارغة و`setCustomValidity(message)` (فيمنع الإرسال وتظهر رسالة المتصفح)، مع `is-invalid` و`aria-invalid` ومنطقة حالة. `required` يفحصه المتصفح على القيمة الفارغة. `min` و`max` الأصليان تُقرآن إن لم تُعطَ الخيارات (المتصفح لا يفحصهما على `type=text`، فالفحص بالمكون).
- **الإدخال بالنص:** يُفحص عند `change` (blur) أو Enter؛ Enter تثبت النص المتغير وتمنع الإرسال، وEnter الثانية ترسل. الصيغة تقبل رقماً أو رقمين لـ M وD، وأرقاماً لاتينية وعربية وفارسية، وصيغة ISO دائماً. الأسماء من Intl للغة النشطة (مقارنة غير حساسة للحالة).
- **اللوحة والتركيز:** الطبقة العائمة المشتركة بخيار `control` (زر الفتح يحمل `aria-expanded` بينما المرتكز الحاوية بأكملها فلا يُغلق نقر زر الفتح اللوحة ثم يعيد فتحها). `restoreFocus` يعالجه الغلاف بنفسه: إلى زر الفتح أو الحقل بحسب من فتح. Tab خارج آخر عنصر في اللوحة يغلق ويركّز زر الفتح (فيكمل المتصفح بعده)، وShift+Tab من أول عنصر يعيد للحقل. اللوحة غير مودال (تتفق مع Popover).
- **Calendar:** شبكة ARIA بـ `td` قابلة للتركيز (roving tabindex) لا أزرار داخل الخلايا (نمط APG)؛ تُعاد رسمها كاملة عند كل تغيير مع حفظ التركيز، ومعالجات مفوضة واحدة على الجسم. ستة أسابيع دائماً (ارتفاع ثابت). الفرق بين `aria-selected` للأيام داخل المدى (كلها `true`) والمظهر: التعبئة الدائرية للطرفين فقط (`:not(.is-in-range)`) والوسط بخلفية فاتحة. التركيز على يوم معطل مسموح، والتحديد لا. التركيز لا يخرج عن min وmax.
- **Time Picker:** القوائم `listbox` بـ `aria-activedescendant` (التركيز على القائمة لا الخيارات) والاختيار يتبع التركيز فيتغير `bui:time-picker:change` مع كل خطوة (موثق). الخطوة (`minuteStep`) يجب أن تقسم 60 والقيمة غير المطابقة للخطوة غير صالحة (كـ `step` الأصلي). 12 ساعة: الواجهة فقط، والقيمة 24 ساعة دائماً.
- **Playground:** المعاينة هي المكون الحقيقي بـ Hooks (`BUI.destroy(frame)` ثم `BUI.init(frame)`). كتل الكود في أمثلة الصفحات صريحة لأن `docs.js` يولد الكود من DOM بعد التهيئة فيعرض الغلاف المولد. اللوحة العائمة تتموضع من الـ Viewport لا من حاوية المعاينة.
- **Fixture:** `tests/manual/date-time.html` (انظر ARCHITECTURE.md).
- **Extension بعد أن نُفذت في الـ Core (قرار المالك النهائي):** نُفذت المهمة أولاً داخل `baset-ui.js` ثم نُقلت كما هي إلى `baset-ui-datetime.js/css` (الواجهات والسلوك لم تتغير، واختُبرت كلها مجدداً). ما تغير فقط: الاعتماد على الواجهة العامة (`BUI.register` و`BUI.locale` و`BUI.utils.isPlainObject` و`BUI.utils.uid` و`BUI.log`) ونسخ دالتين داخليتين صغيرتين (`listen` وجلب النص الاحتياطي، كما في Carousel)، والطبقة العائمة عبر `BUI.floating`. **حل تنبيه Task 17 و19:** كانت `floatingController` غير مصدّرة فلا يستطيع Extension استعمالها (وإلا ظهرت قوائمه inert داخل Dialog)؛ صُدّرت بسطر واحد في الـ Core (+195 بايت). أي Extension جديد يحتاج لوحة عائمة يستعمل `BUI.floating` بالعقد الموثق في [JAVASCRIPT_API.md](JAVASCRIPT_API.md).
- **ما لا يزال تحذيراً:** `BUI.floating` واجهة داخلية قد تتغير قبل 1.0؛ تغيير عقدها يتطلب تحديث Extension التواريخ معها.

### إضافات Task 21 (DataTable، Extension)
- **المكون الذي يلف عنصراً موجوداً:** السكربت ينشئ حاوية قبل `<table>` وينقله إليها، ويحتفظ بما يلزم (`class` و`aria-label` و`aria-busy` والـ `thead` الأصلي وصفوف `tbody` ومكانها) لـ `destroy()`. مقاس: `innerHTML` للأب قبل التهيئة وبعد `destroy()` متطابق حرفياً (مع الفرز والتحديد والبحث بينهما)، و60 دورة إنشاء/تدمير بلا عقد ولا مستمعي `document` زائدين.
- **الصفوف في الذاكرة وصفحة واحدة في DOM:** كل صف `{ id, data, vals, el }`؛ صفوف `<tbody>` الأصلية تُقرأ مرة وتُفصل (تُعاد عند `destroy()`)، وصفوف `data` تُبنى عند الرسم فقط. الفرز على مصفوفة مفاتيح مخزنة (`sv`) وبحث بنص معرّف مسبقاً (`text`) يُحسب مرة. فيبقى 10,000 صف سريعاً (انظر CHANGELOG).
- **الفرز:** ثابت (الفهرس كفاصل)، والقيم الفارغة آخراً في الاتجاهين، النوع من `data-bui-type` أو كشف تلقائي للأرقام (لاتينية وعربية)، `Intl.Collator` بـ `numeric: true` للنص، والتاريخ بـ `Date.parse` (استعمل `data-bui-value` بصيغة ISO).
- **المكونات المضمنة تُدار بدورة حياتها:** `BUI.select` (حجم الصفحة) و`BUI.popover` (الأعمدة) و`BUI.pagination` تُنشأ وتُدمر مع إعادة بناء الشريط. **تنبيه:** Popover ينقل لوحته خارج الشريط أثناء الفتح، فأحداث `change` لعناصرها تُسمع على اللوحة نفسها لا على الشريط (خطأ حقيقي اكتُشف بالاختبار). و`BUI.pagination` يصدر `change` بـ `source: api` عند `update()` فيتجاهله المكون (لا حلقة).
- **اسم الخيار لا يطابق مكوناً مسجلاً** (`paginate` لا `pagination`): انظر NAMING_CONVENTIONS.md.
- **التحديد عبر الصفحات بالمعرّف:** `Map` من id إلى الصف. في Remote بلا `idKey` المعرّف هو الموضع (`#n`) فيثبت ما دام ترتيب الخادم ثابتاً (موثق).
- **Playground:** المعاينة هي المكون الحقيقي بـ Hooks (`BUI.destroy(frame)` ثم `BUI.init(frame)`)، وخيار Remote يقرأ من Fixture الصفحة. `template` يحذف القيم الافتراضية (`paginate` و`page-sizes` يُكتبان فقط حين `false`).
- **Fixture:** `tests/manual/datatable.html` (انظر ARCHITECTURE.md).

### إضافات Task 22 (Charts، Extension بمحرك SVG خاص)
- **التنفيذ بلا مكتبة:** المحرك يرسم SVG بإحداثيات **فيزيائية** يحسبها السكربت (الـ SVG نفسه `direction: ltr`)، فالـ Logical Properties لا تنطبق داخل الرسم. الاتجاه يُعالَج بقيمة `mirror` (تلقائياً من `direction` المحسوب للعنصر): تدخل دالة `catCenter/vx` علماً يعكس المحور، فلا نسخة ثانية من الرسم لـ RTL. نصوص الـ SVG بـ `text-anchor` فيزيائي (`start` و`end` و`middle`) محسوب بحسب الجهة.
- **المقياس:** نطاق القيم من بيانات السلاسل الظاهرة (مع الصفر دائماً لـ bar وarea)، ثم `niceScale` يختار خطوة 1 أو 2 أو 5 x 10^k ويحسب العلامات بأعداد صحيحة مضروبة في الخطوة (`parseFloat(toPrecision(12))` لتفادي ضجيج الفاصلة العائمة). `yMin`/`yMax` يثبتان طرفاً (وإن لم يكن `yMin` أقل من `yMax` تُهملان معاً بتحذير). تسميات المحور المدمجة (`notation: 'compact'`) من 10,000. عرض التسميات يُقاس بـ `getComputedTextLength` على عنصر `text` في الـ SVG الموصول بالمستند (النص يجب أن يُعرض ليُقاس)، ثم تُحسب الهوامش من الأعرض ويُحذف كل n-ـاً تسمية فئة (ويُقصّ النص بـ `…`) لتفادي التداخل.
- **التصميم من حالة واحدة:** `redraw()` يبني SVG جديداً كاملاً (يستبدل القديم بعد إدراج الجديد ليقاس) ويُرجع كائن `scene` (المراسي والحدود ودوال `catFromPoint/serFromPoint` وطبقة العنصر النشط)، والمؤشر والكيبورد يقرآن منه. الطبقة النشطة (خط مؤشر وشريط وحلقة وTooltip) تُعاد رسمها وحدها عند تغير النقطة فلا إعادة رسم كاملة. تبديل Legend يعيد رسم الـ SVG فقط (لا القائمة) فيبقى التركيز على الزر.
- **الحالة بالسمة:** `aria-pressed` لعناصر Legend (`is-hidden` للمظهر) و`aria-disabled` لآخر سلسلة ظاهرة. فئات الحالة التي يضعها السكربت على الجذر: `is-animating` و`is-mirrored` و`is-empty` و`bui-chart--horizontal`.
- **الحركة:** CSS فقط (`animation` بـ `both`) على عناصر الرسم؛ الأعمدة تنمو من خط الأساس بـ `transform-origin` بالبكسل يضعه السكربت (`transform-box: view-box`) فتصح للقيم السالبة والعكس. الحركة تعمل في الرسم الأول وبعد `update()` فقط، وتُلغى مع Reduced Motion (فئة `is-animating` لا تُضاف أصلاً، وقاعدة `@media` تحميها). لا مؤقتات.
- **الألوان:** `--bui-chart-1` إلى `8` في الطبقة 3 من الألوان الدلالية، ما عدا بنفسجي وتيل (قيمتان خام في نطاقي الوضعين داخل ملف الـ Extension، لأن الـ Core فيه ستة ألوان فقط). التباين مقاس: كل لون سلسلة 3:1 أو أكثر على خلفية الصفحة وسطح الـ Card في default وocean وLight وDark (الأدنى 4.68:1). **اللون ليس الإشارة الوحيدة** في الخطوط (شكل علامة لكل سلسلة وتظهر في Legend وTooltip)؛ في الأعمدة والشرائح يبقى اللون وحده داخل الرسم والأسماء في Legend وTooltip والإعلان والجدول (حد موثق).
- **إمكانية الوصول:** الـ SVG `role="img"` مسمى بـ `<title>` وموصوف بـ `<desc>` (يُولَّد ملخص إن لم يُكتب وصف) وكل ما بداخله مخفي عن التقنيات المساعدة، والبيانات تُتاح بثلاث طرق: إعلان الكيبورد (`role=status` مهذب) وLegend والجدول الحقيقي. حاوية الرسم `role="group"` قابلة للتركيز (نقطة Tab واحدة) بأسهم تتبع الاتجاه المرئي. **ترتيب Tab:** أزرار Legend ثم زر الجدول ثم المخطط (ترتيب DOM الشريط أولاً).
- **خيار المستوى الأعلى `options`:** كائن متداخل (يطلبه نص المهمة `{ type, data, options }`)، يدمجه الـ Core بـ `deepMerge` ويتحقق منه المكون بنفسه (النوع والمدى لكل خيار، والاسم المجهول تحذير)، وسمته `data-bui-options` نص JSON. `data` بقيمة افتراضية `null` فيقبل أي نوع (الـ Core لا يتحقق من نوعه)، ويُقرأ من JS ثم السمة `data-bui-data` ثم وسم `<script type="application/json">` الابن. البيانات تُنظَّف في `normData` (أرقام منتهية أو `null`، طول يطابق `labels`، تحذير مرة واحدة) فلا ينكسر الرسم ببيانات سيئة.
- **`update(arg)`:** كائن فيه `labels` أو `series` = بيانات جديدة (كما يطلب النص `update(data)`)، وإلا `{ type, data, options }` (و`options` يُدمج في الحالية). تغيير البيانات أو النوع يعيد إظهار كل السلاسل.
- **التنظيف:** `destroy()` يفصل `ResizeObserver` و`MutationObserver` ومستمعي `window` و`document.documentElement` ويلغي `requestAnimationFrame` المعلق ويعيد `innerHTML` والصنف الأصليين (يشمل وسم JSON). مقاس: 60 دورة بلا تسرب عقد ولا مستمعين (CDP)، ولا إعادة رسم بعد `destroy`.
- **Playground:** المعاينة هي المكون الحقيقي بـ Hooks (`BUI.destroy(frame)` ثم `BUI.init(frame)`)؛ `template` يولّد HTML (وسم JSON مع `data-bui-options` بالقيم غير الافتراضية فقط) من بيانات بمعادلة ثابتة. تحقق الاختبار الآلي: المخطط المبني من نص Code Output يطابق SVG المعاينة حرفياً (60 حالة).
- **Fixture:** `tests/manual/charts.html` (انظر ARCHITECTURE.md).

### إضافات Task 23 (Maps، Extension فوق مكتبة طرف ثالث)
- **المكتبة الخارجية تفصيل تنفيذ خاص لا واجهة عامة:** الـ Extension يأخذ Leaflet (`window.L`) مرة واحدة، ويستدعي `L.noConflict()` ويحذف `window.L` و`window.leaflet`، ولا يمرر كائنات Leaflet إلى المستخدم (المقابض `handle` كائنات خاصة بنا). فالعقد الموثق هو `BUI.map`، وتغيير المكتبة لاحقاً لا يكسره. التحميل يدوي بالترتيب (`vendor/leaflet.js` ثم `baset-ui.js` ثم الـ Extension)، بلا سكربتات ديناميكية ولا CDN. غياب المكتبة لا يرمي: `showFallback()` ثم الحدث `error`، ويعيد `refresh()` أو زر المحاولة التهيئة إن حُمّلت لاحقاً (وإعادة محاولة واحدة عند حدث `load` للنافذة).
- **تنظيف Leaflet 1.9.4 ناقص (اكتُشف بالقياس):** `map.remove()` يترك مستمعي الحاوية (نحو 22 مستمعاً و15 عقدة لكل دورة على عنصر ثابت) فتبقى الخريطة الميتة حية. العلاج في `destroy()`: `map.remove()` ثم `Leaflet.DomEvent.off(el)`. **لا يُستدعى `map.off()` قبل `remove()`** (جربناه: يمنع تنظيف Leaflet الداخلي فيسوء التسرب). اختبار التسرب لازم بعنصر **ثابت** يُعاد استعماله (حاوية جديدة تُحذف كل دورة تخفي المشكلة لأن المهملات تُجمع معها).
- **Lazy Init:** `IntersectionObserver` بهامش 200px، فالخريطة خارج الشاشة لا تنشئ Leaflet ولا تطلب بلاطات، وخريطة داخل Dialog مغلق (`display: none`) تبدأ عند فتحه. قبل البدء: صنف `is-loading` وعنصر `bui-map__placeholder` (`aria-hidden`). `ResizeObserver` يستدعي `invalidateSize()` مدمجاً بـ `requestAnimationFrame`. `destroy()` قبل البدء يفصل المراقب فلا يبدأ بعده.
- **ملكية الـ DOM:** الـ Leaflet يملك `el` (الحاوية) وأبناءه الجدد. يحفظ السكربت `class` و`style` و`role` و`aria-roledescription` و`aria-label` و`aria-describedby` و`tabindex` الأصلية ويعيدها في `destroy()` (مقاس: `outerHTML` مطابق للمكتوب)، ويزيل العناصر التي أضافها (الوصف والـ placeholder والحالة وكل `leaflet-*`). قائمة الأماكن `ul.bui-map__places` تبقى ملك الكاتب: تُنسخ محتويات العناصر إلى الـ Popups ولا تُنقل.
- **مزود البلاطات إعداد:** ثلاث طبقات تُدمج بالترتيب: الافتراضي المبني، ثم `BUI.map.config({ tiles })` (متغير على مستوى الملف)، ثم خيار الخريطة. كل مفتاح يُتحقق منه (النوع والمدى) والمجهول يحذر. `BUI.map.config` خاصية على الـ Factory المرجع من `register()` (لا تعديل في الـ Core). **الإشارة للمصدر:** تمر على قائمة سماح (قالب `template` خامل) قبل أن تدخل Leaflet الذي يضعها بـ `innerHTML`، لأنها قد تأتي من `data-bui-tiles`؛ وعلى بلاطات OSM تُفرض الافتراضية إن غابت إشارة OpenStreetMap. روابط الإشارة `target="_blank" rel="noopener noreferrer"`. صور البلاطات بـ `referrerPolicy: "strict-origin-when-cross-origin"` صريحة (تتفوق على سياسة الصفحة، فلا تحجب صفحة بـ `no-referrer` البلاطات).
- **نصوص آمنة في الـ Popups:** نص `popup` يُبنى بـ `textContent` (لا `innerHTML`)، وعنصر `Element` يُستعمل كما هو، ومحتوى عنصر القائمة في الـ Markup نص كاتب الصفحة (موثوق) يُنسخ. أسماء الأيقونات تُتحقق بنمط kebab-case قبل أن تدخل `html` العلامة.
- **العلامات:** `L.divIcon` بصنف `bui-map__marker` وأيقونة المكتبة داخله (`bui-icon-solid bui-icon-{name}`) وبالحجم الفعلي بالبكسل من Token `--bui-map-marker-size` (يُقاس بعنصر مؤقت لأن rem يتغير)؛ نقطة الإرساء عند 93% من ارتفاع الأيقونة (رأس الدبوس) و`popupAnchor` عند 88%. الدقة مقاسة: رأس كل دبوس ضمن 2.5px من إسقاط Mercator للإحداثي. **Enter لا يطلق `click` في Leaflet بل `keypress`** (اكتُشف بالاختبار) فيعالج المكون الحدثين، وSpace يحوَّل إلى `click` يدوياً.
- **التركيز:** فتح الـ Popup بالكيبورد (Enter أو Space، أي `detail === 0` أو `keypress`) ينقل التركيز إلى `.leaflet-popup-content-wrapper` (`tabindex="-1"`, `role="dialog"`, الاسم من العلامة)، والفتح بالفأرة أو اللمس لا ينقله. عند إغلاق Popup كان التركيز بداخله يعود إلى علامته (يُتتبع بـ `focusin` و`focusout` في Capture). **Esc** (Capture على `el`): إن كان Popup مفتوحاً يُمنع الافتراضي والانتشار ويُغلق الـ Popup فقط، فلا يُغلق Dialog حول الخريطة (مقاس).
- **الـ Popup والأزرار:** الـ Popup يُحجَّم ليتسع في الخريطة (`maxWidth` من عرضها ناقص جانب أزرار التكبير) ويُبعد عن أزرار التكبير والإشارة عند التحريك التلقائي (`autoPanPaddingTopLeft/BottomRight` بحسب الاتجاه)، ويُعاد حسابه عند تغير الاتجاه أو الحجم. مقاس: الـ Popup داخل الخريطة ولا يتقاطع مع أزرار التكبير عند 320 و390 و768 في LTR وRTL، وزر إغلاقه عند جهة النهاية.
- **RTL:** Leaflet يستعمل إحداثيات فيزيائية، والخريطة لا تنعكس. الذي يتبع الاتجاه: ركنا أزرار التكبير (`topleft` ← `topright`) والإشارة (`bottomright` ← `bottomleft`) عبر `Control.setPosition`، وزر إغلاق الـ Popup (خصائص منطقية: `inset-inline-end` و`inset-inline-start: auto`، **دون `right: auto`** لأنه يطغى على المنطقية في LTR، وهذا خطأ وُجد بالصور وصُحح)، واتجاه نص الـ Popup (يرث). يُعاد عند `bui:locale:change` وعند تغير `dir` و`lang` و`data-bui-mode` و`data-bui-theme` في `documentElement` أو أقرب سلف (`MutationObserver` واحد). نصوص أزرار التكبير تُحدَّث بإعادة إضافة التحكم (الخيارات `zoomInTitle` و`zoomOutTitle`) لا بتعديل DOM.
- **الحالات:** `is-loading` ثم `is-active` و`is-ready`، أو `is-fallback` عند غياب المكتبة. حالة فشل البلاطات لا فئة لها (رسالة `role="status"` داخل `bui-map__status`)؛ تُكتشف بأحداث الطبقة: `loading` يصفّر عداداً و`tileload` و`tileerror` يعدان و`load` يحكم (لا بلاطة نجحت وفشلت واحدة على الأقل = فشل). `error` يُطلق عند ظهور المشكلة لا كل دورة. الحالة النصية (`bui-map__status`) تُعاد كتابتها عند تغير اللغة.
- **الحركة:** `zoomAnimation` و`fadeAnimation` و`markerZoomAnimation` و`inertia` تُعطل عند إنشاء الخريطة إن كان `prefers-reduced-motion: reduce` (تُقرأ مرة؛ لا متابعة لتغيرها أثناء العمل)، وCSS يصفّر الانتقالات المتبقية (بلا `!important`: خصوصية أعلى من Leaflet).
- **اختبار بلاطات بلا شبكة:** الاختبار الآلي يستبدل خادم البلاطات بـ `route` في Playwright يرد بصور PNG مولدة (شبكة 256x256) وبترويسة تخزين، ويختبر الفشل بـ `abort()`. هذا يختبر **سلوك المكون** (الطلبات والـ Referer المرسل والتخزين والفشل والاستعادة) لا خادم OSM. ما يبقى بلا اختبار: استجابة الخادم الحقيقي (قبول الـ Referer أو حجبه أو تقييده).
- **Playground:** المعاينة هي المكون الحقيقي بـ Hooks (`BUI.destroy(frame)` ثم `BUI.init(frame)`)؛ `template` يولد قائمة أماكن (`data-bui-popup="false"` لإلغاء الـ Popup مع بقاء النص) من `SAMPLE_PLACES` المعلنة. تحقق الاختبار الآلي: خريطة مبنية من نص Code Output تطابق المعاينة (40 حالة)، وتبديلا السحب والعجلة يغيران السلوك فعلاً. المعاينة تُنشئ طلبات بلاطات مع كل تغيير (يخففها تخزين المتصفح).
- **Fixture:** `tests/manual/maps.html` و`tests/manual/fixtures/maps-no-leaflet.html` (انظر ARCHITECTURE.md).

### إضافات Task 24 (Tabs وTooltip)
- **أعلام خاصة تبدل التخطيط كله (Tabs):** الاتجاه (أفقي أو عمودي) يتحكم في اتجاه الـ Flex واتجاه القائمة والتمرير والخط ومواضع مؤشر التحديد وحشوة اللوحة، فكُتب مرة واحدة بخصائص خاصة `--bui-tabs-_box` و`_list` و`_ovx/_ovy` و`_ibs/_ibe/_iis/_iie` و`_ind-bs/_ind-is` و`_line-*`، وتبدلها `--vertical` و`--vertical-{bp}` (داخل `@media (min-width)`) بدل تكرار القواعد. الخصائص المنطقية تجعل مؤشر العمودي على جهة النهاية في RTL بلا قواعد إضافية؛ الاستثناء الوحيد موضع خلفية الخط (`background-position` فيزيائي) ويُقلب بـ `:dir(rtl)`.
- **الخط والمؤشر:** الخط خلفية القائمة نفسها (`linear-gradient` بـ `background-size`/`position`)، لأن حد القائمة خارج منطقة التمرير فلا يتقاطع معه مؤشر داخل التبويب. المؤشر `::after` على التبويب ويغطي الخط. في Pills وEnclosed يُخفى المؤشر ويصير الخط شفافاً.
- **مفاتيح الأسهم تقرأ الاتجاه من الـ Computed Style** (`flex-direction` للعمودي و`direction` لـ RTL) لا من الأصناف، فتصح مع `--vertical-{bp}` وتبدل الاتجاه بلا حالة محفوظة. `aria-orientation` يتبع تغير العرض بمستمع `resize` مغلَّف بـ `requestAnimationFrame` (يُزال في `destroy()`).
- **Roving tabindex:** التبويب المحدد `tabindex="0"` والباقي `-1`. في التفعيل اليدوي يأخذ التبويب المركّز نقطة Tab الوحيدة (فـ Tab يخرج من القائمة نحو اللوحة كما في APG) وتُعاد للمحدد عند خروج التركيز من القائمة (`focusout`). خطأ وُجد بالاختبار وصُحح: ترك التبويب المحدد `0` مع المركّز `0` كان يعطي نقطتي Tab.
- **إظهار التبويب بالتمرير اليدوي:** `scrollLeft/Top += فرق المستطيلين` (لا `scrollIntoView` فهو يمرر الصفحة)، ويصح في RTL لأن الفرق فيزيائي.
- **اللوحات الكسولة:** الابن الوحيد `<template>` (يُنسخ عند أول إظهار ثم `BUI.init(panel)` ليهيّأ ما بداخله)، والحدث `load` بعدها. لا تحميل URL (لم يُطلب، وTask 13 له سابقة لمن يحتاجها لاحقاً).
- **Tooltip يعيد استعمال الطبقة العائمة بلا تعديل عليها:** `floatingController` بـ `closeOnOutside: true` (يغلق نقر خارجي، ويكفي للمس) و`closeOnFocusOut: false` و`keyboard: true` (يجب أن يبقى `true`: لو كان `false` وهو أعلى طبقة لمنع Esc من إغلاق Popover أو Dialog تحته، فتبقى النتيجة أن Esc يغلقه أولاً) و`restoreFocus: () => false` (لا يأخذ تركيزاً أبداً). العنصر يُبنى مرة ويُضاف إلى `body` فتبقى `aria-describedby` صالحة (عنصر موجود في DOM حتى وهو مخفي) ولا يكسر عنصراً أخاً (`:last-child` في Button Group مثلاً، وهو ما يحدث لو أُضيف بعد المرتكز).
- **حالة الإظهار من أعلام نية لا من أحداث:** `hoverOn` و`tipOn` و`focusOn` و`touchOn`، والإظهار مطلوب إن كان أي منها صحيحاً، والتأخيرات بمؤقت واحد يُمسح عند كل تغير. المؤشر على الـ Tooltip نفسه علم مستقل (`tipOn`) فهذا ما يحقق قابلية التحويم. أحداث المؤشر `pointerenter/leave` مع تجاهل `pointerType: touch` (تتبعها أحداث فأرة توافقية تغلق ما فتحته النقرة). التركيز لا يُظهر إلا مع `:focus-visible`، وإلا بقي Tooltip بعد نقرة فأرة ما دام التركيز على الزر، وظهر عند فتح Dialog يركز زراً بسكربت.
- **الموضع يُقرأ عند الفتح:** المحرك يأخذ `placement/offset/flip/shift` من دوال الإعدادات عند الإنشاء، فتغييرها أثناء الفتح يحتاج إغلاقاً وفتحاً (يفعله `update()` وتُطلق الأحداث). خطأ وُجد بالاختبار وصُحح.
- **Playground:** المعاينتان هما المكونان الحقيقيان بـ Hooks (`BUI.destroy(frame)` ثم `BUI.init(frame)`)؛ `template` يحذف القيم الافتراضية. تحقق الاختبار الآلي: Code Output يطابق المعاينة (Tabs: `innerHTML` بعد التهيئة بلا معرّفات مولدة؛ Tooltip: سمات الزر نفسها). Tooltip لا يظهر إلا بالتحويم أو التركيز فالمعاينة زر فقط.
- **Fixture:** `tests/manual/tabs-tooltip.html` (انظر ARCHITECTURE.md).

### إضافات Task 25 (Tags Input وAdvanced Select)

#### Tags Input (Extension)
- **الحقل الأصلي مصدر الحقيقة (نمط Select):** يبقى `<input type="text">` في الصفحة مخفياً (`opacity: 0` بلا `display: none`، خارج Tab، `aria-hidden`) فيبقى Submit وReset وrequired وFormData وهدف رسالة التحقق. قيمته الوسوم الصالحة مفصولة بالفاصل (`csv`)، أو يُحذف `name` منه (ويعود في `destroy()`) ويُكتب حقل مخفي `name[]` لكل وسم (`array`). Reset: القيمة الأصلية تعود بعد مهمة واحدة (المتصفح يعيدها بعد الحدث) فيُقرأ الحقل من جديد. `MutationObserver` على `disabled/readonly/class/aria-invalid/required` و`takeRecords()` بعد كل كتابة ذاتية.
- **ترتيب القواعد وسبب كل منها:** تكرار ثم `max` (قاعدتان "صلبتان": لا يبقيهما `keepInvalid`) ثم `minLength` ثم `maxLength` ثم `validate` ("ناعمة": يبقيها `keepInvalid` بعلامة). الرسالة تعرض الأولى المخالفة فقط. **النص المرفوض يبقى في الحقل** ليُصحَّح (اختيار، لأن مسحه يضيّع ما كتبه المستخدم).
- **الوضع الصامت:** قراءة القيمة الأولية و`setValue()` تضيفان الوسوم دون أحداث `add` و`invalid` (يُطلق `change` فقط في `setValue`)، كي لا تُفاجأ الصفحة بأحداث عند التهيئة.
- **ARIA:** `role=list` على حاوية الوسوم مرسومة `display: contents` لتشارك الحقل الأسطر، وتحقق في شجرة الوصول في Chromium أن الدور والعناصر باقية (قد تختلف المتصفحات الأخرى، غير مختبر). الحقل نقطة Tab واحدة والوسوم `tabindex=-1` تُركَّز بالسكربت. أزرار الإزالة تبقى في شجرة الوصول بأسماء (عكس Select حيث `aria-hidden`) لأنها الوسيلة الوحيدة للمس مع قارئ الشاشة.
- **المفتاح "السابق":** يُقرأ اتجاه الكتابة من الـ Computed Style (`ArrowLeft` في LTR و`ArrowRight` في RTL).
- **الاقتراحات:** `BUI.floating` بـ `control` = الحقل، و`restoreFocus` يعيد `false` دائماً (التركيز يبقى في الحقل و`aria-activedescendant`)، نفس عقد Select Remote (الطلب والاستجابة)، والرسم بدفعات 100.

#### Advanced Select (خيارات في Select)
- **اختيارية ومطفأة:** `create` و`max` و`actions` و`template` و`countAfter` و`sortable` افتراضياتها `false/0/null`، والخيارات التي تحتاج `multiple` تُطفأ بتحذير على select مفرد (و`create` بلا `searchable`). عدم كسر Select الأساسي مُثبَت بمقارنة DOM وسلوك 21 Select بين الـ Core قبل Task 25 وبعده.
- **`limitOff(rec)`:** خيار غير محدد والحد وصل. يُعامل كمعطل في الرسم (`aria-disabled`)، وفي لوحة المفاتيح (يتخطاه `enabledFrom` وTypeahead)، وفي Select All وCreate. الخيار المحدد يبقى قابلاً للإلغاء. رسالة الحد سطر نص تحت القائمة (`data-kind="limit"`) وتُعلَن عند رفض الاختيار.
- **سجل Create:** عنصر وهمي `{ create: true, group: null }` يُضاف آخر `visible` (و`group: null` ضروري وإلا رسمه الكود تحت مجموعة بعنوان `undefined`)، ولا يُضاف إن طابق نص موجود (`norm` مساوٍ) أو اختيار، ولا يُضاف في Remote قبل اكتمال التحميل. اختياره: `beforecreate` (قابل للإلغاء) ثم `<option>` جديد في Static (يبقى بعد `destroy()`) ثم `create` ثم `change`.
- **القوالب بلا HTML:** الحقول `icon` و`avatar` و`description` تُبنى بـ `createElement` و`textContent` وسمات. رابط الصورة يمر بقائمة سماح (`http` و`https` ونسبي، و`data:image/` raster فقط؛ `javascript:` وSVG مرفوضان بتحذير). اسم الأيقونة يُتحقق بنمط kebab-case قبل وضعه في `class`. دالة `template` ترجع عنصراً (مسؤولية الكاتب) أو نصاً يُعرض نصاً. الصور `alt=""` و`referrerpolicy="no-referrer"` و`loading="lazy"`.
- **الترتيب:** السحب يعتمد Pointer Events بعتبة 6px، **والوسم المسحوب يتحرك بـ `transform` ولا يُنقل في DOM** لأن نقله يُسقط التقاط المؤشر (`setPointerCapture`)، ويُعلَّم موضع الإفلات بعلامة على الجار (شريط، ليس باللون وحده)، والنقر الذي يلي السحب يُلغى (`dragSuppress`) وإلا فتح القائمة. `touch-action: none` على الوسوم القابلة للترتيب. الكيبورد: الوسوم `tabindex=-1` و`aria-keyshortcuts`، و`Alt` مع السهمين يحرك الوسم ويُعلَن الموضع. الترتيب يُطبَّق على `selected` (Map) ثم على `<option>` الأصلية بتبديل الأماكن بين المحددة (علامات نصية مؤقتة) إن كانت تحت الأب نفسه، لأن ترتيب إرسال `<select multiple>` هو ترتيب الخيارات في DOM لا ترتيب الاختيار. Remote يكتب الخيارات المحددة بترتيب الاختيار أصلاً.
- **العدّاد:** `countAfter` يستبدل الوسوم بنص "n selected" (جمع من i18n) عند تجاوز العدد؛ لا وسوم فلا ترتيب. يُعاد رسمه عند تغير اللغة (`renderTexts`).
- **Select All:** يأخذ `visible` الحالية (المفلترة، وفي Remote المحمّلة)، ويتجاوز المعطل وعنصر Create، ويقف عند `max`. اختصارات لوحة المفاتيح Ctrl+A وCtrl+Shift+A فقط والقائمة مفتوحة وحقل البحث فارغ (لا تسرق تحديد النص).
- **ما اكتُشف بالاختبار:** Enter على خيار نشط محدد يلغي تحديده (سلوك Select القديم، لا خطأ)؛ لوحة المفاتيح لا تقفز إلى خيار ممنوع بالحد.
- **القياس والقرار:** لا Virtual List (الأرقام في CORE_ASSETS.md وصفحة Advanced Select).
- **Fixture:** `tests/manual/tags-advanced-select.html` (انظر ARCHITECTURE.md).

### إضافات Task 27 (Image Editor وRange)

#### Range (CSS فقط في الـ Core)
- العنصر الأصلي أولاً (مبدأ Task 12): `input type="range"` بـ `appearance: none`، ولا JavaScript ولا تعبئة قبل الإبهام (لا يتيحها WebKit بـ CSS). القاعدة الخاصة `--bui-range-_thumb` تحمل الحجم وتبدلها `--sm|--lg` وقاعدة اللمس. بادئات المتصفحات منفصلة في قواعد منفصلة (`::-webkit-slider-*` و`::-moz-range-*`) لأن دمجها في محدد واحد يبطل القاعدة كلها عند أول بادئة غير معروفة.

#### الإحداثيات والنموذج الهندسي (Image Editor)
- **فضاء المسرح (Stage space):** أصله مركز الصورة، ووحدته بكسل المصدر الأصلي (لا بكسل المعاينة)، وY للأسفل، والزوايا مع عقارب الساعة (كـ `ctx.rotate`). الحالة: `turns` (0-3) و`fine` (-45 إلى 45) و`fx` و`fy` والقص `{x,y,w,h}` في هذا الفضاء، والتعديلات، ومعاملا التحجيم `sx/sy`. التحويل الكامل `R(theta) * F(fx, fy)` يُطبَّق على الصورة، فرسم المعاينة والتصدير يستعملان **التحويل نفسه** (لا منطقان).
- **القلب بصري:** `flip('h')` يبدل `fx` ويعكس `turns` و`fine` (لأن `Fh * R(t) = R(-t) * Fh`)، فبعد التدوير يبقى القلب يعكس ما على الشاشة. مقاس بمقارنة البكسل مع PIL في تسلسلات مختلطة.
- **بقاء القص داخل الصورة المدورة:** مجموعة المستطيلات الصالحة محدبة، فأي مستطيل مرشح يُقصّ بالبحث الثنائي على القطعة بين آخر مستطيل صالح والمرشح (`fitBetween`)، والتحريك يُفصل إلى محور X ثم Y فينزلق القص على الحافة بدل أن يلتصق. عند الزاوية الحرة يُترك هامش 2px لأن حافة الصورة المدورة مخففة التعرج (شبه شفافة) وتظهر بكسلات شبه شفافة في المخرج بدونه (عيب وُجد بالاختبار).
- **مقابض بنسبة ثابتة:** الزاوية تثبت الزاوية المقابلة، والحافة تثبت الحافة المقابلة وتوسّط البعد الآخر، ثم القص نفسه. تدوير 90 يقلب النسبة (`W:H` إلى `H:W`) فيبقى القص نفسه صالحاً.
- **المحاذاة لشبكة بكسلات المصدر** (`snapCrop`) عند التصدير: بلا تدوير ولا تغيير حجم يكون المخرج نسخة بكسل-بكسل (مقارنة صفرية الفرق).
- **السجل:** لقطات صغيرة (JSON) بحد 100، يُدمج التعديل المتتابع بالكيبورد في خطوة واحدة بعد 500ms (`deferCommit`)، والسحب يُسجَّل عند انتهائه فقط. **الحالة الأصلية تُحفظ منفصلة عن السجل** (`initialS`) لأن حذف أقدم لقطة عند تجاوز الحد كان يضيع نقطة الـ Reset (عيب وجده الاختبار العشوائي).
- **اللمس:** منطقة الصورة `touch-action: none`؛ إصبع واحد يسحب مربع القص أو مقبضاً أو العرض (خارج المربع عند التكبير)، وإصبعان للتكبير بالقرص.
- **الاعتماد على Dialog:** `edit()` يبني `<dialog>` (حجم xl و`scrollable` وملء الشاشة تحت 768px) بـ `static: true` فلا يغلق النقر على الخلفية العمل، ويفتح المحرر بلا زر التصدير الداخلي. يعيد `File` أو `false` ليصلح مباشرة لخطاف `transformFile`، ويرفض (بعد إغلاق الحوار) عند فشل التحميل فتنتهي عملية الرفع بحالة خطأ. الطابور بسلسلة Promise.
- **أسماء الألواح والتلميحات:** اسم الزر يُضبط قبل إنشاء `BUI.tooltip` (وإلا يحذر المكون من غياب الاسم) و`title` يُزال عند وجود Tooltip.
- **Playground:** المعاينة هي المكون الحقيقي بـ Hooks (`BUI.destroy(frame)` ثم تهيئة بالمصدر المولد)، والكود المعروض JavaScript بمصدر مثال (`photo.jpg`) والمعاينة تستعمل الصورة المولدة (يُعلن ذلك). تحقق الاختبار الآلي: 24 حالة عشوائية: نسبة المعاينة ونوع المخرج وإخفاء الأزرار وسقف العرض تطابق Code Output.
- **Fixtures:** `tests/manual/image-editor.html` (انظر ARCHITECTURE.md).

### إضافات Task 29 (Video Player Controls، Extension)
- **الوسيط يبقى هو المشغل:** المكون يغلّف `<video>` موجوداً (ابن مباشر) ولا يُنشئ محرك تشغيل. الحالة كلها في عنصر الوسائط (`paused` و`currentTime` و`volume` و`playbackRate` و`textTracks`) والواجهة تقرأها وتكتب فيها، فلا حالة مكررة (إلا ما لا يملكه الوسيط: العلامات المؤقتة). `controls` الأصلية بديل بلا سكربت (تُزال وتُعاد). `destroy()` يعيد السمات والأصناف وأوضاع المسارات ولا يوقف التشغيل (مقاس: Markup مطابق للأصل بعد 60 دورة).
- **أحداث الوسائط لا تصعد ومصدر `<source>` الفاشل لا يصعد:** يُلتقط `error` في طور Capture على `<video>` ليعرف المشغل فشل آخر مصدر (`networkState === 3`). مصدر فشل قبل تشغيل السكربت يُفحص عند البدء. `play()` يعيد Promise يُحل بـ `false` عند الرفض بدل أن يرفض (قواعد التشغيل التلقائي).
- **الترجمة يرسمها المشغل:** المسار المختار `hidden` ويُرسم `cue.getCueAsHTML()` في عنصر فوق الضوابط (يرتفع حين تظهر ويهبط حين تختفي)، لأن ترجمة المتصفح تتغطى بالضوابط ولا يمكن إزاحتها بـ CSS. الثمن: لا مواضع `line/position/align` ولا تفضيلات النظام، وداخل Picture-in-Picture يعيد المشغل الوضع `showing` لأن المتصفح وحده يرسم هناك. `default` ومسار يفعّله المتصفح لاحقاً يُتبنى بحدث `change` على `textTracks` (ثم يُعاد `hidden`).
- **القوائم هي `BUI.menu`:** القائمة عنصر `bui-menu` بعد زرها وتُعاد بناء عناصرها (`menuitemradio` وأزرار بـ `role` و`tabindex=-1`) فقط وهي مغلقة وقبل الفتح (فلا يفقد القائمة المفتوحة عنصرها المركّز)، والتحديد من `bui:menu:select`. Menu مسطح (بلا Submenus، Task 16)، فقائمة More تجمع مجموعات بعناوين (`role=group`). **ملء الشاشة:** المضيف داخل عنصر ملء الشاشة بتعديل `layerHost` (انظر CORE_ASSETS.md).
- **التخطيط من عرض المشغل لا النافذة:** `ResizeObserver` يضع `bui-video--compact` (تحت 576px) و`bui-video--narrow` (تحت 440px)، فيصح في عمود ضيق وفي معاينة Playground، مقابل `@media` الذي يتبع النافذة (يتعارض مع مبدأ Mobile First بأن العرض المتاح لا يساوي عرض النافذة للمكونات المضمنة). `@media (pointer: coarse)` لأهداف اللمس فقط.
- **الإخفاء التلقائي:** مؤقت واحد يُعاد عند كل حركة أو مفتاح أو تركيز، و`canHide()` تُفحص عند الجدولة وعند الانتهاء: لا إخفاء أثناء الإيقاف أو قائمة مفتوحة (عدّاد من `bui:menu:open|close`) أو سحب أو تحويم فأرة على الضوابط (لا للمس) أو خطأ أو تركيز `:focus-visible` داخل المشغل. الضوابط المخفية `opacity: 0` مع `pointer-events: none` وتبقى قابلة للتركيز (التركيز يُظهرها).
- **الاختصارات:** على الجذر (لا المستند) والجذر `tabindex=0` فتُفعَّل بالتركيز فقط (WCAG 2.1.4)، وتُتخطى حقول الإدخال وداخل `bui-menu` وأزرار تُفعّل نفسها بالمسافة. تخطيط لوحة مفاتيح غير لاتيني (عربي) يُحل بـ `event.code` للحروف K وM وF وC والأرقام. السهمان على منزلق التقدم أو الصوت يُعالجان على المنزلق (ARIA) ولا يصلان لاختصار الجذر (`preventDefault`).
- **النقر المزدوج:** النقرة الأولى تبدّل التشغيل فوراً (play() المتأخر يرفضه المتصفح)، والثانية خلال 300ms وبمسافة أقل من 40px تبدّل ثانية ثم تنفذ الإجراء المزدوج، فتبقى الحالة كما كانت (مقاس). التجاوز اللمسي (`doubleTapSeek`) بالثلثين الفيزيائيين.
- **ARIA للأزرار:** الزر الذي يغيّر اسمه (تشغيل/إيقاف) بلا `aria-pressed`، والذي يبقى اسمه ثابتاً (كتم، تكرار، PiP، ملء الشاشة) بـ `aria-pressed` (نمط Carousel في ACCESSIBILITY.md، وليس كلاهما معاً). هذا تفسير لعبارة المهمة "كل زر `aria-label` مع حالة (`aria-pressed`)".
- **قرار RTL: الخط الزمني يبقى من اليسار لليمين** (مفوَّض في المهمة؛ قيمتا الخيارين قُيّمتا): (1) الفيديو لا ينعكس والتقدم خاصية للوسيط (مثل اتجاه سهم التشغيل) لا للغة الصفحة؛ (2) الوقت `0:08 / 0:30` رقم يتقدم من اليسار، وشريط يتعبأ من اليمين بجانبه يناقضه؛ (3) السهم الأيمن للأمام دائماً (يطابق الشريط المعروض ويُبقي الاختصار ثابتاً بين اللغات)؛ (4) الشبكات الشائعة تبقي الخط الزمني على حاله. الأزرار والقوائم والنص تتبع الاتجاه، ومنزلق الصوت كمية فيتبع اتجاه الصفحة (التعبئة من جهة البداية ومفتاحا اليمين واليسار يتبعانها). الثمن: من يتوقع شريطاً معكوساً في RTL لن يجده (يمكن إضافة خيار لاحقاً دون كسر).
- **Playground:** المعاينة هي المكون الحقيقي بـ Hooks (`BUI.destroy(frame)` ثم تعيين مصدر الفيديو المختار ومسارات الترجمة المولدة ثم `BUI.init(frame)`)، والكود المعروض بلا `src` (يضيفه القارئ). تحقق الاختبار الآلي: 30 حالة عشوائية: سمات الكود والمعاينة وظهور الأزرار وحالة `loop` تتطابق.
- **Fixture:** `tests/manual/video.html` (انظر ARCHITECTURE.md).
