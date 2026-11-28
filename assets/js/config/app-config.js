/**
 * Konfigurasi terpusat GLOWLYN.
 * Sesuai dokumen arsitektur (bagian 6): nomor WhatsApp dan pengaturan lain
 * hanya ditulis di sini, tidak boleh ditulis langsung di modul lain.
 */
(function (G) {
  'use strict';

  G.config = Object.freeze({
    WHATSAPP_NUMBER: '6285648720346',
    WHATSAPP_DEFAULT_TEXT: 'Halo Glowlyn, saya ingin bertanya mengenai produk dan pemesanan skincare.',
    WHATSAPP_CTA_TEXT: 'Need Help? Chat WA',

    TIMEZONE: 'Asia/Jakarta',
    HERO_AUTOPLAY_MS: 3000,

    /** Animasi pembuka logo. Ubah ONCE_PER_SESSION ke true agar hanya tampil sekali per kunjungan. */
    SPLASH_ENABLED: true,
    SPLASH_ONCE_PER_SESSION: false,
    SPLASH_MAX_MS: 5000, // batas aman: splash pasti tertutup walau animasi bermasalah

    /** Kilauan (sparkle) yang melayang di semua halaman. */
    SPARKLES_ENABLED: true,
    SPARKLES_CLICK_BURST: true, // cipratan kilau saat layar diklik/diketuk

    /** Waktu berakhir flash sale (data demo, ubah sesuai kebutuhan). */
    FLASH_SALE_ENDS_AT: '2026-12-31T23:59:59+07:00',

    /**
     * Gratis ongkir otomatis bila subtotal >= batas ini. 0 = NONAKTIF (bawaan): ongkir selalu
     * dihitung sesuai provinsi, dan gratis ongkir hanya lewat kode pesanan pertama.
     * Ingin menyalakan lagi? Isi mis. 150000. (Tarif per kurir ada di data/checkout.js.)
     */
    FREE_SHIPPING_MIN: 0,
    SHIPPING_ITEM_WEIGHT_GRAM: 250, // estimasi berat per produk; ongkir dihitung per kg (minimal 1 kg)
    /**
     * Sumber daftar wilayah (provinsi, kota/kab, kecamatan, kelurahan/desa), dicoba berurutan.
     * 1) Data lokal di assets/data/wilayah (dibuat sekali dengan: node tools/unduh-wilayah.js)
     *    -> paling andal, tanpa internet, tanpa pemblokiran.
     * 2) Layanan online (emsifa v2). Bila semua gagal, form beralih ke isian manual.
     */
    REGION_SOURCES: [
      'assets/data/wilayah',
      'https://www.emsifa.com/api-wilayah-indonesia/v2'
    ],
    PAYMENT_DEADLINE_HOURS: 24, // batas waktu pembayaran setelah pesanan dibuat

    /**
     * Pesanan baru diteruskan ke URL ini (POST JSON {event, order}) agar admin menerimanya,
     * mis. URL Formspree / Google Apps Script / webhook. Kosong = pesanan hanya tersimpan di browser (demo).
     */
    ORDER_ENDPOINT: '',

    /** Kunci penyimpanan di localStorage. */
    STORAGE_KEYS: Object.freeze({
      CART: 'glowlyn.cart',
      ORDERS: 'glowlyn.orders',
      USER: 'glowlyn.user',
      REVIEWS: 'glowlyn.reviews',
      WISHLIST: 'glowlyn.wishlist',
      REVIEWS_MODERATED: 'glowlyn.reviews.moderated',
      REVIEW_SUBMIT_LOG: 'glowlyn.reviews.submitlog',
      ADMIN_SESSION: 'glowlyn.admin.session',
      WELCOME_OFFER: 'glowlyn.welcome'
    }),

    /** Aturan moderasi ulasan. */
    REVIEW_RULES: Object.freeze({
      NAME_MIN: 2,
      NAME_MAX: 50,
      TEXT_MIN: 10,
      TEXT_MAX: 500,
      MAX_PER_HOUR: 3 // batas kirim ulasan per browser per jam
    }),

    /**
     * Login admin ulasan (DEMO, dicek di browser).
     * Hash SHA-256 dari kata sandi. Kata sandi bawaan: Glowlyn#Admin2026
     * GANTI sebelum website dipublikasikan. Buat hash baru di Console browser:
     *   crypto.subtle.digest('SHA-256', new TextEncoder().encode('SANDI_BARU'))
     *     .then(b => console.log([...new Uint8Array(b)].map(x => x.toString(16).padStart(2,'0')).join('')))
     */
    ADMIN_PASSWORD_SHA256: '17d9b028905758d3cd26428b6f37cf6fffddf776deb278fb6d3f784ccf4136b4',
    ADMIN_NAME: 'Admin Glowlyn',
    ADMIN_SESSION_MS: 2 * 60 * 60 * 1000, // sesi login admin 2 jam

    /** Penawaran daftar email: diskon persen + gratis ongkir untuk pesanan pertama (1 email = 1 kali pakai). */
    WELCOME_OFFER: Object.freeze({ CODE_PREFIX: 'GLOW10', DISCOUNT_PERCENT: 10 }),

    /**
     * Pendaftaran email footer. Kosongkan = email hanya disimpan di browser (demo).
     * Isi dengan URL form (mis. Formspree/Brevo/Google Apps Script) agar email
     * benar-benar terkumpul: website akan mengirim POST JSON {"email": "..."}.
     */
    NEWSLETTER_ENDPOINT: ''
  });
})(window.Glowlyn = window.Glowlyn || {});
