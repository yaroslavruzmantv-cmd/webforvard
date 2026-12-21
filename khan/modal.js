// modal.js — окно «Подробнее» для описания услуги.
(function () {
  var dialog = document.getElementById('service-modal');
  if (!dialog) return;
  var titleEl = dialog.querySelector('.service-modal-title');
  var metaEl = dialog.querySelector('.service-modal-meta');
  var textEl = dialog.querySelector('.service-modal-text');
  var closeBtn = dialog.querySelector('.service-modal-close');

  function openModal(btn) {
    var li = btn.closest('li');
    if (!li) return;
    var name = li.querySelector('.service-name');
    var full = li.querySelector('.service-full');
    var price = li.querySelector('.service-price');
    var duration = li.querySelector('.service-duration');
    titleEl.textContent = name ? name.textContent.trim() : '';
    textEl.textContent = full
      ? full.textContent.trim().split('\n').map(function (line) { return line.trim(); }).join('\n')
      : '';
    var meta = [];
    if (price && price.textContent.trim()) meta.push(price.textContent.trim());
    if (duration && duration.textContent.trim()) meta.push(duration.textContent.trim());
    metaEl.textContent = meta.join(' · ');
    metaEl.hidden = !meta.length;
    if (typeof dialog.showModal === 'function') dialog.showModal();
    else dialog.setAttribute('open', '');
  }

  document.addEventListener('click', function (event) {
    var btn = event.target.closest('[data-service-more]');
    if (btn) {
      openModal(btn);
      return;
    }
    if (event.target === dialog) dialog.close();
  });

  if (closeBtn) {
    closeBtn.addEventListener('click', function () {
      if (typeof dialog.close === 'function') dialog.close();
      else dialog.removeAttribute('open');
    });
  }
})();
