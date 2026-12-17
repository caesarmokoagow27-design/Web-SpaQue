/* SpaQue - Dashboard admin
   Tugas admin: memantau dan menjalankan antrean
   (Terima -> Mulai layani -> Selesai, atau Batal),
   melihat pesanan hari ini / mendatang / semua / per tanggal,
   dan mendaftarkan pelanggan walk-in (nomor antrean otomatis).
   Perubahan langsung tampil di halaman Antrean pelanggan. */
(function () {
  "use strict";
  if (typeof bolehLanjut === "undefined" || !bolehLanjut) return;

  var S = SpaQue;
  S.pasangNavbarAdmin();

  var rentang = "hari";      // hari | mendatang | semua | tanggal
  var tanggalPilih = "";     // dipakai kalau rentang = tanggal
  var filter = "semua";      // filter status
  var grafikSudahDigulir = false;   // <-- BARIS BARU

  function badge(status) {
    return '<span class="badge ' + status + '">' + S.LABEL_STATUS[status] + "</span>";
  }

  function tombolAksi(p) {
    var id = ' data-id="' + p.id + '"';
    var batal = '<button type="button" class="btn-kecil bahaya" data-aksi="batal"' + id + ">Batal</button>";
    var hariIni = p.tanggal === S.hariIni();
    if (p.status === "menunggu") return '<button type="button" class="btn-kecil" data-aksi="diterima"' + id + ">Terima</button>" + batal;
    if (p.status === "diterima") {
      return (hariIni ? '<button type="button" class="btn-kecil gelap" data-aksi="berlangsung"' + id + ">Mulai layani</button>" : "") + batal;
    }
    if (p.status === "berlangsung") return '<button type="button" class="btn-kecil" data-aksi="selesai"' + id + ">Selesai</button>" + batal;
    return '<span style="color:var(--muted)">—</span>';
  }

  /* ---------- Ringkasan, grafik, terapis (khusus hari ini) ---------- */
  function renderRingkasan(set, hari) {
    var aktif = hari.filter(function (p) { return p.status !== "batal"; });
    var jumlah = function (st) { return hari.filter(function (p) { return p.status === st; }).length; };

    document.getElementById("tgl-admin").textContent = S.tanggalPanjang(S.hariIni()) + "  ·  Ringkasan dan kendali antrean hari ini";
    document.getElementById("info-kapasitas").innerHTML =
      '<span class="chip">' + set.jumlahTerapis + " terapis</span>" +
      '<span class="chip">Buka ' + S.tampilJam(set.jamBuka) + " – " + S.tampilJam(set.jamTutup) + "</span>";

    var kartu = [
      ["Total antrean hari ini", aktif.length, jumlah("batal") + " dibatalkan", "var(--forest)"],
      ["Menunggu dan diterima", jumlah("menunggu") + jumlah("diterima"), "siap dijalankan", "#c79a2b"],
      ["Sedang berlangsung", jumlah("berlangsung"), "dari kapasitas " + set.jumlahTerapis + " terapis", "var(--sage)"],
      ["Selesai", jumlah("selesai"), "hari ini", "#9aa39b"]
    ];
    document.getElementById("stat-admin").innerHTML = kartu.map(function (k) {
      return '<div class="kartu-stat"><div class="label"><i style="background:' + k[3] + '"></i>' + k[0] + "</div>" +
        '<div class="isi"><span class="angka">' + k[1] + '</span><span class="ket">' + k[2] + "</span></div></div>";
    }).join("");

    /* Grafik: pesanan tidak dibatalkan, dikelompokkan per jam mulai */
    var buka = parseInt(set.jamBuka, 10), tutup = Math.ceil(S.keMenit(set.jamTutup) / 60);
    var hitung = {}, maks = 2;
    aktif.forEach(function (p) {
      var j = parseInt(p.jamMulai, 10);
      hitung[j] = (hitung[j] || 0) + 1;
      if (hitung[j] > maks) maks = hitung[j];
    });
    var jamSekarang = new Date().getHours();
    var tinggi = 190 - 28;
    var garis = "", kolom = "";
    var langkahGaris = maks <= 4 ? 1 : Math.ceil(maks / 4);
    for (var v = 0; v <= maks; v += langkahGaris) {
      garis += '<div class="garis' + (v === 0 ? " dasar" : "") + '" style="bottom:' + (v / maks * tinggi) + 'px"><span>' + v + "</span></div>";
    }
    for (var j = buka; j < tutup; j++) {
      var n = hitung[j] || 0;
      kolom += '<div class="kolom">' + (n ? '<div class="batang' + (j === jamSekarang ? " kini" : "") + '" style="height:' + (n / maks * tinggi) + 'px"><b>' + n + "</b></div>" : "") +
        '<span class="jam">' + S.dua(j) + ".00</span></div>";
    }
    var elGrafik = document.getElementById("grafik");
    elGrafik.style.minWidth = (30 + Math.max(tutup - buka, 1) * 46) + "px";   // tiap jam min. 46px -> di HP grafik bisa digeser
    elGrafik.innerHTML = garis + '<div class="kolom-wrap">' + kolom + "</div>";
    if (!grafikSudahDigulir) {
      grafikSudahDigulir = true;
      var wrap = elGrafik.parentNode, kini = Math.min(Math.max(jamSekarang, buka), tutup - 1);
      wrap.scrollLeft = Math.max(0, 30 + (kini - buka) * 46 - wrap.clientWidth / 2);
    }
    /* Terapis: tiap terapis menampilkan siapa yang sedang dilayani */
    var dilayani = S.sedangDilayani();
    var dipakai = {};
    dilayani.forEach(function (p) { if (p.terapis) dipakai[p.terapis] = p; });
    dilayani.forEach(function (p) {            // pesanan lama tanpa nomor terapis
      if (p.terapis) return;
      for (var t = 1; t <= set.jumlahTerapis; t++) if (!dipakai[t]) { dipakai[t] = p; break; }
    });
    var cepat = '<p class="label-kecil">SEDANG DILAYANI</p>';
    for (var t = 1; t <= set.jumlahTerapis; t++) {
      var p = dipakai[t];
      cepat += p
        ? '<div class="item-cepat"><span class="terapis">Terapis ' + t + "</span><b>" + S.esc(p.kode) + "</b><span>" + S.esc(S.namaPelangganDari(p)) +
          '</span><button type="button" class="btn-kecil" data-aksi="selesai" data-id="' + p.id + '">Selesai</button></div>'
        : '<div class="item-cepat kosong-terapis"><span class="terapis">Terapis ' + t + "</span><span>Tersedia</span></div>";
    }
    var tunggu = S.daftarTunggu();
    var berikut = tunggu.filter(function (x) { return x.status === "diterima"; })[0] || tunggu[0];
    cepat += '<p class="label-kecil">BERIKUTNYA</p>';
    cepat += berikut ? '<div class="item-cepat putih"><b>' + S.esc(berikut.kode) + "</b><span>" + S.esc(S.namaPelangganDari(berikut)) + " · " + S.tampilJam(berikut.jamMulai) + "</span>" +
      (berikut.status === "diterima"
        ? '<button type="button" class="btn-kecil gelap" data-aksi="berlangsung" data-id="' + berikut.id + '">Mulai layani</button>'
        : '<button type="button" class="btn-kecil" data-aksi="diterima" data-id="' + berikut.id + '">Terima</button>') + "</div>"
      : '<p class="tidak-ada">Tidak ada antrean menunggu.</p>';
    document.getElementById("aksi-cepat").innerHTML = cepat;
  }

  /* ---------- Tabel pesanan ---------- */
  function ambilDaftar() {
    var hariIni = S.hariIni();
    var semua = S.urutkanPesanan(S.semuaPesanan());
    var daftar;
    if (rentang === "hari") daftar = semua.filter(function (p) { return p.tanggal === hariIni; });
    else if (rentang === "mendatang") daftar = semua.filter(function (p) { return p.tanggal > hariIni; });
    else if (rentang === "tanggal") daftar = semua.filter(function (p) { return p.tanggal === tanggalPilih; });
    else daftar = semua.slice().reverse();   // semua pesanan: terbaru di atas
    return daftar;
  }

  var JUDUL = { hari: "Pesanan hari ini", mendatang: "Pesanan mendatang", semua: "Semua pesanan", tanggal: "Pesanan tanggal " };

  function renderTabel() {
    document.querySelectorAll("#tab-rentang button").forEach(function (b) {
      b.setAttribute("aria-selected", String(b.dataset.rentang === rentang));
    });
    document.getElementById("reset-tanggal").classList.toggle("sembunyi", rentang !== "tanggal");
    document.getElementById("filter-tanggal").value = rentang === "tanggal" ? tanggalPilih : "";
    document.getElementById("h-tabel").textContent = JUDUL[rentang] + (rentang === "tanggal" ? S.tanggalPendek(tanggalPilih) : "");

    var pilihan = ["semua"].concat(S.STATUS);
    var elFilter = document.getElementById("filter");
    var gulirLama = elFilter.scrollLeft;   // jaga posisi geser saat daftar dirender ulang
    elFilter.classList.add("filter-gulir");
    elFilter.innerHTML = pilihan.map(function (f) {
      return '<button type="button" class="chip-filter" data-filter="' + f + '" aria-pressed="' + (f === filter) + '">' + (f === "semua" ? "Semua status" : S.LABEL_STATUS[f]) + "</button>";
    }).join("");

    elFilter.scrollLeft = gulirLama;
    var aktifChip = elFilter.querySelector('[aria-pressed="true"]');
    if (aktifChip && aktifChip.offsetLeft + aktifChip.offsetWidth > elFilter.scrollLeft + elFilter.clientWidth) {
      elFilter.scrollLeft = aktifChip.offsetLeft - 16;   // chip terpilih yang tersembunyi ikut digeser ke tampilan
    }

    var daftar = ambilDaftar();
    var tampil = daftar.filter(function (p) { return filter === "semua" || p.status === filter; });
    document.getElementById("jumlah-tabel").textContent = tampil.length + " pesanan";

    document.getElementById("isi-tabel").innerHTML = tampil.map(function (p) {
      var layanan = S.cariLayanan(p.layananId);
      var tanda = p.status === "berlangsung" && p.terapis ? ' <span class="redup">T' + p.terapis + "</span>" : "";
      return '<tr><td class="kode">' + S.esc(p.kode) + "</td><td>" + S.esc(S.namaPelangganDari(p)) + "</td><td>" + S.esc(layanan ? layanan.nama : "-") + "</td>" +
        '<td class="redup">' + S.esc(S.tanggalPendek(p.tanggal)) + "</td><td>" + S.rentangJam(p) + '</td><td class="redup">' + S.LABEL_JENIS[p.jenis] + "</td>" +
        "<td>" + badge(p.status) + tanda + '</td><td><div class="aksi">' + tombolAksi(p) + "</div></td></tr>";
    }).join("");

    var kosong = document.getElementById("tabel-kosong");
    kosong.classList.toggle("sembunyi", tampil.length > 0);
    if (!tampil.length) {
      kosong.querySelector("h3").textContent = daftar.length ? "Tidak ada pesanan dengan status ini" : "Belum ada pesanan";
    }
  }

  function render() {
    renderRingkasan(S.pengaturan(), S.pesananHariIni());
    renderTabel();
  }

  /* ---------- Form walk-in ---------- */
  var pilihLayanan = document.getElementById("walkin-layanan");
  pilihLayanan.innerHTML = S.semuaLayanan().map(function (l) {
    return '<option value="' + l.id + '">' + S.esc(l.nama) + " · " + l.durasiMenit + " menit</option>";
  }).join("");

  document.getElementById("form-walkin").addEventListener("submit", function (e) {
    e.preventDefault();
    var galat = document.getElementById("walkin-galat");
    var hasil = document.getElementById("walkin-hasil");
    var nama = document.getElementById("walkin-nama");
    var res = S.buatWalkin(nama.value, pilihLayanan.value);
    if (!res.ok) {
      galat.textContent = res.pesan;
      galat.classList.remove("sembunyi");
      hasil.classList.add("sembunyi");
      return;
    }
    galat.classList.add("sembunyi");
    var p = res.pesanan;
    var l = S.cariLayanan(p.layananId);
    var est = S.teksEstimasi(p);
    hasil.innerHTML = "<b>" + S.esc(p.kode) + "</b>" + S.esc(p.namaPelanggan) + " · " + S.esc(l.nama) +
      "<br>Mulai " + S.tampilJam(p.jamMulai) + " – " + S.tampilJam(p.jamSelesai) + " · " + (est === "Giliran Anda" ? "bisa langsung dilayani" : "tunggu sekitar " + est);
    hasil.classList.remove("sembunyi");
    nama.value = "";
    S.toast("Pelanggan langsung terdaftar: " + p.kode, "sukses");
    render();
  });

  /* ---------- Pendengar ---------- */
  document.addEventListener("click", function (e) {
    var aksi = e.target.closest("[data-aksi]");
    if (aksi) {
      var hasil = S.ubahStatus(aksi.dataset.id, aksi.dataset.aksi);
      if (!hasil.ok) S.toast(hasil.pesan, "error");
      else S.toast(hasil.pesanan.kode + ": " + S.LABEL_STATUS[hasil.pesanan.status], "sukses");
      render();
      return;
    }
    var f = e.target.closest("[data-filter]");
    if (f) { filter = f.dataset.filter; renderTabel(); return; }
    var tab = e.target.closest("[data-rentang]");
    if (tab) { rentang = tab.dataset.rentang; renderTabel(); }
  });

  document.getElementById("filter-tanggal").addEventListener("change", function (e) {
    if (e.target.value) { rentang = "tanggal"; tanggalPilih = e.target.value; }
    else { rentang = "hari"; }
    renderTabel();
  });
  document.getElementById("reset-tanggal").addEventListener("click", function () {
    rentang = "hari"; renderTabel();
  });

  document.getElementById("isi-contoh").addEventListener("click", function () {
    S.isiDataContoh();
    S.toast("Data contoh untuk hari ini sudah diisi.", "sukses");
    render();
  });

  document.getElementById("hapus-semua").addEventListener("click", function () {
    if (!window.confirm("Hapus semua pesanan? Tindakan ini tidak bisa dibatalkan.")) return;
    S.hapusSemuaPesanan();
    S.toast("Semua pesanan dihapus.", "info");
    render();
  });

  S.perbarui(render);
})();
