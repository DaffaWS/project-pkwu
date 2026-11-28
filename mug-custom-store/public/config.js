// KONFIGURASI WEB, TOKO, GOOGLE APPS SCRIPT & RADIUS ONGKIR MAPS
const APP_CONFIG = {
  // Web App URL dari deployment Google Apps Script (Code.gs)
  googleAppsScriptUrl: "https://script.google.com/a/macros/smk.belajar.id/s/AKfycbxI2BC_HS9kukUMzTUmsM_TF11IORzY1XlFOTQb2K3NedTYUBvtzIv1KLRG_bi0oS1vHQ/exec",

  // Konfigurasi Toko & Lokasi Owner
  store: {
    name: "MugCustom Studio",
    tagline: "Custom Mug Estetik & Kemasan Kado Premium",
    ownerWhatsappNumber: "6281234567890", // Bisa diubah dari adminsetup atau Google Sheets
    address: "Jl. Pendidikan No. 45 (Dekat SMKN / TKJ), Kota Anda",
    
    // Koordinat Rumah/Toko Owner (Bisa diatur dari halaman /adminsetup)
    latitude: -6.175392,
    longitude: 106.827153
  },

  // Pengaturan Pengiriman Berdasarkan Jarak (km)
  shippingRules: {
    freeDistanceKm: 3.0,
    ratePerKm: 2000,
    maxCourierDistanceKm: 15.0
  },

  fallback: {
    storeName: "MugCustom Studio",
    ownerWhatsappNumber: "6281234567890",
    welcomeMessage: "Halo Admin! Saya mau order mug custom dari web.",
    minDp: 10000
  }
};
