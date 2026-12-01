# قواعد التسمية

## البادئة
كل شيء عام في المكتبة يبدأ بـ `bui-` (أو `BUI` في JavaScript).

| العنصر | القاعدة | مثال |
|---|---|---|
| CSS Class (Block) | `bui-{component}` | `.bui-btn` |
| CSS Element | `bui-{component}__{element}` | `.bui-modal__header` |
| CSS Modifier | `bui-{component}--{modifier}` | `.bui-btn--primary` |
| CSS State | `is-{state}` / `has-{state}` مع ربطها بالمكون | `.bui-modal.is-open` |
| CSS Variable | `--bui-{category}-{name}` (وللمكون: `--bui-{component}-{prop}`) | `--bui-color-primary`، `--bui-btn-padding-x` |
| HTML Attribute | `data-bui-{name}` | `data-bui-select`, `data-bui-theme` |
| Option Attribute | `data-bui-{option-kebab}` | `data-bui-per-page` |
| Events (DOM) | `bui:{component}:{event}` | `bui:modal:open` |
| JS Namespace | `BUI` | `BUI.toast.show()` |
| JS Method/Option | camelCase | `perPage`, `noResults` |
| JS Class داخلية | PascalCase | `ModalController` |
| Icon Class | `bui-icon-{weight}` + `bui-icon-{name}` | [ICONS_SYSTEM.md](ICONS_SYSTEM.md) |
| مفاتيح i18n | `section.camelCaseKey` | `common.noResults` |

## أسماء الأصناف المختصرة (قرار Task 09)
الأصناف والـ Tokens تستخدم اسماً مختصراً على نمط Bootstrap، مع إبقاء البادئة `bui-` دائماً.
- **القاعدة:** الاسم المختصر مأخوذ من الجدول أدناه فقط. أي مكون جديد له اختصار يُقترح في مهمته ويُوافق عليه قبل التنفيذ ثم يضاف للجدول، ولا يُخترع اختصار داخل الكود. مكون لا يوجد له اختصار معتمد يبقى باسمه الكامل.
- الاختصار يسري على الصنف و`--bui-{اختصار}-*` للـ Tokens والـ `@keyframes` والـ Modifiers (`bui-btn--outline`). أما أسماء الملفات والصفحات والـ Playground Schema والنصوص فتبقى بالاسم الكامل (`button.html`، Schema `button`).
- لا Aliases بالأسماء الطويلة القديمة.

| المكون | الصنف | Tokens | الحالة |
|---|---|---|---|
| Button | `bui-btn` | `--bui-btn-*` | معتمد (Task 09) |
| Button Group | `bui-btn-group` | `--bui-btn-group-*` (خاصة فقط) | معتمد (Task 09) |
| Close Button | `bui-btn-close` | `--bui-btn-close-*` | معتمد (Task 09) |

Card وList Group (Task 11) بلا اختصار معتمد، فتبقى بأسمائها الكاملة: `bui-card` و`bui-list-group`، وTokens `--bui-card-*` و`--bui-list-group-*`. العناصر: `bui-card__header/__body/__footer/__title/__subtitle/__text/__media/__stretched-link`، و`bui-list-group__item`. التخطيط الأفقي بتعديل على المكون نفسه: `bui-card--horizontal[-sm|-md|-lg]` و`bui-list-group--horizontal[-sm|-md|-lg]` (الاسم بلا لاحقة = صف دائماً، ومع Breakpoint = صف من هذا العرض).

Badge وAvatar وProgress (Task 10) بلا اختصار معتمد، فتبقى بأسمائها الكاملة: `bui-badge` و`bui-avatar` و`bui-progress`، وTokens `--bui-badge-*` و`--bui-avatar-*` و`--bui-progress-*`. العناصر الفرعية بـ BEM: `bui-avatar__img` و`__text` و`__status`، و`bui-progress__bar` و`__label`. المجموعات المستقلة: `bui-avatar-group` و`bui-progress-stack` (حاوية) و`bui-progress-label` (صف تسمية خارجية) و`bui-badge-anchor` (مضيف الشارة العائمة).

