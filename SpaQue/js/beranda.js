/* SpaQue - halaman Beranda (pelanggan) */
(function () {
  "use strict";
  if (typeof bolehLanjut === "undefined" || !bolehLanjut) return;

  var S = SpaQue;
  S.pasangNavbar("beranda");
  S.pasangFooter();

  var pengguna = S.penggunaAktif();
  document.getElementById("sapa").textContent = "Halo, " + pengguna.nama;

  function tampil() {
    var dilayani = S.sedangDilayani();
    document.getElementById("st-dilayani").textContent = dilayani.length ? dilayani.length + " pelanggan" : "Belum ada";
    document.getElementById("st-dilayani-ket").textContent = dilayani.map(function (p) { return p.kode; }).join(", ");

    document.getElementById("st-tunggu").textContent = S.daftarTunggu().length + " pesanan";

    var slot = S.slotTerdekatHariIni();
    var kosong = document.getElementById("st-kosong");
    var ket = document.getElementById("st-kosong-ket");
    if (slot) {
      kosong.textContent = S.tampilJam(slot);
      var sisa = S.keMenit(slot) - S.sekarangMenit();
      ket.textContent = sisa > 0 ? "estimasi tunggu " + S.teksDurasi(sisa) : "bisa mulai sekarang";
    } else {
      kosong.textContent = "Penuh";
      ket.textContent = "tidak ada jam kosong hari ini";
    }
    document.getElementById("diperbarui").textContent = "Diperbarui " + S.jamSekarang();
  }

  S.perbarui(tampil);
})();
