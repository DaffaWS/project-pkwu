/**
 * GOOGLE APPS SCRIPT BACKEND (Code.gs)
 * Mug Custom Store - Auto Setup & Database System dengan Maps Pengiriman & Admin Setup API
 */

function onOpen() {
  autoSetupAllTables();
}

function autoSetupAllTables() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();

  // 1. SETUP TABEL PENGATURAN TOKO
  var sheetConfig = ss.getSheetByName("Pengaturan_Toko");
  if (!sheetConfig) {
    sheetConfig = ss.insertSheet("Pengaturan_Toko");
    var configHeaders = ["Key", "Nilai", "Keterangan"];
    sheetConfig.getRange(1, 1, 1, 3).setValues([configHeaders])
      .setBackground("#1E293B").setFontColor("#FFFFFF").setFontWeight("bold");

    var defaultConfigs = [
      ["nama_toko", "MugCustom Studio", "Nama brand toko Anda"],
      ["nomor_wa_owner", "6281234567890", "Nomor WhatsApp Owner (Format 62)"],
      ["alamat_toko", "Jl. Pendidikan No. 45 (Dekat SMKN / TKJ)", "Alamat untuk opsi ambil di toko"],
      ["titik_lat_toko", "-6.175392", "Latitude Rumah / Toko"],
      ["titik_lng_toko", "106.827153", "Longitude Rumah / Toko"],
      ["radius_gratis_km", "3.0", "Jarak maksimal gratis ongkir (KM)"],
      ["tarif_ongkir_per_km", "2000", "Tarif ongkir per km jika melebihi radius gratis"],
      ["status_toko", "BUKA", "Status toko: BUKA / TUTUP"],
      ["minimal_dp", "10000", "Nominal minimal DP per mug (Rp)"],
      ["pilihan_warna_pita", "Merah Maroon, Biru Navy, Gold, Soft Pink, Hitam", "Pilihan warna pita yang muncul di form (pisahkan koma)"],
      ["admin_pin", "1234", "PIN Keamanan Masuk Halaman Admin Setup"]
    ];

    sheetConfig.getRange(2, 1, defaultConfigs.length, 3).setValues(defaultConfigs);
    sheetConfig.autoResizeColumns(1, 3);
  }

  // 2. SETUP TABEL DAFTAR HARGA
  var sheetPricing = ss.getSheetByName("Daftar_Harga");
  if (!sheetPricing) {
    sheetPricing = ss.insertSheet("Daftar_Harga");
    var pricingHeaders = ["ID Item", "Nama Item / Add-On", "Harga Jual (Rp)", "Modal (Rp)", "Untung Bersih (Rp)", "Status Aktif"];
    sheetPricing.getRange(1, 1, 1, 6).setValues([pricingHeaders])
      .setBackground("#0F766E").setFontColor("#FFFFFF").setFontWeight("bold");

    var defaultPricing = [
      ["mug_satuan", "Mug Custom Satuan (Free Desain Standar)", 22000, 10000, 12000, "AKTIF"],
      ["paket_couple_2", "Paket Couple / Bestie (2 Pcs Sambung)", 45000, 20000, 25000, "AKTIF"],
      ["promo_paket_5", "Promo Paket 5 Mug (Boleh beda desain)", 100000, 50000, 50000, "AKTIF"],
      ["box_window", "+ Box Mug Window (1 Jendela Depan)", 2000, 1000, 1000, "AKTIF"],
      ["paperbag_kraft", "+ Paper Bag Kraft (Cokelat)", 2000, 0, 2000, "AKTIF"],
      ["pita_satin", "+ Pita Satin (Ikat simpul)", 1500, 400, 1100, "AKTIF"],
      ["kartu_ucapan", "+ Kartu Ucapan / Hang Tag Tebal", 1500, 200, 1300, "AKTIF"],
      ["jasa_desain", "+ Jasa Desain Khusus / Ilustrasi", 3000, 0, 3000, "AKTIF"],
      ["paket_kado_komplit", "PAKET KADO KOMPLIT (Semua Kemasan)", 5000, 1600, 3400, "AKTIF"]
    ];

    sheetPricing.getRange(2, 1, defaultPricing.length, 6).setValues(defaultPricing);
    sheetPricing.autoResizeColumns(1, 6);
  }

  // 3. SETUP TABEL DATA PESANAN DENGAN PENGIRIMAN & MAPS
  var sheetOrders = ss.getSheetByName("Data_Pesanan");
  if (!sheetOrders) {
    sheetOrders = ss.insertSheet("Data_Pesanan");
    var orderHeaders = [
      "Order ID",
      "Tanggal & Waktu",
      "Nama Pemesan",
      "Nomor WhatsApp",
      "Kategori / Catatan",
      "Paket Mug",
      "Jumlah (Pcs)",
      "Pilihan Add-Ons",
      "Warna Pita",
      "Detail Desain",
      "Isi Kartu Ucapan",
      "Metode Pengiriman",
      "Jarak (KM)",
      "Biaya Ongkir (Rp)",
      "Detail Alamat Kirim",
      "Link Google Maps Titik Rumah",
      "Metode Pembayaran",
      "Total Biaya (Rp)",
      "Estimasi Untung (Rp)",
      "Status Pesanan",
      "Link WA Chat"
    ];

    sheetOrders.getRange(1, 1, 1, orderHeaders.length).setValues([orderHeaders])
      .setBackground("#312E81").setFontColor("#FFFFFF").setFontWeight("bold");
    sheetOrders.setFrozenRows(1);
    sheetOrders.autoResizeColumns(1, orderHeaders.length);
  }

  var defaultSheet1 = ss.getSheetByName("Sheet1");
  if (defaultSheet1 && ss.getSheets().length > 1) {
    try { ss.deleteSheet(defaultSheet1); } catch (e) {}
  }
}

