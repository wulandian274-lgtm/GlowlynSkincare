/**
 * Modul Promo — flash sale, countdown, New Arrival, Best Seller, banner promo,
 * dan strip kategori cepat. Semua dihitung dari G.data.products.
 */
(function (G) {
  'use strict';
  G.modules = G.modules || {};

  var dom = G.utils.dom;
  var fmt = G.utils.format;
  var card = G.modules.productCard;

  function pad(n) { return String(n).padStart(2, '0'); }

  /* ---------- Countdown ---------- */
  function initCountdown() {
    var section = document.getElementById('promo');
    var ids = { day: 'timer-day', hour: 'timer-hour', min: 'timer-min', sec: 'timer-sec' };
    var endsAt = new Date(G.config.FLASH_SALE_ENDS_AT).getTime();
    var interval = null;

    function tick() {
      var diff = endsAt - Date.now();
      if (diff <= 0) {
        clearInterval(interval);
        if (section) section.classList.add('hidden');
        return;
      }
      var s = Math.floor(diff / 1000);
      document.getElementById(ids.day).textContent = pad(Math.floor(s / 86400));
      document.getElementById(ids.hour).textContent = pad(Math.floor((s % 86400) / 3600));
      document.getElementById(ids.min).textContent = pad(Math.floor((s % 3600) / 60));
      document.getElementById(ids.sec).textContent = pad(s % 60);
    }

    tick();
    interval = setInterval(tick, 1000);
  }

  /* ---------- Daftar produk beranda ---------- */
  function renderProductSections() {
    var products = G.data.products;

    card.renderList('flash-grid',
      products.filter(function (p) { return p.flashSale; }),
      { cta: 'Belanja Sekarang' });

    card.renderList('new-arrivals-grid',
      products.filter(function (p) { return p.newArrival; }),
      { badge: 'BARU', showSold: false });

    card.renderList('best-sellers-grid',
      products
        .filter(function (p) { return p.bestSellerRank; })
        .sort(function (a, b) { return a.bestSellerRank - b.bestSellerRank; }),
      function (p) { return { badge: 'TOP #' + p.bestSellerRank }; });
  }

  /* ---------- Banner promo ---------- */
  function renderBanners() {
    var box = document.getElementById('promo-banners');
    if (!box) return;
    box.innerHTML = G.data.promoBanners.map(function (b) {
      return '' +
        '<div class="promo-banner promo-banner--' + b.variant + '">' +
          '<div>' +
            '<span class="promo-banner__tag">' + fmt.escapeHtml(b.tag) + '</span>' +
            '<h3 class="promo-banner__title">' + fmt.escapeHtml(b.title) + '</h3>' +
            '<p class="promo-banner__text">' + fmt.escapeHtml(b.text) + '</p>' +
          '</div>' +
          '<a class="btn" href="' + b.href + '">' + fmt.escapeHtml(b.cta) + dom.icon('arrow_forward') + '</a>' +
        '</div>';
    }).join('');
  }

  /* ---------- Kategori cepat ---------- */
  /* Ikon kategori buatan sendiri (garis putih, dipasang di medali rose gold lewat CSS) */
  function svg(inner) {
    return '<svg viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="1.6" ' +
      'stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">' + inner + '</svg>';
  }
  var CAT_ICONS = {
    cleanser: svg(
      '<rect x="9" y="14" width="13" height="14" rx="3.5"/><path d="M13.5 14v-3.5h4V14"/>' +
      '<path d="M13.5 10.5V7.5h6.5"/><path d="M20 7.5h3"/><path d="M12.5 21q1.5 1.8 3 0t3 0" />' +
      '<circle cx="7" cy="9" r="2.2"/><circle cx="11" cy="4.8" r="1.4"/><circle cx="26" cy="12" r="1.6"/><circle cx="24.5" cy="17" r="1"/>'),
    toner: svg(
      '<rect x="12.5" y="3" width="7" height="4.5" rx="1.2"/><path d="M13.5 7.5v3C10 11.5 8.5 13.5 8.5 16.5V25a3.5 3.5 0 0 0 3.5 3.5h8A3.5 3.5 0 0 0 23.5 25v-8.5c0-3-1.5-5-5-6v-3"/>' +
      '<path d="M8.8 19q1.8-1.8 3.6 0t3.6 0 3.6 0 3.6 0"/><path d="M16 23.2c.9 1.2 1.4 1.9 1.4 2.6a1.4 1.4 0 0 1-2.8 0c0-.7.5-1.4 1.4-2.6z"/>'),
    serum: svg(
      '<path d="M11 11V7.5a2.5 2.5 0 0 1 5 0V11"/><rect x="9" y="11" width="9" height="3" rx="1"/>' +
      '<rect x="8" y="14" width="11" height="14" rx="3.5"/><path d="M11 21h5"/>' +
      '<path d="M25 6.5c2 2.9 3 4.3 3 6a3 3 0 0 1-6 0c0-1.700 1-3.100 3-6z"/><path d="M24 12.8a1.200 1.200 0 0 0 1 1"/>'),
    moisturizer: svg(
      '<rect x="5.5" y="8.5" width="21" height="6" rx="2.500"/><path d="M7.500 14.500V22a5 5 0 0 0 5 5h7a5 5 0 0 0 5-5v-7.500"/>' +
      '<path d="M11.500 20.500q2.250 2.200 4.500 0t4.500 0"/><path d="M16 4.500v1.800M12 5.300l.8 1.400M20 5.300l-.8 1.400"/>'),
    sunscreen: svg(
      '<rect x="8" y="10" width="11" height="17" rx="2.200"/><rect x="10.500" y="5" width="6" height="5" rx="1.200"/>' +
      '<circle cx="13.500" cy="18.500" r="2.600"/><path d="M13.500 14.800v.5M13.500 21.700v.5M9.800 18.500h.5M16.700 18.500h.5"/>' +
      '<circle cx="25" cy="8" r="2.800"/><path d="M25 2.800v1.200M25 12v1.200M19.800 8H21M29 8h1.200M21.300 4.300l.9.9M27.800 10.800l.9.9M28.700 4.300l-.9.9M22.200 10.800l-.9.9"/>'),
    mask: svg(
      '<path d="M16 3.500c5.500 0 9 4.200 9 10.500 0 7-4 14-9 14s-9-7-9-14C7 7.700 10.500 3.500 16 3.500z"/>' +
      '<path d="M10.800 13.200q2.200-1.600 4.200 0M17 13.200q2.200-1.600 4.200 0"/><path d="M16 15.500v3.200"/>' +
      '<ellipse cx="16" cy="22.200" rx="2.600" ry="1.300"/><path d="M9.500 9.500q6.500 3 13 0"/>'),
    paket: svg(
      '<rect x="4.500" y="12.500" width="23" height="15" rx="2"/><rect x="3.500" y="8.500" width="25" height="4.500" rx="1.600"/>' +
      '<path d="M16 8.500v19"/><path d="M16 8.500C13 2.500 8 4 10.500 7.500M16 8.500C19 2.500 24 4 21.500 7.500"/>')
  };

  function renderQuickCategories() {
    var box = document.getElementById('quick-cats');
    if (!box) return;
    // Day Cream & Night Cream tidak ditampilkan di beranda.
    var HIDDEN = ['day-cream', 'night-cream'];
    box.innerHTML = G.data.categories.filter(function (c) {
      return HIDDEN.indexOf(c.id) === -1;
    }).map(function (c) {
      return '' +
        '<a class="quick-cat" href="#katalog-produk" data-category="' + c.id + '">' +
          '<span class="quick-cat__icon">' + (CAT_ICONS[c.id] || dom.icon(c.icon)) + '</span>' +
          '<span class="quick-cat__label">' + c.label + '</span>' +
        '</a>';
    }).join('');
  }

  /* ---------- Gambar filosofi ---------- */
  function renderPhilosophyImage() {
    var el = document.getElementById('philosophy-img');
    var img = G.data.images.philosophy;
    if (!el || !img) return;
    el.src = img.src;
    el.alt = img.alt;
  }

  G.modules.promo = {
    init: function () {
      renderPhilosophyImage();
      renderQuickCategories();
      renderProductSections();
      renderBanners();
      initCountdown();
    }
  };
})(window.Glowlyn = window.Glowlyn || {});
