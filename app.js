{
  const S = window.SITE, P = window.PRODUCTS;
  const $ = (q, el = document) => el.querySelector(q);
  const $$ = (q, el = document) => [...el.querySelectorAll(q)];
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const rp = n => "Rp" + Number(n).toLocaleString("id-ID");
  const waLink = text => `https://wa.me/${S.whatsapp}?text=${encodeURIComponent(text)}`;

  /* ---------- Analytics (Google Analytics 4, opsional) ----------
     Aktif kalau SITE.gaId diisi di data/products.js, contoh "G-ABC123XYZ". */
  if (S.gaId && /^G-[A-Z0-9]+$/i.test(S.gaId)) {
    window.dataLayer = window.dataLayer || [];
    window.gtag = function () { dataLayer.push(arguments); };
    gtag("js", new Date());
    gtag("config", S.gaId);
    const g = document.createElement("script");
    g.async = true; g.src = "https://www.googletagmanager.com/gtag/js?id=" + encodeURIComponent(S.gaId);
    document.head.appendChild(g);
  }
  const track = (name, params = {}) => { try { if (typeof window.gtag === "function") window.gtag("event", name, params); } catch (e) {} };

  /* ---------- Stok (Ready / PO / Habis) ----------
     Sumber: Google Sheet lewat SITE.stockApi. Kalau belum tersambung, pakai status di products.js. */
  const STATUSES = ["ready", "po", "habis"];
  let STOCK = {};
  try { const c = JSON.parse(localStorage.getItem("madre-stock") || "null"); if (c && c.stock) STOCK = c.stock; } catch (e) {}
  /* ---------- Produk ----------
     Sumber utama: Google Sheet tab Produk (lewat SITE.stockApi). Data terakhir disimpan di
     browser supaya katalog langsung tampil; data/products.js jadi cadangan kalau API mati. */
  const fmtFromBadge = b => /large/i.test(b || "") ? "large" : /medium/i.test(b || "") ? "medium" : /cup/i.test(b || "") ? "cup" : "box";
  const normProduct = p => {
    const group = p.group || (p.category === "asin" ? "asin" : "manis");
    const format = p.format || (p.category === "cup" ? "cup" : fmtFromBadge(p.badge));
    return { ...p, group, format, category: format === "cup" && group !== "asin" ? "cup" : group === "asin" ? "asin" : "box", promo: Number(p.promo) || 0,
      variants: Array.isArray(p.variants) && p.variants.length ? p.variants : undefined };
  };
  const setProducts = list => { P.splice(0, P.length, ...list.map(normProduct)); };
  try {
    const cp = JSON.parse(localStorage.getItem("madre-products") || "null");
    if (cp && Array.isArray(cp.products) && cp.products.length) setProducts(cp.products); else setProducts(P.slice());
  } catch (e) { setProducts(P.slice()); }

  const statusOf = p => {
    const s = STOCK[p.id] || p.status || S.defaultStatus || "po";
    return STATUSES.includes(s) ? s : "po";
  };
  const statusLabel = s => s === "ready" ? "Ready stock" : s === "habis" ? "Habis" : `PO ${S.poDay}`;
  const statusTag = s => s === "ready" ? "Ready" : s === "habis" ? "Habis" : `PO ${S.poDay}`;

  /* ---------- Keranjang (disimpan di browser pengunjung) ---------- */
  let cart = [];
  try { cart = JSON.parse(localStorage.getItem("madre-cart") || "[]"); } catch (e) { cart = []; }
  const save = () => { try { localStorage.setItem("madre-cart", JSON.stringify(cart)); } catch (e) {} };
  const byId = id => P.find(p => p.id === id);
  // bersihkan item yang produknya sudah dihapus dari data
  cart = cart.filter(l => byId(l.id));

  const lineKey = (id, v) => id + "|" + (v || "");
  const variantOf = (p, v) => (p.variants && p.variants.length) ? (p.variants.find(x => x.label === v) || p.variants[0]) : null;
  const priceOf = (p, v) => { const x = variantOf(p, v); return x ? (Number(x.promo) || x.price) : (Number(p.promo) || p.price); };
  const normalOf = (p, v) => { const x = variantOf(p, v); return x ? x.price : p.price; };
  const priceHtml = (p, v) => { const n = normalOf(p, v), e = priceOf(p, v); return e < n ? `<s>${rp(n)}</s> ${rp(e)}` : rp(e); };
  const total = () => cart.reduce((t, l) => t + priceOf(byId(l.id), l.v) * l.q, 0);
  const count = () => cart.reduce((t, l) => t + l.q, 0);

  function add(id, v) {
    const p0 = byId(id);
    if (statusOf(p0) === "habis") return;
    track("add_to_cart", { currency: "IDR", value: priceOf(p0, v), items: [{ item_id: id, item_name: p0.name, item_variant: v || undefined, item_category: p0.category, price: priceOf(p0, v), quantity: 1 }] });
    const k = lineKey(id, v);
    const l = cart.find(x => lineKey(x.id, x.v) === k);
    l ? l.q++ : cart.push({ id, v: v || "", q: 1 });
    save(); renderCart();
  }
  function setQty(k, d) {
    const l = cart.find(x => lineKey(x.id, x.v) === k);
    if (!l) return;
    l.q += d;
    if (l.q <= 0) cart = cart.filter(x => x !== l);
    save(); renderCart();
  }

  /* ---------- Grid produk ---------- */
  const grid = $("#grid");
  let currentFilter = "all";
  const selectedVariant = {};
  function renderGrid(filter) {
    currentFilter = filter;
    const match = p => filter === "all" || (filter === "cup" ? p.format === "cup" : p.group === filter);
    const list = P.filter(match)
      .map((p, i) => ({ p, i })).sort((x, y) => (statusOf(x.p) === "habis") - (statusOf(y.p) === "habis") || x.i - y.i).map(x => x.p);
    grid.innerHTML = list.map(p => {
      const st = statusOf(p), out = st === "habis";
      const v = p.variants ? (selectedVariant[p.id] || p.variants[0].label) : "";
      const chips = p.variants ? `<div class="chips" role="group" aria-label="Pilih varian">${p.variants.map(x =>
        `<button type="button" class="chip" data-variant="${esc(x.label)}" data-id="${esc(p.id)}" aria-pressed="${x.label === v}">${esc(x.label)} · ${rp(Number(x.promo) || x.price)}</button>`).join("")}</div>` : "";
      return `<article class="card${out ? " is-out" : ""}" data-cat="${esc(p.category)}" data-status="${st}">
        <div class="card-media">
          <img src="${esc(p.image)}" alt="${esc(p.name)}" loading="lazy" width="800" height="1000">
          ${p.badge ? `<span class="badge">${esc(p.badge)}</span>` : ""}
          <span class="stock stock-${st}">${esc(statusLabel(st))}</span>
        </div>
        <div class="card-body">
          <h3>${esc(p.name)}</h3>
          <p>${esc(p.desc || "")}</p>
          ${chips}
          <div class="card-foot">
            <span class="price${priceOf(p, v) < normalOf(p, v) ? " promo" : ""}" data-price="${esc(p.id)}">${priceHtml(p, v)}</span>
            ${out ? `<button type="button" class="btn add" disabled aria-disabled="true">Habis</button>`
                  : `<button type="button" class="btn btn-ink add" data-add="${esc(p.id)}">+ Keranjang</button>`}
          </div>
        </div>
      </article>`;
    }).join("") || `<p class="empty">Belum ada menu di kategori ini.</p>`;
  }

  grid.addEventListener("click", e => {
    const chip = e.target.closest("[data-variant]");
    if (chip) {
      const id = chip.dataset.id, p = byId(id);
      selectedVariant[id] = chip.dataset.variant;
      $$(`[data-id="${CSS.escape(id)}"]`, grid).forEach(c => c.setAttribute("aria-pressed", c === chip));
      const pe = $(`[data-price="${CSS.escape(id)}"]`, grid);
      pe.innerHTML = priceHtml(p, chip.dataset.variant);
      pe.classList.toggle("promo", priceOf(p, chip.dataset.variant) < normalOf(p, chip.dataset.variant));
      return;
    }
    const btn = e.target.closest("[data-add]");
    if (btn) {
      const id = btn.dataset.add, p = byId(id);
      add(id, p.variants ? (selectedVariant[id] || p.variants[0].label) : "");
      btn.classList.add("added"); btn.textContent = "Masuk ✓";
      setTimeout(() => { btn.classList.remove("added"); btn.textContent = "+ Keranjang"; }, 1400);
    }
  });

  $$(".tab").forEach(t => t.addEventListener("click", () => {
    $$(".tab").forEach(x => x.setAttribute("aria-selected", x === t));
    renderGrid(t.dataset.filter);
    track("filter_menu", { kategori: t.dataset.filter });
  }));

  /* ---------- Drawer keranjang ---------- */
  const drawer = $("#drawer"), items = $("#cart-items"), send = $("#send-wa");
  function message() {
    const name = $("#buyer-name").value.trim(), note = $("#buyer-note").value.trim();
    const lines = cart.map(l => {
      const p = byId(l.id);
      return `- ${l.q}x ${p.name}${l.v ? " (" + l.v + ")" : ""} [${statusTag(statusOf(p))}] = ${rp(priceOf(p, l.v) * l.q)}`;
    });
    const out = [`Halo ${S.brand}! Saya mau ikut PO hari ${S.poDay}:`, "", ...lines, "", `Total: ${rp(total())}`, `Kode pesanan: ${orderCode()}`];
    if (name) out.push(`Nama: ${name}`);
    const phone = ($("#buyer-phone") || {}).value ? $("#buyer-phone").value.trim() : "";
    if (phone) out.push(`No. WA: ${phone}`);
    if (ship() === "kurir") {
      out.push("Pengiriman: Kirim pakai kurir");
      const addr = $("#buyer-addr").value.trim();
      out.push(`Alamat: ${addr || "(nanti saya kirim di chat)"}`);
    } else {
      out.push(`Pengambilan: Pickup/COD di ${S.location}`);
    }
    if (note) out.push(`Catatan: ${note}`);
    out.push("Mohon konfirmasi pesanan dan info pembayarannya ya.");
    return out.join("\n");
  }
  function renderCart() {
    $$("[data-cart-count]").forEach(el => el.textContent = count());
    $$("[data-cart-total]").forEach(el => el.textContent = rp(total()));
    $(".cart-bar").hidden = count() === 0 || !drawer.hidden;
    items.innerHTML = cart.length ? cart.map(l => {
      const p = byId(l.id), k = lineKey(l.id, l.v), st = statusOf(p);
      return `<div class="line${st === "habis" ? " line-out" : ""}">
        <img src="${esc(p.image)}" alt="">
        <div><h4>${esc(p.name)}</h4><small>${l.v ? esc(l.v) + " · " : ""}${rp(priceOf(p, l.v))} · <span class="stock-text stock-text-${st}">${esc(st === "habis" ? "Stok habis, hapus dulu ya" : statusLabel(st))}</span></small>
          <div class="qty"><button type="button" data-q="${esc(k)}" data-d="-1" aria-label="Kurangi">−</button><span>${l.q}</span><button type="button" data-q="${esc(k)}" data-d="1" aria-label="Tambah">+</button></div>
        </div>
        <div class="line-price">${rp(priceOf(p, l.v) * l.q)}</div>
      </div>`;
    }).join("") : `<div class="empty"><b>Keranjang masih kosong</b>Pilih menu dulu, nanti pesanannya muncul di sini.</div>`;
    const hasOut = cart.some(l => statusOf(byId(l.id)) === "habis");
    const okToSend = cart.length && !hasOut;
    send.setAttribute("aria-disabled", okToSend ? "false" : "true");
    send.href = okToSend ? waLink(message()) : "#";
    if (!drawer.hidden) updatePay();
  }
  items.addEventListener("click", e => {
    const b = e.target.closest("[data-q]");
    if (b) setQty(b.dataset.q, Number(b.dataset.d));
  });
  const ship = () => ($('input[name="ship"]:checked') || {}).value || "pickup";

  /* ---------- Kode pesanan ---------- */
  let code = "";
  const pad = n => String(n).padStart(2, "0");
  const orderCode = () => {
    if (!code) {
      const d = new Date(), rnd = Math.random().toString(36).slice(2, 4).toUpperCase().padEnd(2, "X");
      code = `MK-${pad(d.getDate())}${pad(d.getMonth() + 1)}-${pad(d.getHours())}${pad(d.getMinutes())}-${rnd}`;
    }
    return code;
  };
  // Pembayaran selalu setelah konfirmasi admin (invoice + QRIS dikirim dari halaman admin)
  function updatePay() {}
  const refreshLink = () => { send.href = (cart.length && !cart.some(l => statusOf(byId(l.id)) === "habis")) ? waLink(message()) : "#"; };
  ["#buyer-name", "#buyer-note", "#buyer-addr", "#buyer-phone"].forEach(q => $(q).addEventListener("input", refreshLink));
  /* ---------- Catat pesanan ke Google Sheet (riwayat pesanan) ---------- */
  function recordOrder() {
    if (!S.recordOrders || !S.stockApi || !/^https:\/\/script\.google\.com\//.test(S.stockApi)) return;
    const body = JSON.stringify({
      action: "order",
      hp: ($("#hp-field") || {}).value || "",
      order: {
        kode: orderCode(),
        nama: $("#buyer-name").value.trim(),
        wa: ($("#buyer-phone") || {}).value ? $("#buyer-phone").value.trim() : "",
        cara_terima: ship(),
        alamat: ship() === "kurir" ? $("#buyer-addr").value.trim() : "",
        catatan: $("#buyer-note").value.trim(),
        metode_bayar: "nanti",
        items: cart.map(l => { const p = byId(l.id); return { id: l.id, name: p.name, variant: l.v || "", qty: l.q, price: priceOf(p, l.v), status: statusOf(p) }; })
      }
    });
    // tanpa cookie (credentials: "omit"): kalau browser sedang login beberapa akun Google,
    // request yang membawa cookie bisa ditolak Apps Script. sendBeacon selalu membawa cookie, jadi hanya cadangan.
    try {
      if (typeof fetch === "function") {
        fetch(S.stockApi, { method: "POST", mode: "no-cors", credentials: "omit", keepalive: true, headers: { "Content-Type": "text/plain;charset=UTF-8" }, body }).catch(() => {});
      } else if (navigator.sendBeacon) {
        navigator.sendBeacon(S.stockApi, new Blob([body], { type: "text/plain;charset=UTF-8" }));
      }
    } catch (e) {}
  }

  send.addEventListener("click", () => {
    if (!cart.length || cart.some(l => statusOf(byId(l.id)) === "habis")) return;
    recordOrder();
    track("kirim_pesanan_wa", {
      currency: "IDR", value: total(), jumlah_item: count(), cara_terima: ship(), kode_pesanan: orderCode(),
      items: cart.map(l => { const p = byId(l.id); return { item_id: l.id, item_name: p.name, item_variant: l.v || undefined, price: priceOf(p, l.v), quantity: l.q }; })
    });
  });
  $$('input[name="ship"]').forEach(r => r.addEventListener("change", () => {
    $("#addr-field").hidden = ship() !== "kurir";
    updatePay();
    refreshLink();
  }));

  let lastFocus = null;
  function openCart() { track("view_cart", { currency: "IDR", value: total(), jumlah_item: count() }); lastFocus = document.activeElement; drawer.hidden = false; renderCart(); $(".icon-btn", drawer).focus(); document.body.style.overflow = "hidden"; }
  function closeCart() { drawer.hidden = true; renderCart(); document.body.style.overflow = ""; if (lastFocus) lastFocus.focus(); }
  $$("[data-open-cart]").forEach(b => b.addEventListener("click", openCart));
  $$("[data-close-cart]").forEach(b => b.addEventListener("click", closeCart));
  document.addEventListener("keydown", e => { if (e.key === "Escape" && !drawer.hidden) closeCart(); });

  /* ---------- Link WA umum, tahun ---------- */
  $$("[data-wa-general]").forEach(a => { a.href = waLink(`Halo ${S.brand}! Mau tanya-tanya soal PO hari ${S.poDay} dong.`); a.target = "_blank"; a.rel = "noopener"; });
  $$("[data-wa-general]").forEach(a => a.addEventListener("click", () => track("chat_wa_umum")));
  $$('a[href*="instagram.com"]').forEach(a => a.addEventListener("click", () => track("klik_instagram")));
  $$("[data-wa-display]").forEach(a => a.textContent = S.whatsappDisplay);
  $$("[data-year]").forEach(el => el.textContent = new Date().getFullYear());

  renderGrid("all");
  renderCart();

  if (S.stockApi && /^https:\/\/script\.google(usercontent)?\.com\//.test(S.stockApi)) {
    const ctrl = typeof AbortController === "function" ? new AbortController() : null;
    const timer = setTimeout(() => ctrl && ctrl.abort(), 8000);
    fetch(S.stockApi, { signal: ctrl ? ctrl.signal : undefined, cache: "no-store" })
      .then(r => r.json())
      .then(d => {
        if (!d || !d.ok || typeof d.stock !== "object") return;
        STOCK = d.stock;
        try { localStorage.setItem("madre-stock", JSON.stringify({ stock: STOCK, at: Date.now() })); } catch (e) {}
        if (Array.isArray(d.products) && d.products.length) {
          setProducts(d.products);
          try { localStorage.setItem("madre-products", JSON.stringify({ products: d.products, at: Date.now() })); } catch (e) {}
          // buang isi keranjang yang produknya sudah tidak dijual
          cart = cart.filter(l => byId(l.id)); save();
        }
        renderGrid(currentFilter);
        renderCart();
      })
      .catch(e => { try { console.warn("Katalog online gagal dimuat:", e && e.message); } catch (x) {} })
      .finally(() => clearTimeout(timer));
  }
}
