# نظام الترجمة (i18n)

> الحالة (Task 06): **`BUI.locale` منفذ** في `assets/js/baset-ui.js`، والملفات `en.json` و`ar.json` و`fr.json` بنفس المفاتيح. التوثيق الموجه للمستخدمين: `documentation/advanced/internationalization.html`. Close Button (Task 09) يستهلك `common.close` عبر HTML Binding (`data-bui-i18n-attr`) واختُبر بـ en وar وfr؛ لكنه CSS فقط ولا يستمع لـ `bui:locale:change`، فتحديث المكونات ذات JS عبر `refresh()` غير مختبر مع مكون حقيقي.

## الملفات
`assets/i18n/{code}.json`. مثال: `en.json`, `ar.json`, `fr.json`, `pt-br.json`.

## الهيكل (إلزامي)
```json
{
    "meta": { "code": "en", "name": "English", "direction": "ltr" },
    "common": { "loading": "Loading...", "search": "Search", "close": "Close",
                "cancel": "Cancel", "confirm": "Confirm", "noResults": "No results found",
                "showing": "Showing {from} to {to} of {total}",
                "items": { "one": "{count} item", "other": "{count} items" } }
}
```
(مفاتيح `common.showing` و`common.items` أضيفت في Task 06 لجميع اللغات معاً، لأن صفحة التوثيق تحتاجها لإثبات المتغيرات والجمع بنصوص حقيقية.)
- `meta.code`, `meta.name` (بلغته الأصلية)، `meta.direction` (`ltr`|`rtl`) إلزامية.
- مفاتيح المكونات تحت اسم المكون: `modal.close`, `datatable.rowsPerPage`.
- مفاتيح `camelCase`، مستوى تداخل لا يزيد على 3.
- نصوص بمتغيرات: `{name}` — مثال `"showing": "Showing {from} to {to} of {total}"`.
- **الجمع (Task 06):** الرسالة كائن مفاتيحه فئات CLDR (`zero`, `one`, `two`, `few`, `many`, `other`) ويجب أن يحتوي `other`. تُختار الفئة بـ `Intl.PluralRules` للغة التي وفرت الرسالة من `params.count` (رقم)، وإن غابت الفئة تُستخدم `other`. `{count}` يمكن استخدامه داخل النص.
- **قرار (Task 06): اختبار التطابق يعامل كائن الجمع كمفتاح واحد.** السبب: اللغات تحتاج فئات مختلفة (العربية ست فئات، الإنجليزية اثنتان)، فاشتراط نفس الفئات يفرض فئات لا تستخدمها اللغة. يُقارَن مسار المفتاح (`common.items`) وأسماء المتغيرات `{...}`، ولا تُقارَن الفئات. الكائن يُعد جمعاً إن كانت كل مفاتيحه فئات CLDR.
- أسماء المتغيرات `{name}` يجب أن تتطابق بين اللغات لكل مفتاح (يفحصها الاختبار).

## قاعدة الاتساق (إلزامي)
**نفس المفاتيح بالضبط في كل الملفات.** أي مفتاح يُضاف لملف يُضاف لجميع الملفات في نفس المهمة. اختبار التطابق جزء من [TESTING.md](TESTING.md).

