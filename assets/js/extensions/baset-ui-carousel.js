/*!
 * Baset-UI - Extension: Carousel
 * Version: 0.0.0-foundation
 *
 * Task 19. Load after baset-ui.js, with assets/css/extensions/baset-ui-carousel.css linked. It registers the "carousel" component
 * with the public BUI.register() only, so Core does not know it exists (instructions/CORE_ASSETS.md). It uses no icon file: the glyphs are CSS masks.
 * Usage: <div class="bui-carousel" data-bui-carousel aria-label="Featured"> ... </div>  or  BUI.carousel('#el', { loop: true }).
 * The only global this file touches is window.BUI.
 */
(function (window, document) {
    'use strict';

    var BUI = window.BUI;
    if (!BUI || typeof BUI.register !== 'function') {
        if (window.console) console.warn('[BUI] Carousel: load baset-ui.js before baset-ui-carousel.js.');
        return;
    }
    var register = BUI.register;
    var locale = BUI.locale;
    var isPlainObject = BUI.utils.isPlainObject;

    function listen(target, type, handler, opts) {
        target.addEventListener(type, handler, opts);
        return function () { target.removeEventListener(type, handler, opts); };
    }
    /* The text of a key in the active language, or the English fallback (with {name} filled) while no language is active. */
    function carouselText(key, fallback, params) {
        if (locale.get()) return locale.t(key, params);
        return String(fallback).replace(/\{(\w+)\}/g, function (match, name) { return params && params[name] !== undefined ? params[name] : match; });
    }

    /*
     * Carousel (Task 19). A row of slides with previous/next buttons, indicators, optional autoplay, swipe and keyboard (BUI.carousel, data-bui-carousel).
     * Markup (the script builds the buttons, the indicators and the live region):
     *   <div class="bui-carousel" data-bui-carousel aria-label="Featured">
     *     <div class="bui-carousel__viewport"><div class="bui-carousel__track">
     *       <div class="bui-carousel__slide">...any content...</div>
     *       <div class="bui-carousel__slide">...</div>
     *     </div></div>
     *   </div>
     * Options: interval (ms between automatic slides, at least 500), autoplay, loop, transition (slide|fade), controls, indicators, keyboard, swipe,
     * pauseOnHover, perView (slides in view) and perViewSm|Md|Lg|Xl (from 576, 768, 992 and 1200px), index (first slide shown).
     * Methods: next, prev, goTo, play, pause, isPlaying, getIndex, getCount, refresh, update, destroy.
     * Events (on the element, they bubble): bui:carousel:slide (detail { index, previousIndex, count, perView, slide, slides, source: 'user'|'api'|'autoplay' }),
     * bui:carousel:play and bui:carousel:pause (detail { source: 'user'|'api'|'end'|'reduced-motion' }). Hover, focus and drag pauses are temporary and fire nothing.
     * The icons are CSS masks (the caret glyphs of the icon set, and a play and a pause in the same style; Phosphor, MIT, see THIRD_PARTY.md), so the component does not need the icon Extension.
     * The slides move with CSS (a transform on the track, or opacity for fade); the script only sets custom properties. "Loop" wraps around: after the last
     * position, next goes back to the first (the track slides back through all the slides; there are no clones).
     */
        var CAROUSEL_KEYS = ['interval', 'autoplay', 'loop', 'transition', 'controls', 'indicators', 'keyboard', 'swipe', 'pauseOnHover', 'perView', 'perViewSm', 'perViewMd', 'perViewLg', 'perViewXl', 'index'];
    var CAROUSEL_PER_VIEW_KEYS = ['perView', 'perViewSm', 'perViewMd', 'perViewLg', 'perViewXl'];
    var CAROUSEL_QUERIES = ['(min-width: 576px)', '(min-width: 768px)', '(min-width: 992px)', '(min-width: 1200px)'];

    function carouselFormat(n) {
        var lang = (locale.get && locale.get()) || document.documentElement.lang || undefined;
        try { return new Intl.NumberFormat(lang).format(n); } catch (e) { return String(n); }
    }

    register('carousel', {
        defaults: {
            interval: 5000, autoplay: false, loop: false, transition: 'slide', controls: true, indicators: true, keyboard: true, swipe: true,
            pauseOnHover: true, perView: 1, perViewSm: null, perViewMd: null, perViewLg: null, perViewXl: null, index: 0
        },
        create: function (el, options, ctx) {
            var log2 = ctx.log;
            var viewport = el.querySelector(':scope > .bui-carousel__viewport');
            var track = viewport ? viewport.querySelector(':scope > .bui-carousel__track') : null;
            if (!viewport || !track) {
                log2.error('The carousel needs .bui-carousel__viewport > .bui-carousel__track > .bui-carousel__slide. The element was left as it is.');
                return { destroy: function () {}, next: function () { return false; }, prev: function () { return false; }, goTo: function () { return false; } };
            }

            var destroyed = false;
            var state = { interval: 5000, autoplay: false, loop: false, transition: 'slide', controls: true, indicators: true, keyboard: true, swipe: true, pauseOnHover: true, perView: [1, null, null, null, null], index: 0 };

            /* Validates one option. Returns { ok, value }, and warns when the value is not usable (the caller keeps what it had). */
            function check(key, value) {
                function bad(why) { log2.warn('"' + key + '" ' + why + ', got ' + String(value) + '. The previous value was kept.'); return { ok: false }; }
                if (key === 'interval') {
                    var n = typeof value === 'string' && value.trim() !== '' ? Number(value) : value;
                    return (typeof n === 'number' && isFinite(n) && n >= 500) ? { ok: true, value: n } : bad('must be a number of at least 500 (milliseconds)');
                }
                if (key === 'transition') return value === 'slide' || value === 'fade' ? { ok: true, value: value } : bad('must be "slide" or "fade"');
                if (key === 'index') {
                    var i = typeof value === 'string' && value.trim() !== '' ? Number(value) : value;
                    return (typeof i === 'number' && isFinite(i) && i >= 0) ? { ok: true, value: Math.floor(i) } : bad('must be a number of at least 0');
                }
                if (CAROUSEL_PER_VIEW_KEYS.indexOf(key) > -1) {
                    if (value === null && key !== 'perView') return { ok: true, value: null };
                    var p = typeof value === 'string' && value.trim() !== '' ? Number(value) : value;
                    return (typeof p === 'number' && isFinite(p) && p >= 1) ? { ok: true, value: Math.floor(p) } : bad('must be a whole number of at least 1');
                }
                return typeof value === 'boolean' ? { ok: true, value: value } : bad('must be true or false');
            }
            function assign(key, value) {
                var r = check(key, value);
                if (!r.ok) return false;
                var at = CAROUSEL_PER_VIEW_KEYS.indexOf(key);
                if (at > -1) state.perView[at] = r.value; else state[key] = r.value;
                return true;
            }
            CAROUSEL_KEYS.forEach(function (key) { assign(key, options[key]); });

            var original = {
                style: el.getAttribute('style'), role: el.getAttribute('role'), roledescription: el.getAttribute('aria-roledescription'),
                label: el.getAttribute('aria-label'), fade: el.classList.contains('bui-carousel--fade'), tabindex: viewport.getAttribute('tabindex')
            };
            var labelManaged = !el.hasAttribute('aria-label') && !el.hasAttribute('aria-labelledby');
            var saved = new Map();
            var index = state.index;
            var perView = 1;
            var bar = null, live = null, toggle = null, prevButton = null, nextButton = null, indicatorsBox = null;
            var signature = '';
            var toggleWanted = state.autoplay;
            var reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
            var playing = state.autoplay && !reduced.matches;
            var holds = { hover: false, focus: false, drag: false, hidden: document.hidden === true };
            var ignoreHover = false, ignoreFocus = false;
            var timer = 0;
            var drag = null;
            var queries = CAROUSEL_QUERIES.map(function (q) { return window.matchMedia(q); });

            function node(tag, className, attrs) {
                var n = document.createElement(tag);
                if (className) n.className = className;
                if (attrs) Object.keys(attrs).forEach(function (k) { n.setAttribute(k, attrs[k]); });
                return n;
            }
            function slides() { return Array.prototype.filter.call(track.children, function (c) { return c.classList.contains('bui-carousel__slide'); }); }
            function isRtl() { return getComputedStyle(el).direction === 'rtl'; }
            function currentPerView() {
                if (state.transition === 'fade') return 1;
                var value = state.perView[0];
                for (var i = 0; i < queries.length; i++) if (queries[i].matches && state.perView[i + 1] !== null) value = state.perView[i + 1];
                return value;
            }
            function maxIndex() { return Math.max(0, slides().length - perView); }
            function clamp(i) { return Math.min(Math.max(0, i), maxIndex()); }
            function setAttr(n, name, value) { if (value === null || value === undefined) n.removeAttribute(name); else n.setAttribute(name, value); }

            function setupSlide(slide) {
                saved.set(slide, {
                    role: slide.getAttribute('role'), roledescription: slide.getAttribute('aria-roledescription'), label: slide.getAttribute('aria-label'),
                    hidden: slide.getAttribute('aria-hidden'), inert: slide.getAttribute('inert'), active: slide.classList.contains('is-active'),
                    labelManaged: !slide.hasAttribute('aria-label') && !slide.hasAttribute('aria-labelledby')
                });
            }

            /* All the texts the script writes. Called after every render and when the language changes. */
            function applyTexts() {
                var list = slides();
                var total = carouselFormat(list.length);
                if (labelManaged) el.setAttribute('aria-label', carouselText('carousel.label', 'Carousel'));
                if (original.role === null) el.setAttribute('role', 'region');
                if (original.roledescription === null) el.setAttribute('aria-roledescription', carouselText('carousel.roleCarousel', 'carousel'));
                list.forEach(function (slide, i) {
                    var s = saved.get(slide);
                    if (!s) return;
                    if (s.role === null) slide.setAttribute('role', 'group');
                    if (s.roledescription === null) slide.setAttribute('aria-roledescription', carouselText('carousel.roleSlide', 'slide'));
                    if (s.labelManaged) slide.setAttribute('aria-label', carouselText('carousel.slideLabel', '{current} of {total}', { current: carouselFormat(i + 1), total: total }));
                });
                if (prevButton) prevButton.setAttribute('aria-label', carouselText('carousel.previous', 'Previous slide'));
                if (nextButton) nextButton.setAttribute('aria-label', carouselText('carousel.next', 'Next slide'));
                if (indicatorsBox) {
                    indicatorsBox.setAttribute('aria-label', carouselText('carousel.indicators', 'Choose a slide'));
                    Array.prototype.forEach.call(indicatorsBox.children, function (b, i) { b.setAttribute('aria-label', carouselText('carousel.goTo', 'Go to slide {slide}', { slide: carouselFormat(i + 1) })); });
                }
                if (toggle) toggle.setAttribute('aria-label', playing ? carouselText('carousel.pause', 'Stop automatic slide show') : carouselText('carousel.play', 'Start automatic slide show'));
            }
            function statusText() { return carouselText('carousel.status', 'Slide {current} of {total}', { current: carouselFormat(index + 1), total: carouselFormat(slides().length) }); }

            function buildControls() {
                var active = document.activeElement;
                var focusKey = (bar && active && bar.contains(active) && active.getAttribute) ? active.getAttribute('data-bui-carousel-key') : null;
                if (bar && bar.parentNode) bar.parentNode.removeChild(bar);
                bar = toggle = prevButton = nextButton = indicatorsBox = null;
                var max = maxIndex();
                var wantNav = max > 0 && state.controls, wantIndicators = max > 0 && state.indicators, wantToggle = max > 0 && toggleWanted;
                signature = [wantNav, wantIndicators, wantToggle, max].join('|');
                if (!wantNav && !wantIndicators && !wantToggle) return;
                function icon() { return node('span', 'bui-carousel__icon', { 'aria-hidden': 'true' }); }
                bar = node('div', 'bui-carousel__controls');
                if (wantToggle) {
                    toggle = node('button', 'bui-btn bui-btn--outline bui-btn--secondary bui-btn--icon bui-carousel__toggle', { type: 'button', 'data-bui-carousel-key': 'toggle' });
                    toggle.appendChild(icon());
                    bar.appendChild(toggle);
                }
                if (wantNav) {
                    prevButton = node('button', 'bui-btn bui-btn--outline bui-btn--secondary bui-btn--icon bui-carousel__control bui-carousel__control--prev', { type: 'button', 'data-bui-carousel-key': 'prev' });
                    prevButton.appendChild(icon());
                    bar.appendChild(prevButton);
                }
                if (wantIndicators) {
                    indicatorsBox = node('div', 'bui-carousel__indicators', { role: 'group' });
                    for (var i = 0; i <= max; i++) indicatorsBox.appendChild(node('button', 'bui-carousel__indicator', { type: 'button', 'data-bui-carousel-key': 'i' + i }));
                    bar.appendChild(indicatorsBox);
                }
                if (wantNav) {
                    nextButton = node('button', 'bui-btn bui-btn--outline bui-btn--secondary bui-btn--icon bui-carousel__control bui-carousel__control--next', { type: 'button', 'data-bui-carousel-key': 'next' });
                    nextButton.appendChild(icon());
                    bar.appendChild(nextButton);
                }
                el.insertBefore(bar, live);
                if (focusKey !== null) {
                    var again = bar.querySelector('[data-bui-carousel-key="' + focusKey + '"]');
                    if (again) again.focus();
                }
            }

            function syncControls() {
                var max = maxIndex();
                var sig = [max > 0 && state.controls, max > 0 && state.indicators, max > 0 && toggleWanted, max].join('|');
                if (sig !== signature) buildControls();
                if (prevButton) setAttr(prevButton, 'aria-disabled', (!state.loop && index <= 0) ? 'true' : null);
                if (nextButton) setAttr(nextButton, 'aria-disabled', (!state.loop && index >= max) ? 'true' : null);
                if (indicatorsBox) {
                    Array.prototype.forEach.call(indicatorsBox.children, function (b, i) {
                        setAttr(b, 'aria-current', i === index ? 'true' : null);
                        b.setAttribute('tabindex', i === index ? '0' : '-1');
                    });
                }
                if (toggle) toggle.classList.toggle('is-playing', playing);
            }

            function render() {
                var list = slides();
                list.forEach(function (s) { if (!saved.has(s)) setupSlide(s); });
                saved.forEach(function (v, s) { if (list.indexOf(s) === -1) saved.delete(s); });
                perView = currentPerView();
                index = clamp(index);
                var focused = document.activeElement;
                var focusedSlide = null;
                if (focused && viewport.contains(focused)) focusedSlide = list.filter(function (s) { return s.contains(focused); })[0] || null;
                el.classList.toggle('bui-carousel--fade', state.transition === 'fade');
                el.style.setProperty('--bui-carousel-_per-view', String(perView));
                el.style.setProperty('--bui-carousel-_index', String(index));
                list.forEach(function (slide, i) {
                    var visible = i >= index && i < index + perView;
                    slide.classList.toggle('is-active', visible);
                    if (visible) { slide.removeAttribute('inert'); slide.removeAttribute('aria-hidden'); }
                    else { slide.setAttribute('inert', ''); slide.setAttribute('aria-hidden', 'true'); }
                });
                if (focusedSlide && !focusedSlide.classList.contains('is-active')) viewport.focus({ preventScroll: true });
                syncControls();
                applyTexts();
            }

            /* ---------------- autoplay ---------------- */
            function timerShouldRun() { return playing && maxIndex() > 0 && !holds.hover && !holds.focus && !holds.drag && !holds.hidden; }
            function schedule() {
                clearTimeout(timer);
                timer = 0;
                if (live) live.setAttribute('aria-live', timerShouldRun() ? 'off' : 'polite');
                if (!timerShouldRun()) return;
                timer = setTimeout(tick, state.interval);
            }
            function tick() {
                timer = 0;
                if (destroyed) return;
                if (!go(1, 'autoplay')) setPlaying(false, 'end');
            }
            function setPlaying(value, source) {
                if (playing === value) return false;
                playing = value;
                if (toggle) toggle.classList.toggle('is-playing', playing);
                applyTexts();
                schedule();
                ctx.trigger(playing ? 'play' : 'pause', { source: source });
                return true;
            }
            function ensureToggle() { if (!toggleWanted) { toggleWanted = true; syncControls(); } }

            /* ---------------- moving ---------------- */
            function detailOf(previous, source) {
                var visible = slides().filter(function (s) { return s.classList.contains('is-active'); });
                return { index: index, previousIndex: previous, count: slides().length, perView: perView, slide: visible[0] || null, slides: visible, source: source };
            }
            function move(to, source) {
                if (destroyed || to === index) return false;
                var previous = index;
                index = to;
                render();
                if (live) live.textContent = statusText();
                schedule();
                ctx.trigger('slide', detailOf(previous, source));
                return true;
            }
            function go(delta, source) {
                var max = maxIndex();
                var to = index + delta;
                if (to > max) { if (!state.loop) return false; to = 0; }
                else if (to < 0) { if (!state.loop) return false; to = max; }
                return move(to, source);
            }

            /* ---------------- events ---------------- */
            function onClick(event) {
                var control = event.target.closest && event.target.closest('[data-bui-carousel-key]');
                if (!control || !bar || !bar.contains(control)) return;
                var key = control.getAttribute('data-bui-carousel-key');
                if (key === 'prev') go(-1, 'user');
                else if (key === 'next') go(1, 'user');
                else if (key === 'toggle') {
                    if (playing) setPlaying(false, 'user');
                    else { ignoreHover = holds.hover; ignoreFocus = true; holds.hover = false; holds.focus = false; setPlaying(true, 'user'); }
                } else if (key.charAt(0) === 'i') move(clamp(parseInt(key.slice(1), 10)), 'user');
            }
            function onKeydown(event) {
                if (!state.keyboard || event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
                var target = event.target;
                if (viewport.contains(target) && target !== viewport) return;
                var key = event.key;
                if (['ArrowLeft', 'ArrowRight', 'Home', 'End'].indexOf(key) === -1) return;
                event.preventDefault();
                var onIndicator = target.closest && target.closest('.bui-carousel__indicator');
                if (key === 'Home') move(0, 'user');
                else if (key === 'End') move(maxIndex(), 'user');
                else go(((key === 'ArrowRight') === !isRtl()) ? 1 : -1, 'user');
                if (onIndicator && indicatorsBox) {
                    var now = indicatorsBox.children[index];
                    if (now) now.focus();
                }
            }
            function onPointerEnter(event) {
                if (event.pointerType !== 'mouse' || !state.pauseOnHover || ignoreHover) return;
                holds.hover = true;
                schedule();
            }
            function onPointerLeave(event) {
                if (event.pointerType !== 'mouse') return;
                ignoreHover = false;
                holds.hover = false;
                schedule();
            }
            function onFocusIn() {
                if (ignoreFocus) return;
                holds.focus = true;
                schedule();
            }
            function onFocusOut(event) {
                if (event.relatedTarget && el.contains(event.relatedTarget)) return;
                ignoreFocus = false;
                holds.focus = false;
                schedule();
            }
            function onVisibility() { holds.hidden = document.hidden === true; schedule(); }
            function onReducedMotion() { if (reduced.matches && playing) setPlaying(false, 'reduced-motion'); }
            function onMedia() { if (!destroyed) render(); }
            function onLocale() { if (destroyed) return; buildControls(); render(); }

            function setDrag(px) { el.style.setProperty('--bui-carousel-_drag', px + 'px'); }
            function onPointerDown(event) {
                if (!state.swipe || !event.isPrimary || (event.pointerType === 'mouse' && event.button !== 0) || maxIndex() === 0) return;
                if (event.target.closest('.bui-carousel__viewport') !== viewport) return;
                if (event.target.closest('input, textarea, select, [contenteditable=""], [contenteditable="true"]')) return;
                drag = { id: event.pointerId, x: event.clientX, y: event.clientY, t: event.timeStamp, dx: 0, active: false, width: viewport.getBoundingClientRect().width, rtl: isRtl(), lastX: event.clientX, lastT: event.timeStamp, speed: 0 };
            }
            function onPointerMove(event) {
                if (!drag || event.pointerId !== drag.id) return;
                var dx = event.clientX - drag.x, dy = event.clientY - drag.y;
                if (!drag.active) {
                    if (Math.abs(dx) < 6 && Math.abs(dy) < 6) return;
                    if (Math.abs(dy) > Math.abs(dx)) { drag = null; return; }
                    drag.active = true;
                    holds.drag = true;
                    schedule();
                    el.classList.add('is-dragging');
                    try { viewport.setPointerCapture(event.pointerId); } catch (e) { /* the pointer may be gone already */ }
                }
                var dt = event.timeStamp - drag.lastT;
                if (dt > 0) drag.speed = Math.abs(event.clientX - drag.lastX) / dt;
                drag.lastX = event.clientX;
                drag.lastT = event.timeStamp;
                drag.dx = dx;
                if (state.transition === 'fade') return;
                var towardNext = drag.rtl ? dx > 0 : dx < 0;
                var atEdge = !state.loop && ((towardNext && index >= maxIndex()) || (!towardNext && index <= 0));
                setDrag(atEdge ? dx * 0.25 : dx);
            }
            function stopClick(event) { event.stopPropagation(); event.preventDefault(); }
            function endDrag(event, cancelled) {
                if (!drag || (event && event.pointerId !== drag.id)) return;
                var d = drag;
                drag = null;
                if (!d.active) return;
                try { viewport.releasePointerCapture(d.id); } catch (e) { /* already released */ }
                viewport.addEventListener('click', stopClick, true);
                setTimeout(function () { viewport.removeEventListener('click', stopClick, true); }, 60);
                holds.drag = false;
                el.classList.remove('is-dragging');
                setDrag(0);
                var towardNext = d.rtl ? d.dx > 0 : d.dx < 0;
                var distance = Math.abs(d.dx);
                var threshold = Math.min(80, Math.max(30, d.width * 0.15));
                var moved = false;
                if (!cancelled && (distance >= threshold || (distance > 20 && d.speed > 0.5))) moved = go(towardNext ? 1 : -1, 'user');
                if (!moved) schedule();
            }
            function onPointerUp(event) { endDrag(event, false); }
            function onPointerCancel(event) { endDrag(event, true); }
            function onDragStart(event) { event.preventDefault(); }

            /* ---------------- start ---------------- */
            slides().forEach(setupSlide);
            live = node('div', 'bui-visually-hidden', { 'aria-live': 'polite', 'aria-atomic': 'true' });
            el.appendChild(live);
            viewport.setAttribute('tabindex', '-1');
            index = clamp(index);
            render();
            schedule();

            var offs = [
                listen(el, 'click', onClick), listen(el, 'keydown', onKeydown),
                listen(el, 'pointerenter', onPointerEnter), listen(el, 'pointerleave', onPointerLeave),
                listen(el, 'focusin', onFocusIn), listen(el, 'focusout', onFocusOut),
                listen(viewport, 'pointerdown', onPointerDown), listen(viewport, 'dragstart', onDragStart),
                listen(window, 'pointermove', onPointerMove), listen(window, 'pointerup', onPointerUp), listen(window, 'pointercancel', onPointerCancel),
                listen(document, 'visibilitychange', onVisibility), listen(document.documentElement, 'bui:locale:change', onLocale),
                listen(reduced, 'change', onReducedMotion)
            ];
            queries.forEach(function (q) { offs.push(listen(q, 'change', onMedia)); });

            var api = {
                next: function () { return go(1, 'api'); },
                prev: function () { return go(-1, 'api'); },
                goTo: function (target) {
                    var n = (typeof target === 'string' && target.trim() !== '') ? Number(target) : target;
                    if (typeof n !== 'number' || !isFinite(n) || n < 0) { log2.warn('goTo(): the index must be a number of at least 0, got ' + String(target) + '.'); return false; }
                    n = Math.floor(n);
                    if (n >= slides().length) { log2.warn('goTo(): there is no slide at index ' + n + ' (the carousel has ' + slides().length + ').'); return false; }
                    return move(clamp(n), 'api');
                },
                play: function () {
                    ensureToggle();
                    ignoreHover = holds.hover; ignoreFocus = holds.focus; holds.hover = false; holds.focus = false;
                    setPlaying(true, 'api');
                    return api;
                },
                pause: function () { setPlaying(false, 'api'); return api; },
                isPlaying: function () { return playing; },
                getIndex: function () { return index; },
                getCount: function () { return slides().length; },
                refresh: function () { buildControls(); render(); schedule(); return api; },
                update: function (partial) {
                    if (!isPlainObject(partial)) { log2.warn('update() expects an object.'); return api; }
                    var wasAutoplay = state.autoplay;
                    var moveTo = null;
                    Object.keys(partial).forEach(function (key) {
                        if (CAROUSEL_KEYS.indexOf(key) === -1) { log2.warn('update(): unknown option "' + key + '". Known options: ' + CAROUSEL_KEYS.join(', ') + '.'); return; }
                        if (key === 'index') { var r = check('index', partial.index); if (r.ok) moveTo = r.value; return; }
                        assign(key, partial[key]);
                    });
                    if (!state.pauseOnHover) holds.hover = false;
                    if (state.autoplay !== wasAutoplay) {
                        if (state.autoplay) { ensureToggle(); if (!reduced.matches) setPlaying(true, 'api'); }
                        else { toggleWanted = false; setPlaying(false, 'api'); }
                    }
                    if (moveTo !== null) { index = clamp(moveTo); }
                    buildControls();
                    render();
                    schedule();
                    return api;
                },
                destroy: function () {
                    if (destroyed) return;
                    destroyed = true;
                    clearTimeout(timer);
                    offs.forEach(function (off) { off(); });
                    if (bar && bar.parentNode) bar.parentNode.removeChild(bar);
                    if (live && live.parentNode) live.parentNode.removeChild(live);
                    saved.forEach(function (s, slide) {
                        setAttr(slide, 'role', s.role); setAttr(slide, 'aria-roledescription', s.roledescription); setAttr(slide, 'aria-label', s.label);
                        setAttr(slide, 'aria-hidden', s.hidden); setAttr(slide, 'inert', s.inert);
                        slide.classList.toggle('is-active', s.active);
                    });
                    saved.clear();
                    el.classList.remove('is-dragging');
                    el.classList.toggle('bui-carousel--fade', original.fade);
                    setAttr(el, 'role', original.role); setAttr(el, 'aria-roledescription', original.roledescription); setAttr(el, 'aria-label', original.label);
                    setAttr(el, 'style', original.style);
                    setAttr(viewport, 'tabindex', original.tabindex);
                }
            };
            return api;
        }
    });

})(window, document);
