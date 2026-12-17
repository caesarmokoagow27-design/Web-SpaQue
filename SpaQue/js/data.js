/* ==========================================================
   SpaQue - data bersama dan fungsi umum (dipakai semua halaman)
   Isi:  1. Kunci localStorage dan data awal
         2. Baca / tulis data (data bersama di localStorage,
            sesi login di sessionStorage = per tab)
         3. Waktu dan format tampilan
         4. Sesi dan akses halaman
         5. Aturan slot jam (kapasitas terapis, anti bentrok)
         6. Pesanan, status, posisi antrean, estimasi tunggu
         7. Bantuan tampilan (navbar, footer, toast)
   Semua diakses lewat objek global SpaQue.
   ========================================================== */

(function (global) {
  "use strict";

  /* ---------- 1. Kunci localStorage dan data awal ---------- */

  var KUNCI = {
    pengguna: "spaque_pengguna",
    layanan: "spaque_layanan",
    pesanan: "spaque_pesanan",
    pengaturan: "spaque_pengaturan",
    sesi: "spaque_sesi"
  };

  /* Akun admin tetap. Ditulis di kode, jadi bisa dilihat siapa pun
     yang membuka file ini (dapat diterima untuk simulasi). */
  var ADMIN = {
    id: "admin",
    nama: "Admin",
    email: "admin@spaque.id",
    username: "admin",
    sandi: "admin123",
    peran: "admin"
  };

  var LAYANAN_AWAL = [
    { id: 1, nama: "Pijat Refleksi", durasiMenit: 30, harga: 75000,
      deskripsi: "Pijat titik refleksi kaki untuk meredakan pegal setelah beraktivitas.", gambar: "assets/image/layanan-refleksi.jpg" },
    { id: 2, nama: "Pijat Tradisional", durasiMenit: 60, harga: 120000,
      deskripsi: "Pijatan seluruh tubuh untuk melemaskan otot yang tegang.", gambar: "assets/image/layanan-tradisional.jpg" },
    { id: 3, nama: "Pijat Relaksasi", durasiMenit: 90, harga: 150000,
      deskripsi: "Pijat dengan minyak aromaterapi untuk ketenangan pikiran.", gambar: "assets/image/layanan-relaksasi.jpg" },
    { id: 4, nama: "Facial Glow", durasiMenit: 45, harga: 110000,
      deskripsi: "Pembersihan dan perawatan wajah agar kulit terasa segar.", gambar: "assets/image/layanan-facial.jpg" },
    { id: 5, nama: "Lulur & Mandi Rempah", durasiMenit: 75, harga: 160000,
      deskripsi: "Lulur tradisional dilanjutkan mandi rempah yang menenangkan.", gambar: "assets/image/layanan-lulur.jpg" },
    { id: 6, nama: "Hair Spa", durasiMenit: 60, harga: 130000,
      deskripsi: "Perawatan kulit kepala dan rambut dengan krim dan pijat ringan.", gambar: "assets/image/layanan-hairspa.jpg" }
  ];

  /* jumlahTerapis = berapa pelanggan yang bisa dilayani bersamaan (kapasitas bersama).
   Pelanggan tidak memilih terapis. Saat admin menekan "Mulai layani", sistem
   memberi nomor terapis yang sedang kosong (Terapis 1, Terapis 2, dst).
   Mau antrean tunggal? Ganti jumlahTerapis menjadi 1. */
var PENGATURAN_AWAL = { jamBuka: "08:00", jamTutup: "18:00", jumlahTerapis: 2 };

  /* Jarak antar pilihan jam mulai (menit). Semua durasi layanan kelipatan 15,
     jadi tidak ada celah kosong setelah layanan selesai. Ganti ke 5 kalau ada
     layanan berdurasi 5 menit. */
  var LANGKAH_SLOT = 15;

  /* Pelanggan bisa memesan sampai sekian hari ke depan */
  var BATAS_HARI_KE_DEPAN = 60;

  /* ---------- 2. Baca / tulis data ---------- */

  function baca(kunci, cadangan) {
    try {
      var mentah = global.localStorage.getItem(kunci);
      return mentah === null ? cadangan : JSON.parse(mentah);
    } catch (e) {
      return cadangan;
    }
  }

  function tulis(kunci, nilai) {
    try {
      global.localStorage.setItem(kunci, JSON.stringify(nilai));
      return true;
    } catch (e) {
      return false;
    }
  }

  function siapkanData() {
    // Layanan selalu disamakan dengan data awal di atas (tidak diubah pengguna)
    if (JSON.stringify(baca(KUNCI.layanan, null)) !== JSON.stringify(LAYANAN_AWAL)) {
      tulis(KUNCI.layanan, LAYANAN_AWAL);
    }
    // Pengaturan juga selalu disamakan dengan kode di atas
    if (JSON.stringify(baca(KUNCI.pengaturan, null)) !== JSON.stringify(PENGATURAN_AWAL)) {
      tulis(KUNCI.pengaturan, PENGATURAN_AWAL);
    }
    // Sesi lama (versi sebelumnya menyimpannya di localStorage) dibersihkan
    try { global.localStorage.removeItem(KUNCI.sesi); } catch (e) { /* abaikan */ }
    if (baca(KUNCI.pengguna, null) === null) tulis(KUNCI.pengguna, []);
    if (baca(KUNCI.pesanan, null) === null) tulis(KUNCI.pesanan, []);
  }

  /* Sesi login disimpan di sessionStorage: berlaku per tab. Jadi satu tab
     bisa login sebagai admin dan tab lain sebagai pelanggan tanpa saling menimpa. */
  function bacaSesi() {
    try {
      var mentah = global.sessionStorage.getItem(KUNCI.sesi);
      return mentah === null ? null : JSON.parse(mentah);
    } catch (e) {
      return null;
    }
  }

  function semuaPengguna() { return baca(KUNCI.pengguna, []); }
  function semuaLayanan() { return baca(KUNCI.layanan, LAYANAN_AWAL); }
  function semuaPesanan() { return baca(KUNCI.pesanan, []); }
  function pengaturan() { return baca(KUNCI.pengaturan, PENGATURAN_AWAL); }
  function cariLayanan(id) {
    id = Number(id);
    return semuaLayanan().filter(function (l) { return l.id === id; })[0] || null;
  }
  function cariPengguna(id) {
    if (id === ADMIN.id) return ADMIN;
    return semuaPengguna().filter(function (p) { return p.id === id; })[0] || null;
  }

  /* ---------- 3. Waktu dan format tampilan ---------- */

  var NAMA_HARI = ["Minggu", "Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu"];
  var NAMA_BULAN = ["Januari", "Februari", "Maret", "April", "Mei", "Juni", "Juli", "Agustus", "September", "Oktober", "November", "Desember"];

  function dua(n) { return (n < 10 ? "0" : "") + n; }

  function tanggalIso(d) { return d.getFullYear() + "-" + dua(d.getMonth() + 1) + "-" + dua(d.getDate()); }
  function dariIso(iso) {
    var b = iso.split("-");
    return new Date(Number(b[0]), Number(b[1]) - 1, Number(b[2]));
  }
  function hariIni() { return tanggalIso(new Date()); }
  function sekarangMenit() { var d = new Date(); return d.getHours() * 60 + d.getMinutes(); }
  function jamSekarang() { var d = new Date(); return dua(d.getHours()) + "." + dua(d.getMinutes()); }

  function keMenit(jam) { var b = jam.split(":"); return Number(b[0]) * 60 + Number(b[1]); }
  function keJam(menit) { return dua(Math.floor(menit / 60)) + ":" + dua(menit % 60); }
  function tampilJam(jam) { return jam.replace(":", "."); }
  function rentangJam(p) { return tampilJam(p.jamMulai) + " – " + tampilJam(p.jamSelesai); }

  function tanggalPanjang(iso) {
    var d = dariIso(iso);
    return NAMA_HARI[d.getDay()] + ", " + d.getDate() + " " + NAMA_BULAN[d.getMonth()] + " " + d.getFullYear();
  }
  function tanggalPendek(iso) {
    var d = dariIso(iso);
    return NAMA_HARI[d.getDay()].slice(0, 3) + ", " + d.getDate() + " " + NAMA_BULAN[d.getMonth()].slice(0, 3) + " " + d.getFullYear();
  }
  function selisihHari(iso) {
    return Math.round((dariIso(iso) - dariIso(hariIni())) / 86400000);
  }

  function rupiah(n) { return "Rp" + String(n).replace(/\B(?=(\d{3})+(?!\d))/g, "."); }

  function teksDurasi(menit) {
    var j = Math.floor(menit / 60), m = menit % 60;
    if (j && m) return j + " jam " + m + " menit";
    if (j) return j + " jam";
    return m + " menit";
  }

  function esc(teks) {
    return String(teks).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }

  /* ---------- 4. Sesi dan akses halaman ---------- */

  function sesi() { return bacaSesi(); }

  function masukSebagai(penggunaId, peran) {
    try {
      global.sessionStorage.setItem(KUNCI.sesi, JSON.stringify({ penggunaId: penggunaId, peran: peran }));
    } catch (e) { /* abaikan */ }
  }

  function keluar() {
    try { global.sessionStorage.removeItem(KUNCI.sesi); } catch (e) { /* abaikan */ }
    global.location.href = "masuk.html";
  }

  function penggunaAktif() {
    var s = sesi();
    return s ? cariPengguna(s.penggunaId) : null;
  }

  /* Dipanggil paling awal di setiap halaman tertutup.
     Mengembalikan true kalau boleh lanjut. */
  function jaga(peranDiperlukan) {
    var s = sesi();
    var aktif = s ? cariPengguna(s.penggunaId) : null;
    if (!s || !aktif || aktif.peran !== s.peran) {
      global.location.replace("masuk.html");
      return false;
    }
    if (s.peran !== peranDiperlukan) {
      global.location.replace(s.peran === "admin" ? "admin.html" : "beranda.html");
      return false;
    }
    return true;
  }

  function halamanTujuan(peran) { return peran === "admin" ? "admin.html" : "beranda.html"; }

  /* ---------- 5. Aturan slot jam ---------- */

  function pesananAktif(tanggal) {
    return semuaPesanan().filter(function (p) {
      return p.tanggal === tanggal && p.status !== "batal";
    });
  }

  /* Jumlah pesanan yang berjalan pada menit t */
  function jumlahBerjalan(daftar, t) {
    return daftar.filter(function (p) {
      return keMenit(p.jamMulai) <= t && t < keMenit(p.jamSelesai);
    }).length;
  }

  /* Apakah rentang [mulai, selesai) masih muat? */
  function rentangMuat(daftar, mulai, selesai, kapasitas) {
    var titik = [mulai];
    daftar.forEach(function (p) {
      var m = keMenit(p.jamMulai);
      if (m > mulai && m < selesai) titik.push(m);
    });
    for (var i = 0; i < titik.length; i++) {
      if (jumlahBerjalan(daftar, titik[i]) >= kapasitas) return false;
    }
    return true;
  }

  function bentrokDenganDiriSendiri(daftar, penggunaId, mulai, selesai) {
    return daftar.some(function (p) {
      return p.penggunaId === penggunaId && keMenit(p.jamMulai) < selesai && mulai < keMenit(p.jamSelesai);
    });
  }

  /* Daftar jam mulai yang masih kosong untuk tanggal dan layanan tertentu.
     Jam yang sudah lewat (untuk hari ini), penuh, atau melewati jam tutup tidak ikut. */
  function slotKosong(tanggal, layananId, penggunaId) {
    var layanan = cariLayanan(layananId);
    if (!layanan) return [];
    var set = pengaturan();
    var buka = keMenit(set.jamBuka), tutup = keMenit(set.jamTutup);
    var daftar = pesananAktif(tanggal);
    var hasil = [];
    for (var m = buka; m + layanan.durasiMenit <= tutup; m += LANGKAH_SLOT) {
      if (tanggal === hariIni() && m < sekarangMenit()) continue;
      var selesai = m + layanan.durasiMenit;
      if (!rentangMuat(daftar, m, selesai, set.jumlahTerapis)) continue;
      if (penggunaId && bentrokDenganDiriSendiri(daftar, penggunaId, m, selesai)) continue;
      hasil.push(keJam(m));
    }
    return hasil;
  }

  /* Jam kosong terdekat hari ini untuk layanan tersingkat (dipakai di Beranda) */
  function slotTerdekatHariIni() {
    var terpendek = semuaLayanan().reduce(function (a, l) { return !a || l.durasiMenit < a.durasiMenit ? l : a; }, null);
    if (!terpendek) return null;
    var daftar = slotKosong(hariIni(), terpendek.id, null);
    return daftar.length ? daftar[0] : null;
  }

  /* ---------- 6. Pesanan, status, posisi antrean, estimasi tunggu ---------- */

  var STATUS = ["menunggu", "diterima", "berlangsung", "selesai", "batal"];
  var LABEL_STATUS = { menunggu: "Menunggu", diterima: "Diterima", berlangsung: "Berlangsung", selesai: "Selesai", batal: "Batal" };
  var LABEL_JENIS = { booking: "Daring", walkin: "Langsung" };
  var ALUR_STATUS = {
    menunggu: ["diterima", "batal"],
    diterima: ["berlangsung", "batal"],
    berlangsung: ["selesai", "batal"],
    selesai: [],
    batal: []
  };

  function kodeBerikut(daftar) {
    var maks = 0;
    daftar.forEach(function (p) {
      var n = parseInt(String(p.kode).replace(/\D/g, ""), 10);
      if (n > maks) maks = n;
    });
    return "SQ-" + ("000" + (maks + 1)).slice(-4);
  }

  /* Membuat pesanan baru. Dicek ulang di sini supaya tidak ada bentrok
     walaupun halaman sudah terbuka lama. */
  function buatPesanan(data) {
    var layanan = cariLayanan(data.layananId);
    if (!layanan) return { ok: false, pesan: "Layanan tidak ditemukan." };
    if (data.tanggal < hariIni()) return { ok: false, pesan: "Tanggal yang dipilih sudah lewat." };
    var tersedia = slotKosong(data.tanggal, layanan.id, data.penggunaId);
    if (tersedia.indexOf(data.jamMulai) === -1) {
      return { ok: false, pesan: "Jam tersebut sudah tidak tersedia. Silakan pilih jam lain." };
    }
    var semua = semuaPesanan();
    var baru = {
      id: "p" + Date.now() + Math.floor(Math.random() * 1000),
      kode: kodeBerikut(semua),
      penggunaId: data.penggunaId,
      layananId: layanan.id,
      tanggal: data.tanggal,
      jamMulai: data.jamMulai,
      jamSelesai: keJam(keMenit(data.jamMulai) + layanan.durasiMenit),
      jenis: data.jenis,
      status: "menunggu"
    };
    semua.push(baru);
    tulis(KUNCI.pesanan, semua);
    return { ok: true, pesanan: baru };
  }

  /* Pelanggan walk-in didaftarkan admin. Tidak perlu akun dan tidak memilih jam:
     sistem memberi nomor antrean otomatis dan menempatkannya di jam terdekat
     (mulai dari sekarang) yang masih punya kapasitas. Status langsung "diterima"
     karena pelanggannya sudah hadir. */
  function buatWalkin(nama, layananId) {
    nama = String(nama || "").replace(/\s+/g, " ").trim();
    if (nama.length < 2) return { ok: false, pesan: "Nama pelanggan minimal 2 karakter." };
    if (nama.length > 30) return { ok: false, pesan: "Nama pelanggan maksimal 30 karakter." };
    var layanan = cariLayanan(layananId);
    if (!layanan) return { ok: false, pesan: "Pilih layanan terlebih dahulu." };

    var set = pengaturan();
    var buka = keMenit(set.jamBuka), tutup = keMenit(set.jamTutup);
    var tanggal = hariIni();
    var daftar = pesananAktif(tanggal);
    var mulai = Math.max(buka, Math.ceil(sekarangMenit() / 5) * 5);
    var ketemu = null;
    for (var m = mulai; m + layanan.durasiMenit <= tutup; m += 5) {
      if (rentangMuat(daftar, m, m + layanan.durasiMenit, set.jumlahTerapis)) { ketemu = m; break; }
    }
    if (ketemu === null) {
      return { ok: false, pesan: "Tidak ada kapasitas tersisa hari ini untuk layanan ini (jam tutup " + tampilJam(set.jamTutup) + ")." };
    }

    var semua = semuaPesanan();
    var baru = {
      id: "p" + Date.now() + Math.floor(Math.random() * 1000),
      kode: kodeBerikut(semua),
      penggunaId: null,
      namaPelanggan: nama,
      layananId: layanan.id,
      tanggal: tanggal,
      jamMulai: keJam(ketemu),
      jamSelesai: keJam(ketemu + layanan.durasiMenit),
      jenis: "walkin",
      status: "diterima"
    };
    semua.push(baru);
    tulis(KUNCI.pesanan, semua);
    return { ok: true, pesanan: baru };
  }

  /* Nama pelanggan untuk ditampilkan admin (akun atau nama walk-in) */
  function namaPelangganDari(p) {
    if (p.namaPelanggan) return p.namaPelanggan;
    var u = cariPengguna(p.penggunaId);
    return u ? u.nama : "(dihapus)";
  }

  function ubahStatus(id, statusBaru) {
    var semua = semuaPesanan();
    var p = semua.filter(function (x) { return x.id === id; })[0];
    if (!p) return { ok: false, pesan: "Pesanan tidak ditemukan." };
    if (ALUR_STATUS[p.status].indexOf(statusBaru) === -1) return { ok: false, pesan: "Perubahan status tidak diizinkan." };
    if (statusBaru === "berlangsung") {
      if (p.tanggal !== hariIni()) {
        return { ok: false, pesan: "Pesanan hanya bisa dilayani pada tanggalnya." };
      }
      var sedang = semua.filter(function (x) { return x.tanggal === p.tanggal && x.status === "berlangsung"; });
      var kapasitas = pengaturan().jumlahTerapis;
      if (sedang.length >= kapasitas) {
        return { ok: false, pesan: "Semua terapis sedang melayani. Selesaikan salah satu pesanan dulu." };
      }
      // Beri nomor terapis yang sedang kosong
      var dipakai = sedang.map(function (x) { return x.terapis; });
      for (var t = 1; t <= kapasitas; t++) {
        if (dipakai.indexOf(t) === -1) { p.terapis = t; break; }
      }
    }
    p.status = statusBaru;
    tulis(KUNCI.pesanan, semua);
    return { ok: true, pesanan: p };
  }

  function urutkanPesanan(daftar) {
    return daftar.slice().sort(function (a, b) {
      if (a.tanggal !== b.tanggal) return a.tanggal < b.tanggal ? -1 : 1;
      if (a.jamMulai !== b.jamMulai) return a.jamMulai < b.jamMulai ? -1 : 1;
      return a.kode < b.kode ? -1 : 1;
    });
  }

  function pesananHariIni() { return urutkanPesanan(semuaPesanan().filter(function (p) { return p.tanggal === hariIni(); })); }

  /* Daftar yang sedang menunggu giliran (menunggu dan diterima), urut jam mulai */
  function daftarTunggu() {
    return pesananHariIni().filter(function (p) { return p.status === "menunggu" || p.status === "diterima"; });
  }

  /* Posisi dihitung ulang dari urutan jam mulai. Tidak disimpan. */
  function posisiAntrean(pesanan) {
    var tunggu = daftarTunggu();
    for (var i = 0; i < tunggu.length; i++) if (tunggu[i].id === pesanan.id) return i + 1;
    return null;
  }

  /* Selisih menit dari sekarang ke jam mulai (bisa negatif) */
  function menitMenujuMulai(pesanan) {
    return keMenit(pesanan.jamMulai) - sekarangMenit();
  }

  /* Teks estimasi tunggu: jam mulai jadwal dikurangi waktu sekarang */
  function teksEstimasi(pesanan) {
    if (pesanan.status === "berlangsung") return "Sedang dilayani";
    if (pesanan.status === "selesai") return "Selesai";
    if (pesanan.status === "batal") return "Dibatalkan";
    if (pesanan.tanggal !== hariIni()) {
      var h = selisihHari(pesanan.tanggal);
      return h > 0 ? h + " hari lagi" : "Sudah lewat";
    }
    var sisa = menitMenujuMulai(pesanan);
    return sisa <= 0 ? "Giliran Anda" : teksDurasi(sisa);
  }

  function sedangDilayani() {
    return pesananHariIni().filter(function (p) { return p.status === "berlangsung"; });
  }

  /* ---------- Data contoh (untuk demo dan screenshot laporan) ---------- */

  var PELANGGAN_CONTOH = [
    ["contoh-rina", "Rina A."], ["contoh-budi", "Budi S."], ["contoh-maya", "Maya L."],
    ["contoh-dimas", "Dimas P."], ["contoh-andi", "Andi R."], ["contoh-sari", "Sari W."],
    ["contoh-lia", "Lia M."], ["contoh-hendra", "Hendra K."], ["contoh-tono", "Tono B."]
  ];

  /* [pelanggan ke-, layananId, jamMulai, jenis, status] */
  var PESANAN_CONTOH = [
    [0, 6, "08:00", "booking", "selesai"],
    [1, 1, "08:30", "walkin", "selesai"],
    [2, 3, "11:30", "booking", "berlangsung", 1],
    [3, 2, "12:00", "booking", "berlangsung", 2],
    [4, 4, "13:30", "walkin", "diterima"],
    [5, 2, "15:00", "booking", "diterima"],
    [6, 5, "16:00", "booking", "menunggu"],
    [7, 6, "16:00", "booking", "menunggu"],
    [8, 1, "17:00", "booking", "batal"]
  ];

  function isiDataContoh() {
    var pengguna = semuaPengguna().filter(function (p) { return p.id.indexOf("contoh-") !== 0; });
    PELANGGAN_CONTOH.forEach(function (c) {
      pengguna.push({ id: c[0], nama: c[1], username: c[0], email: c[0] + "@contoh.id", sandi: "contoh123", peran: "pelanggan" });
    });
    tulis(KUNCI.pengguna, pengguna);

    var semua = semuaPesanan().filter(function (p) { return !p.contoh; });
    PESANAN_CONTOH.forEach(function (r) {
      var l = cariLayanan(r[1]);
      var walkin = r[3] === "walkin";
      var p = {
        id: "c" + Date.now() + r[0] + r[2].replace(":", ""),
        kode: kodeBerikut(semua),
        penggunaId: walkin ? null : PELANGGAN_CONTOH[r[0]][0],
        layananId: l.id,
        tanggal: hariIni(),
        jamMulai: r[2],
        jamSelesai: keJam(keMenit(r[2]) + l.durasiMenit),
        jenis: r[3],
        status: r[4],
        contoh: true
      };
      if (walkin) p.namaPelanggan = PELANGGAN_CONTOH[r[0]][1];
      if (r[5]) p.terapis = r[5];
      semua.push(p);
    });
    tulis(KUNCI.pesanan, semua);
  }

  function hapusSemuaPesanan() { tulis(KUNCI.pesanan, []); }

  /* ---------- 7. Bantuan tampilan ---------- */

  function toast(pesan, jenis) {
    var wadah = document.getElementById("toast-wadah");
    if (!wadah) {
      wadah = document.createElement("div");
      wadah.id = "toast-wadah";
      wadah.className = "toast-wadah";
      wadah.setAttribute("aria-live", "polite");
      document.body.appendChild(wadah);
    }
    var el = document.createElement("div");
    el.className = "toast " + (jenis || "info");
    el.textContent = pesan;
    wadah.appendChild(el);
    setTimeout(function () { el.classList.add("keluar"); }, 3600);
    setTimeout(function () { if (el.parentNode) el.parentNode.removeChild(el); }, 4000);
  }

  var MENU = [
    ["beranda", "beranda.html", "Beranda"],
    ["layanan", "layanan.html", "Layanan"],
    ["pemesanan", "pemesanan.html", "Pemesanan"],
    ["antrean", "antrean.html", "Antrean"]
  ];

  function pasangNavbar(aktif) {
    var el = document.getElementById("navbar");
    if (!el) return;
    var pengguna = penggunaAktif();
    var nama = pengguna ? pengguna.nama : "";
    var tautan = MENU.map(function (m) {
      return '<a href="' + m[1] + '"' + (m[0] === aktif ? ' class="aktif" aria-current="page"' : "") + ">" + m[2] + "</a>";
    }).join("");
    el.innerHTML =
      '<div class="navbar-isi">' +
      '<a class="navbar-brand" href="beranda.html" aria-label="SpaQue, beranda"><img src="assets/image/logo-sage.svg" alt="" /><span>SpaQue</span></a>' +
      '<nav class="navbar-menu" aria-label="Menu utama">' + tautan + "</nav>" +
      '<div class="navbar-user"><span class="avatar" aria-hidden="true">' + esc((nama || "?").charAt(0).toUpperCase()) + "</span>" +
      '<span class="nama-user">' + esc(nama) + "</span>" +
      '<button type="button" class="btn-kecil garis" id="tombol-keluar">Keluar</button></div>' +
      "</div>";
    document.getElementById("tombol-keluar").addEventListener("click", keluar);
  }

  function pasangNavbarAdmin() {
    var el = document.getElementById("navbar");
    if (!el) return;
    el.className = "navbar navbar-admin";
    el.innerHTML =
      '<div class="navbar-isi">' +
      '<a class="navbar-brand" href="admin.html" aria-label="SpaQue, dashboard admin"><img src="assets/image/logo-putih.svg" alt="" /><span>SpaQue</span></a>' +
      '<span class="label-admin">Admin</span><span class="ruang"></span>' +
      '<button type="button" class="btn-kecil garis-putih" id="tombol-keluar">Keluar</button>' +
      "</div>";
    document.getElementById("tombol-keluar").addEventListener("click", keluar);
  }

  function pasangFooter() {
    var el = document.getElementById("footer");
    if (!el) return;
    el.innerHTML =
      '<div class="footer-isi"><div><div class="footer-brand"><img src="assets/image/logo-putih.svg" alt="" /><span>SpaQue</span></div>' +
      "<p>Simulasi antrean dan pemesanan layanan. Spa hanya contoh penerapan.</p></div>" +
      '<div class="footer-kanan"><nav aria-label="Menu footer">' +
      MENU.map(function (m) { return '<a href="' + m[1] + '">' + m[2] + "</a>"; }).join("") +
      "</nav><small>© 2026 SpaQue</small></div></div>";
  }

  /* Jalankan fungsi tampil() sekarang, lalu ulangi kalau data berubah
     (misalnya admin menekan tombol di tab lain) atau tiap setengah menit
     supaya estimasi tunggu ikut berjalan. */
  function perbarui(tampil) {
    tampil();
    global.addEventListener("storage", function (e) {
      if (!e.key || e.key.indexOf("spaque_") === 0) tampil();
    });
    setInterval(tampil, 30000);
  }

  siapkanData();

  global.SpaQue = {
    KUNCI: KUNCI, ADMIN: ADMIN, LANGKAH_SLOT: LANGKAH_SLOT, BATAS_HARI_KE_DEPAN: BATAS_HARI_KE_DEPAN,
    STATUS: STATUS, LABEL_STATUS: LABEL_STATUS, LABEL_JENIS: LABEL_JENIS, ALUR_STATUS: ALUR_STATUS,
    NAMA_HARI: NAMA_HARI, NAMA_BULAN: NAMA_BULAN,
    baca: baca, tulis: tulis,
    semuaPengguna: semuaPengguna, semuaLayanan: semuaLayanan, semuaPesanan: semuaPesanan, pengaturan: pengaturan,
    cariLayanan: cariLayanan, cariPengguna: cariPengguna,
    dua: dua, tanggalIso: tanggalIso, dariIso: dariIso, hariIni: hariIni, sekarangMenit: sekarangMenit, jamSekarang: jamSekarang,
    keMenit: keMenit, keJam: keJam, tampilJam: tampilJam, rentangJam: rentangJam,
    tanggalPanjang: tanggalPanjang, tanggalPendek: tanggalPendek, selisihHari: selisihHari,
    rupiah: rupiah, teksDurasi: teksDurasi, esc: esc,
    sesi: sesi, masukSebagai: masukSebagai, keluar: keluar, penggunaAktif: penggunaAktif, jaga: jaga, halamanTujuan: halamanTujuan,
    slotKosong: slotKosong, slotTerdekatHariIni: slotTerdekatHariIni,
    buatPesanan: buatPesanan, buatWalkin: buatWalkin, namaPelangganDari: namaPelangganDari, ubahStatus: ubahStatus, urutkanPesanan: urutkanPesanan,
    pesananHariIni: pesananHariIni, daftarTunggu: daftarTunggu, posisiAntrean: posisiAntrean,
    menitMenujuMulai: menitMenujuMulai, teksEstimasi: teksEstimasi, sedangDilayani: sedangDilayani,
    isiDataContoh: isiDataContoh, hapusSemuaPesanan: hapusSemuaPesanan,
    toast: toast, pasangNavbar: pasangNavbar, pasangNavbarAdmin: pasangNavbarAdmin, pasangFooter: pasangFooter, perbarui: perbarui
  };
})(window);
