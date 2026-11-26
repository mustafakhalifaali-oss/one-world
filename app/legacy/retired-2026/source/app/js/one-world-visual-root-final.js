(function () {
  'use strict';

  /*
   * ONE WORLD MATRIX
   * FINAL SERVICE VISUAL ROOT
   *
   * This layer owns SERVICE CARD visuals only.
   *
   * It MUST NOT modify:
   *   - app/data/services.js
   *   - app/js/service-options-v2.js
   *   - service options
   *   - service catalog
   *
   * It only controls visual URLs rendered into service cards.
   */

  const VERSION = 'ow-visual-root-final-v1';

  /*
   * Canonical service visual root.
   *
   * The V4 generation created one SVG per service.
   * We deliberately use SVG only.
   * No jpg/png/jpeg/webp fallback is permitted.
   */
  const SERVICE_ROOT = '/assets/one-world-service-visuals-v4/services/';

  /*
   * Cache-busting prevents an old browser response from silently
   * winning over the new visual.
   */
  const CACHE_VERSION = 'vfinal1';

  function clean(value) {
    return String(value == null ? '' : value)
      .trim()
      .toLowerCase()
      .replace(/[\u200e\u200f]/g, '');
  }

  function slug(value) {
    return clean(value)
      .normalize('NFKD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9\u0600-\u06ff]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .replace(/-+/g, '-');
  }

  function serviceIdFromElement(el) {
    if (!el) return '';

    const candidates = [
      el.dataset && el.dataset.serviceId,
      el.dataset && el.dataset.service,
      el.getAttribute && el.getAttribute('data-service-id'),
      el.getAttribute && el.getAttribute('data-service'),
      el.getAttribute && el.getAttribute('data-id')
    ];

    for (const value of candidates) {
      if (value) return String(value);
    }

    return '';
  }

  function serviceObjectFromId(id) {
    if (!id) return null;

    const roots = [
      window.services,
      window.SERVICES,
      window.oneWorldServices,
      window.OneWorldServices
    ];

    for (const root of roots) {
      if (!root) continue;

      if (Array.isArray(root)) {
        const found = root.find(x =>
          x &&
          (
            String(x.id) === String(id) ||
            String(x.serviceId) === String(id)
          )
        );

        if (found) return found;
      }

      if (typeof root === 'object') {
        if (root[id]) return root[id];

        const values = Object.values(root);
        const found = values.find(x =>
          x &&
          (
            String(x.id) === String(id) ||
            String(x.serviceId) === String(id)
          )
        );

        if (found) return found;
      }
    }

    return null;
  }

  /*
   * Try the canonical visual registry if one of the existing
   * registries exposes it globally.
   *
   * We intentionally do NOT scan arbitrary old image registries.
   */
  function registryVisual(id, service) {
    const registries = [
      window.ONE_WORLD_SERVICE_VISUAL_REGISTRY_V4,
      window.OneWorldServiceVisualRegistryV4,
      window.OneWorldServiceVisualRegistry,
      window.ONE_WORLD_SERVICE_VISUALS
    ];

    for (const registry of registries) {
      if (!registry) continue;

      const entry =
        registry[id] ||
        registry[String(id)] ||
        (service && registry[service.id]);

      if (!entry) continue;

      if (typeof entry === 'string' && /\.svg(?:\?|$)/i.test(entry)) {
        return entry;
      }

      if (entry && typeof entry === 'object') {
        const candidates = [
          entry.service,
          entry.visual,
          entry.image,
          entry.src,
          entry.url
        ];

        for (const candidate of candidates) {
          if (
            typeof candidate === 'string' &&
            /\.svg(?:\?|$)/i.test(candidate)
          ) {
            return candidate;
          }
        }
      }
    }

    return '';
  }

  /*
   * Extract a service slug from the canonical catalog.
   */
  function serviceSlug(service, id) {
    if (service) {
      const candidates = [
        service.slug,
        service.visualSlug,
        service.key,
        service.code,
        service.id,
        service.name && service.name.en,
        service.name && service.name.ar,
        service.title && service.title.en,
        service.title && service.title.ar
      ];

      for (const candidate of candidates) {
        if (candidate) return slug(candidate);
      }
    }

    return slug(id);
  }

  function canonicalVisual(id) {
    const service = serviceObjectFromId(id);

    const registered = registryVisual(id, service);

    if (
      registered &&
      /\.svg(?:\?|$)/i.test(registered) &&
      !/\.(?:png|jpe?g|webp|gif)(?:\?|$)/i.test(registered)
    ) {
      return registered + (registered.includes('?') ? '&' : '?') +
        'owv=' + CACHE_VERSION;
    }

    const s = serviceSlug(service, id);

    if (!s) return '';

    return (
      SERVICE_ROOT +
      encodeURIComponent(s) +
      '.svg?owv=' +
      CACHE_VERSION
    );
  }

  function isLegacyRaster(src) {
    return /\.(png|jpe?g|webp|gif|bmp|avif)(?:[?#]|$)/i.test(
      String(src || '')
    );
  }

  function isOwnServiceVisual(src) {
    return (
      typeof src === 'string' &&
      src.includes('/assets/one-world-service-visuals-v4/') &&
      /\.svg(?:[?#]|$)/i.test(src)
    );
  }

  function getCardImages(root) {
    const scope = root || document;

    return Array.from(
      scope.querySelectorAll(
        '[data-service-id] img, ' +
        '[data-service] img, ' +
        '.service-card img, ' +
        '.service-item img, ' +
        '.service-result img'
      )
    );
  }

  function applyImage(img, id) {
    if (!img || !id) return;

    const visual = canonicalVisual(id);

    if (!visual) return;

    /*
     * Stop repeated rewrites.
     */
    if (img.dataset.owVisualRoot === VERSION &&
        img.dataset.owServiceId === String(id) &&
        img.src.includes(visual.split('?')[0])) {
      return;
    }

    img.dataset.owVisualRoot = VERSION;
    img.dataset.owServiceId = String(id);

    img.setAttribute('data-one-world-visual-root', VERSION);

    /*
     * Remove srcset because an old responsive image candidate can
     * otherwise override src.
     */
    img.removeAttribute('srcset');
    img.removeAttribute('sizes');

    img.alt = img.alt || String(id);

    img.src = visual;
  }

  function enforce(root) {
    const images = getCardImages(root);

    for (const img of images) {
      const card =
        img.closest('[data-service-id]') ||
        img.closest('[data-service]') ||
        img.closest('.service-card') ||
        img.closest('.service-item') ||
        img.closest('.service-result');

      const id = serviceIdFromElement(card);

      if (!id) continue;

      const src = img.getAttribute('src') || '';

      /*
       * Every service-card image is forced through the canonical
       * SVG resolver. This removes the old raster fallback path.
       */
      if (
        !isOwnServiceVisual(src) ||
        isLegacyRaster(src)
      ) {
        applyImage(img, id);
      }
    }
  }

  function expose() {
    window.OneWorldFinalVisualRoot = {
      version: VERSION,
      canonicalVisual,
      enforce,
      isLegacyRaster,
      isOwnServiceVisual
    };
  }

  function startObserver() {
    if (!document.body || !window.MutationObserver) return;

    let scheduled = false;

    const run = () => {
      scheduled = false;
      enforce(document);
    };

    const schedule = () => {
      if (scheduled) return;
      scheduled = true;
      queueMicrotask(run);
    };

    const observer = new MutationObserver(schedule);

    observer.observe(document.body, {
      subtree: true,
      childList: true,
      attributes: true,
      attributeFilter: [
        'src',
        'srcset',
        'data-service-id',
        'data-service'
      ]
    });

    window.OneWorldFinalVisualRootObserver = observer;

    enforce(document);
  }

  function boot() {
    expose();

    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', startObserver, {
        once: true
      });
    } else {
      startObserver();
    }
  }

  boot();
})();
