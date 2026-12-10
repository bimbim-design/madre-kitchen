# Madre Kitchen — Website Katalog

Website statis (HTML + CSS + JS biasa, tanpa build). Bisa dibuka langsung dengan double-click `index.html`.

## Daftar URL

| Apa | URL | Siapa yang pakai |
|---|---|---|
| Website pembeli | https://madre-kitchen.vercel.app | Pembeli |
| Halaman admin: Pesanan | https://madre-kitchen.vercel.app/admin.html#pesanan | Admin (PIN) |
| Halaman admin: Produk | https://madre-kitchen.vercel.app/admin.html#produk | Admin (PIN) |
| Halaman admin: Status sistem | https://madre-kitchen.vercel.app/admin.html#status | Admin |
| Repo GitHub | https://github.com/bimbim-design/madre-kitchen | Developer |
| Data produk, kontak, QRIS | [data/products.js](data/products.js) | Developer |
| Kode Apps Script | [apps-script/Code.gs](apps-script/Code.gs) | Developer |
| API stok & pesanan (`stockApi`) | lihat `stockApi` di [data/products.js](data/products.js) | Website (otomatis) |
| Dashboard Vercel | https://vercel.com/dashboard → project `madre-kitchen` | Developer |
| Google Sheet "Madre Kitchen Stok" | Google Drive akun pengelola → cari "Madre Kitchen Stok" | Admin (privat) |
| Project Apps Script "Madre Kitchen Stok API" | https://script.google.com → My Projects | Developer (privat) |

Google Sheet berisi data pribadi pembeli (nama, no. WA, alamat). Jangan bagikan ke publik dan jangan tulis link-nya di repo publik.

## Sumber data & template

Ringkasan di mana setiap data disimpan, bentuk datanya, dan file yang perlu diubah. Website tidak punya database server: data statis ada di repo, data yang berubah-ubah (stok, pesanan) ada di Google Sheet lewat Apps Script.

| Fitur | Sumber data | Diubah lewat | Dibaca oleh |
|---|---|---|---|
| QRIS | `SITE.qris` di [data/products.js](data/products.js) | Edit file + commit | Invoice di detail pesanan (`admin.html`) |
| Template chat WhatsApp | Kode di [app.js](app.js) (`message()`) + `SITE` di products.js | Edit file + commit | Keranjang di `index.html` |
| List produk & foto | Google Sheet tab **Produk** + folder Google Drive "Madre Kitchen - Foto Produk" (cadangan: [data/products.js](data/products.js)) | Admin → tab **Produk** (PIN) | Katalog, keranjang, invoice |
| Manajemen stok | Kolom `status` di tab **Produk** | Admin → tab **Produk** (pilih Ready/PO/Habis di daftar) | Katalog (badge Ready/PO/Habis) |
| Riwayat pesanan | Google Sheet tab **Pesanan** (via Apps Script) | Otomatis dari keranjang + admin → tab **Pesanan** | Admin → tab Pesanan |
| Template invoice | Kode di [admin.html](admin.html) + `SITE.payment`, `SITE.qris` | Edit file + commit | Admin → **Pesanan** → klik pesanan |

### 1. QRIS

- **Lokasi:** objek `qris` di dalam `window.SITE`, file `data/products.js`.
- **Field:**

  | Field | Isi |
  |---|---|
  | `payload` | Teks hasil scan stiker QRIS (diawali `000201`, diakhiri `6304` + 4 karakter CRC). Satu karakter salah = QR ditolak. |
  | `mode` | `"dynamic"` = nominal otomatis terisi sesuai total invoice. `"static"` = pembeli mengetik nominal sendiri. |
  | `merchant` | Nama merchant yang tampil di invoice. |
  | `nmid` | NMID dari stiker QRIS (hanya informasi). |

- **Cara kerja:** [qris.js](qris.js) mengecek CRC payload, lalu untuk mode `dynamic` mengubah tag `010211` → `010212`, menambah tag `54` (nominal) sebelum `5802ID`, dan menghitung ulang CRC16. [qr.js](qr.js) menggambar QR-nya di browser (tanpa layanan luar).
- **Dipakai di:** invoice (nominal = total, atau sisa bayar kalau DP). Keranjang pembeli tidak menampilkan QRIS: pembayaran selalu setelah konfirmasi admin.
- **Ganti QRIS:** scan stiker baru, salin teksnya ke `payload`, commit. Cek tab **Status sistem** di admin: baris QRIS harus centang hijau.
- **Kalau ada aplikasi yang menolak QR nominal otomatis:** ganti `mode` ke `"static"`.

