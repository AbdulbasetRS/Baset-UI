# Accessibility

الهدف: **WCAG 2.2 مستوى AA** لكل مكون (إلزامي). هذا جزء من تعريف الاكتمال وليس تحسيناً لاحقاً.

## قواعد عامة
- استخدم عناصر HTML الدلالية أولاً (`button`, `a`, `nav`, `ul`) قبل ARIA.
- كل عنصر تفاعلي قابل للوصول بالكيبورد وله `:focus-visible` واضح (Tokens: `--bui-color-focus`).
- التباين: نص عادي ≥ 4.5:1، نص كبير وعناصر واجهة ≥ 3:1، في Light وDark وكل Theme.
- لا يعتمد المعنى على اللون وحده.
- أهداف اللمس ≥ 24x24px كحد أدنى حسب WCAG، والمستهدف 44px ([RESPONSIVE_DESIGN.md](RESPONSIVE_DESIGN.md)).
- احترم `prefers-reduced-motion`.
- الأيقونات الزخرفية `aria-hidden="true"`؛ الأيقونات ذات المعنى لها نص بديل ([ICONS_SYSTEM.md](ICONS_SYSTEM.md)).
- النصوص الداخلية (aria-label وغيرها) تأتي من i18n.
- تغيير `lang` و`dir` يجب أن ينعكس على القراءة.

## Keyboard (الأنماط المرجعية)
| النمط | المفاتيح |
|---|---|
| Button/Link | Enter، Space (للزر) |
| Dialog | Focus Trap، Esc للإغلاق، إعادة التركيز للمصدر |
| Menu/Listbox | الأسهم، Home/End، Esc، Type-ahead |
| Tabs | الأسهم للتنقل، Tab للخروج |
| Accordion | Enter/Space، الأسهم (اختياري) |
في RTL تنعكس مفاتيح الأسهم الأفقية.

## ARIA
- استخدم Roles/States وفق [WAI-ARIA Authoring Practices] المطابقة لنمط المكون، وحدّث `aria-expanded/selected/checked/disabled/current` ديناميكياً.
- مناطق حية: `aria-live="polite"` للتنبيهات العادية، `assertive` للأخطاء الحرجة فقط.
- `Toast/Alert`: `role="status"` أو `role="alert"` حسب الأهمية. (Task 15) Alert: `alert` لـ danger وwarning و`status` للباقي، والنوع يُقال بالأيقونة والعنوان لا باللون وحده. Toast: حاوية واحدة `role="region"` + `aria-live="polite"` باسم من i18n، و`role="alert"` لـ danger، ولا سرقة Focus، وEsc يغلق toast المركّز فقط، والمؤقت يتوقف عند Hover/Focus، وtoast بإجراءات دائم افتراضياً (WCAG 2.2.1). **لم يُختبر بقارئ شاشة.**

- (Task 16) Popover: غير مودال؛ المرتكز `aria-haspopup="dialog"` و`aria-expanded` و`aria-controls`، واللوحة `role="dialog"` باسم من العنوان أو `aria-label` (يحذّر المكون إن غاب). Esc يغلق أعلى طبقة فقط ويعيد التركيز للمرتكز، Tab من آخر عنصر يغلق ويكمل من المرتكز، وhover/focus triggers تبقى مفتوحة فوق اللوحة (WCAG 1.4.13) ولا تحمل محتوى ضرورياً. Menu: نمط ARIA Menu Button (`role=menu` و`menuitem|menuitemcheckbox|menuitemradio` و`aria-checked`)، المرتكز نقطة Tab واحدة والعناصر تُركَّز بالسكربت، الأسهم مع الالتفاف وHome/End وType-ahead وEsc وTab، والعنصر `aria-disabled` قابل للوصول، وفي القائمة الأفقية تنعكس الأسهم الأفقية في RTL. **لم يُختبر بقارئ شاشة.**

