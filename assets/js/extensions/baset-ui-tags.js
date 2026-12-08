/*!
 * Baset-UI - Extension: Tags Input
 * Version: 0.0.0-foundation
 *
 * Task 25. Load after baset-ui.js, with assets/css/extensions/baset-ui-tags.css linked. It registers the "tags" component with the public
 * BUI.register() only, so Core does not know it exists (instructions/CORE_ASSETS.md). It uses BUI.floating (the shared floating layer) for the
 * optional suggestions list, and no icon file: the glyphs are CSS masks.
 * Usage: <input type="text" name="skills" data-bui-tags value="php,laravel">  or  BUI.tags('#el', { max: 5 }).
 * The only global this file touches is window.BUI.
 */
(function (window, document) {
    'use strict';

    var BUI = window.BUI;
    if (!BUI || typeof BUI.register !== 'function') {
        if (window.console) console.warn('[BUI] Tags: load baset-ui.js before baset-ui-tags.js.');
        return;
    }
    if (typeof BUI.floating !== 'function') {
        if (window.console) console.warn('[BUI] Tags: this baset-ui.js does not export BUI.floating. The suggestions list is not available.');
    }
    var register = BUI.register;
    var locale = BUI.locale;
    var isPlainObject = BUI.utils.isPlainObject;
    var uid = BUI.utils.uid;

    function listen(target, type, handler, opts) {
        target.addEventListener(type, handler, opts);
        return function () { target.removeEventListener(type, handler, opts); };
    }
    /* The text of a key in the active language, or the English fallback (with {name} filled) while no language is active. */
    function tagsText(key, fallback, params) {
        if (locale.get()) return locale.t(key, params);
        return String(fallback).replace(/\{(\w+)\}/g, function (match, name) { return params && params[name] !== undefined ? params[name] : match; });
    }
    /* Search text: lower case, without Latin and Arabic diacritics, with the common Arabic letter variants merged (same rule as Select). */
    function tagsNorm(text) {
        return String(text).normalize('NFD')
            .replace(/[\u0300-\u036f\u0640\u064b-\u065f\u0670]/g, '')
            .replace(/[\u0622\u0623\u0625]/g, '\u0627')
            .replace(/\u0649/g, '\u064a')
            .toLowerCase();
    }

    /*
     * Tags Input (Task 25). A text field that turns what is typed into removable tags (BUI.tags, data-bui-tags).
     * Markup:  <input type="text" name="skills" data-bui-tags value="php,laravel" placeholder="Add a skill">
     * The native <input> stays in the page (hidden, out of the Tab order) as the form field: its value is the valid tags joined by the separator
     * (submit: "csv"), or the script writes one hidden <input name="skills[]"> per tag (submit: "array"). Reset, required and FormData keep working.
     * Options: addOn ("enter separator blur", any of them), separator (one character, "," by default; it splits typed and pasted text and joins the value),
     * unique, caseSensitive, max (0 = no limit), minLength, maxLength (0 = no limit), validate (JavaScript only: (value) => true | false | "message"),
     * keepInvalid (a tag that fails minLength, maxLength or validate is kept with an invalid mark instead of being refused), submit (csv|array),
     * placeholder, size (sm|md|lg), color and variant (the tag look, from Badge), suggestions (array of strings or { value, label }), url (remote
     * suggestions: GET url?page=1&perPage=20&search=text, response { items: [{ value, label }], total }), perPage, debounce, minChars, loadMore
     * (scroll|button), placement.
     * Methods: getValue, setValue, add, remove, clear, validate, refresh, update, destroy.
     * Events (on the native input, they bubble): bui:tags:add, remove, invalid, change (detail.source is "user" or "api"), plus open and close of the suggestions
     * and the cancelable beforeopen and beforeclose.
     * A tag is { value, label }: a typed tag has the same value and label, a chosen suggestion can have a different label.
     */
    var TAGS_SIZES = ['sm', 'md', 'lg'];
    var TAGS_COLORS = ['', 'primary', 'secondary', 'success', 'warning', 'danger', 'info'];
    var TAGS_VARIANTS = ['subtle', 'solid', 'outline'];
    var TAGS_ADD_ON = ['enter', 'separator', 'blur'];
    var TAGS_KEYS = ['addOn', 'separator', 'unique', 'caseSensitive', 'max', 'minLength', 'maxLength', 'validate', 'keepInvalid', 'submit', 'placeholder', 'size', 'color', 'variant',
        'suggestions', 'url', 'perPage', 'debounce', 'minChars', 'loadMore', 'placement'];
    var POSITION_RE = /^(top|bottom|start|end)(-(start|end))?$/;

    register('tags', {
        defaults: {
            addOn: 'enter separator', separator: ',', unique: true, caseSensitive: false, max: 0, minLength: 1, maxLength: 0, validate: null, keepInvalid: false,
            submit: 'csv', placeholder: '', size: 'md', color: '', variant: 'subtle', suggestions: null, url: '', perPage: 20, debounce: 300, minChars: 0,
            loadMore: 'scroll', placement: 'bottom-start'
        },
        create: function (el, options, ctx) {
            var log2 = ctx.log;
            var inert = {
                getValue: function () { return []; }, setValue: function () { return inert; }, add: function () { return false; }, remove: function () { return false; },
                clear: function () { return inert; }, validate: function () { return false; }, refresh: function () { return inert; }, update: function () { return inert; },
                destroy: function () {}
            };
            var inputType = el && el.tagName === 'INPUT' ? String(el.getAttribute('type') || 'text').toLowerCase() : '';
            if (inputType !== 'text') {
                log2.error('Tags needs an <input type="text"> element.');
                return inert;
            }

            var destroyed = false;
            var ownChange = false;
            var silent = false;             /* true while the tags are read from the field or set by setValue: no add or invalid events */
            var cleanups = [];
            var timers = {};
            var restore = null;
            var observer = null;
            var resizeObserver = null;
            var controller = null;
            var ui = null;
            var tags = [];                  /* { value, label, invalid, message } in the order they were added */
            var hiddenInputs = [];
            var errorText = '';
            var focusedTag = -1;
            var api;
            var suggest = { items: [], visible: [], nodes: [], active: -1, query: '', rendered: 0, loading: false, error: false, loaded: false, hasMore: false, page: 0, total: null, token: 0, controller: null, chain: 0 };
            var CHUNK = 100;
            var remote = false;
            var hasSuggestions = false;

            function normalize(o) {
                if (typeof o.addOn !== 'string') { log2.warn('addOn must be a string such as "enter separator".'); o.addOn = 'enter separator'; }
                var tokens = o.addOn.split(/[\s,]+/).filter(Boolean);
                var bad = tokens.filter(function (t) { return TAGS_ADD_ON.indexOf(t) === -1; });
                if (bad.length) { log2.warn('Unknown addOn value "' + bad.join(', ') + '". Use: ' + TAGS_ADD_ON.join(', ') + '.'); }
                o.addOn = tokens.filter(function (t) { return TAGS_ADD_ON.indexOf(t) > -1; }).join(' ');
                if (typeof o.separator !== 'string' || o.separator.length !== 1 || /[\s]/.test(o.separator)) { log2.warn('separator must be one character that is not a space, using ",".'); o.separator = ','; }
                ['unique', 'caseSensitive', 'keepInvalid'].forEach(function (k) { if (typeof o[k] !== 'boolean') { log2.warn(k + ' must be true or false.'); o[k] = k === 'unique'; } });
                if (typeof o.max !== 'number' || o.max < 0 || Math.floor(o.max) !== o.max) { log2.warn('max must be a whole number of 0 or more (0 = no limit).'); o.max = 0; }
                if (typeof o.minLength !== 'number' || o.minLength < 0 || Math.floor(o.minLength) !== o.minLength) { log2.warn('minLength must be a whole number of 0 or more.'); o.minLength = 1; }
                if (typeof o.maxLength !== 'number' || o.maxLength < 0 || Math.floor(o.maxLength) !== o.maxLength) { log2.warn('maxLength must be a whole number of 0 or more (0 = no limit).'); o.maxLength = 0; }
                if (o.validate !== null && typeof o.validate !== 'function') { log2.warn('validate must be a function (JavaScript only).'); o.validate = null; }
                if (o.submit !== 'csv' && o.submit !== 'array') { log2.warn('Invalid submit "' + o.submit + '", using "csv".'); o.submit = 'csv'; }
                if (typeof o.placeholder !== 'string') o.placeholder = '';
                if (TAGS_SIZES.indexOf(o.size) === -1) { log2.warn('Invalid size "' + o.size + '", using "md".'); o.size = 'md'; }
                if (TAGS_COLORS.indexOf(o.color) === -1) { log2.warn('Invalid color "' + o.color + '".'); o.color = ''; }
                if (TAGS_VARIANTS.indexOf(o.variant) === -1) { log2.warn('Invalid variant "' + o.variant + '", using "subtle".'); o.variant = 'subtle'; }
                if (o.suggestions !== null && !Array.isArray(o.suggestions)) { log2.warn('suggestions must be an array of strings or { value, label }.'); o.suggestions = null; }
                if (typeof o.url !== 'string') o.url = '';
                if (typeof o.perPage !== 'number' || o.perPage < 1 || Math.floor(o.perPage) !== o.perPage) { log2.warn('perPage must be a whole number of 1 or more, using 20.'); o.perPage = 20; }
                if (typeof o.debounce !== 'number' || o.debounce < 0) { log2.warn('debounce must be a number of 0 or more, using 300.'); o.debounce = 300; }
                if (typeof o.minChars !== 'number' || o.minChars < 0 || Math.floor(o.minChars) !== o.minChars) { log2.warn('minChars must be a whole number of 0 or more.'); o.minChars = 0; }
                if (o.loadMore !== 'scroll' && o.loadMore !== 'button') { log2.warn('Invalid loadMore "' + o.loadMore + '", using "scroll".'); o.loadMore = 'scroll'; }
                if (!POSITION_RE.test(o.placement)) { log2.warn('Invalid placement "' + o.placement + '", using "bottom-start".'); o.placement = 'bottom-start'; }
            }
            normalize(options);

            function addsOn(token) { return options.addOn.split(' ').indexOf(token) > -1; }
            function isDisabled() { return !!(el.disabled || (el.matches && el.matches(':disabled'))); }
            function isReadonly() { return el.readOnly; }
            function isRtl() { return ui ? window.getComputedStyle(ui.wrapper).direction === 'rtl' : document.documentElement.dir === 'rtl'; }
            function key(value) { return options.caseSensitive ? value : value.toLowerCase(); }
            function has(value) { var k = key(value); return tags.some(function (t) { return key(t.value) === k; }); }
            function validTags() { return tags.filter(function (t) { return !t.invalid; }); }
            function signature() { return validTags().map(function (t) { return t.value; }).join('\u0000'); }
            function valueList() { return validTags().map(function (t) { return t.value; }); }

            /* ---- the rules ---- */

            function fail(reason, value, extra) {
                var text;
                if (reason === 'duplicate') text = tagsText('tags.duplicate', '"{value}" has already been added.', { value: value });
                else if (reason === 'max') text = tagsText('tags.max', 'No more than {max} tags are allowed.', { max: options.max });
                else if (reason === 'minLength') text = tagsText('tags.minLength', 'Use at least {min} characters.', { min: options.minLength });
                else if (reason === 'maxLength') text = tagsText('tags.maxLength', 'Use at most {max} characters.', { max: options.maxLength });
                else text = extra && typeof extra === 'string' ? extra : tagsText('tags.invalid', '"{value}" is not valid.', { value: value });
                return { ok: false, reason: reason, message: text, hard: reason === 'duplicate' || reason === 'max' };
            }

            /* Runs the rules for a candidate tag. `ignore` is a tag that is being checked again (it is not its own duplicate). */
            function evaluate(value, ignore) {
                var others = ignore ? tags.filter(function (t) { return t !== ignore; }) : tags;
                if (options.unique) {
                    var k = key(value);
                    if (others.some(function (t) { return key(t.value) === k; })) return fail('duplicate', value);
                }
                if (!ignore && options.max > 0 && tags.length >= options.max) return fail('max', value);
                if (value.length < options.minLength) return fail('minLength', value);
                if (options.maxLength > 0 && value.length > options.maxLength) return fail('maxLength', value);
                if (options.validate) {
                    var result;
                    try { result = options.validate(value); } catch (e) { log2.error('The validate function threw: ' + (e && e.message ? e.message : e)); result = false; }
                    if (result === false) return fail('invalid', value);
                    if (typeof result === 'string' && result) return fail('invalid', value, result);
                }
                return { ok: true };
            }

            /* ---- the field value ---- */

            function discard() { if (observer) observer.takeRecords(); }
            function emit(name, d) { if (!silent) ctx.trigger(name, d); }

            function writeNative() {
                var list = valueList();
                el.value = list.join(options.separator);
                var invalidCount = tags.length - list.length;
                el.setCustomValidity(invalidCount ? tagsText('tags.invalidTags', 'Remove or correct the invalid tags.') : '');
                hiddenInputs.splice(0).forEach(function (input) { if (input.parentNode) input.parentNode.removeChild(input); });
                if (options.submit === 'array' && restore && restore.arrayName) {
                    list.forEach(function (value) {
                        var input = document.createElement('input');
                        input.type = 'hidden';
                        input.name = restore.arrayName;
                        input.value = value;
                        input.disabled = isDisabled();
                        ui.wrapper.insertBefore(input, ui.control);
                        hiddenInputs.push(input);
                    });
                }
                discard();
            }

            function announce(text) {
                if (!ui) return;
                window.clearTimeout(timers.announce);
                timers.announce = window.setTimeout(function () { if (ui) ui.status.textContent = text; }, 120);
            }

            function setError(text) {
                errorText = text || '';
                if (!ui) return;
                ui.message.textContent = errorText;
                ui.message.hidden = !errorText;
                ui.wrapper.classList.toggle('has-error', !!errorText);
                syncState();
            }

            function detail(source) {
                return { value: valueList(), tags: validTags().map(function (t) { return { value: t.value, label: t.label }; }), source: source };
            }

            /* Applies the tags to the field, redraws and reports the change (when the valid values changed). */
            function commit(source, before) {
                if (!ui) return false;
                writeNative();
                renderTags();
                syncState();
                if (signature() === before) return false;
                if (source === 'user') {
                    ownChange = true;
                    try {
                        el.dispatchEvent(new Event('input', { bubbles: true }));
                        el.dispatchEvent(new Event('change', { bubbles: true }));
                    } finally { ownChange = false; }
                }
                ctx.trigger('change', detail(source));
                return true;
            }

            /* ---- adding and removing ---- */

            function asRecord(raw) {
                if (raw !== null && typeof raw === 'object') {
                    if ((typeof raw.value !== 'string' && typeof raw.value !== 'number')) return null;
                    var value = String(raw.value).trim();
                    var label = raw.label !== undefined && raw.label !== null ? String(raw.label).trim() : value;
                    return value ? { value: value, label: label || value } : null;
                }
                if (typeof raw !== 'string' && typeof raw !== 'number') return null;
                var text = String(raw).trim().replace(/\s+/g, ' ');
                return text ? { value: text, label: text } : null;
            }

            /* Adds one tag. Returns { ok, reason, message }. `batch` suppresses the visible error and the announcement (the caller sums them up). */
            function addOne(raw, source, batch) {
                var rec = asRecord(raw);
                if (!rec) return { ok: false, reason: 'empty', message: '' };
                var result = evaluate(rec.value);
                if (!result.ok) {
                    if (options.keepInvalid && !result.hard) {
                        tags.push({ value: rec.value, label: rec.label, invalid: true, message: result.message });
                        var invalidIndex = tags.length - 1;
                        emit('invalid', { value: rec.value, reason: result.reason, message: result.message, kept: true, source: source });
                        if (!batch) { setError(result.message); announce(tagsText('tags.addedInvalid', '{label} added, not valid: {message}', { label: rec.label, message: result.message })); }
                        return { ok: true, reason: result.reason, message: result.message, kept: true, index: invalidIndex };
                    }
                    emit('invalid', { value: rec.value, reason: result.reason, message: result.message, kept: false, source: source });
                    if (!batch) { setError(result.message); announce(result.message); }
                    return result;
                }
                tags.push({ value: rec.value, label: rec.label, invalid: false, message: '' });
                emit('add', { value: rec.value, label: rec.label, index: tags.length - 1, source: source });
                if (!batch) announce(tagsText('tags.added', '{label} added', { label: rec.label }));
                return { ok: true, index: tags.length - 1 };
            }

            function removeAt(index, source) {
                var rec = tags[index];
                if (!rec) return false;
                var before = signature();
                tags.splice(index, 1);
                emit('remove', { value: rec.value, label: rec.label, index: index, source: source });
                announce(tagsText('tags.removed', '{label} removed', { label: rec.label }));
                setError('');
                commit(source, before);
                return true;
            }

            function indexOfValue(value) {
                var k = key(String(value));
                for (var i = 0; i < tags.length; i++) if (key(tags[i].value) === k) return i;
                return -1;
            }

            /* Adds a list: errors are summed up in one message. Returns the number of tags added. */
            function addMany(list, source) {
                var before = signature();
                var added = 0;
                var refused = 0;
                var firstMessage = '';
                list.forEach(function (raw) {
                    var result = addOne(raw, source, true);
                    if (result.ok) added += 1;
                    else if (result.reason !== 'empty') { refused += 1; if (!firstMessage) firstMessage = result.message; }
                });
                if (refused) {
                    var summary = list.length === 1 ? firstMessage : tagsText('tags.pasted', '{added} added, {refused} not added.', { added: added, refused: refused });
                    setError(list.length === 1 ? firstMessage : summary + ' ' + firstMessage);
                    announce(summary);
                } else if (added) {
                    setError('');
                    announce(added === 1 ? tagsText('tags.added', '{label} added', { label: tags[tags.length - 1].label }) : tagsText('tags.pasted', '{added} added, {refused} not added.', { added: added, refused: 0 }));
                }
                commit(source, before);
                return added;
            }

            /* Splits text on the separator and on line breaks. */
            function splitText(text) {
                var pattern = new RegExp('[' + options.separator.replace(/[\\\]\^-]/g, '\\$&') + '\\r\\n\\t]+');
                return text.split(pattern);
            }

            function readNative() {
                tags = [];
                var list = splitText(String(el.value || '')).map(function (t) { return t.trim(); }).filter(Boolean);
                silent = true;
                try {
                    list.forEach(function (text) {
                        var result = addOne(text, 'api', true);
                        if (!result.ok && result.reason !== 'empty') log2.warn('The value "' + text + '" was skipped: ' + result.message);
                    });
                } finally { silent = false; }
            }

            /* ---- drawing ---- */

            function tagClass(rec) {
                var cls = 'bui-tags__tag';
                if (options.color) cls += ' bui-tags__tag--' + options.color;
                if (options.variant !== 'subtle') cls += ' bui-tags__tag--' + options.variant;
                if (rec.invalid) cls += ' is-invalid';
                return cls;
            }

            function renderTags() {
                if (!ui) return;
                var hadFocus = focusedTag > -1 && ui.list.contains(document.activeElement);
                ui.list.textContent = '';
                var readonly = isReadonly() || isDisabled();
                tags.forEach(function (rec, index) {
                    var node = document.createElement('span');
                    node.className = tagClass(rec);
                    node.setAttribute('role', 'listitem');
                    node.setAttribute('tabindex', '-1');
                    node.setAttribute('data-index', String(index));
                    var text = document.createElement('span');
                    text.className = 'bui-tags__tag-text';
                    text.textContent = rec.label;
                    node.appendChild(text);
                    if (rec.invalid) {
                        var note = document.createElement('span');
                        note.className = 'bui-visually-hidden';
                        note.textContent = ', ' + tagsText('tags.invalidTag', 'not valid') + (rec.message ? ': ' + rec.message : '');
                        node.appendChild(note);
                        node.setAttribute('title', rec.message || '');
                    }
                    var remove = document.createElement('button');
                    remove.type = 'button';
                    remove.className = 'bui-tags__tag-remove';
                    remove.setAttribute('tabindex', '-1');
                    remove.setAttribute('data-index', String(index));
                    remove.setAttribute('aria-label', tagsText('tags.remove', 'Remove {label}', { label: rec.label }));
                    remove.disabled = readonly;
                    node.appendChild(remove);
                    ui.list.appendChild(node);
                });
                ui.wrapper.classList.toggle('has-value', tags.length > 0);
                ui.input.setAttribute('placeholder', tags.length ? '' : (options.placeholder || ''));
                ui.list.setAttribute('aria-label', tagsText('tags.label', 'Tags'));
                if (hadFocus) focusTag(Math.min(focusedTag, tags.length - 1));
            }

            function syncState() {
                if (!ui) return;
                var disabled = isDisabled();
                var invalidTag = tags.some(function (t) { return t.invalid; });
                var invalid = !!errorText || invalidTag || el.classList.contains('is-invalid') || el.getAttribute('aria-invalid') === 'true';
                var valid = el.classList.contains('is-valid') && !invalid;
                ui.wrapper.classList.toggle('is-invalid', invalid);
                ui.wrapper.classList.toggle('is-valid', valid);
                ui.wrapper.classList.toggle('is-disabled', disabled);
                ui.wrapper.classList.toggle('is-readonly', isReadonly());
                if (invalid) ui.input.setAttribute('aria-invalid', 'true'); else ui.input.removeAttribute('aria-invalid');
                if (el.required) ui.input.setAttribute('aria-required', 'true'); else ui.input.removeAttribute('aria-required');
                ui.input.disabled = disabled;
                ui.input.readOnly = isReadonly();
                hiddenInputs.forEach(function (input) { input.disabled = disabled; });
                Array.from(ui.list.querySelectorAll('.bui-tags__tag-remove')).forEach(function (b) { b.disabled = disabled || isReadonly(); });
            }

            function renderTexts() {
                if (!ui) return;
                renderTags();
                renderSuggestionMessage();
            }

            /* ---- focus between the tags and the field ---- */

            function focusTag(index) {
                if (!ui) return;
                if (index < 0 || index >= tags.length) { focusedTag = -1; ui.input.focus(); return; }
                var node = ui.list.children[index];
                if (!node) return;
                focusedTag = index;
                node.focus();
            }

            function nodeIndex(node) {
                var tag = node && node.closest ? node.closest('.bui-tags__tag') : null;
                return tag && ui.list.contains(tag) ? Number(tag.getAttribute('data-index')) : -1;
            }

            /* ---- typing ---- */

            function commitText(source) {
                var text = ui.input.value.trim();
                if (!text) { ui.input.value = ''; return false; }
                var before = signature();
                var result = addOne(text, source, false);
                if (result.ok || result.reason === 'empty') ui.input.value = '';
                commit(source, before);
                if (result.ok) closeSuggestions('add');
                return result.ok;
            }

            function onInput(e) {
                if (e.isComposing) return;
                var text = ui.input.value;
                setError('');
                if (addsOn('separator') && text.indexOf(options.separator) > -1) {
                    var parts = text.split(options.separator);
                    var rest = parts.pop();
                    ui.input.value = rest;
                    addMany(parts, 'user');
                    text = rest;
                }
                if (hasSuggestions) onQueryChange(text);
            }

            function onPaste(e) {
                if (isReadonly() || isDisabled()) return;
                var data = e.clipboardData ? e.clipboardData.getData('text') : '';
                if (!data || !(data.indexOf(options.separator) > -1 || /[\r\n]/.test(data))) return;
                e.preventDefault();
                var typed = ui.input.value;
                var list = splitText(typed + data).map(function (t) { return t.trim(); }).filter(Boolean);
                ui.input.value = '';
                addMany(list, 'user');
            }

            function onKeydown(e) {
                if (e.ctrlKey || e.metaKey || e.altKey || e.isComposing) return;
                if (isDisabled()) return;
                var k = e.key;
                var onTag = e.target !== ui.input && nodeIndex(e.target) > -1;
                var prevKey = isRtl() ? 'ArrowRight' : 'ArrowLeft';
                var nextKey = isRtl() ? 'ArrowLeft' : 'ArrowRight';
                if (onTag) {
                    var index = nodeIndex(e.target);
                    if (k === prevKey) { e.preventDefault(); focusTag(Math.max(0, index - 1)); }
                    else if (k === nextKey) { e.preventDefault(); if (index >= tags.length - 1) { focusedTag = -1; ui.input.focus(); } else focusTag(index + 1); }
                    else if (k === 'Home') { e.preventDefault(); focusTag(0); }
                    else if (k === 'End') { e.preventDefault(); focusedTag = -1; ui.input.focus(); }
                    else if ((k === 'Delete' || k === 'Backspace') && !isReadonly()) {
                        e.preventDefault();
                        removeAt(index, 'user');
                        if (tags.length) focusTag(k === 'Backspace' ? Math.max(0, index - 1) : Math.min(index, tags.length - 1)); else { focusedTag = -1; ui.input.focus(); }
                    } else if (k.length === 1) { focusedTag = -1; ui.input.focus(); }
                    return;
                }
                var open = controller && controller.isOpen();
                var empty = ui.input.value === '';
                var atStart = ui.input.selectionStart === 0 && ui.input.selectionEnd === 0;
                if (k === 'Enter') {
                    if (open && suggest.active > -1 && suggest.visible[suggest.active]) { e.preventDefault(); chooseSuggestion(suggest.active); return; }
                    if (addsOn('enter') && !empty) { e.preventDefault(); commitText('user'); }
                } else if (k === 'Backspace' && empty && tags.length && !isReadonly()) {
                    e.preventDefault();
                    removeAt(tags.length - 1, 'user');
                } else if (k === prevKey && atStart && tags.length) {
                    e.preventDefault();
                    focusTag(tags.length - 1);
                } else if (k === 'Home' && empty && tags.length) {
                    e.preventDefault();
                    focusTag(0);
                } else if (k === 'ArrowDown' && hasSuggestions) {
                    e.preventDefault();
                    if (!open) openSuggestions('keyboard'); else moveActive(1);
                } else if (k === 'ArrowUp' && hasSuggestions && open) {
                    e.preventDefault();
                    moveActive(-1);
                } else if (k === 'Escape') {
                    if (open) { e.preventDefault(); closeSuggestions('escape'); }
                } else if (k === 'Tab') {
                    if (open) closeSuggestions('tab');
                }
            }

            /* ---- suggestions ---- */

            function suggestionRecords() {
                return (options.suggestions || []).map(function (raw) {
                    var rec = asRecord(raw);
                    if (!rec) return null;
                    return { value: rec.value, label: rec.label, disabled: raw && typeof raw === 'object' && raw.disabled === true, norm: tagsNorm(rec.label) };
                }).filter(Boolean);
            }

            function isOpen() { return !!(controller && controller.isOpen()); }

            function filterSuggestions() {
                var q = tagsNorm(suggest.query.trim());
                suggest.visible = suggest.items.filter(function (rec) {
                    if (options.unique && has(rec.value)) return false;
                    return remote || !q || rec.norm.indexOf(q) > -1;
                });
            }

            function renderSuggestionMessage() {
                if (!ui || !ui.panel) return;
                var msg = ui.sMessage;
                msg.textContent = '';
                var kind = '';
                if (remote && suggest.loading) kind = 'loading';
                else if (remote && suggest.error) kind = 'error';
                else if (!suggest.visible.length && (!remote || suggest.loaded)) kind = 'empty';
                else if (remote && suggest.hasMore && options.loadMore === 'button') kind = 'more';
                msg.setAttribute('data-kind', kind);
                msg.hidden = !kind;
                ui.listbox.setAttribute('aria-busy', remote && suggest.loading ? 'true' : 'false');
                if (kind === 'loading') msg.textContent = tagsText('common.loading', 'Loading...');
                else if (kind === 'empty') msg.textContent = tagsText('common.noResults', 'No results found');
                else if (kind === 'error') {
                    var text = document.createElement('span');
                    text.textContent = tagsText('select.loadError', 'The options could not be loaded.');
                    var retry = document.createElement('button');
                    retry.type = 'button';
                    retry.className = 'bui-tags__retry';
                    retry.setAttribute('tabindex', '-1');
                    retry.setAttribute('data-action', 'retry');
                    retry.textContent = tagsText('select.retry', 'Retry');
                    msg.appendChild(text);
                    msg.appendChild(retry);
                } else if (kind === 'more') {
                    var more = document.createElement('button');
                    more.type = 'button';
                    more.className = 'bui-tags__more';
                    more.setAttribute('tabindex', '-1');
                    more.setAttribute('data-action', 'more');
                    more.textContent = tagsText('select.loadMore', 'Load more');
                    msg.appendChild(more);
                }
            }

            function appendUpTo(limit) {
                if (!ui || !ui.panel) return;
                limit = Math.min(limit, suggest.visible.length);
                if (suggest.rendered >= limit) return;
                var fragment = document.createDocumentFragment();
                for (var i = suggest.rendered; i < limit; i++) {
                    var rec = suggest.visible[i];
                    var node = document.createElement('div');
                    node.className = 'bui-tags__option';
                    node.id = ui.listId + '-o' + i;
                    node.setAttribute('role', 'option');
                    node.setAttribute('data-index', String(i));
                    node.setAttribute('aria-selected', 'false');
                    node.setAttribute('aria-setsize', String(suggest.visible.length));
                    node.setAttribute('aria-posinset', String(i + 1));
                    if (rec.disabled) node.setAttribute('aria-disabled', 'true');
                    node.textContent = rec.label;
                    fragment.appendChild(node);
                    suggest.nodes.push(node);
                }
                suggest.rendered = limit;
                ui.listbox.appendChild(fragment);
            }

            function renderSuggestions() {
                if (!ui || !ui.panel) return;
                ui.listbox.textContent = '';
                suggest.nodes = [];
                suggest.rendered = 0;
                appendUpTo(CHUNK);
                ui.listbox.hidden = suggest.visible.length === 0;
                renderSuggestionMessage();
                suggest.active = -1;
                ui.input.removeAttribute('aria-activedescendant');
            }

            function enabledFrom(start, step) {
                for (var i = start; i >= 0 && i < suggest.visible.length; i += step) if (!suggest.visible[i].disabled) return i;
                return -1;
            }

            function setActive(index, scroll) {
                if (!ui || !ui.panel) return;
                var previous = ui.listbox.querySelector('.bui-tags__option.is-active');
                if (previous) previous.classList.remove('is-active');
                if (index >= suggest.rendered) appendUpTo(index + 1 + CHUNK);
                suggest.active = index;
                var node = index >= 0 ? suggest.nodes[index] : null;
                if (node) {
                    node.classList.add('is-active');
                    ui.input.setAttribute('aria-activedescendant', node.id);
                    if (scroll) {
                        var list = ui.listbox;
                        if (node.offsetTop < list.scrollTop) list.scrollTop = node.offsetTop;
                        else if (node.offsetTop + node.offsetHeight > list.scrollTop + list.clientHeight) list.scrollTop = node.offsetTop + node.offsetHeight - list.clientHeight;
                    }
                } else {
                    ui.input.removeAttribute('aria-activedescendant');
                }
            }

            function moveActive(step) {
                var from = suggest.active < 0 ? (step > 0 ? -1 : suggest.visible.length) : suggest.active;
                var next = enabledFrom(from + step, step);
                if (next < 0) { if (remote) remoteMore(); return; }
                ui.panel.classList.add('is-keyboard');
                setActive(next, true);
                if (remote && next >= suggest.visible.length - 2) remoteMore();
            }

            function announceSuggestions() {
                if (!isOpen()) return;
                var n = suggest.visible.length;
                announce(suggest.loading ? tagsText('common.loading', 'Loading...')
                    : n === 0 ? tagsText('common.noResults', 'No results found')
                    : tagsText('select.results', n === 1 ? '{count} result available' : '{count} results available', { count: n }));
            }

            function chooseSuggestion(index) {
                var rec = suggest.visible[index];
                if (!rec || rec.disabled || isDisabled() || isReadonly()) return;
                var before = signature();
                var result = addOne({ value: rec.value, label: rec.label }, 'user', false);
                if (result.ok) { ui.input.value = ''; suggest.query = ''; }
                commit('user', before);
                if (result.ok) {
                    filterSuggestions();
                    renderSuggestions();
                    setActive(Math.min(index, suggest.visible.length - 1) >= 0 ? enabledFrom(Math.min(index, suggest.visible.length - 1), 1) : -1, true);
                    if (suggest.active < 0) setActive(enabledFrom(0, 1), true);
                    if (controller && controller.isOpen()) controller.update();
                    if (remote && !suggest.visible.length && suggest.hasMore) remoteMore();
                }
                ui.input.focus();
            }

            function onQueryChange(text) {
                suggest.query = text;
                if (text.trim().length < options.minChars) { closeSuggestions('input'); return; }
                if (!isOpen()) { if (!openSuggestions('input')) return; }
                ctx.trigger('search', { query: text, source: 'user' });
                if (remote) {
                    window.clearTimeout(timers.search);
                    abortRemote();
                    suggest.loading = true;
                    renderSuggestionMessage();
                    timers.search = window.setTimeout(function () { remoteLoad(true); }, options.debounce);
                } else {
                    filterSuggestions();
                    renderSuggestions();
                    setActive(enabledFrom(0, 1), true);
                    controller.update();
                    announceSuggestions();
                }
            }

            function openSuggestions(source) {
                if (destroyed || !ui || !ui.panel || isDisabled() || isReadonly() || !controller) return false;
                if (controller.isOpen()) return true;
                if (!remote) { filterSuggestions(); renderSuggestions(); }
                else { filterSuggestions(); renderSuggestions(); }
                return controller.open(source);
            }

            function closeSuggestions(source) {
                if (!controller || !controller.isOpen()) return false;
                return controller.close(source);
            }

            function onOpened() {
                if (!ui) return;
                ui.panel.style.minInlineSize = ui.control.getBoundingClientRect().width + 'px';
                setActive(enabledFrom(0, 1), true);
                announceSuggestions();
                if (remote && !suggest.loaded && !suggest.loading) remoteLoad(true);
                else if (remote && suggest.loaded) remoteFill();
            }

            function onClosed() {
                window.clearTimeout(timers.search);
                if (ui && ui.panel) ui.panel.classList.remove('is-keyboard');
                if (remote) { abortRemote(); suggest.loaded = false; suggest.items = []; suggest.visible = []; suggest.page = 0; suggest.hasMore = false; suggest.error = false; }
                if (ui && ui.panel) setActive(-1, false);
            }

            /* ---- remote suggestions (the same request and response as Select) ---- */

            function abortRemote() {
                suggest.token += 1;
                if (suggest.controller) { try { suggest.controller.abort(); } catch (e) { /* already done */ } suggest.controller = null; }
                suggest.loading = false;
            }
            function remoteCanLoadMore() { return remote && suggest.hasMore && !suggest.loading && !suggest.error; }
            function remoteMore() { if (remoteCanLoadMore()) remoteLoad(false); }
            function remoteFill() {
                if (!ui || !isOpen() || options.loadMore !== 'scroll' || !remoteCanLoadMore()) return;
                if (ui.listbox.scrollHeight <= ui.listbox.clientHeight + 4 && suggest.chain < 5) { suggest.chain += 1; remoteLoad(false); }
            }

            function remoteLoad(reset) {
                if (!remote || destroyed) return;
                if (reset) {
                    abortRemote();
                    suggest.page = 0; suggest.total = null; suggest.hasMore = false; suggest.error = false; suggest.loaded = false; suggest.chain = 0;
                    suggest.items = []; suggest.visible = [];
                    if (ui) renderSuggestions();
                } else if (suggest.loading || !suggest.hasMore) {
                    return;
                }
                var page = suggest.page + 1;
                var url;
                try {
                    url = new URL(options.url, document.baseURI);
                    url.searchParams.set('page', String(page));
                    url.searchParams.set('perPage', String(options.perPage));
                    if (suggest.query.trim()) url.searchParams.set('search', suggest.query.trim());
                } catch (e) {
                    log2.error('The url "' + options.url + '" is not valid.');
                    suggest.error = true; suggest.loading = false; suggest.loaded = true;
                    renderSuggestionMessage();
                    return;
                }
                var token = ++suggest.token;
                var request = typeof AbortController === 'function' ? new AbortController() : null;
                suggest.controller = request;
                suggest.loading = true;
                suggest.error = false;
                renderSuggestionMessage();
                if (isOpen()) { controller.update(); announce(tagsText('common.loading', 'Loading...')); }

                window.fetch(url.toString(), { headers: { Accept: 'application/json' }, signal: request ? request.signal : undefined })
                    .then(function (response) {
                        if (!response.ok) throw new Error('HTTP ' + response.status);
                        return response.json();
                    })
                    .then(function (data) {
                        if (token !== suggest.token || destroyed) return;
                        if (!data || !Array.isArray(data.items)) throw new Error('The response must be { items: [{ value, label }], total }.');
                        var known = {};
                        suggest.items.forEach(function (rec) { known[rec.value] = true; });
                        var added = 0;
                        data.items.forEach(function (raw) {
                            if (!raw || (typeof raw.value !== 'string' && typeof raw.value !== 'number') || (typeof raw.label !== 'string' && typeof raw.label !== 'number')) {
                                log2.warn('An item was skipped: each item needs a value and a label.');
                                return;
                            }
                            var value = String(raw.value);
                            if (known[value]) return;
                            known[value] = true;
                            var label = String(raw.label);
                            suggest.items.push({ value: value, label: label, disabled: raw.disabled === true, norm: tagsNorm(label) });
                            added += 1;
                        });
                        suggest.page = page;
                        suggest.loaded = true;
                        suggest.loading = false;
                        suggest.controller = null;
                        suggest.total = typeof data.total === 'number' && isFinite(data.total) ? data.total : null;
                        suggest.hasMore = added > 0 && (suggest.total !== null ? suggest.items.length < suggest.total : data.items.length >= options.perPage);
                        var keep = suggest.active;
                        var scrollTop = ui ? ui.listbox.scrollTop : 0;
                        filterSuggestions();
                        if (ui) {
                            renderSuggestions();
                            ui.listbox.scrollTop = scrollTop;
                            if (page === 1) setActive(enabledFrom(0, 1), true); else if (keep >= 0) setActive(keep, false);
                            if (isOpen()) { controller.update(); announceSuggestions(); }
                            remoteFill();
                        }
                    })
                    .catch(function (error) {
                        if (token !== suggest.token || destroyed) return;
                        if (error && error.name === 'AbortError') return;
                        log2.warn('Loading the suggestions failed: ' + (error && error.message ? error.message : error));
                        suggest.loading = false;
                        suggest.controller = null;
                        suggest.error = true;
                        suggest.loaded = true;
                        if (ui) { renderSuggestionMessage(); if (isOpen()) { controller.update(); announce(tagsText('select.loadError', 'The options could not be loaded.')); } }
                    });
            }

            /* ---- building and tearing down ---- */

            function labelling(input) {
                var labels = el.labels ? Array.from(el.labels) : [];
                if (labels.length) {
                    var ids = labels.map(function (label) {
                        if (!label.id) { label.id = uid('bui-tags-label'); restore.labelIds.push(label); }
                        return label.id;
                    });
                    input.setAttribute('aria-labelledby', ids.join(' '));
                } else if (el.getAttribute('aria-labelledby')) {
                    input.setAttribute('aria-labelledby', el.getAttribute('aria-labelledby'));
                } else if (el.getAttribute('aria-label')) {
                    input.setAttribute('aria-label', el.getAttribute('aria-label'));
                } else {
                    log2.warn('The tags input has no accessible name: add a <label for>, aria-label or aria-labelledby.');
                }
                var described = (el.getAttribute('aria-describedby') || '') + ' ' + ui.message.id;
                input.setAttribute('aria-describedby', described.trim());
            }

            function build() {
                remote = !!options.url;
                hasSuggestions = remote || Array.isArray(options.suggestions);
                if (hasSuggestions && typeof BUI.floating !== 'function') { log2.warn('Suggestions need BUI.floating (an up to date baset-ui.js). They are off.'); hasSuggestions = false; remote = false; }
                var wrapper = document.createElement('div');
                wrapper.className = 'bui-tags' + (options.size !== 'md' ? ' bui-tags--' + options.size : '');
                var control = document.createElement('div');
                control.className = 'bui-tags__control';
                var list = document.createElement('div');
                list.className = 'bui-tags__list';
                list.setAttribute('role', 'list');
                var input = document.createElement('input');
                input.type = 'text';
                input.className = 'bui-tags__input';
                input.setAttribute('autocomplete', 'off');
                input.setAttribute('autocapitalize', 'off');
                input.setAttribute('spellcheck', 'false');
                input.setAttribute('enterkeyhint', 'enter');
                var listId = uid('bui-tags-list');
                if (hasSuggestions) {
                    input.setAttribute('role', 'combobox');
                    input.setAttribute('aria-autocomplete', 'list');
                    input.setAttribute('aria-haspopup', 'listbox');
                    input.setAttribute('aria-controls', listId);
                    input.setAttribute('aria-expanded', 'false');
                }
                control.appendChild(list);
                control.appendChild(input);
                var message = document.createElement('div');
                message.className = 'bui-tags__message';
                message.id = uid('bui-tags-message');
                message.hidden = true;
                var status = document.createElement('span');
                status.className = 'bui-visually-hidden';
                status.setAttribute('role', 'status');
                status.setAttribute('aria-live', 'polite');
                status.setAttribute('aria-atomic', 'true');

                el.parentNode.insertBefore(wrapper, el);
                wrapper.appendChild(el);
                wrapper.appendChild(control);
                wrapper.appendChild(message);
                wrapper.appendChild(status);
                ui = { wrapper: wrapper, control: control, list: list, input: input, message: message, status: status, listId: listId, panel: null, listbox: null, sMessage: null, off: [] };

                if (hasSuggestions) {
                    var panel = document.createElement('div');
                    panel.className = 'bui-tags__panel' + (options.size !== 'md' ? ' bui-tags__panel--' + options.size : '');
                    var listbox = document.createElement('div');
                    listbox.className = 'bui-tags__listbox';
                    listbox.id = listId;
                    listbox.setAttribute('role', 'listbox');
                    listbox.setAttribute('aria-label', tagsText('tags.suggestions', 'Suggestions'));
                    var sMessage = document.createElement('div');
                    sMessage.className = 'bui-tags__panel-message';
                    sMessage.hidden = true;
                    panel.appendChild(listbox);
                    panel.appendChild(sMessage);
                    wrapper.appendChild(panel);
                    ui.panel = panel; ui.listbox = listbox; ui.sMessage = sMessage;
                    suggest.items = remote ? [] : suggestionRecords();
                    controller = BUI.floating({
                        trigger: control,
                        control: input,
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
                        fire: function (name, d, cancelable) {
                            var result = ctx.trigger(name, d, { cancelable: cancelable });
                            if (name === 'close') onClosed();
                            return result;
                        },
                        onOpened: onOpened
                    });
                }
                labelling(input);
                wireUi();
            }

            function wireUi() {
                var u = ui;
                var off = u.off;
                off.push(listen(u.input, 'keydown', onKeydown));
                off.push(listen(u.list, 'keydown', onKeydown));
                off.push(listen(u.input, 'input', onInput));
                off.push(listen(u.input, 'paste', onPaste));
                off.push(listen(u.input, 'focus', function () { focusedTag = -1; }));
                off.push(listen(u.input, 'blur', function () {
                    window.setTimeout(function () {
                        if (!ui || destroyed) return;
                        var active = document.activeElement;
                        var inside = active && (u.control.contains(active) || (u.panel && u.panel.contains(active)));
                        if (inside) return;
                        if (isOpen()) closeSuggestions('blur');
                        if (addsOn('blur') && u.input.value.trim() && !isReadonly() && !isDisabled()) commitText('user');
                    }, 0);
                }));
                off.push(listen(u.list, 'focusin', function (e) { var i = nodeIndex(e.target); if (i > -1) focusedTag = i; }));
                off.push(listen(u.control, 'mousedown', function (e) {
                    if (e.target === u.input || (e.target.closest && e.target.closest('.bui-tags__tag'))) return;
                    e.preventDefault();
                }));
                off.push(listen(u.control, 'click', function (e) {
                    var remove = e.target.closest ? e.target.closest('.bui-tags__tag-remove') : null;
                    if (remove && u.control.contains(remove)) {
                        e.stopPropagation();
                        if (!isDisabled() && !isReadonly()) { removeAt(Number(remove.getAttribute('data-index')), 'user'); u.input.focus(); }
                        return;
                    }
                    if (e.target.closest && e.target.closest('.bui-tags__tag')) return;
                    if (!isDisabled()) u.input.focus();
                }));
                if (u.panel) {
                    off.push(listen(u.panel, 'mousedown', function (e) { e.preventDefault(); }));
                    off.push(listen(u.panel, 'click', function (e) {
                        var action = e.target.closest ? e.target.closest('[data-action]') : null;
                        if (action) {
                            if (action.getAttribute('data-action') === 'retry') remoteLoad(suggest.page === 0);
                            else remoteMore();
                            return;
                        }
                        var option = e.target.closest ? e.target.closest('.bui-tags__option') : null;
                        if (option && u.listbox.contains(option)) chooseSuggestion(Number(option.getAttribute('data-index')));
                    }));
                    off.push(listen(u.panel, 'mousemove', function (e) {
                        var option = e.target.closest ? e.target.closest('.bui-tags__option') : null;
                        u.panel.classList.remove('is-keyboard');
                        if (!option || option.getAttribute('aria-disabled') === 'true') return;
                        var index = Number(option.getAttribute('data-index'));
                        if (index !== suggest.active) setActive(index, false);
                    }));
                    off.push(listen(u.listbox, 'scroll', function () {
                        var nearEnd = u.listbox.scrollTop + u.listbox.clientHeight >= u.listbox.scrollHeight - 200;
                        if (nearEnd && suggest.rendered < suggest.visible.length) appendUpTo(suggest.rendered + CHUNK);
                        if (!remote || options.loadMore !== 'scroll') return;
                        if (u.listbox.scrollTop + u.listbox.clientHeight >= u.listbox.scrollHeight - 48) { suggest.chain = 0; remoteMore(); }
                    }, { passive: true }));
                    if (typeof window.ResizeObserver === 'function') {
                        resizeObserver = new window.ResizeObserver(function () {
                            if (isOpen()) { u.panel.style.minInlineSize = u.control.getBoundingClientRect().width + 'px'; controller.update(); }
                        });
                        resizeObserver.observe(u.control);
                    }
                }
            }

            function teardown() {
                ['search', 'announce'].forEach(function (name) { window.clearTimeout(timers[name]); });
                abortRemote();
                if (resizeObserver) { resizeObserver.disconnect(); resizeObserver = null; }
                if (controller) { controller.destroy(); controller = null; }
                if (ui) {
                    ui.off.forEach(function (fn) { fn(); });
                    hiddenInputs.splice(0).forEach(function (input) { if (input.parentNode) input.parentNode.removeChild(input); });
                    if (ui.wrapper.parentNode) {
                        ui.wrapper.parentNode.insertBefore(el, ui.wrapper);
                        ui.wrapper.parentNode.removeChild(ui.wrapper);
                    }
                    ui = null;
                }
                restore.labelIds.splice(0).forEach(function (label) { if (label.id.indexOf('bui-tags-label') === 0) label.removeAttribute('id'); });
            }

            /* ---- reacting to the native element ---- */

            function refreshFromNative() {
                if (destroyed || !ui) return;
                readNative();
                writeNative();
                renderTags();
                syncState();
                if (isOpen()) { filterSuggestions(); renderSuggestions(); setActive(enabledFrom(0, 1), true); controller.update(); }
            }

            function init() {
                restore = {
                    className: el.getAttribute('class'), tabindex: el.getAttribute('tabindex'), ariaHidden: el.getAttribute('aria-hidden'), name: el.getAttribute('name'),
                    labelIds: [], arrayName: ''
                };
                if (options.submit === 'array') {
                    if (!restore.name) { log2.warn('submit: "array" needs a name on the input. The value is submitted as one field instead.'); options.submit = 'csv'; }
                    else restore.arrayName = /\[\]$/.test(restore.name) ? restore.name : restore.name + '[]';
                }
                el.classList.add('bui-tags__native');
                el.setAttribute('tabindex', '-1');
                el.setAttribute('aria-hidden', 'true');
                if (options.submit === 'array') el.removeAttribute('name');
                build();
                readNative();
                writeNative();
                renderTags();
                syncState();
                renderTexts();

                cleanups.push(listen(el, 'focus', function () { if (ui && !isDisabled()) ui.input.focus(); }));
                cleanups.push(listen(el, 'change', function () { if (!ownChange) refreshFromNative(); }));
                cleanups.push(listen(el, 'invalid', function () { if (ui) ui.input.focus(); }));
                var form = el.form;
                if (form) {
                    cleanups.push(listen(form, 'reset', function () {
                        window.setTimeout(function () {
                            if (destroyed || !ui) return;
                            ui.input.value = '';
                            suggest.query = '';
                            setError('');
                            refreshFromNative();
                        }, 0);
                    }));
                }
                cleanups.push(listen(document.documentElement, 'bui:locale:change', function () { renderTexts(); if (isOpen()) renderSuggestions(); }));
                if (typeof window.MutationObserver === 'function') {
                    observer = new window.MutationObserver(function () { syncState(); });
                    observer.observe(el, { attributes: true, attributeFilter: ['disabled', 'readonly', 'class', 'aria-invalid', 'required'] });
                }
            }

            /* ---- public methods ---- */

            function toList(input) {
                if (input === null || input === undefined || input === '') return [];
                if (typeof input === 'string') return splitText(input).map(function (t) { return t.trim(); }).filter(Boolean);
                return Array.isArray(input) ? input : [input];
            }

            api = {
                getValue: function () { return valueList(); },
                setValue: function (input) {
                    if (destroyed) return api;
                    var before = signature();
                    tags = [];
                    silent = true;
                    try {
                        toList(input).forEach(function (raw) {
                            var result = addOne(raw, 'api', true);
                            if (!result.ok && result.reason !== 'empty') log2.warn('setValue(): "' + (asRecord(raw) || { value: raw }).value + '" was skipped: ' + result.message);
                        });
                    } finally { silent = false; }
                    setError('');
                    commit('api', before);
                    return api;
                },
                add: function (input) {
                    if (destroyed || !ui) return false;
                    var list = toList(input);
                    if (!list.length) return false;
                    return addMany(list, 'api') > 0;
                },
                remove: function (target) {
                    if (destroyed || !ui) return false;
                    var index = typeof target === 'number' ? target : indexOfValue(target !== null && typeof target === 'object' ? target.value : target);
                    if (index < 0 || index >= tags.length) { log2.warn('remove(): there is no such tag.'); return false; }
                    return removeAt(index, 'api');
                },
                clear: function () {
                    if (destroyed || !ui || !tags.length) return api;
                    var before = signature();
                    tags = [];
                    setError('');
                    announce(tagsText('tags.cleared', 'All tags removed'));
                    commit('api', before);
                    return api;
                },
                /* Checks the tags again against the rules: marks the ones that fail and reports whether the field is valid. */
                validate: function () {
                    if (destroyed || !ui) return false;
                    var before = signature();
                    var ok = true;
                    tags.forEach(function (rec) {
                        var result = evaluate(rec.value, rec);
                        if (!result.ok) { rec.invalid = true; rec.message = result.message; ok = false; emit('invalid', { value: rec.value, reason: result.reason, message: result.message, kept: true, source: 'api' }); }
                        else { rec.invalid = false; rec.message = ''; }
                    });
                    if (el.required && valueList().length === 0) {
                        ok = false;
                        emit('invalid', { value: '', reason: 'required', message: '', kept: false, source: 'api' });
                    }
                    commit('api', before);
                    return ok;
                },
                refresh: function () { if (!destroyed) refreshFromNative(); return api; },
                update: function (partial) {
                    if (destroyed) return api;
                    var next = {};
                    Object.keys(options).forEach(function (k) { next[k] = options[k]; });
                    if (partial && typeof partial === 'object') {
                        Object.keys(partial).forEach(function (k) {
                            if (TAGS_KEYS.indexOf(k) === -1) { log2.warn('update(): unknown option "' + k + '". Known: ' + TAGS_KEYS.join(', ') + '.'); return; }
                            next[k] = partial[k];
                        });
                    }
                    normalize(next);
                    var hadFocus = !!(ui && ui.wrapper.contains(document.activeElement));
                    var text = ui ? ui.input.value : '';
                    var keep = tags.slice();
                    var keepArrayName = restore.arrayName;
                    teardown();
                    Object.keys(next).forEach(function (k) { options[k] = next[k]; });
                    restore.labelIds = [];
                    if (options.submit === 'array' && restore.name) { restore.arrayName = /\[\]$/.test(restore.name) ? restore.name : restore.name + '[]'; el.removeAttribute('name'); }
                    else { restore.arrayName = ''; if (restore.name !== null && keepArrayName) el.setAttribute('name', restore.name); }
                    build();
                    tags = keep;
                    ui.input.value = text;
                    writeNative();
                    renderTags();
                    syncState();
                    renderTexts();
                    if (hadFocus) ui.input.focus();
                    return api;
                },
                destroy: function () {
                    if (destroyed) return;
                    destroyed = true;
                    if (observer) { observer.disconnect(); observer = null; }
                    cleanups.splice(0).forEach(function (off) { off(); });
                    el.setCustomValidity('');
                    teardown();
                    el.classList.remove('bui-tags__native');
                    if (restore.className === null || restore.className === '') el.removeAttribute('class');
                    else el.setAttribute('class', restore.className);
                    if (restore.tabindex === null) el.removeAttribute('tabindex'); else el.setAttribute('tabindex', restore.tabindex);
                    if (restore.ariaHidden === null) el.removeAttribute('aria-hidden'); else el.setAttribute('aria-hidden', restore.ariaHidden);
                    if (restore.name !== null) el.setAttribute('name', restore.name);
                }
            };

            init();
            return api;
        }
    });
})(window, document);