### 2. Template chat WhatsApp

Ada dua template:

**a. Pesanan dari keranjang** (`message()` di `app.js`), dikirim pembeli ke nomor `SITE.whatsapp`:

```text
Halo Madre Kitchen! Saya mau ikut PO hari Rabu:

- 1x Brownies 2 Rasa [PO Rabu] = Rp63.000
- 2x Oatmeal Brownies Cup [Ready] = Rp20.000

Total: Rp83.000
Kode pesanan: MK-0712-1602-63
Nama: Bu Rina
No. WA: 0812xxxx
Pengambilan: Pickup/COD di Jatikramat, Bekasi
Mohon konfirmasi pesanan dan info pembayarannya ya.
```

| Bagian | Sumber |
|---|---|
| Nama toko, hari PO, lokasi | `SITE.brand`, `SITE.poDay`, `SITE.location` |
| Baris item | Keranjang: `qty`, nama produk, varian dalam `( )`, status stok dalam `[ ]` |
| Kode pesanan | Dibuat di browser: `MK-TGLBLN-JAMMENIT-XX` |
| Nama, No. WA, alamat, catatan | Form di keranjang (alamat hanya kalau pilih kurir) |

Format baris item (`- 2x Nama (Varian) [Status] = RpX`) juga dibaca ulang oleh tombol **Baca pesanan** di invoice, jadi kalau formatnya diubah, parser di `admin.html` ikut disesuaikan.

**b. Chat umum** (tombol "Chat WhatsApp" dan nomor WA di footer): `Halo Madre Kitchen! Mau tanya-tanya soal PO hari Rabu dong.`

Link dibuat dengan format `https://wa.me/<SITE.whatsapp>?text=<pesan>`. Nomor ditulis format internasional tanpa `+` dan spasi.

### 3. List produk & foto

- **Lokasi:** Google Sheet "Madre Kitchen Stok", tab **Produk**. Foto disimpan di Google Drive, folder **"Madre Kitchen - Foto Produk"** (dibuat otomatis, bisa dilihat siapa pun yang punya link supaya tampil di website).
- **Cara kelola:** admin → tab **Produk** (PIN) → klik produk untuk edit, atau **+ Produk baru**. Foto dipilih dari HP, otomatis dipotong 4:5 (bisa zoom/geser) dan dikompres sebelum diupload.
- **Kolom tab Produk:**

  | Kolom | Publik? | Isi |
  |---|---|---|
  | `id` | Ya | Kode unik (huruf kecil, angka, `-`). Tidak bisa diganti setelah disimpan. |
  | `nama`, `deskripsi` | Ya | Teks yang tampil di katalog. |
  | `kelompok` | Ya | `manis` / `asin` (tab filter di website). |
  | `format` | Ya | `cup` / `box` / `medium` / `large` / `lainnya` (`cup` masuk tab Cup Series). |
  | `badge` | Ya | Label kecil di pojok foto. |
  | `harga`, `harga_promo` | Ya | Harga normal dan harga coret (kosong = tidak promo). |
  | `varian_json` | Ya | Pilihan harga, contoh `[{"label":"Normal","price":130000,"promo":0}]`. |
  | `foto`, `foto_id` | Ya | URL foto Drive (`https://lh3.googleusercontent.com/d/<id>=w1000`) dan ID file-nya. |
  | `status` | Ya | `ready` / `po` / `habis`. |
  | `tampil`, `urutan` | Ya | Tampil di website (TRUE/FALSE, untuk arsip produk musiman) dan urutan tampil. |
  | `sumber`, `vendor`, `harga_modal` | **Tidak** | Buatan sendiri / vendor, nama vendor, harga modal. Dipakai menghitung untung di admin. |
  | `diubah` | Tidak | Waktu terakhir diubah. |

