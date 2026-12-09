/*! Baset-UI File Upload (extension, work in progress). Load after baset-ui.js.
 * Client-side checks are a convenience only: the server MUST validate every file. */
(function () {
    'use strict';
    var BUI = window.BUI;
    if (!BUI || !BUI.register) { console.warn('[BUI] Upload: load baset-ui.js first.'); return; }
    var EN = { choose: 'Choose files or drop them here', list: 'Selected files', remove: 'Remove {name}', cancel: 'Cancel {name}', retry: 'Retry {name}',
        queued: 'Queued', uploading: 'Uploading', done: 'Done', error: 'Upload failed', canceled: 'Canceled', added: '{name} added',
        type: '{name}: file type is not allowed', size: '{name}: file is too large', total: '{name}: total size limit reached', count: '{name}: too many files', required: 'Upload a file before sending.' };
    function t(key, name) {
        var text = BUI.locale.get() ? BUI.locale.t('upload.' + key, { name: name }) : EN[key];
        return text.replace('{name}', name);
    }
    function bytes(n) {
        var i = n < 1024 ? 0 : n < 1048576 ? 1 : n < 1073741824 ? 2 : 3;
        return new Intl.NumberFormat(document.documentElement.lang || 'en', { style: 'unit', unit: ['byte', 'kilobyte', 'megabyte', 'gigabyte'][i], maximumFractionDigits: 1 }).format(n / Math.pow(1024, i));
    }
    function accepted(file, accept) {
        var rules = accept.toLowerCase().split(',').map(function (r) { return r.trim(); }).filter(Boolean);
        var type = file.type.toLowerCase(), name = file.name.toLowerCase();
        return !rules.length || rules.some(function (r) {
            if (r[0] === '.') return name.slice(-r.length) === r;
            return r.slice(-2) === '/*' ? type.indexOf(r.slice(0, -1)) === 0 : type === r;
        });
    }
    function make(tag, cls, text) {
        var node = document.createElement(tag);
        node.className = cls;
        if (text) node.textContent = text;
        return node;
    }

    function typeIcon(file) {
        var kind = file.type.split('/')[0], name = file.name.toLowerCase();
        var suffix = kind === 'image' || kind === 'video' || kind === 'audio' ? kind
            : file.type === 'application/pdf' || /\.pdf$/.test(name) ? 'pdf'
            : /\.(zip|rar|7z|tar|gz|bz2|xz)$/.test(name) ? 'archive' : '';
        var icon = make('i', 'bui-icon-regular bui-icon-file' + (suffix ? '-' + suffix : '')); // needs the icons extension
        icon.setAttribute('aria-hidden', 'true');
        return icon;
    }

    BUI.register('upload', {
        defaults: { url: '', fieldName: 'file', accept: '', maxSize: 0, maxTotalSize: 0, maxFiles: 0, concurrency: 2, auto: true,
            headers: {}, data: {}, withCredentials: false, beforeUpload: null, transformFile: null,
            directory: false, paste: false, notify: false },
        create: function (el, o) {
            var input = el.querySelector('input[type="file"]');
            if (!input) { BUI.log.error('Upload: an <input type="file"> is required.'); return { destroy: function () {} }; }
            var items = [], seq = 0, running = false, original = el.className, form = input.form;
            var accept = o.accept || input.accept;
            var zone = make('button', 'bui-upload__zone'), list = make('ul', 'bui-upload__list'),
                errors = make('ul', 'bui-upload__errors'), live = make('div', 'bui-visually-hidden');
            var required = input.required, hadDirectory = input.webkitdirectory;
            if (o.directory) input.webkitdirectory = true; // dropped folders are not traversed
            if (o.url) input.required = false; // the input is emptied in upload mode
            function validity() {
                if (o.url) input.setCustomValidity(required && (!items.some(function (i) { return i.status === 'done'; }) ||
                    items.some(function (i) { return i.status === 'uploading' || (i.status === 'queued' && i.go); })) ? t('required', '') : '');
            }
            zone.type = 'button';
            zone.disabled = input.disabled;
            live.setAttribute('role', 'status');
            el.classList.add('bui-upload');
            input.classList.add('bui-visually-hidden');
            input.tabIndex = -1;
            el.append(zone, errors, list, live);

            function emit(name, detail, cancelable) { return BUI.trigger(el, 'upload', name, detail || {}, { cancelable: !!cancelable }); }
            function info(it) { return { id: it.id, file: it.file, status: it.status, progress: it.progress, response: it.response }; }
            function find(id) { return items.filter(function (it) { return it.id === id; })[0]; }
            function sync() {
                if (o.url) return; // Form mode: the native input carries the files.
                var dt = new DataTransfer();
                items.forEach(function (it) { dt.items.add(it.file); });
                input.files = dt.files;
            }
            function button(it, action) {
                var b = make('button', 'bui-btn bui-btn--ghost bui-btn--secondary bui-btn--sm', t(action, it.file.name));
                b.type = 'button';
                b.onclick = function () {
                    if (action === 'remove') api.remove(it.id); else { api[action](it.id); (it.row.querySelector('button') || zone).focus(); }
                };
                return b;
            }
            function render(it) {
                it.state.textContent = bytes(it.file.size) + (o.url ? ', ' + t(it.status) : '');
                it.row.dataset.status = it.status;
                it.bar.hidden = it.status !== 'uploading';
                it.actions.textContent = '';
                if (it.status === 'uploading') it.actions.append(button(it, 'cancel'));
                if (it.status === 'error' || it.status === 'canceled') it.actions.append(button(it, 'retry'));
                it.actions.append(button(it, 'remove'));
                validity();
            }
            function setProgress(it, value) {
                it.progress = value;
                it.bar.setAttribute('aria-valuenow', value);
                it.bar.style.setProperty('--bui-progress-value', value);
                if (it.meter) it.meter.set(value);
            }
            function finish(it, status, response) {
                if (it.status !== 'uploading') return;
                it.status = status; it.response = response; it.xhr = null;
                render(it);
                if (status !== 'canceled') { live.textContent = it.file.name + ': ' + t(status); emit(status === 'done' ? 'success' : 'error', info(it));
                    if (o.notify && BUI.toast) BUI.toast[status === 'done' ? 'success' : 'error'](it.file.name + ': ' + t(status));
                }
                pump();
            }
            function send(it) {
                it.status = 'uploading';
                var run = it.run = (it.run || 0) + 1;
                setProgress(it, 0); render(it);
                var hook = o.transformFile || o.beforeUpload;
                new Promise(function (resolve) { resolve(hook ? hook(it.file) : it.file); }).then(function (result) {
                    if (it.run !== run || it.status !== 'uploading') return;
                    if (result === false) return finish(it, 'canceled');
                    var xhr = it.xhr = new XMLHttpRequest(), body = new FormData();
                    Object.keys(o.data).forEach(function (k) { body.append(k, o.data[k]); });
                    body.append(o.fieldName, result instanceof Blob ? result : it.file, (result && result.name) || it.file.name);
                    xhr.open('POST', o.url);
                    xhr.withCredentials = o.withCredentials;
                    Object.keys(o.headers).forEach(function (k) { xhr.setRequestHeader(k, o.headers[k]); });
                    // XHR because fetch() has no upload progress events.
                    xhr.upload.onprogress = function (e) {
                        if (it.run === run && e.lengthComputable) { var before = it.progress;
                            setProgress(it, Math.round(e.loaded / e.total * 100));
                            if (before < 50 && it.progress >= 50 && it.progress < 100) live.textContent = it.file.name + ': ' + t('uploading') + ' ' + it.progress + '%';
                            emit('progress', info(it)); }
                    };
                    xhr.onload = function () {
                        if (it.run !== run) return;
                        var response = xhr.responseText;
                        try { response = JSON.parse(response); } catch (e) { /* keep text */ }
                        finish(it, xhr.status >= 200 && xhr.status < 300 ? 'done' : 'error', response);
                    };
                    xhr.onerror = function () { if (it.run === run) finish(it, 'error'); };
                    emit('start', info(it));
                    if (it.run === run && it.status === 'uploading') xhr.send(body);
                }).catch(function (e) { BUI.log.warn('Upload: ' + e.message); if (it.run === run) finish(it, 'error'); });
            }
            function pump() {
                if (!running) return;
                var active = items.filter(function (i) { return i.status === 'uploading'; }).length;
                items.filter(function (i) { return i.status === 'queued' && i.go; }).slice(0, Math.max(0, Math.max(1, o.concurrency) - active)).forEach(send);
                if (!items.some(function (i) { return i.status === 'uploading' || (i.status === 'queued' && i.go); })) { running = false; emit('complete', { files: items.map(info) }); }
            }
            function abort(it) { it.run = (it.run || 0) + 1; if (it.xhr) it.xhr.abort(); it.xhr = null; }
            function drop(it) {
                abort(it);
                if (it.preview) URL.revokeObjectURL(it.preview);
                if (BUI.destroy) BUI.destroy(it.row);
                it.row.remove();
                items.splice(items.indexOf(it), 1);
            }

            var api = {
                addFiles: function (files) {
                    errors.textContent = '';
                    var added = [];
                    Array.from(files).forEach(function (file) {
                        var total = items.reduce(function (s, i) { return s + i.file.size; }, 0);
                        var max = input.multiple ? o.maxFiles : 1;
                        var reason = !accepted(file, accept) ? 'type' : o.maxSize && file.size > o.maxSize ? 'size'
                            : max && items.length >= max ? 'count' : o.maxTotalSize && total + file.size > o.maxTotalSize ? 'total' : '';
                        if (reason) { errors.append(make('li', '', t(reason, file.name))); emit('reject', { file: file, reason: reason }); return; }
                        var it = { id: ++seq, file: file, status: 'queued', progress: 0, row: make('li', 'bui-upload__item'), state: make('span', 'bui-upload__state'),
                            actions: make('span', 'bui-upload__actions'), bar: make('div', 'bui-progress bui-upload__progress') };
                        var thumb = make('span', 'bui-upload__thumb');
                        if (/^image\//.test(file.type)) {
                            var img = make('img', '');
                            img.alt = '';
                            img.onerror = function () { thumb.textContent = ''; thumb.append(typeIcon(file)); }; // undecodable image
                            img.src = it.preview = URL.createObjectURL(file);
                            thumb.append(img);
                        } else {
                            thumb.append(typeIcon(file));
                        }
                        it.bar.setAttribute('role', 'progressbar');
                        it.bar.setAttribute('aria-label', file.name);
                        it.bar.setAttribute('aria-valuemin', '0');
                        it.bar.setAttribute('aria-valuemax', '100');
                        it.bar.append(make('div', 'bui-progress__bar'));
                        it.row.append(thumb, make('span', 'bui-upload__name', file.name), it.state, it.actions, it.bar);
                        list.append(it.row);
                        it.meter = BUI.progress && BUI.progress(it.bar);
                        items.push(it); added.push(it); render(it); emit('add', info(it));
                    });
                    sync();
                    if (added.length) live.textContent = added.map(function (i) { return t('added', i.file.name); }).join(', ');
                    else live.textContent = errors.textContent;
                    if (o.url && o.auto && added.length) api.start();
                    return api;
                },
                start: function () {
                    if (o.url) { items.forEach(function (i) { if (i.status === 'queued') i.go = true; }); running = true; pump(); }
                    return api;
                },
                cancel: function (id) {
                    items.slice().forEach(function (it) {
                        if ((id === undefined || it.id === id) && (it.status === 'uploading' || it.status === 'queued')) { abort(it); it.status = 'canceled'; render(it); }
                    });
                    pump(); return api;
                },
                retry: function (id) {
                    var it = find(id);
                    if (it && (it.status === 'error' || it.status === 'canceled')) { it.status = 'queued'; it.go = true; render(it); running = true; pump(); }
                    return api;
                },
                remove: function (id) {
                    var it = find(id);
                    if (!it) return api;
                    var next = it.row.nextElementSibling || it.row.previousElementSibling;
                    drop(it); sync(); validity(); pump();
                    ((next && next.querySelector('button')) || zone).focus();
                    return api;
                },
                clear: function () { items.slice().forEach(drop); errors.textContent = ''; running = false; sync(); validity(); return api; },
                getFiles: function () { return items.map(info); },
                destroy: function () {
                    api.clear();
                    events.forEach(function (e) { e[0].removeEventListener(e[1], e[2]); });
                    [zone, errors, list, live].forEach(function (n) { n.remove(); });
                    el.className = original;
                    input.classList.remove('bui-visually-hidden');
                    input.removeAttribute('tabindex');
                    input.required = required;
                    input.webkitdirectory = hadDirectory;
                    input.setCustomValidity('');
                    if (!input.className) input.removeAttribute('class');
                }
            };
            function texts() { zone.textContent = t('choose'); list.setAttribute('aria-label', t('list')); items.forEach(render); }
            function over(e) { e.preventDefault(); if (!zone.disabled) el.classList.add('is-dragover'); }
            var events = [
                [zone, 'click', function () { input.click(); }],
                [input, 'change', function () {
                    var files = Array.from(input.files);
                    input.value = '';
                    sync();
                    api.addFiles(files);
                }],
                [el, 'dragenter', over], [el, 'dragover', over],
                [el, 'dragleave', function (e) { if (!el.contains(e.relatedTarget)) el.classList.remove('is-dragover'); }],
                [el, 'drop', function (e) { e.preventDefault(); el.classList.remove('is-dragover'); if (!zone.disabled) api.addFiles(e.dataTransfer.files); }],
                [document, 'bui:locale:change', texts],
                [input, 'invalid', function (e) {
                    e.preventDefault();
                    errors.textContent = '';
                    errors.append(make('li', '', input.validationMessage));
                    live.textContent = input.validationMessage;
                    zone.focus();
                }],
                [el, 'paste', function (e) {
                    if (!o.paste || zone.disabled) return;
                    var images = Array.from(e.clipboardData.files).filter(function (f) { return /^image\//.test(f.type); });
                    if (images.length) { e.preventDefault(); api.addFiles(images); }
                }]
            ];
            if (form) events.push([form, 'reset', function () { setTimeout(api.clear, 0); }]);
            events.forEach(function (e) { e[0].addEventListener(e[1], e[2]); });
            texts();
            validity();
            return api;
        }
    });
})();
