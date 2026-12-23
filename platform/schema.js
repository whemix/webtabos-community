(function (root) {
    'use strict';
    var fields = 'category description entry icon id name requiresNetwork schemaVersion version';
    function validId(s) {
        return typeof s === 'string' && s.length <= 36 && /^[a-z][a-z0-9]*(-[a-z0-9]+)*$/.test(s);
    }
    function label(s, max) {
        return typeof s === 'string' && s.trim().length > 0 && s.length <= max && !/[<>\x00-\x1f]/.test(s);
    }
    function validate(m) {
        if (!m || typeof m !== 'object' || Object.keys(m).sort().join(' ') !== fields ||
                !fields.split(' ').every(function (key) { return Object.prototype.hasOwnProperty.call(m, key); })) {
            throw Error('Missing or unexpected manifest fields');
        }
        if (m.schemaVersion !== 1) { throw Error('Unsupported schemaVersion'); }
        if (!validId(m.id)) { throw Error('Invalid id'); }
        if (m.entry !== 'index.html') { throw Error('Invalid entry, expected index.html'); }
        if (!label(m.name, 36) || !label(m.description, 100)) { throw Error('Invalid name or description'); }
        if (typeof m.version !== 'string' || !/^\d{1,6}\.\d{1,6}\.\d{1,6}$/.test(m.version)) { throw Error('Invalid version'); }
        if (['palette', 'book', 'star', 'clock', 'grid', 'trail', 'frame'].indexOf(m.icon) < 0) { throw Error('Invalid icon'); }
        if (!validId(m.category)) { throw Error('Invalid category'); }
        if (typeof m.requiresNetwork !== 'boolean') { throw Error('Invalid requiresNetwork'); }
    }
    var api = { validId: validId, validate: validate };
    if (typeof module !== 'undefined' && module.exports) { module.exports = api; }
    else { root.WebTabSchema = api; }
}(this));