- **Privasi data internal:** `GET stockApi` (dipanggil website pembeli) hanya mengirim kolom publik dan hanya produk yang `tampil`. Kolom sumber, vendor, dan harga modal hanya dikirim lewat `POST { pin, action: "products" }`.
- **Cara website memuat produk:** tampil dulu dari data terakhir yang tersimpan di browser (atau `data/products.js` saat pertama kali), lalu diperbarui dari Google Sheet. Kalau Apps Script tidak bisa dihubungi, website tetap memakai data cadangan itu.
- **Migrasi awal:** saat tab Produk di Sheet masih kosong, admin → Produk menampilkan tombol **Salin produk sekarang** untuk menyalin semua produk dari `data/products.js` beserta fotonya ke Drive. Setelah itu `data/products.js` hanya cadangan.
- **Produk saat migrasi (dari `data/products.js`):**

| Foto | id | Nama | Kategori | Badge | Harga |
|---|---|---|---|---|---|
| <img src="images/products/cheesecake-brownies-cup.webp" width="72" alt="Cheesecake Brownies Cup"> | `cheesecake-brownies-cup` | Cheesecake Brownies Cup | Cup Series | Cup Series | Rp10.000 |
| <img src="images/products/oatmeal-brownies-cup.webp" width="72" alt="Oatmeal Brownies Cup"> | `oatmeal-brownies-cup` | Oatmeal Brownies Cup | Cup Series | Cup Series | Rp10.000 |
| <img src="images/products/matcha-oatmeal-cup.webp" width="72" alt="Matcha Oatmeal Brownies Cup"> | `matcha-oatmeal-cup` | Matcha Oatmeal Brownies Cup | Cup Series | Cup Series | Rp10.000 |
| <img src="images/products/carrot-cake-cup.webp" width="72" alt="Carrot Cake Cup"> | `carrot-cake-cup` | Carrot Cake Cup | Cup Series | Cup Series | Rp10.000 |
| <img src="images/products/brownies-mix-3-rasa.webp" width="72" alt="Brownies Mix 3 Rasa"> | `brownies-mix-3-rasa` | Brownies Mix 3 Rasa | Box & Loyang | Best buat icip | Rp63.000 |
| <img src="images/products/brownies-2-rasa.webp" width="72" alt="Brownies 2 Rasa"> | `brownies-2-rasa` | Brownies 2 Rasa | Box & Loyang | Box | Rp63.000 |
| <img src="images/products/oatmeal-cheese-filling.webp" width="72" alt="Oatmeal Brownies Cheese Filling"> | `oatmeal-cheese-filling` | Oatmeal Brownies Cheese Filling | Box & Loyang | Box | Rp65.000 |
| <img src="images/products/oatmeal-almond.webp" width="72" alt="Oatmeal Brownies Almond"> | `oatmeal-almond` | Oatmeal Brownies Almond | Box & Loyang | Box | Rp63.000 |
| <img src="images/products/matcha-oatmeal-medium.webp" width="72" alt="Matcha Oatmeal Brownies"> | `matcha-oatmeal-medium` | Matcha Oatmeal Brownies | Box & Loyang | Medium | Rp60.000 |
| <img src="images/products/carrot-cake-medium.webp" width="72" alt="Carrot Cake"> | `carrot-cake-medium` | Carrot Cake | Box & Loyang | Medium | Rp60.000 |
| <img src="images/products/cheesecake-brownies-large.webp" width="72" alt="Cheesecake Brownies"> | `cheesecake-brownies-large` | Cheesecake Brownies | Box & Loyang | Large 22×22 | Normal Rp130.000<br>Extra Thick Rp180.000 |
| <img src="images/products/potato-au-gratin-cup.webp" width="72" alt="Potato Au Gratin Cup"> | `potato-au-gratin-cup` | Potato Au Gratin Cup | Asin | Cup Series | Rp10.000 |
| <img src="images/products/macaroni-schotel-cup.webp" width="72" alt="Macaroni Schotel Cup"> | `macaroni-schotel-cup` | Macaroni Schotel Cup | Asin | Cup Series | Rp10.000 |
| <img src="images/products/macaroni-schotel-large.webp" width="72" alt="Macaroni Schotel Chicken & Cheese"> | `macaroni-schotel-large` | Macaroni Schotel Chicken & Cheese | Asin | Large 22×22 | Rp160.000 |


