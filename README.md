# Madre Kitchen — Website Katalog

Website statis (HTML + CSS + JS biasa, tanpa build). Bisa dibuka langsung dengan double-click `index.html`.

## Daftar URL

| Apa | URL | Siapa yang pakai |
|---|---|---|
| Website pembeli | https://madre-kitchen.vercel.app | Pembeli |
| Halaman admin: Invoice | https://madre-kitchen.vercel.app/admin.html#invoice | Admin |
| Halaman admin: Pesanan | https://madre-kitchen.vercel.app/admin.html#pesanan | Admin (PIN) |
| Halaman admin: Stok | https://madre-kitchen.vercel.app/admin.html#stok | Admin (PIN) |
| Halaman admin: Status sistem | https://madre-kitchen.vercel.app/admin.html#status | Admin |
| Repo GitHub | https://github.com/bimbim-design/madre-kitchen | Developer |
| Data produk, kontak, QRIS | [data/products.js](data/products.js) | Developer |
| Kode Apps Script | [apps-script/Code.gs](apps-script/Code.gs) | Developer |
| API stok & pesanan (`stockApi`) | lihat `stockApi` di [data/products.js](data/products.js) | Website (otomatis) |
| Dashboard Vercel | https://vercel.com/dashboard → project `madre-kitchen` | Developer |
| Google Sheet "Madre Kitchen Stok" | Google Drive akun pengelola → cari "Madre Kitchen Stok" | Admin (privat) |
| Project Apps Script "Madre Kitchen Stok API" | https://script.google.com → My Projects | Developer (privat) |

Google Sheet berisi data pribadi pembeli (nama, no. WA, alamat). Jangan bagikan ke publik dan jangan tulis link-nya di repo publik.

## Struktur folder

```
index.html              ← halaman utama
style.css               ← semua tampilan
app.js                  ← logika menu, keranjang, link WhatsApp
data/products.js        ← DATA PRODUK + kontak + QRIS + stockApi (yang paling sering diedit)
admin.html              ← halaman admin: Invoice, Stok, Status sistem
apps-script/Code.gs     ← kode Google Apps Script untuk stok online
images/products/        ← foto produk (800×1000, WebP)
images/brand/           ← logo & stiker
favicon.png
```

## 1. Upload ke GitHub (lewat browser, tanpa terminal)

1. Extract file zip ini.
2. Buka https://github.com/new
   - Repository name: `madre-kitchen`
   - Public atau Private, dua-duanya bisa
   - Jangan centang "Add a README"
   - Klik **Create repository**
3. Di halaman repo yang masih kosong, klik link **uploading an existing file**.
4. Buka folder hasil extract, pilih **semua isinya** (index.html, style.css, app.js, folder data, folder images, favicon.png, README.md), lalu drag ke browser.
   Penting: yang di-drag isinya, bukan folder induknya, supaya `index.html` ada di root repo.
5. Klik **Commit changes**.

### Alternatif pakai terminal

```bash
cd madre-kitchen
git init
git add .
git commit -m "Website Madre Kitchen"
git branch -M main
git remote add origin https://github.com/bimbim-design/madre-kitchen.git
git push -u origin main
```

## 2. Deploy ke Vercel (paket Hobby / gratis)

1. Buka https://vercel.com/signup, lalu pilih **Continue with GitHub**.
2. Di dashboard, klik **Add New… → Project**.
3. Di bagian *Import Git Repository*, cari `madre-kitchen`, lalu klik **Import**.
   Kalau repo-nya nggak muncul, klik **Adjust GitHub App Permissions** dan kasih akses ke repo itu.
4. Pengaturan project:
   - **Framework Preset:** `Other`
   - **Root Directory:** `./`
   - **Build Command / Output Directory / Install Command:** biarkan kosong (default)
5. Klik **Deploy**. Sekitar 30 detik kemudian website-nya live di `madre-kitchen-xxxx.vercel.app`.

### Ganti alamat jadi lebih pendek

Masuk **Project → Settings → Domains**, klik **Edit** di domain `.vercel.app`, lalu ganti misalnya jadi `madrekitchen.vercel.app` (kalau masih tersedia), dan **Save**.

## 3. Update konten

Setiap commit ke branch `main` otomatis dideploy ulang oleh Vercel dalam ±1 menit.

**Ganti harga / nama / deskripsi**
1. Di GitHub buka `data/products.js`, lalu klik ikon pensil (Edit).
2. Ubah angka `price` (tanpa titik, contoh `63000`) atau teksnya.
3. Klik **Commit changes**.

