/*!
 * Baset-UI - Extension: Date and time (Date Engine, Calendar, Date Picker, Time Picker)
 * Version: 0.0.0-foundation
 *
 * Task 20. Load after baset-ui.js, with assets/css/extensions/baset-ui-datetime.css linked. It adds BUI.date and registers "calendar", "date-picker" and "time-picker"
 * with the public BUI.register() only, so Core does not know it exists (instructions/CORE_ASSETS.md). The popups of the two pickers use the floating layer of the Core
 * through BUI.floating (the same layer as Select, Menu and Popover), so they open inside a Dialog or a Drawer too. It uses no icon file: the glyphs are CSS masks.
 * Usage: <input class="bui-input" data-bui-date-picker>, <input class="bui-input" data-bui-time-picker>, <div class="bui-calendar" data-bui-calendar></div>,
 *        or BUI.datePicker('#el', {...}), BUI.timePicker('#el', {...}), BUI.calendar('#el', {...}), BUI.date.format('2026-11-29', 'D MMMM YYYY').
 * The only global this file touches is window.BUI (it adds BUI.date and the three factories).
 */
(function (window, document) {
    'use strict';

    var BUI = window.BUI;
    if (!BUI || typeof BUI.register !== 'function') {
        if (window.console) console.warn('[BUI] Date and time: load baset-ui.js before baset-ui-datetime.js.');
        return;
    }
    if (typeof BUI.floating !== 'function') {
        if (window.console) console.warn('[BUI] Date and time: this baset-ui.js does not export BUI.floating. Update baset-ui.js.');
        return;
    }
    var register = BUI.register;
    var locale = BUI.locale;
    var log = BUI.log;
    var isPlainObject = BUI.utils.isPlainObject;
    var uid = BUI.utils.uid;
    var floatingController = BUI.floating;

    function listen(target, type, handler, opts) {
        target.addEventListener(type, handler, opts);
        return function () { target.removeEventListener(type, handler, opts); };
    }
    /* The text of a key in the active language, or the English fallback (with {name} filled) while no language is active. */
    function selectText(key, fallback, params) {
        if (locale.get()) return locale.t(key, params);
        return String(fallback).replace(/\{(\w+)\}/g, function (match, name) { return params && params[name] !== undefined ? params[name] : match; });
    }

    /* ====================================================================
     * Date and time (Task 20): the Date Engine, Calendar, Date Picker and Time Picker. All four are one Extension (owner decision, instructions/CORE_ASSETS.md); the
     * popups use the shared floating layer of the Core through the public BUI.floating, so they also work inside a Dialog.
     *
     * Date Engine (BUI.date). Pure functions, no DOM.
     *   - A date is a calendar date without a time or a time zone, written "YYYY-MM-DD" (the value of <input type="date">). A JavaScript Date is
     *     accepted wherever a date is expected and is read by its LOCAL year, month and day; { year, month, day } also works.
     *     All the arithmetic is done on UTC day numbers, so a daylight-saving change never moves a date.
     *   - Time zone decision: the engine never converts zones. "Today" is the local date of the device, or the date in an IANA zone when
     *     a timeZone is given (BUI.date.today('Africa/Cairo')). Nothing else depends on a zone.
     *   - Only the Gregorian calendar is supported (the Intl calendar is forced to "gregory", also for locales like ar-SA). The Hijri
     *     calendar is a future decision that has to be raised before it is built.
     *   - Names and digits come from Intl for the active language (BUI.locale, then <html lang>, then the browser). The first day of the week
     *     comes from Intl.Locale (weekInfo), with a region table as a fallback.
     * ==================================================================== */
    var DT_ISO_RE = /^(\d{4})-(\d{2})-(\d{2})$/;
    var DT_DAY_MS = 86400000;
    var DT_TOKEN_RE = /\[([^\]]*)\]|YYYY|YY|MMMM|MMM|MM|M|DD|D|dddd|ddd/g;
    var DT_WEEK_SAT = 'AE AF BH DJ DZ EG IQ IR JO KW LY OM QA SD SY'.split(' ');
    var DT_WEEK_SUN = 'AG AS AU BD BR BS BT BW BZ CA CO DM DO ET GT GU HK HN ID IL IN JM JP KE KH KR LA MH MM MO MT MX MZ NI NP PA PE PH PK PR PT PY SA SG SV TH TT TW UM US VE VI WS YE ZA ZW'.split(' ');
    var dtCache = {};

    function dtLang() {
        return (locale.get && locale.get()) || document.documentElement.getAttribute('lang') || undefined;
    }

    /* Intl objects are cached by kind, language and options. An unknown language falls back to the browser default instead of throwing. */
    function dtIntl(kind, lang, opts) {
        var key = kind + '|' + (lang || '') + '|' + JSON.stringify(opts);
        if (dtCache[key]) return dtCache[key];
        var made;
        try { made = new Intl[kind](lang, opts); } catch (e) {
            try { made = new Intl[kind](undefined, opts); } catch (e2) { made = new Intl[kind](undefined); }
        }
        dtCache[key] = made;
        return made;
    }

    function dtNum(lang, n, len) {
        return dtIntl('NumberFormat', lang, { useGrouping: false, minimumIntegerDigits: len || 1 }).format(n);
    }

    function dtPad(n, len) { var s = String(n); while (s.length < len) s = '0' + s; return s; }
    function dtIso(y, m, d) { return dtPad(y, 4) + '-' + dtPad(m, 2) + '-' + dtPad(d, 2); }
    function dtLeap(y) { return (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0; }
    function dtDim(y, m) { return m === 2 ? (dtLeap(y) ? 29 : 28) : ([4, 6, 9, 11].indexOf(m) > -1 ? 30 : 31); }
    /* Day number since 1970-01-01 (UTC). setUTCFullYear avoids the "years 0-99 mean 1900-1999" rule of Date.UTC. */
    function dtDays(y, m, d) { var t = new Date(0); t.setUTCFullYear(y, m - 1, d); return Math.round(t.getTime() / DT_DAY_MS); }
    function dtFromDays(n) { var t = new Date(n * DT_DAY_MS); return { y: t.getUTCFullYear(), m: t.getUTCMonth() + 1, d: t.getUTCDate() }; }
    function dtValid(y, m, d) { return y >= 1 && y <= 9999 && m >= 1 && m <= 12 && d >= 1 && d <= dtDim(y, m); }
    /* 0 = Sunday ... 6 = Saturday. 1970-01-01 was a Thursday. */
    function dtDow(y, m, d) { return (((dtDays(y, m, d) + 4) % 7) + 7) % 7; }
    function dtUtc(y, m, d) { var t = new Date(0); t.setUTCFullYear(y, m - 1, d); t.setUTCHours(12, 0, 0, 0); return t; }

    function dtParts(value) {
        var y, m, d, found;
        if (typeof value === 'string') {
            found = DT_ISO_RE.exec(value.trim());
            if (!found) return null;
            y = +found[1]; m = +found[2]; d = +found[3];
        } else if (value instanceof Date) {
            if (isNaN(value.getTime())) return null;
            y = value.getFullYear(); m = value.getMonth() + 1; d = value.getDate();
        } else if (isPlainObject(value)) {
            y = Number(value.year); m = Number(value.month); d = Number(value.day);
        } else {
            return null;
        }
        return dtValid(y, m, d) ? { y: y, m: m, d: d } : null;
    }
    function dtNorm(value) { var p = dtParts(value); return p ? dtIso(p.y, p.m, p.d) : ''; }

    function dtAddDays(iso, n) { var p = dtParts(iso); if (!p) return ''; var q = dtFromDays(dtDays(p.y, p.m, p.d) + n); return dtIso(q.y, q.m, q.d); }
    function dtAddMonths(iso, n) {
        var p = dtParts(iso);
        if (!p) return '';
        var total = p.y * 12 + (p.m - 1) + n;
        var y = Math.floor(total / 12);
        var m = total - y * 12 + 1;
        if (y < 1 || y > 9999) return iso;
        return dtIso(y, m, Math.min(p.d, dtDim(y, m)));
    }
    function dtDiff(a, b) { var p = dtParts(a); var q = dtParts(b); return dtDays(q.y, q.m, q.d) - dtDays(p.y, p.m, p.d); }

    function dtToday(timeZone) {
        var now = new Date();
        if (timeZone) {
            try {
                var out = {};
                new Intl.DateTimeFormat('en-CA', { timeZone: timeZone, year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(now).forEach(function (part) { out[part.type] = part.value; });
                if (out.year && out.month && out.day) return dtIso(+out.year, +out.month, +out.day);
            } catch (e) {
                log.warn('Date', 'Unknown time zone "' + timeZone + '". The local date is used.');
            }
        }
        return dtIso(now.getFullYear(), now.getMonth() + 1, now.getDate());
    }

    /* First day of the week, 0 = Sunday ... 6 = Saturday. */
    function dtWeekStart(lang) {
        var key = 'W|' + (lang || '');
        if (dtCache[key] !== undefined) return dtCache[key];
        var value = 1;
        try {
            var loc = new Intl.Locale(lang || (navigator.language || 'en'));
            var info = typeof loc.getWeekInfo === 'function' ? loc.getWeekInfo() : loc.weekInfo;
            if (info && info.firstDay) {
                value = info.firstDay % 7;
            } else {
                var region = loc.maximize().region;
                value = DT_WEEK_SAT.indexOf(region) > -1 ? 6 : (DT_WEEK_SUN.indexOf(region) > -1 ? 0 : 1);
            }
        } catch (e) { value = 1; }
        dtCache[key] = value;
        return value;
    }

    function dtMonthNames(lang, style) {
        var key = 'M|' + (lang || '') + '|' + style;
        if (dtCache[key]) return dtCache[key];
        var f = dtIntl('DateTimeFormat', lang, { calendar: 'gregory', month: style, timeZone: 'UTC' });
        var out = [];
        for (var i = 1; i <= 12; i++) out.push(f.format(dtUtc(2023, i, 15)));
        dtCache[key] = out;
        return out;
    }

    /* Index 0 is Sunday. 2023-01-01 was a Sunday. */
    function dtWeekdayNames(lang, style) {
        var key = 'D|' + (lang || '') + '|' + style;
        if (dtCache[key]) return dtCache[key];
        var f = dtIntl('DateTimeFormat', lang, { calendar: 'gregory', weekday: style, timeZone: 'UTC' });
        var out = [];
        for (var i = 0; i < 7; i++) out.push(f.format(dtUtc(2023, 1, 1 + i)));
        dtCache[key] = out;
        return out;
    }

    function dtLongDate(lang, iso) {
        var p = dtParts(iso);
        return dtIntl('DateTimeFormat', lang, { calendar: 'gregory', weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }).format(dtUtc(p.y, p.m, p.d));
    }

    /*
     * Format and parse with tokens: YYYY YY MMMM MMM MM M DD D dddd ddd, and [text] for a literal. Numbers use the digits of the language
     * (Intl), names come from Intl. Parsing accepts Latin, Arabic-Indic and Persian digits, one or two digits for M, MM, D and DD, and always
     * accepts the ISO form YYYY-MM-DD as well. It returns "" for text that is not a real date.
     */
    function dtFormat(value, format, lang) {
        var p = dtParts(value);
        if (!p) return '';
        return String(format).replace(DT_TOKEN_RE, function (token, literal) {
            if (literal !== undefined) return literal;
            switch (token) {
                case 'YYYY': return dtNum(lang, p.y, 4);
                case 'YY': return dtNum(lang, p.y % 100, 2);
                case 'MMMM': return dtMonthNames(lang, 'long')[p.m - 1];
                case 'MMM': return dtMonthNames(lang, 'short')[p.m - 1];
                case 'MM': return dtNum(lang, p.m, 2);
                case 'M': return dtNum(lang, p.m, 1);
                case 'DD': return dtNum(lang, p.d, 2);
                case 'D': return dtNum(lang, p.d, 1);
                case 'dddd': return dtWeekdayNames(lang, 'long')[dtDow(p.y, p.m, p.d)];
                default: return dtWeekdayNames(lang, 'short')[dtDow(p.y, p.m, p.d)];
            }
        });
    }

    function dtLatinDigits(text) {
        return String(text)
            .replace(/[\u0660-\u0669]/g, function (c) { return String(c.charCodeAt(0) - 0x660); })
            .replace(/[\u06f0-\u06f9]/g, function (c) { return String(c.charCodeAt(0) - 0x6f0); });
    }
    function dtEscapeRe(text) { return String(text).replace(/[.*+?^${}()|[\]\\\/]/g, '\\$&'); }

    function dtParse(text, format, lang) {
        var s = dtLatinDigits(text).trim();
        if (!s) return '';
        var iso = DT_ISO_RE.exec(s);
        var fields = [];
        var re = '';
        var last = 0;
        var fmt = String(format);
        var tokens = new RegExp(DT_TOKEN_RE.source, 'g');
        var token;
        function literal(piece) { return dtEscapeRe(piece).replace(/\s+/g, '\\s+'); }
        function names(list) {
            return '(' + list.slice().sort(function (a, b) { return b.length - a.length; }).map(dtEscapeRe).join('|') + ')';
        }
        while ((token = tokens.exec(fmt))) {
            re += literal(fmt.slice(last, token.index));
            last = tokens.lastIndex;
            if (token[1] !== undefined) { re += literal(token[1]); continue; }
            switch (token[0]) {
                case 'YYYY': re += '(\\d{4})'; fields.push('Y'); break;
                case 'YY': re += '(\\d{2})'; fields.push('y'); break;
                case 'MM': case 'M': re += '(\\d{1,2})'; fields.push('M'); break;
                case 'DD': case 'D': re += '(\\d{1,2})'; fields.push('D'); break;
                case 'MMMM': re += names(dtMonthNames(lang, 'long')); fields.push('N'); break;
                case 'MMM': re += names(dtMonthNames(lang, 'short')); fields.push('n'); break;
                case 'dddd': re += '(?:' + names(dtWeekdayNames(lang, 'long')) + ')'; break;
                default: re += '(?:' + names(dtWeekdayNames(lang, 'short')) + ')';
            }
        }
        re += literal(fmt.slice(last));
        var found = null;
        try { found = new RegExp('^' + re + '$', 'i').exec(s); } catch (e) { found = null; }
        if (found) {
            var y = 0; var m = 0; var d = 0;
            fields.forEach(function (field, index) {
                var raw = found[index + 1];
                if (field === 'Y') y = +raw;
                else if (field === 'y') y = 2000 + (+raw);
                else if (field === 'M') m = +raw;
                else if (field === 'D') d = +raw;
                else {
                    var list = dtMonthNames(lang, field === 'N' ? 'long' : 'short');
                    for (var i = 0; i < 12; i++) if (list[i].toLowerCase() === raw.toLowerCase()) m = i + 1;
                }
            });
            if (dtValid(y, m, d)) return dtIso(y, m, d);
        }
        if (iso && dtValid(+iso[1], +iso[2], +iso[3])) return dtIso(+iso[1], +iso[2], +iso[3]);
        return '';
    }

    /* Six weeks of seven days (a fixed height). Each day: { iso, y, m, d, outside } where outside means "not in the shown month". */
    function dtMonthMatrix(y, m, weekStart) {
        var first = dtDays(y, m, 1);
        var lead = (dtDow(y, m, 1) - weekStart + 7) % 7;
        var start = first - lead;
        var weeks = [];
        for (var w = 0; w < 6; w++) {
            var row = [];
            for (var i = 0; i < 7; i++) {
                var p = dtFromDays(start + w * 7 + i);
                row.push({ iso: dtIso(p.y, p.m, p.d), y: p.y, m: p.m, d: p.d, outside: !(p.y === y && p.m === m) });
            }
            weeks.push(row);
        }
        return weeks;
    }

    /* Constraints: { min, max, set, fn }. disabledDates is an array of dates, a comma separated string, or a function(Date at local noon, iso). */
    function dtConstraints(o, log2) {
        var c = { min: dtNorm(o.min), max: dtNorm(o.max), set: {}, fn: null, fnFailed: false };
        if (o.min && !c.min) log2.warn('Invalid min date "' + o.min + '". Use YYYY-MM-DD. It is ignored.');
        if (o.max && !c.max) log2.warn('Invalid max date "' + o.max + '". Use YYYY-MM-DD. It is ignored.');
        if (c.min && c.max && c.min > c.max) { log2.warn('The min date is after the max date. Both are ignored.'); c.min = ''; c.max = ''; }
        var list = o.disabledDates;
        if (typeof list === 'function') {
            c.fn = list;
        } else if (list !== null && list !== undefined && list !== '') {
            if (typeof list === 'string') list = list.split(',');
            if (!Array.isArray(list)) list = [list];
            list.forEach(function (item) {
                var iso = dtNorm(typeof item === 'string' ? item.trim() : item);
                if (iso) c.set[iso] = true; else log2.warn('Invalid disabled date "' + item + '". Use YYYY-MM-DD. It is ignored.');
            });
        }
        return c;
    }
    function dtDisabled(iso, c, log2) {
        if (c.min && iso < c.min) return true;
        if (c.max && iso > c.max) return true;
        if (c.set[iso]) return true;
        if (c.fn) {
            var p = dtParts(iso);
            try { return !!c.fn(new Date(p.y, p.m - 1, p.d, 12), iso); } catch (e) {
                if (!c.fnFailed) { c.fnFailed = true; log2.error('The disabledDates function threw: ' + (e && e.message ? e.message : e)); }
            }
        }
        return false;
    }

    BUI.date = {
        today: dtToday,
        parse: function (text, format, lang) { return dtParse(text, format || 'YYYY-MM-DD', lang || dtLang()); },
        format: function (value, format, lang) { return dtFormat(value, format || 'YYYY-MM-DD', lang || dtLang()); },
        toISO: dtNorm,
        isValid: function (value) { return !!dtParts(value); },
        isLeapYear: dtLeap,
        daysInMonth: dtDim,
        dayOfWeek: function (value) { var p = dtParts(value); return p ? dtDow(p.y, p.m, p.d) : -1; },
        firstDayOfWeek: function (lang) { return dtWeekStart(lang || dtLang()); },
        monthNames: function (lang, style) { return dtMonthNames(lang || dtLang(), style || 'long').slice(); },
        weekdayNames: function (lang, style) { return dtWeekdayNames(lang || dtLang(), style || 'long').slice(); },
        monthMatrix: function (year, month, weekStart, lang) {
            var ws = typeof weekStart === 'number' && weekStart >= 0 && weekStart <= 6 ? Math.floor(weekStart) : dtWeekStart(lang || dtLang());
            return dtValid(year, month, 1) ? dtMonthMatrix(year, month, ws) : [];
        },
        addDays: dtAddDays,
        addMonths: dtAddMonths,
        addYears: function (value, n) { return dtAddMonths(value, n * 12); },
        diffDays: function (a, b) { return dtParts(a) && dtParts(b) ? dtDiff(a, b) : NaN; },
        compare: function (a, b) { var x = dtNorm(a); var y = dtNorm(b); return x === y ? 0 : (x < y ? -1 : 1); },
        isDisabled: function (value, constraints) {
            var iso = dtNorm(value);
            if (!iso) return false;
            var cons = dtConstraints(isPlainObject(constraints) ? constraints : {}, { warn: function () {}, error: function () {} });
            return dtDisabled(iso, cons, { warn: function () {}, error: function () {} });
        }
    };

    /*
     * Calendar (Task 20). A month grid with a year view and a decade view, drawn into the element.
     * Markup: <div class="bui-calendar" data-bui-calendar data-bui-selection="single" data-bui-value="2026-11-29"></div>
     * Options: selection (single|range|multiple), value, min, max, disabledDates (array | "a,b" | function(Date, iso)), weekStart (0 Sunday ... 6, -1 = the
     * language), view (month|year|decade), showOutsideDays, events ([{ date, label, variant }], JavaScript only), timeZone (only for "today"),
     * label, onChange(value, detail) (JavaScript only).
     * Value: single "YYYY-MM-DD"; range { start, end } (or "a/b" as input); multiple ["a", "b"] (or "a,b" as input).
     * Methods: getValue, setValue, clear, getView, setView, goTo, next, prev, focus, refresh, update, destroy.
     * Events (on the element, bubble): bui:calendar:change { value, source: 'user'|'api', complete, date }, bui:calendar:navigate { year, month, view },
     * bui:calendar:view { view, previousView }.
     * Accessibility: ARIA grid (APG date picker): one tab stop (roving tabindex), arrows, Home/End, PageUp/PageDown (Shift: year), Enter and Space.
     */
    var CAL_SELECTIONS = ['single', 'range', 'multiple'];
    var CAL_VIEWS = ['month', 'year', 'decade'];
    var CAL_VARIANTS = ['primary', 'secondary', 'success', 'warning', 'danger', 'info'];
    var CAL_KEYS = ['selection', 'value', 'min', 'max', 'disabledDates', 'weekStart', 'view', 'showOutsideDays', 'events', 'timeZone', 'label', 'onChange'];
    var calendarText = selectText;

    register('calendar', {
        defaults: {
            selection: 'single', value: null, min: '', max: '', disabledDates: null, weekStart: -1, view: 'month',
            showOutsideDays: true, events: null, timeZone: '', label: '', onChange: null
        },
        create: function (el, options, ctx) {
            var log2 = ctx.log;
            var destroyed = false;
            var cleanups = [];
            var timers = [];
            var lang = dtLang();
            var cons;
            var selection = 'single';
            var sel = '';
            var rangeStart = '';
            var rangeEnd = '';
            var multi = [];
            var view = 'month';
            var vy = 0;
            var vm = 1;
            var focusIso = '';
            var hover = '';
            var eventMap = {};
            var showOutside = options.showOutsideDays !== false;
            var fixedWeekStart = -1;
            var weekStart = 0;
            var timeZone = '';
            var onChange = typeof options.onChange === 'function' ? options.onChange : null;
            var labelText = '';
            var restore = { html: el.innerHTML, className: el.getAttribute('class'), role: el.getAttribute('role'), label: el.getAttribute('aria-label') };
            var labelManaged = !el.hasAttribute('aria-label') && !el.hasAttribute('aria-labelledby');
            var ids = { title: uid('bui-calendar-title') };
            var ui = {};

            function node(tag, className, attrs) {
                var n = document.createElement(tag);
                if (className) n.className = className;
                if (attrs) Object.keys(attrs).forEach(function (k) { n.setAttribute(k, attrs[k]); });
                return n;
            }
            function t(key, fallback, params) { return calendarText(key, fallback, params); }
            function num(n, len) { return dtNum(lang, n, len); }
            function isRtl() { return window.getComputedStyle(el).direction === 'rtl'; }
            function todayIso() { return dtToday(timeZone); }
            function disabled(iso) { return dtDisabled(iso, cons, log2); }
            function clampIso(iso) {
                if (cons.min && iso < cons.min) return cons.min;
                if (cons.max && iso > cons.max) return cons.max;
                return iso;
            }

            /* ---- reading options and values ---- */

            function readOptions() {
                selection = CAL_SELECTIONS.indexOf(options.selection) > -1 ? options.selection : 'single';
                if (selection !== options.selection) log2.warn('Invalid selection "' + options.selection + '". Allowed: ' + CAL_SELECTIONS.join(', ') + '.');
                var ws = typeof options.weekStart === 'number' ? Math.floor(options.weekStart) : -1;
                if (ws < -1 || ws > 6) { log2.warn('weekStart must be -1 (the language) or 0 (Sunday) to 6 (Saturday).'); ws = -1; }
                fixedWeekStart = ws;
                weekStart = ws > -1 ? ws : dtWeekStart(lang);
                timeZone = typeof options.timeZone === 'string' ? options.timeZone : '';
                showOutside = options.showOutsideDays !== false;
                labelText = typeof options.label === 'string' ? options.label : '';
                cons = dtConstraints(options, log2);
                eventMap = {};
                if (Array.isArray(options.events)) {
                    options.events.forEach(function (item) {
                        var iso = isPlainObject(item) ? dtNorm(item.date) : '';
                        if (!iso) { log2.warn('An event needs a valid "date" (YYYY-MM-DD). It is ignored.'); return; }
                        var variant = CAL_VARIANTS.indexOf(item.variant) > -1 ? item.variant : 'primary';
                        (eventMap[iso] = eventMap[iso] || []).push({ label: typeof item.label === 'string' ? item.label : '', variant: variant });
                    });
                } else if (options.events !== null && options.events !== undefined) {
                    log2.warn('"events" must be an array of { date, label, variant }.');
                }
            }

            /* Turns any accepted input into { sel, rs, re, multi } for the current selection mode, or null when it is not valid. */
            function readValue(v) {
                var out = { sel: '', rs: '', re: '', multi: [] };
                if (v === null || v === undefined || v === '') return out;
                if (selection === 'single') {
                    var one = dtNorm(typeof v === 'string' ? v.trim() : v);
                    if (!one) return null;
                    out.sel = one;
                    return out;
                }
                if (selection === 'range') {
                    var a; var b;
                    if (typeof v === 'string') { var split = v.split('/'); a = split[0].trim(); b = (split[1] || '').trim(); }
                    else if (Array.isArray(v)) { a = v[0]; b = v[1]; }
                    else if (isPlainObject(v)) { a = v.start; b = v.end; }
                    else return null;
                    var s = a ? dtNorm(a) : '';
                    var e = b ? dtNorm(b) : '';
                    if ((a && !s) || (b && !e)) return null;
                    if (!s && e) { s = e; e = ''; }
                    if (s && e && s > e) { var swap = s; s = e; e = swap; }
                    out.rs = s; out.re = e;
                    return out;
                }
                var items = typeof v === 'string' ? v.split(',') : (Array.isArray(v) ? v : [v]);
                var seen = {};
                for (var i = 0; i < items.length; i++) {
                    var iso = dtNorm(typeof items[i] === 'string' ? items[i].trim() : items[i]);
                    if (!iso) return null;
                    if (!seen[iso]) { seen[iso] = true; out.multi.push(iso); }
                }
                out.multi.sort();
                return out;
            }

            function datesOf(state) {
                if (selection === 'single') return state.sel ? [state.sel] : [];
                if (selection === 'range') return [state.rs, state.re].filter(Boolean);
                return state.multi;
            }

            function applyValue(state) {
                sel = state.sel; rangeStart = state.rs; rangeEnd = state.re; multi = state.multi.slice();
            }

            function currentValue() {
                if (selection === 'single') return sel || null;
                if (selection === 'range') return { start: rangeStart || null, end: rangeEnd || null };
                return multi.slice();
            }

            function isSelected(iso) {
                if (selection === 'single') return sel === iso;
                if (selection === 'multiple') return multi.indexOf(iso) > -1;
                if (!rangeStart) return false;
                return rangeEnd ? (iso >= rangeStart && iso <= rangeEnd) : iso === rangeStart;
            }

            /* ---- text ---- */

            function titleText() {
                if (view === 'month') return dtIntl('DateTimeFormat', lang, { calendar: 'gregory', month: 'long', year: 'numeric', timeZone: 'UTC' }).format(dtUtc(vy, vm, 1));
                if (view === 'year') return num(vy, 1);
                var start = Math.floor(vy / 10) * 10;
                return num(start, 1) + ' \u2013 ' + num(start + 9, 1);
            }

            function cellLabel(iso) {
                var text = dtLongDate(lang, iso);
                var list = eventMap[iso];
                if (list) {
                    var labels = list.map(function (item) { return item.label; }).filter(Boolean);
                    if (labels.length) text += ', ' + labels.join(', ');
                }
                return text;
            }

            function announce(text) {
                if (!ui.live) return;
                ui.live.textContent = '';
                timers.push(window.setTimeout(function () { if (!destroyed) ui.live.textContent = text; }, 30));
            }

            /* ---- navigation limits ---- */

            function navTarget(dir) {
                if (view === 'month') { var n = dtAddMonths(dtIso(vy, vm, 1), dir); var p = dtParts(n); return { y: p.y, m: p.m }; }
                if (view === 'year') return { y: vy + dir, m: vm };
                return { y: vy + dir * 10, m: vm };
            }
            function navAllowed(dir) {
                var target = navTarget(dir);
                if (target.y < 1 || target.y > 9999) return false;
                if (view === 'month') {
                    if (dir < 0) return !cons.min || dtIso(target.y, target.m, dtDim(target.y, target.m)) >= cons.min;
                    return !cons.max || dtIso(target.y, target.m, 1) <= cons.max;
                }
                var from = view === 'year' ? target.y : Math.floor(target.y / 10) * 10;
                var to = view === 'year' ? target.y : from + 9;
                if (from > 9999 || to < 1) return false;
                if (dir < 0) return !cons.min || dtIso(Math.min(to, 9999), 12, 31) >= cons.min;
                return !cons.max || dtIso(Math.max(from, 1), 1, 1) <= cons.max;
            }

            /* ---- rendering ---- */

            function renderHeader() {
                var names = view === 'month' ? ['calendar.prevMonth', 'Previous month', 'calendar.nextMonth', 'Next month']
                    : (view === 'year' ? ['calendar.prevYear', 'Previous year', 'calendar.nextYear', 'Next year'] : ['calendar.prevDecade', 'Previous decade', 'calendar.nextDecade', 'Next decade']);
                ui.prev.setAttribute('aria-label', t(names[0], names[1]));
                ui.next.setAttribute('aria-label', t(names[2], names[3]));
                ui.prev.setAttribute('aria-disabled', navAllowed(-1) ? 'false' : 'true');
                ui.next.setAttribute('aria-disabled', navAllowed(1) ? 'false' : 'true');
                var title = titleText();
                ui.heading.textContent = title;
                if (view === 'month') { ui.heading.setAttribute('aria-label', t('calendar.chooseMonth', '{title}, choose a month', { title: title })); ui.heading.removeAttribute('aria-disabled'); }
                else if (view === 'year') { ui.heading.setAttribute('aria-label', t('calendar.chooseYear', '{title}, choose a year', { title: title })); ui.heading.removeAttribute('aria-disabled'); }
                else { ui.heading.removeAttribute('aria-label'); ui.heading.setAttribute('aria-disabled', 'true'); }
            }

            function cell(attrs, classes, text) {
                var td = node('td', 'bui-calendar__cell' + (classes ? ' ' + classes : ''), attrs);
                td.appendChild(node('span', 'bui-calendar__day')).textContent = text;
                return td;
            }

            function monthDisabled(y, m) {
                var first = dtIso(y, m, 1);
                var last = dtIso(y, m, dtDim(y, m));
                if ((cons.min && last < cons.min) || (cons.max && first > cons.max)) return true;
                if (!cons.fn && !Object.keys(cons.set).length) return false;
                for (var d = 1; d <= dtDim(y, m); d++) if (!disabled(dtIso(y, m, d))) return false;
                return true;
            }

            function renderMonth() {
                var table = node('table', 'bui-calendar__grid bui-calendar__grid--month', { role: 'grid', 'aria-labelledby': ids.title });
                var head = node('thead');
                var headRow = node('tr', '', { role: 'row' });
                var narrow = dtWeekdayNames(lang, 'narrow');
                var long = dtWeekdayNames(lang, 'long');
                for (var i = 0; i < 7; i++) {
                    var dow = (weekStart + i) % 7;
                    var th = node('th', 'bui-calendar__weekday', { scope: 'col', role: 'columnheader', 'aria-label': long[dow] });
                    th.textContent = narrow[dow];
                    headRow.appendChild(th);
                }
                head.appendChild(headRow);
                table.appendChild(head);
                var body = node('tbody');
                var today = todayIso();
                dtMonthMatrix(vy, vm, weekStart).forEach(function (week) {
                    var tr = node('tr', '', { role: 'row' });
                    week.forEach(function (day) {
                        if (day.outside && !showOutside) {
                            tr.appendChild(node('td', 'bui-calendar__cell is-empty', { role: 'gridcell', 'aria-hidden': 'true' }));
                            return;
                        }
                        var classes = [];
                        if (day.outside) classes.push('is-outside');
                        var attrs = {
                            role: 'gridcell', 'data-bui-date': day.iso, tabindex: day.iso === focusIso ? '0' : '-1',
                            'aria-selected': isSelected(day.iso) ? 'true' : 'false', 'aria-label': cellLabel(day.iso)
                        };
                        if (disabled(day.iso)) attrs['aria-disabled'] = 'true';
                        if (day.iso === today) attrs['aria-current'] = 'date';
                        if (selection === 'range' && rangeStart) {
                            if (day.iso === rangeStart) classes.push('is-range-start');
                            if (rangeEnd && day.iso === rangeEnd) classes.push('is-range-end');
                            if (rangeEnd && day.iso > rangeStart && day.iso < rangeEnd) classes.push('is-in-range');
                            if (!rangeEnd && day.iso === rangeStart) classes.push('is-range-end');
                        }
                        var td = cell(attrs, classes.join(' '), num(day.d, 1));
                        var events = eventMap[day.iso];
                        if (events) {
                            td.classList.add('has-event');
                            var dots = node('span', 'bui-calendar__dots', { 'aria-hidden': 'true' });
                            events.slice(0, 3).forEach(function (item) { dots.appendChild(node('span', 'bui-calendar__dot bui-calendar__dot--' + item.variant)); });
                            td.appendChild(dots);
                        }
                        tr.appendChild(td);
                    });
                    body.appendChild(tr);
                });
                table.appendChild(body);
                return table;
            }

            function renderMonths() {
                var table = node('table', 'bui-calendar__grid bui-calendar__grid--year', { role: 'grid', 'aria-labelledby': ids.title });
                var body = node('tbody');
                var names = dtMonthNames(lang, 'short');
                var longNames = dtMonthNames(lang, 'long');
                var today = dtParts(todayIso());
                var chosen = datesOf({ sel: sel, rs: rangeStart, re: rangeEnd, multi: multi }).map(function (iso) { return iso.slice(0, 7); });
                for (var r = 0; r < 4; r++) {
                    var tr = node('tr', '', { role: 'row' });
                    for (var c = 0; c < 3; c++) {
                        var m = r * 3 + c + 1;
                        var attrs = {
                            role: 'gridcell', 'data-bui-month': String(m), tabindex: m === vm ? '0' : '-1',
                            'aria-selected': chosen.indexOf(dtIso(vy, m, 1).slice(0, 7)) > -1 ? 'true' : 'false',
                            'aria-label': longNames[m - 1] + ' ' + num(vy, 1)
                        };
                        if (monthDisabled(vy, m)) attrs['aria-disabled'] = 'true';
                        if (today.y === vy && today.m === m) attrs['aria-current'] = 'date';
                        tr.appendChild(cell(attrs, '', names[m - 1]));
                    }
                    body.appendChild(tr);
                }
                table.appendChild(body);
                return table;
            }

            function yearDisabled(y) { return y < 1 || y > 9999 || (cons.min && dtIso(Math.min(y, 9999), 12, 31) < cons.min) || (cons.max && dtIso(Math.max(y, 1), 1, 1) > cons.max); }

            function renderYears() {
                var table = node('table', 'bui-calendar__grid bui-calendar__grid--decade', { role: 'grid', 'aria-labelledby': ids.title });
                var body = node('tbody');
                var start = Math.floor(vy / 10) * 10 - 1;
                var today = dtParts(todayIso());
                var chosen = datesOf({ sel: sel, rs: rangeStart, re: rangeEnd, multi: multi }).map(function (iso) { return +iso.slice(0, 4); });
                for (var r = 0; r < 4; r++) {
                    var tr = node('tr', '', { role: 'row' });
                    for (var c = 0; c < 3; c++) {
                        var y = start + r * 3 + c;
                        var outside = y < start + 1 || y > start + 10;
                        if (y < 1 || y > 9999) { tr.appendChild(node('td', 'bui-calendar__cell is-empty', { role: 'gridcell', 'aria-hidden': 'true' })); continue; }
                        var attrs = { role: 'gridcell', 'data-bui-year': String(y), tabindex: y === vy ? '0' : '-1', 'aria-selected': chosen.indexOf(y) > -1 ? 'true' : 'false' };
                        if (yearDisabled(y)) attrs['aria-disabled'] = 'true';
                        if (today.y === y) attrs['aria-current'] = 'date';
                        tr.appendChild(cell(attrs, outside ? 'is-outside' : '', num(y, 1)));
                    }
                    body.appendChild(tr);
                }
                table.appendChild(body);
                return table;
            }

            function activeCell() { return ui.body.querySelector('[tabindex="0"]'); }

            function render(opts) {
                var active = document.activeElement;
                var hadCell = !!(active && ui.body.contains(active));
                var navKey = active && el.contains(active) && active.getAttribute ? active.getAttribute('data-bui-calendar-key') : null;
                renderHeader();
                ui.body.textContent = '';
                ui.body.appendChild(view === 'month' ? renderMonth() : (view === 'year' ? renderMonths() : renderYears()));
                ui.root.classList.toggle('is-view-month', view === 'month');
                if (hadCell || (opts && opts.focus)) {
                    var cellEl = activeCell();
                    if (cellEl) cellEl.focus({ preventScroll: true });
                } else if (navKey) {
                    var again = el.querySelector('[data-bui-calendar-key="' + navKey + '"]');
                    if (again) again.focus({ preventScroll: true });
                }
                updatePreview();
            }

            function updatePreview() {
                if (view !== 'month') return;
                var open = selection === 'range' && rangeStart && !rangeEnd;
                var from = open ? (hover && hover < rangeStart ? hover : rangeStart) : '';
                var to = open ? (hover && hover > rangeStart ? hover : rangeStart) : '';
                Array.prototype.forEach.call(ui.body.querySelectorAll('[data-bui-date]'), function (td) {
                    var iso = td.getAttribute('data-bui-date');
                    td.classList.toggle('is-in-preview', !!(open && hover && iso > from && iso < to));
                });
            }

            /* ---- state changes ---- */

            function setView(next, source) {
                if (CAL_VIEWS.indexOf(next) === -1) { log2.warn('Invalid view "' + next + '". Allowed: ' + CAL_VIEWS.join(', ') + '.'); return false; }
                if (next === view) return true;
                var previous = view;
                view = next;
                render({ focus: source === 'keyboard' || source === 'user' });
                ctx.trigger('view', { view: view, previousView: previous });
                return true;
            }

            function navigated() { ctx.trigger('navigate', { year: vy, month: vm, view: view }); }

            /* Shows another month (keeping the focused day when it exists there). */
            function showMonth(y, m, opts) {
                if (y < 1 || y > 9999) return;
                var d = Math.min(dtParts(focusIso).d, dtDim(y, m));
                var changed = y !== vy || m !== vm;
                vy = y; vm = m;
                focusIso = clampIso(dtIso(y, m, d));
                if (focusIso.slice(0, 7) !== dtIso(y, m, 1).slice(0, 7)) { vy = dtParts(focusIso).y; vm = dtParts(focusIso).m; }
                render(opts);
                if (changed) { navigated(); announce(titleText()); }
            }

            function moveFocus(iso, opts) {
                iso = clampIso(iso);
                if (!iso) return;
                var p = dtParts(iso);
                var changed = p.y !== vy || p.m !== vm;
                focusIso = iso; vy = p.y; vm = p.m;
                render({ focus: !opts || opts.focus !== false });
                if (changed) { navigated(); announce(titleText()); }
            }

            function fireChange(source, extra) {
                var detail = { value: currentValue(), source: source, complete: !(selection === 'range' && rangeStart && !rangeEnd) };
                if (extra && extra.date) detail.date = extra.date;
                ctx.trigger('change', detail);
                if (onChange) { try { onChange(detail.value, detail); } catch (e) { log2.error('The onChange callback threw: ' + (e && e.message ? e.message : e)); } }
                return detail;
            }

            function pick(iso, source) {
                if (disabled(iso)) return false;
                var p = dtParts(iso);
                if (selection === 'single') {
                    sel = iso;
                    announce(t('calendar.dateSelected', '{date} selected', { date: dtLongDate(lang, iso) }));
                } else if (selection === 'multiple') {
                    var at = multi.indexOf(iso);
                    if (at > -1) { multi.splice(at, 1); announce(t('calendar.dateUnselected', '{date} unselected', { date: dtLongDate(lang, iso) })); }
                    else { multi.push(iso); multi.sort(); announce(t('calendar.dateSelected', '{date} selected', { date: dtLongDate(lang, iso) })); }
                } else if (!rangeStart || rangeEnd) {
                    rangeStart = iso; rangeEnd = '';
                    announce(t('calendar.rangeStart', 'Start date {date} selected. Choose the end date.', { date: dtLongDate(lang, iso) }));
                } else {
                    if (iso < rangeStart) { rangeEnd = rangeStart; rangeStart = iso; } else { rangeEnd = iso; }
                    hover = '';
                    announce(t('calendar.rangeSelected', 'Range from {start} to {end} selected', { start: dtLongDate(lang, rangeStart), end: dtLongDate(lang, rangeEnd) }));
                }
                focusIso = iso; vy = p.y; vm = p.m;
                render({ focus: source === 'user' });
                fireChange(source, { date: iso });
                return true;
            }

            function openMonth(m) {
                vm = m;
                var d = Math.min(dtParts(focusIso).d, dtDim(vy, vm));
                focusIso = clampIso(dtIso(vy, vm, d));
                var p = dtParts(focusIso);
                vy = p.y; vm = p.m;
                view = 'month';
                render({ focus: true });
                ctx.trigger('view', { view: 'month', previousView: 'year' });
                navigated();
                announce(titleText());
            }

            function openYear(y) {
                vy = y;
                view = 'year';
                render({ focus: true });
                ctx.trigger('view', { view: 'year', previousView: 'decade' });
                navigated();
                announce(titleText());
            }

            function step(dir, source) {
                if (!navAllowed(dir)) return;
                var target = navTarget(dir);
                if (view === 'month') { showMonth(target.y, target.m, { focus: source === 'keyboard' }); return; }
                vy = target.y;
                render();
                navigated();
                announce(titleText());
            }

            /* ---- events ---- */

            function cellOf(target) { return target && target.closest ? target.closest('td[role="gridcell"]') : null; }

            function onBodyClick(e) {
                var td = cellOf(e.target);
                if (!td || td.getAttribute('aria-disabled') === 'true' || td.classList.contains('is-empty')) return;
                if (td.hasAttribute('data-bui-date')) { pick(td.getAttribute('data-bui-date'), 'user'); return; }
                if (td.hasAttribute('data-bui-month')) { openMonth(+td.getAttribute('data-bui-month')); return; }
                if (td.hasAttribute('data-bui-year')) openYear(+td.getAttribute('data-bui-year'));
            }

            function onBodyOver(e) {
                if (selection !== 'range' || !rangeStart || rangeEnd) return;
                var td = cellOf(e.target);
                var iso = td && td.getAttribute('data-bui-date');
                if (iso && iso !== hover) { hover = iso; updatePreview(); }
            }

            function onBodyFocusIn(e) {
                var td = cellOf(e.target);
                var iso = td && td.getAttribute('data-bui-date');
                if (!iso) return;
                if (iso !== focusIso) {
                    /* Focus reached another day (a click on a disabled day): the roving tab stop follows it. */
                    var old = ui.body.querySelector('[tabindex="0"]');
                    if (old) old.setAttribute('tabindex', '-1');
                    td.setAttribute('tabindex', '0');
                    focusIso = iso;
                }
                if (selection === 'range' && rangeStart && !rangeEnd && iso !== hover) { hover = iso; updatePreview(); }
            }

            function onBodyKeydown(e) {
                if (e.ctrlKey || e.metaKey || e.altKey || e.isComposing) return;
                var td = cellOf(e.target);
                if (!td) return;
                var key = e.key;
                var h = isRtl() ? -1 : 1;
                var move = null;
                if (view === 'month') {
                    var base = focusIso;
                    var dow = dtParts(base);
                    var weekday = dtDow(dow.y, dow.m, dow.d);
                    var fromStart = (weekday - weekStart + 7) % 7;
                    if (key === 'ArrowLeft') move = dtAddDays(base, -h);
                    else if (key === 'ArrowRight') move = dtAddDays(base, h);
                    else if (key === 'ArrowUp') move = dtAddDays(base, -7);
                    else if (key === 'ArrowDown') move = dtAddDays(base, 7);
                    else if (key === 'Home') move = dtAddDays(base, -fromStart);
                    else if (key === 'End') move = dtAddDays(base, 6 - fromStart);
                    else if (key === 'PageUp') move = e.shiftKey ? dtAddMonths(base, -12) : dtAddMonths(base, -1);
                    else if (key === 'PageDown') move = e.shiftKey ? dtAddMonths(base, 12) : dtAddMonths(base, 1);
                    if (move) { e.preventDefault(); moveFocus(move); return; }
                } else if (view === 'year') {
                    var tm = vm;
                    if (key === 'ArrowLeft') tm = vm - h;
                    else if (key === 'ArrowRight') tm = vm + h;
                    else if (key === 'ArrowUp') tm = vm - 3;
                    else if (key === 'ArrowDown') tm = vm + 3;
                    else if (key === 'Home') tm = vm - ((vm - 1) % 3);
                    else if (key === 'End') tm = vm + (2 - ((vm - 1) % 3));
                    else if (key === 'PageUp' || key === 'PageDown') {
                        e.preventDefault();
                        if (navAllowed(key === 'PageUp' ? -1 : 1)) { vy += key === 'PageUp' ? -1 : 1; render({ focus: true }); navigated(); announce(titleText()); }
                        return;
                    } else tm = 0;
                    if (tm) { e.preventDefault(); if (tm >= 1 && tm <= 12) { vm = tm; render({ focus: true }); } return; }
                } else {
                    var ty = vy;
                    var start = Math.floor(vy / 10) * 10 - 1;
                    var col = (vy - start) % 3;
                    if (key === 'ArrowLeft') ty = vy - h;
                    else if (key === 'ArrowRight') ty = vy + h;
                    else if (key === 'ArrowUp') ty = vy - 3;
                    else if (key === 'ArrowDown') ty = vy + 3;
                    else if (key === 'Home') ty = vy - col;
                    else if (key === 'End') ty = vy + (2 - col);
                    else if (key === 'PageUp') ty = vy - 10;
                    else if (key === 'PageDown') ty = vy + 10;
                    else ty = 0;
                    if (ty) { e.preventDefault(); if (ty >= 1 && ty <= 9999) { vy = ty; render({ focus: true }); navigated(); announce(titleText()); } return; }
                }
                if (key === 'Enter' || key === ' ') {
                    e.preventDefault();
                    if (td.getAttribute('aria-disabled') === 'true') return;
                    if (td.hasAttribute('data-bui-date')) pick(td.getAttribute('data-bui-date'), 'user');
                    else if (td.hasAttribute('data-bui-month')) openMonth(+td.getAttribute('data-bui-month'));
                    else if (td.hasAttribute('data-bui-year')) openYear(+td.getAttribute('data-bui-year'));
                }
            }

            function onHeaderClick(e) {
                var button = e.target.closest ? e.target.closest('[data-bui-calendar-key]') : null;
                if (!button || !el.contains(button)) return;
                var key = button.getAttribute('data-bui-calendar-key');
                if (key === 'prev') step(-1, 'user');
                else if (key === 'next') step(1, 'user');
                else if (key === 'heading') {
                    if (view === 'month') { var p = dtParts(focusIso); vy = p.y; setView('year', 'user'); }
                    else if (view === 'year') setView('decade', 'user');
                }
            }

            /* ---- DOM ---- */

            function build() {
                el.classList.add('bui-calendar');
                el.textContent = '';
                if (!el.hasAttribute('role')) el.setAttribute('role', 'group');
                var header = node('div', 'bui-calendar__header');
                ui.prev = node('button', 'bui-calendar__nav bui-calendar__nav--prev', { type: 'button', 'data-bui-calendar-key': 'prev' });
                ui.prev.appendChild(node('span', 'bui-calendar__icon', { 'aria-hidden': 'true' }));
                var title = node('div', 'bui-calendar__title', { 'aria-live': 'polite', 'aria-atomic': 'true' });
                ui.heading = node('button', 'bui-calendar__heading', { type: 'button', id: ids.title, 'data-bui-calendar-key': 'heading' });
                title.appendChild(ui.heading);
                ui.next = node('button', 'bui-calendar__nav bui-calendar__nav--next', { type: 'button', 'data-bui-calendar-key': 'next' });
                ui.next.appendChild(node('span', 'bui-calendar__icon', { 'aria-hidden': 'true' }));
                header.appendChild(ui.prev);
                header.appendChild(title);
                header.appendChild(ui.next);
                ui.body = node('div', 'bui-calendar__body');
                ui.live = node('span', 'bui-visually-hidden', { role: 'status', 'aria-live': 'polite' });
                el.appendChild(header);
                el.appendChild(ui.body);
                el.appendChild(ui.live);
                ui.root = el;
                applyLabel();
            }

            function applyLabel() {
                if (labelManaged) el.setAttribute('aria-label', labelText || t('calendar.label', 'Calendar'));
            }

            function init() {
                readOptions();
                var initial = readValue(options.value);
                if (!initial) { log2.warn('Invalid value "' + String(options.value) + '" for the "' + selection + '" selection. It is ignored.'); initial = readValue(null); }
                else {
                    var bad = datesOf(initial).filter(disabled)[0];
                    if (bad) { log2.warn('The value contains the disabled date ' + bad + '. It is ignored.'); initial = readValue(null); }
                }
                applyValue(initial);
                view = CAL_VIEWS.indexOf(options.view) > -1 ? options.view : 'month';
                var anchor = datesOf(initial)[0] || clampIso(todayIso());
                focusIso = anchor;
                var p = dtParts(anchor);
                vy = p.y; vm = p.m;
                build();
                render();
                cleanups.push(listen(ui.body, 'click', onBodyClick));
                cleanups.push(listen(ui.body, 'keydown', onBodyKeydown));
                cleanups.push(listen(ui.body, 'mouseover', onBodyOver));
                cleanups.push(listen(ui.body, 'focusin', onBodyFocusIn));
                cleanups.push(listen(el.firstChild, 'click', onHeaderClick));
                cleanups.push(listen(document.documentElement, 'bui:locale:change', function () {
                    lang = dtLang();
                    weekStart = fixedWeekStart > -1 ? fixedWeekStart : dtWeekStart(lang);
                    applyLabel();
                    render();
                }));
            }

            var api = {
                getValue: function () { return currentValue(); },
                setValue: function (v) {
                    var state = readValue(v);
                    if (!state) { log2.warn('setValue(): "' + String(v) + '" is not a valid value for the "' + selection + '" selection.'); return api; }
                    var bad = datesOf(state).filter(disabled)[0];
                    if (bad) { log2.warn('setValue(): ' + bad + ' is disabled. The value is not changed.'); return api; }
                    applyValue(state);
                    var anchor = datesOf(state)[0];
                    if (anchor) { var p = dtParts(anchor); vy = p.y; vm = p.m; focusIso = anchor; }
                    hover = '';
                    render();
                    return api;
                },
                clear: function () { applyValue(readValue(null)); hover = ''; render(); fireChange('api'); return api; },
                getView: function () { return view; },
                setView: function (v) { setView(v, 'api'); return api; },
                goTo: function (value) {
                    var iso = dtNorm(value);
                    if (!iso) { log2.warn('goTo() needs a valid date (YYYY-MM-DD).'); return api; }
                    iso = clampIso(iso);
                    var p = dtParts(iso);
                    var changed = p.y !== vy || p.m !== vm;
                    focusIso = iso; vy = p.y; vm = p.m;
                    render();
                    if (changed) navigated();
                    return api;
                },
                next: function () { step(1, 'api'); return api; },
                prev: function () { step(-1, 'api'); return api; },
                focus: function () {
                    var cellEl = activeCell();
                    if (cellEl) cellEl.focus({ preventScroll: true });
                    return api;
                },
                refresh: function () { lang = dtLang(); render(); return api; },
                update: function (partial) {
                    if (!isPlainObject(partial)) { log2.warn('update() expects an object.'); return api; }
                    var keep = currentValue();
                    Object.keys(partial).forEach(function (key) {
                        if (CAL_KEYS.indexOf(key) === -1) { log2.warn('update(): unknown option "' + key + '". Known options: ' + CAL_KEYS.join(', ') + '.'); return; }
                        if (key === 'onChange') { onChange = typeof partial.onChange === 'function' ? partial.onChange : null; return; }
                        options[key] = partial[key];
                    });
                    readOptions();
                    var state = readValue('value' in partial ? partial.value : keep);
                    var bad = state ? datesOf(state).filter(disabled)[0] : '';
                    if (!state || bad) state = readValue(null);
                    applyValue(state);
                    if ('view' in partial && CAL_VIEWS.indexOf(partial.view) > -1) view = partial.view;
                    focusIso = clampIso(focusIso || todayIso());
                    applyLabel();
                    render();
                    return api;
                },
                destroy: function () {
                    if (destroyed) return;
                    destroyed = true;
                    cleanups.splice(0).forEach(function (off) { off(); });
                    timers.splice(0).forEach(function (id) { window.clearTimeout(id); });
                    el.innerHTML = restore.html;
                    if (restore.className === null || restore.className === '') el.removeAttribute('class'); else el.setAttribute('class', restore.className);
                    if (restore.role === null) el.removeAttribute('role'); else el.setAttribute('role', restore.role);
                    if (labelManaged) { if (restore.label === null) el.removeAttribute('aria-label'); else el.setAttribute('aria-label', restore.label); }
                }
            };

            init();
            return api;
        }
    });

    /*
     * Picker shell (internal): what the Date Picker and the Time Picker share. A picker wraps the native <input> (kept for forms and hidden, the same
     * pattern as Select): the native element holds the machine value ("2026-11-29", "2026-11-01/2026-11-10", "14:30"), the visible text input shows
     * and accepts the display text, and a floating panel (the shared floating layer, so it also works inside a Dialog or Drawer) holds the Calendar or
     * the time lists. Forms keep working: the native element is what is submitted, required is checked by the browser on the empty native value, and a
     * typed text that is not valid (or a date that is not available) sets a custom validity message so the form cannot be submitted with it.
     * The value is always one string. spec supplies: cls, coerce(v) -> string | null, format(value), parseText(text) -> { value } | { error },
     * check(value) -> message | '', buildPanel(shell, panel), syncPanel(shell), onOpened(shell, source, extra), onOptions(shell), destroyPanel(shell).
     */
    var PICKER_SIZES = ['sm', 'md', 'lg'];
    var pickerText = selectText;
    var PICKER_FOCUSABLE = 'button:not([disabled]):not([hidden]), [href], input:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])';

    function pickerShell(el, options, ctx, spec) {
        var log2 = ctx.log;
        var cls = spec.cls;
        var destroyed = false;
        var value = '';
        var lastShown = '';
        var invalidText = null;
        var selfInvalid = false;
        var ownChange = false;
        var cleanups = [];
        var timers = [];
        var observer = null;
        var controller = null;
        var focusInPanel = false;
        var openedFrom = 'toggle';
        var panelBuilt = false;
        var ui = null;
        var restore = { type: el.getAttribute('type'), className: el.getAttribute('class'), tabindex: el.getAttribute('tabindex'), ariaHidden: el.getAttribute('aria-hidden'), labelIds: [] };
        var shell = { el: el, options: options, ctx: ctx, log: log2, cls: cls };

        function node(tag, className, attrs) {
            var n = document.createElement(tag);
            if (className) n.className = className;
            if (attrs) Object.keys(attrs).forEach(function (k) { n.setAttribute(k, attrs[k]); });
            return n;
        }
        function t(key, fallback, params) { return pickerText(key, fallback, params); }
        shell.t = t;
        shell.node = node;

        function announce(text) {
            if (!ui) return;
            ui.status.textContent = '';
            timers.push(window.setTimeout(function () { if (!destroyed) ui.status.textContent = text; }, 30));
        }
        shell.announce = announce;

        function labelling() {
            var labels = el.labels ? Array.from(el.labels) : [];
            if (labels.length) {
                var ids = labels.map(function (label) {
                    if (!label.id) { label.id = uid(cls + '-label'); restore.labelIds.push(label); }
                    return label.id;
                });
                ui.input.setAttribute('aria-labelledby', ids.join(' '));
            } else if (el.getAttribute('aria-labelledby')) {
                ui.input.setAttribute('aria-labelledby', el.getAttribute('aria-labelledby'));
            } else if (el.getAttribute('aria-label')) {
                ui.input.setAttribute('aria-label', el.getAttribute('aria-label'));
            } else {
                log2.warn('The field has no accessible name: add a <label for>, aria-label or aria-labelledby.');
            }
            if (el.getAttribute('aria-describedby')) ui.input.setAttribute('aria-describedby', el.getAttribute('aria-describedby'));
        }

        function renderTexts() {
            ui.toggle.setAttribute('aria-label', t(spec.keys.toggle[0], spec.keys.toggle[1]));
            ui.clear.setAttribute('aria-label', t(spec.keys.clear[0], spec.keys.clear[1]));
            ui.panel.setAttribute('aria-label', t(spec.keys.panel[0], spec.keys.panel[1]));
            ui.input.setAttribute('placeholder', options.placeholder || el.getAttribute('placeholder') || spec.placeholder(shell));
        }

        function syncState() {
            var dis = el.disabled;
            var ro = el.readOnly;
            var authorInvalid = el.classList.contains('is-invalid') || el.getAttribute('aria-invalid') === 'true';
            var invalid = authorInvalid || selfInvalid;
            ui.input.disabled = dis;
            ui.input.readOnly = ro;
            ui.toggle.disabled = dis || ro;
            ui.wrapper.classList.toggle('is-disabled', dis);
            ui.wrapper.classList.toggle('is-readonly', ro);
            ui.wrapper.classList.toggle('is-invalid', invalid);
            ui.wrapper.classList.toggle('is-valid', !invalid && el.classList.contains('is-valid'));
            ui.wrapper.classList.toggle('has-value', value !== '');
            if (invalid) ui.input.setAttribute('aria-invalid', 'true'); else ui.input.removeAttribute('aria-invalid');
            if (el.required) ui.input.setAttribute('aria-required', 'true'); else ui.input.removeAttribute('aria-required');
            ui.clear.hidden = !(options.clearable && value !== '' && !dis && !ro);
            ui.wrapper.classList.toggle('bui-picker--clearable', !!options.clearable);
        }

        /* Writes a value to the native element and the text, with no events. */
        function apply(next) {
            value = next;
            el.value = next;
            lastShown = spec.format(next, shell);
            ui.input.value = lastShown;
            selfInvalid = false;
            invalidText = null;
            el.setCustomValidity('');
            syncState();
            if (panelBuilt) spec.syncPanel(shell);
        }

        function markInvalid(message, text) {
            selfInvalid = true;
            invalidText = text;
            value = '';
            el.value = '';
            el.setCustomValidity(message);
            syncState();
            announce(message);
            ctx.trigger('invalid', { text: text, message: message });
        }

        function fireChange(source) {
            ctx.trigger('change', { value: shell.getValue(), source: source });
            if (typeof options.onChange === 'function') {
                try { options.onChange(shell.getValue(), { source: source }); } catch (e) { log2.error('The onChange callback threw: ' + (e && e.message ? e.message : e)); }
            }
        }

        function commit(next, source) {
            var problem = next ? spec.check(next, shell) : '';
            if (problem) { markInvalid(problem, ui.input.value); return false; }
            var changed = next !== value || selfInvalid;
            apply(next);
            if (changed) {
                if (source === 'user') {
                    ownChange = true;
                    el.dispatchEvent(new window.Event('input', { bubbles: true }));
                    el.dispatchEvent(new window.Event('change', { bubbles: true }));
                    ownChange = false;
                }
                fireChange(source);
            }
            return true;
        }
        shell.commit = commit;

        function commitText() {
            if (destroyed) return true;
            var text = ui.input.value.trim();
            if (!selfInvalid && text === lastShown.trim()) return true;
            if (selfInvalid && text === invalidText) return false;
            if (text === '') return commit('', 'user');
            var parsed = spec.parseText(text, shell);
            if (parsed.error) { markInvalid(parsed.error, text); return false; }
            return commit(parsed.value, 'user');
        }

        function readNative() {
            var norm = spec.coerce(el.value, shell);
            if (norm === null) { log2.warn('The value "' + el.value + '" is not valid. It is ignored.'); norm = ''; }
            var problem = norm ? spec.check(norm, shell) : '';
            if (problem) { log2.warn('The value "' + el.value + '" is not available: ' + problem + ' It is ignored.'); norm = ''; }
            return norm;
        }

        function open(source, focus) {
            if (destroyed || el.disabled || el.readOnly) return false;
            if (!panelBuilt) { panelBuilt = true; spec.buildPanel(shell, ui.panel); }
            openedFrom = source === 'input' ? 'input' : 'toggle';
            return controller.open(source, { focus: focus !== false });
        }

        function close(source) { return controller ? controller.close(source || 'api') : false; }

        function onClosed(source) {
            var back = focusInPanel && ['outside', 'focusout', 'overlay', 'tab', 'destroy'].indexOf(source) === -1;
            focusInPanel = false;
            if (back && el.isConnected) {
                var target = openedFrom === 'input' ? ui.input : ui.toggle;
                try { target.focus({ preventScroll: true }); } catch (e) { /* not focusable */ }
            }
        }

        function build() {
            var size = PICKER_SIZES.indexOf(options.size) > -1 ? options.size : 'md';
            if (size !== options.size) log2.warn('Invalid size "' + options.size + '". Allowed: ' + PICKER_SIZES.join(', ') + '.');
            var wrapper = node('div', 'bui-picker ' + cls + (size !== 'md' ? ' bui-picker--' + size : ''));
            var control = node('div', 'bui-picker__control');
            var input = node('input', 'bui-picker__input', { type: 'text', autocomplete: 'off', spellcheck: 'false', autocapitalize: 'off' });
            var clear = node('button', 'bui-picker__clear', { type: 'button', hidden: '' });
            var toggle = node('button', 'bui-picker__toggle', { type: 'button', 'aria-haspopup': 'dialog', 'aria-expanded': 'false' });
            toggle.appendChild(node('span', 'bui-picker__icon', { 'aria-hidden': 'true' }));
            var panel = node('div', 'bui-picker__panel', { role: 'dialog', tabindex: '-1', id: uid(cls + '-panel') });
            var status = node('span', 'bui-visually-hidden', { role: 'status', 'aria-live': 'polite' });
            toggle.setAttribute('aria-controls', panel.id);
            control.appendChild(input);
            control.appendChild(clear);
            control.appendChild(toggle);
            el.classList.add('bui-picker__native');
            el.setAttribute('tabindex', '-1');
            el.setAttribute('aria-hidden', 'true');
            el.setAttribute('type', 'text');
            el.parentNode.insertBefore(wrapper, el);
            wrapper.appendChild(el);
            wrapper.appendChild(control);
            wrapper.appendChild(panel);
            wrapper.appendChild(status);
            ui = { wrapper: wrapper, control: control, input: input, clear: clear, toggle: toggle, panel: panel, status: status };
            shell.ui = ui;
            labelling();
            renderTexts();

            controller = floatingController({
                trigger: control,
                control: toggle,
                floating: panel,
                arrow: null,
                events: { beforeOpen: 'beforeopen', open: 'open', beforeClose: 'beforeclose', close: 'close' },
                closeOnOutside: true,
                closeOnFocusOut: true,
                keyboard: true,
                restoreFocus: function () { return false; },
                placement: function () { return options.placement; },
                offset: function () { return 4; },
                flip: function () { return true; },
                shift: function () { return true; },
                fire: function (name, detail, cancelable) {
                    if (name === 'beforeclose') focusInPanel = panel.contains(document.activeElement);
                    var result = ctx.trigger(name, detail, { cancelable: cancelable });
                    if (name === 'close') onClosed(detail.source);
                    return result;
                },
                onOpened: function (source, extra) { spec.syncPanel(shell); spec.onOpened(shell, source, extra); }
            });
        }

        function onPanelKeydown(e) {
            if (e.key !== 'Tab' || e.ctrlKey || e.metaKey || e.altKey) return;
            var list = Array.from(ui.panel.querySelectorAll(PICKER_FOCUSABLE)).filter(function (n) { return n.getClientRects().length > 0; });
            if (!list.length) return;
            var first = list[0];
            var last = list[list.length - 1];
            if (e.shiftKey && document.activeElement === first) {
                /* Back out of the panel: the focus returns to the text and the picker closes. */
                e.preventDefault();
                close('tab');
                ui.input.focus({ preventScroll: true });
            } else if (!e.shiftKey && document.activeElement === last) {
                /* Forward out of the panel: the focus goes to the toggle and the browser moves on from there. */
                close('tab');
                ui.toggle.focus({ preventScroll: true });
            }
        }

        function wire() {
            cleanups.push(listen(el, 'focus', function () { if (ui && !el.disabled) ui.input.focus(); }));
            cleanups.push(listen(el, 'invalid', function () { if (ui) ui.input.focus(); }));
            cleanups.push(listen(el, 'change', function () {
                if (ownChange) return;
                apply(readNative());
            }));
            var form = el.form;
            if (form) {
                cleanups.push(listen(form, 'reset', function () {
                    timers.push(window.setTimeout(function () { if (!destroyed) apply(readNative()); }, 0));
                }));
            }
            cleanups.push(listen(ui.input, 'change', commitText));
            cleanups.push(listen(ui.input, 'keydown', function (e) {
                if (e.isComposing) return;
                if (e.key === 'Enter') {
                    if (selfInvalid || ui.input.value.trim() !== lastShown.trim()) { e.preventDefault(); commitText(); }
                } else if (e.key === 'ArrowDown' && !e.ctrlKey && !e.metaKey && !e.shiftKey) {
                    e.preventDefault();
                    commitText();
                    open('input', true);
                }
            }));
            cleanups.push(listen(ui.toggle, 'click', function () {
                if (el.disabled || el.readOnly) return;
                if (controller.isOpen()) close('toggle'); else open('click', true);
            }));
            cleanups.push(listen(ui.clear, 'click', function () {
                commit('', 'user');
                ui.input.focus({ preventScroll: true });
            }));
            cleanups.push(listen(ui.panel, 'keydown', onPanelKeydown));
            cleanups.push(listen(document.documentElement, 'bui:locale:change', function () {
                renderTexts();
                if (!selfInvalid) { lastShown = spec.format(value, shell); ui.input.value = lastShown; }
                if (panelBuilt) spec.syncPanel(shell);
            }));
            if (typeof window.MutationObserver === 'function') {
                observer = new window.MutationObserver(function () { syncState(); });
                observer.observe(el, { attributes: true, attributeFilter: ['disabled', 'readonly', 'class', 'aria-invalid', 'required'] });
            }
        }

        shell.getValue = function () { return spec.output(value, shell); };
        shell.raw = function () { return value; };
        shell.isOpen = function () { return controller ? controller.isOpen() : false; };
        shell.open = open;
        shell.close = close;
        shell.focusInput = function () { if (ui) ui.input.focus({ preventScroll: true }); };
        shell.setValue = function (v) {
            var norm = spec.coerce(v, shell);
            if (norm === null) { log2.warn('setValue(): "' + String(v) + '" is not a valid value.'); return false; }
            var problem = norm ? spec.check(norm, shell) : '';
            if (problem) { log2.warn('setValue(): ' + problem + ' The value is not changed.'); return false; }
            var changed = norm !== value || selfInvalid;
            apply(norm);
            if (changed) fireChange('api');
            return true;
        };
        shell.refresh = function () {
            renderTexts();
            apply(selfInvalid ? '' : value);
        };
        /* Used by update(): options changed, so the placeholder, size class, panel and value are brought up to date. */
        shell.reconfigure = function () {
            if (controller && controller.isOpen()) close('api');
            var size = PICKER_SIZES.indexOf(options.size) > -1 ? options.size : 'md';
            ui.wrapper.className = 'bui-picker ' + cls + (size !== 'md' ? ' bui-picker--' + size : '') + ui.wrapper.className.split(/\s+/).filter(function (c) { return /^(is-|has-)/.test(c) || c === 'bui-picker--clearable'; }).map(function (c) { return ' ' + c; }).join('');
            if (panelBuilt) { spec.destroyPanel(shell); ui.panel.textContent = ''; panelBuilt = false; }
            var norm = spec.coerce(value, shell);
            var problem = norm ? spec.check(norm, shell) : '';
            if (norm === null || problem) { if (value) log2.warn('The value no longer fits the options. It was cleared.'); norm = ''; }
            renderTexts();
            apply(norm);
        };
        shell.destroy = function () {
            if (destroyed) return;
            if (controller && controller.isOpen()) controller.close('destroy');
            destroyed = true;
            if (observer) { observer.disconnect(); observer = null; }
            cleanups.splice(0).forEach(function (off) { off(); });
            timers.splice(0).forEach(function (id) { window.clearTimeout(id); });
            if (controller) controller.destroy();
            if (panelBuilt) spec.destroyPanel(shell);
            el.classList.remove('bui-picker__native');
            el.setCustomValidity('');
            if (ui.wrapper.parentNode) {
                ui.wrapper.parentNode.insertBefore(el, ui.wrapper);
                ui.wrapper.parentNode.removeChild(ui.wrapper);
            }
            if (restore.className === null || restore.className === '') el.removeAttribute('class'); else el.setAttribute('class', restore.className);
            if (restore.type === null) el.removeAttribute('type'); else el.setAttribute('type', restore.type);
            if (restore.tabindex === null) el.removeAttribute('tabindex'); else el.setAttribute('tabindex', restore.tabindex);
            if (restore.ariaHidden === null) el.removeAttribute('aria-hidden'); else el.setAttribute('aria-hidden', restore.ariaHidden);
            restore.labelIds.forEach(function (label) { label.removeAttribute('id'); });
        };

        build();
        var initial = readNative();
        apply(initial);
        wire();
        return shell;
    }

    /*
     * Date Picker (Task 20). A text input with a Calendar in a popup. Markup: <input class="bui-input" name="start" data-bui-date-picker>
     * Options: format (tokens YYYY YY MMMM MMM MM M DD D dddd ddd, [text]), selection (single|range), min, max, disabledDates (array | "a,b" | function),
     * weekStart, placeholder, size (sm|md|lg), clearable, showToday, placement, closeOnSelect, timeZone (only for "today"), onChange(value, detail).
     * The native input keeps the machine value: "YYYY-MM-DD", or "YYYY-MM-DD/YYYY-MM-DD" for a range (an ISO 8601 interval). min and max also
     * read the native min and max attributes. Typing: the text is checked on change or Enter; a range is written "start - end" (the separator is an en dash
     * with spaces; a hyphen or "to" with spaces and the ISO interval are accepted). A text that is not a date, or a date that is not available, makes the
     * field invalid (is-invalid, aria-invalid, and a validation message that blocks form submission).
     * Methods: getValue (single: "YYYY-MM-DD" | null; range: { start, end }), setValue, clear, open, close, toggle, isOpen, focus, refresh, update, destroy.
     * Events (on the native input, bubble): bui:date-picker:change { value, source }, invalid { text, message }, beforeopen and beforeclose (cancelable), open, close.
     */
    var DATEPICKER_KEYS = ['format', 'selection', 'min', 'max', 'disabledDates', 'weekStart', 'placeholder', 'size', 'clearable', 'showToday', 'placement', 'closeOnSelect', 'timeZone', 'onChange'];
    var DATEPICKER_SEP = ' \u2013 ';
    var DATEPICKER_SPLIT = /\s+[\u2013\u2014-]\s+|\s+(?:to|\u0625\u0644\u0649)\s+/i;

    register('date-picker', {
        defaults: {
            format: 'YYYY-MM-DD', selection: 'single', min: '', max: '', disabledDates: null, weekStart: -1, placeholder: '', size: 'md',
            clearable: false, showToday: true, placement: 'bottom-start', closeOnSelect: true, timeZone: '', onChange: null
        },
        create: function (el, options, ctx) {
            var log2 = ctx.log;
            if (el.tagName !== 'INPUT') {
                log2.error('A date picker needs an <input> element.');
                return { destroy: function () {} };
            }
            if (!options.min && el.getAttribute('min')) options.min = el.getAttribute('min');
            if (!options.max && el.getAttribute('max')) options.max = el.getAttribute('max');
            var range = options.selection === 'range';
            if (!range && options.selection !== 'single') { log2.warn('Invalid selection "' + options.selection + '". Allowed: single, range.'); options.selection = 'single'; }
            if (typeof options.format !== 'string' || !options.format.trim()) options.format = 'YYYY-MM-DD';
            var cons = dtConstraints(options, log2);
            var calendar = null;
            var calendarEl = null;
            var todayBtn = null;
            var offs = [];
            var shell;

            function lang() { return dtLang(); }
            function fmt(iso) { return dtFormat(iso, options.format, lang()); }
            function split(v) { var parts = String(v).split('/'); return { s: parts[0], e: parts[1] || '' }; }

            var spec = {
                cls: 'bui-date-picker',
                keys: { toggle: ['datePicker.choose', 'Choose date'], clear: ['datePicker.clear', 'Clear date'], panel: ['datePicker.panel', 'Date picker'] },
                placeholder: function () { return range ? options.format + DATEPICKER_SEP + options.format : options.format; },
                coerce: function (v) {
                    if (v === null || v === undefined || v === '') return '';
                    if (!range) { var one = dtNorm(typeof v === 'string' ? v.trim() : v); return one || null; }
                    var a; var b;
                    if (typeof v === 'string') { var p = v.split('/'); a = p[0].trim(); b = (p[1] || '').trim(); }
                    else if (Array.isArray(v)) { a = v[0]; b = v[1]; }
                    else if (isPlainObject(v)) { a = v.start; b = v.end; }
                    else return null;
                    var s = dtNorm(a);
                    var e = dtNorm(b);
                    if (!s || !e) return null;
                    return s <= e ? s + '/' + e : e + '/' + s;
                },
                format: function (v) {
                    if (!v) return '';
                    if (!range) return fmt(v);
                    var p = split(v);
                    return fmt(p.s) + DATEPICKER_SEP + fmt(p.e);
                },
                output: function (v) {
                    if (!range) return v || null;
                    if (!v) return { start: null, end: null };
                    var p = split(v);
                    return { start: p.s, end: p.e };
                },
                check: function (v) {
                    var list = range ? [split(v).s, split(v).e] : [v];
                    for (var i = 0; i < list.length; i++) {
                        if (dtDisabled(list[i], cons, log2)) return t('datePicker.unavailable', 'This date is not available.');
                    }
                    return '';
                },
                parseText: function (text) {
                    var l = lang();
                    if (!range) {
                        var one = dtParse(text, options.format, l);
                        return one ? { value: one } : { error: t('datePicker.invalid', 'Enter a date as {format}.', { format: options.format }) };
                    }
                    var interval = /^(\d{4}-\d{2}-\d{2})\/(\d{4}-\d{2}-\d{2})$/.exec(dtLatinDigits(text).trim());
                    var a; var b;
                    if (interval) { a = dtNorm(interval[1]); b = dtNorm(interval[2]); }
                    else {
                        var parts = text.split(DATEPICKER_SPLIT);
                        if (parts.length === 2) { a = dtParse(parts[0], options.format, l); b = dtParse(parts[1], options.format, l); }
                    }
                    if (!a || !b) return { error: t('datePicker.rangeInvalid', 'Enter a range as {format}.', { format: options.format + DATEPICKER_SEP + options.format }) };
                    return { value: a <= b ? a + '/' + b : b + '/' + a };
                },
                buildPanel: function (sh, panel) {
                    calendarEl = sh.node('div', 'bui-date-picker__calendar');
                    panel.appendChild(calendarEl);
                    if (!range && options.showToday) {
                        var footer = sh.node('div', 'bui-date-picker__footer');
                        todayBtn = sh.node('button', 'bui-btn bui-btn--ghost bui-btn--sm', { type: 'button' });
                        footer.appendChild(todayBtn);
                        panel.appendChild(footer);
                        offs.push(listen(todayBtn, 'click', function () {
                            var iso = dtToday(options.timeZone);
                            if (dtDisabled(iso, cons, log2)) return;
                            if (sh.commit(iso, 'user')) { sh.close('select'); }
                        }));
                    }
                    calendar = BUI.calendar(calendarEl, {
                        selection: range ? 'range' : 'single', min: options.min, max: options.max, disabledDates: options.disabledDates,
                        weekStart: options.weekStart, timeZone: options.timeZone
                    });
                    offs.push(listen(calendarEl, 'bui:calendar:change', function (e) {
                        e.stopPropagation();
                        if (e.detail.source !== 'user') return;
                        if (range) {
                            var r = e.detail.value;
                            if (!e.detail.complete || !r.start || !r.end) return;
                            if (sh.commit(r.start + '/' + r.end, 'user') && options.closeOnSelect) sh.close('select');
                            return;
                        }
                        if (sh.commit(e.detail.value, 'user') && options.closeOnSelect) sh.close('select');
                    }));
                    this.renderFooter(sh);
                },
                renderFooter: function (sh) {
                    if (todayBtn) {
                        todayBtn.textContent = sh.t('datePicker.today', 'Today');
                        todayBtn.disabled = dtDisabled(dtToday(options.timeZone), cons, log2);
                    }
                },
                syncPanel: function (sh) {
                    if (!calendar) return;
                    var v = sh.raw();
                    calendar.setValue(range ? (v ? spec.output(v) : null) : (v || null));
                    if (!v) calendar.goTo(dtToday(options.timeZone));
                    this.renderFooter(sh);
                },
                onOpened: function (sh, source, extra) {
                    if (extra.focus && calendar) calendar.focus();
                },
                destroyPanel: function () {
                    offs.splice(0).forEach(function (off) { off(); });
                    if (calendar) { calendar.destroy(); calendar = null; }
                    calendarEl = null;
                    todayBtn = null;
                }
            };
            function t(key, fallback, params) { return pickerText(key, fallback, params); }

            shell = pickerShell(el, options, ctx, spec);

            var api = {
                getValue: function () { return shell.getValue(); },
                setValue: function (v) { shell.setValue(v); return api; },
                clear: function () { shell.setValue(''); return api; },
                open: function () { return shell.open('api', true); },
                close: function () { return shell.close('api'); },
                toggle: function () { return shell.isOpen() ? shell.close('api') : shell.open('api', true); },
                isOpen: function () { return shell.isOpen(); },
                focus: function () { shell.focusInput(); return api; },
                refresh: function () { shell.refresh(); return api; },
                update: function (partial) {
                    if (!isPlainObject(partial)) { log2.warn('update() expects an object.'); return api; }
                    Object.keys(partial).forEach(function (key) {
                        if (DATEPICKER_KEYS.indexOf(key) === -1) { log2.warn('update(): unknown option "' + key + '". Known options: ' + DATEPICKER_KEYS.join(', ') + '.'); return; }
                        options[key] = partial[key];
                    });
                    range = options.selection === 'range';
                    if (!range && options.selection !== 'single') { log2.warn('Invalid selection "' + options.selection + '". Allowed: single, range.'); options.selection = 'single'; range = false; }
                    if (typeof options.format !== 'string' || !options.format.trim()) options.format = 'YYYY-MM-DD';
                    cons = dtConstraints(options, log2);
                    shell.reconfigure();
                    return api;
                },
                destroy: function () { shell.destroy(); }
            };
            return api;
        }
    });

    /*
     * Time Picker (Task 20). A text input with lists of hours, minutes, (seconds) and AM/PM in a popup. Markup: <input class="bui-input" name="at" data-bui-time-picker>
     * Options: hour12 (null = the language, true, false), minuteStep, secondStep, seconds, placeholder, size (sm|md|lg), clearable, showNow, placement, onChange.
     * The native input keeps "HH:mm" (or "HH:mm:ss" with seconds), always 24-hour, like <input type="time">. Display: 24-hour "14:30" or 12-hour "2:30 PM" (the AM/PM
     * text of the language). Typing: "14:30", "2:30 PM", "2.30 pm"; a text without AM/PM is read as 24-hour. A minute (or second) that is not a multiple of its step is
     * not valid, like the step of the native control. Lists: Up and Down change the value at once (the selection follows the focus), Home, End, PageUp, PageDown,
     * digits jump, Left and Right move between lists (reversed in RTL), Enter closes.
     * Methods: getValue ("HH:mm" | null), setValue, clear, open, close, toggle, isOpen, focus, refresh, update, destroy.
     * Events (on the native input, bubble): bui:time-picker:change { value, source }, invalid, beforeopen and beforeclose (cancelable), open, close.
     */
    var TIMEPICKER_KEYS = ['hour12', 'minuteStep', 'secondStep', 'seconds', 'placeholder', 'size', 'clearable', 'showNow', 'placement', 'onChange'];
    var TIME_RE = /^(\d{1,2}):(\d{2})(?::(\d{2}))?$/;

    function dtDayPeriods(lang) {
        var key = 'P|' + (lang || '');
        if (dtCache[key]) return dtCache[key];
        var f = dtIntl('DateTimeFormat', lang, { hour: 'numeric', hour12: true, timeZone: 'UTC' });
        function pick(hour) {
            var d = new Date(Date.UTC(2023, 0, 1, hour));
            var found = f.formatToParts(d).filter(function (part) { return part.type === 'dayPeriod'; })[0];
            return found ? found.value : (hour < 12 ? 'AM' : 'PM');
        }
        dtCache[key] = { am: pick(1), pm: pick(13) };
        return dtCache[key];
    }

    register('time-picker', {
        defaults: {
            hour12: null, minuteStep: 1, secondStep: 1, seconds: false, placeholder: '', size: 'md', clearable: false, showNow: true,
            placement: 'bottom-start', onChange: null
        },
        create: function (el, options, ctx) {
            var log2 = ctx.log;
            if (el.tagName !== 'INPUT') {
                log2.error('A time picker needs an <input> element.');
                return { destroy: function () {} };
            }
            var offs = [];
            var cols = null;
            var footer = null;
            var shell;
            var typed = { text: '', at: 0 };

            function stepOf(key) {
                var n = options[key];
                if (typeof n !== 'number' || !isFinite(n) || n < 1 || n > 30 || Math.floor(n) !== n || 60 % n !== 0) {
                    log2.warn('"' + key + '" must be a whole number that divides 60 (1, 2, 3, 4, 5, 6, 10, 12, 15, 20, 30). 1 is used.');
                    options[key] = 1;
                    return 1;
                }
                return n;
            }
            function lang() { return dtLang(); }
            function is12() {
                if (typeof options.hour12 === 'boolean') return options.hour12;
                try { return !!dtIntl('DateTimeFormat', lang(), { hour: 'numeric' }).resolvedOptions().hour12; } catch (e) { return false; }
            }
            function t(key, fallback, params) { return pickerText(key, fallback, params); }
            function partsOf(v) {
                var m = TIME_RE.exec(v || '');
                return m ? { h: +m[1], m: +m[2], s: +(m[3] || 0) } : null;
            }
            function join(h, m, s) { return dtPad(h, 2) + ':' + dtPad(m, 2) + (options.seconds ? ':' + dtPad(s, 2) : ''); }
            function display(p) {
                var l = lang();
                var text;
                if (is12()) {
                    text = dtNum(l, p.h % 12 || 12, 1) + ':' + dtNum(l, p.m, 2) + (options.seconds ? ':' + dtNum(l, p.s, 2) : '');
                    return text + ' ' + dtDayPeriods(l)[p.h >= 12 ? 'pm' : 'am'];
                }
                return dtNum(l, p.h, 2) + ':' + dtNum(l, p.m, 2) + (options.seconds ? ':' + dtNum(l, p.s, 2) : '');
            }
            function formatHint() {
                var base = is12() ? 'h:mm' : 'HH:mm';
                if (options.seconds) base += ':ss';
                return is12() ? base + ' AM' : base;
            }
            function periodKey(text) { return String(text).toLowerCase().replace(/[.\s\u200e\u200f]/g, ''); }

            var spec = {
                cls: 'bui-time-picker',
                keys: { toggle: ['timePicker.choose', 'Choose time'], clear: ['timePicker.clear', 'Clear time'], panel: ['timePicker.panel', 'Time picker'] },
                placeholder: function () { return formatHint(); },
                coerce: function (v) {
                    if (v === null || v === undefined || v === '') return '';
                    var h; var m; var s = 0;
                    if (typeof v === 'string') {
                        var found = TIME_RE.exec(v.trim());
                        if (!found) return null;
                        h = +found[1]; m = +found[2]; s = +(found[3] || 0);
                    } else if (v instanceof Date && !isNaN(v.getTime())) {
                        h = v.getHours(); m = v.getMinutes(); s = v.getSeconds();
                    } else if (isPlainObject(v)) {
                        h = Number(v.hour); m = Number(v.minute); s = Number(v.second || 0);
                    } else return null;
                    if (!(h >= 0 && h <= 23 && m >= 0 && m <= 59 && s >= 0 && s <= 59) || Math.floor(h) !== h || Math.floor(m) !== m || Math.floor(s) !== s) return null;
                    return join(h, m, s);
                },
                format: function (v) { var p = partsOf(v); return p ? display(p) : ''; },
                output: function (v) { return v || null; },
                check: function (v) {
                    var p = partsOf(v);
                    if (p && p.m % stepOf('minuteStep') !== 0) return t('timePicker.stepMismatch', 'Minutes must be a multiple of {step}.', { step: options.minuteStep });
                    if (p && options.seconds && p.s % stepOf('secondStep') !== 0) return t('timePicker.stepMismatch', 'Minutes must be a multiple of {step}.', { step: options.secondStep });
                    return '';
                },
                parseText: function (text) {
                    var s = dtLatinDigits(text).trim().toLowerCase();
                    var found = /^(\d{1,2})\s*[:.]\s*(\d{2})(?:\s*[:.]\s*(\d{2}))?\s*(.*)$/.exec(s);
                    var bad = { error: t('timePicker.invalid', 'Enter a time as {format}.', { format: formatHint() }) };
                    if (!found) return bad;
                    var h = +found[1]; var m = +found[2]; var sec = +(found[3] || 0);
                    var rest = periodKey(found[4]);
                    if (rest) {
                        var periods = dtDayPeriods(lang());
                        var isAm = rest === periodKey(periods.am) || rest === 'am' || rest === 'a';
                        var isPm = rest === periodKey(periods.pm) || rest === 'pm' || rest === 'p';
                        if ((!isAm && !isPm) || h < 1 || h > 12) return bad;
                        h = (h % 12) + (isPm ? 12 : 0);
                    }
                    if (h > 23 || m > 59 || sec > 59) return bad;
                    return { value: join(h, m, sec) };
                },
                buildPanel: function (sh, panel) {
                    var wrap = sh.node('div', 'bui-time-picker__columns');
                    var defs = [{ key: 'h', label: ['timePicker.hours', 'Hours'] }, { key: 'm', label: ['timePicker.minutes', 'Minutes'] }];
                    if (options.seconds) defs.push({ key: 's', label: ['timePicker.seconds', 'Seconds'] });
                    if (is12()) defs.push({ key: 'p', label: ['timePicker.period', 'AM/PM'] });
                    cols = defs.map(function (def) {
                        var list = sh.node('div', 'bui-time-picker__column', { role: 'listbox', tabindex: '0', 'data-bui-time-col': def.key });
                        list.setAttribute('aria-label', sh.t(def.label[0], def.label[1]));
                        wrap.appendChild(list);
                        return { key: def.key, el: list, items: [] };
                    });
                    panel.appendChild(wrap);
                    this.fill(sh);
                    footer = sh.node('div', 'bui-time-picker__footer');
                    var now = null;
                    if (options.showNow) { now = sh.node('button', 'bui-btn bui-btn--ghost bui-btn--sm', { type: 'button' }); footer.appendChild(now); }
                    var done = sh.node('button', 'bui-btn bui-btn--solid bui-btn--sm', { type: 'button' });
                    footer.appendChild(done);
                    panel.appendChild(footer);
                    footer._now = now;
                    footer._done = done;
                    if (now) offs.push(listen(now, 'click', function () {
                        var d = new Date();
                        var m = d.getMinutes() - (d.getMinutes() % stepOf('minuteStep'));
                        var s = d.getSeconds() - (d.getSeconds() % stepOf('secondStep'));
                        sh.commit(join(d.getHours(), m, s), 'user');
                    }));
                    offs.push(listen(done, 'click', function () { sh.close('select'); }));
                    offs.push(listen(wrap, 'click', onColumnClick));
                    offs.push(listen(wrap, 'keydown', onColumnKey));
                    this.texts(sh);
                },
                texts: function (sh) {
                    if (!footer) return;
                    if (footer._now) footer._now.textContent = sh.t('timePicker.now', 'Now');
                    footer._done.textContent = sh.t('timePicker.done', 'Done');
                    cols.forEach(function (col) {
                        var def = { h: ['timePicker.hours', 'Hours'], m: ['timePicker.minutes', 'Minutes'], s: ['timePicker.seconds', 'Seconds'], p: ['timePicker.period', 'AM/PM'] }[col.key];
                        col.el.setAttribute('aria-label', sh.t(def[0], def[1]));
                    });
                },
                /* (Re)builds the option lists for the current options and language. */
                fill: function (sh) {
                    var l = lang();
                    var twelve = is12();
                    cols.forEach(function (col) {
                        col.el.textContent = '';
                        col.items = [];
                        var list = [];
                        var i;
                        if (col.key === 'h') {
                            if (twelve) for (i = 1; i <= 12; i++) list.push({ v: i, text: dtNum(l, i, 1) });
                            else for (i = 0; i <= 23; i++) list.push({ v: i, text: dtNum(l, i, 2) });
                        } else if (col.key === 'm') {
                            for (i = 0; i < 60; i += stepOf('minuteStep')) list.push({ v: i, text: dtNum(l, i, 2) });
                        } else if (col.key === 's') {
                            for (i = 0; i < 60; i += stepOf('secondStep')) list.push({ v: i, text: dtNum(l, i, 2) });
                        } else {
                            var periods = dtDayPeriods(l);
                            list.push({ v: 'am', text: periods.am }, { v: 'pm', text: periods.pm });
                        }
                        list.forEach(function (item) {
                            var o = sh.node('div', 'bui-time-picker__option', { role: 'option', id: uid('bui-time-option'), 'aria-selected': 'false', 'data-bui-value': String(item.v) });
                            o.textContent = item.text;
                            col.el.appendChild(o);
                            col.items.push({ v: item.v, el: o });
                        });
                    });
                },
                syncPanel: function (sh) {
                    if (!cols) return;
                    this.fill(sh);
                    this.texts(sh);
                    var p = partsOf(sh.raw());
                    cols.forEach(function (col) {
                        var want = null;
                        if (p) {
                            if (col.key === 'h') want = is12() ? (p.h % 12 || 12) : p.h;
                            else if (col.key === 'm') want = p.m;
                            else if (col.key === 's') want = p.s;
                            else want = p.h >= 12 ? 'pm' : 'am';
                        }
                        var chosen = null;
                        col.items.forEach(function (item) {
                            var on = want !== null && item.v === want;
                            item.el.setAttribute('aria-selected', on ? 'true' : 'false');
                            if (on) chosen = item;
                        });
                        var active = chosen || col.items[0];
                        col.el.setAttribute('aria-activedescendant', active.el.id);
                        if (col.el.clientHeight > 0) col.el.scrollTop = Math.max(0, active.el.offsetTop - (col.el.clientHeight - active.el.offsetHeight) / 2);
                    });
                },
                onOpened: function (sh, source, extra) { if (extra.focus && cols) cols[0].el.focus({ preventScroll: true }); },
                destroyPanel: function () {
                    offs.splice(0).forEach(function (off) { off(); });
                    cols = null;
                    footer = null;
                }
            };

            function colOf(target) { return target && target.closest ? target.closest('[data-bui-time-col]') : null; }

            /* A choice in a list: the other parts keep their value (00 when there is none yet). */
            function choose(key, raw) {
                var p = partsOf(shell.raw()) || { h: 0, m: 0, s: 0 };
                var v = typeof raw === 'string' && /^\d+$/.test(raw) ? +raw : raw;
                if (key === 'h') p.h = is12() ? (v % 12) + (p.h >= 12 ? 12 : 0) : v;
                else if (key === 'm') p.m = v;
                else if (key === 's') p.s = v;
                else p.h = (p.h % 12) + (v === 'pm' ? 12 : 0);
                shell.commit(join(p.h, p.m, p.s), 'user');
            }

            function onColumnClick(e) {
                var o = e.target.closest ? e.target.closest('.bui-time-picker__option') : null;
                var col = colOf(e.target);
                if (!o || !col) return;
                col.focus({ preventScroll: true });
                choose(col.getAttribute('data-bui-time-col'), o.getAttribute('data-bui-value'));
            }

            function onColumnKey(e) {
                if (e.ctrlKey || e.metaKey || e.altKey || e.isComposing) return;
                var colEl = colOf(e.target);
                if (!colEl) return;
                var col = cols.filter(function (c) { return c.el === colEl; })[0];
                var at = -1;
                col.items.forEach(function (item, i) { if (item.el.getAttribute('aria-selected') === 'true') at = i; });
                var key = e.key;
                var to = null;
                if (key === 'ArrowDown') to = at < 0 ? 0 : at + 1;
                else if (key === 'ArrowUp') to = at < 0 ? col.items.length - 1 : at - 1;
                else if (key === 'Home') to = 0;
                else if (key === 'End') to = col.items.length - 1;
                else if (key === 'PageDown') to = at < 0 ? 0 : at + 5;
                else if (key === 'PageUp') to = at < 0 ? col.items.length - 1 : at - 5;
                else if (key === 'ArrowLeft' || key === 'ArrowRight') {
                    e.preventDefault();
                    var rtl = window.getComputedStyle(colEl).direction === 'rtl';
                    var next = cols[cols.indexOf(col) + ((key === 'ArrowRight') !== rtl ? 1 : -1)];
                    if (next) next.el.focus({ preventScroll: true });
                    return;
                } else if (key === 'Enter') {
                    e.preventDefault();
                    shell.close('select');
                    return;
                } else if (/^\d$/.test(key)) {
                    var now = Date.now();
                    typed.text = (now - typed.at < 800 ? typed.text : '') + key;
                    typed.at = now;
                    function norm(s) { return dtLatinDigits(s).replace(/^0+(?=\d)/, ''); }
                    var hit = col.items.filter(function (item) { return norm(item.el.textContent) === norm(typed.text); })[0]
                        || col.items.filter(function (item) { return norm(item.el.textContent).indexOf(norm(typed.text)) === 0; })[0];
                    e.preventDefault();
                    if (hit) choose(col.key, String(hit.v));
                    return;
                } else return;
                e.preventDefault();
                to = Math.max(0, Math.min(col.items.length - 1, to));
                choose(col.key, String(col.items[to].v));
            }

            if (stepOf('minuteStep') && options.seconds) stepOf('secondStep');
            shell = pickerShell(el, options, ctx, spec);

            var api = {
                getValue: function () { return shell.getValue(); },
                setValue: function (v) { shell.setValue(v); return api; },
                clear: function () { shell.setValue(''); return api; },
                open: function () { return shell.open('api', true); },
                close: function () { return shell.close('api'); },
                toggle: function () { return shell.isOpen() ? shell.close('api') : shell.open('api', true); },
                isOpen: function () { return shell.isOpen(); },
                focus: function () { shell.focusInput(); return api; },
                refresh: function () { shell.refresh(); return api; },
                update: function (partial) {
                    if (!isPlainObject(partial)) { log2.warn('update() expects an object.'); return api; }
                    Object.keys(partial).forEach(function (key) {
                        if (TIMEPICKER_KEYS.indexOf(key) === -1) { log2.warn('update(): unknown option "' + key + '". Known options: ' + TIMEPICKER_KEYS.join(', ') + '.'); return; }
                        options[key] = partial[key];
                    });
                    stepOf('minuteStep');
                    stepOf('secondStep');
                    shell.reconfigure();
                    return api;
                },
                destroy: function () { shell.destroy(); }
            };
            return api;
        }
    });

})(window, document);
