// LOGIKA CONTROLLER ADMIN SETUP & MAPS PICKER
(function() {
  const PIN_FALLBACK = "1234";
  let currentPin = PIN_FALLBACK;
  let adminMap = null;
  let storePinMarker = null;
  let adminCircleRadius = null;

  // DOM Elements
  const authBox = document.getElementById("admin-auth-box");
  const mainPanel = document.getElementById("admin-main-panel");
  const pinInput = document.getElementById("admin-pin-input");
  const btnLogin = document.getElementById("btn-admin-login");
  const saveAlert = document.getElementById("save-alert");
  const btnSave = document.getElementById("btn-save-all-settings");
  const btnAdmGps = document.getElementById("btn-adm-gps");

  // Inputs Toko
  const storeNameInput = document.getElementById("adm-store-name");
  const ownerWaInput = document.getElementById("adm-owner-wa");
  const storeStatusInput = document.getElementById("adm-store-status");
  const minDpInput = document.getElementById("adm-min-dp");
  const storeAddressInput = document.getElementById("adm-store-address");
  const ribbonColorsInput = document.getElementById("adm-ribbon-colors");

  // Inputs Maps & Ongkir
  const latInput = document.getElementById("adm-lat");
  const lngInput = document.getElementById("adm-lng");
  const freeKmInput = document.getElementById("adm-free-km");
  const rateKmInput = document.getElementById("adm-rate-km");

  // Inputs Harga
  const pSingle = document.getElementById("adm-price-single");
  const pCouple = document.getElementById("adm-price-couple");
  const pPack5 = document.getElementById("adm-price-pack5");
  const pBox = document.getElementById("adm-price-box");
  const pPaperbag = document.getElementById("adm-price-paperbag");
  const pRibbon = document.getElementById("adm-price-ribbon");
  const pGreeting = document.getElementById("adm-price-greeting");
  const pBundle = document.getElementById("adm-price-bundle");
  const pDesign = document.getElementById("adm-price-design");

  // 1. Inisialisasi awal & baca data dari Google Sheets / config.js
  async function loadInitialData() {
    // Muat default dari config.js
    storeNameInput.value = APP_CONFIG.store.name || "MugCustom Studio";
    ownerWaInput.value = APP_CONFIG.store.ownerWhatsappNumber || "6281234567890";
    storeAddressInput.value = APP_CONFIG.store.address || "Jl. Pendidikan No. 45";
    latInput.value = APP_CONFIG.store.latitude || -6.175392;
    lngInput.value = APP_CONFIG.store.longitude || 106.827153;
    freeKmInput.value = APP_CONFIG.shippingRules.freeDistanceKm || 3.0;
    rateKmInput.value = APP_CONFIG.shippingRules.ratePerKm || 2000;
    minDpInput.value = APP_CONFIG.fallback.minDp || 10000;
    ribbonColorsInput.value = "Merah Maroon, Biru Navy, Gold, Soft Pink, Hitam";

    // Harga default
    pSingle.value = 22000;
    pCouple.value = 45000;
    pPack5.value = 100000;
    pBox.value = 2000;
    pPaperbag.value = 2000;
    pRibbon.value = 1500;
    pGreeting.value = 1500;
    pBundle.value = 5000;
    pDesign.value = 3000;

    // Jika URL Google Apps Script ada, tarik data ter-update
    if (APP_CONFIG.googleAppsScriptUrl && APP_CONFIG.googleAppsScriptUrl.trim() !== "") {
      try {
        const res = await fetch(APP_CONFIG.googleAppsScriptUrl);
        const data = await res.json();
        if (data && data.status === "success") {
          if (data.config) {
            if (data.config.admin_pin) currentPin = data.config.admin_pin.toString().trim();
            if (data.config.nama_toko) storeNameInput.value = data.config.nama_toko;
            if (data.config.nomor_wa_owner) ownerWaInput.value = data.config.nomor_wa_owner;
            if (data.config.alamat_toko) storeAddressInput.value = data.config.alamat_toko;
            if (data.config.titik_lat_toko) latInput.value = data.config.titik_lat_toko;
            if (data.config.titik_lng_toko) lngInput.value = data.config.titik_lng_toko;
            if (data.config.radius_gratis_km) freeKmInput.value = data.config.radius_gratis_km;
            if (data.config.tarif_ongkir_per_km) rateKmInput.value = data.config.tarif_ongkir_per_km;
            if (data.config.status_toko) storeStatusInput.value = data.config.status_toko;
            if (data.config.minimal_dp) minDpInput.value = data.config.minimal_dp;
            if (data.config.pilihan_warna_pita) ribbonColorsInput.value = data.config.pilihan_warna_pita;
          }

          if (data.pricing) {
            if (data.pricing.mug_satuan) pSingle.value = data.pricing.mug_satuan.price;
            if (data.pricing.paket_couple_2) pCouple.value = data.pricing.paket_couple_2.price;
            if (data.pricing.promo_paket_5) pPack5.value = data.pricing.promo_paket_5.price;
            if (data.pricing.box_window) pBox.value = data.pricing.box_window.price;
            if (data.pricing.paperbag_kraft) pPaperbag.value = data.pricing.paperbag_kraft.price;
            if (data.pricing.pita_satin) pRibbon.value = data.pricing.pita_satin.price;
            if (data.pricing.kartu_ucapan) pGreeting.value = data.pricing.kartu_ucapan.price;
            if (data.pricing.paket_kado_komplit) pBundle.value = data.pricing.paket_kado_komplit.price;
            if (data.pricing.jasa_desain) pDesign.value = data.pricing.jasa_desain.price;
          }
        }
      } catch (err) {
        console.warn("Menggunakan data default lokal:", err);
      }
    }
  }

  // 2. Login PIN
  btnLogin.addEventListener("click", () => {
    const entered = pinInput.value.trim();
    if (entered === currentPin || entered === PIN_FALLBACK) {
      authBox.style.display = "none";
      mainPanel.style.display = "block";
      initAdminMap();
    } else {
      alert("PIN Admin salah! Silakan periksa kembali atau gunakan PIN default 1234.");
      pinInput.value = "";
      pinInput.focus();
    }
  });

  pinInput.addEventListener("keypress", (e) => {
    if (e.key === "Enter") btnLogin.click();
  });

  // 3. Inisialisasi Peta Admin untuk tentukan titik rumah
  function initAdminMap() {
    const lat = parseFloat(latInput.value) || -6.175392;
    const lng = parseFloat(lngInput.value) || 106.827153;

    if (typeof L === "undefined") return;

    if (!adminMap) {
      adminMap = L.map("admin-map").setView([lat, lng], 14);

      L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
        attribution: '&copy; OpenStreetMap contributors'
      }).addTo(adminMap);

      const storeIcon = L.divIcon({
        className: 'admin-store-pin',
        html: '<div style="background:#EA580C; color:white; width:36px; height:36px; border-radius:50%; display:flex; align-items:center; justify-content:center; font-size:18px; box-shadow:0 3px 8px rgba(0,0,0,0.3); border:2px solid white;">🏪</div>',
        iconSize: [36, 36],
        iconAnchor: [18, 36]
      });

      storePinMarker = L.marker([lat, lng], { draggable: true, icon: storeIcon }).addTo(adminMap);
      storePinMarker.bindPopup("<b>Titik Rumah / Toko Anda</b><br>Geser pin merah ini ke rumahmu!").openPopup();

      const freeRadiusMeter = (parseFloat(freeKmInput.value) || 3.0) * 1000;
      adminCircleRadius = L.circle([lat, lng], {
        color: '#EA580C',
        fillColor: '#F97316',
        fillOpacity: 0.15,
        radius: freeRadiusMeter
      }).addTo(adminMap);

      storePinMarker.on("dragend", function(e) {
        const pos = e.target.getLatLng();
        latInput.value = pos.lat.toFixed(6);
        lngInput.value = pos.lng.toFixed(6);
        adminCircleRadius.setLatLng(pos);
      });

      adminMap.on("click", function(e) {
        storePinMarker.setLatLng(e.latlng);
        latInput.value = e.latlng.lat.toFixed(6);
        lngInput.value = e.latlng.lng.toFixed(6);
        adminCircleRadius.setLatLng(e.latlng);
      });

      freeKmInput.addEventListener("input", function() {
        const r = (parseFloat(freeKmInput.value) || 1) * 1000;
        adminCircleRadius.setRadius(r);
      });
    } else {
      setTimeout(() => adminMap.invalidateSize(), 200);
    }
  }

  // 4. Deteksi GPS Rumah Owner
  btnAdmGps.addEventListener("click", () => {
    if (!navigator.geolocation) {
      alert("Browser tidak mendukung GPS.");
      return;
    }
    btnAdmGps.innerText = "⏳ Mendeteksi lokasi rumah...";
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const lat = pos.coords.latitude;
        const lng = pos.coords.longitude;
        latInput.value = lat.toFixed(6);
        lngInput.value = lng.toFixed(6);

        if (adminMap && storePinMarker && adminCircleRadius) {
          const newPos = [lat, lng];
          storePinMarker.setLatLng(newPos);
          adminCircleRadius.setLatLng(newPos);
          adminMap.setView(newPos, 15);
        }
        btnAdmGps.innerText = "✓ Berhasil Didapatkan";
        setTimeout(() => {
          btnAdmGps.innerText = "📍 Deteksi Lokasi Rumah Saya Sekarang (GPS)";
        }, 3000);
      },
      (err) => {
        alert("Gagal mendeteksi lokasi otomatis. Silakan geser pin merah di peta.");
        btnAdmGps.innerText = "📍 Deteksi Lokasi Rumah Saya Sekarang (GPS)";
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  });

  // 5. Simpan Semua Pengaturan ke Google Sheets
  btnSave.addEventListener("click", async () => {
    const cleanWa = ownerWaInput.value.replace(/[^0-9]/g, "");
    if (!cleanWa) {
      alert("Nomor WhatsApp Owner wajib diisi!");
      ownerWaInput.focus();
      return;
    }

    const payload = {
      action: "update_settings",
      settings: {
        nama_toko: storeNameInput.value.trim(),
        nomor_wa_owner: cleanWa,
        alamat_toko: storeAddressInput.value.trim(),
        titik_lat_toko: latInput.value.trim(),
        titik_lng_toko: lngInput.value.trim(),
        radius_gratis_km: freeKmInput.value.trim(),
        tarif_ongkir_per_km: rateKmInput.value.trim(),
        status_toko: storeStatusInput.value,
        minimal_dp: minDpInput.value.trim(),
        pilihan_warna_pita: ribbonColorsInput.value.trim()
      },
      pricing: {
        mug_satuan: pSingle.value.trim(),
        paket_couple_2: pCouple.value.trim(),
        promo_paket_5: pPack5.value.trim(),
        box_window: pBox.value.trim(),
        paperbag_kraft: pPaperbag.value.trim(),
        pita_satin: pRibbon.value.trim(),
        kartu_ucapan: pGreeting.value.trim(),
        paket_kado_komplit: pBundle.value.trim(),
        jasa_desain: pDesign.value.trim()
      }
    };

    btnSave.disabled = true;
    btnSave.innerText = "⏳ Sedang Menyimpan ke Google Sheets...";

    if (APP_CONFIG.googleAppsScriptUrl && APP_CONFIG.googleAppsScriptUrl.trim() !== "") {
      try {
        await fetch(APP_CONFIG.googleAppsScriptUrl, {
          method: "POST",
          mode: "no-cors",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload)
        });
        saveAlert.style.display = "block";
        window.scrollTo({ top: 0, behavior: "smooth" });
        setTimeout(() => {
          saveAlert.style.display = "none";
        }, 5000);
      } catch (e) {
        alert("Gagal terhubung ke Google Apps Script: " + e.message);
      }
    } else {
      alert("Pengaturan tersimpan lokal di form. Pastikan kamu sudah menempelkan Google Apps Script Web App URL di config.js agar tersimpan permanen di cloud Google Sheets!");
      saveAlert.style.display = "block";
    }

    btnSave.disabled = false;
    btnSave.innerText = "💾 Simpan Semua Pengaturan ke Database";
  });

  document.addEventListener("DOMContentLoaded", loadInitialData);
})();
