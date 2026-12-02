/*!
 * Baset-UI - Extension: DataTable
 * Version: 0.0.0-foundation
 *
 * Task 21. Load after baset-ui.js, with assets/css/extensions/baset-ui-datatable.css linked. It registers the "datatable" component with the public
 * BUI.register() only, so Core does not know it exists (instructions/CORE_ASSETS.md). It uses the Core Pagination (BUI.pagination), Select (page size),
 * Popover (column list), Checkbox and Button; it needs no icon file (the sort glyphs are CSS masks).
 * Usage: <table data-bui-datatable data-bui-searchable> ... </table>  or  BUI.dataTable('#users', { searchable: true, perPage: 25 }).
 * BUI.dataTable is an alias of BUI.datatable (the registered name is "datatable" so the attribute is data-bui-datatable and the events are bui:datatable:*).
 * The only global this file touches is window.BUI.
 */
(function (window, document) {
    'use strict';

    var BUI = window.BUI;
    if (!BUI || typeof BUI.register !== 'function' || typeof BUI.pagination !== 'function') {
        if (window.console) console.warn('[BUI] DataTable: load baset-ui.js before baset-ui-datatable.js.');
        return;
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
    function dtText(key, fallback, params) {
        if (locale.get()) return locale.t(key, params);
        if (fallback && typeof fallback === 'object') fallback = (params && params.count === 1 && fallback.one) ? fallback.one : fallback.other;
        return String(fallback).replace(/\{(\w+)\}/g, function (match, name) { return params && params[name] !== undefined ? params[name] : match; });
    }
    function lang() { return (locale.get && locale.get()) || document.documentElement.lang || undefined; }
    function fmt(n) { try { return new Intl.NumberFormat(lang()).format(n); } catch (e) { return String(n); } }

    /* Latin digits for Arabic-Indic and Persian digits; lower case, no accents or Arabic marks: the form used to search. */
    function latinDigits(s) {
        return String(s).replace(/[\u0660-\u0669]/g, function (c) { return String(c.charCodeAt(0) - 0x0660); }).replace(/[\u06f0-\u06f9]/g, function (c) { return String(c.charCodeAt(0) - 0x06f0); });
    }
    function norm(s) {
        var t = String(s);
        try { t = t.normalize('NFKD'); } catch (e) { /* old engines: no normalization */ }
        return latinDigits(t.toLowerCase()).replace(/[\u0300-\u036f\u064b-\u065f\u0670\u0640]/g, '').replace(/[\u0622\u0623\u0625]/g, '\u0627');
    }
    var NUMBER_RE = /^[-+]?(\d+\.?\d*|\.\d+)(e[-+]?\d+)?%?$/i;
    function toNumber(v) {
        var s = latinDigits(String(v).trim()).replace(/[\s,\u066c]/g, '').replace(/\u066b/g, '.');
        return NUMBER_RE.test(s) ? parseFloat(s) : NaN;
    }

    var KEYS = ['searchable', 'query', 'perPage', 'page', 'pageSizes', 'sort', 'selectable', 'stickyHeader', 'maxHeight', 'columnToggle', 'paginate', 'size', 'striped', 'url', 'idKey', 'columns', 'data', 'debounce', 'label'];
    var DEFAULT_SIZES = [10, 25, 50, 100];
    var DEFAULT_MAX_HEIGHT = '24rem';

    function posInt(value, fallback, min, name, log) {
        var n = (typeof value === 'string' && value.trim() !== '') ? Number(value) : value;
        if (typeof n !== 'number' || !isFinite(n) || n < min) { log.warn('"' + name + '" must be a number of at least ' + min + ', got ' + String(value) + '. ' + String(fallback) + ' was used.'); return fallback; }
        return Math.floor(n);
    }
    /* An option that is off by default: only true, "true" or an empty attribute turns it on. */
    function on(value) { return value === true || value === 'true' || value === ''; }

    /* "10,25,50" or [10, 25, 50] -> a sorted list of positive integers; false/''/'none' -> []; null -> the default list. */
    function parseSizes(value, log) {
        if (value === null || value === undefined) return DEFAULT_SIZES.slice();
        if (value === false || value === '' || value === 'false' || value === 'none') return [];
        var list = Array.isArray(value) ? value : String(value).split(',');
        var out = [];
        list.forEach(function (item) {
            var n = Number(typeof item === 'string' ? item.trim() : item);
            if (isFinite(n) && n >= 1 && Math.floor(n) === n && out.indexOf(n) === -1) out.push(n);
            else log.warn('pageSizes: "' + String(item) + '" is not a positive integer and was skipped.');
        });
        out.sort(function (a, b) { return a - b; });
        return out;
    }

    /*
     * DataTable (Task 21). Search, sort, pagination, page size, row selection, sticky header, column visibility and Loading/Empty/Error states over a native <table>,
     * with the rows kept in memory and only the current page in the DOM (BUI.datatable, data-bui-datatable).
     * Sources: the table's own <tbody> rows (read once), setData() / the "data" option (objects), or "url" (remote).
     * Columns: from the first <thead> row (<th data-bui-key data-bui-sortable data-bui-type="number|date|string" data-bui-align="start|center|end" data-bui-hidden>)
     * or the "columns" option [{ key, title, sortable, type, align, hidden, render(value, row) }].
     * Remote: GET url?page=1&perPage=10&search=text&sort=key&dir=asc|desc (search, sort and dir only when set) -> { items: [{...}], total }.
     * Options: searchable, query, perPage, page, pageSizes (list or "10,25"; false hides the control), sort ("key:asc"), selectable, stickyHeader, maxHeight,
     * columnToggle, paginate, size (sm|md|lg), striped, url, idKey, columns, data, debounce, label.
     * Methods: reload, search, sort, goToPage, setPageSize, getSelected, setData, update, destroy.
     * Events (on the table, they bubble): bui:datatable:search|sort|page|pagesize|select|load|loaderror.
     * Responsive decision: the table scrolls horizontally inside its own region (real table semantics, sort buttons, selection and sticky header all keep working).
     */
    register('datatable', {
        defaults: {
            searchable: false, query: '', perPage: 10, page: 1, pageSizes: null, sort: '', selectable: false, stickyHeader: false, maxHeight: '',
            columnToggle: false, paginate: true, size: 'md', striped: false, url: '', idKey: 'id', columns: null, data: null, debounce: 250, label: ''
        },
        create: function (table, options, ctx) {
            var log2 = ctx.log;
            if (table.tagName !== 'TABLE') {
                log2.error('The data table must be a <table> element. The element was left as it is.');
                return { destroy: function () {}, reload: function () {}, search: function () {}, sort: function () {}, goToPage: function () {}, getSelected: function () { return []; } };
            }

            var destroyed = false;
            var timers = [];
            var offs = [];
            var rows = [];          /* every row: { id, data, vals, el, parent, selCell, sv, text } */
            var columns = [];
            var view = null;        /* client mode: rows after search and sort (null = dirty) */
            var pageRows = [];      /* the rows shown now */
            var remoteTotal = 0;
            var remoteMode = false;
            var abortCtl = null;
            var reqToken = 0;
            var rowsFromDom = true;
            var autoTypes = {};

            var st = {
                searchable: on(options.searchable), query: String(options.query || ''), perPage: posInt(options.perPage, 10, 1, 'perPage', log2), page: posInt(options.page, 1, 1, 'page', log2),
                pageSizes: parseSizes(options.pageSizes, log2), sortKey: '', sortDir: 'asc', selectable: on(options.selectable), stickyHeader: on(options.stickyHeader),
                maxHeight: String(options.maxHeight || ''), columnToggle: on(options.columnToggle), pagination: options.paginate !== false && options.paginate !== 'false',
                size: ['sm', 'md', 'lg'].indexOf(options.size) !== -1 ? options.size : 'md', striped: on(options.striped), url: String(options.url || ''),
                idKey: String(options.idKey || 'id'), debounce: 0, label: String(options.label || '')
            };
            var deb = Number(options.debounce);
            st.debounce = isFinite(deb) && deb >= 0 ? deb : 250;
            var selected = new Map();
            var hiddenCols = {};
            remoteMode = st.url !== '';

            /* What to give back on destroy(). */
            var restore = {
                className: table.getAttribute('class'), ariaLabel: table.getAttribute('aria-label'), ariaBusy: table.getAttribute('aria-busy'),
                parent: table.parentNode, next: table.nextSibling, thead: table.tHead, theadParent: table.tHead ? table.tHead.parentNode : null,
                createdTbody: null, createdThead: null
            };
            var headHTML = [];

            /* ---------- columns ---------- */
            function columnsFromHead() {
                var head = table.tHead;
                var row = head && head.rows[0];
                if (!row) return null;
                var list = [];
                Array.prototype.forEach.call(row.cells, function (th, i) {
                    var sortable = th.hasAttribute('data-bui-sortable') && th.getAttribute('data-bui-sortable') !== 'false';
                    list.push({
                        key: th.getAttribute('data-bui-key') || ('c' + i), title: th.textContent.replace(/\s+/g, ' ').trim(), sortable: sortable,
                        type: th.getAttribute('data-bui-type') || '', align: th.getAttribute('data-bui-align') || '', hidden: th.hasAttribute('data-bui-hidden'),
                        render: null, th: th, html: th.innerHTML
                    });
                });
                return list;
            }
            function normalizeColumns(list) {
                var seen = {};
                var out = [];
                list.forEach(function (c, i) {
                    if (!isPlainObject(c) || typeof c.key !== 'string' || c.key === '') { log2.warn('columns[' + i + '] needs a string "key". It was skipped.'); return; }
                    if (seen[c.key]) { log2.warn('columns: the key "' + c.key + '" is used twice. The second one was skipped.'); return; }
                    seen[c.key] = true;
                    out.push({
                        key: c.key, title: c.title !== undefined ? String(c.title) : c.key, sortable: c.sortable === true, type: ['string', 'number', 'date'].indexOf(c.type) !== -1 ? c.type : '',
                        align: ['start', 'center', 'end'].indexOf(c.align) !== -1 ? c.align : '', hidden: c.hidden === true, render: typeof c.render === 'function' ? c.render : null, th: null, html: null
                    });
                });
                return out;
            }
            function buildHeadFromColumns() {
                if (!restore.createdThead) {
                    restore.createdThead = document.createElement('thead');
                    if (restore.thead) table.replaceChild(restore.createdThead, restore.thead); else table.insertBefore(restore.createdThead, table.firstChild);
                }
                var tr = document.createElement('tr');
                columns.forEach(function (col) {
                    var th = document.createElement('th');
                    th.textContent = col.title;
                    col.th = th; col.html = th.innerHTML;
                    tr.appendChild(th);
                });
                restore.createdThead.textContent = '';
                restore.createdThead.appendChild(tr);
            }
            function colByKey(key) { for (var i = 0; i < columns.length; i++) if (columns[i].key === key) return columns[i]; return null; }
            function visibleCount() { var n = 0; columns.forEach(function (c) { if (!hiddenCols[c.key]) n++; }); return n + (st.selectable ? 1 : 0); }

            /* ---------- rows ---------- */
            function rowFromData(item, index) {
                var data = isPlainObject(item) ? item : {};
                var id = data[st.idKey];
                return { id: id !== undefined && id !== null ? String(id) : 'r' + index, data: data, vals: null, el: null, parent: null, selCell: null, sv: {}, text: null };
            }
            function readDomRows() {
                rows = [];
                var index = 0;
                Array.prototype.forEach.call(table.tBodies, function (tbody) {
                    Array.prototype.forEach.call(tbody.rows, function (tr) {
                        var data = {}, vals = {};
                        columns.forEach(function (col, i) {
                            var cell = tr.cells[i];
                            data[col.key] = cell ? cell.textContent.replace(/\s+/g, ' ').trim() : '';
                            if (cell && cell.hasAttribute('data-bui-value')) vals[col.key] = cell.getAttribute('data-bui-value');
                        });
                        var attr = tr.getAttribute('data-bui-id');
                        rows.push({ id: attr !== null ? attr : 'r' + index, data: data, vals: vals, el: tr, parent: tbody, selCell: null, sv: {}, text: null });
                        index++;
                    });
                });
                var ids = {};
                rows.forEach(function (r) { if (ids[r.id]) log2.warn('Two rows have the id "' + r.id + '". Selection treats them as one row.'); ids[r.id] = true; });
            }
            function valueOf(row, key) {
                if (row.vals && row.vals[key] !== undefined) return row.vals[key];
                var v = row.data[key];
                return v === undefined || v === null ? '' : v;
            }
            function rowText(row) {
                if (row.text === null) row.text = norm(columns.map(function (c) { var v = row.data[c.key]; return v === undefined || v === null ? '' : String(v); }).join(' '));
                return row.text;
            }
            function colType(col) {
                if (col.type) return col.type;
                if (autoTypes[col.key]) return autoTypes[col.key];
                var count = 0, numeric = true;
                for (var i = 0; i < rows.length; i++) {
                    var v = String(valueOf(rows[i], col.key)).trim();
                    if (v === '') continue;
                    count++;
                    if (isNaN(toNumber(v))) { numeric = false; break; }
                }
                var type = count > 0 && numeric ? 'number' : 'string';
                if (!remoteMode) autoTypes[col.key] = type;
                return type;
            }
            function sortValue(row, col, type) {
                var key = col.key;
                if (row.sv[key] !== undefined) return row.sv[key];
                var raw = String(valueOf(row, key)).trim();
                var out = null;
                if (raw !== '') {
                    if (type === 'number') { var n = toNumber(raw); out = isNaN(n) ? null : n; }
                    else if (type === 'date') { var d = Date.parse(raw); out = isNaN(d) ? null : d; }
                    else out = raw;
                }
                row.sv[key] = out;
                return out;
            }
            var collator = null;
            function sortRows(list, col, dir) {
                var type = colType(col);
                var mul = dir === 'desc' ? -1 : 1;
                if (!collator) { try { collator = new Intl.Collator(lang(), { numeric: true, sensitivity: 'base' }); } catch (e) { collator = { compare: function (a, b) { return a < b ? -1 : a > b ? 1 : 0; } }; } }
                var keyed = list.map(function (r, i) { return { r: r, i: i, v: sortValue(r, col, type) }; });
                keyed.sort(function (a, b) {
                    var ae = a.v === null, be = b.v === null;
                    if (ae || be) return ae && be ? a.i - b.i : ae ? 1 : -1;
                    var c = type === 'string' ? collator.compare(a.v, b.v) : (a.v < b.v ? -1 : a.v > b.v ? 1 : 0);
                    return c ? c * mul : a.i - b.i;
                });
                return keyed.map(function (k) { return k.r; });
            }
            function ensureView() {
                if (view) return;
                var list = rows;
                var q = norm(st.query).trim();
                if (q) {
                    var words = q.split(/\s+/);
                    list = rows.filter(function (r) { var t = rowText(r); for (var i = 0; i < words.length; i++) if (t.indexOf(words[i]) === -1) return false; return true; });
                }
                var col = st.sortKey ? colByKey(st.sortKey) : null;
                view = col ? sortRows(list, col, st.sortDir) : list;
            }

            /* ---------- DOM: wrapper, toolbar, footer ---------- */
            function node(tag, className, attrs) {
                var n = document.createElement(tag);
                if (className) n.className = className;
                if (attrs) Object.keys(attrs).forEach(function (k) { n.setAttribute(k, attrs[k]); });
                return n;
            }
            var root = node('div', 'bui-datatable');
            var toolbar = node('div', 'bui-datatable__toolbar');
            var scroll = node('div', 'bui-datatable__scroll', { role: 'region', tabindex: '0' });
            var footer = node('div', 'bui-datatable__footer');
            var info = node('span', 'bui-datatable__info');
            var pagerEl = node('nav', 'bui-datatable__pager');
            var live = node('span', 'bui-visually-hidden', { role: 'status', 'aria-live': 'polite' });
            footer.appendChild(info);
            footer.appendChild(pagerEl);
            restore.parent.insertBefore(root, table);
            root.appendChild(toolbar);
            root.appendChild(scroll);
            scroll.appendChild(table);
            root.appendChild(footer);
            root.appendChild(live);

            var tbody = table.tBodies[0];
            if (!tbody) { tbody = table.createTBody(); restore.createdTbody = tbody; }

            var searchInput = null, sizeSelect = null, sizeSelectApi = null, sizeLabel = null, columnsBtn = null, columnsPanel = null, columnsPopover = null, selectAllBox = null;
            var pager = null;
            var searchTimer = null;
            var announceTimer = null;

            function tableLabel() {
                if (st.label) return st.label;
                var cap = table.caption;
                if (cap && cap.textContent.trim()) return cap.textContent.replace(/\s+/g, ' ').trim();
                return restore.ariaLabel || dtText('datatable.label', 'Data table');
            }
            function announce(message) {
                if (announceTimer) { window.clearTimeout(announceTimer); }
                live.textContent = '';
                announceTimer = window.setTimeout(function () { announceTimer = null; if (!destroyed) live.textContent = message; }, 40);
            }

            function buildToolbar() {
                if (columnsPopover) { try { columnsPopover.destroy(); } catch (e) { /* already gone */ } columnsPopover = null; }
                if (sizeSelectApi) { try { sizeSelectApi.destroy(); } catch (e2) { /* already gone */ } sizeSelectApi = null; }
                toolbar.textContent = '';
                searchInput = sizeSelect = sizeLabel = columnsBtn = columnsPanel = null;
                var start = node('div', 'bui-datatable__toolbar-start');
                var end = node('div', 'bui-datatable__toolbar-end');
                if (st.searchable) {
                    searchInput = node('input', 'bui-input bui-input--sm bui-datatable__search', { type: 'search', autocomplete: 'off', spellcheck: 'false' });
                    searchInput.value = st.query;
                    start.appendChild(searchInput);
                }
                if (st.columnToggle) {
                    var pid = uid('bui-datatable-columns');
                    columnsBtn = node('button', 'bui-btn bui-btn--outline bui-btn--secondary bui-btn--sm', { type: 'button' });
                    columnsPanel = node('div', 'bui-popover bui-datatable__columns', { id: pid });
                    var head = node('div', 'bui-popover__header');
                    head.appendChild(node('div', 'bui-popover__title'));
                    columnsPanel.appendChild(head);
                    var body = node('div', 'bui-popover__body');
                    columns.forEach(function (col, i) {
                        var id = pid + '-c' + i;
                        var wrap = node('div', 'bui-checkbox bui-checkbox--sm');
                        var box = node('input', 'bui-checkbox__input', { type: 'checkbox', id: id, 'data-bui-datatable-col': col.key });
                        box.checked = !hiddenCols[col.key];
                        wrap.appendChild(box);
                        var label = node('label', 'bui-checkbox__label', { 'for': id });
                        label.textContent = col.title || col.key;
                        wrap.appendChild(label);
                        body.appendChild(wrap);
                    });
                    columnsPanel.appendChild(body);
                    /* The Popover moves its panel out of the toolbar while it is open, so the change events are heard on the panel itself. */
                    columnsPanel.addEventListener('change', onToolbarChange);
                    end.appendChild(columnsBtn);
                    end.appendChild(columnsPanel);
                }
                if (st.pagination && st.pageSizes.length) {
                    var sid = uid('bui-datatable-size');
                    var wrapSize = node('div', 'bui-datatable__size');
                    sizeLabel = node('label', 'bui-datatable__size-label', { 'for': sid });
                    sizeSelect = node('select', '', { id: sid, name: sid });
                    var sizes = st.pageSizes.slice();
                    if (sizes.indexOf(st.perPage) === -1) { sizes.push(st.perPage); sizes.sort(function (a, b) { return a - b; }); }
                    sizes.forEach(function (n) { var o = node('option', '', { value: String(n) }); o.textContent = fmt(n); if (n === st.perPage) o.selected = true; sizeSelect.appendChild(o); });
                    wrapSize.appendChild(sizeLabel);
                    wrapSize.appendChild(sizeSelect);
                    end.appendChild(wrapSize);
                }
                toolbar.appendChild(start);
                toolbar.appendChild(end);
                toolbar.hidden = !(searchInput || columnsBtn || sizeSelect);
                if (sizeSelect) sizeSelectApi = BUI.select(sizeSelect, { size: 'sm' });
                if (columnsBtn) columnsPopover = BUI.popover(columnsBtn, { target: '#' + columnsPanel.id, placement: 'bottom-end' });
                applyChromeTexts();
            }
            /* The texts of the toolbar and the scroll region: rewritten when the language changes. */
            function applyChromeTexts() {
                if (searchInput) {
                    var s = dtText('datatable.search', 'Search table');
                    searchInput.setAttribute('aria-label', s);
                    searchInput.setAttribute('placeholder', dtText('common.search', 'Search') + '...');
                }
                if (sizeLabel) sizeLabel.textContent = dtText('datatable.perPage', 'Rows per page');
                if (columnsBtn) columnsBtn.textContent = dtText('datatable.columns', 'Columns');
                if (columnsPanel) {
                    var title = columnsPanel.querySelector('.bui-popover__title');
                    if (title) title.textContent = dtText('datatable.columns', 'Columns');
                }
                scroll.setAttribute('aria-label', tableLabel());
            }

            /* ---------- header ---------- */
            function buildHeader() {
                var headRow = table.tHead && table.tHead.rows[0];
                if (!headRow) return;
                var oldSel = headRow.querySelector('.bui-datatable__select');
                if (oldSel) oldSel.remove();
                columns.forEach(function (col) {
                    var th = col.th;
                    th.innerHTML = col.html;
                    if (!th.hasAttribute('scope')) { th.setAttribute('scope', 'col'); th.setAttribute('data-bui-datatable-scope', ''); }
                    th.classList.remove('bui-datatable__th--sortable', 'bui-datatable__cell--start', 'bui-datatable__cell--center', 'bui-datatable__cell--end');
                    if (col.align) th.classList.add('bui-datatable__cell--' + col.align);
                    if (col.sortable) {
                        th.classList.add('bui-datatable__th--sortable');
                        var button = node('button', 'bui-datatable__sort', { type: 'button', 'data-bui-datatable-sort': col.key });
                        var label = node('span', 'bui-datatable__sort-label');
                        while (th.firstChild) label.appendChild(th.firstChild);
                        button.appendChild(label);
                        button.appendChild(node('span', 'bui-datatable__sort-icon', { 'aria-hidden': 'true' }));
                        th.appendChild(button);
                    }
                    th.classList.toggle('is-col-hidden', !!hiddenCols[col.key]);
                });
                if (st.selectable) {
                    var th2 = node('th', 'bui-datatable__select', { scope: 'col' });
                    var wrap = node('div', 'bui-checkbox bui-checkbox--sm');
                    selectAllBox = node('input', 'bui-checkbox__input', { type: 'checkbox', 'data-bui-datatable-all': '' });
                    wrap.appendChild(selectAllBox);
                    th2.appendChild(wrap);
                    headRow.insertBefore(th2, headRow.firstChild);
                } else selectAllBox = null;
                updateSortUI();
                applyHeaderTexts();
            }
            function applyHeaderTexts() {
                if (selectAllBox) selectAllBox.setAttribute('aria-label', dtText('datatable.selectAll', 'Select all rows on this page'));
            }
            function updateSortUI() {
                columns.forEach(function (col) {
                    if (!col.th) return;
                    if (col.sortable && st.sortKey === col.key) col.th.setAttribute('aria-sort', st.sortDir === 'desc' ? 'descending' : 'ascending');
                    else col.th.removeAttribute('aria-sort');
                });
            }

            /* ---------- body ---------- */
            function makeCheck(row, position) {
                var td = node('td', 'bui-datatable__select');
                var wrap = node('div', 'bui-checkbox bui-checkbox--sm');
                var box = node('input', 'bui-checkbox__input', { type: 'checkbox', 'data-bui-datatable-row': '' });
                box.setAttribute('aria-label', dtText('datatable.selectRow', 'Select row {row}', { row: fmt(position) }));
                box.checked = selected.has(row.id);
                wrap.appendChild(box);
                td.appendChild(wrap);
                return td;
            }
            function buildRow(row) {
                var tr = document.createElement('tr');
                tr.setAttribute('data-bui-id', row.id);
                columns.forEach(function (col) {
                    var td = document.createElement('td');
                    var raw = row.data[col.key];
                    var out = raw;
                    if (col.render) {
                        try { out = col.render(raw, row.data); } catch (e) { log2.error('render() of the column "' + col.key + '" threw: ' + (e && e.message ? e.message : e), e); out = raw; }
                    }
                    if (out && typeof out === 'object' && out.nodeType === 1) td.appendChild(out);
                    else td.textContent = out === undefined || out === null ? '' : String(out);
                    tr.appendChild(td);
                });
                return tr;
            }
            function decorate(tr, row, position) {
                tr.classList.toggle('is-selected', selected.has(row.id));
                var first = tr.firstElementChild;
                var hasSel = first && first.classList.contains('bui-datatable__select');
                if (st.selectable) {
                    if (hasSel && row.el) { var old = first.querySelector('input'); if (old) { old.checked = selected.has(row.id); old.setAttribute('aria-label', dtText('datatable.selectRow', 'Select row {row}', { row: fmt(position) })); } }
                    else if (!hasSel) {
                        var cell = makeCheck(row, position);
                        if (row.el) row.selCell = cell;
                        tr.insertBefore(cell, tr.firstChild);
                    }
                } else if (hasSel) first.remove();
                var offset = st.selectable ? 1 : 0;
                columns.forEach(function (col, i) {
                    var td = tr.children[i + offset];
                    if (!td) return;
                    td.classList.toggle('is-col-hidden', !!hiddenCols[col.key]);
                    td.classList.remove('bui-datatable__cell--start', 'bui-datatable__cell--center', 'bui-datatable__cell--end');
                    if (col.align) td.classList.add('bui-datatable__cell--' + col.align);
                });
            }
            function paintState(kind) {
                tbody.textContent = '';
                var tr = node('tr', 'bui-datatable__state');
                var td = node('td', '', { colspan: String(Math.max(1, visibleCount())) });
                if (kind === 'error') {
                    var msg = node('span', 'bui-datatable__state-text');
                    msg.textContent = dtText('datatable.loadError', 'The data could not be loaded.');
                    var retry = node('button', 'bui-btn bui-btn--outline bui-btn--secondary bui-btn--sm', { type: 'button', 'data-bui-datatable-retry': '' });
                    retry.textContent = dtText('datatable.retry', 'Try again');
                    td.appendChild(msg);
                    td.appendChild(retry);
                } else {
                    td.textContent = kind === 'loading' ? dtText('common.loading', 'Loading...') : (st.query.trim() ? dtText('common.noResults', 'No results found') : dtText('datatable.empty', 'No data to show'));
                }
                tr.appendChild(td);
                tbody.appendChild(tr);
            }
            var stateKind = '';     /* '', 'loading', 'error' */
            function paint(list, total, start) {
                pageRows = list;
                if (stateKind === 'error') paintState('error');
                else if (!list.length) paintState(stateKind === 'loading' ? 'loading' : 'empty');
                else {
                    var frag = document.createDocumentFragment();
                    list.forEach(function (row, i) {
                        var tr = row.el || buildRow(row);
                        decorate(tr, row, start + i + 1);
                        frag.appendChild(tr);
                    });
                    tbody.textContent = '';
                    tbody.appendChild(frag);
                }
                updateInfo(total, start);
                updateSelectAll();
                updatePager(total);
                root.classList.toggle('is-empty', !list.length);
            }
            function totalPages(total) { return Math.max(1, Math.ceil(total / st.perPage)); }
            function updateInfo(total, start) {
                var text = '';
                if (total > 0 && pageRows.length) {
                    text = dtText('common.showing', 'Showing {from} to {to} of {total}', { from: fmt(start + 1), to: fmt(start + pageRows.length), total: fmt(total) });
                }
                if (selected.size) text += (text ? ' - ' : '') + dtText('datatable.selected', { one: '{count} selected', other: '{count} selected' }, { count: selected.size });
                info.textContent = text;
            }
            function updatePager(total) {
                var pages = totalPages(total);
                pagerEl.hidden = !st.pagination || pages <= 1;
                if (!st.pagination) return;
                if (!pager) pager = BUI.pagination(pagerEl, { total: total, perPage: st.perPage, page: st.page, collapse: true, onChange: onPagerChange });
                else pager.update({ total: total, perPage: st.perPage, page: st.page });
            }
            function updateSelectAll() {
                if (!selectAllBox) return;
                var count = 0;
                pageRows.forEach(function (r) { if (selected.has(r.id)) count++; });
                selectAllBox.checked = pageRows.length > 0 && count === pageRows.length;
                selectAllBox.indeterminate = count > 0 && count < pageRows.length;
                selectAllBox.disabled = pageRows.length === 0;
            }

            function render() {
                if (destroyed) return;
                if (remoteMode) { paint(rows, remoteTotal, (st.page - 1) * st.perPage); return; }
                ensureView();
                var total = view.length;
                var pages = totalPages(total);
                if (!st.pagination) { st.page = 1; paint(view, total, 0); return; }
                if (st.page > pages) st.page = pages;
                var start = (st.page - 1) * st.perPage;
                paint(view.slice(start, start + st.perPage), total, start);
            }
            function currentTotal() { return remoteMode ? remoteTotal : (view ? view.length : rows.length); }

            /* ---------- remote ---------- */
            function setLoading(on) {
                stateKind = on ? 'loading' : '';
                root.classList.toggle('is-loading', on);
                if (on) { root.setAttribute('aria-busy', 'true'); table.setAttribute('aria-busy', 'true'); }
                else { root.removeAttribute('aria-busy'); if (restore.ariaBusy === null) table.removeAttribute('aria-busy'); else table.setAttribute('aria-busy', restore.ariaBusy); }
            }
            function request(quiet) {
                if (!remoteMode || destroyed) return;
                if (abortCtl) { try { abortCtl.abort(); } catch (e) { /* ignore */ } }
                var token = ++reqToken;
                abortCtl = typeof window.AbortController === 'function' ? new window.AbortController() : null;
                setLoading(true);
                if (!rows.length) paint([], remoteTotal, 0); else root.classList.add('is-loading');
                if (!quiet) announce(dtText('common.loading', 'Loading...'));
                var url;
                try {
                    url = new URL(st.url, document.baseURI);
                    url.searchParams.set('page', String(st.page));
                    url.searchParams.set('perPage', String(st.perPage));
                    if (st.query.trim()) url.searchParams.set('search', st.query);
                    if (st.sortKey) { url.searchParams.set('sort', st.sortKey); url.searchParams.set('dir', st.sortDir); }
                } catch (e2) { fail(token, e2); return; }
                var init = { headers: { Accept: 'application/json' } };
                if (abortCtl) init.signal = abortCtl.signal;
                window.fetch(url.toString(), init).then(function (res) {
                    if (!res.ok) throw new Error('HTTP ' + res.status);
                    return res.json();
                }).then(function (json) {
                    if (token !== reqToken || destroyed) return;
                    if (!json || !Array.isArray(json.items)) throw new Error('The response must be { items: [...], total: n }.');
                    var total = Number(json.total);
                    if (!isFinite(total) || total < 0) total = (st.page - 1) * st.perPage + json.items.length;
                    if (!json.items.length && total > 0 && st.page > 1) {
                        var last = totalPages(total);
                        if (last < st.page) { st.page = last; request(true); return; }
                    }
                    var base = (st.page - 1) * st.perPage;
                    rows = json.items.map(function (item, i) {
                        var r = rowFromData(item, 0);
                        if (!isPlainObject(item) || item[st.idKey] === undefined || item[st.idKey] === null) r.id = '#' + (base + i);
                        return r;
                    });
                    rows.forEach(function (r) { r.data = isPlainObject(r.data) ? r.data : {}; });
                    remoteTotal = Math.floor(total);
                    setLoading(false);
                    render();
                    ctx.trigger('load', { page: st.page, perPage: st.perPage, total: remoteTotal, items: json.items.length });
                    if (!quiet) announce(dtText('datatable.results', { one: '{count} result', other: '{count} results' }, { count: remoteTotal }));
                }).catch(function (err) {
                    if (token !== reqToken || destroyed) return;
                    if (err && err.name === 'AbortError') return;
                    fail(token, err);
                });
            }
            function fail(token, err) {
                if (token !== reqToken || destroyed) return;
                rows = []; remoteTotal = 0;
                setLoading(false);
                stateKind = 'error';
                render();
                announce(dtText('datatable.loadError', 'The data could not be loaded.'));
                log2.warn('The request failed: ' + (err && err.message ? err.message : err));
                ctx.trigger('loaderror', { error: err });
            }

            /* ---------- state changes ---------- */
            function dataChanged() { view = null; }
            function applyQuery(q, source, silent) {
                q = String(q === undefined || q === null ? '' : q);
                if (q === st.query) return;
                st.query = q;
                st.page = 1;
                dataChanged();
                if (searchInput && searchInput.value !== q) searchInput.value = q;
                if (remoteMode) request(); else render();
                if (!silent) {
                    ctx.trigger('search', { query: q, source: source });
                    if (!remoteMode) announce(dtText('datatable.results', { one: '{count} result', other: '{count} results' }, { count: currentTotal() }));
                }
            }
            function applySort(key, dir, source) {
                var col = key ? colByKey(key) : null;
                if (key && (!col || !col.sortable)) { log2.warn('sort(): "' + key + '" is not a sortable column. Add data-bui-sortable to its header (or sortable: true).'); return false; }
                var d = dir === 'desc' ? 'desc' : 'asc';
                if (!col) { if (!st.sortKey) return true; st.sortKey = ''; }
                else { if (st.sortKey === key && st.sortDir === d) return true; st.sortKey = key; st.sortDir = d; }
                st.page = 1;
                dataChanged();
                updateSortUI();
                if (remoteMode) request(); else render();
                ctx.trigger('sort', { key: st.sortKey || null, direction: st.sortKey ? st.sortDir : 'none', source: source });
                if (col) announce(dtText(d === 'desc' ? 'datatable.sortDescending' : 'datatable.sortAscending', d === 'desc' ? 'Sorted by {column}, descending' : 'Sorted by {column}, ascending', { column: col.title }));
                else announce(dtText('datatable.sortNone', 'Sorting removed'));
                return true;
            }
            function applyPage(page, source) {
                var n = Math.max(1, Math.floor(page));
                if (!remoteMode && st.pagination) n = Math.min(n, totalPages(currentTotalClient()));
                if (n === st.page) return false;
                st.page = n;
                if (remoteMode) request(true); else render();
                ctx.trigger('page', { page: st.page, perPage: st.perPage, totalPages: totalPages(currentTotal()), source: source });
                return true;
            }
            function currentTotalClient() { ensureView(); return view.length; }
            function applyPageSize(n, source) {
                if (n === st.perPage) return;
                st.perPage = n;
                st.page = 1;
                if (sizeSelect && !sizeSelect.querySelector('option[value="' + n + '"]')) buildToolbar();
                else if (sizeSelect && sizeSelect.value !== String(n) && sizeSelectApi) sizeSelectApi.setValue(String(n));
                if (remoteMode) request(true); else render();
                ctx.trigger('pagesize', { perPage: n, source: source });
                announce(info.textContent || dtText('datatable.results', { one: '{count} result', other: '{count} results' }, { count: currentTotal() }));
            }
            function onPagerChange(page, detail) {
                if (destroyed || (detail && detail.source === 'api')) return;
                applyPage(page, 'user');
            }
            function emitSelect(source) {
                ctx.trigger('select', { count: selected.size, ids: Array.from(selected.keys()), source: source });
                updateInfo(currentTotal(), (st.page - 1) * st.perPage);
                announce(dtText('datatable.selected', { one: '{count} selected', other: '{count} selected' }, { count: selected.size }));
            }
            function rowOf(tr) {
                var id = tr.getAttribute('data-bui-id');
                for (var i = 0; i < pageRows.length; i++) if (pageRows[i].id === id) return pageRows[i];
                return null;
            }

            /* ---------- events ---------- */
            function onClick(event) {
                var sortBtn = event.target.closest && event.target.closest('[data-bui-datatable-sort]');
                if (sortBtn && table.contains(sortBtn)) {
                    var key = sortBtn.getAttribute('data-bui-datatable-sort');
                    if (st.sortKey !== key) applySort(key, 'asc', 'user');
                    else if (st.sortDir === 'asc') applySort(key, 'desc', 'user');
                    else applySort('', 'asc', 'user');
                    var again = table.querySelector('[data-bui-datatable-sort="' + key + '"]');
                    if (again) again.focus();
                    return;
                }
                var retry = event.target.closest && event.target.closest('[data-bui-datatable-retry]');
                if (retry) { request(); }
            }
            function onChange(event) {
                var t = event.target;
                if (!t || !t.matches) return;
                if (t.matches('[data-bui-datatable-all]')) {
                    pageRows.forEach(function (r) { if (t.checked) selected.set(r.id, r); else selected.delete(r.id); });
                    Array.prototype.forEach.call(tbody.querySelectorAll('tr'), function (tr) {
                        var r = rowOf(tr);
                        if (!r) return;
                        tr.classList.toggle('is-selected', t.checked);
                        var box = tr.querySelector('[data-bui-datatable-row]');
                        if (box) box.checked = t.checked;
                    });
                    updateSelectAll();
                    emitSelect('user');
                } else if (t.matches('[data-bui-datatable-row]')) {
                    var tr2 = t.closest('tr');
                    var r2 = tr2 && rowOf(tr2);
                    if (!r2) return;
                    if (t.checked) selected.set(r2.id, r2); else selected.delete(r2.id);
                    tr2.classList.toggle('is-selected', t.checked);
                    updateSelectAll();
                    emitSelect('user');
                }
            }
            function onToolbarInput(event) {
                if (event.target === searchInput) {
                    if (searchTimer) window.clearTimeout(searchTimer);
                    searchTimer = window.setTimeout(function () { searchTimer = null; applyQuery(searchInput.value, 'user'); }, st.debounce);
                }
            }
            function onToolbarKeydown(event) {
                if (event.target === searchInput && event.key === 'Enter') {
                    if (searchTimer) { window.clearTimeout(searchTimer); searchTimer = null; }
                    applyQuery(searchInput.value, 'user');
                }
            }
            function onToolbarChange(event) {
                var t = event.target;
                if (t === sizeSelect) applyPageSize(Number(sizeSelect.value), 'user');
                else if (t && t.matches && t.matches('[data-bui-datatable-col]')) {
                    var key = t.getAttribute('data-bui-datatable-col');
                    if (!t.checked) {
                        var left = columns.filter(function (c) { return !hiddenCols[c.key] && c.key !== key; }).length;
                        if (!left) { t.checked = true; return; }
                        hiddenCols[key] = true;
                    } else delete hiddenCols[key];
                    var col = colByKey(key);
                    if (col && col.th) col.th.classList.toggle('is-col-hidden', !!hiddenCols[key]);
                    render();
                }
            }
            function onLocale() {
                if (destroyed) return;
                collator = null;
                applyChromeTexts();
                applyHeaderTexts();
                render();
            }
            offs.push(listen(table, 'click', onClick));
            offs.push(listen(table, 'change', onChange));
            offs.push(listen(toolbar, 'input', onToolbarInput));
            offs.push(listen(toolbar, 'keydown', onToolbarKeydown));
            offs.push(listen(toolbar, 'change', onToolbarChange));
            offs.push(listen(document.documentElement, 'bui:locale:change', onLocale));

            /* ---------- setup ---------- */
            function applyRootClasses() {
                root.classList.toggle('bui-datatable--sm', st.size === 'sm');
                root.classList.toggle('bui-datatable--lg', st.size === 'lg');
                root.classList.toggle('bui-datatable--striped', st.striped);
                root.classList.toggle('bui-datatable--sticky', st.stickyHeader);
                var cap = st.maxHeight || (st.stickyHeader ? DEFAULT_MAX_HEIGHT : '');
                if (cap) root.style.setProperty('--bui-datatable-max-height', cap); else root.style.removeProperty('--bui-datatable-max-height');
                root.classList.toggle('has-max-height', !!cap);
                table.classList.add('bui-datatable__table');
            }

            var fromHead = columnsFromHead();
            if (Array.isArray(options.columns)) {
                columns = normalizeColumns(options.columns);
                buildHeadFromColumns();
            } else if (fromHead) columns = fromHead;
            if (!columns.length) {
                log2.error('The data table needs a <thead> row with <th> cells or the "columns" option. The element was left as it is.');
                root.parentNode.insertBefore(table, root);
                root.remove();
                if (restore.createdTbody) restore.createdTbody.remove();
                return { destroy: function () {}, reload: function () {}, search: function () {}, sort: function () {}, goToPage: function () {}, getSelected: function () { return []; } };
            }
            columns.forEach(function (c) { if (c.hidden) hiddenCols[c.key] = true; });
            var sortOpt = String(options.sort || '').trim();
            if (sortOpt) {
                var parts = sortOpt.split(':');
                var sc = colByKey(parts[0]);
                if (sc && sc.sortable) { st.sortKey = sc.key; st.sortDir = parts[1] === 'desc' ? 'desc' : 'asc'; } else log2.warn('sort: "' + sortOpt + '" does not name a sortable column. It was ignored.');
            }
            if (remoteMode) {
                columns.forEach(function (c) { if (/^c\d+$/.test(c.key) && !c.th.hasAttribute('data-bui-key') && !Array.isArray(options.columns)) log2.warn('Remote mode: the column "' + c.title + '" has no data-bui-key, so its items are looked up by "' + c.key + '".'); });
                rows = [];
            } else if (Array.isArray(options.data)) {
                rows = options.data.map(rowFromData);
                rowsFromDom = false;
            } else readDomRows();

            /* Original rows leave the DOM; the current page is put back by render(). */
            var originalRows = rows.filter(function (r) { return r.el; });
            tbody.textContent = '';
            Array.prototype.forEach.call(table.tBodies, function (b) { if (b !== tbody) b.textContent = ''; });

            applyRootClasses();
            buildToolbar();
            buildHeader();
            if (remoteMode) request(); else render();

            /* ---------- API ---------- */
            var api = {
                reload: function () { if (remoteMode) request(); else { dataChanged(); render(); } return api; },
                search: function (q) { if (searchTimer) { window.clearTimeout(searchTimer); searchTimer = null; } applyQuery(q, 'api'); return api; },
                sort: function (key, dir) {
                    if (key === null || key === undefined || key === '') applySort('', 'asc', 'api'); else applySort(String(key), dir, 'api');
                    return api;
                },
                goToPage: function (n) {
                    var v = (typeof n === 'string' && n.trim() !== '') ? Number(n) : n;
                    if (typeof v !== 'number' || !isFinite(v) || v < 1) { log2.warn('goToPage(): the page must be a number of at least 1, got ' + String(n) + '. It was ignored.'); return api; }
                    applyPage(v, 'api');
                    return api;
                },
                setPageSize: function (n) {
                    var v = (typeof n === 'string' && n.trim() !== '') ? Number(n) : n;
                    if (typeof v !== 'number' || !isFinite(v) || v < 1) { log2.warn('setPageSize(): the size must be a number of at least 1, got ' + String(n) + '. It was ignored.'); return api; }
                    applyPageSize(Math.floor(v), 'api');
                    return api;
                },
                getSelected: function () { return Array.from(selected.values()).map(function (r) { return { id: r.id, data: r.data }; }); },
                setData: function (items, newColumns) {
                    if (!Array.isArray(items)) { log2.warn('setData() expects an array of objects.'); return api; }
                    if (remoteMode) { log2.warn('setData(): the table loads from "url". Use update({ url: "" }) first to switch to local data.'); return api; }
                    if (newColumns !== undefined) {
                        if (!Array.isArray(newColumns)) log2.warn('setData(): the second argument must be an array of columns. It was ignored.');
                        else { var nc = normalizeColumns(newColumns); if (nc.length) { columns = nc; hiddenCols = {}; columns.forEach(function (c) { if (c.hidden) hiddenCols[c.key] = true; }); buildHeadFromColumns(); buildToolbar(); buildHeader(); } }
                    }
                    detachOriginalRows();
                    rows = items.map(rowFromData);
                    rowsFromDom = false;
                    autoTypes = {};
                    selected.clear();
                    st.page = 1;
                    dataChanged();
                    render();
                    return api;
                },
                update: function (partial) {
                    if (!isPlainObject(partial)) { log2.warn('update() expects an object.'); return api; }
                    var chrome = false, rebuildHead = false, reload = false, rerender = false;
                    Object.keys(partial).forEach(function (key) {
                        var v = partial[key];
                        if (KEYS.indexOf(key) === -1) { log2.warn('update(): unknown option "' + key + '". Known options: ' + KEYS.join(', ') + '.'); return; }
                        if (key === 'columns' || key === 'data') { log2.warn('update(): use setData() to change "' + key + '".'); return; }
                        if (key === 'searchable') { st.searchable = on(v); chrome = true; }
                        else if (key === 'query') { applyQuery(v, 'api'); }
                        else if (key === 'perPage') { applyPageSize(posInt(v, st.perPage, 1, 'perPage', log2), 'api'); }
                        else if (key === 'page') { applyPage(posInt(v, st.page, 1, 'page', log2), 'api'); }
                        else if (key === 'pageSizes') { st.pageSizes = parseSizes(v, log2); chrome = true; }
                        else if (key === 'sort') { var p = String(v || '').split(':'); applySort(p[0], p[1], 'api'); }
                        else if (key === 'selectable') { st.selectable = on(v); if (!st.selectable) selected.clear(); rebuildHead = true; rerender = true; }
                        else if (key === 'stickyHeader') { st.stickyHeader = on(v); }
                        else if (key === 'maxHeight') { st.maxHeight = String(v || ''); }
                        else if (key === 'columnToggle') { st.columnToggle = on(v); chrome = true; }
                        else if (key === 'paginate') { st.pagination = v !== false && v !== 'false'; chrome = true; rerender = true; if (!st.pagination && pager) { pager.destroy(); pager = null; } }
                        else if (key === 'size') { if (['sm', 'md', 'lg'].indexOf(v) !== -1) st.size = v; else log2.warn('update(): "size" must be sm, md or lg.'); }
                        else if (key === 'striped') { st.striped = on(v); }
                        else if (key === 'url') { st.url = String(v || ''); remoteMode = st.url !== ''; if (remoteMode) { detachOriginalRows(); rows = []; selected.clear(); } reload = true; }
                        else if (key === 'idKey') { st.idKey = String(v || 'id'); }
                        else if (key === 'debounce') { var dv = Number(v); if (isFinite(dv) && dv >= 0) st.debounce = dv; else log2.warn('update(): "debounce" must be a number of at least 0.'); }
                        else if (key === 'label') { st.label = String(v || ''); chrome = true; }
                    });
                    applyRootClasses();
                    if (chrome) buildToolbar();
                    if (rebuildHead) buildHeader();
                    if (reload) { st.page = 1; request(); } else if (rerender || chrome || rebuildHead) render();
                    return api;
                },
                destroy: function () {
                    if (destroyed) return;
                    destroyed = true;
                    reqToken++;
                    if (abortCtl) { try { abortCtl.abort(); } catch (e) { /* ignore */ } }
                    if (searchTimer) window.clearTimeout(searchTimer);
                    if (announceTimer) window.clearTimeout(announceTimer);
                    offs.forEach(function (off) { off(); });
                    if (pager) { pager.destroy(); pager = null; }
                    if (sizeSelectApi) { try { sizeSelectApi.destroy(); } catch (e3) { /* already gone */ } }
                    if (columnsPopover) { try { columnsPopover.destroy(); } catch (e4) { /* already gone */ } }
                    /* The header, the rows and the table go back to what they were. */
                    columns.forEach(function (col) { if (col.th && col.html !== null) { col.th.innerHTML = col.html; col.th.classList.remove('bui-datatable__th--sortable', 'is-col-hidden', 'bui-datatable__cell--start', 'bui-datatable__cell--center', 'bui-datatable__cell--end'); col.th.removeAttribute('aria-sort'); if (col.th.hasAttribute('data-bui-datatable-scope')) { col.th.removeAttribute('scope'); col.th.removeAttribute('data-bui-datatable-scope'); } if (!col.th.getAttribute('class')) col.th.removeAttribute('class'); } });
                    var sel = table.querySelector('thead .bui-datatable__select');
                    if (sel) sel.remove();
                    var keep = rowsFromDom && !remoteMode;
                    tbody.textContent = '';
                    if (keep) {
                        originalRows.forEach(function (r) {
                            var first = r.el.firstElementChild;
                            if (first && first.classList.contains('bui-datatable__select')) first.remove();
                            r.el.classList.remove('is-selected');
                            if (!r.el.getAttribute('class')) r.el.removeAttribute('class');
                            Array.prototype.forEach.call(r.el.cells, function (td) { td.classList.remove('is-col-hidden', 'bui-datatable__cell--start', 'bui-datatable__cell--center', 'bui-datatable__cell--end'); if (!td.getAttribute('class')) td.removeAttribute('class'); });
                            (r.parent || tbody).appendChild(r.el);
                        });
                    }
                    if (restore.createdTbody) restore.createdTbody.remove();
                    if (restore.createdThead) {
                        if (restore.thead) table.replaceChild(restore.thead, restore.createdThead); else restore.createdThead.remove();
                    }
                    if (restore.className === null) table.removeAttribute('class'); else table.setAttribute('class', restore.className);
                    if (restore.ariaBusy === null) table.removeAttribute('aria-busy'); else table.setAttribute('aria-busy', restore.ariaBusy);
                    root.parentNode.insertBefore(table, root);
                    root.remove();
                }
            };
            function detachOriginalRows() {
                originalRows.forEach(function (r) { if (r.el && r.el.parentNode) r.el.parentNode.removeChild(r.el); });
                originalRows = [];
            }
            return api;
        }
    });

    /* Alias: BUI.dataTable is the same function as BUI.datatable (the task names it BUI.dataTable; the registered name decides the attribute and the events). */
    if (typeof BUI.datatable === 'function' && !('dataTable' in BUI)) BUI.dataTable = BUI.datatable;
})(window, document);
