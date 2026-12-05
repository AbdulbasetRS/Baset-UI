/*!
 * Baset-UI - Extension: Maps
 * Version: 0.0.0-foundation
 *
 * Task 23. A map with markers and popups, drawn by Leaflet 1.9.4 (BSD-2-Clause, a local copy in vendor/, see THIRD_PARTY.md).
 * Load order: vendor/leaflet.js, then baset-ui.js, then this file (the same order for the CSS: vendor/leaflet.css before baset-ui-maps.css).
 * It registers the "map" component with the public BUI.register() only, so Core does not know it exists (instructions/CORE_ASSETS.md).
 * Leaflet is private to this file: it is taken from window.L once, window.L and window.leaflet are released, and nothing of Leaflet is exposed.
 * Usage: <div class="bui-map" data-bui-map data-bui-lat="30.04" data-bui-lng="31.23" data-bui-zoom="12" aria-label="Offices"></div>  or  BUI.map('#el', { lat, lng, zoom }).
 * The only global this file touches is window.BUI.
 */
(function (window, document) {
    'use strict';

    var BUI = window.BUI;
    if (!BUI || typeof BUI.register !== 'function') {
        if (window.console) console.warn('[BUI] Maps: load baset-ui.js before baset-ui-maps.js.');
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
    function mapText(key, fallback, params) {
        if (locale.get()) return locale.t(key, params);
        return String(fallback).replace(/\{(\w+)\}/g, function (match, name) { return params && params[name] !== undefined ? params[name] : match; });
    }

    /* ------------------------------------------------------------------ */
    /* Leaflet: adopted once, then kept private                            */
    /* ------------------------------------------------------------------ */

    var Leaflet = null;
    function adoptLeaflet() {
        if (Leaflet) return Leaflet;
        var L = window.L;
        if (!L || typeof L.map !== 'function' || typeof L.tileLayer !== 'function' || typeof L.divIcon !== 'function' || !L.version) return null;
        Leaflet = L;
        /* Give window.L back to whoever had it before (Leaflet remembered it), and remove the second global the UMD wrapper creates. */
        try { if (typeof L.noConflict === 'function') L.noConflict(); } catch (e) { /* keep going */ }
        try { if (window.L === undefined) delete window.L; } catch (e) { window.L = undefined; }
        try { if (window.leaflet === L) delete window.leaflet; } catch (e) { window.leaflet = undefined; }
        return Leaflet;
    }
    adoptLeaflet();

    /* ------------------------------------------------------------------ */
    /* Tile provider                                                       */
    /* ------------------------------------------------------------------ */

    /*
     * The default provider is the public OpenStreetMap tile server. Its policy (operations.osmfoundation.org/policies/tiles) asks for visible attribution,
     * a valid Referer, normal browser caching and no bulk download or offline use, and it is a community resource without a guarantee of service:
     * it is fine for documentation and light use, not for a production product. Any provider can be set with the "tiles" option or BUI.map.config().
     */
    var OSM_URL = 'https://tile.openstreetmap.org/{z}/{x}/{y}.png';
    var OSM_ATTRIBUTION = '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors';
    var BUILTIN_TILES = {
        url: OSM_URL, darkUrl: '', attribution: OSM_ATTRIBUTION, maxZoom: 19, minZoom: 0, subdomains: '', tileSize: 256, zoomOffset: 0,
        referrerPolicy: 'strict-origin-when-cross-origin', crossOrigin: false, detectRetina: false, darkFilter: true
    };
    var TILE_KEYS = Object.keys(BUILTIN_TILES);
    var REFERRER_POLICIES = ['', 'no-referrer', 'no-referrer-when-downgrade', 'origin', 'origin-when-cross-origin', 'same-origin', 'strict-origin', 'strict-origin-when-cross-origin', 'unsafe-url'];
    var globalTiles = {};   /* set by BUI.map.config({ tiles }) */
    var COLORS = ['primary', 'secondary', 'success', 'warning', 'danger', 'info'];
    var SIZES = ['sm', 'md', 'lg'];
    var HEIGHT_RE = /^(?:auto|\d*\.?\d+(?:px|rem|em|vh|vw|svh|dvh|ch|%))$/;
    var ICON_RE = /^[a-z][a-z0-9]*(?:-[a-z0-9]+)*$/;

    function isOsmHost(url) { return /^https:\/\/(?:[a-c]\.)?tile\.openstreetmap\.org\//i.test(String(url)); }
    function validTileUrl(url) {
        if (typeof url !== 'string') return false;
        if (!/\{z\}/.test(url) || !/\{x\}/.test(url) || !/\{-?y\}/.test(url)) return false;
        return /^(?:https?:\/\/|\/|\.\.?\/|[\w-]+\/)/i.test(url) && !/^\s*(?:javascript|data|vbscript):/i.test(url);
    }

    /*
     * The attribution is HTML in provider settings, and it can come from an HTML attribute, so it is rebuilt from a whitelist:
     * text, links with http(s) addresses, and b, strong, i, em. Everything else is reduced to its text.
     */
    function cleanAttribution(html) {
        var tpl = document.createElement('template');
        tpl.innerHTML = String(html);   /* a template's content is inert: no script runs and no image loads */
        var out = document.createElement('div');
        (function walk(from, to) {
            Array.prototype.forEach.call(from.childNodes, function (n) {
                if (n.nodeType === 3) { to.appendChild(document.createTextNode(n.nodeValue)); return; }
                if (n.nodeType !== 1) return;
                var tag = n.nodeName.toLowerCase();
                if (tag === 'script' || tag === 'style') return;
                if (tag === 'a') {
                    var href = n.getAttribute('href') || '';
                    if (/^https?:\/\//i.test(href)) {
                        var a = document.createElement('a');
                        a.setAttribute('href', href);
                        a.setAttribute('target', '_blank');
                        a.setAttribute('rel', 'noopener noreferrer');
                        walk(n, a);
                        to.appendChild(a);
                    } else { walk(n, to); }
                } else if (tag === 'b' || tag === 'strong' || tag === 'i' || tag === 'em') {
                    var e = document.createElement(tag);
                    walk(n, e);
                    to.appendChild(e);
                } else { walk(n, to); }
            });
        })(tpl.content, out);
        return out.innerHTML;
    }

    /* Validates a partial tile setting. Returns an object with the valid keys only; warns about the rest. */
    function cleanTiles(raw, where, log) {
        var out = {};
        if (raw === undefined || raw === null) return out;
        if (!isPlainObject(raw)) { log.warn(where + ': "tiles" must be an object. It was ignored.'); return out; }
        Object.keys(raw).forEach(function (key) {
            var v = raw[key];
            function bad(why) { log.warn(where + ': tiles.' + key + ' ' + why + ', got ' + String(v) + '. It was ignored.'); }
            if (TILE_KEYS.indexOf(key) === -1) { log.warn(where + ': unknown tiles setting "' + key + '". Known: ' + TILE_KEYS.join(', ') + '.'); return; }
            if (key === 'url') { if (validTileUrl(v)) out.url = v; else bad('must be a tile URL template with {z}, {x} and {y}'); return; }
            if (key === 'darkUrl') { if (v === '' || validTileUrl(v)) out.darkUrl = v; else bad('must be "" or a tile URL template with {z}, {x} and {y}'); return; }
            if (key === 'attribution') { if (typeof v === 'string') out.attribution = v; else bad('must be a string'); return; }
            if (key === 'subdomains') { if (typeof v === 'string' || Array.isArray(v)) out.subdomains = v; else bad('must be a string or an array'); return; }
            if (key === 'referrerPolicy') { if (REFERRER_POLICIES.indexOf(v) > -1) out.referrerPolicy = v; else bad('must be a Referrer-Policy value'); return; }
            if (key === 'crossOrigin') { if (typeof v === 'boolean' || v === 'anonymous' || v === 'use-credentials') out.crossOrigin = v; else bad('must be a boolean, "anonymous" or "use-credentials"'); return; }
            if (key === 'darkFilter' || key === 'detectRetina') { if (typeof v === 'boolean') out[key] = v; else bad('must be true or false'); return; }
            var n = typeof v === 'string' && v.trim() !== '' ? Number(v) : v;
            if (typeof n !== 'number' || !isFinite(n)) { bad('must be a number'); return; }
            if (key === 'maxZoom' || key === 'minZoom') { if (n >= 0 && n <= 24) out[key] = Math.floor(n); else bad('must be from 0 to 24'); return; }
            if (key === 'tileSize') { if (n >= 64 && n <= 1024) out.tileSize = Math.floor(n); else bad('must be from 64 to 1024'); return; }
            if (key === 'zoomOffset') { out.zoomOffset = Math.floor(n); }
        });
        return out;
    }

    function mergeTiles(layers) {
        var out = {};
        TILE_KEYS.forEach(function (k) { out[k] = BUILTIN_TILES[k]; });
        layers.forEach(function (layer) { Object.keys(layer).forEach(function (k) { out[k] = layer[k]; }); });
        return out;
    }

    /* ------------------------------------------------------------------ */
    /* Component                                                           */
    /* ------------------------------------------------------------------ */

    var MAP_KEYS = ['lat', 'lng', 'zoom', 'minZoom', 'maxZoom', 'height', 'size', 'lazy', 'scrollWheelZoom', 'dragging', 'zoomControl', 'keyboard', 'description', 'tiles', 'markers'];
    var MAP_UPDATABLE = ['lat', 'lng', 'zoom', 'minZoom', 'maxZoom', 'height', 'size', 'scrollWheelZoom', 'dragging', 'zoomControl', 'keyboard', 'description', 'tiles'];

    /*
     * Map (Task 23). BUI.map, data-bui-map. Options: lat, lng, zoom (first view), minZoom, maxZoom, height (a CSS length), size (sm|md|lg), lazy (start when it
     * scrolls into view), scrollWheelZoom (false by default, so the page keeps its scrolling), dragging, zoomControl, keyboard, description (text for assistive
     * technology), tiles (provider settings, see TILE_KEYS), markers (a list of marker options).
     * Methods: setView, getView, addMarker, removeMarker, clearMarkers, getMarkers, fitBounds, invalidateSize, refresh, update, destroy. BUI.map.config({ tiles }) sets the provider for new maps.
     * Events (on the element, they bubble): bui:map:ready, viewchange, markeradd, markerremove, markerclick, popupopen, popupclose, error.
     * Markup of a place (optional, also the text alternative of the map): <ul class="bui-map__places"><li data-bui-lat data-bui-lng data-bui-title [data-bui-icon] [data-bui-color] [data-bui-open] [data-bui-popup="false"]>popup content</li></ul>.
     * Markers use the icon set (the bui-icon-solid bui-icon-* classes), so the page needs the icon Extension.
     */
    var factory = register('map', {
        defaults: {
            lat: null, lng: null, zoom: 13, minZoom: null, maxZoom: null, height: '', size: 'md', lazy: true,
            scrollWheelZoom: false, dragging: true, zoomControl: true, keyboard: true, description: '', tiles: {}, markers: []
        },
        create: function (el, options, ctx) {
            var log2 = ctx.log;
            var destroyed = false;
            var map = null;
            var tileLayer = null, zoomCtl = null, attrCtl = null;
            var failed = null;          /* 'library' while Leaflet is missing */
            var statusKind = '';        /* '', 'library' or 'tiles' */
            var moveSource = 'user';
            var tileCount = { loaded: 0, errors: 0 };
            var offs = [];
            var rafId = 0;
            var entries = [];
            var byLeaflet = new Map();
            var nextId = 1;
            var fitRequest = null;      /* { bounds, options } waiting for the map */
            var popupOpen = null;       /* the Leaflet popup that is open */
            var popupFocus = false;     /* focus is inside a popup */
            var focusNext = false;      /* the popup that opens next was opened with the keyboard: move focus into it */
            var reduced = window.matchMedia('(prefers-reduced-motion: reduce)');

            var original = {
                cls: el.getAttribute('class'), style: el.getAttribute('style'), role: el.getAttribute('role'),
                roledescription: el.getAttribute('aria-roledescription'), label: el.getAttribute('aria-label'),
                describedby: el.getAttribute('aria-describedby'), tabindex: el.getAttribute('tabindex')
            };
            var labelManaged = !el.hasAttribute('aria-label') && !el.hasAttribute('aria-labelledby');
            var state = { lat: null, lng: null, zoom: 13, minZoom: null, maxZoom: null, height: '', size: 'md', lazy: true, scrollWheelZoom: false, dragging: true, zoomControl: true, keyboard: true, description: '' };
            var tilesOverride = {};
            var tiles = null;
            var mode = 'light';

            /* ---------------- options ---------------- */
            function num(v) { return typeof v === 'string' && v.trim() !== '' ? Number(v) : v; }
            function check(key, value) {
                function bad(why) { log2.warn('"' + key + '" ' + why + ', got ' + String(value) + '. The previous value was kept.'); return { ok: false }; }
                if (key === 'lat' || key === 'lng') {
                    if (value === null || value === undefined || value === '') return { ok: true, value: null };
                    var c = num(value), limit = key === 'lat' ? 90 : 180;
                    return (typeof c === 'number' && isFinite(c) && Math.abs(c) <= limit) ? { ok: true, value: c } : bad('must be a number from -' + limit + ' to ' + limit);
                }
                if (key === 'zoom') { var z = num(value); return (typeof z === 'number' && isFinite(z) && z >= 0 && z <= 24) ? { ok: true, value: z } : bad('must be a number from 0 to 24'); }
                if (key === 'minZoom' || key === 'maxZoom') {
                    if (value === null || value === undefined || value === '') return { ok: true, value: null };
                    var m = num(value);
                    return (typeof m === 'number' && isFinite(m) && m >= 0 && m <= 24) ? { ok: true, value: Math.floor(m) } : bad('must be null or a number from 0 to 24');
                }
                if (key === 'height') return (typeof value === 'string' && (value === '' || HEIGHT_RE.test(value.trim()))) ? { ok: true, value: value.trim() } : bad('must be "" or a CSS length such as "20rem" or "60vh"');
                if (key === 'size') return SIZES.indexOf(value) > -1 ? { ok: true, value: value } : bad('must be "sm", "md" or "lg"');
                if (key === 'description') return typeof value === 'string' ? { ok: true, value: value } : bad('must be a string');
                return typeof value === 'boolean' ? { ok: true, value: value } : bad('must be true or false');
            }
            ['lat', 'lng', 'zoom', 'minZoom', 'maxZoom', 'height', 'size', 'lazy', 'scrollWheelZoom', 'dragging', 'zoomControl', 'keyboard', 'description'].forEach(function (key) {
                var r = check(key, options[key]);
                if (r.ok) state[key] = r.value;
            });
            if ((state.lat === null) !== (state.lng === null)) { log2.warn('"lat" and "lng" must be set together. Both were ignored.'); state.lat = null; state.lng = null; }
            if (state.minZoom !== null && state.maxZoom !== null && state.minZoom > state.maxZoom) { log2.warn('"minZoom" is greater than "maxZoom". Both were ignored.'); state.minZoom = null; state.maxZoom = null; }
            tilesOverride = cleanTiles(options.tiles, 'Initialization', log2);

            function resolveTiles() {
                var t = mergeTiles([globalTiles, tilesOverride]);
                if (isOsmHost(t.url) && !/openstreetmap/i.test(String(t.attribution))) {
                    log2.warn('The OpenStreetMap tile policy requires visible attribution to OpenStreetMap, so the default attribution is used.');
                    t.attribution = OSM_ATTRIBUTION;
                }
                if (!isOsmHost(t.url) && !t.attribution) log2.warn('The tile provider has no attribution text. Most providers require one; set tiles.attribution.');
                if (state.minZoom !== null) t.minZoom = state.minZoom;
                if (state.maxZoom !== null) t.maxZoom = state.maxZoom;
                return t;
            }
            tiles = resolveTiles();

            /* ---------------- helpers ---------------- */
            function node(tag, className, attrs) {
                var n = document.createElement(tag);
                if (className) n.className = className;
                if (attrs) Object.keys(attrs).forEach(function (k) { n.setAttribute(k, attrs[k]); });
                return n;
            }
            function setAttr(n, name, value) { if (value === null || value === undefined) n.removeAttribute(name); else n.setAttribute(name, value); }
            function isRtl() { return getComputedStyle(el).direction === 'rtl'; }
            function currentMode() {
                var holder = el.closest('[data-bui-mode]') || document.documentElement;
                return holder.getAttribute('data-bui-mode') === 'dark' ? 'dark' : 'light';
            }
            function validLatLng(lat, lng) {
                return typeof lat === 'number' && typeof lng === 'number' && isFinite(lat) && isFinite(lng) && Math.abs(lat) <= 90 && Math.abs(lng) <= 180;
            }
            function markerPx() {
                var probe = node('div');
                probe.style.cssText = 'position:absolute;visibility:hidden;pointer-events:none;block-size:0;inline-size:var(--bui-map-marker-size, 2rem)';
                el.appendChild(probe);
                var w = probe.getBoundingClientRect().width;
                el.removeChild(probe);
                return Math.round(w) || 32;
            }
            function trigger(name, detail) { ctx.trigger(name, detail); }

            /* ---------------- scaffolding: region, description, placeholder, status ---------------- */
            el.classList.add('bui-map');
            el.setAttribute('role', 'region');
            el.setAttribute('aria-roledescription', 'map');
            if (labelManaged) el.setAttribute('aria-label', mapText('map.label', 'Map'));
            var descId = uid('bui-map-desc');
            var descEl = node('div', 'bui-visually-hidden', { id: descId });
            var placeholder = node('div', 'bui-map__placeholder', { 'aria-hidden': 'true' });
            var statusEl = node('div', 'bui-map__status', { role: 'status', 'aria-live': 'polite' });
            statusEl.hidden = true;
            el.appendChild(descEl);
            el.appendChild(placeholder);
            el.appendChild(statusEl);
            var places = el.querySelector(':scope > .bui-map__places');
            var placesLabelSet = false;
            if (places && !places.hasAttribute('aria-label') && !places.hasAttribute('aria-labelledby')) placesLabelSet = true;

            function applyLayoutOptions() {
                SIZES.forEach(function (s) { el.classList.toggle('bui-map--' + s, s !== 'md' && state.size === s); });
                if (state.height) el.style.setProperty('--bui-map-height', state.height); else el.style.removeProperty('--bui-map-height');
                if (!el.getAttribute('style')) el.removeAttribute('style');
            }
            function applyTexts() {
                if (labelManaged) el.setAttribute('aria-label', mapText('map.label', 'Map'));
                descEl.textContent = (state.description ? state.description + ' ' : '') + (state.keyboard ? mapText('map.hint', 'Use the arrow keys to move the map, and plus and minus to zoom.') : '');
                el.setAttribute('aria-describedby', descId + (original.describedby ? ' ' + original.describedby : ''));
                placeholder.textContent = mapText('common.loading', 'Loading...');
                if (placesLabelSet && places) places.setAttribute('aria-label', mapText('map.places', 'Places on the map'));
                entries.forEach(function (e) { if (e.leaflet && e.leaflet.getElement() && !e.title) e.leaflet.getElement().setAttribute('aria-label', mapText('map.marker', 'Map marker')); });
                renderStatus();
                if (zoomCtl) { zoomCtl.options.zoomInTitle = mapText('map.zoomIn', 'Zoom in'); zoomCtl.options.zoomOutTitle = mapText('map.zoomOut', 'Zoom out'); zoomCtl.setPosition(zoomCtl.getPosition()); }
                if (map) map.eachLayer(function (layer) { if (layer.isPopupOpen && layer.isPopupOpen()) labelPopupClose(layer.getPopup()); });
            }

            /* ---------------- status (library failure, tile failure) ---------------- */
            function osmLink() {
                if (!isOsmHost(tiles.url)) return '';
                var lat = state.lat, lng = state.lng;
                if (lat === null && entries.length) { lat = entries[0].lat; lng = entries[0].lng; }
                if (lat === null) return 'https://www.openstreetmap.org/';
                return 'https://www.openstreetmap.org/?mlat=' + lat + '&mlon=' + lng + '#map=' + Math.round(state.zoom) + '/' + lat + '/' + lng;
            }
            function renderStatus() {
                statusEl.textContent = '';
                if (!statusKind) { statusEl.hidden = true; return; }
                statusEl.hidden = false;
                var text = statusKind === 'library'
                    ? mapText('map.libraryError', 'The map could not be loaded. The places are listed below.')
                    : mapText('map.tilesError', 'The map tiles could not be loaded. Check your connection and try again.');
                statusEl.appendChild(node('p', 'bui-map__status-text')).textContent = text;
                var row = node('div', 'bui-map__status-actions');
                var retry = node('button', 'bui-btn bui-btn--sm bui-btn--outline bui-btn--secondary', { type: 'button', 'data-bui-map-key': 'retry' });
                retry.textContent = mapText('map.retry', 'Try again');
                row.appendChild(retry);
                if (statusKind === 'library') {
                    var href = osmLink();
                    if (href) {
                        var a = node('a', 'bui-map__status-link', { href: href, target: '_blank', rel: 'noopener noreferrer' });
                        a.textContent = mapText('map.openOsm', 'View on OpenStreetMap');
                        row.appendChild(a);
                    }
                }
                statusEl.appendChild(row);
            }
            function setStatus(kind) {
                if (statusKind === kind) return;
                statusKind = kind;
                renderStatus();
                if (kind) trigger('error', { reason: kind, message: kind === 'library' ? 'Leaflet is not loaded.' : 'No map tile could be loaded.' });
            }
            function onClick(event) {
                var retry = event.target.closest && event.target.closest('[data-bui-map-key="retry"]');
                if (!retry || !el.contains(retry)) return;
                event.preventDefault();
                if (statusKind === 'library') { start(true); }
                else if (tileLayer) { setStatus(''); tileLayer.redraw(); }
            }
            function showFallback() {
                failed = 'library';
                el.classList.remove('is-active', 'is-loading');
                el.classList.add('is-fallback');
                setStatus('library');
            }

            /* ---------------- markers ---------------- */
            function normalizeMarker(raw, where) {
                function warn(msg) { log2.warn(where + ': ' + msg); }
                if (!isPlainObject(raw)) { warn('a marker must be an object. It was ignored.'); return null; }
                var lat = num(raw.lat), lng = num(raw.lng);
                if (!validLatLng(lat, lng)) { warn('a marker needs "lat" (-90 to 90) and "lng" (-180 to 180). It was ignored.'); return null; }
                var icon = typeof raw.icon === 'string' && ICON_RE.test(raw.icon) ? raw.icon : 'map-pin';
                if (raw.icon !== undefined && icon !== raw.icon) warn('the marker icon must be an icon name such as "map-pin". "map-pin" is used.');
                var color = COLORS.indexOf(raw.color) > -1 ? raw.color : 'primary';
                if (raw.color !== undefined && color !== raw.color) warn('the marker color must be one of ' + COLORS.join(', ') + '. "primary" is used.');
                var popup = raw.popup === undefined || raw.popup === null || raw.popup === '' ? null : raw.popup;
                if (popup !== null && typeof popup !== 'string' && !(popup && popup.nodeType === 1)) { warn('the marker popup must be a string or an element. It was ignored.'); popup = null; }
                return {
                    id: nextId++, lat: lat, lng: lng, title: typeof raw.title === 'string' ? raw.title.slice(0, 200) : '', popup: popup,
                    template: raw.__template || null, icon: icon, color: color, open: raw.open === true, leaflet: null, removed: false, handle: null
                };
            }
            function popupContent(entry) {
                if (entry.template) {
                    var copy = node('div', 'bui-map__popup-body');
                    Array.prototype.forEach.call(entry.template.childNodes, function (c) { copy.appendChild(c.cloneNode(true)); });
                    return copy.childNodes.length ? copy : null;
                }
                if (entry.popup === null) return null;
                if (typeof entry.popup !== 'string') return entry.popup;
                var box = node('div', 'bui-map__popup-body');
                if (entry.title) box.appendChild(node('p', 'bui-map__popup-title')).textContent = entry.title;
                box.appendChild(node('p', 'bui-map__popup-text')).textContent = entry.popup;
                return box;
            }
            function labelPopupClose(popup) {
                var root = popup && popup.getElement && popup.getElement();
                var btn = root && root.querySelector('.leaflet-popup-close-button');
                if (btn) btn.setAttribute('aria-label', mapText('common.close', 'Close'));
            }
            function entryDetail(entry) { return { id: entry.id, title: entry.title, lat: entry.lat, lng: entry.lng }; }
            function bindPopup(entry) {
                if (!entry.leaflet) return;
                var content = popupContent(entry);
                if (entry.leaflet.getPopup()) entry.leaflet.unbindPopup();
                if (content) { entry.leaflet.bindPopup(content, { className: 'bui-map__popup', maxWidth: 300, minWidth: 120 }); applyPopupMetrics(entry); }
            }
            /* The popup is sized to the map and kept clear of the zoom buttons and the attribution when it pans into view; read again when the box or the direction changes. */
            function popupMetrics() {
                var w = el.clientWidth || 300, rtl = isRtl();
                var box = zoomCtl && zoomCtl.getContainer();
                var side = box ? Math.ceil(box.getBoundingClientRect().width) + 32 : 16;
                return { maxWidth: Math.max(140, Math.min(300, w - side - 72)), topLeft: rtl ? [16, 16] : [side, 16], bottomRight: rtl ? [side, 36] : [16, 36] };
            }
            function applyPopupMetrics(entry) {
                var popup = entry.leaflet && entry.leaflet.getPopup();
                if (!popup) return;
                var m = popupMetrics();
                popup.options.maxWidth = m.maxWidth;
                popup.options.minWidth = Math.min(120, m.maxWidth);
                popup.options.autoPanPaddingTopLeft = Leaflet.point(m.topLeft);
                popup.options.autoPanPaddingBottomRight = Leaflet.point(m.bottomRight);
            }
            function materialize(entry) {
                if (!map || entry.leaflet || entry.removed) return;
                var L = Leaflet, px = markerPx();
                var icon = L.divIcon({
                    className: 'bui-map__marker bui-map__marker--' + entry.color,
                    html: '<i class="bui-icon-solid bui-icon-' + entry.icon + '" aria-hidden="true"></i>',
                    iconSize: [px, px], iconAnchor: [Math.round(px / 2), Math.round(px * 0.93)], popupAnchor: [0, -Math.round(px * 0.88)]
                });
                var m = L.marker([entry.lat, entry.lng], { icon: icon, title: entry.title || undefined, keyboard: true, riseOnHover: true });
                entry.leaflet = m;
                byLeaflet.set(m, entry);
                m.on('add', function () {
                    var node2 = m.getElement();
                    if (!node2) return;
                    node2.setAttribute('aria-label', entry.title || mapText('map.marker', 'Map marker'));
                    node2.addEventListener('keydown', function (event) {
                        if (event.key === ' ' || event.key === 'Spacebar') { event.preventDefault(); node2.click(); }
                    });
                });
                /* A click (mouse, touch, or Space turned into a click) and Enter (Leaflet fires "keypress" for it, not "click") both count as a marker click. */
                m.on('click', function (e) {
                    var oe = e.originalEvent;
                    focusNext = !!oe && oe.type === 'click' && oe.detail === 0;
                    trigger('markerclick', entryDetail(entry));
                });
                m.on('keypress', function (e) {
                    if (!e.originalEvent || e.originalEvent.keyCode !== 13) return;
                    focusNext = true;
                    trigger('markerclick', entryDetail(entry));
                });
                bindPopup(entry);
                m.addTo(map);
                if (entry.open && m.getPopup()) m.openPopup();
            }
            function makeHandle(entry) {
                var handle = {
                    id: entry.id,
                    getLatLng: function () { return { lat: entry.lat, lng: entry.lng }; },
                    setLatLng: function (lat, lng) {
                        var a = num(lat), b = num(lng);
                        if (entry.removed) return handle;
                        if (!validLatLng(a, b)) { log2.warn('setLatLng(): needs "lat" (-90 to 90) and "lng" (-180 to 180).'); return handle; }
                        entry.lat = a; entry.lng = b;
                        if (entry.leaflet) entry.leaflet.setLatLng([a, b]);
                        return handle;
                    },
                    setPopup: function (content) {
                        if (entry.removed) return handle;
                        var p = content === undefined || content === null || content === '' ? null : content;
                        if (p !== null && typeof p !== 'string' && !(p && p.nodeType === 1)) { log2.warn('setPopup(): the content must be a string, an element or null.'); return handle; }
                        entry.popup = p; entry.template = null;
                        bindPopup(entry);
                        return handle;
                    },
                    openPopup: function () { if (entry.leaflet && entry.leaflet.getPopup()) { entry.leaflet.openPopup(); return true; } return false; },
                    closePopup: function () { if (entry.leaflet) entry.leaflet.closePopup(); return handle; },
                    remove: function () { return removeEntry(entry); }
                };
                entry.handle = handle;
                return handle;
            }
            function addEntry(raw, where) {
                var entry = normalizeMarker(raw, where);
                if (!entry) return null;
                entries.push(entry);
                makeHandle(entry);
                if (map) materialize(entry);
                trigger('markeradd', entryDetail(entry));
                return entry.handle;
            }
            function removeEntry(entry) {
                if (entry.removed) return false;
                entry.removed = true;
                entries.splice(entries.indexOf(entry), 1);
                if (entry.leaflet) { byLeaflet.delete(entry.leaflet); entry.leaflet.remove(); entry.leaflet = null; }
                trigger('markerremove', entryDetail(entry));
                return true;
            }
            function findEntry(target) {
                var id = target && target.id !== undefined ? target.id : target;
                return entries.filter(function (e) { return e.id === id; })[0] || null;
            }

            /* ---------------- tiles, dark mode, controls ---------------- */
            function wantedUrl() { return mode === 'dark' && tiles.darkUrl ? tiles.darkUrl : tiles.url; }
            function applyMode() {
                var next = currentMode();
                var changed = next !== mode;
                mode = next;
                el.classList.toggle('bui-map--dark-tiles', mode === 'dark' && !tiles.darkUrl && tiles.darkFilter);
                if (changed && tileLayer) tileLayer.setUrl(wantedUrl());
            }
            function buildTileLayer() {
                var t = tiles;
                if (tileLayer) { tileLayer.remove(); tileLayer = null; }
                var opts = {
                    attribution: cleanAttribution(t.attribution), minZoom: t.minZoom, maxZoom: t.maxZoom, tileSize: t.tileSize, zoomOffset: t.zoomOffset,
                    detectRetina: t.detectRetina, keepBuffer: 2, referrerPolicy: t.referrerPolicy || false, crossOrigin: t.crossOrigin
                };
                if (t.subdomains) opts.subdomains = t.subdomains;
                var layer = Leaflet.tileLayer(wantedUrl(), opts);
                layer.on('loading', function () { tileCount.loaded = 0; tileCount.errors = 0; });
                layer.on('tileload', function () { tileCount.loaded += 1; });
                layer.on('tileerror', function () { tileCount.errors += 1; });
                layer.on('load', function () {
                    if (tileCount.errors > 0 && tileCount.loaded === 0) setStatus('tiles');
                    else if (tileCount.loaded > 0 && statusKind === 'tiles') setStatus('');
                });
                layer.addTo(map);
                tileLayer = layer;
            }
            function placeControls() {
                if (!map) return;
                var rtl = isRtl();
                if (state.zoomControl) {
                    if (!zoomCtl) zoomCtl = Leaflet.control.zoom({ position: rtl ? 'topright' : 'topleft', zoomInTitle: mapText('map.zoomIn', 'Zoom in'), zoomOutTitle: mapText('map.zoomOut', 'Zoom out') }).addTo(map);
                    else if (zoomCtl.getPosition() !== (rtl ? 'topright' : 'topleft')) zoomCtl.setPosition(rtl ? 'topright' : 'topleft');
                } else if (zoomCtl) { zoomCtl.remove(); zoomCtl = null; }
                var pos = rtl ? 'bottomleft' : 'bottomright';
                if (!attrCtl) attrCtl = Leaflet.control.attribution({ position: pos, prefix: '<a href="https://leafletjs.com" target="_blank" rel="noopener noreferrer">Leaflet</a>' }).addTo(map);
                else if (attrCtl.getPosition() !== pos) attrCtl.setPosition(pos);
                entries.forEach(applyPopupMetrics);
            }

            /* ---------------- view ---------------- */
            function clampZoom(z) { return Math.min(Math.max(z, tiles.minZoom), tiles.maxZoom); }
            function viewDetail(source) {
                var c = map.getCenter();
                return { lat: Math.round(c.lat * 1e6) / 1e6, lng: Math.round(c.lng * 1e6) / 1e6, zoom: map.getZoom(), source: source };
            }
            function apiMove(fn) {
                var before = map.getCenter(), z = map.getZoom();
                moveSource = 'api';
                fn();
                var after = map.getCenter();
                if (map.getZoom() === z && before.equals(after, 1e-9)) moveSource = 'user';
            }
            function latLngsOf(list) {
                var out = [];
                (list || []).forEach(function (p) {
                    var a = Array.isArray(p) ? num(p[0]) : num(p && p.lat), b = Array.isArray(p) ? num(p[1]) : num(p && (p.lng !== undefined ? p.lng : p.lon));
                    if (validLatLng(a, b)) out.push([a, b]);
                });
                return out;
            }
            function applyFit(request) {
                var points = request.bounds === null ? entries.map(function (e) { return [e.lat, e.lng]; }) : request.bounds;
                if (!points.length) return false;
                var o = request.options;
                apiMove(function () {
                    if (points.length === 1) map.setView(points[0], clampZoom(o.maxZoom), { animate: o.animate });
                    else map.fitBounds(Leaflet.latLngBounds(points), { padding: [o.padding, o.padding], maxZoom: clampZoom(o.maxZoom), animate: o.animate });
                });
                return true;
            }

            /* ---------------- start: create the Leaflet map ---------------- */
            function showReady() {
                el.classList.remove('is-loading', 'is-fallback');
                el.classList.add('is-active', 'is-ready');
                if (placeholder.parentNode) placeholder.hidden = true;
            }
            function start(isRetry) {
                if (map || destroyed) return;
                if (!adoptLeaflet()) { showFallback(); return; }
                if (isRetry) { failed = null; statusKind = ''; renderStatus(); }
                failed = null;
                var calm = reduced.matches;
                try {
                    map = Leaflet.map(el, {
                        zoomControl: false, attributionControl: false, scrollWheelZoom: state.scrollWheelZoom, dragging: state.dragging, keyboard: state.keyboard,
                        zoomAnimation: !calm, fadeAnimation: !calm, markerZoomAnimation: !calm, inertia: !calm,
                        minZoom: state.minZoom === null ? undefined : state.minZoom, maxZoom: state.maxZoom === null ? undefined : state.maxZoom
                    });
                } catch (e) {
                    log2.error('Could not create the map: ' + (e && e.message ? e.message : e));
                    showFallback();
                    return;
                }
                showReady();
                mode = currentMode();
                var fitFirst = null;
                var center = [20, 0], zoom = 2;
                if (fitRequest) { fitFirst = fitRequest; }
                else if (state.lat !== null) { center = [state.lat, state.lng]; zoom = state.zoom; }
                else if (entries.length) { fitFirst = { bounds: null, options: { padding: 32, maxZoom: state.zoom, animate: false } }; }
                else { log2.warn('The map has no "lat" and "lng" and no markers, so it shows the whole world.'); }
                map.setView(center, clampZoom(zoom), { animate: false });
                placeControls();
                buildTileLayer();
                applyMode();
                entries.forEach(materialize);
                if (fitFirst) { fitFirst.options.animate = false; applyFit(fitFirst); }
                fitRequest = null;
                map.on('moveend', function () { var s = moveSource; moveSource = 'user'; trigger('viewchange', viewDetail(s)); });
                map.on('popupopen', function (e) {
                    var entry = byLeaflet.get(e.popup._source);
                    popupOpen = e.popup;
                    labelPopupClose(e.popup);
                    var root = e.popup.getElement();
                    var wrap = root && root.querySelector('.leaflet-popup-content-wrapper');
                    if (wrap) {
                        wrap.setAttribute('role', 'dialog');
                        wrap.setAttribute('aria-label', (entry && entry.title) || mapText('map.marker', 'Map marker'));
                        wrap.setAttribute('tabindex', '-1');
                        if (focusNext) wrap.focus({ preventScroll: true });
                    }
                    focusNext = false;
                    if (entry) trigger('popupopen', entryDetail(entry));
                });
                map.on('popupclose', function (e) {
                    var entry = byLeaflet.get(e.popup._source);
                    var refocus = popupFocus;
                    if (popupOpen === e.popup) popupOpen = null;
                    popupFocus = false;
                    if (refocus && entry && entry.leaflet && entry.leaflet.getElement()) entry.leaflet.getElement().focus({ preventScroll: true });
                    if (entry) trigger('popupclose', entryDetail(entry));
                });
                var pane = el.querySelector('.leaflet-pane');
                if (pane && getComputedStyle(pane).position !== 'absolute') log2.warn('The Leaflet style sheet is not loaded. Link assets/css/extensions/vendor/leaflet.css before baset-ui-maps.css.');
                applyTexts();
                trigger('ready', viewDetail('api'));
            }

            function scheduleResize() {
                if (!map || rafId) return;
                rafId = window.requestAnimationFrame(function () { rafId = 0; if (map && !destroyed) { map.invalidateSize({ animate: false, pan: false }); entries.forEach(applyPopupMetrics); } });
            }

            /* ---------------- boot ---------------- */
            applyLayoutOptions();
            applyTexts();
            var declared = el.querySelectorAll(':scope > .bui-map__places > [data-bui-lat]');
            Array.prototype.forEach.call(declared, function (li) {
                addEntry({ lat: li.getAttribute('data-bui-lat'), lng: li.getAttribute('data-bui-lng'), title: li.getAttribute('data-bui-title') || '', icon: li.getAttribute('data-bui-icon') || undefined, color: li.getAttribute('data-bui-color') || undefined, open: li.hasAttribute('data-bui-open'), popup: null, __template: li.getAttribute('data-bui-popup') !== 'false' && li.textContent.trim() !== '' ? li : null }, 'Place');
            });
            if (Array.isArray(options.markers)) options.markers.forEach(function (m) { addEntry(m, 'markers'); });

            el.classList.add('is-loading');
            var io = null;
            if (state.lazy && typeof window.IntersectionObserver === 'function') {
                io = new window.IntersectionObserver(function (items) {
                    if (items.some(function (i) { return i.isIntersecting; })) { io.disconnect(); io = null; start(false); }
                }, { rootMargin: '200px' });
                io.observe(el);
            } else {
                start(false);
            }
            /* Esc closes the open popup first (and does not reach a Dialog around the map). Focus that was inside the popup goes back to its marker. */
            offs.push(listen(el, 'keydown', function (event) {
                if (event.key !== 'Escape' || !map || !popupOpen) return;
                event.preventDefault();
                event.stopPropagation();
                map.closePopup();
            }, true));
            offs.push(listen(el, 'focusin', function (event) { popupFocus = !!(event.target.closest && event.target.closest('.leaflet-popup')); }, true));
            offs.push(listen(el, 'focusout', function (event) { if (!event.relatedTarget || !el.contains(event.relatedTarget)) popupFocus = false; }, true));
            offs.push(listen(el, 'click', onClick));
            if (failed === 'library' && document.readyState !== 'complete') offs.push(listen(window, 'load', function () { if (failed === 'library' && !map) start(true); }, { once: true }));

            var ro = null;
            if (typeof window.ResizeObserver === 'function') { ro = new window.ResizeObserver(scheduleResize); ro.observe(el); }
            var onChrome = function () {
                if (!map) return;
                applyMode();
                placeControls();
            };
            var mo = new window.MutationObserver(onChrome);
            var watched = [];
            [document.documentElement, el.closest('[dir]'), el.closest('[data-bui-mode]')].forEach(function (n) {
                if (n && watched.indexOf(n) === -1) { watched.push(n); mo.observe(n, { attributes: true, attributeFilter: ['dir', 'lang', 'data-bui-mode', 'data-bui-theme'] }); }
            });
            offs.push(listen(document.documentElement, 'bui:locale:change', function () { applyTexts(); placeControls(); }));
            offs.push(listen(window, 'pageshow', scheduleResize));

            /* ---------------- public API ---------------- */
            var api = {
                setView: function (a, b, c, d) {
                    var lat = a, lng = b, zoom = c, opts = d;
                    if (Array.isArray(a)) { lat = a[0]; lng = a[1]; zoom = b; opts = c; }
                    lat = num(lat); lng = num(lng);
                    if (!validLatLng(lat, lng)) { log2.warn('setView(): needs "lat" (-90 to 90) and "lng" (-180 to 180).'); return api; }
                    var zr = zoom === undefined || zoom === null ? { ok: true, value: map ? map.getZoom() : state.zoom } : check('zoom', zoom);
                    if (!zr.ok) return api;
                    var animate = !(isPlainObject(opts) && opts.animate === false);
                    state.lat = lat; state.lng = lng; state.zoom = zr.value;
                    fitRequest = null;
                    if (map) apiMove(function () { map.setView([lat, lng], clampZoom(zr.value), { animate: animate && !reduced.matches }); });
                    return api;
                },
                getView: function () {
                    if (map) { var v = viewDetail('api'); return { lat: v.lat, lng: v.lng, zoom: v.zoom }; }
                    return state.lat === null ? null : { lat: state.lat, lng: state.lng, zoom: state.zoom };
                },
                addMarker: function (opts) { return addEntry(opts, 'addMarker()'); },
                removeMarker: function (target) {
                    var entry = findEntry(target);
                    if (!entry) { log2.warn('removeMarker(): that marker is not on this map.'); return false; }
                    return removeEntry(entry);
                },
                clearMarkers: function () { entries.slice().forEach(removeEntry); return api; },
                getMarkers: function () { return entries.map(function (e) { return e.handle; }); },
                fitBounds: function (bounds, opts) {
                    var o = isPlainObject(opts) ? opts : {};
                    var pad = num(o.padding), mz = num(o.maxZoom);
                    var request = {
                        bounds: bounds === undefined || bounds === null ? null : latLngsOf(bounds),
                        options: { padding: typeof pad === 'number' && isFinite(pad) && pad >= 0 ? pad : 32, maxZoom: typeof mz === 'number' && isFinite(mz) && mz >= 0 ? mz : 16, animate: o.animate !== false && !reduced.matches }
                    };
                    if (request.bounds !== null && !request.bounds.length) { log2.warn('fitBounds(): give a list of [lat, lng] points, or nothing to fit the markers.'); return false; }
                    if (request.bounds === null && !entries.length) { log2.warn('fitBounds(): there are no markers to fit.'); return false; }
                    if (!map) { fitRequest = request; return true; }
                    return applyFit(request);
                },
                invalidateSize: function () { if (map) map.invalidateSize({ animate: false, pan: false }); return api; },
                refresh: function () {
                    if (!map && !destroyed) { if (failed === 'library') start(true); } else { scheduleResize(); }
                    return api;
                },
                update: function (partial) {
                    if (!isPlainObject(partial)) { log2.warn('update() expects an object.'); return api; }
                    var view = false;
                    Object.keys(partial).forEach(function (key) {
                        if (MAP_UPDATABLE.indexOf(key) === -1) {
                            log2.warn('update(): "' + key + '" cannot be changed after creation' + (MAP_KEYS.indexOf(key) > -1 ? '' : ' (unknown option)') + '. Changeable: ' + MAP_UPDATABLE.join(', ') + '.');
                            return;
                        }
                        if (key === 'tiles') {
                            var cleaned = cleanTiles(partial.tiles, 'update()', log2);
                            Object.keys(cleaned).forEach(function (k) { tilesOverride[k] = cleaned[k]; });
                            tiles = resolveTiles();
                            if (map) { buildTileLayer(); applyMode(); }
                            return;
                        }
                        var r = check(key, partial[key]);
                        if (!r.ok) return;
                        if (key === 'lat' || key === 'lng' || key === 'zoom') { state[key] = r.value; view = true; return; }
                        state[key] = r.value;
                        if (key === 'height' || key === 'size') applyLayoutOptions();
                        else if (key === 'description') applyTexts();
                        else if (key === 'zoomControl') placeControls();
                        else if (map && key === 'scrollWheelZoom') map.scrollWheelZoom[r.value ? 'enable' : 'disable']();
                        else if (map && key === 'dragging') map.dragging[r.value ? 'enable' : 'disable']();
                        else if (map && key === 'keyboard') { map.keyboard[r.value ? 'enable' : 'disable'](); applyTexts(); }
                        else if (key === 'minZoom' || key === 'maxZoom') {
                            tiles = resolveTiles();
                            if (map) { if (key === 'minZoom') map.setMinZoom(r.value === null ? 0 : r.value); else map.setMaxZoom(r.value === null ? tiles.maxZoom : r.value); buildTileLayer(); }
                        }
                    });
                    if (view && state.lat !== null) api.setView(state.lat, state.lng, state.zoom, { animate: false });
                    return api;
                },
                destroy: function () {
                    if (destroyed) return;
                    destroyed = true;
                    if (io) { io.disconnect(); io = null; }
                    if (ro) { ro.disconnect(); ro = null; }
                    mo.disconnect();
                    if (rafId) window.cancelAnimationFrame(rafId);
                    offs.forEach(function (off) { off(); });
                    entries.forEach(function (e) { e.removed = true; });
                    entries = [];
                    byLeaflet.clear();
                    if (map) {
                        /* remove() fires Leaflet's own cleanup (do not call map.off() before it). In Leaflet 1.9.4 it still leaves the listeners it put on the
                           container, and they keep the whole dead map alive when the element is used again, so DomEvent.off(el) removes them. */
                        map.remove();
                        map = null;
                        try { Leaflet.DomEvent.off(el); } catch (e) { /* nothing left to remove */ }
                    }
                    zoomCtl = null; attrCtl = null; tileLayer = null;
                    [descEl, placeholder, statusEl].forEach(function (n) { if (n.parentNode) n.parentNode.removeChild(n); });
                    Array.prototype.slice.call(el.children).forEach(function (c) { if (/(^|\s)leaflet-/.test(c.className && c.className.baseVal === undefined ? c.className : '')) el.removeChild(c); });
                    setAttr(el, 'class', original.cls);
                    setAttr(el, 'style', original.style);
                    setAttr(el, 'role', original.role);
                    setAttr(el, 'aria-roledescription', original.roledescription);
                    setAttr(el, 'aria-label', original.label);
                    setAttr(el, 'aria-describedby', original.describedby);
                    setAttr(el, 'tabindex', original.tabindex);
                    if (places && placesLabelSet) places.removeAttribute('aria-label');
                }
            };
            return api;
        }
    });

    /* BUI.map.config({ tiles }) sets the provider for the maps created afterwards; BUI.map.config() returns the settings in use. */
    if (factory) {
        factory.config = function (settings) {
            if (settings === undefined) return { tiles: mergeTiles([globalTiles]) };
            if (!isPlainObject(settings)) { BUI.log.warn('Map', 'config() expects an object such as { tiles: { url, attribution } }.'); return { tiles: mergeTiles([globalTiles]) }; }
            Object.keys(settings).forEach(function (key) {
                if (key !== 'tiles') { BUI.log.warn('Map', 'config(): unknown setting "' + key + '". Known: tiles.'); return; }
                var cleaned = cleanTiles(settings.tiles, 'config()', { warn: function (m) { BUI.log.warn('Map', m); } });
                globalTiles = settings.tiles === null ? {} : Object.assign({}, globalTiles, cleaned);
            });
            return { tiles: mergeTiles([globalTiles]) };
        };
    }

})(window, document);
