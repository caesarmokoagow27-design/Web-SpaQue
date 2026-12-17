/* SpaQue - halaman Layanan (pelanggan) */
(function () {
  "use strict";
  if (typeof bolehLanjut === "undefined" || !bolehLanjut) return;

  var S = SpaQue;
  S.pasangNavbar("layanan");
  S.pasangFooter();

  document.getElementById("grid-layanan").innerHTML = S.semuaLayanan().map(function (l) {
    return (
      '<article class="kartu-layanan">' +
      '<div class="foto"><img src="' + S.esc(l.gambar) + '" alt="" loading="lazy" />' +
      '<span class="durasi">' + l.durasiMenit + " menit</span></div>" +
      '<div class="isi"><h3>' + S.esc(l.nama) + "</h3><p>" + S.esc(l.deskripsi) + "</p>" +
      '<div class="bawah"><span class="harga">' + S.rupiah(l.harga) + "</span>" +
      '<a class="tombol hijau" href="pemesanan.html?layanan=' + l.id + '">Pilih layanan</a></div></div>' +
      "</article>"
    );
  }).join("");
})();
