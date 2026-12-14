/*!
 * Baset-UI - Extension: Rich Text Editor
 * Version: 0.0.0-foundation
 *
 * Task 28. Load after baset-ui.js, with assets/css/extensions/baset-ui-richtext.css linked. It registers the "richtext" component with the
 * public BUI.register() only (BUI.richText is the same function). The link dialog uses BUI.dialog. No library and no document.execCommand.
 * Usage: <textarea name="body" data-bui-richtext></textarea>  or  BUI.richText('#body', { maxLength: 500 }).
 *
 * SECURITY MODEL (the whole point of the structure below)
 *   1. Untrusted HTML (textarea value, setHTML, paste) is parsed with DOMParser, which gives an inert document: nothing runs or loads.
 *   2. parse() reads it into a plain MODEL: blocks of text runs with a closed set of types and marks. Source nodes are never copied.
 *   3. build() creates the output from that model with createElement and textContent only. The only attribute that carries source data
 *      is a[href], and it passes safeHref() in both parse() and build().
 *   So no element or attribute outside the allowlist can exist in the editor or in the output, whatever the input was.
 *   This is a client side filter: a server that stores the HTML must sanitize it again.
 */
(function (window, document) {
    'use strict';

    var BUI = window.BUI;
    if (!BUI || typeof BUI.register !== 'function') {
        if (window.console) console.warn('[BUI] Rich Text: load baset-ui.js before baset-ui-richtext.js.');
        return;
    }
    var locale = BUI.locale;
    var uid = BUI.utils.uid;

    var HTML_NS = 'http://www.w3.org/1999/xhtml';
    var MAX_PASTE = 500000;   /* characters of clipboard HTML; above this only the plain text is used */
    var MAX_DEPTH = 80;       /* deeper source trees keep their text only */
    var MAX_HISTORY = 100;

    /* ---------------------------------------------------------------- */
    /* Safe DOM readers: a <form> in pasted HTML can shadow node          */
    /* properties with named controls (DOM clobbering), so the parser     */
    /* reads through the prototype getters.                               */
    /* ---------------------------------------------------------------- */
    function protoGet(proto, name) { return Object.getOwnPropertyDescriptor(proto, name).get; }
    var getType = protoGet(window.Node.prototype, 'nodeType');
    var getName = protoGet(window.Node.prototype, 'nodeName');
    var getKids = protoGet(window.Node.prototype, 'childNodes');
    var getValue = protoGet(window.Node.prototype, 'nodeValue');
    var getText = protoGet(window.Node.prototype, 'textContent');
    var getNs = protoGet(window.Element.prototype, 'namespaceURI');
    function attr(el, name) { return window.Element.prototype.getAttribute.call(el, name); }
    function css(style, prop) {
        var m = new RegExp('(?:^|;)\\s*' + prop + '\\s*:\\s*([^;]+)', 'i').exec(style);
        return m ? m[1].trim().toLowerCase() : '';
    }

    var DROP = /^(SCRIPT|STYLE|TEMPLATE|IFRAME|FRAME|FRAMESET|OBJECT|EMBED|APPLET|SVG|MATH|NOSCRIPT|NOEMBED|NOFRAMES|TEXTAREA|SELECT|OPTION|INPUT|BUTTON|TITLE|HEAD|META|LINK|BASE|XMP|PLAINTEXT|VIDEO|AUDIO|CANVAS|IMG|PICTURE|SOURCE|TRACK|MAP|AREA|PORTAL)$/;
    var BLOCK = /^(P|DIV|H[1-6]|BLOCKQUOTE|PRE|LI|TR|SECTION|ARTICLE|HEADER|FOOTER|NAV|ASIDE|MAIN|FIGURE|FIGCAPTION|DL|DT|DD|TABLE|THEAD|TBODY|TFOOT|CAPTION|HR|CENTER|ADDRESS|FORM|FIELDSET|DETAILS|SUMMARY)$/;
    var MARKS = { STRONG: 'b', B: 'b', EM: 'i', I: 'i', U: 'u', INS: 'u', S: 's', STRIKE: 's', DEL: 's', CODE: 'c', TT: 'c', KBD: 'c', SAMP: 'c' };
    var MARK_ORDER = 'biusc';
    var MARK_TAG = { b: 'strong', i: 'em', u: 'u', s: 's', c: 'code' };

    function safeHref(value) {
        if (typeof value !== 'string') return '';
        var href = value.replace(/[\u0000-\u001f\u007f-\u009f]/g, '').trim();
        if (!href || href.length > 2048) return '';
        var scheme = /^([a-z][a-z0-9+.\-]*):/i.exec(href.replace(/\s/g, ''));
        if (scheme && !/^(https?|mailto|tel)$/i.test(scheme[1])) return '';
        try {
            if (!/^(https?|mailto|tel):$/.test(new window.URL(href, 'https://base.invalid/').protocol)) return '';
        } catch (e) { return ''; }
        return href;
    }

    function addMark(marks, m) {
        if (marks.indexOf(m) > -1) return marks;
        return MARK_ORDER.split('').filter(function (x) { return x === m || marks.indexOf(x) > -1; }).join('');
    }

    /* ---------------------------------------------------------------- */
    /* parse(): DOM -> model. own = the editor's own canonical DOM.      */
    /* ---------------------------------------------------------------- */
    function parse(root, own) {
        var blocks = [];
        var cur = null;

        function open(d) {
            cur = { type: d.type, list: d.list || '', level: d.level || 0, align: d.align || '', runs: [] };
            blocks.push(cur);
        }
        function push(s, st) {
            if (!cur) {
                if (st.block.type !== 'pre' && !/[^ \t\r\n\f]/.test(s)) return;
                open(st.block);
            }
            var pre = cur.type === 'pre';
            cur.runs.push({ s: s, m: pre ? '' : st.marks, href: pre ? '' : st.href });
        }
        function walk(node, st, depth) {
            var type = getType.call(node);
            if (type === 3) {
                var s = getValue.call(node);
                if (st.block.type === 'pre') s = s.replace(/\r\n?/g, '\n');
                else s = s.replace(own ? /[\t\r\n\f]/g : /[ \t\r\n\f]+/g, ' ');
                if (s) push(s, st);
                return;
            }
            if (type !== 1 || getNs.call(node) !== HTML_NS) return;
            var name = getName.call(node).toUpperCase();
            if (DROP.test(name)) return;
            var style = attr(node, 'style') || '';
            /* Hidden page content and Word's generated bullet characters. */
            if (!own && /display\s*:\s*none|mso-list\s*:\s*ignore/i.test(style)) return;
            if (depth > MAX_DEPTH) { push(getText.call(node), st); return; }
            if (name === 'BR') {
                if (!cur) open(st.block);
                cur.runs.push({ s: '\n', m: '', href: '' });
                return;
            }
            var kids = getKids.call(node);
            var i;
            var next = { block: st.block, marks: st.marks, href: st.href };

            if (name === 'UL' || name === 'OL') {
                cur = null;
                var level = st.block.type === 'li' ? st.block.level + 1 : 0;
                next.block = { type: 'li', list: name.toLowerCase(), level: Math.min(level, 5), align: st.block.align };
                for (i = 0; i < kids.length; i++) walk(kids[i], next, depth + 1);
                cur = null;
                return;
            }
            if (BLOCK.test(name)) {
                var align = own ? attr(node, 'data-bui-align') : (attr(node, 'data-bui-align') || css(style, 'text-align') || (attr(node, 'align') || '').toLowerCase());
                if (align !== 'center' && align !== 'end') align = st.block.align;
                var b = { type: st.block.type, list: st.block.list, level: st.block.level, align: align };
                var word = /mso-list\s*:\s*l\d+\s+level(\d+)/i.exec(style);
                if (/^H[1-6]$/.test(name)) b.type = 'h' + Math.min(4, Math.max(2, Number(name.charAt(1))));
                else if (name === 'BLOCKQUOTE') b.type = 'blockquote';
                else if (name === 'PRE') b.type = 'pre';
                else if (name === 'LI' && b.type !== 'li') { b.type = 'li'; b.list = 'ul'; }
                else if (word && !own) {
                    b.type = 'li';
                    b.level = Math.min(Number(word[1]) - 1, 5);
                    b.list = wordOrdered(node) ? 'ol' : 'ul';
                }
                next.block = b;
                cur = null;
                /* The editor's own blocks exist even when a native edit left them empty. */
                if (own && /^(P|H[2-4]|BLOCKQUOTE|PRE|LI)$/.test(name)) open(b);
                for (i = 0; i < kids.length; i++) walk(kids[i], next, depth + 1);
                cur = null;
                return;
            }
            if (name === 'TD' || name === 'TH') {
                for (i = 0; i < kids.length; i++) walk(kids[i], next, depth + 1);
                if (cur) push(' ', next);
                return;
            }
            var mark = MARKS[name];
            var weight = css(style, 'font-weight');
            /* Google Docs wraps the whole clipboard in <b style="font-weight:normal">. */
            if (mark && !(mark === 'b' && /^(normal|[1-5]00)$/.test(weight))) next.marks = addMark(next.marks, mark);
            if (!own) {
                var deco = css(style, 'text-decoration') + ' ' + css(style, 'text-decoration-line');
                if (/^(bold|bolder|[6-9]00)/.test(weight)) next.marks = addMark(next.marks, 'b');
                if (css(style, 'font-style') === 'italic') next.marks = addMark(next.marks, 'i');
                if (deco.indexOf('underline') > -1 && !next.href) next.marks = addMark(next.marks, 'u');
                if (deco.indexOf('line-through') > -1) next.marks = addMark(next.marks, 's');
            }
            if (name === 'A') next.href = safeHref(attr(node, 'href'));
            for (i = 0; i < kids.length; i++) walk(kids[i], next, depth + 1);
        }

        var start = { block: { type: 'p', list: '', level: 0, align: '' }, marks: '', href: '' };
        var top = getKids.call(root);
        for (var i = 0; i < top.length; i++) walk(top[i], start, 0);
        return tidy(blocks, own);
    }

    /* Word marks numbered list paragraphs only through the text of the ignored marker span. */
    function wordOrdered(node) {
        var spans = window.Element.prototype.getElementsByTagName.call(node, 'span');
        for (var i = 0; i < spans.length; i++) {
            if (/mso-list\s*:\s*ignore/i.test(attr(spans[i], 'style') || '')) {
                return /^\s*\(?[0-9a-z\u0660-\u0669]{1,3}[.)]/i.test(getText.call(spans[i]));
            }
        }
        return false;
    }

    function len(runs) { var n = 0; for (var i = 0; i < runs.length; i++) n += runs[i].s.length; return n; }

    function slice(runs, a, b) {
        var out = [], at = 0;
        for (var i = 0; i < runs.length; i++) {
            var r = runs[i], from = Math.max(a - at, 0), to = Math.min(b - at, r.s.length);
            if (to > from) out.push({ s: r.s.slice(from, to), m: r.m, href: r.href });
            at += r.s.length;
        }
        return out;
    }

    function newBlock(type, runs, like) {
        return { type: type, list: like && type === 'li' ? like.list : '', level: like && type === 'li' ? like.level : 0, align: like ? like.align : '', runs: runs || [] };
    }

    function tidy(blocks, own) {
        return blocks.filter(function (b) {
            var n = len(b.runs);
            if (!n) return own;                       /* external input: blocks with nothing at all are dropped */
            var text = b.runs.map(function (r) { return r.s; }).join('');
            if (b.type === 'pre' && !own) {
                var lead = /^\n*/.exec(text)[0].length;
                b.runs = slice(b.runs, lead, n - /\n*$/.exec(text)[0].length);
                return true;
            }
            if (own) {                                /* the last <br> of the editor's DOM is the caret filler */
                if (text.charAt(n - 1) === '\n') b.runs = slice(b.runs, 0, n - 1);
                return true;
            }
            var prev = '';                            /* one space across formatting boundaries */
            b.runs.forEach(function (r) {
                if (prev === ' ' || prev === '\n') r.s = r.s.replace(/^ +/, '');
                if (r.s) prev = r.s.charAt(r.s.length - 1);
            });
            b.runs = b.runs.filter(function (r) { return r.s; });
            n = len(b.runs);
            text = b.runs.map(function (r) { return r.s; }).join('');
            var head = /^ */.exec(text)[0].length;
            var tail = /[ \n]*$/.exec(text)[0].length;
            b.runs = slice(b.runs, head, n - tail);   /* an intentionally blank line stays as an empty block */
            return true;
        });
    }

    /* ---------------------------------------------------------------- */
    /* build(): model -> DOM. live = the editor, otherwise output.       */
    /* ---------------------------------------------------------------- */
    function appendRun(parent, doc, run, text) {
        var chain = [];
        var href = safeHref(run.href);
        if (href) chain.push({ tag: 'a', href: href });
        for (var i = 0; i < run.m.length; i++) if (MARK_TAG[run.m.charAt(i)]) chain.push({ tag: MARK_TAG[run.m.charAt(i)] });
        var at = parent;
        chain.forEach(function (c) {
            var last = at.lastChild;
            if (last && last.nodeType === 1 && last.localName === c.tag && (c.tag !== 'a' || last.getAttribute('href') === c.href)) { at = last; return; }
            var el = doc.createElement(c.tag);
            if (c.href) { el.setAttribute('href', c.href); el.setAttribute('rel', 'noopener noreferrer'); }
            at.appendChild(el);
            at = el;
        });
        if (text === null) at.appendChild(doc.createElement('br'));
        else at.appendChild(doc.createTextNode(text));
    }

    function fill(el, doc, block, live) {
        var total = len(block.runs), at = 0, prev = '';
        block.runs.forEach(function (run) {
            if (block.type === 'pre') { appendRun(el, doc, run, run.s); at += run.s.length; return; }
            run.s.split('\n').forEach(function (part, i) {
                if (i) { appendRun(el, doc, run, null); at += 1; prev = '\n'; }
                if (!part) return;
                var text = part;
                if (!live) {   /* keep typed spaces visible without white-space: pre-wrap */
                    text = text.replace(/ {2}/g, ' \u00a0');
                    if (at === 0 || prev === '\n') text = text.replace(/^ /, '\u00a0');
                    if (at + part.length === total) text = text.replace(/ $/, '\u00a0');
                }
                appendRun(el, doc, run, text);
                at += part.length;
                prev = part.charAt(part.length - 1);
            });
        });
        var all = block.runs.map(function (r) { return r.s; }).join('');
        if (!total || (all.charAt(all.length - 1) === '\n' && (live || block.type !== 'pre'))) el.appendChild(doc.createElement('br'));
    }

    function build(blocks, doc, live) {
        var frag = doc.createDocumentFragment();
        var stack = [];
        blocks.forEach(function (b) {
            var tag = b.type === 'li' ? 'li' : (/^(h2|h3|h4|blockquote|pre)$/.test(b.type) ? b.type : 'p');
            var el = doc.createElement(tag);
            if (tag === 'pre') el.setAttribute('dir', 'ltr');
            else if (!live || len(b.runs)) el.setAttribute('dir', 'auto');
            if (b.align === 'center' || b.align === 'end') el.setAttribute('data-bui-align', b.align);
            fill(el, doc, b, live);
            if (tag !== 'li') { stack = []; frag.appendChild(el); return; }
            var level = Math.max(0, Math.min(b.level, stack.length));
            var type = b.list === 'ol' ? 'ol' : 'ul';
            stack.length = level + 1;
            if (!stack[level] || stack[level].localName !== type) {
                stack[level] = doc.createElement(type);
                if (level) stack[level - 1].lastChild.appendChild(stack[level]);
                else frag.appendChild(stack[level]);
            }
            stack[level].appendChild(el);
        });
        return frag;
    }

    var inert = null;
    function scratch() { return inert || (inert = document.implementation.createHTMLDocument('')); }

    function parseHTML(html) {
        return parse(new window.DOMParser().parseFromString(String(html), 'text/html').body, false);
    }
    function hasText(blocks) {
        return blocks.some(function (b) { return b.runs.some(function (r) { return /[^\s\u00a0\u200b]/.test(r.s); }); });
    }
    function serialize(blocks) {
        if (!hasText(blocks)) return '';
        var box = scratch().createElement('div');
        box.appendChild(build(blocks, scratch(), false));
        return box.innerHTML;
    }
    function plainText(blocks) { return blocks.map(function (b) { return b.runs.map(function (r) { return r.s; }).join(''); }).join('\n').replace(/\u00a0/g, ' '); }
    function textToBlocks(text) {
        return String(text).replace(/\r\n?/g, '\n').split('\n').map(function (line) {
            return newBlock('p', line ? [{ s: line, m: '', href: '' }] : []);
        });
    }
    function countOf(blocks) {
        var n = 0;
        blocks.forEach(function (b) { b.runs.forEach(function (r) { n += Array.from(r.s.replace(/\n/g, '')).length; }); });
        return n;
    }

    /* ---------------------------------------------------------------- */
    /* Texts                                                             */
    /* ---------------------------------------------------------------- */
    var EN = {
        label: 'Rich text editor', toolbar: 'Formatting', bold: 'Bold', italic: 'Italic', underline: 'Underline', strike: 'Strikethrough',
        code: 'Inline code', h2: 'Heading 2', h3: 'Heading 3', quote: 'Quote', codeBlock: 'Code block', ul: 'Bulleted list', ol: 'Numbered list',
        link: 'Link', clear: 'Clear formatting', alignStart: 'Align start', alignCenter: 'Align center', alignEnd: 'Align end', undo: 'Undo', redo: 'Redo',
        linkTitle: 'Link', linkUrl: 'Address (URL)', linkApply: 'Apply', linkRemove: 'Remove link', linkInvalid: 'Use an http, https, mailto, tel or relative address.',
        count: '{count} characters', countMax: '{count} of {max} characters', limit: 'Character limit reached.', tooLong: 'The text is longer than {max} characters.',
        on: '{name} on', off: '{name} off', pasted: 'Pasted.', filesIgnored: 'Images and files are not supported.', undone: 'Undone.', redone: 'Redone.'
    };
    function t(key, params) {
        if (locale.get()) return locale.t('richtext.' + key, params);
        return EN[key].replace(/\{(\w+)\}/g, function (m, n) { return params && params[n] !== undefined ? params[n] : m; });
    }
    function common(key, fallback) { return locale.get() ? locale.t('common.' + key) : fallback; }
    function num(n) {
        try { return new window.Intl.NumberFormat(locale.get() || document.documentElement.lang || 'en').format(n); } catch (e) { return String(n); }
    }

    function mk(tag, cls, attrs) {
        var el = document.createElement(tag);
        if (cls) el.className = cls;
        if (attrs) Object.keys(attrs).forEach(function (k) { el.setAttribute(k, attrs[k]); });
        return el;
    }
    function listen(target, type, handler, opts) {
        target.addEventListener(type, handler, opts);
        return function () { target.removeEventListener(type, handler, opts); };
    }

    /* name -> [text key, toggle button, shortcut shown in the title] */
    var TOOLS = {
        'bold': ['bold', true, 'Ctrl+B'], 'italic': ['italic', true, 'Ctrl+I'], 'underline': ['underline', true, 'Ctrl+U'],
        'strike': ['strike', true, 'Ctrl+Shift+X'], 'code': ['code', true, 'Ctrl+E'],
        'h2': ['h2', true, 'Ctrl+Alt+2'], 'h3': ['h3', true, 'Ctrl+Alt+3'], 'quote': ['quote', true, ''], 'code-block': ['codeBlock', true, ''],
        'ul': ['ul', true, 'Ctrl+Shift+8'], 'ol': ['ol', true, 'Ctrl+Shift+7'],
        'link': ['link', true, 'Ctrl+K'], 'clear': ['clear', false, 'Ctrl+\\'],
        'align-start': ['alignStart', true, ''], 'align-center': ['alignCenter', true, ''], 'align-end': ['alignEnd', true, ''],
        'undo': ['undo', false, 'Ctrl+Z'], 'redo': ['redo', false, 'Ctrl+Y']
    };
    var MARK_OF = { bold: 'b', italic: 'i', underline: 'u', strike: 's', code: 'c' };
    var BLOCK_OF = { h2: 'h2', h3: 'h3', quote: 'blockquote', 'code-block': 'pre' };
    var DEFAULTS = {
        toolbar: 'bold italic underline strike code | h2 h3 quote code-block | ul ol | link clear | align-start align-center align-end | undo redo',
        placeholder: '', maxLength: 0, counter: true, pastePlainText: false, label: ''
    };

    /* ---------------------------------------------------------------- */
    /* Component                                                         */
    /* ---------------------------------------------------------------- */
    function create(el, options, ctx) {
        var log = ctx.log;
        if (el.localName !== 'textarea') {
            log.error('The element must be a <textarea>. It was left unchanged.');
            return { destroy: function () {} };
        }
        var id = uid('bui-rt');
        var max = options.maxLength > 0 ? Math.floor(options.maxLength) : (el.maxLength > 0 ? el.maxLength : 0);
        var placeholder = options.placeholder || el.getAttribute('placeholder') || '';
        var offs = [];
        var destroyed = false, composing = false, forced = false;
        var sel = { a: { b: 0, o: 0 }, f: { b: 0, o: 0 } };
        var pending = null;          /* marks chosen with a collapsed caret, for the next typed text */
        var history = [], hi = -1, lastKind = '', lastTime = 0;
        var plainNext = false;
        var saved = { tabindex: el.getAttribute('tabindex'), hidden: el.getAttribute('aria-hidden'), cls: el.className };
        var linkDialog = null, linkInstance = null;

        var root = mk('div', 'bui-richtext');
        var bar = mk('div', 'bui-richtext__toolbar', { role: 'toolbar', 'aria-controls': id + '-editor' });
        var editor = mk('div', 'bui-richtext__editor bui-richtext-content', { id: id + '-editor', role: 'textbox', 'aria-multiline': 'true', spellcheck: 'true' });
        var footer = mk('div', 'bui-richtext__footer');
        var counter = mk('span', 'bui-richtext__count', { id: id + '-count' });
        var status = mk('span', 'bui-visually-hidden', { role: 'status' });
        footer.appendChild(counter); footer.appendChild(status);
        if (!options.counter) counter.hidden = true;
        else editor.setAttribute('aria-describedby', id + '-count');

        /* Toolbar */
        var buttons = [];
        String(options.toolbar).split('|').forEach(function (group) {
            var box = mk('div', 'bui-richtext__group');
            group.trim().split(/\s+/).forEach(function (name) {
                if (!name) return;
                if (!TOOLS.hasOwnProperty(name)) { log.warn('Unknown toolbar item "' + name + '".'); return; }
                var b = mk('button', 'bui-richtext__button', { type: 'button', tabindex: buttons.length ? '-1' : '0', 'data-tool': name });
                if (TOOLS[name][1]) b.setAttribute('aria-pressed', 'false');
                b.appendChild(mk('span', 'bui-richtext__icon bui-richtext__icon--' + name, { 'aria-hidden': 'true' }));
                box.appendChild(b); buttons.push(b);
            });
            if (box.firstChild) bar.appendChild(box);
        });
        if (buttons.length) root.appendChild(bar);
        root.appendChild(editor); root.appendChild(footer);
        el.parentNode.insertBefore(root, el);
        root.appendChild(el);
        el.classList.add('bui-richtext__native');
        el.setAttribute('tabindex', '-1');
        el.setAttribute('aria-hidden', 'true');

        /* Accessible name: the textarea's own <label> elements, else aria-label, else a default. */
        var labels = Array.prototype.slice.call(el.labels || []);
        var tempIds = [];
        var ownLabel = options.label || el.getAttribute('aria-label') || '';
        if (labels.length) {
            editor.setAttribute('aria-labelledby', labels.map(function (l, i) {
                if (!l.id) { l.id = id + '-label' + i; tempIds.push(l); }
                return l.id;
            }).join(' '));
        } else if (!ownLabel) log.warn('The textarea has no label. Add a <label> or aria-label.');

        function announce(msg) { status.textContent = ''; status.textContent = msg; }

        function renderTexts() {
            if (!labels.length) editor.setAttribute('aria-label', ownLabel || t('label'));
            bar.setAttribute('aria-label', t('toolbar'));
            buttons.forEach(function (b) {
                var tool = TOOLS[b.getAttribute('data-tool')];
                b.setAttribute('aria-label', t(tool[0]));
                b.setAttribute('title', t(tool[0]) + (tool[2] ? ' (' + tool[2] + ')' : ''));
            });
        }

        /* ---------------- model <-> editor ---------------- */
        function leaves() { return Array.prototype.slice.call(editor.querySelectorAll('p,h2,h3,h4,blockquote,pre,li')); }
        function read() {
            var blocks = parse(editor, true);
            if (!blocks.length) blocks = [newBlock('p')];
            return blocks;
        }
        function items(leaf) {
            var out = [];
            (function walk(node) {
                for (var c = node.firstChild; c; c = c.nextSibling) {
                    if (c.nodeType === 3) out.push(c);
                    else if (c.localName === 'br') out.push(c);
                    else if (c.localName !== 'ul' && c.localName !== 'ol') walk(c);
                }
            })(leaf);
            var last = out[out.length - 1];
            if (last && last.localName === 'br') out.pop();   /* caret filler */
            return out;
        }
        function sizeOf(n) { return n.nodeType === 3 ? n.length : 1; }
        function pointFrom(node, offset) {
            var list = leaves();
            var host = node.nodeType === 1 ? node : node.parentNode;
            var leaf = host.closest('p,h2,h3,h4,blockquote,pre,li');
            var atEnd = false;
            if (!leaf || !editor.contains(leaf)) {
                var child = node.childNodes[offset];
                var inside = list.filter(function (l) { return (child || node) === l || (child || node).contains(l); });
                leaf = child ? inside[0] : inside[inside.length - 1];
                if (!leaf) leaf = list[list.length - 1];
                atEnd = !child;
                node = null;
            }
            var bi = list.indexOf(leaf);
            var acc = 0, parts = items(leaf);
            var range = document.createRange();
            if (node) { range.setStart(node, offset); range.collapse(true); }
            for (var i = 0; i < parts.length; i++) {
                if (node) {
                    if (parts[i] === node) return { b: bi, o: acc + offset };
                    if (range.comparePoint(parts[i], 0) >= 0) return { b: bi, o: acc };
                } else if (!atEnd) return { b: bi, o: 0 };
                acc += sizeOf(parts[i]);
            }
            return { b: bi, o: acc };
        }
        function domPoint(p) {
            var list = leaves();
            var leaf = list[Math.max(0, Math.min(p.b, list.length - 1))];
            var parts = items(leaf), acc = 0;
            for (var i = 0; i < parts.length; i++) {
                var n = parts[i];
                if (n.nodeType === 3 && p.o <= acc + n.length) return [n, p.o - acc];
                if (n.nodeType !== 3 && p.o <= acc) return [n.parentNode, Array.prototype.indexOf.call(n.parentNode.childNodes, n)];
                acc += sizeOf(n);
            }
            var last = parts[parts.length - 1];
            if (last && last.nodeType === 3) return [last, last.length];
            var br = Array.prototype.filter.call(leaf.childNodes, function (c) { return c.localName === 'br'; }).pop();
            if (br) return [leaf, Array.prototype.indexOf.call(leaf.childNodes, br)];
            return [leaf, 0];
        }
        function applySelection() {
            var s = window.getSelection();
            var a = domPoint(sel.a), f = domPoint(sel.f);
            s.setBaseAndExtent(a[0], a[1], f[0], f[1]);
        }
        /* Reads the live selection when it is inside the editor, otherwise keeps the last one. */
        function grab() {
            var s = window.getSelection();
            if (s.rangeCount && editor.contains(s.anchorNode) && editor.contains(s.focusNode)) {
                sel = { a: pointFrom(s.anchorNode, s.anchorOffset), f: pointFrom(s.focusNode, s.focusOffset) };
            }
            return sel;
        }
        function range() {
            var a = sel.a, f = sel.f;
            var forward = a.b < f.b || (a.b === f.b && a.o <= f.o);
            return { s: forward ? a : f, e: forward ? f : a, collapsed: a.b === f.b && a.o === f.o };
        }
        function caret(b, o) { sel = { a: { b: b, o: o }, f: { b: b, o: o } }; }

        function render(blocks) {
            editor.textContent = '';
            editor.appendChild(build(blocks.length ? blocks : [newBlock('p')], document, true));
        }

        /* ---------------- state, value, history ---------------- */
        function record(blocks, kind) {
            var now = Date.now();
            var entry = { blocks: JSON.stringify(blocks), sel: JSON.stringify(sel) };
            if (hi >= 0 && history[hi].blocks === entry.blocks) { history[hi].sel = entry.sel; return; }
            if (kind === 'type' && lastKind === 'type' && now - lastTime < 800 && hi === history.length - 1 && hi > 0) history[hi] = entry;
            else {
                history.splice(hi + 1);
                history.push(entry);
                if (history.length > MAX_HISTORY + 1) history.shift();
                hi = history.length - 1;
            }
            lastKind = kind; lastTime = now;
        }
        function sync(blocks, source) {
            var value = serialize(blocks);
            var changed = value !== el.value;
            el.value = value;
            var count = countOf(blocks);
            counter.textContent = max ? t('countMax', { count: num(count), max: num(max) }) : t('count', { count: num(count) });
            var over = max > 0 && count > max;
            root.classList.toggle('is-over', over);
            el.setCustomValidity(over ? t('tooLong', { max: num(max) }) : '');
            editor.classList.toggle('is-empty', blocks.length === 1 && blocks[0].type === 'p' && !len(blocks[0].runs));
            if (root.classList.contains('is-invalid') && el.validity.valid) root.classList.remove('is-invalid');
            validity();
            update();
            if (changed && source) {
                if (source === 'user') el.dispatchEvent(new window.Event('input', { bubbles: true }));
                ctx.trigger('change', { html: value, source: source });
                if (source === 'user') el.dispatchEvent(new window.Event('change', { bubbles: true }));
            }
        }
        function commit(blocks, kind) {
            if (!blocks.length) { blocks = [newBlock('p')]; caret(0, 0); }
            render(blocks);
            if (document.activeElement === editor) applySelection();
            record(blocks, kind);
            sync(blocks, 'user');
        }
        function restore(index) {
            hi = index; lastKind = '';
            var blocks = JSON.parse(history[hi].blocks);
            sel = JSON.parse(history[hi].sel);
            pending = null;
            render(blocks);
            if (document.activeElement === editor) applySelection();
            sync(blocks, 'user');
        }
        function undo() { if (hi > 0 && editable()) { restore(hi - 1); announce(t('undone')); } }
        function redo() { if (hi < history.length - 1 && editable()) { restore(hi + 1); announce(t('redone')); } }
        function load(html) {
            var blocks = parseHTML(html);
            if (!blocks.length) blocks = [newBlock('p')];
            caret(0, 0); pending = null;
            render(blocks);
            return read();
        }
        function reset(html) {
            var blocks = load(html);
            history = []; hi = -1; lastKind = '';
            record(blocks, 'load');
            el.value = serialize(blocks);
            sync(blocks, '');
        }

        /* ---------------- editing operations ---------------- */
        /* :disabled also covers a disabled <fieldset> around the textarea. */
        function editable() { return !el.matches(':disabled') && !el.readOnly; }
        /* Removes the selected text and leaves a caret. */
        function removeSelection(blocks) {
            var r = range();
            if (r.collapsed) return blocks;
            var first = blocks[r.s.b], last = blocks[r.e.b];
            var head = slice(first.runs, 0, r.s.o), tail = slice(last.runs, r.e.o, len(last.runs));
            var keep = (!head.length && r.s.o === 0 && r.s.b !== r.e.b && r.e.o < len(last.runs)) ? last : first;
            var merged = { type: keep.type, list: keep.list, level: keep.level, align: keep.align, runs: head.concat(tail) };
            blocks.splice(r.s.b, r.e.b - r.s.b + 1, merged);
            caret(r.s.b, r.s.o);
            return blocks;
        }
        /* How many more characters fit once the selection is replaced. */
        function room(blocks) {
            if (!max) return Infinity;
            var copy = JSON.parse(JSON.stringify(blocks)), keepSel = JSON.stringify(sel);
            var left = max - countOf(removeSelection(copy));
            sel = JSON.parse(keepSel);
            return Math.max(0, left);
        }
        function cut(runs, n) {
            var out = [], used = 0;
            runs.forEach(function (r) {
                if (used >= n) return;
                var s = Array.from(r.s).slice(0, n - used).join('');
                used += Array.from(s).length;
                out.push({ s: s, m: r.m, href: r.href });
            });
            return out;
        }
        function insertBlocks(blocks, added, kind) {
            var space = room(blocks);
            if (countOf(added) > space) {
                announce(t('limit'));
                if (!space) return;
                var left = space;
                added = added.filter(function () { return left > 0; }).map(function (b) {
                    var n = countOf([b]);
                    if (n > left) b.runs = cut(b.runs, left);
                    left -= n;
                    return b;
                });
            }
            blocks = removeSelection(blocks);
            var at = range().s, cur = blocks[at.b];
            var head = slice(cur.runs, 0, at.o), tail = slice(cur.runs, at.o, len(cur.runs));
            if (cur.type === 'pre') added = [newBlock('p', [{ s: plainText(added), m: '', href: '' }])];
            var out = added.map(function (b) {
                if (cur.type === 'li' && b.type === 'p') return newBlock('li', b.runs, cur);
                return b;
            });
            var firstInline = out[0].type === 'p' || out[0].type === cur.type || added.length === 1 && added[0].type === 'p';
            if (firstInline) out[0] = { type: cur.type, list: cur.list, level: cur.level, align: cur.align, runs: head.concat(out[0].runs) };
            else if (head.length) out.unshift({ type: cur.type, list: cur.list, level: cur.level, align: cur.align, runs: head });
            var end = out[out.length - 1];
            var endOffset = len(end.runs);
            var endIndex = at.b + out.length - 1;
            if (end.type === 'p' || end.type === cur.type) end.runs = end.runs.concat(tail);
            else if (tail.length) out.push({ type: cur.type, list: cur.list, level: cur.level, align: cur.align, runs: tail });
            Array.prototype.splice.apply(blocks, [at.b, 1].concat(out));
            caret(endIndex, endOffset);
            commit(blocks, kind);
        }
        function insertText(text, marks) {
            var blocks = read();
            var r = range();
            var before = blocks[r.s.b].runs;
            var near = slice(before, Math.max(0, r.s.o - 1), r.s.o)[0] || slice(before, r.s.o, r.s.o + 1)[0];
            var run = { s: text, m: marks !== null && marks !== undefined ? marks : (near ? near.m : ''), href: '' };
            insertBlocks(blocks, [newBlock('p', [run])], 'type');
        }
        function split() {
            var blocks = removeSelection(read());
            var at = range().s, b = blocks[at.b], n = len(b.runs);
            if (b.type === 'pre') {
                var text = plainText([b]);
                if (at.o === n && /\n$/.test(text)) {   /* Enter on an empty last line leaves the code block */
                    b.runs = slice(b.runs, 0, n - 1);
                    blocks.splice(at.b + 1, 0, newBlock('p'));
                    caret(at.b + 1, 0);
                    commit(blocks, 'split');
                } else insertBreak();
                return;
            }
            if (!n && b.type !== 'p') {                 /* Enter on an empty item, quote or heading leaves it */
                if (b.type === 'li' && b.level) b.level -= 1;
                else blocks[at.b] = newBlock('p', [], b);
                commit(blocks, 'split');
                return;
            }
            var heading = /^h/.test(b.type);
            var next = { type: heading && at.o === n ? 'p' : b.type, list: b.list, level: b.level, align: b.align, runs: slice(b.runs, at.o, n) };
            b.runs = slice(b.runs, 0, at.o);
            blocks.splice(at.b + 1, 0, next);
            caret(at.b + 1, 0);
            commit(blocks, 'split');
        }
        function insertBreak() {
            var blocks = read();
            if (!room(blocks) && max) { announce(t('limit')); return; }
            blocks = removeSelection(blocks);
            var at = range().s, b = blocks[at.b];
            b.runs = slice(b.runs, 0, at.o).concat([{ s: '\n', m: '', href: '' }], slice(b.runs, at.o, len(b.runs)));
            caret(at.b, at.o + 1);
            commit(blocks, 'split');
        }
        function join(blocks, i) {
            var a = blocks[i], b = blocks[i + 1];
            var at = len(a.runs);
            if (!at && a.type === 'p') blocks.splice(i, 1);
            else { a.runs = a.runs.concat(b.runs); blocks.splice(i + 1, 1); }
            caret(i, at);
        }
        /* Deletions that cross a block boundary. Returns false to let the browser delete inside one block. */
        function remove(forward) {
            var blocks = read(), r = range();
            if (!r.collapsed) { commit(removeSelection(blocks), 'delete'); return true; }
            var at = r.s, b = blocks[at.b];
            if (!forward && at.o === 0) {
                if (b.type === 'li' && b.level) b.level -= 1;
                else if (b.type !== 'p') blocks[at.b] = newBlock('p', b.runs, b);
                else if (at.b > 0) join(blocks, at.b - 1);
                else return true;
                commit(blocks, 'delete');
                return true;
            }
            if (forward && at.o >= len(b.runs)) {
                if (at.b < blocks.length - 1) { join(blocks, at.b); commit(blocks, 'delete'); }
                return true;
            }
            /* The last character of a block: delete it here so the browser cannot drop the block or invent markup. */
            if (len(b.runs) === 1) {
                b.runs = [];
                caret(at.b, 0);
                commit(blocks, 'delete');
                return true;
            }
            return false;
        }

        function selected(blocks) {
            var r = range(), out = [];
            var end = (r.e.b > r.s.b && r.e.o === 0) ? r.e.b - 1 : r.e.b;
            for (var i = r.s.b; i <= end; i++) out.push(i);
            return out;
        }
        /* Calls fn(block, from, to) for every selected piece of text. */
        function eachPiece(blocks, fn) {
            var r = range();
            for (var i = r.s.b; i <= r.e.b; i++) {
                var from = i === r.s.b ? r.s.o : 0, to = i === r.e.b ? r.e.o : len(blocks[i].runs);
                if (to > from) fn(blocks[i], from, to);
            }
        }
        function mapPiece(b, from, to, fn) {
            b.runs = slice(b.runs, 0, from).concat(slice(b.runs, from, to).map(fn), slice(b.runs, to, len(b.runs)));
        }
        function marksAtCaret(blocks) {
            var r = range();
            var run = slice(blocks[r.s.b].runs, Math.max(0, r.s.o - 1), Math.max(1, r.s.o))[0];
            return run ? run.m : '';
        }
        function allHave(blocks, mark) {
            var all = true, any = false;
            eachPiece(blocks, function (b, from, to) {
                if (b.type === 'pre') return;
                slice(b.runs, from, to).forEach(function (run) { if (run.s !== '\n') { any = true; if (run.m.indexOf(mark) < 0) all = false; } });
            });
            return any && all;
        }
        function toggleMark(mark, name) {
            var blocks = read(), on;
            if (range().collapsed) {
                if (blocks[sel.a.b].type === 'pre') return;
                var current = pending !== null ? pending : marksAtCaret(blocks);
                on = current.indexOf(mark) < 0;
                pending = on ? addMark(current, mark) : current.replace(mark, '');
                update();
            } else {
                on = !allHave(blocks, mark);
                eachPiece(blocks, function (b, from, to) {
                    if (b.type === 'pre') return;
                    mapPiece(b, from, to, function (run) { run.m = on ? addMark(run.m, mark) : run.m.replace(mark, ''); return run; });
                });
                commit(blocks, 'format');
            }
            announce(t(on ? 'on' : 'off', { name: t(name) }));
        }
        function setBlock(type) {
            var blocks = read(), list = selected(blocks);
            var off = list.every(function (i) { return blocks[i].type === type; });
            list.forEach(function (i) {
                var b = blocks[i];
                blocks[i] = newBlock(off ? 'p' : type, b.runs, b);
                if (!off && type === 'pre') blocks[i].runs = [{ s: plainText([b]), m: '', href: '' }];
            });
            commit(blocks, 'format');
        }
        function setList(kind) {
            var blocks = read(), list = selected(blocks);
            var off = list.every(function (i) { return blocks[i].type === 'li' && blocks[i].list === kind; });
            list.forEach(function (i) {
                var b = blocks[i];
                if (off) blocks[i] = newBlock('p', b.runs, b);
                else blocks[i] = { type: 'li', list: kind, level: b.type === 'li' ? b.level : 0, align: b.align, runs: b.runs };
            });
            commit(blocks, 'format');
        }
        function setAlign(value) {
            var blocks = read();
            selected(blocks).forEach(function (i) { blocks[i].align = value; });
            commit(blocks, 'format');
        }
        function clearFormat() {
            var blocks = read();
            pending = '';
            eachPiece(blocks, function (b, from, to) { mapPiece(b, from, to, function (run) { run.m = ''; run.href = ''; return run; }); });
            selected(blocks).forEach(function (i) { blocks[i] = newBlock('p', blocks[i].runs); });
            commit(blocks, 'format');
        }

        /* ---------------- link dialog ---------------- */
        function linkAt(blocks) {
            var r = range(), b = blocks[r.s.b], at = 0;
            for (var i = 0; i < b.runs.length; i++) {
                var end = at + b.runs[i].s.length;
                if (b.runs[i].href && r.s.o >= at && r.s.o <= end && (r.collapsed || r.e.b === r.s.b && r.e.o <= end)) {
                    var from = at, to = end, href = b.runs[i].href;
                    for (var j = i - 1; j >= 0 && b.runs[j].href === href; j--) from -= b.runs[j].s.length;
                    for (var k = i + 1; k < b.runs.length && b.runs[k].href === href; k++) to += b.runs[k].s.length;
                    return { from: from, to: to, href: href };
                }
                at = end;
            }
            return null;
        }
        function openLink() {
            if (typeof BUI.dialog !== 'function') { log.warn('The link dialog needs BUI.dialog (baset-ui.js).'); return; }
            if (!editable() || (linkDialog && linkDialog.open)) return;
            var blocks = read();
            if (blocks[range().s.b].type === 'pre') return;
            var found = linkAt(blocks);
            if (found) sel = { a: { b: range().s.b, o: found.from }, f: { b: range().s.b, o: found.to } };
            var keep = JSON.stringify(sel);
            removeDialog();
            var dlg = mk('dialog', 'bui-dialog bui-dialog--sm', { 'aria-labelledby': id + '-link-title' });
            var panel = mk('div', 'bui-dialog__panel');
            var head = mk('div', 'bui-dialog__header');
            var title = mk('h2', 'bui-dialog__title', { id: id + '-link-title' });
            title.textContent = t('linkTitle');
            var close = mk('button', 'bui-btn-close', { type: 'button', 'data-bui-dismiss': '', 'aria-label': common('close', 'Close') });
            close.textContent = '\u00d7';
            head.appendChild(title); head.appendChild(close);
            var body = mk('div', 'bui-dialog__body');
            var group = mk('div', 'bui-form-group');
            var label = mk('label', 'bui-form-label', { 'for': id + '-url' });
            label.textContent = t('linkUrl');
            var input = mk('input', 'bui-input', { id: id + '-url', type: 'text', inputmode: 'url', dir: 'ltr', autocomplete: 'off', 'aria-describedby': id + '-url-error' });
            input.value = found ? found.href : '';
            var error = mk('p', 'bui-form-text bui-form-text--error', { id: id + '-url-error', role: 'alert' });
            group.appendChild(label); group.appendChild(input); group.appendChild(error);
            body.appendChild(group);
            var foot = mk('div', 'bui-dialog__footer');
            var drop = mk('button', 'bui-btn bui-btn--outline bui-btn--danger', { type: 'button' });
            drop.textContent = t('linkRemove'); drop.hidden = !found;
            var cancel = mk('button', 'bui-btn bui-btn--outline bui-btn--secondary', { type: 'button', 'data-bui-dismiss': '' });
            cancel.textContent = common('cancel', 'Cancel');
            var apply = mk('button', 'bui-btn', { type: 'button' });
            apply.textContent = t('linkApply');
            foot.appendChild(drop); foot.appendChild(cancel); foot.appendChild(apply);
            panel.appendChild(head); panel.appendChild(body); panel.appendChild(foot);
            dlg.appendChild(panel);
            document.body.appendChild(dlg);
            linkDialog = dlg;
            linkInstance = BUI.dialog(dlg, { focus: '#' + id + '-url', restoreFocus: false });

            function setHref(href) {
                sel = JSON.parse(keep);
                var doc = read();
                if (range().collapsed) {
                    if (href) insertBlocks(doc, [newBlock('p', [{ s: href, m: '', href: href }])], 'link');
                    return;
                }
                eachPiece(doc, function (b, from, to) {
                    if (b.type !== 'pre') mapPiece(b, from, to, function (run) { run.href = href; return run; });
                });
                commit(doc, 'link');
            }
            function submit() {
                var href = safeHref(input.value);
                if (!href) { error.textContent = t('linkInvalid'); input.setAttribute('aria-invalid', 'true'); input.focus(); return; }
                linkInstance.close();
                setHref(href);
            }
            apply.addEventListener('click', submit);
            input.addEventListener('keydown', function (e) { if (e.key === 'Enter' && !e.isComposing) { e.preventDefault(); submit(); } });
            drop.addEventListener('click', function () { linkInstance.close(); setHref(''); });
            dlg.addEventListener('bui:dialog:close', function () {
                if (destroyed) return;
                editor.focus({ preventScroll: true });
                applySelection();
            });
            linkInstance.open();
        }
        function removeDialog() {
            if (linkInstance) linkInstance.destroy();
            if (linkDialog && linkDialog.parentNode) linkDialog.parentNode.removeChild(linkDialog);
            linkDialog = linkInstance = null;
        }

        /* ---------------- commands and toolbar state ---------------- */
        function run(name) {
            if (!editable()) return;
            if (document.activeElement !== editor) { editor.focus({ preventScroll: true }); applySelection(); }
            grab();
            if (MARK_OF[name]) toggleMark(MARK_OF[name], TOOLS[name][0]);
            else if (BLOCK_OF[name]) setBlock(BLOCK_OF[name]);
            else if (name === 'ul' || name === 'ol') setList(name);
            else if (name === 'link') openLink();
            else if (name === 'clear') clearFormat();
            else if (name.indexOf('align-') === 0) setAlign(name === 'align-start' ? '' : name.slice(6));
            else if (name === 'undo') undo();
            else redo();
        }
        function update() {
            if (!buttons.length) return;
            var blocks = read(), r = range();
            var list = r.e.b < blocks.length ? selected(blocks) : [];
            function every(fn) { return list.length > 0 && list.every(function (i) { return fn(blocks[i]); }); }
            buttons.forEach(function (b) {
                var name = b.getAttribute('data-tool'), on = false;
                if (MARK_OF[name]) {
                    if (r.collapsed) on = list.length > 0 && (pending !== null ? pending : marksAtCaret(blocks)).indexOf(MARK_OF[name]) > -1;
                    else on = allHave(blocks, MARK_OF[name]);
                } else if (BLOCK_OF[name]) on = every(function (x) { return x.type === BLOCK_OF[name]; });
                else if (name === 'ul' || name === 'ol') on = every(function (x) { return x.type === 'li' && x.list === name; });
                else if (name === 'link') on = list.length > 0 && !!linkAt(blocks);
                else if (name.indexOf('align-') === 0) on = every(function (x) { return x.align === (name === 'align-start' ? '' : name.slice(6)); });
                if (TOOLS[name][1]) b.setAttribute('aria-pressed', on ? 'true' : 'false');
                var off = (name === 'undo' && hi <= 0) || (name === 'redo' && hi >= history.length - 1);
                if (off) b.setAttribute('aria-disabled', 'true'); else b.removeAttribute('aria-disabled');
                b.disabled = !editable();
            });
        }
        function focusButton(i) {
            var n = buttons.length;
            var next = buttons[(i + n) % n];
            buttons.forEach(function (b) { b.setAttribute('tabindex', b === next ? '0' : '-1'); });
            next.focus();
        }

        /* ---------------- state from the textarea ---------------- */
        function state() {
            var off = el.matches(':disabled'), ro = el.readOnly;
            editor.setAttribute('contenteditable', off || ro ? 'false' : 'true');
            editor.setAttribute('tabindex', off ? '-1' : '0');
            if (off) editor.setAttribute('aria-disabled', 'true'); else editor.removeAttribute('aria-disabled');
            if (ro) editor.setAttribute('aria-readonly', 'true'); else editor.removeAttribute('aria-readonly');
            if (el.required) editor.setAttribute('aria-required', 'true'); else editor.removeAttribute('aria-required');
            root.classList.toggle('is-disabled', off);
            root.classList.toggle('is-readonly', ro);
            validity();
            update();
        }
        function validity() {
            var invalid = el.classList.contains('is-invalid') || el.getAttribute('aria-invalid') === 'true' ||
                root.classList.contains('is-invalid') || root.classList.contains('is-over');
            root.classList.toggle('is-valid', !invalid && el.classList.contains('is-valid'));
            root.classList.toggle('is-marked-invalid', el.classList.contains('is-invalid') || el.getAttribute('aria-invalid') === 'true');
            if (invalid) editor.setAttribute('aria-invalid', 'true'); else editor.removeAttribute('aria-invalid');
        }

        /* The browser edited the DOM itself. Anything outside the allowlist is rebuilt from the model. */
        function dirty() {
            var all = editor.querySelectorAll('*');
            for (var i = 0; i < all.length; i++) {
                var n = all[i];
                if (!/^(p|h2|h3|h4|blockquote|pre|ul|ol|li|strong|em|u|s|code|a|br)$/.test(n.localName)) return true;
                for (var j = 0; j < n.attributes.length; j++) {
                    if (!/^(dir|data-bui-align|href|rel)$/.test(n.attributes[j].name)) return true;
                }
            }
            return Array.prototype.some.call(editor.childNodes, function (c) { return c.nodeType === 3 || !/^(p|h2|h3|h4|blockquote|pre|ul|ol)$/.test(c.localName); });
        }
        function typed() {
            grab();
            var blocks = read();
            if (dirty()) { render(blocks); applySelection(); }
            leaves().forEach(function (leaf, i) {
                if (leaf.localName === 'pre') return;
                if (len(blocks[i] ? blocks[i].runs : [])) leaf.setAttribute('dir', 'auto'); else leaf.removeAttribute('dir');
            });
            record(blocks, 'type');
            sync(blocks, 'user');
        }

        /* ---------------- events ---------------- */
        offs.push(listen(editor, 'beforeinput', function (e) {
            var type = e.inputType || '';
            if (!editable()) { e.preventDefault(); return; }
            if (composing || e.isComposing || type === 'insertCompositionText') return;
            grab();
            var r = range();
            if (type === 'insertText' || type === 'insertReplacementText') {
                var data = e.data !== null ? e.data : (e.dataTransfer ? e.dataTransfer.getData('text/plain') : '');
                if (type === 'insertReplacementText') {
                    var target = e.getTargetRanges()[0];
                    if (target) sel = { a: pointFrom(target.startContainer, target.startOffset), f: pointFrom(target.endContainer, target.endOffset) };
                    r = range();
                }
                var blocks = read();
                if (pending !== null || !r.collapsed || !len(blocks[r.s.b].runs) || (max && countOf(blocks) + data.length > max)) {
                    e.preventDefault();
                    insertText(data, pending);
                    pending = null;
                }
                return;
            }
            if (type === 'insertParagraph') { e.preventDefault(); split(); return; }
            if (type === 'insertLineBreak') { e.preventDefault(); if (read()[range().s.b].type === 'pre') split(); else insertBreak(); return; }
            if (type === 'deleteByDrag') { e.preventDefault(); return; }
            if (type.indexOf('delete') === 0) {
                var forward = /Forward/.test(type);
                /* Word and line deletions inside one block stay native; at a boundary they act like Backspace or Delete. */
                if (remove(forward)) e.preventDefault();
                return;
            }
            if (type === 'historyUndo') { e.preventDefault(); undo(); return; }
            if (type === 'historyRedo') { e.preventDefault(); redo(); return; }
            var formats = { formatBold: 'bold', formatItalic: 'italic', formatUnderline: 'underline', formatStrikeThrough: 'strike' };
            e.preventDefault();   /* every other input type (native formatting, drop, yank, lists) is refused */
            if (formats[type]) run(formats[type]);
        }));
        offs.push(listen(editor, 'input', function (e) {
            if (composing || e.isComposing) return;
            if (e.inputType === 'historyUndo') { restore(Math.max(0, hi - 1)); return; }
            if (e.inputType === 'historyRedo') { restore(Math.min(history.length - 1, hi + 1)); return; }
            typed();
        }));
        offs.push(listen(editor, 'compositionstart', function () { composing = true; }));
        offs.push(listen(editor, 'compositionend', function () { composing = false; typed(); }));
        offs.push(listen(editor, 'paste', function (e) {
            e.preventDefault();
            var plain = plainNext || options.pastePlainText;
            plainNext = false;
            var data = e.clipboardData;
            if (!editable() || !data) return;
            var html = data.getData('text/html'), text = data.getData('text/plain');
            if (!html && !text) { if (data.files && data.files.length) announce(t('filesIgnored')); return; }
            grab();
            var blocks = read(), added = [];
            if (!plain && html && html.length <= MAX_PASTE && blocks[range().s.b].type !== 'pre') added = parseHTML(html);
            if (!added.length && text) {
                if (blocks[range().s.b].type === 'pre') added = [newBlock('p', [{ s: text.replace(/\r\n?/g, '\n'), m: '', href: '' }])];
                else added = textToBlocks(text.slice(0, MAX_PASTE));
            }
            if (!added.length) return;
            pending = null;
            announce(t('pasted'));
            insertBlocks(blocks, added, 'paste');
        }));
        offs.push(listen(editor, 'drop', function (e) { e.preventDefault(); }));
        offs.push(listen(editor, 'dragstart', function (e) { e.preventDefault(); }));
        offs.push(listen(editor, 'click', function (e) { if (e.target.closest('a')) e.preventDefault(); }));
        offs.push(listen(editor, 'keydown', function (e) {
            if (e.isComposing) return;
            if (e.altKey && e.key === 'F10' && buttons.length) {
                e.preventDefault();
                focusButton(Math.max(0, buttons.findIndex(function (b) { return b.getAttribute('tabindex') === '0'; })));
                return;
            }
            var mod = e.ctrlKey || e.metaKey;
            if (!mod) return;
            var code = e.code, name = '';
            if (code === 'KeyV') { plainNext = e.shiftKey; return; }
            if (e.altKey) name = code === 'Digit2' ? 'h2' : code === 'Digit3' ? 'h3' : '';
            else if (e.shiftKey) name = { KeyX: 'strike', KeyZ: 'redo', Digit7: 'ol', Digit8: 'ul' }[code] || '';
            else name = { KeyB: 'bold', KeyI: 'italic', KeyU: 'underline', KeyE: 'code', KeyK: 'link', KeyZ: 'undo', KeyY: 'redo', Backslash: 'clear' }[code] || '';
            if (!name) return;
            e.preventDefault();
            e.stopPropagation();
            run(name);
        }));
        offs.push(listen(editor, 'focus', function () {
            if (forced) return;
            root.classList.add('is-focused');
            ctx.trigger('focus', {});
        }));
        offs.push(listen(editor, 'blur', function () {
            if (forced) return;
            root.classList.remove('is-focused');
            ctx.trigger('blur', {});
        }));
        offs.push(listen(document, 'selectionchange', function () {
            var s = window.getSelection();
            if (composing || !s.rangeCount || !editor.contains(s.anchorNode) || !editor.contains(s.focusNode)) return;
            var before = JSON.stringify(sel);
            grab();
            if (JSON.stringify(sel) !== before) { pending = null; update(); }
        }));
        offs.push(listen(bar, 'mousedown', function (e) { e.preventDefault(); }));
        offs.push(listen(bar, 'click', function (e) {
            var b = e.target.closest('button[data-tool]');
            if (!b || b.disabled || b.getAttribute('aria-disabled') === 'true') return;
            var keyboard = e.detail === 0;
            run(b.getAttribute('data-tool'));
            if (keyboard && b.getAttribute('data-tool') !== 'link') b.focus();   /* keyboard users stay in the toolbar */
        }));
        offs.push(listen(bar, 'keydown', function (e) {
            var i = buttons.indexOf(e.target);
            if (i < 0) return;
            var rtl = window.getComputedStyle(bar).direction === 'rtl';
            if (e.key === 'ArrowRight') focusButton(i + (rtl ? -1 : 1));
            else if (e.key === 'ArrowLeft') focusButton(i + (rtl ? 1 : -1));
            else if (e.key === 'Home') focusButton(0);
            else if (e.key === 'End') focusButton(buttons.length - 1);
            else if (e.key === 'Escape') { editor.focus(); applySelection(); }
            else return;
            e.preventDefault();
        }));
        /* A <label> click or the browser's validation bubble focuses the hidden textarea. */
        offs.push(listen(el, 'focus', function () { editor.focus(); }));
        labels.forEach(function (l) { offs.push(listen(l, 'click', function (e) { e.preventDefault(); editor.focus(); })); });
        offs.push(listen(el, 'invalid', function () { root.classList.add('is-invalid'); validity(); }));
        if (el.form) {
            offs.push(listen(el.form, 'reset', function (e) {
                window.setTimeout(function () {
                    if (destroyed || e.defaultPrevented) return;
                    root.classList.remove('is-invalid');
                    reset(el.defaultValue);
                    ctx.trigger('change', { html: el.value, source: 'reset' });
                }, 0);
            }));
        }
        var observer = new window.MutationObserver(state);
        observer.observe(el, { attributes: true, attributeFilter: ['disabled', 'readonly', 'required', 'class', 'aria-invalid'] });
        offs.push(listen(document, 'bui:locale:change', function () { renderTexts(); sync(read(), ''); }));

        if (placeholder) { editor.setAttribute('data-placeholder', placeholder); editor.setAttribute('aria-placeholder', placeholder); }
        renderTexts();
        reset(el.value);
        state();

        /* ---------------- public API ---------------- */
        var api = {
            getHTML: function () { return serialize(read()); },
            getText: function () { var b = read(); return hasText(b) ? plainText(b) : ''; },
            setHTML: function (html) {
                if (destroyed) return api;
                var blocks = load(html === null || html === undefined ? '' : html);
                record(blocks, 'api');
                sync(blocks, 'api');
                return api;
            },
            clear: function () { return api.setHTML(''); },
            focus: function () { if (!destroyed && !el.disabled) { editor.focus(); applySelection(); } return api; },
            disable: function (flag) { if (!destroyed) { el.disabled = flag !== false; state(); } return api; },
            destroy: function () {
                if (destroyed) return;
                destroyed = true;
                observer.disconnect();
                offs.forEach(function (off) { off(); });
                removeDialog();
                tempIds.forEach(function (l) { l.removeAttribute('id'); });
                el.setCustomValidity('');
                el.className = saved.cls;
                if (!saved.cls) el.removeAttribute('class');
                if (saved.tabindex === null) el.removeAttribute('tabindex'); else el.setAttribute('tabindex', saved.tabindex);
                if (saved.hidden === null) el.removeAttribute('aria-hidden'); else el.setAttribute('aria-hidden', saved.hidden);
                if (root.parentNode) { root.parentNode.insertBefore(el, root); root.parentNode.removeChild(root); }
            }
        };
        return api;
    }

    var factory = BUI.register('richtext', { defaults: DEFAULTS, create: create });
    if (factory) BUI.richText = factory;
})(window, document);
