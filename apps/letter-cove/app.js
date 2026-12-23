(function (D) {
    'use strict';
    var bank = [
        ['SHELL','A snail carries one on its back'], ['REEFS','Coral gardens below the waves'],
        ['CANOE','A narrow boat propelled by paddles'], ['TIDAL','Describes a pool left by the ebb'],
        ['CRANE','A tall bird or a lifting machine'], ['BLOOM','What a flower does as it opens'],
        ['FERRY','A boat on a regular crossing'], ['CLOUD','A floating collection of water droplets'],
        ['MANGO','A tropical fruit with one large flat stone'], ['PEARL','A lustrous treasure from an oyster'],
        ['CABIN','A small room aboard a ship'], ['OTTER','A playful swimmer that may crack shells with rocks'],
        ['DRIFT','Move along with the current'], ['PAPER','Fold this sheet into a little boat'],
        ['BEACH','A sandy stretch beside the sea'], ['OLIVE','A small fruit pressed for oil'],
        ['CLIFF','A steep rock face above the sea'], ['SHORE','Where land meets water'],
        ['TOWER','A tall structure like a lighthouse'], ['BREAD','A loaf baked from dough'],
        ['EGRET','A white relative of the heron'], ['WHEEL','Turn this to steer a ship'],
        ['KAYAK','A low boat with a double-ended paddle'], ['STORM','Rough weather with strong winds'],
        ['APPLE','A crisp fruit with a core'], ['BRUSH','An artist dips this into paint'],
        ['WAVES','They break in rows on the sand'], ['TRAIL','A path through the woods'],
        ['HERON','A long-legged bird that waits for fish'], ['LEMON','A sour yellow citrus fruit'],
        ['CREEK','A small stream'], ['DUNES','Wind-shaped hills of sand']
    ];
    function make(n) {
        var pair = bank[D.mod(n, bank.length)], rack = pair[0].split(''), i, j, swap, seed = D.mod(n, 65521) + 1;
        function pick(limit) { seed = (seed * 251 + 17) % 65521; return seed % limit; }
        for (i = pick(26); rack.length < 7; i = (i + 1) % 26) {
            if (rack.indexOf(String.fromCharCode(i + 65)) < 0) { rack.push(String.fromCharCode(i + 65)); }
        }
        for (i = 6; i > 0; i -= 1) {
            j = pick(i + 1); swap = rack[i]; rack[i] = rack[j]; rack[j] = swap;
        }
        if (rack.join('').indexOf(pair[0]) >= 0) { rack.reverse(); }
        return {answer:pair[0], clue:pair[1], rack:rack};
    }
    function score(answer, guess) {
        var pool = answer.split(''), exact = 0, near = 0, i, at;
        for (i = 0; i < 5; i += 1) {
            if (answer[i] === guess[i]) { exact += 1; pool[i] = ''; }
        }
        for (i = 0; i < 5; i += 1) {
            at = pool.indexOf(guess[i]);
            if (answer[i] !== guess[i] && at >= 0) { near += 1; pool[at] = ''; }
        }
        return [exact, near];
    }
    function valid(p, moves) {
        return Array.isArray(moves) && moves.length <= 4 && moves.every(function (word, i) {
            var pool = p.rack.slice();
            return typeof word === 'string' && /^[A-Z]{5}$/.test(word) && moves.indexOf(word) === i &&
                (word !== p.answer || i === moves.length - 1) && word.split('').every(function (c) {
                    var at = pool.indexOf(c);
                    if (at < 0) { return false; }
                    pool.splice(at, 1); return true;
                });
        });
    }
    if (typeof module !== 'undefined') { module.exports = {bank:bank, make:make, score:score, valid:valid}; return; }
    var draft = [], act, buttons = D.controls('rack', 7, function (i) {
        act(function () { if (draft.length < 5 && draft.indexOf(i) < 0) { draft.push(i); } return {}; });
    });
    function word(p) { return draft.map(function (i) { return p.rack[i]; }).join(''); }
    function draw(p, moves, msg) {
        var win = moves.indexOf(p.answer) >= 0, end = win || moves.length === 4;
        D.text('clue', p.clue);
        D.text('guess', (end ? p.answer : (word(p) + '_____').slice(0, 5)).split('').join(' '));
        buttons.forEach(function (b, i) {
            b.textContent = p.rack[i];
            b.disabled = end || draft.length >= 5 || draft.indexOf(i) >= 0;
        });
        D.el('submit').disabled = end;
        D.el('undo').disabled = end || !draft.length;
        D.text('history', '');
        moves.forEach(function (w) {
            var li = document.createElement('li'), result = score(p.answer, w);
            li.textContent = w + ' · ' + result[0] + ' anchored · ' + result[1] + ' adrift';
            D.el('history').appendChild(li);
        });
        D.text('message', win ? 'Solved in ' + moves.length + ' of 4!' : end ? 'The answer was ' + p.answer + '.' :
            msg || 'Attempt ' + (moves.length + 1) + ' of 4');
    }
    act = D.game('letter-cove', {make:make, valid:valid, initial:function () { return []; },
        start:function () { draft = []; }, draw:draw});
    D.el('undo').onclick = function () { act(function () { draft.pop(); return {}; }); };
    D.el('submit').onclick = function () {
        act(function (p, moves) {
            var guess = word(p);
            if (guess.length !== 5) { return {message:'Pick five letters first.'}; }
            if (moves.indexOf(guess) !== -1) { return {message:'Already tried. Undo a letter.'}; }
            moves.push(guess);
            draft = [];
            return {save:true};
        });
    };
}(typeof Daily === 'undefined' ? require('../../daily') : Daily));