function doGet(e) {
  autoSetupAllTables();

  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sheetConfig = ss.getSheetByName("Pengaturan_Toko");
  var sheetPricing = ss.getSheetByName("Daftar_Harga");

  var configData = {};
  if (sheetConfig) {
    var cRows = sheetConfig.getDataRange().getValues();
    for (var i = 1; i < cRows.length; i++) {
      if (cRows[i][0]) {
        configData[cRows[i][0].toString().trim()] = cRows[i][1];
      }
    }
  }

  var pricingData = {};
  if (sheetPricing) {
    var pRows = sheetPricing.getDataRange().getValues();
    for (var j = 1; j < pRows.length; j++) {
      var id = pRows[j][0];
      if (id) {
        pricingData[id] = {
          name: pRows[j][1],
          price: Number(pRows[j][2]),
          cost: Number(pRows[j][3]),
          profit: Number(pRows[j][4]),
          active: pRows[j][5] === "AKTIF"
        };
      }
    }
  }

  var response = {
    status: "success",
    timestamp: new Date().toISOString(),
    config: configData,
    pricing: pricingData
  };

  return ContentService.createTextOutput(JSON.stringify(response))
    .setMimeType(ContentService.MimeType.JSON);
}

function doPost(e) {
  var lock = LockService.getScriptLock();
  lock.tryLock(15000);

  try {
    autoSetupAllTables();

    var ss = SpreadsheetApp.getActiveSpreadsheet();

    var data = {};
    if (e.postData && e.postData.contents) {
      try {
        data = JSON.parse(e.postData.contents);
      } catch (err) {
        data = e.parameter;
      }
    } else {
      data = e.parameter;
    }

    // 1. JIKA REQUEST ADALAH UPDATE PENGATURAN DARI HALAMAN ADMIN SETUP
    if (data.action === "update_settings") {
      var sheetConfig = ss.getSheetByName("Pengaturan_Toko");
      if (sheetConfig) {
        var cRows = sheetConfig.getDataRange().getValues();
        var keys = Object.keys(data.settings || {});

        for (var k = 0; k < keys.length; k++) {
          var targetKey = keys[k];
          var targetVal = data.settings[targetKey];
          var found = false;

          for (var r = 1; r < cRows.length; r++) {
            if (cRows[r][0].toString().trim() === targetKey) {
              sheetConfig.getRange(r + 1, 2).setValue(targetVal);
              found = true;
              break;
            }
          }

          if (!found) {
            sheetConfig.appendRow([targetKey, targetVal, "Ditambahkan dari Admin Setup"]);
          }
        }
      }

      // Update harga jika disertakan
      if (data.pricing) {
        var sheetPricing = ss.getSheetByName("Daftar_Harga");
        if (sheetPricing) {
          var pRows = sheetPricing.getDataRange().getValues();
          var priceKeys = Object.keys(data.pricing);

          for (var pk = 0; pk < priceKeys.length; pk++) {
            var pId = priceKeys[pk];
            var pVal = Number(data.pricing[pId]);

            for (var pr = 1; pr < pRows.length; pr++) {
              if (pRows[pr][0].toString().trim() === pId) {
                sheetPricing.getRange(pr + 1, 3).setValue(pVal);
                var cost = Number(pRows[pr][3]);
                sheetPricing.getRange(pr + 1, 5).setValue(pVal - cost); // Rehitung untung bersih
                break;
              }
            }
          }
        }
      }

      return ContentService.createTextOutput(JSON.stringify({
        status: "success",
        message: "Pengaturan toko & harga berhasil diperbarui di Google Sheets!"
      })).setMimeType(ContentService.MimeType.JSON);
    }

    // 2. JIKA REQUEST ADALAH ORDER MASUK DARI PEMBELI
    var sheetOrders = ss.getSheetByName("Data_Pesanan");
    var orderId = data.orderId || ("MUG-" + Utilities.formatDate(new Date(), "Asia/Jakarta", "yyMMdd-HHmmss"));
    var timestamp = Utilities.formatDate(new Date(), "Asia/Jakarta", "yyyy-MM-dd HH:mm:ss");
    var cleanWa = cleanPhone(data.customerPhone);

    var row = [
      orderId,
      timestamp,
      data.customerName || "-",
      "'" + (data.customerPhone || "-"),
      data.customerNote || "-",
      data.packageName || "-",
      Number(data.quantity) || 1,
      data.addonsList || "-",
      data.ribbonColor || "-",
      data.designNote || "-",
      data.cardGreeting || "-",
      data.deliveryMethod || "Ambil di Toko",
      data.deliveryDistanceKm ? Number(data.deliveryDistanceKm) : 0,
      Number(data.shippingCost) || 0,
      data.deliveryAddress || "-",
      data.mapsUrl || "-",
      data.paymentMethod || "Lunas",
      Number(data.totalPrice) || 0,
      Number(data.estimatedProfit) || 0,
      "Menunggu Konfirmasi",
      "https://wa.me/" + cleanWa
    ];

    sheetOrders.appendRow(row);

    return ContentService.createTextOutput(JSON.stringify({
      status: "success",
      orderId: orderId,
      message: "Pesanan & koordinat Maps berhasil disimpan ke Google Sheets!"
    })).setMimeType(ContentService.MimeType.JSON);

  } catch (error) {
    return ContentService.createTextOutput(JSON.stringify({
      status: "error",
      message: error.toString()
    })).setMimeType(ContentService.MimeType.JSON);
  } finally {
    lock.releaseLock();
  }
}

function cleanPhone(phone) {
  if (!phone) return "";
  var clean = phone.toString().replace(/[^0-9]/g, "");
  if (clean.indexOf("08") === 0) {
    clean = "628" + clean.substring(2);
  }
  return clean;
}
