/*!
 * Baset-UI - Extension: Video Player Controls
 * Version: 0.0.0-foundation
 *
 * Task 29. Custom controls over a native <video>; it does not play or decode anything itself. Load after baset-ui.js with
 * assets/css/extensions/baset-ui-video.css linked. Registered as "video" (data-bui-video, bui:video:*); BUI.videoPlayer is the
 * same function. The speed, captions and More menus are BUI.menu. The glyphs are CSS masks, so no icon file is needed.
 * Markup: <div class="bui-video" data-bui-video><video class="bui-video__media" src="..." preload="metadata" controls></video></div>
 * (the native "controls" attribute is the no-script fallback; it is removed while the player is active and restored by destroy()).
 * Options: seekStep, volumeStep, autoHide, hideDelay, clickToPlay, doubleClickFullscreen, doubleTapSeek, doubleTapStep, keyboard,
 * loop, rates, speed, captions, loopButton, pip, fullscreen, label.
 * Methods: play, pause, toggle, seek, setVolume, mute, setRate, enterFullscreen, exitFullscreen, update, destroy.
 * Events: bui:video:play|pause|seek|ratechange|volumechange|error|ended (they mirror the media events and bubble).
 * The only global this file touches is window.BUI.
 */
(function (window, document) {
    'use strict';

    var BUI = window.BUI;
    if (!BUI || typeof BUI.register !== 'function' || typeof BUI.menu !== 'function') {
        if (window.console) console.warn('[BUI] Video: load baset-ui.js before baset-ui-video.js.');
        return;
    }
    var locale = BUI.locale;
    var isPlainObject = BUI.utils.isPlainObject;
    var uid = BUI.utils.uid;

    var DEFAULTS = {
        seekStep: 5, volumeStep: 0.1, autoHide: true, hideDelay: 2500, clickToPlay: true, doubleClickFullscreen: true,
        doubleTapSeek: false, doubleTapStep: 10, keyboard: true, loop: false, rates: null, speed: true, captions: true,
        loopButton: true, pip: true, fullscreen: true, label: ''
    };
    var DEFAULT_RATES = [0.5, 0.75, 1, 1.25, 1.5, 2];
    var NUMBERS = { seekStep: [1, 600], volumeStep: [0.01, 1], hideDelay: [500, 60000], doubleTapStep: [1, 600] };

    function listen(target, type, handler, opts) {
        target.addEventListener(type, handler, opts);
        return function () { target.removeEventListener(type, handler, opts); };
    }
    /* The text of a key in the active language, or the English fallback (with {name} filled) while no language is active. */
    function text(key, fallback, params) {
        if (locale.get()) return locale.t('video.' + key, params);
        return fallback.replace(/\{(\w+)\}/g, function (m, name) { return params && params[name] !== undefined ? params[name] : m; });
    }
    function num(value, digits) {
        var lang = locale.get() || document.documentElement.lang || undefined;
        var opts = { useGrouping: false, maximumFractionDigits: 2 };
        if (digits) opts.minimumIntegerDigits = digits;
        try { return new Intl.NumberFormat(lang, opts).format(value); } catch (e) { return String(value); }
    }
    function clock(seconds) {
        var s = Math.max(0, Math.floor(isFinite(seconds) ? seconds : 0));
        var h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60);
        return (h ? num(h) + ':' + num(m, 2) : num(m)) + ':' + num(s % 60, 2);
    }
    function node(tag, className, attrs) {
        var n = document.createElement(tag);
        if (className) n.className = className;
        if (attrs) Object.keys(attrs).forEach(function (k) { n.setAttribute(k, attrs[k]); });
        return n;
    }
    function setAttr(n, name, value) {
        if (value === null || value === undefined) n.removeAttribute(name); else if (n.getAttribute(name) !== String(value)) n.setAttribute(name, value);
    }
    function setText(n, value) { if (n.textContent !== value) n.textContent = value; }
    function parseRates(value) {
        var list = Array.isArray(value) ? value : String(value).split(',');
        var out = list.map(Number).filter(function (r) { return isFinite(r) && r >= 0.25 && r <= 4; });
        out = out.filter(function (r, i) { return out.indexOf(r) === i; }).sort(function (a, b) { return a - b; });
        return out.length === list.length ? out : null;
    }
    /* iOS ignores writes to volume, so the slider would lie there. */
    function volumeWritable() {
        try { var probe = document.createElement('video'); probe.volume = 0.5; return probe.volume === 0.5; } catch (e) { return false; }
    }

    BUI.register('video', {
        defaults: DEFAULTS,
        create: function (el, options, ctx) {
            var log = ctx.log;
            var video = el.querySelector(':scope > video');
            if (!video) {
                log.error('The player needs a <video> as a direct child. The element was left as it is.');
                var no = function () { return false; };
                return { play: function () { return Promise.resolve(false); }, pause: no, toggle: no, seek: no, setVolume: no, mute: no, setRate: no, enterFullscreen: function () { return Promise.resolve(false); }, exitFullscreen: no, update: no, destroy: function () {} };
            }

            var state = {};
            function assign(key, value) {
                if (NUMBERS[key]) {
                    var range = NUMBERS[key];
                    if (typeof value === 'number' && value >= range[0] && value <= range[1]) { state[key] = value; return; }
                    log.warn('"' + key + '" must be a number from ' + range[0] + ' to ' + range[1] + ', got ' + String(value) + '.');
                } else if (key === 'rates') {
                    if (value === null) { state.rates = DEFAULT_RATES; return; }
                    var rates = parseRates(value);
                    if (rates) { state.rates = rates; return; }
                    log.warn('"rates" must be a list of numbers from 0.25 to 4, got ' + String(value) + '.');
                } else if (key === 'label') {
                    state.label = String(value);
                } else if (typeof value === 'boolean') {
                    state[key] = value;
                } else log.warn('"' + key + '" must be true or false, got ' + String(value) + '.');
            }
            Object.keys(DEFAULTS).forEach(function (key) {
                state[key] = key === 'rates' ? DEFAULT_RATES : DEFAULTS[key];
                assign(key, options[key]);
            });

            var original = {
                elClass: el.getAttribute('class'), mediaClassAttr: video.getAttribute('class'), role: el.getAttribute('role'), label: el.getAttribute('aria-label'), tabindex: el.getAttribute('tabindex'),
                controls: video.hasAttribute('controls'), loop: video.hasAttribute('loop'), videoTab: video.getAttribute('tabindex'),
                mediaClass: video.classList.contains('bui-video__media')
            };
            var destroyed = false, offs = [], menus = [];
            var idleTimer = 0, bufferTimer = 0, seekDrag = null, volumeDrag = null, hovering = false, menuOpen = 0;
            var waiting = false, buffering = false, errorCode = null, pendingSeek = null;
            var lastTap = null, pointerType = 'mouse';
            var track = null, lastTrack = null, cueTrack = null, inPip = false;
            var canVolume = volumeWritable();

            /* ---------------- DOM ---------------- */
            function button(name, extra) {
                var b = node('button', 'bui-video__button bui-video__button--' + name + (extra ? ' ' + extra : ''), { type: 'button' });
                b.appendChild(node('span', 'bui-video__icon', { 'aria-hidden': 'true' }));
                return b;
            }
            function menuFor() { return node('div', 'bui-menu bui-video__menu', { id: uid('bui-video-menu') }); }
            function slider(name) { return node('div', 'bui-video__slider bui-video__' + name, { role: 'slider', tabindex: '0', 'aria-valuemin': '0' }); }

            var captionsBox = node('div', 'bui-video__captions', { 'aria-live': 'off' });
            var stateBox = node('div', 'bui-video__state', { role: 'status' });
            var spinner = node('span', 'bui-video__spinner', { 'aria-hidden': 'true' });
            var stateText = node('span', 'bui-video__state-text');
            stateBox.appendChild(spinner); stateBox.appendChild(stateText);
            var errorBox = node('div', 'bui-video__error', { role: 'alert' });
            var live = node('div', 'bui-visually-hidden', { role: 'status', 'aria-atomic': 'true' });
            var bar = node('div', 'bui-video__controls');

            var seek = slider('seek');
            seek.setAttribute('dir', 'ltr');   /* The timeline runs left to right in every language (documented decision). */
            var rail = node('span', 'bui-video__rail', { 'aria-hidden': 'true' });
            var bufferedBox = node('span', 'bui-video__buffered');
            rail.appendChild(bufferedBox);
            rail.appendChild(node('span', 'bui-video__played'));
            var preview = node('span', 'bui-video__preview', { 'aria-hidden': 'true' });
            seek.appendChild(rail);
            seek.appendChild(node('span', 'bui-video__thumb', { 'aria-hidden': 'true' }));
            seek.appendChild(preview);

            var row = node('div', 'bui-video__row');
            var playButton = button('play');
            var muteButton = button('mute');
            var volume = slider('volume');
            volume.setAttribute('aria-valuemax', '100');
            var volumeRail = node('span', 'bui-video__rail', { 'aria-hidden': 'true' });
            volumeRail.appendChild(node('span', 'bui-video__played'));
            volume.appendChild(volumeRail);
            volume.appendChild(node('span', 'bui-video__thumb', { 'aria-hidden': 'true' }));
            var time = node('span', 'bui-video__time', { dir: 'ltr' });
            var speedButton = node('button', 'bui-video__button bui-video__button--speed bui-video__secondary', { type: 'button' });
            var ccButton = button('captions', 'bui-video__secondary');
            var loopButton = button('loop', 'bui-video__secondary');
            var pipButton = button('pip', 'bui-video__secondary');
            var moreButton = button('more');
            var fullButton = button('fullscreen');
            var speedMenu = menuFor(), ccMenu = menuFor(), moreMenu = menuFor();

            [playButton, muteButton, volume, time, node('span', 'bui-video__spacer'), speedButton, speedMenu, ccButton, ccMenu,
                loopButton, pipButton, moreButton, moreMenu, fullButton].forEach(function (n) { row.appendChild(n); });
            bar.appendChild(seek);
            bar.appendChild(row);

            /* ---------------- support ---------------- */
            function fullscreenElement() { return document.fullscreenElement || document.webkitFullscreenElement || null; }
            function fullscreenSupported() {
                if (el.requestFullscreen) return document.fullscreenEnabled !== false;
                if (el.webkitRequestFullscreen) return document.webkitFullscreenEnabled !== false;
                return !!video.webkitEnterFullscreen;
            }
            function pipSupported() { return !!(document.pictureInPictureEnabled && video.requestPictureInPicture && !video.disablePictureInPicture); }
            function textTracks() {
                return Array.prototype.filter.call(video.textTracks || [], function (t) { return t.kind === 'captions' || t.kind === 'subtitles'; });
            }
            function trackName(t, i) { return t.label || t.language || text('captionsTrack', 'Track {number}', { number: num(i + 1) }); }
            function duration() { return isFinite(video.duration) && video.duration > 0 ? video.duration : 0; }
            function hasSource() { return !!(video.getAttribute('src') || video.querySelector('source') || video.srcObject || video.currentSrc); }

            /* ---------------- captions ---------------- */
            /* The chosen track stays "hidden" (cues fire, nothing is drawn) and the player draws them above the controls. In
               Picture-in-Picture only the browser can draw, so the track is switched to "showing" there. */
            function renderCues() {
                captionsBox.textContent = '';
                if (!track || inPip || !track.activeCues) return;
                Array.prototype.forEach.call(track.activeCues, function (cue) {
                    var line = node('span', 'bui-video__cue', { dir: 'auto' });
                    if (track.language) line.setAttribute('lang', track.language);
                    if (cue.getCueAsHTML) line.appendChild(cue.getCueAsHTML()); else line.textContent = cue.text || '';
                    captionsBox.appendChild(line);
                });
            }
            function watchCues() {
                if (cueTrack !== track) {
                    if (cueTrack) cueTrack.removeEventListener('cuechange', renderCues);
                    cueTrack = track;
                    if (cueTrack) cueTrack.addEventListener('cuechange', renderCues);
                }
                renderCues();
            }
            function setTrack(next) {
                textTracks().forEach(function (t) {
                    var mode = t === next ? (inPip ? 'showing' : 'hidden') : 'disabled';
                    if (t.mode !== mode) t.mode = mode;
                });
                track = next;
                if (next) lastTrack = next;
                watchCues();
                syncMenus();
            }
            /* Adopts a track that the browser (the "default" attribute) or the page switched on. */
            function onTracks() {
                var list = textTracks();
                var shown = list.filter(function (t) { return t.mode === 'showing'; })[0];
                if (shown && !inPip) { setTrack(shown); }
                else {
                    if (track && (list.indexOf(track) === -1 || track.mode === 'disabled')) { track = null; watchCues(); }
                    syncMenus();
                }
                syncFeatures();
            }

            /* ---------------- menus ---------------- */
            function item(label, value, role, checked) {
                var b = node('button', 'bui-menu__item', { type: 'button', role: role, tabindex: '-1', 'data-bui-value': value });
                if (checked !== null) b.setAttribute('aria-checked', checked ? 'true' : 'false');
                b.textContent = label;
                return b;
            }
            function group(menu, title, items) {
                if (menu.firstChild) menu.appendChild(node('div', 'bui-menu__divider', { role: 'separator' }));
                var g = node('div', '', { role: 'group', 'aria-label': title });
                var header = node('div', 'bui-menu__header', { role: 'presentation' });
                header.textContent = title;
                g.appendChild(header);
                items.forEach(function (i) { g.appendChild(i); });
                menu.appendChild(g);
            }
            function rateItems() {
                return state.rates.map(function (r) { return item(text('rate', '{rate}x', { rate: num(r) }), 'rate:' + r, 'menuitemradio', video.playbackRate === r); });
            }
            function captionItems() {
                var list = [item(text('captionsOff', 'Off'), 'cc:off', 'menuitemradio', !track)];
                textTracks().forEach(function (t, i) { list.push(item(trackName(t, i), 'cc:' + i, 'menuitemradio', track === t)); });
                return list;
            }
            /* Rebuilt only while closed (and just before opening), so an open menu never loses its focused item. */
            function syncMenus() {
                if (menuOpen) return;
                speedMenu.textContent = ''; ccMenu.textContent = ''; moreMenu.textContent = '';
                group(speedMenu, text('speed', 'Playback speed'), rateItems());
                group(ccMenu, text('captions', 'Captions'), captionItems());
                if (state.speed) group(moreMenu, text('speed', 'Playback speed'), rateItems());
                if (state.captions && textTracks().length) group(moreMenu, text('captions', 'Captions'), captionItems());
                var extra = [];
                if (state.loopButton) extra.push(item(text('loop', 'Loop'), 'loop', 'menuitemcheckbox', video.loop));
                if (state.pip && pipSupported()) extra.push(item(text('pip', 'Picture in picture'), 'pip', 'menuitemcheckbox', inPip));
                if (extra.length) group(moreMenu, text('options', 'Options'), extra);
            }
            function onMenuSelect(e) {
                var value = String(e.detail.value || '');
                if (value.indexOf('rate:') === 0) { video.playbackRate = Number(value.slice(5)); announce(text('speedSet', 'Speed {rate}x', { rate: num(Number(value.slice(5))) })); }
                else if (value.indexOf('cc:') === 0) setTrack(value === 'cc:off' ? null : textTracks()[Number(value.slice(3))] || null);
                else if (value === 'loop') { video.loop = !video.loop; syncButtons(); }
                else if (value === 'pip') togglePip();
            }

            /* ---------------- rendering ---------------- */
            function name(b, label) { setAttr(b, 'aria-label', label); setAttr(b, 'title', label); }
            function syncFeatures() {
                var list = textTracks();
                speedButton.hidden = !state.speed;
                ccButton.hidden = !state.captions || !list.length;
                loopButton.hidden = !state.loopButton;
                pipButton.hidden = !state.pip || !pipSupported();
                fullButton.hidden = !state.fullscreen || !fullscreenSupported();
                volume.hidden = !canVolume;
                el.classList.toggle('bui-video--no-more', !state.speed && !state.loopButton && (ccButton.hidden) && pipButton.hidden);
            }
            function syncButtons() {
                var paused = video.paused || video.ended;
                el.classList.toggle('is-paused', paused);
                el.classList.toggle('is-muted', video.muted || video.volume === 0);
                el.classList.toggle('is-fullscreen', fullscreenElement() === el);
                name(playButton, paused ? text('play', 'Play') : text('pause', 'Pause'));
                name(muteButton, text('mute', 'Mute'));
                setAttr(muteButton, 'aria-pressed', video.muted ? 'true' : 'false');
                name(loopButton, text('loop', 'Loop'));
                setAttr(loopButton, 'aria-pressed', video.loop ? 'true' : 'false');
                name(pipButton, text('pip', 'Picture in picture'));
                setAttr(pipButton, 'aria-pressed', inPip ? 'true' : 'false');
                name(fullButton, text('fullscreen', 'Full screen'));
                setAttr(fullButton, 'aria-pressed', fullscreenElement() === el ? 'true' : 'false');
                name(ccButton, text('captions', 'Captions'));
                ccButton.classList.toggle('is-on', !!track);
                name(moreButton, text('more', 'More options'));
                setText(speedButton, text('rate', '{rate}x', { rate: num(video.playbackRate) }));
                name(speedButton, text('speedValue', 'Playback speed: {rate}x', { rate: num(video.playbackRate) }));
            }
            function syncVolume() {
                var value = video.muted ? 0 : Math.round(video.volume * 100);
                volume.style.setProperty('--bui-video-_p', String(value / 100));
                setAttr(volume, 'aria-valuenow', value);
                setAttr(volume, 'aria-valuetext', text('volumeValue', 'Volume {percent}%', { percent: num(value) }));
                setAttr(volume, 'aria-label', text('volume', 'Volume'));
            }
            function syncSliderText(current) {
                setAttr(seek, 'aria-valuenow', Math.round(current));
                setAttr(seek, 'aria-valuetext', text('timeOf', '{current} of {total}', { current: clock(current), total: clock(duration()) }));
            }
            /* "announce" is false for playback progress while the slider has focus, so a screen reader is not interrupted every second. */
            function syncTime(announceValue) {
                var d = duration();
                var current = seekDrag ? seekDrag.time : video.currentTime || 0;
                seek.style.setProperty('--bui-video-_p', String(d ? Math.min(1, current / d) : 0));
                setText(time, clock(current) + ' / ' + clock(d));
                setAttr(seek, 'aria-label', text('seek', 'Seek'));
                setAttr(seek, 'aria-valuemax', Math.round(d));
                setAttr(seek, 'aria-disabled', d ? null : 'true');
                if (announceValue || document.activeElement !== seek) syncSliderText(current);
            }
            function syncBuffered() {
                var d = duration(), ranges = video.buffered, count = d ? ranges.length : 0;
                while (bufferedBox.childNodes.length > count) bufferedBox.removeChild(bufferedBox.lastChild);
                while (bufferedBox.childNodes.length < count) bufferedBox.appendChild(node('span', 'bui-video__range'));
                for (var i = 0; i < count; i++) {
                    var start = Math.max(0, ranges.start(i) / d), end = Math.min(1, ranges.end(i) / d);
                    bufferedBox.childNodes[i].style.left = (start * 100) + '%';
                    bufferedBox.childNodes[i].style.width = (Math.max(0, end - start) * 100) + '%';
                }
            }
            function errorText() {
                if (errorCode === 2) return text('errorNetwork', 'A network error stopped the video from loading.');
                if (errorCode === 3) return text('errorDecode', 'The video is damaged or could not be decoded.');
                if (errorCode === 4) return text('errorSource', 'This video format or address is not supported.');
                return text('errorGeneric', 'The video could not be loaded.');
            }
            function syncState() {
                var empty = !hasSource();
                var busy = !errorCode && !empty && ((waiting && !video.paused) || (video.readyState < 1 && video.networkState === 2));
                if (busy && !buffering && !bufferTimer) {
                    bufferTimer = window.setTimeout(function () { bufferTimer = 0; buffering = true; syncState(); }, 250);
                } else if (!busy) {
                    window.clearTimeout(bufferTimer); bufferTimer = 0; buffering = false;
                }
                el.classList.toggle('is-loading', buffering);
                el.classList.toggle('is-error', !!errorCode);
                el.classList.toggle('is-empty', empty);
                setText(stateText, empty ? text('noSource', 'No video source.') : buffering ? text('loading', 'Loading...') : '');
                setText(errorBox, errorCode ? errorText() : '');
            }
            function renderAll() {
                setAttr(el, 'aria-label', state.label || original.label || text('label', 'Video player'));
                syncFeatures(); syncButtons(); syncVolume(); syncTime(true); syncBuffered(); syncState(); syncMenus();
            }
            function announce(message) { live.textContent = ''; live.textContent = message; }

            /* ---------------- auto hide ---------------- */
            function keyboardFocus() {
                var active = document.activeElement;
                if (!active || !el.contains(active)) return false;
                try { return active.matches(':focus-visible'); } catch (e) { return true; }
            }
            function canHide() { return state.autoHide && !video.paused && !video.ended && !menuOpen && !seekDrag && !volumeDrag && !hovering && !errorCode && !keyboardFocus(); }
            function wake() {
                if (destroyed) return;
                window.clearTimeout(idleTimer); idleTimer = 0;
                el.classList.remove('is-idle');
                if (canHide()) idleTimer = window.setTimeout(function () { idleTimer = 0; if (canHide()) el.classList.add('is-idle'); }, state.hideDelay);
            }

            /* ---------------- actions ---------------- */
            function play() {
                var result;
                try { if (video.ended) video.currentTime = 0; result = video.play(); } catch (e) { return Promise.resolve(false); }
                return Promise.resolve(result).then(function () { return true; }, function (e) { log.debug('play() was refused: ' + (e && e.message ? e.message : e)); return false; });
            }
            function pause() { video.pause(); return true; }
            function toggle() { if (video.paused || video.ended) play(); else pause(); }
            function seekTo(target) {
                var t = Number(target);
                if (target === null || target === '' || !isFinite(t)) { log.warn('seek(): the time must be a number of seconds.'); return false; }
                if (video.readyState < 1) { pendingSeek = Math.max(0, t); return true; }
                var max = duration();
                video.currentTime = Math.max(0, max ? Math.min(t, max) : t);
                syncTime(true);
                return true;
            }
            function setVolume(value) {
                var v = Number(value);
                if (value === null || value === '' || !isFinite(v)) { log.warn('setVolume(): the volume must be a number from 0 to 1.'); return false; }
                video.volume = Math.min(1, Math.max(0, v));
                if (video.volume > 0) video.muted = false;
                return true;
            }
            function mute(on) {
                video.muted = on === undefined ? true : !!on;
                if (!video.muted && video.volume === 0 && canVolume) video.volume = 0.5;
                return true;
            }
            function setRate(rate) {
                var r = Number(rate);
                if (!isFinite(r) || r < 0.25 || r > 4) { log.warn('setRate(): the rate must be a number from 0.25 to 4.'); return false; }
                video.playbackRate = r;
                return true;
            }
            function enterFullscreen() {
                try {
                    var request = el.requestFullscreen || el.webkitRequestFullscreen;
                    if (request && fullscreenSupported()) return Promise.resolve(request.call(el)).then(function () { return true; }, function () { return false; });
                    if (video.webkitEnterFullscreen) { video.webkitEnterFullscreen(); return Promise.resolve(true); }
                } catch (e) { log.debug('Fullscreen failed: ' + e.message); }
                return Promise.resolve(false);
            }
            function exitFullscreen() {
                if (fullscreenElement() !== el) return false;
                var exit = document.exitFullscreen || document.webkitExitFullscreen;
                var result = exit.call(document);
                if (result && result.catch) result.catch(function () {});
                return true;
            }
            function toggleFullscreen() { if (!exitFullscreen()) enterFullscreen(); }
            function togglePip() {
                if (!pipSupported()) return;
                var result = document.pictureInPictureElement === video ? document.exitPictureInPicture() : video.requestPictureInPicture();
                Promise.resolve(result).catch(function (e) { log.debug('Picture-in-Picture failed: ' + (e && e.message ? e.message : e)); });
            }
            function toggleCaptions() {
                var list = textTracks();
                if (!state.captions || !list.length) return;
                setTrack(track ? null : (list.indexOf(lastTrack) > -1 ? lastTrack : list[0]));
                syncButtons();
                announce(track ? text('captionsOn', 'Captions: {label}', { label: trackName(track, list.indexOf(track)) }) : text('captionsOffStatus', 'Captions off'));
            }
            function skip(delta, say) {
                if (!duration()) return;
                seekTo(video.currentTime + delta);
                if (say) announce(text('timeOf', '{current} of {total}', { current: clock(video.currentTime), total: clock(duration()) }));
            }
            function stepVolume(delta, say) {
                if (!canVolume) return;
                setVolume(Math.round(((video.muted ? 0 : video.volume) + delta) * 100) / 100);
                if (say) announce(text('volumeValue', 'Volume {percent}%', { percent: num(Math.round(video.volume * 100)) }));
            }

            /* ---------------- keyboard ---------------- */
            function onSeekKey(e) {
                if (e.altKey || e.ctrlKey || e.metaKey || !duration()) return;
                var d = duration(), big = Math.max(state.seekStep, d / 10);
                var deltas = { ArrowRight: state.seekStep, ArrowUp: state.seekStep, ArrowLeft: -state.seekStep, ArrowDown: -state.seekStep, PageUp: big, PageDown: -big };
                if (e.key === 'Home') seekTo(0);
                else if (e.key === 'End') seekTo(d);
                else if (deltas[e.key] !== undefined) seekTo(video.currentTime + deltas[e.key]);
                else return;
                e.preventDefault();
            }
            function onVolumeKey(e) {
                if (e.altKey || e.ctrlKey || e.metaKey) return;
                var rtl = BUI.dom.isRTL(volume);
                var deltas = { ArrowUp: state.volumeStep, ArrowDown: -state.volumeStep, ArrowRight: rtl ? -state.volumeStep : state.volumeStep, ArrowLeft: rtl ? state.volumeStep : -state.volumeStep, PageUp: 0.2, PageDown: -0.2 };
                if (e.key === 'Home') setVolume(0);
                else if (e.key === 'End') setVolume(1);
                else if (deltas[e.key] !== undefined) stepVolume(deltas[e.key], false);
                else return;
                e.preventDefault();
            }
            /* Shortcuts work only while the focus is inside the player (WCAG 2.1.4), never in a text field. */
            function onKeydown(e) {
                wake();
                if (!state.keyboard || e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey) return;
                var target = e.target;
                if (target.closest && target.closest('input, textarea, select, [contenteditable=""], [contenteditable="true"], .bui-menu')) return;
                var key = e.key;
                /* A non-Latin layout (Arabic, for example) gives another character: use the physical key then. */
                if (key.length === 1 && !/[a-z0-9 ]/i.test(key)) {
                    var code = /^(?:Key([KMFC])|(?:Digit|Numpad)([0-9]))$/.exec(e.code || '');
                    if (code) key = code[1] || code[2];
                }
                key = key.length === 1 ? key.toLowerCase() : key;
                if (key === ' ') { if (target.tagName === 'BUTTON') return; toggle(); }
                else if (key === 'k') toggle();
                else if (key === 'ArrowLeft') skip(-state.seekStep, true);
                else if (key === 'ArrowRight') skip(state.seekStep, true);
                else if (key === 'ArrowUp') stepVolume(state.volumeStep, true);
                else if (key === 'ArrowDown') stepVolume(-state.volumeStep, true);
                else if (key === 'm') { mute(!video.muted); announce(video.muted ? text('muted', 'Muted') : text('unmuted', 'Sound on')); }
                else if (key === 'f') { if (fullButton.hidden) return; toggleFullscreen(); }
                else if (key === 'c') toggleCaptions();
                else if (/^[0-9]$/.test(key) && !e.shiftKey) { if (!duration()) return; skip(duration() * Number(key) / 10 - video.currentTime, true); }
                else return;
                e.preventDefault();
            }

            /* ---------------- pointer ---------------- */
            function ratioOf(event, target, rtl) {
                var box = target.getBoundingClientRect();
                var r = box.width ? Math.min(1, Math.max(0, (event.clientX - box.left) / box.width)) : 0;
                return rtl ? 1 - r : r;
            }
            function showPreview(event) {
                if (!duration()) return;
                var ratio = ratioOf(event, seek, false);
                preview.textContent = clock(ratio * duration());
                var width = seek.getBoundingClientRect().width, half = preview.offsetWidth / 2;
                preview.style.left = Math.min(width - half, Math.max(half, ratio * width)) + 'px';
                seek.classList.add('is-previewing');
            }
            function onSeekDown(event) {
                if (event.button !== 0 || !duration()) return;
                event.preventDefault();
                seek.focus({ preventScroll: true });
                seek.setPointerCapture(event.pointerId);
                seekDrag = { id: event.pointerId, time: ratioOf(event, seek, false) * duration() };
                seekTo(seekDrag.time);
                showPreview(event);
                wake();
            }
            function onSeekMove(event) {
                showPreview(event);
                if (!seekDrag || event.pointerId !== seekDrag.id) return;
                seekDrag.time = ratioOf(event, seek, false) * duration();
                seekTo(seekDrag.time);
            }
            function onSeekUp() { if (!seekDrag) return; seekDrag = null; seek.classList.remove('is-previewing'); syncTime(true); wake(); }
            function onSeekLeave() { if (!seekDrag) seek.classList.remove('is-previewing'); }
            function onVolumeDown(event) {
                if (event.button !== 0) return;
                event.preventDefault();
                volume.focus({ preventScroll: true });
                volume.setPointerCapture(event.pointerId);
                volumeDrag = event.pointerId;
                setVolume(ratioOf(event, volume, BUI.dom.isRTL(volume)));
            }
            function onVolumeMove(event) { if (volumeDrag === event.pointerId) setVolume(ratioOf(event, volume, BUI.dom.isRTL(volume))); }
            function onVolumeUp() { volumeDrag = null; wake(); }
            function onSurfaceDown(event) { pointerType = event.pointerType || 'mouse'; }
            /* A click toggles at once (a delayed play() can be refused by the browser). The second click of a double click or tap
               toggles back, then does the double action, so the playing state does not change. */
            function onSurfaceClick(event) {
                if (errorCode || !hasSource()) return;
                el.focus({ preventScroll: true });
                var now = event.timeStamp;
                var second = lastTap && now - lastTap.time < 300 && Math.abs(event.clientX - lastTap.x) < 40 && Math.abs(event.clientY - lastTap.y) < 40;
                lastTap = second ? null : { time: now, x: event.clientX, y: event.clientY };
                if (state.clickToPlay) toggle();
                if (second) {
                    if (state.doubleTapSeek && pointerType === 'touch') {
                        var ratio = ratioOf(event, video, false);
                        if (ratio < 1 / 3) { skip(-state.doubleTapStep, true); wake(); return; }
                        if (ratio > 2 / 3) { skip(state.doubleTapStep, true); wake(); return; }
                    }
                    if (state.doubleClickFullscreen && state.fullscreen && fullscreenSupported()) toggleFullscreen();
                }
                wake();
            }
            function onClick(event) {
                var b = event.target.closest ? event.target.closest('button.bui-video__button') : null;
                if (!b || !bar.contains(b)) return;
                if (b === playButton) toggle();
                else if (b === muteButton) mute(!(video.muted || video.volume === 0));
                else if (b === loopButton) { video.loop = !video.loop; syncButtons(); syncMenus(); }
                else if (b === pipButton) togglePip();
                else if (b === fullButton) toggleFullscreen();
                wake();
            }

            /* ---------------- media ---------------- */
            function detail() { return { currentTime: video.currentTime, duration: video.duration, volume: video.volume, muted: video.muted, rate: video.playbackRate }; }
            function media(type, handler) { offs.push(listen(video, type, handler)); }
            function fail(code) {
                if (errorCode) return;
                errorCode = code || 4;
                waiting = false;
                syncState(); wake();
                var d = detail(); d.code = errorCode; d.message = errorText();
                ctx.trigger('error', d);
            }
            /* A failing <source> fires on the source element and does not bubble, so errors are captured on the video. */
            function onError(event) {
                if (event.target === video) { fail(video.error && video.error.code); return; }
                if (event.target.tagName === 'SOURCE' && video.networkState === 3) fail(4);
            }
            function refresh() { syncTime(false); syncBuffered(); syncState(); }

            function start() {
                el.classList.add('bui-video');
                video.classList.add('bui-video__media');
                video.removeAttribute('controls');
                if (state.loop) video.loop = true;
                if (original.role === null) el.setAttribute('role', 'region');
                if (original.tabindex === null) el.setAttribute('tabindex', '0');
                [captionsBox, stateBox, errorBox, bar, live].forEach(function (n) { el.appendChild(n); });

                media('play', function () { waiting = false; syncButtons(); wake(); ctx.trigger('play', detail()); });
                media('pause', function () { syncButtons(); syncState(); wake(); ctx.trigger('pause', detail()); });
                media('ended', function () { waiting = false; syncButtons(); syncState(); wake(); ctx.trigger('ended', detail()); });
                media('seeked', function () { waiting = false; refresh(); ctx.trigger('seek', detail()); });
                media('ratechange', function () { syncButtons(); syncMenus(); ctx.trigger('ratechange', detail()); });
                media('volumechange', function () { syncButtons(); syncVolume(); ctx.trigger('volumechange', detail()); });
                media('timeupdate', function () { if (waiting && !video.seeking && video.readyState > 2) { waiting = false; syncState(); } syncTime(false); });
                media('durationchange', function () { syncTime(true); syncBuffered(); });
                media('loadedmetadata', function () {
                    if (pendingSeek !== null) { var t = pendingSeek; pendingSeek = null; seekTo(t); }
                    onTracks(); syncTime(true); syncState();
                });
                media('progress', function () { syncBuffered(); syncState(); });
                ['waiting', 'seeking'].forEach(function (type) { media(type, function () { waiting = true; syncState(); }); });
                ['playing', 'canplay', 'loadeddata', 'suspend', 'loadstart', 'stalled'].forEach(function (type) {
                    media(type, function () { if (type === 'playing' || type === 'canplay') waiting = false; syncState(); });
                });
                media('emptied', function () { errorCode = null; waiting = false; buffering = false; track = null; lastTrack = null; watchCues(); renderAll(); wake(); });
                media('enterpictureinpicture', function () { inPip = true; if (track) track.mode = 'showing'; renderCues(); syncButtons(); syncMenus(); });
                media('leavepictureinpicture', function () { inPip = false; if (track) track.mode = 'hidden'; renderCues(); syncButtons(); syncMenus(); });
                media('webkitendfullscreen', function () { syncButtons(); });
                offs.push(listen(video, 'error', onError, true));

                if (video.textTracks && video.textTracks.addEventListener) {
                    ['addtrack', 'removetrack', 'change'].forEach(function (type) { offs.push(listen(video.textTracks, type, onTracks)); });
                }

                offs.push(listen(video, 'pointerdown', onSurfaceDown), listen(video, 'click', onSurfaceClick),
                    listen(bar, 'click', onClick), listen(el, 'keydown', onKeydown), listen(seek, 'keydown', onSeekKey), listen(volume, 'keydown', onVolumeKey),
                    listen(seek, 'pointerdown', onSeekDown), listen(seek, 'pointermove', onSeekMove), listen(seek, 'pointerup', onSeekUp),
                    listen(seek, 'pointercancel', onSeekUp), listen(seek, 'lostpointercapture', onSeekUp), listen(seek, 'pointerleave', onSeekLeave),
                    listen(volume, 'pointerdown', onVolumeDown), listen(volume, 'pointermove', onVolumeMove), listen(volume, 'pointerup', onVolumeUp),
                    listen(volume, 'pointercancel', onVolumeUp), listen(volume, 'lostpointercapture', onVolumeUp),
                    listen(seek, 'focus', function () { syncTime(true); }),
                    listen(el, 'pointermove', wake), listen(el, 'focusin', wake), listen(el, 'focusout', function () { window.setTimeout(wake, 0); }),
                    listen(el, 'pointerleave', function (e) { if (e.pointerType === 'mouse' && canHide()) el.classList.add('is-idle'); }),
                    listen(bar, 'pointerenter', function (e) { if (e.pointerType === 'mouse') { hovering = true; wake(); } }),
                    listen(bar, 'pointerleave', function (e) { if (e.pointerType === 'mouse') { hovering = false; wake(); } }),
                    listen(el, 'bui:menu:beforeopen', syncMenus),
                    listen(el, 'bui:menu:open', function () { menuOpen++; wake(); }),
                    listen(el, 'bui:menu:close', function () { menuOpen = Math.max(0, menuOpen - 1); syncMenus(); wake(); }),
                    listen(el, 'bui:menu:select', onMenuSelect),
                    listen(document, 'fullscreenchange', function () { syncButtons(); wake(); }),
                    listen(document, 'webkitfullscreenchange', function () { syncButtons(); wake(); }),
                    listen(document.documentElement, 'bui:locale:change', function () { renderAll(); }));

                [speedButton, ccButton, moreButton].forEach(function (b) {
                    var m = BUI.menu(b, { placement: 'top-end' });
                    if (m) menus.push(m);
                });

                if (window.MutationObserver) {
                    var observer = new window.MutationObserver(function () { syncButtons(); syncMenus(); });
                    observer.observe(video, { attributes: true, attributeFilter: ['loop'] });
                    offs.push(function () { observer.disconnect(); });
                }
                /* The layout follows the width of the player, not of the window, so it also works in a narrow column. */
                function layout() {
                    var width = el.getBoundingClientRect().width;
                    el.classList.toggle('bui-video--compact', width > 0 && width < 576);
                    el.classList.toggle('bui-video--narrow', width > 0 && width < 440);
                }
                layout();
                if (window.ResizeObserver) {
                    var resize = new window.ResizeObserver(function () { window.requestAnimationFrame(function () { if (!destroyed) layout(); }); });
                    resize.observe(el);
                    offs.push(function () { resize.disconnect(); });
                } else offs.push(listen(window, 'resize', layout));

                onTracks();
                renderAll();
                /* The source may already have failed before the script ran. */
                if (video.error) fail(video.error.code);
                else if (hasSource() && video.networkState === 3 && video.readyState === 0) {
                    window.setTimeout(function () { if (!destroyed && video.networkState === 3 && hasSource()) fail(4); }, 0);
                }
                wake();
            }
            start();

            var api = {
                play: play,
                pause: pause,
                toggle: function () { toggle(); return api; },
                seek: seekTo,
                setVolume: setVolume,
                mute: mute,
                setRate: setRate,
                enterFullscreen: enterFullscreen,
                exitFullscreen: exitFullscreen,
                update: function (partial) {
                    if (!isPlainObject(partial)) { log.warn('update() expects an object.'); return api; }
                    Object.keys(partial).forEach(function (key) {
                        if (!Object.prototype.hasOwnProperty.call(DEFAULTS, key)) { log.warn('update(): unknown option "' + key + '".'); return; }
                        assign(key, partial[key]);
                        if (key === 'loop') video.loop = state.loop;
                    });
                    renderAll(); wake();
                    return api;
                },
                destroy: function () {
                    if (destroyed) return;
                    destroyed = true;
                    window.clearTimeout(idleTimer); window.clearTimeout(bufferTimer);
                    exitFullscreen();
                    menus.splice(0).forEach(function (m) { m.destroy(); });
                    if (cueTrack) cueTrack.removeEventListener('cuechange', renderCues);
                    offs.splice(0).forEach(function (off) { off(); });
                    if (track) track.mode = 'showing';
                    [captionsBox, stateBox, errorBox, bar, live].forEach(function (n) { if (n.parentNode) n.parentNode.removeChild(n); });
                    setAttr(el, 'class', original.elClass);
                    setAttr(el, 'role', original.role); setAttr(el, 'aria-label', original.label); setAttr(el, 'tabindex', original.tabindex);
                    if (!original.mediaClass) { video.classList.remove('bui-video__media'); if (!video.className) video.removeAttribute('class'); } 
                    if (original.controls) video.setAttribute('controls', '');
                    video.loop = original.loop;
                    setAttr(video, 'tabindex', original.videoTab);
                }
            };
            return api;
        }
    });

    /* The documented name. The component is registered as "video" so that the attribute and events are data-bui-video and bui:video:*. */
    BUI.videoPlayer = BUI.video;

})(window, document);
