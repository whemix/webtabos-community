(function () {
    'use strict';
    var root = document.documentElement, key = 'webtabos.site.theme.v1';
    var choice, media, button, dark;
    function read() {
        var value;
        try { value = window.localStorage.getItem(key); } catch (ignore) { return; }
        choice = value === 'dark' || value === 'light' ? value : null;
    }
    function paint() {
        dark = choice ? choice === 'dark' : !!(media && media.matches);
        root.setAttribute('data-theme', dark ? 'dark' : 'light');
        if (button) { button.setAttribute('aria-pressed', String(dark)); }
    }
    try { media = window.matchMedia('(prefers-color-scheme: dark)'); } catch (ignore) {}
    read();
    paint();
    document.addEventListener('DOMContentLoaded', function () {
        button = document.getElementById('theme');
        if (!button) { return; }
        paint();
        button.onclick = function () {
            choice = dark ? 'light' : 'dark';
            paint();
            try { window.localStorage.setItem(key, choice); } catch (ignore) {}
        };
        button.removeAttribute('hidden');
    }, false);
    if (media && media.addEventListener) { media.addEventListener('change', paint); }
    else if (media && media.addListener) { media.addListener(paint); }
    window.addEventListener('storage', function (event) {
        if (event.key === key || !event.key) { read(); paint(); }
    }, false);
    window.addEventListener('pageshow', function (event) {
        if (event.persisted) { read(); paint(); }
    }, false);
}());
