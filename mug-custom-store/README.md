# DUAL-FOLDER ARCHITECTURE: MUG CUSTOM STORE

Proyek ini telah dipisahkan menjadi **2 FOLDER UTAMA** sesuai kebutuhan deployment:

```
mug-custom-store/
├── public/                 <--- [FOLDER 1] Upload ini ke Netlify (Frontend)
│   ├── index.html          (Halaman katalog, customizer kalkulator, checkout)
│   ├── style.css           (Desain tampilan UI modern & responsif)
│   ├── script.js           (Sinkronisasi real-time & WhatsApp generator)
│   ├── config.js           (Cukup paste Web App URL Google Script di sini)
│   └── _redirects          (Routing Netlify)
│
└── backend-gs/             <--- [FOLDER 2] Salin ini ke Google Apps Script
    └── Code.gs             (Backend otomatis membuat 3 tabel Google Sheets)
```

---

## ⚡ CARA KERJA & KEUNGGULAN SISTEM

### 1. FOLDER `backend-gs` (Google Apps Script - Database Otomatis)
File `Code.gs` memiliki fungsi `autoSetupAllTables()`. Anda **TIDAK PERLU** membuat kolom atau tabel manual di Google Sheets!

Begitu Anda deploy dan buka spreadsheet:
* **Sheet 1: `Pengaturan_Toko`** dibuat otomatis:
  - Berisi nomor WA Owner (`nomor_wa_owner`), Nama Toko, Pesan Pembuka, dan Info Rekening.
  - Jika Anda mengganti nomor WA Owner di Google Sheets, website akan otomatis membaca nomor baru tersebut!
* **Sheet 2: `Daftar_Harga`** dibuat otomatis:
  - Berisi tabel katalog produk (Mug Satuan Rp 22.000, Paket 5 Mug Rp 100.000, Box Rp 2.000, Paper Bag Rp 2.000, Pita Rp 1.500, Kartu Ucapan Rp 1.500, Jasa Desain Rp 3.000, Paket Komplit Rp 5.000) lengkap dengan kolom modal dan untung bersih.
* **Sheet 3: `Data_Pesanan`** dibuat otomatis:
  - Menampung seluruh rekapan pemesanan pembeli (Order ID, Tanggal, Nama, No WA, Paket, Add-ons, Warna Pita, Desain, Kartu Ucapan, Total Biaya, Estimasi Untung Bersih, dan Link Langsung Chat ke WA Pembeli).

#### Cara Deploy `backend-gs`:
1. Buat Google Sheets kosong di Google Drive.
2. Klik menu **Ekstensi > Apps Script**.
3. Copy-paste seluruh isi `backend-gs/Code.gs`.
4. Klik **Deploy > New deployment > Web app**.
   - *Execute as*: **Me**
   - *Who has access*: **Anyone**
5. Salin URL Web App yang muncul.

---

### 2. FOLDER `public` (Netlify Frontend)
Folder `public` berisi semua file statis yang siap di-deploy ke Netlify.

1. Buka file `public/config.js`, masukkan URL Web App yang Anda dapatkan tadi:
   ```javascript
   const APP_CONFIG = {
     googleAppsScriptUrl: "PASTE_URL_WEB_APP_DISINI"
   };
   ```
2. Login ke [Netlify.com](https://app.netlify.com).
3. Di bagian **Sites**, pilih **Deploy manually**.
4. **Drag & Drop hanya folder `public`** ke kotak Netlify!
5. Website Anda langsung online dan terhubung dengan Google Sheets!