Form Controls وInput وCheckbox وRadio وSwitch (Task 12) بلا اختصار معتمد، فتبقى بأسمائها الكاملة: `bui-form-group` و`bui-form-label` و`bui-form-text` و`bui-form-fieldset` و`bui-form-legend` (وModifiers `--required` و`--error` و`--success` و`--horizontal[-sm|-md|-lg]`)، و`bui-input` و`bui-input-group` (`__text`)، و`bui-checkbox` و`bui-radio` و`bui-switch` (`__input` و`__label`، وModifiers `--sm|--md|--lg` و`--inline`)، و`bui-password-toggle__show|__hide` لأيقونتي المساعد. Tokens `--bui-form-*` و`--bui-input-*` و`--bui-check-*` (مشتركة بين Checkbox وRadio وSwitch) و`--bui-switch-*`. فئات الحالة `is-valid` و`is-invalid` على العنصر الأصلي.

Dialog وDrawer (Task 13) بلا اختصار معتمد، فتبقى بأسمائها الكاملة: `bui-dialog` و`bui-drawer`. **الاسم الرسمي للمكون في JavaScript هو `BUI.dialog`** (يطابق قسم الـ Sidebar)، و`BUI.modal` اسم مستعار موثق للدالة نفسها (`BUI.modal === BUI.dialog`)؛ السمة `data-bui-dialog` والأحداث `bui:dialog:*` و`BUI.getInstance(el, 'dialog')` تستعمل الاسم الرسمي فقط، ولا يوجد صنف `bui-modal`. العناصر: `bui-dialog__panel/__header/__title/__body/__footer/__status` ومثلها `bui-drawer__*`. التعديلات: `bui-dialog--sm|md|lg|xl|centered|scrollable|fullscreen|fullscreen-until-{sm|md|lg|xl}` و`bui-drawer--start|end|top|bottom|sm|md|lg|xl|no-backdrop`. **قرار تسمية:** اللاحقة `-until-{bp}` تعني "ملء الشاشة تحت هذا الـ Breakpoint" (Mobile First: الحالة الأساسية ملء الشاشة وتنهيها `min-width`)، وهي مختلفة عن لاحقة `--horizontal-{bp}` (التي تعني "من هذا العرض")، لذلك اختير اسم صريح بدل إعادة استعمال اللاحقة المجردة. Tokens `--bui-overlay-*` (السطح والـ Scrim والحركة، **مشتركة** بين Dialog وDrawer على سابقة `--bui-check-*`) و`--bui-dialog-*` (`radius` و`margin` و`offset` و`width-*`) و`--bui-drawer-size-*`. الحالات `is-closing` و`is-static-bump` تضعها السكربتات (لا سمة قياسية لها). `--bui-scroll-lock-gap` خاصية يضعها Overlay Manager على `<html>` أثناء القفل (عرض شريط التمرير) وليست Token للتخصيص. **أحداث Task 13:** `beforeopen` و`beforeclose` بلا شرطة، قرار بدل `before-open` الوارد في [JAVASCRIPT_API.md](JAVASCRIPT_API.md)، لأن نص المهمة سمّاها هكذا صراحة (وأولوية المهمة الصريحة حسب README) وتطابق أسماء المنصة (`beforetoggle`)؛ الأسماء بحروف صغيرة فتجتاز قاعدة kebab-case الآلية. المعالج الموحد للفتح: `data-bui-dialog-open="#id"` و`data-bui-drawer-open="#id"`، والإغلاق `data-bui-dismiss`.

## قيم خاصة وحالات (Task 09)
- **Token خاص (داخلي):** اسم يحتوي `_` بعد اسم المكون: `--bui-btn-_bg`. ليس API ولا يوثق كخيار ولا يعدله المستخدم أو الثيم.
- **حجم:** `--bui-{component}-{prop}-{sm|md|lg}`. **لمس:** `--bui-{component}-touch-{prop}-{sm|md|lg}`.
- **حالة:** السمة القياسية هي الحالة حين توجد (`disabled`, `aria-disabled="true"`, `aria-busy="true"`)، وفئة `is-{state}` لغيرها (مثال Task 10: `is-fallback` على Avatar، لأن فشل تحميل الصورة لا سمة قياسية له).
- **Modifier افتراضي** له اسم صريح اختياري (`bui-btn--solid`).
- **Keyframes:** `bui-{component}-{name}` (`bui-btn-spin`).

