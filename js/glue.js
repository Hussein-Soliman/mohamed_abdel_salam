/* MAS site glue: routing, bag, drawer, WhatsApp, variant re-render */
(function () {
  var WA = (window.MAS_CONFIG && window.MAS_CONFIG.whatsapp) || '201280234198';
  var GOLD = ['18K Egyptian Gold', '18K Italian Gold', '21K Gold'];
  var CATS = ['Rings', 'Bracelets', 'Necklaces', 'Chains', 'Earrings', 'Jewelry Sets', 'Bangles', 'Pendants', 'Anklets'];

  function $(id, root) { return (root || document).querySelector('[id="' + id + '"]'); }
  function visRoot() {
    var m = document.querySelector('.mas-v-mobile');
    return (m && m.getClientRects().length) ? m : document.querySelector('.mas-v-desktop');
  }
  function slug(n) {
    return String(n).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')
      .replace(/&/g, 'and').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
  }
  function getBag() {
    try {
      var b = JSON.parse(localStorage.getItem('mas_reservation_bag') || '[]');
      if (!Array.isArray(b)) return [];
      var cat = window.MAS_CATALOG || [];
      return b.map(function (it) {
        if (!it || (it.code && it.code !== 'Upon inquiry')) return it;
        for (var i = 0; i < cat.length; i++) {
          if (cat[i].slug === it.slug) {
            var copy = {}; for (var k in it) copy[k] = it[k];
            copy.code = cat[i].code; return copy;
          }
        }
        return it;
      });
    } catch (e) { return []; }
  }
  function setBag(b) { try { localStorage.setItem('mas_reservation_bag', JSON.stringify(b)); } catch (e) {} }
  var SITE_URL = (function () {
    var c = window.MAS_CONFIG || {};
    if (c.siteUrl) return String(c.siteUrl).replace(/\/+$/, '');
    return location.origin + location.pathname.replace(/[^\/]*$/, '').replace(/\/+$/, '');
  })();
  function waUrl(items) {
    var c = getContact();
    var L = ['Hello MAS Jewellery, I would like to reserve these pieces:', ''];
    items.forEach(function (it, i) {
      L.push((i + 1) + '. ' + it.name + ' — Code: ' + (it.code || 'Upon inquiry') + ' — ' + it.collection + ' — ' + it.weight);
      L.push('   ' + SITE_URL + '/product.html?product=' + encodeURIComponent(it.slug));
    });
    L.push('', 'Name: ' + (c.name || ''), 'Phone: ' + (c.phone || ''), 'Preferred showroom: ');
    return 'https://wa.me/' + WA + '?text=' + encodeURIComponent(L.join('\n'));
  }
  function waGeneral() {
    return 'https://wa.me/' + WA + '?text=' + encodeURIComponent('Hello MAS Jewellery, I would like to inquire about a piece from your collection.');
  }
  function __goProduct(sl) { if (window.__masNavigate) window.__masNavigate('product', { product: sl }); else location.href = 'product.html?product=' + sl; }
  function __goBag() { if (window.__masNavigate) window.__masNavigate('bag', {}); else location.href = 'bag.html'; }
  function openWa(u) {
    var w = null;
    try { w = window.open(u, '_blank', 'noopener'); } catch (e) { w = null; }
    if (!w) { try { var a = document.createElement('a'); a.href = u; a.target = '_blank'; a.rel = 'noopener'; document.body.appendChild(a); a.click(); a.remove(); } catch (e2) { try { location.href = u; } catch (e3) {} } }
  }

  window.MAS = { slug: slug, bag: getBag, waUrl: waUrl, WA: WA };
  window.masOpenWa = function (text) {
    openWa(text ? 'https://wa.me/' + WA + '?text=' + encodeURIComponent(text) : waGeneral());
  };

  /* --- real page navigation in place of his in-page modals --- */
  window.openProductModal = function (name) { __goProduct(slug(name)); };
  window.openMobileModal = function (name) { __goProduct(slug(name)); };
  window.selectProduct = function (s) { __goProduct(s); };
  window.openReservationBag = function () { __goBag(); };
  window.openMBag = function () { __goBag(); };
  window.openGeneralWhatsApp = function () { var b = getBag(); openWa(b.length ? waUrl(b) : waGeneral()); };
  window.continueToReservation = function () {
    if (!contactReady()) { window.masFocusContact(); return; }
    var b = getBag();
    openWa(b.length ? waUrl(b) : waGeneral());
  };
  window.mContinueToReservation = window.continueToReservation;

  function setTxt(id, v) { var e = document.getElementById(id); if (e) e.textContent = v; }
  function currentProduct() {
    var s = ((window.__masParams&&window.__masParams.product)||new URLSearchParams(location.search).get('product'));
    var c = window.MAS_CATALOG || [];
    for (var i = 0; i < c.length; i++) { if (c[i].slug === s) return c[i]; }
    return c[0];
  }
  window.masCurrentProduct = currentProduct;

  window.addMCurrent = function () {
    var p = currentProduct(); if (!p) return;
    var b = getBag();
    if (b.some(function (x) { return x.slug === p.slug; })) { setTxt('mResFeedback', 'Already in your Reservation Bag.'); return; }
    b.push(p); setBag(b); syncCounts();
    setTxt('mResFeedback', 'Added to Reservation Bag.');
  };

  function syncCounts() {
    var n = getBag().length;
    document.querySelectorAll('.mas-v').forEach(function (r) {
      var c = $('bagCount', r); if (c) c.textContent = n;
      var m = $('mBagCount', r); if (m) m.textContent = n;
      var s = $('bagCountSummary', r); if (s) s.textContent = n;
      r.querySelectorAll('span').forEach(function (sp) {
        if (sp.children.length) return; /* never clobber a wrapper that holds the count span */
        if (/^Bag \(\d*\)$/.test(sp.textContent.trim())) sp.textContent = 'Bag (' + n + ')';
      });
    });
  }
  window.masSyncCounts = syncCounts;

  /* --- drawer --- */
  function navHtml() {
    var col = GOLD.map(function (c, i) {
      var pid = 'nav-col-panel-' + i;
      var links = CATS.map(function (cat) {
        return '<li><a href="collections.html?collection=' + encodeURIComponent(c) + '&category=' + encodeURIComponent(cat) + '" class="block py-1.5 font-body text-body-sm text-light-on-surface-variant hover:text-light-primary-container transition-colors">' + cat + '</a></li>';
      }).join('');
      return '<div class="border-b border-light-outline-variant"><div class="flex items-center justify-between py-3"><a href="collections.html?collection=' + encodeURIComponent(c) + '" class="font-headline text-title-md text-light-on-surface hover:text-light-primary-container transition-colors">' + c + '</a><button type="button" onclick="toggleNavAccordion(\'' + pid + '\', this)" aria-expanded="false" aria-controls="' + pid + '" aria-label="Toggle ' + c + ' categories" class="w-8 h-8 inline-flex items-center justify-center text-light-on-surface-variant hover:text-light-on-surface"><span class="material-symbols-outlined text-title-md transition-transform duration-state-change" aria-hidden="true">expand_more</span></button></div><ul id="' + pid + '" class="hidden pl-3 pb-3 flex flex-col gap-0.5">' + links + '</ul></div>';
    }).join('');
    var all = CATS.map(function (cat) {
      return '<li><a href="collections.html?category=' + encodeURIComponent(cat) + '" class="block py-1.5 font-body text-body-sm text-light-on-surface-variant hover:text-light-primary-container transition-colors">' + cat + '</a></li>';
    }).join('');
    return '<div><span class="block font-label text-label-sm uppercase text-light-primary-container mb-2">Shop by Gold Collection</span><div class="border-t border-light-outline-variant">' + col + '</div></div>'
      + '<div class="border-b border-light-outline-variant pb-2"><div class="flex items-center justify-between py-2"><span class="font-label text-label-sm uppercase text-light-primary-container">Shop by Jewelry Category</span><button type="button" onclick="toggleNavAccordion(\'nav-all-categories\', this)" aria-expanded="false" aria-controls="nav-all-categories" aria-label="Toggle jewelry categories" class="w-8 h-8 inline-flex items-center justify-center text-light-on-surface-variant hover:text-light-on-surface"><span class="material-symbols-outlined text-title-md transition-transform duration-state-change" aria-hidden="true">expand_more</span></button></div><ul id="nav-all-categories" class="hidden pl-3 pb-2 flex flex-col gap-0.5">' + all + '</ul></div>'
      + '<nav aria-label="Additional navigation" class="flex flex-col gap-3"><a href="collections.html?collection=All" class="font-label text-label-md uppercase text-light-on-surface hover:text-light-primary-container transition-colors">All Collections</a><a href="collections.html?collection=All&category=All" class="font-label text-label-md uppercase text-light-on-surface hover:text-light-primary-container transition-colors">All Jewelry</a><a href="index.html#about" onclick="closeGlobalNav()" class="font-label text-label-md uppercase text-light-on-surface hover:text-light-primary-container transition-colors">About Us</a><a href="index.html#contact" onclick="closeGlobalNav()" class="font-label text-label-md uppercase text-light-on-surface hover:text-light-primary-container transition-colors">Contact &amp; Showroom</a><a href="https://www.instagram.com/masjewellery1956/" target="_blank" rel="noopener" class="font-label text-label-md uppercase text-light-primary-container hover:text-light-on-surface transition-colors">Instagram</a></nav>';
  }
  window.toggleNavAccordion = function (panelId, btn) {
    var root = btn.closest('.mas-v') || document;
    var panel = root.querySelector('[id="' + panelId + '"]'); if (!panel) return;
    var icon = btn.querySelector('.material-symbols-outlined');
    var hidden = panel.classList.contains('hidden');
    panel.classList.toggle('hidden');
    btn.setAttribute('aria-expanded', hidden ? 'true' : 'false');
    if (icon) icon.classList.toggle('rotate-180', hidden);
  };
  window.openGlobalNav = function () {
    var r = visRoot(); if (!r) return;
    var d = $('globalNavDrawer', r), o = $('globalNavOverlay', r); if (!d || !o) return;
    d.classList.remove('-translate-x-full'); d.classList.add('translate-x-0');
    o.classList.remove('opacity-0', 'pointer-events-none'); o.classList.add('opacity-100');
  };
  window.closeGlobalNav = function () {
    var r = visRoot(); if (!r) return;
    var d = $('globalNavDrawer', r), o = $('globalNavOverlay', r); if (!d || !o) return;
    d.classList.add('-translate-x-full'); d.classList.remove('translate-x-0');
    o.classList.add('opacity-0', 'pointer-events-none'); o.classList.remove('opacity-100');
  };

  /* --- mobile piece page renderer (his mobile markup ships one hardcoded piece) --- */
  function renderMobileProduct() {
    var p = currentProduct(); if (!p || !document.getElementById('mpName')) return;
    setTxt('mpCol', p.collection); setTxt('mpName', p.name); setTxt('mpDesc', p.desc || '');
    setTxt('mpWeight', p.weight); setTxt('mpPurity', p.purity); setTxt('mpType', p.type); setTxt('mpCode', p.code);
    ['mPrimaryImg', 'mThumb1', 'mThumb2', 'mThumb3'].forEach(function (id) {
      var e = document.getElementById(id); if (e) { e.src = p.img; e.alt = p.name; }
    });
    document.title = p.name + ' — Mohamed Abdel Salam Jewellery';
  }
  function renderMobileSimilar() {
    var p = currentProduct(), g = document.getElementById('mSimilarGrid'); if (!p || !g) return;
    var recs = (window.MAS_CATALOG || []).filter(function (x) { return x.slug !== p.slug; }).slice(0, 4);
    g.innerHTML = recs.map(function (r) {
      return '<a href="product.html?product=' + r.slug + '" class="bg-light-surface border border-light-outline-variant flex flex-col justify-between"><div class="bg-light-surface-container-lowest aspect-square p-3 flex items-center justify-center"><img src="' + r.img + '" alt="' + r.name + '" class="w-4/5 h-4/5 object-contain"></div><div class="p-3 flex flex-col gap-1"><span class="font-label text-label-sm uppercase text-light-primary-container">' + r.collection + '</span><h3 class="font-headline text-title-md text-light-on-surface">' + r.name + '</h3><p class="font-body text-body-sm text-light-on-surface-variant tabular-nums">Weight: ' + r.weight + '</p></div></a>';
    }).join('');
  }

  function init() {
    document.querySelectorAll('.mas-v').forEach(function (r) {
      var b = $('globalNavBody', r);
      if (b && !b.innerHTML.trim()) b.innerHTML = navHtml();
    });
    document.querySelectorAll('[aria-label="Open Reservation Bag"]').forEach(function (a) {
      if (a.tagName === 'A') a.setAttribute('href', 'bag.html');
    });
    syncCounts();
    if (document.getElementById('mpName')) { renderMobileProduct(); renderMobileSimilar(); }
    var __pc = document.getElementById('pCode');
    if (__pc) { var __cp = currentProduct(); if (__cp && __cp.code) __pc.textContent = __cp.code; }
    if (location.hash) {
      setTimeout(function () {
        var h = location.hash.slice(1), r = visRoot();
        var el = r && r.querySelector('[id="' + h + '"]');
        if (el) el.scrollIntoView();
      }, 80);
    }
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();

  var mq = window.matchMedia('(max-width: 767.98px)'), was = mq.matches;
  var onChange = function (e) {
    if (e.matches === was) return; was = e.matches;
    syncCounts();
    ['renderCatalog', 'renderMobile', 'renderCollectionsGrid', 'renderMCollections', 'renderBag', 'renderMBag'].forEach(function (fn) {
      if (typeof window[fn] === 'function') { try { window[fn](); } catch (err) {} }
    });
    if (document.getElementById('mpName')) { renderMobileProduct(); renderMobileSimilar(); }
    var __pc = document.getElementById('pCode');
    if (__pc) { var __cp = currentProduct(); if (__cp && __cp.code) __pc.textContent = __cp.code; }
  };

  /* --- reservation bag as a side panel, plus the header bag icon ---------- */

  function getContact() {
    try { var c = JSON.parse(localStorage.getItem('mas_reservation_contact') || '{}'); return (c && typeof c === 'object') ? c : {}; }
    catch (e) { return {}; }
  }
  function setContact(patch) {
    var c = getContact();
    for (var k in patch) c[k] = patch[k];
    try { localStorage.setItem('mas_reservation_contact', JSON.stringify(c)); } catch (e) {}
    updateContactGates();
  }
  function contactReady() { var c = getContact(); return !!(c.name && c.name.trim() && c.phone && c.phone.trim()); }
  function updateContactGates() {
    var ok = contactReady();
    var cta = document.getElementById('masBagCta');
    if (cta) cta.disabled = !ok;
    document.querySelectorAll('.mas-gate').forEach(function (b) {
      if (ok) { b.classList.remove('mas-gate-off'); b.removeAttribute('aria-disabled'); }
      else { b.classList.add('mas-gate-off'); b.setAttribute('aria-disabled', 'true'); }
    });
  }
  window.masFocusContact = function () {
    var el = document.getElementById('masBagName') ||
      Array.prototype.filter.call(document.querySelectorAll('.mas-name'), function (e) { return e.offsetParent; })[0];
    if (el) { try { el.focus(); el.scrollIntoView({ block: 'center' }); } catch (e) {} }
  };
  window.masSetContact = setContact;

  window.masAddSlug = function (slug) {
    var cat = window.MAS_CATALOG || [];
    var p = null;
    for (var i = 0; i < cat.length; i++) { if (cat[i].slug === slug) p = cat[i]; }
    if (!p) return;
    var b = getBag();
    var has = false;
    for (var j = 0; j < b.length; j++) { if (b[j].slug === slug) has = true; }
    if (!has) { b.push(p); setBag(b); }
    syncCounts();
  };

  function panelEl() { return document.getElementById('masBagPanel'); }

  function panelItem(it) {
    return '<div class="mas-sheet-item">' +
      '<a href="product.html?product=' + encodeURIComponent(it.slug) + '" class="mas-sheet-thumb"><img src="' + it.img + '" alt="' + it.name + '"></a>' +
      '<div class="mas-sheet-info">' +
        '<span class="mas-sheet-col">' + it.collection + '</span>' +
        '<a class="mas-sheet-name" href="product.html?product=' + encodeURIComponent(it.slug) + '">' + it.name + '</a>' +
        '<span class="mas-sheet-meta">' + (it.weight || '') + ' · ' + (it.code || '') + '</span>' +
        '<button type="button" class="mas-sheet-remove" data-mas-remove="' + it.slug + '">Remove</button>' +
      '</div></div>';
  }

  function renderPanel() {
    var box = document.getElementById('masBagList');
    if (!box) return;
    var bag = getBag();
    if (!bag.length) {
      box.innerHTML = '<p class="mas-sheet-empty">Your reservation bag is empty.</p>';
    } else {
      box.innerHTML = bag.map(panelItem).join('');
    }
    var cta = document.getElementById('masBagCta');
    if (cta) cta.disabled = !bag.length || !contactReady();
  }

  function closePanel() {
    var p = panelEl();
    if (p) { p.classList.remove('mas-open'); p.setAttribute('aria-hidden', 'true'); }
    document.documentElement.style.overflow = '';
  }

  window.masOpenBagPanel = function () {
    var p = panelEl();
    if (!p) return;
    renderPanel();
    p.classList.add('mas-open');
    p.setAttribute('aria-hidden', 'false');
    document.documentElement.style.overflow = 'hidden';
  };
  window.masCloseBagPanel = closePanel;

  function buildPanel() {
    var old = panelEl();
    if (old) { old.remove(); document.documentElement.style.overflow = ''; }
    var p = document.createElement('div');
    p.id = 'masBagPanel';
    p.setAttribute('aria-hidden', 'true');
    p.innerHTML =
      '<div class="mas-backdrop" data-mas-close="1"></div>' +
      '<aside class="mas-sheet" role="dialog" aria-label="Reservation bag">' +
        '<div class="mas-sheet-head">' +
          '<span class="mas-sheet-title">Reservation Bag</span>' +
          '<button type="button" class="mas-sheet-close" aria-label="Close" data-mas-close="1">' +
            '<span class="material-symbols-outlined">close</span></button>' +
        '</div>' +
        '<div class="mas-sheet-list" id="masBagList"></div>' +
        '<div class="mas-sheet-foot">' +
          '<label class="mas-field"><span>Name</span><input id="masBagName" class="mas-name" type="text" autocomplete="name"></label>' +
          '<label class="mas-field"><span>Phone</span><input id="masBagPhone" class="mas-phone" type="tel" inputmode="tel" autocomplete="tel"></label>' +
          '<button type="button" class="mas-sheet-cta" id="masBagCta">Continue to Reservation</button>' +
          '<p class="mas-sheet-note">Reservations are available in Alexandria, Egypt. All reservation requests are subject to confirmation by our team.</p>' +
        '</div>' +
      '</aside>';
    document.body.appendChild(p);
    var c0 = getContact();
    var nEl = p.querySelector('#masBagName'), pEl = p.querySelector('#masBagPhone');
    if (nEl) nEl.value = c0.name || '';
    if (pEl) pEl.value = c0.phone || '';
    wireContactInputs();
    updateContactGates();
    p.addEventListener('click', function (ev) {
      var t = ev.target;
      if (t && t.closest && t.closest('[data-mas-close]')) { closePanel(); return; }
      var rm = t && t.closest ? t.closest('[data-mas-remove]') : null;
      if (rm) {
        var slug = rm.getAttribute('data-mas-remove');
        var b = getBag().filter(function (x) { return x.slug !== slug; });
        setBag(b); syncCounts(); renderPanel();
        return;
      }
      if (t && t.closest && t.closest('#masBagCta')) {
        if (typeof window.continueToReservation === 'function') window.continueToReservation();
        return;
      }
    });
  }

  function setupHeaderBag() {
    var icons = document.querySelectorAll('.mas-v');
    icons.forEach(function (root) {
      var links = root.querySelectorAll('a');
      links.forEach(function (a) {
        var label = (a.textContent || '').trim();
        if (label === 'Catalog') {
          var btn = document.createElement('button');
          btn.type = 'button';
          btn.className = 'mas-bagbtn';
          btn.setAttribute('aria-label', 'Open Reservation Bag');
          btn.innerHTML = '<span class="material-symbols-outlined mas-bagbtn-icon" aria-hidden="true">shopping_bag</span><span class="mas-bagbtn-count">0</span>';
          btn.addEventListener('click', function (ev) { ev.preventDefault(); window.masOpenBagPanel(); });
          a.parentNode.replaceChild(btn, a);
        }
      });
      root.querySelectorAll('[aria-label="Open Reservation Bag"]').forEach(function (el) {
        if (el.classList.contains('mas-bagbtn')) return;
        el.addEventListener('click', function (ev) { ev.preventDefault(); window.masOpenBagPanel(); });
      });
    });
  }


  function wireContactInputs() {
    document.querySelectorAll('.mas-name, .mas-phone').forEach(function (el) {
      if (el.getAttribute('data-mas-wired')) return;
      el.setAttribute('data-mas-wired', '1');
      el.addEventListener('input', function () {
        var patch = {};
        patch[el.classList.contains('mas-name') ? 'name' : 'phone'] = el.value;
        setContact(patch);
        syncContactInputs(el);
      });
    });
  }

  function syncContactInputs(source) {
    var c = getContact();
    document.querySelectorAll('.mas-name, .mas-phone').forEach(function (el) {
      if (el === source) return;
      var v = el.classList.contains('mas-name') ? (c.name || '') : (c.phone || '');
      if (el.value !== v) el.value = v;
    });
  }

  function injectBagPageForm() {
    var made = 0;
    document.querySelectorAll('.mas-v').forEach(function (r) {
      r.querySelectorAll('button, a').forEach(function (b) {
        if (!/continue to reservation/i.test(b.textContent || '')) return;
        b.classList.add('mas-gate');
        var block = b.closest('div.bg-light-surface') || b.parentElement;
        if (!block || !block.parentElement || block.parentElement.querySelector('.mas-form')) return;
        var box = document.createElement('div');
        box.className = 'mas-form';
        box.innerHTML =
          '<label class="mas-form-field"><span class="mas-lbl font-label text-label-sm uppercase text-light-on-surface-variant">Name</span>' +
            '<input class="mas-name" type="text" autocomplete="name"></label>' +
          '<label class="mas-form-field"><span class="mas-lbl font-label text-label-sm uppercase text-light-on-surface-variant">Phone</span>' +
            '<input class="mas-phone" type="tel" inputmode="tel" autocomplete="tel"></label>';
        block.parentElement.insertBefore(box, block);
        var c = getContact();
        box.querySelector('.mas-name').value = c.name || '';
        box.querySelector('.mas-phone').value = c.phone || '';
        made++;
      });
    });
    wireContactInputs();
    updateContactGates();
    return made;
  }

  function updateHeaderCount() {
    var n = getBag().length;
    document.querySelectorAll('.mas-bagbtn-count').forEach(function (e) { e.textContent = n; });
  }

  var __origRenderBag = window.renderBag;
  if (typeof __origRenderBag === 'function') {
    window.renderBag = function () { var r = __origRenderBag.apply(null, arguments); injectBagPageForm(); return r; };
  }

  var __sync0 = syncCounts;
  syncCounts = function () {
    __sync0();
    updateHeaderCount();
    if (panelEl() && panelEl().classList.contains('mas-open')) renderPanel();
  };

  buildPanel();
  setupHeaderBag();
  updateHeaderCount();
  injectBagPageForm();

  if (mq.addEventListener) mq.addEventListener('change', onChange); else if (mq.addListener) mq.addListener(onChange);
})();
