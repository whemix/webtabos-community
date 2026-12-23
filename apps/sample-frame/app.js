(function () {
    'use strict';
    var scenes = [
        ['morning', 'First light', 'A cream sailboat passes rose cliffs beneath a low sun.'],
        ['lagoon', 'Quiet water', 'A white sail crosses a jade lagoon between green hills.'],
        ['evening', 'Last crossing', 'Two birds glide over violet peaks and a boat at dusk.']
    ];
    var index = 0, playing = false, timer, exited = false, loading = false, deadline;
    var framed = false, hideTimer;
    function reveal() {
        if (!framed || exited) { return; }
        document.body.classList.remove('quiet');
        clearTimeout(hideTimer);
        hideTimer = setTimeout(function () {
            if (!exited && framed) { document.body.classList.add('quiet'); }
        }, 4000);
    }
    function setFrame(on) {
        framed = on;
        clearTimeout(hideTimer);
        document.body.classList.remove('quiet');
        document.body.classList[on ? 'add' : 'remove']('framed');
        el('frame').textContent = on ? 'Exit frame' : 'Picture frame';
        el('frame').setAttribute('aria-pressed', String(on));
        el('scene').setAttribute('preserveAspectRatio', on ? 'xMidYMid slice' : 'xMidYMid meet');
        if (on) { reveal(); } else { el('frame').focus(); }
    }
    el('frame').onclick = function () { setFrame(!framed); };
    el('wake').onclick = reveal;
    el('controls').addEventListener('click', reveal, false);
    document.addEventListener('keydown', function (event) {
        if (!framed || exited) { return; }
        if (event.keyCode === 27) { setFrame(false); }
        else { reveal(); }
    }, false);
    function el(id) { return document.getElementById(id); }
    function status(s) { el('status').textContent = s; }
    function pause() {
        playing = false;
        clearTimeout(timer);
        el('play').textContent = 'Play';
    }
    function schedule() {
        clearTimeout(timer);
        if (playing && !document.hidden && !loading) {
            timer = setTimeout(function () { move(1); }, 8000);
        }
    }
    function error() {
        if (exited) { return; }
        if (framed) { setFrame(false); }
        clearTimeout(deadline);
        loading = false;
        pause();
        el('scene').className = 'missing';
        el('again').className = '';
        status('Scene unavailable. Check your connection and retry.');
    }
    function move(delta) {
        if (exited) { return; }
        clearTimeout(timer);
        clearTimeout(deadline);
        index = (index + delta + scenes.length) % scenes.length;
        var item = scenes[index], bank = el('art-' + item[0]), img;
        var svg = bank && bank.querySelector('svg');
        el('again').className = 'off';
        el('caption').textContent = item[1];
        el('number').textContent = (index + 1) + ' / ' + scenes.length;
        if (svg && svg.namespaceURI === 'http://www.w3.org/2000/svg' && svg.querySelector('path')) {
            img = svg.cloneNode(true);
            img.id = 'scene';
            if (framed) { img.setAttribute('preserveAspectRatio', 'xMidYMid slice'); }
            img.setAttribute('role', 'img');
            img.setAttribute('aria-label', item[2]);
            el('mount').replaceChild(img, el('scene'));
            loading = false;
            status(playing ? 'Playing · 8 seconds per scene' : item[1]);
            schedule();
            return;
        }
        img = document.createElement('img');
        img.id = 'scene';
        img.alt = item[2];
        el('mount').replaceChild(img, el('scene'));
        if (navigator.onLine === false) { error(); return; }
        status('Loading…');
        loading = true;
        img.onload = function () {
            if (exited || img !== el('scene')) { return; }
            clearTimeout(deadline);
            loading = false;
            img.className = '';
            el('again').className = 'off';
            status(playing ? 'Playing · 8 seconds per scene' : item[1]);
            schedule();
        };
        img.onerror = function () { if (!exited && img === el('scene')) { error(); } };
        deadline = setTimeout(error, 8000);
        img.src = '../../scenes/' + item[0] + '.svg';
    }
    el('next').onclick = function () { pause(); move(1); };
    el('prev').onclick = function () { pause(); move(-1); };
    el('again').onclick = function () { move(0); };
    el('play').onclick = function () {
        if (playing) { pause(); status('Paused'); return; }
        playing = true;
        el('play').textContent = 'Pause';
        status('Playing · 8 seconds per scene');
        if (el('again').className !== 'off') { move(0); } else { schedule(); }
    };
    function stop() { if (!exited && playing) { pause(); status('Paused'); } }
    document.addEventListener('visibilitychange', function () { if (document.hidden) { stop(); } }, false);
    window.addEventListener('pagehide', stop, false);
    window.addEventListener('webtabexit', function () {
        pause(); clearTimeout(hideTimer); clearTimeout(deadline); exited = true;
    }, false);
    move(0);
}());
