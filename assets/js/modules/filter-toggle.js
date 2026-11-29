(function () {
  var b = document.getElementById('filter-toggle');
  var f = document.getElementById('catalog-filters');

  if (!b || !f) return;

  b.addEventListener('click', function () {
    var open = f.classList.toggle('is-open');
    b.setAttribute('aria-expanded', open);
  });
})();