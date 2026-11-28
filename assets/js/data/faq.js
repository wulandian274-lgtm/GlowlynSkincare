/**
 * Data FAQ (pertanyaan yang sering diajukan).
 */
(function (G) {
  'use strict';
  G.data = G.data || {};

  G.data.faq = [
    { icon: 'spa', q: 'Apakah produk aman untuk kulit sensitif?',
      a: 'Formula dirancang lembut, non-komedogenik, dan bebas alkohol serta paraben. Tetap lakukan uji tempel (patch test) sebelum pemakaian rutin.' },
    { icon: 'verified', q: 'Apakah produk GLOWLYN sudah BPOM?',
      a: 'Sudah. Seluruh produk skincare GLOWLYN diproduksi sesuai standar keamanan yang berlaku, memiliki izin edar dari BPOM (Badan Pengawas Obat dan Makanan), serta mematuhi peraturan perundang-undangan di Indonesia.' },
    { icon: 'eco', q: 'Apakah produk GLOWLYN halal?',
      a: 'Produk GLOWLYN dirancang mengikuti standar bahan dan proses pembuatan yang sesuai kriteria BPJPH. Jika pada label produk terdapat logo Halal, berarti sertifikatnya sudah keluar. Untuk produk yang sertifikatnya masih dalam proses, logo belum kami cantumkan dan akan diperbarui secara berkala.' },
    { icon: 'calendar_month', q: 'Apakah aman digunakan setiap hari?',
      a: 'Aman. Produk GLOWLYN berformula lembut, non-komedogenik (tidak menyumbat pori), dan bebas alkohol serta paraben, sehingga cocok untuk pemakaian rutin setiap hari.\nKarena kondisi kulit setiap orang berbeda, lakukan patch test terlebih dahulu di area kecil belakang telinga atau sisi wajah. Jika tidak muncul reaksi negatif, produk bisa dilanjutkan pemakaiannya.' },
    { icon: 'shopping_bag', q: 'Bagaimana cara memesan produk?',
      a: '1. Pilih produk di halaman Belanja lalu masukkan ke keranjang.\n2. Klik Checkout (atau Belanja Sekarang), lalu isi data penerima, pilih lokasi (provinsi sampai kelurahan/desa), alamat lengkap, dan kurir. Ongkir langsung muncul sesuai alamat.\n3. Klik Konfirmasi Pesanan, lalu pilih pembayaran BCA, DANA, atau ShopeePay dan transfer sesuai total.\n4. Klik Saya Sudah Bayar.\n5. Pesanan diproses dan nomor resi dapat dilihat di menu Lacak Pesanan.' },
    { icon: 'payments', q: 'Metode pembayaran apa saja yang tersedia dan berapa batas waktunya?',
      a: 'Pembayaran dapat dilakukan melalui transfer BCA, DANA, atau ShopeePay. Tujuan transfer tampil di halaman Bayar Pesanan setelah Anda menekan Konfirmasi Pesanan.\nHarap lakukan pembayaran maksimal 1x24 jam setelah pesanan dibuat. Jika melewati batas waktu, pesanan akan dibatalkan otomatis.' },
    { icon: 'inventory_2', q: 'Berapa lama pesanan saya diproses?',
      a: 'Senin - Jumat: pesanan yang masuk sebelum pukul 16.00 WIB diproses di hari yang sama.\nSabtu: pesanan yang masuk sebelum pukul 12.00 WIB diproses di hari yang sama.\nPesanan setelah batas waktu tersebut, atau pada hari Minggu dan hari libur nasional, diproses pada hari kerja berikutnya.\nSaat peluncuran produk, promo, atau pesanan sedang ramai, proses dapat memerlukan tambahan waktu 2 - 3 hari kerja.' },
    { icon: 'local_shipping', q: 'Jasa pengiriman apa yang digunakan dan berapa lama sampainya?',
      a: 'Kami menggunakan jasa pengiriman JNE, J&T, dan SiCepat.\nNomor resi diperbarui maksimal 1 hari kerja (H+1) setelah pembayaran terkonfirmasi.\nEstimasi tiba: pengiriman standar 2 - 6 hari kerja, pengiriman instan 2 - 24 jam, dan wilayah Pulau Jawa umumnya 1 - 3 hari kerja setelah paket dikirim.\nJika pesanan melebihi estimasi, silakan hubungi kurir langsung atau tanyakan kepada kami lewat WhatsApp.' },
    { icon: 'paid', q: 'Berapa ongkos kirimnya?',
      a: 'Ongkos kirim dihitung otomatis di halaman checkout sesuai provinsi tujuan, kurir yang dipilih, dan estimasi berat paket. Gratis ongkir berlaku untuk pesanan pertama dengan kode dari pendaftaran email di bagian bawah website.' },
    { icon: 'pin_drop', q: 'Bagaimana cara melacak pesanan saya?',
      a: 'Klik menu Lacak Pesanan, lalu masukkan nomor pesanan (tampil di halaman Selesai setelah checkout, contoh: GLW-20261119-1234) dan nomor HP yang Anda daftarkan. Anda juga bisa melacak lewat nomor resi di situs kurir.' },
    { icon: 'cancel', q: 'Apakah pesanan bisa dibatalkan?',
      a: 'Pembatalan hanya dapat dilakukan jika penjual tidak dapat memproses pesanan, yaitu karena:\n1. Produk sedang habis stok.\n2. Kendala pengiriman atau kurir, misalnya bencana alam sehingga pengiriman ke wilayah tertentu tidak dapat dilakukan.\n3. Kesalahan sistem atau kendala teknis.\n4. Kendala pembayaran yang membuat transaksi gagal atau tertunda.\nDi luar kondisi tersebut, pembatalan tidak dapat diproses karena pesanan diproses otomatis setelah dikonfirmasi. Mohon periksa kembali detail pesanan sebelum checkout.' },
    { icon: 'production_quantity_limits', q: 'Produk yang saya inginkan sedang habis, bagaimana?',
      a: 'Hubungi kami lewat tombol WhatsApp dan sebutkan produk yang Anda inginkan. Admin akan memberi tahu Anda begitu produk tersebut kembali tersedia.' },
    { icon: 'assignment_return', q: 'Bagaimana jika produk rusak atau tidak sesuai pesanan?',
      a: 'Hubungi admin GLOWLYN lewat WhatsApp 0856-4872-0346. Pengajuan refund atau penukaran akan diproses jika memenuhi syarat berikut:\n1. Wajib menyertakan video unboxing paket utuh dari sebelum dibuka sampai produk terlihat jelas (tanpa dipotong atau diedit), serta foto label pengiriman yang terbaca jelas.\n2. Produk belum digunakan dan masih bersegel, kecuali untuk cacat wadah atau kemasan rusak dari pabrik.\n3. Pengajuan maksimal 2x24 jam sejak paket diterima oleh kurir.' },
    { icon: 'qr_code_scanner', q: 'Bagaimana cara mengecek keaslian produk?',
      a: '1. Scan QR Code pada kemasan, lalu cocokkan nomor izin edar (NIE) dengan yang tertera di kemasan.\n2. Periksa kemasan: pastikan tidak rusak dan tulisan tidak memudar.\n3. Periksa tanggal produksi dan kedaluwarsa, serta kualitas fisik produk (aroma dan tekstur yang wajar).' },
    { icon: 'support_agent', q: 'Bisa konsultasi dengan Beauty Expert GLOWLYN?',
      a: 'Bisa. Hubungi kami lewat WhatsApp 0856-4872-0346 atau tombol Need Help? Chat WA di pojok kanan bawah, lalu ceritakan kondisi kulit Anda. Tim kami siap memberi rekomendasi sesuai kebutuhan kulitmu.\nJam operasional: Senin - Sabtu 08.30 - 21.00 WIB, Minggu dan tanggal merah 10.00 - 17.00 WIB.' }
  ];
})(window.Glowlyn = window.Glowlyn || {});