## API (منفذ في Task 06)
```javascript
await BUI.locale.use('ar', { url: 'assets/i18n/ar.json', fallback: 'en' });
BUI.locale.t('common.loading');
BUI.locale.t('common.showing', { from: 1, to: 10, total: 95 });
BUI.locale.t('common.items', { count: 3 });          // جمع
BUI.locale.get();                                    // 'ar'  (null قبل أول use() ناجح)
BUI.locale.getDirection();                           // 'rtl'
BUI.locale.register('de', { meta: { code: 'de', name: 'Deutsch', direction: 'ltr' }, common: { /* ... */ } });
BUI.locale.apply(root);                              // يطبق HTML Binding على شجرة أضيفت لاحقاً
```
- `use(code, { url, fallback, fallbackUrl })` يرجع Promise بالرمز. `url` الافتراضي `../i18n/{code}.json` نسبةً إلى مكان `baset-ui.js` نفسه (يُلتقط `document.currentScript.src` عند التحميل؛ إن لم يتوفر ولم تُسجَّل اللغة بـ `register` يُرفض الوعد). `fallback` الافتراضي `en`، و`false`/`null` يعطله. `fallbackUrl` اختياري بنفس قاعدة `url`.
- التحميل بـ `fetch`، فيتطلب http/https. من `file://` يرفض الوعد ويسجل خطأ ولا تتغير اللغة النشطة؛ `register()` هو البديل بلا طلب.
- أكواد اللغات تُخزَّن بحروف صغيرة. الملف يجب أن يحتوي `meta.direction` صالحاً (`ltr`|`rtl`) وإلا يُرفض.
- عند استدعاء `use()` مرتين قبل انتهاء الأولى يُطبَّق آخر استدعاء فقط (الأولى تحدّث الـ Cache فقط). فشل تحميل `fallback` تحذير فقط. فشل اللغة الرئيسية: الوعد يُرفض واللغة النشطة لا تتغير.
- التحذير للمفتاح المفقود: `[BUI] Locale: Missing key "..."` مرة واحدة لكل مفتاح ولغة (صيغة السجل الموحدة في [JAVASCRIPT_API.md](JAVASCRIPT_API.md)).
- **قرار (Task 06): لا خيار `locale` في `BUI.config`.** لم يُطلب في المهمة، ولا مسار موثوق لتحميل اللغة منه. اللغة الافتراضية للمفاتيح المفقودة هي `fallback` (`en`). التبديل بـ `use()`.
- `lang` و`dir` على `<html>` يُضبطان بعد كل `use()` ناجح (حتى لو كانت اللغة نفسها)، وحدث `bui:locale:change` يُطلق عند تغير الرمز فقط. تفاصيله `{ locale, previousLocale, direction, fallback }` على `document.documentElement`.

## السلوك المطلوب
- **اللغة الافتراضية:** `en` ما لم يضبط المستخدم غيرها (`BUI.config({ locale })` أو `lang` على `<html>`).
- **نص غير مترجم:** البحث في اللغة الحالية ثم `fallback` ثم يُرجع المفتاح نفسه مع `console.warn('[BUI] Missing key …')`.
- **الاتجاه:** يؤخذ من `meta.direction` ويُطبق على `<html dir>` و`lang`.
- **التبديل أثناء التشغيل:** `use()` يحمّل (مع Cache)، يحدث `lang/dir`، يطلق `bui:locale:change`.
- **تحديث المكونات:** كل مكون له نصوص يستمع لـ `bui:locale:change` ويستدعي `refresh()` دون فقدان حالته.
- **HTML (منفذ):** `data-bui-i18n="common.close"` للنصوص (`textContent`، فللعناصر النصية فقط)، و`data-bui-i18n-attr="aria-label:common.close; title:common.close"` للسمات (أزواج `attr:key` تفصلها `;`، وسمات `on*` مرفوضة). يُطبَّق بعد كل `use()` وعند `BUI.locale.apply(root)`. النص المكتوب في HTML هو ما يراه المستخدم قبل تحميل اللغة.
- النصوص الداخلية للمكونات لا تُكتب داخل JS مباشرة.
- أرقام/تواريخ: عبر `Intl` (اقتراح).
- **Shell التوثيق (قرار Task 06):** نصوص Navbar/Sidebar/Footer تبقى بالإنجليزية ولا تستخدم `data-bui-i18n`؛ صفحة Internationalization وحدها تعرض `BUI.locale` بأمثلة حية.

