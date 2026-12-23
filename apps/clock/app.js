(function (D) {
    'use strict';
    var months = 'January February March April May June July August September October November December'.split(' ');
    function format(date, twelve) {
        var h = date.getHours();
        return (twelve ? h % 12 || 12 : D.pad(h)) + ':' + D.pad(date.getMinutes()) +
            (twelve ? (h < 12 ? ' AM' : ' PM') : '');
    }
    function calendar(date) {
        var year = date.getFullYear(), month = date.getMonth();
        return {offset:(new Date(year, month, 1).getDay() + 6) % 7, days:new Date(year, month + 1, 0).getDate()};
    }
    if (typeof module !== 'undefined') { module.exports = {format:format, calendar:calendar}; return; }
    var pref = D.store('webtabos.community.v2.clock.v1', function (v) { return typeof v === 'boolean'; }, false);
    var twelve = pref.value, lastDay, lastTime;
    function tick() {
        var now = new Date(), time = format(now, twelve), cal = D.el('calendar'), row, cell, info, i;
        if (time !== lastTime) { D.text('time', time); lastTime = time; }
        if (now.toDateString() === lastDay) { return; }
        lastDay = now.toDateString();
        D.text('day', 'Device local time');
        D.text('date', 'Sunday Monday Tuesday Wednesday Thursday Friday Saturday'.split(' ')[now.getDay()] +
            ', ' + now.getDate() + ' ' + months[now.getMonth()]);
        D.text('month', months[now.getMonth()] + ' ' + now.getFullYear());
        info = calendar(now);
        cal.textContent = '';
        for (i = 0; i < info.offset + info.days; i += 1) {
            if (i % 7 === 0) { row = cal.insertRow(-1); }
            cell = row.insertCell(-1);
            if (i >= info.offset) { cell.textContent = i - info.offset + 1; }
            if (i - info.offset + 1 === now.getDate()) {
                cell.className = 'today';
                cell.setAttribute('aria-label', 'Today, ' + now.getDate());
            }
        }
    }
    function label() { D.text('format', twelve ? 'Use 24 hours' : 'Use 12 hours'); }
    D.el('format').onclick = function () { twelve = !twelve; pref.save(twelve); label(); tick(); };
    D.el('reset').onclick = function () { twelve = false; pref.save(false, true); label(); tick(); };
    label();
    D.listen(tick, 1000);
}(typeof Daily === 'undefined' ? require('../../daily') : Daily));
