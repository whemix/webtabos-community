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
    var rotation = [
    [
        "Paper boat",
        "Imagine floating a paper boat across the floor.",
        "Where would it dock?"
    ],
    [
        "Quiet map",
        "Draw a route through the room with your eyes.",
        "Where would you stop to rest?"
    ],
    [
        "Two notes",
        "Listen for a low sound and a higher one.",
        "Which lasts longer?"
    ],
    [
        "Pocket clock",
        "Think of a familiar sound that tells you the time.",
        "What comes just before it?"
    ],
    [
        "Outside in",
        "Choose a colour outdoors and find its nearest match inside.",
        "How do they differ?"
    ],
    [
        "Soft corners",
        "Find a corner softened by years of use.",
        "What has touched it most often?"
    ],
    [
        "Tiny stage",
        "Choose a shelf as the stage for a play.",
        "Which object gets the first line?"
    ],
    [
        "Invisible thread",
        "Connect three bright points with an imaginary thread.",
        "What shape appears?"
    ],
    [
        "A different seat",
        "Imagine the room from a spot near the floor.",
        "What disappears?"
    ],
    [
        "Water marks",
        "Trace a raindrop down an imaginary window.",
        "Where does it change direction?"
    ],
    [
        "One small sound",
        "Name a sound you usually tune out.",
        "What would you miss if it stopped?"
    ],
    [
        "An alphabet",
        "Look for the shape of a letter in a piece of furniture.",
        "Can you find its neighbour?"
    ],
    [
        "The last light",
        "Picture the last patch of sunlight before dusk.",
        "What would you place there?"
    ],
    [
        "Found rhythm",
        "Count the spaces between repeating shapes.",
        "Where does the pattern break?"
    ],
    [
        "A friendly sign",
        "Invent a welcoming sign with no words.",
        "Which colour would you use?"
    ],
    [
        "Window frame",
        "Choose a small rectangle of your view as a painting.",
        "Give it a short title."
    ],
    [
        "A pair",
        "Find two things that belong together.",
        "What could take the place of one?"
    ],
    [
        "Long journey",
        "Pick an object and imagine where its materials came from.",
        "How many hands helped make it?"
    ],
    [
        "Still water",
        "Imagine the ceiling reflected in a pool.",
        "What would a ripple change?"
    ],
    [
        "First thing",
        "Remember the first colour you noticed this morning.",
        "Where else can you see it?"
    ],
    [
        "Folded paths",
        "Imagine folding a familiar street in half.",
        "Which buildings would meet?"
    ]
];
    function local(dayNumber) {
        var row = rotation[(dayNumber - number('2027-01-05') + 210000) % rotation.length];
        return {date:date(dayNumber), title:row[0], prompt:row[1], extra:row[2]};
    }
    function pick(data, today) {
        var index = today - number(data.issued);
        if (index < 0) { return null; }
        return index < 14 ? {card:data.cards[index], stale:false} : {card:local(today), stale:false, local:true};
    }
    var api = {local:local, parse:parse, day:day, date:date, number:number, pick:pick, limit:limit};
    if (typeof module !== 'undefined') { module.exports = api; }
    else { root.CardData = api; }
}(this));
