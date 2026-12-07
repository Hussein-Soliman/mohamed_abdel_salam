/* ------------------------------------------------------------------
   The two settings you may want to change.
   ------------------------------------------------------------------ */

window.MAS_CONFIG = {
  /* WhatsApp number that receives the reservation message.
     Digits only: country code first, no plus sign, no spaces. */
  whatsapp: '201280234198',

  /* Base address of the published site, used for the piece links inside
     the WhatsApp message (for example 'https://username.github.io/mas-jewellery').
     Leave it empty and the site uses the address it is being served from,
     which is correct on GitHub Pages and Netlify. */
  siteUrl: ''
};

/* Route parameters of the current page, read from the address bar
   (product.html?product=..., collections.html?collection=...&type=...). */
window.__masParams = {};
try {
  new URLSearchParams(location.search).forEach(function (v, k) { window.__masParams[k] = v; });
} catch (e) {}

/* The page scripts ask for navigation through this hook. */
window.__masNavigate = function (route, params) {
  var q = '';
  try { q = params && Object.keys(params).length ? '?' + new URLSearchParams(params).toString() : ''; } catch (e) {}
  location.href = (route === 'home' ? 'index.html' : route + '.html') + q;
};
