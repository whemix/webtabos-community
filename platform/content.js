(function (root) {
    'use strict';
    var limit = 8192;
    function fail() { throw Error('Invalid synthetic schedule'); }
    function date(day) { return new Date(day * 86400000).toISOString().slice(0, 10); }
    function number(s) {
        if (typeof s !== 'string' || !/^20[0-9]{2}-[0-9]{2}-[0-9]{2}$/.test(s)) { fail(); }
        var n = Date.UTC(+s.slice(0, 4), +s.slice(5, 7) - 1, +s.slice(8)) / 86400000;
        if (date(n) !== s) { fail(); }
        return n;
    }
    function day(ms) { return Math.floor((ms + 28800000) / 86400000); }
    function keys(obj, list) {
        if (!obj || typeof obj !== 'object' || Array.isArray(obj) ||
                Object.keys(obj).sort().join(',') !== list ||
                !list.split(',').every(function (name) { return Object.prototype.hasOwnProperty.call(obj, name); })) { fail(); }
    }
    function label(s, max) {
        if (typeof s !== 'string' || s.length > max || !s.trim() ||
                !/^[A-Za-z0-9 ,.!?'-]+$/.test(s) || /[a-z0-9]\.[a-z]/i.test(s)) { fail(); }
    }
    function parse(raw, today) {
        if (typeof raw !== 'string' || raw.length > limit || /[^\x20-\x7e\n]/.test(raw)) { fail(); }
        var data = JSON.parse(raw), first;
        keys(data, 'cards,credit,expires,issued,rights,schemaVersion,zone');
        if (data.schemaVersion !== 1 || data.zone !== 'UTC+8' || data.credit !== 'WebTabOS studio' ||
                data.rights !== 'Original synthetic sample' || !Array.isArray(data.cards) ||
                data.cards.length !== 14) { fail(); }
        first = number(data.issued);
        if (first > today || number(data.expires) !== first + 14) { fail(); }
        data.cards.forEach(function (c, i) {
            keys(c, 'date,extra,prompt,title');
            if (number(c.date) !== first + i) { fail(); }
            label(c.title, 42); label(c.prompt, 160); label(c.extra, 140);
        });
        // The generator writes a single canonical representation. Reject duplicate JSON keys.
        if (raw !== JSON.stringify(data) + '\n') { fail(); }
        return data;
    }
    function pick(data, today) {
        var index = today - number(data.issued);
        if (index < 0) { return null; }
        return {card:data.cards[Math.min(index, 13)], stale:index >= 14};
    }
    var api = {parse:parse, day:day, date:date, number:number, pick:pick, limit:limit};
    if (typeof module !== 'undefined') { module.exports = api; }
    else { root.CardData = api; }
}(this));
