// Анимация появления блоков при прокрутке.
// Без JS и при reduced-motion контент виден сразу (см. styles.css).
(function () {
  var items = Array.prototype.slice.call(document.querySelectorAll('[data-reveal]'));
  if (!items.length) return;

  function show(el) {
    el.classList.add('is-visible');
  }

  if (!('IntersectionObserver' in window)) {
    items.forEach(show);
    return;
  }

  var observer = new IntersectionObserver(function (entries) {
    entries.forEach(function (entry) {
      if (entry.isIntersecting) {
        show(entry.target);
        observer.unobserve(entry.target);
      }
    });
  }, { threshold: 0.01, rootMargin: '0px 0px -6% 0px' });

  items.forEach(function (el) { observer.observe(el); });

  // Если элемент уже в зоне видимости при загрузке, показываем его
  // после короткой паузы, чтобы сработала CSS-анимация.
  requestAnimationFrame(function () {
    items.forEach(function (el) {
      var rect = el.getBoundingClientRect();
      if (rect.top < window.innerHeight * 0.94 && rect.bottom > 0) {
        setTimeout(function () { show(el); }, 40);
      }
    });
  });
})();
