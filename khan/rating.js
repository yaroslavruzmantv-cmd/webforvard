// Обновляет рейтинг, число отзывов и (если блок помечен data-live-reviews)
// карточки отзывов из публичного API отзывов 2ГИС.
// Если запрос не удался, на странице остаются статичные значения из сборки.
(function () {
  var el = document.querySelector('.rating[data-firm-id]');
  if (!el || typeof fetch !== 'function') return;
  var id = el.getAttribute('data-firm-id');
  if (!id) return;
  var valueEl = el.querySelector('.rating-value');
  var countEl = el.querySelector('.rating-count');
  var reviewsBox = document.querySelector('[data-live-reviews]');

  function plural(n) {
    var mod10 = n % 10;
    var mod100 = n % 100;
    if (mod10 === 1 && mod100 !== 11) return 'отзыв';
    if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) return 'отзыва';
    return 'отзывов';
  }

  function formatDate(iso) {
    var d = new Date(iso);
    if (isNaN(d.getTime())) return '';
    try {
      var s = d.toLocaleDateString('ru-RU', { day: 'numeric', month: 'long', year: 'numeric' });
      return s.replace(/\s*г\.$/, '');
    } catch (e) {
      return d.toLocaleDateString('ru-RU');
    }
  }

  function renderReviews(list) {
    if (!reviewsBox) return;
    var items = [];
    for (var i = 0; i < list.length && items.length < 4; i++) {
      var r = list[i];
      var text = r && !r.is_hidden && typeof r.text === 'string' ? r.text.trim() : '';
      if (!text) continue;
      items.push(r);
    }
    if (!items.length) return;

    var frag = document.createDocumentFragment();
    items.forEach(function (r) {
      var card = document.createElement('blockquote');
      card.className = 'review-card';
      var p = document.createElement('p');
      p.className = 'review-text';
      p.textContent = r.text.trim();
      card.appendChild(p);
      var name = r.user && r.user.name ? String(r.user.name).trim().split(/\s+/)[0] : '';
      var date = formatDate(r.date_created);
      if (name) {
        var footer = document.createElement('footer');
        footer.className = 'review-author';
        var strong = document.createElement('strong');
        strong.textContent = name;
        footer.appendChild(strong);
        if (date) {
          var span = document.createElement('span');
          span.textContent = date;
          footer.appendChild(span);
        }
        card.appendChild(footer);
      }
      frag.appendChild(card);
    });
    reviewsBox.textContent = '';
    reviewsBox.appendChild(frag);
  }

  var limit = reviewsBox ? 6 : 1;
  var url = 'https://public-api.reviews.2gis.com/2.0/branches/' +
    encodeURIComponent(id) + '/reviews?limit=' + limit + '&is_advertiser=false' +
    '&fields=meta.branch_rating,meta.branch_reviews_count' +
    '&without_my_first_review=false&rated=true&sort_by=date_edited' +
    '&key=6e7e1929-4ea9-4a5d-8c05-d601860389bd';

  fetch(url)
    .then(function (res) { return res.ok ? res.json() : Promise.reject(); })
    .then(function (data) {
      var meta = data && data.meta;
      if (meta) {
        if (valueEl && typeof meta.branch_rating === 'number') {
          valueEl.textContent = String(meta.branch_rating);
        }
        if (countEl && typeof meta.branch_reviews_count === 'number') {
          countEl.textContent = ' · ' + meta.branch_reviews_count + ' ' +
            plural(meta.branch_reviews_count);
        }
      }
      if (reviewsBox && data && Array.isArray(data.reviews)) {
        renderReviews(data.reviews);
      }
    })
    .catch(function () {});
})();
