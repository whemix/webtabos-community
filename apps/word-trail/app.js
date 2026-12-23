(function (D) {
    'use strict';
    var packs = ['KITE WIND BLUE', 'FROG POND REED', 'SHIP SAIL PORT', 'PEAR PLUM LIME',
        'RAIN BOOT COAT', 'BEAR WOLF DEER', 'STAR MOON DUSK', 'SAND SURF FOAM',
        'GOLD JADE RUBY', 'FORK BOWL SOUP', 'BARK LEAF ROOT', 'BASS DRUM SONG'];
    function make(n) {
        var words = packs[D.mod(n, packs.length)].split(' '), letters = [], i;
        var seed = D.mod(n, 65521) + 1;
        function pick(max) { seed = (seed * 251 + 17) % 65521; return seed % max; }
        for (i = 0; i < 36; i += 1) { letters.push(String.fromCharCode(65 + pick(26))); }
        var paths = [[0,7,14,21], [6,12,18,24], [32,33,34,35]];
        function transform(k) {
            var x = k % 6, y = Math.floor(k / 6), t;
            if (D.mod(n, 2)) { t = x; x = y; y = t; }
            if (D.mod(n, 4) >= 2) { x = 5 - x; }
            if (D.mod(n, 8) >= 4) { y = 5 - y; }
            return 6 * y + x;
        }
        var offset = pick(3);
        words.forEach(function (w, j) {
            var path = paths[(j + offset) % 3];
            if (pick(2)) { path.reverse(); }
            path.forEach(function (k, index) { letters[transform(k)] = w[index]; });
        });
        return {words:words, letters:letters};
    }
    function line(a, b) {
        var x = b % 6 - a % 6, y = Math.floor(b / 6) - Math.floor(a / 6), step = (x + 6 * y) / 3;
        if ((!x && !y) || (x && Math.abs(x) !== 3) || (y && Math.abs(y) !== 3)) { return []; }
        return [a, a + step, a + step * 2, b];
    }
    function match(p, path) {
        var word = path.map(function (k) { return p.letters[k]; }).join('');
        return Math.max(p.words.indexOf(word), p.words.indexOf(word.split('').reverse().join('')));
    }
    function valid(p, moves) {
        var seen = [];
        return Array.isArray(moves) && moves.length <= 3 && moves.every(function (pair) {
            if (!Array.isArray(pair) || pair.length !== 2 || !pair.every(function (n) {
                return typeof n === 'number' && n % 1 === 0 && n >= 0 && n < 36;
            })) { return false; }
            var index = match(p, line(pair[0], pair[1]));
            if (index < 0 || seen.indexOf(index) !== -1) { return false; }
            seen.push(index); return true;
        });
    }
    if (typeof module !== 'undefined') {
        module.exports = {make:make, line:line, match:match, valid:valid, packs:packs}; return;
    }
    var first = -1, act, cells = D.controls('board', 36, function (i) {
        act(function (p, moves) {
            if (first < 0) { first = i; return {message:'Now tap the other end.'}; }
            var pair = [first, i], index = match(p, line(first, i));
            first = -1;
            if (index < 0) { return {message:'No match. Try another line.'}; }
            if (!valid(p, moves.concat([pair]))) { return {message:'Already found.'}; }
            moves.push(pair);
            return {save:true, message:'Found ' + p.words[index] + '!'};
        });
    });
    function draw(p, moves, msg) {
        var used = [], found = [];
        moves.forEach(function (pair) {
            var path = line(pair[0], pair[1]);
            used = used.concat(path);
            found.push(match(p, path));
        });
        D.text('words', '');
        p.words.forEach(function (w, i) {
            var li = document.createElement('li');
            li.textContent = w + (found.indexOf(i) >= 0 ? ' · found' : '');
            D.el('words').appendChild(li);
        });
        cells.forEach(function (b, i) {
            b.textContent = p.letters[i];
            b.disabled = moves.length === 3;
            b.className = first === i ? 'chosen' : used.indexOf(i) >= 0 ? 'found' : '';
            b.setAttribute('aria-pressed', String(first === i));
            b.setAttribute('aria-label', p.letters[i] + ', row ' + (Math.floor(i / 6) + 1) + ', column ' + (i % 6 + 1));
        });
        D.text('message', moves.length === 3 ? 'All three words found!' : msg || moves.length + ' of 3 found');
    }
    act = D.game('word-trail', {make:make, valid:valid, initial:function () { return []; },
        start:function () { first = -1; }, draw:draw});
}(typeof Daily === 'undefined' ? require('../../daily') : Daily));
