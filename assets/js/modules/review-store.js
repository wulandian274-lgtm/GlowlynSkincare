/**
 * Lapisan data ulasan dengan MODERASI PENUH oleh admin.
 *
 * Aturan:
 *  1. Semua ulasan baru SELALU berstatus "pending" (rating berapa pun).
 *  2. Hanya admin yang boleh mengubah status menjadi "approved" (publish).
 *  3. Halaman publik hanya membaca ulasan "approved" lewat listApproved().
 *
 * CATATAN: versi ini menyimpan data di localStorage (demo, satu browser).
 * Antarmuka fungsi di bawah dibuat agar mudah diganti ke API/database
 * (mis. Supabase) tanpa mengubah modul tampilan. Pada versi server, aturan
 * 1-3 dan pengecekan admin WAJIB dilakukan di backend.
 *
 * Bentuk data: { id, name, product, rating, text, status, rejectReason,
 *                createdAt, reviewedAt, reviewedBy }
 */
(function (G) {
  'use strict';
  G.modules = G.modules || {};

  var storage = G.utils.storage;
  var cfg = G.config;
  var KEY = cfg.STORAGE_KEYS.REVIEWS_MODERATED;
  var LOG_KEY = cfg.STORAGE_KEYS.REVIEW_SUBMIT_LOG;
  var ADMIN_KEY = cfg.STORAGE_KEYS.ADMIN_SESSION;
  var RULES = cfg.REVIEW_RULES;
  var STATUSES = ['pending', 'approved', 'rejected'];
  var HOUR = 60 * 60 * 1000;

  /* ---------- Sesi admin ---------- */

  function isAdmin() {
    var s = storage.get(ADMIN_KEY, null);
    return !!(s && s.expiresAt > Date.now());
  }

  function requireAdmin() {
    if (!isAdmin()) throw new Error('Akses ditolak: hanya admin yang dapat melakukan aksi ini.');
  }

  /* ---------- Util ---------- */

  function clean(text) {
    // buang karakter kontrol & rapikan spasi; escape HTML dilakukan saat render
    return String(text == null ? '' : text)
      .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '')
      .replace(/[ \t]+/g, ' ')
      .trim();
  }

  function readAll() {
    var list = storage.get(KEY, []);
    return Array.isArray(list) ? list : [];
  }

  function writeAll(list) { storage.set(KEY, list); }

  /** Ulasan lama (tanpa moderasi) dipindah ke antrean pending, bukan dipublikasikan. */
  function migrateLegacy() {
    var legacy = storage.get(cfg.STORAGE_KEYS.REVIEWS, null);
    if (!Array.isArray(legacy) || !legacy.length) return;
    var list = readAll();
    legacy.forEach(function (r) {
      list.push({
        id: 'm' + (r.id || Date.now() + Math.random()),
        name: clean(r.name), product: clean(r.product),
        rating: Number(r.rating) || 5, text: clean(r.text),
        status: 'pending', rejectReason: '',
        createdAt: Date.now(), reviewedAt: null, reviewedBy: null
      });
    });
    writeAll(list);
    storage.remove(cfg.STORAGE_KEYS.REVIEWS);
  }

  /* ---------- Publik ---------- */

  /** Hanya ulasan yang sudah disetujui admin. */
  function listApproved() {
    return readAll()
      .filter(function (r) { return r.status === 'approved'; })
      .sort(function (a, b) { return (b.reviewedAt || 0) - (a.reviewedAt || 0); });
  }

  /** Validasi + simpan ulasan baru. Status SELALU pending (input status diabaikan). */
  function submit(input) {
    var name = clean(input && input.name);
    var text = clean(input && input.text);
    var product = clean(input && input.product);
    var rating = Number(input && input.rating);

    if (name.length < RULES.NAME_MIN || name.length > RULES.NAME_MAX) {
      return { ok: false, error: 'Nama harus ' + RULES.NAME_MIN + '-' + RULES.NAME_MAX + ' karakter.' };
    }
    if (text.length < RULES.TEXT_MIN || text.length > RULES.TEXT_MAX) {
      return { ok: false, error: 'Ulasan harus ' + RULES.TEXT_MIN + '-' + RULES.TEXT_MAX + ' karakter.' };
    }
    if (!(rating >= 1 && rating <= 5 && rating % 1 === 0)) {
      return { ok: false, error: 'Rating tidak valid.' };
    }
    var known = G.data.products.some(function (p) { return p.name === product; });
    if (!known) return { ok: false, error: 'Produk tidak valid.' };

    // Rate limiting per browser
    var now = Date.now();
    var log = storage.get(LOG_KEY, []).filter(function (t) { return now - t < HOUR; });
    if (log.length >= RULES.MAX_PER_HOUR) {
      return { ok: false, error: 'Terlalu banyak ulasan dalam 1 jam. Coba lagi nanti.' };
    }
    log.push(now);
    storage.set(LOG_KEY, log);

    var list = readAll();
    list.unshift({
      id: 'u' + now + Math.floor(Math.random() * 1000),
      name: name, product: product, rating: rating, text: text,
      status: 'pending', // dipaksa pending
      rejectReason: '',
      createdAt: now, reviewedAt: null, reviewedBy: null
    });
    writeAll(list);
    return { ok: true };
  }

  /* ---------- Khusus admin (semua dicek lewat requireAdmin) ---------- */

  function listByStatus(status) {
    requireAdmin();
    return readAll()
      .filter(function (r) { return !status || r.status === status; })
      .sort(function (a, b) { return b.createdAt - a.createdAt; });
  }

  function counts() {
    requireAdmin();
    var out = { pending: 0, approved: 0, rejected: 0 };
    readAll().forEach(function (r) { if (out[r.status] !== undefined) out[r.status]++; });
    return out;
  }

  function setStatus(id, status, reason) {
    requireAdmin();
    if (STATUSES.indexOf(status) === -1) throw new Error('Status tidak valid.');
    var list = readAll();
    var item = list.filter(function (r) { return r.id === id; })[0];
    if (!item) return false;
    item.status = status;
    item.rejectReason = status === 'rejected' ? clean(reason) : '';
    item.reviewedAt = status === 'pending' ? null : Date.now();
    item.reviewedBy = status === 'pending' ? null : cfg.ADMIN_NAME;
    writeAll(list);
    return true;
  }

  function remove(id) {
    requireAdmin();
    writeAll(readAll().filter(function (r) { return r.id !== id; }));
  }

  migrateLegacy();

  G.modules.reviewStore = {
    KEY: KEY,
    isAdmin: isAdmin,
    listApproved: listApproved,
    submit: submit,
    listByStatus: listByStatus,
    counts: counts,
    approve: function (id) { return setStatus(id, 'approved'); },
    reject: function (id, reason) { return setStatus(id, 'rejected', reason); },
    unpublish: function (id) { return setStatus(id, 'pending'); },
    remove: remove
  };
})(window.Glowlyn = window.Glowlyn || {});
