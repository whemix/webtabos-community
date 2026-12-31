// Local, bounded still images. The page only renders image data URLs it creates.
var FramePhotos = (function () {
    'use strict';
    var limits = {count:8, bytes:4000000, pixels:5000000, side:4096, edge:1024, encoded:160000};
    function requireValid(test) { if (!test) { throw Error('Unsupported photo'); } }
    function orientation(view, p, end) {
        if (p + 14 > end || view.getUint32(p) !== 0x45786966 || view.getUint16(p + 4)) { return 1; }
        p += 6;
        var le = view.getUint16(p) === 0x4949, at, count, i, value;
        requireValid((le || view.getUint16(p) === 0x4d4d) && view.getUint16(p + 2, le) === 42);
        at = p + view.getUint32(p + 4, le);
        requireValid(at + 2 <= end);
        count = view.getUint16(at, le);
        at += 2;
        requireValid(at + count * 12 <= end);
        for (i = 0; i < count; i += 1, at += 12) {
            if (view.getUint16(at, le) === 274) {
                requireValid(view.getUint16(at + 2, le) === 3 && view.getUint32(at + 4, le) === 1);
                value = view.getUint16(at + 8, le);
                requireValid(value >= 1 && value <= 8);
                return value;
            }
        }
        return 1;
    }
    function inspect(buffer, type) {
        var v = new DataView(buffer), n = v.byteLength, w, h, i, mark, end, start, turn = 1, parts = [];
        requireValid(n >= 32 && n <= limits.bytes);
        if (v.getUint32(0) === 0x89504e47 && v.getUint32(4) === 0x0d0a1a0a) {
            requireValid(!type || type === 'image/png');
            requireValid(v.getUint32(8) === 13 && v.getUint32(12) === 0x49484452);
            w = v.getUint32(16); h = v.getUint32(20);
            for (i = 8; i + 12 <= n; i = end) {
                end = i + v.getUint32(i) + 12;
                mark = v.getUint32(i + 4);
                requireValid(end <= n && mark !== 0x6163544c && mark !== 0x65584966);
                if (mark === 0x49454e44) { break; }
            }
            requireValid(mark === 0x49454e44 && end === n);
            type = 'image/png';
            parts.push(buffer);
        } else {
            requireValid((!type || type === 'image/jpeg') && v.getUint16(0) === 0xffd8 && v.getUint16(n - 2) === 0xffd9);
            type = 'image/jpeg';
            parts.push(new Uint8Array(buffer, 0, 2));
            for (i = 2; i + 4 < n; i = end) {
                start = i;
                requireValid(v.getUint8(i) === 255 && parts.length < 512);
                while (v.getUint8(i) === 255) { i += 1; }
                mark = v.getUint8(i++);
                end = i + v.getUint16(i);
                requireValid(end <= n && end >= i + 2);
                if (mark === 218) { parts.push(new Uint8Array(buffer, start)); break; }
                if (mark === 192 || mark === 194) {
                    requireValid(!w && end >= i + 8);
                    h = v.getUint16(i + 3); w = v.getUint16(i + 5);
                }
                // Remove Exif before decode so Safari cannot rotate a second time.
                if (mark === 225) {
                    if (end >= i + 8 && v.getUint32(i + 2) === 0x45786966) { turn = orientation(v, i + 2, end); }
                }
                else { parts.push(new Uint8Array(buffer, start, end - start)); }
            }
            requireValid(mark === 218);
        }
        requireValid(w && h && w <= limits.side && h <= limits.side && w * h <= limits.pixels);
        return {width:w, height:h, turn:turn, blob:new Blob(parts, {type:type})};
    }
    function compress(image, info) {
        var canvas = document.createElement('canvas'), ctx, size, w, h, code, scale;
        requireValid(image.naturalWidth === info.width && image.naturalHeight === info.height);
        try {
            for (size = limits.edge; size >= 512; size -= 256) {
                scale = Math.min(1, size / Math.max(info.width, info.height));
                w = Math.max(1, Math.round(info.width * scale));
                h = Math.max(1, Math.round(info.height * scale));
                canvas.width = info.turn >= 5 ? h : w;
                canvas.height = info.turn >= 5 ? w : h;
                ctx = canvas.getContext('2d');
                ctx.fillStyle = '#ffffff';
                ctx.fillRect(0, 0, canvas.width, canvas.height);
                ctx.setTransform.apply(ctx, [
                    [1,0,0,1,0,0], [-1,0,0,1,w,0], [-1,0,0,-1,w,h], [1,0,0,-1,0,h],
                    [0,1,1,0,0,0], [0,1,-1,0,h,0], [0,-1,-1,0,h,w], [0,-1,1,0,0,w]
                ][info.turn - 1]);
                ctx.drawImage(image, 0, 0, w, h);
                code = canvas.toDataURL('image/jpeg', size === limits.edge ? 0.8 : 0.68);
                if (code.indexOf('data:image/jpeg;base64,') === 0 && code.length <= limits.encoded) {
                    return code.slice(23);
                }
            }
        } finally { canvas.width = canvas.height = 1; }
        return null;
    }
    function prepare(file, done) {
        var reader, image, ended = false, timer = setTimeout(finish, 15000);
        function finish(value) {
            if (ended) { return; }
            ended = true;
            clearTimeout(timer);
            if (reader && reader.readyState === 1) { reader.abort(); }
            if (image) { image.onload = image.onerror = null; }
            reader = image = null;
            done(value || null);
        }
        function fail() { finish(null); }
        try {
            requireValid(file.size && file.size <= limits.bytes);
            reader = new FileReader();
            reader.onerror = reader.onabort = fail;
            reader.onload = function () {
                if (ended) { return; }
                try {
                    var info = inspect(reader.result, file.type);
                    reader = new FileReader();
                    reader.onerror = reader.onabort = fail;
                    image = new Image();
                    image.onerror = fail;
                    image.onload = function () {
                        var value;
                        try { value = compress(image, info); } catch (ignore) {}
                        finish(value);
                    };
                    reader.onload = function () {
                        if (!ended) { image.src = reader.result; }
                    };
                    reader.readAsDataURL(info.blob);
                } catch (ignore) { fail(); }
            };
            reader.readAsArrayBuffer(file);
        } catch (ignore) { fail(); }
        return fail;
    }
    function source(code) {
        var raw = window.atob(code), bytes = new Uint8Array(raw.length), i, info;
        for (i = 0; i < raw.length; i += 1) { bytes[i] = raw.charCodeAt(i); }
        info = inspect(bytes.buffer, 'image/jpeg');
        requireValid(Math.max(info.width, info.height) <= limits.edge);
        return 'data:image/jpeg;base64,' + code;
    }
    function supported(input) {
        try {
            return !!(input.files && window.FileReader && FileReader.prototype.readAsArrayBuffer &&
                window.Blob && window.DataView && window.Uint8Array && window.atob &&
                FileReader.prototype.readAsDataURL && document.createElement('canvas').getContext('2d'));
        } catch (ignore) { return false; }
    }
    return {limits:limits, prepare:prepare, supported:supported, source:source};
}());