- (Task 17) Select: نمط ARIA Combobox مع Listbox منبثق: الـ combobox هو الإدخال (Searchable، `aria-autocomplete="list"`) أو منطقة القيمة (غير Searchable) بـ `aria-haspopup="listbox"` و`aria-expanded` و`aria-controls` و`aria-activedescendant` (التركيز لا ينتقل إلى الخيارات)، والقائمة `role=listbox` (`aria-multiselectable` للمتعدد) بخيارات `role=option` (`aria-selected` و`aria-disabled` و`aria-setsize/posinset` لأن الرسم تدريجي) ومجموعات `role=group`. الاسم من Labels الأصلي (`aria-labelledby`) مع نسخ `aria-describedby` و`aria-required` و`aria-invalid`. الأسهم الرأسية (لا تنعكس في RTL)، Home/End وPageUp/PageDown وEnter وSpace وEsc (يغلق القائمة فقط) وType-ahead، وTab لا يختار (يغلق فقط). Backspace يحذف آخر Tag وBackspace/Delete يمسح Single القابل للمسح. منطقة Live (`role=status`) تعلن عدد النتائج والتحميل والخطأ وكل اختيار/حذف. أزرار حذف Tag والمسح بالفأرة واللمس فقط (خارج Tab، وحذف Tag داخل الـ combobox فمخفي عن التقنيات المساعدة) والبديل Backspace/Delete. **لم يُختبر بقارئ شاشة.** حدود: ليست Virtual List.

- (Task 18) Accordion: نمط ARIA Disclosure: كل رأس `button` حقيقي داخل عنصر عنوان (`h2` إلى `h6` من اختيار الكاتب) بـ `aria-expanded` و`aria-controls`، واللوحة `role="region"` باسم من الزر (`aria-labelledby`) و`hidden` حين تُطوى (فمحتواها خارج ترتيب Tab وشجرة الوصول). Enter وSpace (الأصلي)، والأسهم الرأسية (لا تنعكس في RTL) وHome/End بين الرؤوس غير المعطلة مع الالتفاف (خيار `keyboard`، الافتراضي مفعل)، والرأس المعطل `disabled` أصلي. إغلاق لوحة بداخلها التركيز ينقله إلى زر رأسها. المؤشر زخرفة CSS ليس في شجرة الوصول، وحركة الارتفاع تُلغى مع `prefers-reduced-motion`. **تنبيه موثق:** ARIA Authoring Practices تنصح بتجنب `role="region"` حين تكثر اللوحات (نحو ست فأكثر)؛ المكون يضيف الدور فقط إن غاب فيمكن للكاتب كتابة `role="group"`. **لم يُختبر بقارئ شاشة.**
- (Task 18) Pagination: عنصر `nav` باسم من i18n (`pagination.label`) إلا إن كتب الكاتب `aria-label` أو `aria-labelledby`، والقائمة `ul` حقيقية، والصفحة الحالية `aria-current="page"`، وأسماء الصفحات "Page n" والأسهم "Previous page/Next page" (الأيقونات زخرفية)، وعناصر القطع `aria-hidden`. السابق والتالي `disabled` عند الطرف. بعد تغيير الصفحة يبقى التركيز على الزر نفسه أو على رقم الصفحة نفسه، وإن صار الزر معطلاً ينتقل إلى رابط الصفحة الحالية فلا يضيع التركيز. منطقة `role="status"` مخفية بصرياً تعلن "Page x of y" بعد تغيير المستخدم فقط (لا بعد تغيير بالـ API). الوضع المضغوط تحت 576px يستبدل الأرقام بنص حقيقي "Page x of y". المكون **لا ينقل التركيز إلى المحتوى** الذي تغيّر (مسؤولية الصفحة). **لم يُختبر بقارئ شاشة.**

- (Task 19) Carousel: نمط WAI-ARIA Authoring Practices للـ Carousel: الجذر `role="region"` مع `aria-roledescription="carousel"` واسم (من الكاتب أو "Carousel")، وكل شريحة `role="group"` مع `aria-roledescription="slide"` واسم "x of y" (يبقى اسم الكاتب إن وُجد)، ونصوص الدورين والأسماء من i18n. الشرائح خارج العرض `inert` و`aria-hidden` فمحتواها خارج ترتيب Tab وشجرة الوصول، وإن كان التركيز داخل شريحة ستختفي ينتقل إلى الـ Viewport. الأزرار: `button` حقيقية بأسماء من i18n، السابق/التالي `aria-disabled` عند الطرف (يبقى التركيز)، والمؤشرات `aria-current="true"` للحالي وRoving tabindex (نقطة Tab واحدة)، وتبديل التشغيل يغيّر **الاسم** ("Stop/Start automatic slide show") ولا يستعمل `aria-pressed`. Keyboard: الأسهم الأفقية (تنعكس في RTL) وHome/End على ضوابط المكون والـ Viewport فقط (لا داخل محتوى الشرائح حتى لا تُسرق أسهم حقل إدخال)، ويتبع التركيز المؤشر الجديد حين يكون على مؤشر. Live Region مخفية بصرياً تعلن "Slide x of y" بعد كل تغيير، و`aria-live` يساوي `off` فقط حين يعمل المؤقت فعلاً و`polite` غير ذلك. Autoplay (WCAG 2.2.2): زر إيقاف/تشغيل إلزامي معه دائماً، ويتوقف مؤقتاً عند Hover (خيار) وFocus داخل المكون والسحب وإخفاء الصفحة، ولا يبدأ مع `prefers-reduced-motion` ويتوقف إن فُعّل، ومدة الحركة تصير شبه صفر. أهداف المؤشرات 24px (44px مع `pointer: coarse`)، والمؤشر لا يعتمد على اللون (حلقة فارغة مقابل ممتلئة)، وتباين مقاس (حلقة المؤشر أدنى 3.73:1 وأيقونات الأزرار 5.90:1). **لم يُختبر بقارئ شاشة.** حدود: الـ Viewport يقص حلقة تركيز عنصر عند حافة الشريحة؛ كل Carousel Landmark (`region`)؛ السحب بديله الأزرار.

