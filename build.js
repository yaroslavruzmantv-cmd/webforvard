// build.js — сборка сайта «ВебФорвард» из template/ + data/site.json.
// Запуск из папки webforvard: node build.js
// Результат: dist/ (главная, страницы городов, styles.css, main.js, assets/,
// robots.txt, sitemap.xml).
//
// Страницы городов: положите файл data/cities/{slug}.json с нужными
// переопределениями (title, description, hero.title и т.д.) — сборка сама
// создаст dist/{slug}/index.html и добавит адрес в sitemap.xml.

const fs = require('fs');
const path = require('path');

const ROOT = __dirname;
const TEMPLATE_DIR = path.join(ROOT, 'template');
const DATA_DIR = path.join(ROOT, 'data');
const CITIES_DIR = path.join(DATA_DIR, 'cities');
const ASSETS_DIR = path.join(ROOT, 'assets');
const DIST_DIR = path.join(ROOT, 'dist');
const ASSET_V = Date.now().toString(36);
const TODAY = new Date().toISOString().slice(0, 10);

function esc(value) {
  return String(value == null ? '' : value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function readJson(file) {
  return JSON.parse(fs.readFileSync(file, 'utf8').replace(/^\uFEFF/, ''));
}

function isPlainObject(v) {
  return v && typeof v === 'object' && !Array.isArray(v);
}

function deepMerge(base, extra) {
  if (!isPlainObject(base) || !isPlainObject(extra)) return extra === undefined ? base : extra;
  const out = Array.isArray(base) ? base.slice() : Object.assign({}, base);
  for (const key of Object.keys(extra)) {
    out[key] = deepMerge(base[key], extra[key]);
  }
  return out;
}

function withSlash(url) {
  return String(url || '').replace(/\/+$/, '') + '/';
}

function link(href, label, cls) {
  const h = String(href || '');
  const external = /^https?:\/\//.test(h);
  return '<a' + (cls ? ' class="' + esc(cls) + '"' : '') + ' href="' + esc(h) + '"' +
    (external ? ' target="_blank" rel="noopener"' : '') + '>' + esc(label) + '</a>';
}

// ---------- Секции ----------

function renderHeader(data, ctx) {
  const wa = data.whatsapp || {};
  const nav = [
    ['#audience', 'Кому подходит'],
    ['#included', 'Что входит'],
    ['#steps', 'Как это работает'],
    ['#portfolio', 'Портфолио'],
    ['#prices', 'Цены'],
    ['#faq', 'Вопросы'],
    ['#contacts', 'Контакты']
  ].map(([href, label]) => '<a href="' + href + '">' + label + '</a>').join('\n          ');

  const waButton = wa.href
    ? '<a class="btn btn-primary btn-msg header-msg" href="' + esc(wa.href) + '" target="_blank" rel="noopener">' + esc(wa.cta || 'Написать в WhatsApp') + '</a>'
    : '';

  return [
    '<header class="site-header" id="top">',
    '  <div class="container header-inner">',
    '    <a class="brand" href="' + esc(ctx.homeHref) + '" aria-label="' + esc(data.brand) + ' — на главную">',
    '      <span class="brand-mark" aria-hidden="true"><svg viewBox="0 0 32 32" focusable="false"><path d="M5 8h5l3 11 3-11h4l3 11 3-11h2l-5 17h-4l-2.5-9L13 25H9L4 8z" fill="currentColor"/></svg></span>',
    '      <span class="brand-name">' + esc(data.brand) + '</span>',
    '    </a>',
    '    <nav class="nav" aria-label="Разделы страницы">',
    '          ' + nav,
    '    </nav>',
    '    <div class="header-actions">',
    '          ' + waButton,
    '    </div>',
    '  </div>',
    '</header>'
  ].join('\n');
}

function renderHero(data, ctx) {
  const h = data.hero || {};
  const phone = data.phone || {};
  const actions = [
    '<a class="btn btn-primary btn-lg" href="#portfolio">Посмотреть демо</a>'
  ];
  if (phone.href) {
    actions.push('<a class="btn btn-outline btn-lg" href="' + esc(phone.href) + '">' + esc('Позвонить') + '</a>');
  }

  return [
    '    <section class="hero" id="hero">',
    '      <div class="hero-bg" aria-hidden="true"></div>',
    '      <div class="container hero-inner">',
    '        <div class="hero-copy">',
    '          <p class="eyebrow" data-reveal>' + esc(h.eyebrow) + '</p>',
    '          <h1 data-reveal style="--reveal-delay:80ms">' + esc(h.title) + '</h1>',
    '          <p class="hero-lead" data-reveal style="--reveal-delay:160ms">' + esc(h.lead) + '</p>',
    '          <p class="hero-note" data-reveal style="--reveal-delay:220ms">' + esc(h.note) + '</p>',
    '          <div class="hero-actions" data-reveal style="--reveal-delay:300ms">',
    '            ' + actions.join('\n            '),
    '          </div>',
    '          <ul class="hero-facts" data-reveal style="--reveal-delay:380ms">',
    '            <li><strong>3–5 дней</strong><span>готовый сайт</span></li>',
    '            <li><strong>0 ₽</strong><span>демо-версия</span></li>',
    '            <li><strong>Вся Россия</strong><span>дистанционно</span></li>',
    '          </ul>',
    '        </div>',
    '        <div class="hero-visual" aria-hidden="true" data-reveal style="--reveal-delay:260ms">',
    '          <div class="mock">',
    '            <div class="mock-bar"><span></span><span></span><span></span></div>',
    '            <div class="mock-hero">',
    '              <div class="mock-line mock-line-lg"></div>',
    '              <div class="mock-line"></div>',
    '              <div class="mock-line mock-line-sm"></div>',
    '              <div class="mock-actions"><span class="mock-btn"></span><span class="mock-btn mock-btn-ghost"></span></div>',
    '            </div>',
    '            <div class="mock-grid">',
    '              <div class="mock-card"></div>',
    '              <div class="mock-card"></div>',
    '              <div class="mock-card"></div>',
    '            </div>',
    '          </div>',
    '        </div>',
    '      </div>',
    '    </section>'
  ].join('\n');
}

function renderAudience(data) {
  const a = data.audience || {};
  const cards = (a.cards || []).map((card, i) => {
    const num = String(i + 1).padStart(2, '0');
    return [
      '        <article class="card" data-reveal style="--reveal-delay:' + (i * 90) + 'ms">',
      '          <span class="card-num" aria-hidden="true">' + num + '</span>',
      '          <h3>' + esc(card.title) + '</h3>',
      '          <p class="card-lead">' + esc(card.text) + '</p>',
      card.note ? '          <p class="card-note">' + esc(card.note) + '</p>' : '',
      '        </article>'
    ].filter(Boolean).join('\n');
  }).join('\n');
  return [
    '    <section class="block" id="audience">',
    '      <div class="container">',
    '        <div class="section-head" data-reveal>',
    '          <h2>' + esc(a.title) + '</h2>',
    a.lead ? '          <p class="section-lead">' + esc(a.lead) + '</p>' : '',
    '        </div>',
    '        <div class="cards-grid">',
    cards,
    '        </div>',
    '      </div>',
    '    </section>'
  ].filter(Boolean).join('\n');
}

function renderIncluded(data) {
  const inc = data.included || {};
  const items = (inc.items || []).map((item, i) => {
    return '        <li data-reveal style="--reveal-delay:' + (i * 55) + 'ms"><span class="check" aria-hidden="true"><svg viewBox="0 0 20 20" focusable="false"><path d="M4 10.5l4 4 8-9" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg></span>' + esc(item) + '</li>';
  }).join('\n');
  return [
    '    <section class="block" id="included">',
    '      <div class="container">',
    '        <div class="section-head" data-reveal>',
    '          <h2>' + esc(inc.title) + '</h2>',
    inc.lead ? '          <p class="section-lead">' + esc(inc.lead) + '</p>' : '',
    '        </div>',
    '        <ul class="check-list">',
    items,
    '        </ul>',
    inc.note ? '        <p class="included-note" data-reveal>' + esc(inc.note) + '</p>' : '',
    '      </div>',
    '    </section>'
  ].filter(Boolean).join('\n');
}

function renderSteps(data) {
  const s = data.steps || {};
  const items = (s.items || []).map((step, i) => {
    const featured = step.highlight ? ' is-featured' : '';
    return [
      '        <article class="step' + featured + '" data-reveal style="--reveal-delay:' + (i * 90) + 'ms">',
      '          <div class="step-top">',
      '            <span class="step-num">' + esc(step.num) + '</span>',
      step.badge ? '            <span class="step-badge">' + esc(step.badge) + '</span>' : '',
      '          </div>',
      '          <h3>' + esc(step.title) + '</h3>',
      '          <p>' + esc(step.text) + '</p>',
      '        </article>'
    ].filter(Boolean).join('\n');
  }).join('\n');
  return [
    '    <section class="block" id="steps">',
    '      <div class="container">',
    '        <div class="section-head" data-reveal>',
    '          <h2>' + esc(s.title) + '</h2>',
    s.lead ? '          <p class="section-lead">' + esc(s.lead) + '</p>' : '',
    s.note ? '          <p class="steps-note">' + esc(s.note) + '</p>' : '',
    '        </div>',
    '        <div class="steps-grid">',
    items,
    '        </div>',
    '      </div>',
    '    </section>'
  ].filter(Boolean).join('\n');
}

function renderPortfolio(data, ctx) {
  const p = data.portfolio || {};
  const rawDemo = data.demoUrl || '#';
  const demoUrl = /^(https?:)?\/\//.test(rawDemo) ? rawDemo : ctx.base + rawDemo;
  const img = ctx.base + (data.demoImage || '');
  return [
    '    <section class="block" id="portfolio">',
    '      <div class="container">',
    '        <div class="section-head" data-reveal>',
    '          <h2>' + esc(p.title) + '</h2>',
    '        </div>',
    '        <article class="portfolio-card" data-reveal>',
    '          <a class="portfolio-shot" href="' + esc(demoUrl) + '" target="_blank" rel="noopener" aria-label="' + esc(p.button || 'Смотреть демо') + '">',
    '            <img src="' + esc(img) + '" alt="' + esc(data.demoAlt || '') + '" width="1440" height="810" loading="lazy">',
    data.demoCaption ? '            <span class="portfolio-caption">' + esc(data.demoCaption) + '</span>' : '',
    '          </a>',
    '          <div class="portfolio-info">',
    '            <p class="kicker">' + esc(p.label || '') + '</p>',
    '            <h3>' + esc(p.name || '') + '</h3>',
    '            <p class="portfolio-caption-text">' + esc(data.demoCaption || '') + '</p>',
    p.note ? '            <p>' + esc(p.note) + '</p>' : '',
    '            <a class="btn btn-primary" href="' + esc(demoUrl) + '" target="_blank" rel="noopener">' + esc(p.button || 'Смотреть демо') + '</a>',
    '          </div>',
    '        </article>',
    '      </div>',
    '    </section>'
  ].filter(Boolean).join('\n');
}

function renderPrices(data) {
  const p = data.prices || {};
  const rows = (p.rows || []).map((row, i) => {
    const cls = row.highlight ? ' is-highlight' : '';
    return [
      '        <div class="price-row' + cls + '" data-reveal style="--reveal-delay:' + (i * 70) + 'ms">',
      '          <div class="price-info">',
      '            <h3>' + esc(row.label) + '</h3>',
      row.note ? '            <p>' + esc(row.note) + '</p>' : '',
      '          </div>',
      '          <div class="price-value">' + esc(row.value) + '</div>',
      '        </div>'
    ].filter(Boolean).join('\n');
  }).join('\n');
  const oneOff = p.oneOff || null;
  let oneOffHtml = '';
  if (oneOff && (oneOff.rows || []).length) {
    const oRows = oneOff.rows.map((row, i) => {
      return [
        '          <div class="price-row" data-reveal style="--reveal-delay:' + (i * 70) + 'ms">',
        '            <div class="price-info">',
        '              <h4>' + esc(row.label) + '</h4>',
        row.note ? '              <p>' + esc(row.note) + '</p>' : '',
        '            </div>',
        '            <div class="price-value">' + esc(row.value) + '</div>',
        '          </div>'
      ].filter(Boolean).join('\n');
    }).join('\n');
    oneOffHtml = [
      '',
      '        <div class="price-sub" data-reveal>',
      '          <h3>' + esc(oneOff.title) + '</h3>',
      oneOff.lead ? '          <p>' + esc(oneOff.lead) + '</p>' : '',
      '        </div>',
      '        <div class="price-list">',
      oRows,
      '        </div>',
      oneOff.freeNote ? '        <p class="price-free" data-reveal>' + esc(oneOff.freeNote) + '</p>' : '',
      oneOff.plan && (oneOff.plan.items || []).length ? [
        '        <div class="price-plan" data-reveal>',
        '          <h4>' + esc(oneOff.plan.title || '') + '</h4>',
        '          <ul>',
        ...oneOff.plan.items.map(it => '            <li>' + esc(it) + '</li>'),
        '          </ul>',
        '        </div>'
      ].join('\n') : ''
    ].filter(Boolean).join('\n');
  }
  return [
    '    <section class="block" id="prices">',
    '      <div class="container">',
    '        <div class="section-head" data-reveal>',
    '          <h2>' + esc(p.title) + '</h2>',
    p.note ? '          <p class="section-lead">' + esc(p.note) + '</p>' : '',
    '        </div>',
    '        <div class="price-list">',
    rows,
    '        </div>',
    oneOffHtml,
    '      </div>',
    '    </section>'
  ].filter(Boolean).join('\n');
}

function renderReviews(data) {
  const r = data.reviews || {};
  const items = (r.items || []).filter(Boolean);
  let body;
  if (items.length) {
    const slides = items.map((item, i) => [
      '        <blockquote class="review' + (i === 0 ? ' is-active' : '') + '" data-review-slide' + (i === 0 ? '' : ' hidden') + '>',
      '          <p>' + esc(item.text) + '</p>',
      '          <footer><strong>' + esc(item.name || '') + '</strong>' + (item.city ? '<span>' + esc(item.city) + '</span>' : '') + '</footer>',
      '        </blockquote>'
    ].join('\n')).join('\n');
    const nav = items.length > 1 ? [
      '          <div class="reviews-nav">',
      '            <button type="button" class="reviews-arrow" data-review-prev aria-label="Предыдущий отзыв"><span aria-hidden="true">←</span></button>',
      '            <span class="reviews-count" data-review-count>1 / ' + items.length + '</span>',
      '            <button type="button" class="reviews-arrow" data-review-next aria-label="Следующий отзыв"><span aria-hidden="true">→</span></button>',
      '          </div>'
    ].join('\n') : '';
    body = [
      '        <div class="reviews-slider" data-reviews-slider data-reveal>',
      '          <div class="reviews-track">',
      slides,
      '          </div>',
      nav,
      '        </div>'
    ].filter(Boolean).join('\n');
  } else {
    body = [
      '        <div class="empty-state" data-reveal>',
      '          <h3>' + esc(r.emptyTitle || 'Отзывы клиентов') + '</h3>',
      '          <p>' + esc(r.emptyText || '') + '</p>',
      '        </div>'
    ].join('\n');
  }
  const btn = r.button && data.reviewFormUrl
    ? '\n        <div class="reviews-cta" data-reveal>' + link(data.reviewFormUrl, r.button, 'btn btn-outline').replace('<a ', '<a data-goal="form_open_review" ') + '</div>'
    : '';
  return [
    '    <section class="block" id="reviews">',
    '      <div class="container">',
    '        <div class="section-head" data-reveal>',
    '          <h2>' + esc(r.title) + '</h2>',
    '        </div>',
    body + btn,
    '      </div>',
    '    </section>'
  ].join('\n');
}

function renderFaq(data) {
  const f = data.faq || {};
  const items = (f.items || []).map((item, i) => {
    return [
      '        <details class="faq-item" data-reveal' + (i === 0 ? ' open' : '') + '>',
      '          <summary><span>' + esc(item.q) + '</span><span class="faq-icon" aria-hidden="true"></span></summary>',
      '          <div class="faq-answer"><p>' + esc(item.a) + '</p></div>',
      '        </details>'
    ].join('\n');
  }).join('\n');
  return [
    '    <section class="block" id="faq">',
    '      <div class="container">',
    '        <div class="section-head" data-reveal>',
    '          <h2>' + esc(f.title) + '</h2>',
    '        </div>',
    '        <div class="faq-list">',
    items,
    '        </div>',
    '      </div>',
    '    </section>'
  ].join('\n');
}

function renderFinalCta(data) {
  const c = data.finalCta || {};
  const wa = data.whatsapp || {};
  const max = data.max || {};
  const phone = data.phone || {};
  const buttons = [];
  if (wa.href) {
    buttons.push('<a class="btn btn-primary btn-lg btn-msg" href="' + esc(wa.href) + '" target="_blank" rel="noopener">' + esc(c.button || 'Заказать демо') + '</a>');
  }
  if (phone.href) {
    buttons.push('<a class="btn btn-outline btn-lg" href="' + esc(phone.href) + '">Позвонить</a>');
  }
  const email = data.email || {};
  const msgs = [];
  if (wa.href) msgs.push('<li><a href="' + esc(wa.href) + '" target="_blank" rel="noopener">WhatsApp</a></li>');
  if (max.href) msgs.push('<li><a href="' + esc(max.href) + '" target="_blank" rel="noopener">MAX</a></li>');
  else if (max.label) msgs.push('<li>MAX</li>');
  if (email.href) msgs.push('<li><strong>Email:</strong> <a href="' + esc(email.href) + '">' + esc(email.label) + '</a></li>');
  return [
    '    <section class="final-cta" id="contacts">',
    '      <div class="container final-inner">',
    '        <div class="final-copy" data-reveal>',
    '          <p class="kicker">Контакты</p>',
    '          <h2>' + esc(c.title) + '</h2>',
    c.text ? '          <p>' + esc(c.text) + '</p>' : '',
    c.note ? '          <p class="final-note">' + esc(c.note) + '</p>' : '',
    '        </div>',
    '        <div class="final-card" data-reveal style="--reveal-delay:120ms">',
    phone.href ? '          <a class="final-phone" href="' + esc(phone.href) + '">' + esc(phone.label) + '</a>' : '',
    phone.label ? '          <p class="final-hint">Звонок или сообщение в WhatsApp или MAX — отвечу и подготовлю демо.</p>' : '',
    '          <div class="final-actions">',
    '            ' + buttons.join('\n            '),
    '          </div>',
    msgs.length ? '          <ul class="final-contacts">\n            ' + msgs.join('\n            ') + '\n          </ul>' : '',
    '        </div>',
    '      </div>',
    '    </section>'
  ].filter(Boolean).join('\n');
}

function renderFooter(data) {
  const f = data.footer || {};
  const wa = data.whatsapp || {};
  const max = data.max || {};
  const phone = data.phone || {};
  const email = data.email || {};
  const contacts = [];
  if (phone.href) contacts.push('<li><a href="' + esc(phone.href) + '">' + esc(phone.label) + '</a></li>');
  if (wa.href) contacts.push('<li><a href="' + esc(wa.href) + '" target="_blank" rel="noopener">WhatsApp</a></li>');
  if (max.href) contacts.push('<li><a href="' + esc(max.href) + '" target="_blank" rel="noopener">MAX</a></li>');
  else if (max.label) contacts.push('<li>MAX</li>');
  if (email.href) contacts.push('<li><a href="' + esc(email.href) + '">' + esc(email.label) + '</a></li>');
  return [
    '<footer class="site-footer">',
    '  <div class="container footer-inner">',
    '    <div class="footer-brand">',
    '      <strong>' + esc(data.brand) + '</strong>',
    f.tagline ? '      <p>' + esc(f.tagline) + '</p>' : '',
    '    </div>',
    '    <nav class="footer-nav" aria-label="Разделы сайта">',
    '      <a href="#audience">Кому подходит</a>',
    '      <a href="#included">Что входит</a>',
    '      <a href="#steps">Как это работает</a>',
    '      <a href="#portfolio">Портфолио</a>',
    '      <a href="#prices">Цены</a>',
    '      <a href="#faq">Вопросы</a>',
    '      <a href="#contacts">Контакты</a>',
    '    </nav>',
    contacts.length ? '    <ul class="footer-contacts">\n      ' + contacts.join('\n      ') + '\n    </ul>' : '',
    '    <p class="footer-copy">' + esc(f.copyright || '') + '</p>',
    '  </div>',
    '</footer>'
  ].filter(Boolean).join('\n');
}

function renderMobileCta(data) {
  const wa = data.whatsapp || {};
  const phone = data.phone || {};
  const buttons = ['<a class="btn btn-primary" href="#contacts">Заказать демо</a>'];
  if (phone.href) buttons.push('<a class="btn btn-outline" href="' + esc(phone.href) + '">Позвонить</a>');
  else if (wa.href) buttons.push('<a class="btn btn-outline btn-msg" href="' + esc(wa.href) + '" target="_blank" rel="noopener">WhatsApp</a>');
  return [
    '<div class="mobile-cta" aria-label="Быстрая связь">',
    '  ' + buttons.join('\n  '),
    '</div>'
  ].join('\n');
}

function renderMetrika(data) {
  const m = data.metrika || {};
  const id = String(m.id || '').trim();
  if (!/^\d+$/.test(id)) return '';
  return [
    '<!-- Yandex.Metrika counter -->',
    '<script>',
    '  window.wfReachGoal = function (goal) {',
    '    if (typeof window.ym === \'function\') window.ym(' + id + ', \'reachGoal\', goal);',
    '  };',
    '  (function () {',
    '    try {',
    '      var q = new URLSearchParams(location.search);',
    '      if (q.get(\'no_metrika\') === \'1\') document.cookie = \'wf_no_metrika=1; max-age=315360000; path=/; SameSite=Lax\';',
    '      if (q.get(\'no_metrika\') === \'0\') document.cookie = \'wf_no_metrika=; max-age=0; path=/\';',
    '    } catch (e) {}',
    '    if (/(^|;\\s*)wf_no_metrika=1/.test(document.cookie)) return;',
    '    (function(m,e,t,r,i,k,a){m[i]=m[i]||function(){(m[i].a=m[i].a||[]).push(arguments)};',
    '    m[i].l=1*new Date();',
    '    for (var j = 0; j < document.scripts.length; j++) {if (document.scripts[j].src === r) { return; }}',
    '    k=e.createElement(t),a=e.getElementsByTagName(t)[0],k.async=1,k.src=r,a.parentNode.insertBefore(k,a)})',
    '    (window, document, \'script\', \'https://mc.yandex.ru/metrika/tag.js\', \'ym\');',
    '    ym(' + id + ', \'init\', {',
    '      clickmap: true,',
    '      trackLinks: true,',
    '      accurateTrackBounce: true,',
    '      webvisor: true',
    '    });',
    '  })();',
    '</script>',
    '<noscript><div><img src="https://mc.yandex.ru/watch/' + id + '" style="position:absolute; left:-9999px;" alt="" /></div></noscript>',
    '<!-- /Yandex.Metrika counter -->'
  ].join('\n');
}

function renderJsonLd(data, canonical) {
  const graph = [
    {
      '@type': 'Organization',
      name: data.brand,
      url: canonical,
      description: data.description,
      areaServed: 'Россия'
    },
    {
      '@type': 'FAQPage',
      mainEntity: (data.faq && data.faq.items || []).map(item => ({
        '@type': 'Question',
        name: item.q,
        acceptedAnswer: {
          '@type': 'Answer',
          text: item.a
        }
      }))
    }
  ];
  const json = JSON.stringify({ '@context': 'https://schema.org', '@graph': graph }, null, 2)
    .replace(/</g, '\\u003c');
  return '<script type="application/ld+json">\n' + json + '\n  </script>';
}


function renderPage(site, city, ctx) {
  const data = deepMerge(site, city || {});
  const template = fs.readFileSync(path.join(TEMPLATE_DIR, 'page.html'), 'utf8');
  const canonical = withSlash(ctx.canonical);
  const ogImage = new URL(data.demoImage || '', withSlash(data.siteUrl)).href;

  const headVars = {
    '{{BASE}}': ctx.base,
    '{{HOME_HREF}}': ctx.homeHref,
    '{{BRAND}}': esc(data.brand),
    '{{TITLE}}': esc(data.title),
    '{{DESCRIPTION}}': esc(data.description),
    '{{CANONICAL}}': esc(canonical),
    '{{OG_IMAGE}}': esc(ogImage),
    '{{ASSET_V}}': ASSET_V,
    '{{METRIKA}}': renderMetrika(data),
    '{{JSON_LD}}': renderJsonLd(data, canonical)
  };

  const sectionVars = {
    '{{HEADER}}': renderHeader(data, ctx),
    '{{HERO}}': renderHero(data, ctx),
    '{{AUDIENCE}}': renderAudience(data),
    '{{INCLUDED}}': renderIncluded(data),
    '{{STEPS}}': renderSteps(data),
    '{{PORTFOLIO}}': renderPortfolio(data, ctx),
    '{{PRICES}}': renderPrices(data),
    '{{REVIEWS}}': renderReviews(data),
    '{{FAQ}}': renderFaq(data),
    '{{FINAL_CTA}}': renderFinalCta(data),
    '{{FOOTER}}': renderFooter(data),
    '{{MOBILE_CTA}}': renderMobileCta(data)
  };

  // {{SECTIONS}} раскрываем в набор секций, чтобы шаблон оставался простым.
  sectionVars['{{SECTIONS}}'] = [
    sectionVars['{{AUDIENCE}}'],
    sectionVars['{{INCLUDED}}'],
    sectionVars['{{STEPS}}'],
    sectionVars['{{PORTFOLIO}}'],
    sectionVars['{{PRICES}}'],
    sectionVars['{{REVIEWS}}'],
    sectionVars['{{FAQ}}'],
    sectionVars['{{FINAL_CTA}}']
  ].join('\n');

  let html = template;
  for (const vars of [headVars, sectionVars]) {
    for (const [token, value] of Object.entries(vars)) {
      html = html.split(token).join(value);
    }
  }
  return html;
}

function copyAssets() {
  fs.mkdirSync(DIST_DIR, { recursive: true });
  fs.copyFileSync(path.join(TEMPLATE_DIR, 'styles.css'), path.join(DIST_DIR, 'styles.css'));
  fs.copyFileSync(path.join(TEMPLATE_DIR, 'main.js'), path.join(DIST_DIR, 'main.js'));
  if (fs.existsSync(ASSETS_DIR)) {
    const outAssets = path.join(DIST_DIR, 'assets');
    fs.mkdirSync(outAssets, { recursive: true });
    for (const file of fs.readdirSync(ASSETS_DIR)) {
      const src = path.join(ASSETS_DIR, file);
      if (fs.statSync(src).isFile()) fs.copyFileSync(src, path.join(outAssets, file));
    }
  }
}

function build() {
  const site = readJson(path.join(DATA_DIR, 'site.json'));
  const siteUrl = withSlash(site.siteUrl);

  copyAssets();

  // Главная
  const indexHtml = renderPage(site, null, {
    base: '',
    homeHref: '#top',
    canonical: siteUrl
  });
  fs.writeFileSync(path.join(DIST_DIR, 'index.html'), indexHtml);

  // Страницы городов
  const urls = [{ loc: siteUrl, priority: '1.0' }];
  if (fs.existsSync(CITIES_DIR)) {
    const files = fs.readdirSync(CITIES_DIR).filter(f => f.endsWith('.json')).sort();
    for (const file of files) {
      const slug = path.basename(file, '.json');
      const city = readJson(path.join(CITIES_DIR, file));
      const cityUrl = siteUrl + slug + '/';
      const outDir = path.join(DIST_DIR, slug);
      fs.mkdirSync(outDir, { recursive: true });
      fs.writeFileSync(
        path.join(outDir, 'index.html'),
        renderPage(site, city, { base: '../', homeHref: '../index.html', canonical: cityUrl })
      );
      urls.push({ loc: cityUrl, priority: '0.8' });
    }
  }

  // robots.txt
  fs.writeFileSync(
    path.join(DIST_DIR, 'robots.txt'),
    'User-agent: *\nAllow: /\n\nSitemap: ' + siteUrl + 'sitemap.xml\n'
  );

  // sitemap.xml
  const sitemap = [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    ...urls.map(u => [
      '  <url>',
      '    <loc>' + u.loc + '</loc>',
      '    <lastmod>' + TODAY + '</lastmod>',
      '    <priority>' + u.priority + '</priority>',
      '  </url>'
    ].join('\n')),
    '</urlset>',
    ''
  ].join('\n');
  fs.writeFileSync(path.join(DIST_DIR, 'sitemap.xml'), sitemap);

  const cityCount = urls.length - 1;
  console.log('Собрано: главная' + (cityCount ? ' + городов: ' + cityCount : '') + ', ассеты, robots.txt, sitemap.xml.');
}

build();
