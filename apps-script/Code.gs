/**
 * Madre Kitchen — API stok (Google Apps Script)
 * ------------------------------------------------------------
 * Pasang di Google Sheet: Extensions → Apps Script → tempel file ini.
 * PIN admin disimpan di Project Settings → Script properties → ADMIN_PIN
 * (bukan di kode, jadi tidak bocor ke website).
 *
 * GET  <url>                      → { ok, stock: { id: "ready"|"po"|"habis" }, updated }
 * POST <url>  body (text/plain JSON): { pin, updates: [{ id, name, status }] }
 */

const SHEET_NAME = "Stok";
const VALID = ["ready", "po", "habis"];
const MAX_FAIL = 5;          // salah PIN maksimal 5x ...
const LOCK_SECONDS = 600;    // ... lalu dikunci 10 menit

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

function json_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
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

function doGet() {
  try {
    const d = read_();
    return json_({ ok: true, stock: d.stock, updated: d.updated });
  } catch (err) {
    return json_({ ok: false, error: "Gagal membaca sheet" });
  }
}

function doPost(e) {
  const cache = CacheService.getScriptCache();
  const fails = Number(cache.get("fails") || 0);
  if (fails >= MAX_FAIL) return json_({ ok: false, error: "Terlalu banyak PIN salah. Coba lagi 10 menit lagi." });

  let body;
  try { body = JSON.parse(e.postData.contents); } catch (err) { return json_({ ok: false, error: "Format data salah" }); }

  const pin = PropertiesService.getScriptProperties().getProperty("ADMIN_PIN");
  if (!pin) return json_({ ok: false, error: "ADMIN_PIN belum diatur di Script properties" });
  if (String(body.pin || "") !== String(pin)) {
    cache.put("fails", String(fails + 1), LOCK_SECONDS);
    return json_({ ok: false, error: "PIN salah" });
  }
  cache.remove("fails");

  // mode cek PIN saja
  if (body.check) return json_({ ok: true });

  const updates = Array.isArray(body.updates) ? body.updates : [];
  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    const sh = sheet_();
    const last = sh.getLastRow();
    const ids = last > 1 ? sh.getRange(2, 1, last - 1, 1).getValues().map(r => String(r[0]).trim()) : [];
    const now = "'" + Utilities.formatDate(new Date(), "Asia/Jakarta", "yyyy-MM-dd HH:mm"); // apostrof = simpan sebagai teks
    let changed = 0;
    updates.forEach(u => {
      const id = String(u.id || "").trim().slice(0, 80);
      const st = String(u.status || "").toLowerCase();
      if (!id || VALID.indexOf(st) < 0) return;
      const name = String(u.name || "").slice(0, 120);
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
    const d = read_();
    return json_({ ok: true, changed, stock: d.stock, updated: d.updated });
  } finally {
    lock.releaseLock();
  }
}