**Tambah produk baru**
1. Upload foto ke `images/products/` (Add file → Upload files). Rasio ideal 4:5, contoh 800×1000.
2. Di `data/products.js`, copy satu blok `{ ... },`, paste di bawahnya, lalu ganti `id`, `name`, `category` (`cup` / `box` / `asin`), `badge`, `price`, `image`, `desc`.

**Produk dengan pilihan harga** (contoh Cheesecake Brownies Large):
```js
variants: [
  { label: "Normal", price: 130000 },
  { label: "Extra Thick", price: 180000 }
],
```

**Ganti nomor WA / Instagram / hari PO**: ada di bagian `window.SITE` paling atas `data/products.js`.

**Pakai video looping di hero** (pengganti GIF): taruh file `hero.mp4` di `images/`, lalu di `index.html` ganti salah satu `<img>` di dalam `.hero-art` dengan:
```html
<video src="images/hero.mp4" autoplay muted loop playsinline></video>
```

## 4. Halaman admin (`/admin.html`)

Satu halaman untuk istri, tiga tab:

- **Invoice**: tempel pesan WA pembeli, isi ongkir/status, lalu download invoice PNG/PDF lengkap dengan QRIS.
- **Pesanan**: riwayat pesanan (otomatis dari website + yang disimpan dari Invoice), ubah status bayar/tahap, rekap produksi per PO. Butuh PIN.
- **Stok**: atur status tiap produk (Ready / PO / Habis) dengan PIN.
- **Status sistem**: cek QRIS, rekening, dan koneksi stok.

Alamat lama `/invoice.html` otomatis diarahkan ke `/admin.html`.

## 5. Setup stok online (Google Sheets + Apps Script, gratis)

Lakukan sekali, pakai akun Google yang akan mengelola stok.

1. Buka https://sheets.new, beri nama sheet `Madre Kitchen Stok`.
2. Menu **Extensions → Apps Script**. Hapus isi `Code.gs`, tempel isi file `apps-script/Code.gs` dari repo ini, lalu **Save** (ikon disket).
3. Klik ikon **⚙ Project Settings** (kiri) → bagian **Script properties** → **Add script property**:
   - Property: `ADMIN_PIN`
   - Value: PIN pilihan, minimal 6 angka. Jangan dibagikan.
   - **Save script properties**.
4. Klik **Deploy → New deployment** → ikon ⚙ di samping "Select type" → pilih **Web app**.
   - Description: `Stok Madre Kitchen`
   - Execute as: **Me**
   - Who has access: **Anyone**
   - **Deploy** → **Authorize access** → pilih akun → kalau muncul "Google hasn't verified this app", klik **Advanced → Go to … (unsafe)** → **Allow**. Ini normal untuk script buatan sendiri.
5. Salin **Web app URL** (berakhiran `/exec`).
6. Isi URL itu di `data/products.js` → `stockApi: "https://script.google.com/macros/s/…/exec"`, lalu commit.
7. Buka `/admin.html` → tab **Stok** → atur status → masukkan PIN → **Simpan**. Baris produk otomatis muncul di sheet tab `Stok`.

Status juga bisa diubah langsung di sheet (kolom `status`: `ready`, `po`, atau `habis`).

**Kalau `Code.gs` diubah nanti:** Deploy → **Manage deployments** → ikon pensil → Version: **New version** → Deploy. URL tetap sama.

**Keamanan:** PIN dicek di Apps Script, tidak tersimpan di kode website. Salah PIN 5 kali, penyimpanan dikunci 10 menit.

## 6. Riwayat pesanan

- Saat pembeli menekan **Kirim pesanan via WhatsApp**, pesanannya dicatat ke tab `Pesanan` di Google Sheet (kode, waktu, nama, no. WA, item, total, cara terima, metode bayar) dengan tahap **Baru**. Pencatatan aktif kalau `recordOrders: true` di `data/products.js`.
- Pembeli bisa batal mengirim chat, jadi cocokkan dengan WA yang masuk, lalu ubah tahap: Baru → Diproses → Siap → Selesai, atau Batal.
- Pesanan yang sudah diubah admin tidak bisa ditimpa lagi dari website.
- Dari tab Invoice, tombol **Simpan ke daftar pesanan** menyimpan/memperbarui pesanan (ongkir, diskon, DP, status bayar).
- Membaca daftar pesanan wajib PIN karena berisi data pribadi pembeli. Jangan bagikan Google Sheet ke publik.

**Setiap kali `apps-script/Code.gs` berubah:** tempel ulang di Apps Script → Save → Deploy → Manage deployments → pensil → Version: **New version** → Deploy.

## Cara kerja order

Pengunjung menambah menu ke keranjang. Tombol **Kirim pesanan via WhatsApp** membuka chat ke nomor admin dengan pesan otomatis berisi daftar pesanan, total, nama, dan catatan. Website ini tidak memproses pembayaran.
