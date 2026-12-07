/* =========================================================
   DATA PRODUK MADRE KITCHEN
   ---------------------------------------------------------
   Cara edit:
   - Ganti harga  : ubah angka di "price" (tanpa titik, contoh 63000)
   - Tambah produk: copy satu blok { ... }, paste, lalu ganti isinya
   - Hapus produk : hapus satu blok { ... } beserta komanya
   - Foto         : taruh file di images/products/ lalu tulis namanya di "image"
   - Varian harga : isi "variants" (lihat contoh Cheesecake Brownies Large)
   - category     : "cup" | "box" | "asin"
   - badge        : label kecil di pojok foto (boleh dikosongkan "")
   - status       : (opsional) "ready" | "po" | "habis". Biasanya diatur dari halaman admin → tab Stok
   ========================================================= */

window.SITE = {
  brand: "Madre Kitchen",
  whatsapp: "6282167907079",          // format internasional, tanpa + dan spasi
  whatsappDisplay: "+62 821-6790-7079",
  instagram: "madrekicchin",
  location: "Jatikramat, Bekasi",
  poDay: "Rabu",

  // Stok: URL Web App Google Apps Script (lihat apps-script/Code.gs). Kosong "" = semua produk pakai "status" di bawah.
  stockApi: "https://script.google.com/macros/s/AKfycbzB6IWjA9Os-6f_V-Un2C1avSt5WGuDecpfw-KRVtGv_ve8ZgZBl6FQCN-RjzlbEpTdsw/exec",
  // Catat otomatis setiap pesanan yang dikirim ke WhatsApp ke Google Sheet (tab Pesanan)
  recordOrders: true,
  // Status default kalau stok online belum tersambung: "ready" | "po" | "habis"
  defaultStatus: "po",

  qris: {
    payload: "00020101021126610016ID.CO.SHOPEE.WWW01189360091800224252490208224252490303UMI51440014ID.CO.QRIS.WWW0215ID10254427583850303UMI5204581253033605802ID5908By Madre6006BEKASI61051742162070703A016304C3B1",
    mode: "dynamic",
    merchant: "By Madre",
    nmid: "ID1025442758385"
  },

  payment: {
    bank: "BCA",
    accountName: "Chairunnisa",
    accountNumber: "7650457760",
    note: "Mohon kirim bukti transfer ke WhatsApp Madre Kitchen ya. Terima kasih!"
  }
};

window.PRODUCTS = [
  {
    id: "cheesecake-brownies-cup",
    name: "Cheesecake Brownies Cup",
    category: "cup",
    badge: "Cup Series",
    price: 10000,
    image: "images/products/cheesecake-brownies-cup.webp",
    desc: "Brownies fudgy dengan lapisan cheesecake yang dipanggang sampai keemasan. Pas buat satu orang."
  },
  {
    id: "oatmeal-brownies-cup",
    name: "Oatmeal Brownies Cup",
    category: "cup",
    badge: "Cup Series",
    price: 10000,
    image: "images/products/oatmeal-brownies-cup.webp",
    desc: "Oatmeal brownies cokelat pekat dengan permukaan crinkle mengkilap, porsi cup."
  },
  {
    id: "matcha-oatmeal-cup",
    name: "Matcha Oatmeal Brownies Cup",
    category: "cup",
    badge: "Cup Series",
    price: 10000,
    image: "images/products/matcha-oatmeal-cup.webp",
    desc: "Versi matcha dari oatmeal brownies favorit, porsi cup."
  },
  {
    id: "carrot-cake-cup",
    name: "Carrot Cake Cup",
    category: "cup",
    badge: "Cup Series",
    price: 10000,
    image: "images/products/carrot-cake-cup.webp",
    desc: "Carrot cake lembut dengan frosting krim di atasnya, porsi cup."
  },
  {
    id: "brownies-mix-3-rasa",
    name: "Brownies Mix 3 Rasa",
    category: "box",
    badge: "Best buat icip",
    price: 63000,
    image: "images/products/brownies-mix-3-rasa.webp",
    desc: "Satu box isi tiga rasa: Oatmeal Brownies, Cheesecake Brownies, dan Matcha Oatmeal Brownies."
  },
  {
    id: "brownies-2-rasa",
    name: "Brownies 2 Rasa",
    category: "box",
    badge: "Box",
    price: 63000,
    image: "images/products/brownies-2-rasa.webp",
    desc: "Satu box isi dua rasa: Oatmeal Brownies dan Cheesecake Brownies."
  },
  {
    id: "oatmeal-cheese-filling",
    name: "Oatmeal Brownies Cheese Filling",
    category: "box",
    badge: "Box",
    price: 65000,
    image: "images/products/oatmeal-cheese-filling.webp",
    desc: "Oatmeal brownies dengan isian keju lembut di tengahnya."
  },
  {
    id: "oatmeal-almond",
    name: "Oatmeal Brownies Almond",
    category: "box",
    badge: "Box",
    price: 63000,
    image: "images/products/oatmeal-almond.webp",
    desc: "Oatmeal brownies dengan taburan almond slice di atasnya."
  },
  {
    id: "matcha-oatmeal-medium",
    name: "Matcha Oatmeal Brownies",
    category: "box",
    badge: "Medium",
    price: 60000,
    image: "images/products/matcha-oatmeal-medium.webp",
    desc: "Matcha oatmeal brownies satu loyang ukuran medium."
  },
  {
    id: "carrot-cake-medium",
    name: "Carrot Cake",
    category: "box",
    badge: "Medium",
    price: 60000,
    image: "images/products/carrot-cake-medium.webp",
    desc: "Carrot cake ukuran medium dengan frosting krim dan taburan kacang."
  },
  {
    id: "cheesecake-brownies-large",
    name: "Cheesecake Brownies",
    category: "box",
    badge: "Large 22×22",
    price: 130000,
    variants: [
      { label: "Normal", price: 130000 },
      { label: "Extra Thick", price: 180000 }
    ],
    image: "images/products/cheesecake-brownies-large.webp",
    desc: "Cheesecake brownies satu loyang besar 22×22 cm. Pilih yang normal atau extra thick."
  },
  {
    id: "potato-au-gratin-cup",
    name: "Potato Au Gratin Cup",
    category: "asin",
    badge: "Cup Series",
    price: 10000,
    image: "images/products/potato-au-gratin-cup.webp",
    desc: "Lapisan kentang disiram saus bolognese daging dan keju, dipanggang sampai kecokelatan."
  },
  {
    id: "macaroni-schotel-cup",
    name: "Macaroni Schotel Cup",
    category: "asin",
    badge: "Cup Series",
    price: 10000,
    image: "images/products/macaroni-schotel-cup.webp",
    desc: "Macaroni schotel porsi cup, dipanggang sampai kejunya keemasan."
  },
  {
    id: "macaroni-schotel-large",
    name: "Macaroni Schotel Chicken & Cheese",
    category: "asin",
    badge: "Large 22×22",
    price: 160000,
    image: "images/products/macaroni-schotel-large.webp",
    desc: "Macaroni schotel ayam dan keju satu loyang besar 22×22 cm. Cocok buat acara keluarga."
  }
];
