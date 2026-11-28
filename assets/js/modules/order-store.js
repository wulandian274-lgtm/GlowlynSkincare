/**
 * Penyimpanan pesanan + nomor pesanan + status.
 *
 * Nomor pesanan dibuat otomatis oleh website saat pelanggan menekan "Konfirmasi
 * Pesanan" (format GLW-TANGGAL-ACAK), lalu ditampilkan di halaman "Selesai".
 * Pelacakan butuh nomor pesanan + nomor HP yang didaftarkan.
 *
 * CATATAN: versi ini menyimpan pesanan di browser (demo). Agar pesanan sampai
 * ke admin, isi ORDER_ENDPOINT di app-config.js, atau pindahkan ke backend.
 *
 * Status: menunggu_pembayaran -> menunggu_verifikasi -> diproses -> dikirim -> selesai
 *         (atau dibatalkan)
 */
(function (G) {
  'use strict';
  G.modules = G.modules || {};

  var storage = G.utils.storage;
  var fmt = G.utils.format;
  var cfg = G.config;
  var KEY = cfg.STORAGE_KEYS.ORDERS;

  var STATUS_LABEL = {
    menunggu_pembayaran: 'Menunggu pembayaran',
    menunggu_verifikasi: 'Pembayaran sedang diverifikasi',
    diproses: 'Pesanan diproses',
    dikirim: 'Dalam pengiriman',
    selesai: 'Selesai',
    dibatalkan: 'Dibatalkan',
    menunggu_konfirmasi: 'Menunggu konfirmasi admin' // pesanan versi lama
  };
  var STATUS_ORDER = ['menunggu_pembayaran', 'menunggu_verifikasi', 'diproses', 'dikirim', 'selesai', 'dibatalkan'];

  function readAll() {
    var list = storage.get(KEY, []);
    return Array.isArray(list) ? list : [];
  }
  function writeAll(list) { storage.set(KEY, list); }

  function normPhone(p) {
    return String(p || '').replace(/\D/g, '').replace(/^62/, '').replace(/^0/, '');
  }

  function isAdmin() {
    return !!(G.modules.reviewStore && G.modules.reviewStore.isAdmin());
  }

  /** Meneruskan pesanan ke endpoint admin (bila diatur). Gagal tidak menghentikan pesanan. */
  function notify(event, order) {
    if (!cfg.ORDER_ENDPOINT) return;
    try {
      fetch(cfg.ORDER_ENDPOINT, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
        body: JSON.stringify({ event: event, order: order })
      }).catch(function () { /* diabaikan */ });
    } catch (e) { /* diabaikan */ }
  }

  function uniqueNumber() {
    var used = readAll().map(function (o) { return o.number; });
    var n;
    do { n = fmt.orderNumber(); } while (used.indexOf(n) !== -1);
    return n;
  }

  function create(data) {
    var now = Date.now();
    var order = {
      number: uniqueNumber(),
      status: 'menunggu_pembayaran',
      createdAt: new Date(now).toISOString(),
      customer: data.customer,
      courier: data.courier,
      lines: data.lines,
      subtotal: data.subtotal,
      discount: data.discount || 0,
      promoCode: data.promoCode || null,
      promoEmail: data.promoEmail || null,
      shipping: data.shipping,
      total: data.total,
      payment: null,
      resi: '',
      history: [{ status: 'menunggu_pembayaran', at: now }]
    };
    var list = readAll();
    list.push(order);
    writeAll(list);
    return order; // admin baru dikabari setelah pelanggan menyatakan sudah membayar

  }

  function get(number) {
    return readAll().filter(function (o) { return o.number === number; })[0] || null;
  }

  /** Pelanggan menyatakan sudah membayar -> menunggu verifikasi admin. */
  function confirmPayment(number, info) {
    var list = readAll();
    var order = list.filter(function (o) { return o.number === number; })[0];
    if (!order || order.status !== 'menunggu_pembayaran') return null;
    order.status = 'menunggu_verifikasi';
    order.payment = { method: info.method, payerName: info.payerName || '', confirmedAt: Date.now() };
    order.history = (order.history || []).concat([{ status: 'menunggu_verifikasi', at: Date.now() }]);
    writeAll(list);
    notify('payment_confirmed', order);
    return order;
  }

  /** Pembeli kembali ke checkout sebelum membayar: pesanan yang belum dibayar dibatalkan. */
  function cancelPending(number) {
    var list = readAll();
    var keep = list.filter(function (o) { return !(o.number === number && o.status === 'menunggu_pembayaran'); });
    if (keep.length === list.length) return false;
    writeAll(keep);
    return true;
  }

  /** Cari pesanan untuk pelacakan: nomor pesanan + nomor HP harus cocok. */
  function findForTracking(number, phone) {
    var order = get(String(number || '').trim().toUpperCase());
    if (!order) return null;
    if (normPhone(order.customer && order.customer.phone) !== normPhone(phone)) return null;
    return order;
  }

  /* ---------- Khusus admin ---------- */
  function listAll() {
    if (!isAdmin()) throw new Error('Akses ditolak: hanya admin.');
    return readAll().sort(function (a, b) { return new Date(b.createdAt) - new Date(a.createdAt); });
  }

  function setStatus(number, status, resi) {
    if (!isAdmin()) throw new Error('Akses ditolak: hanya admin.');
    if (STATUS_ORDER.indexOf(status) === -1) throw new Error('Status tidak valid.');
    var list = readAll();
    var order = list.filter(function (o) { return o.number === number; })[0];
    if (!order) return false;
    if (order.status !== status) {
      order.status = status;
      order.history = (order.history || []).concat([{ status: status, at: Date.now() }]);
    }
    order.resi = String(resi || '').trim().slice(0, 40);
    writeAll(list);
    return true;
  }

  G.modules.orderStore = {
    KEY: KEY,
    STATUS_LABEL: STATUS_LABEL,
    STATUS_ORDER: STATUS_ORDER,
    label: function (s) { return STATUS_LABEL[s] || s; },
    normPhone: normPhone,
    create: create,
    get: get,
    confirmPayment: confirmPayment,
    cancelPending: cancelPending,
    findForTracking: findForTracking,
    listAll: listAll,
    setStatus: setStatus
  };
})(window.Glowlyn = window.Glowlyn || {});
