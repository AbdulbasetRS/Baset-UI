/*!
 * Baset-UI Image Editor (Extension, Task 27)
 * Load after baset-ui.js. The toolbar uses the icon Extension (baset-ui-icons.css).
 * A light in-browser editor on a 2D canvas, with no libraries: crop, rotate, flip, zoom, pan,
 * resize, brightness / contrast / saturation, undo / redo and export (PNG, JPEG, WebP).
 * Registered as "imageeditor" so the attribute and events match the task: data-bui-imageeditor and
 * bui:imageeditor:*. BUI.imageEditor is the same function. BUI.imageEditor.edit() opens it in BUI.dialog.
 */
(function (window, document) {
    'use strict';

    var BUI = window.BUI;
    if (!BUI || typeof BUI.register !== 'function') {
        if (window.console) window.console.warn('[BUI] Image Editor: load baset-ui.js before baset-ui-image-editor.js.');
        return;
    }

    var RAD = Math.PI / 180;
    var PREVIEW_MAX = 2560;      /* longest edge of the working copy used for the live preview */
    var MAX_SIDE = 16384;        /* canvas safety limit for exported images */
    var MAX_AREA = 268435456;    /* 16384 x 16384 */
    var HISTORY_MAX = 100;
    var ZOOM_MAX = 8;
    var HANDLES = ['nw', 'n', 'ne', 'e', 'se', 's', 'sw', 'w'];
    var HANDLE_POS = { nw: 'posTopLeft', n: 'posTop', ne: 'posTopRight', e: 'posRight', se: 'posBottomRight', s: 'posBottom', sw: 'posBottomLeft', w: 'posLeft' };
    var MIME = { png: 'image/png', jpeg: 'image/jpeg', jpg: 'image/jpeg', webp: 'image/webp' };
    var EXT = { 'image/png': 'png', 'image/jpeg': 'jpg', 'image/webp': 'webp' };
    var TYPE_LABEL = { 'image/png': 'PNG', 'image/jpeg': 'JPEG', 'image/webp': 'WebP' };

    /* English fallback until a locale is active (same lesson as Task 13). Keys: imageEditor.* in assets/i18n/*.json */
    var EN = {
        label: 'Image editor', toolbar: 'Editing tools', stage: 'Image area', stageAlt: 'Image area: {alt}',
        hint: 'Arrow keys move the crop area. Alt with an arrow key resizes it. Shift makes each step ten times larger. Plus and minus zoom.',
        handleHint: 'Arrow keys move this handle. Shift makes each step ten times larger.',
        cropArea: 'Crop area, {width} by {height} pixels', handle: 'Crop handle, {position}',
        posTopLeft: 'top left', posTop: 'top', posTopRight: 'top right', posRight: 'right',
        posBottomRight: 'bottom right', posBottom: 'bottom', posBottomLeft: 'bottom left', posLeft: 'left',
        rotateLeft: 'Rotate left 90 degrees', rotateRight: 'Rotate right 90 degrees',
        flipH: 'Flip horizontally', flipV: 'Flip vertically',
        zoomIn: 'Zoom in', zoomOut: 'Zoom out', zoomFit: 'Fit to screen',
        undo: 'Undo', redo: 'Redo', reset: 'Reset all changes', compare: 'Show the original',
        secCrop: 'Crop', secRotate: 'Rotate', secAdjust: 'Adjust', secResize: 'Resize', secExport: 'Export',
        aspect: 'Aspect ratio', aspectFree: 'Free', aspectCustom: 'Custom', ratioW: 'Ratio width', ratioH: 'Ratio height',
        cropX: 'X', cropY: 'Y', cropW: 'Width', cropH: 'Height',
        angle: 'Angle', brightness: 'Brightness', contrast: 'Contrast', saturation: 'Saturation',
        resizeW: 'Width in pixels', resizeH: 'Height in pixels', keepRatio: 'Keep proportions', scale: 'Scale',
        outputSize: 'Output: {width} by {height} pixels',
        format: 'Format', quality: 'Quality', fileName: 'File name', exportBtn: 'Export image', apply: 'Apply',
        dialogTitle: 'Edit image',
        errLoad: 'The image could not be loaded. If it is on another site, that site must allow cross-origin access (CORS).',
        errDecode: 'The image could not be read. It may be damaged or in an unsupported format.',
        errType: 'This file is not an image.',
        errExport: 'The image could not be exported. It may be too large for this browser. Try a smaller size.',
        errNoImage: 'There is no image to edit.',
        announceCrop: 'Crop {width} by {height} pixels', announceAngle: 'Angle {angle} degrees',
        announceFlipH: 'Flipped horizontally', announceFlipV: 'Flipped vertically',
        announceZoom: 'Zoom {percent} percent', announceUndo: 'Undone', announceRedo: 'Redone',
        announceReset: 'All changes were reset', announceOriginal: 'Showing the original image',
        announceEdited: 'Showing the edited image', announceExported: 'Exported {width} by {height} pixels, {size}',
        announceLoaded: 'Image loaded, {width} by {height} pixels'
    };

    function fmt(text, params) {
        return String(text).replace(/\{(\w+)\}/g, function (m, k) { return params && params[k] !== undefined ? params[k] : m; });
    }
    function t(key, params) {
        var text;
        if (BUI.locale && BUI.locale.get()) text = BUI.locale.t('imageEditor.' + key, params);
        else text = EN[key];
        return fmt(text === undefined ? key : text, params);
    }
    function lang() { return (BUI.locale && BUI.locale.get()) || document.documentElement.lang || undefined; }
    function nf(n, digits) {
        try { return new Intl.NumberFormat(lang(), { maximumFractionDigits: digits === undefined ? 0 : digits }).format(n); }
        catch (e) { return String(Math.round(n)); }
    }
    function sizeText(bytes) {
        try {
            var units = [['gigabyte', 1073741824], ['megabyte', 1048576], ['kilobyte', 1024]];
            for (var i = 0; i < units.length; i++) {
                if (bytes >= units[i][1]) {
                    return new Intl.NumberFormat(lang(), { style: 'unit', unit: units[i][0], unitDisplay: 'narrow', maximumFractionDigits: 1 }).format(bytes / units[i][1]);
                }
            }
            return new Intl.NumberFormat(lang(), { style: 'unit', unit: 'byte', unitDisplay: 'narrow' }).format(bytes);
        } catch (e) { return bytes + ' B'; }
    }

    /* ---------------------------------------------------------------- */
    /* Small helpers                                                    */
    /* ---------------------------------------------------------------- */
    function clamp(v, a, b) { return Math.min(b, Math.max(a, v)); }
    function num(v, fallback) { v = Number(v); return isFinite(v) ? v : fallback; }
    function r3(v) { return Math.round(v * 1000) / 1000; }
    function mod(n, m) { return ((n % m) + m) % m; }
    function listen(target, type, handler, opts, bag) {
        target.addEventListener(type, handler, opts);
        bag.push(function () { target.removeEventListener(type, handler, opts); });
    }
    function mk(tag, cls, attrs) {
        var el = document.createElement(tag);
        if (cls) el.className = cls;
        if (attrs) for (var k in attrs) if (Object.prototype.hasOwnProperty.call(attrs, k) && attrs[k] !== null && attrs[k] !== undefined) el.setAttribute(k, attrs[k]);
        return el;
    }
    function icon(name, flip) {
        return mk('i', 'bui-icon-regular bui-icon-' + name + (flip ? ' bui-icon-flip-rtl' : ''), { 'aria-hidden': 'true' });
    }
    function failure(code, key, original) {
        var e = new Error(t(key));
        e.code = code;
        if (original) e.original = original;
        return e;
    }

    function normType(v) {
        if (typeof v !== 'string') return 'image/png';
        v = v.toLowerCase().replace(/^image\//, '');
        return MIME[v] || 'image/png';
    }
    var supportCache = {};
    function typeSupported(type) {
        if (type === 'image/png') return true;
        if (supportCache[type] === undefined) {
            try { supportCache[type] = document.createElement('canvas').toDataURL(type).indexOf('data:' + type) === 0; }
            catch (e) { supportCache[type] = false; }
        }
        return supportCache[type];
    }
    function supportedTypes() {
        return ['image/png', 'image/jpeg', 'image/webp'].filter(typeSupported);
    }

    /* "16:9", "16/9", 1.5, "free", null, 0 -> { r, w, h } or null */
    function parseRatio(v) {
        if (v === null || v === undefined || v === '' || v === 0 || v === 'free') return null;
        var w, h;
        if (typeof v === 'number') { w = v; h = 1; }
        else if (typeof v === 'string') {
            var m = v.trim().match(/^(\d+(?:\.\d+)?)\s*[:\/x]\s*(\d+(?:\.\d+)?)$/i);
            if (m) { w = parseFloat(m[1]); h = parseFloat(m[2]); } else { w = parseFloat(v); h = 1; }
        } else if (v && typeof v === 'object') { w = Number(v.width || v.w); h = Number(v.height || v.h); }
        if (!isFinite(w) || !isFinite(h) || w <= 0 || h <= 0) return undefined;
        return { r: w / h, w: r3(w), h: r3(h) };
    }

    /* ---------------------------------------------------------------- */
    /* Geometry (pure). Stage space: origin at the image centre, units  */
    /* are original image pixels, y grows downward, angles clockwise.   */
    /* ---------------------------------------------------------------- */
    function theta(s) { return (s.turns * 90 + s.fine) * RAD; }
    function footprint(s, W, H) {
        var a = theta(s), c = Math.abs(Math.cos(a)), n = Math.abs(Math.sin(a));
        return { w: W * c + H * n, h: W * n + H * c };
    }
    /* A rotated image has anti-aliased (semi-transparent) edge pixels, so the crop keeps a 2px margin inside it. */
    function fitsPoint(s, W, H, x, y) {
        var a = theta(s), c = Math.cos(a), n = Math.sin(a), m = s.fine !== 0 ? 2 : 0;
        return Math.abs(x * c + y * n) <= W / 2 - m + 1e-6 && Math.abs(-x * n + y * c) <= H / 2 - m + 1e-6;
    }
    function fitsRect(s, W, H, r) {
        return fitsPoint(s, W, H, r.x, r.y) && fitsPoint(s, W, H, r.x + r.w, r.y) &&
            fitsPoint(s, W, H, r.x, r.y + r.h) && fitsPoint(s, W, H, r.x + r.w, r.y + r.h);
    }
    function lerpRect(a, b, k) {
        return { x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k, w: a.w + (b.w - a.w) * k, h: a.h + (b.h - a.h) * k };
    }
    /* The fitting set along a segment between a valid rect and a candidate is an interval from the valid end (convexity). */
    function fitBetween(valid, cand, ok) {
        if (ok(cand)) return cand;
        var lo = 0, hi = 1;
        for (var i = 0; i < 28; i++) {
            var mid = (lo + hi) / 2;
            if (ok(lerpRect(valid, cand, mid))) lo = mid; else hi = mid;
        }
        return lerpRect(valid, cand, lo);
    }
    /* Scale a rect about its centre (or the origin if the centre is outside) until it fits. */
    function shrinkToFit(s, W, H, r) {
        function ok(q) { return fitsRect(s, W, H, q); }
        if (ok(r)) return r;
        var cx = r.x + r.w / 2, cy = r.y + r.h / 2;
        if (!fitsPoint(s, W, H, cx, cy)) { cx = 0; cy = 0; }
        var tiny = { x: cx, y: cy, w: 0, h: 0 };
        var target = { x: cx - r.w / 2, y: cy - r.h / 2, w: r.w, h: r.h };
        var lo = 0, hi = 1;
        for (var i = 0; i < 28; i++) {
            var mid = (lo + hi) / 2;
            var q = lerpRect(tiny, target, mid);
            q = { x: cx - q.w / 2, y: cy - q.h / 2, w: q.w, h: q.h };
            if (ok(q)) lo = mid; else hi = mid;
        }
        var w = target.w * lo, h = target.h * lo;
        return { x: cx - w / 2, y: cy - h / 2, w: w, h: h };
    }
    /* Largest rect with the given ratio centred on (cx, cy) that fits inside the box (w x h) and the image. */
    function ratioRect(s, W, H, ratio, cx, cy, boxW, boxH) {
        var w = boxW, h = w / ratio;
        if (h > boxH) { h = boxH; w = h * ratio; }
        return shrinkToFit(s, W, H, { x: cx - w / 2, y: cy - h / 2, w: w, h: h });
    }
    function rotateRect(r, clockwise) {
        return clockwise ? { x: -(r.y + r.h), y: r.x, w: r.h, h: r.w } : { x: r.y, y: -(r.x + r.w), w: r.h, h: r.w };
    }
    function resizeRect(handle, s0, dx, dy, ratio, min, ok) {
        var L = s0.x, R = s0.x + s0.w, T = s0.y, B = s0.y + s0.h;
        var west = handle.indexOf('w') >= 0, east = handle.indexOf('e') >= 0;
        var north = handle.indexOf('n') >= 0, south = handle.indexOf('s') >= 0;
        if (!ratio) {
            var a = s0;
            if (west || east) {
                var l = L, r = R;
                if (west) l = Math.min(L + dx, R - min);
                if (east) r = Math.max(R + dx, L + min);
                a = fitBetween(s0, { x: l, y: T, w: r - l, h: B - T }, ok);
            }
            if (north || south) {
                var tp = a.y, bt = a.y + a.h;
                if (north) tp = Math.min(T + dy, B - min);
                if (south) bt = Math.max(B + dy, T + min);
                a = fitBetween(a, { x: a.x, y: tp, w: a.w, h: bt - tp }, ok);
            }
            return a;
        }
        var l2 = L, r2 = R, t2 = T, b2 = B;
        if (west) l2 = L + dx; if (east) r2 = R + dx; if (north) t2 = T + dy; if (south) b2 = B + dy;
        var w = r2 - l2, h = b2 - t2;
        var mw = Math.max(min, min * ratio), mh = mw / ratio;
        var cx = (L + R) / 2, cy = (T + B) / 2, cand;
        if ((west || east) && (north || south)) {
            var w2 = Math.max(w, h * ratio, mw), h2 = w2 / ratio;
            var ax = west ? R : L, ay = north ? B : T;
            cand = { x: west ? ax - w2 : ax, y: north ? ay - h2 : ay, w: w2, h: h2 };
        } else if (west || east) {
            var w3 = Math.max(w, mw), h3 = w3 / ratio;
            cand = { x: west ? R - w3 : L, y: cy - h3 / 2, w: w3, h: h3 };
        } else {
            var h4 = Math.max(h, mh), w4 = h4 * ratio;
            cand = { x: cx - w4 / 2, y: north ? B - h4 : T, w: w4, h: h4 };
        }
        return fitBetween(s0, cand, ok);
    }
    function moveRect(s0, dx, dy, ok) {
        var a = fitBetween(s0, { x: s0.x + dx, y: s0.y, w: s0.w, h: s0.h }, ok);
        return fitBetween(a, { x: a.x, y: s0.y + dy, w: a.w, h: a.h }, ok);
    }
    /* Crop snapped to the pixel lattice of the source, so a crop at angle 0 copies pixels exactly. */
    function snapCrop(s, W, H, c) {
        var odd = s.turns % 2 === 1;
        var ox = (odd ? H : W) / 2, oy = (odd ? W : H) / 2;
        var x0 = Math.round(c.x + ox) - ox, x1 = Math.round(c.x + c.w + ox) - ox;
        var y0 = Math.round(c.y + oy) - oy, y1 = Math.round(c.y + c.h + oy) - oy;
        if (x1 - x0 < 1) x1 = x0 + 1;
        if (y1 - y0 < 1) y1 = y0 + 1;
        return { x: x0, y: y0, w: x1 - x0, h: y1 - y0 };
    }
    function minCrop(W, H) { return Math.max(1, Math.min(8, Math.floor(Math.min(W, H) / 4))); }

    /* ---------------------------------------------------------------- */
    /* Pixel adjustments, used when the canvas has no native filter     */
    /* (Safari before 18). Same formulas as the CSS filter functions.   */
    /* ---------------------------------------------------------------- */
    function filterString(b, c, s) {
        var parts = [];
        if (b !== 0) parts.push('brightness(' + r3(1 + b / 100) + ')');
        if (c !== 0) parts.push('contrast(' + r3(1 + c / 100) + ')');
        if (s !== 0) parts.push('saturate(' + r3(1 + s / 100) + ')');
        return parts.length ? parts.join(' ') : 'none';
    }
    function adjustPixels(data, b, c, s) {
        var bf = 1 + b / 100, cf = 1 + c / 100, sf = 1 + s / 100;
        var m0 = 0.213 + 0.787 * sf, m1 = 0.715 - 0.715 * sf, m2 = 0.072 - 0.072 * sf;
        var m3 = 0.213 - 0.213 * sf, m4 = 0.715 + 0.285 * sf, m6 = 0.213 - 0.213 * sf, m7 = 0.715 - 0.715 * sf, m8 = 0.072 + 0.928 * sf;
        var off = 0.5 - 0.5 * cf;
        for (var i = 0; i < data.length; i += 4) {
            var r = data[i] / 255, g = data[i + 1] / 255, bl = data[i + 2] / 255;
            r *= bf; g *= bf; bl *= bf;
            r = r < 0 ? 0 : r > 1 ? 1 : r; g = g < 0 ? 0 : g > 1 ? 1 : g; bl = bl < 0 ? 0 : bl > 1 ? 1 : bl;
            r = r * cf + off; g = g * cf + off; bl = bl * cf + off;
            r = r < 0 ? 0 : r > 1 ? 1 : r; g = g < 0 ? 0 : g > 1 ? 1 : g; bl = bl < 0 ? 0 : bl > 1 ? 1 : bl;
            var nr = m0 * r + m1 * g + m2 * bl, ng = m3 * r + m4 * g + m2 * bl, nb = m6 * r + m7 * g + m8 * bl;
            data[i] = nr < 0 ? 0 : nr > 1 ? 255 : nr * 255 + 0.5;
            data[i + 1] = ng < 0 ? 0 : ng > 1 ? 255 : ng * 255 + 0.5;
            data[i + 2] = nb < 0 ? 0 : nb > 1 ? 255 : nb * 255 + 0.5;
        }
    }
    /* Runs adjustPixels in row chunks so a large export does not freeze the page. */
    function adjustCanvasAsync(canvas, b, c, s) {
        return new Promise(function (resolve, reject) {
            var ctx = canvas.getContext('2d');
            var rows = Math.max(1, Math.floor(2000000 / canvas.width)), y = 0;
            function step() {
                try {
                    var h = Math.min(rows, canvas.height - y);
                    if (h <= 0) { resolve(); return; }
                    var img = ctx.getImageData(0, y, canvas.width, h);
                    adjustPixels(img.data, b, c, s);
                    ctx.putImageData(img, 0, y);
                    y += h;
                    window.setTimeout(step, 0);
                } catch (e) { reject(e); }
            }
            step();
        });
    }

    /* ---------------------------------------------------------------- */
    /* Loading: Blob -> oriented bitmap. Decision (EXIF): rely on        */
    /* createImageBitmap(..., { imageOrientation: "from-image" }) and the */
    /* <img> fallback, both of which apply the EXIF orientation. EXIF is  */
    /* never parsed by hand, and exported files carry no EXIF.            */
    /* ---------------------------------------------------------------- */
    function toBlob(source) {
        if (typeof Blob !== 'undefined' && source instanceof Blob) return Promise.resolve(source);
        if (typeof HTMLImageElement !== 'undefined' && source instanceof HTMLImageElement) source = source.currentSrc || source.src;
        if (typeof source !== 'string' || !source) return Promise.reject(failure('load', 'errNoImage'));
        return fetch(source, { mode: 'cors', credentials: 'omit' }).then(function (res) {
            if (!res.ok) throw failure('load', 'errLoad');
            return res.blob();
        }, function (e) { throw failure('cors', 'errLoad', e); });
    }
    function viaImage(blob) {
        return new Promise(function (resolve, reject) {
            var url = URL.createObjectURL(blob), img = new Image();
            function done() { URL.revokeObjectURL(url); }
            img.onload = function () {
                done();
                var w = img.naturalWidth, h = img.naturalHeight;
                if (!w || !h) { reject(failure('decode', 'errDecode')); return; }
                var cv = document.createElement('canvas');
                cv.width = w; cv.height = h;
                cv.getContext('2d').drawImage(img, 0, 0, w, h);
                resolve(cv);
            };
            img.onerror = function () { done(); reject(failure('decode', 'errDecode')); };
            img.src = url;
        });
    }
    function decode(blob) {
        if (typeof createImageBitmap !== 'function') return viaImage(blob);
        return createImageBitmap(blob, { imageOrientation: 'from-image' }).catch(function (e) {
            if (e && e.name === 'TypeError') return createImageBitmap(blob);
            throw e;
        }).catch(function () { return viaImage(blob); });
    }
    function release(x) {
        if (!x) return;
        if (typeof x.close === 'function') { try { x.close(); } catch (e) { /* already closed */ } }
        else if (x.getContext) { x.width = 0; x.height = 0; }
    }
    function baseName(source, blob) {
        var n = (blob && blob.name) || '';
        if (!n && typeof source === 'string' && source.indexOf('data:') !== 0 && source.indexOf('blob:') !== 0) {
            n = source.split('#')[0].split('?')[0].split('/').pop() || '';
            try { n = decodeURIComponent(n); } catch (e) { /* keep as is */ }
        }
        return n.replace(/\.[a-z0-9]{2,5}$/i, '');
    }
    function safeName(n) { return String(n).replace(/\.(png|jpe?g|webp|gif|bmp|svg|avif)$/i, '').replace(/[\\\/:*?"<>|\u0000-\u001f]+/g, '-').replace(/^\.+/, '').trim(); }

    var DEFAULTS = {
        source: null, aspectRatio: null, outputType: 'image/png', quality: 0.92,
        maxWidth: 0, maxHeight: 0, name: '', alt: '', compare: true, exportButton: true
    };

    function sanitize(next, current, log) {
        var out = {};
        function bad(k, why) { log.warn('Invalid option "' + k + '": ' + why + ' The previous value was kept.'); }
        Object.keys(next).forEach(function (k) {
            var v = next[k];
            switch (k) {
                case 'source': out.source = v; break;
                case 'aspectRatio':
                    var pr = parseRatio(v);
                    if (pr === undefined) bad(k, 'use a number, "W:H" or "free".'); else out.aspectRatio = pr;
                    break;
                case 'outputType':
                    var ty = normType(v);
                    if (!typeSupported(ty)) { log.warn('"' + ty + '" is not supported by this browser. PNG is used.'); ty = 'image/png'; }
                    out.outputType = ty;
                    break;
                case 'quality':
                    if (typeof v !== 'number' || !isFinite(v) || v < 0.01 || v > 1) bad(k, 'use a number from 0.01 to 1.'); else out.quality = v;
                    break;
                case 'maxWidth': case 'maxHeight':
                    if (typeof v !== 'number' || !isFinite(v) || v < 0) bad(k, 'use a number of pixels (0 means no limit).'); else out[k] = Math.floor(v);
                    break;
                case 'name': case 'alt': out[k] = String(v); break;
                case 'compare': case 'exportButton': out[k] = !!v; break;
                default: log.warn('Unknown option "' + k + '" was ignored.');
            }
        });
        return out;
    }

    /* ---------------------------------------------------------------- */
    /* The component                                                    */
    /* ---------------------------------------------------------------- */
    function create(el, options, ctx) {
        var log = ctx.log;
        var bag = [];            /* cleanup functions */
        var texts = [];          /* [{ node, key, attr, params }] re-rendered on locale change */
        var tips = [];           /* [{ btn, key, extra, inst }] */
        var original = { cls: el.className, html: el.innerHTML, role: el.getAttribute('role'), label: el.getAttribute('aria-label'), busy: el.getAttribute('aria-busy') };
        var opts = { source: null, aspectRatio: null, outputType: DEFAULTS.outputType, quality: DEFAULTS.quality, maxWidth: 0, maxHeight: 0, name: '', alt: '', compare: true, exportButton: true };
        var initial = sanitize({
            aspectRatio: options.aspectRatio, outputType: options.outputType, quality: options.quality, maxWidth: options.maxWidth,
            maxHeight: options.maxHeight, name: options.name, alt: options.alt, compare: options.compare, exportButton: options.exportButton
        }, opts, log);
        Object.keys(initial).forEach(function (k) { opts[k] = initial[k]; });

        var S = null;                 /* edit state */
        var W = 0, H = 0;             /* natural size of the oriented source */
        var blob = null, srcBase = '', preview = null, fullKeep = null;
        var history = [], hIdx = 0, hSnap = '', initialS = null;
        var token = 0, ready = false, destroyed = false, comparing = false, busy = false;
        var view = { zoom: 1, cx: 0, cy: 0 };
        var vw = 0, vh = 0, dpr = 1, frame = 0, rotBase = null, kbTimer = 0, announceTimer = 0, pendingAnnounce = null;
        var drag = null, pointers = {}, customOpen = false;
        var ratioState = opts.aspectRatio;   /* { r, w, h } | null, applied after load */
        var exportQueue = Promise.resolve();

        /* ---------- DOM ---------- */
        var PAD = 14;
        el.className = (original.cls ? original.cls + ' ' : '') + 'bui-image-editor is-empty';
        el.innerHTML = '';
        el.setAttribute('role', 'group');
        function text(node, key, attr, params) { texts.push({ node: node, key: key, attr: attr || null, params: params || null }); return node; }

        var toolbar = mk('div', 'bui-image-editor__toolbar', { role: 'toolbar', 'aria-orientation': 'horizontal' });
        text(toolbar, 'toolbar', 'aria-label');
        var stage = mk('div', 'bui-image-editor__stage', { dir: 'ltr', tabindex: '0', role: 'group' });
        var canvas = mk('canvas', 'bui-image-editor__canvas', { 'aria-hidden': 'true' });
        var g = canvas.getContext('2d');
        var cropEl = mk('div', 'bui-image-editor__crop', { tabindex: '0', role: 'group' });
        var hintId = BUI.utils.uid('bui-ie-hint'), handleHintId = BUI.utils.uid('bui-ie-hh');
        var hint = mk('span', 'bui-visually-hidden', { id: hintId }); text(hint, 'hint');
        var handleHint = mk('span', 'bui-visually-hidden', { id: handleHintId }); text(handleHint, 'handleHint');
        cropEl.setAttribute('aria-describedby', hintId);
        stage.setAttribute('aria-describedby', hintId);
        var handleEls = {};
        HANDLES.forEach(function (h) {
            var b = mk('button', 'bui-image-editor__handle bui-image-editor__handle--' + h, { type: 'button', 'data-handle': h, 'aria-describedby': handleHintId });
            text(b, 'handle', 'aria-label', function () { return { position: t(HANDLE_POS[h]) }; });
            handleEls[h] = b;
            cropEl.appendChild(b);
        });
        var message = mk('div', 'bui-image-editor__message', { role: 'status' });
        var panel = mk('div', 'bui-image-editor__panel');
        var live = mk('div', 'bui-visually-hidden', { role: 'status', 'aria-live': 'polite', 'aria-atomic': 'true' });
        stage.appendChild(canvas); stage.appendChild(cropEl); stage.appendChild(message); stage.appendChild(hint); stage.appendChild(handleHint);
        el.appendChild(toolbar); el.appendChild(stage); el.appendChild(panel); el.appendChild(live);
        text(el, 'label', 'aria-label');
        if (original.label) { el.setAttribute('aria-label', original.label); texts = texts.filter(function (x) { return x.node !== el; }); }

        /* ---------- toolbar ---------- */
        var tbButtons = {};
        function tbButton(name, iconName, flip, extraTip, run, toggle) {
            var b = mk('button', 'bui-btn bui-btn--ghost bui-btn--secondary bui-btn--icon bui-btn--sm', { type: 'button', tabindex: '-1' });
            b.appendChild(icon(iconName, flip));
            text(b, name, 'aria-label');
            if (toggle) b.setAttribute('aria-pressed', 'false');
            listen(b, 'click', function () { if (b.getAttribute('aria-disabled') === 'true') return; run(); }, false, bag);
            tbButtons[name] = b;
            tips.push({ btn: b, key: name, extra: extraTip || '', inst: null });
            toolbar.appendChild(b);
            return b;
        }
        function tbSep() { toolbar.appendChild(mk('span', 'bui-image-editor__sep', { 'aria-hidden': 'true' })); }

        /* ---------- panel builders ---------- */
        function section(key) {
            var fs = mk('fieldset', 'bui-image-editor__section');
            var lg = mk('legend', 'bui-image-editor__legend'); text(lg, key);
            fs.appendChild(lg); panel.appendChild(fs);
            return fs;
        }
        function numInput(min, max, step) {
            return mk('input', 'bui-input bui-input--sm', { type: 'number', min: min, max: max, step: step, inputmode: 'decimal' });
        }
        function field(key, input, flag) {
            var id = input.id || (input.id = BUI.utils.uid('bui-ie'));
            var wrap = mk('div', 'bui-image-editor__field' + (flag ? ' ' + flag : ''));
            var lab = mk('label', 'bui-form-label', { 'for': id }); text(lab, key);
            wrap.appendChild(lab); wrap.appendChild(input);
            return wrap;
        }
        function rangeRow(key, min, max, step) {
            var input = mk('input', 'bui-range bui-range--sm', { type: 'range', min: min, max: max, step: step });
            var id = input.id = BUI.utils.uid('bui-ie');
            var wrap = mk('div', 'bui-image-editor__field');
            var head = mk('div', 'bui-image-editor__field-head');
            var lab = mk('label', 'bui-form-label', { 'for': id }); text(lab, key);
            var out = mk('output', 'bui-image-editor__value', { 'for': id });
            head.appendChild(lab); head.appendChild(out);
            wrap.appendChild(head); wrap.appendChild(input);
            return { wrap: wrap, input: input, out: out };
        }
        function radio(name, value, key, label) {
            var id = BUI.utils.uid('bui-ie');
            var wrap = mk('div', 'bui-radio bui-radio--inline');
            var input = mk('input', 'bui-radio__input', { type: 'radio', name: name, id: id, value: value });
            var lab = mk('label', 'bui-radio__label', { 'for': id });
            if (key) text(lab, key); else lab.textContent = label;
            wrap.appendChild(input); wrap.appendChild(lab);
            return { wrap: wrap, input: input };
        }

        var C = {};   /* controls */
        var secCrop = section('secCrop');
        var ratioGroupName = BUI.utils.uid('bui-ie-ratio');
        var ratioBox = mk('div', 'bui-image-editor__radios', { role: 'radiogroup' });
        text(ratioBox, 'aspect', 'aria-label');
        C.ratio = {};
        [['free', 'aspectFree', null], ['1:1', null, '1:1'], ['4:3', null, '4:3'], ['16:9', null, '16:9'], ['custom', 'aspectCustom', null]].forEach(function (d) {
            var r = radio(ratioGroupName, d[0], d[1], d[2]);
            C.ratio[d[0]] = r.input; ratioBox.appendChild(r.wrap);
        });
        secCrop.appendChild(ratioBox);
        C.rw = numInput(0.1, 100, 'any'); C.rh = numInput(0.1, 100, 'any');
        var customRow = mk('div', 'bui-image-editor__pair'); customRow.hidden = true;
        customRow.appendChild(field('ratioW', C.rw)); customRow.appendChild(field('ratioH', C.rh));
        secCrop.appendChild(customRow);
        C.cx = numInput(0, '', 1); C.cy = numInput(0, '', 1); C.cw = numInput(1, '', 1); C.ch = numInput(1, '', 1);
        var cropGrid = mk('div', 'bui-image-editor__grid2');
        cropGrid.appendChild(field('cropX', C.cx)); cropGrid.appendChild(field('cropY', C.cy));
        cropGrid.appendChild(field('cropW', C.cw)); cropGrid.appendChild(field('cropH', C.ch));
        secCrop.appendChild(cropGrid);

        var secRot = section('secRotate');
        C.angle = rangeRow('angle', -45, 45, 0.5); secRot.appendChild(C.angle.wrap);

        var secAdj = section('secAdjust');
        C.br = rangeRow('brightness', -100, 100, 1); C.co = rangeRow('contrast', -100, 100, 1); C.sa = rangeRow('saturation', -100, 100, 1);
        secAdj.appendChild(C.br.wrap); secAdj.appendChild(C.co.wrap); secAdj.appendChild(C.sa.wrap);

        var secSize = section('secResize');
        C.rzw = numInput(1, MAX_SIDE, 1); C.rzh = numInput(1, MAX_SIDE, 1);
        var sizeGrid = mk('div', 'bui-image-editor__grid2');
        sizeGrid.appendChild(field('resizeW', C.rzw)); sizeGrid.appendChild(field('resizeH', C.rzh));
        secSize.appendChild(sizeGrid);
        var lockId = BUI.utils.uid('bui-ie');
        var lockWrap = mk('div', 'bui-switch');
        C.lock = mk('input', 'bui-switch__input', { type: 'checkbox', role: 'switch', id: lockId }); C.lock.checked = true;
        var lockLab = mk('label', 'bui-switch__label', { 'for': lockId }); text(lockLab, 'keepRatio');
        lockWrap.appendChild(C.lock); lockWrap.appendChild(lockLab); secSize.appendChild(lockWrap);
        C.scale = rangeRow('scale', 5, 200, 1); secSize.appendChild(C.scale.wrap);
        C.outText = mk('p', 'bui-image-editor__summary'); secSize.appendChild(C.outText);

        var secExp = section('secExport');
        var fmtName = BUI.utils.uid('bui-ie-fmt');
        var fmtBox = mk('div', 'bui-image-editor__radios', { role: 'radiogroup' });
        text(fmtBox, 'format', 'aria-label');
        C.fmt = {};
        supportedTypes().forEach(function (ty) { var r = radio(fmtName, ty, null, TYPE_LABEL[ty]); C.fmt[ty] = r.input; fmtBox.appendChild(r.wrap); });
        secExp.appendChild(fmtBox);
        C.quality = rangeRow('quality', 10, 100, 1); secExp.appendChild(C.quality.wrap);
        C.name = mk('input', 'bui-input bui-input--sm', { type: 'text', autocomplete: 'off', spellcheck: 'false' });
        secExp.appendChild(field('fileName', C.name));
        C.exportBtn = mk('button', 'bui-btn bui-btn--sm', { type: 'button' }); text(C.exportBtn, 'exportBtn');
        var exportRow = mk('div', 'bui-image-editor__actions'); exportRow.appendChild(C.exportBtn); secExp.appendChild(exportRow);

        /* ---------- text rendering (i18n) ---------- */
        function renderTexts() {
            texts.forEach(function (x) {
                var v = t(x.key, x.params ? x.params() : undefined);
                if (x.attr) x.node.setAttribute(x.attr, v); else x.node.textContent = v;
            });
            tips.forEach(function (x) {
                var label = t(x.key) + (x.extra ? ' (' + x.extra + ')' : '');
                if (x.inst) x.inst.update({ content: label }); else x.btn.setAttribute('title', label);
            });
            stage.setAttribute('aria-label', opts.alt ? t('stageAlt', { alt: opts.alt }) : t('stage'));
            if (S) { syncCropLabel(); outSummary(); }
        }
        listen(document, 'bui:locale:change', function () { renderTexts(); if (S) syncUI(); }, false, bag);

        /* ---------- helpers on state ---------- */
        function clone(o) { return JSON.parse(JSON.stringify(o)); }
        function okRect(r) { return fitsRect(S, W, H, r); }
        function fp() { return footprint(S, W, H); }
        function scaleK() {
            var f = fp();
            var fit = Math.min((vw - 2 * PAD) / f.w, (vh - 2 * PAD) / f.h);
            if (!(fit > 0)) fit = 0.01;
            return fit * view.zoom;
        }
        function clampView() {
            if (view.zoom <= 1.0001) { view.cx = 0; view.cy = 0; return; }
            var f = fp();
            view.cx = clamp(view.cx, -f.w / 2, f.w / 2);
            view.cy = clamp(view.cy, -f.h / 2, f.h / 2);
        }
        function announce(key, params) {
            pendingAnnounce = { key: key, params: params };
            window.clearTimeout(announceTimer);
            announceTimer = window.setTimeout(function () {
                if (!pendingAnnounce) return;
                live.textContent = t(pendingAnnounce.key, pendingAnnounce.params);
                pendingAnnounce = null;
            }, 250);
        }
        function cropOut() {
            var f = fp();
            return { x: Math.round(S.crop.x + f.w / 2), y: Math.round(S.crop.y + f.h / 2), width: Math.round(S.crop.w), height: Math.round(S.crop.h) };
        }
        function angleTotal() { return r3(mod(S.turns * 90 + S.fine + 180, 360) - 180); }
        function outputSize(o, cropI) {
            o = o || {};
            cropI = cropI || snapCrop(S, W, H, S.crop);
            var w, h;
            if (o.scale > 0) { w = cropI.w * o.scale; h = cropI.h * o.scale; }
            else if (o.width > 0 || o.height > 0) {
                w = o.width > 0 ? o.width : cropI.w * (o.height / cropI.h);
                h = o.height > 0 ? o.height : cropI.h * (o.width / cropI.w);
            } else { w = cropI.w * S.sx; h = cropI.h * S.sy; }
            var mw = o.maxWidth !== undefined ? o.maxWidth : opts.maxWidth, mh = o.maxHeight !== undefined ? o.maxHeight : opts.maxHeight;
            var f = 1;
            if (mw > 0 && w > mw) f = Math.min(f, mw / w);
            if (mh > 0 && h > mh) f = Math.min(f, mh / h);
            w *= f; h *= f;
            if (w > MAX_SIDE || h > MAX_SIDE || w * h > MAX_AREA) {
                f = Math.min(MAX_SIDE / w, MAX_SIDE / h, Math.sqrt(MAX_AREA / (w * h)));
                w *= f; h *= f;
            }
            return { w: Math.max(1, Math.round(w)), h: Math.max(1, Math.round(h)) };
        }

        /* ---------- rendering ---------- */
        function schedule() { if (!frame && !destroyed) frame = window.requestAnimationFrame(draw); }
        function positionCrop() {
            if (!ready || comparing || !S) { cropEl.hidden = true; return; }
            cropEl.hidden = false;
            var k = scaleK(), c = S.crop;
            cropEl.style.left = (vw / 2 + (c.x - view.cx) * k) + 'px';
            cropEl.style.top = (vh / 2 + (c.y - view.cy) * k) + 'px';
            cropEl.style.width = (c.w * k) + 'px';
            cropEl.style.height = (c.h * k) + 'px';
        }
        function draw() {
            frame = 0;
            if (destroyed) return;
            var cw = canvas.width, ch = canvas.height;
            g.setTransform(1, 0, 0, 1, 0, 0);
            g.clearRect(0, 0, cw, ch);
            if (!ready || !S || !vw || !vh) { positionCrop(); return; }
            g.imageSmoothingEnabled = true;
            g.imageSmoothingQuality = 'high';
            var nativeFilter = 'filter' in g;
            var adj = (S.br !== 0 || S.co !== 0 || S.sa !== 0) && !comparing;
            if (comparing) {
                var kc = Math.min((vw - 2 * PAD) / W, (vh - 2 * PAD) / H) * dpr;
                g.setTransform(kc, 0, 0, kc, cw / 2, ch / 2);
            } else {
                var k = scaleK() * dpr;
                g.setTransform(k, 0, 0, k, cw / 2 - view.cx * k, ch / 2 - view.cy * k);
                g.rotate(theta(S));
                g.scale(S.fx ? -1 : 1, S.fy ? -1 : 1);
                if (adj && nativeFilter) g.filter = filterString(S.br, S.co, S.sa);
            }
            g.drawImage(preview, -W / 2, -H / 2, W, H);
            if (nativeFilter) g.filter = 'none';
            else if (adj) {
                try {
                    g.setTransform(1, 0, 0, 1, 0, 0);
                    var img = g.getImageData(0, 0, cw, ch);
                    adjustPixels(img.data, S.br, S.co, S.sa);
                    g.putImageData(img, 0, 0);
                } catch (e) { /* ignore */ }
            }
            positionCrop();
        }
        function measure() {
            var w = stage.clientWidth, h = stage.clientHeight;
            dpr = window.devicePixelRatio || 1;
            if (w === vw && h === vh && canvas.width) return;
            vw = w; vh = h;
            canvas.width = Math.max(1, Math.round(vw * dpr));
            canvas.height = Math.max(1, Math.round(vh * dpr));
            schedule();
        }
        if (typeof ResizeObserver === 'function') {
            var ro = new ResizeObserver(function () { measure(); });
            ro.observe(stage);
            bag.push(function () { ro.disconnect(); });
        } else listen(window, 'resize', measure, false, bag);

        /* ---------- state, history ---------- */
        function freshState() {
            return { turns: 0, fine: 0, fx: false, fy: false, crop: { x: -W / 2, y: -H / 2, w: W, h: H },
                br: 0, co: 0, sa: 0, sx: 1, sy: 1, ratio: null, rw: 0, rh: 0 };
        }
        function stateKey() {
            var c = S.crop;
            return JSON.stringify([S.turns, r3(S.fine), S.fx, S.fy, r3(c.x), r3(c.y), r3(c.w), r3(c.h), S.br, S.co, S.sa, r3(S.sx), r3(S.sy), S.ratio ? r3(S.ratio) : 0]);
        }
        function getState() {
            if (!S) return { loaded: false };
            var o = outputSize();
            return {
                loaded: true, naturalWidth: W, naturalHeight: H, crop: cropOut(), angle: angleTotal(), flipX: S.fx, flipY: S.fy,
                brightness: S.br, contrast: S.co, saturation: S.sa, zoom: r3(view.zoom), scaleX: r3(S.sx), scaleY: r3(S.sy),
                aspectRatio: S.ratio ? r3(S.ratio) : null, output: { width: o.w, height: o.h }, canUndo: hIdx > 0, canRedo: hIdx < history.length - 1
            };
        }
        function emitChange(source) {
            ctx.trigger('change', { state: getState(), source: source, canUndo: hIdx > 0, canRedo: hIdx < history.length - 1 });
        }
        function commit(source) {
            window.clearTimeout(kbTimer); kbTimer = 0;
            rotBase = null;
            var key = stateKey();
            if (key === hSnap) { syncUI(); schedule(); return false; }
            history.length = hIdx + 1;
            history.push(clone(S));
            if (history.length > HISTORY_MAX) history.shift();
            hIdx = history.length - 1;
            hSnap = key;
            syncUI(); schedule();
            emitChange(source || 'user');
            return true;
        }
        function flush() { if (kbTimer) { window.clearTimeout(kbTimer); kbTimer = 0; commit('user'); } }
        function deferCommit() { window.clearTimeout(kbTimer); kbTimer = window.setTimeout(function () { kbTimer = 0; commit('user'); }, 500); }
        function restore(i, source) {
            hIdx = i; S = clone(history[i]); hSnap = stateKey(); rotBase = null; customOpen = false;
            ratioState = S.ratio ? { r: S.ratio, w: S.rw, h: S.rh } : null;
            clampView(); syncUI(); schedule(); emitChange(source);
        }
        function undo() {
            if (!ready) return api;
            flush();
            if (hIdx > 0) { restore(hIdx - 1, 'undo'); announce('announceUndo'); }
            return api;
        }
        function redo() {
            if (!ready) return api;
            flush();
            if (hIdx < history.length - 1) { restore(hIdx + 1, 'redo'); announce('announceRedo'); }
            return api;
        }
        function reset() {
            if (!ready) return api;
            flush();
            S = clone(initialS); customOpen = false;
            ratioState = S.ratio ? { r: S.ratio, w: S.rw, h: S.rh } : null;
            view.zoom = 1; view.cx = 0; view.cy = 0;
            commit('reset');
            announce('announceReset');
            return api;
        }

        /* ---------- operations ---------- */
        function rotateView(cw) {
            var cx = view.cx, cy = view.cy;
            if (cw) { view.cx = -cy; view.cy = cx; } else { view.cx = cy; view.cy = -cx; }
        }
        function swapRatio() { if (S.ratio) { S.ratio = 1 / S.ratio; var tmp = S.rw; S.rw = S.rh; S.rh = tmp; ratioState = { r: S.ratio, w: S.rw, h: S.rh }; } }
        function rotate90(cw, source) {
            if (!ready) return api;
            flush();
            S.turns = mod(S.turns + (cw ? 1 : -1), 4);
            S.crop = rotateRect(S.crop, cw);
            swapRatio(); rotateView(cw); clampView();
            commit(source || 'user');
            announce('announceAngle', { angle: nf(angleTotal(), 1) });
            return api;
        }
        function setAngle(total, source) {
            if (!ready) return api;
            flush();
            total = num(total, 0);
            var tn = Math.round(total / 90), fine = r3(total - tn * 90);
            var dt = mod(tn - S.turns, 4), c = S.crop, i;
            for (i = 0; i < dt; i++) { c = rotateRect(c, true); rotateView(true); if (S.ratio) swapRatio(); }
            S.turns = mod(tn, 4); S.fine = fine;
            S.crop = shrinkToFit(S, W, H, c);
            clampView();
            commit(source || 'user');
            announce('announceAngle', { angle: nf(angleTotal(), 1) });
            return api;
        }
        function flip(axis, source) {
            if (!ready) return api;
            flush();
            var horizontal = axis === 'h' || axis === 'horizontal' || axis === 'x';
            S.turns = mod(-S.turns, 4); S.fine = r3(-S.fine);
            var c = S.crop;
            if (horizontal) { S.fx = !S.fx; S.crop = { x: -(c.x + c.w), y: c.y, w: c.w, h: c.h }; view.cx = -view.cx; }
            else { S.fy = !S.fy; S.crop = { x: c.x, y: -(c.y + c.h), w: c.w, h: c.h }; view.cy = -view.cy; }
            commit(source || 'user');
            announce(horizontal ? 'announceFlipH' : 'announceFlipV');
            return api;
        }
        function setCrop(rect, source) {
            if (!ready) return api;
            flush();
            if (rect === null || rect === undefined) {
                var f = fp();
                var full = { x: -f.w / 2, y: -f.h / 2, w: f.w, h: f.h };
                S.crop = S.ratio ? ratioRect(S, W, H, S.ratio, 0, 0, f.w, f.h) : shrinkToFit(S, W, H, full);
            } else {
                var fp2 = fp(), min = minCrop(W, H);
                var x = num(rect.x, NaN), y = num(rect.y, NaN), w = num(rect.width, NaN), h = num(rect.height, NaN);
                if (isNaN(x) || isNaN(y) || isNaN(w) || isNaN(h) || w <= 0 || h <= 0) { log.warn('crop(): use { x, y, width, height } in pixels.'); return api; }
                var cand = { x: x - fp2.w / 2, y: y - fp2.h / 2, w: Math.max(min, w), h: Math.max(min, h) };
                if (S.ratio) cand.h = cand.w / S.ratio;
                S.crop = fitBetween(shrinkToFit(S, W, H, S.crop), cand, okRect);
            }
            commit(source || 'api');
            announce('announceCrop', { width: nf(S.crop.w), height: nf(S.crop.h) });
            return api;
        }
        function setRatio(pr, source) {
            if (!ready) { ratioState = pr; return api; }
            flush();
            ratioState = pr;
            if (!pr) { S.ratio = null; S.rw = 0; S.rh = 0; }
            else {
                S.ratio = pr.r; S.rw = pr.w; S.rh = pr.h;
                var c = S.crop;
                S.crop = ratioRect(S, W, H, pr.r, c.x + c.w / 2, c.y + c.h / 2, c.w, c.h);
            }
            commit(source || 'user');
            announce('announceCrop', { width: nf(S.crop.w), height: nf(S.crop.h) });
            return api;
        }
        function setAdjust(a, source) {
            if (!ready) return api;
            flush();
            a = a || {};
            if (a.brightness !== undefined) S.br = Math.round(clamp(num(a.brightness, S.br), -100, 100));
            if (a.contrast !== undefined) S.co = Math.round(clamp(num(a.contrast, S.co), -100, 100));
            if (a.saturation !== undefined) S.sa = Math.round(clamp(num(a.saturation, S.sa), -100, 100));
            commit(source || 'api');
            return api;
        }
        function setSize(o, source) {
            if (!ready) return api;
            flush();
            o = o || {};
            var c = snapCrop(S, W, H, S.crop);
            if (o.scale > 0) { S.sx = S.sy = clamp(o.scale, 0.01, 100); }
            else if (o.width > 0 || o.height > 0) {
                var lock = o.lock !== false;
                if (o.width > 0) S.sx = o.width / c.w;
                if (o.height > 0) S.sy = o.height / c.h;
                if (lock && o.width > 0 && !(o.height > 0)) S.sy = S.sx;
                if (lock && o.height > 0 && !(o.width > 0)) S.sx = S.sy;
            }
            commit(source || 'api');
            return api;
        }
        function setZoom(z, ax, ay) {
            if (!ready) return api;
            z = clamp(num(z, 1), 1, ZOOM_MAX);
            if (ax === undefined) { ax = vw / 2; ay = vh / 2; }
            var k0 = scaleK();
            var px = view.cx + (ax - vw / 2) / k0, py = view.cy + (ay - vh / 2) / k0;
            view.zoom = z;
            var k1 = scaleK();
            view.cx = px - (ax - vw / 2) / k1; view.cy = py - (ay - vh / 2) / k1;
            clampView(); syncZoom(); schedule();
            announce('announceZoom', { percent: nf(z * 100) });
            return api;
        }
        function setCompare(on) {
            if (!ready || !opts.compare) on = false;
            if (on === comparing) return;
            comparing = on;
            tbButtons.compare.setAttribute('aria-pressed', on ? 'true' : 'false');
            el.classList.toggle('is-comparing', on);
            schedule();
            announce(on ? 'announceOriginal' : 'announceEdited');
        }

        /* ---------- UI sync ---------- */
        function setVal(input, v) { if (document.activeElement !== input) input.value = String(v); }
        function syncCropLabel() {
            if (!S) return;
            cropEl.setAttribute('aria-label', t('cropArea', { width: nf(S.crop.w), height: nf(S.crop.h) }));
        }
        function outSummary() {
            if (!S) return;
            var o = outputSize();
            C.outText.textContent = t('outputSize', { width: nf(o.w), height: nf(o.h) });
            setVal(C.rzw, o.w); setVal(C.rzh, o.h);
            setVal(C.scale.input, Math.round(S.sx * 100));
            C.scale.out.textContent = nf(S.sx * 100) + '%';
        }
        function syncCropFields() {
            if (!S) return;
            var c = cropOut(), f = fp();
            setVal(C.cx, c.x); setVal(C.cy, c.y); setVal(C.cw, c.width); setVal(C.ch, c.height);
            C.cx.max = String(Math.round(f.w)); C.cy.max = String(Math.round(f.h));
            C.cw.max = String(Math.round(f.w)); C.ch.max = String(Math.round(f.h));
            syncCropLabel(); outSummary();
        }
        function syncZoom() {
            tbButtons.zoomIn.setAttribute('aria-disabled', view.zoom >= ZOOM_MAX - 1e-6 ? 'true' : 'false');
            tbButtons.zoomOut.setAttribute('aria-disabled', view.zoom <= 1 + 1e-6 ? 'true' : 'false');
            tbButtons.zoomFit.setAttribute('aria-disabled', view.zoom <= 1 + 1e-6 && !view.cx && !view.cy ? 'true' : 'false');
        }
        function syncUI() {
            if (!S) return;
            syncCropFields();
            var label = S.ratio ? r3(S.rw) + ':' + r3(S.rh) : '';
            if (!S.ratio) customOpen = false;
            var preset = !S.ratio ? 'free' : customOpen ? 'custom' : (label === '1:1' || label === '4:3' || label === '16:9') ? label : 'custom';
            Object.keys(C.ratio).forEach(function (k) { C.ratio[k].checked = k === preset; });
            customRow.hidden = preset !== 'custom';
            if (S.ratio) { setVal(C.rw, S.rw); setVal(C.rh, S.rh); }
            C.angle.input.value = String(S.fine);
            C.angle.out.textContent = nf(S.fine, 1) + '\u00b0';
            C.angle.input.setAttribute('aria-valuetext', nf(S.fine, 1) + ' ' + '\u00b0');
            [['br', C.br], ['co', C.co], ['sa', C.sa]].forEach(function (p) {
                p[1].input.value = String(S[p[0]]);
                p[1].out.textContent = (S[p[0]] > 0 ? '+' : '') + nf(S[p[0]]);
            });
            Object.keys(C.fmt).forEach(function (k) { C.fmt[k].checked = k === opts.outputType; });
            var lossy = opts.outputType !== 'image/png';
            C.quality.wrap.hidden = !lossy;
            C.quality.input.value = String(Math.round(opts.quality * 100));
            C.quality.out.textContent = nf(opts.quality * 100) + '%';
            setVal(C.name, opts.name || srcBase || 'image');
            tbButtons.undo.setAttribute('aria-disabled', hIdx > 0 ? 'false' : 'true');
            tbButtons.redo.setAttribute('aria-disabled', hIdx < history.length - 1 ? 'false' : 'true');
            syncZoom();
        }
        function setReady(on) {
            ready = on;
            toolbar.inert = !on; panel.inert = !on;
            el.classList.toggle('is-empty', !on);
        }
        function showMessage(kind, key) {
            message.setAttribute('role', kind === 'error' ? 'alert' : 'status');
            message.textContent = key ? t(key) : '';
            message.setAttribute('data-kind', kind || '');
        }

        /* ---------- panel events ---------- */
        function onPanel(node, type, fn) { listen(node, type, fn, false, bag); }
        Object.keys(C.ratio).forEach(function (k) {
            onPanel(C.ratio[k], 'change', function () {
                if (!ready || !C.ratio[k].checked) return;
                customOpen = k === 'custom';
                if (k === 'free') setRatio(null);
                else if (k === 'custom') {
                    customRow.hidden = false;
                    var w = num(C.rw.value, 0) || 3, h = num(C.rh.value, 0) || 2;
                    C.rw.value = String(w); C.rh.value = String(h);
                    setRatio({ r: w / h, w: r3(w), h: r3(h) });
                } else { var pr = parseRatio(k); setRatio(pr); }
            });
        });
        function onCustomRatio() {
            var w = num(C.rw.value, 0), h = num(C.rh.value, 0);
            if (ready && w > 0 && h > 0) setRatio({ r: w / h, w: r3(w), h: r3(h) }); else syncUI();
        }
        onPanel(C.rw, 'change', onCustomRatio); onPanel(C.rh, 'change', onCustomRatio);
        function cropField(which) {
            return function () {
                if (!ready) return;
                flush();
                var f = fp(), min = minCrop(W, H), c = S.crop;
                var v = num(this.value, NaN);
                if (isNaN(v)) { syncUI(); return; }
                var cand = { x: c.x, y: c.y, w: c.w, h: c.h };
                if (which === 'x') cand.x = v - f.w / 2;
                else if (which === 'y') cand.y = v - f.h / 2;
                else if (which === 'w') { cand.w = Math.max(min, v); if (S.ratio) cand.h = cand.w / S.ratio; }
                else { cand.h = Math.max(min, v); if (S.ratio) cand.w = cand.h * S.ratio; }
                S.crop = fitBetween(c, cand, okRect);
                commit('user');
                announce('announceCrop', { width: nf(S.crop.w), height: nf(S.crop.h) });
            };
        }
        onPanel(C.cx, 'change', cropField('x')); onPanel(C.cy, 'change', cropField('y'));
        onPanel(C.cw, 'change', cropField('w')); onPanel(C.ch, 'change', cropField('h'));
        onPanel(C.angle.input, 'input', function () {
            if (!ready) return;
            if (!rotBase) rotBase = clone(S.crop);
            S.fine = r3(num(C.angle.input.value, 0));
            S.crop = shrinkToFit(S, W, H, rotBase);
            C.angle.out.textContent = nf(S.fine, 1) + '\u00b0';
            syncCropFields(); clampView(); schedule();
        });
        onPanel(C.angle.input, 'change', function () { if (ready) { commit('user'); announce('announceAngle', { angle: nf(angleTotal(), 1) }); } });
        [['br', C.br], ['co', C.co], ['sa', C.sa]].forEach(function (p) {
            onPanel(p[1].input, 'input', function () {
                if (!ready) return;
                S[p[0]] = Math.round(num(p[1].input.value, 0));
                p[1].out.textContent = (S[p[0]] > 0 ? '+' : '') + nf(S[p[0]]);
                schedule();
            });
            onPanel(p[1].input, 'change', function () { if (ready) commit('user'); });
        });
        onPanel(C.rzw, 'change', function () {
            var v = num(C.rzw.value, 0);
            if (ready && v >= 1) setSize({ width: Math.round(v), lock: C.lock.checked }, 'user'); else syncUI();
        });
        onPanel(C.rzh, 'change', function () {
            var v = num(C.rzh.value, 0);
            if (ready && v >= 1) setSize({ height: Math.round(v), lock: C.lock.checked }, 'user'); else syncUI();
        });
        onPanel(C.scale.input, 'input', function () {
            if (!ready) return;
            S.sx = S.sy = num(C.scale.input.value, 100) / 100;
            outSummary(); schedule();
        });
        onPanel(C.scale.input, 'change', function () { if (ready) commit('user'); });
        Object.keys(C.fmt).forEach(function (k) {
            onPanel(C.fmt[k], 'change', function () { if (C.fmt[k].checked) { opts.outputType = k; if (S) syncUI(); } });
        });
        onPanel(C.quality.input, 'input', function () { opts.quality = clamp(num(C.quality.input.value, 92) / 100, 0.01, 1); C.quality.out.textContent = nf(opts.quality * 100) + '%'; });
        onPanel(C.name, 'change', function () { opts.name = C.name.value.trim(); });
        onPanel(C.exportBtn, 'click', function () { exportImage().then(null, function () { /* reported by the error event */ }); });

        /* ---------- toolbar ---------- */
        tbButton('rotateLeft', 'arrow-counter-clockwise', false, '', function () { rotate90(false); });
        tbButton('rotateRight', 'arrow-clockwise', false, '', function () { rotate90(true); });
        tbButton('flipH', 'flip-horizontal', false, '', function () { flip('h'); });
        tbButton('flipV', 'flip-vertical', false, '', function () { flip('v'); });
        tbSep();
        tbButton('zoomOut', 'magnifying-glass-minus', false, '-', function () { setZoom(view.zoom / 1.25); });
        tbButton('zoomIn', 'magnifying-glass-plus', false, '+', function () { setZoom(view.zoom * 1.25); });
        tbButton('zoomFit', 'corners-out', false, '0', function () { view.cx = 0; view.cy = 0; setZoom(1); });
        tbSep();
        tbButton('undo', 'arrow-u-up-left', true, 'Ctrl+Z', function () { undo(); });
        tbButton('redo', 'arrow-u-up-right', true, 'Ctrl+Shift+Z', function () { redo(); });
        tbButton('reset', 'arrows-clockwise', false, '', function () { reset(); });
        tbSep();
        tbButton('compare', 'eye', false, '', function () { setCompare(!comparing); }, true);
        tbButtons.compare.hidden = !opts.compare;
        exportRow.hidden = !opts.exportButton;
        (function initRoving() {
            var items = Object.keys(tbButtons).map(function (k) { return tbButtons[k]; });
            items[0].tabIndex = 0;
            function focusAt(i) {
                var vis = items.filter(function (b) { return !b.hidden; });
                var n = vis.length; if (!n) return;
                items.forEach(function (b) { b.tabIndex = -1; });
                var b = vis[(i % n + n) % n]; b.tabIndex = 0; b.focus();
            }
            listen(toolbar, 'keydown', function (e) {
                var vis = items.filter(function (b) { return !b.hidden; });
                var i = vis.indexOf(document.activeElement);
                if (i < 0) return;
                var rtl = window.getComputedStyle(toolbar).direction === 'rtl';
                var next = null;
                if (e.key === 'ArrowRight') next = i + (rtl ? -1 : 1);
                else if (e.key === 'ArrowLeft') next = i + (rtl ? 1 : -1);
                else if (e.key === 'Home') next = 0;
                else if (e.key === 'End') next = vis.length - 1;
                if (next === null) return;
                e.preventDefault();
                focusAt(next);
            }, false, bag);
            listen(toolbar, 'focusin', function (e) {
                if (items.indexOf(e.target) < 0) return;
                items.forEach(function (b) { b.tabIndex = -1; });
                e.target.tabIndex = 0;
            }, false, bag);
        })();

        /* ---------- pointer interaction ---------- */
        function stagePoint(e) { var r = stage.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; }
        function pinchInfo() {
            var ids = Object.keys(pointers), a = pointers[ids[0]], b = pointers[ids[1]];
            return { d: Math.hypot(a.x - b.x, a.y - b.y), x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
        }
        listen(stage, 'pointerdown', function (e) {
            if (!ready || comparing) return;
            if (e.pointerType === 'mouse' && e.button !== 0) return;
            var sp = stagePoint(e);
            pointers[e.pointerId] = { x: sp.x, y: sp.y };
            if (Object.keys(pointers).length === 2) {
                if (drag && drag.mode !== 'pan' && drag.mode !== 'pinch') { S.crop = drag.rect; }
                var pi = pinchInfo();
                drag = { mode: 'pinch', d0: pi.d || 1, z0: view.zoom };
                e.preventDefault();
                return;
            }
            var handle = e.target.getAttribute && e.target.getAttribute('data-handle');
            var mode = handle ? 'resize' : (cropEl.contains(e.target) ? 'move' : (view.zoom > 1.0001 ? 'pan' : null));
            if (!mode) return;
            flush();
            drag = { mode: mode, handle: handle, id: e.pointerId, sx: sp.x, sy: sp.y, rect: clone(S.crop), cx: view.cx, cy: view.cy, moved: false };
            try { stage.setPointerCapture(e.pointerId); } catch (err) { /* not capturable */ }
            if (e.pointerType === 'mouse') e.preventDefault();
            el.classList.add('is-dragging');
        }, false, bag);
        listen(stage, 'pointermove', function (e) {
            if (!pointers[e.pointerId]) return;
            var sp = stagePoint(e);
            pointers[e.pointerId] = { x: sp.x, y: sp.y };
            if (!drag) return;
            if (drag.mode === 'pinch') {
                if (Object.keys(pointers).length < 2) return;
                var pi = pinchInfo();
                setZoom(drag.z0 * pi.d / drag.d0, pi.x, pi.y);
                return;
            }
            if (e.pointerId !== drag.id) return;
            var k = scaleK(), dx = (sp.x - drag.sx) / k, dy = (sp.y - drag.sy) / k;
            if (!drag.moved && Math.abs(sp.x - drag.sx) + Math.abs(sp.y - drag.sy) < 2) return;
            drag.moved = true;
            if (drag.mode === 'pan') { view.cx = drag.cx - dx; view.cy = drag.cy - dy; clampView(); schedule(); return; }
            if (drag.mode === 'move') S.crop = moveRect(drag.rect, dx, dy, okRect);
            else S.crop = resizeRect(drag.handle, drag.rect, dx, dy, S.ratio, minCrop(W, H), okRect);
            syncCropFields(); schedule();
        }, false, bag);
        function endPointer(e) {
            delete pointers[e.pointerId];
            if (!drag) return;
            if (drag.mode === 'pinch') { if (Object.keys(pointers).length < 2) { drag = null; el.classList.remove('is-dragging'); } return; }
            if (e.pointerId !== drag.id) return;
            var d = drag; drag = null;
            el.classList.remove('is-dragging');
            try { stage.releasePointerCapture(e.pointerId); } catch (err) { /* already released */ }
            if (d.moved && d.mode !== 'pan') { commit('user'); announce('announceCrop', { width: nf(S.crop.w), height: nf(S.crop.h) }); }
        }
        listen(stage, 'pointerup', endPointer, false, bag);
        listen(stage, 'pointercancel', function (e) {
            if (drag && drag.mode !== 'pan' && drag.mode !== 'pinch' && e.pointerId === drag.id) { S.crop = drag.rect; syncCropFields(); schedule(); }
            endPointer(e);
        }, false, bag);
        listen(stage, 'wheel', function (e) {
            if (!ready || comparing || !(e.ctrlKey || e.metaKey)) return;
            e.preventDefault();
            var sp = stagePoint(e);
            setZoom(view.zoom * Math.exp(-e.deltaY * 0.0025), sp.x, sp.y);
        }, { passive: false }, bag);

        /* ---------- keyboard interaction ---------- */
        listen(el, 'keydown', function (e) {
            if (!ready) return;
            var tag = e.target && e.target.tagName;
            var typing = tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT';
            if ((e.ctrlKey || e.metaKey) && !e.altKey && !typing) {
                var kk = e.key.toLowerCase();
                if (kk === 'z') { e.preventDefault(); if (e.shiftKey) redo(); else undo(); return; }
                if (kk === 'y') { e.preventDefault(); redo(); return; }
            }
            if (!stage.contains(e.target) || comparing) return;
            var key = e.key;
            if (key === '+' || key === '=') { e.preventDefault(); setZoom(view.zoom * 1.25); return; }
            if (key === '-' || key === '_') { e.preventDefault(); setZoom(view.zoom / 1.25); return; }
            if (key === '0') { e.preventDefault(); view.cx = 0; view.cy = 0; setZoom(1); return; }
            var dir = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[key];
            if (!dir) return;
            e.preventDefault();
            var step = (e.shiftKey ? 10 : 1) / scaleK(), dx = dir[0] * step, dy = dir[1] * step, tgt = e.target, min = minCrop(W, H);
            if (tgt.getAttribute && tgt.getAttribute('data-handle')) {
                S.crop = resizeRect(tgt.getAttribute('data-handle'), S.crop, dx, dy, S.ratio, min, okRect);
            } else if (tgt === cropEl) {
                if (e.altKey) {
                    var a = S.crop;
                    if (dx) { a = resizeRect('e', a, dx, 0, S.ratio, min, okRect); a = resizeRect('w', a, -dx, 0, S.ratio, min, okRect); }
                    if (dy) { a = resizeRect('s', a, 0, dy, S.ratio, min, okRect); a = resizeRect('n', a, 0, -dy, S.ratio, min, okRect); }
                    S.crop = a;
                } else S.crop = moveRect(S.crop, dx, dy, okRect);
            } else if (view.zoom > 1.0001) { view.cx += dx; view.cy += dy; clampView(); schedule(); return; }
            else return;
            syncCropFields(); schedule(); deferCommit();
            announce('announceCrop', { width: nf(S.crop.w), height: nf(S.crop.h) });
        }, false, bag);

        /* ---------- loading ---------- */
        function releaseImage() {
            if (preview && preview !== fullKeep) release(preview);
            release(fullKeep);
            preview = null; fullKeep = null; blob = null;
        }
        function fail(err, my) {
            if (my !== token || destroyed) return;
            setReady(false);
            S = null; releaseImage();
            showMessage('error', null);
            message.textContent = err.message;
            el.classList.add('is-error');
            el.removeAttribute('aria-busy');
            ctx.trigger('error', { code: err.code || 'load', message: err.message, error: err.original || err });
            schedule();
        }
        function doLoad(source) {
            var my = ++token;
            flush();
            setReady(false); S = null; comparing = false;
            tbButtons.compare.setAttribute('aria-pressed', 'false'); el.classList.remove('is-comparing', 'is-error');
            releaseImage();
            if (!source) { showMessage('', null); el.removeAttribute('aria-busy'); schedule(); return Promise.resolve(api); }
            el.setAttribute('aria-busy', 'true');
            showMessage('status', null); message.textContent = BUI.locale && BUI.locale.get() ? BUI.locale.t('common.loading') : 'Loading...';
            return toBlob(source).then(function (b) {
                if (!b.size) throw failure('decode', 'errDecode');
                if (b.type && b.type.indexOf('image/') !== 0) throw failure('type', 'errType');
                return decode(b).then(function (bm) { return { b: b, bm: bm }; }, function (e) { throw e && e.code ? e : failure('decode', 'errDecode', e); });
            }).then(function (r) {
                if (my !== token || destroyed) { release(r.bm); return api; }
                var w = r.bm.width, h = r.bm.height, p = Math.min(1, PREVIEW_MAX / Math.max(w, h));
                if (p < 1) {
                    var pv = document.createElement('canvas');
                    pv.width = Math.max(1, Math.round(w * p)); pv.height = Math.max(1, Math.round(h * p));
                    var pg = pv.getContext('2d');
                    pg.imageSmoothingEnabled = true; pg.imageSmoothingQuality = 'high';
                    pg.drawImage(r.bm, 0, 0, pv.width, pv.height);
                    release(r.bm);
                    preview = pv; fullKeep = null;
                } else { preview = r.bm; fullKeep = r.bm; }
                W = w; H = h; blob = r.b; srcBase = baseName(source, r.b);
                S = freshState();
                if (ratioState) {
                    S.ratio = ratioState.r; S.rw = ratioState.w; S.rh = ratioState.h;
                    S.crop = ratioRect(S, W, H, S.ratio, 0, 0, W, H);
                }
                initialS = clone(S);
                history = [clone(S)]; hIdx = 0; hSnap = stateKey();
                view.zoom = 1; view.cx = 0; view.cy = 0;
                showMessage('', null);
                el.removeAttribute('aria-busy');
                setReady(true);
                measure(); syncUI(); schedule();
                ctx.trigger('load', { width: W, height: H, type: r.b.type || '', size: r.b.size, name: srcBase });
                announce('announceLoaded', { width: nf(W), height: nf(H) });
                return api;
            }).then(null, function (err) {
                fail(err, my);
                throw err;
            });
        }

        /* ---------- export ---------- */
        function exportImage(o) {
            flush();
            o = o || {};
            if (!ready) return Promise.reject(failure('export', 'errNoImage'));
            var run = function () { return doExport(o); };
            var p = exportQueue.then(run, run);
            exportQueue = p.then(null, function () { /* keep the chain alive */ });
            return p;
        }
        function doExport(o) {
            if (destroyed || !ready) return Promise.reject(failure('export', 'errNoImage'));
            var type = o.type !== undefined ? normType(o.type) : opts.outputType;
            if (!typeSupported(type)) { log.warn('"' + type + '" is not supported by this browser. PNG is used.'); type = 'image/png'; }
            var q = o.quality !== undefined ? clamp(num(o.quality, opts.quality), 0.01, 1) : opts.quality;
            var base = safeName(o.name !== undefined ? o.name : (opts.name || srcBase || 'image')) || 'image';
            var cropI = snapCrop(S, W, H, S.crop);
            var size = outputSize(o, cropI);
            var st = clone(S), th = theta(S), keep = fullKeep, nativeFilter;
            busy = true; el.setAttribute('aria-busy', 'true');
            var work = keep ? Promise.resolve(keep) : decode(blob);
            return work.then(function (src) {
                var cv = document.createElement('canvas');
                cv.width = size.w; cv.height = size.h;
                var cg = cv.getContext('2d');
                if (!cg) { release(src === keep ? null : src); throw failure('export', 'errExport'); }
                if (type === 'image/jpeg') { cg.fillStyle = '#fff'; cg.fillRect(0, 0, size.w, size.h); }
                cg.imageSmoothingEnabled = true; cg.imageSmoothingQuality = 'high';
                var sx = size.w / cropI.w, sy = size.h / cropI.h;
                nativeFilter = 'filter' in cg;
                var adj = st.br !== 0 || st.co !== 0 || st.sa !== 0;
                cg.setTransform(sx, 0, 0, sy, -cropI.x * sx, -cropI.y * sy);
                cg.rotate(th);
                cg.scale(st.fx ? -1 : 1, st.fy ? -1 : 1);
                if (adj && nativeFilter) cg.filter = filterString(st.br, st.co, st.sa);
                cg.drawImage(src, -W / 2, -H / 2, W, H);
                if (src !== keep) release(src);
                var after = (adj && !nativeFilter) ? adjustCanvasAsync(cv, st.br, st.co, st.sa) : Promise.resolve();
                return after.then(function () {
                    return new Promise(function (resolve, reject) {
                        try {
                            cv.toBlob(function (b) {
                                if (!b) reject(failure('export', 'errExport'));
                                else resolve(b);
                            }, type, type === 'image/png' ? undefined : q);
                        } catch (e) { reject(e && e.name === 'SecurityError' ? failure('cors', 'errLoad', e) : failure('export', 'errExport', e)); }
                    });
                }).then(function (b) {
                    cv.width = 0; cv.height = 0;
                    var fileName = base + '.' + EXT[type], file;
                    try { file = new File([b], fileName, { type: b.type || type, lastModified: Date.now() }); }
                    catch (e) { file = b; try { file.name = fileName; } catch (e2) { /* read only */ } }
                    var res = { blob: b, file: file, name: fileName, type: b.type || type, width: size.w, height: size.h, size: b.size };
                    if (!o.dataURL) return res;
                    return new Promise(function (resolve, reject) {
                        var fr = new FileReader();
                        fr.onload = function () { res.dataURL = fr.result; resolve(res); };
                        fr.onerror = function () { reject(failure('export', 'errExport', fr.error)); };
                        fr.readAsDataURL(b);
                    });
                });
            }).then(function (res) {
                busy = false; if (!destroyed) el.removeAttribute('aria-busy');
                if (!destroyed) {
                    ctx.trigger('export', res);
                    announce('announceExported', { width: nf(res.width), height: nf(res.height), size: sizeText(res.size) });
                }
                return res;
            }, function (err) {
                busy = false; if (!destroyed) el.removeAttribute('aria-busy');
                var e2 = err && err.code ? err : failure('export', 'errExport', err);
                if (!destroyed) ctx.trigger('error', { code: e2.code, message: e2.message, error: e2.original || e2 });
                throw e2;
            });
        }

        /* ---------- public API ---------- */
        function update(partial) {
            if (!partial || typeof partial !== 'object') return api;
            var changed = sanitize(partial, opts, log);
            Object.keys(changed).forEach(function (k) {
                if (k === 'source') return;
                if (k === 'aspectRatio') return;
                opts[k] = changed[k];
            });
            if (changed.hasOwnProperty('aspectRatio')) setRatio(changed.aspectRatio, 'api');
            tbButtons.compare.hidden = !opts.compare;
            if (!opts.compare) setCompare(false);
            exportRow.hidden = !opts.exportButton;
            renderTexts(); if (S) syncUI();
            if (changed.hasOwnProperty('source') && changed.source) doLoad(changed.source).then(null, function () { /* reported by the error event */ });
            return api;
        }
        var api = {
            load: function (source) { return doLoad(source); },
            crop: function (rect) { return setCrop(rect === undefined ? null : rect, 'api'); },
            rotate: function (angle, o) {
                if (!ready) return api;
                var a = num(angle, 0);
                return setAngle(o && o.absolute ? a : S.turns * 90 + S.fine + a, 'api');
            },
            flip: function (axis) { return flip(axis === undefined ? 'h' : axis, 'api'); },
            zoom: function (level) { return setZoom(level); },
            setAdjustments: function (a) { return setAdjust(a, 'api'); },
            resize: function (size) { return setSize(size, 'api'); },
            undo: undo, redo: redo, reset: reset,
            export: exportImage,
            getState: getState,
            update: update,
            destroy: function () {
                if (destroyed) return;
                destroyed = true;
                token++;
                window.clearTimeout(kbTimer); window.clearTimeout(announceTimer);
                if (frame) window.cancelAnimationFrame(frame);
                bag.forEach(function (fn) { fn(); });
                tips.forEach(function (x) { if (x.inst && x.inst.destroy) x.inst.destroy(); });
                releaseImage();
                canvas.width = 0; canvas.height = 0;
                el.innerHTML = original.html;
                el.className = original.cls;
                ['role', 'aria-label', 'aria-busy'].forEach(function (a) {
                    var v = a === 'role' ? original.role : a === 'aria-label' ? original.label : original.busy;
                    if (v === null) el.removeAttribute(a); else el.setAttribute(a, v);
                });
            }
        };

        renderTexts();
        if (typeof BUI.tooltip === 'function') {
            tips.forEach(function (x) {
                x.btn.removeAttribute('title');
                x.inst = BUI.tooltip(x.btn, { content: t(x.key) + (x.extra ? ' (' + x.extra + ')' : ''), placement: 'bottom' });
            });
        }
        measure();
        setReady(false);
        syncZoom();
        if (opts.compare === false) tbButtons.compare.hidden = true;
        if (options.source) doLoad(options.source).then(null, function () { /* reported by the error event */ });
        return api;
    }

    /* ---------------------------------------------------------------- */
    /* BUI.imageEditor.edit(source, options): the editor inside BUI.dialog */
    /* Resolves with the edited File on Apply, false on cancel. Designed  */
    /* to be returned directly from the File Upload transformFile hook.   */
    /* Editors queue: one dialog at a time.                               */
    /* ---------------------------------------------------------------- */
    var factory = null;
    var editQueue = Promise.resolve();
    function common(key, fallback) {
        return BUI.locale && BUI.locale.get() ? BUI.locale.t('common.' + key) : fallback;
    }
    function openDialog(source, o) {
        return new Promise(function (resolve, reject) {
            if (typeof BUI.dialog !== 'function') { reject(new Error('[BUI] Image Editor: edit() needs BUI.dialog (baset-ui.js).')); return; }
            var uid = BUI.utils.uid('bui-ie-dlg');
            var dlg = mk('dialog', 'bui-dialog bui-dialog--xl bui-dialog--scrollable bui-dialog--fullscreen-until-md', { 'aria-labelledby': uid + '-title' });
            var pnl = mk('div', 'bui-dialog__panel');
            var head = mk('div', 'bui-dialog__header');
            var title = mk('h2', 'bui-dialog__title', { id: uid + '-title' });
            title.textContent = o.title || t('dialogTitle');
            var closeBtn = mk('button', 'bui-btn-close', { type: 'button', 'data-bui-dismiss': '', 'aria-label': common('close', 'Close') });
            closeBtn.appendChild(icon('x'));
            head.appendChild(title); head.appendChild(closeBtn);
            var body = mk('div', 'bui-dialog__body');
            var host = mk('div');
            body.appendChild(host);
            var foot = mk('div', 'bui-dialog__footer');
            var errBox = mk('p', 'bui-image-editor__dialog-error', { role: 'alert' });
            var cancel = mk('button', 'bui-btn bui-btn--outline bui-btn--secondary', { type: 'button', 'data-bui-dismiss': '' });
            cancel.textContent = common('cancel', 'Cancel');
            var apply = mk('button', 'bui-btn', { type: 'button', disabled: '' });
            apply.textContent = t('apply');
            foot.appendChild(errBox); foot.appendChild(cancel); foot.appendChild(apply);
            pnl.appendChild(head); pnl.appendChild(body); pnl.appendChild(foot);
            dlg.appendChild(pnl);
            document.body.appendChild(dlg);

            var picked = { exportButton: false, source: source };
            ['aspectRatio', 'outputType', 'quality', 'maxWidth', 'maxHeight', 'name', 'alt', 'compare'].forEach(function (k) { if (o[k] !== undefined) picked[k] = o[k]; });
            var result = false, loadError = null, finished = false;
            var editor = factory(host, picked);
            host.addEventListener('bui:imageeditor:load', function () { apply.disabled = false; });
            host.addEventListener('bui:imageeditor:error', function (e) { if (!editor.getState().loaded) loadError = e.detail; });
            var instance = BUI.dialog(dlg, { static: true, focus: '.bui-image-editor__stage' });
            apply.addEventListener('click', function () {
                if (apply.disabled) return;
                apply.disabled = true; errBox.textContent = '';
                editor.export().then(function (res) { result = res.file; instance.close('apply'); }, function (err) {
                    errBox.textContent = err.message; apply.disabled = false;
                });
            });
            dlg.addEventListener('bui:dialog:close', function onClose(e) {
                if (e.target !== dlg || finished) return;
                finished = true;
                dlg.removeEventListener('bui:dialog:close', onClose);
                if (editor) editor.destroy();
                if (instance) instance.destroy();
                if (dlg.parentNode) dlg.parentNode.removeChild(dlg);
                if (!result && loadError) { var err = new Error(loadError.message); err.code = loadError.code; reject(err); }
                else resolve(result);
            });
            if (!instance || !editor) { if (dlg.parentNode) dlg.parentNode.removeChild(dlg); reject(new Error('[BUI] Image Editor: the dialog could not be created.')); return; }
            instance.open();
        });
    }
    function edit(source, o) {
        var run = function () { return openDialog(source, o || {}); };
        var p = editQueue.then(run, run);
        editQueue = p.then(null, function () { /* keep the queue alive */ });
        return p;
    }

    /* ---------------------------------------------------------------- */
    /* Registration. The registered name is "imageeditor" so the         */
    /* attribute and the events are data-bui-imageeditor and             */
    /* bui:imageeditor:* as the task specifies (same precedent as        */
    /* DataTable). BUI.imageEditor is the same function.                 */
    /* ---------------------------------------------------------------- */
    factory = BUI.register('imageeditor', { defaults: DEFAULTS, create: create });
    if (factory) {
        factory.edit = edit;
        factory.supportedTypes = supportedTypes;
        BUI.imageEditor = factory;
    }
})(window, document);
