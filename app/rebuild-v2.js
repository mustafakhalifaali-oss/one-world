(() => {
  'use strict';

  const $ = (selector) => document.querySelector(selector);

  const translations = {
    en: {
      nav_explore:'Explore',nav_services:'Services',nav_how:'How it works',nav_business:'For business',account:'Sign in',
      hero_eyebrow:'THE GLOBAL EXECUTION NETWORK',hero_title:'One goal.<br>Connected to the world.',
      hero_subtitle:'Discover global services, compare real options and move from intent to execution through one connected platform.',
      search_placeholder:'What do you want to get done?',search_button:'Explore',
      proof_compare:'Transparent comparison',proof_global:'Cross-border access',proof_execute:'Connected execution',
      domains_eyebrow:'A CONNECTED WORLD',domains_title:'Explore the global economy',
      domains_subtitle:'Navigate a structured universe of industries, domains and specialist services.',
      view_catalog:'Open full catalog ↗',loading_domains:'Loading global domains…',
      services_title:'Find the right service, not another directory.',
      services_text:'Compare providers, availability, service coverage, pricing models and execution methods.',
      discover_services:'Discover services ↗',loading_services:'Connecting to the service network…',
      process_title:'From goal to coordinated action',step_goal:'Define your goal',
      step_goal_text:'Tell us the outcome you need.',step_plan:'Build your plan',
      step_plan_text:'Connect the required services and steps.',step_compare:'Compare options',
      step_compare_text:'Evaluate providers and transparent offers.',step_execute:'Execute and track',
      step_execute_text:'Manage progress from one workspace.',
      business_title:'Bring your services to the world.',
      business_text:'Create a provider profile, publish structured offers and manage qualified requests across markets.',
      join_network:'Join the network',search_empty:'No matching services found.',
      domains:['Travel & Mobility','Business & Finance','Education','Care & Health','Technology','Property & Housing','Work & Careers','Legal & Government','Shopping & Commerce','Home & Local Services','Safety & Protection','Media & Communication'],
      service_fallback:'Explore available services',service_label:'Explore services',
      search_results:'Search results',network_status:'Global service network',
      privacy:'Privacy',terms:'Terms',support:'Support'
    },
    ar: {
      nav_explore:'استكشف',nav_services:'الخدمات',nav_how:'كيف تعمل المنصة',nav_business:'للأعمال',account:'تسجيل الدخول',
      hero_eyebrow:'شبكة التنفيذ العالمية',hero_title:'هدف واحد.<br>اتصال بالعالم.',
      hero_subtitle:'اكتشف الخدمات العالمية، وقارن الخيارات الحقيقية، وانتقل من الفكرة إلى التنفيذ عبر منصة مترابطة.',
      search_placeholder:'ما الذي تريد إنجازه؟',search_button:'استكشف',
      proof_compare:'مقارنة شفافة',proof_global:'وصول عبر الحدود',proof_execute:'تنفيذ مترابط',
      domains_eyebrow:'عالم مترابط',domains_title:'استكشف الاقتصاد العالمي',
      domains_subtitle:'تنقّل بين القطاعات والمجالات والخدمات المتخصصة ضمن هيكل عالمي.',
      view_catalog:'افتح الدليل الكامل ↗',loading_domains:'جارٍ تحميل المجالات…',
      services_title:'اعثر على الخدمة المناسبة، لا على دليل آخر.',
      services_text:'قارن المزودين والتوفر ونطاق التغطية ونماذج الأسعار وطرق التنفيذ.',
      discover_services:'اكتشف الخدمات ↗',loading_services:'جارٍ الاتصال بشبكة الخدمات…',
      process_title:'من الهدف إلى التنفيذ المنسق',step_goal:'حدد هدفك',
      step_goal_text:'أخبرنا بالنتيجة التي تريد الوصول إليها.',step_plan:'أنشئ خطتك',
      step_plan_text:'اربط الخدمات والخطوات المطلوبة.',step_compare:'قارن الخيارات',
      step_compare_text:'قيّم المزودين والعروض بشفافية.',step_execute:'نفّذ وتابع',
      step_execute_text:'أدر تقدمك من مساحة عمل واحدة.',
      business_title:'أوصل خدماتك إلى العالم.',
      business_text:'أنشئ ملفاً لمزود الخدمة، وانشر عروضك، وأدر الطلبات المؤهلة عبر الأسواق.',
      join_network:'انضم إلى الشبكة',search_empty:'لم يتم العثور على خدمات مطابقة.',
      domains:['السفر والتنقل','الأعمال والتمويل','التعليم','الرعاية والصحة','التكنولوجيا','العقارات والسكن','العمل والمسارات المهنية','القانون والخدمات الحكومية','التجارة والتسوق','الخدمات المنزلية والمحلية','السلامة والحماية','الإعلام والاتصالات'],
      service_fallback:'استكشف الخدمات المتاحة',service_label:'استكشف الخدمات',
      search_results:'نتائج البحث',network_status:'شبكة الخدمات العالمية',
      privacy:'الخصوصية',terms:'الشروط',support:'الدعم'
    },
    de:{nav_explore:'Entdecken',nav_services:'Dienste',nav_how:'So funktioniert es',nav_business:'Für Unternehmen',account:'Anmelden',search_button:'Entdecken',search_placeholder:'Was möchten Sie erledigen?',domains_title:'Die globale Wirtschaft entdecken',services_title:'Finden Sie den richtigen Service.',join_network:'Netzwerk beitreten'},
    fr:{nav_explore:'Explorer',nav_services:'Services',nav_how:'Comment ça marche',nav_business:'Entreprises',account:'Connexion',search_button:'Explorer',search_placeholder:'Que souhaitez-vous accomplir ?',domains_title:'Explorer l’économie mondiale',services_title:'Trouvez le bon service.',join_network:'Rejoindre le réseau'},
    es:{nav_explore:'Explorar',nav_services:'Servicios',nav_how:'Cómo funciona',nav_business:'Empresas',account:'Iniciar sesión',search_button:'Explorar',search_placeholder:'¿Qué quieres lograr?',domains_title:'Explora la economía global',services_title:'Encuentra el servicio adecuado.',join_network:'Unirse a la red'},
    pt:{nav_explore:'Explorar',nav_services:'Serviços',nav_how:'Como funciona',nav_business:'Empresas',account:'Entrar',search_button:'Explorar',search_placeholder:'O que pretende realizar?',domains_title:'Explore a economia global',services_title:'Encontre o serviço certo.',join_network:'Entrar na rede'},
    it:{nav_explore:'Esplora',nav_services:'Servizi',nav_how:'Come funziona',nav_business:'Aziende',account:'Accedi',search_button:'Esplora',search_placeholder:'Cosa vuoi realizzare?',domains_title:'Esplora l’economia globale',services_title:'Trova il servizio giusto.',join_network:'Entra nella rete'},
    ja:{nav_explore:'探索',nav_services:'サービス',nav_how:'利用方法',nav_business:'ビジネス',account:'ログイン',search_button:'探索',search_placeholder:'何を実現したいですか？',domains_title:'世界経済を探索',services_title:'最適なサービスを見つける',join_network:'ネットワークに参加'},
    zh:{nav_explore:'探索',nav_services:'服务',nav_how:'运作方式',nav_business:'企业服务',account:'登录',search_button:'探索',search_placeholder:'您想完成什么？',domains_title:'探索全球经济',services_title:'找到合适的服务',join_network:'加入网络'},
    ko:{nav_explore:'탐색',nav_services:'서비스',nav_how:'이용 방법',nav_business:'비즈니스',account:'로그인',search_button:'탐색',search_placeholder:'무엇을 이루고 싶으신가요?',domains_title:'글로벌 경제 탐색',services_title:'적합한 서비스를 찾으세요',join_network:'네트워크 가입'}
  };

  const domainKeys = [
    'travel','business','education','care','technology','property',
    'careers','government','commerce','home','safety','media'
  ];

  const domainNames = {
    travel:'Travel & Mobility',business:'Business & Finance',
    education:'Education',care:'Care & Health',technology:'Technology',
    property:'Property & Housing',careers:'Work & Careers',
    government:'Legal & Government',commerce:'Shopping & Commerce',
    home:'Home & Local Services',safety:'Safety & Protection',
    media:'Media & Communication'
  };

  const domainIcons = ['✈','◈','▤','＋','⌘','⌂','↗','§','◇','⌘','盾','◎'];

  const countries = {
    US:'USD',CA:'CAD',GB:'GBP',DE:'EUR',FR:'EUR',NL:'EUR',
    SE:'EUR',CH:'CHF',IE:'EUR',ES:'EUR',IT:'EUR',PT:'EUR',
    JP:'JPY',SG:'SGD',KR:'JPY',AU:'AUD'
  };

  const currencyOptions = ['USD','EUR','GBP','CAD','CHF','JPY','SGD','AUD'];
  let locale = 'en';
  let services = [];
  let domains = [];

  function t(key) {
    return translations[locale]?.[key] ??
      translations.en[key] ??
      key;
  }

  function safe(value) {
    return String(value ?? '').replace(/[&<>"']/g, (char) => ({
      '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'
    })[char]);
  }

  function applyTranslations() {
    document.documentElement.lang = locale;
    document.documentElement.dir = locale === 'ar' ? 'rtl' : 'ltr';
    document.title = locale === 'ar'
      ? 'One World Matrix — منصة التنفيذ العالمية'
      : 'One World Matrix — Global Execution Platform';

    document.querySelectorAll('[data-i18n]').forEach((element) => {
      const key = element.dataset.i18n;
      if (t(key) !== key) element.innerHTML = t(key);
    });

    document.querySelectorAll('[data-i18n-placeholder]').forEach((element) => {
      element.placeholder = t(element.dataset.i18nPlaceholder);
    });

    renderDomains();
    renderServices();
  }

  function renderDomains() {
    const container = $('#domainGrid');
    if (!container) return;

    const names = t('domains');
    container.innerHTML = domainKeys.map((key, index) => {
      const name = names[index] || domainNames[key];
      return `
        <a class="domain-card" href="/services-catalog.html?domain=${encodeURIComponent(key)}">
          <span class="domain-icon">${domainIcons[index]}</span>
          <span class="domain-name">${safe(name)}</span>
          <span class="domain-arrow">↗</span>
        </a>`;
    }).join('');
  }

  function extractServices(payload) {
    if (Array.isArray(payload)) return payload;
    if (!payload || typeof payload !== 'object') return [];

    for (const key of ['services','data','items','results']) {
      if (Array.isArray(payload[key])) return payload[key];
      if (payload[key] && Array.isArray(payload[key].services)) {
        return payload[key].services;
      }
    }
    return [];
  }

  function serviceName(service) {
    return service.name || service.title || service.service_name ||
      service.label || service.slug || t('service_fallback');
  }

  function renderServices() {
    const container = $('#featuredServices');
    if (!container) return;

    if (!services.length) {
      container.innerHTML = `
        <div class="service-empty">
          <span class="eyebrow">${safe(t('network_status'))}</span>
          <h3>${safe(t('service_fallback'))}</h3>
          <a class="text-link" href="/services-catalog.html">${safe(t('service_label'))} ↗</a>
        </div>`;
      return;
    }

    container.innerHTML = services.slice(0, 6).map((service) => {
      const name = serviceName(service);
      const description = service.description || service.summary || '';
      const category = service.category_name || service.category || '';
      const href = service.url && /^https?:\/\//i.test(service.url)
        ? service.url
        : `/services-catalog.html?service=${encodeURIComponent(service.slug || service.id || name)}`;

      return `
        <article class="featured-service">
          <span class="service-category">${safe(category)}</span>
          <h3>${safe(name)}</h3>
          <p>${safe(description)}</p>
          <a href="${safe(href)}">${safe(t('service_label'))} ↗</a>
        </article>`;
    }).join('');
  }


  async function loadServices() {
    const container = $('#featuredServices');
    if (container) container.innerHTML = `<div class="loading-state">${safe(t('loading_services'))}</div>`;

    try {
      const configResponse = await fetch('/api/owm-v2/config', {credentials:'same-origin'});
      if (!configResponse.ok) throw new Error('Public configuration unavailable');
      const config = await configResponse.json();

      if (!config.supabaseUrl || !config.supabasePublishableKey) {
        throw new Error('Supabase public configuration is missing');
      }

      if (!window.supabase?.createClient) {
        await new Promise((resolve, reject) => {
          const script = document.createElement('script');
          script.src = 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2';
          script.onload = resolve;
          script.onerror = reject;
          document.head.appendChild(script);
        });
      }

      const client = window.supabase.createClient(
        config.supabaseUrl,
        config.supabasePublishableKey
      );

      window.OWM = window.OWM || {};
      window.OWM.supabase = client;

      const [domainResult, categoryResult, serviceResult] = await Promise.all([
        client.from('owm_v2_domains')
          .select('id,name,icon,sort_order')
          .eq('is_active', true)
          .order('sort_order'),
        client.from('owm_v2_categories')
          .select('id,domain_id,parent_id,name,sort_order')
          .eq('is_active', true)
          .order('sort_order'),
        client.from('owm_v2_services')
          .select('id,slug,title,summary,category_id,pricing_model,service_countries,delivery_modes')
          .eq('status', 'active')
          .limit(12)
      ]);

      if (domainResult.error) throw domainResult.error;
      if (categoryResult.error) throw categoryResult.error;
      if (serviceResult.error) throw serviceResult.error;

      domains = domainResult.data || [];
      window.OWM.domains = domains;
      window.OWM.categories = categoryResult.data || [];

      services = (serviceResult.data || []).map((item) => ({
        ...item,
        name: item.title?.[locale] || item.title?.en || item.slug,
        description: item.summary?.[locale] || item.summary?.en || '',
        category: item.category_id
      }));

      renderServices();
      renderDomains();
    } catch (error) {
      services = [];
      renderServices();
      console.error('[OWM] Global data connection:', error.message);
    }
  }

  function showSuggestions(query) {
    const box = $('#searchSuggestions');
    if (!box) return;

    const normalized = query.trim().toLowerCase();

    if (!normalized) {
      box.hidden = true;
      box.innerHTML = '';
      return;
    }

    const domainMatches = domainKeys
      .map((key, index) => ({
        name:(t('domains')[index] || domainNames[key]),
        key
      }))
      .filter((item) => item.name.toLowerCase().includes(normalized));

    const serviceMatches = services
      .filter((service) => {
        const text = `${serviceName(service)} ${service.description || ''}`.toLowerCase();
        return text.includes(normalized);
      })
      .slice(0, 5);

    const results = [
      ...domainMatches.slice(0, 5).map((item) => ({
        name:item.name,
        href:`/services-catalog.html?domain=${encodeURIComponent(item.key)}`
      })),
      ...serviceMatches.map((service) => ({
        name:serviceName(service),
        href:`/services-catalog.html?service=${encodeURIComponent(service.slug || service.id || serviceName(service))}`
      }))
    ].slice(0, 7);

    if (!results.length) {
      box.innerHTML = `<div class="suggestion-empty">${safe(t('search_empty'))}</div>`;
    } else {
      box.innerHTML = results.map((item) => `
        <a class="suggestion-item" href="${safe(item.href)}">${safe(item.name)} <span>↗</span></a>
      `).join('');
    }

    box.hidden = false;
  }

  function initializeSearch() {
    const form = $('#globalSearch');
    const input = $('#searchInput');

    if (!form || !input) return;

    input.addEventListener('input', () => showSuggestions(input.value));

    input.addEventListener('focus', () => {
      if (input.value.trim()) showSuggestions(input.value);
    });

    document.addEventListener('click', (event) => {
      const box = $('#searchSuggestions');
      if (box && !box.contains(event.target) && event.target !== input) {
        box.hidden = true;
      }
    });

    form.addEventListener('submit', (event) => {
      event.preventDefault();
      const query = input.value.trim();
      if (!query) {
        input.focus();
        return;
      }
      window.location.href = `/services-catalog.html?q=${encodeURIComponent(query)}`;
    });
  }

  function initializePreferences() {
    const localeSelect = $('#localeSelect');
    const countrySelect = $('#countrySelect');
    const currencySelect = $('#currencySelect');

    try {
      const savedLocale = localStorage.getItem('owm.locale');
      const savedCountry = localStorage.getItem('owm.country');
      const savedCurrency = localStorage.getItem('owm.currency');

      if (savedLocale && translations[savedLocale]) locale = savedLocale;
      if (savedCountry && countrySelect &&
          [...countrySelect.options].some((option) => option.value === savedCountry)) {
        countrySelect.value = savedCountry;
      }
      if (savedCurrency && currencySelect &&
          currencyOptions.includes(savedCurrency)) {
        currencySelect.value = savedCurrency;
      }
    } catch (_) {}

    if (localeSelect) {
      localeSelect.value = locale;
      localeSelect.addEventListener('change', () => {
        locale = translations[localeSelect.value] ? localeSelect.value : 'en';
        try { localStorage.setItem('owm.locale', locale); } catch (_) {}
        applyTranslations();
      });
    }

    if (countrySelect) {
      countrySelect.addEventListener('change', () => {
        const currency = countries[countrySelect.value];
        if (currency && currencySelect) currencySelect.value = currency;
        try { localStorage.setItem('owm.country', countrySelect.value); } catch (_) {}
        try {
          if (currencySelect) localStorage.setItem('owm.currency', currencySelect.value);
        } catch (_) {}
      });
    }

    if (currencySelect) {
      currencySelect.addEventListener('change', () => {
        try { localStorage.setItem('owm.currency', currencySelect.value); } catch (_) {}
      });
    }
  }

  function initializeYear() {
    const year = $('#currentYear');
    if (year) year.textContent = new Date().getFullYear();
  }

  function initialize() {
    initializePreferences();
    applyTranslations();
    initializeSearch();
    initializeYear();
    loadServices();

    console.info('[OWM] Rebuild V2 interface initialized.');
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initialize, {once:true});
  } else {
    initialize();
  }
})();
