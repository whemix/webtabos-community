var Daily = (function () {
    'use strict';
    function el(id) { return document.getElementById(id); }
    function text(id, s) { el(id).textContent = s; }
    function day(ms) { return Math.floor((ms + 28800000) / 86400000); }
    function mod(n, size) { return ((n % size) + size) % size; }
    function pad(n) { return (n < 10 ? '0' : '') + n; }
    function date(n) {
        var d = new Date(n * 86400000);
        return d.getUTCFullYear() + '-' + pad(d.getUTCMonth() + 1) + '-' + pad(d.getUTCDate());
    }
    function listen(fn, interval) {
        var timer, paused = false;
        function sync() {
            clearInterval(timer);
            if (!exited && !paused && !document.hidden) { fn(); timer = setInterval(fn, interval); }
        }
        var exited = false;
        window.addEventListener('webtabexit', function () { exited = true; clearInterval(timer); }, false);
        document.addEventListener('visibilitychange', sync, false);
        window.addEventListener('pageshow', function () { paused = false; sync(); }, false);
        window.addEventListener('pagehide', function () { paused = true; sync(); }, false);
        sync();
    }
    function store(key, valid, initial) {
        var locked = false, value = initial, raw;
        function warn() {
            locked = true;
            text('storage', 'Temporary only. Saved data may remain. Reset to retry storage.');
        }
        text('storage', '');
        try {
            raw = window.localStorage.getItem(key);
            if (raw !== null) {
                if (raw.length > 4096) { throw Error(); }
                raw = JSON.parse(raw);
                if (!raw || raw.v !== 1 || !valid(raw.data)) { throw Error(); }
                value = raw.data;
            }
        } catch (e) { warn(); }
        return {value:value, save:function (data, reset) {
            if (locked && !reset) { return; }
            try {
                if (reset) { window.localStorage.removeItem(key); }
                else { window.localStorage.setItem(key, JSON.stringify({v:1, data:data})); }
                locked = false;
                text('storage', '');
            } catch (e) { warn(); }
        }};
    }
    function game(id, options) {
        var current, state, record, puzzle;
        function refresh() {
            var n = day(Date.now()), previous = current;
            if (n === current) { return false; }
            current = n;
            puzzle = options.make(n);
            record = store('webtabos.community.v2.' + id + '.v1.' + mod(n, 7), function (data) {
                return data && typeof data.day === 'number' && Math.abs(data.day) < 100000000 &&
                    Math.floor(data.day) === data.day && mod(data.day, 7) === mod(n, 7) &&
                    options.valid(options.make(data.day), data.moves);
            }, null);
            state = record.value && record.value.day === n ? record.value.moves : options.initial(puzzle);
            text('day', date(n) + ' · Daily puzzle · UTC+8');
            el('confirm').className = 'off';
            options.start(puzzle);
            options.draw(puzzle, state, previous === undefined ? '' : 'A new day has begun.');
            return true;
        }
        function act(move) {
            if (refresh()) { return; }
            var result = move(puzzle, state);
            if (result.save) { record.save({day:current, moves:state}); }
            options.draw(puzzle, state, result.message || '');
        }
        el('reset').onclick = function () {
            if (refresh()) { return; }
            el('confirm').className = '';
            el('cancel').focus();
        };
        el('cancel').onclick = function () { el('confirm').className = 'off'; el('reset').focus(); };
        el('restart').onclick = function () {
            if (refresh()) { return; }
            state = options.initial(puzzle);
            record.save(null, true);
            el('confirm').className = 'off';
            options.start(puzzle);
            options.draw(puzzle, state, 'Started again.');
            el('reset').focus();
        };
        listen(refresh, 1000);
        return act;
    }
    function controls(parent, count, click) {
        var buttons = [], row;
        function add(i) {
            var b = document.createElement('button'), target = el(parent);
            if (count === 36) {
                if (i % 6 === 0) { row = target.insertRow(-1); }
                target = row.insertCell(-1);
            }
            b.onclick = function () { click(i); };
            target.appendChild(b);
            buttons.push(b);
        }
        while (buttons.length < count) { add(buttons.length); }
        return buttons;
    }
    return {el:el, text:text, day:day, mod:mod, pad:pad, date:date, store:store, listen:listen, game:game, controls:controls};
}());
if (typeof module !== 'undefined') { module.exports = Daily; }