- (Task 20) Calendar: نمط WAI-ARIA Authoring Practices لـ Date Picker Dialog: الجذر `role="group"` باسم، والشبكة `table role="grid"` باسمها من العنوان، رؤوس الأعمدة `columnheader` باسم اليوم الكامل (النص حرف واحد)، وكل يوم `gridcell` قابلة للتركيز باسم التاريخ الكامل (مع تسميات الأحداث) وحالات `aria-selected` (كل يوم داخل المدى) و`aria-current="date"` لليوم و`aria-disabled`. نقطة Tab واحدة (roving tabindex) والأسهم (تنعكس أفقياً في RTL) وHome/End (أول/آخر الأسبوع) وPageUp/PageDown (شهر؛ مع Shift سنة) وEnter وSpace؛ في عرض السنة والعقد الأسهم أفقياً ±1 ورأسياً ±3 وPageUp/Down سنة أو عقد. التركيز على يوم معطل مسموح والتحديد لا، ولا يخرج التركيز عن min وmax. العنوان منطقة `aria-live="polite"` ومنطقة حالة مخفية بصرياً تعلن الاختيار وبداية المدى ونهايته. أزرار السابق والتالي `aria-disabled` عند الحدود (يبقى التركيز). اليوم حلقة والمعطل مشطوب فلا يعتمد على اللون وحده. أهداف اللمس 44px مع `pointer: coarse`. تباين مقاس: أدنى نص 5.90:1 وأدنى تعبئة اليوم المحدد 6.01:1. **لم يُختبر بقارئ شاشة.** حدود: كل يوم يعلن اسمه الكامل فالتنقل مطول؛ المدى يعلن بداية ونهاية فقط.
- (Task 20) Date Picker وTime Picker: الإدخال الأصلي مخفي عن التقنيات المساعدة (`aria-hidden` و`tabindex="-1"`) ويبقى للنموذج، والحقل المرئي يأخذ اسمه من `<label>` الأصلي (`aria-labelledby`) و`aria-describedby` و`aria-required` و`aria-invalid` (يحذّر المكون إن غاب الاسم). زر الفتح `aria-haspopup="dialog"` و`aria-expanded` و`aria-controls` باسم من i18n، واللوحة `role="dialog"` غير مودال باسم من i18n. Esc يغلق اللوحة الأعلى فقط (ولا يغلق Dialog خلفها) ويعيد التركيز لما فتحها، Tab خارج اللوحة يغلقها، والنقر خارجاً. رسالة التحقق تصل لقارئ الشاشة عبر `setCustomValidity` ومنطقة حالة. Date Picker: السهم لأسفل يفتح. Time Picker: كل قائمة `role="listbox"` باسم (ساعات ودقائق وثوانٍ وص/م) بـ `aria-activedescendant` وخيارات `aria-selected`؛ Up/Down وHome/End وPageUp/PageDown وأرقام للقفز وLeft/Right بين القوائم (تنعكس في RTL) وEnter يغلق؛ الاختيار يتبع التركيز. الكتابة اليدوية بديل كامل عن القوائم. **لم يُختبر بقارئ شاشة.** حدود: اللوحة غير مودال والصفحة خلفها تبقى قابلة للوصول؛ اللمس بمحاكاة فقط.

## الاختبار (إلزامي لكل مكون)
تنقل كامل بالكيبورد فقط، فحص Screen Reader (NVDA/VoiceOver أو معادل) مع تسجيل ما اختُبر، فحص تباين، فحص آلي (مثال axe) إن توفر بموافقة على الأداة ([TESTING.md](TESTING.md)).
قسم **Accessibility** في كل صفحة مكون يوثق: Keyboard، ARIA، سلوك Screen Reader.
