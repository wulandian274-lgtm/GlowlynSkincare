/**
 * Modul Checkout — halaman sendiri (#checkout) dengan 3 langkah, tanpa WhatsApp:
 *   1. Checkout      : data penerima, alamat, kurir, voucher, ringkasan
 *   2. Bayar Pesanan : pilih metode (bank / e-wallet), lalu "Saya Sudah Bayar"
 *   3. Selesai       : nomor pesanan untuk pelacakan
 *
 * Pesanan dibuat saat "Konfirmasi Pesanan" (nomor pesanan otomatis) dan
 * disimpan lewat order-store.js.
 */
(function (G) {
  'use strict';
  G.modules = G.modules || {};

  var dom = G.utils.dom;
  var fmt = G.utils.format;
  var cfg = G.config;
  var PENDING_KEY = 'glowlyn.checkout.pending'; // sessionStorage: nomor pesanan yang belum dibayar

  var state = { step: 1, courier: null, payment: null, order: null, payerName: null, autoEmail: null };

  function $(id) { return document.getElementById(id); }
  function esc(t) { return fmt.escapeHtml(t); }

  /* ---------- Wilayah (provinsi -> kota/kab -> kecamatan -> kelurahan/desa) ---------- */
  var FIELDS = ['city', 'district', 'village'];
  var manual = { city: false, district: false, village: false }; // true = tingkat itu diisi manual
  var regionCache = {};

  function titleCase(t) {
    return String(t).toLowerCase().replace(/(^|[\s\-\/(])([a-z])/g, function (m, p, c) { return p + c.toUpperCase(); })
      .replace(/\bDki\b/, 'DKI').replace(/\bDi\b/, 'DI');
  }

  var activeSource = null; // sumber yang terakhir berhasil (dicoba lebih dulu)

  /** Ambil JSON wilayah dari sumber pertama yang berhasil (batas waktu 7 detik per sumber). */
  function fetchRegion(path) {
    var bases = cfg.REGION_SOURCES;
    var order = bases.map(function (_, i) { return i; });
    if (activeSource !== null) order = [activeSource].concat(order.filter(function (i) { return i !== activeSource; }));
    var n = 0;
    function attempt() {
      if (n >= order.length) return Promise.reject(new Error('region-unavailable'));
      var i = order[n++];
      var ctrl = typeof AbortController === 'function' ? new AbortController() : null;
      var timer = ctrl ? setTimeout(function () { ctrl.abort(); }, 7000) : null;
      return fetch(bases[i] + path, ctrl ? { signal: ctrl.signal } : undefined).then(function (r) {
        if (!r.ok) throw new Error('http ' + r.status);
        return r.json();
      }).then(function (d) {
        if (d && Array.isArray(d.data)) d = d.data; // format v2: { data, meta }
        if (!Array.isArray(d)) throw new Error('format');
        activeSource = i;
        return d;
      }).catch(attempt).then(function (d) { if (timer) clearTimeout(timer); return d; });
    }
    return attempt();
  }

  function getRegion(path) {
    if (regionCache[path]) return Promise.resolve(regionCache[path]);
    return fetchRegion(path).then(function (d) { regionCache[path] = d; return d; });
  }

  function fillSelect(sel, items, placeholder) {
    sel.innerHTML = '<option value="">' + placeholder + '</option>' + items.map(function (it) {
      // huruf kapital semua (data lama) dirapikan; nama yang sudah rapi dibiarkan
      var name = it.name === String(it.name).toUpperCase() ? titleCase(it.name) : it.name;
      var postal = it.postal_code ? ' data-postal="' + esc(String(it.postal_code)) + '"' : '';
      return '<option value="' + esc(it.id) + '"' + postal + '>' + esc(name) + '</option>';
    }).join('');
    sel.disabled = !items.length;
  }

  var LABELS = { city: 'Pilih kota / kabupaten', district: 'Pilih kecamatan', village: 'Pilih kelurahan / desa' };

  /** Kembalikan pilihan di bawah tingkat `from` ke kosong (hanya tingkat yang masih berupa pilihan). */
  function resetBelow(from) {
    FIELDS.slice(FIELDS.indexOf(from)).forEach(function (f) {
      if (manual[f]) return;
      var sel = $('co-' + f);
      sel.innerHTML = '<option value="">' + LABELS[f] + '</option>';
      sel.disabled = true;
    });
  }

  /**
   * Daftar sebuah tingkat tidak tersedia (gagal dimuat / kosong): tingkat itu dan di bawahnya
   * diisi manual. Pilihan di tingkat atasnya tetap dipertahankan.
   */
  function setManualFrom(level, message) {
    FIELDS.slice(FIELDS.indexOf(level)).forEach(function (f) {
      manual[f] = true;
      $('co-' + f).classList.add('hidden');
      $('co-' + f + '-text').classList.remove('hidden');
    });
    // provinsi tetap pilihan; bila masih kosong, isi dari daftar bawaan
    var prov = $('co-province');
    if (prov.options.length <= 1) {
      prov.innerHTML = '<option value="">Pilih provinsi</option>' + G.data.provinces.map(function (p) {
        return '<option value="' + esc(p) + '">' + esc(p) + '</option>';
      }).join('');
      prov.disabled = false;
    }
    var note = $('co-region-note');
    note.textContent = message || 'Daftar wilayah belum dapat dimuat sepenuhnya. Silakan isi bagian yang tidak tersedia secara manual.';
    note.classList.remove('hidden');
    onLocationChange();
  }

  var autoPostal = ''; // kode pos yang terakhir diisi otomatis

  /** Isi kode pos dari desa terpilih; kosongkan lagi isian otomatis bila desa berubah. */
  function fillPostal() {
    var input = $('co-postal');
    var sel = $('co-village');
    var o = sel.options[sel.selectedIndex];
    var code = (!manual.village && o && o.getAttribute('data-postal')) || '';
    if (code) {
      input.value = code;
      $('co-error-postal').textContent = '';
    } else if (autoPostal && input.value === autoPostal) {
      input.value = '';
    }
    autoPostal = code;
  }

  function selText(sel) {
    var o = sel.options[sel.selectedIndex];
    return o && sel.value ? o.textContent : '';
  }
  function provinceName() { return selText($('co-province')); }
  function locVal(field) {
    return manual[field] ? $('co-' + field + '-text').value.trim() : selText($('co-' + field));
  }
  function locationReady() { return !!(provinceName() && locVal('city')); }

  function loadProvinces() {
    getRegion('/provinces.json').then(function (list) {
      fillSelect($('co-province'), list, 'Pilih provinsi');
      $('co-province').disabled = false;
    }).catch(function () {
      if (window.console) console.warn('[GLOWLYN] Data wilayah tidak dapat dimuat. Jalankan "node tools/unduh-wilayah.js" agar tersedia lokal.');
      setManualFrom('city', 'Daftar wilayah belum dapat dimuat. Silakan isi kota/kabupaten, kecamatan, dan kelurahan/desa secara manual.');
    });
  }

  function loadChildren(level, parentId) {
    var map = { city: '/regencies/', district: '/districts/', village: '/villages/' };
    var sel = $('co-' + level);
    sel.innerHTML = '<option value="">Memuat...</option>';
    sel.disabled = true;
    getRegion(map[level] + parentId + '.json').then(function (list) {
      if (!list.length) { setManualFrom(level, 'Data ' + LABELS[level].replace('Pilih ', '') + ' untuk daerah ini belum tersedia. Silakan isi manual.'); return; }
      fillSelect(sel, list, LABELS[level]);
    }).catch(function () {
      setManualFrom(level, 'Daftar wilayah tidak dapat dimuat. Silakan isi bagian ini secara manual.');
    });
  }

  /* ---------- Ongkir (tarif demo per zona wilayah) ---------- */
  function zoneIndex() {
    var z = G.data.provinceZone[provinceName().toUpperCase()] || 3;
    return z - 1;
  }

  /** Estimasi berat paket (kg, dibulatkan ke atas, minimal 1). */
  function weightKg() {
    var grams = G.modules.cart.itemCount() * cfg.SHIPPING_ITEM_WEIGHT_GRAM;
    return Math.max(1, Math.ceil(grams / 1000));
  }

  /** Ongkir = tarif per kg sesuai zona provinsi x estimasi berat. */
  function courierFee(courier) {
    return courier ? courier.fees[zoneIndex()] * weightKg() : null;
  }

  function currentTotals() {
    var fee = state.courier && locationReady() ? courierFee(state.courier) : undefined;
    return G.modules.cart.totals(fee);
  }

  /** Dipanggil setiap provinsi / kota berubah: kurir bawaan dipilih otomatis dan ongkir langsung tampil. */
  function onLocationChange() {
    if (locationReady() && !state.courier) state.courier = G.data.couriers[0];
    renderCourierView();
    renderSummary();
  }

  /* ---------- Langkah ---------- */
  function setStep(n) {
    state.step = n;
    var topBack = document.getElementById('co-back-top');
    if (topBack) topBack.classList.toggle('hidden', n !== 1);
    [1, 2, 3].forEach(function (i) {
      $('co-step-' + i).classList.toggle('hidden', i !== n);
    });
    dom.$$('#co-steps .co-steps__item').forEach(function (el) {
      var i = Number(el.getAttribute('data-step'));
      el.classList.toggle('is-active', i === n);
      el.classList.toggle('is-done', i < n);
    });
    window.scrollTo(0, 0);
  }

  /* ---------- Langkah 1: render ---------- */
  function renderItems() {
    var lines = G.modules.cart.lines();
    $('co-items').innerHTML = lines.map(function (l) {
      var p = l.product;
      var img = G.data.images[p.image];
      var old = p.oldPrice && p.oldPrice > p.price ? '<s>' + fmt.rupiah(p.oldPrice) + '</s> ' : '';
      return '<div class="co-item">' +
        '<img class="co-item__img" src="' + (img ? img.src : '') + '" alt="' + esc(p.name) + '">' +
        '<div><p class="co-item__name">' + esc(p.name) + '</p>' +
        '<p class="co-item__meta">' + old + fmt.rupiah(p.price) + ' x ' + l.qty + ' pcs</p></div>' +
        '<strong class="co-item__sub">' + fmt.rupiah(l.subtotal) + '</strong></div>';
    }).join('');
  }

  function renderSummary() {
    var t = currentTotals();
    var count = G.modules.cart.lines().reduce(function (s, l) { return s + l.qty; }, 0);
    $('co-sum-label').textContent = 'Subtotal pesanan (' + count + ' Barang)';
    $('co-sum-subtotal').textContent = fmt.rupiah(t.subtotal);
    $('co-sum-discount-row').classList.toggle('hidden', !t.discount);
    $('co-sum-discount').textContent = '-' + fmt.rupiah(t.discount);
    $('co-sum-ship').innerHTML = t.shippingPending ? 'Lengkapi alamat'
      : (t.shippingFree ? '<s class="co-fee-old">' + fmt.rupiah(t.shippingFee || courierFee(state.courier) || 0) + '</s> Gratis' : fmt.rupiah(t.shipping));
    $('co-sum-total').textContent = fmt.rupiah(t.total);
  }

  function renderCourierView() {
    var box = $('co-courier-view');
    var hint = $('co-courier-hint');
    var btn = $('co-courier-btn');
    var c = state.courier;
    if (!c || !locationReady()) {
      box.innerHTML = '';
      hint.classList.remove('hidden');
      btn.classList.add('hidden');
      return;
    }
    hint.classList.add('hidden');
    btn.classList.remove('hidden');
    var fee = courierFee(c);
    var free = currentTotals().shippingFree;
    box.innerHTML = '<div class="co-courier-chosen"><img src="' + c.logo + '" alt="' + esc(c.name) + '" height="24">' +
      '<div><strong>' + esc(c.name) + '</strong><span>' + esc(c.eta) + '</span></div>' +
      '<strong>' + (free ? '<s class="co-fee-old">' + fmt.rupiah(fee) + '</s> Gratis' : fmt.rupiah(fee)) + '</strong></div>';
  }

  var autoCode = ''; // kode voucher yang terakhir diisi otomatis

  function renderVoucher() {
    var rec = G.modules.welcomeOffer.current();
    // Kode yang sudah diklaim lewat email otomatis masuk ke kolom voucher
    var input = $('co-voucher-input');
    var code = rec && !rec.used ? rec.code : '';
    if (code) input.value = code;
    else if (autoCode && input.value === autoCode) input.value = '';
    autoCode = code;
    var msg = $('co-voucher-msg');
    if (rec && !rec.used) {
      msg.className = 'co-voucher__msg is-success';
      msg.textContent = 'Kode ' + rec.code + ' terpasang: diskon ' + cfg.WELCOME_OFFER.DISCOUNT_PERCENT + '% + gratis ongkir.';
    } else if (!msg.classList.contains('is-error')) {
      msg.className = 'co-voucher__msg';
      msg.textContent = 'Belum punya kode? Daftar email di bagian bawah website untuk dapat diskon ' + cfg.WELCOME_OFFER.DISCOUNT_PERCENT + '% + gratis ongkir.';
    }
  }

  function renderStep1() {
    // Email pesanan otomatis terisi dari email yang dipakai untuk klaim kode diskon
    // (diperbarui otomatis selama pembeli belum mengetik email lain sendiri)
    var offer = G.modules.welcomeOffer.active();
    var cur = $('co-email').value;
    if (offer && (!cur || cur === state.autoEmail)) {
      $('co-email').value = offer.email;
      state.autoEmail = offer.email;
    }
    renderItems();
    renderCourierView();
    renderSummary();
    renderVoucher();
  }

  function openCourierModal() {
    if (!locationReady()) return;
    var free = G.modules.cart.totals(0).shippingFree;
    $('courier-weight').textContent = 'Tujuan: ' + provinceName() + '. Estimasi berat paket ' + weightKg() + ' kg.';
    $('courier-options').innerHTML = G.data.couriers.map(function (c) {
      var fee = courierFee(c);
      return '<button class="courier-opt' + (state.courier && state.courier.id === c.id ? ' is-selected' : '') + '" type="button" data-courier="' + c.id + '">' +
        '<img class="courier-opt__logo" src="' + c.logo + '" alt="' + esc(c.name) + '">' +
        '<span class="courier-opt__info"><strong>' + esc(c.name) + '</strong><small>' + esc(c.eta) + '</small></span>' +
        '<span class="courier-opt__price"><strong>' + (free ? '<s class="co-fee-old">' + fmt.rupiah(fee) + '</s> Gratis' : fmt.rupiah(fee)) + '</strong><small>Termasuk asuransi</small></span>' +
      '</button>';
    }).join('');
    G.modules.modal.open('courier-modal');
  }

  /* ---------- Validasi & buat pesanan ---------- */
  var EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

  function validate(d) {
    var e = {};
    if (d.name.length < 3) e.name = 'Nama minimal 3 karakter.';
    if (!/^(\+62|62|0)8\d{7,12}$/.test(d.phone.replace(/[\s-]/g, ''))) e.phone = 'Nomor HP tidak valid (contoh: 0812xxxxxxx).';
    if (!EMAIL_RE.test(d.email)) e.email = 'Email tidak valid.';
    if (!d.province) e.province = 'Pilih provinsi.';
    if (d.city.length < 3) e.city = 'Pilih kota / kabupaten.';
    if (d.district.length < 3) e.district = 'Pilih kecamatan.';
    if (d.village.length < 3) e.village = 'Pilih kelurahan / desa.';
    if (!/^\d{5}$/.test(d.postal)) e.postal = 'Kode pos 5 digit.';
    if (d.address.length < 10) e.address = 'Alamat minimal 10 karakter.';
    if (!state.courier) e.courier = 'Pilih metode pengiriman.';
    return e;
  }

  function showErrors(errors) {
    ['name', 'phone', 'email', 'province', 'city', 'district', 'village', 'postal', 'address', 'courier'].forEach(function (k) {
      var out = $('co-error-' + k);
      if (out) out.textContent = errors[k] || '';
    });
    var first = Object.keys(errors)[0];
    if (first) {
      var el = $('co-error-' + first);
      if (el && el.scrollIntoView) el.scrollIntoView({ block: 'center', behavior: 'smooth' });
    }
  }

  function submitOrder(e) {
    e.preventDefault();
    var f = $('co-form').elements;
    var data = {
      name: f.name.value.trim(), phone: f.phone.value.trim(), email: f.email.value.trim().toLowerCase(),
      province: provinceName(), city: locVal('city'), district: locVal('district'),
      village: locVal('village'), postal: f.postal.value.trim(),
      address: f.address.value.trim(), note: f.note.value.trim(), extraNote: f.extraNote.value.trim()
    };
    var errors = validate(data);
    showErrors(errors);
    if (Object.keys(errors).length) return;

    var lines = G.modules.cart.lines();
    if (!lines.length) { dom.toast('Keranjang masih kosong'); return; }
    var t = currentTotals();
    var promo = t.promoCode ? G.modules.welcomeOffer.findByCode(t.promoCode) : null;

    var order = G.modules.orderStore.create({
      customer: data,
      courier: { id: state.courier.id, name: state.courier.name, eta: state.courier.eta, fee: courierFee(state.courier) },
      lines: lines.map(function (l) {
        return { id: l.product.id, name: l.product.name, qty: l.qty, price: l.product.price, subtotal: l.subtotal };
      }),
      subtotal: t.subtotal, discount: t.discount, promoCode: t.promoCode,
      promoEmail: promo ? promo.email : null,
      shipping: t.shipping, total: t.total
    });

    // Keranjang & kode diskon baru dipakai saat pembayaran dikonfirmasi, supaya pembeli bisa kembali.
    try { sessionStorage.setItem(PENDING_KEY, order.number); } catch (er) { /* abaikan */ }
    state.order = order;
    state.payment = null;
    state.payerName = order.customer.name; // otomatis dari data checkout
    renderStep2();
    setStep(2);
  }

  /* ---------- Langkah 2: pembayaran ---------- */
  function deadlineText(order) {
    var d = new Date(new Date(order.createdAt).getTime() + cfg.PAYMENT_DEADLINE_HOURS * 3600 * 1000);
    return d.toLocaleString('id-ID', { timeZone: cfg.TIMEZONE, day: '2-digit', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit' }) + ' WIB';
  }

  function renderStep2() {
    var o = state.order;
    $('co-pay-number').textContent = o.number;
    $('co-pay-total').textContent = fmt.rupiah(o.total);
    $('co-pay-deadline').textContent = deadlineText(o);
    $('co-pay-recipient').textContent = o.customer.name;
    $('co-pay-courier').textContent = (o.courier ? o.courier.name : '-') + (o.shipping ? ' (' + fmt.rupiah(o.shipping) + ')' : ' (Gratis ongkir)');
    if (state.payerName == null) state.payerName = o.customer.name;

    var groups = {};
    G.data.payments.forEach(function (p) { (groups[p.group] = groups[p.group] || []).push(p); });
    $('co-pay-options').innerHTML = Object.keys(groups).map(function (g) {
      return '<p class="co-pay-group">' + esc(g) + '</p>' + groups[g].map(function (p) {
        return '<button class="pay-opt' + (state.payment === p.id ? ' is-selected' : '') + '" type="button" data-pay="' + p.id + '">' +
          '<span class="pay-opt__radio" aria-hidden="true"></span>' +
          '<img src="' + p.logo + '" alt="' + esc(p.name) + '" height="22"><strong>' + esc(p.name) + '</strong></button>';
      }).join('');
    }).join('');

    var detail = $('co-pay-detail');
    var p = G.data.payments.filter(function (x) { return x.id === state.payment; })[0];
    if (!p) {
      detail.innerHTML = '<p class="co-hint">Pilih metode pembayaran untuk melihat tujuan transfer.</p>';
    } else {
      detail.innerHTML =
        '<div class="pay-detail">' +
          '<p class="pay-detail__title">Transfer ke ' + esc(p.name) + '</p>' +
          '<div class="pay-detail__row"><span>' + esc(p.label) + '</span><span><strong id="co-acc">' + esc(p.number) + '</strong> <button class="co-copy" type="button" data-copy="' + esc(p.number) + '">Salin</button></span></div>' +
          '<div class="pay-detail__row"><span>Atas nama</span><strong>' + esc(p.holder) + '</strong></div>' +
          '<div class="pay-detail__row"><span>Jumlah transfer</span><span><strong>' + fmt.rupiah(state.order.total) + '</strong> <button class="co-copy" type="button" data-copy="' + state.order.total + '">Salin</button></span></div>' +
          '<div class="field"><label class="field__label" for="co-payer">Atas nama pengirim</label>' +
          '<input class="field__input" id="co-payer" type="text" maxlength="60" value="' + esc(state.payerName) + '">' +
          '<span class="field__hint">Otomatis memakai nama penerima dari checkout. Ubah bila transfer dari akun atas nama lain.</span></div>' +
        '</div>';
    }
    $('co-paid-btn').disabled = !p;
  }

  function confirmPaid() {
    var p = G.data.payments.filter(function (x) { return x.id === state.payment; })[0];
    if (!p) return;
    var payerEl = $('co-payer');
    var order = G.modules.orderStore.confirmPayment(state.order.number, {
      method: p.name, payerName: (payerEl ? payerEl.value.trim() : '') || state.order.customer.name
    });
    if (!order) { dom.toast('Pesanan ini sudah dikonfirmasi.'); }
    // Setelah pembayaran dikonfirmasi: kode diskon terpakai (1 kali) dan keranjang dikosongkan.
    if (state.order.promoCode) G.modules.welcomeOffer.markUsed(state.order.promoCode);
    G.modules.cart.clear();
    try { sessionStorage.removeItem(PENDING_KEY); } catch (er) { /* abaikan */ }
    state.order = order || state.order;
    $('co-done-number').textContent = state.order.number;
    $('co-done-total').textContent = fmt.rupiah(state.order.total);
    setStep(3);
  }

  /** Kembali ke langkah 1 sebelum membayar: pesanan belum-dibayar dibatalkan, data & keranjang tetap. */
  function backToCheckout() {
    var o = state.order;
    if (o) {
      G.modules.orderStore.cancelPending(o.number);
      var f = $('co-form').elements;
      if (!f.name.value) { // halaman sempat dimuat ulang: isi kembali data teks
        f.name.value = o.customer.name; f.phone.value = o.customer.phone; f.email.value = o.customer.email;
        f.postal.value = o.customer.postal; f.address.value = o.customer.address;
        f.note.value = o.customer.note || ''; f.extraNote.value = o.customer.extraNote || '';
      }
    }
    try { sessionStorage.removeItem(PENDING_KEY); } catch (er) { /* abaikan */ }
    state.order = null;
    state.payment = null;
    state.payerName = null;
    setStep(1);
    renderStep1();
  }

  /** Keranjang sama dengan isi pesanan? (kunci: id:jumlah) */
  function sameCart(order) {
    var key = function (arr) { return arr.map(function (x) { return x.id + ':' + x.qty; }).sort().join('|'); };
    var cartLines = G.modules.cart.lines().map(function (l) { return { id: l.product.id, qty: l.qty }; });
    return key(order.lines) === key(cartLines);
  }

  /* ---------- Masuk ke halaman ---------- */
  /** Dipanggil router. false = tidak ada yang bisa di-checkout (kembali ke katalog). */
  function enter() {
    var pending = null;
    try { pending = sessionStorage.getItem(PENDING_KEY); } catch (e) { /* abaikan */ }
    var order = pending ? G.modules.orderStore.get(pending) : null;
    if (order && order.status === 'menunggu_pembayaran') {
      if (sameCart(order)) {
        state.order = order;
        renderStep2();
        setStep(2);
        return true;
      }
      // Isi keranjang berubah sejak pesanan dibuat: pesanan lama dibatalkan, mulai dari awal.
      G.modules.orderStore.cancelPending(order.number);
      try { sessionStorage.removeItem(PENDING_KEY); } catch (e2) { /* abaikan */ }
      state.payerName = null;
    }
    if (state.step === 3 && state.order && !G.modules.cart.lines().length) return true; // tetap di halaman selesai
    if (!G.modules.cart.lines().length) return false;
    state.order = null;
    state.step = 1;
    setStep(1);
    renderStep1();
    return true;
  }

  /* ---------- Event ---------- */
  function applyVoucher(e) {
    e.preventDefault();
    var input = $('co-voucher-input');
    var code = input.value.trim().toUpperCase();
    var msg = $('co-voucher-msg');
    if (!code) return;
    var rec = G.modules.welcomeOffer.findByCode(code);
    if (rec) {
      msg.className = 'co-voucher__msg ' + (rec.used ? 'is-error' : 'is-success');
      msg.textContent = rec.used ? 'Kode ini sudah terpakai (hanya berlaku satu kali).' : 'Kode ' + rec.code + ' terpasang: diskon ' + cfg.WELCOME_OFFER.DISCOUNT_PERCENT + '% + gratis ongkir.';
    } else {
      msg.className = 'co-voucher__msg is-error';
      msg.textContent = 'Kode tidak valid.';
    }
    input.value = '';
    renderSummary();
    if (rec && !rec.used) renderVoucher();
  }

  function init() {
    // Wilayah: dimuat bertingkat dari REGION_SOURCES; bila gagal -> isian manual
    loadProvinces();
    $('co-province').addEventListener('change', function () {
      resetBelow('city');
      fillPostal();
      if (!manual.city && this.value) loadChildren('city', this.value);
      onLocationChange();
    });
    $('co-city').addEventListener('change', function () {
      resetBelow('district');
      fillPostal();
      if (!manual.district && this.value) loadChildren('district', this.value);
      onLocationChange();
    });
    $('co-district').addEventListener('change', function () {
      resetBelow('village');
      fillPostal();
      if (!manual.village && this.value) loadChildren('village', this.value);
    });
    $('co-village').addEventListener('change', fillPostal);
    $('co-city-text').addEventListener('input', onLocationChange);
    $('co-courier-btn').addEventListener('click', openCourierModal);
    $('co-extra').addEventListener('input', function () { $('co-extra-count').textContent = this.value.length + '/200'; });
    $('co-form').addEventListener('submit', submitOrder);
    // Pesan error hilang begitu kolomnya diisi ulang
    ['input', 'change'].forEach(function (ev) {
      $('co-form').addEventListener(ev, function (e) {
        var key = e.target.getAttribute('data-field') || e.target.name;
        var out = key ? $('co-error-' + key) : null;
        if (out) out.textContent = '';
      });
    });
    $('co-voucher-form').addEventListener('submit', applyVoucher);
    // Kode diklaim saat halaman checkout terbuka: kolom voucher & ringkasan langsung diperbarui
    document.addEventListener(G.modules.welcomeOffer.EVENT, function () {
      if (state.step === 1 && G.modules.cart.lines().length) renderStep1();
    });
    $('co-paid-btn').addEventListener('click', confirmPaid);
    dom.$$('[data-co-back]').forEach(function (b) { b.addEventListener('click', backToCheckout); });
    $('co-pay-detail').addEventListener('input', function (e) {
      if (e.target.id === 'co-payer') state.payerName = e.target.value;
    });

    $('courier-options').addEventListener('click', function (e) {
      var btn = e.target.closest('[data-courier]');
      if (!btn) return;
      state.courier = G.data.couriers.filter(function (c) { return c.id === btn.getAttribute('data-courier'); })[0];
      $('co-error-courier').textContent = '';
      G.modules.modal.close('courier-modal');
      renderCourierView();
      renderSummary();
    });

    $('co-pay-options').addEventListener('click', function (e) {
      var btn = e.target.closest('[data-pay]');
      if (!btn) return;
      state.payment = btn.getAttribute('data-pay');
      renderStep2();
    });

    document.addEventListener('click', function (e) {
      var c = e.target.closest('[data-copy], [data-copy-from]');
      if (c) {
        var val = c.getAttribute('data-copy') || $(c.getAttribute('data-copy-from')).textContent;
        var done = function () { var old = c.textContent; c.textContent = 'Tersalin \u2713'; setTimeout(function () { c.textContent = old; }, 1500); };
        if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(val).then(done, function () {});
      }
      if (e.target.closest('#co-open-track')) {
        $('track-number').value = $('co-done-number').textContent;
        G.modules.modal.open('track-modal');
      }
    });

    // Diskon/keranjang berubah saat halaman terbuka -> ringkasan ikut diperbarui
    document.addEventListener(G.modules.welcomeOffer.EVENT, function () {
      if (state.step === 1) renderStep1();
    });
  }

  G.modules.checkout = { init: init, enter: enter };
})(window.Glowlyn = window.Glowlyn || {});
