/* SpaQue - halaman Antrean (pelanggan)
   Dua tab: "Antrean hari ini" dan "Antrean saya" (pesanan di hari lain).
   Posisi dan estimasi tunggu dihitung ulang dari pesanan setiap kali tampil. */
(function () {
  "use strict";
  if (typeof bolehLanjut === "undefined" || !bolehLanjut) return;

  var S = SpaQue;
  S.pasangNavbar("antrean");
  S.pasangFooter();

  var pengguna = S.penggunaAktif();
  var panelHari = document.getElementById("panel-hari");
  var panelSaya = document.getElementById("panel-saya");
  var tabHari = document.getElementById("tab-hari");
  var tabSaya = document.getElementById("tab-saya");

  function badge(status) {
    return '<span class="badge ' + status + '">' + S.LABEL_STATUS[status] + "</span>";
  }

  /* ---------- Tab ---------- */
  function pilihTab(saya) {
    tabHari.setAttribute("aria-selected", String(!saya));
    tabSaya.setAttribute("aria-selected", String(saya));
    panelHari.classList.toggle("sembunyi", saya);
    panelSaya.classList.toggle("sembunyi", !saya);
    if (history.replaceState) history.replaceState(null, "", window.location.pathname + window.location.search + (saya ? "#saya" : ""));
  }
  tabHari.addEventListener("click", function () { pilihTab(false); });
  tabSaya.addEventListener("click", function () { pilihTab(true); });

  /* ---------- Tab 1: Antrean hari ini ---------- */
  var URUT_STATUS = ["menunggu", "diterima", "berlangsung", "selesai"];

  function pilihTiket(milik) {
    var aktif = milik.filter(function (p) { return p.status === "menunggu" || p.status === "diterima" || p.status === "berlangsung"; });
    if (aktif.length) return aktif[0];
    return milik.length ? milik[milik.length - 1] : null;
  }

  function renderHari() {
    var hari = S.pesananHariIni();
    var milik = hari.filter(function (p) { return p.penggunaId === pengguna.id; });
    var tiket = pilihTiket(milik);
    var tunggu = S.daftarTunggu();
    var dilayani = S.sedangDilayani();
    var teksDilayani = dilayani.length ? dilayani[0].kode : "Belum ada";
    var ketDilayani = dilayani.length > 1 ? "dan " + dilayani.slice(1).map(function (p) { return p.kode; }).join(", ") : "";
    var html = "";

    if (tiket) {
      var l = S.cariLayanan(tiket.layananId);
      var menunggu = tiket.status === "menunggu" || tiket.status === "diterima";
      var posisi = menunggu ? S.posisiAntrean(tiket) + " dari " + tunggu.length : (tiket.status === "berlangsung" ? "Dilayani" : "–");
      var ketPosisi = menunggu ? "antrean yang menunggu" : S.LABEL_STATUS[tiket.status].toLowerCase();
      var estimasi = S.teksEstimasi(tiket);
      var ketEstimasi = menunggu ? "jadwal " + S.tampilJam(tiket.jamMulai) + " − sekarang " + S.jamSekarang() : "";
      var lain = milik.length - 1;

      var idx = URUT_STATUS.indexOf(tiket.status);
      var batal = tiket.status === "batal";
      var progres = URUT_STATUS.map(function (s, i) {
        var kelas = batal ? "" : (i < idx ? "lalu" : (i === idx ? "kini" : ""));
        return '<div class="titik ' + kelas + '"><div class="lingkar"></div>' + S.LABEL_STATUS[s] + "</div>";
      }).join("");

      html +=
        '<div class="atas-antrean">' +
        '<div class="tiket"><div class="kecil">TIKET ANTREANMU</div>' +
        '<div class="kode">' + S.esc(tiket.kode) + "</div>" +
        '<div class="layanan">' + S.esc(l.nama) + " &nbsp;·&nbsp; " + l.durasiMenit + " menit</div>" +
        '<div class="jadwal">' + S.esc(S.tanggalPendek(tiket.tanggal)) + " &nbsp;·&nbsp; Jadwal " + S.rentangJam(tiket) + "</div>" +
        '<div class="kaki">' + badge(tiket.status) + '<span class="jenis">' + (tiket.jenis === "walkin" ? "Langsung" : "Pesanan daring") + "</span></div>" +
        (lain > 0 ? '<div class="tiket-lain">Kamu punya ' + lain + " pesanan lain hari ini (ditandai di tabel).</div>" : "") +
        "</div>" +
        '<div class="kartu"><div class="metrik">' +
        '<div class="stat"><div class="label">Posisi antrean</div><div class="nilai">' + S.esc(posisi) + '</div><div class="ket">' + S.esc(ketPosisi) + "</div></div>" +
        '<div class="stat"><div class="label">Estimasi tunggu</div><div class="nilai">' + S.esc(estimasi) + '</div><div class="ket">' + S.esc(ketEstimasi) + "</div></div>" +
        '<div class="stat"><div class="label">Sedang dilayani</div><div class="nilai">' + S.esc(teksDilayani) + '</div><div class="ket">' + S.esc(ketDilayani) + "</div></div>" +
        "</div>" +
        (batal
          ? '<p class="catatan-geser">Pesanan ini dibatalkan oleh admin.</p>'
          : '<div class="progres">' + progres + "</div>") +
        (menunggu
          ? '<p class="catatan-geser">Posisi dihitung dari urutan jam mulai hari ini dan bisa bergeser kalau ada pesanan lain masuk sebelum jadwalmu. Jam jadwalmu tetap ' + S.tampilJam(tiket.jamMulai) + ".</p>"
          : "") +
        "</div></div>";
    } else {
      html +=
        '<div class="atas-antrean"><div class="kartu kosong" style="grid-column:1/-1">' +
        "<h3>Kamu belum punya pesanan hari ini</h3>" +
        "<p>Saat ini ada " + dilayani.length + " pelanggan dilayani dan " + tunggu.length + " pesanan menunggu.</p>" +
        '<div style="display:flex;gap:12px;justify-content:center;flex-wrap:wrap;margin-top:20px">' +
        '<a class="tombol hijau" href="pemesanan.html">Pesan sekarang</a></div>' +
        '<p style="margin-top:16px;font-size:13px">Sudah di lokasi? Minta admin mendaftarkanmu sebagai pelanggan langsung.</p></div></div>';
    }

    html += '<div class="judul-bagian"><h2>Antrean hari ini</h2><small>Diperbarui ' + S.jamSekarang() + " · " + hari.length + " pesanan</small></div>";

    if (!hari.length) {
      html += '<div class="kartu kosong"><h3>Belum ada antrean hari ini</h3><p>Pesanan hari ini akan muncul di sini.</p></div>';
    } else {
      html += '<div class="gulir-x"><table class="tabel"><thead><tr><th>Kode</th><th>Layanan</th><th>Jam</th><th>Jenis</th><th>Status</th><th>Posisi</th></tr></thead><tbody>' +
        hari.map(function (p) {
          var layanan = S.cariLayanan(p.layananId);
          var saya = p.penggunaId === pengguna.id;
          var pos = S.posisiAntrean(p);
          var teksPos = pos ? '<span class="posisi">' + pos + "</span>" : (p.status === "berlangsung" ? "Dilayani" : '<span class="redup">—</span>');
          return '<tr class="' + (saya ? "saya" : "") + '"><td class="kode">' + S.esc(p.kode) + (saya ? '<span class="tag-saya">Kamu</span>' : "") + "</td>" +
            "<td>" + S.esc(layanan.nama) + "</td><td>" + S.rentangJam(p) + '</td><td class="redup">' + S.LABEL_JENIS[p.jenis] + "</td>" +
            "<td>" + badge(p.status) + "</td><td>" + teksPos + "</td></tr>";
        }).join("") + "</tbody></table></div>";
    }
    panelHari.innerHTML = html;
  }

  /* ---------- Tab 2: Antrean saya (pesanan di hari lain) ---------- */
  function barisMendatang(p) {
    var l = S.cariLayanan(p.layananId);
    var d = S.dariIso(p.tanggal);
    return '<article class="baris-pesanan"><div class="tgl-kotak"><b>' + d.getDate() + "</b><span>" + S.NAMA_BULAN[d.getMonth()].slice(0, 3).toUpperCase() + "</span></div>" +
      '<div class="badan"><div class="kodenya">' + S.esc(p.kode) + "<span>" + S.LABEL_JENIS[p.jenis] + "</span></div>" +
      "<h3>" + S.esc(l.nama) + "</h3>" +
      '<div class="waktu">' + S.esc(S.tanggalPanjang(p.tanggal)) + " &nbsp;·&nbsp; " + S.rentangJam(p) + " &nbsp;·&nbsp; " + l.durasiMenit + " menit</div></div>" +
      '<div class="kanan">' + badge(p.status) + "<small>" + S.esc(S.teksEstimasi(p)) + "</small></div></article>";
  }

  function barisRiwayat(p) {
    var l = S.cariLayanan(p.layananId);
    return '<article class="baris-pesanan ringkas-riwayat"><div class="badan"><div class="kodenya">' + S.esc(p.kode) + "<span>" + S.LABEL_JENIS[p.jenis] + "</span></div>" +
      "<h3>" + S.esc(l.nama) + '</h3><div class="waktu">' + S.esc(S.tanggalPendek(p.tanggal)) + " &nbsp;·&nbsp; " + S.rentangJam(p) + "</div></div>" +
      '<div class="kanan">' + badge(p.status) + "</div></article>";
  }

  function renderSaya() {
    var hariIni = S.hariIni();
    var semua = S.urutkanPesanan(S.semuaPesanan().filter(function (p) { return p.penggunaId === pengguna.id; }));
    var mendatang = semua.filter(function (p) { return p.tanggal > hariIni && p.status !== "batal"; });
    var riwayat = semua.filter(function (p) { return p.tanggal < hariIni || (p.tanggal > hariIni && p.status === "batal"); }).reverse();
    var hariIniSaya = semua.filter(function (p) { return p.tanggal === hariIni && p.status !== "batal"; });

    var html = '<div class="dua-kolom"><div>';
    html += '<h2 class="subjudul">Mendatang</h2>';
    html += mendatang.length ? mendatang.map(barisMendatang).join("")
      : '<div class="kartu kosong"><h3>Belum ada pesanan mendatang</h3><p>Pesanan untuk hari lain akan muncul di sini.</p><a class="tombol hijau" href="pemesanan.html">Pesan sekarang</a></div>';
    html += '<h2 class="subjudul" style="margin-top:36px">Riwayat</h2>';
    html += riwayat.length ? riwayat.map(barisRiwayat).join("")
      : '<div class="kartu kosong"><p>Belum ada riwayat pesanan.</p></div>';
    html += "</div><aside>";
    html += '<div class="kartu ringkasan-saya"><h2 class="kartu-judul">Ringkasan pesananmu</h2>' +
      '<div class="baris">Mendatang<b>' + mendatang.length + "</b></div>" +
      '<div class="baris">Hari ini<b>' + hariIniSaya.length + "</b></div>" +
      '<div class="baris">Selesai<b>' + semua.filter(function (p) { return p.status === "selesai"; }).length + "</b></div>" +
      '<div class="baris">Dibatalkan<b>' + semua.filter(function (p) { return p.status === "batal"; }).length + "</b></div></div>";
    html += '<div class="kartu-ajak"><h3>Mau pesan lagi?</h3><p>Pilih layanan, tanggal, dan jam yang masih kosong.</p><a class="tombol hijau" href="pemesanan.html">Pesan lagi &rarr;</a></div>';
    html += "</aside></div>";
    panelSaya.innerHTML = html;
  }

  /* ---------- Mulai ---------- */
  pilihTab(window.location.hash === "#saya");

  var baru = new URLSearchParams(window.location.search).get("baru");
  if (baru) {
    S.toast("Pesanan berhasil dibuat. Kode pesananmu " + baru + ".", "sukses");
    if (history.replaceState) history.replaceState(null, "", window.location.pathname + window.location.hash);
  }

  S.perbarui(function () {
    renderHari();
    renderSaya();
  });
})();