## إضافة لغة جديدة
1. انسخ `en.json` إلى `{code}.json` واترجم القيم دون تغيير المفاتيح.
2. اضبط `meta`.
3. شغل اختبار التطابق: `node tests/i18n-keys.js` (بلا Dependencies؛ يفحص صحة JSON، `meta`، تطابق المفاتيح، camelCase، عمق التداخل، وتطابق المتغيرات؛ يخرج بـ 1 عند أي فشل).
4. وثّق اللغة في صفحة Internationalization.
لا تعديل في JavaScript أو CSS لإضافة لغة. (`fr` أضيفت في Task 06 لإثبات ذلك؛ لغات أخرى غير مطلوبة الآن.)

## مفاتيح Task 10
أُضيفت مجموعة `avatar` إلى `en.json` و`ar.json` و`fr.json` معاً: `avatar.statusOnline` و`statusOffline` و`statusBusy` و`statusAway` (للاسم الوصولي لمؤشر حالة Avatar عبر `data-bui-i18n-attr="aria-label:avatar.statusOnline"`). Badge وProgress لا يضيفان مفاتيح: نصهما من كاتب الصفحة، ومؤشر Progress غير المحدد يعيد استخدام `common.loading`. Progress يعيد رسم نصه المنسق عند `bui:locale:change`.

## مفاتيح Task 12
أُضيفت مجموعة `form` إلى `en.json` و`ar.json` و`fr.json` معاً: `form.showPassword` (الاسم الوصولي لزر إظهار كلمة المرور في Input عبر `data-bui-i18n-attr="aria-label:form.showPassword"`). الاسم ثابت (الحالة بـ `aria-pressed`) فلا مفتاح "إخفاء". Form Controls وCheckbox وRadio وSwitch لا تضيف مفاتيح: النصوص من كاتب الصفحة. الاختبار: `node tests/i18n-keys.js` (13 مفتاحاً، ناجح).

## مفاتيح Task 13
أُضيفت مجموعة `overlay` إلى `en.json` و`ar.json` و`fr.json` معاً: `overlay.loadError` (رسالة فشل تحميل المحتوى الديناميكي في Dialog وDrawer، تُربط عبر `data-bui-i18n` على سطر الحالة). نص "Loading..." المؤقت يعيد استعمال `common.loading`. النص الإنجليزي المكتوب في سطر الحالة داخل JS هو نص HTML Binding الافتراضي (يراه المستخدم قبل تحميل أي لغة؛ لا تُطبَّق الترجمة إلا حين تكون لغة نشطة، وإلا أرجع `translate` المفتاح نفسه). الاختبار: `node tests/i18n-keys.js` (14 مفتاحاً، ناجح).

## مفاتيح Task 15
أُضيفت إلى `en.json` و`ar.json` و`fr.json` معاً: مجموعة `alert` (`typePrimary` و`typeSecondary` و`typeSuccess` و`typeWarning` و`typeDanger` و`typeInfo`: كلمة النوع المخفية بصرياً قبل عنوان كل toast، فلا يعتمد النوع على اللون أو الأيقونة وحدهما) ومفتاح `toast.region` (الاسم الوصولي لحاوية الـ Live Region). زر الإغلاق يعيد استعمال `common.close`. النصوص تُربط بـ `data-bui-i18n`/`data-bui-i18n-attr` فتتحدث عند `bui:locale:change` لـ toasts المعروضة (مقاس: ar وfr أثناء عرض toast)، والإنجليزية احتياط حتى تُفعَّل لغة. نص العنوان والرسالة الذي يمرره المستخدم لا يُترجم (مسؤوليته). الاختبار: `node tests/i18n-keys.js` (21 مفتاحاً، ناجح).

## مفاتيح Task 17
أُضيفت مجموعة `select` إلى `en.json` و`ar.json` و`fr.json` معاً: `select.clear` (اسم زر المسح) و`select.remove` (`{label}`: اسم زر حذف Tag) و`select.selected` و`select.removed` (`{label}`: إعلان الاختيار والحذف) و`select.results` (جمع بـ `{count}`: إعلان عدد النتائج) و`select.loadError` و`select.retry` و`select.loadMore`. يعيد المكون استعمال `common.loading` و`common.noResults`. النص الإنجليزي المكتوب في JS احتياط حتى تُفعَّل لغة (نفس درس Task 13)، وتُحدَّث النصوص عند `bui:locale:change`. نصوص الخيارات والـ Placeholder من كاتب الصفحة. الاختبار: `node tests/i18n-keys.js` (29 مفتاحاً، ناجح).