## الملفات
- ملفات CSS/JS/HTML/JSON: `kebab-case` بحروف صغيرة (`date-picker.js`).
- ملفات الـ Extensions: `baset-ui-{name}.css|js` (مثال `baset-ui-datatable.js`).
- ملفات Themes: `{theme-name}.css` داخل `assets/css/themes/`.
- ملفات الترجمة: رمز اللغة `ar.json` (BCP 47 مبسط: `en`, `ar`, `fr`, `pt-br`).
- ملفات التعليمات: `UPPER_SNAKE_CASE.md`.
- صفحات التوثيق: `documentation/components/{component}.html`.

## ممنوعات
- `BasetUI.*` أو أي Namespace غير `BUI`.
- Classes بدون بادئة في ملفات المكتبة.
- استخدام `id` في الـ Selectors داخل CSS المكتبة.
- Classes تصف اللون أو الموقع الفيزيائي بدل المعنى حيث توجد بدائل منطقية (استخدم `start/end` بدل `left/right`، راجع [RTL_LTR_AND_THEMES.md](RTL_LTR_AND_THEMES.md)).

## استثناء موثق
واجهة موقع التوثيق تستخدم البادئة `bui-docs-*` وهي خاصة بالموقع وليست API للمكتبة.

Alert وToast (Task 15) بلا اختصار معتمد، فتبقى بأسمائها الكاملة: `bui-alert` (وModifiers الألوان `--primary|secondary|success|warning|danger|info`) وعناصره `bui-alert__icon/__content/__title/__description/__actions/__close`، و`bui-toast` (يُستعمل مع `bui-alert` على العنصر نفسه)، و`bui-toast-region` (الحاوية) و`bui-toast-stack` مع `bui-toast-stack--{top|bottom}-{start|center|end}`. Tokens `--bui-alert-*` و`--bui-toast-*`. الحالات `is-closing` (Alert وToast) و`is-relocating` (حاوية Toast أثناء انتقالها) تضعها السكربتات. الأحداث بلا شرطة كما في Dialog: `bui:alert:beforeclose|close` و`bui:toast:show|hide`. **قيمة `data-bui-dismiss` تحدد صاحب الإغلاق:** فارغة للطبقات (Dialog وDrawer، أو باسم نوعها)، و`alert` لـ Alert؛ مكون جديد يضيف قيمته الخاصة ولا يستعمل الفارغة. الأيقونات في toast أسماء kebab-case من مجموعة الأيقونات (خيار `icon`)، والنوع `error` اسم بديل لـ `danger` في `BUI.toast` فقط (لا صنف `bui-alert--error`).

Popover وMenu (Task 16) بلا اختصار معتمد، فتبقى بأسمائها الكاملة: `bui-popover` (عناصره `__header/__title/__body/__arrow`) و`bui-menu` (عناصره `__header/__item/__divider`). Tokens `--bui-popover-*` و`--bui-menu-*`. الحالة: `.is-open` على اللوحة (الفتح لا سمة قياسية له) و`aria-expanded` على المرتكز و`aria-checked` و`aria-disabled` للعناصر. السمات التي يضعها المحرك على اللوحة: `data-bui-side` و`data-bui-placement` و`data-bui-detached` (وهي مخرجات لا خيارات). الخصائص المخصصة التي يضعها المحرك: `--bui-position-available-width|height` (ليست Tokens للتخصيص). الخيار `target` (`data-bui-target`) اسم عام لعنصر يشير إليه المرتكز. `data-bui-popover` و`data-bui-menu` تهيئتا المكونين، و`data-bui-keep-open` و`data-bui-value` و`data-bui-text` سمات عناصر Menu. الأحداث: Popover `beforeshow|show|beforehide|hide`، Menu `beforeopen|open|beforeclose|close|select` (بلا شرطة، انظر JAVASCRIPT_API.md). الاسم `BUI.position` للمحرك (واجهة داخلية).

