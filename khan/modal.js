// modal.js — окно «Подробнее» для описания услуги и просмотр фото.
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

// Просмотр фото: нажатие на снимок открывает его на весь экран.
// На компьютере работают стрелки и колесо мыши, на телефоне — тап по половине снимка, щипок и двойное нажатие.
(function () {
  var section = document.getElementById('photos');
  if (!section) return;
  var figures = Array.prototype.slice.call(section.querySelectorAll('figure'));
  var imgs = figures.map(function (fig) { return fig.querySelector('img'); }).filter(Boolean);
  if (!imgs.length) return;

  var ICON_CLOSE = '<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true" focusable="false"><path d="M6 6l12 12M18 6L6 18" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/></svg>';
  var ICON_PREV = '<svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true" focusable="false"><path d="M15 5l-7 7 7 7" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  var ICON_NEXT = '<svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true" focusable="false"><path d="M9 5l7 7-7 7" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>';

  var overlay = document.createElement('div');
  overlay.className = 'photo-lightbox';
  overlay.setAttribute('role', 'dialog');
  overlay.setAttribute('aria-modal', 'true');
  overlay.setAttribute('aria-label', 'Просмотр фото');
  overlay.tabIndex = -1;
  overlay.hidden = true;

  function makeButton(className, label, icon) {
    var btn = document.createElement('button');
    btn.type = 'button';
    btn.className = className;
    btn.setAttribute('aria-label', label);
    btn.innerHTML = icon;
    return btn;
  }

  var closeBtn = makeButton('photo-lightbox-close', 'Закрыть просмотр', ICON_CLOSE);
  var prevBtn = makeButton('photo-lightbox-nav photo-lightbox-prev', 'Предыдущее фото', ICON_PREV);
  var nextBtn = makeButton('photo-lightbox-nav photo-lightbox-next', 'Следующее фото', ICON_NEXT);

  var fullImg = document.createElement('img');
  fullImg.className = 'photo-lightbox-img';
  fullImg.alt = '';
  fullImg.draggable = false;

  var counter = document.createElement('p');
  counter.className = 'photo-lightbox-counter';

  overlay.appendChild(closeBtn);
  overlay.appendChild(prevBtn);
  overlay.appendChild(fullImg);
  overlay.appendChild(nextBtn);
  overlay.appendChild(counter);
  document.body.appendChild(overlay);

  var current = 0;
  var lastFocus = null;
  var scale = 1;
  var tx = 0;
  var ty = 0;
  var baseCenterX = 0;
  var baseCenterY = 0;
  var baseW = 0;
  var baseH = 0;
  var pinchStartDist = 0;
  var pinchStartScale = 1;
  var pinchStartTx = 0;
  var pinchStartTy = 0;
  var pinchPointX = 0;
  var pinchPointY = 0;
  var dragStartX = null;
  var dragStartY = null;
  var dragStartTx = 0;
  var dragStartTy = 0;
  var touchStartX = null;
  var touchStartY = null;
  var touchStartTime = 0;
  var lastTapTime = 0;
  var lastTapX = 0;
  var lastTapY = 0;
  var lastTouchTime = 0;
  var tapTimer = null;
  var historyPushed = false;
  var ignoreNextPop = false;

  function highRes(src) {
    return src.replace(/_656x340(\.(?:jpe?g|png|webp)(?:\?.*)?)$/i, '_1920x1080$1');
  }

  function sourceUrl(img) {
    return img.currentSrc || img.src;
  }

  function clamp(value, min, max) {
    return Math.min(max, Math.max(min, value));
  }

  function applyTransform() {
    fullImg.style.transform = 'translate(' + tx + 'px, ' + ty + 'px) scale(' + scale + ')';
    fullImg.classList.toggle('is-zoomed', scale > 1.01);
  }

  function clampPan() {
    if (scale <= 1.01) { tx = 0; ty = 0; return; }
    var maxX = Math.max(0, (baseW * scale - overlay.clientWidth) / 2);
    var maxY = Math.max(0, (baseH * scale - overlay.clientHeight) / 2);
    tx = clamp(tx, -maxX, maxX);
    ty = clamp(ty, -maxY, maxY);
  }

  function resetZoom() {
    scale = 1;
    tx = 0;
    ty = 0;
    fullImg.style.transform = '';
    fullImg.classList.remove('is-zoomed');
  }

  function measureBase() {
    var prev = fullImg.style.transform;
    fullImg.style.transform = '';
    var rect = fullImg.getBoundingClientRect();
    baseW = rect.width;
    baseH = rect.height;
    baseCenterX = rect.left + rect.width / 2;
    baseCenterY = rect.top + rect.height / 2;
    fullImg.style.transform = prev;
  }

  function zoomAt(pointX, pointY, nextScale) {
    var newScale = clamp(nextScale, 1, 5);
    if (newScale === scale) return;
    var px = (pointX - baseCenterX - tx) / scale;
    var py = (pointY - baseCenterY - ty) / scale;
    scale = newScale;
    tx = pointX - baseCenterX - scale * px;
    ty = pointY - baseCenterY - scale * py;
    clampPan();
    applyTransform();
  }

  function show(index) {
    if (!imgs.length) return;
    current = (index + imgs.length) % imgs.length;
    var source = imgs[current];
    resetZoom();
    fullImg.src = highRes(sourceUrl(source));
    fullImg.alt = source.alt || '';
    counter.textContent = (current + 1) + ' / ' + imgs.length;
    var many = imgs.length > 1;
    prevBtn.hidden = !many;
    nextBtn.hidden = !many;
    if (many) {
      var next = new Image();
      next.src = highRes(sourceUrl(imgs[(current + 1) % imgs.length]));
      var prevOpen = new Image();
      prevOpen.src = highRes(sourceUrl(imgs[(current - 1 + imgs.length) % imgs.length]));
    }
    var onMeasure = function () {
      measureBase();
      if (!overlay.hidden) applyTransform();
    };
    if (fullImg.complete && fullImg.naturalWidth) onMeasure();
    fullImg.onload = onMeasure;
  }

  function open(index, trigger) {
    lastFocus = trigger || document.activeElement;
    var wasHidden = overlay.hidden;
    if (wasHidden) {
      overlay.hidden = false;
      if (!historyPushed) {
        try {
          history.pushState({ photoLightbox: true }, '');
          historyPushed = true;
        } catch (e) {}
      }
    }
    document.body.classList.add('photo-lightbox-open');
    show(index);
    measureBase();
    if (wasHidden) overlay.focus({ preventScroll: true });
  }

  function close(fromHistory) {
    if (overlay.hidden) return;
    if (tapTimer) {
      clearTimeout(tapTimer);
      tapTimer = null;
    }
    overlay.hidden = true;
    document.body.classList.remove('photo-lightbox-open');
    resetZoom();
    fullImg.removeAttribute('src');
    if (historyPushed) {
      historyPushed = false;
      if (!fromHistory) {
        ignoreNextPop = true;
        history.back();
      }
    }
    if (lastFocus && typeof lastFocus.focus === 'function') lastFocus.focus();
  }

  window.addEventListener('popstate', function () {
    if (ignoreNextPop) {
      ignoreNextPop = false;
      return;
    }
    if (!overlay.hidden) {
      close(true);
    } else {
      historyPushed = false;
    }
  });

  figures.forEach(function (fig, index) {
    var img = imgs[index];
    img.classList.add('photo-zoomable');
    img.tabIndex = 0;
    img.setAttribute('role', 'button');
    img.setAttribute('aria-label', 'Открыть фото крупнее');
    fig.addEventListener('click', function () {
      open(index, img);
    });
    img.addEventListener('keydown', function (event) {
      if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault();
        open(index, img);
      }
    });
  });

  closeBtn.addEventListener('click', function () { close(); });
  prevBtn.addEventListener('click', function () { show(current - 1); });
  nextBtn.addEventListener('click', function () { show(current + 1); });

  overlay.addEventListener('click', function (event) {
    if (event.target === overlay) close();
  });

  overlay.addEventListener('wheel', function (event) {
    if (overlay.hidden) return;
    if (!fullImg.complete) return;
    event.preventDefault();
    if (event.deltaY < 0) zoomAt(event.clientX, event.clientY, scale * 1.18);
    else zoomAt(event.clientX, event.clientY, scale / 1.18);
  }, { passive: false });

  fullImg.addEventListener('mousedown', function (event) {
    if (scale <= 1.01) return;
    event.preventDefault();
    dragStartX = event.clientX;
    dragStartY = event.clientY;
    dragStartTx = tx;
    dragStartTy = ty;
  });

  document.addEventListener('mousemove', function (event) {
    if (dragStartX === null) return;
    tx = dragStartTx + event.clientX - dragStartX;
    ty = dragStartTy + event.clientY - dragStartY;
    clampPan();
    applyTransform();
  });

  document.addEventListener('mouseup', function () {
    dragStartX = null;
  });

  fullImg.addEventListener('dblclick', function (event) {
    if (Date.now() - lastTouchTime < 700) return;
    if (scale > 1.01) {
      resetZoom();
    } else {
      measureBase();
      zoomAt(event.clientX, event.clientY, 2.5);
    }
  });

  function touchDistance(a, b) {
    var dx = a.clientX - b.clientX;
    var dy = a.clientY - b.clientY;
    return Math.sqrt(dx * dx + dy * dy) || 1;
  }

  overlay.addEventListener('touchstart', function (event) {
    if (overlay.hidden) return;
    if (event.touches.length === 2) {
      var a = event.touches[0];
      var b = event.touches[1];
      measureBase();
      pinchStartDist = touchDistance(a, b);
      pinchStartScale = scale;
      pinchStartTx = tx;
      pinchStartTy = ty;
      var midX = (a.clientX + b.clientX) / 2;
      var midY = (a.clientY + b.clientY) / 2;
      pinchPointX = (midX - baseCenterX - tx) / scale;
      pinchPointY = (midY - baseCenterY - ty) / scale;
      dragStartX = null;
    } else if (event.touches.length === 1) {
      var t = event.touches[0];
      touchStartX = t.clientX;
      touchStartY = t.clientY;
      touchStartTime = Date.now();
      dragStartX = t.clientX;
      dragStartY = t.clientY;
      dragStartTx = tx;
      dragStartTy = ty;
    }
  }, { passive: true });

  overlay.addEventListener('touchmove', function (event) {
    if (overlay.hidden) return;
    if (event.touches.length === 2) {
      event.preventDefault();
      var a = event.touches[0];
      var b = event.touches[1];
      var dist = touchDistance(a, b);
      var nextScale = clamp(pinchStartScale * dist / pinchStartDist, 1, 5);
      var midX = (a.clientX + b.clientX) / 2;
      var midY = (a.clientY + b.clientY) / 2;
      if (nextScale <= 1.01) {
        scale = 1;
        tx = 0;
        ty = 0;
      } else {
        scale = nextScale;
        tx = midX - baseCenterX - scale * pinchPointX;
        ty = midY - baseCenterY - scale * pinchPointY;
        clampPan();
      }
      applyTransform();
    } else if (event.touches.length === 1 && scale > 1.01 && dragStartX !== null) {
      event.preventDefault();
      var t = event.touches[0];
      tx = dragStartTx + t.clientX - dragStartX;
      ty = dragStartTy + t.clientY - dragStartY;
      clampPan();
      applyTransform();
    } else if (event.touches.length === 1 && touchStartX !== null) {
      var tMove = event.touches[0];
      if (Math.abs(tMove.clientX - touchStartX) > 12 || Math.abs(tMove.clientY - touchStartY) > 12) {
        if (tapTimer) {
          clearTimeout(tapTimer);
          tapTimer = null;
        }
      }
    }
  }, { passive: false });

  overlay.addEventListener('touchend', function (event) {
    if (overlay.hidden) return;
    if (event.touches.length === 1) {
      var remaining = event.touches[0];
      dragStartX = remaining.clientX;
      dragStartY = remaining.clientY;
      dragStartTx = tx;
      dragStartTy = ty;
      return;
    }
    if (event.touches.length > 0) return;
    lastTouchTime = Date.now();
    var t = event.changedTouches[0];
    if (!t || touchStartX === null) return;
    var dx = t.clientX - touchStartX;
    var dy = t.clientY - touchStartY;
    var moved = Math.abs(dx) > 12 || Math.abs(dy) > 12;
    var duration = Date.now() - touchStartTime;
    touchStartX = null;
    touchStartY = null;
    dragStartX = null;

    if (!moved && duration < 350 && event.target !== closeBtn &&
        event.target !== prevBtn && event.target !== nextBtn) {
      var now = Date.now();
      var isDouble = now - lastTapTime < 320 &&
        Math.abs(t.clientX - lastTapX) < 40 && Math.abs(t.clientY - lastTapY) < 40;
      if (isDouble) {
        lastTapTime = 0;
        if (tapTimer) {
          clearTimeout(tapTimer);
          tapTimer = null;
        }
        if (scale > 1.01) {
          resetZoom();
        } else {
          measureBase();
          zoomAt(t.clientX, t.clientY, 2.5);
        }
        return;
      }
      lastTapTime = now;
      lastTapX = t.clientX;
      lastTapY = t.clientY;
      var tapTarget = event.target;
      var tapX = t.clientX;
      if (tapTimer) clearTimeout(tapTimer);
      tapTimer = setTimeout(function () {
        tapTimer = null;
        lastTapTime = 0;
        if (overlay.hidden || scale > 1.01 || imgs.length < 2) return;
        if (tapTarget !== fullImg) return;
        show(tapX < overlay.clientWidth / 2 ? current - 1 : current + 1);
      }, 320);
      return;
    }

  }, { passive: true });

  document.addEventListener('keydown', function (event) {
    if (overlay.hidden) return;
    if (event.key === 'Escape') close();
    else if (event.key === 'ArrowLeft') show(current - 1);
    else if (event.key === 'ArrowRight') show(current + 1);
  });

  window.addEventListener('resize', function () {
    if (!overlay.hidden) {
      measureBase();
      clampPan();
      applyTransform();
    }
  });
})();