## مفاتيح Task 18
أُضيفت مجموعة `pagination` إلى `en.json` و`ar.json` و`fr.json` معاً: `pagination.label` (اسم عنصر `nav`) و`pagination.previous` و`pagination.next` (اسما السهمين) و`pagination.page` (`{page}`: اسم رابط الصفحة) و`pagination.status` (`{page}` و`{total}`: نص الوضع المضغوط وإعلان منطقة الحالة). الأرقام تُنسّق بـ `Intl.NumberFormat` للغة النشطة (أو `lang` الصفحة). النص الإنجليزي المكتوب في JS احتياط حتى تُفعَّل لغة (نفس درس Task 13)، ويعاد رسم النصوص عند `bui:locale:change` مع بقاء التركيز. Accordion بلا نصوص داخلية فلا مفاتيح له. الاختبار: `node tests/i18n-keys.js` (34 مفتاحاً، ناجح).

## مفاتيح Task 19
أُضيفت مجموعة `carousel` إلى `en.json` و`ar.json` و`fr.json` معاً: `carousel.label` (اسم الجذر الافتراضي) و`carousel.roleCarousel` و`carousel.roleSlide` (قيمتا `aria-roledescription`، وهما نصان مترجمان) و`carousel.slideLabel` (`{current}` و`{total}`: اسم كل شريحة) و`carousel.status` (`{current}` و`{total}`: إعلان Live Region) و`carousel.previous` و`carousel.next` و`carousel.goTo` (`{slide}`) و`carousel.indicators` (اسم مجموعة المؤشرات) و`carousel.play` و`carousel.pause`. الأرقام تُنسق بـ `Intl.NumberFormat` للغة النشطة. النص الإنجليزي المكتوب في JS احتياط حتى تُفعَّل لغة (نفس درس Task 13)، وعند `bui:locale:change` تُعاد كتابة كل الأسماء. أسماء الشرائح التي كتبها الكاتب لا تُترجم (مسؤوليته). الاختبار: `node tests/i18n-keys.js` (45 مفتاحاً، ناجح).

## مفاتيح Task 20
أُضيفت إلى `en.json` و`ar.json` و`fr.json` معاً: مجموعة `calendar` (13: `label` و`prevMonth` و`nextMonth` و`prevYear` و`nextYear` و`prevDecade` و`nextDecade` و`chooseMonth` (`{title}`) و`chooseYear` (`{title}`) و`dateSelected` و`dateUnselected` (`{date}`) و`rangeStart` (`{date}`) و`rangeSelected` (`{start}` و`{end}`)) ومجموعة `datePicker` (7: `choose` و`clear` و`panel` و`today` و`invalid` (`{format}`) و`rangeInvalid` (`{format}`) و`unavailable`) ومجموعة `timePicker` (11: `choose` و`clear` و`panel` و`now` و`done` و`hours` و`minutes` و`seconds` و`period` و`invalid` (`{format}`) و`stepMismatch` (`{step}`)). **أسماء الأشهر والأيام والأرقام ونصا AM/PM وأول يوم في الأسبوع لا تأتي من ملفات i18n بل من `Intl` للغة النشطة** (`BUI.locale` ثم `lang` الصفحة)، فإضافة لغة لا تحتاج ترجمتها. أرقام التواريخ والأوقات بأرقام اللغة كما تعطيها `Intl.NumberFormat` (قد تكون لاتينية)، والتحليل يقبل اللاتينية والعربية والفارسية. صيغ `format` رموز ثابتة لا تُترجم (`YYYY-MM-DD`). النص الإنجليزي المكتوب في JS احتياط حتى تُفعَّل لغة (نفس درس Task 13). الاختبار: `node tests/i18n-keys.js` (76 مفتاحاً، ناجح).