### 4. Manajemen stok

- **Lokasi:** kolom `status` di tab **Produk** (`ready` / `po` / `habis`). Tab lama **Stok** di Sheet tetap ikut diperbarui untuk kompatibilitas.
- **Cara ubah:** admin → tab **Produk** → pilih **Ready / PO / Habis** langsung di daftar (tersimpan otomatis), atau lewat form edit produk.
- **Di website:** badge **Ready** / **PO Rabu** / **Habis**. Produk habis jadi abu-abu, pindah ke bawah, dan tidak bisa dipesan.
- **API:**

  | Request | PIN | Hasil |
  |---|---|---|
  | `GET stockApi` | Tidak | `{ ok, version, stock: { id: status }, products: [produk publik] }` |
  | `POST { pin, updates: [{ id, name, status }] }` | Ya | Simpan status stok |
  | `POST { pin, action: "products" }` | Ya | Semua produk termasuk data internal |
  | `POST { pin, action: "saveProduct", product }` | Ya | Tambah/ubah produk |
  | `POST { pin, action: "deleteProduct", id }` | Ya | Hapus produk |
  | `POST { pin, action: "uploadImage", name, dataUrl }` | Ya | Simpan foto ke Drive, balikan URL |

- **Keamanan:** salah PIN 5× → dikunci 10 menit. PIN tidak pernah ada di kode website.

### 5. Template invoice

- **Lokasi:** detail pesanan di [admin.html](admin.html): tab **Pesanan** → klik satu pesanan. Form (pembeli, item, ongkir, diskon, DP, status bayar, tahap) dan pratinjau invoice ada di satu layar. Untuk pesanan dari chat biasa: **+ Pesanan manual** → **Tempel pesan WA**.
- **Sumber tiap bagian invoice:**

  | Bagian | Sumber |
  |---|---|
  | Logo, nama toko, footer (lokasi, WA, IG) | `SITE` + `images/brand/logo-cream.webp` |
  | Nomor invoice | Kode pesanan dari WA, atau dibuat otomatis `MK-TGLBLN-JAMMENIT-XX` |
  | Pembeli, cara terima, alamat, catatan | Hasil baca pesan WA / data pesanan |
  | Item, qty, harga | Hasil baca pesan WA, dicocokkan ke `PRODUCTS` (bisa diedit manual) |
  | Ongkir, diskon, DP, status bayar | Diisi admin |
  | QRIS | `SITE.qris`, nominal = total (atau sisa kalau DP) |
  | Rekening | `SITE.payment` (`bank`, `accountName`, `accountNumber`, `note`), disembunyikan kalau masih placeholder |

- **Status bayar di invoice:** Belum bayar / DP (tampil "Sudah dibayar" dan "Sisa bayar") / Lunas (blok pembayaran disembunyikan).
- **Output:** Download PNG (html2canvas dari cdnjs), Simpan PDF (print A5), Copy ringkasan teks, **Kirim ke WA pembeli** (buka chat ke no. WA pembeli berisi ringkasan; gambar invoice dilampirkan manual).
- **Simpan:** menulis ke tab **Pesanan** di Sheet (`action: "saveOrder"`, butuh PIN), termasuk tahap pesanan.
- **Kolom tab Pesanan:** `kode, waktu, sumber (web/admin), nama, wa, cara_terima, alamat, items, items_json, subtotal, ongkir, diskon, total, dp, status_bayar, status_pesanan, metode_bayar, catatan, diubah`. Tahap pesanan: Baru → Diproses → Siap → Selesai / Batal.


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

> Sejak ada tab **Produk** di admin, tambah/ubah/hapus produk, harga, promo, foto, dan stok dilakukan dari `admin.html#produk`, tanpa commit. Bagian di bawah ini hanya untuk data cadangan di `data/products.js` dan pengaturan lain (nomor WA, hari PO, QRIS, rekening).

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