Select (Task 17) بلا اختصار معتمد، فيبقى باسمه الكامل: `bui-select` (الغلاف المولد) وعناصره `__native` (العنصر الأصلي المخفي) و`__control` و`__values` و`__combobox` و`__value` و`__placeholder` و`__search` و`__tag` و`__tag-text` و`__tag-remove` و`__clear` و`__arrow` و`__panel` و`__list` و`__group` و`__group-label` و`__option` و`__message` و`__more` و`__retry`. التعديلات: `bui-select--sm|lg` و`--multiple` و`--searchable` (يضعها السكربت من الخيارات، الحجم الافتراضي بلا تعديل)، و`bui-select__panel--sm|lg`. الحالات على الغلاف: `is-open` و`is-valid` و`is-invalid` و`is-disabled` و`has-value`، وعلى الخيار `is-active`، وعلى اللوحة `is-keyboard`. الحالة بالسمة حين توجد: `aria-expanded` و`aria-selected` و`aria-disabled`. السمات: `data-bui-select` (القيمة `remote` للوضع البعيد) و`data-bui-searchable` و`data-bui-clearable` و`data-bui-placeholder` و`data-bui-size` و`data-bui-placement` و`data-bui-close-on-select` و`data-bui-url` و`data-bui-per-page` و`data-bui-debounce` و`data-bui-load-more`. `is-valid` و`is-invalid` تُوضع على `<select>` الأصلي (قاعدة Task 12) والمكون ينسخها. Tokens `--bui-select-*`. الأحداث: `bui:select:change|open|close|search|beforeopen|beforeclose`. المتغير `--bui-select-_icon` داخلي.

Accordion وPagination (Task 18) بلا اختصار معتمد، فيبقيان باسميهما الكاملين. Accordion: `bui-accordion` وعناصره `__item` و`__header` و`__button` و`__panel` و`__body`، والتعديل `bui-accordion--flush`، والحالة `aria-expanded` على الزر (لا فئة `is-open`) و`is-animating` على اللوحة (يضعها السكربت أثناء الحركة)، والسمات `data-bui-accordion` و`data-bui-multiple` و`data-bui-keyboard`، والأحداث `bui:accordion:beforeopen|open|beforeclose|close`، وTokens `--bui-accordion-*`. Pagination: `bui-pagination` وعناصره `__list` و`__item` (مع `__item--prev|next|page|ellipsis` يضعها السكربت) و`__link` (مع `__link--prev|next`) و`__icon` و`__ellipsis` و`__status`، والتعديلات `--sm|lg` و`--start|center|end` و`--collapse`، السمات `data-bui-pagination` و`data-bui-total` و`data-bui-per-page` و`data-bui-page` و`data-bui-siblings` و`data-bui-collapse`، ومفتاح داخلي `data-bui-pagination-key` (`prev` و`next` و`p{n}`) للأزرار المرسومة، والحدث `bui:pagination:change`، وTokens `--bui-pagination-*`. الدالة الخالصة `BUI.paginate` (فعل، لأنها تحسب ولا تهيئ) مقابل `BUI.pagination` (المكون).

Carousel (Task 19) بلا اختصار معتمد، فيبقى باسمه الكامل: `bui-carousel` وعناصره `__viewport` و`__track` و`__slide` (من الكاتب) و`__controls` و`__control` (`--prev|--next`) و`__toggle` و`__indicators` و`__indicator` و`__icon` (يبنيها السكربت)، والتعديل `bui-carousel--fade` (يضعه السكربت من الخيار `transition`، فلا يُكتب يدوياً). الحالات: `is-active` (الشريحة في العرض) و`is-dragging` (على الجذر أثناء السحب) و`is-playing` (على زر التبديل)، و`aria-current` للمؤشر و`aria-disabled` لأزرار الطرف. السمات: `data-bui-carousel` و`data-bui-interval` و`data-bui-autoplay` و`data-bui-loop` و`data-bui-transition` و`data-bui-controls` و`data-bui-indicators` و`data-bui-keyboard` و`data-bui-swipe` و`data-bui-pause-on-hover` و`data-bui-per-view[-sm|-md|-lg|-xl]` و`data-bui-index`، ومفتاح داخلي `data-bui-carousel-key` (`prev` و`next` و`toggle` و`i{n}`) للضوابط المبنية. الأحداث بلا شرطة: `bui:carousel:slide|play|pause`. Tokens `--bui-carousel-*`، والخصائص الداخلية `--bui-carousel-_per-view|_index|_drag|_dir|_slide|_icon` ليست API. ملفات الـ Extension: `baset-ui-carousel.js` و`baset-ui-carousel.css` (النمط `baset-ui-{name}.*`).

