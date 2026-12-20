/*!
 * Baset-UI - Extension: QR & Barcode (code generators)
 * Version: 0.0.0-foundation
 *
 * Task 30. Generates QR codes and linear barcodes as SVG (PNG through a canvas on request). No library: the encoders are written here
 * from the public specifications (ISO/IEC 18004 for QR, ISO/IEC 15417 for Code 128, ISO/IEC 16388 for Code 39, ISO/IEC 15420 for
 * EAN/UPC and ISO/IEC 16390 for ITF). It only generates codes; reading them with a camera (a scanner) is out of scope.
 * Load after baset-ui.js with assets/css/extensions/baset-ui-codes.css linked. Registered as "qr" and "barcode"
 * (data-bui-qr, data-bui-barcode, bui:qr:* and bui:barcode:*).
 * QR markup:      <div data-bui-qr="https://example.com"></div>
 * Barcode markup: <div data-bui-barcode data-bui-value="5901234123457" data-bui-format="ean13"></div>
 * QR options:      text, level, size, margin, foreground, background, logo, logoSize, version, mask, eci, fluid, label.
 * Barcode options: value, format, codeSet, checkDigit, barWidth, height, margin, showText, font, fontSize, foreground, background, fluid, label.
 * Methods (both):  toSVG, toPNG, download, getInfo, update, refresh, destroy. QR also getMatrix.
 * Static (pure):   BUI.qr.encode(text, options), BUI.barcode.encode(value, options), BUI.barcode.formats.
 * Events:          bui:qr:render|error and bui:barcode:render|error (they bubble).
 * The only global this file touches is window.BUI.
 */
