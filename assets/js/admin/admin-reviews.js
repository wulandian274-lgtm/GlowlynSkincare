/**
 * Halaman admin moderasi ulasan.
 * Alur: login admin -> tinjau ulasan Pending -> Setujui (publish) / Tolak / Hapus.
 *
 * PERINGATAN: login & penyimpanan di sini hanya DEMO (berjalan di browser).
 * Untuk produksi, autentikasi dan aksi approve/reject/hapus harus dilakukan
 * di backend (Fase 2: Auth.js / Supabase Auth + database).
 */
(function (G) {
  'use strict';

  var dom = G.utils.dom;
  var fmt = G.utils.format;
  var storage = G.utils.storage;
  var store = G.modules.reviewStore;
  var cfg = G.config;

  var REASONS = ['Ujaran kebencian', 'Hoaks / informasi tidak benar', 'Kata kasar', 'Ulasan palsu', 'Spam / promosi', 'Lainnya'];
  var state = { status: 'pending' };

  function $(id) { return document.getElementById(id); }

  /* ---------- Login ---------- */

  function sha256(text) {
    if (!window.crypto || !window.crypto.subtle) return Promise.reject(new Error('no-crypto'));
    return crypto.subtle.digest('SHA-256', new TextEncoder().encode(text)).then(function (buf) {
      return Array.prototype.map.call(new Uint8Array(buf), function (b) {
        return b.toString(16).padStart(2, '0');
      }).join('');
    });
  }

  function showPanel(show) {
    $('admin-login').classList.toggle('hidden', show);
    $('admin-panel').classList.toggle('hidden', !show);
    if (show) render();
  }

  function bindLogin() {
    $('admin-login-form').addEventListener('submit', function (e) {
      e.preventDefault();
      var err = $('admin-login-error');
      err.textContent = '';
      sha256($('admin-password').value).then(function (hash) {
        if (hash !== cfg.ADMIN_PASSWORD_SHA256) {
          err.textContent = 'Kata sandi salah.';
          return;
        }
        storage.set(cfg.STORAGE_KEYS.ADMIN_SESSION, { expiresAt: Date.now() + cfg.ADMIN_SESSION_MS });
        $('admin-password').value = '';
        showPanel(true);
      }).catch(function () {
        err.textContent = 'Browser tidak mendukung enkripsi. Buka lewat https:// atau localhost.';
      });
    });

    $('admin-logout').addEventListener('click', function () {
      storage.remove(cfg.STORAGE_KEYS.ADMIN_SESSION);
      showPanel(false);
    });
  }

  /* ---------- Tampilan daftar ---------- */

  function stars(n) {
    var out = '';
    for (var i = 1; i <= 5; i++) out += dom.icon('star', i <= n);
    return out;
  }

  function formatDate(ts) {
    return new Date(ts).toLocaleString('id-ID', {
      timeZone: cfg.TIMEZONE, day: '2-digit', month: 'short', year: 'numeric',
      hour: '2-digit', minute: '2-digit'
    });
  }

  function actionsHtml(r) {
    var id = fmt.escapeHtml(r.id);
    var del = '<button class="btn btn--danger btn--sm" type="button" data-act="delete" data-id="' + id + '">Hapus</button>';
    if (r.status === 'pending') {
      var opts = REASONS.map(function (x) { return '<option>' + fmt.escapeHtml(x) + '</option>'; }).join('');
      return '<button class="btn btn--approve btn--sm" type="button" data-act="approve" data-id="' + id + '">Setujui</button>' +
        '<select class="field__select" aria-label="Alasan penolakan" data-reason="' + id + '">' + opts + '</select>' +
        '<button class="btn btn--danger btn--sm" type="button" data-act="reject" data-id="' + id + '">Tolak</button>' + del;
    }
    if (r.status === 'approved') {
      return '<button class="btn btn--outline btn--sm" type="button" data-act="unpublish" data-id="' + id + '">Batalkan publish</button>' + del;
    }
    return '<button class="btn btn--outline btn--sm" type="button" data-act="unpublish" data-id="' + id + '">Kembalikan ke Pending</button>' + del;
  }

  function cardHtml(r) {
    var reviewed = r.reviewedAt ? ' &middot; Ditinjau ' + formatDate(r.reviewedAt) + ' oleh ' + fmt.escapeHtml(r.reviewedBy || '-') : '';
    var reason = r.status === 'rejected' && r.rejectReason
      ? '<p class="admin-card__reason">Alasan penolakan: ' + fmt.escapeHtml(r.rejectReason) + '</p>' : '';
    return '<article class="admin-card">' +
      '<div class="admin-card__head">' +
        '<span class="admin-card__name">' + fmt.escapeHtml(r.name) + '</span>' +
        '<span class="admin-card__stars" aria-label="Bintang ' + r.rating + ' dari 5">' + stars(r.rating) + '</span>' +
      '</div>' +
      '<p class="admin-card__meta"><span class="admin-card__product">' + fmt.escapeHtml(r.product) + '</span> &middot; Dikirim ' + formatDate(r.createdAt) + reviewed + '</p>' +
      '<p class="admin-card__text">' + fmt.escapeHtml(r.text) + '</p>' + reason +
      '<div class="admin-card__actions">' + actionsHtml(r) + '</div>' +
    '</article>';
  }

  function render() {
    if (!store.isAdmin()) { showPanel(false); return; }
    var c = store.counts();
    ['pending', 'approved', 'rejected'].forEach(function (s) { $('count-' + s).textContent = c[s]; });
    $('count-pending').classList.toggle('hidden', c.pending === 0);

    var list = store.listByStatus(state.status);
    var labels = { pending: 'menunggu persetujuan', approved: 'yang sudah dipublikasikan', rejected: 'yang ditolak' };
    $('admin-list').innerHTML = list.length
      ? list.map(cardHtml).join('')
      : '<p class="admin-empty">Belum ada ulasan ' + labels[state.status] + '.</p>';

    dom.$$('#admin-tabs .pill-btn').forEach(function (b) {
      b.classList.toggle('is-active', b.getAttribute('data-status') === state.status);
    });
  }

  function bindPanel() {
    $('admin-tabs').addEventListener('click', function (e) {
      var btn = e.target.closest('[data-status]');
      if (!btn) return;
      state.status = btn.getAttribute('data-status');
      render();
    });

    $('admin-list').addEventListener('click', function (e) {
      var btn = e.target.closest('[data-act]');
      if (!btn) return;
      var id = btn.getAttribute('data-id');
      var act = btn.getAttribute('data-act');
      try {
        if (act === 'approve') {
          store.approve(id); dom.toast('Ulasan dipublikasikan');
        } else if (act === 'reject') {
          var sel = $('admin-list').querySelector('[data-reason="' + id + '"]');
          store.reject(id, sel ? sel.value : 'Lainnya'); dom.toast('Ulasan ditolak');
        } else if (act === 'unpublish') {
          store.unpublish(id); dom.toast('Dikembalikan ke Pending');
        } else if (act === 'delete') {
          if (!window.confirm('Hapus ulasan ini secara permanen?')) return;
          store.remove(id); dom.toast('Ulasan dihapus');
        }
      } catch (err) {
        dom.toast(err.message);
      }
      render();
    });

    // Ulasan baru dari tab website lain langsung muncul di antrean.
    window.addEventListener('storage', function (e) {
      if (e.key === store.KEY) render();
    });
  }

  bindLogin();
  bindPanel();
  showPanel(store.isAdmin());
})(window.Glowlyn = window.Glowlyn || {});
