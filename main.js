/**
 * Titik masuk aplikasi — menjalankan semua modul setelah DOM siap.
 * Urutan penting: modal dan whatsapp dulu, lalu konten, lalu transaksi.
 */
(function (G) {
  'use strict';

  var order = [
    'splash', // pertama: animasi pembuka logo
    'sparkles', // kilauan melayang di semua halaman
    'modal',
    'mobileMenu', // hamburger menu untuk layar HP
    'welcomeOffer', // bar kode diskon; harus sebelum keranjang
    'wishlist',   // dimuat sebelum konten agar kartu produk tahu status favorit
    'heroSlider',
    'promo',
    'catalog',
    'cart',
    'flyToCart', // efek produk terbang ke keranjang
    'orders',
    'checkout', // halaman checkout 3 langkah
    'reviews',
    'help',
    'whatsapp', // terakhir: mengisi tautan wa.me ke elemen yang dibuat modul lain
    'back', // tombol "Kembali" mengikuti riwayat halaman
    'router',
    'reveal' // terakhir: setelah semua konten dibuat, pasang animasi muncul saat scroll
  ];

  // Sinkronkan tinggi header asli ke --header-height agar banner tidak tertutup (font/ukuran layar berbeda).
  function syncHeaderHeight() {
    var h = document.querySelector('.site-header');
    if (!h) return;
    var set = function () { document.documentElement.style.setProperty('--header-height', h.offsetHeight + 'px'); };
    set();
    if (window.ResizeObserver) new ResizeObserver(set).observe(h);
    window.addEventListener('resize', set);
    window.addEventListener('load', set);
  }

  function start() {
    syncHeaderHeight();
    order.forEach(function (name) {
      var mod = G.modules[name];
      if (mod && typeof mod.init === 'function') mod.init();
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', start);
  } else {
    start();
  }
})(window.Glowlyn = window.Glowlyn || {});
