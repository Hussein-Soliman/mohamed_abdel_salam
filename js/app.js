/* ------------------------------------------------------------------
   Small runtime on top of his own markup: whole-card hit areas, the
   BOOKING button on product cards, and the collection filter applied
   when someone arrives from a collection or jewelry-type card.
   His own inline handlers do everything else.
   ------------------------------------------------------------------ */
(function () {
  'use strict';

  function bookingLabel(t) { return /^(view details|details)$/i.test((t || '').trim()); }

  /* where a card leads, worked out from the handler or link he wrote.
     His handlers pass the piece name; the pages are addressed by slug. */
  function targetOf(el) {
    var code = el.getAttribute('onclick') || '';
    var m = code.match(/^(?:openProductModal|openMobileModal|selectProduct)\(\s*(['"])([\s\S]*?)\1\s*\)$/);
    if (m) {
      var raw = m[2];
      var slug = (window.MAS && typeof window.MAS.slug === 'function') ? window.MAS.slug(raw) : raw;
      return { url: 'product.html?product=' + encodeURIComponent(slug), slug: slug };
    }
    m = code.match(/^(?:filterCatalog|filterMobile)\(\s*(['"])([^'"]*)\1\s*,\s*(['"])([^'"]*)\3\s*\)$/);
    if (m) {
      var q = [];
      if (m[2] && m[2] !== 'All') q.push('collection=' + encodeURIComponent(m[2]));
      if (m[4] && m[4] !== 'All') q.push('type=' + encodeURIComponent(m[4]));
      return { url: 'collections.html' + (q.length ? '?' + q.join('&') : ''), slug: null };
    }
    var href = el.getAttribute('href') || '';
    if (href.indexOf('product.html') === 0) {
      var query = href.split('?')[1] || '';
      var slug2 = null;
      try { slug2 = new URLSearchParams(query).get('product'); } catch (e) {}
      return { url: href, slug: slug2 };
    }
    if (href.indexOf('collections.html') === 0) return { url: href, slug: null };
    return null;
  }

  function cardRoot(el) {
    var art = el.closest('article');
    if (art) return art;
    var best = el, node = el;
    for (var d = 0; d < 3; d++) {
      var p = node.parentElement;
      if (!p || p === document.body) break;
      if (p.querySelectorAll('[onclick], a[href^="product.html"], a[href^="collections.html"]').length > 1) break;
      best = p;
      node = p;
    }
    return best;
  }

  function makeBooking(card, slug) {
    var btns = card.querySelectorAll('button, a');
    for (var i = 0; i < btns.length; i++) {
      var btn = btns[i];
      if (!bookingLabel(btn.textContent)) continue;
      btn.setAttribute('data-mas-booking', '1');
      btn.removeAttribute('onclick');
      btn.removeAttribute('href');
      var span = btn.querySelector('span');
      (span || btn).textContent = 'BOOKING';
      btn.addEventListener('click', function (ev) {
        ev.preventDefault();
        ev.stopPropagation();
        try { if (typeof window.masAddSlug === 'function') window.masAddSlug(slug); } catch (e) { console.error(e); }
      });
    }
  }

  var BOUND = typeof WeakSet === 'function' ? new WeakSet() : null;

  function bindCards(root) {
    var els = root.querySelectorAll('[onclick], a[href^="product.html"], a[href^="collections.html"]');
    Array.prototype.forEach.call(els, function (el) {
      if (el.closest('dialog')) return;
      var target = targetOf(el);
      if (!target) return;
      var url = target.url;
      var card = cardRoot(el);
      if (!card) return;
      if (BOUND) { if (BOUND.has(card)) return; BOUND.add(card); }
      else if (card.getAttribute('data-mas-card')) return;
      else card.setAttribute('data-mas-card', '1');
      card.classList.add('mas-card-click');
      if (target.slug) makeBooking(card, target.slug);
      card.addEventListener('click', function (ev) {
        var t = ev.target;
        if (t && t.closest && t.closest('button, a, select, input, textarea, label, dialog')) return;
        location.href = url;
      });
    });
  }

  /* the collection and jewelry-type cards hand over their filter in the address */
  function applyArrivalFilter() {
    var p;
    try { p = new URLSearchParams(location.search); } catch (e) { return; }
    var c = p.get('collection'), t = p.get('type');
    if (!c && !t) return;
    setTimeout(function () {
      if (c && typeof window.setCollection === 'function') { try { window.setCollection(c); } catch (e) {} }
      if (t && typeof window.setType === 'function') { try { window.setType(t); } catch (e) {} }
      var mc = document.getElementById('mcFilter'), mt = document.getElementById('mtFilter');
      if (mc && c) mc.value = c;
      if (mt && t) mt.value = t;
      if (typeof window.renderMCollections === 'function') { try { window.renderMCollections(); } catch (e) {} }
    }, 120);
  }

  var pending = 0;
  function watch() {
    if (typeof MutationObserver !== 'function') return;
    new MutationObserver(function () {
      if (pending) return;
      pending = setTimeout(function () { pending = 0; bindCards(document.body); }, 40);
    }).observe(document.body, { childList: true, subtree: true });
  }

  function start() {
    bindCards(document.body);
    if (/collections\.html$/.test(location.pathname)) applyArrivalFilter();
    watch();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
  else start();
})();
