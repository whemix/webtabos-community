(function (D) {
    'use strict';
    var solution = '123456456123234561561234345612612345';
    var layouts = [
        '120000000003030561060000045002600340',
        '020050006120230501000204340000000005',
        '100000006023204001001030000600610305',
        '103400006020204000060004005002600340',
        '000406450020204000000030305602010300',
        '003056000100200061500030040012600300'
    ];
    function make(n) {
        var mask = layouts[D.mod(n, 6)], clues = [], answer = [], i, r, c, j;
        var shift = D.mod(n + Math.floor(n / 6), 6);
        function number(d) { return d === '0' ? 0 : (Number(d) - 1 + shift) % 6 + 1; }
        for (i = 0; i < 36; i += 1) {
            r = Math.floor(i / 6); c = i % 6;
            if (D.mod(n, 4) >= 2) { r = 5 - r; }
            if (D.mod(n, 2)) { c = 5 - c; }
            j = 6 * r + c;
            clues.push(number(mask[j]));
            answer.push(number(solution[j]));
        }
        return {clues:clues, answer:answer};
    }
    function valid(p, a) {
        return Array.isArray(a) && a.length === 36 && a.every(function (v, i) {
            return typeof v === 'number' && v >= 0 && v <= 6 && v % 1 === 0 && (!p.clues[i] || p.clues[i] === v);
        });
    }
    function peer(i, j) {
        return Math.floor(i / 6) === Math.floor(j / 6) || i % 6 === j % 6 ||
            (Math.floor(i / 12) === Math.floor(j / 12) && Math.floor(i % 6 / 3) === Math.floor(j % 6 / 3));
    }
    function conflict(a, i) {
        return !!a[i] && a.some(function (v, j) { return i !== j && v === a[i] && peer(i, j); });
    }
    if (typeof module !== 'undefined') {
        module.exports = {make:make, valid:valid, conflict:conflict, layouts:layouts}; return;
    }
    var chosen = -1, act;
    var cells = D.controls('board', 36, function (i) {
        act(function (p) {
            if (p.clues[i]) { return {message:'That number is fixed.'}; }
            chosen = i;
            return {message:'Row ' + (Math.floor(i / 6) + 1) + ', column ' + (i % 6 + 1)};
        });
    });
    function enter(number) {
        act(function (p, a) {
            if (chosen < 0) { return {message:'Select a square first.'}; }
            a[chosen] = number;
            return {save:true};
        });
    }
    var digits = D.controls('numbers', 6, function (i) { enter(i + 1); });
    function draw(p, a, msg) {
        var solved = a.join('') === p.answer.join(''), bad = false;
        cells.forEach(function (b, i) {
            var duplicate = conflict(a, i), fixed = !!p.clues[i];
            bad = bad || duplicate;
            b.className = (fixed ? 'given' : 'open') + (chosen === i ? ' chosen' : '') + (duplicate ? ' error' : '');
            b.disabled = fixed || solved;
            b.textContent = a[i] || '';
            b.setAttribute('aria-pressed', String(chosen === i));
            b.setAttribute('aria-label', 'Row ' + (Math.floor(i / 6) + 1) + ', column ' + (i % 6 + 1) +
                ', ' + (a[i] || 'empty') + (fixed ? ', fixed' : '') + (duplicate ? ', duplicate' : ''));
        });
        digits.forEach(function (b, i) { b.textContent = i + 1; b.disabled = solved; });
        D.el('erase').disabled = solved;
        D.text('message', solved ? 'Solved! Every group has all six numbers.' :
            bad ? 'Duplicate numbers are underlined.' : msg || a.filter(function (v) { return !v; }).length + ' squares left');
    }
    act = D.game('mini-sudoku', {make:make, valid:valid, initial:function (p) { return p.clues.slice(); },
        start:function () { chosen = -1; }, draw:draw});
    D.el('erase').onclick = function () { enter(0); };
    D.el('check').onclick = function () {
        act(function (p, a) {
            var wrong = a.filter(function (v, i) { return v && v !== p.answer[i]; }).length;
            return {message:wrong ? 'Recheck ' + wrong + ' entries.' : 'Correct so far.'};
        });
    };
}(typeof Daily === 'undefined' ? require('../../daily') : Daily));
