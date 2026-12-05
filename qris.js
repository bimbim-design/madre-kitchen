/* QRIS helper Madre Kitchen
   - dynamic(payload, amount): ubah QRIS statis jadi QRIS dengan nominal terkunci
   - svg(text): gambar QR sebagai <svg>
   - png(text, px): gambar QR sebagai data URL PNG (buat tombol simpan)
   Butuh qr.js (window.MadreQR) dimuat lebih dulu. */
(function () {
  function crc16(str) {
    var crc = 0xFFFF;
    for (var i = 0; i < str.length; i++) {
      crc ^= str.charCodeAt(i) << 8;
      for (var b = 0; b < 8; b++) crc = (crc & 0x8000) ? ((crc << 1) ^ 0x1021) & 0xFFFF : (crc << 1) & 0xFFFF;
    }
    return ("0000" + crc.toString(16).toUpperCase()).slice(-4);
  }
  function valid(payload) {
    return typeof payload === "string" && payload.length > 20 && /6304[0-9A-F]{4}$/.test(payload) &&
      crc16(payload.slice(0, -4)) === payload.slice(-4);
  }
  function dynamic(payload, amount) {
    var amt = String(Math.round(Number(amount) || 0));
    if (!valid(payload) || amt === "0") return payload;
    var body = payload.slice(0, -8);                 // buang tag 63 (CRC)
    body = body.replace("010211", "010212");          // statis -> dinamis
    body = body.replace(/54\d{2}[\d.]+(?=5802)/, ""); // buang nominal lama kalau ada
    var k = body.indexOf("5802ID");
    if (k < 0) return payload;
    var tag54 = "54" + ("0" + amt.length).slice(-2) + amt;
    body = body.slice(0, k) + tag54 + body.slice(k) + "6304";
    return body + crc16(body);
  }
  function cells(text) { return window.MadreQR(text, "M"); }
  function svg(text, label) {
    var m = cells(text), n = m.length, q = 4, size = n + q * 2, d = "";
    for (var r = 0; r < n; r++) for (var c = 0; c < n; c++) if (m[r][c]) d += "M" + (c + q) + " " + (r + q) + "h1v1h-1z";
    return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + size + " " + size + '" shape-rendering="crispEdges" role="img" aria-label="' + (label || "QRIS") + '"><rect width="100%" height="100%" fill="#fff"/><path d="' + d + '" fill="#000"/></svg>';
  }
  function png(text, px) {
    var m = cells(text), n = m.length, q = 4, size = n + q * 2, s = Math.max(4, Math.floor((px || 800) / size));
    var cv = document.createElement("canvas"); cv.width = cv.height = size * s;
    var g = cv.getContext("2d"); g.fillStyle = "#fff"; g.fillRect(0, 0, cv.width, cv.height); g.fillStyle = "#000";
    for (var r = 0; r < n; r++) for (var c = 0; c < n; c++) if (m[r][c]) g.fillRect((c + q) * s, (r + q) * s, s, s);
    return cv.toDataURL("image/png");
  }
  window.MadreQRIS = { crc16: crc16, valid: valid, dynamic: dynamic, svg: svg, png: png };
})();
