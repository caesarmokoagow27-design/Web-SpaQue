/* SpaQue - halaman Pemesanan (pelanggan)
   Pelanggan memilih layanan, tanggal, lalu jam mulai yang masih kosong.
   (Pelanggan walk-in tidak lewat sini: admin yang mendaftarkan di tempat.) */
(function () {
  "use strict";
  if (typeof bolehLanjut === "undefined" || !bolehLanjut) return;

  var S = SpaQue;
  S.pasangNavbar("pemesanan");
  S.pasangFooter();

  var params = new URLSearchParams(window.location.search);
  var pengguna = S.penggunaAktif();

  var awalLayanan = S.cariLayanan(params.get("layanan"));
  var hari = new Date();
  var state = {
    layananId: awalLayanan ? awalLayanan.id : null,
    tanggal: S.hariIni(),
    jam: null,
    bulan: { y: hari.getFullYear(), m: hari.getMonth() }
  };

  var el = {
    pilihLayanan: document.getElementById("pilih-layanan"),
    areaTanggal: document.getElementById("area-tanggal"),
    areaJam: document.getElementById("area-jam"),
    galat: document.getElementById("galat")
  };

  /* ---------- Kartu info di bawah ringkasan ---------- */
  function aturInfo() {
    document.getElementById("tautan-lain").innerHTML =
      "<h3>Sudah di lokasi?</h3><p>Pelanggan yang datang langsung didaftarkan oleh admin dan langsung mendapat nomor antrean. Pantau nomormu di halaman Antrean.</p>" +
      '<a href="antrean.html">Lihat antrean hari ini &rarr;</a>';
  }

  /* ---------- 1. Layanan ---------- */
  function renderLayanan() {
    el.pilihLayanan.innerHTML = S.semuaLayanan().map(function (l) {
      return '<button type="button" class="opsi-layanan" role="radio" aria-checked="' + (l.id === state.layananId) + '" data-id="' + l.id + '">' +
        '<span class="nama">' + S.esc(l.nama) + "</span>" +
        '<span class="info">' + l.durasiMenit + " menit &nbsp;·&nbsp; " + S.rupiah(l.harga) + "</span></button>";
    }).join("");
  }

  el.pilihLayanan.addEventListener("click", function (e) {
    var tombol = e.target.closest(".opsi-layanan");
    if (!tombol) return;
    state.layananId = Number(tombol.dataset.id);
    state.jam = null;
    bersihkanGalat();
    renderLayanan();
    renderJam();
    renderRingkasan();
  });

  /* ---------- 2. Tanggal ---------- */
  function batasTanggal() {
    var maks = new Date();
    maks.setDate(maks.getDate() + S.BATAS_HARI_KE_DEPAN);
    return S.tanggalIso(maks);
  }

  function renderTanggal() {
    var y = state.bulan.y, m = state.bulan.m;
    var sekarang = new Date();
    var bulanIni = y === sekarang.getFullYear() && m === sekarang.getMonth();
    var maks = new Date(); maks.setDate(maks.getDate() + S.BATAS_HARI_KE_DEPAN);
    var bulanMaks = y === maks.getFullYear() && m === maks.getMonth();
    var awal = (new Date(y, m, 1).getDay() + 6) % 7; // Senin = 0
    var jumlahHari = new Date(y, m + 1, 0).getDate();
    var hariIni = S.hariIni(), batas = batasTanggal();

    var sel = ["Sen", "Sel", "Rab", "Kam", "Jum", "Sab", "Min"].map(function (h) { return '<span class="hari">' + h + "</span>"; }).join("");
    for (var i = 0; i < awal; i++) sel += '<span class="kosong-sel"></span>';
    for (var d = 1; d <= jumlahHari; d++) {
      var iso = y + "-" + S.dua(m + 1) + "-" + S.dua(d);
      var kelas = [];
      if (iso === hariIni) kelas.push("hari-ini");
      if (iso === state.tanggal) kelas.push("dipilih");
      var mati = iso < hariIni || iso > batas;
      sel += '<button type="button" class="' + kelas.join(" ") + '" data-tgl="' + iso + '"' + (mati ? " disabled" : "") +
        (iso === state.tanggal ? ' aria-pressed="true"' : "") + ' aria-label="' + S.tanggalPanjang(iso) + '">' + d + "</button>";
    }

    el.areaTanggal.innerHTML =
      '<div class="tanggal-wrap"><div>' +
      '<div class="kal-kepala"><h3>' + S.NAMA_BULAN[m] + " " + y + "</h3>" +
      '<div class="kal-nav"><button type="button" id="bln-mundur" aria-label="Bulan sebelumnya"' + (bulanIni ? " disabled" : "") + '>&lsaquo;</button>' +
      '<button type="button" id="bln-maju" aria-label="Bulan berikutnya"' + (bulanMaks ? " disabled" : "") + '>&rsaquo;</button></div></div>' +
      '<div class="kal-grid">' + sel + "</div></div>" +
      '<div class="info-tanggal"><div class="label">Tanggal dipilih</div>' +
      '<div class="nilai">' + S.esc(S.tanggalPanjang(state.tanggal)) + "</div>" +
      '<ul class="legenda"><li><i class="l-ini"></i>Hari ini</li><li><i class="l-pilih"></i>Tanggal dipilih</li><li><i class="l-lewat"></i>Sudah lewat, tidak bisa dipilih</li></ul></div></div>';
  }

  el.areaTanggal.addEventListener("click", function (e) {
    var tgl = e.target.closest("[data-tgl]");
    if (tgl && !tgl.disabled) {
      state.tanggal = tgl.dataset.tgl;
      state.jam = null;
      bersihkanGalat();
      renderTanggal(); renderJam(); renderRingkasan();
      return;
    }
    if (e.target.closest("#bln-mundur")) { geserBulan(-1); }
    if (e.target.closest("#bln-maju")) { geserBulan(1); }
  });

  function geserBulan(arah) {
    var d = new Date(state.bulan.y, state.bulan.m + arah, 1);
    state.bulan = { y: d.getFullYear(), m: d.getMonth() };
    renderTanggal();
  }

  /* ---------- 3. Jam ---------- */
  function renderJam() {
    if (!state.layananId) {
      el.areaJam.innerHTML = '<p class="pesan-kosong">Pilih layanan dulu untuk melihat jam yang masih kosong.</p>';
      return;
    }
    var daftar = S.slotKosong(state.tanggal, state.layananId, pengguna.id);
    if (state.jam && daftar.indexOf(state.jam) === -1) state.jam = null;

    if (!daftar.length) {
      var tutup = state.tanggal === S.hariIni() && S.sekarangMenit() >= S.keMenit(S.pengaturan().jamTutup);
      el.areaJam.innerHTML = '<p class="pesan-kosong">' + (tutup
        ? "Hari ini sudah tutup. Silakan pilih tanggal lain."
        : "Tidak ada jam kosong pada tanggal ini. Coba tanggal lain atau layanan yang lebih singkat.") + "</p>";
      return;
    }

    el.areaJam.innerHTML = '<div class="grid-slot" role="group" aria-label="Jam mulai">' + daftar.map(function (j) {
      return '<button type="button" class="slot" data-jam="' + j + '" aria-pressed="' + (j === state.jam) + '">' + S.tampilJam(j) + "</button>";
    }).join("") + "</div>" +
      '<p class="catatan">Hanya jam yang masih kosong yang ditampilkan. Pilihan tiap 15 menit, menyesuaikan durasi layanan.</p>';
  }

  el.areaJam.addEventListener("click", function (e) {
    var tombol = e.target.closest("[data-jam]");
    if (!tombol) return;
    state.jam = tombol.dataset.jam;
    bersihkanGalat();
    renderJam();
    renderRingkasan();
  });

  /* ---------- Ringkasan ---------- */
  function renderRingkasan() {
    var l = S.cariLayanan(state.layananId);
    document.getElementById("r-layanan").textContent = l ? l.nama : "–";
    document.getElementById("r-tanggal").textContent = S.tanggalPendek(state.tanggal);
    document.getElementById("r-durasi").textContent = l ? l.durasiMenit + " menit" : "–";
    document.getElementById("r-total").textContent = l ? S.rupiah(l.harga) : "–";
    var jamTeks = "–";
    if (l && state.jam) {
      jamTeks = S.tampilJam(state.jam) + " – " + S.tampilJam(S.keJam(S.keMenit(state.jam) + l.durasiMenit));
    }
    document.getElementById("r-jam").textContent = jamTeks;

    var est = "–";
    if (state.jam) {
      if (state.tanggal === S.hariIni()) {
        var sisa = S.keMenit(state.jam) - S.sekarangMenit();
        est = sisa <= 0 ? "Giliran Anda" : "± " + S.teksDurasi(sisa);
      } else {
        est = S.selisihHari(state.tanggal) + " hari lagi";
      }
    }
    document.getElementById("r-estimasi").textContent = est;
  }

  /* ---------- Konfirmasi ---------- */
  function tampilkanGalat(pesan) {
    el.galat.textContent = pesan;
    el.galat.classList.remove("sembunyi");
  }
  function bersihkanGalat() {
    el.galat.textContent = "";
    el.galat.classList.add("sembunyi");
  }

  document.getElementById("konfirmasi").addEventListener("click", function () {
    if (!state.layananId) { tampilkanGalat("Pilih layanan terlebih dahulu."); return; }
    if (!state.tanggal) { tampilkanGalat("Pilih tanggal terlebih dahulu."); return; }
    if (!state.jam) { tampilkanGalat("Pilih jam mulai terlebih dahulu."); return; }

    var hasil = S.buatPesanan({
      penggunaId: pengguna.id,
      layananId: state.layananId,
      tanggal: state.tanggal,
      jamMulai: state.jam,
      jenis: "booking"
    });

    if (!hasil.ok) {
      tampilkanGalat(hasil.pesan);
      state.jam = null;
      renderJam();
      renderRingkasan();
      return;
    }
    // Setiap pemesanan berakhir di halaman Antrean
    var tujuan = "antrean.html?baru=" + encodeURIComponent(hasil.pesanan.kode);
    if (hasil.pesanan.tanggal !== S.hariIni()) tujuan += "#saya";
    window.location.href = tujuan;
  });

  /* ---------- Mulai ---------- */
  aturInfo();
  renderLayanan();
  renderTanggal();
  S.perbarui(function () {
    renderJam();
    renderRingkasan();
  });
})();
