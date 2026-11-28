/**
 * Modul Lacak Pesanan.
 * Pelanggan memasukkan nomor pesanan (yang tampil di halaman "Selesai" setelah
 * checkout) dan nomor HP yang didaftarkan. Data diambil dari order-store.js.
 */
(function (G) {
  'use strict';
  G.modules = G.modules || {};

  var fmt = G.utils.format;
  var store = G.modules.orderStore;

  var STEPS = [
    { key: 'menunggu_pembayaran', label: 'Menunggu pembayaran' },
    { key: 'menunggu_verifikasi', label: 'Pembayaran berhasil' },
    { key: 'diproses', label: 'Diproses' },
    { key: 'dikirim', label: 'Dikirim' },
    { key: 'selesai', label: 'Selesai' }
  ];

  function fmtDate(ts) {
    return new Date(ts).toLocaleString('id-ID', { timeZone: G.config.TIMEZONE, day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });
  }

  function timeline(order) {
    if (order.status === 'dibatalkan') return '<p class="track-cancel">Pesanan ini dibatalkan.</p>';
    var idx = STEPS.map(function (s) { return s.key; }).indexOf(order.status);
    return '<ol class="track-steps">' + STEPS.map(function (s, i) {
      return '<li class="' + (i < idx ? 'is-done' : i === idx ? 'is-current' : '') + '">' + s.label + '</li>';
    }).join('') + '</ol>';
  }

  function resultHtml(order) {
    var courier = order.courier ? fmt.escapeHtml(order.courier.name) : '-';
    var resi = order.resi ? '<br>No. resi: <strong>' + fmt.escapeHtml(order.resi) + '</strong>' : '';
    return '<strong>' + fmt.escapeHtml(order.number) + '</strong><br>' +
      'Status: <strong>' + fmt.escapeHtml(order.status === 'menunggu_verifikasi' ? 'Pembayaran berhasil' : store.label(order.status)) + '</strong>' +
      timeline(order) +
      'Total: ' + fmt.rupiah(order.total) + '<br>' +
      'Pengiriman: ' + courier + resi + '<br>' +
      'Dipesan: ' + fmtDate(order.createdAt);
  }

  function init() {
    var form = document.getElementById('track-form');
    var result = document.getElementById('track-result');

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var order = store.findForTracking(form.elements.number.value, form.elements.phone.value);
      if (!order) {
        result.innerHTML = 'Pesanan tidak ditemukan. Pastikan <strong>nomor pesanan</strong> dan <strong>nomor HP</strong> sama dengan saat checkout.';
        return;
      }
      result.innerHTML = resultHtml(order);
    });
  }

  G.modules.orders = { init: init };
})(window.Glowlyn = window.Glowlyn || {});