## مفاتيح Task 21
أُضيفت مجموعة `datatable` إلى `en.json` و`ar.json` و`fr.json` معاً (14 مفتاحاً): `label` (اسم المنطقة الافتراضي) و`search` (اسم حقل البحث) و`perPage` و`columns` و`selectAll` و`selectRow` (`{row}`) و`selected` و`results` (جمع بـ `{count}`) و`empty` و`loadError` و`retry` و`sortAscending` و`sortDescending` (`{column}`) و`sortNone`. تعيد استعمال `common.search` (النص البديل في الحقل) و`common.loading` و`common.noResults` و`common.showing`. الأرقام بـ `Intl.NumberFormat` للغة النشطة. النص الإنجليزي المكتوب في JS احتياط حتى تُفعَّل لغة (نفس درس Task 13)، وتُعاد كتابة نصوص الشريط والرأس والصفوف عند `bui:locale:change` (مقاس: ar وfr). عناوين الأعمدة وقيم الخلايا من كاتب الصفحة. الاختبار: `node tests/i18n-keys.js` (90 مفتاحاً، ناجح).

## مفاتيح Task 22
أُضيفت مجموعة `chart` إلى `en.json` و`ar.json` و`fr.json` معاً (16 مفتاحاً): `label` (اسم حاوية الرسم) و`summary` (`{type}` و`{series}` و`{count}`: الوصف الافتراضي للـ SVG) و`typeLine` و`typeArea` و`typeBar` و`typePie` و`typeDonut` (أسماء الأنواع، وهي أيضاً العنوان الافتراضي) و`hint` (تلميح الأسهم) و`point` (`{category}` و`{series}` و`{value}`: إعلان نقطة) و`slice` (`{category}` و`{value}` و`{percent}`: إعلان شريحة) و`noValue` و`total` و`empty` و`showTable` و`showChart` و`tableCategory` (عنوان عمود الجدول الأول). **الأرقام والنسب بـ `Intl.NumberFormat`** للغة النشطة (والخيار `numerals` يفرض الأرقام اللاتينية `latn` أو الهندية العربية `arab` بامتداد `-u-nu-`)، ولا تأتي من ملفات i18n. أسماء السلاسل والتسميات والعنوان من بيانات الكاتب ولا تُترجم. النص الإنجليزي المكتوب في JS احتياط حتى تُفعَّل لغة (نفس درس Task 13)، وعند `bui:locale:change` يُعاد بناء النصوص والجدول والرسم (مقاس: ar وfr). الاختبار: `node tests/i18n-keys.js` (106 مفاتيح، ناجح).

## مفاتيح Task 23
أُضيفت مجموعة `map` إلى `en.json` و`ar.json` و`fr.json` معاً (10 مفاتيح): `label` (الاسم الافتراضي للخريطة حين لا يكتب الكاتب `aria-label`) و`hint` (تلميح الكيبورد في الوصف) و`zoomIn` و`zoomOut` (اسما زري التكبير، وهما أيضاً `title`) و`places` (اسم قائمة الأماكن) و`marker` (اسم علامة بلا `title`) و`libraryError` و`tilesError` (رسالتا الفشل) و`retry` و`openOsm` (نص رابط البديل). تعيد استعمال `common.loading` (نص التحميل) و`common.close` (اسم زر إغلاق الـ Popup). النص الإنجليزي المكتوب في JS احتياط حتى تُفعَّل لغة (نفس درس Task 13)، وتُعاد كتابة كل النصوص عند `bui:locale:change` (مقاس: ar وfr، بما فيها أزرار التكبير وزر الإغلاق وتلميح الوصف وانتقال الأزرار لجهة RTL). **ما لا يأتي من ملفات i18n:** أسماء الأماكن ونصوص الـ Popups وإشارة المصدر وعنوان الخريطة (من الكاتب أو المزود)، ونص "Leaflet" في الإشارة. الاختبار: `node tests/i18n-keys.js` (116 مفتاحاً، ناجح).

