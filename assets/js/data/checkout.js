/**
 * Data checkout: provinsi, kurir, dan metode pembayaran.
 *
 * PENTING sebelum website dipublikasikan:
 *  - Ongkir di bawah adalah tarif DEMO (tetap per kurir: Jawa / luar Jawa).
 *    Untuk tarif asli per kota/berat, sambungkan ke API ongkir (mis. RajaOngkir/Biteship).
 *  - GANTI nomor rekening / nomor e-wallet dan nama pemilik dengan data asli toko.
 */
(function (G) {
  'use strict';
  G.data = G.data || {};

  G.data.provinces = [
    'Aceh', 'Sumatera Utara', 'Sumatera Barat', 'Riau', 'Kepulauan Riau', 'Jambi', 'Sumatera Selatan',
    'Kepulauan Bangka Belitung', 'Bengkulu', 'Lampung', 'DKI Jakarta', 'Banten', 'Jawa Barat', 'Jawa Tengah',
    'DI Yogyakarta', 'Jawa Timur', 'Bali', 'Nusa Tenggara Barat', 'Nusa Tenggara Timur', 'Kalimantan Barat',
    'Kalimantan Tengah', 'Kalimantan Selatan', 'Kalimantan Timur', 'Kalimantan Utara', 'Sulawesi Utara',
    'Gorontalo', 'Sulawesi Tengah', 'Sulawesi Barat', 'Sulawesi Selatan', 'Sulawesi Tenggara', 'Maluku',
    'Maluku Utara', 'Papua', 'Papua Barat', 'Papua Barat Daya', 'Papua Selatan', 'Papua Tengah', 'Papua Pegunungan'
  ];

  /**
   * Zona tarif demo berdasarkan provinsi (nama huruf besar), dengan asumsi toko di Jawa Timur:
   * 1 = Jawa, 2 = Bali/NTB/Sumatera bagian selatan, 3 = Sumatera bagian utara + Kalimantan,
   * 4 = Sulawesi + NTT, 5 = Maluku + Papua. Provinsi tidak dikenal dianggap zona 3.
   */
  G.data.provinceZone = {
    'DKI JAKARTA': 1, 'DAERAH KHUSUS IBUKOTA JAKARTA': 1, 'DAERAH KHUSUS JAKARTA': 1, 'BANTEN': 1, 'JAWA BARAT': 1, 'JAWA TENGAH': 1, 'DI YOGYAKARTA': 1, 'DAERAH ISTIMEWA YOGYAKARTA': 1, 'JAWA TIMUR': 1,
    'BALI': 2, 'NUSA TENGGARA BARAT': 2, 'LAMPUNG': 2, 'SUMATERA SELATAN': 2, 'BENGKULU': 2, 'JAMBI': 2,
    'KEPULAUAN BANGKA BELITUNG': 2, 'BANGKA BELITUNG': 2,
    'ACEH': 3, 'SUMATERA UTARA': 3, 'SUMATERA BARAT': 3, 'RIAU': 3, 'KEPULAUAN RIAU': 3,
    'KALIMANTAN BARAT': 3, 'KALIMANTAN TENGAH': 3, 'KALIMANTAN SELATAN': 3, 'KALIMANTAN TIMUR': 3, 'KALIMANTAN UTARA': 3,
    'SULAWESI UTARA': 4, 'GORONTALO': 4, 'SULAWESI TENGAH': 4, 'SULAWESI BARAT': 4, 'SULAWESI SELATAN': 4,
    'SULAWESI TENGGARA': 4, 'NUSA TENGGARA TIMUR': 4,
    'MALUKU': 5, 'MALUKU UTARA': 5, 'PAPUA': 5, 'PAPUA BARAT': 5, 'PAPUA BARAT DAYA': 5, 'PAPUA SELATAN': 5,
    'PAPUA TENGAH': 5, 'PAPUA PEGUNUNGAN': 5
  };

  /** fees = tarif per kg untuk [zona 1..5] dalam Rp (paket diperkirakan minimal 1 kg). */
  G.data.couriers = [
    { id: 'jnt', name: 'J&T', logo: 'assets/images/payment/jnt.svg', eta: 'Estimasi 3 - 6 hari kerja', fees: [10000, 18000, 28000, 35000, 65000] },
    { id: 'jne', name: 'JNE', logo: 'assets/images/payment/jne.svg', eta: 'Estimasi 2 - 3 hari kerja', fees: [12000, 20000, 30000, 38000, 70000] },
    { id: 'sicepat', name: 'SiCepat', logo: 'assets/images/payment/sicepat.svg', eta: 'Estimasi 2 - 4 hari kerja', fees: [11000, 19000, 29000, 36000, 68000] }
  ];

  /** Metode pembayaran (ganti nomor & nama pemilik dengan data asli). */
  G.data.payments = [
    { id: 'bca', group: 'Transfer Bank', name: 'BCA', logo: 'assets/images/payment/bca.svg',
      label: 'Nomor rekening', number: '0000000000', holder: 'a.n. GLOWLYN Beauty' },
    { id: 'dana', group: 'E-Wallet', name: 'DANA', logo: 'assets/images/payment/dana.svg',
      label: 'Nomor DANA', number: '08XXXXXXXXXX', holder: 'a.n. GLOWLYN Beauty' },
    { id: 'shopeepay', group: 'E-Wallet', name: 'ShopeePay', logo: 'assets/images/payment/shopeepay.svg',
      label: 'Nomor ShopeePay', number: '08XXXXXXXXXX', holder: 'a.n. GLOWLYN Beauty' }
  ];
})(window.Glowlyn = window.Glowlyn || {});