(function (window, document) {
    'use strict';

    var BUI = window.BUI;
    if (!BUI || typeof BUI.register !== 'function') {
        if (window.console) console.warn('[BUI] Codes: load baset-ui.js before baset-ui-codes.js.');
        return;
    }
    var locale = BUI.locale;
    var isPlainObject = BUI.utils.isPlainObject;

    /* ====================================================================== helpers */

    function listen(target, type, handler, opts) {
        target.addEventListener(type, handler, opts);
        return function () { target.removeEventListener(type, handler, opts); };
    }
    function fill(str, params) {
        return str.replace(/\{(\w+)\}/g, function (m, name) { return params && params[name] !== undefined ? params[name] : m; });
    }
    /* The text of a key in the active language, or the English fallback (with {name} filled) while no language is active. */
    function text(group, key, fallback, params) {
        if (locale.get()) return locale.t(group + '.' + key, params);
        return fill(fallback, params);
    }
    function escapeXml(value) {
        return String(value).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
    }
    function clamp(value, min, max) { return Math.min(max, Math.max(min, value)); }
    function inRange(value, range) { return typeof value === 'number' && isFinite(value) && value >= range[0] && value <= range[1]; }
    function isInt(value) { return typeof value === 'number' && isFinite(value) && Math.floor(value) === value; }

    /* A color that is safe to write into an SVG attribute and a canvas: any CSS color except var(), currentcolor and the CSS-wide keywords. */
    function isColor(value) {
        if (typeof value !== 'string' || !value || value.length > 64) return false;
        if (/[;{}"'<>\\]/.test(value) || /var\(|currentcolor|inherit|initial|unset|revert/i.test(value)) return false;
        if (window.CSS && typeof window.CSS.supports === 'function') return window.CSS.supports('color', value);
        return /^#[0-9a-f]{3,8}$/i.test(value) || /^[a-z]+$/i.test(value);
    }
    /* Relative luminance (WCAG) of a CSS color, or -1 when it cannot be resolved. */
    function luminance(value) {
        var probe = document.createElement('span');
        probe.style.color = value;
        probe.style.display = 'none';
        (document.body || document.documentElement).appendChild(probe);
        var computed = window.getComputedStyle(probe).color;
        probe.parentNode.removeChild(probe);
        var m = /^rgba?\(\s*([\d.]+)[,\s]+([\d.]+)[,\s]+([\d.]+)/.exec(computed || '');
        if (!m) return -1;
        var ch = [m[1], m[2], m[3]].map(function (v) {
            var c = Number(v) / 255;
            return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
        });
        return 0.2126 * ch[0] + 0.7152 * ch[1] + 0.0722 * ch[2];
    }
    /* An image address that may go into an <image> element: http(s), a relative path, or a raster/SVG data URI. Never javascript:, blob: or other schemes. */
    function safeImageSrc(value) {
        if (typeof value !== 'string') return '';
        var src = value.trim();
        if (!src || src.length > 4000000 || /[\u0000-\u001f"'<>\\]/.test(src)) return '';
        if (/^data:/i.test(src)) return /^data:image\/(png|jpe?g|gif|webp|svg\+xml)[;,]/i.test(src) ? src : '';
        if (/^[a-z][a-z0-9+.\-]*:/i.test(src)) return /^https?:/i.test(src) ? src : '';
        return src;
    }
    /* The text of the code truncated for an accessible name. */
    function shorten(value, max) {
        var s = String(value).replace(/\s+/g, ' ').trim();
        return s.length > max ? s.slice(0, max) + '\u2026' : s;
    }
    function utf8Bytes(str) {
        var out = [];
        for (var i = 0; i < str.length; i++) {
            var c = str.charCodeAt(i);
            if (c >= 0xD800 && c <= 0xDBFF && i + 1 < str.length) {
                var d = str.charCodeAt(i + 1);
                if (d >= 0xDC00 && d <= 0xDFFF) { c = 0x10000 + ((c - 0xD800) << 10) + (d - 0xDC00); i++; } else c = 0xFFFD;
            } else if (c >= 0xD800 && c <= 0xDFFF) c = 0xFFFD;
            if (c < 0x80) out.push(c);
            else if (c < 0x800) out.push(0xC0 | (c >> 6), 0x80 | (c & 63));
            else if (c < 0x10000) out.push(0xE0 | (c >> 12), 0x80 | ((c >> 6) & 63), 0x80 | (c & 63));
            else out.push(0xF0 | (c >> 18), 0x80 | ((c >> 12) & 63), 0x80 | ((c >> 6) & 63), 0x80 | (c & 63));
        }
        return out;
    }

    /* ====================================================================== QR encoder (pure, no DOM) */

    var QR_LEVELS = { L: { ord: 0, bits: 1 }, M: { ord: 1, bits: 0 }, Q: { ord: 2, bits: 3 }, H: { ord: 3, bits: 2 } };
    /* Error correction codewords per block and number of blocks, indexed [level ordinal][version] (index 0 unused). ISO/IEC 18004 table 9. */
    var QR_ECC_PER_BLOCK = [
        [-1, 7, 10, 15, 20, 26, 18, 20, 24, 30, 18, 20, 24, 26, 30, 22, 24, 28, 30, 28, 28, 28, 28, 30, 30, 26, 28, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30],
        [-1, 10, 16, 26, 18, 24, 16, 18, 22, 22, 26, 30, 22, 22, 24, 24, 28, 28, 26, 26, 26, 26, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28],
        [-1, 13, 22, 18, 26, 18, 24, 18, 22, 20, 24, 28, 26, 24, 20, 30, 24, 28, 28, 26, 30, 28, 30, 30, 30, 30, 28, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30],
        [-1, 17, 28, 22, 16, 22, 28, 26, 26, 24, 28, 24, 28, 22, 24, 24, 30, 28, 28, 26, 28, 30, 24, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30]
    ];
    var QR_NUM_BLOCKS = [
        [-1, 1, 1, 1, 1, 1, 2, 2, 2, 2, 4, 4, 4, 4, 4, 6, 6, 6, 6, 7, 8, 8, 9, 9, 10, 12, 12, 12, 13, 14, 15, 16, 17, 18, 19, 19, 20, 21, 22, 24, 25],
        [-1, 1, 1, 1, 2, 2, 4, 4, 4, 5, 5, 5, 8, 9, 9, 10, 10, 11, 13, 14, 16, 17, 17, 18, 20, 21, 23, 25, 26, 28, 29, 31, 33, 35, 37, 38, 40, 43, 45, 47, 49],
        [-1, 1, 1, 2, 2, 4, 4, 6, 6, 8, 8, 8, 10, 12, 16, 12, 17, 16, 18, 21, 20, 23, 23, 25, 27, 29, 34, 34, 35, 38, 40, 43, 45, 48, 51, 53, 56, 59, 62, 65, 68],
        [-1, 1, 1, 2, 4, 4, 4, 5, 6, 8, 8, 11, 11, 16, 16, 18, 16, 19, 21, 25, 25, 25, 34, 30, 32, 35, 37, 40, 42, 45, 48, 51, 54, 57, 60, 63, 66, 70, 74, 77, 81]
    ];
    var QR_MODE_BITS = { numeric: 1, alphanumeric: 2, byte: 4 };
    var QR_CC_BITS = { numeric: [10, 12, 14], alphanumeric: [9, 11, 13], byte: [8, 16, 16] };
    var QR_ALNUM = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ $%*+-./:';
    var QR_ALNUM_RE = /^[0-9A-Z $%*+\-.\/:]+$/;

    /* GF(256) with the QR polynomial x^8 + x^4 + x^3 + x^2 + 1 (0x11D). */
    var GF_EXP = [], GF_LOG = [];
    (function () {
        var x = 1, i;
        for (i = 0; i < 256; i++) GF_LOG.push(0);
        for (i = 0; i < 255; i++) { GF_EXP.push(x); GF_LOG[x] = i; x <<= 1; if (x & 256) x ^= 0x11D; }
        for (i = 255; i < 512; i++) GF_EXP.push(GF_EXP[i - 255]);
    })();
    function gfMul(a, b) { return a && b ? GF_EXP[GF_LOG[a] + GF_LOG[b]] : 0; }
    var rsCache = {};
    /* The generator polynomial of a given degree (highest coefficient first). */
    function rsGenerator(degree) {
        if (rsCache[degree]) return rsCache[degree];
        var g = [1];
        for (var i = 0; i < degree; i++) {
            var next = [], k;
            for (k = 0; k <= g.length; k++) next.push(0);
            for (var j = 0; j < g.length; j++) { next[j] ^= g[j]; next[j + 1] ^= gfMul(g[j], GF_EXP[i]); }
            g = next;
        }
        rsCache[degree] = g;
        return g;
    }
    function rsRemainder(data, gen) {
        var degree = gen.length - 1, rem = [], i;
        for (i = 0; i < degree; i++) rem.push(0);
        for (var n = 0; n < data.length; n++) {
            var factor = data[n] ^ rem.shift();
            rem.push(0);
            for (i = 0; i < degree; i++) rem[i] ^= gfMul(gen[i + 1], factor);
        }
        return rem;
    }

    function qrRawModules(version) {
        var result = (16 * version + 128) * version + 64;
        if (version >= 2) {
            var n = Math.floor(version / 7) + 2;
            result -= (25 * n - 10) * n - 55;
            if (version >= 7) result -= 36;
        }
        return result;
    }
    function qrDataCodewords(version, ord) {
        return Math.floor(qrRawModules(version) / 8) - QR_ECC_PER_BLOCK[ord][version] * QR_NUM_BLOCKS[ord][version];
    }
    function qrAlignPositions(version) {
        if (version === 1) return [];
        var n = Math.floor(version / 7) + 2;
        var step = version === 32 ? 26 : Math.ceil((version * 4 + 4) / (n * 2 - 2)) * 2;
        var result = [6];
        for (var pos = version * 4 + 10; result.length < n; pos -= step) result.splice(1, 0, pos);
        return result;
    }
    function qrSegmentBits(mode, count, version, eci) {
        var cc = QR_CC_BITS[mode][version <= 9 ? 0 : version <= 26 ? 1 : 2];
        var body;
        if (mode === 'numeric') body = Math.floor(count / 3) * 10 + (count % 3 === 2 ? 7 : count % 3 === 1 ? 4 : 0);
        else if (mode === 'alphanumeric') body = Math.floor(count / 2) * 11 + (count % 2) * 6;
        else body = 8 * count;
        return (eci ? 12 : 0) + 4 + cc + body;
    }
    /* The largest count of characters (or bytes) of a mode that fits a version. */
    function qrMaxCount(mode, version, ord, eci) {
        var cap = qrDataCodewords(version, ord) * 8, lo = 0, hi = 8000;
        while (lo < hi) {
            var mid = (lo + hi + 1) >> 1;
            if (qrSegmentBits(mode, mid, version, eci) <= cap) lo = mid; else hi = mid - 1;
        }
        return lo;
    }

    function qrMaskTest(mask, x, y) {
        switch (mask) {
            case 0: return (x + y) % 2 === 0;
            case 1: return y % 2 === 0;
            case 2: return x % 3 === 0;
            case 3: return (x + y) % 3 === 0;
            case 4: return (Math.floor(x / 3) + Math.floor(y / 2)) % 2 === 0;
            case 5: return x * y % 2 + x * y % 3 === 0;
            case 6: return (x * y % 2 + x * y % 3) % 2 === 0;
            default: return ((x + y) % 2 + x * y % 3) % 2 === 0;
        }
    }
    /* ISO/IEC 18004 mask evaluation: runs (rule 1), 2x2 blocks (rule 2), finder-like patterns (rule 3) and dark balance (rule 4). */
    function qrPenalty(m, size) {
        var result = 0, dark = 0, x, y, run, color, len, win, c;
        function finishRun(n) { if (n >= 5) result += 3 + n - 5; }
        for (var pass = 0; pass < 2; pass++) {
            for (y = 0; y < size; y++) {
                color = -1; run = 0; win = 0;
                for (x = 0; x < size; x++) {
                    c = pass === 0 ? m[y * size + x] : m[x * size + y];
                    if (c === color) run++; else { finishRun(run); color = c; run = 1; }
                    win = ((win << 1) | c) & 0x7FF;
                    if (x >= 10 && (win === 0x5D0 || win === 0x05D)) result += 40;
                }
                finishRun(run);
            }
        }
        for (y = 0; y < size - 1; y++) {
            for (x = 0; x < size - 1; x++) {
                c = m[y * size + x];
                if (c === m[y * size + x + 1] && c === m[(y + 1) * size + x] && c === m[(y + 1) * size + x + 1]) result += 3;
            }
        }
        len = size * size;
        for (x = 0; x < len; x++) dark += m[x];
        result += (Math.ceil(Math.abs(dark * 20 - len * 10) / len) - 1) * 10;
        return result;
    }

    function qrBuild(version, ord, codewords, maskOption) {
        var size = version * 4 + 17;
        var m = new Uint8Array(size * size), fn = new Uint8Array(size * size);
        var i, j, x, y;
        function setFn(px, py, dark) { m[py * size + px] = dark ? 1 : 0; fn[py * size + px] = 1; }

        /* Timing patterns */
        for (i = 0; i < size; i++) { setFn(6, i, i % 2 === 0); setFn(i, 6, i % 2 === 0); }
        /* Finder patterns with their separators */
        function finder(cx, cy) {
            for (var dy = -4; dy <= 4; dy++) {
                for (var dx = -4; dx <= 4; dx++) {
                    var dist = Math.max(Math.abs(dx), Math.abs(dy)), px = cx + dx, py = cy + dy;
                    if (px >= 0 && px < size && py >= 0 && py < size) setFn(px, py, dist !== 2 && dist !== 4);
                }
            }
        }
        finder(3, 3); finder(size - 4, 3); finder(3, size - 4);
        /* Alignment patterns (not over the finders) */
        var pos = qrAlignPositions(version), n = pos.length;
        function align(cx, cy) {
            for (var dy = -2; dy <= 2; dy++) for (var dx = -2; dx <= 2; dx++) setFn(cx + dx, cy + dy, Math.max(Math.abs(dx), Math.abs(dy)) !== 1);
        }
        for (i = 0; i < n; i++) {
            for (j = 0; j < n; j++) {
                if ((i === 0 && j === 0) || (i === 0 && j === n - 1) || (i === n - 1 && j === 0)) continue;
                align(pos[i], pos[j]);
            }
        }
        /* Format information: BCH(15,5), masked with 0x5412. */
        function drawFormat(mask) {
            var data = (QR_LEVELS_BY_ORD[ord].bits << 3) | mask, rem = data, k;
            for (k = 0; k < 10; k++) rem = (rem << 1) ^ ((rem >>> 9) * 0x537);
            var bits = ((data << 10) | rem) ^ 0x5412;
            function bit(b) { return ((bits >>> b) & 1) !== 0; }
            for (k = 0; k <= 5; k++) setFn(8, k, bit(k));
            setFn(8, 7, bit(6)); setFn(8, 8, bit(7)); setFn(7, 8, bit(8));
            for (k = 9; k < 15; k++) setFn(14 - k, 8, bit(k));
            for (k = 0; k < 8; k++) setFn(size - 1 - k, 8, bit(k));
            for (k = 8; k < 15; k++) setFn(8, size - 15 + k, bit(k));
            setFn(8, size - 8, true);
        }
        /* Version information (version 7 and up): BCH(18,6). */
        if (version >= 7) {
            var rem = version;
            for (i = 0; i < 12; i++) rem = (rem << 1) ^ ((rem >>> 11) * 0x1F25);
            var vbits = (version << 12) | rem;
            for (i = 0; i < 18; i++) {
                var dark = ((vbits >>> i) & 1) !== 0, a = size - 11 + i % 3, b = Math.floor(i / 3);
                setFn(a, b, dark); setFn(b, a, dark);
            }
        }
        drawFormat(0);

        /* Codewords in the zigzag order */
        var total = codewords.length * 8, bitIndex = 0;
        for (var right = size - 1; right >= 1; right -= 2) {
            if (right === 6) right = 5;
            for (var vert = 0; vert < size; vert++) {
                for (j = 0; j < 2; j++) {
                    x = right - j;
                    y = ((right + 1) & 2) === 0 ? size - 1 - vert : vert;
                    if (!fn[y * size + x] && bitIndex < total) {
                        m[y * size + x] = (codewords[bitIndex >>> 3] >>> (7 - (bitIndex & 7))) & 1;
                        bitIndex++;
                    }
                }
            }
        }

        function applyMask(mask) {
            for (var py = 0; py < size; py++) {
                for (var px = 0; px < size; px++) {
                    if (!fn[py * size + px] && qrMaskTest(mask, px, py)) m[py * size + px] ^= 1;
                }
            }
        }
        var mask = maskOption;
        if (mask === null) {
            var best = Infinity;
            for (var k = 0; k < 8; k++) {
                applyMask(k); drawFormat(k);
                var score = qrPenalty(m, size);
                if (score < best) { best = score; mask = k; }
                applyMask(k);
            }
        }
        applyMask(mask); drawFormat(mask);
        return { size: size, modules: m, mask: mask };
    }
    var QR_LEVELS_BY_ORD = [QR_LEVELS.L, QR_LEVELS.M, QR_LEVELS.Q, QR_LEVELS.H];

    /*
     * Encodes a text. options: level (L|M|Q|H, default M), version (1-40 or null = the smallest), mask (0-7 or null = the best), eci (UTF-8 designator).
     * Returns { ok: true, version, level, mask, mode, size, modules (row-major Uint8Array, 1 = dark), eci } or { ok: false, code, params }.
     * One mode is chosen for the whole text: numeric, then alphanumeric, then byte (UTF-8).
     */
    function qrEncode(value, opt) {
        var textValue = value === undefined || value === null ? '' : String(value);
        var levelKey = opt && QR_LEVELS[opt.level] ? opt.level : 'M';
        var ord = QR_LEVELS[levelKey].ord;
        if (!textValue) return { ok: false, code: 'empty', params: {} };
        var mode, count, payload = null;
        if (/^[0-9]+$/.test(textValue)) { mode = 'numeric'; count = textValue.length; }
        else if (QR_ALNUM_RE.test(textValue)) { mode = 'alphanumeric'; count = textValue.length; }
        else { mode = 'byte'; payload = utf8Bytes(textValue); count = payload.length; }
        var useEci = !!(opt && opt.eci) && mode === 'byte';
        var fixed = opt && isInt(opt.version) && opt.version >= 1 && opt.version <= 40 ? opt.version : 0;
        var maskOpt = opt && isInt(opt.mask) && opt.mask >= 0 && opt.mask <= 7 ? opt.mask : null;
        var version = 0, v;
        for (v = fixed || 1; v <= (fixed || 40); v++) {
            if (qrSegmentBits(mode, count, v, useEci) <= qrDataCodewords(v, ord) * 8) { version = v; break; }
        }
        if (!version) return { ok: false, code: 'tooLong', params: { level: levelKey, max: qrMaxCount(mode, fixed || 40, ord, useEci), length: count } };

        /* Data bits */
        var bits = [], i;
        function put(val, len) { for (var b = len - 1; b >= 0; b--) bits.push((val >>> b) & 1); }
        if (useEci) { put(7, 4); put(26, 8); }
        put(QR_MODE_BITS[mode], 4);
        put(count, QR_CC_BITS[mode][version <= 9 ? 0 : version <= 26 ? 1 : 2]);
        if (mode === 'numeric') {
            for (i = 0; i < textValue.length; i += 3) { var chunk = textValue.substr(i, 3); put(parseInt(chunk, 10), chunk.length * 3 + 1); }
        } else if (mode === 'alphanumeric') {
            for (i = 0; i < textValue.length; i += 2) {
                if (i + 1 < textValue.length) put(45 * QR_ALNUM.indexOf(textValue.charAt(i)) + QR_ALNUM.indexOf(textValue.charAt(i + 1)), 11);
                else put(QR_ALNUM.indexOf(textValue.charAt(i)), 6);
            }
        } else {
            for (i = 0; i < payload.length; i++) put(payload[i], 8);
        }
        var capBits = qrDataCodewords(version, ord) * 8;
        put(0, Math.min(4, capBits - bits.length));
        while (bits.length % 8) bits.push(0);
        for (var pad = 0xEC; bits.length < capBits; pad ^= 0xEC ^ 0x11) put(pad, 8);
        var data = [];
        for (i = 0; i < bits.length; i += 8) {
            var byteValue = 0;
            for (var k = 0; k < 8; k++) byteValue = (byteValue << 1) | bits[i + k];
            data.push(byteValue);
        }

        /* Error correction and interleaving */
        var numBlocks = QR_NUM_BLOCKS[ord][version], eccLen = QR_ECC_PER_BLOCK[ord][version];
        var rawCodewords = Math.floor(qrRawModules(version) / 8);
        var shortBlocks = numBlocks - rawCodewords % numBlocks, shortLen = Math.floor(rawCodewords / numBlocks);
        var gen = rsGenerator(eccLen), dataBlocks = [], eccBlocks = [], pos = 0;
        for (i = 0; i < numBlocks; i++) {
            var block = data.slice(pos, pos + shortLen - eccLen + (i < shortBlocks ? 0 : 1));
            pos += block.length;
            dataBlocks.push(block);
            eccBlocks.push(rsRemainder(block, gen));
        }
        var codewords = [];
        for (i = 0; i < shortLen - eccLen + 1; i++) {
            for (var j = 0; j < numBlocks; j++) if (i < dataBlocks[j].length) codewords.push(dataBlocks[j][i]);
        }
        for (i = 0; i < eccLen; i++) for (var q = 0; q < numBlocks; q++) codewords.push(eccBlocks[q][i]);

        var built = qrBuild(version, ord, codewords, maskOpt);
        return { ok: true, version: version, level: levelKey, mask: built.mask, mode: mode, size: built.size, modules: built.modules, eci: useEci };
    }

    /* ====================================================================== Barcode encoders (pure, no DOM) */

    /* margin = the quiet zone in modules that the standard asks for on each side. */
    var BARCODE_FORMATS = {
        code128: { name: 'Code 128', margin: 10 },
        code39: { name: 'Code 39', margin: 10 },
        ean13: { name: 'EAN-13', margin: 11 },
        ean8: { name: 'EAN-8', margin: 7 },
        upca: { name: 'UPC-A', margin: 9 },
        itf: { name: 'ITF', margin: 10 }
    };
    function bfail(code, params) { return { ok: false, code: code, params: params || {} }; }
    /* A character shown in a message: itself, or U+XXXX when it cannot be shown. */
    function charLabel(str, i) {
        var cp = str.codePointAt ? str.codePointAt(i) : str.charCodeAt(i);
        if (cp < 32 || cp === 127 || (cp >= 0xD800 && cp <= 0xDFFF)) return 'U+' + ('0000' + cp.toString(16).toUpperCase()).slice(-4);
        return String.fromCodePoint ? String.fromCodePoint(cp) : str.charAt(i);
    }
    function runsToBits(runs) {
        var bits = [], bar = 1;
        for (var i = 0; i < runs.length; i++) { for (var k = 0; k < runs[i]; k++) bits.push(bar); bar ^= 1; }
        return bits;
    }
    function stringBits(str) { return str.split('').map(Number); }
    function firstNonDigit(str) { var m = /[^0-9]/.exec(str); return m ? m.index : -1; }
    /* The check digit of the GTIN family (EAN-13, EAN-8, UPC-A, ITF-14): weights 3,1,3,... from the right of the payload. */
    function gtinCheck(payload) {
        var sum = 0;
        for (var i = payload.length - 1, w = 3; i >= 0; i--, w = 4 - w) sum += Number(payload.charAt(i)) * w;
        return (10 - sum % 10) % 10;
    }

    /* ---- Code 128: the 107 patterns as bar/space widths (ISO/IEC 15417 table), the last one is the stop pattern ---- */
    var P128 = ['212222', '222122', '222221', '121223', '121322', '131222', '122213', '122312', '132212', '221213', '221312', '231212', '112232', '122132', '122231', '113222', '123122', '123221', '223211', '221132',
        '221231', '213212', '223112', '312131', '311222', '321122', '321221', '312212', '322112', '322211', '212123', '212321', '232121', '111323', '131123', '131321', '112313', '132113', '132311', '211313',
        '231113', '231311', '112133', '112331', '132131', '113123', '113321', '133121', '313121', '211331', '231131', '213113', '213311', '213131', '311123', '311321', '331121', '312113', '312311', '332111',
        '314111', '221411', '431111', '111224', '111422', '121124', '121421', '141122', '141221', '112214', '112412', '122114', '122411', '142112', '142211', '241211', '221114', '413111', '241112', '134111',
        '111242', '121142', '121241', '114212', '124112', '124211', '411212', '421112', '421211', '212141', '214121', '412121', '111143', '111341', '131141', '114113', '114311', '411113', '411311', '113141',
        '114131', '311141', '411131', '211412', '211214', '211232', '2331112'];
    function code128A(c) { return c < 32 ? c + 64 : c - 32; }

    function code128Encode(value, setOpt) {
        var n = value.length, codes = [], i, s, c;
        for (i = 0; i < n; i++) {
            c = value.charCodeAt(i);
            if (c > 127) return bfail('char', { format: 'Code 128', char: charLabel(value, i) });
            codes.push(c);
        }
        function isDigit(x) { return x >= 48 && x <= 57; }
        var symbols = [];
        var forced = setOpt === 'A' || setOpt === 'B' || setOpt === 'C' ? setOpt : 'auto';
        if (forced === 'C') {
            var bad = firstNonDigit(value);
            if (bad >= 0) return bfail('digits', { format: 'Code 128 C' });
            if (n % 2) return bfail('even', { format: 'Code 128 C' });
            symbols.push(105);
            for (i = 0; i < n; i += 2) symbols.push(parseInt(value.substr(i, 2), 10));
        } else if (forced === 'A' || forced === 'B') {
            symbols.push(forced === 'A' ? 103 : 104);
            for (i = 0; i < n; i++) {
                c = codes[i];
                if (forced === 'A' ? c > 95 : c < 32) return bfail('char', { format: 'Code 128 ' + forced, char: charLabel(value, i) });
                symbols.push(forced === 'A' ? code128A(c) : c - 32);
            }
        } else {
            /* The fewest symbols over the three sets (0 = A, 1 = B, 2 = C): each state is a position and the set in force. */
            var INF = 1e9, cost = [], from = [], t, pass;
            for (i = 0; i <= n; i++) { cost.push([INF, INF, INF]); from.push([null, null, null]); }
            for (s = 0; s < 3; s++) { cost[0][s] = 1; from[0][s] = { start: true }; }
            var relax = function (pos, set, value2, how) { if (value2 < cost[pos][set]) { cost[pos][set] = value2; from[pos][set] = how; } };
            for (i = 0; i <= n; i++) {
                for (pass = 0; pass < 2; pass++) for (s = 0; s < 3; s++) for (t = 0; t < 3; t++) if (s !== t) relax(i, t, cost[i][s] + 1, { pi: i, ps: s, kind: 'switch' });
                if (i === n) break;
                c = codes[i];
                var inA = c <= 95, inB = c >= 32;
                for (s = 0; s < 3; s++) {
                    var cur = cost[i][s];
                    if (cur >= INF) continue;
                    if (s === 0 && inA) relax(i + 1, 0, cur + 1, { pi: i, ps: 0, kind: 'char' });
                    if (s === 1 && inB) relax(i + 1, 1, cur + 1, { pi: i, ps: 1, kind: 'char' });
                    if (s === 2 && i + 1 < n && isDigit(c) && isDigit(codes[i + 1])) relax(i + 2, 2, cur + 1, { pi: i, ps: 2, kind: 'pair' });
                    if (s === 0 && !inA && inB) relax(i + 1, 0, cur + 2, { pi: i, ps: 0, kind: 'shift' });
                    if (s === 1 && !inB && inA) relax(i + 1, 1, cur + 2, { pi: i, ps: 1, kind: 'shift' });
                }
            }
            var end = 0;
            for (s = 1; s < 3; s++) if (cost[n][s] < cost[n][end]) end = s;
            var events = [], pi = n, ps = end;
            while (true) {
                var how = from[pi][ps];
                if (how.start) { events.push({ kind: 'start', set: ps }); break; }
                events.push({ kind: how.kind, at: how.pi, from: how.ps, set: ps });
                pi = how.pi; ps = how.ps;
            }
            events.reverse();
            for (i = 0; i < events.length; i++) {
                var ev = events[i];
                if (ev.kind === 'start') symbols.push(103 + ev.set);
                else if (ev.kind === 'switch') symbols.push(ev.set === 0 ? 101 : ev.set === 1 ? 100 : 99);
                else if (ev.kind === 'char') symbols.push(ev.set === 0 ? code128A(codes[ev.at]) : codes[ev.at] - 32);
                else if (ev.kind === 'pair') symbols.push(parseInt(value.substr(ev.at, 2), 10));
                else { symbols.push(98); symbols.push(ev.set === 0 ? codes[ev.at] - 32 : code128A(codes[ev.at])); }
            }
        }
        var sum = symbols[0];
        for (i = 1; i < symbols.length; i++) sum += i * symbols[i];
        symbols.push(sum % 103);
        symbols.push(106);
        var bits = [];
        for (i = 0; i < symbols.length; i++) {
            var part = runsToBits(P128[symbols[i]].split('').map(Number));
            for (var k = 0; k < part.length; k++) bits.push(part[k]);
        }
        var shown = value.replace(/[^\x20-\x7e]/g, '');
        return { bits: bits, guards: [], display: shown, labels: [{ s: shown, at: bits.length / 2, anchor: 'middle' }], symbols: symbols };
    }

    /* ---- Code 39: 9 elements per character (5 bars and 4 spaces, 3 wide), n = narrow, w = wide ---- */
    var C39_CHARS = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ-. $/+%';
    var C39_PAT = ['nnnwwnwnn', 'wnnwnnnnw', 'nnwwnnnnw', 'wnwwnnnnn', 'nnnwwnnnw', 'wnnwwnnnn', 'nnwwwnnnn', 'nnnwnnwnw', 'wnnwnnwnn', 'nnwwnnwnn',
        'wnnnnwnnw', 'nnwnnwnnw', 'wnwnnwnnn', 'nnnnwwnnw', 'wnnnwwnnn', 'nnwnwwnnn', 'nnnnnwwnw', 'wnnnnwwnn', 'nnwnnwwnn', 'nnnnwwwnn',
        'wnnnnnnww', 'nnwnnnnww', 'wnwnnnnwn', 'nnnnwnnww', 'wnnnwnnwn', 'nnwnwnnwn', 'nnnnnnwww', 'wnnnnnwwn', 'nnwnnnwwn', 'nnnnwnwwn',
        'wwnnnnnnw', 'nwwnnnnnw', 'wwwnnnnnn', 'nwnnwnnnw', 'wwnnwnnnn', 'nwwnwnnnn',
        'nwnnnnwnw', 'wwnnnnwnn', 'nwwnnnwnn', 'nwnwnwnnn', 'nwnwnnnwn', 'nwnnnwnwn', 'nnnwnwnwn'];
    var C39_STAR = 'nwnnwnwnn';

    function code39Encode(value, checkDigit) {
        var i, idx;
        for (i = 0; i < value.length; i++) {
            if (C39_CHARS.indexOf(value.charAt(i)) < 0) return bfail('char', { format: 'Code 39', char: charLabel(value, i) });
        }
        var data = value;
        if (checkDigit) {
            var sum = 0;
            for (i = 0; i < value.length; i++) sum += C39_CHARS.indexOf(value.charAt(i));
            data += C39_CHARS.charAt(sum % 43);
        }
        var patterns = [C39_STAR];
        for (i = 0; i < data.length; i++) { idx = C39_CHARS.indexOf(data.charAt(i)); patterns.push(C39_PAT[idx]); }
        patterns.push(C39_STAR);
        var runs = [];
        for (i = 0; i < patterns.length; i++) {
            for (var k = 0; k < 9; k++) runs.push(patterns[i].charAt(k) === 'w' ? 3 : 1);
            if (i < patterns.length - 1) runs.push(1);
        }
        var bits = runsToBits(runs);
        return { bits: bits, guards: [], display: data, labels: [{ s: data, at: bits.length / 2, anchor: 'middle' }] };
    }

    /* ---- EAN-13, EAN-8 and UPC-A (ISO/IEC 15420) ---- */
    var EAN_L = ['0001101', '0011001', '0010011', '0111101', '0100011', '0110001', '0101111', '0111011', '0110111', '0001011'];
    var EAN_G = ['0100111', '0110011', '0011011', '0100001', '0011101', '0111001', '0000101', '0010001', '0001001', '0010111'];
    var EAN_R = ['1110010', '1100110', '1101100', '1000010', '1011100', '1001110', '1010000', '1000100', '1001000', '1110100'];
    var EAN_PARITY = ['LLLLLL', 'LLGLGG', 'LLGGLG', 'LLGGGL', 'LGLLGG', 'LGGLLG', 'LGGGLL', 'LGLGLG', 'LGLGGL', 'LGGLGL'];

    /* Validates the digits of a fixed-length GTIN and returns them with the check digit. */
    function gtinDigits(value, longLen, name) {
        if (firstNonDigit(value) >= 0) return bfail('digits', { format: name });
        if (value.length !== longLen && value.length !== longLen - 1) return bfail('length', { format: name, long: longLen, short: longLen - 1, given: value.length });
        var payload = value.length === longLen ? value.slice(0, -1) : value;
        var check = gtinCheck(payload);
        if (value.length === longLen && Number(value.charAt(longLen - 1)) !== check) return bfail('check', { format: name, expected: check, given: value.charAt(longLen - 1) });
        return { ok: true, digits: payload + check };
    }
    function eanBits(parts) {
        var bits = [];
        parts.forEach(function (p) { stringBits(p).forEach(function (b) { bits.push(b); }); });
        return bits;
    }
    function ean13Encode(value) {
        var r = gtinDigits(value, 13, 'EAN-13');
        if (!r.ok) return r;
        var d = r.digits, parity = EAN_PARITY[Number(d.charAt(0))], parts = ['101'], k, labels = [{ s: d.charAt(0), at: -2, anchor: 'end' }];
        for (k = 1; k <= 6; k++) { parts.push((parity.charAt(k - 1) === 'L' ? EAN_L : EAN_G)[Number(d.charAt(k))]); labels.push({ s: d.charAt(k), at: 3 + 7 * (k - 1) + 3.5, anchor: 'middle' }); }
        parts.push('01010');
        for (k = 7; k <= 12; k++) { parts.push(EAN_R[Number(d.charAt(k))]); labels.push({ s: d.charAt(k), at: 50 + 7 * (k - 7) + 3.5, anchor: 'middle' }); }
        parts.push('101');
        return { bits: eanBits(parts), guards: [[0, 3], [45, 50], [92, 95]], display: d, labels: labels };
    }
    function ean8Encode(value) {
        var r = gtinDigits(value, 8, 'EAN-8');
        if (!r.ok) return r;
        var d = r.digits, parts = ['101'], k, labels = [];
        for (k = 0; k < 4; k++) { parts.push(EAN_L[Number(d.charAt(k))]); labels.push({ s: d.charAt(k), at: 3 + 7 * k + 3.5, anchor: 'middle' }); }
        parts.push('01010');
        for (k = 4; k < 8; k++) { parts.push(EAN_R[Number(d.charAt(k))]); labels.push({ s: d.charAt(k), at: 36 + 7 * (k - 4) + 3.5, anchor: 'middle' }); }
        parts.push('101');
        return { bits: eanBits(parts), guards: [[0, 3], [31, 36], [64, 67]], display: d, labels: labels };
    }
    function upcaEncode(value) {
        var r = gtinDigits(value, 12, 'UPC-A');
        if (!r.ok) return r;
        var d = r.digits, parts = ['101'], k, labels = [{ s: d.charAt(0), at: -2, anchor: 'end' }];
        for (k = 0; k < 6; k++) { parts.push(EAN_L[Number(d.charAt(k))]); if (k > 0) labels.push({ s: d.charAt(k), at: 3 + 7 * k + 3.5, anchor: 'middle' }); }
        parts.push('01010');
        for (k = 6; k < 12; k++) { parts.push(EAN_R[Number(d.charAt(k))]); if (k < 11) labels.push({ s: d.charAt(k), at: 50 + 7 * (k - 6) + 3.5, anchor: 'middle' }); }
        parts.push('101');
        labels.push({ s: d.charAt(11), at: 97, anchor: 'start' });
        return { bits: eanBits(parts), guards: [[0, 3], [3, 10], [45, 50], [85, 92], [92, 95]], display: d, labels: labels };
    }

    /* ---- ITF, Interleaved 2 of 5: digits in pairs, the first of a pair in the bars and the second in the spaces ---- */
    var ITF_PAT = ['nnwwn', 'wnnnw', 'nwnnw', 'wwnnn', 'nnwnw', 'wnwnn', 'nwwnn', 'nnnww', 'wnnwn', 'nwnwn'];
    function itfEncode(value, checkDigit) {
        var bad = firstNonDigit(value);
        if (bad >= 0) return bfail('digits', { format: 'ITF' });
        var v = value;
        if (checkDigit) {
            if ((v.length + 1) % 2 === 1) v = '0' + v;
            v += gtinCheck(v);
        } else if (v.length % 2) return bfail('even', { format: 'ITF' });
        var runs = [1, 1, 1, 1], i, k;
        for (i = 0; i < v.length; i += 2) {
            var a = ITF_PAT[Number(v.charAt(i))], b = ITF_PAT[Number(v.charAt(i + 1))];
            for (k = 0; k < 5; k++) { runs.push(a.charAt(k) === 'w' ? 3 : 1); runs.push(b.charAt(k) === 'w' ? 3 : 1); }
        }
        runs.push(3, 1, 1);
        var bits = runsToBits(runs);
        return { bits: bits, guards: [], display: v, labels: [{ s: v, at: bits.length / 2, anchor: 'middle' }] };
    }

    /*
     * Encodes a value. options: format (code128 | code39 | ean13 | ean8 | upca | itf), codeSet (Code 128: auto | A | B | C), checkDigit (Code 39 and ITF).
     * Returns { ok: true, format, name, value (with the check digit), bits (Uint8-like array, 1 = bar), guards (module ranges drawn longer),
     *           labels (the text under the bars: { s, at (module), anchor }), minMargin } or { ok: false, code, params }.
     */
    function barcodeEncode(value, opt) {
        var o = opt || {};
        var format = String(o.format === undefined || o.format === null ? 'code128' : o.format).toLowerCase();
        if (!Object.prototype.hasOwnProperty.call(BARCODE_FORMATS, format)) return bfail('format', { value: String(o.format) });
        var info = BARCODE_FORMATS[format];
        var v = value === undefined || value === null ? '' : String(value);
        if (!v) return bfail('empty', { format: info.name });
        var r;
        if (format === 'code128') r = code128Encode(v, o.codeSet);
        else if (format === 'code39') r = code39Encode(v, !!o.checkDigit);
        else if (format === 'ean13') r = ean13Encode(v);
        else if (format === 'ean8') r = ean8Encode(v);
        else if (format === 'upca') r = upcaEncode(v);
        else r = itfEncode(v, !!o.checkDigit);
        if (r.ok === false) return r;
        return { ok: true, format: format, name: info.name, value: r.display, bits: r.bits, guards: r.guards, labels: r.labels, minMargin: info.margin, symbols: r.symbols || null };
    }

    /* ====================================================================== Renderers (SVG and canvas) */

    /* The runs of dark modules of a QR code as [x, y, length], leaving out the modules under the logo. */
    function qrRuns(model, box) {
        var n = model.size, m = model.modules, runs = [], x, y, x0;
        function hidden(px, py) { return box && px >= box.x && px < box.x + box.size && py >= box.y && py < box.y + box.size; }
        for (y = 0; y < n; y++) {
            x = 0;
            while (x < n) {
                if (m[y * n + x] && !hidden(x, y)) {
                    x0 = x;
                    while (x < n && m[y * n + x] && !hidden(x, y)) x++;
                    runs.push([x0, y, x - x0]);
                } else x++;
            }
        }
        return runs;
    }
    /* The square (in modules, centered) cleared for a logo. At least 5 modules so that the image keeps 3 after its one module of padding. */
    function logoBox(n, ratio) {
        var k = Math.max(5, Math.round(n * ratio));
        if ((n - k) % 2) k++;
        return { x: (n - k) / 2, y: (n - k) / 2, size: k };
    }
    /* o: margin, fg, bg, size, logo (a source or ''), logoSize, label, standalone */
    function qrSvg(model, o) {
        var n = model.size, q = o.margin, total = n + 2 * q, box = o.logo ? logoBox(n, o.logoSize) : null;
        var d = qrRuns(model, box).map(function (r) { return 'M' + (r[0] + q) + ' ' + (r[1] + q) + 'h' + r[2] + 'v1h-' + r[2] + 'z'; }).join('');
        var s = '<svg xmlns="http://www.w3.org/2000/svg"' + (o.standalone ? '' : ' class="bui-qr__svg"') + ' viewBox="0 0 ' + total + ' ' + total + '" width="' + o.size + '" height="' + o.size +
            '" shape-rendering="crispEdges" role="img" aria-label="' + escapeXml(o.label) + '">';
        if (o.standalone) s += '<title>' + escapeXml(o.label) + '</title>';
        s += '<rect width="' + total + '" height="' + total + '" fill="' + escapeXml(o.bg) + '"/>';
        s += '<path fill="' + escapeXml(o.fg) + '" d="' + d + '"/>';
        if (box) s += '<image href="' + escapeXml(o.logo) + '" x="' + (box.x + q + 1) + '" y="' + (box.y + q + 1) + '" width="' + (box.size - 2) + '" height="' + (box.size - 2) + '" preserveAspectRatio="xMidYMid meet"/>';
        return s + '</svg>';
    }

    function loadImage(src) {
        return new Promise(function (resolve, reject) {
            var img = new window.Image();
            if (/^https?:/i.test(src)) img.crossOrigin = 'anonymous';
            img.onload = function () { resolve(img); };
            img.onerror = function () { reject(new Error('[BUI] The logo image could not be loaded.')); };
            img.src = src;
        });
    }
    function canvasResult(canvas, asDataURL) {
        return new Promise(function (resolve, reject) {
            try {
                if (asDataURL) { resolve(canvas.toDataURL('image/png')); return; }
                canvas.toBlob(function (blob) { if (blob) resolve(blob); else reject(new Error('[BUI] The PNG could not be created.')); }, 'image/png');
            } catch (error) {
                reject(error);
            }
        });
    }
    /* Largest side of a canvas that this file will create. */
    var MAX_CANVAS = 8192;
    function qrPng(model, o, scale, asDataURL) {
        var n = model.size, q = o.margin, total = n + 2 * q, box = o.logo ? logoBox(n, o.logoSize) : null;
        scale = clamp(Math.floor(scale), 1, Math.max(1, Math.floor(MAX_CANVAS / total)));
        var canvas = document.createElement('canvas');
        canvas.width = canvas.height = total * scale;
        var c2d = canvas.getContext('2d');
        if (!c2d) return Promise.reject(new Error('[BUI] A canvas is not available.'));
        c2d.fillStyle = o.bg;
        c2d.fillRect(0, 0, canvas.width, canvas.height);
        c2d.fillStyle = o.fg;
        qrRuns(model, box).forEach(function (r) { c2d.fillRect((r[0] + q) * scale, (r[1] + q) * scale, r[2] * scale, scale); });
        if (!box) return canvasResult(canvas, asDataURL);
        return loadImage(o.logo).then(function (img) {
            var side = (box.size - 2) * scale, iw = img.naturalWidth || side, ih = img.naturalHeight || side, ratio = Math.min(side / iw, side / ih);
            var w = iw * ratio, h = ih * ratio;
            c2d.drawImage(img, (box.x + q + 1) * scale + (side - w) / 2, (box.y + q + 1) * scale + (side - h) / 2, w, h);
            return canvasResult(canvas, asDataURL);
        });
    }

    /* Sizes of a barcode in px for one unit of scale. o: barWidth, height, marginModules, showText, fontSize */
    function barcodeMetrics(model, o) {
        var fs = o.fontSize, text = o.showText && model.labels.length > 0;
        var base = o.height + 2 + Math.round(fs * 0.9);
        return {
            bw: o.barWidth, margin: o.marginModules, mods: model.bits.length, text: text, base: base,
            W: (model.bits.length + 2 * o.marginModules) * o.barWidth,
            H: text ? base + Math.ceil(fs * 0.3) + 2 : o.height
        };
    }
    /* The bars as [x, width, height] in px. Bars of the guard ranges (EAN and UPC) reach down to the text baseline. */
    function barRects(model, g, o) {
        var rects = [], bits = model.bits, guards = model.guards, i = 0, n = g.mods;
        function inGuard(k) { for (var r = 0; r < guards.length; r++) if (k >= guards[r][0] && k < guards[r][1]) return 1; return 0; }
        while (i < n) {
            if (!bits[i]) { i++; continue; }
            var c = inGuard(i), j = i + 1;
            while (j < n && bits[j] && inGuard(j) === c) j++;
            rects.push([(g.margin + i) * g.bw, (j - i) * g.bw, c && g.text ? g.base : o.height]);
            i = j;
        }
        return rects;
    }
    /* o: barWidth, height, marginModules, showText, font, fontSize, fg, bg, label, standalone */
    function barcodeSvg(model, o) {
        var g = barcodeMetrics(model, o);
        var d = barRects(model, g, o).map(function (r) { return 'M' + r[0] + ' 0h' + r[1] + 'v' + r[2] + 'h-' + r[1] + 'z'; }).join('');
        var s = '<svg xmlns="http://www.w3.org/2000/svg"' + (o.standalone ? '' : ' class="bui-barcode__svg"') + ' viewBox="0 0 ' + g.W + ' ' + g.H + '" width="' + g.W + '" height="' + g.H +
            '" shape-rendering="crispEdges" role="img" aria-label="' + escapeXml(o.label) + '">';
        if (o.standalone) s += '<title>' + escapeXml(o.label) + '</title>';
        s += '<rect width="' + g.W + '" height="' + g.H + '" fill="' + escapeXml(o.bg) + '"/>';
        s += '<path fill="' + escapeXml(o.fg) + '" d="' + d + '"/>';
        if (g.text) {
            s += '<g aria-hidden="true" fill="' + escapeXml(o.fg) + '" font-family="' + escapeXml(o.font) + '" font-size="' + o.fontSize + '">';
            model.labels.forEach(function (l) {
                s += '<text x="' + ((g.margin + l.at) * g.bw) + '" y="' + g.base + '" text-anchor="' + l.anchor + '">' + escapeXml(l.s) + '</text>';
            });
            s += '</g>';
        }
        return s + '</svg>';
    }
    function barcodePng(model, o, scale, asDataURL) {
        var g = barcodeMetrics(model, o);
        scale = clamp(Math.floor(scale), 1, Math.max(1, Math.floor(MAX_CANVAS / Math.max(g.W, g.H))));
        var canvas = document.createElement('canvas');
        canvas.width = g.W * scale;
        canvas.height = g.H * scale;
        var c2d = canvas.getContext('2d');
        if (!c2d) return Promise.reject(new Error('[BUI] A canvas is not available.'));
        c2d.fillStyle = o.bg;
        c2d.fillRect(0, 0, canvas.width, canvas.height);
        c2d.fillStyle = o.fg;
        barRects(model, g, o).forEach(function (r) { c2d.fillRect(r[0] * scale, 0, r[1] * scale, r[2] * scale); });
        if (g.text) {
            c2d.font = (o.fontSize * scale) + 'px ' + o.font;
            c2d.textBaseline = 'alphabetic';
            model.labels.forEach(function (l) {
                c2d.textAlign = l.anchor === 'middle' ? 'center' : l.anchor === 'end' ? 'right' : 'left';
                c2d.fillText(l.s, (g.margin + l.at) * g.bw * scale, g.base * scale);
            });
        }
        return canvasResult(canvas, asDataURL);
    }

    /* ====================================================================== Shared component machinery */

    function saveBlob(blob, filename) {
        var url = window.URL.createObjectURL(blob);
        var a = document.createElement('a');
        a.href = url;
        a.download = filename;
        a.rel = 'noopener';
        a.style.display = 'none';
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        window.setTimeout(function () { window.URL.revokeObjectURL(url); }, 4000);
    }
    function fileName(name, fallback, ext) {
        var base = String(name || fallback).replace(/[\\\/:*?"<>|\u0000-\u001f]+/g, '-').replace(/^\.+/, '').trim() || fallback;
        return base.toLowerCase().slice(-(ext.length + 1)) === '.' + ext ? base : base + '.' + ext;
    }
    function message(table, group, code, params) {
        var entry = table[code] || table.empty;
        return text(group, entry[0], entry[1], params);
    }
    var QR_ERRORS = {
        empty: ['errEmpty', 'Enter the text for the QR code.'],
        tooLong: ['errTooLong', 'The text is too long for a QR code at level {level}. The limit for this kind of text is {max}, and yours is {length}.']
    };
    var BARCODE_ERRORS = {
        empty: ['errEmpty', 'Enter a value for the {format} barcode.'],
        format: ['errFormat', 'Unknown barcode format "{value}".'],
        digits: ['errDigits', '{format} accepts digits only.'],
        length: ['errLength', '{format} needs {long} digits, or {short} to add the check digit. The value has {given}.'],
        check: ['errCheck', 'The check digit of this {format} value should be {expected}, not {given}.'],
        char: ['errChar', '{format} cannot encode the character "{char}".'],
        even: ['errEven', '{format} needs an even number of digits.']
    };

    /*
     * The part both components share: the options, the rendering into the element, the errors, the exports and the clean-up.
     * kind supplies what differs: name, defaults, validators, compute(opts, ctx, memo), svg(), png(), label(), info(), fileBase().
     */
    function createCode(el, options, ctx, kind) {
        var name = kind.name, block = 'bui-' + name;
        var original = { html: el.innerHTML, cls: el.getAttribute('class') };
        var opts = {}, key;
        for (key in options) if (Object.prototype.hasOwnProperty.call(options, key)) opts[key] = options[key];
        var bare = el.getAttribute('data-bui-' + name);
        if (bare && !opts[kind.main]) opts[kind.main] = bare;
        var memo = {}, state = { model: null, colors: null }, cleanups = [], destroyed = false;
        if (!el.classList.contains(block)) el.classList.add(block);

        /* Check each option that has a range or a set of values, falling back to the default with a warning. */
        for (key in kind.validators) {
            var checked = kind.validators[key](opts[key]);
            if (checked === undefined) { ctx.log.warn('Invalid value for "' + key + '", the default is used.'); opts[key] = kind.defaults[key]; } else opts[key] = checked;
        }

        function tokenColor(prop, fallback) {
            var value = window.getComputedStyle(el).getPropertyValue(prop).trim();
            return isColor(value) ? value : fallback;
        }
        function colors() {
            var c = { fg: opts.foreground || tokenColor('--bui-' + name + '-foreground', '#000000'), bg: opts.background || tokenColor('--bui-' + name + '-background', '#ffffff') };
            var sig = c.fg + '|' + c.bg;
            if (memo.colorSig !== sig) {
                memo.colorSig = sig;
                var lf = luminance(c.fg), lb = luminance(c.bg);
                if (lf >= 0 && lb >= 0) {
                    if (lf > lb) ctx.log.warn('The code is lighter than its background. Many readers cannot scan inverted codes.');
                    else if ((lb + 0.05) / (lf + 0.05) < 3) ctx.log.warn('The contrast between the code and its background is low (' + ((lb + 0.05) / (lf + 0.05)).toFixed(1) + ':1). Aim for 4:1 or more.');
                }
            }
            return c;
        }
        /* The options of a renderer: the validated options with the colors and the accessible name. */
        function renderOptions(model, standalone) {
            var c = colors(), o = {}, k;
            for (k in opts) o[k] = opts[k];
            o.fg = c.fg; o.bg = c.bg; o.standalone = !!standalone;
            o.label = opts.label || kind.label(model, opts);
            return kind.prepare ? kind.prepare(o, model, ctx, memo) : o;
        }
        function showError(res) {
            state.model = null;
            var msg = message(kind.errors, name, res.code, res.params);
            el.classList.add('is-error');
            el.innerHTML = '<div class="' + block + '__error" role="status">' + escapeXml(msg) + '</div>';
            return { code: res.code, message: msg };
        }
        function render(silent) {
            if (destroyed) return;
            el.classList.toggle(block + '--fluid', !!opts.fluid);
            var res = kind.compute(opts, ctx, memo);
            if (!res.ok) {
                var err = showError(res);
                if (!silent) BUI.trigger(el, name, 'error', err);
                return;
            }
            state.model = res;
            el.classList.remove('is-error');
            el.innerHTML = kind.svg(res, renderOptions(res, false));
            if (!silent) BUI.trigger(el, name, 'render', kind.info(res, opts));
        }

        var api = {
            toSVG: function (o) {
                if (!state.model) { ctx.log.warn('There is no code to export, the options are not valid.'); return ''; }
                var svg = kind.svg(state.model, renderOptions(state.model, true));
                return o && o.declaration ? '<?xml version="1.0" encoding="UTF-8"?>\n' + svg : svg;
            },
            toPNG: function (o) {
                if (!state.model) return Promise.reject(new Error('[BUI] ' + kind.title + ': there is no code to export, the options are not valid.'));
                var cfg = isPlainObject(o) ? o : {};
                return kind.png(state.model, renderOptions(state.model, true), cfg);
            },
            download: function (o) {
                var cfg = isPlainObject(o) ? o : {}, format = String(cfg.format || 'svg').toLowerCase();
                if (format !== 'svg' && format !== 'png') { ctx.log.warn('The download format "' + cfg.format + '" is not "svg" or "png", "svg" is used.'); format = 'svg'; }
                if (!state.model) { ctx.log.warn('There is no code to download, the options are not valid.'); return Promise.resolve(false); }
                var file = fileName(cfg.filename, kind.fileBase(state.model), format);
                if (format === 'svg') {
                    saveBlob(new window.Blob([api.toSVG({ declaration: true })], { type: 'image/svg+xml;charset=utf-8' }), file);
                    return Promise.resolve(true);
                }
                return api.toPNG(cfg).then(function (blob) { saveBlob(blob, file); return true; });
            },
            getInfo: function () { return state.model ? kind.info(state.model, opts) : null; },
            refresh: function () { render(true); return api; },
            update: function (partial) {
                if (!isPlainObject(partial)) { ctx.log.warn('update() needs an object of options.'); return api; }
                Object.keys(partial).forEach(function (k) {
                    if (!Object.prototype.hasOwnProperty.call(kind.defaults, k)) { ctx.log.warn('Unknown option "' + k + '".'); return; }
                    var v = kind.validators[k] ? kind.validators[k](partial[k]) : partial[k];
                    if (v === undefined) { ctx.log.warn('Invalid value for "' + k + '", it is ignored.'); return; }
                    opts[k] = v;
                });
                render(false);
                return api;
            },
            destroy: function () {
                if (destroyed) return;
                destroyed = true;
                cleanups.forEach(function (fn) { fn(); });
                cleanups = [];
                el.innerHTML = original.html;
                el.classList.remove('is-error', block + '--fluid');
                if (original.cls === null) el.removeAttribute('class'); else el.setAttribute('class', original.cls);
                state.model = null;
            }
        };
        if (kind.extend) kind.extend(api, state, opts);

        /* Colors that come from tokens follow a theme change, and the texts follow a language change. */
        cleanups.push(listen(document, 'bui:theme:change', function () { if (!opts.foreground || !opts.background) render(true); }));
        cleanups.push(listen(document, 'bui:locale:change', function () { render(true); }));
        render(false);
        return api;
    }

    /* ====================================================================== QR component */

    var QR_DEFAULTS = {
        text: '', level: 'M', size: 192, margin: 4, foreground: '', background: '',
        logo: null, logoSize: 0.2, version: null, mask: null, eci: false, fluid: false, label: ''
    };
    function colorOption(v) { return v === '' || isColor(v) ? v : undefined; }
    function boolOption(v) { return typeof v === 'boolean' ? v : undefined; }
    function autoInt(range) {
        return function (v) {
            if (v === null || v === undefined || v === '' || v === 'auto') return null;
            var n = typeof v === 'string' ? Number(v) : v;
            return isInt(n) && inRange(n, range) ? n : undefined;
        };
    }
    var QR_VALIDATORS = {
        text: function (v) { return typeof v === 'string' ? v : undefined; },
        level: function (v) { var u = String(v).toUpperCase(); return QR_LEVELS[u] ? u : undefined; },
        size: function (v) { return inRange(v, [48, 2048]) ? Math.round(v) : undefined; },
        margin: function (v) { return isInt(v) && inRange(v, [0, 16]) ? v : undefined; },
        foreground: colorOption,
        background: colorOption,
        logo: function (v) {
            if (v === null || v === undefined || v === '') return null;
            var src = isPlainObject(v) ? v.src : v;
            var safe = safeImageSrc(src);
            return safe || undefined;
        },
        logoSize: function (v) { return inRange(v, [0.1, 0.28]) ? v : undefined; },
        version: autoInt([1, 40]),
        mask: autoInt([0, 7]),
        eci: boolOption,
        fluid: boolOption,
        label: function (v) { return typeof v === 'string' ? v : undefined; }
    };
    var qrKind = {
        name: 'qr', title: 'QR', main: 'text', defaults: QR_DEFAULTS, validators: QR_VALIDATORS, errors: QR_ERRORS,
        compute: function (opts, ctx, memo) {
            var level = opts.level;
            if (opts.logo && level !== 'H') {
                if (!memo.logoWarned) { memo.logoWarned = true; ctx.log.warn('A logo covers part of the code, so the error correction level is raised from ' + level + ' to H.'); }
                level = 'H';
            }
            if (opts.margin < 4 && !memo.marginWarned) { memo.marginWarned = true; ctx.log.warn('A quiet zone smaller than 4 modules may keep readers from finding the code.'); }
            var res = qrEncode(opts.text, { level: level, version: opts.version, mask: opts.mask, eci: opts.eci });
            if (res.ok && opts.logo) res.logo = true;
            return res;
        },
        label: function (model, opts) { return text('qr', 'label', 'QR code: {text}', { text: shorten(opts.text, 100) }); },
        svg: function (model, o) { return qrSvg(model, { margin: o.margin, fg: o.fg, bg: o.bg, size: o.size, logo: o.logo || '', logoSize: o.logoSize, label: o.label, standalone: o.standalone }); },
        png: function (model, o, cfg) {
            var total = model.size + 2 * o.margin;
            var scale = isInt(cfg.scale) && cfg.scale >= 1 ? cfg.scale : Math.max(1, Math.round((inRange(cfg.size, [16, MAX_CANVAS]) ? cfg.size : o.size) / total));
            return qrPng(model, { margin: o.margin, fg: o.fg, bg: o.bg, logo: o.logo || '', logoSize: o.logoSize }, scale, !!cfg.dataURL);
        },
        info: function (model, opts) { return { version: model.version, level: model.level, mask: model.mask, mode: model.mode, modules: model.size, quietZone: opts.margin, eci: model.eci, logo: !!opts.logo }; },
        fileBase: function () { return 'qr-code'; },
        extend: function (api, state) {
            api.getMatrix = function () {
                if (!state.model) return null;
                var n = state.model.size, rows = [];
                for (var y = 0; y < n; y++) rows.push(Array.prototype.slice.call(state.model.modules, y * n, (y + 1) * n));
                return rows;
            };
        }
    };

    /* ====================================================================== Barcode component */

    var BARCODE_DEFAULTS = {
        value: '', format: 'code128', codeSet: 'auto', checkDigit: false, barWidth: 2, height: 80, margin: null, showText: true,
        font: 'monospace', fontSize: 14, foreground: '', background: '', fluid: false, label: ''
    };
    var BARCODE_VALIDATORS = {
        value: function (v) { return typeof v === 'string' ? v : undefined; },
        format: function (v) { return typeof v === 'string' && v ? v.toLowerCase() : undefined; },
        codeSet: function (v) { var u = String(v).toUpperCase(); return u === 'AUTO' ? 'auto' : (u === 'A' || u === 'B' || u === 'C') ? u : undefined; },
        checkDigit: boolOption,
        barWidth: function (v) { return isInt(v) && inRange(v, [1, 10]) ? v : undefined; },
        height: function (v) { return inRange(v, [20, 600]) ? Math.round(v) : undefined; },
        margin: autoInt([0, 50]),
        showText: boolOption,
        font: function (v) { return typeof v === 'string' && /^[\w\s,'"\-]{1,120}$/.test(v) ? v : undefined; },
        fontSize: function (v) { return isInt(v) && inRange(v, [6, 64]) ? v : undefined; },
        foreground: colorOption,
        background: colorOption,
        fluid: boolOption,
        label: function (v) { return typeof v === 'string' ? v : undefined; }
    };
    var barcodeKind = {
        name: 'barcode', title: 'Barcode', main: 'value', defaults: BARCODE_DEFAULTS, validators: BARCODE_VALIDATORS, errors: BARCODE_ERRORS,
        compute: function (opts, ctx, memo) {
            var res = barcodeEncode(opts.value, { format: opts.format, codeSet: opts.codeSet, checkDigit: opts.checkDigit });
            if (res.ok && opts.margin !== null && opts.margin < res.minMargin) {
                var sig = res.format + opts.margin;
                if (memo.marginWarned !== sig) { memo.marginWarned = sig; ctx.log.warn(res.name + ' asks for a quiet zone of at least ' + res.minMargin + ' modules, ' + opts.margin + ' may keep readers from scanning it.'); }
            }
            return res;
        },
        label: function (model) { return text('barcode', 'label', '{format} barcode: {value}', { format: model.name, value: model.value }); },
        prepare: function (o, model) { o.marginModules = o.margin === null ? model.minMargin : o.margin; return o; },
        svg: function (model, o) { return barcodeSvg(model, o); },
        png: function (model, o, cfg) { return barcodePng(model, o, isInt(cfg.scale) && cfg.scale >= 1 ? cfg.scale : 2, !!cfg.dataURL); },
        info: function (model, opts) {
            var g = barcodeMetrics(model, { barWidth: opts.barWidth, height: opts.height, marginModules: opts.margin === null ? model.minMargin : opts.margin, showText: opts.showText, fontSize: opts.fontSize });
            return { format: model.format, name: model.name, value: model.value, modules: model.bits.length, width: g.W, height: g.H };
        },
        fileBase: function (model) { return 'barcode-' + model.format; }
    };

    /* ====================================================================== Registration and the download buttons */

    var qrFactory = BUI.register('qr', {
        defaults: QR_DEFAULTS,
        create: function (el, options, ctx) { return createCode(el, options, ctx, qrKind); }
    });
    var barcodeFactory = BUI.register('barcode', {
        defaults: BARCODE_DEFAULTS,
        create: function (el, options, ctx) { return createCode(el, options, ctx, barcodeKind); }
    });
    if (!qrFactory || !barcodeFactory) return;

    function withMessage(res, table, group) {
        if (res.ok === false) res.message = message(table, group, res.code, res.params);
        return res;
    }
    /* Pure: BUI.qr.encode(text, { level, version, mask, eci }) -> { ok, version, level, mask, mode, size, modules } or { ok: false, code, params, message }. */
    qrFactory.encode = function (value, options) { return withMessage(qrEncode(value, options), QR_ERRORS, 'qr'); };
    /* Pure: BUI.barcode.encode(value, { format, codeSet, checkDigit }) -> { ok, format, name, value, bits, guards, labels } or { ok: false, code, params, message }. */
    barcodeFactory.encode = function (value, options) { return withMessage(barcodeEncode(value, options), BARCODE_ERRORS, 'barcode'); };
    barcodeFactory.formats = Object.keys(BARCODE_FORMATS).map(function (id) { return { id: id, name: BARCODE_FORMATS[id].name, margin: BARCODE_FORMATS[id].margin }; });

    /* <button data-bui-qr-download="#code" data-bui-format="png" data-bui-filename="my-code"> (and data-bui-barcode-download) saves the code. */
    listen(document, 'click', function (event) {
        var button = event.target && event.target.closest ? event.target.closest('[data-bui-qr-download],[data-bui-barcode-download]') : null;
        if (!button) return;
        var kind = button.hasAttribute('data-bui-qr-download') ? 'qr' : 'barcode';
        var selector = button.getAttribute('data-bui-' + kind + '-download'), target = null;
        try { target = selector ? document.querySelector(selector) : null; } catch (e) { target = null; }
        if (!target) { BUI.log.warn('Codes', 'The download button points at "' + selector + '", which was not found.'); return; }
        event.preventDefault();
        var instance = BUI.getInstance(target, kind) || BUI[kind](target);
        if (!instance) return;
        instance.download({ format: button.getAttribute('data-bui-format') || 'svg', filename: button.getAttribute('data-bui-filename') || '' }).catch(function (error) {
            BUI.log.error('Codes', 'The download failed. ' + (error && error.message ? error.message : error));
        });
    });
})(window, document);
