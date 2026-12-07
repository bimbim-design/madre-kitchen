/**
 * Madre Kitchen — API stok & pesanan (Google Apps Script)
 * ------------------------------------------------------------
 * Pasang di Google Sheet: Extensions → Apps Script → tempel file ini.
 * PIN admin disimpan di Project Settings → Script properties → ADMIN_PIN
 * (bukan di kode, jadi tidak bocor ke website).
 *
 * Setelah file ini diganti: Deploy → Manage deployments → pensil →
 * Version: New version → Deploy. URL web app tetap sama.
 *
 * GET  <url>                         → stok (publik): { ok, stock, updated }
 * POST <url> body text/plain JSON:
 *   { action:"order", order:{…} }                 → catat pesanan dari website (publik, dibatasi)
 *   { pin, updates:[{id,name,status}] }           → simpan stok (PIN)
 *   { pin, check:true }                           → cek PIN
 *   { pin, action:"orders" }                      → daftar pesanan (PIN)
 *   { pin, action:"saveOrder", order:{…} }        → simpan/ubah pesanan dari admin (PIN)
 *   { pin, action:"updateOrder", kode, fields:{…}}→ ubah status pesanan (PIN)
 *   { pin, action:"deleteOrder", kode }           → hapus pesanan (PIN)
 */

const SHEET_NAME = "Stok";
const ORDER_SHEET = "Pesanan";
const VALID = ["ready", "po", "habis"];
const PAY = ["Belum bayar", "Klaim QRIS", "DP", "Lunas"];
const STAGE = ["Baru", "Diproses", "Siap", "Selesai", "Batal"];
const MAX_FAIL = 5;            // salah PIN maksimal 5x ...
const LOCK_SECONDS = 600;      // ... lalu dikunci 10 menit
const ORDER_LIMIT = 60;        // maksimal pesanan web per 10 menit (anti-spam)
const ORDER_COLS = ["kode", "waktu", "sumber", "nama", "wa", "cara_terima", "alamat", "items", "items_json",
  "subtotal", "ongkir", "diskon", "total", "dp", "status_bayar", "status_pesanan", "metode_bayar", "catatan", "diubah"];

/* ---------- util ---------- */
function json_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}
function now_() { return Utilities.formatDate(new Date(), "Asia/Jakarta", "yyyy-MM-dd HH:mm"); }
function txt_(v, max) { return String(v == null ? "" : v).replace(/[\u0000-\u001f]/g, " ").trim().slice(0, max || 200); }
function num_(v) { const n = Math.round(Number(v) || 0); return n < 0 ? 0 : Math.min(n, 100000000); }
// cegah formula injection di Sheets (=, +, -, @ di awal teks)
function safe_(s) { s = String(s); return /^[=+\-@]/.test(s) ? "'" + s : s; }
function asText_(s) { return "'" + s; } // paksa disimpan sebagai teks

/* ---------- stok ---------- */
function sheet_() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sh = ss.getSheetByName(SHEET_NAME);
  if (!sh) {
    sh = ss.insertSheet(SHEET_NAME);
    sh.getRange(1, 1, 1, 4).setValues([["id", "nama", "status", "diubah"]]).setFontWeight("bold");
    sh.setFrozenRows(1);
  }
  return sh;
}
function read_() {
  const sh = sheet_();
  const rows = sh.getLastRow() > 1 ? sh.getRange(2, 1, sh.getLastRow() - 1, 4).getValues() : [];
  const stock = {};
  let updated = "";
  rows.forEach(r => {
    const id = String(r[0]).trim(), st = String(r[2]).trim().toLowerCase();
    if (id && VALID.indexOf(st) >= 0) stock[id] = st;
    if (r[3] && String(r[3]) > updated) updated = String(r[3]);
  });
  return { stock, updated };
}
function saveStock_(updates) {
  const sh = sheet_();
  const last = sh.getLastRow();
  const ids = last > 1 ? sh.getRange(2, 1, last - 1, 1).getValues().map(r => String(r[0]).trim()) : [];
  const now = asText_(now_());
  let changed = 0;
  (Array.isArray(updates) ? updates : []).forEach(u => {
    const id = txt_(u.id, 80);
    const st = String(u.status || "").toLowerCase();
    if (!id || VALID.indexOf(st) < 0) return;
    const name = safe_(txt_(u.name, 120));
    const i = ids.indexOf(id);
    if (i >= 0) {
      const row = i + 2;
      if (String(sh.getRange(row, 3).getValue()).toLowerCase() !== st) {
        sh.getRange(row, 2, 1, 3).setValues([[name || sh.getRange(row, 2).getValue(), st, now]]);
        changed++;
      }
    } else {
      sh.appendRow([id, name, st, now]);
      ids.push(id);
      changed++;
    }
  });
  return changed;
}

