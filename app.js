{
  const S = window.SITE, P = window.PRODUCTS;
  const $ = (q, el = document) => el.querySelector(q);
  const $$ = (q, el = document) => [...el.querySelectorAll(q)];
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const rp = n => "Rp" + Number(n).toLocaleString("id-ID");
  const waLink = text => `https://wa.me/${S.whatsapp}?text=${encodeURIComponent(text)}`;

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
  }));

  /* ---------- Drawer keranjang ---------- */
  const drawer = $("#drawer"), items = $("#cart-items"), send = $("#send-wa");
  function message() {
    const name = $("#buyer-name").value.trim(), note = $("#buyer-note").value.trim();
    const lines = cart.map(l => {
      const p = byId(l.id);
      return `- ${l.q}x ${p.name}${l.v ? " (" + l.v + ")" : ""} = ${rp(priceOf(p, l.v) * l.q)}`;
    });
    const out = [`Halo ${S.brand}! Saya mau ikut PO hari ${S.poDay}:`, "", ...lines, "", `Total: ${rp(total())}`];
    if (name) out.push(`Nama: ${name}`);
    if (ship() === "kurir") {
      out.push("Pengiriman: Kirim pakai kurir");
      const addr = $("#buyer-addr").value.trim();
      out.push(`Alamat: ${addr || "(nanti saya kirim di chat)"}`);
    } else {
      out.push(`Pengambilan: Pickup di ${S.location}`);
    }
    if (note) out.push(`Catatan: ${note}`);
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
  }
  items.addEventListener("click", e => {
    const b = e.target.closest("[data-q]");
    if (b) setQty(b.dataset.q, Number(b.dataset.d));
  });
  const ship = () => ($('input[name="ship"]:checked') || {}).value || "pickup";
  const refreshLink = () => { send.href = cart.length ? waLink(message()) : "#"; };
  ["#buyer-name", "#buyer-note", "#buyer-addr"].forEach(q => $(q).addEventListener("input", refreshLink));
  $$('input[name="ship"]').forEach(r => r.addEventListener("change", () => {
    $("#addr-field").hidden = ship() !== "kurir";
    refreshLink();
  }));

  let lastFocus = null;
  function openCart() { lastFocus = document.activeElement; drawer.hidden = false; renderCart(); $(".icon-btn", drawer).focus(); document.body.style.overflow = "hidden"; }
  function closeCart() { drawer.hidden = true; renderCart(); document.body.style.overflow = ""; if (lastFocus) lastFocus.focus(); }
  $$("[data-open-cart]").forEach(b => b.addEventListener("click", openCart));
  $$("[data-close-cart]").forEach(b => b.addEventListener("click", closeCart));
  document.addEventListener("keydown", e => { if (e.key === "Escape" && !drawer.hidden) closeCart(); });

  /* ---------- Link WA umum, tahun ---------- */
  $$("[data-wa-general]").forEach(a => { a.href = waLink(`Halo ${S.brand}! Mau tanya-tanya soal PO hari ${S.poDay} dong.`); a.target = "_blank"; a.rel = "noopener"; });
  $$("[data-wa-display]").forEach(a => a.textContent = S.whatsappDisplay);
  $$("[data-year]").forEach(el => el.textContent = new Date().getFullYear());

  renderGrid("all");
  renderCart();
}
