(function () {
    'use strict';
    function el(id) { return document.getElementById(id); }
    var input = el('topic'), topics = document.querySelectorAll('[data-topic]');
    var enabled = false, left = 0, pending = false, replyTimer, timeout;
    var tips = {
        calendar: 'Tap the time on Home to open Calendar. Choose 12 or 24 hours and a colour for both screens.',
        puzzles: 'In Mini Sudoku, look for a row with just one space. Which of the six numbers is missing?',
        photos: 'Open Coastlines online. Play the illustrated scenes offline while the page stays open. This edition has no photo picker.'
    };
    function controls() {
        var blocked = !enabled || pending || !left, i;
        input.disabled = el('ask').disabled = blocked;
        for (i = 0; i < topics.length; i += 1) { topics[i].disabled = blocked; }
        el('cancel').className = pending ? '' : 'off';
        el('remaining').textContent = enabled ? (left ? left + ' of 5 tips available' : 'Limit reached. Reset to start again.') : '';
    }
    function finish(message) {
        clearTimeout(replyTimer);
        clearTimeout(timeout);
        pending = false;
        input.value = '';
        el('reply').textContent = message;
        controls();
        if (enabled && document.activeElement === document.body) { el(pending ? 'cancel' : (left ? 'ask' : 'stop')).focus(); }
    }
    function reset() {
        if (!el("tools")) { return; }
        enabled = false;
        left = 0;
        el('tools').className = 'off';
        el('enable').className = '';
        finish('Off. Enable to try five tips.');
    }
    function ask() {
        if (!enabled || pending || !left) { return; }
        var word = input.value.toLowerCase().trim();
        input.value = '';
        if (!Object.prototype.hasOwnProperty.call(tips, word)) {
            finish('Choose Calendar, Puzzles or Photos.');
            return;
        }
        pending = true;
        controls();
        if (enabled && document.activeElement === document.body) { el(pending ? 'cancel' : (left ? 'ask' : 'stop')).focus(); }
        el('reply').textContent = 'Preparing a local tip…';
        var deadline = Date.now() + 4000;
        function expired() { finish('Timed out. Choose a topic to retry.'); }
        timeout = setTimeout(expired, 4000);
        replyTimer = setTimeout(function () {
            if (Date.now() >= deadline) { expired(); return; }
            left -= 1;
            finish(tips[word]);
        }, 700);
    }
    el('enable').onclick = function () {
        if (enabled) { return; }
        enabled = true;
        left = 5;
        el('enable').className = 'off';
        el('tools').className = '';
        finish('Ready. Choose a topic.');
        topics[0].focus();
    };
    for (var i = 0; i < topics.length; i += 1) {
        topics[i].onclick = function () { input.value = this.getAttribute('data-topic'); ask(); };
    }
    input.onkeydown = function (event) { if (event.keyCode === 13) { event.preventDefault(); ask(); } };
    el('ask').onclick = ask;
    el('cancel').onclick = function () { finish('Cancelled. Choose a topic to retry.'); topics[0].focus(); };
    el('stop').onclick = function () { reset(); el('enable').focus(); };
    window.addEventListener('webtabexit', reset, false);
    window.addEventListener('pagehide', reset, false);
    window.addEventListener('pageshow', reset, false);
    reset();
}());