## مفاتيح Task 24
أُضيف مفتاح واحد إلى `en.json` و`ar.json` و`fr.json` معاً: `tabs.label` (الاسم الافتراضي لقائمة التبويبات حين لا يكتب الكاتب `aria-label` ولا `aria-labelledby`: "Tabs" و"علامات التبويب" و"Onglets"). يُحدَّث عند `bui:locale:change` فقط إن كان السكربت هو من وضعه؛ اسم الكاتب لا يُمس. النص الإنجليزي المكتوب في JS احتياط حتى تُفعَّل لغة (نفس درس Task 13). **Tooltip بلا نصوص داخلية فلا مفاتيح له:** النص من الكاتب ولا يُترجم تلقائياً (مسؤوليته). عناوين التبويبات ومحتوى اللوحات من الكاتب. الاختبار: `node tests/i18n-keys.js` (117 مفتاحاً، ناجح).

## مفاتيح Task 25
أُضيفت إلى `en.json` و`ar.json` و`fr.json` معاً: مفاتيح `select.*` جديدة (7): `create` (`{label}`) و`created` (`{label}`) و`max` (جمع بـ `{count}`) و`selectAll` و`clearAll` و`count` (جمع بـ `{count}`: "n selected") و`moved` (`{label}` و`{position}` و`{total}`)، ومجموعة `tags` (15): `label` (اسم قائمة الوسوم) و`suggestions` و`remove` (`{label}`) و`added` (`{label}`) و`addedInvalid` (`{label}` و`{message}`) و`removed` (`{label}`) و`cleared` و`duplicate` (`{value}`) و`max` (`{max}`) و`minLength` (`{min}`) و`maxLength` (`{max}`) و`invalid` (`{value}`) و`invalidTag` (كلمة تضاف لاسم الوسم غير الصالح) و`invalidTags` (رسالة صلاحية الحقل الأصلي) و`pasted` (`{added}` و`{refused}`). تعيد استعمال `select.results|loadError|retry|loadMore` و`common.loading|noResults`. جمع العربية بكل فئات CLDR الست. النص الإنجليزي المكتوب في JS احتياط حتى تُفعَّل لغة (نفس درس Task 13)، ويُعاد رسم الوسوم والعدّاد والأزرار عند `bui:locale:change`. نصوص قواعد `validate` التي يكتبها المطور لا تُترجم تلقائياً (مسؤوليته). الاختبار: `node tests/i18n-keys.js` (139 مفتاحاً، ناجح).

## مفاتيح Task 26
مجموعة `upload` (16 مفتاحاً) في `en` و`ar` و`fr`.

## مفاتيح Task 27
أُضيفت مجموعة `imageEditor` إلى `en.json` و`ar.json` و`fr.json` معاً (73 مفتاحاً): أسماء المنطقة والشريط والتلميحات (`label` و`toolbar` و`stage` و`stageAlt` (`{alt}`) و`hint` و`handleHint`)، ومربع القص والمقابض (`cropArea` (`{width}` و`{height}`) و`handle` (`{position}`) و`posTopLeft` إلى `posLeft`)، وأزرار الشريط (`rotateLeft` و`rotateRight` و`flipH` و`flipV` و`zoomIn` و`zoomOut` و`zoomFit` و`undo` و`redo` و`reset` و`compare`)، وعناوين الأقسام والحقول (`sec*` و`aspect*` و`ratioW` و`ratioH` و`crop*` و`angle` و`brightness` و`contrast` و`saturation` و`resizeW` و`resizeH` و`keepRatio` و`scale` و`outputSize` و`format` و`quality` و`fileName` و`exportBtn` و`apply` و`dialogTitle`)، ورسائل الأخطاء (`errLoad` و`errDecode` و`errType` و`errExport` و`errNoImage`)، والإعلانات (`announce*`: القص والزاوية والقلب والتكبير والتراجع والإعادة وإعادة الضبط والأصل والمعدلة والتصدير والتحميل). يعيد استعمال `common.loading` و`common.cancel` و`common.close`. الأرقام بـ `Intl.NumberFormat` للغة النشطة (والحجم بـ `Intl` وحدة)، فلا يحتاج التحويل ترجمة. النص الإنجليزي المكتوب في JS احتياط حتى تُفعَّل لغة (نفس درس Task 13) **ومطابق حرفياً لـ `en.json`** (تحقق بسكربت وقت الإضافة)، وعند `bui:locale:change` تُعاد كتابة كل الأسماء والتلميحات (مقاس: ar وfr). نصوص الواجهة المؤقتة التي لا تُترجم: الاختصارات داخل التلميحات (`Ctrl+Z`) وتسميات النسب (`1:1` و`4:3` و`16:9`) وأسماء الصيغ (`PNG` و`JPEG` و`WebP`). الاختبار: `node tests/i18n-keys.js` (228 مفتاحاً، ناجح).