Satu halaman untuk istri, tiga tab. Saat dibuka, muncul layar **Masuk Admin**: isi kode admin (= `ADMIN_PIN`) sekali. Kode dicek ke Apps Script; centang **Ingat di perangkat ini** supaya tidak perlu isi lagi di HP/laptop itu (tanpa centang, kode hilang saat tab ditutup). Tombol **Keluar** di pojok kanan atas menghapus kode dari perangkat. Kalau `ADMIN_PIN` diganti, perangkat yang tersimpan otomatis diminta masuk ulang.

> Layar masuk hanya menutup tampilan. Pengaman sebenarnya tetap di Apps Script: data pesanan dan data internal produk hanya dikirim kalau PIN benar.


- **Pesanan** (PIN): daftar pesanan (otomatis dari website + pesanan manual), filter per PO, ringkasan uang masuk, rekap produksi. **Klik satu pesanan** untuk membuka detailnya: edit data & item, isi ongkir/diskon/DP, ubah status bayar dan tahap, lalu Simpan, Download PNG/PDF invoice, atau Kirim ke WA pembeli. Tombol **+ Pesanan manual** untuk pesanan dari chat biasa.
- **Produk** (PIN): tambah/edit/arsip produk (foto, nama, deskripsi, kelompok, format, harga, harga promo, varian, status stok, sumber/vendor, harga modal). Status stok bisa diubah langsung dari daftar.
- **Status sistem**: cek QRIS, rekening, koneksi Apps Script (versi Code.gs), dan sumber data produk.

Alamat lama `/invoice.html`, `admin.html#invoice`, dan `admin.html#stok` otomatis diarahkan ke tab yang baru.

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

**Kalau `Code.gs` diubah nanti:** Deploy → **Manage deployments** → ikon pensil → Version: **New version** → Deploy. URL tetap sama. Kalau versi baru butuh izin tambahan (misalnya Google Drive untuk foto produk), Google akan meminta **Authorize access** lagi.

**Keamanan:** PIN dicek di Apps Script, tidak tersimpan di kode website. Salah PIN 5 kali, penyimpanan dikunci 10 menit.

## 6. Riwayat pesanan

- Saat pembeli menekan **Kirim pesanan via WhatsApp**, pesanannya dicatat ke tab `Pesanan` di Google Sheet (kode, waktu, nama, no. WA, item, total, cara terima, metode bayar) dengan tahap **Baru**. Pencatatan aktif kalau `recordOrders: true` di `data/products.js`.
- Pembeli bisa batal mengirim chat, jadi cocokkan dengan WA yang masuk, lalu ubah tahap: Baru → Diproses → Siap → Selesai, atau Batal.
- Pesanan yang sudah diubah admin tidak bisa ditimpa lagi dari website.
- Dari tab Invoice, tombol **Simpan ke daftar pesanan** menyimpan/memperbarui pesanan (ongkir, diskon, DP, status bayar).
- Membaca daftar pesanan wajib PIN karena berisi data pribadi pembeli. Jangan bagikan Google Sheet ke publik.

**Setiap kali `apps-script/Code.gs` berubah:** tempel ulang di Apps Script → Save → Deploy → Manage deployments → pensil → Version: **New version** → Deploy.

## Loading state

- **File:** [loader.css](loader.css) + logo SVG per huruf yang ditempel langsung di `index.html` dan `admin.html` (tanpa library, ±10 KB setelah dikompres).
- **Splash:** website pembeli (krem, sekali per sesi browser) dan admin (oranye, tiap dibuka). Tampil minimal 0,6 detik, maksimal 1,5 detik, lalu fade out 0,3 detik. Kalau data Google belum datang setelah 1,5 detik, splash tetap hilang dan bagian yang belum siap menampilkan loading kecil.
- **Loading kecil di admin:** bunga pink berputar + kartu skeleton di daftar Pesanan dan Produk, tombol Simpan/Masuk/Salin/Pindahin foto, dan Status sistem.
- **Atur durasi:** ubah angka `600` (minimal) dan `1500` (maksimal) di script splash pada `index.html`/`admin.html`.
- HP dengan pengaturan "kurangi gerakan" otomatis mendapat animasi yang lebih halus.

## Cara kerja order

Pengunjung menambah menu ke keranjang. Tombol **Kirim pesanan via WhatsApp** membuka chat ke nomor admin dengan pesan otomatis berisi daftar pesanan, total, nama, dan catatan. Website ini tidak memproses pembayaran.
