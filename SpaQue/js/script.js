/* ==========================================================
   SpaQue - interaksi halaman Masuk dan Daftar
   Isi: validasi form, lihat/sembunyikan sandi, pesan status,
   pengecekan akun di localStorage (lewat data.js).
   Aturan login: kotak "Sebagai admin" dicentang -> hanya akun admin
   yang dicek; tidak dicentang -> hanya akun pelanggan yang dicek.
   ========================================================== */

(function () {
  "use strict";

  /* ---------- Bantuan umum ---------- */

  function ambilField(form, nama) {
    return form.querySelector('[data-field="' + nama + '"]');
  }

  function tampilkanError(field, pesan) {
    var input = field.querySelector("input");
    field.classList.add("invalid");
    field.querySelector(".field-error").textContent = pesan;
    input.setAttribute("aria-invalid", "true");
  }

  function hapusError(field) {
    var input = field.querySelector("input");
    field.classList.remove("invalid");
    field.querySelector(".field-error").textContent = "";
    input.removeAttribute("aria-invalid");
  }

  function tampilkanStatus(jenis, pesan) {
    var el = document.getElementById("status");
    if (!el) return;
    el.className = "form-status tampil " + jenis;
    el.textContent = pesan;
  }

  function sembunyikanStatus() {
    var el = document.getElementById("status");
    if (!el) return;
    el.className = "form-status";
    el.textContent = "";
  }

  /* Satu aturan = fungsi yang mengembalikan pesan error, atau "" kalau benar */
  function jalankanAturan(nilai, aturan) {
    for (var i = 0; i < aturan.length; i++) {
      var pesan = aturan[i](nilai);
      if (pesan) return pesan;
    }
    return "";
  }

  var wajib = function (label) {
    return function (v) {
      return v.trim() === "" ? label + " wajib diisi." : "";
    };
  };

  /* ---------- Lihat / sembunyikan sandi ---------- */

  function aktifkanToggleSandi() {
    var tombol = document.querySelectorAll(".toggle-sandi");
    tombol.forEach(function (btn) {
      btn.addEventListener("click", function () {
        var input = document.getElementById(btn.dataset.target);
        var tampil = input.type === "password";
        input.type = tampil ? "text" : "password";
        btn.setAttribute("aria-pressed", String(tampil));
        btn.setAttribute(
          "aria-label",
          (tampil ? "Sembunyikan " : "Tampilkan ") + (btn.dataset.target === "konfirmasi" ? "konfirmasi sandi" : "sandi")
        );
        input.focus();
      });
    });
  }

  /* ---------- Tombol yang belum tersedia di simulasi ---------- */

  function aktifkanTombolSosial() {
    document.querySelectorAll("[data-sosial]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        tampilkanStatus("info", "Masuk dengan " + btn.dataset.sosial + " tidak tersedia pada simulasi ini.");
      });
    });
  }

  /* ---------- Pasang validasi ke sebuah form ----------
     aturanPerField: { namaField: [aturan, aturan, ...] }
     Mengembalikan fungsi validasiSemua() yang dipakai saat submit. */

  function pasangValidasi(form, aturanPerField, tambahan) {
    var daftarField = Object.keys(aturanPerField);

    function validasiSatu(nama) {
      var field = ambilField(form, nama);
      var input = field.querySelector("input");
      var pesan = jalankanAturan(input.value, aturanPerField[nama]);
      if (pesan) tampilkanError(field, pesan);
      else hapusError(field);
      return pesan === "";
    }

    daftarField.forEach(function (nama) {
      var field = ambilField(form, nama);
      var input = field.querySelector("input");

      // Cek saat pengguna selesai mengisi kolom
      input.addEventListener("blur", function () {
        if (input.value !== "" || field.classList.contains("invalid")) validasiSatu(nama);
      });

      // Hapus pesan error begitu pengguna mulai memperbaiki
      input.addEventListener("input", function () {
        sembunyikanStatus();
        if (field.classList.contains("invalid")) validasiSatu(nama);
        if (tambahan && tambahan.saatInput) tambahan.saatInput(nama, validasiSatu);
      });
    });

    return function validasiSemua() {
      var pertamaSalah = null;
      daftarField.forEach(function (nama) {
        var ok = validasiSatu(nama);
        if (!ok && !pertamaSalah) pertamaSalah = nama;
      });
      if (pertamaSalah) {
        ambilField(form, pertamaSalah).querySelector("input").focus();
        return false;
      }
      return true;
    };
  }

  /* ==========================================================
     HALAMAN MASUK
     ========================================================== */

  function halamanMasuk() {
    var form = document.getElementById("form-masuk");

    // Sudah login? Langsung ke halaman tujuan sesuai peran
    var sesiAktif = SpaQue.sesi();
    if (sesiAktif && SpaQue.penggunaAktif()) {
      window.location.replace(SpaQue.halamanTujuan(sesiAktif.peran));
      return;
    }

    // Baru selesai mendaftar
    if (/[?&]daftar=ok/.test(window.location.search)) {
      tampilkanStatus("sukses", "Akun berhasil dibuat. Silakan masuk.");
    }

    var validasiSemua = pasangValidasi(form, {
      identitas: [wajib("Username atau e-mail")],
      sandi: [wajib("Sandi")]
    });

    document.getElementById("lupa-sandi").addEventListener("click", function () {
      tampilkanStatus("info", "Fitur lupa sandi belum tersedia pada simulasi ini.");
    });

    form.addEventListener("submit", function (e) {
      e.preventDefault();
      sembunyikanStatus();
      if (!validasiSemua()) return;

      prosesMasuk({
        identitas: form.identitas.value.trim(),
        sandi: form.sandi.value,
        sebagaiAdmin: form["sebagai-admin"].checked
      });
    });
  }

  /* Dipanggil setelah form masuk lolos validasi.
     Pesan error sengaja dibuat umum dan tidak menyebut soal kotak admin. */
  function prosesMasuk(data) {
    var pesanSalah = "E-mail/username atau sandi salah.";
    var id = data.identitas.toLowerCase();

    if (data.sebagaiAdmin) {
      // Kotak dicentang: hanya cek akun admin
      var admin = SpaQue.ADMIN;
      if ((id === admin.username || id === admin.email) && data.sandi === admin.sandi) {
        SpaQue.masukSebagai(admin.id, "admin");
        window.location.href = "admin.html";
        return;
      }
      tampilkanStatus("error", pesanSalah);
      return;
    }

    // Kotak tidak dicentang: hanya cek akun pelanggan terdaftar
    var pelanggan = SpaQue.semuaPengguna().filter(function (u) {
      return u.peran === "pelanggan" &&
        (u.email.toLowerCase() === id || u.username.toLowerCase() === id);
    })[0];

    if (pelanggan && pelanggan.sandi === data.sandi) {
      SpaQue.masukSebagai(pelanggan.id, "pelanggan");
      window.location.href = "beranda.html";
      return;
    }
    tampilkanStatus("error", pesanSalah);
  }

  /* ==========================================================
     HALAMAN DAFTAR
     ========================================================== */

  function halamanDaftar() {
    var form = document.getElementById("form-daftar");

    var sesiAktif = SpaQue.sesi();
    if (sesiAktif && SpaQue.penggunaAktif()) {
      window.location.replace(SpaQue.halamanTujuan(sesiAktif.peran));
      return;
    }

    var aturanNama = [
      wajib("Nama lengkap"),
      function (v) {
        var n = v.trim().replace(/\s+/g, " ");
        if (n.length < 2 || n.length > 40) return "Nama lengkap 2 sampai 40 karakter.";
        return /^[A-Za-zÀ-ÿ][A-Za-zÀ-ÿ .'\-]*$/.test(n)
          ? ""
          : "Nama lengkap hanya boleh huruf dan spasi (tanpa angka atau simbol).";
      }
    ];

    var aturanEmail = [
      wajib("E-mail"),
      function (v) {
        return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.trim())
          ? ""
          : "Format e-mail belum benar, contoh: nama@email.com.";
      }
    ];

    var aturanUsername = [
      wajib("Username"),
      function (v) {
        return /^[A-Za-z0-9._]{3,20}$/.test(v.trim())
          ? ""
          : "Username 3 sampai 20 karakter: huruf, angka, titik, atau garis bawah.";
      }
    ];

    var aturanSandi = [
      wajib("Sandi"),
      function (v) {
        return v.length >= 8 ? "" : "Sandi minimal 8 karakter.";
      },
      function (v) {
        return /[A-Za-z]/.test(v) && /[0-9]/.test(v) ? "" : "Sandi harus mengandung huruf dan angka.";
      }
    ];

    var aturanKonfirmasi = [
      wajib("Konfirmasi sandi"),
      function (v) {
        return v === form.sandi.value ? "" : "Konfirmasi sandi tidak sama dengan sandi.";
      }
    ];

    var validasiSemua = pasangValidasi(
      form,
      {
        nama: aturanNama,
        email: aturanEmail,
        username: aturanUsername,
        sandi: aturanSandi,
        konfirmasi: aturanKonfirmasi
      },
      {
        // Kalau sandi diubah, cek ulang konfirmasi yang sudah terisi
        saatInput: function (nama, validasiSatu) {
          if (nama === "sandi" && form.konfirmasi.value !== "") validasiSatu("konfirmasi");
        }
      }
    );

    form.addEventListener("submit", function (e) {
      e.preventDefault();
      sembunyikanStatus();
      if (!validasiSemua()) return;

      prosesDaftar({
        nama: form.nama.value.trim().replace(/\s+/g, " "),
        email: form.email.value.trim(),
        username: form.username.value.trim(),
        sandi: form.sandi.value
      });
    });
  }

  /* Dipanggil setelah form daftar lolos validasi:
     cek e-mail / username belum dipakai, simpan sebagai pelanggan,
     lalu kembali ke halaman masuk. */
  function prosesDaftar(data) {
    var form = document.getElementById("form-daftar");
    var admin = SpaQue.ADMIN;
    var email = data.email.toLowerCase();
    var username = data.username.toLowerCase();
    var pengguna = SpaQue.semuaPengguna();

    var emailDipakai = email === admin.email || pengguna.some(function (u) { return u.email.toLowerCase() === email; });
    var usernameDipakai = username === admin.username || pengguna.some(function (u) { return u.username.toLowerCase() === username; });

    if (emailDipakai) tampilkanError(ambilField(form, "email"), "E-mail ini sudah terdaftar.");
    if (usernameDipakai) tampilkanError(ambilField(form, "username"), "Username ini sudah dipakai.");
    if (emailDipakai || usernameDipakai) {
      form.querySelector(".invalid input").focus();
      return;
    }

    pengguna.push({
      id: "u" + Date.now(),
      nama: data.nama,
      username: data.username,
      email: data.email,
      sandi: data.sandi,
      peran: "pelanggan"
    });
    SpaQue.tulis(SpaQue.KUNCI.pengguna, pengguna);
    window.location.href = "masuk.html?daftar=ok";
  }

  /* ---------- Mulai ---------- */

  document.addEventListener("DOMContentLoaded", function () {
    var halaman = document.body.dataset.halaman;
    if (!halaman) return;

    aktifkanToggleSandi();
    aktifkanTombolSosial();

    if (halaman === "masuk") halamanMasuk();
    if (halaman === "daftar") halamanDaftar();
  });
})();