## مفاتيح Task 28
مجموعة `richtext` (37 مفتاحاً) في `en` و`ar` و`fr`. الاختبار: `node tests/i18n-keys.js` (263 مفتاحاً، ناجح).

## مفاتيح Task 29
أُضيفت مجموعة `video` إلى `en.json` و`ar.json` و`fr.json` معاً (30 مفتاحاً): `label` (اسم المشغل الافتراضي) و`play` و`pause` و`seek` و`timeOf` (`{current}` و`{total}`: نص `aria-valuetext` وإعلان الموضع) و`volume` و`volumeValue` (`{percent}`) و`mute` و`muted` و`unmuted` و`speed` و`speedValue` (`{rate}`) و`speedSet` (`{rate}`) و`rate` (`{rate}`) و`captions` و`captionsOff` و`captionsOn` (`{label}`) و`captionsOffStatus` و`captionsTrack` (`{number}`: اسم مسار بلا `label`) و`loop` و`pip` و`fullscreen` و`more` و`options` و`loading` و`noSource` و`errorNetwork` و`errorDecode` و`errorSource` و`errorGeneric`. الأرقام والأزمنة بـ `Intl.NumberFormat` للغة النشطة. أسماء المسارات من سمة `label` في `<track>` (من الكاتب). النص الإنجليزي المكتوب في JS احتياط حتى تُفعَّل لغة (نفس درس Task 13) **ومطابق حرفياً لـ `en.json`** (تحقق بسكربت وقت الإضافة)، وعند `bui:locale:change` تُعاد كتابة كل الأسماء والقوائم والرسائل (مقاس: ar). الاختبار: `node tests/i18n-keys.js` (293 مفتاحاً، ناجح).

## مفاتيح Task 30
أُضيفت مجموعتان إلى `en.json` و`ar.json` و`fr.json` معاً (11 مفتاحاً): `qr` (3): `label` (`{text}`: الاسم الوصولي) و`errEmpty` و`errTooLong` (`{level}` و`{max}` و`{length}`: الحد لهذا النوع من النص ونص المستخدم بالوحدة نفسها: أرقام أو أحرف أو بايتات UTF-8)، و`barcode` (8): `label` (`{format}` و`{value}`) و`errEmpty` (`{format}`) و`errFormat` (`{value}`) و`errDigits` (`{format}`) و`errLength` (`{format}` و`{long}` و`{short}` و`{given}`) و`errCheck` (`{format}` و`{expected}` و`{given}`) و`errChar` (`{format}` و`{char}`) و`errEven` (`{format}`). **ما لا يأتي من ملفات i18n:** اسم الصيغة (`EAN-13` و`Code 128`... أسماء علم)، ومحتوى الكود، وأرقام الباركود (لاتينية دائماً). النص الإنجليزي المكتوب في JS احتياط حتى تُفعَّل لغة (نفس درس Task 13) ومطابق لـ `en.json`، وعند `bui:locale:change` يُعاد بناء الاسم الوصولي ورسالة الخطأ (مقاس: ar وfr). الاختبار: `node tests/i18n-keys.js` (304 مفاتيح، ناجح).
