/**
 * Modul Sparkles — kerlip "bling" halus ala serbuk berlian/glitter: titik inti
 * sangat kecil dengan sinar tipis menyilang, banyak jumlahnya, berkedip tajam
 * (menyala sekejap lalu meredup). Bukan bulatan besar dan bukan bentuk bintang.
 * Melayang naik pelan, bergoyang, dan ikut bergeser saat di-scroll.
 * Ada juga percikan emas-putih saat layar diketuk. Satu <canvas>, sprite
 * digambar sekali, ringan di HP. Mati otomatis bila config dimatikan,
 * tab disembunyikan, atau pengunjung memilih "kurangi animasi".
 */
(function (G) {
  'use strict';
  G.modules = G.modules || {};

  // Kerlip putih mengilap dengan gradasi rose pink di ujung sinar (tanpa emas).
  // ray = warna pink ujung sinar & pendar, core = inti putih terang.
  var TONES = [
    { ray: [240, 128, 160], core: [255, 255, 255] },   // putih -> rose pink
    { ray: [246, 150, 178], core: [255, 255, 255] },   // putih -> pink lembut
    { ray: [226, 104, 142], core: [255, 244, 248] },   // putih -> rose lebih pekat
    { ray: [250, 170, 196], core: [255, 255, 255] },   // putih -> blush
    { ray: [255, 255, 255], core: [255, 255, 255] }    // putih murni (tegas di area gelap/foto)
  ];
  var GOLDISH = [0, 1, 3, 4, 1, 3, 0, 2];            // pilihan untuk percikan: dominan putih-pink
  var SPRITE = 64;

  var canvas, ctx, w = 0, h = 0, dpr = 1;
  var sprites = [];                                  // tiap warna punya 2 varian sudut
  var specks = [];
  var bursts = [];
  var last = 0, running = false, rafId = 0, lastScroll = 0;

  function rand(a, b) { return a + Math.random() * (b - a); }
  function pickAny() { return sprites[Math.floor(Math.random() * sprites.length)]; }
  function pickGold() { return sprites[GOLDISH[Math.floor(Math.random() * GOLDISH.length)] * 2 + (Math.random() < 0.5 ? 0 : 1)]; }

  /* Kerlip: inti kecil + sinar tipis meruncing ke 4 arah (+ 4 sinar pendek samar) */
  function makeSprite(t, angle) {
    var cv = document.createElement('canvas');
    cv.width = cv.height = SPRITE;
    var g = cv.getContext('2d');
    var m = SPRITE / 2;
    var ray = t.ray.join(','), core = t.core.join(',');
    g.translate(m, m);
    g.rotate(angle);

    function arm(len, thick, alpha) {
      // sinar putih di tengah, memudar ke pink di ujung lalu transparan (kesan mengilap)
      function grad(x0, y0, x1, y1) {
        var gr = g.createLinearGradient(x0, y0, x1, y1);
        gr.addColorStop(0, 'rgba(' + ray + ',0)');
        gr.addColorStop(0.28, 'rgba(' + ray + ',' + (alpha * 0.85) + ')');
        gr.addColorStop(0.5, 'rgba(' + core + ',' + alpha + ')');
        gr.addColorStop(0.72, 'rgba(' + ray + ',' + (alpha * 0.85) + ')');
        gr.addColorStop(1, 'rgba(' + ray + ',0)');
        return gr;
      }
      g.fillStyle = grad(-len, 0, len, 0);
      g.fillRect(-len, -thick / 2, len * 2, thick);
      g.fillStyle = grad(0, -len, 0, len);
      g.fillRect(-thick / 2, -len, thick, len * 2);
    }
    arm(31, 2.4, 1);                              // sinar utama panjang & tipis
    g.save(); g.rotate(Math.PI / 4); arm(16, 1.6, 0.75); g.restore(); // sinar pendek diagonal

    // inti terang sangat kecil dengan pendar tipis (bukan bulatan besar)
    var c = g.createRadialGradient(0, 0, 0, 0, 0, 9);
    c.addColorStop(0, 'rgba(255,255,255,1)');
    c.addColorStop(0.18, 'rgba(255,255,255,1)');
    c.addColorStop(0.4, 'rgba(' + ray + ',0.6)');
    c.addColorStop(0.7, 'rgba(' + ray + ',0.16)');
    c.addColorStop(1, 'rgba(' + ray + ',0)');
    g.fillStyle = c;
    g.beginPath(); g.arc(0, 0, 9, 0, 6.283); g.fill();
    return cv;
  }

  function newSpeck(anywhere) {
    var r = Math.random();
    var depth = r < 0.07 ? 1 : (r < 0.35 ? 0.6 : 0.3);   // sedikit yang agak besar, banyak yang halus
    var size = depth === 1 ? rand(15, 21) : (depth === 0.6 ? rand(9.5, 14) : rand(5.5, 8.5));
    return {
      x: rand(0, w),
      y: anywhere ? rand(0, h) : h + 20,
      size: size,
      depth: depth,
      vx: rand(-6, 6),
      vy: -rand(12, 30) * (0.55 + depth * 0.6),
      sway: rand(0.25, 0.7),
      swayAmp: rand(8, 22),
      phase: rand(0, 6.28),
      f1: rand(0.5, 1.6),
      f2: rand(1.2, 3.0),
      p2: rand(0, 6.28),
      sprite: pickAny()
    };
  }

  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    w = window.innerWidth;
    h = window.innerHeight;
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    var small = w < 700;
    var want = Math.round(Math.min(small ? 70 : 120, Math.max(40, (w * h) / (small ? 4600 : 9000))));
    while (specks.length < want) specks.push(newSpeck(true));
    if (specks.length > want) specks.length = want;
  }

  function frame(t) {
    if (!running) return;
    var dt = Math.min((t - last) / 1000 || 0.016, 0.05);
    last = t;
    var time = t / 1000;

    var sy = window.pageYOffset || 0;
    var dScroll = Math.max(-120, Math.min(120, sy - lastScroll));
    lastScroll = sy;

    ctx.clearRect(0, 0, w, h);

    for (var i = 0; i < specks.length; i++) {
      var p = specks[i];
      p.y += p.vy * dt - dScroll * p.depth * 0.45;
      p.x += (p.vx + Math.sin(time * p.sway + p.phase) * p.swayAmp) * dt;
      if (p.y < -30) { specks[i] = newSpeck(false); continue; }
      if (p.y > h + 40) { p.y = -10; p.x = rand(0, w); }
      if (p.x < -30 || p.x > w + 30) { specks[i] = newSpeck(false); continue; }

      var a = 0.5 + 0.5 * Math.sin(time * p.f1 * 2.4 + p.phase);
      var b = 0.5 + 0.5 * Math.sin(time * p.f2 * 2.4 + p.p2);
      var tw = Math.pow(a * b, 1.6);                // kilat tajam: lama redup, sekejap menyala
      var alpha = 0.3 + 0.7 * tw;
      var s = p.size * (0.6 + 0.8 * tw);           // membesar sebentar saat menyala
      ctx.globalAlpha = alpha;
      ctx.drawImage(p.sprite, p.x - s, p.y - s, s * 2, s * 2);
    }

    for (var j = bursts.length - 1; j >= 0; j--) {
      var q = bursts[j];
      q.life -= dt;
      if (q.life <= 0) { bursts.splice(j, 1); continue; }
      q.x += q.vx * dt;
      q.y += q.vy * dt;
      q.vx *= Math.pow(0.12, dt);
      q.vy = q.vy * Math.pow(0.12, dt) + 70 * dt;
      var k = q.life / q.max;
      var fade = k > 0.7 ? 1 : k / 0.7;
      var flick = 0.55 + 0.45 * Math.sin(time * 42 + q.seed);
      var sz = q.size * (0.5 + 0.5 * k);
      ctx.globalAlpha = Math.max(0, fade * flick);
      ctx.drawImage(q.sprite, q.x - sz, q.y - sz, sz * 2, sz * 2);
    }
    ctx.globalAlpha = 1;
    rafId = requestAnimationFrame(frame);
  }

  /* Percikan kerlip emas & putih di titik ketuk */
  function burst(x, y) {
    var n = w < 700 ? 26 : 34;
    for (var i = 0; i < n; i++) {
      var ang = rand(0, 6.283), sp = Math.pow(Math.random(), 0.6) * 250 + 40;
      var life = rand(0.8, 1.5);
      bursts.push({
        x: x, y: y,
        vx: Math.cos(ang) * sp, vy: Math.sin(ang) * sp - 60,
        size: Math.random() < 0.25 ? rand(13, 19) : rand(6, 10),
        life: life, max: life, seed: rand(0, 6.28),
        sprite: pickGold()
      });
    }
    if (bursts.length > 180) bursts.splice(0, bursts.length - 180);
  }

  function start() {
    if (running) return;
    running = true;
    last = performance.now();
    lastScroll = window.pageYOffset || 0;
    rafId = requestAnimationFrame(frame);
  }
  function stop() { running = false; cancelAnimationFrame(rafId); }

  function init() {
    var cfg = G.config || {};
    var reduce = window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (cfg.SPARKLES_ENABLED === false || reduce) return;

    canvas = document.createElement('canvas');
    canvas.className = 'sparkle-canvas';
    canvas.setAttribute('aria-hidden', 'true');
    document.body.appendChild(canvas);
    ctx = canvas.getContext('2d');
    if (!ctx) return;

    TONES.forEach(function (t) {
      sprites.push(makeSprite(t, 0));
      sprites.push(makeSprite(t, 0.45));             // varian miring supaya tidak seragam
    });
    resize();
    var rt;
    window.addEventListener('resize', function () {
      clearTimeout(rt);
      rt = setTimeout(resize, 120);
    });

    if (cfg.SPARKLES_CLICK_BURST !== false) {
      document.addEventListener('pointerdown', function (e) {
        if (e.target.closest && e.target.closest('[data-action="toggle-wishlist"]')) return;
        burst(e.clientX, e.clientY);
      }, { passive: true });
    }

    document.addEventListener('visibilitychange', function () {
      if (document.hidden) stop(); else start();
    });
    start();
  }

  G.modules.sparkles = { init: init, burst: function (x, y) { if (ctx) burst(x, y); } };
})(window.Glowlyn = window.Glowlyn || {});
