/*!
 * Baset-UI - Extension: Charts
 * Version: 0.0.0-foundation
 *
 * Task 22. Load after baset-ui.js, with assets/css/extensions/baset-ui-charts.css linked. It registers the "chart" component with the public
 * BUI.register() only, so Core does not know it exists (instructions/CORE_ASSETS.md). It draws Line, Area, Bar (grouped or stacked), Pie and Donut
 * as SVG with no library and needs no icon file. Colors come from the tokens --bui-chart-1 to --bui-chart-8, so themes and Dark mode control them.
 * Usage: <div data-bui-chart data-bui-type="bar" aria-label="Sales"><script type="application/json">{ "labels": ["A", "B"], "series": [{ "name": "S", "values": [1, 2] }] }</script></div>
 *        or BUI.chart('#el', { type: 'line', data: { labels: [...], series: [...] }, options: { stacked: true } }).
 * The only global this file touches is window.BUI.
 */
(function (window, document) {
    'use strict';

    var BUI = window.BUI;
    if (!BUI || typeof BUI.register !== 'function') {
        if (window.console) console.warn('[BUI] Charts: load baset-ui.js before baset-ui-charts.js.');
        return;
    }
    var register = BUI.register;
    var locale = BUI.locale;
    var isPlainObject = BUI.utils.isPlainObject;
    var uid = BUI.utils.uid;

    var SVGNS = 'http://www.w3.org/2000/svg';
    var TYPES = ['line', 'area', 'bar', 'pie', 'donut'];
    var PALETTE = 8;
    var SHAPES = ['circle', 'square', 'triangle', 'diamond', 'triangle-down', 'plus', 'hexagon', 'star'];
    var MAX_MARKERS = 40; // above this many categories the points are not drawn (only the active one)
    var OPTION_DEFAULTS = {
        height: 320, stacked: false, horizontal: false, legend: true, tooltip: true, grid: true, axes: true, points: true, smooth: false,
        animate: true, table: false, tableToggle: true, mirror: 'auto', numerals: 'auto', yMin: null, yMax: null, innerRadius: 0.6, title: '', description: ''
    };

    function listen(target, type, handler, opts) {
        target.addEventListener(type, handler, opts);
        return function () { target.removeEventListener(type, handler, opts); };
    }
    /* The text of a key in the active language, or the English fallback (with {name} filled) while no language is active. */
    function chText(key, fallback, params) {
        if (locale.get()) return locale.t(key, params);
        return String(fallback).replace(/\{(\w+)\}/g, function (match, name) { return params && params[name] !== undefined ? params[name] : match; });
    }
    function lang() { return (locale.get && locale.get()) || document.documentElement.lang || undefined; }
    function svgEl(name, attrs, parent) {
        var node = document.createElementNS(SVGNS, name);
        if (attrs) Object.keys(attrs).forEach(function (k) { node.setAttribute(k, attrs[k]); });
        if (parent) parent.appendChild(node);
        return node;
    }
    function htmlEl(tag, className, text, parent) {
        var node = document.createElement(tag);
        if (className) node.className = className;
        if (text !== undefined && text !== null) node.textContent = text;
        if (parent) parent.appendChild(node);
        return node;
    }
    function clamp(v, lo, hi) { return Math.min(hi, Math.max(lo, v)); }
    function r2(v) { return Math.round(v * 100) / 100; }

    /* ---------------------------------------------------------------- number format */
    function numberFormats(numerals) {
        var base = lang();
        var tag = base;
        if (numerals === 'latn' || numerals === 'arab') tag = (base || 'en') + '-u-nu-' + numerals;
        function make(opts, compact) {
            try { return new Intl.NumberFormat(tag, compact ? Object.assign({ notation: 'compact', maximumFractionDigits: 1 }, opts) : opts); }
            catch (e) {
                try { return new Intl.NumberFormat(undefined, opts); } catch (e2) { return { format: function (v) { return String(v); } }; }
            }
        }
        return {
            full: make({ maximumFractionDigits: 3 }),
            axis: make({ maximumFractionDigits: 3 }),
            compact: make({}, true),
            percent: make({ style: 'percent', maximumFractionDigits: 1 })
        };
    }

    /* ---------------------------------------------------------------- validation */
    function normOptions(raw, base, log) {
        var out = {};
        Object.keys(OPTION_DEFAULTS).forEach(function (k) { out[k] = base ? base[k] : OPTION_DEFAULTS[k]; });
        if (raw === null || raw === undefined) return out;
        if (!isPlainObject(raw)) { log.warn('"options" must be an object. The defaults were used.'); return out; }
        Object.keys(raw).forEach(function (k) {
            if (!Object.prototype.hasOwnProperty.call(OPTION_DEFAULTS, k)) { log.warn('Unknown option "' + k + '" was ignored.'); return; }
            var v = raw[k], ok;
            switch (k) {
                case 'height': ok = typeof v === 'number' && isFinite(v) && v >= 120 && v <= 1600; if (ok) v = Math.round(v); break;
                case 'innerRadius': ok = typeof v === 'number' && v >= 0.3 && v <= 0.85; break;
                case 'mirror': ok = v === 'auto' || v === true || v === false; break;
                case 'numerals': ok = v === 'auto' || v === 'latn' || v === 'arab'; break;
                case 'yMin': case 'yMax': ok = v === null || (typeof v === 'number' && isFinite(v)); break;
                case 'title': case 'description': ok = typeof v === 'string'; break;
                default: ok = typeof v === 'boolean';
            }
            if (ok) out[k] = v;
            else log.warn('Option "' + k + '" has an invalid value (' + JSON.stringify(v) + '). ' + JSON.stringify(out[k]) + ' was kept.');
        });
        return out;
    }
    /* { labels, series: [{ name, values }] } -> a clean copy, or null when it cannot be used. Values: finite numbers or null (a gap). */
    function normData(raw, log) {
        if (raw === null || raw === undefined) return null;
        if (!isPlainObject(raw) || !Array.isArray(raw.series)) { log.warn('"data" must be an object with a "series" array. Nothing was drawn.'); return null; }
        var series = raw.series.filter(function (s) { return isPlainObject(s) && Array.isArray(s.values); });
        if (series.length !== raw.series.length) log.warn('Series without a "values" array were skipped.');
        var count = Array.isArray(raw.labels) ? raw.labels.length : series.reduce(function (m, s) { return Math.max(m, s.values.length); }, 0);
        var labels = [];
        for (var i = 0; i < count; i++) labels.push(Array.isArray(raw.labels) ? String(raw.labels[i]) : String(i + 1));
        var bad = 0, resized = 0;
        var out = series.map(function (s, si) {
            var values = [];
            if (s.values.length !== count) resized++;
            for (var j = 0; j < count; j++) {
                var v = s.values[j];
                if (typeof v === 'string' && v.trim() !== '') v = Number(v);
                if (v === null || v === undefined) values.push(null);
                else if (typeof v === 'number' && isFinite(v)) values.push(v);
                else { values.push(null); bad++; }
            }
            return { name: typeof s.name === 'string' && s.name !== '' ? s.name : 'Series ' + (si + 1), values: values };
        });
        if (bad) log.warn(bad + ' value(s) are not finite numbers and were drawn as gaps.');
        if (resized) log.warn('Series with a different length than "labels" were padded with gaps or cut.');
        return { labels: labels, series: out };
    }
    function hasValues(data) {
        return !!data && data.labels.length > 0 && data.series.some(function (s) { return s.values.some(function (v) { return v !== null; }); });
    }

    /* ---------------------------------------------------------------- geometry helpers */
    function niceStep(range, count) {
        var raw = range / Math.max(1, count);
        var p = Math.pow(10, Math.floor(Math.log10(raw)));
        var f = raw / p;
        return (f <= 1 ? 1 : f <= 2 ? 2 : f <= 5 ? 5 : 10) * p;
    }
    function roundTo(v) { return parseFloat(v.toPrecision(12)); }
    /* Domain and ticks: nice values around [lo, hi]; a locked end (yMin or yMax) keeps its value. */
    function niceScale(lo, hi, count, lockLo, lockHi) {
        var step = niceStep(hi - lo, count);
        var dLo = lockLo ? lo : roundTo(Math.floor(lo / step + 1e-9) * step);
        var dHi = lockHi ? hi : roundTo(Math.ceil(hi / step - 1e-9) * step);
        if (dHi <= dLo) dHi = dLo + step;
        var ticks = [];
        var k0 = Math.ceil(dLo / step - 1e-9), k1 = Math.floor(dHi / step + 1e-9);
        for (var k = k0; k <= k1; k++) ticks.push(roundTo(k * step));
        return { lo: dLo, hi: dHi, ticks: ticks, step: step };
    }
    function markerPath(shape, cx, cy, r) {
        var f = r2, d;
        switch (shape) {
            case 'square': d = 'M' + f(cx - r) + ',' + f(cy - r) + 'h' + f(2 * r) + 'v' + f(2 * r) + 'h' + f(-2 * r) + 'Z'; break;
            case 'triangle': d = 'M' + f(cx) + ',' + f(cy - r * 1.15) + 'L' + f(cx + r * 1.1) + ',' + f(cy + r * 0.85) + 'L' + f(cx - r * 1.1) + ',' + f(cy + r * 0.85) + 'Z'; break;
            case 'triangle-down': d = 'M' + f(cx) + ',' + f(cy + r * 1.15) + 'L' + f(cx + r * 1.1) + ',' + f(cy - r * 0.85) + 'L' + f(cx - r * 1.1) + ',' + f(cy - r * 0.85) + 'Z'; break;
            case 'diamond': d = 'M' + f(cx) + ',' + f(cy - r * 1.3) + 'L' + f(cx + r * 1.3) + ',' + f(cy) + 'L' + f(cx) + ',' + f(cy + r * 1.3) + 'L' + f(cx - r * 1.3) + ',' + f(cy) + 'Z'; break;
            case 'plus': {
                var t = r * 0.45;
                d = 'M' + f(cx - t) + ',' + f(cy - r) + 'h' + f(2 * t) + 'v' + f(r - t) + 'h' + f(r - t) + 'v' + f(2 * t) + 'h' + f(-(r - t)) + 'v' + f(r - t) + 'h' + f(-2 * t) + 'v' + f(-(r - t)) + 'h' + f(-(r - t)) + 'v' + f(-2 * t) + 'h' + f(r - t) + 'Z';
                break;
            }
            case 'hexagon': {
                var pts = [];
                for (var a = 0; a < 6; a++) pts.push(f(cx + r * 1.15 * Math.cos(Math.PI / 3 * a)) + ',' + f(cy + r * 1.15 * Math.sin(Math.PI / 3 * a)));
                d = 'M' + pts.join('L') + 'Z';
                break;
            }
            case 'star': {
                var sp = [];
                for (var b = 0; b < 10; b++) {
                    var rad = (b % 2 === 0 ? r * 1.4 : r * 0.6), ang = -Math.PI / 2 + Math.PI / 5 * b;
                    sp.push(f(cx + rad * Math.cos(ang)) + ',' + f(cy + rad * Math.sin(ang)));
                }
                d = 'M' + sp.join('L') + 'Z';
                break;
            }
            default: d = 'M' + f(cx - r) + ',' + f(cy) + 'a' + f(r) + ',' + f(r) + ' 0 1,0 ' + f(2 * r) + ',0a' + f(r) + ',' + f(r) + ' 0 1,0 ' + f(-2 * r) + ',0Z';
        }
        return d;
    }
    function arcPath(cx, cy, rOut, rIn, a0, a1) {
        var span = a1 - a0;
        if (span >= Math.PI * 2 - 1e-6) { // a full ring or disc: two half arcs
            var mid = a0 + Math.PI;
            return arcPath(cx, cy, rOut, rIn, a0, mid) + arcPath(cx, cy, rOut, rIn, mid, a0 + Math.PI * 2 - 1e-4);
        }
        var large = Math.abs(span) > Math.PI ? 1 : 0, sweep = span >= 0 ? 1 : 0;
        function pt(rad, ang) { return r2(cx + rad * Math.cos(ang)) + ',' + r2(cy + rad * Math.sin(ang)); }
        if (rIn > 0) {
            return 'M' + pt(rOut, a0) + 'A' + r2(rOut) + ',' + r2(rOut) + ' 0 ' + large + ' ' + sweep + ' ' + pt(rOut, a1) +
                'L' + pt(rIn, a1) + 'A' + r2(rIn) + ',' + r2(rIn) + ' 0 ' + large + ' ' + (1 - sweep) + ' ' + pt(rIn, a0) + 'Z';
        }
        return 'M' + cx + ',' + cy + 'L' + pt(rOut, a0) + 'A' + r2(rOut) + ',' + r2(rOut) + ' 0 ' + large + ' ' + sweep + ' ' + pt(rOut, a1) + 'Z';
    }
    /* Path commands that join the points of a run: straight lines, or a smooth bump (no overshoot). */
    function runCommands(points, smooth, reverse) {
        var pts = reverse ? points.slice().reverse() : points;
        var d = '';
        for (var i = 1; i < pts.length; i++) {
            var p0 = pts[i - 1], p1 = pts[i];
            if (smooth) { var mx = (p0.x + p1.x) / 2; d += 'C' + r2(mx) + ',' + r2(p0.y) + ' ' + r2(mx) + ',' + r2(p1.y) + ' ' + r2(p1.x) + ',' + r2(p1.y); }
            else d += 'L' + r2(p1.x) + ',' + r2(p1.y);
        }
        return d;
    }

    /* ================================================================= component */
    register('chart', {
        defaults: { type: 'line', data: null, options: {} },
        create: function (host, options, ctx) {
            var log = ctx.log;
            var originalHTML = host.innerHTML;
            var originalClass = host.getAttribute('class');
            var cleanups = [];
            var destroyed = false;
            var id = uid('bui-chart');

            /* ---------- state */
            var type = TYPES.indexOf(options.type) > -1 ? options.type : null;
            if (!type) { log.warn('Unknown type "' + options.type + '". "line" was used. Valid types: ' + TYPES.join(', ') + '.'); type = 'line'; }
            var opt = normOptions(options.options, null, log);
            var rawData = options.data;
            if (rawData === null || rawData === undefined) {
                var script = host.querySelector(':scope > script[type="application/json"]');
                if (script) { try { rawData = JSON.parse(script.textContent); } catch (e) { log.error('The JSON in <script type="application/json"> is not valid: ' + e.message); } }
            }
            var data = normData(rawData, log);
            var hidden = {};          // legend items turned off (series index, or category index for pie and donut)
            var active = { cat: -1, ser: 0, source: null };
            var showTable = !!opt.table;
            var scene = null;         // what the last drawing exposes to the pointer and keyboard
            var hovering = false, focused = false;
            var width = 0, mirror = false, formats = numberFormats('auto');
            var raf = 0;

            /* ---------- skeleton */
            host.textContent = '';
            host.classList.add('bui-chart');
            var toolbar = htmlEl('div', 'bui-chart__toolbar', null, host);
            var legendEl = htmlEl('ul', 'bui-chart__legend', null, toolbar);
            var tableBtn = htmlEl('button', 'bui-btn bui-btn--outline bui-btn--secondary bui-btn--sm', '', toolbar);
            tableBtn.type = 'button';
            var hintEl = htmlEl('span', 'bui-visually-hidden', '', host);
            hintEl.id = id + '-hint';
            var plot = htmlEl('div', 'bui-chart__plot', null, host);
            plot.tabIndex = 0;
            plot.setAttribute('role', 'group');
            plot.setAttribute('aria-describedby', hintEl.id);
            var tooltip = htmlEl('div', 'bui-chart__tooltip', null, plot);
            tooltip.hidden = true;
            tooltip.setAttribute('aria-hidden', 'true');
            var emptyEl = htmlEl('div', 'bui-chart__empty', '', host);
            emptyEl.hidden = true;
            var tableWrap = htmlEl('div', 'bui-chart__table-wrap', null, host);
            tableWrap.id = id + '-table';
            tableWrap.setAttribute('role', 'region');
            tableWrap.hidden = true;
            var live = htmlEl('div', 'bui-visually-hidden', '', host);
            live.setAttribute('role', 'status');
            live.setAttribute('aria-live', 'polite');
            live.setAttribute('aria-atomic', 'true');
            tableBtn.setAttribute('aria-controls', tableWrap.id);
            var svg = null;

            /* ---------- texts */
            var TYPE_NAMES = { line: 'Line chart', area: 'Area chart', bar: 'Bar chart', pie: 'Pie chart', donut: 'Donut chart' };
            function typeName() { return chText('chart.type' + type.charAt(0).toUpperCase() + type.slice(1), TYPE_NAMES[type]); }
            function titleText() { return opt.title || host.getAttribute('aria-label') || typeName(); }
            function descText() {
                if (opt.description) return opt.description;
                if (!data) return chText('chart.empty', 'No data to show');
                return chText('chart.summary', '{type}. Series: {series}. Categories: {count}.', { type: typeName(), series: data.series.length, count: data.labels.length });
            }
            function fmt(v) { return formats.full.format(v); }
            function isPie() { return type === 'pie' || type === 'donut'; }
            function pieSeries() { return data.series[0]; }
            /* legend entries: the series, or the slices for pie and donut */
            function entries() {
                if (!data) return [];
                if (isPie()) return data.labels.map(function (l, i) { return { index: i, name: l, shape: 'square' }; });
                return data.series.map(function (s, i) { return { index: i, name: s.name, shape: (type === 'line' || type === 'area') ? SHAPES[i % SHAPES.length] : 'square' }; });
            }
            function visibleEntries() { return entries().filter(function (e) { return !hidden[e.index]; }); }
            function colorClass(i) { return 'bui-chart__series--' + ((i % PALETTE) + 1); }

            /* ---------- legend, table switch, table */
            function swatch(entry) {
                var s = svgEl('svg', { 'class': 'bui-chart__swatch ' + colorClass(entry.index), viewBox: '-6 -6 12 12', 'aria-hidden': 'true', focusable: 'false' });
                svgEl('path', { d: markerPath(entry.shape, 0, 0, 5) }, s);
                return s;
            }
            function buildLegend() {
                legendEl.textContent = '';
                var list = entries();
                legendEl.hidden = !(opt.legend && list.length > 0);
                if (legendEl.hidden) return;
                list.forEach(function (entry) {
                    var li = htmlEl('li', null, null, legendEl);
                    var btn = htmlEl('button', 'bui-chart__legend-item', null, li);
                    btn.type = 'button';
                    btn.setAttribute('aria-pressed', hidden[entry.index] ? 'false' : 'true');
                    if (hidden[entry.index]) btn.classList.add('is-hidden');
                    btn.appendChild(swatch(entry));
                    htmlEl('span', null, entry.name, btn);
                    btn.setAttribute('data-bui-chart-key', String(entry.index));
                });
                syncLegend();
            }
            function syncLegend() {
                var onlyOne = visibleEntries().length <= 1;
                Array.prototype.forEach.call(legendEl.querySelectorAll('.bui-chart__legend-item'), function (btn) {
                    var index = Number(btn.getAttribute('data-bui-chart-key'));
                    var off = !!hidden[index];
                    btn.classList.toggle('is-hidden', off);
                    btn.setAttribute('aria-pressed', off ? 'false' : 'true');
                    if (!off && onlyOne) btn.setAttribute('aria-disabled', 'true'); else btn.removeAttribute('aria-disabled');
                });
            }
            function toggleEntry(index) {
                var list = entries();
                var entry = list[index];
                if (!entry) return;
                if (!hidden[index] && visibleEntries().length <= 1) return; // the last visible one stays
                if (hidden[index]) delete hidden[index]; else hidden[index] = true;
                active.cat = -1;
                syncLegend();
                redraw(false);
                BUI.trigger(host, 'chart', 'legend', { index: index, name: entry.name, visible: !hidden[index] });
            }
            function buildSwitch() {
                var can = opt.tableToggle && hasValues(data);
                tableBtn.hidden = !can;
                tableBtn.textContent = showTable ? chText('chart.showChart', 'Show chart') : chText('chart.showTable', 'Show data table');
            }
            function buildTable() {
                tableWrap.textContent = '';
                if (!hasValues(data)) return;
                tableWrap.setAttribute('aria-label', titleText());
                var table = htmlEl('table', 'bui-chart__table', null, tableWrap);
                htmlEl('caption', null, titleText(), table);
                var head = htmlEl('tr', null, null, htmlEl('thead', null, null, table));
                var body = htmlEl('tbody', null, null, table);
                var th = htmlEl('th', null, chText('chart.tableCategory', 'Category'), head);
                th.scope = 'col';
                var sers = isPie() ? [pieSeries()] : data.series;
                sers.forEach(function (s) { var c = htmlEl('th', null, s.name, head); c.scope = 'col'; });
                var pieTotal = 0;
                if (isPie()) { var hc = htmlEl('th', null, '%', head); hc.scope = 'col'; pieSeries().values.forEach(function (v) { if (v !== null && v > 0) pieTotal += v; }); }
                data.labels.forEach(function (label, i) {
                    var tr = htmlEl('tr', null, null, body);
                    var rh = htmlEl('th', null, label, tr);
                    rh.scope = 'row';
                    sers.forEach(function (s) { htmlEl('td', null, s.values[i] === null ? '-' : fmt(s.values[i]), tr); });
                    if (isPie()) {
                        var v = pieSeries().values[i];
                        htmlEl('td', null, v !== null && v > 0 && pieTotal > 0 ? formats.percent.format(v / pieTotal) : '-', tr);
                    }
                });
            }
            function applyTableState() {
                var can = hasValues(data);
                var showT = showTable && can;
                tableWrap.hidden = !showT;
                plot.hidden = showT || !can;
                if (showT) tableWrap.tabIndex = tableWrap.scrollWidth > tableWrap.clientWidth ? 0 : -1;
                buildSwitch();
            }

            /* ---------- drawing */
            function readWidth() { return Math.floor(host.clientWidth); }
            function computeMirror() { return opt.mirror === 'auto' ? window.getComputedStyle(host).direction === 'rtl' : opt.mirror === true; }

            function redraw(animate) {
                if (destroyed) return;
                var can = hasValues(data);
                emptyEl.hidden = can;
                emptyEl.textContent = can ? '' : chText('chart.empty', 'No data to show');
                host.classList.toggle('is-empty', !can);
                applyTableState();
                if (!can) { removeSvg(); scene = null; return; }
                if (plot.hidden) return;                // the table is shown: the next switch draws again
                width = readWidth();
                if (width < 1) return;                  // not laid out yet (hidden or detached): the resize observer draws later
                mirror = computeMirror();
                formats = numberFormats(opt.numerals);
                host.classList.toggle('is-mirrored', mirror);
                host.classList.toggle('bui-chart--horizontal', type === 'bar' && opt.horizontal);
                var reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
                host.classList.toggle('is-animating', !!(animate && opt.animate && !reduced));
                var height = opt.height;
                var next = svgEl('svg', { 'class': 'bui-chart__svg', width: width, height: height, viewBox: '0 0 ' + width + ' ' + height, role: 'img', focusable: 'false' });
                var titleId = id + '-title', descId = id + '-desc';
                svgEl('title', { id: titleId }, next).textContent = titleText();
                svgEl('desc', { id: descId }, next).textContent = descText();
                next.setAttribute('aria-labelledby', titleId + ' ' + descId);
                var previous = svg;
                plot.insertBefore(next, tooltip);
                if (previous && previous.parentNode) previous.parentNode.removeChild(previous);
                svg = next;
                plot.setAttribute('aria-label', chText('chart.label', 'Chart'));
                hintEl.textContent = chText('chart.hint', 'Use the arrow keys to move between data points.');
                scene = isPie() ? drawPie(next, width, height) : drawCartesian(next, width, height);
                drawActive();
                BUI.trigger(host, 'chart', 'render', { type: type, width: width, height: height });
            }
            function removeSvg() { if (svg && svg.parentNode) svg.parentNode.removeChild(svg); svg = null; }
            /* text measurer bound to the SVG in the document (a text must be rendered to be measured) */
            function makeMeasure(target) {
                var m = svgEl('text', { 'class': 'bui-chart__tick', visibility: 'hidden', x: 0, y: 0 }, target);
                var px = parseFloat(window.getComputedStyle(m).fontSize) || 12;
                var cache = {};
                var fn = function (s) {
                    if (cache[s] === undefined) { m.textContent = s; cache[s] = m.getComputedTextLength(); }
                    return cache[s];
                };
                fn.px = px;
                fn.done = function () { target.removeChild(m); };
                fn.fit = function (s, maxW) {
                    if (fn(s) <= maxW) return s;
                    var lo = 0, hi = s.length;
                    while (lo < hi) { var mid = Math.ceil((lo + hi) / 2); if (fn(s.slice(0, mid) + '\u2026') <= maxW) lo = mid; else hi = mid - 1; }
                    return lo > 0 ? s.slice(0, lo) + '\u2026' : '\u2026';
                };
                return fn;
            }

            /* ----- Line, Area, Bar */
            function drawCartesian(root, W, H) {
                var labels = data.labels, n = labels.length;
                var vis = visibleEntries().map(function (e) { return e.index; });
                var horiz = type === 'bar' && opt.horizontal;
                var stacked = !!opt.stacked && (type === 'bar' || type === 'area') && vis.length > 1;
                var measure = makeMeasure(root);
                var fs = measure.px;

                /* value domain */
                var lo = Infinity, hi = -Infinity;
                function ext(v) { if (v < lo) lo = v; if (v > hi) hi = v; }
                if (stacked) {
                    for (var i = 0; i < n; i++) {
                        var pos = 0, neg = 0;
                        vis.forEach(function (s) { var v = data.series[s].values[i]; if (v === null) return; if (v >= 0) pos += v; else neg += v; });
                        ext(pos); ext(neg);
                    }
                } else {
                    vis.forEach(function (s) { data.series[s].values.forEach(function (v) { if (v !== null) ext(v); }); });
                }
                if (type !== 'line') ext(0);
                var lockLo = false, lockHi = false;
                if (opt.yMin !== null && opt.yMax !== null && opt.yMin >= opt.yMax) {
                    log.warn('yMin must be lower than yMax. Both were ignored.');
                } else {
                    if (opt.yMin !== null) { lo = opt.yMin; lockLo = true; }
                    if (opt.yMax !== null) { hi = opt.yMax; lockHi = true; }
                }
                if (!isFinite(lo)) { lo = 0; hi = 1; }
                if (lo === hi) {
                    if (lo === 0) hi = 1; else { var pad = Math.abs(lo) * 0.1; lo -= pad; hi += pad; }
                }
                if (lo > hi) { var t = lo; lo = hi; hi = t; }

                /* layout: first with a guess of the tick count, then with the real labels */
                var plotLen = horiz ? W : H;
                var count = clamp(Math.floor((horiz ? W : H - 40) / (fs * 3.4)), 2, 8);
                var scale = niceScale(lo, hi, count, lockLo, lockHi);
                var compact = Math.max(Math.abs(scale.lo), Math.abs(scale.hi)) >= 10000;
                var axisFmt = function (v) { return (compact ? formats.compact : formats.axis).format(v); };
                var tickLabels = scale.ticks.map(axisFmt);
                var wTick = 0;
                tickLabels.forEach(function (s) { wTick = Math.max(wTick, measure(s)); });
                var catLabels = labels;
                var wCat = 0;
                if (opt.axes) {
                    var longest = '';
                    catLabels.forEach(function (s) { if (s.length > longest.length) longest = s; });
                    wCat = measure(longest);
                }
                var top = 12, bottom = 10, left = 8, right = 8;
                if (opt.axes) {
                    if (!horiz) {
                        bottom = fs * 1.2 + 14;
                        if (mirror) right = wTick + 12; else left = wTick + 12;
                    } else {
                        bottom = fs * 1.2 + 14;
                        var catW = Math.min(wCat, W * 0.4);
                        if (mirror) right = catW + 12; else left = catW + 12;
                    }
                }
                var x0 = left, x1 = W - right, y0 = top, y1 = H - bottom;
                var plotW = Math.max(10, x1 - x0), plotH = Math.max(10, y1 - y0);
                if (!horiz) { count = clamp(Math.floor(plotH / (fs * 3.2)), 2, 8); } else { count = clamp(Math.floor(plotW / (Math.max(wTick, fs * 3) + 24)), 2, 8); }
                scale = niceScale(lo, hi, count, lockLo, lockHi);
                tickLabels = scale.ticks.map(axisFmt);
                lo = scale.lo; hi = scale.hi;
                var span = hi - lo;

                function vy(v) { return y1 - (v - lo) / span * plotH; }
                function vx(v) { var f = (v - lo) / span; return mirror ? x1 - f * plotW : x0 + f * plotW; }
                var linePad = 12;
                function catCenter(i) {
                    if (horiz) return y0 + plotH * (i + 0.5) / n;
                    if (type === 'bar') { var f = (i + 0.5) / n; return x0 + plotW * (mirror ? 1 - f : f); }
                    var tt = n === 1 ? 0.5 : i / (n - 1);
                    var a = x0 + linePad, b = x1 - linePad;
                    return a + (b - a) * (mirror ? 1 - tt : tt);
                }
                var bandLen = (horiz ? plotH : plotW) / n;
                var zero = clamp(0, lo, hi);

                /* grid, axes, labels */
                var gGrid = svgEl('g', { 'class': 'bui-chart__grid', 'aria-hidden': 'true' }, root);
                var gAxis = svgEl('g', { 'class': 'bui-chart__axis', 'aria-hidden': 'true' }, root);
                var gText = svgEl('g', { 'aria-hidden': 'true' }, root);
                scale.ticks.forEach(function (tv, ti) {
                    if (opt.grid) {
                        if (horiz) svgEl('line', { x1: r2(vx(tv)), x2: r2(vx(tv)), y1: y0, y2: y1 }, gGrid);
                        else svgEl('line', { x1: x0, x2: x1, y1: r2(vy(tv)), y2: r2(vy(tv)) }, gGrid);
                    }
                    if (!opt.axes) return;
                    if (horiz) {
                        var lx = svgEl('text', { 'class': 'bui-chart__tick', x: r2(vx(tv)), y: y1 + 8 + fs, 'text-anchor': 'middle' }, gText);
                        lx.textContent = tickLabels[ti];
                    } else {
                        var ly = svgEl('text', { 'class': 'bui-chart__tick', x: mirror ? x1 + 8 : x0 - 8, y: r2(vy(tv)), dy: '0.32em', 'text-anchor': mirror ? 'start' : 'end' }, gText);
                        ly.textContent = tickLabels[ti];
                    }
                });
                if (opt.axes) {
                    if (horiz) {
                        svgEl('line', { x1: r2(vx(zero)), x2: r2(vx(zero)), y1: y0, y2: y1 }, gAxis);
                        svgEl('line', { x1: x0, x2: x1, y1: y1, y2: y1 }, gAxis);
                    } else {
                        svgEl('line', { x1: x0, x2: x1, y1: r2(vy(zero)), y2: r2(vy(zero)) }, gAxis);
                        var ax = mirror ? x1 : x0;
                        svgEl('line', { x1: ax, x2: ax, y1: y0, y2: y1 }, gAxis);
                    }
                    var spacing = horiz ? bandLen : (n > 1 ? Math.abs(catCenter(1) - catCenter(0)) : plotW);
                    var need = horiz ? fs * 1.5 : wCat + 10;
                    var stepN = Math.max(1, Math.ceil(need / spacing));
                    for (var ci = 0; ci < n; ci += stepN) {
                        if (horiz) {
                            var tl = svgEl('text', { 'class': 'bui-chart__tick', x: mirror ? x1 + 8 : x0 - 8, y: r2(catCenter(ci)), dy: '0.32em', 'text-anchor': mirror ? 'start' : 'end' }, gText);
                            tl.textContent = measure.fit(catLabels[ci], Math.max(10, (mirror ? right : left) - 10));
                        } else {
                            var tc = svgEl('text', { 'class': 'bui-chart__tick', x: r2(catCenter(ci)), y: y1 + 8 + fs, 'text-anchor': 'middle' }, gText);
                            tc.textContent = measure.fit(catLabels[ci], Math.max(10, spacing * stepN - 6));
                        }
                    }
                }
                measure.done();

                /* anchors for the pointer, the keyboard and the tooltip */
                var anchors = {};   // anchors[s][i] = { x, y }
                var barEls = {};    // barEls[s][i] = the rect (bars only)
                var bands = [];     // for bars: the rectangle of each category
                function setAnchor(s, i, x, y) { (anchors[s] || (anchors[s] = []))[i] = { x: x, y: y }; }

                var gMarks = svgEl('g', null, root);
                if (type === 'bar') {
                    var group = Math.max(1, Math.min(bandLen * 0.72, 120));
                    var k = vis.length, gap = k > 1 && !stacked ? 2 : 0;
                    var barLen = stacked ? group : Math.max(1, (group - gap * (k - 1)) / k);
                    var vertical = !horiz;
                    vis.forEach(function (s, j) {
                        var g = svgEl('g', { 'class': 'bui-chart__series ' + colorClass(s) }, gMarks);
                        data.series[s].values.forEach(function (v, i) {
                            if (v === null) return;
                            var c = catCenter(i);
                            var slot = stacked ? 0 : (vertical && mirror ? k - 1 - j : j);
                            var start = c - group / 2 + (stacked ? 0 : slot * (barLen + gap));
                            var a, b;
                            if (stacked) {
                                // cumulative offsets: positives upward, negatives downward
                                var base = 0;
                                for (var q = 0; q < j; q++) { var pv = data.series[vis[q]].values[i]; if (pv !== null && (pv >= 0) === (v >= 0)) base += pv; }
                                a = base; b = base + v;
                            } else { a = 0; b = v; }
                            var rect;
                            if (vertical) {
                                var ya = vy(a), yb = vy(b), yTop = Math.min(ya, yb), h = Math.max(Math.abs(ya - yb), v === 0 ? 0 : 1);
                                if (v === 0) return;
                                rect = svgEl('rect', { 'class': 'bui-chart__bar' + (stacked ? ' bui-chart__bar--stacked' : ''), x: r2(start), y: r2(yb < ya ? yTop : ya), width: r2(barLen), height: r2(h), rx: stacked ? 0 : 2 }, g);
                                rect.style.transformOrigin = r2(start + barLen / 2) + 'px ' + r2(vy(a)) + 'px';
                                setAnchor(s, i, start + barLen / 2, yb < ya ? yTop : yTop + h);
                            } else {
                                var xa = vx(a), xb = vx(b), xLeft = Math.min(xa, xb), w = Math.max(Math.abs(xa - xb), 1);
                                if (v === 0) return;
                                rect = svgEl('rect', { 'class': 'bui-chart__bar' + (stacked ? ' bui-chart__bar--stacked' : ''), x: r2(xLeft), y: r2(start), width: r2(w), height: r2(barLen), rx: stacked ? 0 : 2 }, g);
                                rect.style.transformOrigin = r2(vx(a)) + 'px ' + r2(start + barLen / 2) + 'px';
                                setAnchor(s, i, xb > xa ? xLeft + w : xLeft, start + barLen / 2);
                            }
                            rect.setAttribute('data-i', i);
                            (barEls[s] || (barEls[s] = []))[i] = rect;
                        });
                    });
                    for (var bi = 0; bi < n; bi++) bands[bi] = { c: catCenter(bi), len: bandLen, group: group, k: k, gap: gap, barLen: barLen };
                } else {
                    /* Line and Area. A stacked area uses the running total of the visible series. */
                    var running = new Array(n);
                    for (var ri = 0; ri < n; ri++) running[ri] = 0;
                    var markers = opt.points && n <= MAX_MARKERS;
                    var areaLayer = svgEl('g', null, gMarks);
                    var lineLayer = svgEl('g', null, gMarks);
                    var markLayer = svgEl('g', null, gMarks);
                    vis.forEach(function (s, j) {
                        var cls = 'bui-chart__series ' + colorClass(s);
                        var ga = svgEl('g', { 'class': cls }, areaLayer), gl = svgEl('g', { 'class': cls }, lineLayer), gm = svgEl('g', { 'class': cls }, markLayer);
                        var values = data.series[s].values;
                        var pts = [], below = null;
                        for (var i = 0; i < n; i++) {
                            var v = values[i];
                            if (stacked) { if (v !== null) running[i] += v; below = below || []; below[i] = running[i] - (v === null ? 0 : v); }
                            var top = stacked ? running[i] : v;
                            pts.push(v === null && !stacked ? null : { x: catCenter(i), y: vy(top), i: i, v: v, base: stacked ? vy(below[i]) : vy(zero) });
                        }
                        // runs of consecutive points (a gap ends a run)
                        var runs = [], cur = [];
                        pts.forEach(function (p) { if (p) cur.push(p); else { if (cur.length) runs.push(cur); cur = []; } });
                        if (cur.length) runs.push(cur);
                        runs.forEach(function (run) {
                            var dTop = 'M' + r2(run[0].x) + ',' + r2(run[0].y) + runCommands(run, opt.smooth, false);
                            if (run.length > 1) svgEl('path', { 'class': 'bui-chart__line', d: dTop }, gl);
                            if (type === 'area' && run.length > 1) {
                                var back = stacked
                                    ? 'L' + r2(run[run.length - 1].x) + ',' + r2(run[run.length - 1].base) + runCommands(run.map(function (p) { return { x: p.x, y: p.base }; }), opt.smooth, true)
                                    : 'L' + r2(run[run.length - 1].x) + ',' + r2(run[0].base) + 'L' + r2(run[0].x) + ',' + r2(run[0].base);
                                svgEl('path', { 'class': 'bui-chart__area', d: dTop + back + 'Z' }, ga);
                            }
                            if (run.length === 1 && !markers) svgEl('path', { 'class': 'bui-chart__marker', d: markerPath(SHAPES[s % SHAPES.length], run[0].x, run[0].y, 4) }, gm);
                        });
                        pts.forEach(function (p) {
                            if (!p) return;
                            setAnchor(s, p.i, p.x, p.y);
                            if (markers) svgEl('path', { 'class': 'bui-chart__marker', d: markerPath(SHAPES[s % SHAPES.length], p.x, p.y, 4) }, gm);
                        });
                    });
                }
                var activeLayer = svgEl('g', { 'class': 'bui-chart__active', 'aria-hidden': 'true', 'pointer-events': 'none' }, root);

                function catFromPoint(px, py) {
                    if (horiz) return clamp(Math.floor((py - y0) / plotH * n), 0, n - 1);
                    if (type === 'bar') { var f = (px - x0) / plotW; return clamp(Math.floor((mirror ? 1 - f : f) * n), 0, n - 1); }
                    if (n === 1) return 0;
                    var a = x0 + linePad, b = x1 - linePad, f2 = (px - a) / (b - a);
                    return clamp(Math.round((mirror ? 1 - f2 : f2) * (n - 1)), 0, n - 1);
                }
                function serFromPoint(i, px, py) {
                    var best = null, bestD = Infinity;
                    vis.forEach(function (s) {
                        var a = anchors[s] && anchors[s][i];
                        if (!a) return;
                        var d = type === 'bar' && !stacked ? Math.abs((horiz ? a.y : a.x) - (horiz ? py : px)) : Math.abs((horiz ? a.x : a.y) - (horiz ? px : py));
                        if (d < bestD) { bestD = d; best = s; }
                    });
                    return best === null ? vis[0] : best;
                }
                return {
                    kind: 'cartesian', n: n, vis: vis, stacked: stacked, horiz: horiz, bounds: { x0: x0, x1: x1, y0: y0, y1: y1 }, anchors: anchors, barEls: barEls, bands: bands,
                    catFromPoint: catFromPoint, serFromPoint: serFromPoint, activeLayer: activeLayer, catCenter: catCenter, bandLen: bandLen
                };
            }

            /* ----- Pie and Donut */
            function drawPie(root, W, H) {
                var values = pieSeries().values;
                var items = [], total = 0;
                values.forEach(function (v, i) { if (v !== null && v > 0 && !hidden[i]) { items.push({ i: i, v: v }); total += v; } });
                var cx = W / 2, cy = H / 2;
                var rOut = Math.max(10, Math.min(W, H) / 2 - 8);
                var rIn = type === 'donut' ? rOut * opt.innerRadius : 0;
                var dir = mirror ? -1 : 1;
                var angle = -Math.PI / 2;
                var g = svgEl('g', null, root);
                var slices = {};
                items.forEach(function (item) {
                    var sweep = item.v / total * Math.PI * 2 * dir;
                    var a0 = angle, a1 = angle + sweep;
                    angle = a1;
                    var mid = (a0 + a1) / 2, rm = rIn > 0 ? (rIn + rOut) / 2 : rOut * 0.62;
                    var path = svgEl('path', { 'class': 'bui-chart__slice ' + colorClass(item.i), d: arcPath(cx, cy, rOut, rIn, Math.min(a0, a1), Math.max(a0, a1)), 'data-i': item.i }, g);
                    path.style.transformOrigin = r2(cx) + 'px ' + r2(cy) + 'px';
                    slices[item.i] = { el: path, x: cx + rm * Math.cos(mid), y: cy + rm * Math.sin(mid), v: item.v, pct: item.v / total };
                });
                if (type === 'donut' && rIn * 2 >= 84) {
                    var tl = svgEl('text', { 'class': 'bui-chart__total-label', x: cx, y: cy - 6, 'text-anchor': 'middle', 'aria-hidden': 'true' }, root);
                    tl.textContent = chText('chart.total', 'Total');
                    var tv = svgEl('text', { 'class': 'bui-chart__total-value', x: cx, y: cy + 18, 'text-anchor': 'middle', 'aria-hidden': 'true' }, root);
                    tv.textContent = formats.compact.format(total).length < fmt(total).length && total >= 10000 ? formats.compact.format(total) : fmt(total);
                }
                var order = items.map(function (it) { return it.i; });
                return { kind: 'pie', slices: slices, order: order, total: total, cx: cx, cy: cy, activeLayer: svgEl('g', { 'aria-hidden': 'true', 'pointer-events': 'none' }, root), W: W, H: H };
            }

            /* ---------- active point, tooltip, announcements */
            function describePoint(cat, ser) {
                if (scene && scene.kind === 'pie') {
                    var sl = scene.slices[cat];
                    return chText('chart.slice', '{category}: {value} ({percent})', { category: data.labels[cat], value: fmt(sl.v), percent: formats.percent.format(sl.pct) });
                }
                var v = data.series[ser].values[cat];
                return chText('chart.point', '{category}, {series}: {value}', { category: data.labels[cat], series: data.series[ser].name, value: v === null ? chText('chart.noValue', 'no data') : fmt(v) });
            }
            function drawActive() {
                if (!scene) return;
                var layer = scene.activeLayer;
                layer.textContent = '';
                Array.prototype.forEach.call(plot.querySelectorAll('.bui-chart__slice.is-active'), function (el) { el.classList.remove('is-active'); });
                if (active.cat < 0 || active.cat >= (scene.kind === 'pie' ? data.labels.length : scene.n)) { tooltip.hidden = true; return; }
                if (scene.kind === 'pie') {
                    var sl = scene.slices[active.cat];
                    if (!sl) { tooltip.hidden = true; return; }
                    sl.el.classList.add('is-active');
                    showTooltip(sl.x, sl.y);
                    return;
                }
                var b = scene.bounds, i = active.cat, s = scene.vis.indexOf(active.ser) > -1 ? active.ser : scene.vis[0];
                var a = scene.anchors[s] && scene.anchors[s][i];
                if (type === 'bar') {
                    var band = scene.bands[i];
                    if (scene.horiz) svgEl('rect', { 'class': 'bui-chart__band', x: b.x0, y: r2(band.c - band.len / 2), width: r2(b.x1 - b.x0), height: r2(band.len) }, layer);
                    else svgEl('rect', { 'class': 'bui-chart__band', x: r2(band.c - band.len / 2), y: b.y0, width: r2(band.len), height: r2(b.y1 - b.y0) }, layer);
                } else {
                    var cx = scene.catCenter(i);
                    svgEl('line', { 'class': 'bui-chart__cursor', x1: r2(cx), x2: r2(cx), y1: b.y0, y2: b.y1 }, layer);
                }
                if (a) {
                    if (type === 'bar') {
                        var barEl = scene.barEls[s] && scene.barEls[s][i];
                        if (barEl) svgEl('rect', { 'class': 'bui-chart__ring', x: +barEl.getAttribute('x') - 1, y: +barEl.getAttribute('y') - 1, width: +barEl.getAttribute('width') + 2, height: +barEl.getAttribute('height') + 2, rx: 2 }, layer);
                    } else {
                        svgEl('circle', { 'class': 'bui-chart__ring', cx: r2(a.x), cy: r2(a.y), r: 8 }, layer);
                    }
                    showTooltip(a.x, a.y);
                } else {
                    showTooltip(scene.horiz ? (b.x0 + b.x1) / 2 : scene.catCenter(i), scene.horiz ? scene.catCenter(i) : (b.y0 + b.y1) / 2);
                }
            }
            function showTooltip(ax, ay) {
                if (!opt.tooltip) { tooltip.hidden = true; return; }
                tooltip.textContent = '';
                var cat = active.cat;
                if (scene.kind === 'pie') {
                    var sl = scene.slices[cat];
                    var row = htmlEl('div', 'bui-chart__tooltip-row', null, tooltip);
                    var sw = swatch({ index: cat, shape: 'square' });
                    row.appendChild(sw);
                    htmlEl('span', 'bui-chart__tooltip-name', data.labels[cat], row);
                    htmlEl('span', 'bui-chart__tooltip-value', fmt(sl.v) + ' (' + formats.percent.format(sl.pct) + ')', row);
                } else {
                    htmlEl('p', 'bui-chart__tooltip-title', data.labels[cat], tooltip);
                    var sum = 0, shown = 0;
                    scene.vis.forEach(function (s) {
                        var v = data.series[s].values[cat];
                        var r = htmlEl('div', 'bui-chart__tooltip-row', null, tooltip);
                        r.appendChild(swatch({ index: s, shape: (type === 'line' || type === 'area') ? SHAPES[s % SHAPES.length] : 'square' }));
                        htmlEl('span', 'bui-chart__tooltip-name', data.series[s].name, r);
                        htmlEl('span', 'bui-chart__tooltip-value', v === null ? '-' : fmt(v), r);
                        if (v !== null) { sum += v; shown++; }
                    });
                    if (scene.stacked && shown > 1) {
                        var tr = htmlEl('div', 'bui-chart__tooltip-row bui-chart__tooltip-row--total', null, tooltip);
                        htmlEl('span', 'bui-chart__tooltip-name', chText('chart.total', 'Total'), tr);
                        htmlEl('span', 'bui-chart__tooltip-value', fmt(sum), tr);
                    }
                }
                tooltip.hidden = false;
                var w = tooltip.offsetWidth, h = tooltip.offsetHeight;
                var pw = plot.clientWidth, ph = plot.clientHeight;
                var left = ax + 14, topPos = ay - h - 12;
                if (left + w > pw) left = ax - 14 - w;
                if (topPos < 0) topPos = ay + 14;
                tooltip.style.insetInlineStart = 'auto';
                tooltip.style.left = r2(clamp(left, 0, Math.max(0, pw - w))) + 'px';
                tooltip.style.top = r2(clamp(topPos, 0, Math.max(0, ph - h))) + 'px';
            }
            function setActive(cat, ser, source) {
                var changed = cat !== active.cat || (scene && scene.kind !== 'pie' && ser !== active.ser);
                active.cat = cat; active.ser = ser; active.source = source;
                drawActive();
                if (!changed || cat < 0) return;
                if (source === 'keyboard') live.textContent = describePoint(cat, ser);
                BUI.trigger(host, 'chart', 'point', {
                    index: cat, label: data.labels[cat], seriesIndex: scene.kind === 'pie' ? 0 : ser,
                    series: scene.kind === 'pie' ? pieSeries().name : data.series[ser].name,
                    value: scene.kind === 'pie' ? pieSeries().values[cat] : data.series[ser].values[cat], source: source
                });
            }
            function clearActive() { active.cat = -1; if (scene) drawActive(); tooltip.hidden = true; }

            /* ---------- pointer */
            function pointerPos(event) { var r = plot.getBoundingClientRect(); return { x: event.clientX - r.left, y: event.clientY - r.top }; }
            cleanups.push(listen(plot, 'pointermove', function (event) {
                if (!scene) return;
                hovering = true;
                if (scene.kind === 'pie') {
                    var target = event.target && event.target.closest ? event.target.closest('.bui-chart__slice') : null;
                    if (!target) { if (active.source === 'pointer') clearActive(); return; }
                    var idx = Number(target.getAttribute('data-i'));
                    if (idx !== active.cat) setActive(idx, 0, 'pointer');
                    // the tooltip follows the pointer on a slice
                    var pp = pointerPos(event);
                    showTooltip(pp.x, pp.y);
                    return;
                }
                var p = pointerPos(event), b = scene.bounds;
                if (p.x < b.x0 - 4 || p.x > b.x1 + 4 || p.y < b.y0 - 4 || p.y > b.y1 + 4) { if (active.source === 'pointer') clearActive(); return; }
                var cat = scene.catFromPoint(p.x, p.y);
                var ser = scene.serFromPoint(cat, p.x, p.y);
                if (cat !== active.cat || ser !== active.ser) setActive(cat, ser, 'pointer');
            }));
            cleanups.push(listen(plot, 'pointerleave', function () { hovering = false; if (active.source === 'pointer' && !focused) clearActive(); }));

            /* ---------- keyboard */
            cleanups.push(listen(plot, 'focus', function () {
                focused = true;
                if (!scene) return;
                if (active.cat < 0) {
                    if (scene.kind === 'pie') setActive(scene.order[0], 0, 'keyboard');
                    else setActive(0, scene.vis[0], 'keyboard');
                }
            }));
            cleanups.push(listen(plot, 'blur', function () { focused = false; if (!hovering) clearActive(); }));
            cleanups.push(listen(plot, 'keydown', function (event) {
                if (!scene || event.altKey || event.ctrlKey || event.metaKey) return;
                var key = event.key, handled = true;
                if (key === 'Escape') { clearActive(); event.preventDefault(); return; }
                if (scene.kind === 'pie') {
                    var pos = scene.order.indexOf(active.cat), len = scene.order.length;
                    var next = pos;
                    if (key === 'ArrowRight') next = pos + (mirror ? -1 : 1);
                    else if (key === 'ArrowLeft') next = pos + (mirror ? 1 : -1);
                    else if (key === 'ArrowDown') next = pos + 1;
                    else if (key === 'ArrowUp') next = pos - 1;
                    else if (key === 'Home') next = 0;
                    else if (key === 'End') next = len - 1;
                    else handled = false;
                    if (!handled) return;
                    event.preventDefault();
                    if (pos < 0) next = 0;
                    setActive(scene.order[clamp(next, 0, len - 1)], 0, 'keyboard');
                    return;
                }
                var cat = active.cat < 0 ? 0 : active.cat;
                var vis = scene.vis, si = Math.max(0, vis.indexOf(active.ser));
                var dc = 0, ds = 0, abs = null;
                if (scene.horiz) {
                    if (key === 'ArrowDown') dc = 1; else if (key === 'ArrowUp') dc = -1;
                    else if (key === 'ArrowRight') ds = 1; else if (key === 'ArrowLeft') ds = -1;
                } else {
                    if (key === 'ArrowRight') dc = mirror ? -1 : 1; else if (key === 'ArrowLeft') dc = mirror ? 1 : -1;
                    else if (key === 'ArrowDown') ds = 1; else if (key === 'ArrowUp') ds = -1;
                }
                if (key === 'Home') abs = 0; else if (key === 'End') abs = scene.n - 1;
                else if (!dc && !ds) handled = false;
                if (!handled) return;
                event.preventDefault();
                if (active.cat < 0) { setActive(0, vis[0], 'keyboard'); return; }
                setActive(abs !== null ? abs : clamp(cat + dc, 0, scene.n - 1), vis[clamp(si + ds, 0, vis.length - 1)], 'keyboard');
            }));

            /* ---------- toolbar */
            cleanups.push(listen(legendEl, 'click', function (event) {
                var btn = event.target.closest ? event.target.closest('.bui-chart__legend-item') : null;
                if (btn) toggleEntry(Number(btn.getAttribute('data-bui-chart-key')));
            }));
            function setTable(show) {
                var next = !!show && hasValues(data);
                if (next === showTable) return showTable && hasValues(data);
                showTable = next;
                redraw(false);
                BUI.trigger(host, 'chart', 'table', { visible: showTable });
                return showTable;
            }
            cleanups.push(listen(tableBtn, 'click', function () { setTable(!showTable); }));

            /* ---------- build, resize, language and direction */
            function rebuild(animate) {
                if (destroyed) return;
                plot.setAttribute('aria-label', chText('chart.label', 'Chart'));
                formats = numberFormats(opt.numerals);
                buildLegend();
                buildTable();
                redraw(animate);
            }
            function scheduleRedraw() {
                if (raf) return;
                raf = window.requestAnimationFrame(function () {
                    raf = 0;
                    if (destroyed) return;
                    var w = readWidth();
                    if (w !== width || computeMirror() !== mirror) redraw(false);
                });
            }
            var resizeObserver = null;
            if (typeof window.ResizeObserver === 'function') {
                resizeObserver = new window.ResizeObserver(scheduleRedraw);
                resizeObserver.observe(host);
            } else {
                cleanups.push(listen(window, 'resize', scheduleRedraw));
            }
            cleanups.push(listen(document.documentElement, 'bui:locale:change', function () { rebuild(false); }));
            var mutation = null;
            if (typeof window.MutationObserver === 'function') {
                mutation = new window.MutationObserver(scheduleRedraw);
                var seen = [];
                [document.documentElement, host.closest('[dir]'), host.closest('[lang]')].forEach(function (node) {
                    if (node && seen.indexOf(node) === -1) { seen.push(node); mutation.observe(node, { attributes: true, attributeFilter: ['dir', 'lang'] }); }
                });
            }

            rebuild(true);

            /* ---------- instance */
            var api = {
                update: function (arg) {
                    if (destroyed) return api;
                    if (!isPlainObject(arg)) { log.warn('update() needs an object: a data object, or { type, data, options }.'); return api; }
                    var partial = ('labels' in arg || 'series' in arg) ? { data: arg } : arg;
                    Object.keys(partial).forEach(function (k) { if (['type', 'data', 'options'].indexOf(k) === -1) log.warn('update(): "' + k + '" is not an option and was ignored.'); });
                    if ('type' in partial) {
                        if (TYPES.indexOf(partial.type) > -1) type = partial.type;
                        else log.warn('Unknown type "' + partial.type + '". "' + type + '" was kept.');
                    }
                    if ('options' in partial) {
                        opt = normOptions(partial.options, opt, log);
                        if (isPlainObject(partial.options) && 'table' in partial.options) showTable = !!opt.table;
                    }
                    if ('data' in partial) { data = normData(partial.data, log); hidden = {}; }
                    if ('type' in partial) hidden = {};
                    active.cat = -1;
                    rebuild(true);
                    return api;
                },
                refresh: function () { if (!destroyed) rebuild(false); return api; },
                getData: function () { return data ? JSON.parse(JSON.stringify(data)) : null; },
                getType: function () { return type; },
                toggleTable: function (force) { return setTable(force === undefined ? !showTable : !!force); },
                destroy: function () {
                    if (destroyed) return;
                    destroyed = true;
                    if (raf) window.cancelAnimationFrame(raf);
                    if (resizeObserver) resizeObserver.disconnect();
                    if (mutation) mutation.disconnect();
                    cleanups.forEach(function (off) { off(); });
                    cleanups = [];
                    host.innerHTML = originalHTML;
                    if (originalClass === null) host.removeAttribute('class'); else host.setAttribute('class', originalClass);
                    scene = null; svg = null; data = null;
                }
            };
            return api;
        }
    });
})(window, document);
