// LOGIKA ORDER, PENGIRIMAN, LEAFLET/GOOGLE MAPS RADIUS & WHATSAPP GENERATOR
(function() {
  const state = {
    ownerWhatsappNumber: APP_CONFIG.store.ownerWhatsappNumber || APP_CONFIG.fallback.ownerWhatsappNumber,
    storeName: APP_CONFIG.store.name || APP_CONFIG.fallback.storeName,
    packageType: "single", // "single" | "couple" | "pack5"
    singleQuantity: 1,
    addons: {
      box: false,
      paperbag: false,
      ribbon: false,
      greeting: false,
      designService: false
    },
    ribbonColor: "Merah Maroon",
    isBundleActive: false,
    paymentMethod: "Lunas",
    
    // Delivery State
    deliveryType: "pickup", // "pickup" | "delivery"
    customerLocation: {
      lat: APP_CONFIG.store.latitude,
      lng: APP_CONFIG.store.longitude,
      distanceKm: 0,
      shippingCost: 0,
      addressDetail: ""
    },

    customer: {
      name: "",
      phone: "",
      note: "",
      designIdea: "",
      greetingText: ""
    }
  };

  let PRICES = {
    singleMug: 22000,
    coupleMug: 45000,
    pack5Mug: 100000,
    addons: {
      box: 2000,
      paperbag: 2000,
      ribbon: 1500,
      greeting: 1500,
      bundleDiscountPrice: 5000,
      designService: 3000
    },
    costs: {
      singleMug: 10000,
      coupleMug: 20000,
      pack5Mug: 50000,
      box: 1000,
      paperbag: 0,
      ribbon: 400,
      greeting: 200,
      bundleCost: 1600,
      designService: 0
    }
  };

  // Map variables
  let mapInstance = null;
  let storeMarker = null;
  let customerMarker = null;
  let storeRadiusCircle = null;

  // DOM Elements
  const optSingle = document.getElementById("opt-single");
  const optCouple = document.getElementById("opt-couple");
  const optPack5 = document.getElementById("opt-pack5");
  const singleQtyBox = document.getElementById("single-qty-box");
  const valQtySingle = document.getElementById("val-qty-single");
  const btnQtyMinus = document.getElementById("btn-qty-minus");
  const btnQtyPlus = document.getElementById("btn-qty-plus");

  // Polaroids banner
  const previewSingle = document.getElementById("preview-single");
  const previewCouple = document.getElementById("preview-couple");
  const previewPackaging = document.getElementById("preview-packaging");

  // Addons
  const chkBundle = document.getElementById("chk-bundle");
  const chkBox = document.getElementById("chk-box");
  const chkPaperbag = document.getElementById("chk-paperbag");
  const chkRibbon = document.getElementById("chk-ribbon");
  const chkGreeting = document.getElementById("chk-greeting");
  const chkDesignSvc = document.getElementById("chk-design-svc");

  const ribbonColorRow = document.getElementById("ribbon-color-row");
  const selectRibbonColor = document.getElementById("select-ribbon-color");
  const boxGreetingText = document.getElementById("box-greeting-text");

  // Delivery DOM
  const chipPickup = document.getElementById("chip-pickup");
  const chipDelivery = document.getElementById("chip-delivery");
  const pickupInfoBox = document.getElementById("pickup-info-box");
  const deliveryMapSection = document.getElementById("delivery-map-section");
  const btnGetGps = document.getElementById("btn-get-gps");
  const distanceKmLabel = document.getElementById("distance-km-label");
  const shippingFeeLabel = document.getElementById("shipping-fee-label");
  const inputAddress = document.getElementById("input-address");
  const storeAddressText = document.getElementById("store-address-text");

  // Inputs
  const inputName = document.getElementById("input-name");
  const inputPhone = document.getElementById("input-phone");
  const inputNote = document.getElementById("input-note");
  const inputDesign = document.getElementById("input-design");
  const inputGreeting = document.getElementById("input-greeting");

  // Summary
  const sumPkgTitle = document.getElementById("sum-pkg-title");
  const sumPkgPrice = document.getElementById("sum-pkg-price");
  const sumAddonsBox = document.getElementById("sum-addons-box");
  const sumShippingTitle = document.getElementById("sum-shipping-title");
  const sumShippingCost = document.getElementById("sum-shipping-cost");
  const sumGrandTotal = document.getElementById("sum-grand-total");
  const btnSubmitOrder = document.getElementById("btn-submit-order");

  // Modal
  const orderModal = document.getElementById("order-modal");
  const modalOrderCode = document.getElementById("modal-order-code");
  const modalWaLink = document.getElementById("modal-wa-link");
  const btnCloseModal = document.getElementById("btn-close-modal");

  // Haversine Formula untuk mengukur jarak akurat dalam KM antara 2 titik koordinat
  function calculateDistanceKm(lat1, lon1, lat2, lon2) {
    const R = 6371; // Radius bumi dalam kilometer
    const dLat = deg2rad(lat2 - lat1);
    const dLon = deg2rad(lon2 - lon1);
    const a =
      Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos(deg2rad(lat1)) * Math.cos(deg2rad(lat2)) *
      Math.sin(dLon / 2) * Math.sin(dLon / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return R * c; // Hasil dalam km
  }

  function deg2rad(deg) {
    return deg * (Math.PI / 180);
  }

  // Hitung Ongkir berdasarkan aturan radius toko
  function computeShippingCost(distKm) {
    const freeKm = APP_CONFIG.shippingRules.freeDistanceKm || 3.0;
    const ratePerKm = APP_CONFIG.shippingRules.ratePerKm || 2000;

    if (distKm <= freeKm) {
      return 0; // GRATIS ONGKIR
    } else {
      // Jarak lebih dari 3 km dikenakan biaya
      const extraKm = distKm - freeKm;
      // Pembulatan ke atas per km
      return Math.ceil(extraKm) * ratePerKm;
    }
  }

  // Inisialisasi Peta Leaflet
  function initMap() {
    const storeLat = APP_CONFIG.store.latitude;
    const storeLng = APP_CONFIG.store.longitude;

    if (typeof L === "undefined") {
      console.warn("Leaflet Map library belum dimuat.");
      return;
    }

    if (!mapInstance) {
      mapInstance = L.map("leaflet-map-container").setView([storeLat, storeLng], 13);

      // Gunakan tile OpenStreetMap
      L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
      }).addTo(mapInstance);

      // Marker Toko (Merah / Rumah)
      const storeIcon = L.divIcon({
        className: 'custom-store-pin',
        html: '<div style="background:#DC2626; color:white; width:34px; height:34px; border-radius:50%; display:flex; align-items:center; justify-content:center; font-size:18px; box-shadow:0 3px 8px rgba(0,0,0,0.3); border:2px solid white;">🏪</div>',
        iconSize: [34, 34],
        iconAnchor: [17, 34]
      });

      storeMarker = L.marker([storeLat, storeLng], { icon: storeIcon }).addTo(mapInstance);
      storeMarker.bindPopup(`<b>${APP_CONFIG.store.name}</b><br>Lokasi Rumah / Toko Owner`).openPopup();

      // Lingkaran Radius 3 KM Gratis Ongkir
      const freeKmRadius = (APP_CONFIG.shippingRules.freeDistanceKm || 3.0) * 1000;
      storeRadiusCircle = L.circle([storeLat, storeLng], {
        color: '#059669',
        fillColor: '#10B981',
        fillOpacity: 0.12,
        radius: freeKmRadius
      }).addTo(mapInstance);
      storeRadiusCircle.bindTooltip("Radius 3 KM: GRATIS ONGKIR", { permanent: false });

      // Marker Lokasi Pembeli (Bisa Digeser / Draggable)
      const custIcon = L.divIcon({
        className: 'custom-cust-pin',
        html: '<div style="background:#2563EB; color:white; width:36px; height:36px; border-radius:50%; display:flex; align-items:center; justify-content:center; font-size:18px; box-shadow:0 3px 8px rgba(0,0,0,0.3); border:2px solid white;">📍</div>',
        iconSize: [36, 36],
        iconAnchor: [18, 36]
      });

      // Default awal geser sedikit dari toko
      const initialCustLat = storeLat + 0.012;
      const initialCustLng = storeLng + 0.012;

      customerMarker = L.marker([initialCustLat, initialCustLng], {
        draggable: true,
        icon: custIcon
      }).addTo(mapInstance);

      customerMarker.bindPopup("<b>Lokasi Pengantaran Kamu</b><br>Geser pin ini ke atap rumahmu!").openPopup();

      updateDistanceAndShipping(initialCustLat, initialCustLng);

      // Event saat pin digeser pembeli
      customerMarker.on("dragend", function(e) {
        const pos = e.target.getLatLng();
        updateDistanceAndShipping(pos.lat, pos.lng);
      });

      // Event saat peta diklik
      mapInstance.on("click", function(e) {
        customerMarker.setLatLng(e.latlng);
        updateDistanceAndShipping(e.latlng.lat, e.latlng.lng);
      });
    } else {
      setTimeout(() => {
        mapInstance.invalidateSize();
      }, 200);
    }
  }

  function updateDistanceAndShipping(lat, lng) {
    const storeLat = APP_CONFIG.store.latitude;
    const storeLng = APP_CONFIG.store.longitude;

    const dist = calculateDistanceKm(storeLat, storeLng, lat, lng);
    const fee = computeShippingCost(dist);

    state.customerLocation.lat = lat;
    state.customerLocation.lng = lng;
    state.customerLocation.distanceKm = dist;
    state.customerLocation.shippingCost = fee;

    distanceKmLabel.innerText = `${dist.toFixed(1)} km`;

    if (fee === 0) {
      shippingFeeLabel.innerText = "GRATIS ONGKIR! (Rp 0)";
      shippingFeeLabel.style.color = "#059669";
    } else {
      shippingFeeLabel.innerText = formatRupiah(fee);
      shippingFeeLabel.style.color = "#EA580C";
    }

    calculateTotal();
  }

  // Deteksi GPS otomatis browser
  function detectUserGps() {
    if (!navigator.geolocation) {
      alert("Browser Anda tidak mendukung deteksi lokasi otomatis. Silakan geser pin di peta secara manual.");
      return;
    }

    btnGetGps.innerText = "⏳ Sedang mendeteksi...";

    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const lat = pos.coords.latitude;
        const lng = pos.coords.longitude;

        if (customerMarker && mapInstance) {
          customerMarker.setLatLng([lat, lng]);
          mapInstance.setView([lat, lng], 15);
          updateDistanceAndShipping(lat, lng);
        }
        btnGetGps.innerText = "✓ Lokasi Berhasil Dideteksi";
        setTimeout(() => {
          btnGetGps.innerText = "📍 Deteksi Lokasi Saya Otomatis (GPS)";
        }, 3000);
      },
      (err) => {
        alert("Gagal mendeteksi lokasi otomatis. Silakan geser pin di peta secara manual.");
        btnGetGps.innerText = "📍 Deteksi Lokasi Saya Otomatis (GPS)";
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  }

  async function fetchConfigFromSheet() {
    if (storeAddressText && APP_CONFIG.store.address) {
      storeAddressText.innerText = APP_CONFIG.store.address;
    }

    if (!APP_CONFIG.googleAppsScriptUrl || APP_CONFIG.googleAppsScriptUrl.trim() === "") {
      return;
    }

    try {
      const res = await fetch(APP_CONFIG.googleAppsScriptUrl);
      const data = await res.json();
      if (data && data.status === "success") {
        if (data.config && data.config.nomor_wa_owner) {
          state.ownerWhatsappNumber = data.config.nomor_wa_owner.toString().replace(/[^0-9]/g, "");
        }
        if (data.config && data.config.nama_toko) {
          state.storeName = data.config.nama_toko;
        }

        // Sinkronisasi opsi warna pita dari pengaturan admin
        if (data.config && data.config.pilihan_warna_pita && selectRibbonColor) {
          const rawColors = data.config.pilihan_warna_pita.split(",");
          const validColors = rawColors.map(c => c.trim()).filter(c => c.length > 0);
          if (validColors.length > 0) {
            selectRibbonColor.innerHTML = "";
            validColors.forEach((color, idx) => {
              const opt = document.createElement("option");
              opt.value = color;
              opt.textContent = color;
              if (idx === 0) opt.selected = true;
              selectRibbonColor.appendChild(opt);
            });
            state.ribbonColor = validColors[0];
          }
        }

        calculateTotal();
      }
    } catch (e) {
      console.log("Fallback lokal aktif:", e);
    }
  }

  function init() {
    fetchConfigFromSheet();

    // Toggle Delivery Type
    chipPickup.addEventListener("click", () => setDeliveryType("pickup"));
    chipDelivery.addEventListener("click", () => setDeliveryType("delivery"));

    btnGetGps.addEventListener("click", detectUserGps);

    // Pilih Paket
    optSingle.addEventListener("click", () => selectPackage("single"));
    optCouple.addEventListener("click", () => selectPackage("couple"));
    optPack5.addEventListener("click", () => selectPackage("pack5"));

    previewSingle.addEventListener("click", () => {
      selectPackage("single");
      scrollToOrder();
    });
    previewCouple.addEventListener("click", () => {
      selectPackage("couple");
      scrollToOrder();
    });
    previewPackaging.addEventListener("click", () => {
      setBundleState(true);
      scrollToOrder();
    });

    // Quantity Single
    btnQtyMinus.addEventListener("click", (e) => {
      e.stopPropagation();
      if (state.singleQuantity > 1) {
        state.singleQuantity--;
        valQtySingle.innerText = state.singleQuantity;
        calculateTotal();
      }
    });

    btnQtyPlus.addEventListener("click", (e) => {
      e.stopPropagation();
      state.singleQuantity++;
      valQtySingle.innerText = state.singleQuantity;
      calculateTotal();
    });

    // Bundle
    chkBundle.addEventListener("change", (e) => {
      setBundleState(e.target.checked);
    });

    // Addons
    [chkBox, chkPaperbag, chkRibbon, chkGreeting, chkDesignSvc].forEach(chk => {
      chk.addEventListener("change", handleAddonChange);
    });

    selectRibbonColor.addEventListener("change", (e) => {
      state.ribbonColor = e.target.value;
    });

    // Payment Toggle
    document.querySelectorAll(".payment-btn").forEach(btn => {
      btn.addEventListener("click", function() {
        document.querySelectorAll(".payment-btn").forEach(b => b.classList.remove("active"));
        this.classList.add("active");
        state.paymentMethod = this.getAttribute("data-pay");
      });
    });

    // Submit
    btnSubmitOrder.addEventListener("click", handleOrderSubmit);
    btnCloseModal.addEventListener("click", () => orderModal.classList.remove("show"));

    calculateTotal();
  }

  function setDeliveryType(type) {
    state.deliveryType = type;
    if (type === "pickup") {
      chipPickup.classList.add("active");
      chipDelivery.classList.remove("active");
      pickupInfoBox.style.display = "block";
      deliveryMapSection.style.display = "none";
      sumShippingTitle.innerText = "Metode: Ambil di Toko";
      sumShippingCost.innerText = "Rp 0";
      sumShippingCost.style.color = "#059669";
    } else {
      chipDelivery.classList.add("active");
      chipPickup.classList.remove("active");
      pickupInfoBox.style.display = "none";
      deliveryMapSection.style.display = "block";
      initMap();
    }
    calculateTotal();
  }

  function scrollToOrder() {
    document.getElementById("order-now").scrollIntoView({ behavior: "smooth" });
  }

  function selectPackage(type) {
    state.packageType = type;
    [optSingle, optCouple, optPack5].forEach(el => el.classList.remove("active"));
    [previewSingle, previewCouple].forEach(el => el.classList.remove("active-choice"));

    if (type === "single") {
      optSingle.classList.add("active");
      previewSingle.classList.add("active-choice");
      singleQtyBox.style.display = "flex";
    } else if (type === "couple") {
      optCouple.classList.add("active");
      previewCouple.classList.add("active-choice");
      singleQtyBox.style.display = "none";
    } else {
      optPack5.classList.add("active");
      singleQtyBox.style.display = "none";
    }

    calculateTotal();
  }

  function setBundleState(active) {
    state.isBundleActive = active;
    chkBundle.checked = active;

    chkBox.checked = active;
    chkPaperbag.checked = active;
    chkRibbon.checked = active;
    chkGreeting.checked = active;

    state.addons.box = active;
    state.addons.paperbag = active;
    state.addons.ribbon = active;
    state.addons.greeting = active;

    updateAddonUI();
    calculateTotal();
  }

  function handleAddonChange() {
    state.addons.box = chkBox.checked;
    state.addons.paperbag = chkPaperbag.checked;
    state.addons.ribbon = chkRibbon.checked;
    state.addons.greeting = chkGreeting.checked;
    state.addons.designService = chkDesignSvc.checked;

    if (state.addons.box && state.addons.paperbag && state.addons.ribbon && state.addons.greeting) {
      state.isBundleActive = true;
      chkBundle.checked = true;
    } else {
      state.isBundleActive = false;
      chkBundle.checked = false;
    }

    updateAddonUI();
    calculateTotal();
  }

  function updateAddonUI() {
    [chkBox, chkPaperbag, chkRibbon, chkGreeting, chkDesignSvc].forEach(chk => {
      const parent = chk.closest(".addon-row-item");
      if (chk.checked) {
        parent.classList.add("active");
      } else {
        parent.classList.remove("active");
      }
    });

    if (chkRibbon.checked) {
      ribbonColorRow.classList.add("show");
    } else {
      ribbonColorRow.classList.remove("show");
    }

    if (chkGreeting.checked) {
      boxGreetingText.style.display = "block";
    } else {
      boxGreetingText.style.display = "none";
    }
  }

  function calculateTotal() {
    let basePrice = 0;
    let baseCost = 0;
    let totalPcs = 0;
    let pkgLabel = "";

    if (state.packageType === "single") {
      totalPcs = state.singleQuantity;
      basePrice = PRICES.singleMug * totalPcs;
      baseCost = PRICES.costs.singleMug * totalPcs;
      pkgLabel = `1 Mug Custom Satuan (${totalPcs} pcs)`;
    } else if (state.packageType === "couple") {
      totalPcs = 2;
      basePrice = PRICES.coupleMug;
      baseCost = PRICES.costs.coupleMug;
      pkgLabel = "Paket Couple (2 Pcs Sambung)";
    } else {
      totalPcs = 5;
      basePrice = PRICES.pack5Mug;
      baseCost = PRICES.costs.pack5Mug;
      pkgLabel = "Promo Paket Geng (5 Pcs)";
    }

    sumPkgTitle.innerText = pkgLabel;
    sumPkgPrice.innerText = formatRupiah(basePrice);

    let addonsTotal = 0;
    let addonsCost = 0;
    let addonsHtml = "";

    if (state.isBundleActive) {
      addonsTotal += PRICES.addons.bundleDiscountPrice;
      addonsCost += PRICES.costs.bundleCost;
      addonsHtml += `
        <li class="sum-item">
          <span style="color: #92400E; font-weight: 700;">🎁 Paket Kado Komplit <small style="color:#059669;">(Hemat 2k)</small></span>
          <span style="font-weight: 700;">${formatRupiah(PRICES.addons.bundleDiscountPrice)}</span>
        </li>
      `;
    } else {
      if (state.addons.box) {
        addonsTotal += PRICES.addons.box;
        addonsCost += PRICES.costs.box;
        addonsHtml += `<li class="sum-item"><span>+ Box Mug Window (Depan)</span><span>${formatRupiah(PRICES.addons.box)}</span></li>`;
      }
      if (state.addons.paperbag) {
        addonsTotal += PRICES.addons.paperbag;
        addonsCost += PRICES.costs.paperbag;
        addonsHtml += `<li class="sum-item"><span>+ Paper Bag Kraft Cokelat</span><span>${formatRupiah(PRICES.addons.paperbag)}</span></li>`;
      }
      if (state.addons.ribbon) {
        addonsTotal += PRICES.addons.ribbon;
        addonsCost += PRICES.costs.ribbon;
        addonsHtml += `<li class="sum-item"><span>+ Pita Satin (${selectRibbonColor.value})</span><span>${formatRupiah(PRICES.addons.ribbon)}</span></li>`;
      }
      if (state.addons.greeting) {
        addonsTotal += PRICES.addons.greeting;
        addonsCost += PRICES.costs.greeting;
        addonsHtml += `<li class="sum-item"><span>+ Kartu Ucapan / Hang Tag</span><span>${formatRupiah(PRICES.addons.greeting)}</span></li>`;
      }
    }

    if (state.addons.designService) {
      addonsTotal += PRICES.addons.designService;
      addonsCost += PRICES.costs.designService;
      addonsHtml += `<li class="sum-item"><span>+ Jasa Desain Khusus</span><span>${formatRupiah(PRICES.addons.designService)}</span></li>`;
    }

    if (!addonsHtml) {
      addonsHtml = `<li class="sum-item" style="color: #94A3B8;"><span>Tanpa kemasan tambahan</span><span>Rp 0</span></li>`;
    }

    sumAddonsBox.innerHTML = addonsHtml;

    // Hitung Ongkir
    let shippingCost = 0;
    if (state.deliveryType === "delivery") {
      shippingCost = state.customerLocation.shippingCost;
      sumShippingTitle.innerText = `Kirim (${state.customerLocation.distanceKm.toFixed(1)} km)`;
      if (shippingCost === 0) {
        sumShippingCost.innerText = "GRATIS";
        sumShippingCost.style.color = "#059669";
      } else {
        sumShippingCost.innerText = formatRupiah(shippingCost);
        sumShippingCost.style.color = "#EA580C";
      }
    } else {
      sumShippingTitle.innerText = "Metode: Ambil di Toko";
      sumShippingCost.innerText = "Rp 0";
      sumShippingCost.style.color = "#059669";
    }

    const grandTotal = basePrice + addonsTotal + shippingCost;
    const totalCost = baseCost + addonsCost;
    const estimatedProfit = grandTotal - totalCost - (shippingCost > 0 ? (shippingCost * 0.4) : 0);

    sumGrandTotal.innerText = formatRupiah(grandTotal);

    return {
      totalPcs,
      basePrice,
      addonsTotal,
      shippingCost,
      grandTotal,
      estimatedProfit,
      pkgLabel
    };
  }

  function formatRupiah(num) {
    return new Intl.NumberFormat("id-ID", {
      style: "currency",
      currency: "IDR",
      maximumFractionDigits: 0
    }).format(num);
  }

  async function handleOrderSubmit(e) {
    e.preventDefault();

    const name = inputName.value.trim();
    const phone = inputPhone.value.trim();
    const note = inputNote.value.trim();
    const design = inputDesign.value.trim();
    const greeting = inputGreeting.value.trim();
    const addressDetail = inputAddress.value.trim();

    if (!name) {
      alert("Mohon tuliskan Nama Pemesan!");
      inputName.focus();
      return;
    }

    if (!phone) {
      alert("Mohon masukkan Nomor WhatsApp aktif!");
      inputPhone.focus();
      return;
    }

    if (state.deliveryType === "delivery" && !addressDetail) {
      alert("Mohon tuliskan detail alamat lengkap & patokan rumah untuk pengiriman kurir!");
      inputAddress.focus();
      return;
    }

    const calc = calculateTotal();

    const addonsArray = [];
    if (state.isBundleActive) {
      addonsArray.push(`Paket Kado Komplit (Box Window + Paper Bag + Pita Satin + Kartu Ucapan Hang Tag)`);
    } else {
      if (state.addons.box) addonsArray.push("Box Mug Window (1 Jendela Depan)");
      if (state.addons.paperbag) addonsArray.push("Paper Bag Kraft Cokelat");
      if (state.addons.ribbon) addonsArray.push(`Pita Satin (${selectRibbonColor.value})`);
      if (state.addons.greeting) addonsArray.push("Kartu Ucapan / Hang Tag");
    }
    if (state.addons.designService) addonsArray.push("Jasa Desain Khusus");

    const addonsString = addonsArray.length > 0 ? addonsArray.join(", ") : "Tanpa Kemasan Tambahan (Mug Saja)";
    const generatedOrderId = "MUG-" + Date.now().toString().slice(-6);

    // Google Maps Link koordinat titik lokasi pembeli
    const mapsLink = state.deliveryType === "delivery"
      ? `https://www.google.com/maps?q=${state.customerLocation.lat.toFixed(6)},${state.customerLocation.lng.toFixed(6)}`
      : "Ambil di Toko";

    const deliverySummaryText = state.deliveryType === "delivery"
      ? `🛵 Antar ke Rumah (Jarak: ${state.customerLocation.distanceKm.toFixed(1)} km, Ongkir: ${calc.shippingCost === 0 ? 'GRATIS' : formatRupiah(calc.shippingCost)})\n• Alamat: ${addressDetail}\n• Titik Maps: ${mapsLink}`
      : `🏪 Ambil di Toko / Self-Pickup (Rp 0)`;

    const orderData = {
      orderId: generatedOrderId,
      customerName: name,
      customerPhone: phone,
      customerNote: note || "-",
      packageName: calc.pkgLabel,
      quantity: calc.totalPcs,
      addonsList: addonsString,
      ribbonColor: state.addons.ribbon ? selectRibbonColor.value : "-",
      designNote: design || "Akan dikirim file via WhatsApp",
      cardGreeting: state.addons.greeting ? (greeting || "-") : "-",
      deliveryMethod: state.deliveryType === "delivery" ? "Diantar Kurir" : "Ambil di Toko",
      deliveryDistanceKm: state.deliveryType === "delivery" ? state.customerLocation.distanceKm.toFixed(1) : 0,
      shippingCost: calc.shippingCost,
      deliveryAddress: state.deliveryType === "delivery" ? addressDetail : APP_CONFIG.store.address,
      mapsUrl: mapsLink,
      paymentMethod: state.paymentMethod,
      totalPrice: calc.grandTotal,
      estimatedProfit: calc.estimatedProfit
    };

    btnSubmitOrder.disabled = true;
    btnSubmitOrder.innerText = "⏳ Menyimpan ke Database...";

    // Kirim data ke Google Apps Script
    if (APP_CONFIG.googleAppsScriptUrl && APP_CONFIG.googleAppsScriptUrl.trim() !== "") {
      try {
        await fetch(APP_CONFIG.googleAppsScriptUrl, {
          method: "POST",
          mode: "no-cors",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(orderData)
        });
      } catch (err) {
        console.warn("Gagal simpan ke Google Apps Script:", err);
      }
    }

    // Format WhatsApp Rapi
    const waText = 
`*FORMAT ORDER MUG CUSTOM* ☕✨
*ID Pesanan:* #${generatedOrderId}
--------------------------------------
*Nama Pemesan:* ${orderData.customerName}
*No. WhatsApp:* ${orderData.customerPhone} ${note ? `(${note})` : ''}

*1. Paket Mug:*
${orderData.packageName}

*2. Tambahan Kemasan:*
${orderData.addonsList} ${state.addons.ribbon ? `\n(Warna Pita: ${orderData.ribbonColor})` : ''}

*3. Detail Desain & Ucapan:*
• Konsep Desain: ${orderData.designNote}
• Isi Kartu Ucapan: ${orderData.cardGreeting}

*4. Pengiriman & Pengambilan:*
${deliverySummaryText}

*5. Pembayaran:*
• Metode: ${orderData.paymentMethod}
• *TOTAL BIAYA: ${formatRupiah(orderData.totalPrice)}*
--------------------------------------
Halo Owner MugCustom, saya sudah mengisi form order di website. Mohon dicek dan dikonfirmasi ya! 🙏`;

    const encodedWaText = encodeURIComponent(waText);
    const waUrl = `https://wa.me/${state.ownerWhatsappNumber}?text=${encodedWaText}`;

    modalOrderCode.innerText = `Kode Order: #${generatedOrderId}`;
    modalWaLink.href = waUrl;
    orderModal.classList.add("show");

    setTimeout(() => {
      window.open(waUrl, "_blank");
    }, 1000);

    btnSubmitOrder.disabled = false;
    btnSubmitOrder.innerHTML = `<span>Kirim Pesanan ke WhatsApp</span> <svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor"><path d="M12.04 2c-5.46 0-9.91 4.45-9.91 9.91 0 1.75.46 3.45 1.32 4.95L2.05 22l5.25-1.38c1.45.79 3.08 1.21 4.74 1.21 5.46 0 9.91-4.45 9.91-9.91 0-2.65-1.03-5.14-2.9-7.01A9.816 9.816 0 0 0 12.04 2z"/></svg>`;
  }

  document.addEventListener("DOMContentLoaded", init);
})();
