// main.js — появление блоков при прокрутке и плавающая кнопка на мобиле.
(function () {
  var revealItems = Array.prototype.slice.call(document.querySelectorAll('[data-reveal]'));

  if (revealItems.length) {
    if (!('IntersectionObserver' in window)) {
      revealItems.forEach(function (el) { el.classList.add('is-visible'); });
    } else {
      var observer = new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
            observer.unobserve(entry.target);
          }
        });
      }, { threshold: 0.01, rootMargin: '0px 0px -6% 0px' });

      revealItems.forEach(function (el) { observer.observe(el); });

      // Элементы, которые уже видны при загрузке, показываем сразу.
      requestAnimationFrame(function () {
        revealItems.forEach(function (el) {
          var rect = el.getBoundingClientRect();
          if (rect.top < window.innerHeight && rect.bottom > 0) {
            el.classList.add('is-visible');
            observer.unobserve(el);
          }
        });
      });
    }
  }

  // Плавающая кнопка на мобиле скрывается, когда виден блок контактов.
  var mobileCta = document.querySelector('.mobile-cta');
  var contacts = document.getElementById('contacts');
  if (mobileCta && contacts && 'IntersectionObserver' in window) {
    new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        mobileCta.classList.toggle('is-hidden', entry.isIntersecting);
      });
    }, { threshold: 0.1 }).observe(contacts);
  }
})();
