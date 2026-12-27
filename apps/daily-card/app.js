(function (C) {
    'use strict';
    var backup, latest, active, timeout, tick, exited = false, today, blocked = false;
    function el(id) { return document.getElementById(id); }
    function text(id, value) { el(id).textContent = value; }
    function expand(on) {
        el('extra').className = on ? '' : 'off';
        el('more').setAttribute('aria-expanded', String(on));
        text('more', on ? 'Hide thought' : 'One more thought');
    }
    function show(problem) {
        var source = latest || backup, selection = source && C.pick(source, C.day(Date.now()));
        el('card').className = 'off';
        if (blocked) {
            ['date', 'headline', 'prompt', 'extra', 'credit'].forEach(function (name) { text(name, ''); });
            text('status', 'Content unavailable to refresh this card.');
            return;
        }
        if (!selection) { text('status', 'No card available. Check the date and retry.'); return; }
        var label = selection.local ? 'Today · Local rotation' : 'Today';
        if (problem) { label = problem + ' · ' + (selection.local ? 'Local rotation' : latest ? 'Last good card' : 'Bundled sample') + (selection.stale ? ' · Stale' : ''); }
        text('status', label);
        text('date', selection.card.date + ' · UTC+8');
        text('headline', selection.card.title);
        text('prompt', selection.card.prompt);
        text('extra', selection.card.extra);
        text('credit', source.credit + ' · ' + source.rights);
        expand(false);
        el('card').className = '';
    }
    function cancel() {
        var xhr = active;
        active = null;
        clearTimeout(timeout);
        if (xhr) { xhr.abort(); }
        el('retry-card').disabled = false;
    }
    function refresh() {
        if (exited) { return; }
        cancel();
        today = C.day(Date.now());
        if (navigator.onLine === false) { show('Offline'); return; }
        var xhr;
        function finish(problem) {
            if (exited || active !== xhr) { return; }
            active = null;
            clearTimeout(timeout);
            el('retry-card').disabled = false;
            show(problem);
        }
        text('status', 'Checking the daily card…');
        el('retry-card').disabled = true;
        try {
            xhr = new XMLHttpRequest();
            active = xhr;
            xhr.open('GET', '../../data/daily.json', true);
            xhr.onprogress = function (e) {
                if (active === xhr && e.loaded > C.limit) {
                    if (xhr.status === 401 || xhr.status === 403 ||
                            /^text\/html/i.test(xhr.getResponseHeader('Content-Type') || '')) {
                        latest = null;
                        blocked = true;
                    }
                    finish('Card too large');
                    xhr.abort();
                }
            };
            xhr.onload = function () {
                if (active !== xhr) { return; }
                var type = xhr.getResponseHeader('Content-Type') || '', candidate;
                if (xhr.status === 401 || xhr.status === 403 || /^text\/html/i.test(type) ||
                        /^\s*</.test(xhr.responseText)) {
                    latest = null;
                    blocked = true;
                    finish('Content unavailable');
                    return;
                }
                if (xhr.status !== 200) { finish('Service unavailable'); return; }
                try {
                    if (!/^application\/json(?:\s*;|$)/i.test(type)) { throw Error(); }
                    candidate = C.parse(xhr.responseText, C.day(Date.now()));
                    if ((latest || backup) && candidate.issued < (latest || backup).issued) { throw Error(); }
                    latest = candidate;
                    blocked = false;
                } catch (e) { finish('Invalid card'); return; }
                finish('');
            };
            xhr.onerror = function () { finish('Connection lost'); };
            timeout = setTimeout(function () { finish('Timed out'); xhr.abort(); }, 5000);
            xhr.send(null);
        } catch (e) { cancel(); show('Unavailable'); }
    }
    function checkDay() {
        if (exited || document.hidden) { return; }
        if (today !== C.day(Date.now())) { show('Updating'); refresh(); }
    }
    function pause() { clearInterval(tick); if (active) { cancel(); } }
    function resume() {
        if (exited) { return; }
        clearInterval(tick);
        if (!document.hidden) { tick = setInterval(checkDay, 15000); checkDay(); }
    }
    try { backup = C.parse(decodeURIComponent(el('card').getAttribute('data-copy')), C.day(Date.now())); }
    catch (ignore) { backup = null; }
    el('more').onclick = function () { expand(el('extra').className === 'off'); };
    el('retry-card').onclick = refresh;
    window.addEventListener('webtabexit', function () { exited = true; pause(); }, false);
    window.addEventListener('pagehide', pause, false);
    window.addEventListener('pageshow', resume, false);
    window.addEventListener('offline', function () { if (!exited) { cancel(); show('Offline'); } }, false);
    window.addEventListener('online', refresh, false);
    document.addEventListener('visibilitychange', resume, false);
    refresh();
    resume();
}(CardData));
