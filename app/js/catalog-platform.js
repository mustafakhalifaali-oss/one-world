(function () {
  'use strict';

  const services = Array.isArray(window.ONE_WORLD_SERVICES)
    ? window.ONE_WORLD_SERVICES
    : [];

  const domains = [
    ['travel', 'السفر والتنقل', 'Travel & Mobility', '✈️'],
    ['home', 'المنزل والسكن', 'Home & Housing', '🏠'],
    ['work', 'العمل والاقتصاد', 'Work & Economy', '💼'],
    ['education', 'التعليم والمعرفة', 'Education & Knowledge', '🎓'],
    ['health', 'الصحة والرعاية', 'Health & Care', '🏥'],
    ['safety', 'السلامة والطوارئ', 'Safety & Emergency', '🛡️'],
    ['food', 'الطعام والتسوق', 'Food & Shopping', '🛒'],
    ['daily', 'الخدمات اليومية', 'Daily Services', '🧰'],
    ['technology', 'الاتصالات والتقنية', 'Telecom & Tech', '💻'],
    ['community', 'المجتمع والأسرة', 'Community & Family', '👨‍👩‍👧‍👦'],
    ['entertainment', 'الترفيه والثقافة', 'Entertainment & Culture', '🎭'],
    ['environment', 'البيئة والاستدامة', 'Environment & Sustainability', '🌱'],
    ['global', 'الخدمات العالمية', 'Global Services', '🌍']
  ];

  const aliases = {
    living: 'home',
    'living-housing': 'home',
    housing: 'home',
    mobility: 'travel',
    'travel-mobility': 'travel',
    'home-housing': 'home',
    economy: 'work',
    'work-economy': 'work',
    knowledge: 'education',
    care: 'health',
    emergency: 'safety',
    shopping: 'food',
    'food-shopping': 'food',
    services: 'daily',
    'daily-services': 'daily',
    telecom: 'technology',
    tech: 'technology',
    'telecom-tech': 'technology',
    family: 'community',
    culture: 'entertainment',
    sustainability: 'environment'
  };

  const domainMap = new Map(domains.map(d => [d[0], d]));

  function esc(value) {
    return String(value ?? '')
      .replaceAll('&', '&amp;')
      .replaceAll('<', '&lt;')
      .replaceAll('>', '&gt;')
      .replaceAll('"', '&quot;')
      .replaceAll("'", '&#039;');
  }

  function canonicalDomain(service) {
    const raw = String(service.domain || 'global')
      .trim()
      .toLowerCase()
      .replaceAll('_', '-')
      .replace(/\s+/g, '-');
    const resolved = aliases[raw] || raw;
    return domainMap.has(resolved) ? resolved : 'global';
  }

  function groupServices() {
    const groups = Object.fromEntries(domains.map(d => [d[0], []]));
    services.forEach(service => groups[canonicalDomain(service)].push(service));
    return groups;
  }

  function root() {
    let node = document.getElementById('owGlobalCatalog');
    if (!node) {
      node = document.createElement('section');
      node.id = 'owGlobalCatalog';
      node.className = 'ow5-global-section';
      const anchor = document.getElementById('categories') || document.getElementById('popular') || document.querySelector('main');
      if (anchor && anchor.parentNode) anchor.insertAdjacentElement('afterend', node);
      else document.body.appendChild(node);
    }
    return node;
  }

  function hideLegacy() { return; }

  function currentLanguage() {
    return window.OneWorldLanguage?.code || localStorage.getItem('one_world_language') || 'en';
  }

  function translatedService(service, field) {
    const record = window.OneWorldServiceTranslations?.[service.id];
    return record?.[currentLanguage()]?.[field] || record?.en?.[field] || service[field] || '';
  }

  function translatedDomain(meta) {
    return window.OneWorldI18n?.translateDomain?.(meta[0], currentLanguage()) || meta[1];
  }

  function t(key, fallback) {
    return window.OneWorldI18n?.t?.(key) || fallback || key;
  }

  let capabilityRegistry = {};

  function serviceStatus(service) {
    const capability =
      capabilityRegistry[service.id];

    if (capability) {
      const mode =
        String(capability.mode || 'DISCOVERY')
          .toUpperCase();

      if (mode === 'LIVE' ||
          mode === 'LIVE_SEARCH' ||
          mode === 'LIVE_DISCOVERY' ||
          mode === 'LIVE_DATA' ||
          mode === 'LIVE_CONTENT' ||
          mode === 'LIVE_PLATFORM') {
        return ['LIVE', 'live'];
      }

      if (mode === 'OFFICIAL_SOURCE' || mode === 'OFFICIAL') {
        return ['OFFICIAL', 'official'];
      }

      if (mode === 'PARTNER') {
        return ['PARTNER', 'partner'];
      }

      if (mode === 'COMING SOON') {
        return ['COMING SOON', 'coming'];
      }

      return ['DISCOVERY', 'discovery'];
    }

    return ['DISCOVERY', 'discovery'];
  }

  async function loadCapabilityRegistry() {
    try {
      const response =
        await fetch(
          '/data/launch-capabilities.json?v=1',
          { cache: 'no-store' }
        );

      if (!response.ok) {
        throw new Error(
          `Capability registry HTTP ${response.status}`
        );
      }

      capabilityRegistry =
        await response.json();

      return true;
    } catch (error) {
      console.warn(
        'One World capability registry unavailable:',
        error.message
      );

      capabilityRegistry = {};
      return false;
    }
  }

  function renderCard(service, meta) {
    const [status, statusClass] = serviceStatus(service);
    return `
      <article class="ow-service-card">
        <button class="ow-service-media" type="button" data-service-id="${esc(service.id)}">
          <div class="ow-service-image" data-image-query="${esc(service.imageQuery || service.name || meta[2])}">
            <span class="ow-service-fallback-icon">${esc(service.icon && service.icon !== '•' ? service.icon : meta[3])}</span>
          </div>
        </button>
        <div class="ow-service-body">
          <div class="ow-service-meta">
            <small>${esc(translatedService(service, 'category') || meta[2])}</small>
            <span class="ow-status ${statusClass}">${esc(status)}</span>
          </div>
          <h3>${esc(translatedService(service, 'name') || service.name)}</h3>
          <p>${esc(translatedService(service, 'description') || service.description)}</p>
          <button class="ow-service-open" type="button" data-service-id="${esc(service.id)}">
            ${esc(t('exploreService', 'Explore service'))} →
          </button>
        </div>
      </article>
    `;
  }

  async function loadImages(node) {
    const imageNodes = [...node.querySelectorAll('[data-image-query]')];
    await Promise.all(imageNodes.map(async imageNode => {
      const query = imageNode.dataset.imageQuery;
      if (!query) return;
      try {
        const response = await fetch(`/api/images?q=${encodeURIComponent(query)}&limit=1`, { cache: 'no-store' });
        if (!response.ok) return;
        const data = await response.json();
        if (data.image) {
          imageNode.style.backgroundImage = `url("${String(data.image).replaceAll('"', '\\"')}")`;
          imageNode.classList.add('has-real-image');
        }
      } catch (_) {}
    }));
  }

  function indexFromHash() {
    const hash = location.hash || '';
    const match = hash.match(/^#\/domain\/([^/]+)/);
    if (!match) return 0;
    const index = domains.findIndex(d => d[0] === decodeURIComponent(match[1]));
    return index >= 0 ? index : 0;
  }

  function navigate(index) {
    const safe = ((index % domains.length) + domains.length) % domains.length;
    const key = domains[safe][0];
    history.pushState({}, '', `#/domain/${encodeURIComponent(key)}`);
    renderDomain(safe);
  }

  function renderOverview() {
    const node = root();
    const groups = groupServices();
    node.innerHTML = `
      <section class="ow5-global-shell">
        <div class="ow5-global-header">
          <div>
            <div class="eyebrow">GLOBAL SERVICE NETWORK</div>
            <h2>Explore One World by area.</h2>
            <p>Travel is one area — not the identity of One World. Explore work, education, health, commerce, technology, family, culture and more.</p>
          </div>
        </div>
        <div class="ow5-global-domains">
          ${domains.map((d,i) => `
            <button type="button" class="ow5-global-domain" data-domain-overview="${i}">
              <div class="ow5-global-domain-head"><span class="ow5-global-domain-icon">${d[3]}</span><strong>${esc(translatedDomain(d))}</strong></div>
              <small>${(groups[d[0]] || []).length} ${esc(t('services','services'))}</small>
            </button>`).join('')}
        </div>
        <div class="ow5-global-featured" id="ow5GlobalFeatured"></div>
      </section>
    `;

    const preferredDomains = ['work','education','health','food','technology','home','community','global'];
    const featured = preferredDomains.flatMap(domain => (groups[domain] || []).slice(0,1)).slice(0,8);
    const featureNode = node.querySelector('#ow5GlobalFeatured');
    featureNode.innerHTML = featured.map(s => {
      const domain = canonicalDomain(s);
      const meta = domainMap.get(domain) || domains[domains.length - 1];
      const [status] = serviceStatus(s);
      return `
        <article class="ow5-global-service">
          <div class="ow5-global-img" data-image-query="${esc(s.imageQuery || s.name || meta[2])}"></div>
          <div class="ow5-global-service-body">
            <span>${esc(status)} · ${esc(meta[2])}</span>
            <h3>${esc(translatedService(s,'name') || s.name)}</h3>
            <p>${esc(translatedService(s,'description') || s.description || '')}</p>
            <button type="button" class="ow5-open-service" data-service-id="${esc(s.id)}">Open service →</button>
          </div>
        </article>`;
    }).join('');

    node.querySelectorAll('[data-domain-overview]').forEach(btn => {
      btn.addEventListener('click', () => {
        const meta = domains[Number(btn.dataset.domainOverview)];
        const all = groups[meta[0]] || [];
        const grid = document.getElementById('serviceGrid');
        if (!grid) return;
        grid.innerHTML = all.map(s => `
          <article class="service-card">
            <div class="service-visual">
              <div class="service-placeholder">${esc(s.icon || meta[3])}</div>
              <img class="service-image" alt="" loading="lazy" data-ow5-service-image="${esc(s.imageQuery || s.name || meta[2])}">
            </div>
            <div class="service-content">
              <h3>${esc(translatedService(s,'name') || s.name)}</h3>
              <p>${esc(translatedService(s,'description') || s.description || '')}</p>
              <button class="service-action" data-service="${esc(s.id)}">Explore →</button>
            </div>
          </article>`).join('');
        document.getElementById('allServices')?.scrollIntoView({behavior:'smooth'});
        window.dispatchEvent(new CustomEvent('ow5:hydrate-images'));
      });
    });

    node.querySelectorAll('[data-service-id]').forEach(btn => {
      btn.addEventListener('click', () => openService(btn.dataset.serviceId));
    });
    loadImages(node);
  }

  function renderDomain(index) {
    const node = root();
    const groups = groupServices();
    const safe = ((index % domains.length) + domains.length) % domains.length;
    const meta = domains[safe];
    const items = groups[meta[0]];

    node.innerHTML = `
      <section class="ow-domain-shell">
        <div class="ow-domain-nav">
          <button class="ow-domain-arrow" type="button" data-prev aria-label="${esc(t('previous','Previous'))}">←<span>${esc(t('previous','Previous'))}</span></button>
          <div class="ow-domain-title">
            <div class="ow-domain-icon">${meta[3]}</div>
            <div>
              <small>${esc(meta[2])}</small>
              <h1>${esc(translatedDomain(meta))}</h1>
              <p>${items.length} ${esc(t('service','services'))} · ${safe + 1} / ${domains.length}</p>
            </div>
          </div>
          <button class="ow-domain-arrow" type="button" data-next aria-label="${esc(t('next','Next'))}"><span>${esc(t('next','Next'))}</span>→</button>
        </div>

        <nav class="ow-domain-strip" aria-label="${esc(t('services','Services'))}">
          ${domains.map((d,i) => `<button class="${i === safe ? 'active' : ''}" type="button" data-domain-index="${i}">${d[3]} <span>${esc(translatedDomain(d))}</span></button>`).join('')}
        </nav>

        <div class="ow-domain-grid">
          ${items.map(service => renderCard(service, meta)).join('')}
        </div>
      </section>
    `;

    node.querySelector('[data-prev]').addEventListener('click', () => navigate(safe - 1));
    node.querySelector('[data-next]').addEventListener('click', () => navigate(safe + 1));
    node.querySelectorAll('[data-domain-index]').forEach(btn => btn.addEventListener('click', () => navigate(Number(btn.dataset.domainIndex))));
    node.querySelectorAll('[data-service-id]').forEach(btn => btn.addEventListener('click', () => openService(btn.dataset.serviceId)));
    loadImages(node);
    window.scrollTo(0, 0);
  }

  function discoveryConfig(service) {
    const capability = capabilityRegistry[service.id];
    if (!capability || capability.capability !== 'LIVE_DISCOVERY') return null;
    return capability;
  }

  function discoveryLocationKey(service) {
    return `one_world_discovery_location_${service.id}`;
  }

  function discoveryPanel(service) {
    const savedLocation = localStorage.getItem(discoveryLocationKey(service)) || '';
    return `
      <div class="ow-discovery-panel" data-discovery-panel="${esc(service.id)}">
        <div class="ow-discovery-head">
          <div>
            <strong>${esc(t('liveDiscovery', 'Live Discovery'))}</strong>
            <p>${esc(t('discoveryDescription', 'Search real places worldwide using your chosen location.'))}</p>
          </div>
        </div>
        <form class="ow-discovery-form" data-discovery-form>
          <label class="ow-discovery-location-label">
            <span>${esc(t('location', 'Location'))}</span>
            <input
              name="location"
              type="text"
              autocomplete="off"
              value="${esc(savedLocation)}"
              placeholder="${esc(t('locationPlaceholder', 'City, country or place'))}"
            />
          </label>
          <div class="ow-discovery-actions">
            <button type="button" class="ow-discovery-secondary" data-use-location>${esc(t('useMyLocation', 'Use my location'))}</button>
            <button type="submit" class="ow-discovery-primary">${esc(t('search', 'Search'))}</button>
          </div>
        </form>
        <div class="ow-discovery-status" data-discovery-status aria-live="polite"></div>
        <div class="ow-discovery-results" data-discovery-results></div>
        <button type="button" class="ow-discovery-more" data-discovery-more hidden>${esc(t('loadMore', 'Load more'))}</button>
      </div>
    `;
  }

  function renderDiscoveryResults(panel, data, append = false) {
    const resultsNode = panel.querySelector('[data-discovery-results]');
    const statusNode = panel.querySelector('[data-discovery-status]');
    const moreButton = panel.querySelector('[data-discovery-more]');
    const results = Array.isArray(data.results) ? data.results : [];

    if (!append) resultsNode.innerHTML = '';

    if (!results.length && !append) {
      resultsNode.innerHTML = `<div class="ow-discovery-empty">${esc(t('noDiscoveryResults', 'No results found for this location.'))}</div>`;
    } else {
      const html = results.map(item => `
        <article class="ow-discovery-result">
          <div class="ow-discovery-result-main">
            <div class="ow-discovery-result-title-row">
              <h3>${esc(item.name || t('unnamedPlace', 'Unnamed place'))}</h3>
            </div>
            <p>${esc(item.address || item.city || item.country || '')}</p>
            ${item.website ? `<a href="${esc(item.website)}" target="_blank" rel="noopener noreferrer">${esc(t('website', 'Website'))}</a>` : ''}
          </div>
          <div class="ow-discovery-result-meta">
            ${item.distance != null ? `<span>${esc(Math.round(Number(item.distance) || 0))} m</span>` : ''}
            <span>${esc((item.categories || []).slice(0,2).join(' · '))}</span>
          </div>
        </article>
      `).join('');
      resultsNode.insertAdjacentHTML('beforeend', html);
    }

    const count = Number(data.count || 0);
    statusNode.textContent = count
      ? `${count} ${t(count === 1 ? 'serviceFound' : 'servicesFound', count === 1 ? 'result found' : 'results found')}`
      : '';
    moreButton.hidden = !data.hasMore;
    moreButton.dataset.nextOffset = data.nextOffset == null ? '' : String(data.nextOffset);
  }

  async function fetchDiscovery(service, panel, { offset = 0, append = false, coords = null } = {}) {
    const form = panel.querySelector('[data-discovery-form]');
    const locationInput = form.elements.location;
    const statusNode = panel.querySelector('[data-discovery-status]');
    const locationValue = String(locationInput.value || '').trim();

    if (!locationValue && !coords) {
      statusNode.textContent = t('locationRequired', 'Enter a city or use your location.');
      locationInput.focus();
      return;
    }

    localStorage.setItem(discoveryLocationKey(service), locationValue);
    statusNode.textContent = t('loading', 'Loading...');

    const params = new URLSearchParams({
      service: service.id,
      lang: currentLanguage(),
      limit: '20',
      offset: String(offset)
    });

    if (coords) {
      params.set('lat', String(coords.lat));
      params.set('lon', String(coords.lon));
    } else {
      params.set('location', locationValue);
    }

    try {
      const response = await fetch(`/api/discovery?${params.toString()}`, { cache: 'no-store' });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || `HTTP ${response.status}`);
      renderDiscoveryResults(panel, data, append);
    } catch (error) {
      statusNode.textContent = `${t('error', 'Error')}: ${error.message}`;
      if (!append) panel.querySelector('[data-discovery-results]').innerHTML = '';
      panel.querySelector('[data-discovery-more]').hidden = true;
    }
  }

  function wireDiscoveryPanel(service, panel) {
    const form = panel.querySelector('[data-discovery-form]');
    const more = panel.querySelector('[data-discovery-more]');
    const useLocation = panel.querySelector('[data-use-location]');

    form.addEventListener('submit', event => {
      event.preventDefault();
      fetchDiscovery(service, panel);
    });

    more.addEventListener('click', () => {
      const nextOffset = Number(more.dataset.nextOffset || 0);
      fetchDiscovery(service, panel, { offset: nextOffset, append: true });
    });

    useLocation.addEventListener('click', () => {
      if (!navigator.geolocation) {
        panel.querySelector('[data-discovery-status]').textContent = t('locationUnavailable', 'Location is not available on this device.');
        return;
      }
      panel.querySelector('[data-discovery-status]').textContent = t('loading', 'Loading...');
      navigator.geolocation.getCurrentPosition(
        position => {
          const coords = {
            lat: position.coords.latitude,
            lon: position.coords.longitude
          };
          fetchDiscovery(service, panel, { coords });
        },
        error => {
          panel.querySelector('[data-discovery-status]').textContent = `${t('locationError', 'Location error')}: ${error.message}`;
        },
        { enableHighAccuracy: false, timeout: 10000, maximumAge: 300000 }
      );
    });
  }

  function liveSearchConfig(service) {
    const capability = capabilityRegistry[service.id];
    if (!capability) return null;
    const mode = String(capability.mode || capability.capability || '').toUpperCase();
    if (['LIVE_SEARCH', 'LIVE_CONTENT', 'LIVE_DATA'].includes(mode)) return capability;
    if (service.id === 'travel-hotels' && capability.secondaryProvider === 'serpapi_google_hotels') {
      return { ...capability, mode: 'LIVE_SEARCH', capability: 'LIVE_SEARCH', provider: capability.secondaryProvider, secondary: true };
    }
    return null;
  }

  function liveActionPanel(service) {
    const capability = liveSearchConfig(service);
    if (!capability) return '';
    const saved = localStorage.getItem(`one_world_live_query_${service.id}`) || '';
    const mode = String(capability.mode || capability.capability || '').toUpperCase();
    if (mode === 'LIVE_DATA') {
      return `
        <div class="ow-live-action-panel" data-live-action-panel="${esc(service.id)}">
          <div class="ow-discovery-head">
            <div>
              <strong>${esc(t('liveData', 'Live Data'))}</strong>
              <p>${esc(t('liveDataDescription', 'Live data from a verified provider.'))}</p>
            </div>
          </div>
          <div class="ow-live-data-controls">
            <input name="base" value="USD" aria-label="Base currency">
            <input name="quotes" value="EUR,GBP,EGP,SAR,AED" aria-label="Target currencies">
            <button type="button" data-live-data-load>${esc(t('load', 'Load'))}</button>
          </div>
          <div class="ow-live-action-status" data-live-action-status></div>
          <div class="ow-live-action-results" data-live-action-results></div>
        </div>`;
    }
    return `
      <div class="ow-live-action-panel" data-live-action-panel="${esc(service.id)}">
        <div class="ow-discovery-head">
          <div>
            <strong>${esc(t('liveSearch', 'Live Search'))}</strong>
            <p>${esc(t('liveSearchDescription', 'Search real-world information using a live provider.'))}</p>
          </div>
        </div>
        <form data-live-search-form>
          <div class="ow-live-search-controls">
            <input name="q" value="${esc(saved)}" placeholder="${esc(t('searchPlaceholder', 'Search'))}" autocomplete="off">
            <input name="location" placeholder="${esc(t('locationOptional', 'Location (optional)'))}" autocomplete="off">
            <button type="submit">${esc(t('search', 'Search'))}</button>
          </div>
        </form>
        <div class="ow-live-action-status" data-live-action-status></div>
        <div class="ow-live-action-results" data-live-action-results></div>
        <button type="button" data-live-action-more hidden>${esc(t('loadMore', 'Load more'))}</button>
      </div>`;
  }


  function renderLiveActionResult(service, item) {
    const id = service.id;
    const openText = esc(t('open', 'Open'));
    const source = item.source ? `<small class="ow-live-source">${esc(item.source)}</small>` : '';

    if (id === 'work-jobs') {
      const apply = Array.isArray(item.applyOptions) ? item.applyOptions.slice(0, 3) : [];
      return `
        <article class="ow-live-action-result ow-result-job">
          <h3>${esc(item.title || 'Job')}</h3>
          ${item.company ? `<p><strong>${esc(item.company)}</strong></p>` : ''}
          ${item.location ? `<p>${esc(item.location)}</p>` : ''}
          ${item.description ? `<p>${esc(item.description)}</p>` : ''}
          ${item.postedAt ? `<small>${esc(item.postedAt)}</small>` : ''}
          ${apply.map(option => option.link ? `<a href="${esc(option.link)}" target="_blank" rel="noopener noreferrer">${esc(option.title || openText)}</a>` : '').join(' ')}
          ${!apply.length && item.via ? `<small>${esc(item.via)}</small>` : ''}
          ${source}
        </article>`;
    }

    if (id === 'travel-hotels') {
      const amenities = Array.isArray(item.amenities) ? item.amenities.slice(0, 4) : [];
      return `
        <article class="ow-live-action-result ow-result-hotel">
          <h3>${esc(item.name || 'Hotel')}</h3>
          ${item.type ? `<p>${esc(item.type)}</p>` : ''}
          ${item.rating != null ? `<p>★ ${esc(String(item.rating))}${item.reviews != null ? ` · ${esc(String(item.reviews))} reviews` : ''}</p>` : ''}
          ${item.price != null ? `<p>${esc(String(item.price))} ${esc(item.currency || '')}${item.totalPrice != null ? ` · total ${esc(String(item.totalPrice))}` : ''}</p>` : ''}
          ${item.description ? `<p>${esc(item.description)}</p>` : ''}
          ${amenities.length ? `<p>${amenities.map(a => esc(a)).join(' · ')}</p>` : ''}
          ${item.thumbnail ? `<img loading="lazy" src="${esc(item.thumbnail)}" alt="" class="ow-live-result-image">` : ''}
          ${item.link ? `<a href="${esc(item.link)}" target="_blank" rel="noopener noreferrer">${openText}</a>` : ''}
          ${source}
        </article>`;
    }

    if (id === 'education-research' || id === 'education-books-resources') {
      return `
        <article class="ow-live-action-result ow-result-reference">
          <h3>${esc(item.title || 'Reference')}</h3>
          ${item.publisher ? `<p>${esc(item.publisher)}</p>` : ''}
          ${item.published ? `<small>${esc(Array.isArray(item.published) ? item.published.join('-') : String(item.published))}</small>` : ''}
          ${item.url ? `<p><a href="${esc(item.url)}" target="_blank" rel="noopener noreferrer">${openText}</a></p>` : ''}
          ${source}
        </article>`;
    }

    return `
      <article class="ow-live-action-result">
        <h3>${esc(item.title || item.name || 'Result')}</h3>
        ${item.snippet ? `<p>${esc(item.snippet)}</p>` : ''}
        ${item.url || item.website ? `<a href="${esc(item.url || item.website)}" target="_blank" rel="noopener noreferrer">${openText}</a>` : ''}
        ${source}
      </article>`;
  }
  async function fetchLiveAction(service, panel, offset = 0, append = false) {
    const cfg = liveSearchConfig(service);
    if (!cfg) return;
    const status = panel.querySelector('[data-live-action-status]');
    const resultsNode = panel.querySelector('[data-live-action-results]');
    const more = panel.querySelector('[data-live-action-more]');
    const form = panel.querySelector('[data-live-search-form]');
    const q = form ? String(form.elements.q.value || '').trim() : '';
    const location = form ? String(form.elements.location.value || '').trim() : '';
    const cursor = more ? String(more.dataset.nextCursor || '') : '';
    localStorage.setItem(`one_world_live_query_${service.id}`, q);
    status.textContent = t('loading', 'Loading...');
    const params = new URLSearchParams({
      service: service.id,
      lang: currentLanguage(),
      limit: '10',
      offset: String(offset)
    });
    if (q) params.set('q', q);
    if (location) params.set('location', location);
    if (cursor) params.set('cursor', cursor);
    if (service.id === 'travel-hotels' && form) {
      const checkIn = form.elements.checkIn?.value || '';
      const checkOut = form.elements.checkOut?.value || '';
      const adults = form.elements.adults?.value || '1';
      const country = form.elements.country?.value || '';
      const currency = form.elements.currency?.value || 'USD';
      if (checkIn) params.set('checkIn', checkIn);
      if (checkOut) params.set('checkOut', checkOut);
      if (adults) params.set('adults', adults);
      if (country) params.set('country', country);
      if (currency) params.set('currency', currency);
    }
    try {
      const response = await fetch(`/api/service-action?${params.toString()}`, { cache: 'no-store' });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || data.message || `HTTP ${response.status}`);
      const results = Array.isArray(data.results) ? data.results : [];
      if (!append) resultsNode.innerHTML = '';
      const html = results.map(item => `
        <article class="ow-live-action-result">
          <h3>${esc(item.title || item.name || 'Result')}</h3>
          ${item.snippet ? `<p>${esc(item.snippet)}</p>` : ''}
          ${item.url || item.website ? `<a href="${esc(item.url || item.website)}" target="_blank" rel="noopener noreferrer">${esc(t('open', 'Open'))}</a>` : ''}
        </article>`).join('');
      resultsNode.insertAdjacentHTML('beforeend', html);
      status.textContent = data.count != null ? `${data.count} ${esc(t('resultsFound', 'results found'))}` : '';
      if (more) {
        more.hidden = !data.hasMore;
        more.dataset.nextOffset = data.nextOffset == null ? '' : String(data.nextOffset);
        more.dataset.nextCursor = data.nextPageToken || '';
      }
    } catch (error) {
      status.textContent = `${t('error', 'Error')}: ${error.message}`;
    }
  }

  function wireLiveActionPanel(service, panel) {
    const cfg = liveSearchConfig(service);
    if (!cfg) return;
    const mode = String(cfg.mode || cfg.capability || '').toUpperCase();
    if (mode === 'LIVE_DATA') {
      const btn = panel.querySelector('[data-live-data-load]');
      btn?.addEventListener('click', async () => {
        const status = panel.querySelector('[data-live-action-status]');
        const resultsNode = panel.querySelector('[data-live-action-results]');
        const base = panel.querySelector('[name="base"]').value.trim();
        const quotes = panel.querySelector('[name="quotes"]').value.trim();
        status.textContent = t('loading', 'Loading...');
        const params = new URLSearchParams({ service: service.id, base, quotes });
        try {
          const r = await fetch(`/api/service-action?${params.toString()}`, { cache: 'no-store' });
          const d = await r.json();
          if (!r.ok) throw new Error(d.error || d.message || `HTTP ${r.status}`);
          resultsNode.innerHTML = (d.results || []).map(x => `<article class="ow-live-action-result"><strong>${esc(x.quote || '')}</strong><span> ${esc(String(x.rate ?? ''))}</span><small>${esc(x.date || '')}</small></article>`).join('');
          status.textContent = d.count != null ? `${d.count} ${esc(t('resultsFound','rates'))}` : '';
        } catch (e) { status.textContent = `${t('error','Error')}: ${e.message}`; }
      });
      return;
    }
    const form = panel.querySelector('[data-live-search-form]');
    const more = panel.querySelector('[data-live-action-more]');
    form?.addEventListener('submit', e => { e.preventDefault(); fetchLiveAction(service, panel); });
    more?.addEventListener('click', () => fetchLiveAction(service, panel, Number(more.dataset.nextOffset || 0), true));
  }

  function openService(id) {
    const service = services.find(item => item.id === id);
    if (!service) return;
    const domain = canonicalDomain(service);
    const index = domains.findIndex(d => d[0] === domain);
    const meta = domainMap.get(domain) || domains[0];
    const [status, statusClass] = serviceStatus(service);
    const node = root();

    node.innerHTML = `
      <section class="ow-service-detail-page">
        <button class="ow-back" type="button" data-back>← ${esc(t('back','Back'))}</button>
        <div class="ow-detail-layout">
          <div class="ow-detail-visual" data-image-query="${esc(service.imageQuery || service.name)}">
            <span>${esc(service.icon && service.icon !== '•' ? service.icon : meta[3])}</span>
          </div>
          <div class="ow-detail-copy">
            <small>${esc(translatedService(service,'category') || meta[2])}</small>
            <h1>${esc(translatedService(service,'name') || service.name)}</h1>
            <p>${esc(translatedService(service,'description') || service.description)}</p>
            <div class="ow-status-row"><span class="ow-status ${statusClass}">${esc(status)}</span></div>
            <div id="owCapability"></div>
          </div>
        </div>
      </section>
    `;

    node.querySelector('[data-back]').addEventListener('click', () => renderDomain(index >= 0 ? index : 0));
    const capability = node.querySelector('#owCapability');
    if (service.id === 'travel-flights') {
      capability.innerHTML = `
        <div class="ow-capability-card live">
          <strong>${esc(t('liveSearch','Live Search'))}</strong>
          <p>${esc(t('flightSearchDescription','Search real flight offers through One World.'))}</p>
          <button type="button" data-open-travel>${esc(t('searchFlights','Search Flights'))}</button>
        </div>
      `;
      capability.querySelector('[data-open-travel]').addEventListener('click', () => {
        const travel = document.getElementById('travelLive');
        if (travel) {
          travel.style.display = '';
          travel.scrollIntoView({ behavior: 'smooth' });
        }
      });
    } else if (service.id === 'work-business') {
      capability.innerHTML = `
        <div class="ow-capability-card live">
          <strong>${esc(t('live','LIVE'))}</strong>
          <p>${esc(t('business','Business'))}</p>
          <button type="button" data-open-business>
            ${esc(t('start','Start Now'))}
          </button>
        </div>
      `;

      capability
        .querySelector('[data-open-business]')
        .addEventListener('click', () => {
          if (
            typeof window.openBusinessConsole ===
            'function'
          ) {
            window.openBusinessConsole();
          } else {
            console.error(
              'One World Business Console is unavailable'
            );
          }
        });
    } else if (service.id === 'travel-hotels' && liveSearchConfig(service)) {
      capability.innerHTML = `${discoveryPanel(service)}${liveActionPanel(service)}`;
      wireDiscoveryPanel(service, capability.querySelector('[data-discovery-panel]'));
      wireLiveActionPanel(service, capability.querySelector('[data-live-action-panel]'));
    } else if (discoveryConfig(service)) {
      capability.innerHTML = discoveryPanel(service);
      wireDiscoveryPanel(service, capability.querySelector('[data-discovery-panel]'));
    } else if (liveSearchConfig(service)) {
      capability.innerHTML = liveActionPanel(service);
      wireLiveActionPanel(service, capability.querySelector('[data-live-action-panel]'));
    } else {
      capability.innerHTML = liveActionPanel(service);
      wireLiveActionPanel(service, capability.querySelector('[data-live-action-panel]'));
    }
    loadImages(node);
    history.pushState({}, '', `#/service/${encodeURIComponent(id)}`);
    window.scrollTo(0, 0);
  }

  async function boot() {
    if (!services.length) {
      console.error('One World services catalog is empty.');
      return;
    }

    hideLegacy();

    await loadCapabilityRegistry();

    if ((location.hash || '').startsWith('#/service/')) {
      const m=location.hash.match(/^#\/service\/([^/]+)/); if(m) openService(decodeURIComponent(m[1])); else renderOverview();
    } else { renderOverview(); }

    window.addEventListener('popstate', () => {
      const m=(location.hash||'').match(/^#\/service\/([^/]+)/);
      if(m) return openService(decodeURIComponent(m[1]));
      renderOverview();
    });
    window.addEventListener('hashchange', () => {
      const m=(location.hash||'').match(/^#\/service\/([^/]+)/);
      if(m) return openService(decodeURIComponent(m[1]));
      renderOverview();
    });

    const rerenderLanguage = () => renderOverview();
    window.addEventListener('ow:languagechange', rerenderLanguage);
    window.addEventListener('oneworld:language-changed', rerenderLanguage);
  }

  document.addEventListener('DOMContentLoaded', boot);
})();
