/**
 * Modul Back — tombol "Kembali" di setiap halaman.
 * Pasang atribut data-back pada tombol/tautan; data-back-fallback berisi tujuan
 * (mis. "#beranda") bila tidak ada halaman sebelumnya di riwayat (misalnya
 * pengunjung membuka tautan langsung).
 */
(function (G) {
  'use strict';
  G.modules = G.modules || {};

  var stack = [];

  function onHashChange() {
    var now = window.location.hash;
    if (stack.length > 1 && stack[stack.length - 2] === now) {
      stack.pop(); // pengunjung mundur (tombol kembali / tombol browser)
    } else if (stack[stack.length - 1] !== now) {
      stack.push(now);
    }
  }

  function onClick(e) {
    var btn = e.target.closest && e.target.closest('[data-back]');
    if (!btn) return;
    e.preventDefault();
    if (stack.length > 1) {
      window.history.back();
    } else {
      window.location.hash = btn.getAttribute('data-back-fallback') || '#beranda';
    }
  }

  G.modules.back = {
    init: function () {
      stack = [window.location.hash];
      window.addEventListener('hashchange', onHashChange);
      document.addEventListener('click', onClick);
    }
  };
})(window.Glowlyn = window.Glowlyn || {});
