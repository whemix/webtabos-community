(function () {
    'use strict';
    var index = 0, swatch = document.getElementById('swatch');
    function show(n) {
        index = n;
        swatch.className = ['sea', 'clay', 'pine'][index];
        swatch.textContent = ['Deep sea', 'Red clay', 'Shore pine'][index];
    }
    document.getElementById('next').onclick = function () { show((index + 1) % 3); };
    document.getElementById('reset').onclick = function () { show(0); };
}());
