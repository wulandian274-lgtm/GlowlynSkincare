/**
 * Penawaran selamat datang: daftar email footer -> kode diskon 10% + gratis ongkir
 * untuk pesanan pertama. Aturan: 1 email = 1 kode = 1 kali pakai. Email yang berbeda
 * masing-masing boleh klaim sekali; email yang sama tidak bisa klaim dua kali.
 *
 * Alur: check(email) -> activate(email) -> (otomatis dipakai di keranjang) ->
 *       markUsed(kode) saat pembayaran dikonfirmasi.
 *
 * CATATAN: data disimpan di browser (demo). Tanpa backend, email tidak bisa
 * diverifikasi dan pembatasan antar-perangkat tidak bisa dijamin. Kode dan email
 * klaim dicatat di pesanan; panel admin menandai bila email klaim berbeda dengan
 * email pemesan.
 */
(function (G) {
  'use strict';
  G.modules = G.modules || {};

  var storage = G.utils.storage;
  var fmt = G.utils.format;
  var cfg = G.config;
  var KEY = cfg.STORAGE_KEYS.WELCOME_OFFER;
  var DISMISS_KEY = 'glowlyn.offer.dismissed'; // sessionStorage: bar ditutup di kunjungan ini
  var EVENT = 'glowlyn:offer-change';
  var bar = null;

  /** Semua klaim di browser ini. Format lama (satu objek) otomatis dibungkus menjadi daftar. */
  function readAll() {
    var raw = storage.get(KEY, null);
    var list = Array.isArray(raw) ? raw : (raw && raw.email ? [raw] : []);
    return list.filter(function (r) { return r && r.email && r.code; });
  }
  function writeAll(list) { storage.set(KEY, list); }

  function makeCode(email) {
    var h = 5381;
    for (var i = 0; i < email.length; i++) h = ((h << 5) + h + email.charCodeAt(i)) >>> 0;
    var tail = h.toString(36).toUpperCase().padStart(4, '0').slice(-4);
    return cfg.WELCOME_OFFER.CODE_PREFIX + '-' + tail;
  }

  /** 'new' (email belum pernah klaim) | 'same' (email ini sudah klaim). */
  function check(email) {
    var rec = readAll().filter(function (r) { return r.email === email; })[0];
    return rec ? { state: 'same', record: rec } : { state: 'new' };
  }

  function emit() {
    document.dispatchEvent(new CustomEvent(EVENT));
    renderBar();
  }

  function activate(email) {
    var list = readAll();
    var rec = { email: email, code: makeCode(email), claimedAt: Date.now(), used: false, usedAt: null };
    list.push(rec);
    writeAll(list);
    try { sessionStorage.removeItem(DISMISS_KEY); } catch (e) { /* abaikan */ }
    emit();
    return rec;
  }

  /** Klaim terbaru yang belum dipakai (dipakai otomatis di keranjang), atau null. */
  function active() {
    var open = readAll().filter(function (r) { return !r.used; });
    open.sort(function (a, b) { return b.claimedAt - a.claimedAt; });
    return open[0] || null;
  }

  /** Klaim yang sedang berlaku; bila semua sudah terpakai, klaim terakhir (untuk info "sudah terpakai"). */
  function current() {
    var list = readAll().sort(function (a, b) { return b.claimedAt - a.claimedAt; });
    return active() || list[0] || null;
  }

  function findByCode(code) {
    return readAll().filter(function (r) { return r.code === code; })[0] || null;
  }

  /** Tandai satu kode terpakai (1 kode = 1 kali pakai). */
  function markUsed(code) {
    var list = readAll();
    var rec = list.filter(function (r) { return r.code === code; })[0];
    if (!rec || rec.used) return;
    rec.used = true;
    rec.usedAt = Date.now();
    writeAll(list);
    emit();
  }

  /** Hitung potongan untuk subtotal tertentu. */
  function discountFor(subtotal) {
    var rec = active();
    if (!rec || subtotal <= 0) return { code: null, amount: 0, freeShipping: false };
    return {
      code: rec.code,
      amount: Math.round(subtotal * cfg.WELCOME_OFFER.DISCOUNT_PERCENT / 100),
      freeShipping: true
    };
  }

  /* ---------- Bar notifikasi hitam di atas halaman ---------- */
  function dismissed() {
    try { return sessionStorage.getItem(DISMISS_KEY) === '1'; } catch (e) { return false; }
  }

  function hideBar() {
    if (!bar) return;
    bar.classList.remove('is-visible');
    var el = bar; bar = null;
    setTimeout(function () { el.remove(); }, 400);
  }

  function renderBar() {
    var rec = active();
    if (!rec || dismissed()) { hideBar(); return; }
    if (bar) {
      bar.querySelector('.offer-bar__code').textContent = rec.code;
      return;
    }
    bar = document.createElement('div');
    bar.className = 'offer-bar';
    bar.setAttribute('role', 'status');
    bar.innerHTML =
      '<p class="offer-bar__text">Selamat! Kode <strong class="offer-bar__code">' + fmt.escapeHtml(rec.code) + '</strong> aktif: ' +
        'diskon ' + cfg.WELCOME_OFFER.DISCOUNT_PERCENT + '% + gratis ongkir untuk pesanan pertamamu. Otomatis terpakai di keranjang.</p>' +
      '<button class="offer-bar__btn" type="button" data-offer="copy">Salin kode</button>' +
      '<button class="offer-bar__close" type="button" data-offer="close" aria-label="Tutup notifikasi">\u00d7</button>';
    document.body.appendChild(bar);
    requestAnimationFrame(function () { requestAnimationFrame(function () { if (bar) bar.classList.add('is-visible'); }); });

    bar.addEventListener('click', function (e) {
      var act = e.target.closest('[data-offer]');
      if (!act) return;
      if (act.getAttribute('data-offer') === 'close') {
        try { sessionStorage.setItem(DISMISS_KEY, '1'); } catch (er) { /* abaikan */ }
        hideBar();
        return;
      }
      var code = rec.code;
      var ok = function () { act.textContent = 'Tersalin \u2713'; setTimeout(function () { act.textContent = 'Salin kode'; }, 1800); };
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(code).then(ok, function () { act.textContent = code; });
      } else { act.textContent = code; }
    });
  }

  G.modules.welcomeOffer = {
    EVENT: EVENT,
    init: renderBar,
    check: check,
    activate: activate,
    active: active,
    current: current,
    findByCode: findByCode,
    markUsed: markUsed,
    discountFor: discountFor
  };
})(window.Glowlyn = window.Glowlyn || {});
