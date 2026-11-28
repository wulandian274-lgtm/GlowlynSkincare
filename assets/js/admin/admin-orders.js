/**
 * Admin: daftar pesanan, ubah status, dan isi nomor resi.
 * (Demo: data di browser yang sama. Pada produksi, pindahkan ke backend.)
 */
(function (G) {
  'use strict';

  var fmt = G.utils.format;
  var dom = G.utils.dom;
  var store = G.modules.orderStore;
  var reviews = G.modules.reviewStore;
  var filter = 'all';

  function $(id) { return document.getElementById(id); }
  function esc(t) { return fmt.escapeHtml(t == null ? '' : t); }

  function fmtDate(iso) {
    return new Date(iso).toLocaleString('id-ID', { timeZone: G.config.TIMEZONE, day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });
  }

  function card(o) {
    var c = o.customer || {};
    var addr = [c.address, c.village, c.district, c.city, c.province, c.postal].filter(Boolean).join(', ');
    var items = (o.lines || []).map(function (l) { return esc(l.name) + ' x' + l.qty; }).join('<br>');
    var pay = o.payment ? esc(o.payment.method) + (o.payment.payerName ? ' (pengirim: ' + esc(o.payment.payerName) + ')' : '') : 'Belum ada konfirmasi';
    var promo = o.promoCode ? '<br>Kode promo: <strong>' + esc(o.promoCode) + '</strong> (email klaim: ' + esc(o.promoEmail) + ')' +
      (o.promoEmail && c.email && o.promoEmail !== String(c.email).toLowerCase() ? ' <strong style="color:var(--color-error)">&#9888; email klaim berbeda dengan email pemesan, periksa dulu</strong>' : '') : '';
    var opts = store.STATUS_ORDER.map(function (s) {
      return '<option value="' + s + '"' + (s === o.status ? ' selected' : '') + '>' + esc(store.label(s)) + '</option>';
    }).join('');
    var id = esc(o.number);
    return '<article class="admin-card">' +
      '<div class="admin-card__head"><span class="admin-card__name">' + id + '</span><span class="admin-card__meta" style="margin:0">' + fmtDate(o.createdAt) + '</span></div>' +
      '<p class="admin-card__meta"><span class="admin-card__product">' + esc(store.label(o.status)) + '</span> &middot; Total ' + fmt.rupiah(o.total) + '</p>' +
      '<p class="admin-card__text"><strong>' + esc(c.name) + '</strong> &middot; ' + esc(c.phone) + ' &middot; ' + esc(c.email) + '<br>' + esc(addr) + (c.note ? '<br>Patokan: ' + esc(c.note) : '') + (c.extraNote ? '<br><strong>Catatan tambahan:</strong> ' + esc(c.extraNote) : '') + '</p>' +
      '<p class="admin-card__text" style="margin-top:.5rem">' + items + '</p>' +
      '<p class="admin-card__meta" style="margin-top:.5rem">Kurir: ' + esc(o.courier && o.courier.name) + ' &middot; Ongkir ' + (o.shipping ? fmt.rupiah(o.shipping) : 'Gratis') +
        (o.discount ? ' &middot; Diskon ' + fmt.rupiah(o.discount) : '') + '<br>Pembayaran: ' + pay + promo + '</p>' +
      '<div class="admin-card__actions">' +
        '<select class="field__select" aria-label="Status pesanan" data-status-for="' + id + '">' + opts + '</select>' +
        '<input class="field__input" style="width:12rem;padding:.4rem .7rem;font-size:.75rem" type="text" maxlength="40" placeholder="No. resi" aria-label="Nomor resi" data-resi-for="' + id + '" value="' + esc(o.resi) + '">' +
        '<button class="btn btn--approve btn--sm" type="button" data-save-order="' + id + '">Simpan</button>' +
      '</div></article>';
  }

  /** Hanya memperbarui lencana "perlu diverifikasi" (tidak menyentuh daftar yang sedang diedit). */
  function updateBadge(all) {
    var waiting = all.filter(function (o) { return o.status === 'menunggu_verifikasi'; }).length;
    var badge = $('count-orders-new');
    badge.textContent = waiting;
    badge.classList.toggle('hidden', waiting === 0);
  }

  function render() {
    if (!reviews.isAdmin()) return;
    var all = store.listAll();
    updateBadge(all);

    var filters = [{ k: 'all', l: 'Semua' }].concat(store.STATUS_ORDER.map(function (s) { return { k: s, l: store.label(s) }; }));
    $('orders-filter').innerHTML = filters.map(function (f) {
      return '<button class="pill-btn' + (f.k === filter ? ' is-active' : '') + '" type="button" data-ofilter="' + f.k + '">' + esc(f.l) + '</button>';
    }).join('');

    var list = all.filter(function (o) { return filter === 'all' || o.status === filter; });
    $('orders-list').innerHTML = list.length ? list.map(card).join('') : '<p class="admin-empty">Belum ada pesanan.</p>';
  }

  function show(section) {
    $('admin-section-reviews').classList.toggle('hidden', section !== 'reviews');
    $('admin-section-orders').classList.toggle('hidden', section !== 'orders');
    document.querySelectorAll('#admin-nav .admin-nav__btn').forEach(function (b) {
      b.classList.toggle('is-active', b.getAttribute('data-section') === section);
    });
    if (section === 'orders') render();
  }

  $('admin-nav').addEventListener('click', function (e) {
    var b = e.target.closest('[data-section]');
    if (b) show(b.getAttribute('data-section'));
  });

  $('admin-section-orders').addEventListener('click', function (e) {
    var f = e.target.closest('[data-ofilter]');
    if (f) { filter = f.getAttribute('data-ofilter'); render(); return; }
    var s = e.target.closest('[data-save-order]');
    if (!s) return;
    var num = s.getAttribute('data-save-order');
    var box = $('orders-list');
    var status = box.querySelector('[data-status-for="' + num + '"]').value;
    var resi = box.querySelector('[data-resi-for="' + num + '"]').value;
    try {
      store.setStatus(num, status, resi);
      dom.toast('Pesanan ' + num + ' diperbarui');
    } catch (err) { dom.toast(err.message); }
    render();
  });

  window.addEventListener('storage', function (e) {
    if (e.key === store.KEY && !$('admin-section-orders').classList.contains('hidden')) render();
  });

  // lencana "perlu diverifikasi" ikut muncul setelah login
  // Begitu panel admin tampil (setelah login), lencana langsung diperbarui.
  new MutationObserver(function () {
    if (reviews.isAdmin() && !$('admin-panel').classList.contains('hidden')) updateBadge(store.listAll());
  }).observe($('admin-panel'), { attributes: true, attributeFilter: ['class'] });
  if (reviews.isAdmin()) updateBadge(store.listAll());

  setInterval(function () {
    if (reviews.isAdmin() && !$('admin-panel').classList.contains('hidden')) updateBadge(store.listAll());
  }, 4000);
})(window.Glowlyn = window.Glowlyn || {});
