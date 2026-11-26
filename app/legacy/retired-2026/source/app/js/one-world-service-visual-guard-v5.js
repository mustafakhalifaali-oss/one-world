/* One World Matrix — V5 Service Visual Guard
 * Visual-only runtime layer. It never reads, writes, deletes, or mutates the service/options catalog.
 * It deliberately uses data: SVG visuals so stale filesystem/browser image assets cannot reappear in service cards.
 */
(function () {
  'use strict';

  var VERSION = '5.0.0';
  var ROOT_SELECTOR = '[data-service-id],[data-service],.service-card,.service-tile,.service-item';
  var LEGACY_SRC_RE = /(?:\.jpe?g|\.png|\.webp|\.gif|\.bmp|\.avif)(?:\?|#|$)|(?:service[-_/](?:images?|visuals?|photos?|pictures?|media))/i;
  var V5_SRC_MARK = 'data:image/svg+xml;ow-v5-service=';

  function esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }

  function norm(s) {
    return String(s == null ? '' : s).toLowerCase().replace(/[\u0600-\u06ff]/g, ' ').replace(/[^a-z0-9]+/g, ' ').trim();
  }

  function visualKey(label) {
    var x = norm(label);
    var groups = [
      ['flight', 'plane', 'aviation', 'airline', 'airport'],
      ['hotel', 'hospitality', 'accommodation', 'resort'],
      ['travel', 'tour', 'destination', 'visa', 'immigration', 'relocation'],
      ['transport', 'taxi', 'bus', 'train', 'vehicle', 'car', 'ride'],
      ['delivery', 'logistics', 'shipping', 'courier', 'warehouse'],
      ['home', 'rent', 'property', 'real estate', 'construction', 'maintenance'],
      ['job', 'jobs', 'career', 'employment', 'work', 'freelance'],
      ['business', 'company', 'startup', 'finance', 'bank', 'payment', 'invoice'],
      ['education', 'school', 'university', 'course', 'scholarship', 'training', 'learning'],
      ['doctor', 'health', 'medical', 'clinic', 'hospital', 'pharmacy', 'dentist'],
      ['food', 'restaurant', 'grocery', 'meal', 'catering', 'market'],
      ['shopping', 'store', 'product', 'retail', 'fashion'],
      ['family', 'child', 'children', 'parent', 'community'],
      ['technology', 'software', 'ai', 'computer', 'internet', 'data', 'cloud'],
      ['security', 'safety', 'emergency', 'police', 'insurance'],
      ['legal', 'law', 'lawyer', 'document', 'registration', 'government'],
      ['environment', 'energy', 'solar', 'recycling', 'climate'],
      ['sport', 'fitness', 'game', 'entertainment', 'music', 'movie'],
      ['agriculture', 'farm', 'farming', 'food production'],
      ['beauty', 'salon', 'wellness', 'personal care']
    ];
    for (var i = 0; i < groups.length; i++) {
      for (var j = 0; j < groups[i].length; j++) if (x.indexOf(groups[i][j]) !== -1) return i;
    }
    return 13;
  }

  function icon(n) {
    var icons = [
      '<path d="M28 64h72l-8-9-10 3-15-14-16 8-11-5z"/><path d="M44 45l10-10 9 6 8-18"/>',
      '<rect x="25" y="28" width="70" height="48" rx="6"/><path d="M25 44h70M43 28v48M55 55h20"/>',
      '<circle cx="60" cy="52" r="28"/><path d="M32 52h56M60 24c10 10 10 46 0 56M60 24c-10 10-10 46 0 56M40 35c12 8 28 8 40 0M40 69c12-8 28-8 40 0"/>',
      '<rect x="22" y="39" width="76" height="30" rx="10"/><circle cx="38" cy="70" r="7"/><circle cx="82" cy="70" r="7"/><path d="M33 39l8-16h26l9 16"/>',
      '<path d="M22 32h54v34H22z"/><path d="M76 43h12l10 9v14H76zM34 73h0M82 73h0"/><circle cx="36" cy="69" r="6"/><circle cx="83" cy="69" r="6"/>',
      '<path d="M26 73V36l34-15 34 15v37z"/><path d="M49 73V49h22v24M35 44h0M82 44h0"/>',
      '<rect x="28" y="24" width="64" height="66" rx="8"/><path d="M42 50h36M42 64h27M42 36h18"/><circle cx="78" cy="78" r="10"/>',
      '<rect x="22" y="30" width="76" height="46" rx="6"/><path d="M22 43h76M35 56h12M35 67h25"/><circle cx="80" cy="60" r="7"/>',
      '<path d="M27 34h66v48H27z"/><path d="M43 34v48M43 45h35M43 59h28M43 72h35"/><path d="M35 25v16M85 25v16"/>',
      '<path d="M50 22h20v10c0 4-3 7-7 7h-6c-4 0-7-3-7-7z"/><path d="M37 72V51c0-9 7-16 16-16h14c9 0 16 7 16 16v21"/><path d="M44 60h32M60 43v20"/>',
      '<path d="M24 40h72L84 74H36z"/><path d="M31 32h58M43 52h34"/>',
      '<path d="M31 31h58v44H31z"/><path d="M45 31v44M62 31v44M31 47h58M31 61h58"/>',
      '<circle cx="60" cy="42" r="18"/><path d="M30 82c6-16 18-24 30-24s24 8 30 24"/>',
      '<rect x="25" y="25" width="70" height="52" rx="7"/><path d="M37 44h46M37 58h34M43 25v52M77 25v52"/>',
      '<path d="M60 20l30 12v20c0 18-13 28-30 34-17-6-30-16-30-34V32z"/><path d="M46 53l9 9 19-22"/>',
      '<path d="M35 77V39l25-17 25 17v38z"/><path d="M49 77V57h22v20M43 42h0M77 42h0"/>',
      '<circle cx="60" cy="52" r="29"/><path d="M60 23v58M31 52h58M39 35c12 6 30 6 42 0M39 69c12-6 30-6 42 0"/><path d="M35 76h50"/>',
      '<path d="M27 69l10-22 12 11 13-24 11 17 10-11 10 29z"/><path d="M30 75h60"/>',
      '<path d="M25 42h70v34H25z"/><path d="M38 42v-8h44v8M44 56h32M44 65h22"/>',
      '<circle cx="60" cy="52" r="30"/><path d="M60 22v60M30 52h60"/><path d="M45 38l30 28M75 38L45 66"/>'
    ];
    return icons[n] || icons[13];
  }

  function svgFor(label) {
    var clean = esc(label || 'One World Matrix Service');
    var k = visualKey(label);
    var bg = ['#0b1020','#111827','#0f172a','#111827'][k % 4];
    var accent = ['#67e8f9','#a78bfa','#34d399','#fbbf24','#fb7185'][k % 5];
    var svg = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 96" role="img" aria-labelledby="t"><title id="t">' + clean + '</title>' +
      '<defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop stop-color="' + bg + '"/><stop offset="1" stop-color="#1f2937"/></linearGradient></defs>' +
      '<rect width="120" height="96" rx="16" fill="url(#g)"/><circle cx="94" cy="18" r="18" fill="' + accent + '" opacity=".16"/>' +
      '<g fill="none" stroke="' + accent + '" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round">' + icon(k) + '</g>' +
      '</svg>';
    return V5_SRC_MARK + encodeURIComponent(svg);
  }

  function identity(el) {
    var d = el && el.dataset ? el.dataset : {};
    var label = d.serviceId || d.service || d.serviceName || d.serviceTitle || '';
    if (!label) {
      var img = el.querySelector ? el.querySelector('img') : null;
      if (img) label = img.alt || img.title || '';
    }
    if (!label) label = (el.innerText || '').split('\n')[0] || 'One World Matrix Service';
    return String(label).trim();
  }

  function isServiceContainer(el) {
    if (!el || el.nodeType !== 1) return false;
    if (el.matches && el.matches(ROOT_SELECTOR)) return true;
    return false;
  }

  function patchContainer(el) {
    if (!isServiceContainer(el)) return;
    var label = identity(el);
    var src = svgFor(label);
    var imgs = el.querySelectorAll ? el.querySelectorAll('img') : [];
    for (var i = 0; i < imgs.length; i++) {
      var img = imgs[i];
      var current = img.getAttribute('src') || '';
      if (current.indexOf(V5_SRC_MARK) === 0 && img.getAttribute('data-ow-v5-visual') === '1') continue;
      img.setAttribute('src', src);
      img.setAttribute('data-ow-v5-visual', '1');
      img.setAttribute('alt', (label || 'Service') + ' visual');
      img.removeAttribute('srcset');
      img.removeAttribute('loading');
    }
    var nodes = el.querySelectorAll ? el.querySelectorAll('[style]') : [];
    for (var j = 0; j < nodes.length; j++) {
      var style = nodes[j].getAttribute('style') || '';
      if (/background-image\s*:/i.test(style)) nodes[j].style.backgroundImage = 'url("' + src.replace(/"/g, '%22') + '")';
    }
    el.setAttribute('data-ow-v5-visual-key', String(visualKey(label)));
  }

  function patchAll() {
    var els = document.querySelectorAll(ROOT_SELECTOR);
    for (var i = 0; i < els.length; i++) patchContainer(els[i]);
  }

  function wrapServiceImage() {
    try {
      if (typeof window.serviceImage === 'function' && !window.serviceImage.__owV5Wrapped) {
        var old = window.serviceImage;
        var wrapped = function (s) {
          var label = s && (s.name || s.title || s.label || s.id || s.serviceId) ? (s.name || s.title || s.label || s.id || s.serviceId) : 'One World Matrix Service';
          return svgFor(label);
        };
        wrapped.__owV5Wrapped = true;
        wrapped.__owV5Original = old;
        window.serviceImage = wrapped;
      }
    } catch (e) {}
  }

  function purgeLegacyBrowserCaches() {
    if (!window.isSecureContext || !('caches' in window)) return;
    var isDev = /^(localhost|127\.0\.0\.1)$/i.test(location.hostname);
    if (!isDev) return;
    var nameRe = /service[-_]?(image|visual|photo)/i;
    var urlRe = /(?:service[-_/](?:images?|visuals?|photos?|pictures?|media)|\/images?\/services?\/|\/services?\/.*\.(?:jpe?g|png|webp|gif|bmp|avif))(?:[?#/]|$)/i;
    caches.keys().then(function (keys) {
      return Promise.all(keys.map(function (key) {
        if (nameRe.test(key)) return caches.delete(key);
        return caches.open(key).then(function (cache) {
          return cache.keys().then(function (reqs) {
            return Promise.all(reqs.map(function (req) { return urlRe.test(req.url) ? cache.delete(req) : false; }));
          });
        });
      }));
    }).catch(function () {});
  }

  function boot() {
    wrapServiceImage();
    patchAll();
    purgeLegacyBrowserCaches();
    try {
      if (window.MutationObserver) {
        var observer = new MutationObserver(function (mutations) {
          wrapServiceImage();
          for (var i = 0; i < mutations.length; i++) {
            var added = mutations[i].addedNodes || [];
            for (var j = 0; j < added.length; j++) {
              var n = added[j];
              if (n.nodeType === 1) {
                if (isServiceContainer(n)) patchContainer(n);
                var nested = n.querySelectorAll ? n.querySelectorAll(ROOT_SELECTOR) : [];
                for (var k = 0; k < nested.length; k++) patchContainer(nested[k]);
              }
            }
          }
        });
        observer.observe(document.documentElement || document.body, { childList: true, subtree: true });
      }
    } catch (e) {}
  }

  window.OneWorldV5VisualGuard = { version: VERSION, svgFor: svgFor, patchAll: patchAll, visualKey: visualKey };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot, { once: true });
  else boot();
})();
