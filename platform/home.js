(function () {
    'use strict';
    // Only a matching touch and click may compact the ring on that control.
    // Keep real focus, including keyboard and assistive focus transfers.
    (function () {
        var touched, expires, marked;
        function control(node) {
            while (node && node !== document) {
                if (node.tagName === 'BUTTON' || node.tagName === 'A') { return node; }
                node = node.parentNode;
            }
            return null;
        }
        function reset() {
            if (marked) { marked.removeAttribute('data-tapped'); }
            marked = touched = null;
        }
        document.addEventListener('touchstart', reset, true);
        document.addEventListener('touchcancel', reset, true);
        document.addEventListener('touchend', function (event) {
            if (event.touches.length === 0 && event.changedTouches.length === 1) {
                touched = control(event.target);
                expires = Date.now() + 700;
            }
        }, true);
        document.addEventListener('click', function (event) {
            var target = touched;
            reset();
            if (target && event.isTrusted && event.detail > 0 && Date.now() <= expires &&
                    target === control(event.target) && target === document.activeElement) {
                marked = target;
                marked.setAttribute('data-tapped', 'true');
            }
        }, true);
        document.addEventListener('keydown', reset, true);
        document.addEventListener('blur', function (event) {
            if (event.target === marked) { reset(); }
        }, true);
        window.addEventListener('pagehide', reset, false);
    }());
    var toneKey = 'webtabos.community.v2.clock.colour.v1';
    function palette(face, group) {
        var buttons = group ? group.querySelectorAll('button[data-tone]') : [];
        var choices = ['auto', 'ocean', 'sage', 'berry'], temporary = false;
        function show(value) {
            face.setAttribute('data-tone', value);
            for (var i = 0; i < buttons.length; i += 1) {
                buttons[i].setAttribute('aria-pressed', String(buttons[i].getAttribute('data-tone') === value));
            }
        }
        function read() {
            var saved;
            try { saved = window.localStorage.getItem(toneKey); } catch (ignore) {}
            show(choices.indexOf(saved) < 0 ? 'auto' : saved);
        }
        function choose() {
            var value = this.getAttribute('data-tone'), note = document.getElementById('colour-note');
            if (choices.indexOf(value) < 0) { return; }
            show(value);
            try {
                if (value === 'auto') { window.localStorage.removeItem(toneKey); }
                else { window.localStorage.setItem(toneKey, value); }
                temporary = false;
                note.textContent = '';
            } catch (ignore) {
                temporary = true;
                note.textContent = 'Temporary colour on this page only.';
            }
        }
        for (var i = 0; i < buttons.length; i += 1) { buttons[i].onclick = choose; }
        read();
        function resume() { if (!temporary && document.body.contains(face)) { read(); } }
        window.addEventListener('pageshow', resume, false);
        window.addEventListener('storage', function (event) {
            if (!event.key || event.key === toneKey) { resume(); }
        }, false);
    }
    var shell = document.getElementById('return-home');
    if (!shell) { launch(null, ''); return; }

    function readPrefs(key) {
        var raw, saved;
        raw = window.localStorage.getItem(key);
        if (raw === null) { return; }
        saved = JSON.parse(raw);
        if (!saved || saved.v !== 1 || typeof saved.night !== 'boolean' ||
                !Array.isArray(saved.hidden) || !saved.hidden.every(WebTabSchema.validId) ||
                Object.keys(saved).length !== 3) { throw Error(); }
        return saved;
    }
    function applyTheme() {
        if (!shell.parentNode) { return; }
        try {
            var saved = readPrefs('webtabos.community.v2.home.v1');
            if (saved && saved.night) { document.body.classList.add('night'); }
            else { document.body.classList.remove('night'); }
        } catch (ignore) { /* Preserve inaccessible preferences. */ }
    }
    applyTheme();
    if (document.getElementById('clock-face')) {
        palette(document.getElementById('clock-face'), document.getElementById('colours'));
    }
    window.addEventListener('pageshow', applyTheme, false);
    window.addEventListener('storage', applyTheme, false);

    // Handle app Home in memory irrespective of iOS connectivity hints.
    function goHome(event) {
        var catalog, main = shell.querySelector('main'), nodes, i, path = '../../';
        if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) { return; }
        try {
            catalog = parseCatalog(decodeURIComponent(shell.getAttribute('data-registry')),
                shell.querySelector('[data-home-id="release"]').textContent);
        } catch (e) { return; } // Preserve ordinary link if the bundle is incomplete.
        event.preventDefault();
        var exit = document.createEvent('Event');
        exit.initEvent('webtabexit', false, false);
        window.dispatchEvent(exit);
        var css = document.querySelector('link[href="style.css"]');
        if (css) { css.disabled = true; }
        document.title = 'WebTabOS · Home';
        document.body.textContent = '';
        document.body.className = '';
        nodes = main.querySelectorAll('[data-home-id]');
        for (i = 0; i < nodes.length; i += 1) { nodes[i].id = nodes[i].getAttribute('data-home-id'); }
        document.body.appendChild(main);
        try {
            window.history.replaceState(null, '', '../../index.html');
            path = '';
        } catch (ignore) { /* Keep app-relative paths on older engines. */ }
        launch(catalog, path);
        window.scrollTo(0, 0);
        document.getElementById('settings').focus();
    }
    var links = document.querySelectorAll('a[href="../../index.html"]');
    for (var i = 0; i < links.length; i += 1) { links[i].addEventListener('click', goHome, false); }

    function parseCatalog(raw, release) {
        var data, seen = [];
        if (raw.length > 65536) { throw Error(); }
        data = JSON.parse(raw);
        if (!data || !Array.isArray(data.apps)) { throw Error(); }
        if (data.version !== release) { throw Error('stale'); }
        data.apps.forEach(function (m) {
            WebTabSchema.validate(m);
            if (seen.indexOf(m.id) !== -1) { throw Error(); }
            seen.push(m.id);
        });
        return data.apps;
    }

    function launch(catalog, path) {
        document.querySelector("footer a").href = path + "credits.txt";
        var key = 'webtabos.community.v2.home.v1', locked = false, apps = catalog, busy = false;
        var prefs = defaults(), icons = {palette:'◒', book:'▤', star:'★', clock:'◷', grid:'▦', trail:'Aa', frame:'▣'};
        function defaults() { return {v:1, night:false, hidden:[]}; }
        function el(id) { return document.getElementById(id); }
        function text(id, value) { el(id).textContent = value; }
        function visible(id, show) { el(id).className = show ? '' : 'off'; }
        var twelve = false;
        function readClock() {
            var raw, record;
            twelve = false;
            try {
                raw = window.localStorage.getItem('webtabos.community.v2.clock.v1');
                if (raw && raw.length <= 4096) {
                    record = JSON.parse(raw);
                    twelve = !!record && record.v === 1 && record.data === true;
                }
            } catch (ignore) { /* Leave unreadable preferences untouched. */ }
        }
        function clock() {
            var now = new Date(), hour = now.getHours();
            text('time', (twelve ? hour % 12 || 12 : hour) + ':' + ('0' + now.getMinutes()).slice(-2) +
                (twelve ? (hour < 12 ? ' AM' : ' PM') : ''));
            text('date', now.toLocaleDateString());
        }
        function memory() {
            locked = true;
            text('notice', 'Temporary settings only. Saved preferences may remain. Restore defaults to clear them.');
        }
        function restore() {
            try { prefs = readPrefs(key) || defaults(); } catch (e) { memory(); }
        }
        function save(reset) {
            document.body.className = prefs.night ? 'night' : '';
            if (locked && !reset) { return; }
            try {
                if (reset) { window.localStorage.removeItem(key); }
                else { window.localStorage.setItem(key, JSON.stringify(prefs)); }
                locked = false;
                text('notice', '');
            } catch (e) { memory(); }
        }
        function child(parent, tag, value) {
            var node = document.createElement(tag);
            if (value) { node.textContent = value; }
            parent.appendChild(node);
            return node;
        }
        function requireConnection(event) {
            if (navigator.onLine === false) { event.preventDefault(); connection(); }
        }
        function tiles() {
            if (!apps) { return; }
            var shortcut = el('welcome');
            shortcut.removeAttribute('href');
            text('tiles', '');
            apps.forEach(function (m) {
                var link, icon;
                if (prefs.hidden.indexOf(m.id) !== -1) { return; }
                link = child(el('tiles'), 'a');
                link.className = 'tile';
                link.onclick = requireConnection;
                link.href = path + 'apps/' + m.id + '/' + m.entry;
                if (m.id === 'clock') {
                    shortcut.href = link.getAttribute('href');
                    shortcut.onclick = requireConnection;
                }
                icon = child(link, 'span', icons[m.icon]);
                icon.className = 'icon ' + m.icon;
                icon.setAttribute('aria-hidden', 'true');
                child(link, 'strong', m.name);
                child(link, 'small', m.description);
                if (m.requiresNetwork) { child(link, 'small', 'Needs internet'); }
            });
            text('state', !apps.length ? 'No apps installed. Add an app and rebuild.' :
                el('tiles').firstChild ? '' : 'All apps hidden. Open Settings to show them.');
        }
        function render() {
            el('night').checked = prefs.night;
            document.body.className = prefs.night ? 'night' : '';
            text('choices', '');
            (apps || []).forEach(function (m) {
                var label = child(el('choices'), 'label'), box = child(label, 'input');
                box.type = 'checkbox';
                box.checked = prefs.hidden.indexOf(m.id) === -1;
                label.appendChild(document.createTextNode(m.name));
                box.onchange = function () {
                    prefs.hidden = prefs.hidden.filter(function (id) { return id !== m.id; });
                    if (!box.checked) { prefs.hidden.push(m.id); }
                    save(false);
                    tiles();
                };
            });
            tiles();
        }
        function panel(open) {
            visible('panel', open);
            visible('welcome', !open);
            visible('home', !open);
            text('settings', open ? 'Home' : 'Settings');
            el('settings').setAttribute('aria-expanded', String(open));
            el(open ? 'night' : 'settings').focus();
        }
        function load() {
            var xhr, timer, done = false;
            if (busy) { return; }
            busy = true;
            visible('retry', false);
            text('state', 'Loading apps…');
            function finish(error) {
                if (done) { return; }
                done = true;
                busy = false;
                clearTimeout(timer);
                visible('retry', !!error);
                if (error) { text('state', error); }
                else { render(); }
            }
            function unavailable() { finish('Apps unavailable. Check your connection.'); }
            try {
                xhr = new XMLHttpRequest();
                xhr.open('GET', 'registry.json', true);
                xhr.onerror = unavailable;
                xhr.onload = function () {
                    if (done) { return; }
                    if (xhr.status === 401 || xhr.status === 403) { return finish('Access unavailable. Content unavailable.'); }
                    if (xhr.status !== 200) { return unavailable(); }
                    try {
                        apps = parseCatalog(xhr.responseText, el('release').textContent);
                    } catch (e) {
                        return finish(e.message === 'stale' ? 'Version changed. Reload Home.' :
                            'Invalid app list. Reload Home.');
                    }
                    finish();
                };
                timer = setTimeout(function () { finish('App list timed out.'); xhr.abort(); }, 5000);
                xhr.send(null);
            } catch (e) { unavailable(); }
        }
        palette(el('welcome'), null);
        el('retry').onclick = load;
        el('settings').onclick = function () { panel(el('panel').className === 'off'); };
        el('done').onclick = function () { panel(false); };
        el('night').onchange = function () { prefs.night = this.checked; save(false); };
        el('reset').onclick = function () { prefs = defaults(); save(true); render(); };
        restore();
        render();
        var tick;
        function schedule() {
            clearInterval(tick);
            if (!document.hidden) { readClock(); clock(); tick = setInterval(clock, 15000); }
        }
        document.addEventListener('visibilitychange', schedule, false);
        window.addEventListener('pageshow', schedule, false);
        window.addEventListener('storage', function (event) {
            if (!event.key || event.key === 'webtabos.community.v2.clock.v1') { readClock(); clock(); }
        }, false);
        window.addEventListener('pagehide', function () { clearInterval(tick); }, false);
        schedule();
        function connection() {
            text('connection', navigator.onLine === false ? 'Offline. Reconnect to open an app.' : '');
        }
        window.addEventListener('offline', connection, false);
        window.addEventListener('online', connection, false);
        window.addEventListener('pageshow', connection, false);
        connection();
        if (!catalog) { load(); }
    }
}());