Calendar وDate Picker وTime Picker (Task 20) بلا اختصار معتمد، فتبقى بأسمائها الكاملة. Calendar: `bui-calendar` وعناصره `__header` و`__title` و`__heading` و`__nav` (`--prev|--next`) و`__icon` و`__body` و`__grid` (`--month|--year|--decade`) و`__weekday` و`__cell` و`__day` و`__dots` و`__dot` (`--primary|secondary|success|warning|danger|info`)؛ الحالات بالسمة (`aria-selected` و`aria-current="date"` و`aria-disabled`) وبفئات يضعها السكربت (`is-outside` و`is-empty` و`is-range-start` و`is-range-end` و`is-in-range` و`is-in-preview` و`has-event` و`is-view-month`)؛ السمات `data-bui-calendar` و`data-bui-selection` و`data-bui-value` و`data-bui-min` و`data-bui-max` و`data-bui-disabled-dates` و`data-bui-week-start` و`data-bui-view` و`data-bui-show-outside-days` و`data-bui-time-zone` و`data-bui-label`، ومفاتيح داخلية `data-bui-date` و`data-bui-month` و`data-bui-year` و`data-bui-calendar-key` (`prev|next|heading`)؛ الأحداث `bui:calendar:change|navigate|view`؛ Tokens `--bui-calendar-*` (والداخلية `--bui-calendar-_cell` و`_icon`). **الغلاف المشترك `bui-picker`** (قرار: كتلة مستقلة بدل تكرار الأصناف لكل منتقٍ، سابقة `--bui-check-*`): `bui-picker` (الغلاف، مع الصنف الخاص `bui-date-picker` أو `bui-time-picker` على العنصر نفسه) وعناصره `__native` و`__control` و`__input` و`__clear` و`__toggle` و`__icon` و`__panel` والتعديلات `bui-picker--sm|lg`، والحالات `is-open` (اللوحة) و`is-valid` و`is-invalid` و`is-disabled` و`is-readonly` و`has-value` (الغلاف)، و`aria-expanded` على الزر؛ Tokens `--bui-picker-*` (مشتركة). Date Picker: `bui-date-picker__calendar` و`__footer`، والسمات `data-bui-date-picker` و`data-bui-format` و`data-bui-selection` و`data-bui-placeholder` و`data-bui-size` و`data-bui-clearable` و`data-bui-show-today` و`data-bui-placement` و`data-bui-close-on-select`، والأحداث `bui:date-picker:change|invalid|beforeopen|open|beforeclose|close`. Time Picker: `bui-time-picker__columns` و`__column` و`__option` و`__footer`، والسمات `data-bui-time-picker` و`data-bui-hour12` و`data-bui-minute-step` و`data-bui-second-step` و`data-bui-seconds` و`data-bui-show-now`، ومفتاح داخلي `data-bui-time-col` (`h|m|s|p`) و`data-bui-value` للخيار، Tokens `--bui-time-picker-*`، والأحداث `bui:time-picker:*`. ملفا الـ Extension: `baset-ui-datetime.js` و`baset-ui-datetime.css` (النمط `baset-ui-{name}.*`). الدالة العامة `BUI.date` (معرّف لمحرك التواريخ) والمصانع `BUI.calendar` و`BUI.datePicker` و`BUI.timePicker`.