/* ---------- pesanan ---------- */
function orderSheet_() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sh = ss.getSheetByName(ORDER_SHEET);
  if (!sh) {
    sh = ss.insertSheet(ORDER_SHEET);
    sh.getRange(1, 1, 1, ORDER_COLS.length).setValues([ORDER_COLS]).setFontWeight("bold");
    sh.setFrozenRows(1);
  }
  return sh;
}
function cleanItems_(items) {
  return (Array.isArray(items) ? items : []).slice(0, 40).map(it => ({
    id: txt_(it.id, 80), name: txt_(it.name, 120), variant: txt_(it.variant, 60),
    qty: Math.max(1, Math.min(999, num_(it.qty))), price: num_(it.price), status: txt_(it.status, 10)
  })).filter(it => it.name);
}
function itemsText_(items) {
  return items.map(it => it.qty + "x " + it.name + (it.variant ? " (" + it.variant + ")" : "")).join("; ");
}
function findRow_(sh, kode) {
  const last = sh.getLastRow();
  if (last < 2 || !kode) return -1;
  const codes = sh.getRange(2, 1, last - 1, 1).getValues().map(r => String(r[0]).trim());
  const i = codes.indexOf(kode);
  return i < 0 ? -1 : i + 2;
}
function rowToObj_(r) {
  const o = {};
  ORDER_COLS.forEach((c, i) => o[c] = r[i] instanceof Date ? Utilities.formatDate(r[i], "Asia/Jakarta", "yyyy-MM-dd HH:mm") : r[i]);
  try { o.items_json = JSON.parse(o.items_json || "[]"); } catch (e) { o.items_json = []; }
  return o;
}
// tulis satu pesanan (baru, atau timpa baris lama dengan kode yang sama)
function writeOrder_(o, source) {
  const sh = orderSheet_();
  const kode = txt_(o.kode, 40);
  if (!/^[A-Za-z0-9-]{4,40}$/.test(kode)) return { ok: false, error: "Kode pesanan tidak valid" };
  const items = cleanItems_(o.items);
  if (!items.length) return { ok: false, error: "Pesanan kosong" };
  const subtotal = items.reduce((t, it) => t + it.price * it.qty, 0);
  const ongkir = num_(o.ongkir), diskon = num_(o.diskon);
  const total = Math.max(0, subtotal + ongkir - diskon);
  const row = findRow_(sh, kode);
  const prev = row > 0 ? rowToObj_(sh.getRange(row, 1, 1, ORDER_COLS.length).getValues()[0]) : null;
  const pay = PAY.indexOf(o.status_bayar) >= 0 ? o.status_bayar : (prev ? prev.status_bayar : "Belum bayar");
  const stage = STAGE.indexOf(o.status_pesanan) >= 0 ? o.status_pesanan : (prev ? prev.status_pesanan : "Baru");
  const values = [
    asText_(kode),
    asText_(prev ? prev.waktu : now_()),
    prev ? prev.sumber : source,
    safe_(txt_(o.nama, 80)),
    asText_(txt_(o.wa, 30)),
    o.cara_terima === "kurir" ? "kurir" : "pickup",
    safe_(txt_(o.alamat, 300)),
    safe_(itemsText_(items)),
    JSON.stringify(items),
    subtotal, ongkir, diskon, total, num_(o.dp),
    pay, stage,
    ["qris", "transfer"].indexOf(o.metode_bayar) >= 0 ? o.metode_bayar : (prev ? prev.metode_bayar : "nanti"),
    safe_(txt_(o.catatan, 300)),
    asText_(now_())
  ];
  if (row > 0) sh.getRange(row, 1, 1, values.length).setValues([values]);
  else sh.appendRow(values);
  return { ok: true, kode, total };
}

/* ---------- endpoints ---------- */
function doGet() {
  try {
    const d = read_();
    return json_({ ok: true, stock: d.stock, updated: d.updated });
  } catch (err) {
    return json_({ ok: false, error: "Gagal membaca sheet" });
  }
}

