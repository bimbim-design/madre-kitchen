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

  /* ---------- Keranjang (disimpan di browser pengunjung) ---------- */
  let cart = [];
  try { cart = JSON.parse(localStorage.getItem("madre-cart") || "[]"); } catch (e) { cart = []; }
  const save = () => { try { localStorage.setItem("madre-cart", JSON.stringify(cart)); } catch (e) {} };
  const byId = id => P.find(p => p.id === id);
  // bersihkan item yang produknya sudah dihapus dari data
  cart = cart.filter(l => byId(l.id));

  const lineKey = (id, v) => id + "|" + (v || "");
  const priceOf = (p, v) => (p.variants && v) ? (p.variants.find(x => x.label === v) || p.variants[0]).price : p.price;
  const total = () => cart.reduce((t, l) => t + priceOf(byId(l.id), l.v) * l.q, 0);
  const count = () => cart.reduce((t, l) => t + l.q, 0);

  function add(id, v) {
    const p0 = byId(id);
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
  const selectedVariant = {};
  function renderGrid(filter) {
    const list = P.filter(p => filter === "all" || p.category === filter);
    grid.innerHTML = list.map(p => {
      const v = p.variants ? (selectedVariant[p.id] || p.variants[0].label) : "";
      const chips = p.variants ? `<div class="chips" role="group" aria-label="Pilih varian">${p.variants.map(x =>
        `<button type="button" class="chip" data-variant="${esc(x.label)}" data-id="${esc(p.id)}" aria-pressed="${x.label === v}">${esc(x.label)} · ${rp(x.price)}</button>`).join("")}</div>` : "";
      return `<article class="card" data-cat="${esc(p.category)}">
        <div class="card-media">
          <img src="${esc(p.image)}" alt="${esc(p.name)}" loading="lazy" width="800" height="1000">
          ${p.badge ? `<span class="badge">${esc(p.badge)}</span>` : ""}
        </div>
        <div class="card-body">
          <h3>${esc(p.name)}</h3>
          <p>${esc(p.desc || "")}</p>
          ${chips}
          <div class="card-foot">
            <span class="price" data-price="${esc(p.id)}">${rp(priceOf(p, v))}</span>
            <button type="button" class="btn btn-ink add" data-add="${esc(p.id)}">+ Keranjang</button>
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
      $(`[data-price="${CSS.escape(id)}"]`, grid).textContent = rp(priceOf(p, chip.dataset.variant));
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
      return `- ${l.q}x ${p.name}${l.v ? " (" + l.v + ")" : ""} = ${rp(priceOf(p, l.v) * l.q)}`;
    });
    const out = [`Halo ${S.brand}! Saya mau ikut PO hari ${S.poDay}:`, "", ...lines, "", `Total: ${rp(total())}`, `Kode pesanan: ${orderCode()}`];
    if (name) out.push(`Nama: ${name}`);
    if (ship() === "kurir") {
      out.push("Pengiriman: Kirim pakai kurir");
      const addr = $("#buyer-addr").value.trim();
      out.push(`Alamat: ${addr || "(nanti saya kirim di chat)"}`);
    } else {
      out.push(`Pengambilan: Pickup di ${S.location}`);
    }
    if (note) out.push(`Catatan: ${note}`);
    out.push(payMode() === "qris"
      ? `Pembayaran: sudah bayar via QRIS ${rp(total())} (bukti transfer saya lampirkan)`
      : "Pembayaran: bayar nanti, tunggu konfirmasi admin");
    return out.join("\n");
  }
  function renderCart() {
    $$("[data-cart-count]").forEach(el => el.textContent = count());
    $$("[data-cart-total]").forEach(el => el.textContent = rp(total()));
    $(".cart-bar").hidden = count() === 0 || !drawer.hidden;
    items.innerHTML = cart.length ? cart.map(l => {
      const p = byId(l.id), k = lineKey(l.id, l.v);
      return `<div class="line">
        <img src="${esc(p.image)}" alt="">
        <div><h4>${esc(p.name)}</h4><small>${l.v ? esc(l.v) + " · " : ""}${rp(priceOf(p, l.v))}</small>
          <div class="qty"><button type="button" data-q="${esc(k)}" data-d="-1" aria-label="Kurangi">−</button><span>${l.q}</span><button type="button" data-q="${esc(k)}" data-d="1" aria-label="Tambah">+</button></div>
        </div>
        <div class="line-price">${rp(priceOf(p, l.v) * l.q)}</div>
      </div>`;
    }).join("") : `<div class="empty"><b>Keranjang masih kosong</b>Pilih menu dulu, nanti pesanannya muncul di sini.</div>`;
    send.setAttribute("aria-disabled", cart.length ? "false" : "true");
    send.href = cart.length ? waLink(message()) : "#";
    if (!drawer.hidden) updatePay();
  }
  items.addEventListener("click", e => {
    const b = e.target.closest("[data-q]");
    if (b) setQty(b.dataset.q, Number(b.dataset.d));
  });
  const ship = () => ($('input[name="ship"]:checked') || {}).value || "pickup";

  /* ---------- QRIS ---------- */
  const Q = S.qris || {}, QR = window.MadreQRIS;
  const qrisOK = !!(QR && window.MadreQR && QR.valid(Q.payload));
  let code = "";
  const pad = n => String(n).padStart(2, "0");
  const orderCode = () => {
    if (!code) { const d = new Date(); code = `MK-${pad(d.getDate())}${pad(d.getMonth() + 1)}-${pad(d.getHours())}${pad(d.getMinutes())}`; }
    return code;
  };
  const payMode = () => (!qrisOK || ship() === "kurir") ? "later" : (($('input[name="pay"]:checked') || {}).value || "qris");
  const qrText = () => Q.mode === "static" ? Q.payload : QR.dynamic(Q.payload, total());
  let lastQR = "";
  function updatePay() {
    const kurir = ship() === "kurir", mode = payMode();
    $("#pay-field").hidden = !qrisOK || kurir;
    $("#pay-kurir-hint").hidden = !qrisOK || !kurir;
    $("#qris-box").hidden = mode !== "qris" || !cart.length;
    send.textContent = mode === "qris" ? "Sudah bayar, kirim pesanan via WA" : "Kirim pesanan via WhatsApp";
    $("#drawer-note").textContent = mode === "qris"
      ? "Setelah chat terbuka, lampirkan screenshot bukti bayar ya."
      : "Jadwal pickup dan ongkir kurir dikonfirmasi admin di WhatsApp.";
    if (mode !== "qris" || !cart.length) return;
    const txt = qrText();
    if (txt !== lastQR) { $("#qris-img").innerHTML = QR.svg(txt, "QRIS " + (Q.merchant || S.brand)); lastQR = txt; }
    $("#qris-amount").textContent = rp(total());
    $("#qris-merchant").textContent = Q.merchant || S.brand;
    $("#order-code").textContent = orderCode();
    $("#qris-tip").textContent = Q.mode === "static"
      ? `Masukkan nominal ${rp(total())} saat bayar. Bayar dari HP ini? Simpan gambar QR, lalu pilih "upload dari galeri" di aplikasi pembayaranmu.`
      : `Nominal sudah otomatis terisi. Bayar dari HP ini? Simpan gambar QR, lalu pilih "upload dari galeri" di aplikasi pembayaranmu.`;
  }
  $$('input[name="pay"]').forEach(r => r.addEventListener("change", () => { updatePay(); send.href = cart.length ? waLink(message()) : "#"; }));
  $("#qris-save").addEventListener("click", () => {
    if (!qrisOK || !cart.length) return;
    try {
      const a = document.createElement("a");
      a.href = QR.png(qrText(), 900); a.download = `QRIS-${orderCode()}.png`;
      document.body.appendChild(a); a.click(); a.remove();
      track("simpan_qris", { currency: "IDR", value: total() });
    } catch (e) {}
  });
  const refreshLink = () => { send.href = cart.length ? waLink(message()) : "#"; };
  ["#buyer-name", "#buyer-note", "#buyer-addr"].forEach(q => $(q).addEventListener("input", refreshLink));
  send.addEventListener("click", () => {
    if (!cart.length) return;
    track("kirim_pesanan_wa", {
      currency: "IDR", value: total(), jumlah_item: count(), cara_terima: ship(), pembayaran: payMode(), kode_pesanan: orderCode(),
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
}