function doPost(e) {
  let body;
  try { body = JSON.parse(e.postData.contents); } catch (err) { return json_({ ok: false, error: "Format data salah" }); }
  const cache = CacheService.getScriptCache();
  const lock = LockService.getScriptLock();

  // 1) Pesanan dari website (tanpa PIN, dibatasi)
  if (body.action === "order") {
    if (body.hp) return json_({ ok: true });                       // honeypot: bot mengisi field tersembunyi
    const count = Number(cache.get("orders10m") || 0);
    if (count >= ORDER_LIMIT) return json_({ ok: false, error: "Sedang ramai, coba lagi sebentar" });
    cache.put("orders10m", String(count + 1), 600);
    const o = body.order || {};
    lock.waitLock(10000);
    try {
      const sh = orderSheet_();
      const row = findRow_(sh, txt_(o.kode, 40));
      // pesanan yang sudah disentuh admin tidak boleh ditimpa dari website
      if (row > 0) {
        const prev = rowToObj_(sh.getRange(row, 1, 1, ORDER_COLS.length).getValues()[0]);
        if (prev.sumber !== "web" || prev.status_pesanan !== "Baru") return json_({ ok: true, kode: prev.kode });
      }
      return json_(writeOrder_({
        kode: o.kode, nama: o.nama, wa: o.wa, cara_terima: o.cara_terima, alamat: o.alamat, catatan: o.catatan,
        items: o.items, metode_bayar: o.metode_bayar === "qris" ? "qris" : "nanti",
        status_bayar: o.metode_bayar === "qris" ? "Klaim QRIS" : "Belum bayar", status_pesanan: "Baru"
      }, "web"));
    } finally { lock.releaseLock(); }
  }

  // 2) Semua aksi lain wajib PIN
  const fails = Number(cache.get("fails") || 0);
  if (fails >= MAX_FAIL) return json_({ ok: false, error: "Terlalu banyak PIN salah. Coba lagi 10 menit lagi." });
  const pin = PropertiesService.getScriptProperties().getProperty("ADMIN_PIN");
  if (!pin) return json_({ ok: false, error: "ADMIN_PIN belum diatur di Script properties" });
  if (String(body.pin || "") !== String(pin)) {
    cache.put("fails", String(fails + 1), LOCK_SECONDS);
    return json_({ ok: false, error: "PIN salah" });
  }
  cache.remove("fails");

  if (body.check) return json_({ ok: true });

  if (body.action === "orders") {
    const sh = orderSheet_();
    const last = sh.getLastRow();
    const n = Math.min(Math.max(1, num_(body.limit) || 500), 2000);
    const start = Math.max(2, last - n + 1);
    const rows = last >= 2 ? sh.getRange(start, 1, last - start + 1, ORDER_COLS.length).getValues() : [];
    return json_({ ok: true, orders: rows.map(rowToObj_).reverse() });
  }

  lock.waitLock(10000);
  try {
    if (body.action === "saveOrder") {
      return json_(writeOrder_(body.order || {}, "admin"));
    }
    if (body.action === "updateOrder") {
      const sh = orderSheet_();
      const row = findRow_(sh, txt_(body.kode, 40));
      if (row < 0) return json_({ ok: false, error: "Pesanan tidak ditemukan" });
      const f = body.fields || {};
      const col = c => ORDER_COLS.indexOf(c) + 1;
      if (PAY.indexOf(f.status_bayar) >= 0) sh.getRange(row, col("status_bayar")).setValue(f.status_bayar);
      if (STAGE.indexOf(f.status_pesanan) >= 0) sh.getRange(row, col("status_pesanan")).setValue(f.status_pesanan);
      sh.getRange(row, col("diubah")).setValue(asText_(now_()));
      return json_({ ok: true, order: rowToObj_(sh.getRange(row, 1, 1, ORDER_COLS.length).getValues()[0]) });
    }
    if (body.action === "deleteOrder") {
      const sh = orderSheet_();
      const row = findRow_(sh, txt_(body.kode, 40));
      if (row < 0) return json_({ ok: false, error: "Pesanan tidak ditemukan" });
      sh.deleteRow(row);
      return json_({ ok: true });
    }
    // default: simpan stok (kompatibel dengan versi sebelumnya)
    const changed = saveStock_(body.updates);
    const d = read_();
    return json_({ ok: true, changed, stock: d.stock, updated: d.updated });
  } finally {
    lock.releaseLock();
  }
}
